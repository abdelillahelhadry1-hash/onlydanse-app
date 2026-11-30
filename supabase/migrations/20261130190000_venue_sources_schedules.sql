-- STAGED ONLY. Additive tables, no deletion, no event generation.
create table if not exists public.venue_sources (
  id uuid primary key default gen_random_uuid(),
  city_id uuid references public.cities(id),
  venue_id uuid references public.venues(id),
  name text not null,
  url text not null unique,
  discovered_via text not null check (discovered_via in ('tavily','osm','manual')),
  robots_allowed boolean,
  status text not null default 'new' check (status in ('new','ok','blocked','challenged','no_schedule','error')),
  last_checked_at timestamptz,
  next_check_at timestamptz not null default now(),
  note text
);
create table if not exists public.venue_schedules (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id),
  venue_source_id uuid references public.venue_sources(id),
  weekday smallint not null check (weekday between 0 and 6), -- 0=Sunday
  start_local time not null,
  end_local time,
  timezone text not null,
  title text not null,
  styles text[] not null default '{}',
  statement text not null,        -- the public wording the rule was read from
  source_url text not null,
  last_verified_at timestamptz not null default now(),
  valid_until timestamptz not null default now() + interval '30 days',
  active boolean not null default true
);
create table if not exists public.venue_schedule_exceptions (
  schedule_id uuid not null references public.venue_schedules(id) on delete cascade,
  on_date date not null,
  kind text not null check (kind in ('cancelled','special')),
  primary key(schedule_id,on_date)
);
alter table public.venue_sources enable row level security;
alter table public.venue_schedules enable row level security;
alter table public.venue_schedule_exceptions enable row level security;
revoke all on public.venue_sources, public.venue_schedules, public.venue_schedule_exceptions from anon,authenticated;
