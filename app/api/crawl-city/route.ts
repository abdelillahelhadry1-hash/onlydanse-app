import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { resolveOrCreateCity } from "@/lib/cities";
import { kickWorker } from "@/lib/kickWorker";

// Demand endpoint. It never crawls and never sees an IP: it records city-only
// demand in a queue (deduplicated per city in 15 minute buckets). A scheduled
// worker does the crawling within a fixed budget.
export const dynamic = "force-dynamic";
export const maxDuration = 60; // the kick's waitUntil outlives the response

export async function POST(req: Request) {
  let body: { city?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const name = (body.city ?? "").trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: "city required" }, { status: 400 });

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    return NextResponse.json({ status: "unavailable" });
  }
  const city = await resolveOrCreateCity(admin, name);
  if (!city) return NextResponse.json({ status: "unknown_city" });

  const { data, error } = await admin.rpc("enqueue_city_demand", { p_city: city.id });
  if (error) return NextResponse.json({ error: "queue_error" }, { status: 500 });
  if (data === "queued") kickWorker(new URL(req.url).origin);
  return NextResponse.json({ status: data === "queued" || data === "running" ? data : "ready", city: city.city_name });
}
