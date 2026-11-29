import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { ensureSourcesForCity, citiesSearchedRecently, popularCitiesNeedingSources } from "@/lib/ingest/sources";
import { ingestGlobalFestivals } from "@/lib/ingest/global";

// Daily crawl of enabled event sources, plus first-time sourcing for cities
// people have recently searched for. Called by Vercel Cron; protected with a
// shared secret once CRON_SECRET is set in the environment.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  const supabase = supabaseAdmin();
  const { typeIds, styleIds } = await loadTaxonomy(supabase);

  // Hobby-plan functions die at 60s, so work within a budget and rotate:
  // oldest-fetched sources first, and stop starting new work past the
  // budget. Tomorrow's run picks up where this one stopped.
  const started = Date.now();
  const BUDGET_MS = 45_000;
  let deferred = 0;

  const { data: sources, error: sourcesError } = await supabase
    .from("event_sources")
    .select("id, url, city_id")
    .eq("enabled", true)
    .order("last_fetched_at", { ascending: true, nullsFirst: true });

  if (sourcesError) {
    return NextResponse.json({ error: sourcesError.message }, { status: 500 });
  }

  const perSource = [];
  for (const source of sources ?? []) {
    if (Date.now() - started > BUDGET_MS) {
      deferred += 1;
      continue;
    }
    perSource.push(await ingestSource(supabase, source, typeIds, styleIds));
    await supabase
      .from("event_sources")
      .update({ last_fetched_at: new Date().toISOString() })
      .eq("id", source.id);
  }

  // Cities people searched recently but that have no enabled source yet:
  // try to build sources for them (validated before storing).
  const searched = await citiesSearchedRecently(supabase, 7);
  const covered = new Set((sources ?? []).map((s: any) => s.city_id));
  const newCities = [];
  for (const city of searched) {
    if (Date.now() - started > BUDGET_MS) {
      deferred += 1;
      break;
    }
    if (covered.has(city.id)) continue;
    const built = await ensureSourcesForCity(supabase, city);
    if (built.length === 0) continue;
    newCities.push(city.city_name);
    for (const source of built) {
      if (Date.now() - started > BUDGET_MS) {
        deferred += 1;
        break;
      }
      perSource.push(await ingestSource(supabase, source, typeIds, styleIds));
    }
  }

  // Proactive seeding: a couple of popular world dance cities per day, so
  // big scenes get covered even before the first search.
  const seeded: string[] = [];
  const toSeed = await popularCitiesNeedingSources(supabase, 2);
  for (const city of toSeed) {
    if (Date.now() - started > BUDGET_MS) {
      deferred += 1;
      break;
    }
    const built = await ensureSourcesForCity(supabase, city);
    if (built.length === 0) continue;
    seeded.push(city.city_name);
    for (const source of built) {
      if (Date.now() - started > BUDGET_MS) {
        deferred += 1;
        break;
      }
      perSource.push(await ingestSource(supabase, source, typeIds, styleIds));
    }
  }

  // Global festival feeds (socialmap.dance open data, socialdance.info):
  // worldwide, bulk-mapped to cities, no per-event page fetches.
  let globalResults: any[] = [];
  if (Date.now() - started <= BUDGET_MS) {
    globalResults = await ingestGlobalFestivals(
      supabase,
      typeIds,
      styleIds,
      started + BUDGET_MS
    );
  }

  return NextResponse.json({
    ok: true,
    sources: perSource.length,
    deferred,
    new_cities: newCities,
    seeded,
    results: perSource,
    global: globalResults,
  });
}
