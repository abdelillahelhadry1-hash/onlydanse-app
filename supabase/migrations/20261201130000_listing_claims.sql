-- Claim a venue (studio) or organizer listing. Written only by the server
-- (service role) after it checked the claimer's verified email against the
-- listing; users can read their own claims, admins read all.
alter table public.venues add column if not exists owner_user_id uuid references auth.users(id) on delete set null;
alter table public.venues add column if not exists website text;

create table if not exists public.listing_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('venue','organizer')),
  target_id uuid not null,
  email text not null,
  website text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reason text,
  code text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (user_id, target_type, target_id)
);
alter table public.listing_claims enable row level security;
drop policy if exists "listing claims read own or admin" on public.listing_claims;
create policy "listing claims read own or admin" on public.listing_claims
  for select using (auth.uid() = user_id or public.is_admin());
revoke insert, update, delete on public.listing_claims from anon, authenticated;
