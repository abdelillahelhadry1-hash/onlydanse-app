import { isEmailDanceEvent } from "@/lib/emailEvents";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getEvents } from "@/lib/events";
import { normalizeLanguage } from "@/lib/languages";
import { et, layout, sendEmail, emailsEnabled, SITE } from "@/lib/email";

// Daily job (Vercel Cron). Sends opted-in dancers (1) a reminder the day before
// a saved event and (2) on Mondays a short "this week in your city" update.
// Nothing is sent unless app_settings.emails_enabled = 'true'; otherwise this
// is a dry run that only reports what would be sent. Each email is logged once
// (email_log unique key) so a re-run never double-sends.
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const MAX_PER_RUN = 80; // stay well inside Resend's free daily limit

const item = (e: any) => ({
  id: e.id,
  name: e.name,
  start_time: e.start_time,
  city: e.cities?.formatted_name ?? null,
  tz: e.cities?.timezone ?? null,
  image: e.event_images?.[0]?.image_url ?? null,
});

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const supabase = supabaseAdmin();
  const live = (await emailsEnabled(supabase)) && url.searchParams.get("dry") !== "1";
  const report = { live, reminders: 0, digests: 0, skipped: 0, errors: 0, sample: [] as string[] };
  let budget = MAX_PER_RUN;

  const { data: list } = await supabase.from("mailing_dancers").select("user_id,email");
  const { data: review } = await supabase.from("app_settings").select("value").eq("key", "emails_owner_only").maybeSingle();
  const members = ((list ?? []) as { user_id: string; email: string }[])
    .filter((m) => review?.value === "false" || m.email.toLowerCase() === "abdelillahelhadry1@gmail.com");
  if (members.length === 0) return NextResponse.json(report);
  const ids = members.map((m) => m.user_id);
  const { data: profs } = await supabase.from("profiles").select("user_id,language,city,city_id,last_search_city,detected_city,home_city:city_id(formatted_name,city_name)").in("user_id", ids);
  const prof = new Map((profs ?? []).map((p: any) => [p.user_id, p]));

  async function deliver(m: { user_id: string; email: string }, kind: string, ref: string, subject: string, html: string) {
    if (budget <= 0) return;
    const { data: done } = await supabase.from("email_log").select("id").eq("user_id", m.user_id).eq("kind", kind).eq("ref", ref).maybeSingle();
    if (done) { report.skipped++; return; }
    if (!live) { report.sample.push(`${kind}:${ref}`); (kind === "reminder" ? report.reminders++ : report.digests++); return; }
    budget--;
    const r = await sendEmail({ to: m.email, subject, html, marketing: true });
    if (!r.ok) { report.errors++; return; }
    await supabase.from("email_log").insert({ user_id: m.user_id, email: m.email, kind, ref });
    kind === "reminder" ? report.reminders++ : report.digests++;
  }

  // 1) Reminders: saved events starting 16 to 40 hours from now.
  const from = new Date(Date.now() + 16 * 3600e3).toISOString();
  const to = new Date(Date.now() + 40 * 3600e3).toISOString();
  const { data: saved } = await supabase
    .from("saved_events")
    .select("user_id, event_id, events(id,name,description,start_time,event_images(image_url),cities:city_id(formatted_name,timezone))")
    .in("user_id", ids);
  for (const s of (saved ?? []) as any[]) {
    const e = s.events;
    if (!e || !isEmailDanceEvent(e) || e.start_time < from || e.start_time > to) continue;
    const m = members.find((x) => x.user_id === s.user_id)!;
    const lang = normalizeLanguage(prof.get(m.user_id)?.language);
    await deliver(m, "reminder", e.id, et(lang, "rem_sub", { name: e.name }),
      layout({ lang, heading: et(lang, "rem_h"), intro: et(lang, "rem_b"), items: [item(e)], cta: { url: `${SITE}/events/${e.id}`, label: et(lang, "cta") }, email: m.email, marketing: true }));
  }

  // 2) Weekly update, Mondays (UTC) or ?digest=1.
  const monday = new Date().getUTCDay() === 1 || url.searchParams.get("digest") === "1";
  if (monday) {
    const week = new Date().toISOString().slice(0, 10);
    const cityCache = new Map<string, any[]>();
    for (const m of members) {
      const p: any = prof.get(m.user_id);
      const city = p?.city?.trim() || p?.home_city?.formatted_name || p?.home_city?.city_name || p?.last_search_city?.trim() || p?.detected_city?.trim();
      if (!city) continue;
      if (!cityCache.has(city)) {
        const evs = await getEvents({ city, limit: 40 });
        const weekEnd = Date.now() + 7 * 86400e3;
        cityCache.set(city, evs.filter((e: any) => isEmailDanceEvent(e) && new Date(e.start_time).getTime() <= weekEnd).slice(0, 6));
      }
      const evs = cityCache.get(city)!;
      if (evs.length === 0) { report.skipped++; continue; } // never send an empty update
      const lang = normalizeLanguage(p?.language);
      await deliver(m, "digest", week, et(lang, "dig_sub", { city }),
        layout({ lang, heading: et(lang, "dig_h", { city }), intro: et(lang, "dig_b"), items: evs.map(item), cta: { url: `${SITE}/events?city=${encodeURIComponent(city)}`, label: et(lang, "browse") }, email: m.email, marketing: true }));
    }
  }
  return NextResponse.json(report);
}
