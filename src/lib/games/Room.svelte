<script>
  import { onDestroy, onMount } from 'svelte';
  import RoomThing from './RoomThing.svelte';
  import { progress } from '../progress.js';
  import { speak, ttsAvailable } from '../speech.js';
  import {
    BOXES, ITEMS, KINDS, ROOM, SPOTS, buildErrands, choices, findPath, judgeGive, judgePut, layout,
    markEndings, praise, request, requeue, rugSpot, say, standAt, walkable
  } from './room.js';

  const GAME = 'grandma';
  const SPEED = 270; // room units a second
  const PEOPLE = { nagymama: 'Nagymama', peti: 'Peti', you: 'Te (you)' };

  let stage = $state('look'); // look | play | done
  let errands = $state([]);
  let index = $state(0);
  let things = $state([]);
  let line = $state(null); // what was said last: { who, hu, en }
  let asked = $state(null); // the errand's own request
  let english = $state(false);
  let hidden = $state(false); // listen only
  let clean = $state(true); // nothing missed or looked up in this errand
  let solved = $state(false);
  let busy = $state(false); // Peti is on his way
  let note = $state('');
  let tally = $state({});
  let picks = $state({ item: null, box: null, end: null });
  let offer = $state(null);
  let named = $state(null); // { hu, x, y } the label on the thing last looked at
  let player = $state({ ...SPOTS.start });
  let peti = $state({ x: SPOTS.peti.x, y: SPOTS.peti.y });
  let bubble = $state(null);
  let level = $state('on'); // which spot the keyboard would use

  let errand = $derived(errands[index]);
  let sayMode = $derived(stage === 'play' && errand?.mode === 'say');
  let held = $derived(things.find((t) => t.at === 'hand'));
  let builtAll = $derived(Boolean(picks.box && picks.end && (picks.item || errand?.kind === 'where')));

  /* ---- Walking ---- */
  let walks = []; // { body, path, done }
  let keys = new Set();
  let frame;
  let last = 0;
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function walk(body, to, done) {
    walks = walks.filter((w) => w.body !== body);
    walks.push({ body, path: findPath({ x: bodyOf(body).x, y: bodyOf(body).y }, to), done });
  }
  const bodyOf = (name) => (name === 'peti' ? peti : player);

  function tick(now) {
    const step = (Math.min(now - last, 50) / 1000) * SPEED;
    last = now;
    const dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    if (dx || dy) {
      walks = walks.filter((w) => w.body !== 'player');
      const n = Math.hypot(dx, dy);
      if (walkable(player.x + (dx / n) * step, player.y)) player.x += (dx / n) * step;
      if (walkable(player.x, player.y + (dy / n) * step)) player.y += (dy / n) * step;
    }
    for (const w of [...walks]) {
      const b = bodyOf(w.body);
      let left = step;
      while (left > 0 && w.path.length) {
        const p = w.path[0];
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d <= left) {
          b.x = p.x;
          b.y = p.y;
          w.path.shift();
          left -= d;
        } else {
          b.x += ((p.x - b.x) / d) * left;
          b.y += ((p.y - b.y) / d) * left;
          left = 0;
        }
      }
      if (!w.path.length) {
        walks = walks.filter((x) => x !== w);
        w.done?.();
      }
    }
    frame = requestAnimationFrame(tick);
  }
  onMount(() => {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });
  onDestroy(() => {
    cancelAnimationFrame(frame);
    timers.forEach(clearTimeout);
    if (ttsAvailable()) window.speechSynthesis.cancel();
  });

  /* ---- Errands ---- */
  function tell(l, aloud = true) {
    line = l;
    if (aloud) speak(l.hu);
  }

  function start() {
    errands = buildErrands();
    index = 0;
    tally = {};
    stage = 'play';
    begin();
    later(() => bubble?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 50);
  }

  function begin() {
    things = layout(errand);
    offer = errand.mode === 'say' ? choices(errand, things) : null;
    picks = { item: null, box: null, end: null };
    clean = true;
    solved = false;
    busy = false;
    english = false;
    note = '';
    named = null;
    asked = request(errand);
    tell(asked);
  }

  function miss(l) {
    clean = false;
    tell(l);
  }

  function finish(l) {
    solved = true;
    const t = tally[errand.kind] || { right: 0, all: 0 };
    tally = { ...tally, [errand.kind]: { right: t.right + (clean ? 1 : 0), all: t.all + 1 } };
    if (!clean) errands = requeue(errands, index);
    tell(l);
  }

  function next() {
    if (index + 1 < errands.length) {
      index += 1;
      begin();
    } else {
      stage = 'done';
      progress.recordGame(GAME, Object.values(tally).reduce((n, t) => n + t.right, 0));
    }
  }

  function showEnglish() {
    english = true;
    if (!solved && line === asked && errand.mode === 'do') clean = false;
  }

  /* ---- The player's hands ---- */
  const thingAt = (at, lv) => things.find((t) => t.at === at && t.level === lv);
  const move = (id, to) => (things = things.map((t) => (t.id === id ? { ...t, ...to } : t)));

  function look(hu, x, y, aloud = true) {
    named = { hu, x, y };
    if (aloud) speak(hu);
  }

  function goBox(id, lv) {
    const there = thingAt(id, lv);
    level = lv;
    look(there && !held && stage === 'play' ? ITEMS[there.item].hu : BOXES[id].hu, BOXES[id].x, BOXES[id].y, stage !== 'play' || sayMode);
    walk('player', standAt(id), () => useBox(id, lv));
  }

  function useBox(id, lv) {
    if (stage !== 'play' || sayMode || solved) return;
    const there = thingAt(id, lv);
    const mine = held;
    if (!there && !mine) return;
    if (there) move(there.id, { at: 'hand', level: null });
    if (!mine) return;
    move(mine.id, { at: id, level: lv });
    if (errand.kind !== 'put') return;
    const wrong = judgePut(errand, mine.item, id, lv);
    if (wrong) miss(wrong);
    else finish(praise('put'));
  }

  function goRug(i) {
    const there = thingAt('rug', i);
    if (there) look(ITEMS[there.item].hu, rugSpot(i).x, rugSpot(i).y, stage !== 'play' || sayMode);
    walk('player', standAt('rug', i), () => useRug(i));
  }

  function useRug(i) {
    if (stage === 'look' || sayMode || solved) return;
    const there = thingAt('rug', i);
    const mine = held;
    if (there) move(there.id, { at: 'hand', level: null });
    if (mine) move(mine.id, { at: 'rug', level: i });
  }

  function goGrandma() {
    walk('player', SPOTS.nagymama.stand, useGrandma);
  }

  function useGrandma() {
    if (stage !== 'play' || sayMode || solved) return;
    if (!held || errand.kind === 'put') return tell(asked);
    const wrong = judgeGive(errand, held);
    if (wrong) return miss(wrong);
    move(held.id, { at: 'nagymama', level: null });
    finish(praise(errand.kind));
  }

  /* ---- Telling Peti ---- */
  let sentence = $derived.by(() => {
    if (!sayMode) return null;
    const item = picks.item ? ITEMS[picks.item].acc : '…';
    const box = picks.box
      ? picks.end ? say(errand.kind, { ...picks, item: picks.item || errand.item }).word : `${BOXES[picks.box].hu}-…`
      : '…';
    if (errand.kind === 'where') return `A ${box} van.`;
    return errand.kind === 'put' ? `Tedd ${item} a ${box}!` : `Hozd ide ${item} a ${box}!`;
  });

  function tellPeti() {
    const e = errand;
    const said = say(e.kind, { ...picks, item: picks.item || e.item });
    const word = picks.item || e.item;
    const at = picks.box;
    const right = word === e.item && at === e.box && said.level === e.level;
    busy = true;
    note = '';
    if (!said.harmony) {
      clean = false;
      note = `Peti understood you, but it's ${said.correct}, not ${said.word}: the ending's vowel follows the word.`;
    }
    line = { who: 'you', hu: said.hu, en: '' };
    speak(said.fixed);
    const home = () => walk('peti', SPOTS.peti);
    const go = () => walk('peti', standAt(at), arrive);

    function arrive() {
      if (e.kind === 'put') {
        const old = thingAt(at, said.level);
        const from = things.find((t) => t.at === 'peti');
        if (old && old.id !== from.id) move(old.id, { at: 'rug', level: [0, 1, 2].find((i) => !thingAt('rug', i)) });
        move(from.id, { at, level: said.level });
        settle(right ? { who: 'peti', hu: `Kész! ${ITEMS[word].the.replace(/^a/, 'A')} a ${BOXES[at].forms.where[said.level]} van.`, en: `Done! The ${ITEMS[word].en} is ${KINDS.where.en[said.level]} the ${BOXES[at].en}.` } : oops(`${ITEMS[word].the.replace(/^a/, 'A')} most a ${BOXES[at].forms.where[said.level]} van.`, `The ${ITEMS[word].en} is ${KINDS.where.en[said.level]} the ${BOXES[at].en} now.`));
        return;
      }
      const found = thingAt(at, said.level);
      if (!found || found.item !== word) {
        settle({ who: 'peti', hu: `Itt nincs ${ITEMS[word].hu}!`, en: `There's no ${ITEMS[word].en} here!` });
        return;
      }
      move(found.id, { at: 'peti', level: null });
      if (right) {
        return settle(e.kind === 'where'
          ? { who: 'peti', hu: 'Megvan! Köszi!', en: 'Got it! Thanks!' }
          : { who: 'peti', hu: `Tessék, itt ${ITEMS[word].the}!`, en: `Here you are, here's the ${ITEMS[word].en}!` });
      }
      // Brought the wrong one: he shows it, then puts it back.
      settle({ who: 'peti', hu: `Tessék, ez a ${BOXES[at].forms.where[said.level]} volt.`, en: `Here you are, this was ${KINDS.where.en[said.level]} the ${BOXES[at].en}.` }, () => move(found.id, { at, level: said.level }));
    }
    const oops = (hu, en) => ({ who: 'peti', hu, en });
    function settle(l, after) {
      if (right) {
        finish(l);
        busy = false;
        return home();
      }
      miss(l);
      later(() => {
        after?.();
        home();
        busy = false;
        picks = { ...picks, end: null };
      }, 900);
    }

    if (e.kind !== 'put') return go();
    const t = things.find((x) => x.item === word);
    walk('peti', standAt(t.at, t.level), () => {
      move(t.id, { at: 'peti', level: null });
      go();
    });
  }

  /* ---- Keyboard: arrows or WASD walk, Q switches inside/on top, E uses ---- */
  const KEY = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right'
  };
  let near = $derived.by(() => {
    const spots = [
      ...Object.keys(BOXES).map((id) => ({ id, ...standAt(id) })),
      ...things.filter((t) => t.at === 'rug').map((t) => ({ id: 'rug', i: t.level, ...standAt('rug', t.level) })),
      { id: 'nagymama', ...SPOTS.nagymama.stand }
    ].map((s) => ({ ...s, d: Math.hypot(s.x - player.x, s.y - player.y) }));
    spots.sort((a, b) => a.d - b.d);
    return spots[0].d < 62 ? spots[0] : null;
  });

  function onkeydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || stage === 'done') return;
    const k = KEY[e.key] || KEY[e.key.toLowerCase()];
    if (k) {
      keys.add(k);
      e.preventDefault();
    } else if (e.key.toLowerCase() === 'q') {
      level = level === 'in' ? 'on' : 'in';
    } else if (e.key.toLowerCase() === 'e' && near && !e.repeat) {
      if (near.id === 'rug') goRug(near.i);
      else if (near.id === 'nagymama') goGrandma();
      else goBox(near.id, level);
    }
  }
  const onkeyup = (e) => keys.delete(KEY[e.key] || KEY[e.key.toLowerCase()]);
  const press = (fn) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  /* ---- Drawing ---- */
  /** Where a thing's feet are drawn. */
  function spot(t) {
    if (t.at === 'hand') return { x: player.x + 24, y: player.y - 22 };
    if (t.at === 'peti') return { x: peti.x + 22, y: peti.y - 14 };
    if (t.at === 'nagymama') return { x: SPOTS.nagymama.x - 28, y: SPOTS.nagymama.y - 20 };
    if (t.at === 'rug') return rugSpot(t.level);
    const b = BOXES[t.at];
    return { x: b.x, y: t.level === 'in' ? b.y - 13 : b.y - b.h - 10 };
  }
  /** Painter's order: whoever stands lower on the floor is in front. */
  let drawn = $derived(
    [
      ...Object.entries(BOXES).map(([id, b]) => ({ key: id, name: id, x: b.x, y: b.y, z: b.y })),
      ...things.map((t) => {
        const z = t.at === 'hand' ? player.y + 1 : t.at === 'peti' ? peti.y + 1 : t.at === 'nagymama' ? SPOTS.nagymama.y + 1 : t.at === 'rug' ? rugSpot(t.level).y : BOXES[t.at].y + 1;
        return { key: 'thing-' + t.id, name: t.item, ...spot(t), z };
      }),
      { key: 'nagymama', name: 'nagymama', x: SPOTS.nagymama.x, y: SPOTS.nagymama.y, z: SPOTS.nagymama.y },
      { key: 'peti', name: 'peti', x: peti.x, y: peti.y, z: peti.y },
      { key: 'player', name: 'player', x: player.x, y: player.y, z: player.y }
    ].sort((a, b) => a.z - b.z)
  );
  let total = $derived(Object.values(tally).reduce((n, t) => ({ right: n.right + t.right, all: n.all + t.all }), { right: 0, all: 0 }));
  const SHOW = {
    put: 'into: doboz<b>ba</b>, szekrény<b>be</b> · onto: doboz<b>ra</b>, szekrény<b>re</b>',
    where: 'in: doboz<b>ban</b>, szekrény<b>ben</b> · on: doboz<b>on</b>, szekrény<b>en</b>, láda → ládá<b>n</b>, bőrönd<b>ön</b>',
    from: 'out of: doboz<b>ból</b>, szekrény<b>ből</b> · off: doboz<b>ról</b>, szekrény<b>ről</b>'
  };
