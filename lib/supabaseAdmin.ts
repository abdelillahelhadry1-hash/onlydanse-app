import { createClient } from "@supabase/supabase-js";

// Service-role client: bypasses RLS. Server-side only, never shipped to the browser.
// Used by ingestion and server-side writes (e.g. auto-adding a searched city).
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
