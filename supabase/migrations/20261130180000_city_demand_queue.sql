-- STAGED ONLY. Not applied. No deletion or city merge.
create table if not exists public.city_crawl_jobs (
  city_id uuid primary key references public.cities(id),
  status text not null default 'queued' check (status in ('queued','running','ready','retry')),
  demand_day date not null default current_date,
  demand_count integer not null default 0,
  requested_at timestamptz not null default now(),
  next_run_at timestamptz not null default now(),
  lease_until timestamptz,
  last_success_at timestamptz,
  last_attempt_at timestamptz,
  last_error text,
  source_cursor integer not null default 0,
  failures integer not null default 0
);
alter table public.city_crawl_jobs enable row level security;
-- Public requests use the server endpoint, never direct queue writes.
revoke all on public.city_crawl_jobs from anon,authenticated;

-- City-only buckets suppress repeated demand increments within 15 minutes.
-- They count demand windows, not unique people, and never store an IP/user ID.
create table if not exists public.city_demand_buckets (
  city_id uuid not null references public.cities(id),
  bucket timestamptz not null,
  primary key(city_id,bucket)
);
alter table public.city_demand_buckets enable row level security;
revoke all on public.city_demand_buckets from anon,authenticated;

alter table public.event_sources add column if not exists crawl_cursor integer not null default 0;
alter table public.event_sources add column if not exists last_success_at timestamptz;
alter table public.event_sources add column if not exists last_result_count integer;
alter table public.event_sources add column if not exists next_retry_at timestamptz;

create or replace function public.enqueue_city_demand(p_city uuid)
returns text language plpgsql security definer set search_path=public as $$
declare n int; last_ok timestamptz; hits int; recent_count int; ttl interval;
begin
  if not exists(select 1 from cities where id=p_city) then return 'unknown'; end if;
  insert into city_demand_buckets(city_id,bucket)
    values(p_city,date_trunc('hour',now())+floor(extract(minute from now())/15)*interval '15 minutes')
    on conflict do nothing;
  get diagnostics n=row_count;
  insert into city_crawl_jobs(city_id,demand_count) values(p_city,n)
    on conflict(city_id) do update set
      demand_day=current_date,
      demand_count=case when city_crawl_jobs.demand_day=current_date then least(city_crawl_jobs.demand_count+n,96) else n end;
  select last_success_at,demand_count into last_ok,hits from city_crawl_jobs where city_id=p_city;
  select count(*) into recent_count from events where city_id=p_city and start_time between now() and now()+interval '7 days';
  ttl=case when hits>=8 then interval '6 hours' when hits>=2 then interval '24 hours' else interval '72 hours' end;
  -- Lease and cooldown win over thin inventory, avoiding an empty-city loop.
  update city_crawl_jobs set status='queued',next_run_at=least(next_run_at,now()),requested_at=now()
    where city_id=p_city and status<>'running'
    and (last_ok is null or last_ok<now()-ttl or (recent_count<3 and last_ok<now()-interval '6 hours'))
    and (status<>'retry' or next_run_at<=now());
  return (select status from city_crawl_jobs where city_id=p_city);
end $$;
revoke all on function public.enqueue_city_demand(uuid) from public,anon,authenticated;
grant execute on function public.enqueue_city_demand(uuid) to service_role;

create or replace function public.claim_city_crawl()
returns setof public.city_crawl_jobs language sql security definer set search_path=public as $$
  update city_crawl_jobs set status='running',lease_until=now()+interval '3 minutes',last_attempt_at=now()
  where city_id=(select city_id from city_crawl_jobs
    where next_run_at<=now() and (status in ('queued','retry','ready') or lease_until<now())
    order by demand_count desc,next_run_at asc for update skip locked limit 1)
  returning *;
$$;
revoke all on function public.claim_city_crawl() from public,anon,authenticated;
grant execute on function public.claim_city_crawl() to service_role;

-- Raw IPs are no longer accepted or persisted. Keep existing rows unchanged
-- until the owner approves a cleanup; no automatic deletion is included here.
create or replace function public.request_city_crawl(p_city uuid,p_ip text)
returns text language sql security definer set search_path=public as $$
  select 'queue_endpoint_required'::text;
$$;
revoke insert on public.city_searches from anon,authenticated;
