-- Accounts for Blackjack Trainer.
--
-- Supabase Auth creates a row in auth.users the first time someone signs in
-- with Google, GitHub or Discord. The trigger below gives each of those people
-- a profile, and `progress` holds their synced data (one row per storage key).
-- Row level security: everyone can only ever read and write their own rows.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  provider text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

alter table public.profiles enable row level security;

create policy "Read own profile" on public.profiles
  for select using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- One account per person: create the profile when the auth user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url, provider)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'user_name',
      new.email
    ),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    new.raw_app_meta_data ->> 'provider'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Synced progress: the same keys the app keeps in localStorage.
create table public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (key in ('shoes', 'drills', 'readiness', 'journal', 'settings', 'journalRules', 'bankroll')),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.progress enable row level security;

create policy "Read own progress" on public.progress
  for select using ((select auth.uid()) = user_id);
create policy "Add own progress" on public.progress
  for insert with check ((select auth.uid()) = user_id);
create policy "Update own progress" on public.progress
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own progress" on public.progress
  for delete using ((select auth.uid()) = user_id);
