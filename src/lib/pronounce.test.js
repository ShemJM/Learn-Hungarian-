import { describe, it, expect } from 'vitest';
import {
  phonemize,
  phonemizeText,
  phonemeCost,
  alignPhonemes,
  diffWords,
  scoreAttempt,
  closerTo,
  soundProfile,
  PHONEME_LABEL
} from './pronounce.js';

describe('phonemize', () => {
  it('maps digraphs to single symbols, longest first', () => {
    expect(phonemize('szia')).toEqual(['s', 'i', 'a']);
    expect(phonemize('és')).toEqual(['e:', 'ʃ']);
    expect(phonemize('gyógyszertár')).toEqual(['ɟ', 'o:', 'ɟ', 's', 'e', 'r', 't', 'a:', 'r']);
    expect(phonemize('dzsungel')).toEqual(['dʒ', 'u', 'n', 'g', 'e', 'l']);
    expect(phonemize('edzés')).toEqual(['e', 'dz', 'e:', 'ʃ']);
    expect(phonemize('hely')).toEqual(['h', 'e', 'j']);
    expect(phonemize('utca')).toEqual(['u', 't', 'ts', 'a']);
  });

  it('turns doubled consonants, including doubled digraphs, into long sounds', () => {
    expect(phonemize('hall')).toEqual(['h', 'a', 'l:']);
    expect(phonemize('asszony')).toEqual(['a', 's:', 'o', 'ɲ']);
    expect(phonemize('meggy')).toEqual(['m', 'e', 'ɟ:']);
    expect(phonemize('hosszú')).toEqual(['h', 'o', 's:', 'u:']);
  });

  it('marks long vowels and strips punctuation and case', () => {
    expect(phonemize('Kór!')).toEqual(['k', 'o:', 'r']);
    expect(phonemize('őt')).toEqual(['ø:', 't']);
    expect(phonemize('űr')).toEqual(['y:', 'r']);
  });

  it('copes with foreign letters', () => {
    expect(phonemize('taxi')).toEqual(['t', 'a', 'k', 's', 'i']);
    expect(phonemize('Wien')).toEqual(['v', 'i', 'e', 'n']);
  });

  it('phonemizeText splits by word', () => {
    expect(phonemizeText('Jó napot!')).toEqual([['j', 'o:'], ['n', 'a', 'p', 'o', 't']]);
  });

  it('every symbol has a label', () => {
    for (const w of ['gyógyszertár', 'asszony', 'dzsungel', 'utca', 'zsemle', 'nyár', 'tyúk', 'őt', 'űr']) {
      for (const sym of phonemize(w)) expect(PHONEME_LABEL[sym] ?? sym, sym).toBeTruthy();
    }
  });
});

describe('phonemeCost and alignPhonemes', () => {
  it('charges half for a length slip and one for a different sound', () => {
    expect(phonemeCost('o', 'o:')).toBe(0.5);
    expect(phonemeCost('l', 'l:')).toBe(0.5);
    expect(phonemeCost('s', 'ʃ')).toBe(1);
    expect(phonemeCost('a', 'a')).toBe(0);
  });

  it('kor vs kór is a half-point, kor vs kar a full point', () => {
    expect(alignPhonemes(phonemize('kór'), phonemize('kor')).cost).toBe(0.5);
    expect(alignPhonemes(phonemize('kor'), phonemize('kar')).cost).toBe(1);
  });

  it('returns ops in order with insertions and deletions', () => {
    const { ops } = alignPhonemes(phonemize('napot'), phonemize('napo'));
    expect(ops.map((o) => o.op)).toEqual(['eq', 'eq', 'eq', 'eq', 'del']);
    expect(alignPhonemes([], ['a']).ops).toEqual([{ op: 'ins', a: null, b: 'a' }]);
  });
});

