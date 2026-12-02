// Sign-in state for the whole app. Each person who signs in gets an account
// (a Supabase user plus a row in `profiles`, created by the database on first
// sign-in), and their progress syncs to it.
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { authEnabled, redirectUrl, supabase } from './supabase';
import { pullAndMerge, startPushing } from './cloudSync';
import { AuthContext } from './authContext';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [sync, setSync] = useState('off'); // off | syncing | saving | saved | error

  useEffect(() => {
    if (!authEnabled) return undefined;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // While signed in: merge once, then keep pushing local changes.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) {
      setSync('off');
      return undefined;
    }
    let stop = null;
    let cancelled = false;
    setSync('syncing');
    pullAndMerge(userId)
      .then(() => {
        if (cancelled) return;
        setSync('saved');
        stop = startPushing(userId, setSync);
        supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', userId).then(() => {});
      })
      .catch((err) => {
        if (cancelled) return;
        setSync('error');
        toast.error(`Couldn't sync your progress: ${err.message ?? err}`);
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [userId]);

  const signIn = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectUrl() } });
    if (error) toast.error(error.message);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    toast('Signed out. Your progress stays saved to your account and in this browser.');
  };

  return (
    <AuthContext.Provider value={{ enabled: authEnabled, user, sync, signIn, signOut }}>{children}</AuthContext.Provider>
  );
};
