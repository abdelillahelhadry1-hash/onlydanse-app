// Builds and validates crawl source URLs for a city.
//
// Source rules (project brief): public, structured event listings only;
// robots.txt respected; no Facebook/Instagram. In practice today that means
// Eventbrite's public city directories, which carry schema.org Event JSON-LD,
// allevents.in city pages, and the official Ticketmaster Discovery API (when
// TICKETMASTER_API_KEY is configured). New sources plug in here as candidate
// builders + validators.

import { eventInCity } from "./locality";
import { extractEventsFromHtml } from "./extract";
import { fetchPage } from "./pipeline";
import {
  fetchTicketmasterEvents,
  isTicketmasterSource,
  ticketmasterConfigured,
  ticketmasterSourceUrl,
} from "./ticketmaster";

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// sabaki.dance city pages are keyed by the English city name, accents
// stripped, words capitalized and joined with dashes (San-Diego, Munchen).
// Robots-allowed and every event carries schema.org Event JSON-LD.
function sabakiSlug(cityName: string): string {
  return cityName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("-");
}

function candidateUrls(city: {
  city_name: string;
  country_name: string | null;
  state_code?: string | null;
}): string[] {
  const country = slugify(city.country_name ?? "");
  const citySlug = slugify(city.city_name);
  if (!country || !citySlug) return [];
  const urls: string[] = [];
  const sabaki = sabakiSlug(city.city_name);
  if (sabaki) urls.push(`https://sabaki.dance/events/${sabaki}`);
  // US Eventbrite directories are keyed by state, not country:
  // /d/usa--san-diego/ 301s to /d/ca--san-diego/. Go straight there.
  const state = city.state_code?.trim().toLowerCase();
  if (country === "united-states" && state) {
    urls.push(`https://www.eventbrite.com/d/${state}--${citySlug}/dance-events/`);
  }
  urls.push(`https://www.eventbrite.com/d/${country}--${citySlug}/dance-events/`);
  // allevents.in city pages carry schema.org Event JSON-LD and robots-allow
  // these listing URLs.
  urls.push(`https://allevents.in/${citySlug}/dance`);
  return urls;
}

