// How a counter at a real table works out the true count: estimate decks
// remaining from the discard tray to the nearest half deck, then divide.
import { getRecommendedBet } from './gameLogic';

/** Decks remaining as a counter would estimate them: nearest half deck, at least ½. */
export const estimateDecksRemaining = (cardsLeft) =>
  Math.max(0.5, Math.round((cardsLeft / 52) * 2) / 2);

/**
 * The true counts a careful counter could reasonably arrive at: the running
 * count divided by the half-deck estimate, rounded, floored or truncated.
 * Counters are taught all three conventions, so any of them is accepted.
 */
export const acceptableTrueCounts = (runningCount, decks) => {
  const exact = runningCount / decks;
  return [...new Set([Math.round(exact), Math.floor(exact), Math.trunc(exact)])].map((n) => n + 0);
};

/** The headline true count shown as the answer (rounded, like the rest of the app). */
export const trueCountFor = (runningCount, cardsLeft) => {
  const decks = estimateDecksRemaining(cardsLeft);
  return { decks, exact: runningCount / decks, tc: Math.round(runningCount / decks) + 0 };
};

export const isTrueCountOk = (answer, runningCount, cardsLeft) =>
  answer != null && acceptableTrueCounts(runningCount, estimateDecksRemaining(cardsLeft)).includes(answer);

/** A decks-remaining guess is right within half a deck of the truth. */
export const isDeckEstimateOk = (answer, cardsLeft) =>
  answer != null && Math.abs(answer - cardsLeft / 52) <= 0.5;

/** The bet the app's ramp calls for, with one unit = the table minimum. */
export const rampBet = (trueCount, minBet, maxBet = Infinity) =>
  getRecommendedBet(trueCount, minBet, minBet, maxBet);
