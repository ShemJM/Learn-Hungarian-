/**
 * Phoneme-aware pronunciation scoring. Pure functions, no browser APIs.
 *
 * The speech recogniser gives us text; we turn both the target and the
 * transcript into rough phoneme strings and align them, so that:
 *   - a digraph (sz, gy, ny…) is ONE unit, not two letters;
 *   - a vowel-length slip (kor/kór) or a consonant-length slip (hal/hall)
 *     costs half a point, a wrong sound costs a full point;
 *   - the learner is told WHICH word went wrong, and which sounds they keep
 *     confusing (the "tricky sounds" profile).
 *
 * Symbols are plain strings; a long sound carries a trailing ':' — 'a' / 'a:'
 * (a / á), 'ø' / 'ø:' (ö / ő), 't' / 't:' (t / tt). Consonant spellings map
 * as: s→ʃ, sz→s, c→ts, cs→tʃ, dz, dzs→dʒ, gy→ɟ, j/ly→j, ny→ɲ, ty→c, zs→ʒ.
 */
import { normalize } from './text.js';

/** How a symbol is spelled in Hungarian, for showing the learner. */
export const PHONEME_LABEL = {
  a: 'a', 'a:': 'á', e: 'e', 'e:': 'é', i: 'i', 'i:': 'í', o: 'o', 'o:': 'ó',
  ø: 'ö', 'ø:': 'ő', u: 'u', 'u:': 'ú', y: 'ü', 'y:': 'ű',
  ʃ: 's', s: 'sz', ts: 'c', tʃ: 'cs', dz: 'dz', dʒ: 'dzs', ɟ: 'gy', j: 'j / ly', ɲ: 'ny', c: 'ty', ʒ: 'zs'
};

/** Written letter (longest first) → symbol. */
const LETTERS = [
  ['dzs', 'dʒ'],
  ['cs', 'tʃ'], ['dz', 'dz'], ['gy', 'ɟ'], ['ly', 'j'], ['ny', 'ɲ'], ['sz', 's'], ['ty', 'c'], ['zs', 'ʒ'],
  ['ch', 'h'],
  ['á', 'a:'], ['é', 'e:'], ['í', 'i:'], ['ó', 'o:'], ['ö', 'ø'], ['ő', 'ø:'], ['ú', 'u:'], ['ü', 'y'], ['ű', 'y:'],
  ['s', 'ʃ'], ['c', 'ts'], ['j', 'j'], ['w', 'v'], ['y', 'i']
];

/** Doubled digraphs are written by doubling only the first letter: ssz = sz+sz. */
const GEMINATES = [
  ['ddzs', 'dzsdzs'], ['ccs', 'cscs'], ['ddz', 'dzdz'], ['ggy', 'gygy'], ['lly', 'lyly'],
  ['nny', 'nyny'], ['ssz', 'szsz'], ['tty', 'tyty'], ['zzs', 'zszs']
];

const VOWELS = new Set(['a', 'e', 'i', 'o', 'ø', 'u', 'y']);

/** Base symbol without the length mark. */
function base(sym) {
  return sym.endsWith(':') ? sym.slice(0, -1) : sym;
}

export function isVowel(sym) {
  return VOWELS.has(base(sym));
}

/** Phoneme symbols for one word (any spaces/punctuation are stripped). */
export function phonemize(word) {
  let w = normalize(word).replace(/\s+/g, '');
  for (const [written, expanded] of GEMINATES) w = w.split(written).join(expanded);
  const out = [];
  let i = 0;
  while (i < w.length) {
    let matched = false;
    for (const [written, sym] of LETTERS) {
      if (w.startsWith(written, i)) {
        out.push(sym);
        i += written.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      const ch = w[i];
      if (ch === 'x') out.push('k', 's');
      else if (ch === 'q') out.push('k', 'v');
      else out.push(ch);
      i += 1;
    }
  }
  // Identical adjacent consonants are one long consonant: ll → l:, szsz → s:.
  const merged = [];
  for (const sym of out) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && prev === sym && !isVowel(sym) && !sym.endsWith(':')) merged[merged.length - 1] = sym + ':';
    else merged.push(sym);
  }
  return merged;
}

/** Phonemes per word of a phrase. */
export function phonemizeText(text) {
  return normalize(text).split(' ').filter(Boolean).map(phonemize);
}

/** 0 same, 0.5 same sound differing only in length, 1 different sound. */
export function phonemeCost(a, b) {
  if (a === b) return 0;
  if (base(a) === base(b)) return 0.5;
  return 1;
}

/**
 * Align two phoneme arrays. Returns { cost, ops } where ops are
 * { op: 'eq'|'sub'|'del'|'ins', a, b } in order (a = target, b = heard).
 */
