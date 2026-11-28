import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";

// Browser geolocation → closest city we list. Used by the "use my location"
// button in the search bar when the IP-based guess is wrong or missing.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { lat?: number; lng?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { lat, lng } = body;
  if (typeof lat !== "number" || typeof lng !== "number") {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const supabase = supabaseRead();
  const { data, error } = await supabase.rpc("nearest_city", { p_lat: lat, p_lng: lng });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const city = data?.[0];
  if (!city || city.distance_km > 150) {
    return NextResponse.json({ city: null });
  }
  return NextResponse.json({
    city: city.formatted_name ?? city.city_name,
    distance_km: Math.round(city.distance_km),
  });
}
