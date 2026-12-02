import { supabaseRead } from "./supabaseRead";
import { supabaseAdmin } from "./supabaseAdmin";
import { findCity } from "./cities";
import { kickWorker } from "./kickWorker";

// Records city-only demand (no IP, no user id) through the server path.
// Best-effort: never throws.
export async function logCitySearch(cityName: string | null | undefined) {
  const name = cityName?.trim();
  if (!name) return;
  try {
    const city = await findCity(supabaseRead(), name.split(",")[0].trim());
    const admin = supabaseAdmin();
    if (!city) {
      const n = name.split(",")[0].trim();
      if (n.length >= 3 && n.length <= 60 && /^[\p{L}\p{M}\s.'-]+$/u.test(n)) await admin.rpc("log_unknown_city", { p_name: n });
      return;
    }
    const { data: status } = await admin.rpc("enqueue_city_demand", { p_city: city.id });
    if (status === "queued") kickWorker();
    await admin.from("city_searches").insert({ city_id: city.id });
  } catch {
    // logging must never break a search
  }
}
