/**
 * Rules of "Grandma's House" (Nagymama háza): one room where the Hungarian is
 * the controls. Every request hinges on one ending (into the box or onto it),
 * and the room does what was understood or said, right or wrong.
 * No DOM here: words, errands, answers and walking. Room.svelte draws it.
 */
import { shuffle } from './../text.js';

/** Six things to carry. acc = the object form, with its article. */
export const ITEMS = {
  alma: { hu: 'alma', acc: 'az almát', the: 'az alma', en: 'apple' },
  kenyer: { hu: 'kenyér', acc: 'a kenyeret', the: 'a kenyér', en: 'bread' },
  kulcs: { hu: 'kulcs', acc: 'a kulcsot', the: 'a kulcs', en: 'key' },
  konyv: { hu: 'könyv', acc: 'a könyvet', the: 'a könyv', en: 'book' },
  sapka: { hu: 'sapka', acc: 'a sapkát', the: 'a sapka', en: 'hat' },
  macska: { hu: 'macska', acc: 'a macskát', the: 'a macska', en: 'cat' }
};

/**
 * Six things to put them in or on. forms[kind][level] is the whole word.
 * x, y is the middle of the front edge on the floor; w, h the front face.
 */
export const BOXES = {
  szekreny: {
    hu: 'szekrény', en: 'cupboard', x: 200, y: 190, w: 130, h: 112,
    forms: {
      put: { in: 'szekrénybe', on: 'szekrényre' },
      where: { in: 'szekrényben', on: 'szekrényen' },
      from: { in: 'szekrényből', on: 'szekrényről' }
    }
  },
  huto: {
    hu: 'hűtő', en: 'fridge', x: 400, y: 190, w: 112, h: 112,
    forms: {
      put: { in: 'hűtőbe', on: 'hűtőre' },
      where: { in: 'hűtőben', on: 'hűtőn' },
      from: { in: 'hűtőből', on: 'hűtőről' }
    }
  },
  lada: {
    hu: 'láda', en: 'chest', x: 600, y: 190, w: 140, h: 80,
    forms: {
      put: { in: 'ládába', on: 'ládára' },
      where: { in: 'ládában', on: 'ládán' },
      from: { in: 'ládából', on: 'ládáról' }
    }
  },
  doboz: {
    hu: 'doboz', en: 'box', x: 200, y: 470, w: 124, h: 78,
    forms: {
      put: { in: 'dobozba', on: 'dobozra' },
      where: { in: 'dobozban', on: 'dobozon' },
      from: { in: 'dobozból', on: 'dobozról' }
    }
  },
  kosar: {
    hu: 'kosár', en: 'basket', x: 400, y: 470, w: 124, h: 76,
    forms: {
      put: { in: 'kosárba', on: 'kosárra' },
      where: { in: 'kosárban', on: 'kosáron' },
      from: { in: 'kosárból', on: 'kosárról' }
    }
  },
  borond: {
    hu: 'bőrönd', en: 'suitcase', x: 600, y: 470, w: 134, h: 78,
    forms: {
      put: { in: 'bőröndbe', on: 'bőröndre' },
      where: { in: 'bőröndben', on: 'bőröndön' },
      from: { in: 'bőröndből', on: 'bőröndről' }
    }
  }
};

/** The three pairs, with every vowel-harmony shape of each ending. */
export const KINDS = {
  put: { in: ['ba', 'be'], on: ['ra', 're'], en: { in: 'into', on: 'onto' } },
  where: { in: ['ban', 'ben'], on: ['n', 'on', 'en', 'ön'], en: { in: 'in', on: 'on' } },
  from: { in: ['ból', 'ből'], on: ['ról', 'ről'], en: { in: 'out of', on: 'off' } }
};

const other = (level) => (level === 'in' ? 'on' : 'in');
const capital = (s) => s[0].toUpperCase() + s.slice(1);

