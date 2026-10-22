import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * speech.js captures window.SpeechRecognition at import time, so every test
 * installs its stubs first and then imports the module fresh.
 */
class FakeRecognition {
  static instances = [];
  constructor() {
    this.started = false;
    this.aborted = false;
    FakeRecognition.instances.push(this);
  }
  start() {
    this.started = true;
    this.onstart?.();
  }
  abort() {
    // Browsers fire onend after abort(); the module must cope with that.
    this.aborted = true;
    this.onend?.();
  }
  /** Simulate the browser delivering results. */
  interim(text) {
    this.onresult?.({ results: [[{ transcript: text }]].map((r) => Object.assign(r, { isFinal: false })) });
  }
  final(alternatives) {
    const r = alternatives.map((transcript) => ({ transcript }));
    r.isFinal = true;
    this.onresult?.({ results: [r] });
  }
}

const spoken = [];
class FakeUtterance {
  constructor(text) {
    this.text = text;
  }
}
const synth = {
  cancel: vi.fn(),
  speak: vi.fn((u) => spoken.push(u)),
  getVoices: () => [
    { name: 'Hungarian', lang: 'hu-HU', voiceURI: 'plain' },
    { name: 'Microsoft Noemi Online (Natural)', lang: 'hu-HU', voiceURI: 'noemi' },
    { name: 'Google magyar', lang: 'hu-HU', voiceURI: 'google' },
    { name: 'English', lang: 'en-GB', voiceURI: 'en' }
  ]
};

async function load() {
  vi.resetModules();
  FakeRecognition.instances = [];
  spoken.length = 0;
  window.SpeechRecognition = FakeRecognition;
  window.speechSynthesis = synth;
  window.SpeechSynthesisUtterance = FakeUtterance;
  return import('./speech.js');
}

describe('speech.js', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    delete window.SpeechRecognition;
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
  });

  it('ranks natural / Google voices above the plain built-in', async () => {
    const { rankVoices, hasHungarianVoice } = await load();
    expect(rankVoices().map((v) => v.voiceURI)).toEqual(['noemi', 'google', 'plain']);
    expect(hasHungarianVoice()).toBe(true);
  });

  it('honours a configured voice and rate', async () => {
    const { speak, configureSpeech, getSpeechPrefs } = await load();
    configureSpeech({ voiceURI: 'plain', rate: 1.1 });
    speak('szia');
    expect(spoken[0].voice.voiceURI).toBe('plain');
    expect(spoken[0].rate).toBe(1.1);
    expect(spoken[0].lang).toBe('hu-HU');
    expect(getSpeechPrefs()).toEqual({ voiceURI: 'plain', rate: 1.1 });
    speak('szia', { rate: 0.5 });
    expect(spoken[1].rate).toBe(0.5);
  });

  it('listen() resolves with the final alternatives and streams interim text', async () => {
    const { listen } = await load();
    const interims = [];
    const { result } = listen({ onInterim: (t) => interims.push(t) });
    const rec = FakeRecognition.instances[0];
    expect(rec.started).toBe(true);
    expect(rec.interimResults).toBe(true);
    expect(rec.maxAlternatives).toBe(5);
    expect(synth.cancel).toHaveBeenCalled();
    rec.interim('jó');
    rec.interim('jó napot');
    rec.final(['jó napot', 'jó napok']);
    await expect(result).resolves.toEqual(['jó napot', 'jó napok']);
    expect(interims).toEqual(['jó', 'jó napot']);
  });

  it('rejects with a friendly message when nothing is heard before the timeout', async () => {
    const { listen } = await load();
    const { result } = listen({ timeoutMs: 1000 });
    const p = expect(result).rejects.toThrow(/No speech detected/);
    vi.advanceTimersByTime(1001);
    await p;
    expect(FakeRecognition.instances[0].aborted).toBe(true);
  });

  it('keeps interim text when the recogniser ends without a final result', async () => {
    const { listen } = await load();
    const { result } = listen();
    const rec = FakeRecognition.instances[0];
    rec.interim('köszönöm');
    rec.onend();
    await expect(result).resolves.toEqual(['köszönöm']);
  });

  it('extends the deadline once speech has started', async () => {
    const { listen } = await load();
    const { result } = listen({ timeoutMs: 1000, maxMs: 5000 });
    const rec = FakeRecognition.instances[0];
    vi.advanceTimersByTime(900);
    rec.onspeechstart();
    vi.advanceTimersByTime(3000); // past the original timeout, within maxMs
    rec.final(['szia']);
    await expect(result).resolves.toEqual(['szia']);
  });

  it('maps recogniser errors to specific messages', async () => {
    const { listen } = await load();
    for (const [code, re] of [
      ['not-allowed', /Microphone access was denied/],
      ['audio-capture', /No microphone/],
      ['network', /internet connection/]
    ]) {
      const { result } = listen();
      const rec = FakeRecognition.instances.at(-1);
      const p = expect(result).rejects.toThrow(re);
      rec.onerror({ error: code });
      await p;
    }
  });

  it('only one recogniser runs at a time', async () => {
    const { listen, abortListening } = await load();
    const first = listen();
    const second = listen();
    expect(FakeRecognition.instances[0].aborted).toBe(true);
    await expect(first.result).rejects.toThrow();
    abortListening();
    expect(FakeRecognition.instances[1].aborted).toBe(true);
    await expect(second.result).rejects.toThrow();
  });

  it('checkPronunciation picks the best alternative and grades Hungarian per word', async () => {
    const { checkPronunciation } = await load();
    const p = checkPronunciation('Jó napot kívánok');
    FakeRecognition.instances[0].final(['jó napot', 'jo napot kivanok']);
    const r = await p;
    expect(r.transcript).toBe('jo napot kivanok');
    expect(r.words.map((w) => w.status)).toEqual(['accents', 'ok', 'accents']);
    expect(r.score).toBeGreaterThan(0.85);
    expect(r.alternatives).toHaveLength(2);
  });

  it('checkPronunciation falls back to plain similarity for English', async () => {
    const { checkPronunciation } = await load();
    const p = checkPronunciation('cheese', { lang: 'en-US' });
    FakeRecognition.instances[0].final(['cheese']);
    const r = await p;
    expect(r.score).toBe(1);
    expect(r.words).toEqual([]);
    expect(FakeRecognition.instances[0].lang).toBe('en-US');
  });

  it('speakWords chains one utterance per word and stops when another speak() cuts in', async () => {
    const { speakWords, speak } = await load();
    speakWords('Jó napot kívánok', { gapMs: 100 });
    expect(spoken.map((u) => u.text)).toEqual(['jó']);
    spoken[0].onend();
    vi.advanceTimersByTime(100);
    expect(spoken.map((u) => u.text)).toEqual(['jó', 'napot']);
    speak('valami más'); // learner tapped Listen: the chain must stop
    spoken[1].onend();
    vi.advanceTimersByTime(5000);
    expect(spoken.map((u) => u.text)).toEqual(['jó', 'napot', 'valami más']);
  });

  it('speakWords falls back to a timer when onend never fires', async () => {
    const { speakWords } = await load();
    const chain = speakWords('egy kettő', { gapMs: 50, rate: 1 });
    vi.advanceTimersByTime(2000);
    expect(spoken.map((u) => u.text)).toEqual(['egy', 'kettő']);
    chain.cancel();
  });
});
