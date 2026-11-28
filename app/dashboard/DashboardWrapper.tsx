"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { setPreferredCurrency } from "@/app/components/EventPrice";

import DancerDashboard from "./dancer/DancerDashboard";
import InstructorDashboard from "./instructor/page";
import StudioDashboard from "./studio/page";
import OrganizerDashboard from "./organizer/page";

type Role = { role: string; is_primary: boolean };

type Props = {
  user: { email: string | null };
  profile: { name: string | null; city: string | null; currency: string | null };
  roles: Role[];
  upcoming: any[];
  recommended: any[];
};

const CURRENCIES = ["EUR", "USD", "GBP", "BRL", "CHF", "SEK", "DKK", "PLN", "AUD", "CAD", "JPY"];

export default function DashboardWrapper({ user, profile, roles, upcoming, recommended }: Props) {
  const router = useRouter();
  const [activeRole, setActiveRole] = useState<string>(
    roles.find((r) => r.is_primary)?.role ?? roles[0]?.role ?? "dancer"
  );

  async function handleLogout() {
    const supabase = supabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const firstName = profile.name?.trim().split(/\s+/)[0] ?? null;

  const [currency, setCurrency] = useState(profile.currency ?? "");

  // Keep the browser-side preference in sync with the profile so event
  // prices everywhere on the site follow the same choice.
  useEffect(() => {
    setPreferredCurrency(profile.currency ?? "");
  }, [profile.currency]);

  async function handleCurrencyChange(code: string) {
    setCurrency(code);
    setPreferredCurrency(code);
    const supabase = supabaseBrowserClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase
      .from("profiles")
      .update({ currency: code || null })
      .eq("user_id", data.user.id);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
            Your dashboard
          </p>
          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
            Hey{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            {profile.city
              ? `Your dance scene in ${profile.city}`
              : user.email ?? ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            Prices in
            <select
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 [&>option]:bg-[#14141F]"
              aria-label="Display currency"
            >
              <option value="">Original</option>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={handleLogout}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
          >
            Log out
          </button>
        </div>
      </div>

      {roles.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {roles.map(({ role }) => (
            <button
              key={role}
              onClick={() => setActiveRole(role)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                activeRole === role
                  ? "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-white"
                  : "border border-white/10 bg-white/5 text-zinc-400 hover:text-white"
              }`}
            >
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8">
        {activeRole === "dancer" && (
          <DancerDashboard upcoming={upcoming} recommended={recommended} city={profile.city} />
        )}
        {activeRole === "instructor" && <InstructorDashboard />}
        {activeRole === "studio" && <StudioDashboard />}
        {activeRole === "organizer" && <OrganizerDashboard />}
      </div>
    </div>
  );
}
