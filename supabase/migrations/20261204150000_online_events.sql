-- Online events: flag + city becomes optional (online events have no city).
alter table public.events add column if not exists is_online boolean not null default false;
alter table public.events alter column city_id drop not null;
create index if not exists events_is_online_idx on public.events (start_time) where is_online;
