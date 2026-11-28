export const dynamic = "force-dynamic";

import { geoFromHeaders } from "@/lib/geo";
import { supabaseRead } from "@/lib/supabaseRead";

// Suggests the visitor's city for the search bar.
// 1. Vercel edge geo headers (accurate, free, no third-party call from the browser).
// 2. Fallback: ipapi.co server-side with the real client IP.
// Then matches the detected city against the cities table so search can use it directly.
export async function GET(req: Request) {
  let { city, country } = geoFromHeaders(req.headers);

  if (!city) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (ip) {
      try {
        const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
          signal: AbortSignal.timeout(4000),
        });
        const data = await res.json();
        if (data?.city) {
          city = data.city;
          country = country ?? data.country_name ?? null;
        }
      } catch {
        // ignore, handled below
      }
    }
  }

  if (!city) {
    return Response.json({ city: null, country: null, matched: null });
  }

  const supabase = supabaseRead();
  let { data: matched } = await supabase
    .from("cities")
    .select("*")
    .or(`city_name.ilike.${city},formatted_name.ilike.${city}`)
    .limit(1)
    .maybeSingle();
  if (!matched) {
    const { data: partial } = await supabase
      .from("cities")
      .select("*")
      .ilike("formatted_name", `%${city}%`)
      .limit(1)
      .maybeSingle();
    matched = partial;
  }

  return Response.json({
    city,
    country: country ?? null,
    matched: matched ?? null,
  });
}
