"use client";

import { useState } from "react";
import { useLang } from "./LangProvider";

const SITE = "https://onlydanse.com";

function snippet(url: string, variant: "light" | "dark", alt: string) {
  return `<a href="${url}" target="_blank" rel="noopener"><img src="${SITE}/badge/onlydanse-listed-${variant}.svg" alt="${alt}" width="200" height="56" /></a>`;
}

export default function BadgeBuilder({ initialUrl }: { initialUrl: string }) {
  const { t } = useLang();
  const [url, setUrl] = useState(initialUrl);
  const [copied, setCopied] = useState<string | null>(null);
  const valid = /^https:\/\/onlydanse\.com\/(studios|instructors)\/[A-Za-z0-9-]+\/?$/.test(url.trim());
  const clean = url.trim();
  const alt = t("bd_alt");

  const copy = async (variant: "light" | "dark") => {
    try {
      await navigator.clipboard.writeText(snippet(clean, variant, alt));
      setCopied(variant);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // clipboard blocked: the code is selectable in the box
    }
  };

  return (
    <div className="mt-6">
      <label className="block text-sm font-medium text-zinc-300" htmlFor="bd-url">{t("bd_url_label")}</label>
      <input
        id="bd-url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={t("bd_url_ph")}
        inputMode="url"
        autoCapitalize="off"
        autoCorrect="off"
        className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-fuchsia-400/60 focus:outline-none"
      />
      <p className="mt-2 text-xs text-zinc-500">{t("bd_find")}</p>
      {clean && !valid && <p className="mt-2 text-xs text-amber-300">{t("bd_invalid")}</p>}

      {(["light", "dark"] as const).map((v) => (
        <div key={v} className="mt-8">
          <p className="text-sm font-semibold text-white">{t(v === "light" ? "bd_for_light" : "bd_for_dark")}</p>
          <div className={`mt-3 inline-block rounded-xl p-4 ${v === "light" ? "bg-zinc-200" : "bg-zinc-900 border border-white/10"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/badge/onlydanse-listed-${v}.svg`} alt={alt} width={200} height={56} />
          </div>
          {valid && (
            <div className="mt-3">
              <textarea
                readOnly
                rows={3}
                value={snippet(clean, v, alt)}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-zinc-300"
              />
              <button type="button" onClick={() => copy(v)} className="mt-2 rounded-full bg-[#C62744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a01f38]">
                {copied === v ? t("bd_copied") : t("bd_copy")}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
