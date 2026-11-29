-- find_city: stop prefix-lookalike cities from stealing auto-resolution.
-- "Guarda" resolved to Guardamar del Segura and "Bragança" to Braga, which
-- sent real events to the wrong city. The typeahead (p_min_sim 0.25) keeps
-- the permissive behavior because a human picks from suggestions; automatic
-- resolution (p_min_sim >= 0.45) now requires the query to cover most of a
-- prefix-matched name, and rejects fuzzy candidates that are a strict
-- prefix of the query (a longer city was named, so a shorter look-alike is
-- not it). Unmatched cities fall through to the auto-create flow.
drop function if exists public.find_city(text, int, real);

create or replace function public.find_city(p_query text, p_limit int default 1, p_min_sim real default 0.45)
returns table (
  id uuid,
  city_name text,
  country_name text,
  state_code text,
  formatted_name text,
  lat numeric,
  lng numeric,
  timezone text,
  score real
)
language sql stable security definer set search_path = public as $$
  with q as (select lower(trim(p_query)) as needle),
  cand as (
    select c.*,
      lower(c.city_name) as lname,
      lower(coalesce(c.formatted_name, '')) as lfmt,
      greatest(
        similarity(lower(c.city_name), (select needle from q)),
        similarity(lower(coalesce(c.formatted_name, '')), (select needle from q)),
        coalesce((
          select max(similarity(lower(a), (select needle from q)))
          from unnest(c.aliases) as a
        ), 0)
      ) as sim,
      case
        when lower(c.city_name) = (select needle from q) then 3
        when lower(coalesce(c.formatted_name, '')) = (select needle from q) then 3
        when exists (
          select 1 from unnest(c.aliases) as a where lower(a) = (select needle from q)
        ) then 3
        when (
          c.city_name ilike trim(p_query) || '%'
          or c.formatted_name ilike trim(p_query) || ',%'
        ) and (
          -- permissive prefix for the human-picked typeahead only; automatic
          -- resolution needs the query to cover most of the candidate name
          p_min_sim < 0.45::real
          or length((select needle from q)) >= 0.6 * length(c.city_name)
        ) then 2
        else 0
      end as tier
    from public.cities c
  )
  select id, city_name, country_name, state_code, formatted_name, lat, lng,
         timezone, (tier + sim)::real as score
  from cand
  where tier > 0
     or (
       sim >= p_min_sim
       and (
         p_min_sim < 0.45::real
         -- candidate is a strict prefix of the query: the user named a
         -- longer city than this look-alike (e.g. Bragança vs Braga)
         or not (
           lname <> (select needle from q)
           and (select needle from q) like lname || '%'
         )
       )
     )
  order by tier desc, sim desc, popularity_score desc nulls last
  limit p_limit;
$$;

revoke all on function public.find_city(text, int, real) from public;
grant execute on function public.find_city(text, int, real) to anon, authenticated, service_role;
