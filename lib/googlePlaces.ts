// Optional Google Places fallback for city search.
// Returns null when GOOGLE_MAPS_API_KEY is not configured, so callers degrade gracefully.
export async function getGooglePlace(input: string) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      input
    )}&types=(cities)&key=${apiKey}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();
    if (!data.predictions?.length) return null;

    const first = data.predictions[0];
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${first.place_id}&key=${apiKey}`;
    const detailsRes = await fetch(detailsUrl, { cache: "no-store" });
    const detailsData = await detailsRes.json();
    const components = detailsData?.result?.address_components;
    if (!components) return null;

    const city =
      components.find((c: any) => c.types.includes("locality"))?.long_name ||
      components.find((c: any) => c.types.includes("administrative_area_level_2"))?.long_name;
    const state = components.find((c: any) => c.types.includes("administrative_area_level_1"))?.short_name || null;
    const country = components.find((c: any) => c.types.includes("country"))?.long_name;
    if (!city || !country) return null;

    return {
      city,
      state,
      country,
      place_id: first.place_id,
      lat: detailsData.result.geometry?.location?.lat ?? null,
      lng: detailsData.result.geometry?.location?.lng ?? null,
    };
  } catch {
    return null;
  }
}
