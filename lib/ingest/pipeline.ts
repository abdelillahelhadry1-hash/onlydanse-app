// Shared ingestion pipeline used by the daily cron (/api/ingest) and the
// rate-limited on-demand city crawl (/api/crawl-city).

import { extractEventsFromHtml, extractEventsFromIcs, type ExtractedEvent } from "./extract";
import { findDuplicateEvent, backfillEvent } from "./dedupe";
import { detectStyleSlugs, detectTypeSlug, isBlockedEvent, isDanceEvent } from "./taxonomy";
import { isBlockedListing } from "./blocklist";

// Sources whose listings are dance events by construction.
const DANCE_DIRECTORY_URL =
  /\/d\/[^/]+\/dance-events|allevents\.in\/[^/]+\/dance|sabaki\.dance|salsavida\.com/;
import { eventInCity } from "./locality";
import { makeEventCityResolver } from "./eventCity";
import { localWallToUtcIso, utcDayEndDate, utcMidnightDate } from "./localTime";
import { fetchTicketmasterEvents, isTicketmasterSource } from "./ticketmaster";
import { safeFetchText } from "@/lib/ssrf";

// Every server-side fetch goes through safeFetchText: public IPs only
// (checked per connection and per redirect hop), http/https on standard
// ports, 10s timeout, 5MB cap, at most 3 redirects.
export async function fetchPage(url: string): Promise<string | null> {
  try {
    return await safeFetchText(url, {
      "user-agent":
        "Mozilla/5.0 (compatible; OnlyDanseBot/1.0; +https://onlydanse.com)",
      accept: "text/html,application/xhtml+xml,text/calendar,text/plain;q=0.8,*/*;q=0.5",
    });
  } catch {
    return null; // includes SsrfBlock: a blocked target is a failed fetch here
  }
}

