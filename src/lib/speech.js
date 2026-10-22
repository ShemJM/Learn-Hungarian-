/**
 * Audio (text-to-speech) and pronunciation checking (speech recognition)
 * built on the Web Speech API. Both prefer a Hungarian (hu-HU) voice.
 *
 * Scoring for Hungarian goes through pronounce.js (phoneme-aware, per-word
 * verdicts); other languages fall back to the plain text similarity.
 */
import { similarity, normalize } from './text.js';
import { scoreAttempt } from './pronounce.js';

/** Learner-chosen voice and speed; kept here (not in the store) so this module stays test-stubbable. */
const prefs = { voiceURI: null, rate: 0.85 };

let cachedVoice = null;

/**
 * Hungarian voices, best first: "natural"/online voices beat the robotic
 * built-ins, and Google / Microsoft voices beat anonymous ones.
 */
export function rankVoices() {
  const voices = (typeof window !== 'undefined' && window.speechSynthesis?.getVoices?.()) || [];
  const score = (v) =>
    (/natural|online|neural/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/microsoft/i.test(v.name) ? 1 : 0);
  return voices
    .filter((v) => v.lang?.toLowerCase().startsWith('hu') || v.name?.toLowerCase().includes('hungar'))
    .sort((a, b) => score(b) - score(a));
}

function pickHungarianVoice() {
  if (cachedVoice) return cachedVoice;
  const ranked = rankVoices();
  cachedVoice = (prefs.voiceURI && ranked.find((v) => v.voiceURI === prefs.voiceURI)) || ranked[0] || null;
  return cachedVoice;
}

/** Apply the learner's voice / speed choice (synced from progress.speechPrefs by App.svelte). */
export function configureSpeech({ voiceURI, rate } = {}) {
  if (voiceURI !== undefined && voiceURI !== prefs.voiceURI) {
    prefs.voiceURI = voiceURI;
    cachedVoice = null;
  }
  if (typeof rate === 'number' && rate > 0) prefs.rate = rate;
}

export function getSpeechPrefs() {
  return { ...prefs };
}

// Voice lists often load asynchronously.
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickHungarianVoice();
  };
}

export function ttsAvailable() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Bumped by every speak(); a word-by-word chain stops when it is no longer current. */
let generation = 0;
/** Chrome garbage-collects utterances that are not referenced, and then never fires onend. */
const live = new Set();

/**
 * Speak Hungarian text aloud. rate < 1 slows it down for learners (defaults
 * to the learner's chosen speed). `onend` fires when the utterance finishes
 * (or errors) — callers must still keep a fallback timer, because browsers do
 * not reliably fire it.
 */
export function speak(text, { rate = prefs.rate, onend = null } = {}) {
  if (!ttsAvailable()) return false;
  generation += 1;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'hu-HU';
  utterance.rate = rate;
  live.add(utterance);
  utterance.onend = utterance.onerror = () => {
    live.delete(utterance);
    onend?.();
  };
  const voice = pickHungarianVoice();
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
  return true;
}

/** Rough speaking time, for the fallback timer when onend never arrives. */
function utteranceMs(text, rate) {
  return 250 + (80 * text.length) / rate;
}

/**
 * Speak a phrase one word at a time with a gap between words — for hearing
 * where one word ends and the next begins. Returns { cancel }. Any other
 * speak() call cancels the chain.
 */
export function speakWords(text, { gapMs = 350, rate = prefs.rate } = {}) {
  const words = normalize(text).split(' ').filter(Boolean);
  let cancelled = false;
  let timer = null;
  const step = (i) => {
    if (cancelled || i >= words.length) return;
    let next = () => {
      next = () => {};
      clearTimeout(timer);
      if (cancelled || generation !== gen) return;
      timer = setTimeout(() => step(i + 1), gapMs);
    };
    speak(words[i], { rate, onend: () => next() });
    const gen = generation;
    timer = setTimeout(() => next(), utteranceMs(words[i], rate));
  };
  step(0);
  return {
    cancel() {
      cancelled = true;
      clearTimeout(timer);
    }
  };
}

export function hasHungarianVoice() {
  return Boolean(pickHungarianVoice());
}

const SpeechRecognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export function recognitionAvailable() {
  return Boolean(SpeechRecognition);
}

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone access was denied — allow the microphone for this site and try again.',
  'service-not-allowed': 'Microphone access was denied — allow the microphone for this site and try again.',
  'no-speech': 'No speech detected — try again, a little closer to the microphone.',
  'audio-capture': 'No microphone was found. Plug one in or check your browser permissions.',
  network: 'Speech recognition needs an internet connection — check your network and try again.',
  aborted: 'Listening was cancelled.'
};

