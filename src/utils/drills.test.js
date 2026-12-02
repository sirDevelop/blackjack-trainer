import { describe, expect, it } from 'vitest';
import { DEVIATIONS, deviationApplies } from './basicStrategy';
import {
  cardStream,
  deckEstimationItem,
  flashcardSpot,
  gradeSpot,
  gradeTrueCountAnswer,
  indexSpot,
  readinessPassed,
  runningCountOf,
  scoreDeckEstimate,
  shuffledShoe,
  trueCountItem,
} from './drills';

// Small seeded PRNG (mulberry32) so generated hands are reproducible.
const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('card streams', () => {
  it('a full shoe counts to zero', () => {
    const shoe = shuffledShoe(6, seeded(1));
    expect(shoe).toHaveLength(312);
    expect(runningCountOf(shoe)).toBe(0);
  });

  it('deals the requested number of cards', () => {
    expect(cardStream(52, seeded(2))).toHaveLength(52);
  });
});

describe('deck estimation', () => {
  it('gives full credit within a quarter deck and half within a half', () => {
    expect(scoreDeckEstimate(3, 3.2).score).toBe(1);
    expect(scoreDeckEstimate(3, 3.25).score).toBe(1);
    expect(scoreDeckEstimate(3, 3.4).score).toBe(0.5);
    expect(scoreDeckEstimate(3, 3.5).score).toBe(0.5);
    expect(scoreDeckEstimate(3, 3.6).score).toBe(0);
  });

  it('leaves at least half a deck on each side', () => {
    const rand = seeded(3);
    for (let i = 0; i < 200; i++) {
      const item = deckEstimationItem(6, rand);
      expect(item.discarded).toBeGreaterThanOrEqual(26);
      expect(item.actual).toBeGreaterThanOrEqual(0.5);
      expect(item.choices[0]).toBe(0.5);
      expect(item.choices.at(-1)).toBe(5.5);
    }
  });
});

describe('true count and bet', () => {
  const item = { runningCount: 7, remaining: 130, tc: 3 }; // 2.5 decks, 7 / 2.5 = 2.8

  it('accepts rounded, floored or truncated true counts', () => {
    expect(gradeTrueCountAnswer({ item, tcAnswer: 3, betAnswer: 40, minBet: 10 }).tcOk).toBe(true);
    expect(gradeTrueCountAnswer({ item, tcAnswer: 2, betAnswer: 20, minBet: 10 }).tcOk).toBe(true);
    expect(gradeTrueCountAnswer({ item, tcAnswer: 4, betAnswer: 40, minBet: 10 }).tcOk).toBe(false);
  });

  it('accepts the ramp bet for the true count the player used', () => {
    expect(gradeTrueCountAnswer({ item, tcAnswer: 3, betAnswer: 40, minBet: 10 }).betOk).toBe(true);
    expect(gradeTrueCountAnswer({ item, tcAnswer: 2, betAnswer: 20, minBet: 10 }).betOk).toBe(true);
    expect(gradeTrueCountAnswer({ item, tcAnswer: 3, betAnswer: 10, minBet: 10 }).betOk).toBe(false);
  });

  it('gives half credit for a deck estimate half a deck off', () => {
    // 7 / 2 = 3.5 → 4 rounded; not an accepted answer at 2.5 decks.
    const g = gradeTrueCountAnswer({ item, tcAnswer: 4, betAnswer: 10, minBet: 10 });
    expect(g.close).toBe(true);
    expect(g.score).toBe(0.25);
  });

  it('generates reps with a sensible true count', () => {
    const rand = seeded(4);
    for (let i = 0; i < 100; i++) {
      const rep = trueCountItem(6, rand);
      expect(rep.remaining).toBeGreaterThan(0);
      expect(rep.runningCount).toBeGreaterThanOrEqual(-9);
      expect(rep.runningCount).toBeLessThanOrEqual(17);
    }
  });
});

describe('index play flashcards', () => {
  it.each(DEVIATIONS.map((d) => [`${d.pair ? '10,10' : d.total} vs ${d.upcard} (${d.action})`, d]))(
    '%s grades on the right side of the index',
    (_label, d) => {
      const rand = seeded(5);
      for (let tc = d.index - 2; tc <= d.index + 2; tc++) {
        const spot = indexSpot(d, tc, rand);
        const grade = gradeSpot(spot, d.action);
        if (deviationApplies(d, tc)) {
          expect(grade.deviation).toBe(d);
          expect(grade.correct).toBe(true);
        } else {
          expect(grade.deviation).not.toBe(d);
        }
      }
    },
  );

  it('generates gradeable mixed spots', () => {
    const rand = seeded(6);
    for (let i = 0; i < 300; i++) {
      const spot = flashcardSpot('mixed', rand);
      const grade = gradeSpot(spot, spot.kind === 'insurance' ? false : 'stand');
      expect(typeof grade.correct).toBe('boolean');
      expect(spot.hand).toHaveLength(2);
    }
  });
});

describe('readiness', () => {
  it('needs all three parts', () => {
    const base = { countOk: true, countTime: 30, countSecs: 40, strategy: 0.9, tc: 0.8 };
    expect(readinessPassed(base).pass).toBe(true);
    expect(readinessPassed({ ...base, countTime: 41 }).pass).toBe(false);
    expect(readinessPassed({ ...base, strategy: 0.85 }).pass).toBe(false);
    expect(readinessPassed({ ...base, tc: 0.75 }).pass).toBe(false);
  });
});
