-- Studio owners can mark a weekly class as online. Additive: old calls still work.
alter table public.venue_schedules add column if not exists is_online boolean not null default false;

drop function if exists public.venue_weekly_schedule(uuid);
create function public.venue_weekly_schedule(p_venue uuid)
returns table(id uuid, weekday smallint, start_local time, end_local time, title text, styles text[], is_online boolean)
language sql security definer set search_path = public stable as $$
  select id, weekday, start_local, end_local, title, styles, is_online
  from venue_schedules where venue_id = p_venue and active and valid_until > now()
  order by weekday, start_local;
$$;
revoke all on function public.venue_weekly_schedule(uuid) from public;
grant execute on function public.venue_weekly_schedule(uuid) to anon, authenticated;

drop function if exists public.add_my_class(uuid, int, time, time, text, text);
create function public.add_my_class(p_venue uuid, p_weekday int, p_start time, p_end time, p_title text, p_style text, p_online boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid := gen_random_uuid(); tz text;
begin
  if not exists (select 1 from venues where id = p_venue and owner_user_id = auth.uid()) then
    raise exception 'not your listing';
  end if;
  if p_weekday not between 0 and 6 or length(trim(coalesce(p_title,''))) < 2 then raise exception 'bad input'; end if;
  if (select count(*) from venue_schedules where venue_id = p_venue and active) >= 40 then raise exception 'too many'; end if;
  select coalesce(c.timezone, 'Europe/Lisbon') into tz from venues v left join cities c on c.id = v.city_id where v.id = p_venue;
  insert into venue_schedules(id, venue_id, weekday, start_local, end_local, timezone, title, styles, statement, source_url, valid_until, is_online)
  values (rid, p_venue, p_weekday, p_start, p_end, coalesce(tz, 'Europe/Lisbon'), left(trim(p_title), 80),
          case when p_style is null or p_style = '' then '{}' else array[p_style] end,
          'Weekly class entered by the studio owner',
          'https://onlydanse.com/studios/' || p_venue || '?rule=' || rid, now() + interval '180 days', coalesce(p_online, false));
  return rid;
end $$;
revoke all on function public.add_my_class(uuid, int, time, time, text, text, boolean) from public, anon;
grant execute on function public.add_my_class(uuid, int, time, time, text, text, boolean) to authenticated;
