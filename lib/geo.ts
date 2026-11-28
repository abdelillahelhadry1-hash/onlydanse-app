// Reads the visitor's approximate location from Vercel's edge headers.
// These are set automatically on Vercel; locally they are absent and callers fall back.
export function geoFromHeaders(headers: Headers) {
  const cityRaw = headers.get("x-vercel-ip-city");
  let city: string | null = null;
  if (cityRaw) {
    try {
      city = decodeURIComponent(cityRaw);
    } catch {
      city = cityRaw;
    }
  }
  return {
    city,
    country: headers.get("x-vercel-ip-country"),
    lat: headers.get("x-vercel-ip-latitude"),
    lng: headers.get("x-vercel-ip-longitude"),
  };
}
