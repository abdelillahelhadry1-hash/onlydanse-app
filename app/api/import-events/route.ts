export const dynamic = "force-dynamic";
export const maxDuration = 30;

import { NextResponse } from "next/server";
import { supabaseServerClient } from "@/lib/supabaseServer";
import { fetchPage } from "@/lib/ingest/pipeline";
import { extractEventsFromHtml, extractEventsFromIcs } from "@/lib/ingest/extract";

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

  const robotsTxt = await fetchPage(`${url.origin}/robots.txt`);
  if (!robotsAllow(robotsTxt, url.pathname)) {
    return NextResponse.json({
      status: "blocked_by_robots",
      events: [],
    });
  }

  const html = await fetchPage(url.toString());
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
