"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";

type Opt = { id: string; name: string };

const WHEN = ["any", "today", "tomorrow", "week", "weekend", "month"] as const;
type When = (typeof WHEN)[number];

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Same date rules as the homepage search.
function dateParams(w: When): [string, string][] {
  const now = new Date();
  if (w === "today" || w === "tomorrow") {
    const d = new Date();
    if (w === "tomorrow") d.setDate(d.getDate() + 1);
    return [["date", isoDay(d)]];
  }
  if (w === "weekend") {
    const dow = now.getDay();
    const start = new Date(now);
    if (dow >= 1 && dow <= 4) { start.setDate(now.getDate() + (5 - dow)); start.setHours(0, 0, 0, 0); }
    const end = new Date(now);
    end.setDate(now.getDate() + ((7 - dow) % 7));
    end.setHours(23, 59, 59, 999);
    return [["from", start.toISOString()], ["to", end.toISOString()]];
  }
  if (w === "week" || w === "month") {
    const end = new Date();
    end.setDate(end.getDate() + (w === "week" ? 7 : 30));
    end.setHours(23, 59, 59, 999);
    return [["from", now.toISOString()], ["to", end.toISOString()]];
  }
  return [];
}

export default function OnlineFilters({ styles, types }: { styles: Opt[]; types: Opt[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { t } = useLang();

  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    p.set("online", "1");
    mut(p);
    router.push(`/events?${p.toString()}`);
  };
  const setOrDel = (p: URLSearchParams, k: string, v: string) => (v ? p.set(k, v) : p.delete(k));

  const when = (sp.get("when") as When) || "any";
  const labels: Record<When, string> = {
    any: t("date_any"), today: t("date_today"), tomorrow: t("date_tomorrow"),
    week: t("date_this_week"), weekend: t("date_weekend"), month: t("date_30d"),
  };
  const sel =
    "w-full rounded-xl border border-white/15 bg-[#14141F] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-fuchsia-400/60 [&>option]:bg-[#14141F]";

  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <select aria-label={t("search_dance_style")} value={sp.get("style_id") ?? ""} onChange={(e) => push((p) => setOrDel(p, "style_id", e.target.value))} className={sel}>
        <option value="">{t("search_dance_style")}</option>
        {styles.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <select aria-label={t("search_event_type")} value={sp.get("event_type_id") ?? ""} onChange={(e) => push((p) => setOrDel(p, "event_type_id", e.target.value))} className={sel}>
        <option value="">{t("search_event_type")}</option>
        {types.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <select
        aria-label={t("date_choose")}
        value={when}
        onChange={(e) =>
          push((p) => {
            const w = e.target.value as When;
            for (const k of ["date", "from", "to", "when"]) p.delete(k);
            if (w !== "any") { p.set("when", w); for (const [k, v] of dateParams(w)) p.set(k, v); }
          })
        }
        className={sel}
      >
        {WHEN.map((w) => <option key={w} value={w}>{labels[w]}</option>)}
      </select>
    </div>
  );
}
