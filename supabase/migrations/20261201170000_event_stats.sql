-- Organizer stats: anonymous per-day view counter for events, saves from the
-- existing saved_events table, followers of the organizer's own page.
create table if not exists public.event_views (
  event_id uuid not null references public.events(id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (event_id, day)
);
alter table public.event_views enable row level security;
revoke all on public.event_views from anon, authenticated;

create or replace function public.track_event_view(p_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into event_views(event_id, day, views)
  select id, current_date, 1 from events where id = p_id
  on conflict (event_id, day) do update set views = event_views.views + 1;
$$;
revoke all on function public.track_event_view(uuid) from public;
grant execute on function public.track_event_view(uuid) to anon, authenticated;

create or replace function public.my_event_stats()
returns table(event_id uuid, views_30d bigint, saves bigint)
language sql security definer set search_path = public as $$
  select e.id,
    coalesce((select sum(v.views) from event_views v where v.event_id = e.id and v.day > current_date - 30), 0),
    (select count(*) from saved_events s where s.event_id = e.id)
  from events e where e.created_by = auth.uid();
$$;
revoke all on function public.my_event_stats() from public, anon;
grant execute on function public.my_event_stats() to authenticated;

create or replace function public.my_organizer_followers()
returns bigint language sql security definer set search_path = public as $$
  select coalesce(sum((select count(*) from follows f where f.target_type = 'organizer' and f.target_id = o.id)), 0)
  from organizers o where o.user_id = auth.uid();
$$;
revoke all on function public.my_organizer_followers() from public, anon;
grant execute on function public.my_organizer_followers() to authenticated;
