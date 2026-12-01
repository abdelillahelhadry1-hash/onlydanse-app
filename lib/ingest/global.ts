// Global dance-festival sources: worldwide feeds that are not tied to one
// city, so they live outside the per-city event_sources machinery and run
// from the daily cron.
//
// - socialmap.dance: CC BY 4.0 open data (JSON download, ~750 festivals).
//   Attribution required; we credit them in the event description and link
//   the event to their festival page.
// - socialdance.info: the public JSON their own calendar page renders from
//   (robots.txt allows it); events link out to the organizer page they chose.

import type { ExtractedEvent } from "./extract";
import { safeFetchText } from "@/lib/ssrf";
import { EventDedupeIndex } from "./dedupe";
import tzLookup from "tz-lookup";
import { localWallToUtcIso } from "./localTime";

type RawFestival = ExtractedEvent & {
  cityName: string | null;
  countryName: string | null;
  lat: number | null;
  lng: number | null;
  styleHints: string[];
};

const UA = "Mozilla/5.0 (compatible; OnlyDanseBot/1.0; +https://onlydanse.com)";

function coordTz(lat: number | null, lng: number | null): string | null {
  return lat != null && lng != null ? tzLookup(lat, lng) ?? null : null;
}

// Festival feeds carry dates only. Interpret them in the festival's own
// timezone so the stored instant lands on the right local day; fall back
// to UTC when coordinates (and therefore the timezone) are unknown.
function dayStart(date: string, timeZone?: string | null): string | null {
  if (timeZone) {
    const iso = localWallToUtcIso(date, "00:00:00", timeZone);
    if (iso) return iso;
  }
  const d = new Date(`${date}T00:00:00Z`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function dayEnd(date: string, timeZone?: string | null): string | null {
  if (timeZone) {
    const iso = localWallToUtcIso(date, "23:59:59", timeZone);
    if (iso) return iso;
  }
  const d = new Date(`${date}T23:59:59Z`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

async function fetchSocialmap(): Promise<RawFestival[]> {
  let raw: string | null = null;
  try {
    raw = await safeFetchText("https://socialmap.dance/data/festivals.json", {
      accept: "application/json",
      "user-agent": UA,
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
  const festivals = json?.festivals;
  if (!Array.isArray(festivals)) return [];

  const now = new Date();
  const out: RawFestival[] = [];
  for (const f of festivals) {
    if (f?.status !== "confirmed" || !f.start || !f.end) continue;
    const tz = coordTz(f.lat, f.lng);
    const start = dayStart(f.start, tz);
    const end = dayEnd(f.end, tz);
    if (!start || !end || new Date(end) < now) continue;
    const description = [
      f.description ?? null,
      f.official_url ? `Official site: ${f.official_url}` : null,
      "Data: Social Map (socialmap.dance), CC BY 4.0.",
    ]
      .filter(Boolean)
      .join("\n\n");
    out.push({
      name: String(f.name ?? "").trim(),
      url: f.page_url ?? f.official_url ?? null,
      start,
      end,
      description,
      image: null,
      venueName: f.venue ?? null,
      address: f.venue_address ?? null,
      organizerName: null,
      price: typeof f.passes_from === "number" ? f.passes_from : null,
      currency: f.passes_currency ?? null,
      cityName: f.city ?? null,
      countryName: f.country ?? null,
      lat: typeof f.lat === "number" ? f.lat : null,
      lng: typeof f.lng === "number" ? f.lng : null,
      styleHints: Array.isArray(f.styles) ? f.styles : [],
    });
  }
  return out.filter((f) => f.name && f.url);
}

// socialdance style slugs that differ from ours.
const SDI_STYLE_MAP: Record<string, string> = {
  urbankiz: "kizomba",
  urban: "kizomba",
};

async function fetchSocialdance(): Promise<RawFestival[]> {
  let raw: string | null = null;
  try {
    raw = await safeFetchText("https://socialdance.info/api/events.php?all=1", {
      accept: "application/json",
      "user-agent": UA,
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
  const events = json?.events;
  if (!Array.isArray(events)) return [];

  const now = new Date();
  const out: RawFestival[] = [];
  for (const e of events) {
    if (e?.status !== "approved" || !e.dateFrom || !e.dateTo) continue;
    const tz = coordTz(e.lat ?? null, e.lng ?? null);
    const start = dayStart(e.dateFrom, tz);
    const end = dayEnd(e.dateTo, tz);
    if (!start || !end || new Date(end) < now) continue;
    const url =
      e.website ?? (e.id ? `https://socialdance.info/events.html#event-${e.id}` : null);
    out.push({
      name: String(e.name ?? "").trim(),
      url,
      start,
      end,
      description: typeof e.desc === "string" && e.desc ? e.desc.slice(0, 2000) : null,
      image: e.posterUrl ?? null,
      venueName: null,
      address: null,
      organizerName: null,
      price: null,
      currency: null,
      cityName: e.city ?? null,
      countryName: e.country ?? null,
      lat: typeof e.lat === "number" ? e.lat : null,
      lng: typeof e.lng === "number" ? e.lng : null,
      styleHints: String(e.styles ?? "")
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean),
    });
  }
  return out.filter((f) => f.name && f.url);
}

const GLOBAL_SOURCES: { name: string; fetcher: () => Promise<RawFestival[]> }[] = [
  { name: "socialmap", fetcher: fetchSocialmap },
  { name: "socialdance", fetcher: fetchSocialdance },
];

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  return (
    111.32 *
    Math.sqrt(
      Math.pow(aLat - bLat, 2) +
        Math.pow((aLng - bLng) * Math.cos((((aLat + bLat) / 2) * Math.PI) / 180), 2)
    )
  );
}

export type GlobalIngestResult = {
  source: string;
  found: number;
  upserted: number;
  cities_created: number;
  deduped?: number;
  failed?: number;
};

// Fetches every global festival feed and bulk-upserts the events, resolving
// each festival's city against our cities table (exact/alias name match, then
// 50 km nearest match, then a new city row from the feed's own data).
export async function ingestGlobalFestivals(
  supabase: any,
  typeIds: Map<string, string>,
  styleIds: Map<string, string>,
  deadlineMs: number
): Promise<GlobalIngestResult[]> {
  const festivalTypeId = typeIds.get("festival") ?? null;
  const results: GlobalIngestResult[] = [];

  for (const source of GLOBAL_SOURCES) {
    if (Date.now() > deadlineMs) break;
    const festivals = await source.fetcher();
    const result: GlobalIngestResult = {
      source: source.name,
      found: festivals.length,
      upserted: 0,
      cities_created: 0,
    };
    results.push(result);
    if (festivals.length === 0) continue;

    // Resolve cities in memory from one cities read; insert what's missing
    // in one batch. Distinct (city, country) pairs only.
    const { data: allCities } = await supabase
      .from("cities")
      .select("id, city_name, country_name, lat, lng, aliases");
    const cities = allCities ?? [];

    const pairs = new Map<string, { city: string; country: string; lat: number | null; lng: number | null }>();
    for (const f of festivals) {
      if (!f.cityName) continue;
      const key = `${norm(f.cityName)}|${norm(f.countryName ?? "")}`;
      if (!pairs.has(key)) {
        pairs.set(key, { city: f.cityName, country: f.countryName ?? "", lat: f.lat, lng: f.lng });
      }
    }

    const resolved = new Map<string, string>(); // pair key -> city id
    const toInsert: any[] = [];
    for (const [key, p] of pairs) {
      const nCity = norm(p.city);
      const nCountry = norm(p.country);
      const exact = cities.find(
        (c: any) =>
          (norm(c.city_name) === nCity ||
            (Array.isArray(c.aliases) && c.aliases.some((a: string) => norm(a) === nCity))) &&
          (!nCountry || norm(c.country_name ?? "") === nCountry)
      );
      if (exact) {
        resolved.set(key, exact.id);
        continue;
      }
      let nearest: any = null;
      let nearestKm = Infinity;
      if (p.lat != null && p.lng != null) {
        for (const c of cities) {
          if (c.lat == null || c.lng == null) continue;
          const d = distanceKm(p.lat, p.lng, c.lat, c.lng);
          if (d < nearestKm) {
            nearestKm = d;
            nearest = c;
          }
        }
      }
      if (nearest && nearestKm <= 50) {
        resolved.set(key, nearest.id);
        continue;
      }
      // Standing rule: never create a duplicate city (same name within 25 km).
      const { data: dupId } = await supabase.rpc("city_dup_id", {
        p_name: p.city,
        p_lat: p.lat,
        p_lng: p.lng,
      });
      if (dupId) {
        resolved.set(key, dupId);
        continue;
      }
      toInsert.push({
        city_name: p.city,
        country_name: p.country || null,
        formatted_name: p.country ? `${p.city}, ${p.country}` : p.city,
        lat: p.lat,
        lng: p.lng,
        first_seen_source: source.name,
        timezone: p.lat != null && p.lng != null ? tzLookup(p.lat, p.lng) ?? null : null,
      });
    }

    if (toInsert.length > 0) {
      const { data: inserted } = await supabase
        .from("cities")
        .insert(toInsert)
        .select("id, city_name, country_name");
      for (const c of inserted ?? []) {
        resolved.set(`${norm(c.city_name)}|${norm(c.country_name ?? "")}`, c.id);
        result.cities_created++;
      }
    }

    // Bulk upsert events in chunks (external_url is the identity).
    const rows = festivals
      .map((f) => {
        const cityId = f.cityName
          ? resolved.get(`${norm(f.cityName)}|${norm(f.countryName ?? "")}`)
          : undefined;
        if (!cityId) return null;
        return {
          name: f.name,
          description: f.description,
          start_time: f.start,
          end_time: f.end,
          external_url: f.url,
          source: "ingest",
          city_id: cityId,
          event_type_id: festivalTypeId,
          price_min: f.price,
          price_max: f.price,
          currency: f.currency ?? "EUR",
          _f: f, // carried for style/image rows, stripped before upsert
        };
      })
      .filter(Boolean) as any[];

    // Cross-source dedupe: same city + same UTC day + matching normalized
    // name means another source (or this feed itself) already listed the
    // event; the first listing wins.
    const idx = new EventDedupeIndex();
    const rowCityIds = [...new Set(rows.map((r: any) => r.city_id))] as string[];
    const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
    for (let i = 0; i < rowCityIds.length; i += 50) {
      const { data: existing } = await supabase
        .from("events")
        .select("name, start_time, city_id")
        .in("city_id", rowCityIds.slice(i, i + 50))
        .gte("start_time", cutoff)
        .limit(5000);
      for (const ev of existing ?? []) idx.add(ev.city_id, ev.start_time, ev.name);
    }
    const keptRows: any[] = [];
    for (const r of rows) {
      if (idx.has(r.city_id, r.start_time, r.name)) {
        result.deduped = (result.deduped ?? 0) + 1;
        continue;
      }
      idx.add(r.city_id, r.start_time, r.name);
      keptRows.push(r);
    }

    for (let i = 0; i < keptRows.length; i += 100) {
      if (Date.now() > deadlineMs) break;
      const chunk = keptRows.slice(i, i + 100);
      const { data: upserted, error } = await supabase
        .from("events")
        .upsert(
          chunk.map(({ _f, ...r }: any) => r),
          { onConflict: "external_url" }
        )
        .select("id, external_url");
      if (error || !upserted) {
        result.failed = (result.failed ?? 0) + chunk.length;
        continue;
      }
      result.upserted += upserted.length;

      const idByUrl = new Map<string, string>(upserted.map((e: any) => [e.external_url, e.id]));
      const eventIds = upserted.map((e: any) => e.id);

      const styleRows: any[] = [];
      const imageRows: any[] = [];
      for (const { _f, external_url } of chunk.map(({ _f, ...r }: any) => ({ _f, external_url: r.external_url }))) {
        const eventId = idByUrl.get(external_url);
        if (!eventId) continue;
        const seen = new Set<string>();
        for (const hint of (_f as RawFestival).styleHints) {
          const slug = SDI_STYLE_MAP[hint] ?? hint;
          if (seen.has(slug)) continue;
          seen.add(slug);
          const styleId = styleIds.get(slug);
          if (styleId) styleRows.push({ event_id: eventId, style_id: styleId });
        }
        if ((_f as RawFestival).image) {
          imageRows.push({ event_id: eventId, image_url: (_f as RawFestival).image });
        }
      }
      await supabase.from("event_styles").delete().in("event_id", eventIds);
      if (styleRows.length) await supabase.from("event_styles").insert(styleRows);
      await supabase.from("event_images").delete().in("event_id", eventIds);
      if (imageRows.length) await supabase.from("event_images").insert(imageRows);
    }
  }
  return results;
}
