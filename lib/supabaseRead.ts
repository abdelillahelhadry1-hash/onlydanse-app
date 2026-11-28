import { createClient } from "@supabase/supabase-js";

// Read-only Supabase client for server components and public API routes.
// Uses the public anon key; all tables it touches have public SELECT RLS policies.
export function supabaseRead() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
