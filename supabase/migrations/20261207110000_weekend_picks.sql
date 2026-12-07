-- Hand-checked "This weekend" lists per city. Each row points at a real event and
-- only carries details that were verified against the organizer's own page.
create table if not exists public.weekend_picks (
  id uuid primary key default gen_random_uuid(),
  city_slug text not null,
  event_id uuid not null references public.events(id) on delete cascade,
  sort int not null default 0,
  kind text not null check (kind in ('dated','recurring','festival')),
  when_text text not null,
  price_text text,
  beginner boolean,
  note text,
  verified_at timestamptz not null default now(),
  valid_until timestamptz not null
);
alter table public.weekend_picks enable row level security;
drop policy if exists weekend_picks_read on public.weekend_picks;
create policy weekend_picks_read on public.weekend_picks for select to anon, authenticated using (valid_until > now());
grant select on public.weekend_picks to anon, authenticated;

insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('lisbon',(select id from events where id::text like 'b1a98792%'),1,'dated','Fri 11 Dec, 18:30 to 23:30','5 EUR, free for enrolled students and members (per the organizer)',true,'Monthly Afro-Latin party at Academia Danças do Mundo. A beginner workshop is included from 18:30 to 20:00.','2026-12-12T00:00:00Z');
insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('lisbon',(select id from events where id::text like 'faa2162e%'),2,'festival','Fri 11 to Sun 14 Dec',null,null,'Kizomba and semba festival, 4th edition, with workshops, social dances and night parties. The organizer lists the venue as coming soon, so check the link for venue and programme.','2026-12-14T23:59:00Z');
insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('lisbon',(select id from events where id::text like '16db374c%'),3,'dated','Fri 11 Dec, 23:00 to 04:00',null,null,'Afro-Caribbean party night at Lodo no Cais. Ladies free until midnight with a ticket. A party night, not a class.','2026-12-12T04:00:00Z');
insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('lisbon',(select id from events where id::text like '6e99d0e5%'),4,'dated','Sat 12 Dec, 19:30 to midnight',null,null,'Kizomba, zouk and semba night at Malandro do Marquês with the band Tropical Sons. The venue asks you to reserve.','2026-12-13T00:00:00Z');
insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('porto',(select id from events where id::text like 'ec418bef%'),1,'recurring','Every Friday and Saturday, 23:00 to 04:00',null,null,'Afro-Latin nights at Muxima Bar in Vila Nova de Gaia: a mix of salsa, bachata, kizomba and semba. Weekly schedule from the bar''s own page, so check before you go.','2026-12-13T04:00:00Z');
insert into public.weekend_picks(city_slug,event_id,sort,kind,when_text,price_text,beginner,note,valid_until) values('porto',(select id from events where id::text like '3a88be00%'),2,'dated','Sat 12 Dec, 15:00 to 20:00','22 EUR until 9 Dec, then 28 EUR (per Eventbrite)',null,'An afternoon at Espaço Compasso with a cacao ceremony, group singing and ecstatic dance. Free-form dance, not partner dance.','2026-12-12T20:00:00Z');
