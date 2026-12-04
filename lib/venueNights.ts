import { expandNights, localToUtc } from "@/lib/venueSchedule";

// Turns active weekly rules into dated "venue_schedule" events for the next 6
// weeks, and removes generated future events whose rule is gone or expired.
// A real dated listing within 8 hours at the same venue wins. Pass a venueId to
// do one studio right now (used when an owner saves), or null for all rules.
export async function publishVenueNights(admin: any, venueId: string | null, dry = false) {
  const nowIso = new Date().toISOString();
  let rq = admin.from("venue_schedules").select("*, venues(city_id, name)").eq("active", true).gt("valid_until", nowIso);
  if (venueId) rq = rq.eq("venue_id", venueId);
  const { data: rules } = await rq;
  const { data: social } = await admin.from("event_types").select("id").eq("slug", "social").maybeSingle();
  const { data: classType } = await admin.from("event_types").select("id").eq("slug", "class").maybeSingle();
  const { data: styleRows } = await admin.from("styles").select("id, slug");
  const styleId = new Map((styleRows ?? []).map((x: any) => [x.slug, x.id]));
  const created: string[] = [];
  let skipped = 0;
  for (const r of rules ?? []) {
    if (!r.venues?.city_id && !r.is_online) continue; // a studio with no city cannot show in city search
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
        description: `Recurring weekly ${r.is_online ? "online " : ""}class or night at ${r.venues?.name ?? "this venue"}. ${r.statement}. Check with the venue before you go.`,
        start_time: start, end_time: end, timezone: r.timezone, external_url: url, source: "venue_schedule",
        is_online: !!r.is_online, city_id: r.is_online ? null : r.venues?.city_id, event_type_id: (String(r.source_url).includes("?rule=") ? classType?.id : social?.id) ?? social?.id ?? null, venue_id: r.venue_id,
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
    const { data: live } = await admin.from("venue_schedules").select("source_url").eq("active", true).gt("valid_until", nowIso);
    const liveSet = new Set((live ?? []).map((r: any) => r.source_url));
    let gq = admin.from("events").select("id, external_url").eq("source", "venue_schedule").gte("start_time", nowIso);
    if (venueId) gq = gq.eq("venue_id", venueId);
    const { data: gen } = await gq;
    // Only owner-rule nights are cleaned up here. Nights generated earlier from
  // scraped venue pages stay until they pass: no event is deleted without the
  // user's OK.
  const stale = (gen ?? [])
    .filter((g: any) => String(g.external_url).includes("?rule=") && !liveSet.has(String(g.external_url).split("#")[0]))
    .map((g: any) => g.id);
    if (stale.length) await admin.from("events").delete().in("id", stale);
  }
  return { created: created.length, skipped_dated_listing: skipped, sample: created.slice(0, 20) };
}