/** The one recogniser allowed to run at a time (the reels feed mounts neighbouring reels). */
let current = null;

/** Stop any recogniser that is listening right now. */
export function abortListening() {
  if (current) {
    const rec = current;
    current = null;
    try {
      rec.abort();
    } catch {
      /* already stopped */
    }
  }
}

/**
 * Listen once for Hungarian speech.
 * Returns { result, abort }: `result` resolves with the recogniser's
 * alternatives (best first) or rejects with an Error whose message describes
 * the failure. onInterim(text) streams what is being heard so far.
 *
 * timeoutMs: how long to wait for speech to START; maxMs: how long an
 * utterance may run once speech has started.
 */
export function listen({ lang = 'hu-HU', timeoutMs = 8000, maxMs = 15000, onInterim = null, onStart = null } = {}) {
  let rec = null;
  const result = new Promise((resolve, reject) => {
    if (!SpeechRecognition) {
      reject(new Error('Speech recognition is not supported in this browser. Try Chrome, Edge or Safari.'));
      return;
    }
    abortListening();
    // Stop any autoplaying audio first, or the mic transcribes the app's own voice.
    window.speechSynthesis?.cancel();
    rec = new SpeechRecognition();
    current = rec;
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let settled = false;
    let timer = null;
    let interim = '';
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (current === rec) current = null;
      fn(value);
    };
    const arm = (ms, message) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          rec.abort();
        } catch {
          /* ignore */
        }
        // If we already heard something, that is better than nothing.
        if (interim) finish(resolve, [interim]);
        else finish(reject, new Error(message));
      }, ms);
    };
    arm(timeoutMs, ERROR_MESSAGES['no-speech']);
    rec.onstart = () => onStart?.();
    rec.onspeechstart = rec.onsoundstart = () => arm(maxMs, 'That ran long — try a shorter attempt.');
    rec.onresult = (e) => {
      if (settled) return;
      const last = e.results[e.results.length - 1];
      if (last.isFinal) {
        finish(resolve, Array.from(last).map((r) => r.transcript));
      } else {
        interim = Array.from(e.results).map((r) => r[0]?.transcript ?? '').join(' ').trim();
        onInterim?.(interim);
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'no-speech' && interim) return finish(resolve, [interim]);
      finish(reject, new Error(ERROR_MESSAGES[e.error] || `Recognition error: ${e.error}`));
    };
    rec.onend = () => {
      // Android often ends without ever flagging a result as final.
      if (interim) finish(resolve, [interim]);
      else finish(reject, new Error(ERROR_MESSAGES['no-speech']));
    };
    try {
      rec.start();
    } catch (err) {
      finish(reject, new Error(`Could not start listening: ${err.message}`));
    }
  });
  return {
    result,
    abort() {
      if (rec && current === rec) abortListening();
    }
  };
}

/** Listen once and resolve with the transcript alternatives (back-compat wrapper). */
export function listenOnce(opts = {}) {
  return listen(opts).result;
}

/**
 * Record one utterance and score it against the target phrase.
 * Resolves { transcript, score, words, extra, slips, alternatives } for the
 * alternative that scores best. Hungarian targets get per-word verdicts
 * and sound slips; other languages only a score.
 */
export async function checkPronunciation(target, { lang = 'hu-HU', ...listenOpts } = {}) {
  const alternatives = await listen({ lang, ...listenOpts }).result;
  const hungarian = lang.toLowerCase().startsWith('hu');
  let best = null;
  for (const transcript of alternatives) {
    const graded = hungarian
      ? scoreAttempt(target, transcript)
      : { score: similarity(transcript, target), words: [], extra: [], slips: [] };
    if (!best || graded.score > best.score) best = { transcript, ...graded };
  }
  return { ...(best || { transcript: '', score: 0, words: [], extra: [], slips: [] }), alternatives };
}

/** Human feedback for a pronunciation score. */
export function pronunciationFeedback(score) {
  if (score >= 0.9) return { label: 'Tökéletes! (Perfect!)', emoji: '🌟', tone: 'good' };
  if (score >= 0.7) return { label: 'Nagyon jó! (Very good!)', emoji: '✅', tone: 'good' };
  if (score >= 0.45) return { label: 'Majdnem! (Almost!) Listen and try again.', emoji: '🙂', tone: 'mid' };
  return { label: 'Próbáld újra! (Try again!) Listen carefully first.', emoji: '🔁', tone: 'bad' };
}
