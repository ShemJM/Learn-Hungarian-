import { describe, it, expect, beforeEach } from 'vitest';
import { createProgressStore, defaultProgress } from './progress.js';
import { get } from 'svelte/store';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

describe('progress store', () => {
  let storage;
  let store;

  beforeEach(() => {
    storage = memoryStorage();
    store = createProgressStore(storage);
  });

  it('starts with default progress', () => {
    expect(get(store)).toEqual(defaultProgress());
  });

  it('records the best quiz score per lesson', () => {
    store.recordQuiz('food', 60);
    store.recordQuiz('food', 90);
    store.recordQuiz('food', 70); // lower than best — ignored
    expect(get(store).quizScores.food).toBe(90);
  });

  it('toggles known words', () => {
    store.toggleKnownWord('kenyér');
    expect(get(store).knownWords).toContain('kenyér');
    store.toggleKnownWord('kenyér');
    expect(get(store).knownWords).not.toContain('kenyér');
  });

  it('keeps best game scores', () => {
    store.recordGame('matching', 500);
    store.recordGame('matching', 300);
    expect(get(store).gameBest.matching).toBe(500);
  });

  it('marks readings and dialogues done exactly once', () => {
    store.markReadingDone('anna');
    store.markReadingDone('anna');
    store.markDialogueDone('cafe');
    expect(get(store).readingsDone).toEqual(['anna']);
    expect(get(store).dialoguesDone).toEqual(['cafe']);
  });

  it('records best pronunciation scores', () => {
    store.recordPronunciation('szia', 0.5);
    store.recordPronunciation('szia', 0.9);
    store.recordPronunciation('szia', 0.7);
    expect(get(store).pronunciationStars['szia']).toBe(0.9);
  });

  it('tracks spaced-repetition reviews per word', () => {
    const day1 = Date.UTC(2026, 0, 15, 12, 0, 0);
    store.recordReview('alma', true, day1);
    const first = get(store).srs.alma;
    expect(first.box).toBe(2);
    store.recordReview('alma', true, day1 + 86400000);
    expect(get(store).srs.alma.box).toBe(3);
    store.recordReview('alma', false, day1 + 2 * 86400000);
    expect(get(store).srs.alma.box).toBe(1);
    expect(get(store).srs.alma.last).toBe(first.last + 2);
  });

  it('persists srs state to storage', () => {
    store.recordReview('sör', true, Date.UTC(2026, 0, 15, 12, 0, 0));
    const reloaded = createProgressStore(storage);
    expect(get(reloaded).srs['sör'].box).toBe(2);
  });

  it('persists to storage and reloads', () => {
    store.recordQuiz('numbers', 80);
    const reloaded = createProgressStore(storage);
    expect(get(reloaded).quizScores.numbers).toBe(80);
  });

  it('records the best exercise score per set', () => {
    store.recordExercises('lesson:food', 60);
    store.recordExercises('lesson:food', 85);
    store.recordExercises('lesson:food', 70); // lower than best — ignored
    expect(get(store).exerciseScores['lesson:food']).toBe(85);
    expect(get(store).activity[0].type).toBe('exercises');
  });

  it('marks lessons started exactly once', () => {
    store.markLessonStarted('greetings');
    store.markLessonStarted('greetings');
    expect(get(store).lessonsStarted).toEqual(['greetings']);
    expect(get(store).activity).toHaveLength(0); // starting a lesson is not log-worthy on its own
  });

  it('skips steps idempotently with a single activity entry', () => {
    store.skipSteps(['u1-a', 'u1-b'], 'First Words');
    store.skipSteps(['u1-a', 'u1-b'], 'First Words'); // no-op: nothing new
    const p = get(store);
    expect(p.stepsSkipped).toEqual(['u1-a', 'u1-b']);
    expect(p.activity).toHaveLength(1);
    expect(p.activity[0].label).toBe('Marked "First Words" as known');
  });

  it('unskips exactly the given ids, silently', () => {
    store.skipSteps(['u1-a', 'u1-b', 'u2-a'], 'Stuff');
    store.unskipSteps(['u1-a', 'nope']);
    const p = get(store);
    expect(p.stepsSkipped).toEqual(['u1-b', 'u2-a']);
    expect(p.activity).toHaveLength(1); // only the original skip entry
  });

  it('persists skipped steps through a reload', () => {
    store.skipSteps(['u1-a'], 'First Words');
    const reloaded = createProgressStore(storage);
    expect(get(reloaded).stepsSkipped).toEqual(['u1-a']);
  });

  it('backfills new top-level keys when loading a pre-exercise-era blob', () => {
    // A realistic payload saved by the previous version of the app: raw-hu SRS
    // keys, no exerciseScores / lessonsStarted at all.
    storage.setItem(
      'learn-hungarian-progress-v1',
      JSON.stringify({
        quizScores: { greetings: 80 },
        knownWords: ['Szia'],
        gameBest: { matching: 400 },
        readingsDone: ['anna'],
        dialoguesDone: ['cafe'],
        guidesRead: ['alphabet'],
        pronunciationStars: { Szia: 0.9 },
        srs: { Köszönöm: { box: 3, last: 20600 } },
        activity: [],
        daysActive: [20600],
        visit: { current: 1780000000000, previous: null }
      })
    );
    const migrated = createProgressStore(storage);
    const p = get(migrated);
    expect(p.srs['Köszönöm']).toEqual({ box: 3, last: 20600 }); // old SRS state intact
    expect(p.exerciseScores).toEqual({});
    expect(p.lessonsStarted).toEqual([]);
    migrated.recordExercises('grammar:cases', 75); // and the new methods work on it
    expect(get(migrated).exerciseScores['grammar:cases']).toBe(75);
  });

  it('survives corrupted storage', () => {
    storage.setItem('learn-hungarian-progress-v1', '{not json');
    const fresh = createProgressStore(storage);
    expect(get(fresh)).toEqual(defaultProgress());
  });

  it('reset returns to defaults', () => {
    store.recordQuiz('food', 100);
    store.reset();
    expect(get(store)).toEqual(defaultProgress());
  });

  it('works without storage (private mode)', () => {
    const noStore = createProgressStore(null);
    noStore.recordQuiz('food', 50);
    expect(get(noStore).quizScores.food).toBe(50);
  });

  describe('visits and activity', () => {
    const t0 = Date.UTC(2026, 6, 10, 9, 0, 0);
    const HOUR = 3600000;

    it('rotates the previous visit forward on a new session', () => {
      store.startVisit(t0);
      expect(get(store).visit).toEqual({ current: t0, previous: null });
      store.startVisit(t0 + 24 * HOUR);
      expect(get(store).visit).toEqual({ current: t0 + 24 * HOUR, previous: t0 });
    });

    it('treats a quick reload as the same visit', () => {
      store.startVisit(t0);
      store.startVisit(t0 + 60_000); // one minute later — a refresh, not a new visit
      expect(get(store).visit).toEqual({ current: t0, previous: null });
    });

    it('logs activity newest first, with a cap', () => {
      store.recordQuiz('food', 80, t0);
      store.markGuideRead('cases', t0 + 1);
      const { activity } = get(store);
      expect(activity[0].type).toBe('guide');
      expect(activity[1].label).toBe('Quiz: food — 80%');
      expect(activity).toHaveLength(2);
    });

    it('does not re-log a guide that was already read', () => {
      store.markGuideRead('cases', t0);
      store.markGuideRead('cases', t0 + HOUR);
      expect(get(store).guidesRead).toEqual(['cases']);
      expect(get(store).activity).toHaveLength(1);
    });

    it('logs one entry per review session, not per card', () => {
      store.recordReview('alma', true, t0);
      store.recordReview('bor', false, t0);
      expect(get(store).activity).toHaveLength(0);
      store.logReviewSession(2, 1, t0);
      expect(get(store).activity).toEqual([
        { t: t0, type: 'review', id: 'review', label: 'Review: 1/2 correct' }
      ]);
    });

    it('records active days once each, for streaks', () => {
      store.startVisit(t0);
      store.recordQuiz('food', 80, t0 + HOUR); // same day
      store.recordQuiz('food', 90, t0 + 26 * HOUR); // next day
      const { daysActive } = get(store);
      expect(daysActive).toHaveLength(2);
      expect(daysActive[1] - daysActive[0]).toBe(1);
    });
  });
});

