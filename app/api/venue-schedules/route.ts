import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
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
  const admin = supabaseAdmin();
  const nowIso = new Date().toISOString();
  const { data: rules } = await admin.from("venue_schedules").select("*, venues(city_id, name)").eq("active", true).gt("valid_until", nowIso);
  const { data: social } = await admin.from("event_types").select("id").eq("slug", "social").maybeSingle();
  const { data: styleRows } = await admin.from("styles").select("id, slug");
  const styleId = new Map((styleRows ?? []).map((x: any) => [x.slug, x.id]));
  const created: string[] = [];
  let skipped = 0;
  for (const r of rules ?? []) {
    const nights = expandNights([{ weekday: r.weekday, start: String(r.start_local).slice(0, 5), end: r.end_local ? String(r.end_local).slice(0, 5) : null, statement: r.statement }], r.timezone, new Date(), 6);
    for (const n of nights) {
      const start = localToUtc(n.date, n.start_local, r.timezone);
      const crossesMidnight = n.end_local && n.end_local < n.start_local;
      const endDate = crossesMidnight ? new Date(new Date(n.date + "T12:00:00Z").getTime() + 86400000).toISOString().slice(0, 10) : n.date;
      const end = n.end_local ? localToUtc(endDate, n.end_local, r.timezone) : null;
      const lo = new Date(new Date(start).getTime() - 8 * 3600000).toISOString();
      const hi = new Date(new Date(start).getTime() + 8 * 3600000).toISOString();
      const { data: near } = await admin.from("events").select("id, source").eq("venue_id", r.venue_id).gte("start_time", lo).lte("start_time", hi).neq("source", "venue_schedule");
      if ((near ?? []).length > 0) { skipped += 1; continue; }
      const url = `${r.source_url}#night-${n.date}-${n.start_local.replace(":", "")}`;
      if (dry) { created.push(`${n.date} ${n.start_local} ${r.title}`); continue; }
      const { data: ev } = await admin.from("events").upsert({
        name: `${r.title} at ${r.venues?.name ?? "venue"}`,
        description: `Recurring night, check the venue before you go. Weekly schedule stated by the venue: "${r.statement}". Source: ${r.source_url}`,
        start_time: start, end_time: end, timezone: r.timezone, external_url: url, source: "venue_schedule",
        city_id: r.venues?.city_id, event_type_id: social?.id ?? null, venue_id: r.venue_id,
      }, { onConflict: "external_url" }).select("id").single();
      if (ev) {
        await admin.from("event_styles").delete().eq("event_id", ev.id);
        const rows = (r.styles ?? []).map((sl: string) => styleId.get(sl)).filter(Boolean).map((id: any) => ({ event_id: ev.id, style_id: id }));
        if (rows.length) await admin.from("event_styles").insert(rows);
        created.push(url);
      }
    }
  }
  if (!dry) {
    // Remove future generated nights whose rule is no longer valid.
    const live = new Set((rules ?? []).map((r: any) => r.source_url));
    const { data: gen } = await admin.from("events").select("id, external_url").eq("source", "venue_schedule").gte("start_time", nowIso);
    const stale = (gen ?? []).filter((g: any) => !live.has(String(g.external_url).split("#")[0])).map((g: any) => g.id);
    if (stale.length) await admin.from("events").delete().in("id", stale);
  }
  return NextResponse.json({ dry, created: created.length, skipped_dated_listing: skipped, sample: created.slice(0, 20) });
}
