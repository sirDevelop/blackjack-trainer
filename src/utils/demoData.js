// Made-up history for demo mode (?demo=1), so the Review and Journal tabs
// have something to show. It's written under a separate storage prefix and
// reseeded on every demo load; a visitor's real data is never touched.
import { DEVIATIONS, describeDeviation } from './basicStrategy';

const DAY = 864e5;
const iso = (now, daysAgo, hour = 20) => {
  const d = new Date(now - daysAgo * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const dev = (total, upcard) => describeDeviation(DEVIATIONS.find((d) => d.total === total && d.upcard === upcard));

const play = (situation, correct, trueCount, action, bestAction, index = null) => ({
  kind: 'play',
  correct,
  situation,
  trueCount,
  action,
  bestAction,
  index,
  title: correct ? `Good play: ${bestAction}` : `Mistake: the play is ${bestAction[0].toUpperCase()}${bestAction.slice(1)}`,
});
const bet = (correct, trueCount) => ({
  kind: 'bet',
  correct,
  situation: 'Bet',
  trueCount,
  action: 'bet',
  title: correct ? 'Good bet' : 'Raise your bet: the count is in your favor',
});
const ins = (correct, trueCount) => ({
  kind: 'insurance',
  correct,
  situation: 'Insurance vs dealer Ace',
  trueCount,
  action: correct ? 'no-insurance' : 'insurance',
  title: correct ? 'Good play: no insurance' : 'Mistake: insurance is a losing bet here',
});
const check = (rc, cardsLeft, ok = { rc: true, decks: true, tc: true }, final = false) => {
  const decks = Math.max(0.5, Math.round((cardsLeft / 52) * 2) / 2);
  const tc = Math.round(rc / decks) + 0;
  return {
    final,
    rc: ok.rc ? rc : rc - 2,
    actualRc: rc,
    rcOk: ok.rc,
    decks: ok.decks ? decks : decks + 1,
    exactDecks: cardsLeft / 52,
    actualDecks: decks,
    decksOk: ok.decks,
    tc: ok.tc ? tc : tc + 1,
    actualTc: tc,
    tcOk: ok.tc,
  };
};

// Filler: correct plays and bets, so the misses stand out at a realistic rate.
const fill = (n, tc = 0) =>
  Array.from({ length: n }, (_, i) =>
    i % 3 === 0 ? bet(true, tc) : play(['hard 13 vs 4', 'soft 18 vs 9', 'hard 11 vs 6', 'pair 8 vs 10'][i % 4], true, tc, 'stand', 'stand'),
  );

const shoes = (now) => [
  {
    id: now - 3 * DAY,
    date: iso(now, 3, 19),
    shoe: 1,
    decks: 6,
    rounds: 24,
    net: -85,
    peeks: 2,
    cheatSheet: 1,
    grades: [
      ...fill(30),
      play('hard 16 vs 10', false, 1, 'hit', 'surrender'),
      play('hard 12 vs 3', false, 3, 'hit', 'stand', dev(12, '3')),
      play('soft 18 vs 9', false, -1, 'stand', 'hit'),
      bet(false, 3),
      bet(false, 4),
      ins(false, 1),
    ],
    checks: [check(4, 260), check(-3, 190, { rc: false, decks: true, tc: false }), check(6, 92, { rc: true, decks: false, tc: true }, true)],
  },
  {
    id: now - 2 * DAY,
    date: iso(now, 2, 20),
    shoe: 2,
    decks: 6,
    rounds: 26,
    net: 140,
    peeks: 0,
    cheatSheet: 0,
    grades: [
      ...fill(34, 1),
      play('hard 16 vs 10', false, 0, 'hit', 'surrender'),
      play('hard 10 vs 10', false, 4, 'hit', 'double', dev(10, '10')),
      bet(false, 2),
      ins(true, 0),
    ],
    checks: [check(2, 240), check(9, 150), check(5, 80, { rc: true, decks: true, tc: false }, true)],
  },
  {
    id: now - DAY,
    date: iso(now, 1, 21),
    shoe: 3,
    decks: 6,
    rounds: 25,
    net: -40,
    peeks: 0,
    cheatSheet: 0,
    grades: [...fill(36, 2), play('hard 16 vs 10', false, 2, 'stand', 'surrender'), play('hard 15 vs 10', true, 4, 'surrender', 'surrender')],
    checks: [check(-5, 230), check(1, 160), check(-2, 85, undefined, true)],
  },
];

const drills = (now) => [
  { date: iso(now, 3, 18), name: 'Running count', score: 0, detail: '52 cards, 2/flip, self-paced, 41.2s' },
  { date: iso(now, 3, 18), name: 'Running count', score: 1, detail: '52 cards, 2/flip, self-paced, 33.8s' },
  { date: iso(now, 2, 18), name: 'Deck estimation', score: 0.73, detail: '6 decks, 15 reps, avg error 0.41 decks' },
  { date: iso(now, 2, 18), name: 'True count and bet', score: 0.8, detail: '15 reps' },
  { date: iso(now, 1, 18), name: 'Deck estimation', score: 0.9, detail: '6 decks, 15 reps, avg error 0.22 decks' },
  { date: iso(now, 1, 18), name: 'Running count', score: 1, detail: '52 cards, 2/flip, self-paced, 24.6s' },
];

const readiness = (now) => [
  { date: iso(now, 6, 17), pass: false, count: { ok: true, time: 47.9 }, strategy: 0.85, tc: 0.7 },
  { date: iso(now, 4, 17), pass: true, count: { ok: true, time: 36.1 }, strategy: 0.95, tc: 0.9 },
];

const session = (now, daysAgo, { casino, result, shoes: played, ramp, leftOnPlan, chased, peakTilt, notes, good, diff, flags = [] }) => ({
  id: `s${now - daysAgo * DAY}`,
  status: 'done',
  startedAt: iso(now, daysAgo, 19),
  endedAt: iso(now, daysAgo, 21),
  date: iso(now, daysAgo, 19).slice(0, 10),
  casino,
  game: '6 decks · H17 · DAS · late surrender · 3:2',
  tableMin: 10,
  unit: 10,
  maxShoes: 3,
  stopLoss: 400,
  winGoal: 300,
  pre: { sleep: 7.5, alcohol: false, mood: 4, stress: 2, why: 'Practice live after a week of drills.', readiness: 'pass', flags },
  live: { shoes: played, pl: result, notes, tilt: [{ t: iso(now, daysAgo, 20), v: peakTilt }] },
  post: {
    result,
    shoes: played,
    maxBet: 80,
    hours: 2,
    ramp,
    leftOnPlan,
    chased,
    peakTilt,
    emotions: peakTilt >= 3 ? ['Frustrated', 'Impatient'] : ['Calm', 'Focused'],
    heat: 'none',
    accuracy: peakTilt >= 3 ? 'Lost it once' : 'Solid',
    good,
    diff,
  },
});

const journal = (now) => [
  session(now, 9, {
    casino: 'Riverside (example)',
    result: -230,
    shoes: 4,
    ramp: 'mostly',
    leftOnPlan: 'no',
    chased: 'yes',
    peakTilt: 4,
    notes: [{ t: iso(now, 9, 20), text: 'Down $200 after two shoes. Stayed for a fourth.' }],
    good: 'Count held up through the first two shoes.',
    diff: 'Leave at the shoe limit, even when down.',
  }),
  session(now, 4, {
    casino: 'Riverside (example)',
    result: 160,
    shoes: 3,
    ramp: 'yes',
    leftOnPlan: 'yes',
    chased: 'no',
    peakTilt: 2,
    notes: [{ t: iso(now, 4, 20), text: 'Shoe 3 done. Colored up.' }],
    good: 'Followed the ramp exactly and left on plan.',
    diff: 'Check decks in the tray more often late in the shoe.',
  }),
];

/** Every key demo mode seeds, with its sample value. */
export const demoData = (now = Date.now()) => ({
  shoes: shoes(now),
  drills: drills(now),
  readiness: readiness(now),
  journal: journal(now),
  bankroll: { start: 2000, epoch: 0 },
  settings: {},
});
