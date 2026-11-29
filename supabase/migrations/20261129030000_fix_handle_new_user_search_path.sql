-- Fix public sign-up: handle_new_user referenced profiles/user_roles unqualified.
-- GoTrue connects as supabase_auth_admin with search_path=auth, so the trigger
-- failed with "relation does not exist" and every signup errored with
-- "Database error saving new user". Qualify table names and pin search_path.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
begin
  insert into public.profiles (user_id, language, timezone, currency)
  values (new.id, 'en', 'UTC', 'USD');

  insert into public.user_roles (user_id, role)
  values (new.id, 'dancer');

  return new;
end;
$function$;
