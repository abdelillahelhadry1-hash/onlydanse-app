export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";

// While someone is typing, use the OnlyDanse index only. Public Nominatim
// is not an autocomplete service and must not receive the typed prefix.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const input = (searchParams.get("input") ?? "").trim();

  if (!input) {
    return NextResponse.json({ predictions: [] });
  }

  const supabase = supabaseRead();
  const { data: dbCities } = await supabase.rpc("find_city", {
    p_query: input,
    p_limit: 6,
    p_min_sim: 0.25,
  });

  const predictions = (dbCities ?? []).map((c: any) => ({
    description: c.formatted_name,
    city_name: c.city_name,
    country_name: c.country_name,
    lat: c.lat,
    lng: c.lng,
  }));

  return NextResponse.json({ predictions });
}
