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

export function isBroadeningDirectory(sourceUrl: string): boolean {
  return BROADENING_DIRECTORIES.some((h) => sourceUrl.includes(h));
}

export function eventInCity(
  e: Pick<ExtractedEvent, "lat" | "lng" | "venueName" | "address" | "name">,
  city: CityRef,
  sourceUrl: string,
  radiusKm = DEFAULT_RADIUS_KM
): boolean {
  if (!isBroadeningDirectory(sourceUrl)) return true;
  if (e.lat != null && e.lng != null && city.lat != null && city.lng != null) {
    return haversineKm(e.lat, e.lng, city.lat, city.lng) <= radiusKm;
  }
  const text = norm(`${e.venueName ?? ""} ${e.address ?? ""} ${e.name}`);
  return text.includes(norm(city.city_name));
}
