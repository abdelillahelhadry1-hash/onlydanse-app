"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function AuthPage() {
  const router = useRouter();
  const supabase = supabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [updatesOptIn, setUpdatesOptIn] = useState(false);

  async function signInWithProvider(provider: "google" | "facebook" | "apple") {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return setError(error.message);

      router.push("/auth/callback");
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
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>

      <div className="mb-8 space-y-3">
        <button
          onClick={() => signInWithProvider("google")}
          className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          Continue with Google
        </button>

        <button
          onClick={() => signInWithProvider("facebook")}
          className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          Continue with Facebook
        </button>

        <button
          onClick={() => signInWithProvider("apple")}
          className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          Continue with Apple
        </button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-zinc-600">
        <span className="h-px flex-1 bg-white/10" />
        or
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleEmailAuth} className="space-y-4">
        <input
          type="email"
          placeholder="Email"
          className={inputClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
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
            <span>
              Send me updates about new events, classes and features. You can
              unsubscribe anytime.
            </span>
          </label>
        )}

        {error && <p className="text-sm text-rose-400">{error}</p>}

        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {mode === "login" ? "Log in" : "Sign up"}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-zinc-500">
        {mode === "login" ? (
          <p>
            Don&apos;t have an account?{" "}
            <button
              onClick={() => setMode("signup")}
              className="font-medium text-fuchsia-400 hover:text-fuchsia-300"
            >
              Sign up
            </button>
          </p>
        ) : (
          <p>
            Already have an account?{" "}
            <button
              onClick={() => setMode("login")}
              className="font-medium text-fuchsia-400 hover:text-fuchsia-300"
            >
              Log in
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
