<script>
  import { lessons, allPhrases } from '../lib/data/lessons.js';
  import { dialogues } from '../lib/data/dialogues.js';
  import { alphabet, groups, letterPhrase } from '../lib/data/alphabet.js';
  import { minimalPairs, stressWords, soundDrills, tongueTwisters, drillsForSound } from '../lib/data/pronunciation.js';
  import { progress } from '../lib/progress.js';
  import { recognitionAvailable, hasHungarianVoice, ttsAvailable, speak, rankVoices } from '../lib/speech.js';
  import { soundProfile, PHONEME_LABEL } from '../lib/pronounce.js';
  import { SPOKEN_OK } from '../lib/stats.js';
  import PronunciationCheck from '../lib/components/PronunciationCheck.svelte';
  import MinimalPairDrill from '../lib/components/MinimalPairDrill.svelte';
  import ShadowDrill from '../lib/components/ShadowDrill.svelte';

  const TABS = [
    { id: 'sounds', label: '🎯 Tricky sounds' },
    { id: 'pairs', label: '👂 Minimal pairs' },
    { id: 'stress', label: '🥁 Stress' },
    { id: 'focus', label: '🔍 Sound focus' },
    { id: 'twisters', label: '😅 Tongue twisters' },
    { id: 'shadow', label: '🪞 Shadowing' },
    { id: 'alphabet', label: '🔤 Alphabet' },
    { id: 'phrases', label: '🗣️ Phrases' }
  ];

  const phrases = allPhrases();

  let tab = $state('sounds');
  let pairGroupId = $state(minimalPairs[0].id);
  let focusSound = $state(soundDrills[0].sound);
  let twisterSpeed = $state(0.85);
  let shadowSource = $state('lesson:' + lessons[0].id);
  let filter = $state('all');
  let letterFilter = $state('all');

  let pairGroup = $derived(minimalPairs.find((g) => g.id === pairGroupId) ?? minimalPairs[0]);
  let drill = $derived(soundDrills.find((d) => d.sound === focusSound) ?? soundDrills[0]);
  let filtered = $derived(filter === 'all' ? phrases : phrases.filter((p) => p.lessonId === filter));
  let filteredLetters = $derived(letterFilter === 'all' ? alphabet : alphabet.filter((l) => l.group === letterFilter));
  let shadowPhrases = $derived.by(() => {
    const [kind, id] = shadowSource.split(':');
    if (kind === 'dialogue') return dialogues.find((d) => d.id === id)?.lines.filter((l) => l.speaker === 'B') ?? [];
    return phrases.filter((p) => p.lessonId === id);
  });

  let starsEarned = $derived(Object.values($progress.pronunciationStars).filter((s) => s >= SPOKEN_OK).length);
  let attemptsTotal = $derived(Object.values($progress.pronunciationAttempts || {}).reduce((a, b) => a + b, 0));
  let profile = $derived(soundProfile($progress.soundSlips || {}, 6));

  /** Jump from a tricky sound to the drill that practises it. */
  function practise(label) {
    const { groups: pairGroups, drill: d } = drillsForSound(label);
    if (d) {
      focusSound = d.sound;
      tab = 'focus';
    } else if (pairGroups.length) {
      pairGroupId = pairGroups[0].id;
      tab = 'pairs';
    }
  }

  // Voice & speed settings. Voice lists load late in some browsers, so re-read on change.
  let voices = $state(rankVoices());
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => (voices = rankVoices()));
  }
  let prefs = $derived($progress.speechPrefs || { voiceURI: null, rate: 0.85 });

  function star(text) {
    return ($progress.pronunciationStars[text] || 0) >= SPOKEN_OK;
  }
</script>

