export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";
import { supabaseServerClient } from "@/lib/supabaseServer";
import { DEFAULT_LANGUAGE, normalizeLanguage } from "@/lib/languages";

// Place names come back in the signed-in user's chosen language; English is
// the default for everyone else.
async function preferredLanguage(): Promise<string> {
  try {
    const sb = supabaseServerClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return DEFAULT_LANGUAGE;
    const { data: profile } = await sb
      .from("profiles")
      .select("language")
      .eq("user_id", user.id)
      .maybeSingle();
    return normalizeLanguage(profile?.language);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

// City type-ahead. Answers from 1 character.
// 1. Our own cities table via find_city: exact > prefix > trigram fuzzy
//    (typo tolerance) with multilingual aliases (e.g. Dubai's Arabic name).
// 2. OpenStreetMap Nominatim for any world city we don't list yet, always
//    asked for English names (accept-language=en).
// The Google fallback from the original template was removed: no key is
// configured and Nominatim covers the same need without one.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const input = (searchParams.get("input") ?? "").trim();

  if (!input) {
    return NextResponse.json({ predictions: [] });
  }

  const supabase = supabaseRead();
  // Loose similarity threshold here: a human picks from the suggestions, so
  // weak fuzzy matches are fine to offer. Resolution paths use the default.
  const { data: dbCities } = await supabase.rpc("find_city", {
    p_query: input,
    p_limit: 6,
    p_min_sim: 0.25,
  });

  let predictions = (dbCities ?? []).map((c: any) => ({
    description: c.formatted_name,
    city_name: c.city_name,
    country_name: c.country_name,
    lat: c.lat,
    lng: c.lng,
  }));

  if (predictions.length < 5) {
    try {
      const lang = await preferredLanguage();
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          input
        )}&format=jsonv2&featuretype=city&addressdetails=1&limit=5&accept-language=${lang}`,
        {
          headers: { "user-agent": "OnlyDanse/1.0 (https://onlydanse.com)" },
          signal: AbortSignal.timeout(5000),
          next: { revalidate: 86400 },
        }
      );
      const nom = await res.json();
      const seen = new Set(predictions.map((p: any) => p.description.toLowerCase()));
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
