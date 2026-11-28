export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { extractEventsFromHtml, type ExtractedEvent } from "@/lib/ingest/extract";
import { detectStyleSlugs, detectTypeSlug, isDanceEvent } from "@/lib/ingest/taxonomy";

// Event ingestion pipeline.
// Fetches pages listed in the event_sources table, extracts schema.org Event
// data (JSON-LD), and upserts them into the events tables. Never touches
// Facebook or Instagram. Callers must know CRON_SECRET (Vercel cron sends it
// automatically as a Bearer token when the env var is set).

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // secure default: disabled until CRON_SECRET is configured
  const header = req.headers.get("authorization");
  if (header === `Bearer ${secret}`) return true;
  const { searchParams } = new URL(req.url);
  return searchParams.get("secret") === secret;
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; OnlyDanseBot/1.0; +https://onlydanse.com)",
        accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

// Directory pages often carry date-only start values ("2026-12-02"). The
// event's own page has the full datetime, so re-extract from it and merge.
async function enrichEvent(e: ExtractedEvent): Promise<ExtractedEvent> {
  if (!e.url) return e;
  const html = await fetchPage(e.url);
  if (!html) return e;
  const inner = extractEventsFromHtml(html, e.url);
  const match =
    inner.find((x) => x.name === e.name) ?? inner.find((x) => x.url === e.url) ?? inner[0];
  if (!match) return e;
  return {
    ...e,
    start: match.start ?? e.start,
    end: match.end ?? e.end,
    description: match.description ?? e.description,
    image: match.image ?? e.image,
    venueName: match.venueName ?? e.venueName,
    address: match.address ?? e.address,
    price: match.price ?? e.price,
    currency: match.currency ?? e.currency,
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function upsertEvent(
  supabase: ReturnType<typeof supabaseAdmin>,
  cityId: string,
  e: ReturnType<typeof extractEventsFromHtml>[number],
  sourceUrl: string,
  typeIds: Map<string, string>,
  styleIds: Map<string, string>
) {
  const externalUrl = e.url ?? `${sourceUrl}#${encodeURIComponent(e.name)}-${e.start}`;
  const typeSlug = detectTypeSlug(e.name, e.description);

  const { data: event, error } = await supabase
    .from("events")
    .upsert(
      {
        name: e.name,
        description: e.description,
        start_time: e.start,
        end_time: e.end,
        external_url: externalUrl,
        source: "ingest",
        city_id: cityId,
        event_type_id: typeIds.get(typeSlug) ?? null,
        price_min: e.price,
        price_max: e.price,
        currency: e.currency ?? "EUR",
      },
      { onConflict: "external_url" }
    )
    .select("id")
    .single();

  if (error || !event) return { ok: false, error: error?.message };

  // refresh images
  await supabase.from("event_images").delete().eq("event_id", event.id);
  if (e.image) {
    await supabase.from("event_images").insert({ event_id: event.id, image_url: e.image });
  }

  // refresh styles
  await supabase.from("event_styles").delete().eq("event_id", event.id);
  const slugs = detectStyleSlugs(e.name, e.description);
  for (const slug of slugs) {
    const styleId = styleIds.get(slug);
    if (styleId) {
      await supabase.from("event_styles").insert({ event_id: event.id, style_id: styleId });
    }
  }

  return { ok: true };
}

async function run(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized. Set CRON_SECRET and pass it as a Bearer token." },
      { status: 401 }
    );
  }

  const supabase = supabaseAdmin();
  const { searchParams } = new URL(req.url);
  const onlyUrl = searchParams.get("url");
  const cityName = searchParams.get("city");

  const [{ data: types }, { data: styles }] = await Promise.all([
    supabase.from("event_types").select("id, slug"),
    supabase.from("styles").select("id, slug"),
  ]);
  const typeIds = new Map((types ?? []).map((t: any) => [t.slug, t.id]));
  const styleIds = new Map((styles ?? []).map((s: any) => [s.slug, s.id]));

  // resolve sources to fetch
  let sources: { id: string; url: string; city_id: string }[] = [];
  if (onlyUrl) {
    let cityId: string | null = null;
    if (cityName) {
      const { data: c } = await supabase
        .from("cities")
        .select("id")
        .or(`city_name.ilike.${cityName},formatted_name.ilike.%${cityName}%`)
        .limit(1);
      cityId = c?.[0]?.id ?? null;
    }
    if (!cityId) {
      return NextResponse.json({ error: "Unknown city for ad-hoc source" }, { status: 400 });
    }
    sources = [{ id: "adhoc", url: onlyUrl, city_id: cityId }];
  } else {
    const { data } = await supabase
      .from("event_sources")
      .select("id, url, city_id")
      .eq("enabled", true)
      .limit(20);
    sources = data ?? [];
  }

  const results: any[] = [];
  for (const source of sources) {
    const html = await fetchPage(source.url);
    if (!html) {
      results.push({ url: source.url, fetched: false });
      continue;
    }

    const now = new Date();
    const extracted = extractEventsFromHtml(html, source.url).filter(
      (e) => new Date(e.end ?? e.start) >= now
    );

    let inserted = 0;
    let failed = 0;
    let skipped = 0;
    // Cap per source so a daily cron run fits the function duration limit;
    // remaining events are picked up by the next run.
    for (const raw of extracted.slice(0, 25)) {
      const e = await enrichEvent(raw);
      if (!isDanceEvent(e.name, e.description)) {
        skipped++;
        continue;
      }
      const r = await upsertEvent(supabase, source.city_id, e, source.url, typeIds, styleIds);
      if (r.ok) inserted++;
      else failed++;
      await sleep(250);
    }

    if (source.id !== "adhoc") {
      await supabase
        .from("event_sources")
        .update({ last_fetched_at: now.toISOString() })
        .eq("id", source.id);
    }

    results.push({ url: source.url, fetched: true, found: extracted.length, inserted, skipped_non_dance: skipped, failed });
  }

  return NextResponse.json({ ok: true, results });
}

export async function GET(req: Request) {
  return run(req);
}

export async function POST(req: Request) {
  return run(req);
}
