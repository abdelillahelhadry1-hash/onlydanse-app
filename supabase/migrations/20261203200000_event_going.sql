-- "I'm going" on an event. A signed-in user sees and edits only their own row;
-- everyone can read the anonymous count (no names).
create table if not exists public.event_going (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
alter table public.event_going enable row level security;
create policy "users read own going" on public.event_going for select using (auth.uid() = user_id);
create policy "users mark going" on public.event_going for insert with check (auth.uid() = user_id);
create policy "users unmark going" on public.event_going for delete using (auth.uid() = user_id);

create or replace function public.event_going_count(p_id uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from event_going where event_id = p_id;
$$;
grant execute on function public.event_going_count(uuid) to anon, authenticated;
