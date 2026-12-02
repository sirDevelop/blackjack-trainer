import { describe, expect, it } from 'vitest';
import { Deck } from './deck';
import {
  calculatePayout,
  determineWinner,
  getRunningCount,
  getTrueCount,
  shouldDealerHit,
} from './gameLogic';

const hand = (...ranks) => ranks.map((rank) => ({ rank, suit: '♣' }));

describe('Deck', () => {
  it('builds a full shoe', () => {
    const deck = new Deck(6);
    expect(deck.getCardsRemaining()).toBe(312);
    const ranks = deck.cards.map((c) => c.rank);
    expect(ranks.filter((r) => r === 'A')).toHaveLength(24);
  });

  it('flags a reshuffle at the penetration point but never reshuffles mid-hand', () => {
    const deck = new Deck(1, 0.75, () => 0.5); // 0.5 puts the cut card exactly on target
    deck.setPenetration(0.5);
    for (let i = 0; i < 26; i++) deck.draw();
    expect(deck.needsReshuffle()).toBe(true);
    deck.draw();
    expect(deck.getDealtCards()).toHaveLength(27);
  });

  it('varies the cut card by up to 3% of the shoe', () => {
    const at = (r) => new Deck(6, 0.75, () => r).cutAt;
    expect(at(0.5)).toBe(234);
    expect(at(0)).toBe(234 - 9);
    expect(at(0.9999)).toBe(234 + 9);
  });

  it('only resets on its own when the shoe is empty', () => {
    const deck = new Deck(1);
    for (let i = 0; i < 52; i++) deck.draw();
    deck.draw();
    expect(deck.getCardsRemaining()).toBe(51);
  });
});

describe('dealer and payouts', () => {
  it('dealer hits soft 17 and stands on hard 17', () => {
    expect(shouldDealerHit(hand('A', '6'))).toBe(true);
    expect(shouldDealerHit(hand('10', '7'))).toBe(false);
    expect(shouldDealerHit(hand('10', '6'))).toBe(true);
  });

  it('player bust loses even if the dealer busts too', () => {
    expect(determineWinner(hand('10', '6', '9'), hand('10', '6', '8'))).toBe('bust');
  });

  it('blackjack beats a three-card 21 and pays 3:2', () => {
    expect(determineWinner(hand('A', 'K'), hand('7', '7', '7'))).toBe('blackjack');
    expect(calculatePayout('blackjack', 10)).toBe(15);
  });

  it('two blackjacks push', () => {
    expect(determineWinner(hand('A', 'K'), hand('A', 'Q'))).toBe('push');
  });
});

describe('Hi-Lo counting', () => {
  it('counts low cards +1, high cards -1 and 7–9 as 0', () => {
    expect(getRunningCount(hand('2', '3', '4', '5', '6'))).toBe(5);
    expect(getRunningCount(hand('10', 'J', 'Q', 'K', 'A'))).toBe(-5);
    expect(getRunningCount(hand('7', '8', '9'))).toBe(0);
  });

  it('a full shoe counts back to zero', () => {
    const deck = new Deck(6);
    expect(getRunningCount(deck.cards)).toBe(0);
  });

  it('converts running count to true count per deck remaining', () => {
    expect(getTrueCount(6, 2)).toBe(3);
    expect(getTrueCount(5, 0)).toBe(0);
  });
});

describe('bet ramp', () => {
  it('bets the minimum at +1 or less and spreads 2/4/6/8 units above', async () => {
    const { getRecommendedBet } = await import('./gameLogic');
    expect([-3, 0, 1].map((tc) => getRecommendedBet(tc, 10, 10, 1000))).toEqual([10, 10, 10]);
    expect([2, 3, 4, 5, 9].map((tc) => getRecommendedBet(tc, 10, 10, 1000))).toEqual([20, 40, 60, 80, 80]);
    expect(getRecommendedBet(5, 10, 10, 50)).toBe(50);
  });
});