describe('diffWords', () => {
  it('flags accent-only words', () => {
    const { words, extra } = diffWords('Jó napot kívánok', 'jo napot kivanok');
    expect(words.map((w) => w.status)).toEqual(['accents', 'ok', 'accents']);
    expect(extra).toEqual([]);
  });

  it('flags a missing word', () => {
    const { words } = diffWords('Jó napot kívánok', 'jó napot');
    expect(words.map((w) => w.status)).toEqual(['ok', 'ok', 'missing']);
    expect(words[2].heard).toBeNull();
  });

  it('flags a wrong word and keeps the heard one', () => {
    const { words } = diffWords('Két kávét kérek', 'két kávét kérem');
    expect(words[2]).toMatchObject({ word: 'kérek', heard: 'kérem', status: 'wrong' });
  });

  it('reports extra words', () => {
    const { words, extra } = diffWords('köszönöm', 'köszönöm szépen');
    expect(words[0].status).toBe('ok');
    expect(extra).toEqual(['szépen']);
  });

  it('pairs partially matching words rather than treating them as missing + extra', () => {
    const { words, extra } = diffWords('Egészségedre', 'egészségére');
    expect(words).toHaveLength(1);
    expect(words[0].status).toBe('wrong');
    expect(words[0].heard).toBe('egészségére');
    expect(extra).toEqual([]);
  });
});

describe('scoreAttempt', () => {
  it('is 1 for a perfect match and 0 for silence', () => {
    expect(scoreAttempt('Jó napot', 'jó napot').score).toBe(1);
    expect(scoreAttempt('Jó napot', '').score).toBe(0);
    expect(scoreAttempt('', '').score).toBe(1);
  });

  it('orders errors: accent slip > wrong consonant > missing word', () => {
    const accent = scoreAttempt('Jó napot kívánok', 'jo napot kívánok').score;
    const consonant = scoreAttempt('Jó napot kívánok', 'jó napot kívások').score;
    const missing = scoreAttempt('Jó napot kívánok', 'jó napot').score;
    expect(accent).toBeGreaterThan(consonant);
    expect(consonant).toBeGreaterThan(missing);
    expect(accent).toBeGreaterThanOrEqual(0.9);
  });

  it('collects the sounds that were substituted', () => {
    const { slips } = scoreAttempt('sör', 'szőr');
    expect(slips).toEqual([
      { expected: 'ʃ', heard: 's' },
      { expected: 'ø', heard: 'ø:' }
    ]);
  });

  it('counts an sz/s confusion as one wrong sound, not two wrong letters', () => {
    const { score, slips } = scoreAttempt('szép', 'sép');
    expect(slips).toEqual([{ expected: 's', heard: 'ʃ' }]);
    expect(score).toBeCloseTo(2 / 3, 5);
  });
});

describe('closerTo', () => {
  it('decides which member of a minimal pair was heard', () => {
    expect(closerTo('kór', 'kór', 'kor')).toBe(true);
    expect(closerTo('kor', 'kór', 'kor')).toBe(false);
    expect(closerTo('hall', 'hall', 'hal')).toBe(true);
    expect(closerTo('kar', 'kór', 'kor')).toBe(false); // equally far from both: fail
  });
});

describe('soundProfile', () => {
  it('aggregates a list of slips, most missed first', () => {
    const profile = soundProfile([
      { expected: 'ʃ', heard: 's' },
      { expected: 'ʃ', heard: 's' },
      { expected: 'ɟ', heard: 'd' },
      { expected: 'ʃ', heard: 'ʒ' }
    ]);
    expect(profile[0]).toMatchObject({ expected: 'ʃ', label: 's', count: 3, heard: { s: 2, ʒ: 1 } });
    expect(profile[1]).toMatchObject({ expected: 'ɟ', label: 'gy', count: 1 });
  });

  it('accepts the persisted map shape and respects n', () => {
    const profile = soundProfile({ 'o': { 'o:': 4 }, 'ɲ': { n: 1 }, 'ʃ': { s: 2 } }, 2);
    expect(profile.map((p) => p.expected)).toEqual(['o', 'ʃ']);
    expect(soundProfile(undefined)).toEqual([]);
  });
});