/** Stem + ending as written; a final a/e lengthens (láda → ládába). Wrong harmony stays wrong. */
export function join(stem, ending) {
  return stem.replace(/a$/, 'á').replace(/e$/, 'é') + ending;
}

/** The ending of a box's correct form, e.g. ending('doboz', 'put', 'in') → 'ba'. */
export function ending(box, kind, level) {
  return BOXES[box].forms[kind][level].slice(BOXES[box].hu.length);
}

const FORMS = new Map();
for (const [box, b] of Object.entries(BOXES)) {
  for (const kind of Object.keys(KINDS)) {
    for (const level of ['in', 'on']) FORMS.set(b.forms[kind][level], ending(box, kind, level));
  }
}

/** Split a sentence into [{ text, end }] so the endings that matter can be coloured. */
export function markEndings(sentence) {
  return sentence.split(/([\p{L}]+)/u).filter(Boolean).flatMap((text) => {
    const end = FORMS.get(text);
    return end ? [{ text: text.slice(0, -end.length), end: false }, { text: end, end: true }] : [{ text, end: false }];
  });
}

/** What is said at the start of an errand. In 'say' mode only Peti's question is spoken. */
export function request({ mode, kind, item, box, level }) {
  const i = ITEMS[item];
  const b = BOXES[box];
  const form = b.forms[kind][level];
  if (mode === 'say') {
    if (kind === 'put') return { who: 'peti', hu: 'Mit csináljak?', en: 'What should I do?' };
    if (kind === 'where') return { who: 'peti', hu: `Hol van ${i.the}?`, en: `Where is the ${i.en}?` };
    return { who: 'peti', hu: 'Mit hozzak?', en: 'What should I bring?' };
  }
  const prep = KINDS[kind].en[level];
  if (kind === 'put') return { who: 'nagymama', hu: `Tedd ${i.acc} a ${form}!`, en: `Put the ${i.en} ${prep} the ${b.en}!` };
  if (kind === 'where') {
    return { who: 'nagymama', hu: `${capital(i.the)} a ${form} van. Hozd ide!`, en: `The ${i.en} is ${prep} the ${b.en}. Bring it here!` };
  }
  return { who: 'nagymama', hu: `Hozd ide ${i.acc} a ${form}!`, en: `Bring me the ${i.en} from ${level === 'in' ? 'inside' : 'the top of'} the ${b.en}!` };
}

const PRAISE = [
  { hu: 'Ügyes vagy! Köszönöm!', en: 'Well done! Thank you!' },
  { hu: 'Igen, pontosan oda!', en: 'Yes, exactly there!' },
  { hu: 'Nagyon jó! Köszönöm szépen!', en: 'Very good! Thank you very much!' }
];
export function praise(kind, rng = Math.random) {
  const list = kind === 'put' ? PRAISE : PRAISE.filter((p) => !p.hu.includes('oda'));
  return { who: 'nagymama', ...list[Math.floor(rng() * list.length)] };
}

const notThat = (wanted, got) => ({
  hu: `Ez nem ${ITEMS[wanted].hu}, hanem ${ITEMS[got].hu}.`,
  en: `That isn't ${wanted === 'kenyer' ? 'bread' : `the ${ITEMS[wanted].en}`}, it's the ${ITEMS[got].en}.`
});

/** The player put `item` in/on `box`. null = right; otherwise what Grandma says. */
export function judgePut(errand, item, box, level) {
  if (item !== errand.item) return { who: 'nagymama', ...notThat(errand.item, item) };
  if (box === errand.box && level === errand.level) return null;
  const { put } = KINDS;
  const poor = item === 'macska' && box === 'huto' && level === 'in';
  return {
    who: 'nagymama',
    hu: `${poor ? 'Jaj, szegény macska! ' : ''}Nem a ${BOXES[box].forms.put[level]}! A ${BOXES[errand.box].forms.put[errand.level]}!`,
    en: `${poor ? 'Oh, poor cat! ' : ''}Not ${put.en[level]} the ${BOXES[box].en}! ${capital(put.en[errand.level])} the ${BOXES[errand.box].en}!`
  };
}

