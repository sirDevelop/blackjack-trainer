// Pure helpers for the counting drills: card streams, deck estimation,
// true count + bet reps, and strategy flashcard spots (basic, index plays and
// insurance). Every generator takes an injectable `rand` so tests are seeded.
import { COUNTING_VALUES, RANKS, SUITS } from './constants';
import { DEVIATIONS, INSURANCE_INDEX } from './basicStrategy';
import { gradeInsurance, gradePlay } from './coach';
import { handForCell, randomHand } from './drill';
import { acceptableTrueCounts, estimateDecksRemaining, isTrueCountOk, rampBet, trueCountFor } from './count';

export const randInt = (n, rand = Math.random) => Math.floor(rand() * n);

/** A shuffled shoe of `decks` decks. */
export const shuffledShoe = (decks = 6, rand = Math.random) => {
  const cards = [];
  for (let d = 0; d < decks; d++) for (const suit of SUITS) for (const rank of RANKS) cards.push({ rank, suit });
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randInt(i + 1, rand);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
};

/** The first `n` cards off a shuffled 6-deck shoe (so the count needn't end at 0). */
export const cardStream = (n, rand = Math.random) => shuffledShoe(6, rand).slice(0, n);

export const runningCountOf = (cards) => cards.reduce((sum, c) => sum + COUNTING_VALUES[c.rank], 0);

// ---------------------------------------------------------------------------
// Deck estimation
// ---------------------------------------------------------------------------

/** A tray with at least half a deck played and at least half a deck left. */
export const deckEstimationItem = (decks, rand = Math.random) => {
  const total = decks * 52;
  const discarded = 26 + randInt(total - 51, rand);
  const choices = [];
  for (let d = 0.5; d < decks; d += 0.5) choices.push(d);
  return { total, discarded, actual: (total - discarded) / 52, choices };
};

/** Full credit within ¼ deck, half credit within ½ deck. */
export const scoreDeckEstimate = (guess, actual) => {
  const err = Math.abs(guess - actual);
  return { err, score: err <= 0.25 ? 1 : err <= 0.5 ? 0.5 : 0 };
};

// ---------------------------------------------------------------------------
// True count and bet
// ---------------------------------------------------------------------------

export const trueCountItem = (decks, rand = Math.random) => {
  const total = decks * 52;
  const discarded = 26 + randInt(Math.round(total * 0.85) - 26, rand);
  const remaining = total - discarded;
  const runningCount = randInt(27, rand) - 9;
  return { total, discarded, remaining, runningCount, ...trueCountFor(runningCount, remaining) };
};

/**
 * Grade a true count and bet answer. The true count is right for any accepted
 * rounding of RC ÷ the half-deck estimate; "close" if it matches a deck
 * estimate half a deck either way. The bet is right if it's the ramp bet for
 * any accepted true count.
 */
export const gradeTrueCountAnswer = ({ item, tcAnswer, betAnswer, minBet, maxBet = Infinity }) => {
  const { runningCount, remaining } = item;
  const decks = estimateDecksRemaining(remaining);
  const tcOk = isTrueCountOk(tcAnswer, runningCount, remaining);
  const near = [decks - 0.5, decks + 0.5].filter((d) => d >= 0.5).flatMap((d) => acceptableTrueCounts(runningCount, d));
  const close = !tcOk && tcAnswer != null && near.includes(tcAnswer);
  const okBets = acceptableTrueCounts(runningCount, decks).map((tc) => rampBet(tc, minBet, maxBet));
  const rec = rampBet(item.tc, minBet, maxBet);
  const betOk = betAnswer != null && okBets.includes(betAnswer);
  return { tcOk, close, betOk, rec, decks, score: ((tcOk ? 1 : close ? 0.5 : 0) + (betOk ? 1 : 0)) / 2 };
};

// ---------------------------------------------------------------------------
// Strategy flashcards
// ---------------------------------------------------------------------------

const OFFSETS = [-2, -1, -1, 0, 0, 1, 1, 2];

/** What the table allows for an index spot, so the deviation can apply. */
export const optionsForDeviation = (d) => ({
  canDouble: true,
  canSplit: Boolean(d.pair),
  canSurrender: d.unlessSurrender ? false : true,
});

/** A flashcard for one index play at a given true count. */
export const indexSpot = (d, trueCount, rand = Math.random) => {
  const { playerHand, dealerUpcard } = d.pair
    ? handForCell('pair', '10', d.upcard, rand)
    : handForCell('hard', String(d.total), d.upcard, rand);
  return { kind: 'play', hand: playerHand, upcard: dealerUpcard, trueCount, useCount: true, deviation: d, ...optionsForDeviation(d) };
};

const insuranceSpot = (trueCount, rand) => {
  const { playerHand } = handForCell('hard', String(12 + randInt(5, rand)), 'A', rand);
  return { kind: 'insurance', hand: playerHand, upcard: { rank: 'A', suit: SUITS[randInt(4, rand)] }, trueCount };
};

/**
 * One flashcard. `mixed` is about half index plays (and insurance), half
 * random basic-strategy hands at a random count; `index` is index plays only;
 * `basic` ignores the count.
 */
export const flashcardSpot = (mode = 'mixed', rand = Math.random) => {
  if (mode === 'index' || (mode === 'mixed' && rand() < 0.45)) {
    const pickIns = randInt(DEVIATIONS.length + 1, rand) === DEVIATIONS.length;
    const offset = OFFSETS[randInt(OFFSETS.length, rand)];
    if (pickIns) return insuranceSpot(INSURANCE_INDEX + offset, rand);
    const d = DEVIATIONS[randInt(DEVIATIONS.length, rand)];
    return indexSpot(d, d.index + offset, rand);
  }
  const { playerHand, dealerUpcard } = randomHand('all', rand);
  const isPair = playerHand[0].rank === playerHand[1].rank ||
    (['10', 'J', 'Q', 'K'].includes(playerHand[0].rank) && ['10', 'J', 'Q', 'K'].includes(playerHand[1].rank));
  return {
    kind: 'play',
    hand: playerHand,
    upcard: dealerUpcard,
    trueCount: mode === 'basic' ? 0 : randInt(10, rand) - 3,
    useCount: mode !== 'basic',
    canDouble: true,
    canSplit: isPair,
    canSurrender: true,
  };
};

/** Grade an answer to a flashcard: an action name, or true/false for insurance. */
export const gradeSpot = (spot, answer) =>
  spot.kind === 'insurance'
    ? gradeInsurance({ took: answer, trueCount: spot.trueCount, useCount: true })
    : gradePlay({
      hand: spot.hand,
      upcard: spot.upcard,
      action: answer,
      trueCount: spot.trueCount,
      useCount: spot.useCount,
      canDouble: spot.canDouble,
      canSurrender: spot.canSurrender,
      canSplit: spot.canSplit,
    });

// ---------------------------------------------------------------------------
// Readiness check
// ---------------------------------------------------------------------------

export const READINESS = { flashcards: 20, flashPass: 0.9, tcReps: 10, tcPass: 0.8, defaultCountSecs: 40 };

export const readinessPassed = ({ countOk, countTime, countSecs, strategy, tc }) => {
  const parts = {
    count: countOk && countTime <= countSecs,
    strategy: strategy >= READINESS.flashPass,
    tc: tc >= READINESS.tcPass,
  };
  return { ...parts, pass: parts.count && parts.strategy && parts.tc };
};

/** Same calendar day in the user's time zone. */
export const isToday = (iso, now = new Date()) => new Date(iso).toDateString() === now.toDateString();
