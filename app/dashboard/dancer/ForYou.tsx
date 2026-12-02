"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import EventCard from "@/app/components/EventCard";
import { useLang } from "@/app/components/LangProvider";

type Style = { id: string; name: string };

function weekdayOf(iso: string, tz: string | null | undefined): number {
  try {
    const d = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: tz || undefined }).format(new Date(iso));
    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(d);
  } catch {
    return (new Date(iso).getUTCDay() + 6) % 7;
  }
}

// "For you": upcoming events near the dancer's home city, matched to the
// styles and days they picked, with events from people they follow first.
export default function ForYou({ pool, city }: { pool: any[]; city: string | null }) {
  const { t, lang } = useLang();
  const [styles, setStyles] = useState<Style[]>([]);
  const [pickedStyles, setPickedStyles] = useState<string[]>([]);
  const [pickedDays, setPickedDays] = useState<number[]>([]);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [optIn, setOptIn] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setReady(true);
      const [{ data: st }, { data: pr }, { data: fo }, { data: prof }] = await Promise.all([
        sb.from("styles").select("id, name").order("name"),
        sb.from("dancer_prefs").select("style_ids, weekdays").eq("user_id", data.user.id).maybeSingle(),
        sb.from("follows").select("target_type, target_id"),
        sb.from("profiles").select("marketing_opt_in").eq("user_id", data.user.id).maybeSingle(),
      ]);
      setOptIn(!!(prof as any)?.marketing_opt_in);
      setStyles((st as Style[]) ?? []);
      setPickedStyles((pr as any)?.style_ids ?? []);
      setPickedDays((pr as any)?.weekdays ?? []);
      setFollowed(new Set(((fo as any[]) ?? []).map((f) => `${f.target_type}:${f.target_id}`)));
      setReady(true);
    });
  }, []);

  async function save() {
    setState("saving");
    const sb = supabaseBrowserClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return setState("error");
    // Same consent record as Edit profile; ticking it records when and where.
    const { data: cur } = await sb.from("profiles").select("marketing_opt_in").eq("user_id", data.user.id).maybeSingle();
    if (!!(cur as any)?.marketing_opt_in !== optIn) {
      const patch: any = { marketing_opt_in: optIn };
      if (optIn) { patch.marketing_consent_at = new Date().toISOString(); patch.marketing_consent_source = "for_you_preferences"; }
      else patch.marketing_consent_source = "for_you_preferences_withdrawn";
      const { error: pe } = await sb.from("profiles").update(patch).eq("user_id", data.user.id);
      if (pe) return setState("error");
      if (optIn) await fetch("/api/marketing/resubscribe", { method: "POST" });
    }
    const { error } = await sb.from("dancer_prefs").upsert({
      user_id: data.user.id, style_ids: pickedStyles, weekdays: pickedDays, updated_at: new Date().toISOString(),
    });
    setState(error ? "error" : "saved");
  }

  const dayNames = useMemo(() => {
    const f = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" });
    // 2024-01-01 is a Monday.
    return [0, 1, 2, 3, 4, 5, 6].map((i) => f.format(new Date(Date.UTC(2024, 0, 1 + i))));
  }, [lang]);

  const list = useMemo(() => {
    const scored = pool.map((e) => {
      const styleIds: string[] = (e.event_styles ?? []).map((s: any) => s.style_id);
      const fol = followed.has(`organizer:${e.organizer_id}`) || followed.has(`venue:${e.venue_id}`);
      const styleOk = pickedStyles.length === 0 || styleIds.some((s) => pickedStyles.includes(s));
      const dayOk = pickedDays.length === 0 || pickedDays.includes(weekdayOf(e.start_time, e.cities?.timezone));
      return { e, fol, ok: fol || (styleOk && dayOk) };
    });
    return scored
      .filter((x) => x.ok && !x.e.cancelled)
      .sort((a, b) => Number(b.fol) - Number(a.fol) || +new Date(a.e.start_time) - +new Date(b.e.start_time))
      .slice(0, 12);
  }, [pool, pickedStyles, pickedDays, followed]);

  if (!ready) return null;
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-fuchsia-400 bg-fuchsia-500/20 text-white" : "border-white/10 bg-white/5 text-zinc-300 hover:text-white"}`;
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
        <h3 className="font-semibold text-white">{t("fy_prefs")}</h3>
        <p className="mt-1 text-xs text-zinc-500">{t("fy_hint")}</p>
        <p className="mt-4 text-xs text-zinc-400">{t("fy_styles")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {styles.map((s) => (
            <button key={s.id} type="button" onClick={() => setPickedStyles(toggle(pickedStyles, s.id))} className={chip(pickedStyles.includes(s.id))}>{s.name}</button>
          ))}
        </div>
        <p className="mt-4 text-xs text-zinc-400">{t("fy_days")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {dayNames.map((d, i) => (
            <button key={i} type="button" onClick={() => setPickedDays(toggle(pickedDays, i))} className={chip(pickedDays.includes(i))}>{d}</button>
          ))}
        </div>
        <label className="mt-5 flex items-start gap-3 text-xs text-zinc-400">
          <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-fuchsia-500" />
          <span>{t("au_updates")}</span>
        </label>
        <button type="button" onClick={save} disabled={state === "saving"}
          className="mt-4 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {state === "saving" ? t("db_saving") : t("db_save")}
        </button>
        {state === "saved" && <span className="ml-3 text-sm text-emerald-400">{t("db_saved")}</span>}
        {state === "error" && <span className="ml-3 text-sm text-rose-400">{t("lc_err")}</span>}
      </div>

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-bold text-white">{t("fy_tab")}</h2>
          <p className="text-xs text-zinc-500">{city ? t("fy_near", { city }) : t("fy_nocity")}</p>
        </div>
        {list.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(({ e, fol }) => (
              <div key={e.id}>
                {fol && <p className="mb-1 text-xs text-fuchsia-400">{t("fy_follow")}</p>}
                <EventCard event={e} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
            <p className="text-sm text-zinc-400">{t("fy_empty")}</p>
            <Link href="/events" className="mt-4 inline-block rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm text-zinc-300 hover:text-white">{t("db_browse_all")}</Link>
          </div>
        )}
      </section>
    </div>
  );
}
