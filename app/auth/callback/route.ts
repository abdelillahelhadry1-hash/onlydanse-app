import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/auth-helpers-nextjs";

export async function GET(request: Request) {
  const cookieStore = cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          cookieStore.set({
            name,
            value,
            ...options,
            path: "/",          
            sameSite: "lax",    
            secure: true,       
            domain: ".onlydanse.com",   // ⭐ REQUIRED
          });
        },
        remove(name: string, options: any) {
          cookieStore.set({
            name,
            value: "",
            ...options,
            path: "/",
            sameSite: "lax",
            secure: true,
            domain: ".onlydanse.com",   // ⭐ REQUIRED
          });
        },
      },
    }
  );

  // supabase-js 2.x expects the bare auth code (and, for its flow-state
  // storage, the sb_flow_id the client appends to the redirect), not the
  // full callback URL.
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const flowId = url.searchParams.get("sb_flow_id");
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );
    console.log(
      "[auth/callback] exchange",
      JSON.stringify({
        ok: !error && !!data?.session,
        err: error?.message ?? null,
        status: (error as any)?.status ?? null,
        hasFlowId: !!flowId,
      })
    );
  }

  return NextResponse.redirect(new URL("/dashboard", request.url));
}
