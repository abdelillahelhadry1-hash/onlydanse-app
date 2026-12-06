-- Online schools directory: listed from public information, removable on request.
create table if not exists public.online_schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  website text not null,
  styles text[] not null default '{}',
  description text not null,
  status text not null default 'listed' check (status in ('listed','hidden')),
  owner_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.online_schools enable row level security;
drop policy if exists "online_schools public read" on public.online_schools;
create policy "online_schools public read" on public.online_schools for select using (status = 'listed');

insert into public.online_schools (name, slug, website, styles, description) values
('Salsaché','salsache','https://www.salsache.uk/online-classes/','{Salsa}','Weekly live Zoom classes for improver and intermediate dancers: Salsa On1, Cha Cha Cha and Mambo. A Nottingham, UK school.'),
('Kati Hernandez Cuban Dance','kati-hernandez-cuban-dance','https://www.katicubandance.com/zoom-online','{}','Cuban dance classes on Zoom from Kati Hernandez Cuban Dance.'),
('Rumbao Latin Dance','rumbao-latin-dance','https://www.rumbaolatindance.com/online-schedule','{Salsa,Bachata}','An online class schedule with salsa and bachata classes.'),
('Irene Palomares','irene-palomares','https://irenepalomares.com/en/clases-de-salsa-en-streaming/','{Salsa}','A new live salsa class every week, a library of classes by topic and a Telegram community, by subscription.'),
('Sara López','sara-lopez','https://saralopezweb.com/online-classes/','{Kizomba}','Live-streamed Kizomba ladystyle classes.'),
('Oliver Pineda Academy','oliver-pineda-academy','https://www.oliverpineda.dance/live-online-academy','{Salsa}','Live online weekly salsa classes, made for students around the world.'),
('Live Bachata','live-bachata','https://livebachata.com/','{Bachata,Salsa}','Online bachata classes from basic to advanced, including lady style and footwork, with a subscription library.'),
('Antoni y Belén','antoni-y-belen','https://antoniybelenonline.com/','{Bachata}','Online bachata courses for all levels, from beginner to advanced.'),
('Kadu and Larissa','kadu-and-larissa','https://kadularissaonline.com/','{Zouk}','Brazilian Zouk online training courses, memberships and a free trial class.'),
('Cali Swing','cali-swing','https://www.caliswinguk.com/online-salsa-classes','{Salsa}','Live or pre-recorded online salsa classes, from beginner level.'),
('ASTRO Online','astro-online','https://astrosalsa.com.mx/online/','{Salsa,Bachata}','Online salsa and bachata classes with live streams, recordings and a library organised by level.'),
('Dansa salsa!','dansa-salsa','https://dansasalsa.nu/online-classes/','{Salsa}','Live online salsa classes streamed on Zoom, with limited spots.')
on conflict (slug) do nothing;
