import { describe, expect, it } from 'vitest';
import { DEALER_UPCARDS, normalizeRank } from './basicStrategy';
import {
  CHART_ROWS,
  REVIEW_GAPS,
  chartCode,
  displayCell,
  dueReview,
  handForCell,
  randomHand,
  scheduleAnswer,
} from './drill';

// Small seeded PRNG so the property tests are reproducible.
const mulberry32 = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('handForCell', () => {
  it('deals a hand that lands back on the requested chart cell, for every cell', () => {
    const rand = mulberry32(42);
    for (const table of ['hard', 'soft', 'pair']) {
      for (const row of CHART_ROWS[table]) {
        for (const upcard of DEALER_UPCARDS) {
          for (let i = 0; i < 5; i++) {
            const { playerHand, dealerUpcard } = handForCell(table, row.key, upcard, rand);
            expect(playerHand).toHaveLength(2);
            expect(normalizeRank(dealerUpcard.rank)).toBe(upcard);
            expect(displayCell(playerHand, dealerUpcard)).toEqual({ table, row: row.key, upcard });
          }
        }
      }
    }
  });
});

describe('randomHand', () => {
  it('respects the table filter and never deals a blackjack', () => {
    const rand = mulberry32(7);
    for (const filter of ['hard', 'soft', 'pair']) {
      for (let i = 0; i < 200; i++) {
        const { playerHand, dealerUpcard } = randomHand(filter, rand);
        const cell = displayCell(playerHand, dealerUpcard);
        expect(cell.table).toBe(filter);
        expect(cell.table === 'soft' && cell.row === '21').toBe(false);
      }
    }
  });
});

describe('chartCode', () => {
  it('shows the total play for pairs that should not be split', () => {
    expect(chartCode('pair', '5', '6')).toBe('D');
    expect(chartCode('pair', '10', '6')).toBe('S');
    expect(chartCode('pair', '8', 'A')).toBe('Rp');
  });
});

describe('spaced repetition', () => {
  const key = 'hard:12:3';

  it('brings a miss back after the first gap', () => {
    const reviews = scheduleAnswer({}, key, false, 10);
    expect(dueReview(reviews, 10 + REVIEW_GAPS[0] - 1)).toBeNull();
    expect(dueReview(reviews, 10 + REVIEW_GAPS[0])).toMatchObject({ key, box: 0 });
  });

  it('spaces reviews further apart and retires the hand after the last box', () => {
    let reviews = scheduleAnswer({}, key, false, 0);
    reviews = scheduleAnswer(reviews, key, true, 3);
    expect(reviews[key]).toEqual({ box: 1, due: 3 + REVIEW_GAPS[1] });
    reviews = scheduleAnswer(reviews, key, true, 11);
    expect(reviews[key]).toEqual({ box: 2, due: 11 + REVIEW_GAPS[2] });
    reviews = scheduleAnswer(reviews, key, true, 31);
    expect(reviews[key]).toBeUndefined();
  });

  it('drops the hand back to the first box on another miss', () => {
    let reviews = scheduleAnswer({}, key, false, 0);
    reviews = scheduleAnswer(reviews, key, true, 3);
    reviews = scheduleAnswer(reviews, key, false, 11);
    expect(reviews[key]).toEqual({ box: 0, due: 11 + REVIEW_GAPS[0] });
  });

  it('ignores correct answers on hands that were never missed', () => {
    expect(scheduleAnswer({}, key, true, 5)).toEqual({});
  });

  it('serves the most overdue review first', () => {
    const reviews = { a: { box: 0, due: 5 }, b: { box: 1, due: 2 }, c: { box: 0, due: 9 } };
    expect(dueReview(reviews, 6).key).toBe('b');
  });
});
