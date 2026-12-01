import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeFetchText } from "@/lib/ssrf";
import { randomBytes } from "crypto";
import { decideClaim, verifyCodeClaim } from "@/lib/claimRules";

function newCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(8);
  let s = "";
  for (const n of b) s += chars[n % chars.length];
  return "OD-" + s;
}

export const dynamic = "force-dynamic";

// Claim a venue (studio) or organizer listing. Auto-approves only when the
// claimer's CONFIRMED, non-free email domain matches the listing's website,
// or matches the website they typed and that site names the listing.
// Everything else is saved as pending and changes nothing.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const type = body?.type;
  const id = String(body?.id ?? "");
  const verifyUrl = typeof body?.verifyUrl === "string" ? body.verifyUrl.slice(0, 300) : null;
  const typed = typeof body?.website === "string" ? body.website.slice(0, 300) : null;
  if ((type !== "venue" && type !== "organizer") || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const store = cookies();
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n: string) => store.get(n)?.value, set() {}, remove() {} },
  });
  const { data: u } = await sb.auth.getUser();
  const user = u?.user;
  if (!user || !user.email) return NextResponse.json({ error: "login" }, { status: 401 });

  const admin = supabaseAdmin();
  const table = type === "venue" ? "venues" : "organizers";
  const ownerCol = type === "venue" ? "owner_user_id" : "user_id";
  const { data: listing } = await admin.from(table).select(`id, name, website, ${ownerCol}`).eq("id", id).maybeSingle();
  if (!listing) return NextResponse.json({ error: "not found" }, { status: 404 });
  const l: any = listing;

  const { data: existing } = await admin
    .from("listing_claims").select("status, code").eq("user_id", user.id).eq("target_type", type).eq("target_id", id).maybeSingle();
  if (existing?.status === "approved" || l[ownerCol] === user.id) {
    return NextResponse.json({ status: "approved", reason: "already_yours" });
  }

  const fetchPage = async (url: string) => {
    try { return await safeFetchText(url, { "User-Agent": "OnlyDanseBot/1.0 (+https://onlydanse.com)" }); } catch { return null; }
  };
  let decision;
  if (verifyUrl && existing?.code) {
    decision = await verifyCodeClaim({ code: existing.code, url: verifyUrl, listingName: l.name ?? "", listingWebsite: l.website ?? null, fetchPage });
  } else {
    decision = await decideClaim({
      email: user.email,
      emailVerified: !!(user.email_confirmed_at || (user as any).confirmed_at),
      listingName: l.name ?? "",
      listingWebsite: l.website ?? null,
      typedWebsite: typed,
      fetchHome: fetchPage,
    });
  }
  if (decision.status === "approved" && l[ownerCol] && l[ownerCol] !== user.id) {
    decision = { status: "pending", reason: "owned_by_other" };
  }
  const code = existing?.code ?? newCode();

  const now = new Date().toISOString();
  const { error } = await admin.from("listing_claims").upsert(
    {
      user_id: user.id, target_type: type, target_id: id, email: user.email, website: typed,
      status: decision.status, reason: decision.reason, code, decided_at: decision.status === "approved" ? now : null,
    },
    { onConflict: "user_id,target_type,target_id" }
  );
  if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });

  if (decision.status === "approved") {
    const patch: Record<string, any> = { [ownerCol]: user.id };
    if (decision.website && !l.website) patch.website = decision.website;
    await admin.from(table).update(patch).eq("id", id).is(ownerCol, null);
  }
  return NextResponse.json({ status: decision.status, reason: decision.reason, code: decision.status === "pending" && decision.reason !== "owned_by_other" ? code : null });
}
