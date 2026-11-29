import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { ensureSourcesForCity } from "@/lib/ingest/sources";
import { resolveOrCreateCity } from "@/lib/cities";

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

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    // Service key not configured yet in the deployment environment.
    return NextResponse.json({ status: "unavailable" });
  }

  // Resolve the city with fuzzy/alias matching; if we don't list it yet,
  // create it from OpenStreetMap so a search for any world city works.
  const city = await resolveOrCreateCity(admin, name);
  if (!city) return NextResponse.json({ status: "unknown_city" });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const { data: gate, error: gateError } = await admin.rpc("request_city_crawl", {
    p_city: city.id,
    p_ip: ip,
  });
  if (gateError) {
    return NextResponse.json({ error: gateError.message }, { status: 500 });
  }
  if (gate !== "ok") {
    return NextResponse.json({ status: gate }); // cooldown | rate_limited | busy
  }

  // Keep the city in the daily refresh rotation now that someone asked.
  try {
    await admin.from("city_searches").insert({ city_id: city.id });
  } catch {
    // logging must never break a crawl
  }

  const { typeIds, styleIds } = await loadTaxonomy(admin);
  const t0 = Date.now();
  const sources = await ensureSourcesForCity(admin, city, { force: true });
  if (sources.length === 0) {
    return NextResponse.json({ status: "no_source", city: city.city_name });
  }

  // Hobby functions die at 60s (maxDuration above): stop opening new
  // sources in time to answer. Whatever is left is refreshed by the daily
  // cron; the sources themselves are already registered.
  const deadline = t0 + 47000;
  const results = [];
  let inserted = 0;
  let deferred = 0;
  for (const source of sources) {
    if (Date.now() > deadline) {
      deferred += 1;
      continue;
    }
    const r = await ingestSource(admin, source, typeIds, styleIds, 8);
    results.push(r);
    inserted += r.inserted ?? 0;
  }

  return NextResponse.json({
    status: inserted > 0 ? "added" : "none_found",
    city: city.city_name,
    inserted,
    results,
    deferred: deferred || undefined,
  });
}
