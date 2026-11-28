import { NextResponse } from "next/server";
import { supabaseRead } from "@/lib/supabaseRead";

// Styles + event types from the database, so the UI never hardcodes them.
export const revalidate = 300;

export async function GET() {
  const supabase = supabaseRead();

  const [{ data: styles }, { data: eventTypes }] = await Promise.all([
    supabase.from("styles").select("id, name, slug").order("name"),
    supabase.from("event_types").select("id, name, slug").order("name"),
  ]);

  return NextResponse.json({
    styles: styles ?? [],
    eventTypes: eventTypes ?? [],
  });
}
