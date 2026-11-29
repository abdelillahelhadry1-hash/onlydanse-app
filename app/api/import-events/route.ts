export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

import { NextResponse } from "next/server";
import { supabaseServerClient } from "@/lib/supabaseServer";
import { safeFetchText, SsrfBlock } from "@/lib/ssrf";
import { extractEventsFromHtml, extractEventsFromIcs } from "@/lib/ingest/extract";

const IMPORT_HEADERS = {
  "user-agent": "Mozilla/5.0 (compatible; OnlyDanseBot/1.0; +https://onlydanse.com)",
  accept: "text/html,application/xhtml+xml,text/calendar,text/plain;q=0.8,*/*;q=0.5",
};

// Like fetchPage but keeps the SSRF distinction so the organizer gets a
// clear answer instead of a generic failure for a disallowed target.
async function importFetch(url: string): Promise<{ text: string | null; blocked: boolean }> {
  try {
    return { text: await safeFetchText(url, IMPORT_HEADERS), blocked: false };
  } catch (e) {
    if (e instanceof SsrfBlock) return { text: null, blocked: true };
    return { text: null, blocked: false };
  }
}

// Per-user rate limit (best effort: in-memory, per serverless instance).
const RATE_LIMIT = 20; // imports per hour per organizer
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

// Organizer "import from a link": fetch a public page or iCal feed the
// organizer gives us (their own site, a public festival page, a calendar
// feed), extract its events from schema.org JSON-LD or iCal, and hand them
// back for review. Nothing is stored here; publishing happens client-side
// under the organizer's own row-level permissions.
//
// robots.txt is respected for the requested path.

function robotsAllow(robotsTxt: string | null, path: string): boolean {
  if (!robotsTxt) return true; // no robots file: allowed by convention
  let applies = false;
  let sawStarGroup = false;
  const rules: { type: string; value: string }[] = [];
  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (field === "user-agent") {
      applies = value === "*" || /onlydansebot/i.test(value);
      if (value === "*") sawStarGroup = true;
    } else if ((field === "disallow" || field === "allow") && (applies || sawStarGroup)) {
      rules.push({ type: field, value });
    }
  }
  let decision = true;
  let best = -1;
  for (const r of rules) {
    if (!r.value) continue;
    if (path.startsWith(r.value) && r.value.length >= best) {
      best = r.value.length;
      decision = r.type === "allow";
    }
  }
  return decision;
}

export async function POST(req: Request) {
  const supabase = supabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "sign in required" }, { status: 401 });

  // Organizers only: this endpoint fetches arbitrary organizer-supplied URLs
  // (hardened against SSRF in lib/ssrf.ts), so it is not open to every
  // signed-in user.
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

  let body: { url?: string };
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

  const robots = await importFetch(`${url.origin}/robots.txt`);
  if (robots.blocked) {
    return NextResponse.json({ status: "blocked_target", events: [] });
  }
  if (!robotsAllow(robots.text, url.pathname)) {
    return NextResponse.json({
      status: "blocked_by_robots",
      events: [],
    });
  }

  const page = await importFetch(url.toString());
  if (page.blocked) {
    return NextResponse.json({ status: "blocked_target", events: [] });
  }
  const html = page.text;
  if (!html) {
    return NextResponse.json({ status: "fetch_failed", events: [] });
  }

  const isIcs = /\.ics($|\?)/i.test(url.pathname) || html.trimStart().startsWith("BEGIN:VCALENDAR");
  const now = new Date();
  const events = (isIcs ? extractEventsFromIcs(html, url.toString()) : extractEventsFromHtml(html, url.toString()))
    .filter((e) => new Date(e.end ?? e.start) >= now)
    .slice(0, 20);

  return NextResponse.json({
    status: events.length ? "ok" : "none_found",
    kind: isIcs ? "ical" : "jsonld",
    events,
  });
}
