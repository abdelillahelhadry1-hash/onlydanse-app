"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

type O = { id: string; name: string; description: string | null; website: string | null; instagram: string | null; facebook: string | null };

function Card({ o }: { o: O }) {
  const { t } = useLang();
  const [desc, setDesc] = useState(o.description ?? "");
  const [web, setWeb] = useState(o.website ?? "");
  const [ig, setIg] = useState(o.instagram ?? "");
  const [fb, setFb] = useState(o.facebook ?? "");
  const [stats, setStats] = useState<{ followers: number; upcoming: number } | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    supabaseBrowserClient().rpc("my_organizer_stats", { p_id: o.id }).then(({ data }) => {
      const r: any = Array.isArray(data) ? data[0] : data;
      if (r) setStats({ followers: Number(r.followers), upcoming: Number(r.upcoming) });
    });
  }, [o.id]);

  async function save() {
    setState("saving");
    const { error } = await supabaseBrowserClient().rpc("update_my_organizer", {
      p_id: o.id, p_description: desc, p_website: web, p_instagram: ig, p_facebook: fb,
    });
    setState(error ? "error" : "saved");
  }
  const field = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";
  return (
    <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-white">{o.name}</h3>
        <Link href={`/instructors/${o.id}`} className="text-sm text-fuchsia-400 hover:text-fuchsia-300">{t("sd_view_page")} →</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        {([["sd_followers", stats?.followers], ["sd_upcoming", stats?.upcoming]] as const).map(([k, n]) => (
          <div key={k} className="rounded-xl bg-black/30 p-3">
            <p className="text-2xl font-bold text-white">{n ?? "–"}</p>
            <p className="mt-1 text-xs text-zinc-500">{t(k)}</p>
          </div>
        ))}
      </div>
      <label className="mt-5 block text-xs text-zinc-400">{t("sd_desc")}
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={2000} className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_website")}
        <input value={web} onChange={(e) => setWeb(e.target.value)} placeholder="https://" className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("in_instagram")}
        <input value={ig} onChange={(e) => setIg(e.target.value)} placeholder="https://instagram.com/..." className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("in_facebook")}
        <input value={fb} onChange={(e) => setFb(e.target.value)} placeholder="https://facebook.com/..." className={field} /></label>
      <p className="mt-2 text-xs text-zinc-500">{t("in_link_hint")}</p>
      <button onClick={save} disabled={state === "saving"}
        className="mt-3 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {state === "saving" ? t("db_saving") : t("db_save")}
      </button>
      {state === "saved" && <span className="ml-3 text-sm text-emerald-400">{t("db_saved")}</span>}
      {state === "error" && <span className="ml-3 text-sm text-rose-400">{t("lc_err")}</span>}
    </div>
  );
}

// Public organizer/instructor pages the signed-in user has claimed.
export default function OwnedPages({ showEmpty = true }: { showEmpty?: boolean }) {
  const { t } = useLang();
  const [rows, setRows] = useState<O[] | null>(null);
  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setRows([]);
      const { data: os } = await sb.from("organizers").select("id, name, description, website, instagram, facebook").eq("user_id", data.user.id);
      setRows((os as O[]) ?? []);
    });
  }, []);
  if (rows === null) return null;
  if (rows.length === 0) {
    if (!showEmpty) return null;
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
        <p className="mx-auto max-w-md text-sm text-zinc-400">{t("in_none")}</p>
        <Link href="/instructors" className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90">
          {t("in_find")}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-white">{t("in_title")}</h2>
      {rows.map((o) => <Card key={o.id} o={o} />)}
    </div>
  );
}
