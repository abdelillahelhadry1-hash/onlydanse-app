"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { setPreferredCurrency } from "@/app/components/EventPrice";
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  normalizeLanguage,
} from "@/lib/languages";

import { useLang } from "@/app/components/LangProvider";
import type { Lang } from "@/lib/i18n";
import DancerDashboard from "./dancer/DancerDashboard";
import InstructorDashboard from "./instructor/page";
import StudioDashboard from "./studio/page";
import OrganizerDashboard from "./organizer/OrganizerPanel";

type Role = { role: string; is_primary: boolean };

type Props = {
  user: { email: string | null };
  profile: {
    marketing_opt_in?: boolean;
    name: string | null;
    city: string | null;
    currency: string | null;
    country: string | null;
    language: string | null;
  };
  roles: Role[];
  upcoming: any[];
  recommended: any[];
};

const CURRENCIES = ["EUR", "USD", "GBP", "BRL", "CHF", "SEK", "DKK", "PLN", "AUD", "CAD", "JPY"];

export default function DashboardWrapper({ user, profile, roles, upcoming, recommended }: Props) {
  const { t, setLang } = useLang();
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

  const [editProfile, setEditProfile] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name ?? "");
  const [cityInput, setCityInput] = useState(profile.city ?? "");
  const [countryInput, setCountryInput] = useState(profile.country ?? "");
  const [languageInput, setLanguageInput] = useState(
    normalizeLanguage(profile.language)
  );
  const [optIn, setOptIn] = useState(!!profile.marketing_opt_in);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState(false);
  const [shownName, setShownName] = useState(profile.name ?? "");
  const [shownCity, setShownCity] = useState(profile.city ?? "");

  async function handleProfileSave() {
    setSavingProfile(true);
    setSavedProfile(false);
    const supabase = supabaseBrowserClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const next = {
        name: nameInput.trim() || null,
        city: cityInput.trim() || null,
        country: countryInput.trim() || null,
        language: normalizeLanguage(languageInput),
        marketing_opt_in: optIn,
        ...(optIn !== !!profile.marketing_opt_in
          ? optIn
            ? { marketing_consent_at: new Date().toISOString(), marketing_consent_source: "profile_settings" }
            : { marketing_consent_source: "profile_settings_withdrawn" }
          : {}),
      };
      const { error } = await supabase
        .from("profiles")
        .update(next)
        .eq("user_id", data.user.id);
      if (!error && optIn && !profile.marketing_opt_in) {
        await fetch("/api/marketing/resubscribe", { method: "POST" });
      }
      if (!error) {
        setShownName(next.name ?? "");
        setShownCity(next.city ?? "");
        setSavedProfile(true);
        setEditProfile(false);
        router.refresh();
      }
    }
    setSavingProfile(false);
  }

  const firstName = shownName?.trim().split(/\s+/)[0] ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
            {t("db_eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
            {t("db_hey")}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            {shownCity
              ? t("db_scene", { city: shownCity })
              : user.email ?? ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            {t("db_prices_in")}
            <select
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 [&>option]:bg-[#14141F]"
              aria-label="Display currency"
            >
              <option value="">{t("db_original")}</option>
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
            {t("db_logout")}
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-zinc-400">
              {t("db_profile")}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {shownName || t("db_no_name")}
              {shownCity ? ` · ${shownCity}` : ""}
              {profile.country ? `, ${profile.country}` : ""}
            </p>
          </div>
          {!editProfile && (
            <button
              onClick={() => setEditProfile(true)}
              className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
            >
              {t("db_edit_profile")}
            </button>
          )}
        </div>
        {editProfile && (
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleProfileSave();
            }}
          >
            <label className="block text-xs text-zinc-500">
              {t("db_display_name")}
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t("db_your_name")}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-fuchsia-400/50 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-zinc-500">
              {t("db_home_city")}
              <input
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Lisbon"
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-fuchsia-400/50 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-zinc-500">
              {t("db_country")}
              <input
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                placeholder="Portugal"
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-fuchsia-400/50 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-zinc-500">
              {t("db_language")}
              <select
                value={languageInput}
                onChange={(e) => {
                  setLanguageInput(e.target.value);
                  setLang(normalizeLanguage(e.target.value) as Lang);
                }}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 focus:border-fuchsia-400/50 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#14141F]">
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-start gap-3 text-xs text-zinc-400 sm:col-span-2">
              <input
                type="checkbox"
                checked={optIn}
                onChange={(e) => setOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-fuchsia-500"
              />
              <span>{t("au_updates")}</span>
            </label>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
              >
                {savingProfile ? t("db_saving") : t("db_save")}
              </button>
              <button
                type="button"
                onClick={() => setEditProfile(false)}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
              >
                {t("db_cancel")}
              </button>
              {savedProfile && (
                <span className="text-xs text-emerald-400">{t("db_saved")}</span>
              )}
            </div>
          </form>
        )}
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
              {t("db_role_" + role)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8">
        {activeRole === "dancer" && (
          <DancerDashboard upcoming={upcoming} recommended={recommended} city={profile.city} />
        )}
        {activeRole === "instructor" && (<div className="space-y-8"><InstructorDashboard /><OrganizerDashboard embedded /></div>)}
        {activeRole === "studio" && (<div className="space-y-8"><StudioDashboard /><OrganizerDashboard embedded /></div>)}
        {activeRole === "organizer" && <OrganizerDashboard />}
      </div>
    </div>
  );
}
