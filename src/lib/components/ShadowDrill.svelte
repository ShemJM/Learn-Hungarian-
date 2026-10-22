<script>
  import { onDestroy } from 'svelte';
  import { speak, recognitionAvailable, abortListening } from '../speech.js';
  import { SPOKEN_OK } from '../stats.js';
  import PronunciationCheck from './PronunciationCheck.svelte';

  /**
   * Shadowing: the app says a phrase, counts down, opens the mic by itself,
   * scores you, and moves on. Phrases: [{ hu, en }].
   */
  let { phrases = [], countdownMs = 2500 } = $props();

  let phase = $state('ready'); // ready | speaking | countdown | listening | shown | done
  let index = $state(0);
  let countdown = $state(0);
  let results = $state([]); // { hu, score }
  let timer = null;
  let fallback = null;
  let auto = $state(true); // false after a not-allowed error (iOS wants a tap per start)

  const supported = recognitionAvailable();
  let current = $derived(phrases[index]);
  let passed = $derived(results.filter((r) => r.score >= SPOKEN_OK).length);

  function clear() {
    clearTimeout(timer);
    clearTimeout(fallback);
    timer = fallback = null;
  }

  function start() {
    results = [];
    index = 0;
    phase = 'ready';
    play();
  }

  function play() {
    clear();
    if (!current) {
      phase = 'done';
      return;
    }
    phase = 'speaking';
    let moved = false;
    const go = () => {
      if (moved) return;
      moved = true;
      beginCountdown();
    };
    speak(current.hu, { onend: go });
    fallback = setTimeout(go, 400 + current.hu.length * 90);
  }

  function beginCountdown() {
    clear();
    phase = 'countdown';
    countdown = Math.ceil(countdownMs / 1000);
    const tick = () => {
      countdown -= 1;
      if (countdown <= 0) phase = 'listening';
      else timer = setTimeout(tick, 1000);
    };
    timer = setTimeout(tick, 1000);
  }

  function onResult(r) {
    results = [...results, { hu: current.hu, score: r.score }];
    phase = 'shown';
    if (auto) timer = setTimeout(next, 1800);
  }

  function onError(message) {
    // Safari refuses to start the mic without a fresh tap: fall back to manual.
    if (/denied|not-allowed/i.test(message)) auto = false;
    phase = 'shown';
  }

  function next() {
    clear();
    index += 1;
    play();
  }

  function stop() {
    clear();
    abortListening();
    window.speechSynthesis?.cancel();
    phase = 'ready';
  }

  onDestroy(stop);
</script>

<div class="shadow">
  {#if phase === 'ready'}
    <p class="muted">
      Listen, wait for the beep-count, repeat straight away — the mic opens by itself. {phrases.length} phrases.
    </p>
    <button class="btn primary" onclick={start} disabled={!supported || !phrases.length}>▶️ Start shadowing</button>
    {#if !supported}<span class="muted small">Needs speech recognition (Chrome, Edge or Safari).</span>{/if}
  {:else if phase === 'done'}
    <h3>🎉 Done — {passed} / {results.length} at {Math.round(SPOKEN_OK * 100)}%+</h3>
    <ul class="results">
      {#each results as r}
        <li><span class="hu">{r.hu}</span> <span class:good={r.score >= SPOKEN_OK} class:bad={r.score < 0.45}>{Math.round(r.score * 100)}%</span></li>
      {/each}
    </ul>
    <button class="btn primary" onclick={start}>🔁 Again</button>
  {:else}
    <div class="head">
      <span class="muted">{index + 1} / {phrases.length}</span>
      <button class="btn" onclick={stop}>✕ Stop</button>
    </div>
    <p class="hu big">{current.hu}</p>
    <p class="muted">{current.en}</p>
    {#if phase === 'speaking'}
      <div class="status">🔊 Listen…</div>
    {:else if phase === 'countdown'}
      <div class="status count">{countdown}</div>
    {:else if phase === 'listening' || phase === 'shown'}
      {#key index}
        <PronunciationCheck text={current.hu} autoStart={phase === 'listening' && auto} onresult={onResult} onerror={onError} />
      {/key}
      {#if phase === 'shown'}
        <button class="btn primary" onclick={next}>Next →</button>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .big {
    font-size: 1.5rem;
    margin: 0.5rem 0 0.1rem;
  }
  .status {
    font-weight: 700;
    margin: 0.5rem 0;
  }
  .count {
    font-size: 2.5rem;
    color: var(--accent);
  }
  .results {
    list-style: none;
    padding: 0;
  }
  .results li {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    border-bottom: 1px solid var(--border);
  }
  .good {
    color: var(--good);
    font-weight: 700;
  }
  .bad {
    color: var(--bad);
  }
  .small {
    font-size: 0.85rem;
  }
</style>
