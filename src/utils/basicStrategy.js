// Basic strategy engine — the single source of truth for the trainer, the
// in-game hints and the printable charts.
//
// Rules: 4–8 decks, dealer hits soft 17 (H17), double after split (DAS),
// late surrender (LS). Ten-value cards (10, J, Q, K) are interchangeable.

export const RULES_LABEL = '6 decks · Dealer hits soft 17 · Double after split · Late surrender';

export const DEALER_UPCARDS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];

// Cell codes:
//   H  hit            S  stand
//   D  double, otherwise hit         Ds double, otherwise stand
//   R  surrender, otherwise hit      Rs surrender, otherwise stand
//   P  split          Rp surrender, otherwise split
//   -  (pairs only) don't split — play the hand by its total
export const CODE_LABELS = {
  H: 'Hit',
  S: 'Stand',
  D: 'Double (else hit)',
  Ds: 'Double (else stand)',
  R: 'Surrender (else hit)',
  Rs: 'Surrender (else stand)',
  P: 'Split',
  Rp: 'Surrender (else split)',
};

const row = (codes) =>
  Object.fromEntries(codes.trim().split(/\s+/).map((code, i) => [DEALER_UPCARDS[i], code]));

//                   2  3  4  5  6  7  8  9  10 A
const ALL_HIT = row('H  H  H  H  H  H  H  H  H  H');
const ALL_STAND = row('S  S  S  S  S  S  S  S  S  S');

export const HARD_TABLE = {
  4: ALL_HIT, 5: ALL_HIT, 6: ALL_HIT, 7: ALL_HIT, 8: ALL_HIT,
  9: row('H  D  D  D  D  H  H  H  H  H'),
  10: row('D  D  D  D  D  D  D  D  H  H'),
  11: row('D  D  D  D  D  D  D  D  D  D'),
  12: row('H  H  S  S  S  H  H  H  H  H'),
  13: row('S  S  S  S  S  H  H  H  H  H'),
  14: row('S  S  S  S  S  H  H  H  H  H'),
  15: row('S  S  S  S  S  H  H  H  R  R'),
  16: row('S  S  S  S  S  H  H  R  R  R'),
  17: row('S  S  S  S  S  S  S  S  S  Rs'),
  18: ALL_STAND, 19: ALL_STAND, 20: ALL_STAND, 21: ALL_STAND,
};

// Keyed by soft total (A,2 = 13 … A,9 = 20). Soft 12 only arises from A,A
// when splitting isn't allowed.
export const SOFT_TABLE = {
  12: ALL_HIT,
  13: row('H  H  H  D  D  H  H  H  H  H'),
  14: row('H  H  H  D  D  H  H  H  H  H'),
  15: row('H  H  D  D  D  H  H  H  H  H'),
  16: row('H  H  D  D  D  H  H  H  H  H'),
  17: row('H  D  D  D  D  H  H  H  H  H'),
  18: row('Ds Ds Ds Ds Ds S  S  H  H  H'),
  19: row('S  S  S  S  Ds S  S  S  S  S'),
  20: ALL_STAND, 21: ALL_STAND,
};

// Keyed by the paired rank. '-' means "don't split"; fall through to the
// hard/soft total.
export const PAIR_TABLE = {
  A: row('P  P  P  P  P  P  P  P  P  P'),
  10: row('-  -  -  -  -  -  -  -  -  -'),
  9: row('P  P  P  P  P  -  P  P  -  -'),
  8: row('P  P  P  P  P  P  P  P  P  Rp'),
  7: row('P  P  P  P  P  P  -  -  -  -'),
  6: row('P  P  P  P  P  -  -  -  -  -'),
  5: row('-  -  -  -  -  -  -  -  -  -'),
  4: row('-  -  -  P  P  -  -  -  -  -'),
  3: row('P  P  P  P  P  P  -  -  -  -'),
  2: row('P  P  P  P  P  P  -  -  -  -'),
};

export const normalizeRank = (rank) => (['J', 'Q', 'K'].includes(rank) ? '10' : rank);

export const calculateHandValue = (hand) => {
  let value = 0;
  let aces = 0;

  for (const card of hand) {
    const rank = normalizeRank(card.rank);
    if (rank === 'A') {
      aces++;
      value += 11;
    } else {
      value += Number(rank);
    }
  }

  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }

  return { value, soft: aces > 0 };
};

export const isPairHand = (hand) =>
  hand.length === 2 && normalizeRank(hand[0].rank) === normalizeRank(hand[1].rank);

/**
 * Find the chart cell that decides this hand.
 * Returns { table: 'pair' | 'soft' | 'hard', row, upcard, code }.
 */