<h1>🎤 Pronunciation Lab</h1>
<p class="muted">
  Listen, say it, and get told <em>which word and which sound</em> went wrong. Scores of {Math.round(SPOKEN_OK * 100)}%+ earn a ⭐.
  You have <strong>{starsEarned}</strong> star{starsEarned === 1 ? '' : 's'}{#if attemptsTotal} from {attemptsTotal} attempts{/if}.
</p>

{#if !ttsAvailable()}
  <div class="card warn">⚠️ Your browser does not support speech synthesis, so audio will not play.</div>
{:else if !hasHungarianVoice()}
  <div class="card warn">
    ℹ️ No Hungarian voice was found on this device — audio will use your default voice, so it may sound
    less authentic. Chrome and Edge usually include a Hungarian (hu-HU) voice.
  </div>
{/if}
{#if !recognitionAvailable()}
  <div class="card warn">
    ⚠️ Speech recognition is not supported in this browser, so pronunciation scoring is disabled.
    You can still listen and repeat — try Chrome, Edge or Safari for full functionality.
  </div>
{/if}

<div class="card settings">
  <label>
    🗣️ Voice
    <select value={prefs.voiceURI ?? ''} onchange={(e) => progress.setSpeechPrefs({ voiceURI: e.currentTarget.value || null })}>
      <option value="">Best available{voices[0] ? ` (${voices[0].name})` : ''}</option>
      {#each voices as v}
        <option value={v.voiceURI}>{v.name}</option>
      {/each}
    </select>
  </label>
  <label>
    🐢 Speed
    <input type="range" min="0.5" max="1.2" step="0.05" value={prefs.rate} oninput={(e) => progress.setSpeechPrefs({ rate: Number(e.currentTarget.value) })} />
    <span class="muted small">{Math.round(prefs.rate * 100)}%</span>
  </label>
  <button class="btn" onclick={() => speak('Jó napot kívánok! Hogy van?')}>🔊 Test</button>
</div>

<nav class="tabs" aria-label="Pronunciation exercises">
  {#each TABS as t}
    <button class:on={tab === t.id} onclick={() => (tab = t.id)}>{t.label}</button>
  {/each}
</nav>

{#if tab === 'sounds'}
  <div class="card">
    <h3>🎯 Your tricky sounds</h3>
    {#if profile.length}
      <p class="muted">The sounds the recogniser most often hears differently from what you meant. Tap one to drill it.</p>
      <div class="profile">
        {#each profile as p}
          <button class="sound" onclick={() => practise(p.label)}>
            <span class="sym">{p.label}</span>
            <span class="muted small">
              {p.count}× · heard as {Object.entries(p.heard).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([h]) => PHONEME_LABEL[h] ?? h).join(', ')}
            </span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="muted">
        Nothing yet. Do a few attempts anywhere in the app — phrases, reels, role-play — and the sounds you keep
        slipping on will show up here with a drill for each.
      </p>
    {/if}
    <h4>Where to start</h4>
    <p class="muted small">
      The classic English-speaker traps: <strong>s / sz</strong> (backwards from English), the soft
      <strong>gy · ny · ty</strong>, long vs short vowels (<strong>kor / kór</strong>) and stress on the first syllable.
    </p>
    <div class="row-btns">
      <button class="btn" onclick={() => { pairGroupId = 's-sz'; tab = 'pairs'; }}>👂 s vs sz</button>
      <button class="btn" onclick={() => { pairGroupId = 'soft'; tab = 'pairs'; }}>👂 gy · ny · ty</button>
      <button class="btn" onclick={() => { pairGroupId = 'long-vowels'; tab = 'pairs'; }}>👂 long vowels</button>
      <button class="btn" onclick={() => (tab = 'stress')}>🥁 stress</button>
    </div>
  </div>
{:else if tab === 'pairs'}
  <div class="card">
    <h3>👂 Minimal pairs</h3>
    <p class="muted">Two words, one sound apart. First train your ear (<em>Hear it</em>), then your mouth (<em>Say it</em>).</p>
    <div class="chips">
      {#each minimalPairs as g}
        <button class="chip" class:on={pairGroupId === g.id} onclick={() => (pairGroupId = g.id)}>{g.title}</button>
      {/each}
    </div>
    {#key pairGroup.id}
      <MinimalPairDrill group={pairGroup} />
    {/key}
  </div>
{:else if tab === 'stress'}
  <div class="card">
    <h3>🥁 Stress drill</h3>
    <p class="muted">
      Hungarian stress is <strong>always on the first syllable</strong>, however long the word. Hit the first
      syllable hard and let the rest fall away — never <em>Buda-PEST</em>.
    </p>
    {#each stressWords as w}
      <div class="row">
        <div class="syll">
          {#each w.syllables as s, i}
            <span class="syl" class:stressed={i === 0}>{s}</span>{#if i < w.syllables.length - 1}<span class="dash">·</span>{/if}
          {/each}
          <span class="muted">— {w.en}</span>
          {#if star(w.hu)}<span>⭐</span>{/if}
        </div>
        <PronunciationCheck text={w.hu} />
      </div>
    {/each}
  </div>
{:else if tab === 'focus'}
  <div class="card">
    <h3>🔍 Sound focus</h3>
    <div class="chips">
      {#each soundDrills as d}
        <button class="chip" class:on={focusSound === d.sound} onclick={() => (focusSound = d.sound)}>{d.sound}</button>
      {/each}
    </div>
    <h4>{drill.label}</h4>
    <p class="muted">💡 {drill.hint}</p>
    {#each drill.words as w}
      <div class="row">
        <div><span class="hu">{w.hu}</span> <span class="muted">— {w.en}</span>{#if star(w.hu)}<span> ⭐</span>{/if}</div>
        <PronunciationCheck text={w.hu} compact />
      </div>
    {/each}
    <div class="row">
      <div><strong>Now the sentence:</strong> <span class="hu">{drill.sentence.hu}</span> <span class="muted">— {drill.sentence.en}</span></div>
      <PronunciationCheck text={drill.sentence.hu} />
    </div>
  </div>
{:else if tab === 'twisters'}
  <div class="card">
    <h3>😅 Tongue twisters</h3>
    <p class="muted">The sounds that make Hungarian famous. Start slow; speed up as you earn stars.</p>
    <label class="muted">
      Model speed:
      <select bind:value={twisterSpeed}>
        <option value={0.6}>🐢 slow</option>
        <option value={0.85}>normal</option>
        <option value={1.1}>🔥 fast</option>
      </select>
    </label>
    {#each tongueTwisters as t}
      <div class="row">
        <div>
          <span class="level">{'★'.repeat(t.level)}</span>
          <span class="hu">{t.hu}</span> <span class="muted">— {t.en}</span>
          {#if star(t.hu)}<span>⭐</span>{/if}
          <button class="btn mini" onclick={() => speak(t.hu, { rate: twisterSpeed })}>🔊 at {twisterSpeed < 0.8 ? 'slow' : twisterSpeed > 1 ? 'fast' : 'normal'}</button>
        </div>
        <PronunciationCheck text={t.hu} />
      </div>
    {/each}
  </div>
{:else if tab === 'shadow'}
  <div class="card">
    <h3>🪞 Shadowing</h3>
    <p class="muted">
      The way interpreters train: hear a phrase, repeat it immediately, no thinking. The mic opens by itself
      after a short countdown.
    </p>
    <label class="muted">
      Material:
      <select bind:value={shadowSource}>
        {#each lessons as l}
          <option value={'lesson:' + l.id}>{l.icon} {l.title} phrases</option>
        {/each}
        {#each dialogues as d}
          <option value={'dialogue:' + d.id}>{d.icon} {d.title} — your lines</option>
        {/each}
      </select>
    </label>
    {#key shadowSource}
      <ShadowDrill phrases={shadowPhrases} />
    {/key}
  </div>
{:else if tab === 'alphabet'}
  <div class="card">
    <h3>🔤 Alphabet Practice</h3>
    <p class="muted">
      Say each letter's name, then a word that uses it — the way Hungarians actually spell things out loud
      ("<span class="hu">bé, mint bicikli</span>" — "B, as in bicycle"). Great for names, addresses and
      spelling over the phone.
    </p>
    <label class="muted">
      Filter:
      <select bind:value={letterFilter}>
        {#each groups as g}
          <option value={g.id}>{g.label}</option>
        {/each}
      </select>
    </label>
    {#each filteredLetters as l}
      {@const phrase = letterPhrase(l)}
      <div class="row letter-row">
        <div class="letter-info">
          <span class="letter-big">{l.letter}</span>
          <div>
            <div><span class="hu">{phrase.hu}</span> <span class="muted">— {phrase.en}</span>
              {#if star(phrase.hu)}<span>⭐</span>{/if}
            </div>
            <div class="muted small">
              letter name: {l.name} ({l.namePron}) · example: {l.example.hu} ({l.example.pron})
            </div>
            {#if l.note}<div class="muted small note">ℹ️ {l.note}</div>{/if}
          </div>
        </div>
        <PronunciationCheck text={phrase.hu} />
      </div>
    {/each}
  </div>
{:else}
  <div class="card">
    <h3>🗣️ Phrases from the lessons</h3>
    <label class="muted">
      Filter:
      <select bind:value={filter}>
        <option value="all">All lessons</option>
        {#each lessons as l}
          <option value={l.id}>{l.icon} {l.title}</option>
        {/each}
      </select>
    </label>
    {#each filtered as p}
      <div class="row">
        <div><span class="hu">{p.hu}</span> <span class="muted">— {p.en}</span>
          {#if star(p.hu)}<span>⭐</span>{/if}
        </div>
        <PronunciationCheck text={p.hu} />
      </div>
    {/each}
  </div>
{/if}

<style>
  .warn {
    background: #fff8e6;
    border-color: #e8d9a0;
  }
  .settings {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem 1.25rem;
  }
  .settings label {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-weight: 600;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-bottom: 1rem;
  }
  .tabs button {
    border: 1px solid var(--border);
    background: var(--white);
    color: var(--ink);
    border-radius: 999px;
    padding: 0.4rem 0.8rem;
    font-weight: 600;
    font-size: 0.9rem;
  }
  .tabs button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--white);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.75rem;
  }
  .chip {
    border: 1px solid var(--border);
    background: var(--white);
    color: var(--muted);
    border-radius: 999px;
    padding: 0.3rem 0.7rem;
    font-weight: 600;
    font-size: 0.88rem;
  }
  .chip.on {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .profile {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .sound {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.1rem;
    border: 2px solid var(--accent);
    background: var(--accent-soft);
    border-radius: 12px;
    padding: 0.5rem 0.8rem;
    text-align: left;
  }
  .sym {
    font-size: 1.4rem;
    font-weight: 800;
    color: var(--accent);
  }
  .row-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .row {
    padding: 0.6rem 0;
    border-bottom: 1px solid var(--border);
  }
  .row:last-child {
    border-bottom: none;
  }
  .syll {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.15rem;
    font-size: 1.2rem;
  }
  .syl {
    font-weight: 600;
  }
  .syl.stressed {
    font-weight: 900;
    color: var(--accent);
    font-size: 1.45rem;
    text-decoration: underline;
    text-decoration-thickness: 3px;
  }
  .dash {
    color: var(--muted);
    padding: 0 0.1rem;
  }
  .syll .muted {
    margin-left: 0.5rem;
    font-size: 0.95rem;
  }
  .level {
    color: #e0a100;
    margin-right: 0.3rem;
    letter-spacing: -0.1em;
  }
  .btn.mini {
    padding: 0.2rem 0.6rem;
    font-size: 0.8rem;
    margin-left: 0.4rem;
  }
  .letter-info {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .letter-big {
    font-size: 1.8rem;
    font-weight: 800;
    color: var(--accent);
    min-width: 2ch;
    text-align: center;
  }
  .note {
    font-style: italic;
  }
  .small {
    font-size: 0.85rem;
  }
  select {
    font: inherit;
    padding: 0.3rem 0.5rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    margin-left: 0.4rem;
  }
</style>
