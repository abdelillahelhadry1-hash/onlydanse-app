"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import CreateStudio from "@/app/components/CreateStudio";
import { useLang } from "@/app/components/LangProvider";

type V = { id: string; name: string; address: string | null; website: string | null; description: string | null };
type Stats = { followers: number; views_30d: number; upcoming: number };

const STYLES = ["salsa", "bachata", "kizomba", "zouk", "tango", "swing", "hip-hop", "ballroom", "flamenco", "samba", "forro", "contemporary", "ballet", "other"];
type Rule = { id: string; weekday: number; start_local: string; end_local: string | null; title: string; styles: string[]; is_online?: boolean };

function dayName(lang: string, d: number) {
  return new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + d)));
}

function Schedule({ venueId }: { venueId: string }) {
  const { t, lang } = useLang();
  const [rules, setRules] = useState<Rule[]>([]);
  const [day, setDay] = useState(1);
  const [from, setFrom] = useState("20:00");
  const [to, setTo] = useState("21:00");
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState("salsa");
  const [err, setErr] = useState(false);
  const [online, setOnline] = useState(false);
  const publish = () => fetch("/api/studio/publish-classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ venueId }) }).catch(() => {});
  const load = () =>
    supabaseBrowserClient().rpc("venue_weekly_schedule", { p_venue: venueId }).then(({ data }) => setRules((data as Rule[]) ?? []));
  useEffect(() => { load(); publish(); }, [venueId]);

  async function add() {
    setErr(false);
    const { error } = await supabaseBrowserClient().rpc("add_my_class", {
      p_venue: venueId, p_weekday: day, p_start: from, p_end: to || null, p_title: title, p_style: style, p_online: online,
    });
    if (error) return setErr(true);
    setTitle("");
    setOnline(false);
    await publish();
    load();
  }
  async function remove(id: string) {
    await supabaseBrowserClient().rpc("remove_my_class", { p_id: id });
    await publish();
    load();
  }
  const field = "rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white";
  return (
    <div className="mt-6 border-t border-white/10 pt-5">
      <h4 className="text-sm font-semibold text-white">{t("sd_sched")}</h4>
      {rules.length === 0 && <p className="mt-2 text-xs text-zinc-500">{t("sd_sched_none")}</p>}
      <ul className="mt-2 space-y-1">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2 text-sm text-zinc-200">
            <span>
              {dayName(lang, r.weekday)} {r.start_local.slice(0, 5)}{r.end_local ? `–${r.end_local.slice(0, 5)}` : ""} · {r.title}{r.is_online ? ` · ${t("ev_online")}` : ""}
            </span>
            <button onClick={() => remove(r.id)} className="text-xs text-rose-400 hover:text-rose-300">{t("sd_remove")}</button>
          </li>
        ))}
      </ul>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <select value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label={t("sd_day")} className={field}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{dayName(lang, d)}</option>)}
        </select>
        <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} aria-label={t("sd_from")} className={field} />
        <input type="time" value={to} onChange={(e) => setTo(e.target.value)} aria-label={t("sd_to")} className={field} />
        <select value={style} onChange={(e) => setStyle(e.target.value)} aria-label={t("sd_style")} className={field}>
          {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("sd_class_title")} maxLength={80} className={`${field} mt-2 w-full`} />
      <label className="mt-2 flex items-center gap-2 text-sm text-zinc-300">
        <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} className="h-4 w-4 accent-fuchsia-500" />
        {t("sd_class_online")}
      </label>
      <button onClick={add} disabled={title.trim().length < 2} className="mt-2 rounded-full border border-white/20 px-4 py-1.5 text-sm text-white hover:bg-white/10 disabled:opacity-40">
        {t("sd_add")}
      </button>
      {err && <span className="ml-3 text-xs text-rose-400">{t("lc_err")}</span>}
    </div>
  );
}

function StudioCard({ v }: { v: V }) {
  const { t } = useLang();
  const [desc, setDesc] = useState(v.description ?? "");
  const [web, setWeb] = useState(v.website ?? "");
  const [addr, setAddr] = useState(v.address ?? "");
  const [stats, setStats] = useState<Stats | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    supabaseBrowserClient().rpc("my_venue_stats", { p_id: v.id }).then(({ data }) => {
      const r: any = Array.isArray(data) ? data[0] : data;
      if (r) setStats({ followers: Number(r.followers), views_30d: Number(r.views_30d), upcoming: Number(r.upcoming) });
    });
  }, [v.id]);

  async function save() {
    setState("saving");
    const { error } = await supabaseBrowserClient().rpc("update_my_venue", {
      p_id: v.id, p_description: desc, p_website: web, p_address: addr,
    });
    setState(error ? "error" : "saved");
  }

  const field = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";
  return (
    <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-white">{v.name}</h3>
        <Link href={`/studios/${v.id}`} className="text-sm text-fuchsia-400 hover:text-fuchsia-300">{t("sd_view_page")} →</Link>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        {([["sd_followers", stats?.followers], ["sd_views", stats?.views_30d], ["sd_upcoming", stats?.upcoming]] as const).map(([k, n]) => (
          <div key={k} className="rounded-xl bg-black/30 p-3">
            <p className="text-2xl font-bold text-white">{n ?? "–"}</p>
            <p className="mt-1 text-xs text-zinc-500">{t(k)}</p>
          </div>
        ))}
      </div>
      <label className="mt-5 block text-xs text-zinc-400">{t("sd_desc")}
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={2000} className={field} />
      </label>
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_website")}
        <input value={web} onChange={(e) => setWeb(e.target.value)} placeholder="https://" className={field} />
      </label>
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_address")}
        <input value={addr} onChange={(e) => setAddr(e.target.value)} className={field} />
      </label>
      <button onClick={save} disabled={state === "saving"}
        className="mt-4 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {state === "saving" ? t("db_saving") : t("db_save")}
      </button>
      {state === "saved" && <span className="ml-3 text-sm text-emerald-400">{t("db_saved")}</span>}
      {state === "error" && <span className="ml-3 text-sm text-rose-400">{t("lc_err")}</span>}
      <Schedule venueId={v.id} />
    </div>
  );
}

export default function StudioDashboard() {
  const { t } = useLang();
  const [rows, setRows] = useState<V[] | null>(null);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setRows([]);
      const { data: vs } = await sb.from("venues").select("id, name, address, website, description").eq("owner_user_id", data.user.id);
      setRows((vs as V[]) ?? []);
    });
  }, [reload]);

  if (rows === null) return null;
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">{t("db_role_studio")}</p>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">{t("sd_none")}</p>
        <Link href="/studios" className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90">
          {t("sd_find")}
        </Link>
        <p className="mt-8 text-sm text-zinc-500">{t("cs_or")}</p>
        <div className="mx-auto mt-3 max-w-lg"><CreateStudio onCreated={() => setReload((n) => n + 1)} /></div>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-white">{t("sd_title")}</h2>
      {rows.map((v) => <StudioCard key={v.id} v={v} />)}
      <details className="rounded-2xl border border-white/10 bg-[#14141F] p-4">
        <summary className="cursor-pointer text-sm text-zinc-300">{t("cs_or")} {t("cs_title")}</summary>
        <div className="mt-4"><CreateStudio onCreated={() => setReload((n) => n + 1)} /></div>
      </details>
    </div>
  );
}
