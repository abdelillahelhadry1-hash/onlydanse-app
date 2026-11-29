"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../components/LangProvider";
import { Suspense } from "react";

function UnsubscribeForm() {
  const { t } = useLang();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/marketing/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.error ?? t("un_err"));
      return;
    }
    setDone(true);
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        OnlyDanse
      </p>
      <h1 className="mb-6 mt-2 text-center text-3xl font-black text-white">
        {t("un_title")}
      </h1>

      {done ? (
        <p className="text-center text-sm text-zinc-300">
          {t("un_done")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-zinc-400">
            {t("un_intro")}
          </p>
          <input
            type="email"
            required
            placeholder={t("un_email")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-400/60"
          />
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {busy ? t("un_busy") : t("un_title")}
          </button>
        </form>
      )}
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense>
      <UnsubscribeForm />
    </Suspense>
  );
}