// Returns the city's enabled sources, creating them on first request.
// When a candidate URL actually yields events it is stored as enabled;
// when it yields none it is recorded as a failed attempt so we do not retry
// it for 7 days.
async function ensureBaseSourcesForCity(
  supabase: any,
  city: { id: string; city_name: string; country_name: string | null; state_code?: string | null },
  opts: { force?: boolean } = {}
): Promise<{ id: string; url: string; city_id: string }[]> {
  const { data: existing } = await supabase
    .from("event_sources")
    .select("id, url, city_id, enabled, fail_count, last_attempted_at")
    .eq("city_id", city.id);

  const enabled = (existing ?? []).filter((s: any) => s.enabled);

  // Ticketmaster (official API) attaches even when the city already has HTML
  // sources, and never blocks them: a failed validation just records an
  // attempt like any other candidate.
  if (
    ticketmasterConfigured() &&
    !(existing ?? []).some((s: any) => isTicketmasterSource(s.url))
  ) {
    const tmUrl = ticketmasterSourceUrl(city.id);
    const { data: geo } = await supabase
      .from("cities")
      .select("lat, lng")
      .eq("id", city.id)
      .maybeSingle();
    const tmEvents = await fetchTicketmasterEvents(geo ?? {});
    const ok = tmEvents.length > 0;
    const any0 = (existing ?? [])[0];
    const { data: row, error } = await supabase
      .from("event_sources")
      .upsert(
        {
          url: tmUrl,
          city_id: city.id,
          enabled: ok,
          last_attempted_at: new Date().toISOString(),
          fail_count: ok ? 0 : (any0?.fail_count ?? 0) + 1,
        },
        { onConflict: "url" }
      )
      .select("id, url, city_id")
      .single();
    if (ok && row && !error) enabled.push(row);
  }

  // Enough healthy sources: done. Below the bar, keep looking - a city with
  // one thin directory deserves its local sites too (studio/organizer
  // schedules, city agendas). Discovery self-limits to one run / city / 30d.
  if (enabled.length >= 3) return enabled;

  if (enabled.length > 0) {
    const g = await supabase
      .from("cities")
      .select("lat, lng")
      .eq("id", city.id)
      .maybeSingle();
    const cityRef = { city_name: city.city_name, lat: g.data?.lat ?? null, lng: g.data?.lng ?? null };

    // Re-validate candidates that failed a while ago: one empty week or a
    // transient block must not shelve a working directory forever. Bounded
    // so a crawl stays within the function time budget.
    const stale = (existing ?? [])
      .filter(
        (s: any) =>
          !s.enabled &&
          !s.url.startsWith("discovery:") &&
          !isTicketmasterSource(s.url) &&
          (!s.last_attempted_at ||
            new Date(s.last_attempted_at) < new Date(Date.now() - 7 * 86400000))
      )
      .slice(0, 2);
    for (const s of stale as any[]) {
      const html = await fetchPage(s.url);
      const events = html ? extractEventsFromHtml(html, s.url) : [];
      const ok = events.some((e) => eventInCity(e, cityRef, s.url));
      const { data: row, error } = await supabase
        .from("event_sources")
        .upsert(
          {
            url: s.url,
            city_id: city.id,
            enabled: ok,
            last_attempted_at: new Date().toISOString(),
            fail_count: ok ? 0 : (s.fail_count ?? 0) + 1,
          },
          { onConflict: "url" }
        )
        .select("id, url, city_id")
        .single();
      if (ok && row && !error) enabled.push(row);
    }
    if (enabled.length >= 3) return enabled;

    const { discoverSourcesForCity } = await import("./discovery");
    const extra = await discoverSourcesForCity(supabase, {
      ...city,
      lat: g.data?.lat ?? null,
      lng: g.data?.lng ?? null,
    });
    return [...enabled, ...extra];
  }

  // Back off a city whose candidates recently failed (max one retry / 7
  // days). A user-triggered crawl (force) skips the backoff: a person is
  // waiting on the result right now.
  const any = (existing ?? [])[0];
  if (
    !opts.force &&
    any?.last_attempted_at &&
    new Date(any.last_attempted_at) > new Date(Date.now() - 7 * 86400000) &&
    (any.fail_count ?? 0) >= 1
  ) {
    return [];
  }

  // Locality gate needs coordinates; the two callers pass partial rows.
  let lat = (city as { lat?: number | null }).lat ?? null;
  let lng = (city as { lng?: number | null }).lng ?? null;
  if (lat == null || lng == null) {
    const { data: g } = await supabase
      .from("cities")
      .select("lat, lng")
      .eq("id", city.id)
      .maybeSingle();
    lat = g?.lat ?? null;
    lng = g?.lng ?? null;
  }
  const cityRef = { city_name: city.city_name, lat, lng };

  const found: { id: string; url: string; city_id: string }[] = [];
  for (const url of candidateUrls(city)) {
    const html = await fetchPage(url);
    // No page, no verdict: a timeout/block is transient, so record nothing
    // and let the next crawl probe again. Only a fetched page with no
    // in-city events earns the disabled row and its 7-day backoff.
    if (html == null) continue;
    const events = extractEventsFromHtml(html, url);
    // A broadening directory only counts when it lists at least one event
    // actually in this city; otherwise discovery gets its turn below.
    const ok = events.some((e) => eventInCity(e, cityRef, url));

    const { data: row, error } = await supabase
      .from("event_sources")
      .upsert(
        {
          url,
          city_id: city.id,
          enabled: ok,
          last_attempted_at: new Date().toISOString(),
          fail_count: ok ? 0 : (any?.fail_count ?? 0) + 1,
        },
        { onConflict: "url" }
      )
      .select("id, url, city_id")
      .single();

    if (ok && row && !error) found.push(row);
  }
  if (found.length > 0) return found;

  // No platform carries this city: find the local dance scene's own sites
  // (studio/organizer pages with schema.org markup or an iCal feed) via web
  // search. Inert without a search API key; one attempt per city per 30 days.
  const { discoverSourcesForCity } = await import("./discovery");
  return discoverSourcesForCity(supabase, { ...city, lat, lng });
}

// Cities people have searched for in the last N days — the daily job keeps
// these refreshed.
// Popular world dance cities (salsa / bachata / kizomba / tango scenes),
// ordered roughly by scene size. The daily crawl seeds a few of these per
// day so coverage grows even before anyone searches them.
export const POPULAR_DANCE_CITIES = [
  "London", "Paris", "Madrid", "Barcelona", "Berlin", "New York",
  "Los Angeles", "Miami", "Toronto", "Amsterdam", "Rome", "Milan",
  "Warsaw", "Prague", "Tokyo", "Seoul", "Sydney", "Melbourne",
  "São Paulo", "Rio de Janeiro", "Buenos Aires", "Mexico City", "Havana",
  "Cali", "Medellín", "Bogotá", "Singapore", "Hong Kong", "Bangkok",
  "Shanghai", "Munich", "Zurich", "Brussels", "Stockholm", "Copenhagen",
  "Dublin", "Vienna", "Budapest", "Athens", "Istanbul", "Dubai",
  "Cape Town", "Montreal", "Chicago", "San Francisco", "Porto", "Manchester",
];

