// Ticketmaster Discovery API v2 source.
// Official API (https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/),
// free key, ~5000 calls/day. Events link back to ticketmaster.com for purchase.
// Enabled when TICKETMASTER_API_KEY is set in the environment.
//
// A city's Ticketmaster source is stored in event_sources with the pseudo-URL
// `ticketmaster:<city_id>` so it flows through the same enable/backoff/refresh
// machinery as the HTML directory sources.

import type { ExtractedEvent } from "./extract";
import { safeFetchText } from "@/lib/ssrf";

export function ticketmasterConfigured(): boolean {
  return Boolean(process.env.TICKETMASTER_API_KEY);
}

export function ticketmasterSourceUrl(cityId: string): string {
  return `ticketmaster:${cityId}`;
}

export function isTicketmasterSource(url: string): boolean {
  return url.startsWith("ticketmaster:");
}

type TmCity = { lat?: number | null; lng?: number | null };

function pickImage(images: any[]): string | null {
  if (!Array.isArray(images) || images.length === 0) return null;
  const wide = images.filter((i) => i?.ratio === "16_9" && (i?.width ?? 0) >= 640);
  const best = wide[0] ?? images.find((i) => (i?.width ?? 0) >= 640) ?? images[0];
  return best?.url ?? null;
}

function toIsoStart(start: any): string | null {
  if (!start) return null;
  if (start.dateTime) {
    const d = new Date(start.dateTime);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (start.localDate) {
    const t = start.localTime ?? "00:00:00";
    const d = new Date(`${start.localDate}T${t}`);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }
  return null;
}

function mapEvent(e: any): ExtractedEvent | null {
  const start = toIsoStart(e?.dates?.start);
  if (!e?.name || !start) return null;
  const venue = e?._embedded?.venues?.[0];
  const addressParts = [
    venue?.address?.line1,
    venue?.city?.name,
    venue?.state?.stateCode ?? venue?.country?.countryCode,
  ].filter(Boolean);
  const price = e?.priceRanges?.[0];
  return {
    name: String(e.name),
    url: e.url ?? null,
    start,
    end: e?.dates?.end?.dateTime ? new Date(e.dates.end.dateTime).toISOString() : null,
    description: e.info ?? e.pleaseNote ?? null,
    image: pickImage(e.images),
    venueName: venue?.name ?? null,
    address: addressParts.length ? addressParts.join(", ") : null,
    organizerName: null,
    price: typeof price?.min === "number" ? price.min : null,
    currency: price?.currency ?? null,
    lat: venue?.location?.latitude != null ? parseFloat(String(venue.location.latitude)) : null,
    lng: venue?.location?.longitude != null ? parseFloat(String(venue.location.longitude)) : null,
  };
}

// Fetches upcoming dance-classified events near the city (50 km radius).
// Returns [] when the API has none for the city or the call fails.
export async function fetchTicketmasterEvents(city: TmCity): Promise<ExtractedEvent[]> {
  const key = process.env.TICKETMASTER_API_KEY;
  if (!key || city.lat == null || city.lng == null) return [];

  const params = new URLSearchParams({
    apikey: key,
    latlong: `${city.lat},${city.lng}`,
    radius: "50",
    unit: "km",
    classificationName: "dance",
    size: "100",
    sort: "date,asc",
  });
  let raw: string | null;
  try {
    raw = await safeFetchText(`https://app.ticketmaster.com/discovery/v2/events.json?${params}`, {
      accept: "application/json",
      "user-agent": "Mozilla/5.0 (compatible; OnlyDanseBot/1.0; +https://onlydanse.com)",
    });
  } catch {
    return [];
  }
  if (!raw) return [];

  let json: any;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }
  const events = json?._embedded?.events;
  if (!Array.isArray(events)) return []; // no _embedded when there are no results

  const seen = new Set<string>();
  const out: ExtractedEvent[] = [];
  for (const e of events) {
    const m = mapEvent(e);
    if (!m) continue;
    // The API can return the same event under several dates/attractions.
    const k = `${m.name}|${m.start}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
  }
  return out;
}
