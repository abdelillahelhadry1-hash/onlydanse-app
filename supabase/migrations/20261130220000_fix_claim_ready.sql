-- Ready cities must not be claimed again until demand re-queues them.
create or replace function public.claim_city_crawl()
returns setof public.city_crawl_jobs language sql security definer set search_path=public as $$
  update city_crawl_jobs set status='running',lease_until=now()+interval '3 minutes',last_attempt_at=now()
  where city_id=(select city_id from city_crawl_jobs
    where next_run_at<=now() and (status in ('queued','retry') or (status='running' and lease_until<now()))
    order by demand_count desc,next_run_at asc for update skip locked limit 1)
  returning *;
$$;
revoke all on function public.claim_city_crawl() from public,anon,authenticated;
grant execute on function public.claim_city_crawl() to service_role;
