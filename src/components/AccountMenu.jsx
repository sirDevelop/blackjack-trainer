import React, { useState } from 'react';
import { Cloud, CloudOff, Github, Loader2, LogIn, LogOut, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { describeUser, useAuth } from '@/lib/authContext';
import { PROVIDERS } from '@/lib/supabase';

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4 9.6-9.7 0-.7-.1-1.2-.2-1.7H12z" />
  </svg>
);

const DiscordIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path
      fill="#5865F2"
      d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18.1a19.9 19.9 0 0 0 6 3l1.3-2.1c-.7-.3-1.4-.6-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.7zM8 15.4c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.6 8 10.6s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"
    />
  </svg>
);

const ICONS = { google: GoogleIcon, github: () => <Github className="h-4 w-4" aria-hidden="true" />, discord: DiscordIcon };

const SYNC_TEXT = {
  syncing: 'Syncing your progress…',
  saving: 'Saving…',
  saved: 'Progress saved to your account',
  error: "Couldn't sync. Your progress is still saved in this browser.",
};

/** Header control: "Sign in" or the signed-in person's avatar with sync status. */
const AccountMenu = () => {
  const { enabled, user, sync, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(null);
  if (!enabled) return null;

  const me = user ? describeUser(user) : null;
  const providerLabel = PROVIDERS.find((p) => p.id === me?.provider)?.label;

  return (
    <>
      <Button
        variant="ghost"
        size={user ? 'icon' : 'sm'}
        onClick={() => setOpen(true)}
        aria-label={user ? `Account: ${me.name}` : 'Sign in'}
        title={user ? `${me.name} · ${SYNC_TEXT[sync] ?? ''}` : 'Sign in to save progress across devices'}
      >
        {user ? (
          me.avatar ? (
            <img src={me.avatar} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <UserRound className="h-5 w-5" />
          )
        ) : (
          <>
            <LogIn className="h-4 w-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Sign in</span>
          </>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          {user ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  {me.avatar ? (
                    <img src={me.avatar} alt="" className="h-10 w-10 rounded-full" referrerPolicy="no-referrer" />
                  ) : (
                    <UserRound className="h-10 w-10" />
                  )}
                  <span className="min-w-0 truncate">{me.name}</span>
                </DialogTitle>
                <DialogDescription>{providerLabel ? `Signed in with ${providerLabel}` : 'Signed in'}</DialogDescription>
              </DialogHeader>
              <p className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300" role="status">
                {sync === 'error' ? (
                  <CloudOff className="h-4 w-4 shrink-0 text-red-600" />
                ) : sync === 'syncing' || sync === 'saving' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Cloud className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {SYNC_TEXT[sync] ?? ''}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Shoes, drills, readiness checks, your journal and settings follow you to any device you sign in on.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  signOut();
                }}
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </Button>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Sign in</DialogTitle>
                <DialogDescription>
                  Creates your account the first time. Your progress then follows you between devices. Without signing in,
                  everything still works and stays in this browser.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                {PROVIDERS.map(({ id, label }) => {
                  const Icon = ICONS[id];
                  return (
                    <Button
                      key={id}
                      variant="outline"
                      className="justify-start gap-3"
                      disabled={pending != null}
                      onClick={() => {
                        setPending(id);
                        signIn(id).finally(() => setPending(null));
                      }}
                    >
                      {pending === id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon />}
                      Continue with {label}
                    </Button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                We only get your name, email and avatar from the provider, never your password.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AccountMenu;