export const getStrategyCell = (playerHand, dealerUpcard, { allowSplit = true } = {}) => {
  const upcard = normalizeRank(dealerUpcard.rank);

  if (allowSplit && isPairHand(playerHand)) {
    const pairRank = normalizeRank(playerHand[0].rank);
    const code = PAIR_TABLE[pairRank][upcard];
    if (code !== '-') {
      return { table: 'pair', row: pairRank, upcard, code };
    }
  }

  const { value, soft } = calculateHandValue(playerHand);
  if (soft && SOFT_TABLE[value]) {
    return { table: 'soft', row: value, upcard, code: SOFT_TABLE[value][upcard] };
  }
  const hardRow = Math.min(Math.max(value, 4), 21);
  return { table: 'hard', row: hardRow, upcard, code: HARD_TABLE[hardRow][upcard] };
};

/** Turn a chart code into a concrete action given what the table allows. */
export const resolveCode = (code, { canDouble = true, canSurrender = true } = {}) => {
  switch (code) {
    case 'H': return 'hit';
    case 'S': return 'stand';
    case 'D': return canDouble ? 'double' : 'hit';
    case 'Ds': return canDouble ? 'double' : 'stand';
    case 'R': return canSurrender ? 'surrender' : 'hit';
    case 'Rs': return canSurrender ? 'surrender' : 'stand';
    case 'P': return 'split';
    case 'Rp': return canSurrender ? 'surrender' : 'split';
    default: return 'stand';
  }
};

export const getBasicStrategyAction = (
  playerHand,
  dealerUpcard,
  canDoubleDown = true,
  canSurrender = true,
  canSplit = true,
) => {
  const firstTwo = playerHand.length === 2;
  const cell = getStrategyCell(playerHand, dealerUpcard, { allowSplit: canSplit && firstTwo });
  return resolveCode(cell.code, {
    canDouble: canDoubleDown && firstTwo,
    canSurrender: canSurrender && firstTwo,
  });
};

const WEAK_UPCARDS = ['2', '3', '4', '5', '6'];

/** Plain-English reason for the chart decision in this cell. */
export const explainCell = ({ table, row, upcard, code }) => {
  const weak = WEAK_UPCARDS.includes(upcard);
  const up = upcard === 'A' ? 'an Ace' : upcard === '8' ? 'an 8' : `a ${upcard}`;

  if (table === 'pair') {
    if (row === 'A') return 'Always split Aces: two hands starting at 11 beat one soft 12.';
    if (row === '8' && code === 'Rp') return 'Against an Ace, 8,8 does so badly that giving up half your bet is cheaper; split if surrender isn’t offered.';
    if (row === '8') return 'Always split 8s: 16 is the worst total, while each 8 is a decent start.';
    if (row === '9') return `9,9 makes 18, but splitting against ${up} turns one modest hand into two good ones.`;
    return `The dealer shows ${up}${weak ? ', a bust card' : ''}. Splitting ${row}s (with double-after-split) wins more than playing ${Number(row) * 2}.`;
  }

  if (code === 'R' || code === 'Rs') {
    return `Hard ${row} against ${up} loses more than half the time even with perfect play, so surrendering half the bet saves money.`;
  }

  if (table === 'soft') {
    const label = `Soft ${row} (A,${row - 11})`;
    if (code === 'D' || code === 'Ds') {
      return `${label} can't bust on one card, and a dealer showing ${up} busts often. Double to get more money out while they're weak.`;
    }
    if (row >= 19) return `${label} is already strong. Stand.`;
    if (row === 18 && code === 'S') return 'Soft 18 is a winning total against a 7 or 8, so stand.';
    if (row === 18) return `Soft 18 is behind against ${up}. Hitting can't bust you and improves the hand.`;
    return `${label} can't bust on one card. Hit to improve it.`;
  }

  // Hard totals
  if (row <= 8) return `Hard ${row} can't bust. Always hit.`;
  if (code === 'D') {
    return row === 11
      ? 'With 11, a ten-value card gives you 21. Double against every upcard (H17 rules).'
      : `Hard ${row} against ${up}: you're the favorite, so double to get more money on a winning spot.`;
  }
  if (row >= 17) return `Hard ${row} is a strong total. Stand and keep it; any other play risks it for little gain.`;
  if (row >= 12 && code === 'S') {
    return `The dealer shows ${up}, a bust card: they must hit to 17 and bust often. Don't risk busting yourself.`;
  }
  if (row >= 12) {
    return weak
      ? `Even against ${up}, hard 12 only busts on a 10-value card. Hitting wins slightly more here.`
      : `A dealer showing ${up} will usually make 17 or more, so ${row} loses if you stand. Hit despite the bust risk.`;
  }
  return `Hard ${row} can't bust. Hit to build a better hand.`;
};

