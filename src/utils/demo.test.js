import { describe, expect, it } from 'vitest';
import { DEMO_ROUNDS } from './demo';
import { COUNTING_VALUES } from './constants';
import { getTrueCount } from './gameLogic';
import { gradeBet, gradeInsurance, gradePlay } from './coach';

const parse = (text) => ({ rank: text.slice(0, -1), suit: text.slice(-1) });

// The count the player sees after the deal: armed count plus the three
// face-up cards, with decks remaining reduced by the four cards dealt.
const afterDeal = (round) => {
  const [p1, up, p2, hole] = round.cards.map(parse);
  const rc = round.runningCount + [p1, up, p2].reduce((n, c) => n + COUNTING_VALUES[c.rank], 0);
  const decks = (round.decksRemaining * 52 - 4) / 52;
  return { hand: [p1, p2], upcard: up, hole, trueCount: getTrueCount(rc, decks) };
};

describe('demo rounds', () => {
  it('hand 1: raise the bet, then 10 vs K is a count double', () => {
    const round = DEMO_ROUNDS[0];
    const tcAtBet = getTrueCount(round.runningCount, round.decksRemaining);
    expect(gradeBet({ bet: 40, minBet: 10, trueCount: tcAtBet }).correct).toBe(true);
    const { hand, upcard, trueCount } = afterDeal(round);
    const hit = gradePlay({ hand, upcard, action: 'hit', trueCount });
    expect(hit.correct).toBe(false);
    expect(hit.basicAction).toBe('hit');
    expect(gradePlay({ hand, upcard, action: 'double', trueCount }).deviation).not.toBeNull();
  });

  it('hand 2: insurance is right and the dealer has blackjack', () => {
    const { upcard, hole, trueCount } = afterDeal(DEMO_ROUNDS[1]);
    expect(upcard.rank).toBe('A');
    expect(['10', 'J', 'Q', 'K']).toContain(hole.rank);
    expect(gradeInsurance({ took: true, trueCount }).correct).toBe(true);
  });

  it('hand 3: minimum bet, and 13 vs 3 is a count hit', () => {
    const round = DEMO_ROUNDS[2];
    const tcAtBet = getTrueCount(round.runningCount, round.decksRemaining);
    expect(gradeBet({ bet: 10, minBet: 10, trueCount: tcAtBet }).correct).toBe(true);
    const { hand, upcard, trueCount } = afterDeal(round);
    const grade = gradePlay({ hand, upcard, action: 'hit', trueCount });
    expect(grade.correct).toBe(true);
    expect(grade.deviation).not.toBeNull();
  });
});
