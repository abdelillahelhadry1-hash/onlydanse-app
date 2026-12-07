import { cookies, headers } from "next/headers";
import { geoFromHeaders } from "./geo";
import { resolveCityId, resolveMetroCityIds } from "./events";
import { supabaseRead } from "./supabaseRead";

export const CITY_COOKIE = "od_city";

// The city every tab scopes to: the one in the URL, else the visitor's own
// saved choice (the same one the search box shows), else IP detection.
// "anywhere" means no city filter.
export function pickCity(urlCity: string | undefined | null): string | null {
  const raw = urlCity?.trim() ?? "";
  if (raw.toLowerCase() === "anywhere") return null;
  if (raw) return raw;
  let saved = "";
  try {
    saved = decodeURIComponent(cookies().get(CITY_COOKIE)?.value ?? "").trim();
  } catch {
    saved = "";
  }
  if (saved) return saved;
  return geoFromHeaders(headers()).city ?? null;
}

// Heading label: the metro's main city (the member with most events), so a
// suburb like "Senhora Da Hora" reads as "Porto". Falls back to the typed
// name when the city is unknown or has no clear main city.
export async function metroLabel(city: string): Promise<string> {
  const fallback = city.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  try {
    const id = await resolveCityId(city);
    if (!id) return fallback;
    const ids = await resolveMetroCityIds(id);
    if (ids.length <= 1) return fallback;
    const sb = supabaseRead();
    const { data: evs } = await sb
      .from("events")
      .select("city_id")
      .in("city_id", ids)
      .gte("start_time", new Date().toISOString())
      .limit(1000);
    const tally = new Map<string, number>();
    for (const e of evs ?? []) tally.set(e.city_id, (tally.get(e.city_id) ?? 0) + 1);
    let best: string | null = null;
    let n = 0;
    for (const [cid, c] of tally) if (c > n) { best = cid; n = c; }
    if (!best) return fallback;
    // The city the visitor asked for keeps its own name when it is a real part
    // of the metro (so "Porto" does not read "Vila Nova de Gaia").
    if ((tally.get(id) ?? 0) >= 0.3 * n) return fallback;
    const { data: row } = await sb.from("cities").select("city_name").eq("id", best).maybeSingle();
    return row?.city_name ?? fallback;
  } catch {
    return fallback;
  }
}
