export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getEvents } from "@/lib/events";
import { logCitySearch } from "@/lib/logCitySearch";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  await logCitySearch(searchParams.get("city"));

  const date = searchParams.get("date");
  const events = await getEvents({
    query: searchParams.get("query"),
    city: searchParams.get("city"),
    city_id: searchParams.get("city_id"),
    style_id: searchParams.get("style_id"),
    event_type_id: searchParams.get("event_type_id"),
    type_slug: searchParams.get("type"),
    from: searchParams.get("from") ?? (date ? `${date}T00:00:00` : null),
    to: searchParams.get("to") ?? (date ? `${date}T23:59:59` : null),
    limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
  });

  return NextResponse.json(events);
}
