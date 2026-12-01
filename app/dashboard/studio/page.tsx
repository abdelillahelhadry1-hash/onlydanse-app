"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "@/app/components/LangProvider";

type V = { id: string; name: string; address: string | null; website: string | null; description: string | null };
type Stats = { followers: number; views_30d: number; upcoming: number };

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
    </div>
  );
}

export default function StudioDashboard() {
  const { t } = useLang();
  const [rows, setRows] = useState<V[] | null>(null);

  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setRows([]);
      const { data: vs } = await sb.from("venues").select("id, name, address, website, description").eq("owner_user_id", data.user.id);
      setRows((vs as V[]) ?? []);
    });
  }, []);

  if (rows === null) return null;
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">{t("db_role_studio")}</p>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">{t("sd_none")}</p>
        <Link href="/studios" className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90">
          {t("sd_find")}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-white">{t("sd_title")}</h2>
      {rows.map((v) => <StudioCard key={v.id} v={v} />)}
    </div>
  );
}
