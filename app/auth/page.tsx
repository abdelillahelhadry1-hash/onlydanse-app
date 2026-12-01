"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "@/app/components/LangProvider";

export default function AuthPage() {
  const router = useRouter();
  const supabase = supabaseBrowserClient();
  const { t } = useLang();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [updatesOptIn, setUpdatesOptIn] = useState(false);

  // Show a social button only once that provider is switched on in Supabase,
  // so nobody lands on an error page.
  const [providers, setProviders] = useState<{ google: boolean; facebook: boolean }>({ google: false, facebook: false });
  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string },
    })
      .then((r) => r.json())
      .then((j) => setProviders({ google: !!j?.external?.google, facebook: !!j?.external?.facebook }))
      .catch(() => {});
  }, []);

  async function signInWithProvider(provider: "google" | "facebook") {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) setError(error.message);
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mode === "login") {
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) return setError(error.message);
      } catch (err: any) {
        return setError(err?.message || "Login failed. Please try again.");
      }
      // Old logins left a cookie scoped to .onlydanse.com next to the normal
      // one; the stale copy could win and bounce you back here. Drop it, then
      // do a full page load so the server sees the fresh session.
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim();
        if (name.startsWith("sb-")) {
          document.cookie = `${name}=; Max-Age=0; path=/; domain=.onlydanse.com; secure; samesite=lax`;
        }
      });
      window.location.assign("/dashboard");
      return;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { marketing_opt_in: updatesOptIn },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) return setError(error.message);

    // Supabase sends the confirmation email through our custom SMTP
    // (Resend, from no-reply@onlydanse.com).
    router.push("/auth/check-email");
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-400/60";

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        OnlyDanse
      </p>
      <h1 className="mb-8 mt-2 text-center text-3xl font-black text-white">
        {mode === "login" ? t("au_welcome") : t("au_create")}
      </h1>

      {(providers.google || providers.facebook) && (<>
      <div className="mb-8 space-y-3">
        {providers.google && <button
          onClick={() => signInWithProvider("google")}
          className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          {t("au_google")}
        </button>}

        {providers.facebook && <button
          onClick={() => signInWithProvider("facebook")}
          className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          {t("au_facebook")}
        </button>}
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-zinc-600">
        <span className="h-px flex-1 bg-white/10" />
        {t("au_or")}
        <span className="h-px flex-1 bg-white/10" />
      </div>
      </>)}

      <form onSubmit={handleEmailAuth} className="space-y-4">
        <input
          type="email"
          placeholder={t("au_email")}
          className={inputClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder={t("au_password")}
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {mode === "signup" && (
          <label className="flex items-start gap-3 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={updatesOptIn}
              onChange={(e) => setUpdatesOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-fuchsia-500"
            />
            <span>{t("au_updates")}</span>
          </label>
        )}

        {error && <p className="text-sm text-rose-400">{error}</p>}

        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {mode === "login" ? t("auth_login") : t("auth_signup")}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-zinc-500">
        {mode === "login" ? (
          <p>
            {t("au_no_account")}{" "}
            <button
              onClick={() => setMode("signup")}
              className="font-medium text-fuchsia-400 hover:text-fuchsia-300"
            >
              {t("auth_signup")}
            </button>
          </p>
        ) : (
          <p>
            {t("au_have_account")}{" "}
            <button
              onClick={() => setMode("login")}
              className="font-medium text-fuchsia-400 hover:text-fuchsia-300"
            >
              {t("auth_login")}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
