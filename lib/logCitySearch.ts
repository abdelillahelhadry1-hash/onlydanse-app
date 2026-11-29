import { supabaseRead } from "./supabaseRead";
import { findCity } from "./cities";

// Records that someone searched for a city. The daily ingest job refreshes
// sources for recently searched cities, so this is what tells the crawler
// which cities people actually use. Best-effort: never throws.
export async function logCitySearch(cityName: string | null | undefined) {
  const name = cityName?.trim();
  if (!name) return;
  try {
    const supabase = supabaseRead();
    const city = await findCity(supabase, name.split(",")[0].trim());
    if (!city) return;
    await supabase.from("city_searches").insert({ city_id: city.id });
  } catch {
    // logging must never break a search
  }
}