// Hi-Lo index plays for this game (H17, multi-deck): the Illustrious 18 and
// the Fab 4 surrenders. `pair: true` means the hand must be a pair of tens.
// `direction` says which side of the index the true count must be on for the
// play to apply. `unlessSurrender` marks plays that only apply when late
// surrender isn't available (with surrender, surrendering 15/16 is better),
// and `withSurrender` marks the Fab 4, which only apply when it is.
// 11 vs A isn't listed: under H17 basic strategy already doubles it.
export const DEVIATIONS = [
  { total: 16, upcard: '10', index: 0, direction: 'atOrAbove', action: 'stand', unlessSurrender: true },
  { total: 15, upcard: '10', index: 4, direction: 'atOrAbove', action: 'stand', unlessSurrender: true },
  { total: 16, upcard: '9', index: 5, direction: 'atOrAbove', action: 'stand', unlessSurrender: true },
  { total: 13, upcard: '2', index: -1, direction: 'below', action: 'hit' },
  { total: 13, upcard: '3', index: -2, direction: 'below', action: 'hit' },
  { total: 12, upcard: '2', index: 3, direction: 'atOrAbove', action: 'stand' },
  { total: 12, upcard: '3', index: 2, direction: 'atOrAbove', action: 'stand' },
  { total: 12, upcard: '4', index: 0, direction: 'below', action: 'hit' },
  { total: 12, upcard: '5', index: -2, direction: 'below', action: 'hit' },
  { total: 12, upcard: '6', index: -1, direction: 'below', action: 'hit' },
  { total: 10, upcard: '10', index: 4, direction: 'atOrAbove', action: 'double' },
  { total: 10, upcard: 'A', index: 3, direction: 'atOrAbove', action: 'double' },
  { total: 9, upcard: '2', index: 1, direction: 'atOrAbove', action: 'double' },
  { total: 9, upcard: '7', index: 3, direction: 'atOrAbove', action: 'double' },
  { total: 20, pair: true, upcard: '5', index: 5, direction: 'atOrAbove', action: 'split' },
  { total: 20, pair: true, upcard: '6', index: 4, direction: 'atOrAbove', action: 'split' },
  // Fab 4 surrenders
  { total: 14, upcard: '10', index: 3, direction: 'atOrAbove', action: 'surrender', withSurrender: true },
  { total: 15, upcard: '9', index: 2, direction: 'atOrAbove', action: 'surrender', withSurrender: true },
  { total: 15, upcard: '10', index: 0, direction: 'below', action: 'hit', withSurrender: true },
  { total: 15, upcard: 'A', index: -1, direction: 'below', action: 'hit', withSurrender: true },
];

/** Take insurance when the Hi-Lo true count is at least this. */
export const INSURANCE_INDEX = 3;

export const deviationApplies = (d, trueCount) => {
  if (d.direction === 'atOrAbove') return trueCount >= d.index;
  if (d.direction === 'atOrBelow') return trueCount <= d.index;
  return trueCount < d.index;
};

export const formatCount = (n) => (n > 0 ? `+${n}` : String(n));

export const describeDeviation = (d) => {
  const note = d.unlessSurrender ? ' (no surrender)' : d.withSurrender ? ' (surrender allowed)' : '';
  const hand = d.pair ? '10,10' : `Hard ${d.total}${note}`;
  const when =
    d.direction === 'atOrAbove' ? `TC ≥ ${formatCount(d.index)}`
      : d.direction === 'atOrBelow' ? `TC ≤ ${formatCount(d.index)}`
        : `TC < ${formatCount(d.index)}`;
  const action = d.action[0].toUpperCase() + d.action.slice(1);
  return { hand, upcard: d.upcard, when, action };
};

/**
 * The index play that applies to this hand at this true count, if any.
 * Options say what the table allows right now (defaults: everything).
 */
export const findDeviation = (
  playerHand,
  dealerUpcard,
  trueCount,
  { canDouble = true, canSurrender = true, canSplit = true } = {},
) => {
  const { value, soft } = calculateHandValue(playerHand);
  const up = normalizeRank(dealerUpcard.rank);
  const firstTwo = playerHand.length === 2;
  const tenPair = isPairHand(playerHand) && normalizeRank(playerHand[0].rank) === '10';

  return (
    DEVIATIONS.find((d) => {
      if (d.upcard !== up || d.total !== value || !deviationApplies(d, trueCount)) return false;
      if (d.pair) return tenPair && canSplit;
      if (soft) return false;
      if (d.action === 'double' && !(canDouble && firstTwo)) return false;
      if (d.unlessSurrender && canSurrender && firstTwo) return false;
      if (d.withSurrender && !(canSurrender && firstTwo)) return false;
      return true;
    }) ?? null
  );
};

export const getDeviationAction = (playerHand, dealerUpcard, trueCount, options = {}) => {
  const play = findDeviation(playerHand, dealerUpcard, trueCount, options);
  if (play) return play.action;
  const { canDouble = true, canSurrender = true, canSplit = true } = options;
  return getBasicStrategyAction(playerHand, dealerUpcard, canDouble, canSurrender, canSplit);
};
