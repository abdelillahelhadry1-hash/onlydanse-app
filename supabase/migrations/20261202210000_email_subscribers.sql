-- Public weekly-email list (double opt-in). Server-only: no RLS policies, so
-- only the service role can read or write it.
create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  city_id uuid not null references public.cities(id),
  style_ids uuid[] not null default '{}',
  role text not null default 'dancer' check (role in ('dancer','instructor','studio','organizer','fan')),
  language text not null default 'en',
  token text not null,
  consent_text text not null,
  consent_at timestamptz not null default now(),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists email_subscribers_email_key on public.email_subscribers (lower(email));
create index if not exists email_subscribers_city_idx on public.email_subscribers (city_id) where confirmed_at is not null;
alter table public.email_subscribers enable row level security;