export function alignPhonemes(a, b) {
  const n = a.length;
  const m = b.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) d[i][0] = i;
  for (let j = 1; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + phonemeCost(a[i - 1], b[j - 1]));
    }
  }
  const ops = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + phonemeCost(a[i - 1], b[j - 1])) {
      ops.push({ op: a[i - 1] === b[j - 1] ? 'eq' : 'sub', a: a[i - 1], b: b[j - 1] });
      i--;
      j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ops.push({ op: 'del', a: a[i - 1], b: null });
      i--;
    } else {
      ops.push({ op: 'ins', a: null, b: b[j - 1] });
      j--;
    }
  }
  return { cost: d[n][m], ops: ops.reverse() };
}

function statusOf(ops) {
  if (ops.every((o) => o.op === 'eq')) return 'ok';
  if (ops.every((o) => o.op === 'eq' || (o.op === 'sub' && phonemeCost(o.a, o.b) === 0.5))) return 'accents';
  return 'wrong';
}

/**
 * Word-by-word comparison of what was said against the target phrase.
 * Returns { words: [{ word, heard, status, ops }], extra: [heard words that
 * match nothing] }. status: ok | accents | wrong | missing.
 */
export function diffWords(target, transcript) {
  const tw = normalize(target).split(' ').filter(Boolean);
  const hw = normalize(transcript).split(' ').filter(Boolean);
  const tp = tw.map(phonemize);
  const hp = hw.map(phonemize);
  // Pairwise word costs, computed once (normalised so a bad pair costs < del + ins).
  const cell = tp.map((a) => hp.map((b) => alignPhonemes(a, b)));
  const cost = (i, j) => cell[i][j].cost / Math.max(tp[i].length, hp[j].length, 1);
  const n = tw.length;
  const m = hw.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) d[i][0] = i;
  for (let j = 1; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost(i - 1, j - 1));
    }
  }
  const words = [];
  const extra = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(d[i][j] - (d[i - 1][j - 1] + cost(i - 1, j - 1))) < 1e-9) {
      const { ops } = cell[i - 1][j - 1];
      words.push({ word: tw[i - 1], heard: hw[j - 1], status: statusOf(ops), ops });
      i--;
      j--;
    } else if (i > 0 && Math.abs(d[i][j] - (d[i - 1][j] + 1)) < 1e-9) {
      words.push({ word: tw[i - 1], heard: null, status: 'missing', ops: tp[i - 1].map((a) => ({ op: 'del', a, b: null })) });
      i--;
    } else {
      extra.push(hw[j - 1]);
      j--;
    }
  }
  return { words: words.reverse(), extra: extra.reverse() };
}

/**
 * Score an attempt 0..1 (1 = perfect), with per-word verdicts and the sound
 * substitutions the learner made. Same 1 − distance/length shape as
 * text.similarity(), so the usual 0.9 / 0.7 / 0.45 bands still apply.
 */
export function scoreAttempt(target, transcript) {
  const { words, extra } = diffWords(target, transcript);
  const total = words.reduce((s, w) => s + (w.heard === null ? w.ops.length : phonemize(w.word).length), 0);
  if (!total) return { score: normalize(transcript) ? 0 : 1, words, extra, slips: [] };
  let dist = 0;
  const slips = [];
  for (const w of words) {
    for (const o of w.ops) {
      if (o.op === 'eq') continue;
      if (o.op === 'sub') {
        dist += phonemeCost(o.a, o.b);
        slips.push({ expected: o.a, heard: o.b });
      } else dist += 1;
    }
  }
  for (const x of extra) dist += phonemize(x).length;
  return { score: Math.max(0, Math.min(1, 1 - dist / total)), words, extra, slips };
}

/** Was what we heard closer to `target` than to its minimal-pair partner? Ties fail. */
export function closerTo(heard, target, partner) {
  const h = phonemize(heard);
  return alignPhonemes(h, phonemize(target)).cost < alignPhonemes(h, phonemize(partner)).cost;
}

/**
 * Aggregate slips into the learner's trickiest sounds, most-missed first.
 * Accepts either a list of { expected, heard } or the persisted map
 * { expected: { heard: count } }.
 */
export function soundProfile(slips, n = 5) {
  const map = {};
  if (Array.isArray(slips)) {
    for (const { expected, heard } of slips) {
      map[expected] ??= {};
      map[expected][heard] = (map[expected][heard] || 0) + 1;
    }
  } else {
    for (const [expected, heards] of Object.entries(slips || {})) map[expected] = { ...heards };
  }
  return Object.entries(map)
    .map(([expected, heard]) => ({
      expected,
      label: PHONEME_LABEL[expected] ?? expected,
      count: Object.values(heard).reduce((a, b) => a + b, 0),
      heard
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}
