-- Organizers can mark their event cancelled; it stays visible with a badge.
alter table public.events add column if not exists cancelled boolean not null default false;
