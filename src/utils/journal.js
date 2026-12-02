// Real-casino journal logic: bankroll, discipline scoring, pre-session red
// flags and the cooling-off lock after a bankroll is gone. Pure functions:
// the Journal page passes stored data in.

export const DEFAULT_RULES = [
  'Play 1–3 shoes, then leave. No "one more shoe."',
  'Bring only the stop-loss in cash. The rest of the bankroll stays home.',
  'Bet by the ramp only. No bets on a feeling.',
  'No alcohol before or during play.',
  'Stop-loss hit = leave immediately.',
  'If I rate myself 4/5 on tilt, I leave.',
  'Bankroll gone = I am done. No reload.',
];

export const EMOTIONS = [
  'Calm', 'Focused', 'Confident', 'Bored', 'Anxious', 'Frustrated',
  'Angry', 'Euphoric', 'Impatient', 'Tired', 'Distracted', 'Desperate',
];

export const COOL_OFF_DAYS = 7;
export const DEFAULT_BANKROLL = { start: 2000, epoch: 0 };
const DAY_MS = 864e5;

/** Finished sessions that belong to the current bankroll, oldest first. */
export const epochSessions = (bank, sessions) =>
  (sessions || [])
    .filter((s) => s.status === 'done' && new Date(s.startedAt).getTime() >= (bank?.epoch || 0))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

export const currentBankroll = (bank, sessions) =>
  bank.start + epochSessions(bank, sessions).reduce((sum, s) => sum + (Number(s.post?.result) || 0), 0);

/** Score how well a finished session followed the plan, 0–100. */
export const discipline = (s) => {
  const p = s.post || {};
  const checks = [
    ['Passed readiness check first', s.pre?.readiness === 'pass'],
    ['Sober', !s.pre?.alcohol],
    ['Played the planned number of shoes or fewer', (Number(p.shoes) || 0) <= s.maxShoes],
    ['Respected the stop-loss', (Number(p.result) || 0) >= -s.stopLoss],
    ['Bet by the ramp', p.ramp === 'yes' ? 1 : p.ramp === 'mostly' ? 0.5 : 0],
    ["Didn't chase losses", p.chased === 'no'],
    ['Left when the plan said to', p.leftOnPlan === 'yes'],
  ];
  const points = checks.reduce((sum, [, ok]) => sum + (ok === true ? 1 : ok === false ? 0 : ok), 0);
  return { score: Math.round((points / checks.length) * 100), checks };
};

/** A stop-loss suggestion: about 20% of the bankroll, at least 20 units, never more than you have. */
export const suggestedStopLoss = (bankroll, unit) =>
  Math.max(0, Math.min(bankroll, Math.max(unit * 20, Math.round((bankroll * 0.2) / 10) * 10)));

/** Today's latest readiness check result, or null. */
export const readinessToday = (readiness, now = new Date()) => {
  const today = localDay(now);
  const list = (readiness || []).filter((r) => localDay(new Date(r.date)) === today);
  return list.length ? list[list.length - 1] : null;
};

export const localDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Red flags for the pre-session check-in. */
export const flagsFor = ({ readiness, sleep, alcohol, mood, stress, stopLoss, bankroll, lastSession, now = Date.now() }) => {
  const flags = [];
  if (!readiness) flags.push('No readiness check today.');
  else if (!readiness.pass) flags.push("You failed today's readiness check.");
  if (sleep !== '' && sleep != null && Number(sleep) < 6) flags.push('Under 6 hours of sleep.');
  if (alcohol) flags.push('Alcohol today.');
  if (mood != null && mood <= 2) flags.push('Low mood.');
  if (stress != null && stress >= 4) flags.push('High money stress. Playing to fix money problems is chasing.');
  if (Number(stopLoss) > bankroll) flags.push('Stop-loss is bigger than your remaining bankroll.');
  if (
    lastSession &&
    Number(lastSession.post?.result) < 0 &&
    now - new Date(lastSession.endedAt || lastSession.startedAt).getTime() < DAY_MS
  ) {
    flags.push("You lost in the last 24 hours. Make sure this isn't a \"win it back\" session.");
  }
  return flags;
};

/** Bankroll summary, including when a new bankroll may be started after going bust. */
export const bankrollInfo = (bank, sessions, coolOffDays = COOL_OFF_DAYS) => {
  const done = epochSessions(bank, sessions);
  const current = currentBankroll(bank, sessions);
  const last = done[done.length - 1];
  const lastEnd = last ? new Date(last.endedAt || last.startedAt) : null;
  const unlockAt = lastEnd ? new Date(lastEnd.getTime() + coolOffDays * DAY_MS) : null;
  return { start: bank.start, current, sessions: done.length, busted: current <= 0, unlockAt, coolOffDays };
};

export const canStartNewBankroll = (info, now = Date.now()) =>
  info.busted && (!info.unlockAt || now >= info.unlockAt.getTime());

export const sessionMinutes = (s, now = Date.now()) => Math.round((now - new Date(s.startedAt).getTime()) / 60000);

/** Hours since the session started, to the nearest quarter, at least ¼. */
export const sessionHours = (s, now = Date.now()) =>
  Math.max(0.25, Math.round(((now - new Date(s.startedAt).getTime()) / 36e5) * 4) / 4);

/** Live guardrail banners: [tone, text]. */
export const guardrails = (s) => {
  const L = s.live;
  const lastTilt = L.tilt.length ? L.tilt[L.tilt.length - 1].v : null;
  const out = [];
  if (s.stopLoss && L.pl <= -s.stopLoss) out.push(['bad', '✗ Stop-loss hit. Leave now. No exceptions, no "just this shoe."']);
  if (L.shoes >= s.maxShoes) out.push(['warn', `! ${L.shoes} of ${s.maxShoes} shoes played. Your plan says color up and leave.`]);
  if (s.winGoal && L.pl >= s.winGoal) out.push(['good', '✓ Win goal reached. Lock it in and walk out.']);
  if (lastTilt >= 4) out.push(['bad', `✗ You rated yourself ${lastTilt}/5 on tilt. That's your signal. Leave.`]);
  return out;
};
