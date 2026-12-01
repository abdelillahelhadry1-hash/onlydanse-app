-- Owners (organizers and instructors who claimed their page) edit it and see stats.
create or replace function public._clean_url(p text)
returns text language sql immutable as $$
  select case when p is null or trim(p) = '' then null
              when trim(p) ~* '^https?://[^\s<>"]+$' then left(trim(p), 300)
              else null end;
$$;

create or replace function public.update_my_organizer(p_id uuid, p_description text, p_website text, p_instagram text, p_facebook text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update organizers set
    description = nullif(left(trim(coalesce(p_description,'')), 2000), ''),
    website = public._clean_url(p_website),
    instagram = public._clean_url(p_instagram),
    facebook = public._clean_url(p_facebook)
  where id = p_id and user_id = auth.uid();
  if not found then raise exception 'not your listing'; end if;
end $$;
revoke all on function public.update_my_organizer(uuid, text, text, text, text) from public, anon;
grant execute on function public.update_my_organizer(uuid, text, text, text, text) to authenticated;

create or replace function public.my_organizer_stats(p_id uuid)
returns table(followers bigint, upcoming bigint)
language sql security definer set search_path = public as $$
  select
    (select count(*) from follows where target_type = 'organizer' and target_id = p_id),
    (select count(*) from events where organizer_id = p_id and start_time > now())
  where exists (select 1 from organizers where id = p_id and user_id = auth.uid());
$$;
revoke all on function public.my_organizer_stats(uuid) from public, anon;
grant execute on function public.my_organizer_stats(uuid) to authenticated;
