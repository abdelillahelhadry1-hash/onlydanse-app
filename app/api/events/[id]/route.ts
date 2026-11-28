export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getEventById } from "@/lib/events";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const params = await Promise.resolve(context.params);
  const id = params?.id;

  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ error: "Invalid event ID" }, { status: 400 });
  }

  const event = await getEventById(id);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  return NextResponse.json(event);
}
