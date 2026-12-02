import { describe, expect, it } from 'vitest';
import { gradeCountCheck, mostMissed, status, summarize } from './shoeRecord';
import { acceptableTrueCounts, estimateDecksRemaining } from './count';

describe('count helpers', () => {
  it('estimates decks remaining to the nearest half deck, never below ½', () => {
    expect(estimateDecksRemaining(156)).toBe(3);
    expect(estimateDecksRemaining(140)).toBe(2.5);
    expect(estimateDecksRemaining(10)).toBe(0.5);
  });

  it('accepts rounding, flooring or truncating the true count', () => {
    expect(acceptableTrueCounts(7, 2).sort()).toEqual([3, 4]); // 3.5
    expect(acceptableTrueCounts(-5, 2).sort()).toEqual([-2, -3]); // -2.5
    expect(acceptableTrueCounts(6, 3)).toEqual([2]);
  });
});

describe('gradeCountCheck', () => {
  const base = { runningCount: 7, cardsRemaining: 104, tableTrueCount: 3 };

  it('grades each answer separately', () => {
    const c = gradeCountCheck({ ...base, answers: { rc: 7, decks: 2, tc: 3 } });
    expect([c.rcOk, c.decksOk, c.tcOk]).toEqual([true, true, true]);
    const off = gradeCountCheck({ ...base, answers: { rc: 6, decks: 3, tc: 5 } });
    expect([off.rcOk, off.decksOk, off.tcOk]).toEqual([false, false, false]);
  });

  it('skips the deck estimate when it is not asked', () => {
    expect(gradeCountCheck({ ...base, askDecks: false, answers: { rc: 7, tc: 3 } }).decksOk).toBeNull();
  });

  it('treats a blank answer as wrong', () => {
    expect(gradeCountCheck({ ...base, answers: {} }).tcOk).toBe(false);
  });
});

describe('shoe summaries', () => {
  const shoe = {
    rounds: 3,
    net: -20,
    grades: [
      { kind: 'bet', correct: true },
      { kind: 'play', correct: false, situation: 'hard 16 vs 10' },
      { kind: 'play', correct: true, situation: 'hard 12 vs 3', index: { hand: 'Hard 12' } },
      { kind: 'insurance', correct: true },
    ],
    checks: [{ rcOk: true, tcOk: false, decksOk: null }],
  };

  it('tallies each area', () => {
    const s = summarize(shoe);
    expect(s.plays).toEqual([1, 2]);
    expect(s.index).toEqual([1, 1]);
    expect(s.bets).toEqual([1, 1]);
    expect(s.rc).toEqual([1, 1]);
    expect(s.tc).toEqual([0, 1]);
    expect(s.decks).toEqual([0, 0]);
    expect(summarize([shoe, shoe]).net).toBe(-40);
  });

  it('ranks the most-missed spots', () => {
    const other = { grades: [{ kind: 'play', correct: false, situation: 'soft 18 vs 9' }] };
    const top = mostMissed([shoe, shoe, other]);
    expect(top[0]).toMatchObject({ situation: 'hard 16 vs 10', misses: 2 });
    expect(top).toHaveLength(2);
  });

  it('rates accuracy against a target', () => {
    expect(status([0, 0], 0.9)).toBeNull();
    expect(status([9, 10], 0.9)).toBe('good');
    expect(status([8, 10], 0.9)).toBe('warn');
    expect(status([1, 10], 0.9)).toBe('bad');
  });
});

describe('demo sample data', () => {
  it('produces history the Review tab can summarize', async () => {
    const { demoData } = await import('./demoData');
    const data = demoData(new Date('2026-12-02T12:00:00Z').getTime());
    expect(data.shoes).toHaveLength(3);
    expect(mostMissed(data.shoes)[0]).toMatchObject({ situation: 'hard 16 vs 10', misses: 3 });
    const s = summarize(data.shoes);
    expect(s.plays[1]).toBeGreaterThan(0);
    expect(s.rc[1]).toBe(9);
    for (const g of data.shoes.flatMap((r) => r.grades)) if (g.index) expect(g.index.when).toMatch(/TC/);
  });
});
