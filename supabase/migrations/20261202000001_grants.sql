-- New Supabase projects don't give signed-in users access to new tables by
-- default, so syncing failed with "permission denied for table progress".
-- Row level security (in the first migration) still limits each person to
-- their own rows; these grants only let the policies apply at all.

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.progress to authenticated;