describe('progress store: reels', () => {
  it('toggles liked reels, newest first', () => {
    const store = createProgressStore(null);
    store.toggleReelLike('word:food:1');
    store.toggleReelLike('tip:cases:0');
    expect(get(store).reelsLiked).toEqual(['tip:cases:0', 'word:food:1']);
    store.toggleReelLike('word:food:1');
    expect(get(store).reelsLiked).toEqual(['tip:cases:0']);
  });

  it('copes with saves from before reels existed', () => {
    const storage = { getItem: () => JSON.stringify({ quizScores: { food: 80 } }), setItem: () => {} };
    const store = createProgressStore(storage);
    store.toggleReelLike('verb:enni');
    expect(get(store).reelsLiked).toEqual(['verb:enni']);
    expect(get(store).quizScores.food).toBe(80);
  });

  it('logs one activity entry per reels session', () => {
    const store = createProgressStore(null);
    store.logReelSession(12, 3, 4, 1000);
    expect(get(store).activity[0]).toMatchObject({ type: 'reels', label: 'Reels: 12 watched, 3/4 checks right' });
    store.logReelSession(5, 0, 0, 2000);
    expect(get(store).activity[0].label).toBe('Reels: 5 watched');
  });
});

describe('progress store: reels settings and daily goal', () => {
  it('merges reel prefs over the defaults, including for saves from before they existed', () => {
    const storage = { getItem: () => JSON.stringify({ reelsLiked: ['word:food:1'] }), setItem: () => {} };
    const store = createProgressStore(storage);
    expect(get(store).reelsPrefs).toEqual({ types: null, sources: null, leanBack: false, goal: 20 });
    store.setReelsPrefs({ types: ['word'], goal: 30 });
    expect(get(store).reelsPrefs).toEqual({ types: ['word'], sources: null, leanBack: false, goal: 30 });
    store.setReelsPrefs({ leanBack: true });
    expect(get(store).reelsPrefs.types).toEqual(['word']);
    expect(get(store).reelsPrefs.leanBack).toBe(true);
  });

  it('counts reels per calendar day and resets on a new day', () => {
    const store = createProgressStore(null);
    const day1 = Date.UTC(2026, 0, 5, 12);
    const day2 = Date.UTC(2026, 0, 6, 12);
    store.bumpReelsToday(day1);
    store.bumpReelsToday(day1);
    expect(get(store).reelsToday.count).toBe(2);
    store.bumpReelsToday(day2);
    expect(get(store).reelsToday.count).toBe(1);
    expect(get(store).daysActive).toHaveLength(2);
  });
});

