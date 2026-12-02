// Keeps this browser's saved progress and the signed-in account in step.
// On sign-in: pull the account's copy, merge it with this browser's, and save
// the result on both sides. After that, every local save is pushed shortly after.
import { supabase } from './supabase';
import { STORAGE_EVENT, load, save } from '@/utils/storage';
import { SYNC_KEYS, mergeAll } from '@/utils/sync';

const PUSH_DELAY_MS = 1500;
let applying = false; // true while writing merged data locally, so it isn't pushed back

const upsert = (userId, entries) =>
  supabase.from('progress').upsert(
    entries.map(([key, value]) => ({ user_id: userId, key, value, updated_at: new Date().toISOString() })),
    { onConflict: 'user_id,key' },
  );

/** Merge this browser with the account, then save the merge in both places. */
export const pullAndMerge = async (userId) => {
  const { data, error } = await supabase.from('progress').select('key, value').eq('user_id', userId);
  if (error) throw error;
  const cloud = Object.fromEntries(data.map((r) => [r.key, r.value]));
  const local = Object.fromEntries(Object.keys(SYNC_KEYS).map((k) => [k, load(k, null)]));
  const merged = mergeAll(local, cloud);

  applying = true;
  try {
    for (const [key, value] of Object.entries(merged)) if (value != null) save(key, value);
  } finally {
    applying = false;
  }
  const toPush = Object.entries(merged).filter(([, v]) => v != null);
  if (toPush.length) {
    const { error: pushError } = await upsert(userId, toPush);
    if (pushError) throw pushError;
  }
};

/**
 * Push local saves to the account until the returned function is called.
 * `onStatus` gets 'saving' | 'saved' | 'error'.
 */
export const startPushing = (userId, onStatus = () => {}) => {
  const pending = new Set();
  let timer = null;

  const flush = async () => {
    timer = null;
    const keys = [...pending];
    pending.clear();
    if (!keys.length) return;
    onStatus('saving');
    const { error } = await upsert(userId, keys.map((k) => [k, load(k, null)]));
    onStatus(error ? 'error' : 'saved');
  };

  const onSave = (e) => {
    if (applying || !(e.detail in SYNC_KEYS)) return;
    pending.add(e.detail);
    clearTimeout(timer);
    timer = setTimeout(flush, PUSH_DELAY_MS);
  };

  window.addEventListener(STORAGE_EVENT, onSave);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onSave);
    clearTimeout(timer);
    flush();
  };
};
