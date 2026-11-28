export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";

// City type-ahead. Answers from 1 character.
// 1. Our own cities table (fast, curated, has ids for filtering).
// 2. OpenStreetMap Nominatim for any world city we don't list yet.
// The Google fallback from the original template was removed: no key is
// configured and Nominatim covers the same need without one.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const input = (searchParams.get("input") ?? "").trim();

  if (!input) {
    return NextResponse.json({ predictions: [] });
  }

  const supabase = supabaseRead();
  const { data: dbCities } = await supabase
    .from("cities")
    .select("city_name, state_code, country_name, formatted_name, lat, lng")
    .ilike("formatted_name", `%${input}%`)
    .limit(6);

  let predictions = (dbCities ?? []).map((c) => ({
    description: c.formatted_name,
    city_name: c.city_name,
    country_name: c.country_name,
    lat: c.lat,
    lng: c.lng,
  }));

  if (predictions.length < 5) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          input
        )}&format=jsonv2&featuretype=city&addressdetails=1&limit=5`,
        {
          headers: { "user-agent": "OnlyDanse/1.0 (https://onlydanse.com)" },
          signal: AbortSignal.timeout(5000),
          next: { revalidate: 86400 },
        }
      );
      const nom = await res.json();
      const seen = new Set(predictions.map((p) => p.description.toLowerCase()));
      for (const r of nom ?? []) {
        const city =
          r.address?.city ?? r.address?.town ?? r.address?.village ?? r.name;
        const country = r.address?.country;
        if (!city || !country) continue;
        const description = `${city}, ${country}`;
        if (seen.has(description.toLowerCase())) continue;
        seen.add(description.toLowerCase());
        predictions.push({
          description,
          city_name: city,
          country_name: country,
          lat: r.lat ? Number(r.lat) : null,
          lng: r.lon ? Number(r.lon) : null,
        });
        if (predictions.length >= 6) break;
      }
    } catch {
      // Nominatim unreachable: DB results (if any) still returned
    }
  }

  return NextResponse.json({ predictions });
}
