// Per-event city attribution. A crawl source is registered under one city,
// but the events it lists can belong to neighbouring towns (an allevents.in
// "Porto" page listing a Gaia show). Stamping every event with the source's
// city put Guimarães workshops under Senhora da Hora. Resolve each event's
// own city instead:
//   1. event coordinates -> nearest known city within 30 km
//   2. the trailing parts of the venue address -> a known city name match
//      (accepted only when it is within 60 km of the source city, so a
//      same-named city abroad never wins)
//   3. fall back to the source city when neither proves anything

import { findCity } from "@/lib/cities";

export type SourceCityRef = {
  id: string;
  city_name: string;
  lat?: number | null;
  lng?: number | null;
};

const NEAREST_MAX_KM = 30;
const TEXT_MATCH_MAX_KM = 60;

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

// Postal codes that trail or precede the city name in an address
// ("4050-609 Porto", "75011 Paris", "Lisboa 1100-341").
function stripPostalCodes(s: string): string {
  return s
    .replace(/\b\d{4}-\d{3}\b/g, "")
    .replace(/\b\d{5}\b/g, "")
    .trim();
}

// One lookup cache per ingest run: directory pages repeat the same venues,
// so most events resolve without a new query.
export function makeEventCityResolver(supabase: any, sourceCity: SourceCityRef) {
  const cache = new Map<string, string>();

  async function nearestCityByCoords(lat: number, lng: number): Promise<string | null> {
    const d = NEAREST_MAX_KM / 111;
    const dLng = NEAREST_MAX_KM / (111 * Math.cos((lat * Math.PI) / 180) || 1e-6);
    const { data } = await supabase
      .from("cities")
      .select("id, lat, lng")
      .gte("lat", lat - d)
      .lte("lat", lat + d)
      .gte("lng", lng - dLng)
      .lte("lng", lng + dLng)
      .limit(50);
    let best: { id: string; km: number } | null = null;
    for (const c of data ?? []) {
      if (c.lat == null || c.lng == null) continue;
      const km = haversineKm(lat, lng, Number(c.lat), Number(c.lng));
      if (km <= NEAREST_MAX_KM && (!best || km < best.km)) best = { id: c.id, km };
    }
    return best?.id ?? null;
  }

  async function cityFromAddress(address: string): Promise<string | null> {
    const parts = address
      .split(",")
      .map((p) => stripPostalCodes(p))
      .filter((p) => p.length >= 2);
    for (const part of [...parts].reverse()) {
      const key = `txt:${part.toLowerCase()}`;
      if (cache.has(key)) {
        const hit = cache.get(key);
        if (hit) return hit;
        continue;
      }
      const city = await findCity(supabase, part);
      let accepted: string | null = null;
      if (city) {
        // Same-name cities abroad are the classic false positive; accept a
        // text match only near the source city (or when neither has coords
        // to disprove it).
        if (
          city.lat != null &&
          city.lng != null &&
          sourceCity.lat != null &&
          sourceCity.lng != null
        ) {
          const km = haversineKm(city.lat, city.lng, sourceCity.lat, sourceCity.lng);
          if (km <= TEXT_MATCH_MAX_KM) accepted = city.id;
        } else {
          accepted = city.id;
        }
      }
      cache.set(key, accepted ?? "");
      if (accepted) return accepted;
    }
    return null;
  }

  return async function resolveEventCityId(e: {
    lat?: number | null;
    lng?: number | null;
    address?: string | null;
  }): Promise<string> {
    if (e.lat != null && e.lng != null) {
      const lat = e.lat, lng = e.lng;
      const key = `geo:${lat.toFixed(3)},${lng.toFixed(3)}`;
      if (!cache.has(key)) cache.set(key, (await nearestCityByCoords(lat, lng)) ?? "");
      const hit = cache.get(key);
      if (hit) return hit;
    }
    if (e.address) {
      const hit = await cityFromAddress(e.address);
      if (hit) return hit;
    }
    return sourceCity.id;
  };
}
