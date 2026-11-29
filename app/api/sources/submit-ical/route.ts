export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

import { NextResponse } from "next/server";
import { supabaseServerClient } from "@/lib/supabaseServer";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeFetchText, SsrfBlock } from "@/lib/ssrf";
import { extractEventsFromIcs } from "@/lib/ingest/extract";
import { robotsAllow } from "@/lib/ingest/robots";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { resolveOrCreateCity } from "@/lib/cities";

// Organizer-subscribed iCal feeds: an organizer points us at their own
// public calendar feed (Google Calendar public .ics, their studio site's
// feed, ...). We validate it, register it as a source for their city, and
// the daily crawl keeps their events updated from then on.

const FETCH_HEADERS = {
  "user-agent": "OnlyDanseBot/1.0 (+https://onlydanse.com)",
  accept: "text/calendar,text/plain,text/html;q=0.5,*/*;q=0.3",
};

const RATE_LIMIT = 10; // submissions per hour per organizer
const hits = new Map<string, number[]>();
function rateLimited(userId: string): boolean {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const list = (hits.get(userId) ?? []).filter((t) => t > windowStart);
  if (list.length >= RATE_LIMIT) {
    hits.set(userId, list);
    return true;
  }
  list.push(now);
  hits.set(userId, list);
  return false;
}

async function fetchText(url: string): Promise<{ text: string | null; blocked: boolean }> {
  try {
    return { text: await safeFetchText(url, FETCH_HEADERS), blocked: false };
  } catch (e) {
    if (e instanceof SsrfBlock) return { text: null, blocked: true };
    return { text: null, blocked: false };
  }
}

export async function POST(req: Request) {
  const supabase = supabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "sign in required" }, { status: 401 });

  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);
  const isOrganizer = (roles ?? []).some((r: any) => r.role === "organizer");
  if (!isOrganizer) {
    return NextResponse.json({ error: "organizer role required" }, { status: 403 });
  }

  if (rateLimited(user.id)) {
    return NextResponse.json({ error: "rate limited, try again later" }, { status: 429 });
  }

  let body: { url?: string; city?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  let url: URL;
  try {
    url = new URL((body.url ?? "").trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
  } catch {
    return NextResponse.json({ error: "invalid url" }, { status: 400 });
  }

  const cityName = (body.city ?? "").trim();
  if (!cityName) return NextResponse.json({ error: "city required" }, { status: 400 });

  const robots = await fetchText(`${url.origin}/robots.txt`);
  if (robots.blocked) {
    return NextResponse.json({ status: "blocked_target" });
  }
  if (!robotsAllow(robots.text, url.pathname)) {
    return NextResponse.json({ status: "blocked_by_robots" });
  }

  const feed = await fetchText(url.toString());
  if (feed.blocked) return NextResponse.json({ status: "blocked_target" });
  if (!feed.text) return NextResponse.json({ status: "fetch_failed" });

  const isIcs =
    /\.ics($|\?)/i.test(url.pathname) || feed.text.trimStart().startsWith("BEGIN:VCALENDAR");
  if (!isIcs) {
    return NextResponse.json({
      status: "not_ical",
      message: "That link is not an iCal feed. It should be a public .ics URL.",
    });
  }

  const now = new Date();
  const future = extractEventsFromIcs(feed.text, url.toString()).filter(
    (e) => new Date(e.end ?? e.start) >= now
  );
  if (future.length === 0) {
    return NextResponse.json({
      status: "no_future_events",
      message: "The feed works but has no upcoming events.",
    });
  }

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    return NextResponse.json({ status: "unavailable" });
  }

  const city = await resolveOrCreateCity(admin, cityName);
  if (!city) return NextResponse.json({ status: "unknown_city" });

  const { data: row, error } = await admin
    .from("event_sources")
    .upsert(
      {
        url: url.toString(),
        city_id: city.id,
        enabled: true,
        last_attempted_at: new Date().toISOString(),
        fail_count: 0,
      },
      { onConflict: "url" }
    )
    .select("id, url, city_id")
    .single();
  if (error || !row) {
    return NextResponse.json({ error: error?.message ?? "could not save feed" }, { status: 500 });
  }

  const { typeIds, styleIds } = await loadTaxonomy(admin);
  const r = await ingestSource(admin, row, typeIds, styleIds, 25);

  return NextResponse.json({
    status: "subscribed",
    city: city.formatted_name ?? city.city_name,
    upcoming: future.length,
    inserted: r.inserted ?? 0,
    deduped: r.deduped ?? 0,
  });
}
