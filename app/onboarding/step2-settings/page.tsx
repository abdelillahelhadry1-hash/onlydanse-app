"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from "../../../lib/languages";
import { useLang } from "@/app/components/LangProvider";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
);

export default function Step2Settings() {
  const router = useRouter();
  const { t, setLang } = useLang();

  // English is the default; the user picks another language here if wanted.
  const [language, setLanguage] = useState<string>(DEFAULT_LANGUAGE);

  const [timezone, setTimezone] = useState(
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC"
  );

  const [currency, setCurrency] = useState("EUR");

  async function saveSettings() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth");
      return;
    }

    await supabase
      .from("profiles")
      .update({
        language,
        timezone,
        currency,
      })
      .eq("user_id", user.id);

    router.push("/onboarding/step3-roles");
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">{t("ob_prefs")}</h1>

      <label className="block mb-4">
        {t("ob_language")}
        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            // The site UI follows this choice immediately.
            setLang(e.target.value as any);
          }}
          className="w-full p-3 border rounded mt-1 bg-transparent"
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} className="bg-[#14141F] text-white">
              {l.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block mb-4">
        {t("ob_timezone")}
        <input
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full p-3 border rounded mt-1 bg-transparent"
        />
      </label>

      <label className="block mb-4">
        {t("ob_currency")}
        <input
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full p-3 border rounded mt-1 bg-transparent"
        />
      </label>

      <button
        onClick={saveSettings}
        className="w-full p-3 bg-black text-white rounded mt-4"
      >
        {t("ob_continue")}
      </button>
    </div>
  );
}
