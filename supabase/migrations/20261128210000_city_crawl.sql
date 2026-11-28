-- On-demand city crawl infrastructure + geolocation city match.

-- Cities people search for (drives which cities the daily job refreshes).
create table if not exists public.city_searches (
  id bigint generated always as identity primary key,
  city_id uuid references public.cities(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.city_searches enable row level security;
create policy "anyone can log a city search"
  on public.city_searches for insert with check (true);

-- On-demand crawl requests (rate limiting; written via security definer function).
create table if not exists public.crawl_requests (
  id bigint generated always as identity primary key,
  city_id uuid references public.cities(id) on delete cascade,
  ip text,
  created_at timestamptz not null default now()
);
alter table public.crawl_requests enable row level security;
-- no public policies: only the functions below touch this table

-- source attempt bookkeeping
alter table public.event_sources add column if not exists last_attempted_at timestamptz;
alter table public.event_sources add column if not exists fail_count int not null default 0;

-- Nearest listed city to a browser-provided location (150 km cutoff applied
-- by the caller via distance_km).
create or replace function public.nearest_city(p_lat double precision, p_lng double precision)
returns table(id uuid, city_name text, formatted_name text, country_name text, distance_km double precision)
language sql stable security definer set search_path = public as $$
  select id, city_name, formatted_name, country_name,
    111.32 * sqrt(power(lat - p_lat, 2) + power((lng - p_lng) * cos(radians((lat + p_lat)/2)), 2)) as distance_km
  from public.cities
  where lat is not null and lng is not null
  order by distance_km
  limit 1;
$$;
grant execute on function public.nearest_city(double precision, double precision) to anon, authenticated;

-- Rate-limited gate for on-demand crawls.
-- Per city: at most one crawl every 6 hours (by source attempt time), max 3 requests/hour.
-- Per IP: max 10 crawl requests/hour.
create or replace function public.request_city_crawl(p_city uuid, p_ip text)
returns text language plpgsql security definer set search_path = public as $$
declare
  last_attempt timestamptz;
  recent_city int;
  recent_ip int;
begin
  select max(es.last_attempted_at) into last_attempt
  from public.event_sources es
  where es.city_id = p_city;
  if last_attempt is not null and last_attempt > now() - interval '6 hours' then
    return 'cooldown';
  end if;
  select count(*) into recent_ip
  from public.crawl_requests
  where ip = p_ip and created_at > now() - interval '1 hour';
  if recent_ip >= 10 then
    return 'rate_limited';
  end if;
  select count(*) into recent_city
  from public.crawl_requests
  where city_id = p_city and created_at > now() - interval '1 hour';
  if recent_city >= 3 then
    return 'busy';
  end if;
  insert into public.crawl_requests (city_id, ip) values (p_city, p_ip);
  return 'ok';
end;
$$;
grant execute on function public.request_city_crawl(uuid, text) to anon, authenticated;