// Directory pages often carry date-only start values ("2026-12-02"). The
// event's own page has the full datetime, so re-extract from it and merge.
async function enrichEvent(e: ExtractedEvent): Promise<ExtractedEvent> {
  if (!e.url) return e;
  const html = await fetchPage(e.url);
  if (!html) return e;
  const inner = extractEventsFromHtml(html, e.url);
  const match =
    inner.find((x) => x.name === e.name) ?? inner.find((x) => x.url === e.url) ?? inner[0];
  if (!match) return e;
  return {
    ...e,
    start: match.start ?? e.start,
    end: match.end ?? e.end,
    description: match.description ?? e.description,
    image: match.image ?? e.image,
    venueName: match.venueName ?? e.venueName,
    address: match.address ?? e.address,
    organizerName: match.organizerName ?? e.organizerName,
    lat: match.lat ?? e.lat,
    lng: match.lng ?? e.lng,
    price: match.price ?? e.price,
    currency: match.currency ?? e.currency,
    online: match.online ?? e.online,
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function loadTaxonomy(supabase: any) {
  const [{ data: types }, { data: styles }] = await Promise.all([
    supabase.from("event_types").select("id, slug"),
    supabase.from("styles").select("id, slug"),
  ]);
  return {
    typeIds: new Map<string, string>((types ?? []).map((t: any) => [t.slug, t.id])),
    styleIds: new Map<string, string>((styles ?? []).map((s: any) => [s.slug, s.id])),
  };
}

// Links an extracted event to a real venue row (matched by name within the
// city) so venue pages and event pages can show where things happen.
async function resolveVenueId(
  supabase: any,
  cityId: string,
  e: ExtractedEvent
): Promise<string | null> {
  if (!e.venueName && !e.address) return null;
  const name = (e.venueName ?? e.address ?? "").trim().slice(0, 200);
  if (!name || name.length < 3) return null;
  if (await isBlockedListing(supabase, "venue", cityId, name)) return null;
  const { data: existing } = await supabase
    .from("venues")
    .select("id")
    .eq("city_id", cityId)
    .ilike("name", name)
    .limit(1);
  if (existing?.length) return existing[0].id;
  const { data: inserted, error } = await supabase
    .from("venues")
    .insert({
      name,
      address: e.address,
      city_id: cityId,
      lat: e.lat,
      lng: e.lng,
    })
    .select("id")
    .single();
  if (error || !inserted) return null;
  return inserted.id;
}

// Links to a real organizer row (matched by name) so organizer pages can
// list everyone actually running events.
function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "organizer";
}

async function resolveOrganizerId(
  supabase: any,
  organizerName: string | null
): Promise<string | null> {
  const name = organizerName?.trim().slice(0, 200) ?? "";
  if (!name || name.length < 2) return null;
  if (await isBlockedListing(supabase, "organizer", null, name)) return null;
  const { data: existing } = await supabase
    .from("organizers")
    .select("id")
    .ilike("name", name)
    .limit(1);
  if (existing?.length) return existing[0].id;
  // slug has a unique constraint risk across same-named organizers; suffix
  // with a short hash of the name to keep inserts idempotent.
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const { data: inserted, error } = await supabase
    .from("organizers")
    .insert({ name, slug: `${slugify(name)}-${hash.toString(36)}` })
    .select("id")
    .single();
  if (error || !inserted) return null;
  return inserted.id;
}

const cityTzCache = new Map<string, string | null>();

async function cityTimezone(supabase: any, cityId: string): Promise<string | null> {
  if (cityTzCache.has(cityId)) return cityTzCache.get(cityId) ?? null;
  const { data } = await supabase
    .from("cities")
    .select("timezone")
    .eq("id", cityId)
    .maybeSingle();
  const tz = (data?.timezone as string | null) ?? null;
  cityTzCache.set(cityId, tz);
  return tz;
}

// Date-only source data arrives as exactly-midnight-UTC instants. Those
// belong to the event city's local day: stored as UTC they render as the
// previous afternoon in US timezones.
async function localizeAllDay(
  supabase: any,
  cityId: string,
  e: ExtractedEvent
): Promise<ExtractedEvent> {
  const startDate = utcMidnightDate(e.start);
  if (!startDate) return e;
  const tz = await cityTimezone(supabase, cityId);
  if (!tz) return e;
  const start = localWallToUtcIso(startDate, "00:00:00", tz);
  if (!start) return e;
  let end = e.end;
  const endDate = utcDayEndDate(e.end);
  if (endDate) end = localWallToUtcIso(endDate, "23:59:59", tz) ?? end;
  return { ...e, start, end };
}

async function upsertEvent(
  supabase: any,
  resolveCityId: (e: ExtractedEvent) => Promise<string>,
  e: ExtractedEvent,
  sourceUrl: string,
  typeIds: Map<string, string>,
  styleIds: Map<string, string>
) {
  const externalUrl = e.url ?? `${sourceUrl}#${encodeURIComponent(e.name)}-${e.start}`;
  const typeSlug = detectTypeSlug(e.name, e.description);

  // A source covers a whole area; the event itself belongs to its own city
  // (see eventCity.ts). Metro search then groups it back under the hub city.
  // Online events (marked by the source) have no city and no venue.
  const online = !!e.online;
  const cityId: string | null = online ? null : await resolveCityId(e);
  if (cityId) e = await localizeAllDay(supabase, cityId, e);

  const [venueId, organizerId] = await Promise.all([
    cityId ? resolveVenueId(supabase, cityId, e) : Promise.resolve(null),
    resolveOrganizerId(supabase, e.organizerName),
  ]);

  // Cross-source dedupe: the same real-world event listed by another source
  // (same city, same UTC day, matching name) wins; backfill what it lacks.
  const twin = await findDuplicateEvent(supabase, cityId, e.name, e.start, externalUrl);
  if (twin) {
    await backfillEvent(supabase, twin.id, e);
    // Link venue/organizer on the stored row when it still lacks them.
    if (venueId) {
      await supabase.from("events").update({ venue_id: venueId }).eq("id", twin.id).is("venue_id", null);
    }
    if (organizerId) {
      await supabase.from("events").update({ organizer_id: organizerId }).eq("id", twin.id).is("organizer_id", null);
    }
    return { ok: true, deduped: true };
  }

  const { data: event, error } = await supabase
    .from("events")
    .upsert(
      {
        name: e.name,
        description: e.description,
        start_time: e.start,
        end_time: e.end,
        external_url: externalUrl,
        source: "ingest",
        city_id: cityId,
        is_online: online,
        event_type_id: typeIds.get(typeSlug) ?? null,
        price_min: e.price,
        price_max: e.price,
        currency: e.currency ?? "EUR",
        venue_id: venueId,
        organizer_id: organizerId,
      },
      { onConflict: "external_url" }
    )
    .select("id")
    .single();

  if (error || !event) return { ok: false, error: error?.message };

  await supabase.from("event_images").delete().eq("event_id", event.id);
  if (e.image) {
    await supabase.from("event_images").insert({ event_id: event.id, image_url: e.image });
  }

  await supabase.from("event_styles").delete().eq("event_id", event.id);
  const slugs = detectStyleSlugs(e.name, e.description);
  for (const slug of slugs) {
    const styleId = styleIds.get(slug);
    if (styleId) {
      await supabase.from("event_styles").insert({ event_id: event.id, style_id: styleId });
    }
  }

  return { ok: true };
}

export type IngestResult = {
  url: string;
  fetched: boolean;
  found?: number;
  inserted?: number;
  deduped?: number;
  skipped_non_dance?: number;
  skipped_out_of_area?: number;
  failed?: number;
};

// enrichCap bounds per-event page fetches so a run fits the function duration
// limit; remaining events are enriched by the next run.
export async function ingestSource(
  supabase: any,
  source: { url: string; city_id: string },
  typeIds: Map<string, string>,
  styleIds: Map<string, string>,
  enrichCap = 25
): Promise<IngestResult> {
  // Ticketmaster Discovery API: full datetimes and images included, so no
  // per-event enrichment fetch. The API already classified these as dance,
  // so only the blocklist applies (see isBlockedEvent).
  if (isTicketmasterSource(source.url)) {
    const { data: geo } = await supabase
      .from("cities")
      .select("city_name, lat, lng")
      .eq("id", source.city_id)
      .maybeSingle();
    const resolveCityId = makeEventCityResolver(supabase, {
      id: source.city_id,
      city_name: geo?.city_name ?? "",
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
    });
    const now = new Date();
    const extracted = (await fetchTicketmasterEvents(geo ?? {})).filter(
      (e) => new Date(e.end ?? e.start) >= now
    );
    if (extracted.length === 0) return { url: source.url, fetched: true, found: 0 };

    let inserted = 0;
    let deduped = 0;
    let failed = 0;
    let skipped = 0;
    for (const e of extracted.slice(0, enrichCap)) {
      if (isBlockedEvent(e.name, e.description)) {
        skipped++;
        continue;
      }
      const r = await upsertEvent(supabase, resolveCityId, e, source.url, typeIds, styleIds);
      if (r.deduped) deduped++;
      else if (r.ok) inserted++;
      else failed++;
    }
    return {
      url: source.url,
      fetched: true,
      found: extracted.length,
      inserted,
      deduped,
      skipped_non_dance: skipped,
      failed,
    };
  }

  const html = await fetchPage(source.url);
  if (!html) return { url: source.url, fetched: false };

  // Dance-only directories already classified these events as dance; the
  // keyword gate would drop real events titled in another language (e.g.
  // Chinese titles on a Taipei listing). Keep only the junk blocklist.
  const danceVouched = DANCE_DIRECTORY_URL.test(source.url);

  const now = new Date();
  const isIcs =
    /\.ics($|\?)/i.test(source.url) || html.trimStart().startsWith("BEGIN:VCALENDAR");
  const extracted = (isIcs
    ? extractEventsFromIcs(html, source.url)
    : extractEventsFromHtml(html, source.url)
  ).filter((e) => new Date(e.end ?? e.start) >= now);

  // Drop events a broadening directory lists for somewhere else (see
  // locality.ts); studio/organizer feeds pass through untouched.
  const { data: cityRow } = await supabase
    .from("cities")
    .select("city_name, lat, lng")
    .eq("id", source.city_id)
    .maybeSingle();
  const resolveCityId = makeEventCityResolver(supabase, {
    id: source.city_id,
    city_name: cityRow?.city_name ?? "",
    lat: cityRow?.lat ?? null,
    lng: cityRow?.lng ?? null,
  });
  const inArea = extracted.filter((e) =>
    eventInCity(e, cityRow ?? { city_name: "" }, source.url)
  );
  const outOfArea = extracted.length - inArea.length;
  extracted.length = 0;
  extracted.push(...inArea);

  let inserted = 0;
  let deduped = 0;
  let failed = 0;
  let skipped = 0;
  for (const raw of extracted.slice(0, enrichCap)) {
    // ICS events already carry full datetimes; only HTML directory entries
    // need the per-event page re-fetch.
    const e = isIcs ? raw : await enrichEvent(raw);
    if (danceVouched ? isBlockedEvent(e.name, e.description) : !isDanceEvent(e.name, e.description)) {
      skipped++;
      continue;
    }
    const r = await upsertEvent(supabase, resolveCityId, e, source.url, typeIds, styleIds);
    if (r.deduped) deduped++;
    else if (r.ok) inserted++;
    else failed++;
    await sleep(250);
  }

  return {
    url: source.url,
    fetched: true,
    found: extracted.length,
    inserted,
    deduped,
    skipped_non_dance: skipped,
    skipped_out_of_area: outOfArea || undefined,
    failed,
  };
}
