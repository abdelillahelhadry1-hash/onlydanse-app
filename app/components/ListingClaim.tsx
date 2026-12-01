"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

// "Is this your listing?" for venues (studios) and organizers. Instant
// approval only when the signed-in, confirmed email matches the listing's
// website; otherwise the claim waits and changes nothing.
export default function ListingClaim({ type, id }: { type: "venue" | "organizer"; id: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "approved" | "pending" | "error">("idle");
  const [note, setNote] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.from("listing_claims").select("status, code").eq("target_type", type).eq("target_id", id).maybeSingle()
      .then(({ data }) => {
        if (data?.status === "approved") setState("approved");
        else if (data?.status === "pending") { setState("pending"); setCode((data as any).code ?? null); }
      });
  }, [type, id]);

  async function submit(verify = false) {
    setState("sending");
    setFailed(false);
    const r = await fetch("/api/claims/listing", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, website, verifyUrl: verify ? url : undefined }),
    });
    if (r.status === 401) { router.push("/auth"); return; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setState("error"); return; }
    setNote(j.reason === "email_unverified" ? t("lc_verify") : j.reason === "owned_by_other" ? t("lc_owned") : "");
    setCode(j.code ?? null);
    if (verify && j.status !== "approved") setFailed(true);
    setState(j.status === "approved" ? "approved" : "pending");
    if (j.status === "approved") router.refresh();
  }

  if (state === "approved") return <p className="mt-4 text-sm text-emerald-400">{t("lc_mine")}</p>;
  return (
    <div className="mt-4">
      {!open && state !== "pending" && (
        <button onClick={() => setOpen(true)} className="text-sm text-fuchsia-400 hover:text-fuchsia-300 underline">
          {t("lc_btn")}
        </button>
      )}
      {state === "pending" && (
        <div className="max-w-md rounded-2xl border border-amber-400/20 bg-[#14141F] p-4 text-sm">
          <p className="text-amber-300">{note || t("lc_unres")}</p>
          <p className="mt-3 text-xs text-zinc-400">{t("lc_fallback")}</p>
          <a href="/dashboard" className="mt-1 inline-block text-xs font-semibold text-fuchsia-400 underline">{t("lc_fallback_cta")}</a>
          {code && (
            <>
              <p className="mt-3 text-xs text-zinc-400">{t("lc_code_h")}</p>
              <p className="mt-2 select-all rounded-lg bg-black/40 px-3 py-2 font-mono text-white">{code}</p>
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t("lc_url")}
                className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white" />
              {failed && <p className="mt-2 text-xs text-rose-400">{t("lc_fail")}</p>}
              <button onClick={() => submit(true)} className="mt-3 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-2 font-semibold text-white">
                {t("lc_check")}
              </button>
            </>
          )}
        </div>
      )}
      {open && state !== "pending" && (
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#14141F] p-4">
          <p className="font-semibold text-white">{t("lc_title")}</p>
          <p className="mt-1 text-xs text-zinc-400">{t("lc_intro")}</p>
          <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder={t("lc_website")}
            className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
          {state === "error" && <p className="mt-2 text-xs text-rose-400">{t("lc_err")}</p>}
          <button onClick={() => submit()} disabled={state === "sending"}
            className="mt-3 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {t("lc_send")}
          </button>
        </div>
      )}
    </div>
  );
}
