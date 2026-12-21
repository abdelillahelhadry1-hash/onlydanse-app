import { unstable_cache } from "next/cache";
import { supabaseRead } from "./supabaseRead";

export type EventQuery = {
  query?: string | null;
  city?: string | null;
  city_id?: string | null;
  style_id?: string | null;
  event_type_id?: string | null;
  type_slug?: string | null;
  from?: string | null;
  to?: string | null;
  upcomingOnly?: boolean;
  limit?: number;
  online?: boolean;
  free?: boolean;
};

export const EVENT_SELECT = `
  *,
  cities:city_id(*),
  event_types:event_type_id(*),
  organizers:organizer_id(*),
  venues:venue_id(*),
  event_styles(style_id, styles(*)),
  event_images(*)
`;

// Radius (km) for metro-area search: a search for "Porto" or "Paris" also
// returns events in surrounding suburbs (Matosinhos, Senhora da Hora, ...).
// 40km covers greater metro areas without pulling in neighbouring cities
// with their own scene (e.g. Braga stays out of Porto results).
export const METRO_RADIUS_KM = 40;

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// All city ids within METRO_RADIUS_KM of the given city (itself included).
// Falls back to just the city when it has no coordinates.
export async function resolveMetroCityIds(cityId: string): Promise<string[]> {
  const supabase = supabaseRead();
  const { data: c } = await supabase
    .from("cities")
    .select("id, lat, lng")
    .eq("id", cityId)
    .maybeSingle();
  if (c?.lat == null || c?.lng == null) return [cityId];

  const lat = Number(c.lat);
  const lng = Number(c.lng);
  const dLat = METRO_RADIUS_KM / 111;
  const dLng = METRO_RADIUS_KM / (111 * Math.cos((lat * Math.PI) / 180) || 1e-6);

  const { data: near } = await supabase
    .from("cities")
    .select("id, lat, lng")
    .gte("lat", lat - dLat)
    .lte("lat", lat + dLat)
    .gte("lng", lng - dLng)
    .lte("lng", lng + dLng)
    .limit(200);

  const ids = (near ?? [])
    .filter(
      (n: any) =>
        n.lat != null &&
        n.lng != null &&
        haversineKm(lat, lng, Number(n.lat), Number(n.lng)) <= METRO_RADIUS_KM
    )
    .map((n: any) => n.id);
  return ids.length ? ids : [cityId];
}

export async function resolveCityId(city: string): Promise<string | null> {
  const supabase = supabaseRead();
  const clean = city.trim();
  if (!clean) return null;

  // Exact > prefix > fuzzy/alias match (typo-tolerant, multilingual) against
  // the curated cities table. Exact matches rank first, so a bare "Porto"
  // never resolves to "Porto Alegre".
  const { data } = await supabase.rpc("find_city", { p_query: clean, p_limit: 1 });
  return data?.[0]?.id ?? null;
}

async function getEventsUncached(q: EventQuery) {
  const supabase = supabaseRead();

  let cityId = q.city_id ?? null;
  if (q.online) {
    cityId = null;
  } else if (!cityId && q.city) {
    cityId = await resolveCityId(q.city);
    if (!cityId) return [];
  }

  let typeId = q.event_type_id ?? null;
  if (!typeId && q.type_slug) {
    const { data: t } = await supabase
      .from("event_types")
      .select("id")
      .eq("slug", q.type_slug)
      .limit(1);
    typeId = t?.[0]?.id ?? null;
    if (!typeId) return [];
  }

  // Style filter as an inner join (aliased so the event's own style tags stay
  // complete). The old two-step lookup built a URL with every matching event id,
  // which broke once a style had several hundred events.
  let query = supabase
    .from("events")
    .select(q.style_id ? `${EVENT_SELECT}, style_filter:event_styles!inner(style_id)` : EVENT_SELECT)
    .order("start_time", { ascending: true })
    .limit(q.limit ?? 60);

  if (q.online) {
    // Only active online events: not cancelled, and not ended (running now counts).
    const nowIso = new Date().toISOString();
    query = query
      .eq("is_online", true)
      .or("cancelled.is.null,cancelled.eq.false")
      .or(`end_time.gte.${nowIso},and(end_time.is.null,start_time.gte.${nowIso})`);
  }
  if (cityId) {
    // Metro-area search: events from the resolved city AND its greater area.
    // Each event keeps its own city, so cards/detail still show the exact
    // suburb or venue location.
    const metroIds = await resolveMetroCityIds(cityId);
    query = query.in("city_id", metroIds);
  }
  if (typeId) query = query.eq("event_type_id", typeId);
  // Free = the organizer lists a price of 0. Events with no price listed are not claimed as free.
  if (q.free) query = query.eq("price_min", 0);

  const text = q.query?.trim();
  if (text) {
    query = query.or(`name.ilike.%${text}%,description.ilike.%${text}%`);
  }

  const from = q.from ?? (q.upcomingOnly === false || q.online ? null : new Date().toISOString());
  if (from) query = query.gte("start_time", from);
  if (q.to) query = query.lte("start_time", q.to);

  if (q.style_id) query = query.eq("style_filter.style_id", q.style_id);

  const { data, error } = await query;
  if (error) {
    console.error("getEvents error:", error.message);
    return [];
  }
  return (data ?? []).filter((e: any) => e?.id);
}

const eventIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getEventByIdUncached(id: string, rejectReadError = false) {
  if (!eventIdPattern.test(id)) {
    return null;
  }
  const supabase = supabaseRead();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (rejectReadError) throw error;
    console.error("getEventById error:", error.message);
    return null;
  }
  return data;
}

// Timezone an event's times are shown in: online events carry their own.
export function eventTz(event: any): string | null {
  return event?.is_online ? event?.timezone ?? null : event?.cities?.timezone ?? event?.timezone ?? null;
}

export function eventImage(event: any): string | null {
  const img = event?.event_images?.[0];
  return img?.image_url ?? null;
}

export function eventStyles(event: any): { id: string; name: string; slug: string }[] {
  return (event?.event_styles ?? [])
    .map((es: any) => es?.styles)
    .filter((s: any) => s?.id);
}

// Renders in the event's own city timezone (with the zone label) when the
// city row carries one; otherwise in the viewer's/server's timezone.
export function formatEventDate(startIso: string, timeZone?: string | null, showZone = false) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timeZone ?? undefined,
      ...(showZone ? { timeZoneName: "short" as const } : {}),
    }).format(new Date(startIso));
  } catch {
    return "";
  }
}

export function formatEventPrice(event: any, lang: Lang = "en"): string | null {
  const min = event?.price_min;
  const max = event?.price_max;
  const cur = event?.currency ?? "EUR";
  const symbol = cur === "EUR" ? "€" : cur === "USD" ? "$" : cur === "GBP" ? "£" : `${cur} `;
  if (min == null && max == null) return null;
  if (Number(min) === 0 && (max == null || Number(max) === 0))
    return translate(lang, "price_free");
  if (min != null && max != null && Number(max) > Number(min)) return `${symbol}${min} – ${symbol}${max}`;
  return `${symbol}${min ?? max}`;
}

// i18n imports live at the bottom to avoid cycle issues with ./i18n modules.
import { translate, type Lang } from "./i18n";

// Same lists, kept for 5 minutes in Next's data cache so crawler and repeat traffic
// does not hit the database and burn function time on every request. The default
// "from" (now) is rounded to 5 minutes so the cache key is stable.
const getEventsCached = unstable_cache(async (q: EventQuery) => getEventsUncached(q), ["events-list-v1"], { revalidate: 300 });
export async function getEvents(q: EventQuery) {
  const from = q.from ?? (q.upcomingOnly === false || q.online ? null : new Date(Math.floor(Date.now() / 300000) * 300000).toISOString());
  return getEventsCached({ ...q, from });
}

// The event page can reuse the anonymous read for a short window. The event
// API and calendar keep the original read path for consumers of schedule data.
const getEventByIdCached = unstable_cache((id: string) => getEventByIdUncached(id, true), ["event-page-by-id-v1"], { revalidate: 120 });
export function getEventById(id: string) {
  return getEventByIdUncached(id);
}
export async function getEventByIdForPage(id: string) {
  if (!eventIdPattern.test(id)) return null;
  try { return await getEventByIdCached(id); }
  catch (error) { console.error("getEventByIdForPage error:", error); return null; }
}
