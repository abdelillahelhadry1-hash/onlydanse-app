// Studio-website discovery: when the known platforms have no events for a
// city, search the web for the city's own dance-scene sites (studios,
// organizers, local calendars) and register the ones that publish structured
// events (schema.org JSON-LD) or an iCal feed as regular sources. They then
// flow through the same validate / enable / back-off machinery as every
// other source and get refreshed by the daily crawl.
//
// Gated on TAVILY_API_KEY (Tavily free tier, 1,000 searches/month, no card).
// Without the key the whole step is inert, exactly like the Ticketmaster
// source.
//
// Only public pages are read, one or two per domain, robots.txt honored.

import { extractEventsFromHtml, extractEventsFromIcs } from "./extract";
import { eventProvesCity, type CityRef } from "./locality";
import { robotsAllow } from "./robots";
import { safeFetchText } from "@/lib/ssrf";

const TAVILY_ENDPOINT = "https://api.tavily.com/search";
const ATTEMPT_MARKER_PREFIX = "discovery:";
const RETRY_AFTER_MS = 30 * 86400000; // one discovery attempt per city per 30 days
const MAX_DOMAINS = 8;
const MAX_PAGES_PER_DOMAIN = 2;

export function tavilyConfigured(): boolean {
  return !!process.env.TAVILY_API_KEY;
}

const QUERY_STYLES = ["salsa", "bachata", "kizomba", "zouk", "swing", "tango"];

// Beyond style keywords: the city's own public listings - local agendas,
// tourism/city sites, venue and organizer schedules, dance-social pages.
const QUERY_PATTERNS = [
  "dance events agenda",
  "dance social events",
  "dance festival calendar",
  "dance studio schedule classes",
  "latin dance party events",
  "kizomba salsa bachata events",
];

// Free tier is 1,000 searches/month and each city is searched once per 30
// days, so cap one city at MAX_SEARCHES_PER_CITY (about 100 cities/month).
export const MAX_SEARCHES_PER_CITY = 10;

// Local-language phrasing by country. Local studios and agendas are rarely
// indexed under English words. {c} is the city name.
const LOCAL_QUERIES: Record<string, string[]> = {
  es: ["bailes latinos {c}", "clases de salsa bachata {c}", "agenda baile social {c}", "fiesta salsa bachata kizomba {c}", "festival de baile {c}", "academia de baile horario {c}"],
  pt: ["festas de dança latina {c}", "aulas de salsa bachata kizomba {c}", "agenda dança social {c}", "festival de dança {c}", "escola de dança horários {c}", "bailes {c} semba kizomba"],
  fr: ["soirées salsa bachata {c}", "cours de danse latine {c}", "agenda danse sociale {c}", "festival de danse {c}", "école de danse horaires {c}", "soirée kizomba {c}"],
  de: ["Salsa Bachata Party {c}", "Tanzkurse Salsa Bachata {c}", "Tanzveranstaltungen Kalender {c}", "Tanzfestival {c}", "Tanzschule Kursplan {c}", "Kizomba Party {c}"],
  it: ["serate salsa bachata {c}", "corsi di ballo latino {c}", "agenda balli sociali {c}", "festival di ballo {c}", "scuola di ballo orari {c}", "serata kizomba {c}"],
  nl: ["salsa bachata feest {c}", "danslessen salsa bachata {c}", "dansagenda {c}", "dansfestival {c}", "dansschool lesrooster {c}", "kizomba party {c}"],
};

const COUNTRY_LANG: Record<string, string> = {
  spain: "es", mexico: "es", argentina: "es", colombia: "es", chile: "es", peru: "es", uruguay: "es", venezuela: "es", ecuador: "es", bolivia: "es", "costa rica": "es", panama: "es", "dominican republic": "es", cuba: "es", "puerto rico": "es",
  portugal: "pt", brazil: "pt", angola: "pt", "cape verde": "pt", mozambique: "pt",
  france: "fr", belgium: "fr", luxembourg: "fr", senegal: "fr",
  germany: "de", austria: "de", switzerland: "de",
  italy: "it",
  netherlands: "nl",
};

