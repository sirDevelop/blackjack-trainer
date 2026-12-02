import { describe, expect, it } from 'vitest';
import {
  DEALER_UPCARDS,
  HARD_TABLE,
  PAIR_TABLE,
  SOFT_TABLE,
  calculateHandValue,
  explainCell,
  getBasicStrategyAction,
  getDeviationAction,
  getStrategyCell,
} from './basicStrategy';

const hand = (...ranks) => ranks.map((rank) => ({ rank, suit: '♠' }));
const up = (rank) => ({ rank, suit: '♥' });
const play = (ranks, upcard, ...flags) => getBasicStrategyAction(hand(...ranks), up(upcard), ...flags);

describe('calculateHandValue', () => {
  it('counts face cards as ten', () => {
    expect(calculateHandValue(hand('K', 'Q'))).toEqual({ value: 20, soft: false });
  });

  it('treats an ace as 11 until that would bust', () => {
    expect(calculateHandValue(hand('A', '6'))).toEqual({ value: 17, soft: true });
    expect(calculateHandValue(hand('A', '6', '9'))).toEqual({ value: 16, soft: false });
    expect(calculateHandValue(hand('A', 'A', '9'))).toEqual({ value: 21, soft: true });
  });
});

describe('strategy tables', () => {
  const validCodes = new Set(['H', 'S', 'D', 'Ds', 'R', 'Rs', 'P', 'Rp']);

  it.each([
    ['hard', HARD_TABLE, validCodes],
    ['soft', SOFT_TABLE, validCodes],
    ['pair', PAIR_TABLE, new Set([...validCodes, '-'])],
  ])('%s table has a valid code for every upcard', (_name, table, codes) => {
    for (const row of Object.values(table)) {
      expect(Object.keys(row)).toEqual(DEALER_UPCARDS);
      for (const code of Object.values(row)) expect(codes.has(code)).toBe(true);
    }
  });

  it('has an explanation for every cell', () => {
    const tables = { hard: HARD_TABLE, soft: SOFT_TABLE };
    for (const [table, rows] of Object.entries(tables)) {
      for (const [row, codes] of Object.entries(rows)) {
        for (const upcard of DEALER_UPCARDS) {
          const text = explainCell({ table, row: Number(row), upcard, code: codes[upcard] });
          expect(text.length).toBeGreaterThan(10);
        }
      }
    }
  });
});

describe('getBasicStrategyAction', () => {
  it('treats J, Q and K upcards exactly like a 10 (regression)', () => {
    // Previously the tables were keyed by "10" only, so a K upcard silently
    // fell back to "stand" for every hand.
    for (const face of ['J', 'Q', 'K']) {
      expect(play(['10', '6'], face)).toBe('surrender');
      expect(play(['7', '5'], face)).toBe('hit');
      expect(play(['6', '5'], face)).toBe('double');
    }
  });

  it('plays the core hard-total decisions', () => {
    expect(play(['10', '2'], '4')).toBe('stand');
    expect(play(['10', '2'], '3')).toBe('hit');
    expect(play(['10', '3'], '6')).toBe('stand');
    expect(play(['10', '6'], '7')).toBe('hit');
    expect(play(['6', '5'], 'A')).toBe('double'); // H17
    expect(play(['5', '4'], '2')).toBe('hit');
  });

  it('applies late surrender and falls back correctly without it', () => {
    expect(play(['10', '6'], '9')).toBe('surrender');
    expect(play(['10', '6'], '9', true, false)).toBe('hit');
    expect(play(['10', '7'], 'A')).toBe('surrender');
    expect(play(['10', '7'], 'A', true, false)).toBe('stand');
    expect(play(['8', '8'], 'A')).toBe('surrender');
    expect(play(['8', '8'], 'A', true, false)).toBe('split');
  });

  it('falls back to hit for D and stand for Ds when doubling is not allowed', () => {
    // Regression: soft 17 used to fall back to stand.
    expect(play(['A', '6'], '4', false)).toBe('hit');
    expect(play(['A', '7'], '4', false)).toBe('stand');
    expect(play(['A', '7'], '4')).toBe('double');
  });

  it('only doubles, splits or surrenders on the first two cards', () => {
    expect(play(['2', '3', '6'], '6')).toBe('hit'); // hard 11, three cards
    expect(play(['A', '2', '4'], '5')).toBe('hit'); // soft 17, three cards
    expect(play(['5', '5', '6'], '10')).toBe('hit'); // hard 16: can't surrender, so hit
  });

  it('splits the right pairs', () => {
    expect(play(['A', 'A'], '10')).toBe('split');
    expect(play(['9', '9'], '7')).toBe('stand');
    expect(play(['9', '9'], '8')).toBe('split');
    expect(play(['4', '4'], '5')).toBe('split');
    expect(play(['4', '4'], '4')).toBe('hit');
    expect(play(['5', '5'], '6')).toBe('double');
    expect(play(['K', 'Q'], '6')).toBe('stand');
    expect(play(['2', '2'], '9')).toBe('hit'); // hard 4 when not splitting
  });

  it('reports which chart cell decided the hand', () => {
    expect(getStrategyCell(hand('5', '5'), up('K'))).toMatchObject({ table: 'hard', row: 10, upcard: '10' });
    expect(getStrategyCell(hand('A', '7'), up('9'))).toMatchObject({ table: 'soft', row: 18, code: 'H' });
  });
});

