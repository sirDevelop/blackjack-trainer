// Merging this browser's progress with the copy saved to someone's account.
// Pure functions, so the rules are testable without a network.

/** Keys that sync to an account, and how each one merges. */
export const SYNC_KEYS = {
  shoes: { kind: 'list', id: (x) => String(x.id) },
  drills: { kind: 'list', id: (x) => `${x.date}|${x.name}` },
  readiness: { kind: 'list', id: (x) => x.date },
  journal: { kind: 'list', id: (x) => x.id },
  settings: { kind: 'value' },
  journalRules: { kind: 'value' },
  bankroll: { kind: 'value' },
};

const LIST_MAX = { shoes: 300, drills: 300, readiness: 200, journal: 1000 };

const sortKey = (x) => x.date ?? x.startedAt ?? '';

// When both sides have the same journal session, a finished one beats an
// in-progress one; otherwise this browser's copy is the latest edit.
const pick = (local, cloud) => {
  if (local?.status === 'active' && cloud?.status === 'done') return cloud;
  return local;
};

/**
 * Merge one key. Lists are unioned by id (nothing is lost from either side).
 * Single values (settings, rules, bankroll) come from the account when it has
 * one, so a new device picks up your setup; otherwise this browser's value.
 */
export const mergeKey = (key, local, cloud) => {
  const rule = SYNC_KEYS[key];
  if (!rule) return local ?? cloud ?? null;
  if (rule.kind === 'value') return cloud ?? local ?? null;

  const byId = new Map();
  for (const item of cloud ?? []) byId.set(rule.id(item), item);
  for (const item of local ?? []) {
    const id = rule.id(item);
    byId.set(id, byId.has(id) ? pick(item, byId.get(id)) : item);
  }
  const merged = [...byId.values()].sort((a, b) => String(sortKey(a)).localeCompare(String(sortKey(b))));
  return merged.slice(-(LIST_MAX[key] ?? 500));
};

/** Merge every synced key. `local` and `cloud` map key → value (missing = null). */
export const mergeAll = (local, cloud) =>
  Object.fromEntries(Object.keys(SYNC_KEYS).map((key) => [key, mergeKey(key, local[key] ?? null, cloud[key] ?? null)]));
