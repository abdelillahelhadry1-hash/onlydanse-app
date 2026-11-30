import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { geoFromHeaders } from "@/lib/geo";

// Authenticated, best-effort preference capture. No IP or coordinates are saved.
export async function POST(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false },
  });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const clean = (v: unknown) => typeof v === "string" ? v.trim().replace(/[\u0000-\u001f]/g, "").slice(0, 160) : "";
  const searched = clean(body.city);
  const detected = clean(geoFromHeaders(req.headers).city);
  const updates: Record<string, string> = {};
  if (searched && searched.toLowerCase() !== "anywhere") updates.last_search_city = searched;
  if (detected) updates.detected_city = detected;
  if (!Object.keys(updates).length) return NextResponse.json({ ok: true });
  const { error } = await sb.from("profiles").update(updates).eq("user_id", user.id);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