export function buildQueries(cityName: string, countryName: string | null): string[] {
  const english = [
    ...QUERY_STYLES.map((s) => `${cityName} ${s} dance classes events`),
    ...QUERY_PATTERNS.map((p) => `${cityName} ${p}`),
  ];
  const lang = COUNTRY_LANG[(countryName ?? "").trim().toLowerCase()];
  const local = lang ? LOCAL_QUERIES[lang].map((q) => q.replace("{c}", cityName)) : [];
  if (local.length === 0) return english.slice(0, MAX_SEARCHES_PER_CITY);
  // Local language first (6), then the best English ones for the rest.
  const englishKeep = [english[0], english[1], english[2], english[QUERY_STYLES.length]].filter(Boolean);
  return [...local, ...englishKeep].slice(0, MAX_SEARCHES_PER_CITY);
}

// Platforms we already ingest first-party, sites that disallow automated
// reading, and noise domains that never carry a studio's own schedule.
const SKIP_DOMAINS = [
  "eventbrite.com",
  "allevents.in",
  "sabaki.dance",
  "socialmap.dance",
  "socialdance.info",
  "ticketmaster.com",
  "facebook.com",
  "instagram.com",
  "meetup.com",
  "ra.co",
  "10times.com",
  "shotgun.live",
  "latindancecalendar.com",
  "songkick.com",
  "bandsintown.com",
  "skiddle.com",
  "dice.fm",
  "feverup.com",
  "eventfrog.ch",
  "seatgeek.com",
  "posh.vip",
  "youtube.com",
  "vimeo.com",
  "tripadvisor.com",
  "tripadvisor.co.uk",
  "yelp.com",
  "reddit.com",
  "quora.com",
  "pinterest.com",
  "twitter.com",
  "x.com",
  "linkedin.com",
  "tiktok.com",
  "wikipedia.org",
  "google.com",
  "bing.com",
  "duckduckgo.com",
  "apple.com",
  "spotify.com",
  "onlydanse.com",
];

const FETCH_HEADERS = {
  "user-agent": "OnlyDanseBot/1.0 (+https://onlydanse.com)",
  accept: "text/html,application/xhtml+xml,text/calendar,text/plain;q=0.8,*/*;q=0.5",
};

