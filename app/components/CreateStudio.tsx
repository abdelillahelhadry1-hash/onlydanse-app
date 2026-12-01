"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

type City = { id: string; formatted_name: string };

// Lets a studio owner add a studio that is not listed yet.
export default function CreateStudio({ onCreated }: { onCreated: () => void }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [addr, setAddr] = useState("");
  const [web, setWeb] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [existingId, setExistingId] = useState<string | null>(null);

  useEffect(() => {
    if (city || cityQuery.trim().length < 2) return setPicks([]);
    const h = setTimeout(async () => {
      const res = await fetch(`/api/places?input=${encodeURIComponent(cityQuery.trim())}`);
      const data = await res.json().catch(() => ({}));
      setPicks((data.predictions ?? []).slice(0, 5).map((p: any) => p.description));
    }, 250);
    return () => clearTimeout(h);
  }, [cityQuery, city]);

  async function pick(description: string) {
    setPicks([]);
    setCityQuery(description);
    const { data } = await supabaseBrowserClient().from("cities").select("id, formatted_name").eq("formatted_name", description).maybeSingle();
    if (data) { setCity(data as City); setMsg(null); }
    else { setCity(null); setMsg(t("og_city_unknown", { city: description })); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!city) return setMsg(t("cs_city"));
    setBusy(true); setMsg(null); setExistingId(null);
    const { error } = await supabaseBrowserClient().rpc("create_my_studio", {
      p_name: name, p_city: city.id, p_address: addr, p_website: web, p_description: desc,
    });
    setBusy(false);
    if (!error) return onCreated();
    const m = /exists:([0-9a-f-]{36})/.exec(error.message);
    if (m) { setExistingId(m[1]); setMsg(t("cs_exists")); } else setMsg(t("cs_err"));
  }

  const field = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";
  return (
    <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-[#14141F] p-6 text-left">
      <h3 className="text-lg font-bold text-white">{t("cs_title")}</h3>
      <label className="mt-4 block text-xs text-zinc-400">{t("cs_name")}
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("cs_city")}
        <input value={cityQuery} onChange={(e) => { setCityQuery(e.target.value); setCity(null); }} required className={field} /></label>
      {picks.length > 0 && (
        <ul className="mt-1 rounded-lg border border-white/10 bg-[#0B0B14]">
          {picks.map((p) => (
            <li key={p}><button type="button" onClick={() => pick(p)} className="block w-full px-3 py-2 text-left text-sm text-zinc-200 hover:bg-white/5">{p}</button></li>
          ))}
        </ul>
      )}
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_address")}
        <input value={addr} onChange={(e) => setAddr(e.target.value)} maxLength={300} className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_website")}
        <input value={web} onChange={(e) => setWeb(e.target.value)} placeholder="https://" className={field} /></label>
      <label className="mt-3 block text-xs text-zinc-400">{t("sd_desc")}
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} maxLength={2000} className={field} /></label>
      {msg && <p className="mt-3 text-sm text-rose-400">{msg} {existingId && <Link href={`/studios/${existingId}`} className="text-fuchsia-400 underline">{t("cs_open")}</Link>}</p>}
      <button type="submit" disabled={busy} className="mt-4 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? t("cs_creating") : t("cs_create")}
      </button>
    </form>
  );
}
