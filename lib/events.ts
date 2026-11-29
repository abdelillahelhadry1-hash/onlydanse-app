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

export async function resolveCityId(city: string): Promise<string | null> {
  const supabase = supabaseRead();
  const clean = city.trim();
  if (!clean) return null;

  // Exact (case-insensitive) match on the short or formatted name first:
  // a bare substring search can pick "Porto Alegre" over "Porto".
  const { data: exact } = await supabase
    .from("cities")
    .select("id")
    .or(`city_name.ilike.${clean},formatted_name.ilike.${clean}`)
    .limit(1);
  if (exact?.[0]) return exact[0].id;

  const { data } = await supabase
    .from("cities")
    .select("id")
    .ilike("formatted_name", `%${clean}%`)
    .limit(1);

  return data?.[0]?.id ?? null;
}

export async function getEvents(q: EventQuery) {
  const supabase = supabaseRead();

  let cityId = q.city_id ?? null;
  if (!cityId && q.city) {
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

  let query = supabase
    .from("events")
    .select(EVENT_SELECT)
    .order("start_time", { ascending: true })
    .limit(q.limit ?? 60);

  if (cityId) query = query.eq("city_id", cityId);
  if (typeId) query = query.eq("event_type_id", typeId);

  const text = q.query?.trim();
  if (text) {
    query = query.or(`name.ilike.%${text}%,description.ilike.%${text}%`);
  }

  const from = q.from ?? (q.upcomingOnly === false ? null : new Date().toISOString());
  if (from) query = query.gte("start_time", from);
  if (q.to) query = query.lte("start_time", q.to);

  if (q.style_id) {
    const { data: links } = await supabase
      .from("event_styles")
      .select("event_id")
      .eq("style_id", q.style_id);
    if (!links?.length) return [];
    query = query.in("id", links.map((l) => l.event_id));
  }

  const { data, error } = await query;
  if (error) {
    console.error("getEvents error:", error.message);
    return [];
  }
  return (data ?? []).filter((e: any) => e?.id);
}

export async function getEventById(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }
  const supabase = supabaseRead();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("getEventById error:", error.message);
    return null;
  }
  return data;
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
export function formatEventDate(startIso: string, timeZone?: string | null) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timeZone ?? undefined,
      timeZoneName: "short",
    }).format(new Date(startIso));
  } catch {
    return "";
  }
}

export function formatEventPrice(event: any): string | null {
  const min = event?.price_min;
  const max = event?.price_max;
  const cur = event?.currency ?? "EUR";
  const symbol = cur === "EUR" ? "€" : cur === "USD" ? "$" : cur === "GBP" ? "£" : `${cur} `;
  if (min == null && max == null) return null;
  if (Number(min) === 0 && (max == null || Number(max) === 0)) return "Free";
  if (min != null && max != null && Number(max) > Number(min)) return `${symbol}${min} – ${symbol}${max}`;
  return `${symbol}${min ?? max}`;
}
