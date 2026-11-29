-- Fuzzy + multilingual city lookup used by the typeahead, search logging and
-- on-demand crawl. pg_trgm is already enabled on this project.
alter table public.cities add column if not exists aliases text[] not null default '{}';

create index if not exists cities_city_name_trgm
  on public.cities using gin (city_name gin_trgm_ops);
create index if not exists cities_formatted_name_trgm
  on public.cities using gin (formatted_name gin_trgm_ops);
create index if not exists cities_aliases_gin
  on public.cities using gin (aliases);

-- Ranked lookup: exact match (name or alias) > prefix match > trigram
-- similarity (typo tolerance, e.g. "sand diego" -> "San Diego"). Aliases hold
-- names in other languages (e.g. Dubai's Arabic name).
drop function if exists public.find_city(text, int);

-- p_min_sim: minimum trigram similarity for fuzzy-only matches. Resolution
-- callers use the default 0.45 (weak look-alikes like dubai/dublin are
-- rejected); the typeahead passes 0.25 since a human picks from suggestions.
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
        when c.city_name ilike trim(p_query) || '%' then 2
        when c.formatted_name ilike trim(p_query) || ',%' then 2
        else 0
      end as tier
    from public.cities c
  )
  select id, city_name, country_name, state_code, formatted_name, lat, lng,
         timezone, (tier + sim)::real as score
  from cand
  where tier > 0 or sim >= p_min_sim
  order by tier desc, sim desc, popularity_score desc nulls last
  limit p_limit;
$$;

revoke all on function public.find_city(text, int, real) from public;
grant execute on function public.find_city(text, int, real) to anon, authenticated, service_role;

-- Seed well-known local-language aliases for listed cities.
update public.cities set aliases = array['Lisboa'] where city_name = 'Lisbon';
update public.cities set aliases = array['Oporto'] where city_name = 'Porto';
update public.cities set aliases = array['München'] where city_name = 'Munich';
update public.cities set aliases = array['Moskva', 'Moscou'] where city_name = 'Moscow';
update public.cities set aliases = array['الدار البيضاء'] where city_name = 'Casablanca';
update public.cities set aliases = array['مراكش'] where city_name = 'Marrakech';
update public.cities set aliases = array['Barcellona'] where city_name = 'Barcelona';
