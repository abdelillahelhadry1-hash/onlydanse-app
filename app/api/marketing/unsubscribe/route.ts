import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Public unsubscribe endpoint (GDPR): adds the address to the suppression
// list. The mailing-list views exclude suppressed addresses, so the change
// is immediate. Works even when the person has no account (e.g. contacted
// before signup): suppression is by email address.
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 200);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const supabase = supabaseAdmin();
  const { error } = await supabase
    .from("email_suppressions")
    .upsert({ email, reason: "unsubscribe" }, { onConflict: "email" });

  if (error) {
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }

  // Also clear the opt-in flag if this address belongs to a member.
  const { data: userData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const match = userData?.users?.find(
    (u) => u.email && u.email.toLowerCase() === email
  );
  if (match) {
    await supabase
      .from("profiles")
      .update({ marketing_opt_in: false })
      .eq("user_id", match.id);
  }

  return NextResponse.json({ success: true });
}
