// The auth context and helpers, separate from the provider component.
import { createContext, useContext } from 'react';

export const AuthContext = createContext({ enabled: false, user: null, sync: 'off' });

export const useAuth = () => useContext(AuthContext);

/** Name and avatar from whichever provider the person used. */
export const describeUser = (user) => {
  const m = user?.user_metadata ?? {};
  return {
    name: m.full_name || m.name || m.user_name || m.preferred_username || user?.email || 'Signed in',
    avatar: m.avatar_url || m.picture || null,
    provider: latestProvider(user),
  };
};

// Sign-ins that share an email are linked into one account, and
// app_metadata.provider keeps the first one, so use the most recent identity.
const latestProvider = (user) => {
  const ids = [...(user?.identities ?? [])].sort((a, b) =>
    String(b.last_sign_in_at ?? '').localeCompare(String(a.last_sign_in_at ?? '')),
  );
  return ids[0]?.provider ?? user?.app_metadata?.provider ?? null;
};

