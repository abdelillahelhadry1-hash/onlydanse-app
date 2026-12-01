-- A studio owner can create a new studio listing (instead of only claiming one).
create or replace function public.create_my_studio(p_name text, p_city uuid, p_address text, p_website text, p_description text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_exist uuid; v_name text := trim(coalesce(p_name,''));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'bad name'; end if;
  if not exists (select 1 from cities where id = p_city) then raise exception 'bad city'; end if;
  if (select count(*) from venues where owner_user_id = auth.uid()) >= 5 then raise exception 'too many studios'; end if;
  select id into v_exist from venues where city_id = p_city and lower(name) = lower(v_name) limit 1;
  if v_exist is not null then raise exception 'exists:%', v_exist; end if;
  insert into venues(name, city_id, address, website, description, owner_user_id)
  values (v_name, p_city, nullif(left(trim(coalesce(p_address,'')),300),''), public._clean_url(p_website), nullif(left(trim(coalesce(p_description,'')),2000),''), auth.uid())
  returning id into v_id;
  insert into user_roles(user_id, role, is_primary) values (auth.uid(), 'studio', false) on conflict do nothing;
  return v_id;
end $$;
revoke all on function public.create_my_studio(text, uuid, text, text, text) from public, anon;
grant execute on function public.create_my_studio(text, uuid, text, text, text) to authenticated;
