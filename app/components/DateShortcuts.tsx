"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";

// Three visible date shortcuts on the results page. They keep city, style, type
// and search words, and replace only the dates.
export default function DateShortcuts() {
  const { t } = useLang();
  const sp = useSearchParams();
  const hrefFor = (w: "tonight" | "weekend" | "week") => {
    const p = new URLSearchParams();
    for (const k of ["city", "style_id", "event_type_id", "query", "free"]) { const v = sp.get(k); if (v) p.set(k, v); }
    const now = new Date();
    let from = now, to = new Date(now);
    if (w === "tonight") {
      to.setDate(now.getDate() + 1); to.setHours(4, 0, 0, 0);
    } else if (w === "weekend") {
      const dow = now.getDay();
      if (dow >= 1 && dow <= 4) { from = new Date(now); from.setDate(now.getDate() + (5 - dow)); from.setHours(0, 0, 0, 0); }
      to.setDate(now.getDate() + ((7 - dow) % 7)); to.setHours(23, 59, 59, 999);
    } else {
      to.setDate(now.getDate() + 7); to.setHours(23, 59, 59, 999);
    }
    p.set("from", from.toISOString()); p.set("to", to.toISOString()); p.set("w", w);
    return `/events?${p.toString()}`;
  };
  const freeOn = sp.get("free") === "1";
  const freeHref = () => {
    const p = new URLSearchParams(sp.toString());
    if (freeOn) p.delete("free"); else p.set("free", "1");
    return `/events?${p.toString()}`;
  };
  const cp = new URLSearchParams();
  for (const k of ["city", "style_id", "event_type_id", "free"]) { const v = sp.get(k); if (v) cp.set(k, v); }
  const calHref = `webcal://onlydanse.com/api/calendar?${cp.toString()}`;
  const cur = sp.get("w") ?? (sp.get("from") && !sp.get("date") ? "week" : "");
  const items: [("tonight" | "weekend" | "week"), string][] = [["tonight", t("ev_sc_tonight")], ["weekend", t("ev_sc_weekend")], ["week", t("ev_sc_week")]];
  return (
    <div>
    <div className="mt-4 flex flex-wrap gap-2">
      {items.map(([w, label]) => (
        <Link key={w} href={hrefFor(w)} scroll={false} className={`rounded-full border px-4 py-1.5 text-sm ${cur === w ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>{label}</Link>
      ))}
      <Link href={freeHref()} scroll={false} aria-pressed={freeOn} className={`rounded-full border px-4 py-1.5 text-sm ${freeOn ? "border-emerald-400/60 bg-emerald-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>{t("bn_free")}</Link>
    </div>
    <a href={calHref} className="mt-2 inline-block text-xs text-zinc-400 underline decoration-white/20 underline-offset-2 hover:text-white">📅 {t("bn_cal")}</a>
    {freeOn && <p className="mt-2 text-xs text-zinc-500">{t("bn_free_note")}</p>}
    </div>
  );
}
