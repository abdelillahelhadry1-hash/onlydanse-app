import { supabaseRead } from "./supabaseRead";
import { supabaseAdmin } from "./supabaseAdmin";
import { findCity } from "./cities";

// Records city-only demand (no IP, no user id) through the server path.
// Best-effort: never throws.
export async function logCitySearch(cityName: string | null | undefined) {
  const name = cityName?.trim();
  if (!name) return;
  try {
    const city = await findCity(supabaseRead(), name.split(",")[0].trim());
    if (!city) return;
    const admin = supabaseAdmin();
    await admin.rpc("enqueue_city_demand", { p_city: city.id });
    await admin.from("city_searches").insert({ city_id: city.id });
  } catch {
    // logging must never break a search
  }
}
