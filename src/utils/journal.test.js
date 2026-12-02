import { describe, expect, it } from 'vitest';
import {
  bankrollInfo,
  canStartNewBankroll,
  currentBankroll,
  discipline,
  epochSessions,
  flagsFor,
  guardrails,
  readinessToday,
  suggestedStopLoss,
} from './journal';

const session = (startedAt, result, extra = {}) => ({
  id: startedAt,
  status: 'done',
  startedAt,
  endedAt: startedAt,
  maxShoes: 3,
  stopLoss: 400,
  pre: { readiness: 'pass', alcohol: false },
  post: { result, shoes: 2, ramp: 'yes', chased: 'no', leftOnPlan: 'yes' },
  ...extra,
});

describe('discipline', () => {
  it('scores a session that followed the plan at 100', () => {
    expect(discipline(session('2026-01-01T10:00:00Z', -100)).score).toBe(100);
  });

  it('gives half credit for betting the ramp "mostly"', () => {
    const s = session('2026-01-01T10:00:00Z', 0);
    s.post.ramp = 'mostly';
    expect(discipline(s).score).toBe(Math.round((6.5 / 7) * 100));
  });

  it('marks blowing through the stop-loss and extra shoes', () => {
    const s = session('2026-01-01T10:00:00Z', -500);
    s.post.shoes = 5;
    s.pre = { readiness: 'none', alcohol: true };
    expect(discipline(s).score).toBe(Math.round((3 / 7) * 100));
  });
});

describe('bankroll', () => {
  const sessions = [
    session('2026-01-01T10:00:00Z', -300),
    session('2026-01-05T10:00:00Z', 150),
    { ...session('2026-01-06T10:00:00Z', 999), status: 'active' },
  ];

  it('adds finished session results to the starting bankroll', () => {
    expect(currentBankroll({ start: 2000, epoch: 0 }, sessions)).toBe(1850);
  });

  it('ignores sessions from before the current bankroll started', () => {
    const bank = { start: 1000, epoch: new Date('2026-01-03T00:00:00Z').getTime() };
    expect(epochSessions(bank, sessions)).toHaveLength(1);
    expect(currentBankroll(bank, sessions)).toBe(1150);
  });

  it('locks a new bankroll until the cooling-off period passes', () => {
    const bust = [session('2026-01-01T10:00:00Z', -2000)];
    const info = bankrollInfo({ start: 2000, epoch: 0 }, bust, 7);
    expect(info.busted).toBe(true);
    expect(info.unlockAt.toISOString()).toBe('2026-01-08T10:00:00.000Z');
    expect(canStartNewBankroll(info, new Date('2026-01-05T00:00:00Z').getTime())).toBe(false);
    expect(canStartNewBankroll(info, new Date('2026-01-09T00:00:00Z').getTime())).toBe(true);
  });

  it('never allows a new bankroll while the current one has money', () => {
    const info = bankrollInfo({ start: 2000, epoch: 0 }, sessions);
    expect(canStartNewBankroll(info)).toBe(false);
  });

  it('suggests a stop-loss of about 20%, never above the bankroll', () => {
    expect(suggestedStopLoss(2000, 10)).toBe(400);
    expect(suggestedStopLoss(500, 10)).toBe(200);
    expect(suggestedStopLoss(100, 10)).toBe(100);
  });
});

describe('flagsFor', () => {
  const base = { readiness: { pass: true }, sleep: 8, alcohol: false, mood: 3, stress: 2, stopLoss: 400, bankroll: 2000 };

  it('raises no flags on a good day', () => {
    expect(flagsFor(base)).toEqual([]);
  });

  it('flags missing or failed readiness, sleep, alcohol, mood and stress', () => {
    const flags = flagsFor({ ...base, readiness: null, sleep: 5, alcohol: true, mood: 2, stress: 4, stopLoss: 3000 });
    expect(flags).toHaveLength(6);
    expect(flagsFor({ ...base, readiness: { pass: false } })[0]).toMatch(/failed/);
  });

  it('flags a loss in the last 24 hours', () => {
    const now = new Date('2026-01-02T08:00:00Z').getTime();
    const last = session('2026-01-01T20:00:00Z', -100);
    expect(flagsFor({ ...base, lastSession: last, now })).toHaveLength(1);
    expect(flagsFor({ ...base, lastSession: { ...last, post: { result: 50 } }, now })).toHaveLength(0);
  });
});

describe('readinessToday and guardrails', () => {
  it('picks the latest readiness check from today', () => {
    const now = new Date(2026, 0, 2, 18);
    const list = [
      { date: new Date(2026, 0, 1, 9).toISOString(), pass: true },
      { date: new Date(2026, 0, 2, 9).toISOString(), pass: false },
      { date: new Date(2026, 0, 2, 10).toISOString(), pass: true },
    ];
    expect(readinessToday(list, now).pass).toBe(true);
    expect(readinessToday(list.slice(0, 1), now)).toBeNull();
  });

  it('warns on stop-loss, shoe limit, win goal and tilt', () => {
    const s = { stopLoss: 200, maxShoes: 2, winGoal: 0, live: { pl: -200, shoes: 2, tilt: [{ v: 4 }] } };
    expect(guardrails(s).map(([tone]) => tone)).toEqual(['bad', 'warn', 'bad']);
  });
});
