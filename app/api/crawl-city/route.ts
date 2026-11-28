import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { ensureSourcesForCity } from "@/lib/ingest/sources";

// On-demand crawl for a city with few or no events. Rate limited in the
// database (per city + per IP) so anonymous traffic cannot turn this into a
// scraping farm.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { city?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const name = (body.city ?? "").trim();
  if (!name) return NextResponse.json({ error: "city required" }, { status: 400 });

  const supabase = supabaseRead();

  // Resolve the city: picked suggestions look like "Madrid, Spain", typed
  // input like "madrid". Try the full string and its first comma segment
  // against both the short and the formatted name.
  const candidates = [...new Set([name, name.split(",")[0].trim()])];
  let city = null;
  for (const c of candidates) {
    if (!c) continue;
    const { data } = await supabase
      .from("cities")
      .select("id, city_name, country_name")
      .or(`city_name.ilike.${c},formatted_name.ilike.${c}`)
      .limit(1)
      .maybeSingle();
    if (data) {
      city = data;
      break;
    }
    const { data: prefixed } = await supabase
      .from("cities")
      .select("id, city_name, country_name")
      .ilike("formatted_name", `${c},%`)
      .limit(1)
      .maybeSingle();
    if (prefixed) {
      city = prefixed;
      break;
    }
  }
  if (!city) return NextResponse.json({ status: "unknown_city" });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const { data: gate, error: gateError } = await supabase.rpc("request_city_crawl", {
    p_city: city.id,
    p_ip: ip,
  });
  if (gateError) {
    return NextResponse.json({ error: gateError.message }, { status: 500 });
  }
  if (gate !== "ok") {
    return NextResponse.json({ status: gate }); // cooldown | rate_limited | busy
  }

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    // Service key not configured yet in the deployment environment.
    return NextResponse.json({ status: "unavailable" });
  }

  const { typeIds, styleIds } = await loadTaxonomy(admin);
  const sources = await ensureSourcesForCity(admin, city);
  if (sources.length === 0) {
    return NextResponse.json({ status: "no_source", city: city.city_name });
  }

  const results = [];
  let inserted = 0;
  for (const source of sources) {
    const r = await ingestSource(admin, source, typeIds, styleIds, 8);
    results.push(r);
    inserted += r.inserted ?? 0;
  }

  return NextResponse.json({
    status: inserted > 0 ? "added" : "none_found",
    city: city.city_name,
    inserted,
    results,
  });
}
