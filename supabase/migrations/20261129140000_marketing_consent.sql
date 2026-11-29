-- Marketing consent (GDPR/ePrivacy) and segmented mailing lists.
--
-- Consent is opt-in only: the signup form shows an UNCHECKED "send me updates"
-- checkbox. When ticked, the choice is passed as signup metadata and the
-- handle_new_user trigger stores it with a timestamp and source.
-- Existing users are backfilled with marketing_opt_in = false (no consent).
--
-- Segmentation is derived from user_roles through views, so a role change
-- automatically moves the member between lists. The views also exclude
-- emails on the suppression list (unsubscribed). Only the service role can
-- read them.

alter table public.profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_consent_at timestamptz,
  add column if not exists marketing_consent_source text;

comment on column public.profiles.marketing_opt_in is 'True only when the member explicitly opted in to marketing emails (unchecked checkbox ticked).';
comment on column public.profiles.marketing_consent_at is 'When consent was given. Null when consent was never given.';
comment on column public.profiles.marketing_consent_source is 'Where consent was given, e.g. signup_form.';

-- Suppression list: unsubscribed addresses. No public policies: only the
-- service role (server) can read or write it.
create table if not exists public.email_suppressions (
  email text primary key,
  reason text not null default 'unsubscribe',
  created_at timestamptz not null default now()
);
alter table public.email_suppressions enable row level security;
revoke all on public.email_suppressions from anon, authenticated;
grant all on public.email_suppressions to service_role;

-- Capture consent passed as signup metadata (email/password signups).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_consent boolean := coalesce((new.raw_user_meta_data->>'marketing_opt_in')::boolean, false);
begin
  insert into public.profiles (user_id, language, timezone, currency,
                               marketing_opt_in, marketing_consent_at, marketing_consent_source)
  values (new.id, 'en', 'UTC', 'USD',
          v_consent,
          case when v_consent then now() else null end,
          case when v_consent then 'signup_form' else null end);

  insert into public.user_roles (user_id, role)
  values (new.id, 'dancer');

  return new;
end;
$function$;

-- Segmented, emailable lists. Opted in AND not suppressed AND role matches.
create or replace view public.mailing_dancers as
  select u.id as user_id, u.email, p.marketing_consent_at, p.marketing_consent_source
  from auth.users u
  join public.profiles p on p.user_id = u.id
  join public.user_roles r on r.user_id = u.id and r.role = 'dancer'
  where p.marketing_opt_in
    and u.email is not null
    and not exists (
      select 1 from public.email_suppressions s
      where lower(s.email) = lower(u.email)
    );

create or replace view public.mailing_studios_instructors_organizers as
  select u.id as user_id, u.email, r.role, p.marketing_consent_at, p.marketing_consent_source
  from auth.users u
  join public.profiles p on p.user_id = u.id
  join public.user_roles r on r.user_id = u.id
    and r.role in ('studio', 'instructor', 'organizer')
  where p.marketing_opt_in
    and u.email is not null
    and not exists (
      select 1 from public.email_suppressions s
      where lower(s.email) = lower(u.email)
    );

revoke all on public.mailing_dancers from anon, authenticated;
revoke all on public.mailing_studios_instructors_organizers from anon, authenticated;
grant select on public.mailing_dancers to service_role;
grant select on public.mailing_studios_instructors_organizers to service_role;
