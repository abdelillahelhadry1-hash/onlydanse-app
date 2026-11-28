-- Saved events: signed-in users bookmark events with the heart button.
create table if not exists public.saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
alter table public.saved_events enable row level security;
create policy "users read own saved events"
  on public.saved_events for select using (auth.uid() = user_id);
create policy "users save events"
  on public.saved_events for insert with check (auth.uid() = user_id);
create policy "users unsave events"
  on public.saved_events for delete using (auth.uid() = user_id);
