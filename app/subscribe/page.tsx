"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "@/app/components/LangProvider";

type Style = { id: string; name: string };
type City = { id: string; formatted_name: string };
const ROLES = ["dancer", "instructor", "studio", "organizer", "fan"];

function Form() {
  const { t, lang } = useLang();
  const sp = useSearchParams();
  const status = sp.get("status");
  const cityParam = sp.get("city");
  const [styles, setStyles] = useState<Style[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [role, setRole] = useState("dancer");
  const [email, setEmail] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { supabaseBrowserClient().from("styles").select("id, name").order("name").then(({ data }) => setStyles((data as Style[]) ?? [])); }, []);
  useEffect(() => {
    if (city || cityQuery.trim().length < 2) return setPicks([]);
    const h = setTimeout(async () => {
      const res = await fetch(`/api/places?input=${encodeURIComponent(cityQuery.trim())}`);
      const d = await res.json().catch(() => ({}));
      setPicks((d.predictions ?? []).slice(0, 5).map((p: any) => p.description));
    }, 250);
    return () => clearTimeout(h);
  }, [cityQuery, city]);

  useEffect(() => {
    if (!cityParam) return;
    (async () => {
      const res = await fetch(`/api/places?input=${encodeURIComponent(cityParam)}`);
      const d = await res.json().catch(() => ({}));
      const first = d.predictions?.[0]?.description;
      if (first) { await pickCity(first); } else setCityQuery(cityParam);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityParam]);

  async function pickCity(description: string) {
    setPicks([]); setCityQuery(description);
    const { data } = await supabaseBrowserClient().from("cities").select("id, formatted_name").eq("formatted_name", description).maybeSingle();
    if (data) { setCity(data as City); setErr(""); } else { setCity(null); setErr(t("og_city_unknown", { city: description })); }
  }

  const names = styles.filter((s) => picked.includes(s.id)).map((s) => s.name);
  const consent = city ? t("sub_consent", { city: city.formatted_name, styles: names.length ? names.join(", ") : t("sub_all") }) : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!city) return setErr(t("cs_city"));
    if (!agree) return setErr(t("sub_need_consent"));
    setBusy(true); setErr("");
    const res = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, city_id: city.id, style_ids: picked, role, lang, consent_text: consent }) });
    setBusy(false);
    if (res.ok) setDone(true); else setErr(t("sub_err"));
  }

  const field = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-fuchsia-400 bg-fuchsia-500/20 text-white" : "border-white/10 bg-white/5 text-zinc-300 hover:text-white"}`;
  return (
    <div className="mx-auto max-w-lg px-6 py-14">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">OnlyDanse</p>
      <h1 className="mb-2 mt-2 text-center text-3xl font-black text-white">{t("sub_title")}</h1>
      <p className="mb-6 text-center text-sm text-zinc-400">{t("sub_intro")}</p>
      {status === "confirmed" && <p className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">{t("sub_confirmed")}</p>}
      {status === "invalid" && <p className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">{t("sub_invalid")}</p>}
      {done ? (
        <p className="rounded-xl border border-white/10 bg-[#14141F] p-6 text-center text-sm text-zinc-200">{t("sub_check")}</p>
      ) : (
        <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
          <label className="block text-xs text-zinc-400">{t("au_email")}
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" /></label>
          <label className="mt-4 block text-xs text-zinc-400">{t("cs_city")}
            <input value={cityQuery} onChange={(e) => { setCityQuery(e.target.value); setCity(null); }} required className={field} /></label>
          {picks.length > 0 && (
            <ul className="mt-1 rounded-lg border border-white/10 bg-[#0B0B14]">
              {picks.map((p) => <li key={p}><button type="button" onClick={() => pickCity(p)} className="block w-full px-3 py-2 text-left text-sm text-zinc-200 hover:bg-white/5">{p}</button></li>)}
            </ul>
          )}
          <p className="mt-4 text-xs text-zinc-400">{t("sub_i_am")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ROLES.map((r) => <button key={r} type="button" onClick={() => setRole(r)} className={chip(role === r)}>{t("sub_role_" + r)}</button>)}
          </div>
          <p className="mt-4 text-xs text-zinc-400">{t("fy_styles")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {styles.map((s) => <button key={s.id} type="button" onClick={() => setPicked(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id])} className={chip(picked.includes(s.id))}>{s.name}</button>)}
          </div>
          <label className="mt-5 flex items-start gap-3 text-xs text-zinc-400">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-fuchsia-500" />
            <span>{city ? consent : t("sub_consent_empty")}</span>
          </label>
          {err && <p className="mt-3 text-sm text-rose-400">{err}</p>}
          <button type="submit" disabled={busy} className="mt-4 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{t("sub_btn")}</button>
        </form>
      )}
    </div>
  );
}

export default function SubscribePage() {
  return <Suspense><Form /></Suspense>;
}
