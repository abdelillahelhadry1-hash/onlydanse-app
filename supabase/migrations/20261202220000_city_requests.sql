-- Demand for places we do not list yet. Names only: no IP, no user id.
create table if not exists city_requests (
  name_key text primary key,
  name text not null,
  hits int not null default 1,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  promoted_at timestamptz
);
alter table city_requests enable row level security;
create or replace function log_unknown_city(p_name text) returns void
language sql security definer set search_path = public as $$
  insert into city_requests(name_key, name) values (lower(trim(p_name)), trim(p_name))
  on conflict (name_key) do update set hits = city_requests.hits + 1, last_seen = now();
$$;
revoke all on function log_unknown_city(text) from public, anon, authenticated;
