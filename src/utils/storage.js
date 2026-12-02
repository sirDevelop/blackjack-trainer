// Saved progress: everything lives in this browser's localStorage, under one
// prefix, so it can be exported and imported as a single backup file.
import { useCallback, useEffect, useState } from 'react';
import { demoData } from './demoData';

// Demo mode (?demo=1) reads and writes its own copy of everything, seeded
// with sample history on each load, so it never touches real progress.
const IS_DEMO = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');
const PREFIX = IS_DEMO ? 'bjt_demo_' : 'bjt_';
const EVENT = 'bjt-storage';
/** Fired on window with the changed key as `detail` after every save. */
export const STORAGE_EVENT = EVENT;
const APP_ID = 'blackjack-trainer';

/** Every stored key, so a backup is complete. */
export const STORAGE_KEYS = [
  'settings', // table and training settings
  'shoes', // graded record of each shoe played at the table
  'drills', // drill results
  'readiness', // readiness check results
  'journal', // real-casino sessions
  'journalRules', // personal rules ticked before each session
  'bankroll', // real bankroll { start, epoch }
];

const storage = () => (typeof localStorage === 'undefined' ? null : localStorage);

export const load = (key, fallback) => {
  try {
    const raw = storage()?.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const save = (key, value) => {
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(value));
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
    return true;
  } catch {
    return false;
  }
};

/** Append to a stored list, keeping the newest `max` items. */
export const push = (key, item, max = 500) => {
  const list = [...load(key, []), item];
  save(key, list.slice(-max));
};

export const exportAll = () => {
  const out = { app: APP_ID, version: 1, exported: new Date().toISOString() };
  for (const key of STORAGE_KEYS) out[key] = load(key, null);
  return out;
};

export const importAll = (data) => {
  if (!data || data.app !== APP_ID) throw new Error('Not a Blackjack Trainer backup file');
  for (const key of STORAGE_KEYS) if (data[key] != null) save(key, data[key]);
};

/**
 * useState backed by localStorage. Every component using the same key stays
 * in sync, because writes broadcast an event.
 */
export const useStored = (key, fallback) => {
  const [value, setValue] = useState(() => load(key, fallback));

  useEffect(() => {
    const onChange = (e) => {
      if (e.detail === key || e.detail === '*') setValue(load(key, fallback));
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
    // fallback is a literal at each call site; re-subscribing on identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(load(key, fallback)) : next;
      save(key, resolved);
      setValue(resolved);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, update];
};

if (IS_DEMO) {
  for (const [key, value] of Object.entries(demoData())) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Storage unavailable: the demo still runs, just without sample history.
    }
  }
}
