-- What a dancer likes, used to build the "For you" list. Private to the user.
create table if not exists public.dancer_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  style_ids uuid[] not null default '{}',
  weekdays int[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.dancer_prefs enable row level security;
create policy "own prefs read" on public.dancer_prefs for select using (auth.uid() = user_id);
create policy "own prefs insert" on public.dancer_prefs for insert with check (auth.uid() = user_id);
create policy "own prefs update" on public.dancer_prefs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own prefs delete" on public.dancer_prefs for delete using (auth.uid() = user_id);
