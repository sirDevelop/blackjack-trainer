import { describe, expect, it } from 'vitest';
import { gradeBet, gradeInsurance, gradePlay } from './coach';

const hand = (...ranks) => ranks.map((rank) => ({ rank, suit: '♠' }));
const up = (rank) => ({ rank, suit: '♥' });

describe('gradePlay', () => {
  it('marks the basic strategy play as good when no index play applies', () => {
    const g = gradePlay({ hand: hand('10', '2'), upcard: up('5'), action: 'stand', trueCount: 0 });
    expect(g.correct).toBe(true);
    expect(g.deviation).toBeNull();
  });

  it('credits a correct count deviation', () => {
    const g = gradePlay({ hand: hand('6', '4'), upcard: up('K'), action: 'double', trueCount: 5 });
    expect(g.correct).toBe(true);
    expect(g.deviation).not.toBeNull();
    expect(g.title).toMatch(/count play/i);
  });

  it('flags the basic play as wrong when the count calls for an index play', () => {
    const g = gradePlay({ hand: hand('6', '4'), upcard: up('K'), action: 'hit', trueCount: 5 });
    expect(g.correct).toBe(false);
    expect(g.basicAction).toBe('hit');
    expect(g.bestAction).toBe('double');
  });

  it('ignores index plays when grading without the count', () => {
    const g = gradePlay({ hand: hand('6', '4'), upcard: up('K'), action: 'hit', trueCount: 5, useCount: false });
    expect(g.correct).toBe(true);
  });

  it('grades against what the table allows: no surrender after a split', () => {
    const g = gradePlay({
      hand: hand('Q', '5'), upcard: up('10'), action: 'hit', trueCount: -1, canSurrender: false,
    });
    expect(g.correct).toBe(true);
    expect(g.reason).toMatch(/fallback/i);
  });

  it('explains why splitting tens is wrong', () => {
    const g = gradePlay({ hand: hand('Q', 'Q'), upcard: up('10'), action: 'split', trueCount: 0 });
    expect(g.correct).toBe(false);
    expect(g.reason).toMatch(/never split tens/i);
  });
});

describe('gradeInsurance', () => {
  it('says take insurance at +3 or more and decline below', () => {
    expect(gradeInsurance({ took: true, trueCount: 3 }).correct).toBe(true);
    expect(gradeInsurance({ took: false, trueCount: 3 }).correct).toBe(false);
    expect(gradeInsurance({ took: true, trueCount: 2 }).correct).toBe(false);
    expect(gradeInsurance({ took: true, trueCount: 5, useCount: false }).correct).toBe(false);
  });
});

describe('gradeBet', () => {
  it('wants the minimum at low counts and a raise at +2 and up', () => {
    expect(gradeBet({ bet: 10, minBet: 10, trueCount: 1 }).correct).toBe(true);
    expect(gradeBet({ bet: 50, minBet: 10, trueCount: 0 }).correct).toBe(false);
    expect(gradeBet({ bet: 10, minBet: 10, trueCount: 3 }).correct).toBe(false);
    expect(gradeBet({ bet: 30, minBet: 10, trueCount: 3 }).correct).toBe(true);
  });
});
