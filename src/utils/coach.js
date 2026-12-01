// Grades in-game decisions against basic strategy and the Hi-Lo true count.
// Pure functions: the game calls these at the moment a decision is made,
// before the action changes the hand.
import {
  INSURANCE_INDEX,
  calculateHandValue,
  describeDeviation,
  explainCell,
  findDeviation,
  formatCount,
  getBasicStrategyAction,
  getStrategyCell,
  normalizeRank,
} from './basicStrategy';
import { getRecommendedBet } from './gameLogic';

export const ACTION_LABELS = {
  hit: 'Hit',
  stand: 'Stand',
  double: 'Double',
  split: 'Split',
  surrender: 'Surrender',
};

const handLabel = (hand) => {
  const { value, soft } = calculateHandValue(hand);
  return `${soft ? 'soft' : 'hard'} ${value}`;
};

/**
 * Grade one playing decision.
 *
 * @returns {{
 *   kind: 'play', correct: boolean, action: string, bestAction: string,
 *   basicAction: string, deviation: object|null, title: string, reason: string,
 *   situation: string, trueCount: number
 * }}
 */
export const gradePlay = ({
  hand,
  upcard,
  action,
  trueCount,
  useCount = true,
  canDouble = true,
  canSurrender = true,
  canSplit = true,
}) => {
  const allowed = { canDouble, canSurrender, canSplit };
  const basicAction = getBasicStrategyAction(hand, upcard, canDouble, canSurrender, canSplit);
  const deviation = useCount ? findDeviation(hand, upcard, trueCount, allowed) : null;
  const bestAction = deviation ? deviation.action : basicAction;
  const correct = action === bestAction;

  const up = normalizeRank(upcard.rank);
  const situation = `${handLabel(hand)} vs ${up}`;
  const tc = formatCount(trueCount);
  const best = ACTION_LABELS[bestAction];
  const chosen = ACTION_LABELS[action];
  const cell = getStrategyCell(hand, upcard, { allowSplit: canSplit && hand.length === 2 });
  let basicReason = explainCell(cell);
  // The chart cell may call for a play the table doesn't allow right now.
  const firstTwo = hand.length === 2;
  if (['R', 'Rs', 'Rp'].includes(cell.code) && !(canSurrender && firstTwo)) {
    const fallback = ACTION_LABELS[basicAction].toLowerCase();
    basicReason = `The chart says surrender here, but surrender is only allowed on your first two cards before splitting. The fallback play is to ${fallback}.`;
  } else if (['D', 'Ds'].includes(cell.code) && !(canDouble && firstTwo)) {
    const fallback = ACTION_LABELS[basicAction].toLowerCase();
    basicReason = `The chart says double, but you can only double on your first two cards. The fallback play is to ${fallback}.`;
  }

  let title;
  let reason;
  if (deviation) {
    const { when } = describeDeviation(deviation);
    const indexRule = `At true count ${tc} (${when}), ${best.toLowerCase()} instead of the basic-strategy ${ACTION_LABELS[basicAction].toLowerCase()}.`;
    if (correct) {
      title = `Good count play: ${best}`;
      reason = `${indexRule} The count changed the right play here, and you caught it.`;
    } else if (action === basicAction) {
      title = `Basic strategy says ${chosen}, but the count says ${best}`;
      reason = `${indexRule} This is an index play; with this count the remaining cards make ${best.toLowerCase()} the better play.`;
    } else {
      title = `Mistake: the play is ${best}`;
      reason = indexRule;
    }
  } else if (correct) {
    title = `Good play: ${best}`;
    reason = basicReason;
  } else {
    title = `Mistake: the play is ${best}, not ${chosen}`;
    reason = basicReason;
    if (action === 'split' && normalizeRank(hand[0].rank) === '10') {
      reason = 'Never split tens: 20 wins most hands, while two hands starting from 10 win less in total.';
    } else if (action === 'double' && calculateHandValue(hand).value >= 12 && !calculateHandValue(hand).soft) {
      reason = `${basicReason} Doubling a stiff hand puts more money out when you're the underdog.`;
    }
  }

  // When counting, say so explicitly if the count didn't change anything, so the
  // player learns which hands *don't* need an index check.
  if (useCount && !deviation && correct) {
    reason += ` (True count ${tc}: no index play applies.)`;
  }

  return {
    kind: 'play',
    correct,
    action,
    bestAction,
    basicAction,
    deviation,
    title,
    reason,
    situation,
    trueCount,
  };
};

/** Grade the insurance decision (offered when the dealer shows an Ace). */
export const gradeInsurance = ({ took, trueCount, useCount = true }) => {
  const shouldTake = useCount && trueCount >= INSURANCE_INDEX;
  const correct = took === shouldTake;
  const tc = formatCount(trueCount);
  let title;
  let reason;
  if (shouldTake) {
    title = correct ? 'Good count play: took insurance' : 'Mistake: take insurance at this count';
    reason = `Insurance pays 2:1 and wins when the hole card is a ten. At true count ${tc} (≥ +${INSURANCE_INDEX}) enough tens remain that it's a winning bet.`;
  } else {
    title = correct ? 'Good play: no insurance' : 'Mistake: insurance is a losing bet here';
    reason = useCount
      ? `Below a true count of +${INSURANCE_INDEX} (now ${tc}) there aren't enough tens left for insurance to pay off.`
      : 'Without counting, insurance loses about 7% of what you put on it. Always decline.';
  }
  return {
    kind: 'insurance',
    correct,
    action: took ? 'insurance' : 'no-insurance',
    title,
    reason,
    situation: 'Insurance vs dealer Ace',
    trueCount,
  };
};

/**
 * Grade the bet size against the app's bet ramp (one unit = the table
 * minimum): bet the minimum at a true count of +1 or less, more above it.
 */
export const gradeBet = ({ bet, minBet, trueCount, maxBet = Infinity }) => {
  const tc = formatCount(trueCount);
  const suggested = getRecommendedBet(trueCount, minBet, minBet, maxBet);
  let correct;
  let title;
  let reason;
  if (trueCount <= 1) {
    correct = bet <= minBet;
    title = correct ? 'Good bet: table minimum' : 'Bet too big for this count';
    reason = correct
      ? `At true count ${tc} the house still has the edge, so bet the minimum.`
      : `At true count ${tc} the house has the edge. Bet the minimum ($${minBet}) and save bigger bets for a count of +2 or more.`;
  } else {
    correct = bet > minBet;
    title = correct ? 'Good bet: raised with the count' : 'Raise your bet: the count is in your favor';
    reason = correct
      ? `At true count ${tc} you have the edge, so a bigger bet is right (the bet ramp suggests $${suggested}).`
      : `At true count ${tc} you have the edge. The bet ramp suggests $${suggested} instead of the minimum.`;
  }
  return { kind: 'bet', correct, action: 'bet', title, reason, situation: `Bet $${bet}`, trueCount };
};
