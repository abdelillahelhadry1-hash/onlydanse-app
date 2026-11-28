import { cookies } from "next/headers";
import { createServerClient } from "@supabase/auth-helpers-nextjs";

export function supabaseServerClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          try {
            cookieStore.set({
              name,
              value,
              ...options,
              path: "/",
              sameSite: "lax",
              secure: true,
            });
          } catch {
            // Server Components can't write cookies; the refreshed session
            // still works for this request, and middleware/route handlers
            // persist it. Swallowing is the documented pattern here.
          }
        },
        remove(name: string, options: any) {
          try {
            cookieStore.set({
              name,
              value: "",
              ...options,
              path: "/",
              sameSite: "lax",
              secure: true,
            });
          } catch {
            // See set() above.
          }
        },
      },
    }
  );
}
