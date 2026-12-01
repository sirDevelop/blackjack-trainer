// Drill helpers for the basic strategy trainer: chart layout, generating a
// hand for any chart cell, and a small spaced-repetition scheduler so missed
// hands come back until they're learned.
import { SUITS } from './constants';
import {
  DEALER_UPCARDS,
  HARD_TABLE,
  SOFT_TABLE,
  PAIR_TABLE,
  getStrategyCell,
  isPairHand,
  normalizeRank,
} from './basicStrategy';

// Rows shown on the charts. `totals` are the hand totals a row stands for.
export const CHART_ROWS = {
  hard: [
    { key: '8', label: '5–8', totals: [5, 6, 7, 8] },
    ...[9, 10, 11, 12, 13, 14, 15, 16, 17].map((t) => ({ key: String(t), label: String(t), totals: [t] })),
    { key: '18', label: '18+', totals: [18, 19] },
  ],
  soft: [13, 14, 15, 16, 17, 18, 19, 20].map((t) => ({
    key: String(t),
    label: `A,${t - 11}`,
    totals: [t],
  })),
  pair: ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'].map((r) => ({
    key: r,
    label: `${r},${r}`,
  })),
};

export const TABLE_TITLES = { hard: 'Hard totals', soft: 'Soft totals', pair: 'Pairs' };

/** Chart code for a displayed cell (pairs that aren't split show the total's play). */
export const chartCode = (table, rowKey, upcard) => {
  if (table === 'hard') return HARD_TABLE[rowKey][upcard];
  if (table === 'soft') return SOFT_TABLE[rowKey][upcard];
  const code = PAIR_TABLE[rowKey][upcard];
  if (code !== '-') return code;
  const hand = [{ rank: rowKey }, { rank: rowKey }];
  return getStrategyCell(hand, { rank: upcard }, { allowSplit: false }).code;
};

export const cellKey = (table, rowKey, upcard) => `${table}:${rowKey}:${upcard}`;

export const parseCellKey = (key) => {
  const [table, row, upcard] = key.split(':');
  return { table, row, upcard };
};

/** Map a decided cell (from getStrategyCell) to the chart row it's displayed in. */
export const chartRowFor = (table, row) => {
  if (table === 'pair') return String(row);
  const n = Number(row);
  if (table === 'hard') {
    if (n <= 8) return '8';
    if (n >= 18) return '18';
  }
  return String(n);
};

/**
 * The chart cell a hand is displayed and tracked under. Pairs always live on
 * the pairs chart (even 5,5 or 10,10, which are played by their total) so a
 * missed 5,5 comes back as 5,5 rather than as some other hard 10.
 */
export const displayCell = (playerHand, dealerUpcard) => {
  const upcard = normalizeRank(dealerUpcard.rank);
  if (isPairHand(playerHand)) {
    return { table: 'pair', row: normalizeRank(playerHand[0].rank), upcard };
  }
  const cell = getStrategyCell(playerHand, dealerUpcard);
  return { table: cell.table, row: chartRowFor(cell.table, cell.row), upcard };
};

const pick = (arr, rand = Math.random) => arr[Math.floor(rand() * arr.length)];
const TEN_RANKS = ['10', 'J', 'Q', 'K'];
const card = (rank, rand) => ({
  rank: rank === '10' ? pick(TEN_RANKS, rand) : rank,
  suit: pick(SUITS, rand),
});

/** Two-card starting hand and dealer upcard that land on the given chart cell. */
export const handForCell = (table, rowKey, upcard, rand = Math.random) => {
  let ranks;
  if (table === 'pair') {
    ranks = [rowKey, rowKey];
    const playerHand = ranks.map((r) => card(r, rand));
    // Keep tens as a true pair visually (K,K rather than K,Q).
    if (rowKey === '10') playerHand[1].rank = playerHand[0].rank;
    return { playerHand, dealerUpcard: card(upcard, rand) };
  }
  if (table === 'soft') {
    ranks = ['A', String(Number(rowKey) - 11)];
  } else {
    const row = CHART_ROWS.hard.find((r) => r.key === rowKey);
    const options = [];
    for (const total of row.totals) {
      for (let a = 2; a <= 10; a++) {
        const b = total - a;
        if (b >= 2 && b <= 10 && b !== a) options.push([String(a), String(b)]);
      }
    }
    ranks = pick(options, rand);
  }
  if (rand() < 0.5) ranks = [ranks[1], ranks[0]];
  return { playerHand: ranks.map((r) => card(r, rand)), dealerUpcard: card(upcard, rand) };
};

/** Random starting hand, dealt like a shoe (each rank equally likely, tens ×4). */
export const randomHand = (filter = 'all', rand = Math.random) => {
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  for (let tries = 0; tries < 200; tries++) {
    const playerHand = [card(pick(ranks, rand), rand), card(pick(ranks, rand), rand)];
    const dealerUpcard = card(pick(ranks, rand), rand);
    const cell = getStrategyCell(playerHand, dealerUpcard);
    const isBlackjack = cell.table === 'soft' && cell.row === 21;
    if (isBlackjack) continue;
    if (filter === 'all' || filter === displayCell(playerHand, dealerUpcard).table) {
      return { playerHand, dealerUpcard };
    }
  }
  // Filters are always satisfiable; this is just a safety net.
  const rows = CHART_ROWS[filter === 'all' ? 'hard' : filter];
  return handForCell(filter === 'all' ? 'hard' : filter, pick(rows, rand).key, pick(DEALER_UPCARDS, rand), rand);
};

// ---------------------------------------------------------------------------
// Spaced repetition (Leitner-style)
//
// A miss puts the cell in box 0 and brings it back 3 hands later. Each correct
// review moves it up a box and pushes the next review further out; clearing
// the last box retires it. Another miss drops it back to box 0.
// ---------------------------------------------------------------------------
export const REVIEW_GAPS = [3, 8, 20];

export const scheduleAnswer = (reviews, key, correct, handNumber) => {
  const next = { ...reviews };
  const current = reviews[key];
  if (!correct) {
    next[key] = { box: 0, due: handNumber + REVIEW_GAPS[0] };
  } else if (current) {
    const box = current.box + 1;
    if (box >= REVIEW_GAPS.length) delete next[key];
    else next[key] = { box, due: handNumber + REVIEW_GAPS[box] };
  }
  return next;
};

/** The most overdue review at this hand number, or null. */
export const dueReview = (reviews, handNumber) => {
  let best = null;
  for (const [key, r] of Object.entries(reviews)) {
    if (r.due <= handNumber && (!best || r.due < best.due)) best = { key, ...r };
  }
  return best;
};
