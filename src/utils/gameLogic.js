import { CARD_VALUES, COUNTING_VALUES } from './constants';

export const calculateHandValue = (hand) => {
  let value = 0;
  let aces = 0;

  for (const card of hand) {
    const cardValue = CARD_VALUES[card.rank];
    if (card.rank === 'A') {
      aces++;
    }
    value += cardValue;
  }

  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }

  return { value, soft: aces > 0 && value <= 21 };
};

export const isBlackjack = (hand) => {
  return hand.length === 2 && calculateHandValue(hand).value === 21;
};

export const isBust = (hand) => {
  return calculateHandValue(hand).value > 21;
};

export const isPair = (hand) => {
  return hand.length === 2 && hand[0].rank === hand[1].rank;
};

export const canDouble = (hand) => {
  return hand.length === 2;
};

export const canSplit = (hand, hasSplit = false) => {
  return !hasSplit && isPair(hand);
};

export const canSurrender = (hand) => {
  return hand.length === 2;
};

export const shouldDealerHit = (dealerHand) => {
  const { value, soft } = calculateHandValue(dealerHand);
  return value < 17 || (value === 17 && soft);
};

export const determineWinner = (playerHand, dealerHand) => {
  const playerValue = calculateHandValue(playerHand).value;
  const dealerValue = calculateHandValue(dealerHand).value;
  const playerBJ = isBlackjack(playerHand);
  const dealerBJ = isBlackjack(dealerHand);

  if (playerValue > 21) return 'bust';
  if (dealerValue > 21) return 'win';
  if (playerBJ && !dealerBJ) return 'blackjack';
  if (dealerBJ && !playerBJ) return 'lose';
  if (playerValue > dealerValue) return 'win';
  if (dealerValue > playerValue) return 'lose';
  return 'push';
};

export const calculatePayout = (result, bet) => {
  switch (result) {
    case 'blackjack':
      return bet * 1.5;
    case 'win':
      return bet;
    case 'push':
      return 0;
    case 'lose':
    case 'bust':
      return -bet;
    default:
      return 0;
  }
};

export const getRunningCount = (cards) => {
  return cards.reduce((count, card) => {
    return count + COUNTING_VALUES[card.rank];
  }, 0);
};

export const getTrueCount = (runningCount, decksRemaining) => {
  if (decksRemaining <= 0) return 0;
  return Math.round(runningCount / decksRemaining);
};

export const calculateKellyCriterion = (trueCount, bankroll, minBet, maxBet) => {
  const advantage = (trueCount - 1) * 0.005;

  if (advantage <= 0) return minBet;

  const kellyFraction = advantage;
  const optimalBet = Math.floor(bankroll * kellyFraction);

  return Math.max(minBet, Math.min(maxBet, optimalBet));
};

// One bet ramp for the whole app: the table minimum while the house has the
// edge (true count +1 or less), then a 1–8 unit spread as the count rises.
export const BET_RAMP = [
  { label: 'TC ≤ +1', units: 1 },
  { label: 'TC +2', units: 2 },
  { label: 'TC +3', units: 4 },
  { label: 'TC +4', units: 6 },
  { label: 'TC ≥ +5', units: 8 },
];

export const getBetUnits = (trueCount) => {
  if (trueCount <= 1) return 1;
  return BET_RAMP[Math.min(trueCount, 5) - 1].units;
};

export const getRecommendedBet = (trueCount, unitSize, minBet, maxBet) => {
  if (trueCount <= 1) return minBet;
  return Math.min(maxBet, Math.max(minBet, unitSize * getBetUnits(trueCount)));
};
