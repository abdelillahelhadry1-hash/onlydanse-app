"use client";

import { APP_STORE_URL, PLAY_STORE_URL, HAS_APP_LINKS } from "@/lib/appLinks";

// "Get the app" prompt, shown when a visitor tries something that works
// better in the app (e.g. saving an event). Renders nothing until at least
// one store link is configured in lib/appLinks.ts via env vars, so it can
// never show a dead button before the apps exist.
export default function AppPromo({
  onContinue,
  onDismiss,
}: {
  onContinue: () => void; // continue the web flow (e.g. go to sign up)
  onDismiss: () => void;
}) {
  if (!HAS_APP_LINKS) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Get the OnlyDanse app"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
          OnlyDanse
        </p>
        <h2 className="mb-2 mt-1 text-center text-xl font-black text-white">
          Get the app
        </h2>
        <p className="mb-5 text-center text-sm text-zinc-400">
          Save events, get reminders and find your next dance night faster in
          the OnlyDanse app.
        </p>
        <div className="space-y-2">
          {APP_STORE_URL && (
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
            >
              Download on the App Store
            </a>
          )}
          {PLAY_STORE_URL && (
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
            >
              Get it on Google Play
            </a>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-medium text-zinc-200 transition hover:border-fuchsia-400/50 hover:text-white"
          >
            Continue on the website
          </button>
        </div>
      </div>
    </div>
  );
}
