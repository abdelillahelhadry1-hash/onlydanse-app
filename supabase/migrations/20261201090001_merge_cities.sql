-- City dedupe (standing rule: never leave duplicate cities).
-- merge_city(keep, drop) repoints every FK table to the canonical row and
-- deletes the duplicate. city_dup_id() lets insert paths reuse an existing
-- same-name city nearby instead of creating a duplicate.

create or replace function public.city_dup_id(p_name text, p_lat numeric, p_lng numeric)
returns uuid language sql stable security definer set search_path = public as $$
  select c.id from public.cities c
  where lower(trim(c.city_name)) = lower(trim(p_name))
    and c.lat is not null and c.lng is not null and p_lat is not null and p_lng is not null
    and (6371 * acos(least(1, greatest(-1,
        cos(radians(p_lat)) * cos(radians(c.lat)) * cos(radians(c.lng) - radians(p_lng))
        + sin(radians(p_lat)) * sin(radians(c.lat))))) ) <= 25
  order by c.created_at asc
  limit 1;
$$;
revoke all on function public.city_dup_id(text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.city_dup_id(text, numeric, numeric) to service_role;

create or replace function public.merge_city(p_keep uuid, p_drop uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  n_events int; n_venues int; n_profiles int; n_studios int;
  n_searches int; n_crawl_requests int; n_sources int; n_venue_sources int;
  n_buckets int; n_jobs int; drop_row public.cities%rowtype;
begin
  if p_keep = p_drop then raise exception 'same city'; end if;
  select * into drop_row from public.cities where id = p_drop;
  if not found then raise exception 'drop city % not found', p_drop; end if;

  -- Fill null columns on the canonical row from the duplicate.
  update public.cities set
    lat = coalesce(lat, drop_row.lat),
    lng = coalesce(lng, drop_row.lng),
    timezone = coalesce(timezone, drop_row.timezone),
    state_code = coalesce(state_code, drop_row.state_code),
    google_place_id = coalesce(google_place_id, drop_row.google_place_id),
    first_seen_source = coalesce(first_seen_source, drop_row.first_seen_source)
  where id = p_keep;

  update public.events set city_id = p_keep where city_id = p_drop; get diagnostics n_events = row_count;
  update public.venues set city_id = p_keep where city_id = p_drop; get diagnostics n_venues = row_count;
  update public.profiles set city_id = p_keep where city_id = p_drop; get diagnostics n_profiles = row_count;
  update public.studios set city_id = p_keep where city_id = p_drop; get diagnostics n_studios = row_count;
  update public.city_searches set city_id = p_keep where city_id = p_drop; get diagnostics n_searches = row_count;
  update public.crawl_requests set city_id = p_keep where city_id = p_drop; get diagnostics n_crawl_requests = row_count;
  update public.event_sources set city_id = p_keep where city_id = p_drop; get diagnostics n_sources = row_count;
  update public.venue_sources set city_id = p_keep where city_id = p_drop; get diagnostics n_venue_sources = row_count;

  -- Demand buckets: merge, ignoring (city_id, bucket) conflicts.
  insert into public.city_demand_buckets(city_id, bucket)
    select p_keep, bucket from public.city_demand_buckets where city_id = p_drop
    on conflict do nothing;
  get diagnostics n_buckets = row_count;
  delete from public.city_demand_buckets where city_id = p_drop;

  -- Crawl job: keep the canonical row's job if it has one, else move the duplicate's.
  if exists(select 1 from public.city_crawl_jobs where city_id = p_keep) then
    delete from public.city_crawl_jobs where city_id = p_drop; get diagnostics n_jobs = row_count;
  else
    update public.city_crawl_jobs set city_id = p_keep where city_id = p_drop; get diagnostics n_jobs = row_count;
  end if;

  delete from public.cities where id = p_drop;

  return jsonb_build_object(
    'events', n_events, 'venues', n_venues, 'profiles', n_profiles, 'studios', n_studios,
    'city_searches', n_searches, 'crawl_requests', n_crawl_requests,
    'event_sources', n_sources, 'venue_sources', n_venue_sources,
    'demand_buckets', n_buckets, 'crawl_jobs', n_jobs);
end $$;
revoke all on function public.merge_city(uuid, uuid) from public, anon, authenticated;
grant execute on function public.merge_city(uuid, uuid) to service_role;

-- City rows are public reference data; signed-in clients (city add route)
-- also need the dup check.
grant execute on function public.city_dup_id(text, numeric, numeric) to authenticated;
