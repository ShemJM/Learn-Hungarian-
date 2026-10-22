<script>
  import { speak, listen, recognitionAvailable, abortListening } from '../speech.js';
  import { closerTo } from '../pronounce.js';
  import { progress } from '../progress.js';
  import { onDestroy, untrack } from 'svelte';
  import { shuffle } from '../text.js';

  /**
   * One minimal-pair group, two ways round:
   *  - hear-it: the app says one of the pair, the learner taps which;
   *  - say-it: the learner says the highlighted word, and passes only if the
   *    recogniser heard THAT word rather than its partner.
   */
  let { group } = $props();

  let mode = $state('hear'); // hear | say
  let index = $state(0);
  let target = $state(null); // which side ('a'|'b') is being asked
  let picked = $state(null);
  let heard = $state('');
  let verdict = $state(null); // null | 'right' | 'wrong' | 'unclear'
  let listening = $state(false);
  let error = $state('');
  let score = $state({ right: 0, total: 0 });

  let pair = $derived(group.pairs[index]);
  let targetWord = $derived(target && pair ? pair[target] : null);
  let partnerWord = $derived(target && pair ? pair[target === 'a' ? 'b' : 'a'] : null);

  const supported = recognitionAvailable();

  function nextRound() {
    target = Math.random() < 0.5 ? 'a' : 'b';
    picked = null;
    heard = '';
    verdict = null;
    error = '';
    if (mode === 'hear') speak(pair[target].hu);
  }

  function restart(newMode = mode) {
    abortListening();
    mode = newMode;
    index = 0;
    score = { right: 0, total: 0 };
    nextRound();
  }

  function settle(ok) {
    verdict = ok;
    score = { right: score.right + (ok === 'right' ? 1 : 0), total: score.total + 1 };
  }

  function pick(side) {
    if (picked) return;
    picked = side;
    settle(side === target ? 'right' : 'wrong');
  }

  async function say() {
    if (listening) return;
    listening = true;
    error = '';
    heard = '';
    try {
      const alts = await listen({ onInterim: (t) => (heard = t) }).result;
      // The alternative closest to the target decides; ties fail as "unclear".
      const bestAlt = alts.find((t) => closerTo(t, targetWord.hu, partnerWord.hu)) ?? alts[0];
      heard = bestAlt;
      const ok = closerTo(bestAlt, targetWord.hu, partnerWord.hu);
      const other = closerTo(bestAlt, partnerWord.hu, targetWord.hu);
      settle(ok ? 'right' : other ? 'wrong' : 'unclear');
      progress.recordPronunciation(targetWord.hu, ok ? 1 : other ? 0.5 : 0.3);
    } catch (e) {
      error = e.message;
    } finally {
      listening = false;
    }
  }

  function next() {
    if (index + 1 < group.pairs.length) {
      index += 1;
      nextRound();
    } else {
      index = group.pairs.length; // finished
    }
  }

  let finished = $derived(index >= group.pairs.length);

  $effect(() => {
    group; // re-run only when a different group is chosen — not on the drill's own state
    untrack(() => restart('hear'));
  });

  onDestroy(abortListening);
</script>

<div class="drill">
  <div class="modes">
    <button class="btn" class:primary={mode === 'hear'} onclick={() => restart('hear')}>👂 Hear it</button>
    <button class="btn" class:primary={mode === 'say'} onclick={() => restart('say')} disabled={!supported} title={supported ? '' : 'Needs speech recognition'}>
      🎤 Say it
    </button>
    <span class="muted small">{Math.min(index + 1, group.pairs.length)} / {group.pairs.length} · ✅ {score.right}/{score.total}</span>
  </div>
  <p class="muted tip">💡 {group.tip}</p>

  {#if finished}
    <div class="done">
      <strong>{score.right === score.total ? '🌟 Tökéletes!' : score.right >= score.total * 0.7 ? '✅ Nagyon jó!' : '💪 Keep going!'}</strong>
      {score.right} / {score.total} right.
      <button class="btn primary" onclick={() => restart()}>🔁 Again</button>
    </div>
  {:else if mode === 'hear'}
    <p class="ask">Which one did you hear? <button class="btn" onclick={() => speak(targetWord.hu)}>🔊 Play again</button></p>
    <div class="choices">
      {#each ['a', 'b'] as side}
        <button
          class="choice"
          class:correct={picked && side === target}
          class:wrong={picked && picked === side && side !== target}
          disabled={Boolean(picked)}
          onclick={() => pick(side)}
        >
          <span class="hu big">{pair[side].hu}</span>
          <span class="muted">{pair[side].en}</span>
        </button>
      {/each}
    </div>
    {#if picked}
      <div class="verdict">
        {verdict === 'right' ? '✅ Igen!' : `❌ It was “${targetWord.hu}”.`}
        <button class="btn" onclick={() => speak(pair.a.hu)}>🔊 {pair.a.hu}</button>
        <button class="btn" onclick={() => speak(pair.b.hu)}>🔊 {pair.b.hu}</button>
        <button class="btn primary" onclick={next}>Next →</button>
      </div>
    {/if}
  {:else}
    <p class="ask">Say <span class="hu big">{targetWord.hu}</span> <span class="muted">({targetWord.en})</span> — not <span class="hu">{partnerWord.hu}</span>.</p>
    <div class="row">
      <button class="btn" onclick={() => speak(targetWord.hu)}>🔊 Listen</button>
      <button class="btn" onclick={() => speak(partnerWord.hu)}>🔊 Compare: {partnerWord.hu}</button>
      <button class="btn primary" onclick={say} disabled={listening}>{listening ? '🎙️ Listening…' : '🎤 Say it'}</button>
    </div>
    {#if listening && heard}<div class="muted small">{heard}…</div>{/if}
    {#if error}<div class="verdict bad">{error}</div>{/if}
    {#if verdict}
      <div class="verdict" class:good={verdict === 'right'} class:bad={verdict === 'wrong'}>
        {#if verdict === 'right'}✅ We heard <strong>{targetWord.hu}</strong> — clear difference!
        {:else if verdict === 'wrong'}❌ That sounded like <strong>{partnerWord.hu}</strong>. {group.tip}
        {:else}🤔 We heard „{heard}” — not clearly either. Listen and try again.{/if}
        <button class="btn" onclick={say}>🎤 Try again</button>
        <button class="btn primary" onclick={next}>Next →</button>
      </div>
    {/if}
  {/if}
</div>

<style>
  .modes {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .tip,
  .small {
    font-size: 0.9rem;
  }
  .ask {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    font-weight: 600;
  }
  .big {
    font-size: 1.4rem;
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .choice {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 1rem;
    border: 2px solid var(--border);
    border-radius: 14px;
    background: var(--white);
  }
  .choice:disabled {
    cursor: default;
  }
  .row,
  .verdict,
  .done {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.6rem;
  }
  .verdict {
    padding: 0.5rem 0.75rem;
    border-radius: 10px;
    background: var(--accent-soft);
  }
  .verdict.good {
    background: var(--good-soft);
  }
  .verdict.bad {
    background: var(--bad-soft);
  }
</style>
