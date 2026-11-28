-- OnlyDanse: security hardening + seed data
-- 1. Enable RLS on previously UNRESTRICTED tables (anon key could read AND write them)
alter table public.cities enable row level security;
alter table public.event_images enable row level security;
alter table public.event_styles enable row level security;
alter table public.event_types enable row level security;
alter table public.instructor_styles enable row level security;
alter table public.styles enable row level security;
alter table public.venues enable row level security;

-- 2. Public read-only policies; all writes go through server routes with the service role key
create policy "Cities are public" on public.cities for select using (true);
create policy "Event images are public" on public.event_images for select using (true);
create policy "Event styles are public" on public.event_styles for select using (true);
create policy "Event types are public" on public.event_types for select using (true);
create policy "Instructor styles are public" on public.instructor_styles for select using (true);
create policy "Styles are public" on public.styles for select using (true);
create policy "Venues are public" on public.venues for select using (true);

-- 3. Dedupe events by their source URL (ingestion idempotency)
create unique index if not exists events_external_url_unique
  on public.events (external_url);

-- 4. Source list for the event ingestion pipeline
create table if not exists public.event_sources (
  id uuid primary key default gen_random_uuid(),
  city_id uuid references public.cities(id) on delete cascade,
  url text not null unique,
  source text not null default 'web',
  enabled boolean not null default true,
  last_fetched_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.event_sources enable row level security;
create policy "Event sources are public" on public.event_sources for select using (true);

-- 5. Seed dance styles
insert into public.styles (name, slug) values
  ('Salsa','salsa'), ('Bachata','bachata'), ('Kizomba','kizomba'), ('Zouk','zouk'),
  ('Tango','tango'), ('Swing','swing'), ('West Coast Swing','west-coast-swing'),
  ('Hip-Hop','hip-hop'), ('Breaking','breaking'), ('Ballroom','ballroom'),
  ('Afro House','afro-house'), ('Dancehall','dancehall'), ('Contemporary','contemporary'),
  ('Ballet','ballet'), ('Pole Dance','pole-dance'), ('Flamenco','flamenco'),
  ('Samba','samba'), ('Forro','forro'), ('Reggaeton','reggaeton'), ('Heels','heels'),
  ('K-Pop','k-pop'), ('Other','other')
on conflict (slug) do nothing;

-- 6. Seed event types
insert into public.event_types (name, slug) values
  ('Class','class'), ('Social','social'), ('Workshop','workshop'),
  ('Festival','festival'), ('Party','party'), ('Bootcamp','bootcamp')
on conflict (slug) do nothing;

-- 7. Seed European cities (idempotent by lower city + country)
insert into public.cities (city_name, country_name, formatted_name, lat, lng, first_seen_source)
select v.city_name, v.country_name, v.formatted_name, v.lat, v.lng, 'seed'
from (values
  ('Lisbon','Portugal','Lisbon, Portugal',38.7223,-9.1393),
  ('Porto','Portugal','Porto, Portugal',41.1579,-8.6291),
  ('Braga','Portugal','Braga, Portugal',41.5454,-8.4265),
  ('Coimbra','Portugal','Coimbra, Portugal',40.2033,-8.4103),
  ('Faro','Portugal','Faro, Portugal',37.0194,-7.9304),
  ('Madrid','Spain','Madrid, Spain',40.4168,-3.7038),
  ('Barcelona','Spain','Barcelona, Spain',41.3874,2.1686),
  ('Paris','France','Paris, France',48.8566,2.3522),
  ('London','United Kingdom','London, United Kingdom',51.5074,-0.1278),
  ('Berlin','Germany','Berlin, Germany',52.5200,13.4050),
  ('Amsterdam','Netherlands','Amsterdam, Netherlands',52.3676,4.9041),
  ('Warsaw','Poland','Warsaw, Poland',52.2297,21.0122),
  ('Prague','Czech Republic','Prague, Czech Republic',50.0755,14.4378),
  ('Rome','Italy','Rome, Italy',41.9028,12.4964),
  ('Milan','Italy','Milan, Italy',45.4642,9.1900),
  ('Athens','Greece','Athens, Greece',37.9838,23.7275),
  ('Dublin','Ireland','Dublin, Ireland',53.3498,-6.2603),
  ('Brussels','Belgium','Brussels, Belgium',50.8503,4.3517),
  ('Vienna','Austria','Vienna, Austria',48.2082,16.3738),
  ('Zurich','Switzerland','Zurich, Switzerland',47.3769,8.5417),
  ('Stockholm','Sweden','Stockholm, Sweden',59.3293,18.0686),
  ('Copenhagen','Denmark','Copenhagen, Denmark',55.6761,12.5683)
) as v(city_name, country_name, formatted_name, lat, lng)
where not exists (
  select 1 from public.cities c
  where lower(c.city_name) = lower(v.city_name)
    and lower(c.country_name) = lower(v.country_name)
);
