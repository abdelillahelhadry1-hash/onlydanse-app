export const dynamic = "force-dynamic";
import { getEvents } from "@/lib/events";
import { icsFeed } from "@/lib/calendar";
import { SITE_URL } from "@/lib/site";

// Calendar feed of upcoming events for a city (and optional style / type / free filter).
// Subscribe once from Apple Calendar, Google Calendar or Outlook and it keeps itself fresh.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const city = sp.get("city")?.trim();
  if (!city) return new Response("city is required", { status: 400 });
  const to = new Date(Date.now() + 60 * 86400e3).toISOString();
  const events = (await getEvents({
    city, style_id: sp.get("style_id"), event_type_id: sp.get("event_type_id"), free: sp.get("free") === "1",
    to, limit: 150,
  })).filter((e: any) => !e.cancelled && !e.is_online);
  return new Response(icsFeed(events, SITE_URL, `OnlyDanse: ${city}`), {
    headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "public, s-maxage=3600" },
  });
}