// Up to `limit` popular dance cities that have no sources yet (never
// attempted), in list order. Skips anything already attempted - the weekly
// re-validation of disabled sources handles those.
export async function popularCitiesNeedingSources(supabase: any, limit = 2) {
  const [{ data: cities }, { data: sourced }] = await Promise.all([
    supabase.from("cities").select("id, city_name, country_name, state_code, aliases"),
    supabase.from("event_sources").select("city_id").not("city_id", "is", null),
  ]);
  const attempted = new Set((sourced ?? []).map((r: any) => r.city_id));
  const byName = new Map<string, any>();
  for (const c of cities ?? []) {
    byName.set(String(c.city_name).toLowerCase(), c);
    for (const a of (c.aliases as string[] | null) ?? []) {
      byName.set(String(a).toLowerCase(), c);
    }
  }
  const out: any[] = [];
  for (const name of POPULAR_DANCE_CITIES) {
    const city = byName.get(name.toLowerCase());
    if (!city || attempted.has(city.id)) continue;
    if (out.some((x) => x.id === city.id)) continue;
    out.push(city);
    if (out.length >= limit) break;
  }
  return out;
}

export async function citiesSearchedRecently(supabase: any, days = 7) {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data } = await supabase
    .from("city_searches")
    .select("city_id")
    .gte("created_at", since)
    .not("city_id", "is", null)
    .limit(500);
  const ids = [...new Set((data ?? []).map((r: any) => r.city_id))];
  if (ids.length === 0) return [];
  const { data: cities } = await supabase
    .from("cities")
    .select("id, city_name, country_name, state_code")
    .in("id", ids);
  return cities ?? [];
}


// Category listing pages per city (Eventbrite + allevents.in), validated like
// any other candidate: only kept when they list a real event in this city.
// Both sites' robots.txt allow these listing paths. Attempted at most once
// per 7 days per URL; a few per call so a crawl stays within its budget.
const CATEGORY_SLUGS = [
  { eb: "salsa-events", ae: "salsa" },
  { eb: "bachata-events", ae: "bachata" },
  { eb: "tango-events", ae: "tango" },
  { eb: "dance-festivals", ae: "festivals" },
];

function categoryUrls(city: {
  city_name: string;
  country_name: string | null;
  state_code?: string | null;
}): string[] {
  const country = slugify(city.country_name ?? "");
  const citySlug = slugify(city.city_name);
  if (!country || !citySlug) return [];
  const state = city.state_code?.trim().toLowerCase();
  const ebBase =
    country === "united-states" && state
      ? `https://www.eventbrite.com/d/${state}--${citySlug}`
      : `https://www.eventbrite.com/d/${country}--${citySlug}`;
  const urls: string[] = [];
  for (const c of CATEGORY_SLUGS) {
    urls.push(`${ebBase}/${c.eb}/`);
    urls.push(`https://allevents.in/${citySlug}/${c.ae}`);
  }
  return urls;
}

async function addCategorySources(
  supabase: any,
  city: { id: string; city_name: string; country_name: string | null; state_code?: string | null },
  current: { id: string; url: string; city_id: string }[]
): Promise<{ id: string; url: string; city_id: string }[]> {
  if (current.length === 0) return current;
  const { data: existing } = await supabase
    .from("event_sources")
    .select("id, url, city_id, enabled, last_attempted_at")
    .eq("city_id", city.id);
  const byUrl = new Map<string, any>((existing ?? []).map((r: any) => [r.url, r]));
  const weekAgo = Date.now() - 7 * 86400000;
  const todo = categoryUrls(city).filter((u) => {
    const r = byUrl.get(u);
    return !r || (!r.enabled && (!r.last_attempted_at || new Date(r.last_attempted_at).getTime() < weekAgo));
  });
  if (todo.length === 0) return current;
  const { data: geo } = await supabase
    .from("cities")
    .select("lat, lng")
    .eq("id", city.id)
    .maybeSingle();
  const cityRef = { city_name: city.city_name, lat: geo?.lat ?? null, lng: geo?.lng ?? null };
  const have = new Set(current.map((c) => c.url));
  const out = [...current];
  const batch = todo.slice(0, 8);
  const results = await Promise.all(
    batch.map(async (url) => {
      const html = await fetchPage(url);
      // null page = transient failure, no verdict; skip the upsert so the
      // next crawl probes this candidate again instead of waiting a week.
      if (html == null) return { url, ok: null };
      const events = extractEventsFromHtml(html, url);
      return { url, ok: events.some((e) => eventInCity(e, cityRef, url)) };
    })
  );
  for (const r of results) {
    if (r.ok == null) continue;
    const { data: row, error } = await supabase
      .from("event_sources")
      .upsert(
        {
          url: r.url,
          city_id: city.id,
          enabled: r.ok,
          last_attempted_at: new Date().toISOString(),
          fail_count: r.ok ? 0 : 1,
        },
        { onConflict: "url" }
      )
      .select("id, url, city_id")
      .single();
    if (r.ok && row && !error && !have.has(row.url)) out.push(row);
  }
  return out;
}

export async function ensureSourcesForCity(
  supabase: any,
  city: { id: string; city_name: string; country_name: string | null; state_code?: string | null },
  opts: { force?: boolean } = {}
): Promise<{ id: string; url: string; city_id: string }[]> {
  const base = await ensureBaseSourcesForCity(supabase, city, opts);
  try {
    return await addCategorySources(supabase, city, base);
  } catch {
    return base;
  }
}
