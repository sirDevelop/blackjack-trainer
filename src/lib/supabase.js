// Accounts and cloud sync go through Supabase Auth (Google, GitHub, Discord).
// Without the two VITE_SUPABASE_* values the app runs exactly as before:
// no sign-in button, progress stays in this browser. See TODO.md.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const isDemo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

/** Sign-in is offered only when Supabase is configured, and never in the demo. */
export const authEnabled = Boolean(url && anonKey) && !isDemo;

export const supabase = authEnabled
  ? createClient(url, anonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } })
  : null;

/** Providers offered on the sign-in screen, in display order. */
export const PROVIDERS = [
  { id: 'google', label: 'Google' },
  { id: 'github', label: 'GitHub' },
  { id: 'discord', label: 'Discord' },
];

/** Where the provider sends people back: this page, keeping the tab they were on. */
export const redirectUrl = () =>
  typeof window === 'undefined' ? undefined : `${window.location.origin}${import.meta.env.BASE_URL}${window.location.hash}`;