</script>

<svelte:window {onkeydown} {onkeyup} onblur={() => keys.clear()} />

{#snippet marked(text)}{#each markEndings(text) as part}{#if part.end}<b class="end">{part.text}</b>{:else}{part.text}{/if}{/each}{/snippet}

<h1>👵 Grandma's House</h1>

{#if stage === 'done'}
  <div class="card center">
    <h2>Ügyes vagy! (Well done!)</h2>
    <p>You got <strong>{total.right}</strong> of {total.all} errands right first time.</p>
    <ul class="summary">
      {#each Object.keys(KINDS) as kind}
        <li>{@html SHOW[kind]}<br /><span class="muted">{tally[kind]?.right || 0} of {tally[kind]?.all || 0} first time</span></li>
      {/each}
    </ul>
    <button class="btn primary" onclick={start}>🔁 Play again</button>
  </div>
{:else}
  <div class="bubble card" aria-live="polite" bind:this={bubble}>
    {#if stage === 'look'}
      <p>
        You're staying at Grandma's. Click or tap anything to hear its name. When you're ready, she and her
        grandson Peti will speak to you in Hungarian only.
      </p>
      <button class="btn primary" onclick={start}>Kezdjük! (Let's start)</button>
    {:else}
      <div class="who muted">
        {PEOPLE[line.who]}<span>{index + 1} / {errands.length}</span>
      </div>
      <p class="said" lang="hu">
        {#if hidden && !solved && line === asked}🔊 …{:else}{@render marked(line.hu)}{/if}
      </p>
      {#if english && line.en}<p class="muted en">{line.en}</p>{/if}
      {#if note}<p class="note">{note}</p>{/if}
      {#if line !== asked && !solved && errand.mode === 'do'}
        <p class="muted en" lang="hu">{@render marked(asked.hu)}</p>
      {/if}
      <div class="tools">
        {#if solved}<button class="btn primary" onclick={next}>Tovább (Next) →</button>{/if}
        <button class="btn" onclick={() => speak(line.hu)}>🔊 Again</button>
        <button class="btn" onclick={() => speak(line.hu, { rate: 0.55 })}>🐢 Slowly</button>
        {#if line.en && !english}<button class="btn" onclick={showEnglish}>English?</button>{/if}
        {#if errand.mode === 'do'}
          <button class="btn" aria-pressed={hidden} onclick={() => (hidden = !hidden)}>{hidden ? 'Show words' : 'Listen only'}</button>
        {/if}
      </div>
    {/if}
  </div>

  <svg class="room" class:small={sayMode} viewBox="0 0 {ROOM.w} {ROOM.h}" role="group" aria-label="Grandma's room">
    <rect width={ROOM.w} height={ROOM.h} fill="#d9b382" />
    {#each [230, 290, 350, 410, 470, 530] as y}<path d="M0 {y} H800" stroke="#c49c69" stroke-width="2" />{/each}
    <rect width={ROOM.w} height="170" fill="#f3e6c8" /><rect y="160" width={ROOM.w} height="12" fill="#b98f5c" />
    {#each [20, 300, 500, 770] as x}
      <g transform="translate({x} 84)" opacity="0.5"><circle r="9" fill="#c8102e" /><path d="M0 10 v24 M0 24 q-12 -2 -13 -12 M0 24 q12 -2 13 -12" stroke="#00843d" stroke-width="3" fill="none" /></g>
    {/each}
    <rect x="290" y="242" width="220" height="82" rx="10" fill="#b5363f" stroke="#7d1f27" stroke-width="3" />
    <rect x="301" y="252" width="198" height="62" rx="6" fill="none" stroke="#f4dfae" stroke-width="3" stroke-dasharray="10 6" />

    {#each drawn as d (d.key)}
      <g transform="translate({d.x} {d.y})"><RoomThing name={d.name} /></g>
    {/each}

    {#if near && BOXES[near.id] && stage === 'play' && !sayMode}
      {@const b = BOXES[near.id]}
      <rect class="near" x={b.x - b.w / 2 + 6} y={level === 'in' ? b.y - b.h + 4 : b.y - b.h - 46} width={b.w - 12} height={level === 'in' ? b.h - 6 : 46} rx="8" />
    {/if}

    {#each Object.entries(BOXES) as [id, b]}
      {#each ['on', 'in'] as lv}
        <rect
          class="hit" data-spot="{id}-{lv}" role="button" tabindex="0" aria-label="{b.hu}, {lv === 'in' ? 'inside' : 'on top'}"
          x={b.x - b.w / 2 - 8} width={b.w + 16}
          y={lv === 'in' ? b.y - b.h : b.y - b.h - 62} height={lv === 'in' ? b.h + 8 : 62}
          onclick={() => goBox(id, lv)} onkeydown={press(() => goBox(id, lv))}
        />
      {/each}
    {/each}
    {#each things.filter((t) => t.at === 'rug') as t (t.id)}
      <rect
        class="hit" data-spot="rug-{t.item}" role="button" tabindex="0" aria-label={ITEMS[t.item].hu}
        x={rugSpot(t.level).x - 44} y="242" width="88" height="82"
        onclick={() => goRug(t.level)} onkeydown={press(() => goRug(t.level))}
      />
    {/each}
    <rect
      class="hit" data-spot="nagymama" role="button" tabindex="0" aria-label="Nagymama"
      x="675" y="232" width="85" height="112"
      onclick={() => { if (stage === 'look') look('Nagymama', 715, 335); goGrandma(); }} onkeydown={press(goGrandma)}
    />

    {#if named}
      <g class="tag" transform="translate({named.x} {named.y + 20})">
        <rect x={-named.hu.length * 6.5 - 14} y="-15" width={named.hu.length * 13 + 28} height="30" rx="15" />
        <text text-anchor="middle" y="7" lang="hu">{named.hu}</text>
      </g>
    {/if}
  </svg>

  {#if sayMode}
    <div class="card composer">
      {#if solved}
        <p class="said" lang="hu">{@render marked(say(errand.kind, { ...picks, item: picks.item || errand.item }).fixed)}</p>
      {:else}
        <div class="goal">
          <svg viewBox="-85 -{BOXES[errand.box].h + 76} 170 {BOXES[errand.box].h + 88}" role="img" aria-label="{ITEMS[errand.item].en} {KINDS.where.en[errand.level]} the {BOXES[errand.box].en}">
            <RoomThing name={errand.box} />
            <g transform="translate(0 {errand.level === 'in' ? -13 : -BOXES[errand.box].h - 10})"><RoomThing name={errand.item} /></g>
          </svg>
          <div>
            <p class="muted">
              {errand.kind === 'put' ? 'Get Peti to make the room look like this.' : errand.kind === 'where' ? 'Tell Peti where it is.' : 'Get Peti to bring you this one.'}
            </p>
            <p class="said" lang="hu">{sentence}</p>
          </div>
        </div>
        <div class="rows">
        {#if errand.kind !== 'where'}
          <div class="chips" lang="hu">
            {#each offer.items as id}<button class="btn" class:on={picks.item === id} disabled={busy} onclick={() => (picks.item = id)}>{ITEMS[id].acc}</button>{/each}
          </div>
        {/if}
        <div class="chips" lang="hu">
          {#each offer.boxes as id}<button class="btn" class:on={picks.box === id} disabled={busy} onclick={() => (picks.box = id)}>{BOXES[id].hu}</button>{/each}
        </div>
        <div class="chips" lang="hu">
          {#each offer.ends as end}<button class="btn" class:on={picks.end === end} disabled={busy} onclick={() => (picks.end = end)}>-{end}</button>{/each}
        </div>
        </div>
        <button class="btn primary" disabled={!builtAll || busy} onclick={tellPeti}>💬 Mondd! (Say it)</button>
      {/if}
    </div>
  {:else}
    <p class="muted keys">
      Click or tap a thing to walk there. The top of a box and the inside are different places.
      Keyboard: arrows to walk, <kbd>Q</kbd> for top or inside, <kbd>E</kbd> to pick up, put down or hand over.
    </p>
  {/if}
{/if}

<style>
  .center { text-align: center; }
  .summary { list-style: none; padding: 0; line-height: 1.7; }
  .summary li { margin-bottom: 0.6rem; }
  .summary :global(b), .end { color: var(--accent); font-weight: 800; }
  .bubble { padding: 0.8rem 1rem; margin-bottom: 0.6rem; }
  .bubble { scroll-margin-top: 4.5rem; }
  @media (max-width: 700px) { .bubble { scroll-margin-top: 9rem; } }
  .bubble p { margin: 0 0 0.5rem; }
  .who { display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 600; }
  .said { font-size: 1.35rem; font-weight: 600; margin: 0 0 0.3rem; }
  .en, .keys { font-size: 0.9rem; }
  .note { background: var(--accent-soft); border-radius: 8px; padding: 0.35rem 0.6rem; font-size: 0.9rem; }
  .tools, .chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .tools .btn { padding: 0.35rem 0.7rem; font-size: 0.9rem; }
  .room { display: block; width: 100%; border-radius: var(--radius); box-shadow: var(--shadow); touch-action: manipulation; user-select: none; }
  /* When there is a sentence to build, leave room for it on the same screen. */
  .room.small { width: min(100%, 64vh); margin: 0 auto; }
  .hit { fill: transparent; cursor: pointer; outline: none; }
  .hit:hover { fill: rgba(255, 255, 255, 0.14); }
  .hit:focus-visible { stroke: #fff; stroke-width: 4; }
  .near { fill: none; stroke: #fff; stroke-width: 4; stroke-dasharray: 9 6; pointer-events: none; }
  .tag { pointer-events: none; }
  .tag rect { fill: #fff; stroke: var(--border); }
  .tag text { font-size: 21px; font-weight: 700; fill: var(--ink); }
  .composer { margin-top: 0.6rem; }
  .rows { display: flex; flex-wrap: wrap; gap: 0.5rem 1.6rem; margin-bottom: 0.7rem; }
  .goal { display: flex; align-items: center; gap: 1rem; margin-bottom: 0.6rem; }
  .goal p { margin: 0; }
  .goal svg { width: 110px; flex: none; background: #d9b382; border-radius: 10px; }
  .btn.on { background: var(--green); border-color: var(--green); color: #fff; }
</style>