describe('getDeviationAction', () => {
  it('stands 16 against any ten-value card at a true count of 0 or more when surrender is not offered', () => {
    const noSurrender = { canSurrender: false };
    expect(getDeviationAction(hand('10', '6'), up('K'), 0, noSurrender)).toBe('stand');
    expect(getDeviationAction(hand('10', '6'), up('K'), -1, noSurrender)).toBe('hit');
  });

  it('prefers surrender over the 15/16 vs 10 stand index when surrender is offered', () => {
    expect(getDeviationAction(hand('10', '6'), up('K'), 2)).toBe('surrender');
    expect(getDeviationAction(hand('10', '5'), up('10'), 5)).toBe('surrender');
    // After hitting, surrender is gone, so the index applies.
    expect(getDeviationAction(hand('10', '3', '3'), up('10'), 1)).toBe('stand');
  });

  it('only applies the double index on the first two cards', () => {
    expect(getDeviationAction(hand('6', '4'), up('A'), 3)).toBe('double');
    expect(getDeviationAction(hand('3', '3', '4'), up('A'), 3)).toBe('hit');
  });

  it('uses the right side of each index', () => {
    expect(getDeviationAction(hand('10', '2'), up('4'), -1)).toBe('hit');
    expect(getDeviationAction(hand('10', '2'), up('4'), 0)).toBe('stand');
    // 13 vs 2: stand at -1 or higher, so hit only below it.
    expect(getDeviationAction(hand('10', '3'), up('2'), -2)).toBe('hit');
    expect(getDeviationAction(hand('10', '3'), up('2'), -1)).toBe('stand');
  });

  it('applies the Fab 4 surrenders only when surrender is allowed', () => {
    expect(getDeviationAction(hand('10', '4'), up('K'), 3)).toBe('surrender');
    expect(getDeviationAction(hand('10', '4'), up('K'), 2)).toBe('hit');
    expect(getDeviationAction(hand('10', '5'), up('9'), 2)).toBe('surrender');
    expect(getDeviationAction(hand('10', '5'), up('10'), -1)).toBe('hit');
    expect(getDeviationAction(hand('10', '5'), up('A'), -1)).toBe('surrender');
    expect(getDeviationAction(hand('10', '5'), up('A'), -2)).toBe('hit');
    expect(getDeviationAction(hand('10', '4'), up('K'), 5, { canSurrender: false })).toBe('hit');
  });

  it('stands on 16 vs 9 at +5 only without surrender', () => {
    expect(getDeviationAction(hand('10', '6'), up('9'), 5)).toBe('surrender');
    expect(getDeviationAction(hand('10', '3', '3'), up('9'), 5)).toBe('stand');
    expect(getDeviationAction(hand('10', '3', '3'), up('9'), 4)).toBe('hit');
  });

  it('splits tens against a 6 only at +4 or higher', () => {
    expect(getDeviationAction(hand('K', 'Q'), up('6'), 4)).toBe('split');
    expect(getDeviationAction(hand('K', 'Q'), up('6'), 3)).toBe('stand');
  });
});
