// Builds and validates crawl source URLs for a city.
//
// Source rules (project brief): public, structured event listings only;
// robots.txt respected; no Facebook/Instagram. In practice today that means
// Eventbrite's public city directories, which carry schema.org Event JSON-LD.
// New sources plug in here as candidate builders + validators.

import { extractEventsFromHtml } from "./extract";
import { fetchPage } from "./pipeline";

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function candidateUrls(city: { city_name: string; country_name: string | null }): string[] {
  const country = slugify(city.country_name ?? "");
  const citySlug = slugify(city.city_name);
  if (!country || !citySlug) return [];
  return [`https://www.eventbrite.com/d/${country}--${citySlug}/dance-events/`];
}

// Returns the city's enabled sources, creating them on first request.
// When a candidate URL actually yields events it is stored as enabled;
// when it yields none it is recorded as a failed attempt so we do not retry
// it for 7 days.
export async function ensureSourcesForCity(
  supabase: any,
  city: { id: string; city_name: string; country_name: string | null }
): Promise<{ id: string; url: string; city_id: string }[]> {
  const { data: existing } = await supabase
    .from("event_sources")
    .select("id, url, city_id, enabled, fail_count, last_attempted_at")
    .eq("city_id", city.id);

  const enabled = (existing ?? []).filter((s: any) => s.enabled);
  if (enabled.length > 0) return enabled;

  // Back off a city whose candidates recently failed (max one retry / 7 days).
  const any = (existing ?? [])[0];
  if (
    any?.last_attempted_at &&
    new Date(any.last_attempted_at) > new Date(Date.now() - 7 * 86400000) &&
    (any.fail_count ?? 0) >= 1
  ) {
    return [];
  }

  const found: { id: string; url: string; city_id: string }[] = [];
  for (const url of candidateUrls(city)) {
    const html = await fetchPage(url);
    const events = html ? extractEventsFromHtml(html, url) : [];
    const ok = events.length > 0;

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
  return found;
}

// Cities people have searched for in the last N days — the daily job keeps
// these refreshed.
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
    .select("id, city_name, country_name")
    .in("id", ids);
  return cities ?? [];
}
