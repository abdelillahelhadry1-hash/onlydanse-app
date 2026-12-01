import tzLookup from "tz-lookup";

// Shared city resolution: exact/prefix/fuzzy lookup against our cities table,
// plus on-demand creation of cities we do not list yet (via OpenStreetMap
// Nominatim), so a search for any world city can trigger a crawl.

export type CityRow = {
  id: string;
  city_name: string;
  country_name: string | null;
  state_code: string | null;
  formatted_name: string | null;
  lat: number | null;
  lng: number | null;
  timezone: string | null;
};

// One best match (exact > prefix > trigram similarity). Null on no match.
export async function findCity(supabase: any, query: string): Promise<CityRow | null> {
  const q = query.trim();
  if (!q) return null;
  try {
    const { data, error } = await supabase.rpc("find_city", { p_query: q, p_limit: 1 });
    if (error || !data || data.length === 0) return null;
    return data[0] as CityRow;
  } catch {
    return null;
  }
}

// Resolve a free-text city to a cities row, inserting one from OpenStreetMap
// Nominatim when we do not list it yet. This is what lets a search for a city
// outside our curated list (e.g. San Diego before it was crawled) actually
// work instead of silently returning nothing.
export async function resolveOrCreateCity(admin: any, query: string): Promise<CityRow | null> {
  const existing = await findCity(admin, query);
  if (existing) return existing;

  const q = query.trim().split(",")[0].trim();
  if (q.length < 2) return null;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        q
      )}&format=jsonv2&featuretype=city&addressdetails=1&limit=1&accept-language=en`,
      {
        headers: { "user-agent": "OnlyDanse/1.0 (https://onlydanse.com)" },
        signal: AbortSignal.timeout(5000),
      }
    );
    const [r] = (await res.json()) ?? [];
    const cityName =
      r?.address?.city ?? r?.address?.town ?? r?.address?.village ?? r?.address?.municipality ?? r?.name;
    const country = r?.address?.country;
    if (!cityName || !country) return null;

    const iso: string | undefined = r?.address?.["ISO3166-2-lvl4"];
    const stateCode = iso?.startsWith("US-") ? iso.slice(3) : null;

          // Standing rule: never create a duplicate city. Reuse an existing
      // same-name city within 25 km (covers country-name variants like
      // "USA" vs "United States" that text matching misses).
      const { data: dupId } = await admin.rpc("city_dup_id", {
        p_name: cityName,
        p_lat: r.lat ? Number(r.lat) : null,
        p_lng: r.lon ? Number(r.lon) : null,
      });
      if (dupId) {
        const { data: dup } = await admin
          .from("cities")
          .select("id, city_name, country_name, state_code, formatted_name, lat, lng, timezone")
          .eq("id", dupId)
          .single();
        if (dup) return dup as CityRow;
      }

const { data, error } = await admin
      .from("cities")
      .insert({
        city_name: cityName,
        country_name: country,
        formatted_name: `${cityName}, ${country}`,
        lat: r.lat ? Number(r.lat) : null,
        lng: r.lon ? Number(r.lon) : null,
        state_code: stateCode,
        first_seen_source: "search",
        timezone: r.lat && r.lon ? tzLookup(Number(r.lat), Number(r.lon)) ?? null : null,
      })
      .select("id, city_name, country_name, state_code, formatted_name, lat, lng, timezone")
      .single();

    if (error) {
      // Lost a race with another insert: fall back to a plain lookup.
      return await findCity(admin, cityName);
    }
    return data as CityRow;
  } catch {
    return null;
  }
}
