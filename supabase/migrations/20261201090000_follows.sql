-- Follows: dancers follow organizers (instructors) or venues (studios).
-- Users manage only their own follows; follower counts are public via a
-- security-definer aggregate (no row-level exposure of other users).
create table public.follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('organizer','venue')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);
create index follows_target_idx on public.follows (target_type, target_id);
create index follows_user_idx on public.follows (user_id);

alter table public.follows enable row level security;

create policy follows_select_own on public.follows
  for select to authenticated using (auth.uid() = user_id);
create policy follows_insert_own on public.follows
  for insert to authenticated with check (auth.uid() = user_id);
create policy follows_delete_own on public.follows
  for delete to authenticated using (auth.uid() = user_id);

-- Public follower counts without exposing rows.
create or replace function public.follower_count(p_target_type text, p_target_id uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from public.follows
  where target_type = p_target_type and target_id = p_target_id;
$$;
revoke all on function public.follower_count(text, uuid) from public;
grant execute on function public.follower_count(text, uuid) to anon, authenticated;
