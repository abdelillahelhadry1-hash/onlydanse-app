import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { publishVenueNights } from "@/lib/venueNights";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Called by the studio dashboard after an owner adds or removes a class, and
// when the owner opens the dashboard. Publishes that studio's dated nights
// right away so they show in event lists and city search. An active owner
// keeps their own rules alive: each call renews them for 180 days.
export async function POST(req: Request) {
  const { venueId } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(venueId ?? ""))) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const store = cookies();
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n: string) => store.get(n)?.value, set() {}, remove() {} },
  });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return NextResponse.json({ error: "login" }, { status: 401 });
  const admin = supabaseAdmin();
  const { data: v } = await admin.from("venues").select("id").eq("id", venueId).eq("owner_user_id", u.user.id).maybeSingle();
  if (!v) return NextResponse.json({ error: "not your listing" }, { status: 403 });
  await admin
    .from("venue_schedules")
    .update({ valid_until: new Date(Date.now() + 180 * 86400000).toISOString() })
    .eq("venue_id", venueId).eq("active", true).is("venue_source_id", null);
  const r = await publishVenueNights(admin, venueId);
  return NextResponse.json({ ok: true, ...r });
}
