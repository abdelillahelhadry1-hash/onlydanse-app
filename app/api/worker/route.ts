import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { loadTaxonomy, ingestSource } from "@/lib/ingest/pipeline";
import { ensureSourcesForCity } from "@/lib/ingest/sources";

// Demand worker. Called hourly by a GitHub Actions schedule (free). Claims
// queued cities (most-requested first) under a lease, crawls their sources
// with a per-run time budget, and resumes from a per-job source cursor.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUDGET_MS = 45_000;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = supabaseAdmin();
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
      const { data: city } = await admin.from("cities").select("*").eq("id", job.city_id).maybeSingle();
      const sources = city ? await ensureSourcesForCity(admin, city, { force: false }) : [];
      const list = [...sources].sort((a: any, b: any) => String(a.url).localeCompare(String(b.url)));
      let i = job.source_cursor ?? 0;
      for (; i < list.length; i++) {
        if (Date.now() - t0 > BUDGET_MS) { done = false; break; }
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
  return NextResponse.json({ ran: report.length, report, ms: Date.now() - t0 });
}
