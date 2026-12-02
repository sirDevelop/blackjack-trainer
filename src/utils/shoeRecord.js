// Records of shoes played at the table: what's saved, how a shoe is scored,
// and the cross-shoe views the Review tab shows.
import { describeDeviation } from './basicStrategy';
import { acceptableTrueCounts, estimateDecksRemaining, isDeckEstimateOk } from './count';

/** The part of a coach grade worth keeping (see utils/coach.js). */
export const compactGrade = (g) => ({
  kind: g.kind,
  correct: g.correct,
  situation: g.situation,
  trueCount: g.trueCount,
  action: g.action,
  bestAction: g.bestAction ?? null,
  title: g.title,
  index: g.deviation ? describeDeviation(g.deviation) : null,
});

/**
 * Grade a count check: running count exact, decks remaining within half a
 * deck, true count by any accepted rounding (or the table's own figure).
 */
export const gradeCountCheck = ({ answers, runningCount, cardsRemaining, tableTrueCount, final = false, askDecks = true }) => {
  const { rc = null, decks = null, tc = null } = answers;
  const estimate = estimateDecksRemaining(cardsRemaining);
  const accepted = acceptableTrueCounts(runningCount, estimate);
  if (tableTrueCount != null && !accepted.includes(tableTrueCount)) accepted.push(tableTrueCount);
  return {
    final,
    rc,
    actualRc: runningCount,
    rcOk: rc === runningCount,
    decks,
    exactDecks: cardsRemaining / 52,
    actualDecks: estimate,
    decksOk: askDecks ? isDeckEstimateOk(decks, cardsRemaining) : null,
    tc,
    actualTc: Math.round(runningCount / estimate) + 0,
    tcOk: tc != null && accepted.includes(tc),
  };
};

const tally = (list, ok = (x) => x.correct) => [list.filter(ok).length, list.length];

/** Accuracy by area for one shoe (or several, concatenated): [right, total] pairs. */
export const summarize = (records) => {
  const list = Array.isArray(records) ? records : [records];
  const grades = list.flatMap((r) => r.grades ?? []);
  const checks = list.flatMap((r) => r.checks ?? []);
  const plays = grades.filter((g) => g.kind === 'play');
  return {
    plays: tally(plays),
    index: tally(plays.filter((g) => g.index)),
    bets: tally(grades.filter((g) => g.kind === 'bet')),
    insurance: tally(grades.filter((g) => g.kind === 'insurance')),
    rc: tally(checks, (c) => c.rcOk),
    decks: tally(checks.filter((c) => c.decksOk != null), (c) => c.decksOk),
    tc: tally(checks, (c) => c.tcOk),
    rounds: list.reduce((n, r) => n + (r.rounds ?? 0), 0),
    net: list.reduce((n, r) => n + (r.net ?? 0), 0),
    peeks: list.reduce((n, r) => n + (r.peeks ?? 0), 0),
    cheatSheet: list.reduce((n, r) => n + (r.cheatSheet ?? 0), 0),
  };
};

/** The playing situations missed most often across shoes. */
export const mostMissed = (records, limit = 12) => {
  const map = new Map();
  for (const r of records) {
    for (const g of r.grades ?? []) {
      if (g.correct || g.kind !== 'play') continue;
      const m = map.get(g.situation) ?? { situation: g.situation, misses: 0 };
      m.misses += 1;
      m.last = g;
      map.set(g.situation, m);
    }
  }
  return [...map.values()].sort((a, b) => b.misses - a.misses).slice(0, limit);
};

/** Target accuracy for each area: below it the tile shows a warning. */
export const TARGETS = { plays: 0.98, index: 0.9, bets: 0.9, insurance: 1, rc: 0.9, decks: 0.8, tc: 0.9 };

export const AREA_LABELS = {
  plays: 'Playing',
  index: 'Index plays',
  bets: 'Bet ramp',
  insurance: 'Insurance',
  rc: 'Running count',
  decks: 'Deck estimate',
  tc: 'True count',
};

/** 'good' | 'warn' | 'bad' | null for a [right, total] pair against its target. */
export const status = ([right, total], target) => {
  if (!total) return null;
  const p = right / total;
  if (p >= target) return 'good';
  return p >= target - 0.15 ? 'warn' : 'bad';
};
