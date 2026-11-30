import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizeLanguage } from "@/lib/languages";
import { et, esc, layout, sendEmail, emailsEnabled, SITE } from "@/lib/email";

// Admin approves or rejects a listing claim. The database function checks the
// caller is an admin; afterwards the claimant gets a decision email (a
// transactional message about their own claim, sent only when emails are on).
export async function POST(req: Request) {
  const { id, approve, note } = await req.json().catch(() => ({}));
  if (!id || typeof approve !== "boolean") return NextResponse.json({ error: "bad request" }, { status: 400 });
  const store = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n: string) => store.get(n)?.value, set() {}, remove() {} },
  });
  const { error } = await supabase.rpc("review_claim", { p_id: id, p_approve: approve, p_note: note ?? null });
  if (error) return NextResponse.json({ error: error.message }, { status: 403 });

  let emailed = false;
  try {
    const admin = supabaseAdmin();
    if (await emailsEnabled(admin)) {
      const { data: c } = await admin.from("event_claims").select("user_id, events(name)").eq("id", id).maybeSingle();
      if (c) {
        const { data: u } = await admin.auth.admin.getUserById((c as any).user_id);
        const { data: p } = await admin.from("profiles").select("language").eq("user_id", (c as any).user_id).maybeSingle();
        const email = u?.user?.email;
        if (email) {
          const lang = normalizeLanguage((p as any)?.language);
          const name = (c as any).events?.name ?? "";
          const html = layout({
            lang,
            heading: et(lang, approve ? "claim_ok_h" : "claim_no_h"),
            intro: et(lang, approve ? "claim_ok_b" : "claim_no_b", { name }),
            extra: !approve && note ? `${esc(et(lang, "reason"))}: ${esc(note)}` : undefined,
            cta: { url: `${SITE}/dashboard`, label: et(lang, "dash") },
            email,
            marketing: false,
          });
          const r = await sendEmail({ to: email, subject: et(lang, approve ? "claim_ok_sub" : "claim_no_sub", { name }), html, marketing: false });
          emailed = r.ok;
        }
      }
    }
  } catch {
    // The decision itself is saved; a failed email must not undo it.
  }
  return NextResponse.json({ ok: true, emailed });
}
