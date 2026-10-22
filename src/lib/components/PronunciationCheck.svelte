<script>
  import { onDestroy, untrack } from 'svelte';
  import {
    speak,
    speakWords,
    checkPronunciation,
    recognitionAvailable,
    pronunciationFeedback,
    abortListening
  } from '../speech.js';
  import { progress } from '../progress.js';

  /**
   * Record the learner saying `text` and score it, word by word.
   * onresult(result) fires after every scored attempt ({ score, transcript,
   * words, slips }); autoStart opens the mic as soon as the component mounts
   * (shadowing) — never use it where several checks are mounted at once.
   * onerror(message) fires when listening fails.
   */
  let { text, compact = false, onresult = null, onerror = null, autoStart = false } = $props();

  let state = $state('idle'); // idle | listening | done | error
  let result = $state(null); // { transcript, score, words, extra, slips }
  let interim = $state('');
  let error = $state('');
  let attempts = $state(0);
  let best = $state(0);
  let chain = null;

  const supported = recognitionAvailable();

  async function record() {
    if (state === 'listening') return;
    chain?.cancel();
    state = 'listening';
    error = '';
    result = null;
    interim = '';
    try {
      const r = await checkPronunciation(text, { onInterim: (t) => (interim = t) });
      result = r;
      attempts += 1;
      best = Math.max(best, r.score);
      progress.recordPronunciation(text, r.score, r.slips);
      state = 'done';
      onresult?.(r);
    } catch (e) {
      error = e.message;
      state = 'error';
      onerror?.(e.message);
    }
  }

  function wordByWord() {
    chain?.cancel();
    chain = speakWords(text);
  }

  // Auto-start once per mount; untrack so the recording's own state changes don't re-trigger it.
  let autoStarted = false;
  $effect(() => {
    if (autoStart && supported && !autoStarted) {
      autoStarted = true;
      untrack(record);
    }
  });

  onDestroy(() => {
    chain?.cancel();
    if (state === 'listening') abortListening();
  });

  let feedback = $derived(result ? pronunciationFeedback(result.score) : null);
  let hasWords = $derived(Boolean(result?.words?.length));
  let multiWord = $derived(text.trim().split(/\s+/).length > 1);
</script>

<div class="pron" class:compact>
  <button class="btn" onclick={() => { chain?.cancel(); speak(text); }}>🔊 Listen</button>
  {#if multiWord}
    <button class="btn" onclick={wordByWord} title="Hear it one word at a time">🐢 Word by word</button>
  {/if}
  {#if supported}
    <button class="btn primary" onclick={record} disabled={state === 'listening'}>
      {state === 'listening' ? '🎙️ Listening…' : state === 'done' || state === 'error' ? '🎤 Try again' : '🎤 Say it'}
    </button>
  {:else}
    <span class="muted small">🎤 Pronunciation check needs Chrome, Edge or Safari</span>
  {/if}

  {#if state === 'listening'}
    <div class="result live" aria-live="polite">
      <span class="dot"></span>
      {#if interim}<span class="small">{interim}…</span>{:else}<span class="muted small">Speak now</span>{/if}
    </div>
  {:else if state === 'done' && result}
    <div class="result" class:good={feedback.tone === 'good'} class:bad={feedback.tone === 'bad'}>
      <strong>{feedback.emoji} {feedback.label}</strong>
      <span class="score">{Math.round(result.score * 100)}%</span>
      {#if hasWords}
        <div class="words">
          {#each result.words as w}
            <button
              class="word {w.status}"
              onclick={() => speak(w.word)}
              title={w.status === 'ok' ? 'Perfect' : w.status === 'accents' ? `Vowel length — we heard “${w.heard}”` : w.status === 'missing' ? 'We did not hear this word' : `We heard “${w.heard}”`}
            >
              {w.word}{#if w.status === 'wrong' && w.heard}<span class="heard"> → {w.heard}</span>{/if}
            </button>
          {/each}
          {#each result.extra as x}
            <span class="word extra" title="Extra word we heard">+{x}</span>
          {/each}
        </div>
        <div class="muted small">Tap a word to hear it. ✅ right · 🟡 vowel length · 🔴 different sound · ⚪ missing</div>
      {:else if result.transcript}
        <div class="muted small">We heard: „{result.transcript}”</div>
      {/if}
      {#if attempts > 1}
        <div class="muted small">Attempt {attempts} · best {Math.round(best * 100)}%</div>
      {/if}
    </div>
  {:else if state === 'error'}
    <div class="result bad small">{error}</div>
  {/if}
</div>

<style>
  .pron {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin: 0.5rem 0;
  }
  .result {
    flex-basis: 100%;
    padding: 0.5rem 0.75rem;
    border-radius: 10px;
    background: var(--accent-soft);
  }
  .result.good {
    background: var(--good-soft);
  }
  .result.bad {
    background: var(--bad-soft);
  }
  .result.live {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: var(--card);
    border: 1px dashed var(--border);
  }
  .dot {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    background: var(--red);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 0.35; transform: scale(0.85); }
    50% { opacity: 1; transform: scale(1); }
  }
  .score {
    margin-left: 0.5rem;
    font-weight: 700;
  }
  .small {
    font-size: 0.85rem;
  }
  .words {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0.45rem 0 0.25rem;
  }
  .word {
    font: inherit;
    font-weight: 700;
    padding: 0.25rem 0.6rem;
    border-radius: 999px;
    border: 2px solid transparent;
    /* Solid, theme-independent: these chips sit on light cards AND dark reels. */
    background: #fff;
    color: #1a1a1a;
    cursor: pointer;
  }
  .word.ok {
    border-color: var(--green);
  }
  .word.accents {
    border-color: #e0a100;
  }
  .word.wrong {
    border-color: var(--red);
  }
  .word.missing {
    border-style: dashed;
    border-color: var(--muted);
    opacity: 0.7;
  }
  .word.extra {
    opacity: 0.6;
    border-color: var(--border);
    font-weight: 500;
  }
  .heard {
    font-weight: 500;
    color: #6b6b6b;
  }
</style>
