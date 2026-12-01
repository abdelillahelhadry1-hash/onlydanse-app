export const dynamic = "force-dynamic";

import { supabaseServerClient } from "@/lib/supabaseServer";
import { formatCity } from "@/lib/formatCity";
import tzLookup from "tz-lookup";

export async function POST(req: Request) {
  const supabase = supabaseServerClient();

  const body = await req.json();
  const { city, state, country, lat, lng, google_place_id } = body;

  if (!city || !country) {
    return Response.json(
      { error: "City and country are required" },
      { status: 400 }
    );
  }

  const formatted = formatCity(city, state, country);

  // Standing rule: never create a duplicate city.
  const { data: dupId } = await supabase.rpc("city_dup_id", {
    p_name: city,
    p_lat: lat || null,
    p_lng: lng || null,
  });
  if (dupId) {
    const { data: dup } = await supabase.from("cities").select().eq("id", dupId).single();
    if (dup) return Response.json(dup);
  }

  const { data, error } = await supabase
    .from("cities")
    .insert({
      city_name: city.toLowerCase(),
      state_code: state || null,
      country_name: country.toLowerCase(),
      formatted_name: formatted,
      google_place_id: google_place_id || null,
      lat: lat || null,
      lng: lng || null,
      timezone: lat && lng ? tzLookup(Number(lat), Number(lng)) ?? null : null,
    })
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
}
