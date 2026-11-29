export const dynamic = "force-dynamic";

import { geoFromHeaders } from "@/lib/geo";
import { supabaseRead } from "@/lib/supabaseRead";

// Suggests the visitor's city for the search bar.
// 1. Vercel edge geo headers (accurate, free, no third-party call from the browser).
// 2. Fallback: ipapi.co server-side with the real client IP.
// IP geolocation often lands on a neighboring municipality or ISP location
// (e.g. Matosinhos instead of Porto), so when we have coordinates we snap to
// the closest city we actually list within SNAP_KM; name matching is the
// fallback when coordinates are missing or nothing listed is nearby.
const SNAP_KM = 30;

type MatchedCity = {
  id: string;
  city_name: string;
  formatted_name: string | null;
  country_name?: string | null;
};

async function snapToListedCity(
  supabase: ReturnType<typeof supabaseRead>,
  lat: number,
  lng: number
): Promise<MatchedCity | null> {
  const { data } = await supabase.rpc("nearest_city", { p_lat: lat, p_lng: lng });
  const nearest = data?.[0];
  if (nearest && nearest.distance_km <= SNAP_KM) return nearest;
  return null;
}

export async function GET(req: Request) {
  const geo = geoFromHeaders(req.headers);
  let { city, country } = geo;
  let lat = geo.lat ? Number(geo.lat) : NaN;
  let lng = geo.lng ? Number(geo.lng) : NaN;

  if (!city) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (ip) {
      try {
        const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
          signal: AbortSignal.timeout(4000),
        });
        const data = await res.json();
        if (data?.city) {
          city = data.city;
          country = country ?? data.country_name ?? null;
          if (Number.isFinite(Number(data?.latitude))) lat = Number(data.latitude);
          if (Number.isFinite(Number(data?.longitude))) lng = Number(data.longitude);
        }
      } catch {
        // ignore, handled below
      }
    }
  }

  if (!city) {
    return Response.json({ city: null, country: null, matched: null });
  }

  const supabase = supabaseRead();

  // Prefer coordinates: snaps municipalities/suburbs to the listed major city.
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    const snapped = await snapToListedCity(supabase, lat, lng);
    if (snapped) {
      return Response.json({ city, country: country ?? null, matched: snapped });
    }
  }

  let { data: matched } = await supabase
    .from("cities")
    .select("*")
    .or(`city_name.ilike.${city},formatted_name.ilike.${city}`)
    .limit(1)
    .maybeSingle();
  if (!matched) {
    const { data: partial } = await supabase
      .from("cities")
      .select("*")
      .ilike("formatted_name", `%${city}%`)
      .limit(1)
      .maybeSingle();
    matched = partial;
  }

  return Response.json({
    city,
    country: country ?? null,
    matched: matched ?? null,
  });
}
