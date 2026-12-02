import { publishVenueNights } from "@/lib/venueNights";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { ensureSourcesForCity } from "@/lib/ingest/sources";
import { resolveOrCreateCity } from "@/lib/cities";
import { kickWorker } from "@/lib/kickWorker";

// Demand worker. Called hourly by a GitHub Actions schedule (free). Claims
// queued cities (most-requested first) under a lease, crawls their sources
// with a per-run time budget, and resumes from a per-job source cursor.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUDGET_MS = 45_000;
const CITY_BUDGET_MS = 25_000; // per-city cap: one city's discovery/sources must not starve the rest of the queue

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = supabaseAdmin();

  // One-shot: a [TEST] weekly digest to a single opted-in member. Set
  // app_settings 'email_test_to' = address; the next run sends it once and clears it.
  const { data: testRow } = await admin.from("app_settings").select("value").eq("key", "email_test_to").maybeSingle();
  if (testRow?.value) {
    await admin.from("app_settings").delete().eq("key", "email_test_to");
    try {
      const u = new URL("/api/cron/emails", req.url);
      u.searchParams.set("only", String(testRow.value));
      u.searchParams.set("digest", "1");
      u.searchParams.set("test", "1");
      await fetch(u, { headers: { authorization: `Bearer ${secret}` } });
    } catch {}
  }

  // Most-requested unknown places (3+ requests) become real cities and join the
  // crawl queue. Max 2 per run; Nominatim is free and we call it gently.
  try {
    const { data: wanted } = await admin.from("city_requests").select("name_key,name").is("promoted_at", null).gte("hits", 3).order("hits", { ascending: false }).limit(2);
    for (const w of wanted ?? []) {
      await admin.from("city_requests").update({ promoted_at: new Date().toISOString() }).eq("name_key", w.name_key);
      const c = await resolveOrCreateCity(admin, w.name);
      if (c) await admin.rpc("enqueue_city_demand", { p_city: c.id });
    }
  } catch {}

  const { typeIds, styleIds } = await loadTaxonomy(admin);
  const t0 = Date.now();
  const report: any[] = [];

  while (Date.now() - t0 < BUDGET_MS - 8000) {
    const { data: jobs, error } = await admin.rpc("claim_city_crawl");
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const job = Array.isArray(jobs) ? jobs[0] : jobs;
    if (!job) break;

    let done = true;
    let inserted = 0;
    let failure: string | null = null;
    try {
      const cityT0 = Date.now();
      const { data: city } = await admin.from("cities").select("*").eq("id", job.city_id).maybeSingle();
      const sources = city ? await ensureSourcesForCity(admin, city, { force: false }) : [];
      const list = [...sources].sort((a: any, b: any) => String(a.url).localeCompare(String(b.url)));
      let i = job.source_cursor ?? 0;
      for (; i < list.length; i++) {
        if (Date.now() - t0 > BUDGET_MS || Date.now() - cityT0 > CITY_BUDGET_MS) { done = false; break; }
        const r = await ingestSource(admin, list[i], typeIds, styleIds, 8);
        inserted += r.inserted ?? 0;
        await admin.from("event_sources").update({ last_fetched_at: new Date().toISOString(), last_success_at: new Date().toISOString(), last_result_count: r.found ?? 0 }).eq("url", list[i].url).eq("city_id", job.city_id);
      }
      if (!done) {
        await admin.from("city_crawl_jobs").update({ status: "queued", lease_until: null, source_cursor: i, next_run_at: new Date().toISOString() }).eq("city_id", job.city_id);
      }
    } catch (e: any) {
      failure = String(e?.message ?? e).slice(0, 300);
      done = false;
      const fails = (job.failures ?? 0) + 1;
      const backoff = Math.min(24, 2 ** fails);
      await admin.from("city_crawl_jobs").update({ status: "retry", lease_until: null, failures: fails, last_error: failure, next_run_at: new Date(Date.now() + backoff * 3600000).toISOString() }).eq("city_id", job.city_id);
    }
    if (done) {
      await admin.from("city_crawl_jobs").update({ status: "ready", lease_until: null, source_cursor: 0, failures: 0, last_error: null, last_success_at: new Date().toISOString() }).eq("city_id", job.city_id);
    }
    report.push({ city_id: job.city_id, inserted, done, failure });
    if (!done) break;
  }
  // If work is still due (an unfinished city or more queued cities), chain one
  // more run so a burst of fresh-city searches drains within minutes instead
  // of waiting for the hourly schedule. Failed jobs back off into the future,
  // so the chain always ends.
  try {
    const { data: more } = await admin
      .from("city_crawl_jobs")
      .select("city_id")
      .eq("status", "queued")
      .lte("next_run_at", new Date().toISOString())
      .limit(1);
    if (more && more.length > 0) kickWorker();
  } catch {
    // chaining is best effort; the hourly schedule is the fallback
  }
  // Backstop for studio weekly classes (they are also published the moment an
  // owner saves). Best effort: a failure here must not fail the crawl run.
  let nights: any = null;
  try {
    nights = await publishVenueNights(admin, null);
  } catch {
    // next hourly run retries
  }
  return NextResponse.json({ ran: report.length, report, nights, ms: Date.now() - t0 });
}