describe('progress store: pronunciation profile and speech prefs', () => {
  it('counts attempts and aggregates sound slips, even on a save from before they existed', () => {
    const storage = { getItem: () => JSON.stringify({ pronunciationStars: { szia: 0.5 } }), setItem: () => {} };
    const store = createProgressStore(storage);
    store.recordPronunciation('szia', 0.8, [{ expected: 's', heard: 'ʃ' }]);
    store.recordPronunciation('szia', 0.6, [{ expected: 's', heard: 'ʃ' }, { expected: 'i', heard: 'i:' }]);
    const p = get(store);
    expect(p.pronunciationStars.szia).toBe(0.8);
    expect(p.pronunciationAttempts.szia).toBe(2);
    expect(p.soundSlips).toEqual({ s: { 'ʃ': 2 }, i: { 'i:': 1 } });
  });

  it('still works with the old three-argument call (no slips)', () => {
    const store = createProgressStore(null);
    store.recordPronunciation('jó', 0.9);
    expect(get(store).pronunciationAttempts['jó']).toBe(1);
    expect(get(store).soundSlips).toEqual({});
  });

  it('merges speech prefs over defaults', () => {
    const store = createProgressStore(null);
    expect(get(store).speechPrefs).toEqual({ voiceURI: null, rate: 0.85 });
    store.setSpeechPrefs({ rate: 1 });
    store.setSpeechPrefs({ voiceURI: 'x' });
    expect(get(store).speechPrefs).toEqual({ voiceURI: 'x', rate: 1 });
  });
});
