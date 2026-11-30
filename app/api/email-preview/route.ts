import { isEmailDanceEvent } from "@/lib/emailEvents";
import { getEvents } from "@/lib/events";
import { et, layout, SITE } from "@/lib/email";

// Renders a SAMPLE of each email with a real upcoming event, for review.
// Nothing is sent and no personal data is used.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const kind = u.searchParams.get("kind") ?? "reminder";
  const lang = u.searchParams.get("lang") ?? "en";
  const city = u.searchParams.get("city") ?? "Johannesburg";
  const from = new Date();
  from.setUTCDate(from.getUTCDate() + 1);
  from.setUTCHours(0, 0, 0, 0);
  const evs = await getEvents({ city, limit: 40, ...(kind === "reminder" ? { from: from.toISOString(), to: new Date(from.getTime() + 86400e3).toISOString() } : { to: new Date(Date.now() + 7 * 86400e3).toISOString() }) });
  const items = evs.filter((e: any) => isEmailDanceEvent(e)).slice(0, 6).map((e: any) => ({ id: e.id, name: e.name, start_time: e.start_time, city: e.cities?.formatted_name ?? null, tz: e.cities?.timezone ?? null, image: e.event_images?.[0]?.image_url ?? null }));
  const first = items[0];
  const email = "you@example.com";
  let html = "";
  if (kind === "digest") {
    html = layout({ lang, heading: et(lang, "dig_h", { city: first?.city ?? city }), intro: et(lang, "dig_b"), items, cta: { url: `${SITE}/events?city=${encodeURIComponent(city)}`, label: et(lang, "browse") }, email, marketing: true, sample: true });
  } else if (kind === "claim_ok" || kind === "claim_no") {
    const name = first?.name ?? "Event";
    const ok = kind === "claim_ok";
    html = layout({ lang, heading: et(lang, ok ? "claim_ok_h" : "claim_no_h"), intro: et(lang, ok ? "claim_ok_b" : "claim_no_b", { name }), extra: ok ? undefined : `${et(lang, "reason")}: ...`, cta: { url: `${SITE}/dashboard`, label: et(lang, "dash") }, email, marketing: false, sample: true });
  } else {
    html = layout({ lang, heading: et(lang, "rem_h"), intro: et(lang, "rem_b"), items: first ? [first] : [], cta: { url: first ? `${SITE}/events/${first.id}` : SITE, label: et(lang, "cta") }, email, marketing: true, sample: true });
  }
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
}
