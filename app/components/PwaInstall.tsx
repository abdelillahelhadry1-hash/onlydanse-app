"use client";

import { useEffect, useState } from "react";
import { useLang } from "./LangProvider";

const KEY = "od_pwa_dismissed";

// Registers the service worker and offers installing the app: the native
// prompt where the browser supports it, Share > Add to Home Screen steps on
// iPhone. Dismissal is remembered for 30 days. No tracking.
export default function PwaInstall() {
  const { t } = useLang();
  const [evt, setEvt] = useState<any>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    const dismissed = Number(localStorage.getItem(KEY) ?? 0);
    if (standalone || Date.now() - dismissed < 30 * 86400000) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua)) setIos(true);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!evt && !ios) return null;
  const close = () => { localStorage.setItem(KEY, String(Date.now())); setEvt(null); setIos(false); };

  return (
    <div role="dialog" aria-label={t("pwa_title")} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-4 shadow-2xl">
      <p className="text-sm font-semibold text-white">{t("pwa_title")}</p>
      <p className="mt-1 text-xs text-zinc-400">{evt ? t("pwa_body") : t("pwa_ios")}</p>
      <div className="mt-3 flex gap-2">
        {evt && (
          <button onClick={async () => { evt.prompt(); await evt.userChoice; close(); }} className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 p-2 text-sm font-semibold text-white">
            {t("pwa_install")}
          </button>
        )}
        <button onClick={close} className="flex-1 rounded-xl border border-white/10 p-2 text-sm text-zinc-300">{t("pwa_later")}</button>
      </div>
    </div>
  );
}