/** The player handed Grandma a thing. The look-alike starts at the same box, on the other level. */
export function judgeGive(errand, thing) {
  if (thing.item !== errand.item) return { who: 'nagymama', ...notThat(errand.item, thing.item) };
  if (thing.id === 'target') return null;
  const b = BOXES[errand.box];
  const was = other(errand.level);
  const wanted = b.forms[errand.kind][errand.level];
  const side = { in: 'inside', on: 'on top of' };
  return errand.kind === 'from'
    ? {
        who: 'nagymama',
        hu: `Ez a ${b.forms.where[was]} volt. A ${wanted} kérem!`,
        en: `That one was ${side[was]} the ${b.en}. I'd like the one from ${errand.level === 'in' ? 'inside' : 'the top of'} the ${b.en}!`
      }
    : {
        who: 'nagymama',
        hu: `Nem ez az! A ${wanted} van, nem a ${b.forms.where[was]}.`,
        en: `Not this one! It's ${side[errand.level]} the ${b.en}, not ${side[was]} the ${b.en}.`
      };
}

/** What the player's built sentence says, and what it means to Peti. */
export function say(kind, { item, box, end }) {
  const level = KINDS[kind].in.includes(end) ? 'in' : 'on';
  const word = join(BOXES[box].hu, end);
  const correct = BOXES[box].forms[kind][level];
  const wrap = (w) =>
    kind === 'put' ? `Tedd ${ITEMS[item].acc} a ${w}!`
    : kind === 'where' ? `A ${w} van.`
    : `Hozd ide ${ITEMS[item].acc} a ${w}!`;
  return { level, word, correct, harmony: word === correct, hu: wrap(word), fixed: wrap(correct) };
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const allowed = ({ item, box, level }) => !(item === 'macska' && box === 'huto' && level === 'in');

function makeErrand(mode, kind, level, last, rng) {
  for (;;) {
    const e = { mode, kind, level, item: pick(Object.keys(ITEMS), rng), box: pick(Object.keys(BOXES), rng) };
    if (allowed(e) && e.item !== last?.item && e.box !== last?.box) return e;
  }
}

/** Each pair in turn: three errands to understand, then two to say. Both levels turn up in each half. */
export function buildErrands(rng = Math.random) {
  const out = [];
  for (const kind of Object.keys(KINDS)) {
    const heard = shuffle(['in', 'on', pick(['in', 'on'], rng)], rng);
    const said = shuffle(['in', 'on'], rng);
    for (const level of heard) out.push(makeErrand('do', kind, level, out.at(-1), rng));
    for (const level of said) out.push(makeErrand('say', kind, level, out.at(-1), rng));
  }
  return out;
}

/** A missed ending comes back two errands later with other things, at most twice. */
export function requeue(errands, index, rng = Math.random) {
  const missed = errands[index];
  const again = (missed.again || 0) + 1;
  if (again > 2) return errands;
  const next = { ...makeErrand(missed.mode, missed.kind, missed.level, missed, rng), again };
  const at = Math.min(index + 3, errands.length);
  return [...errands.slice(0, at), next, ...errands.slice(at)];
}

/** Where everything stands when an errand starts: [{ id, item, at, level? }]. */
export function layout(errand, rng = Math.random) {
  const others = shuffle(Object.keys(ITEMS).filter((i) => i !== errand.item), rng).slice(0, 2);
  if (errand.kind === 'put') {
    const three = shuffle([{ id: 'target', item: errand.item }, ...others.map((item) => ({ id: item, item }))], rng);
    return three.map((t, i) => ({ ...t, at: 'rug', level: i }));
  }
  const boxes = shuffle(Object.keys(BOXES).filter((b) => b !== errand.box), rng);
  const things = [{ id: 'target', item: errand.item, at: errand.box, level: errand.level }];
  // "Where is the key?" has one true answer, so there the look-alike stays away.
  if (!(errand.mode === 'say' && errand.kind === 'where')) {
    things.push({ id: 'lookalike', item: errand.item, at: errand.box, level: other(errand.level) });
  }
  others.forEach((item, i) => {
    const level = item === 'macska' ? 'on' : pick(['in', 'on'], rng);
    things.push({ id: item, item, at: boxes[i], level });
  });
  return things;
}

/** The words offered when the player has to say it. */
export function choices(errand, things, rng = Math.random) {
  const wrong = shuffle(Object.keys(BOXES).filter((b) => b !== errand.box), rng).slice(0, 2);
  return {
    items: shuffle([...new Set(things.map((t) => t.item))], rng),
    boxes: shuffle([errand.box, ...wrong], rng),
    ends: [...KINDS[errand.kind].in, ...KINDS[errand.kind].on]
  };
}

/* ---- The room itself ---- */

export const ROOM = { w: 800, h: 560 };
export const SPOTS = {
  nagymama: { x: 715, y: 335, stand: { x: 655, y: 340 } },
  peti: { x: 85, y: 335 },
  start: { x: 560, y: 345 }
};
export const rugSpot = (i) => ({ x: 310 + i * 95, y: 298 });
/** Beside a thing, never in front of it, so what is inside stays in sight. */
export const standAt = (at, level) =>
  at === 'rug' ? { x: rugSpot(level).x - 44, y: rugSpot(level).y + 6 } : { x: BOXES[at].x - BOXES[at].w / 2 - 30, y: BOXES[at].y + 26 };

/** Whether feet can be here. */
export function walkable(x, y) {
  if (x < 30 || x > ROOM.w - 30 || y < 212 || y > ROOM.h - 15) return false;
  if (Math.hypot(x - SPOTS.nagymama.x, (y - SPOTS.nagymama.y) * 1.5) < 38) return false;
  return !Object.values(BOXES).some((b) => Math.abs(x - b.x) < b.w / 2 + 14 && y > b.y - 42 && y < b.y + 14);
}

const clear = (a, b) => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
  for (let i = 1; i < n; i++) if (!walkable(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
};

/** Corner points from a to b round the furniture (breadth-first on a grid, then straightened). */
export function findPath(a, b) {
  if (clear(a, b)) return [b];
  const S = 20;
  const key = (c, r) => c + r * 100;
  const point = (k) => ({ x: (k % 100) * S, y: Math.floor(k / 100) * S });
  const near = (p) => {
    let best = null;
    for (let c = 0; c <= ROOM.w / S; c++) {
      for (let r = 0; r <= ROOM.h / S; r++) {
        const q = { x: c * S, y: r * S };
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if ((!best || d < best.d) && walkable(q.x, q.y) && clear(p, q)) best = { k: key(c, r), d };
      }
    }
    return best.k;
  };
  const from = near(a);
  const to = near(b);
  const came = new Map([[from, null]]);
  const queue = [from];
  while (queue.length && !came.has(to)) {
    const k = queue.shift();
    for (const d of [1, -1, 100, -100, 101, 99, -101, -99]) {
      const p = point(k + d);
      if (!came.has(k + d) && walkable(p.x, p.y) && clear(point(k), p)) {
        came.set(k + d, k);
        queue.push(k + d);
      }
    }
  }
  if (!came.has(to)) return [b];
  const cells = [];
  for (let k = to; k !== null; k = came.get(k)) cells.unshift(point(k));
  cells.push(b);
  const path = [];
  let at = a;
  for (let i = 0; i < cells.length; ) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) if (clear(at, cells[j])) { far = j; break; }
    at = cells[far];
    path.push(at);
    i = far + 1;
  }
  return path;
}
