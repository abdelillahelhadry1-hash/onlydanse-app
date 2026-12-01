import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { publishVenueNights } from "@/lib/venueNights";
import { parseWeeklyRules, expandNights, robotsAllows, localToUtc } from "@/lib/venueSchedule";

// Re-reads each venue's own public page for its weekly pattern. Honours
// robots.txt, never bypasses a challenge, stores rules (not events). With
// ?dry=1 it writes nothing and returns the nights it would generate.
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const UA = "onlydanse-bot/0.1 (+https://onlydanse.com)";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const admin = supabaseAdmin();
  const { data: sources } = await admin
    .from("venue_sources")
    .select("id, url, venue_id, city_id")
    .not("venue_id", "is", null)
    .lte("next_check_at", new Date().toISOString())
    .order("next_check_at")
    .limit(10);

  const out: any[] = [];
  for (const s of sources ?? []) {
    const u = new URL(s.url);
    const mark = (status: string, note?: string) =>
      dry ? null : admin.from("venue_sources").update({ status, note: note ?? null, last_checked_at: new Date().toISOString(), next_check_at: new Date(Date.now() + 7 * 86400000).toISOString() }).eq("id", s.id);
    try {
      const robots = await fetch(u.origin + "/robots.txt", { headers: { "user-agent": UA } }).then((r) => (r.ok ? r.text() : ""));
      if (!robotsAllows(robots, u.pathname)) { await mark("blocked", "robots"); out.push({ url: s.url, status: "blocked" }); continue; }
      const res = await fetch(s.url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(10000) });
      if (res.status === 403 || res.status === 429 || res.status === 503) { await mark("challenged", String(res.status)); out.push({ url: s.url, status: "challenged" }); continue; }
      const html = await res.text();
      const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, "\n");
      const rules = parseWeeklyRules(text);
      if (rules.length === 0) { await mark("no_schedule"); out.push({ url: s.url, status: "no_schedule" }); continue; }
      const { data: city } = await admin.from("cities").select("timezone").eq("id", s.city_id).maybeSingle();
      const tz = (city as any)?.timezone ?? "Europe/Lisbon";
      const nights = expandNights(rules, tz, new Date(), 6);
      if (!dry) {
        const { data: old } = await admin.from("venue_schedules").select("weekday, title, styles").eq("venue_source_id", s.id);
        const keep = new Map((old ?? []).map((o: any) => [o.weekday, o]));
        await admin.from("venue_schedules").delete().eq("venue_source_id", s.id);
        await admin.from("venue_schedules").insert(rules.map((r) => ({ venue_id: s.venue_id, venue_source_id: s.id, weekday: r.weekday, start_local: r.start, end_local: r.end, timezone: tz, title: (keep.get(r.weekday) as any)?.title ?? "Recurring night", styles: (keep.get(r.weekday) as any)?.styles ?? [], statement: r.statement, source_url: s.url })));
        await mark("ok");
      }
      out.push({ url: s.url, status: "ok", rules: rules.length, nights: nights.length, sample: nights.slice(0, 6) });
    } catch (e: any) {
      await mark("error", String(e?.message ?? e).slice(0, 200));
      out.push({ url: s.url, status: "error" });
    }
  }
  return NextResponse.json({ dry, checked: out.length, out });
}

// Publishes the next 6 weeks of generated nights for active, recently
// verified rules. A dated listing at the same venue within 8 hours wins.
// Generated rows are source = "venue_schedule" and are removed again when
// their rule expires (valid_until passed) or is deactivated.
export async function PUT(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const r = await publishVenueNights(supabaseAdmin(), null, dry);
  return NextResponse.json({ dry, ...r });
}