function hostOf(url: string): string | null {
  try {
    return new URL(url).host.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function skipDomain(host: string): boolean {
  return SKIP_DOMAINS.some((d) => host === d || host.endsWith("." + d));
}

async function fetchText(url: string): Promise<string | null> {
  try {
    return await safeFetchText(url, FETCH_HEADERS);
  } catch {
    return null;
  }
}

async function tavilySearch(query: string): Promise<string[]> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) return [];
  try {
    const res = await fetch(TAVILY_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        query,
        max_results: 10,
        search_depth: "basic",
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const results = data?.results ?? [];
    return results.map((r: any) => r?.url).filter((u: any) => typeof u === "string");
  } catch {
    return [];
  }
}

function hasFutureEvent(events: { start: string; end: string | null }[]): boolean {
  const now = new Date();
  return events.some((e) => new Date(e.end ?? e.start) >= now);
}

// A page wins when it carries at least one future event in JSON-LD, or links
// to a valid iCal feed with at least one future event, AND at least one of
// those events provably belongs to the searched city (coordinates within
// range, or the city named in venue/address/title). Without the locality
// proof, national aggregators and same-name cities abroad (Braganca PT vs
// Braganca Paulista BR) get registered as city sources.
async function validatePage(
  pageUrl: string,
  robots: string | null,
  city: CityRef
): Promise<string | null> {
  let path = "/";
  try {
    path = new URL(pageUrl).pathname;
  } catch {
    return null;
  }
  if (!robotsAllow(robots, path)) return null;

  const html = await fetchText(pageUrl);
  if (!html) return null;

  const isIcs = /\.ics($|\?)/i.test(path) || html.trimStart().startsWith("BEGIN:VCALENDAR");
  if (isIcs) {
    const events = extractEventsFromIcs(html, pageUrl);
    return events.some((e) => hasFutureEvent([e]) && eventProvesCity(e, city)) ? pageUrl : null;
  }
  const htmlEvents = extractEventsFromHtml(html, pageUrl);
  if (htmlEvents.some((e) => hasFutureEvent([e]) && eventProvesCity(e, city))) return pageUrl;

  const icsHref = html.match(/href=["']([^"']+\.ics(?:\?[^"']*)?)["']/i)?.[1];
  if (icsHref) {
    let abs: string | null = null;
    try {
      abs = new URL(icsHref, pageUrl).toString();
    } catch {
      abs = null;
    }
    if (abs && robotsAllow(robots, new URL(abs).pathname)) {
      const ics = await fetchText(abs);
      const icsEvents = ics?.trimStart().startsWith("BEGIN:VCALENDAR")
        ? extractEventsFromIcs(ics, abs)
        : [];
      if (icsEvents.some((e) => hasFutureEvent([e]) && eventProvesCity(e, city))) {
        return abs;
      }
    }
  }
  return null;
}

// Runs after the platform candidates yielded nothing for a city. Registers
// winners as enabled sources and records a marker row so a city is not
// re-searched for 30 days.
export async function discoverSourcesForCity(
  supabase: any,
  city: { id: string; city_name: string; country_name: string | null; lat?: number | null; lng?: number | null }
): Promise<{ id: string; url: string; city_id: string }[]> {
  if (!tavilyConfigured()) return [];

  // The caller (crawl-city) is a 60s function: searches take ~8s, so cap
  // validation work and always write the attempt marker before time runs out.
  const deadline = Date.now() + 35000;

  const { data: cityRow } = await supabase
    .from("cities")
    .select("aliases")
    .eq("id", city.id)
    .maybeSingle();
  const cityRef = { ...city, aliases: (cityRow?.aliases as string[] | null) ?? [] };

  const markerUrl = `${ATTEMPT_MARKER_PREFIX}${city.id}`;
  const { data: marker } = await supabase
    .from("event_sources")
    .select("last_attempted_at")
    .eq("url", markerUrl)
    .maybeSingle();
  if (
    marker?.last_attempted_at &&
    new Date(marker.last_attempted_at) > new Date(Date.now() - RETRY_AFTER_MS)
  ) {
    return [];
  }

  const queries = buildQueries(city.city_name, city.country_name);
  const urls: string[] = [];
  for (const q of queries) {
    urls.push(...(await tavilySearch(q)));
    // Stay well under the free tier rate limit.
    await new Promise((r) => setTimeout(r, 700));
  }

  const byDomain = new Map<string, string[]>();
  for (const u of urls) {
    const h = hostOf(u);
    if (!h || skipDomain(h)) continue;
    const arr = byDomain.get(h);
    if (arr) {
      if (arr.length < MAX_PAGES_PER_DOMAIN && !arr.includes(u)) arr.push(u);
    } else if (byDomain.size < MAX_DOMAINS) {
      byDomain.set(h, [u]);
    }
  }

  const found: { id: string; url: string; city_id: string }[] = [];
  const nowIso = new Date().toISOString();
  for (const [host, pages] of byDomain) {
    if (Date.now() > deadline) break;
    const robots = await fetchText(`https://${host}/robots.txt`);
    let winner: string | null = null;
    for (const page of pages) {
      winner = await validatePage(page, robots, cityRef);
      if (winner) break;
    }
    if (!winner) continue;
    const { data: row, error } = await supabase
      .from("event_sources")
      .upsert(
        { url: winner, city_id: city.id, enabled: true, last_attempted_at: nowIso, fail_count: 0 },
        { onConflict: "url" }
      )
      .select("id, url, city_id")
      .single();
    if (row && !error) found.push(row);
  }

  await supabase.from("event_sources").upsert(
    { url: markerUrl, city_id: city.id, enabled: false, last_attempted_at: nowIso, fail_count: 0 },
    { onConflict: "url" }
  );
  return found;
}
