import { isEmailDanceEvent } from "@/lib/emailEvents";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getEvents } from "@/lib/events";
import { normalizeLanguage } from "@/lib/languages";
import { et, esc, layout, sendEmail, emailsEnabled, SITE } from "@/lib/email";
import { formatEventDate } from "@/lib/events";
import * as webpush from "web-push";

// Daily job (Vercel Cron). Sends opted-in dancers (1) a reminder the day before
// a saved event and (2) on Mondays a short "this week" update: new events from
// followed organizers/studios first, then the city list.
// Nothing is sent unless app_settings.emails_enabled = 'true'; otherwise this
// is a dry run that only reports what would be sent. Each email is logged once
// (email_log unique key) so a re-run never double-sends.
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const MAX_PER_RUN = 80; // stay well inside Resend's free daily limit

// Events added in the last 7 days go first in the weekly lists.
const isNew = (e: any) => !!e.created_at && Date.now() - new Date(e.created_at).getTime() <= 7 * 86400e3;
const newFirst = (a: any[]) => [...a.filter(isNew), ...a.filter((e) => !isNew(e))];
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
  const report = { live, reminders: 0, digests: 0, cancels: 0, pushes: 0, skipped: 0, errors: 0, sample: [] as string[] };
  let budget = MAX_PER_RUN;

  const { data: list } = await supabase.from("mailing_dancers").select("user_id,email");
  let members = (list ?? []) as { user_id: string; email: string }[];
  // ?only=<address>&test=1: send just to that one opted-in member, subject marked
  // [TEST], and leave the send log alone so the real weekly run is not blocked.
  const only = url.searchParams.get("only")?.toLowerCase();
  const test = url.searchParams.get("test") === "1";
  if (only) members = members.filter((m) => m.email.toLowerCase() === only);
  const ids = members.map((m) => m.user_id);
  const { data: profs } = await supabase.from("profiles").select("user_id,language,city,city_id,last_search_city,detected_city,home_city:city_id(formatted_name,city_name)").in("user_id", ids);
  const prof = new Map((profs ?? []).map((p: any) => [p.user_id, p]));

  // Styles and days each dancer picked in "For you" (none picked = whole city list).
  const { data: prefRows } = await supabase.from("dancer_prefs").select("user_id,style_ids,weekdays").in("user_id", ids);
  const prefs = new Map((prefRows ?? []).map((r: any) => [r.user_id, r]));
  const dayOf = (iso: string, tz: string | null) => {
    try { return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: tz || undefined }).format(new Date(iso))); }
    catch { return (new Date(iso).getUTCDay() + 6) % 7; }
  };

  async function deliver(m: { user_id: string; email: string }, kind: string, ref: string, subject: string, html: string) {
    if (budget <= 0) return;
    if (test) subject = `[TEST] ${subject}`;
    const { data: done } = !test ? await supabase.from("email_log").select("id").eq("user_id", m.user_id).eq("kind", kind).eq("ref", ref).maybeSingle() : { data: null };
    if (done) { report.skipped++; return; }
    if (!live) { report.sample.push(`${kind}:${ref}`); (kind === "reminder" ? report.reminders++ : report.digests++); return; }
    budget--;
    const r = await sendEmail({ to: m.email, subject, html, marketing: true });
    if (!r.ok) { report.errors++; return; }
    if (!test) await supabase.from("email_log").insert({ user_id: m.user_id, email: m.email, kind, ref });
    kind === "reminder" ? report.reminders++ : report.digests++;
  }


  async function deliverCancel(m: { user_id: string; email: string }, e: any, subject: string, html: string) {
    if (budget <= 0) return;
    const { data: done } = await supabase.from("email_log").select("id").eq("user_id", m.user_id).eq("kind", "cancel").eq("ref", e.id).maybeSingle();
    if (done) { report.skipped++; return; }
    if (!live) { report.sample.push(`cancel:${e.id}`); report.cancels++; return; }
    budget--;
    const r = await sendEmail({ to: m.email, subject, html, marketing: false });
    if (!r.ok) { report.errors++; return; }
    await supabase.from("email_log").insert({ user_id: m.user_id, email: m.email, kind: "cancel", ref: e.id });
    report.cancels++;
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


  // 3) Cancellation alerts: only dancers who switched them on (profiles.cancel_alerts_opt_in),
  // only for events they saved, one email per event. Suppressed addresses are skipped.
  {
    const { data: optIns } = await supabase.from("profiles").select("user_id,language").eq("cancel_alerts_opt_in", true);
    const only2 = only;
    for (const p of (optIns ?? []) as any[]) {
      if (budget <= 0) break;
      const { data: u } = await supabase.auth.admin.getUserById(p.user_id);
      const email = u?.user?.email;
      if (!email || (only2 && email.toLowerCase() !== only2)) continue;
      const { data: sup } = await supabase.from("email_suppressions").select("email").eq("email", email.toLowerCase()).maybeSingle();
      if (sup) continue;
      const { data: sv } = await supabase
        .from("saved_events")
        .select("events(id,name,start_time,cancelled,event_images(image_url),cities:city_id(formatted_name,timezone))")
        .eq("user_id", p.user_id);
      const lang = normalizeLanguage(p.language);
      for (const row of (sv ?? []) as any[]) {
        const e = row.events;
        if (!e?.cancelled || e.start_time < new Date().toISOString()) continue;
        const m = { user_id: p.user_id, email };
        const when = formatEventDate(e.start_time, e.cities?.timezone ?? "UTC", false);
        const off = `<a href="${SITE}/dashboard#saved" style="color:#a51f58">${esc(et(lang, "can_off"))}</a>`;
        await deliverCancel(m, e, et(lang, "can_sub", { name: e.name }),
          layout({ lang, heading: et(lang, "can_h"), intro: et(lang, "can_b", { name: e.name, date: when }), items: [item(e)], cta: { url: `${SITE}/events/${e.id}`, label: et(lang, "cta") }, extra: off, email, marketing: false }));
      }
    }
  }

  // 4) Device notifications for the same cancelled saved events, only for people who switched them on
  // (a push_subscriptions row exists). One per event per user, logged like emails.
  {
    const { data: cfg } = await supabase.from("push_config").select("key,value");
    const pub = cfg?.find((c: any) => c.key === "vapid_public")?.value;
    const priv = cfg?.find((c: any) => c.key === "vapid_private")?.value;
    if (pub && priv) {
      webpush.setVapidDetails("mailto:onlydanse1@gmail.com", pub, priv);
      const { data: subs } = await supabase.from("push_subscriptions").select("user_id,endpoint,p256dh,auth");
      const byUser = new Map<string, any[]>();
      for (const s of (subs ?? []) as any[]) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
      for (const [uid, devices] of Array.from(byUser.entries())) {
        if (only) continue;
        const { data: pf } = await supabase.from("profiles").select("language").eq("user_id", uid).maybeSingle();
        const lang = normalizeLanguage((pf as any)?.language);
        const { data: sv } = await supabase.from("saved_events").select("events(id,name,start_time,cancelled,cities:city_id(timezone))").eq("user_id", uid);
        for (const row of (sv ?? []) as any[]) {
          const e = row.events;
          if (!e?.cancelled || e.start_time < new Date().toISOString()) continue;
          const { data: done } = await supabase.from("email_log").select("id").eq("user_id", uid).eq("kind", "cancel_push").eq("ref", e.id).maybeSingle();
          if (done) { report.skipped++; continue; }
          if (!live) { report.sample.push(`cancel_push:${e.id}`); report.pushes++; continue; }
          const payload = JSON.stringify({ title: et(lang, "can_sub", { name: e.name }), body: formatEventDate(e.start_time, e.cities?.timezone ?? "UTC", false), url: `${SITE}/events/${e.id}` });
          let sent = false;
          for (const d of devices) {
            try { await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload); sent = true; }
            catch (err: any) { if (err?.statusCode === 404 || err?.statusCode === 410) await supabase.from("push_subscriptions").delete().eq("endpoint", d.endpoint); else report.errors++; }
          }
          if (sent) { await supabase.from("email_log").insert({ user_id: uid, email: "push", kind: "cancel_push", ref: e.id }); report.pushes++; }
        }
      }
    }
  }

  // 2) Weekly update, Mondays (UTC) or ?digest=1.
  const monday = new Date().getUTCDay() === 1 || url.searchParams.get("digest") === "1";
  const monday2 = monday;
  if (monday) {
    const week = new Date().toISOString().slice(0, 10);
    const cityCache = new Map<string, any[]>();
    const followCache = new Map<string, any[]>();
    const { data: allFollows } = await supabase
      .from("follows")
      .select("user_id, target_type, target_id")
      .in("user_id", ids);
    for (const m of members) {
      const p: any = prof.get(m.user_id);
      const lang = normalizeLanguage(p?.language);

      // New events (next 7 days) from organizers and studios this dancer follows.
      const mine = (allFollows ?? []).filter((f: any) => f.user_id === m.user_id);
      const orgIds = mine.filter((f: any) => f.target_type === "organizer").map((f: any) => f.target_id);
      const venIds = mine.filter((f: any) => f.target_type === "venue").map((f: any) => f.target_id);
      let followEvs: any[] = [];
      if (orgIds.length || venIds.length) {
        const key = [...orgIds].sort().join(",") + "|" + [...venIds].sort().join(",");
        if (!followCache.has(key)) {
          const nowIso = new Date().toISOString();
          const weekEndIso = new Date(Date.now() + 7 * 86400e3).toISOString();
          const sel = "id,name,description,start_time,cities:city_id(formatted_name,timezone),event_images(image_url)";
          const [byOrg, byVen] = await Promise.all([
            orgIds.length
              ? supabase.from("events").select(sel).in("organizer_id", orgIds).gte("start_time", nowIso).lte("start_time", weekEndIso).limit(10)
              : Promise.resolve({ data: [] as any[] }),
            venIds.length
              ? supabase.from("events").select(sel).in("venue_id", venIds).gte("start_time", nowIso).lte("start_time", weekEndIso).limit(10)
              : Promise.resolve({ data: [] as any[] }),
          ]);
          const seen = new Set<string>();
          followCache.set(key, [...(byOrg.data ?? []), ...(byVen.data ?? [])]
            .filter((e: any) => e?.id && isEmailDanceEvent(e) && !seen.has(e.id) && seen.add(e.id))
            .sort((a: any, b: any) => String(a.start_time).localeCompare(String(b.start_time)))
            .slice(0, 4));
        }
        followEvs = followCache.get(key)!;
      }

      const city = p?.city?.trim() || p?.home_city?.formatted_name || p?.home_city?.city_name || p?.last_search_city?.trim() || p?.detected_city?.trim();
      let cityEvs: any[] = [];
      let personalised = false;
      if (city) {
        if (!cityCache.has(city)) {
          const evs = await getEvents({ city, limit: 80 });
          const weekEnd = Date.now() + 7 * 86400e3;
          cityCache.set(city, evs.filter((e: any) => isEmailDanceEvent(e) && !e.cancelled && new Date(e.start_time).getTime() <= weekEnd));
        }
        cityEvs = cityCache.get(city)!;
        const pr: any = prefs.get(m.user_id);
        const hasPrefs = !!pr && ((pr.style_ids?.length ?? 0) > 0 || (pr.weekdays?.length ?? 0) > 0);
        if (hasPrefs) {
          cityEvs = cityEvs.filter((e: any) => {
            const sids: string[] = (e.event_styles ?? []).map((x: any) => x.style_id);
            const styleOk = !pr.style_ids?.length || sids.some((x) => pr.style_ids.includes(x));
            const dayOk = !pr.weekdays?.length || pr.weekdays.includes(dayOf(e.start_time, e.cities?.timezone));
            return styleOk && dayOk;
          });
          personalised = true;
        }
        cityEvs = newFirst(cityEvs).slice(0, 6);
      }

      const seenIds = new Set(followEvs.map((e: any) => e.id));
      const items = [...followEvs, ...cityEvs.filter((e: any) => !seenIds.has(e.id))];
      if (items.length === 0) { report.skipped++; continue; } // never send an empty update
      const heading = city ? et(lang, "dig_h", { city }) : et(lang, "dig_sub_follow");
      const intro = followEvs.length ? et(lang, "dig_b_follow") : cityEvs.some(isNew) ? et(lang, "dig_b_new") : personalised ? et(lang, "dig_b_pref") : et(lang, "dig_b");
      const cta = city
        ? { url: `${SITE}/events?city=${encodeURIComponent(city)}`, label: et(lang, "browse") }
        : { url: `${SITE}/dashboard#following`, label: et(lang, "browse") };
      await deliver(m, "digest", week, city ? et(lang, "dig_sub", { city }) : et(lang, "dig_sub_follow"),
        layout({ lang, heading, intro, items: items.map(item), cta, email: m.email, marketing: true }));
    }
  }

  // 3) Public subscribers (confirmed only): weekly list per area and styles,
  // Mondays (UTC) or ?digest=1. Same send log and cap; one per person per week.
  if (monday2) {
    const week = new Date().toISOString().slice(0, 10);
    const { data: subs } = await supabase.from("email_subscribers").select("id,email,city_id,style_ids,language,cities:city_id(formatted_name,city_name)").not("confirmed_at", "is", null);
    const { data: supp } = await supabase.from("email_suppressions").select("email");
    const blocked = new Set((supp ?? []).map((x: any) => String(x.email).toLowerCase()));
    const byCity = new Map<string, any[]>();
    for (const sb of (subs ?? []) as any[]) {
      if (blocked.has(sb.email.toLowerCase())) continue;
      if (only && sb.email.toLowerCase() !== only) continue;
      if (!test && members.some((m) => m.email.toLowerCase() === sb.email.toLowerCase())) continue; // account holders already get the member digest
      if (budget <= 0) break;
      if (!byCity.has(sb.city_id)) {
        const evs = await getEvents({ city_id: sb.city_id, limit: 80 });
        const weekEnd = Date.now() + 7 * 86400e3;
        byCity.set(sb.city_id, evs.filter((e: any) => isEmailDanceEvent(e) && !e.cancelled && new Date(e.start_time).getTime() <= weekEnd));
      }
      let evs = byCity.get(sb.city_id)!;
      const hasStyles = (sb.style_ids?.length ?? 0) > 0;
      if (hasStyles) evs = evs.filter((e: any) => (e.event_styles ?? []).some((x: any) => sb.style_ids.includes(x.style_id)));
      evs = newFirst(evs).slice(0, 6);
      if (evs.length === 0) { report.skipped++; continue; }
      const lang = normalizeLanguage(sb.language);
      const city = sb.cities?.formatted_name ?? sb.cities?.city_name ?? "";
      if (!test) {
        const { data: done } = await supabase.from("email_log").select("id").eq("email", sb.email).eq("kind", "sub_digest").eq("ref", week).maybeSingle();
        if (done) { report.skipped++; continue; }
      }
      if (!live) { report.digests++; report.sample.push(`sub_digest:${sb.id}`); continue; }
      budget--;
      const r = await sendEmail({ to: sb.email, subject: (test ? "[TEST] " : "") + et(lang, "dig_sub", { city }), html: layout({ lang, heading: et(lang, "dig_h", { city }), intro: et(lang, evs.some(isNew) ? "dig_b_new" : hasStyles ? "dig_b_pref" : "dig_b"), items: evs.map(item), cta: { url: `${SITE}/events?city=${encodeURIComponent(city)}`, label: et(lang, "browse") }, email: sb.email, marketing: true }), marketing: true });
      if (!r.ok) { report.errors++; continue; }
      if (!test) await supabase.from("email_log").insert({ email: sb.email, kind: "sub_digest", ref: week });
      report.digests++;
    }
  }
  return NextResponse.json(report);
}
