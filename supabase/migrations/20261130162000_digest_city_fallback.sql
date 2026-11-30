-- Keep only the latest city values, never IP addresses, coordinates or a search trail.
alter table public.profiles add column if not exists last_search_city text;
alter table public.profiles add column if not exists detected_city text;
