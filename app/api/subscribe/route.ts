import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizeLanguage } from "@/lib/languages";
import { et, layout, sendEmail, emailsEnabled, SITE } from "@/lib/email";

// Public weekly-email signup (double opt-in). Stores a pending subscriber and
// sends ONE confirmation email. Nothing else is sent until the person clicks
// the link. Always answers "ok" so it cannot be used to find out who is on
// the list.
export const dynamic = "force-dynamic";

const ROLES = ["dancer", "instructor", "studio", "organizer", "fan"];
const DAILY_CAP = 100; // new confirmation emails per 24h, well inside the free tier

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "invalid" }, { status: 400 }); }
  const email = String(b?.email ?? "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "email" }, { status: 400 });
  const cityId = String(b?.city_id ?? "");
  const role = ROLES.includes(b?.role) ? b.role : "dancer";
  const lang = normalizeLanguage(b?.lang);
  const styleIds: string[] = Array.isArray(b?.style_ids) ? b.style_ids.filter((x: any) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 30) : [];
  const consentText = String(b?.consent_text ?? "").slice(0, 600);
  if (!consentText) return NextResponse.json({ error: "consent" }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: city } = await admin.from("cities").select("id, formatted_name").eq("id", cityId).maybeSingle();
  if (!city) return NextResponse.json({ error: "city" }, { status: 400 });

  const { data: existing } = await admin.from("email_subscribers").select("id, confirmed_at, confirm_sent_at").ilike("email", email).maybeSingle();
  if (existing?.confirmed_at) return NextResponse.json({ ok: true });
  if (existing?.confirm_sent_at && Date.now() - new Date(existing.confirm_sent_at).getTime() < 24 * 3600e3) return NextResponse.json({ ok: true });

  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { count } = await admin.from("email_subscribers").select("id", { count: "exact", head: true }).gte("confirm_sent_at", since);
  if ((count ?? 0) >= DAILY_CAP) return NextResponse.json({ error: "busy" }, { status: 429 });

  const token = randomBytes(24).toString("hex");
  const row = { email, city_id: city.id, style_ids: styleIds, role, language: lang, token, consent_text: consentText, consent_at: new Date().toISOString(), confirm_sent_at: new Date().toISOString() };
  const { error } = existing
    ? await admin.from("email_subscribers").update(row).eq("id", existing.id)
    : await admin.from("email_subscribers").insert(row);
  if (error) return NextResponse.json({ error: "save" }, { status: 500 });

  if (await emailsEnabled(admin)) {
    const url = `${SITE}/api/subscribe/confirm?token=${token}`;
    await sendEmail({
      to: email,
      subject: et(lang, "conf_sub"),
      html: layout({ lang, heading: et(lang, "conf_h"), intro: et(lang, "conf_b", { city: city.formatted_name }), cta: { url, label: et(lang, "conf_cta") }, email, marketing: false }),
      marketing: false,
    });
  }
  return NextResponse.json({ ok: true });
}
