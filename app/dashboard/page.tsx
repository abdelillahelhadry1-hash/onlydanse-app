export const dynamic = "force-dynamic";
export const revalidate = 0; // ⭐ REQUIRED to prevent caching

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/auth-helpers-nextjs";
import DashboardWrapper from "./DashboardWrapper";
import { getEvents } from "@/lib/events";

export default async function DashboardPage() {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: rolesData } = await supabase
    .from("user_roles")
    .select("role, is_primary")
    .eq("user_id", user.id);

  const roles = Array.isArray(rolesData)
    ? rolesData
        .filter((r) => r?.role)
        .map((r) => ({ role: r.role as string, is_primary: !!r.is_primary }))
    : [];

  if (!roles || roles.length === 0) {
    redirect("/onboarding/step3-roles");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, city, currency, country, language, marketing_opt_in")
    .eq("user_id", user.id)
    .maybeSingle();

  const city = profile?.city ?? null;

  const [upcoming, recommendedPool] = await Promise.all([
    city ? getEvents({ city, limit: 6 }) : Promise.resolve([]),
    getEvents({ limit: 18 }),
  ]);

  // Don't recommend what's already in the upcoming row.
  const upcomingIds = new Set(upcoming.map((e: any) => e.id));
  const recommended = recommendedPool
    .filter((e: any) => !upcomingIds.has(e.id))
    .slice(0, 6);

  return (
    <DashboardWrapper
      user={{ email: user.email ?? null }}
      profile={{
        name: profile?.name ?? null,
        city,
        currency: profile?.currency ?? null,
        country: profile?.country ?? null,
        language: profile?.language ?? null,
        marketing_opt_in: !!profile?.marketing_opt_in,
      }}
      roles={roles}
      upcoming={upcoming}
      recommended={recommended}
    />
  );
}
