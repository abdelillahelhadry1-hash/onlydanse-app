import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { isLang } from "@/lib/i18n";

// Persists the chosen UI language to the profile when logged in. The cookie
// (set client-side) is the primary store; this keeps the profile column in
// sync so a returning login can preselect the same language.
export async function POST(req: NextRequest) {
  let body: { lang?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!isLang(body.lang)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name) {
            return cookieStore.get(name)?.value;
          },
          set(name, value, options) {
            cookieStore.set({ name, value, ...options, path: "/", sameSite: "lax", secure: true });
          },
          remove(name, options) {
            cookieStore.set({ name, value: "", ...options, path: "/", sameSite: "lax", secure: true });
          },
        },
      }
    );
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ language: body.lang })
        .eq("user_id", user.id);
    }
  } catch {
    // best-effort persistence; the cookie still carries the choice
  }
  return NextResponse.json({ ok: true });
}
