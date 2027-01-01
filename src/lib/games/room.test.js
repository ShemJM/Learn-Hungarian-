import { describe, it, expect } from 'vitest';
import {
  BOXES, ITEMS, KINDS, SPOTS, buildErrands, choices, ending, findPath, join, judgeGive, judgePut,
  layout, markEndings, request, requeue, rugSpot, say, standAt, walkable
} from './room.js';

const put = { mode: 'do', kind: 'put', item: 'kulcs', box: 'doboz', level: 'in' };

describe("Grandma's House", () => {
  it('has an ending from the right pair for every box, and builds the same word from it', () => {
    for (const [id, b] of Object.entries(BOXES)) {
      for (const kind of Object.keys(KINDS)) {
        for (const level of ['in', 'on']) {
          const end = ending(id, kind, level);
          expect(KINDS[kind][level]).toContain(end);
          expect(join(b.hu, end)).toBe(b.forms[kind][level]);
        }
      }
    }
  });

  it('asks in Hungarian and answers by what was done', () => {
    expect(request(put).hu).toBe('Tedd a kulcsot a dobozba!');
    expect(judgePut(put, 'kulcs', 'doboz', 'in')).toBeNull();
    expect(judgePut(put, 'kulcs', 'doboz', 'on').hu).toBe('Nem a dobozra! A dobozba!');
    expect(judgePut(put, 'alma', 'doboz', 'in').hu).toBe('Ez nem kulcs, hanem alma.');
    const from = { ...put, kind: 'from' };
    expect(judgeGive(from, { id: 'target', item: 'kulcs' })).toBeNull();
    expect(judgeGive(from, { id: 'lookalike', item: 'kulcs' }).hu).toBe('Ez a dobozon volt. A dobozból kérem!');
  });

  it('understands a wrong vowel but knows the right word', () => {
    expect(say('put', { item: 'kulcs', box: 'doboz', end: 'be' })).toMatchObject({
      level: 'in', harmony: false, hu: 'Tedd a kulcsot a dobozbe!', fixed: 'Tedd a kulcsot a dobozba!'
    });
    expect(say('where', { box: 'lada', end: 'n' })).toMatchObject({ level: 'on', harmony: true, hu: 'A ládán van.' });
  });

  it('marks the ending inside a sentence', () => {
    expect(markEndings('Tedd a kulcsot a dobozba!').filter((p) => p.end).map((p) => p.text)).toEqual(['ba']);
  });

  it('builds sessions that can always be finished', () => {
    for (let n = 0; n < 50; n++) {
      const errands = buildErrands();
      expect(errands).toHaveLength(15);
      for (const e of errands) {
        const things = layout(e);
        expect(things.filter((t) => t.id === 'target')).toHaveLength(1);
        expect(new Set(things.map((t) => `${t.at}/${t.level}`)).size).toBe(things.length);
        const c = choices(e, things);
        expect(c.items).toContain(e.item);
        expect(c.boxes).toContain(e.box);
      }
      const more = requeue(errands, 0);
      expect(more).toHaveLength(16);
      expect(more[3]).toMatchObject({ kind: errands[0].kind, level: errands[0].level, again: 1 });
    }
  });

  it('can walk from anywhere that matters to anywhere else', () => {
    const points = [SPOTS.start, SPOTS.nagymama.stand, { x: 85, y: 335 }];
    for (const b of Object.keys(BOXES)) points.push(standAt(b));
    for (let i = 0; i < 3; i++) points.push(standAt('rug', i));
    for (const a of points) {
      expect(walkable(a.x, a.y)).toBe(true);
      for (const b of points) {
        let at = a;
        for (const p of findPath(a, b)) {
          for (let t = 0; t <= 1; t += 0.1) {
            // A few pixels of grace: a straight line may shave a furniture corner.
            const x = at.x + (p.x - at.x) * t;
            const y = at.y + (p.y - at.y) * t;
            expect([-3, 0, 3].some((dx) => [-3, 0, 3].some((dy) => walkable(x + dx, y + dy)))).toBe(true);
          }
          at = p;
        }
        expect(at).toEqual(b);
      }
    }
    expect(Object.keys(ITEMS)).toHaveLength(6);
    expect(rugSpot(2).x).toBeLessThan(600);
  });
});
