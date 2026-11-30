"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

const RELS: [string, string][] = [
  ["cl_r1", "organizer"],
  ["cl_r2", "teacher"],
  ["cl_r3", "venue"],
  ["cl_r4", "other"],
];

function newCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const a = new Uint32Array(6);
  crypto.getRandomValues(a);
  for (const n of a) s += chars[n % chars.length];
  return "OD-" + s;
}

// "Is this your event?" control on unclaimed (imported) listings. The claim is
// saved as pending and reviewed by hand; approval gives the claimant edit
// rights through the existing organizer dashboard.
export default function ClaimButton({ eventId }: { eventId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [rel, setRel] = useState("organizer");
  const [proof, setProof] = useState("");
  const [msg, setMsg] = useState("");
  const [code] = useState(newCode);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id ?? null;
      setUid(id);
      if (!id) return;
      const { data: row } = await supabase
        .from("event_claims")
        .select("id")
        .eq("event_id", eventId)
        .eq("user_id", id)
        .eq("status", "pending")
        .maybeSingle();
      setPending(!!row);
    });
  }, [eventId]);

  async function submit() {
    if (!uid) return;
    setState("sending");
    const supabase = supabaseBrowserClient();
    const { error } = await supabase.from("event_claims").insert({
      event_id: eventId,
      user_id: uid,
      code,
      relationship: rel,
      proof_url: proof.trim() || null,
      message: msg.trim() || null,
    });
    setState(error ? "error" : "done");
  }

  const box = "w-full rounded-xl border border-white/10 bg-white/5 p-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-fuchsia-400/60";

  if (pending || state === "done") {
    return <p className="text-xs text-zinc-500">{state === "done" ? t("cl_done") : t("cl_pending")}</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => (uid ? setOpen(true) : router.push("/auth"))}
        className="text-xs font-medium text-fuchsia-400 hover:text-fuchsia-300"
      >
        {uid ? t("cl_btn") : `${t("cl_btn")} · ${t("cl_login")}`}
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#14141F] p-4">
      <h3 className="text-sm font-semibold text-white">{t("cl_title")}</h3>
      <p className="text-xs text-zinc-400">{t("cl_intro")}</p>
      <label className="block text-xs text-zinc-400">
        {t("cl_rel")}
        <select value={rel} onChange={(e) => setRel(e.target.value)} className={box + " mt-1"}>
          {RELS.map(([k, v]) => (
            <option key={v} value={v}>
              {t(k)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-zinc-400">
        {t("cl_proof")}
        <input value={proof} onChange={(e) => setProof(e.target.value)} className={box + " mt-1"} placeholder="https://" />
      </label>
      <div className="text-xs text-zinc-400">
        {t("cl_code_h")}
        <p className="mt-1 select-all rounded-lg bg-black/40 px-3 py-2 font-mono text-sm text-fuchsia-300">{code}</p>
      </div>
      <label className="block text-xs text-zinc-400">
        {t("cl_msg")}
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={2} maxLength={500} className={box + " mt-1"} />
      </label>
      {state === "error" && <p className="text-xs text-rose-400">{t("cl_err")}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={state === "sending" || !proof.trim()}
        className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
      >
        {t("cl_send")}
      </button>
    </div>
  );
}
