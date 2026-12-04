// Eventbrite and allevents.in city directory pages silently broaden to
// countrywide "nearby" results when a city has few listings. Without a
// locality check those far-away events get tagged to the searched city
// (Porto events under Guarda) and the platform candidate always looks
// healthy, so studio-website discovery would never run for that city.
//
// Only those two directories are gated: sabaki/socialmap are curated
// per-city dance sites, and studio/organizer sources are single-scene.

import type { ExtractedEvent } from "./extract";

export type CityRef = {
  city_name: string;
  aliases?: string[] | null;
  lat?: number | null;
  lng?: number | null;
};

const BROADENING_DIRECTORIES = ["eventbrite.com", "allevents.in"];
const DEFAULT_RADIUS_KM = 60;

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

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

function withinRadius(
  eLat: number,
  eLng: number,
  cLat: number,
  cLng: number,
  radiusKm: number
): boolean {
  return haversineKm(eLat, eLng, cLat, cLng) <= radiusKm;
}

export function isBroadeningDirectory(sourceUrl: string): boolean {
  return BROADENING_DIRECTORIES.some((h) => sourceUrl.includes(h));
}

export function eventInCity(
  e: Pick<ExtractedEvent, "lat" | "lng" | "venueName" | "address" | "name">,
  city: CityRef,
  sourceUrl: string,
  radiusKm = DEFAULT_RADIUS_KM
): boolean {
  // Online events have no place to be out of area.
  if ((e as any).online) return true;
  // Hard rule for every source type: an event with coordinates far from the
  // city's coordinates is never right (a Brazil calendar tagged Braganca,
  // PT).
  if (e.lat != null && e.lng != null && city.lat != null && city.lng != null) {
    return withinRadius(e.lat, e.lng, city.lat, city.lng, radiusKm);
  }
  if (!isBroadeningDirectory(sourceUrl)) return true;
  const text = norm(`${e.venueName ?? ""} ${e.address ?? ""} ${e.name}`);
  return text.includes(norm(city.city_name));
}

// Strict variant for discovery validation: a candidate page must PROVE it
// covers the city - matching coordinates, or the city name in the event's
// venue/address/name. "No location data" is not evidence.
export function eventProvesCity(
  e: Pick<ExtractedEvent, "lat" | "lng" | "venueName" | "address" | "name">,
  city: CityRef,
  radiusKm = DEFAULT_RADIUS_KM
): boolean {
  if (e.lat != null && e.lng != null && city.lat != null && city.lng != null) {
    return withinRadius(e.lat, e.lng, city.lat, city.lng, radiusKm);
  }
  if (!city.city_name) return false;
  const text = norm(`${e.venueName ?? ""} ${e.address ?? ""} ${e.name}`);
  // Any known name of the same city (native name, alias): still an exact,
  // accent-insensitive match.
  const names = [city.city_name, ...(city.aliases ?? [])]
    .map((n) => norm(n ?? "").trim())
    .filter((n) => n.length >= 3);
  return names.some((n) => text.includes(n));
}
