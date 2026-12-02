# TODO: turn on sign-in (Google, GitHub, Discord)

The sign-in code is already in the app. It stays hidden until the keys below exist,
so the site keeps working the whole time you set this up.

How it fits together: the site is static (GitHub Pages), so it can't hold OAuth
secrets. **Supabase Auth** does the OAuth exchange, creates an account for each
person the first time they sign in (an `auth.users` row plus a `profiles` row),
and stores their synced progress. The app only needs two public values.

Your callback URL for every provider is:

```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

You'll see the exact value in Supabase under Authentication → Providers → (any provider).

---

## 1. Supabase project (≈5 min)

- [ ] Create a free project at https://supabase.com/dashboard.
- [ ] Copy the **Project URL** and the public key into `.env.local`:
      ```
      VITE_SUPABASE_URL=https://<ref>.supabase.co
      VITE_SUPABASE_ANON_KEY=sb_publishable_...   (or the legacy eyJ... anon key)
      ```
  - **Project URL:** click **Connect** at the top of the project page, or go to **Project Settings → Data API**.
    It's always `https://<ref>.supabase.co`, where `<ref>` is the ID in your browser's address bar:
    `supabase.com/dashboard/project/<ref>`.
  - **Key:** **Project Settings → API Keys**. Use the **publishable** key, or the **anon public** key under
    "Legacy API keys". Never use the `secret` or `service_role` key in this app.
- [ ] **SQL Editor**: paste and run `supabase/migrations/20261202000000_accounts.sql`
      (creates `profiles`, `progress`, the new-user trigger and the security policies),
      then `supabase/migrations/20261202000001_grants.sql` (lets signed-in users reach those tables).
- [ ] **Authentication → URL Configuration**:
  - Site URL: `https://sirdevelop.github.io/blackjack-trainer/`
  - Redirect URLs: add `https://sirdevelop.github.io/blackjack-trainer/**` and `http://localhost:5173/**`, plus the port `npm run dev` actually prints
    if 5173 is taken (e.g. `http://localhost:5174/**`). Otherwise sign-in returns to the live site instead.

## 2. Google

- [ ] https://console.cloud.google.com → create (or pick) a project.
- [ ] **APIs & Services → OAuth consent screen**: External; app name "Blackjack Trainer"; your support email;
      scopes `openid`, `email`, `profile`. Publish it (or add yourself as a test user while testing).
- [ ] **Credentials → Create credentials → OAuth client ID → Web application**:
  - Authorized JavaScript origins: `https://sirdevelop.github.io`, `http://localhost:5173`
  - Authorized redirect URI: the Supabase callback URL above
- [ ] Copy **Client ID** and **Client secret** into Supabase → **Authentication → Providers → Google**, enable it.

## 3. GitHub

- [ ] https://github.com/settings/developers → **OAuth Apps → New OAuth App**:
  - Homepage URL: `https://sirdevelop.github.io/blackjack-trainer/`
  - Authorization callback URL: the Supabase callback URL above
- [ ] **Generate a new client secret**.
- [ ] Copy **Client ID** and **Client secret** into Supabase → **Providers → GitHub**, enable it.

## 4. Discord

- [ ] https://discord.com/developers/applications → **New Application** ("Blackjack Trainer").
- [ ] **OAuth2 → Redirects**: add the Supabase callback URL above, then click **Save Changes** in the bar at the bottom.
- [ ] Copy **Client ID**, click **Reset Secret** and copy the **Client Secret**.
- [ ] Paste both into Supabase → **Providers → Discord**, enable it.

## 5. Try it locally

- [ ] `npm run dev`, open http://localhost:5173, click **Sign in** (top right) and try each provider.
- [ ] In Supabase → **Table Editor → profiles** you should see one row per person who signed in.

## 6. Turn it on for the live site

- [ ] GitHub repo → **Settings → Secrets and variables → Actions → Variables → New repository variable**:
  - `VITE_SUPABASE_URL` = same as `.env.local`
  - `VITE_SUPABASE_ANON_KEY` = same as `.env.local`
- [ ] Re-run the latest **CI and deploy** workflow (Actions tab → Re-run all jobs) or push any commit.

---

### Not included: LinkedIn

Left out on purpose: it adds nothing for a blackjack trainer, and people are wary of linking a
professional profile to gambling practice. If you want it later, Supabase supports it as
**LinkedIn (OIDC)**: add the provider in Supabase and `{ id: 'linkedin_oidc', label: 'LinkedIn' }`
to `PROVIDERS` in `src/lib/supabase.js`.
