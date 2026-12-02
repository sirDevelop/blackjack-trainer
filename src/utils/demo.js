// Set-up hands for demo mode (?demo=1). Each hand starts mid-shoe at a known
// count so a count-based decision comes up every time, instead of waiting for
// the right cards. Cards are dealt in order: player, dealer up, player, dealer
// hole, then every later draw. Counts are chosen so the true count after the
// deal still lands on the intended side of each index.
export const DEMO_ROUNDS = [
  {
    title: 'The count changes the play',
    runningCount: 12,
    decksRemaining: 3,
    // You: 6 + 4 = 10 vs dealer K (hole 7). Next card: 10.
    cards: ['6♠', 'K♥', '4♦', '7♣', '10♠'],
    steps: [
      'The true count is +4: the cards left favor you. Bet more than the $10 minimum.',
      'You get 10 against a King. Basic strategy says hit, but at +4 the count says double.',
      'Double for the count play, or Hit to watch the coach catch the mistake.',
      'After the hand comes a surprise count check: running count, decks left from the tray, true count.',
    ],
  },
  {
    title: 'Insurance at a high count',
    runningCount: 15,
    decksRemaining: 3,
    // You: 10 + 9 vs dealer A (hole Q: dealer blackjack).
    cards: ['10♣', 'A♠', '9♥', 'Q♦'],
    steps: [
      'The count is still high (about +5). Raise your bet again.',
      'The dealer shows an Ace. Insurance usually loses, but at a true count of +3 or more it pays.',
      'Take insurance and see what happens.',
    ],
  },
  {
    title: 'A negative count',
    runningCount: -10,
    decksRemaining: 3,
    // You: 10 + 3 = 13 vs dealer 3 (hole 10). Then 5 (to you if you hit), then 9.
    cards: ['10♦', '3♣', '3♥', '10♠', '5♣', '9♦'],
    steps: [
      'The count is −3: the cards left favor the dealer. Bet the minimum.',
      'You get 13 against a 3. Basic strategy says stand, but below −2 the count says hit.',
      'Hit for the count play.',
      'Then the demo shoe ends: one last count check and a review of everything you did.',
    ],
  },
];
