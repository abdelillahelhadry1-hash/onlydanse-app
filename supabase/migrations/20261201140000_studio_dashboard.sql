-- Studio owner tools: editable profile fields, own page-view counter, stats.
alter table public.venues add column if not exists description text;

create table if not exists public.venue_views (
  venue_id uuid not null references public.venues(id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (venue_id, day)
);
alter table public.venue_views enable row level security;
revoke all on public.venue_views from anon, authenticated;

-- Anonymous counter: one increment per call, nothing about the visitor stored.
create or replace function public.track_venue_view(p_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into venue_views(venue_id, day, views)
  select id, current_date, 1 from venues where id = p_id
  on conflict (venue_id, day) do update set views = venue_views.views + 1;
$$;
revoke all on function public.track_venue_view(uuid) from public;
grant execute on function public.track_venue_view(uuid) to anon, authenticated;

create or replace function public.update_my_venue(p_id uuid, p_description text, p_website text, p_address text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update venues set
    description = nullif(left(trim(coalesce(p_description,'')), 2000), ''),
    website = nullif(left(trim(coalesce(p_website,'')), 300), ''),
    address = nullif(left(trim(coalesce(p_address,'')), 300), '')
  where id = p_id and owner_user_id = auth.uid();
  if not found then raise exception 'not your listing'; end if;
end $$;
revoke all on function public.update_my_venue(uuid, text, text, text) from public, anon;
grant execute on function public.update_my_venue(uuid, text, text, text) to authenticated;

create or replace function public.my_venue_stats(p_id uuid)
returns table(followers bigint, views_30d bigint, upcoming bigint)
language sql security definer set search_path = public as $$
  select
    (select count(*) from follows where target_type = 'venue' and target_id = p_id),
    coalesce((select sum(views) from venue_views where venue_id = p_id and day > current_date - 30), 0),
    (select count(*) from events where venue_id = p_id and start_time > now())
  where exists (select 1 from venues where id = p_id and owner_user_id = auth.uid());
$$;
revoke all on function public.my_venue_stats(uuid) from public, anon;
grant execute on function public.my_venue_stats(uuid) to authenticated;
