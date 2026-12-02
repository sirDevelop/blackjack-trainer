import { describe, expect, it } from 'vitest';
import { mergeAll, mergeKey } from './sync';

describe('mergeKey', () => {
  it('unions lists from both sides without duplicates', () => {
    const local = [{ id: 1, date: '2026-01-01' }, { id: 3, date: '2026-01-03' }];
    const cloud = [{ id: 1, date: '2026-01-01' }, { id: 2, date: '2026-01-02' }];
    expect(mergeKey('shoes', local, cloud).map((s) => s.id)).toEqual([1, 2, 3]);
  });

  it('keeps a finished journal session over an in-progress copy', () => {
    const local = [{ id: 's1', status: 'active', startedAt: 'a' }];
    const cloud = [{ id: 's1', status: 'done', startedAt: 'a' }];
    expect(mergeKey('journal', local, cloud)[0].status).toBe('done');
    expect(mergeKey('journal', cloud, local)[0].status).toBe('done');
  });

  it("takes the account's settings when it has them", () => {
    expect(mergeKey('settings', { minBet: 5 }, { minBet: 25 })).toEqual({ minBet: 25 });
    expect(mergeKey('settings', { minBet: 5 }, null)).toEqual({ minBet: 5 });
    expect(mergeKey('bankroll', null, null)).toBeNull();
  });

  it('caps list length, keeping the newest', () => {
    const many = Array.from({ length: 350 }, (_, i) => ({ id: i, date: String(i).padStart(4, '0') }));
    const merged = mergeKey('shoes', many, []);
    expect(merged).toHaveLength(300);
    expect(merged.at(-1).id).toBe(349);
  });
});

describe('mergeAll', () => {
  it('fills every synced key', () => {
    const out = mergeAll({ drills: [{ date: 'd', name: 'Running count' }] }, {});
    expect(Object.keys(out)).toEqual(['shoes', 'drills', 'readiness', 'journal', 'settings', 'journalRules', 'bankroll']);
    expect(out.drills).toHaveLength(1);
    expect(out.shoes).toEqual([]);
  });
});
