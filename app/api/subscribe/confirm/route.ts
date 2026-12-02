import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Link from the confirmation email. Confirms the subscription and, because the
// person just opted in again explicitly, lifts an earlier unsubscribe.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const home = new URL("/subscribe", req.url);
  if (!/^[0-9a-f]{48}$/.test(token)) { home.searchParams.set("status", "invalid"); return NextResponse.redirect(home); }
  const admin = supabaseAdmin();
  const { data: row } = await admin.from("email_subscribers").select("id, email, confirmed_at").eq("token", token).maybeSingle();
  if (!row) { home.searchParams.set("status", "invalid"); return NextResponse.redirect(home); }
  if (!row.confirmed_at) {
    await admin.from("email_subscribers").update({ confirmed_at: new Date().toISOString() }).eq("id", row.id);
    await admin.from("email_suppressions").delete().eq("email", row.email.toLowerCase());
  }
  home.searchParams.set("status", "confirmed");
  return NextResponse.redirect(home);
}
