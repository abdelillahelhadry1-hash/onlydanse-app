"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "./LangProvider";
import { INSTALL_BANNER_LIVE } from "@/lib/siteFlags";

// Banner is on. Set NEXT_PUBLIC_PWA_BANNER=0 to hide it.
const BANNER_ON = INSTALL_BANNER_LIVE && process.env.NEXT_PUBLIC_PWA_BANNER !== "0";
const KEY = "od_pwa_dismissed";

function ShareIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="inline h-5 w-5 align-text-bottom text-sky-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12M8 7l4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </svg>
  );
}

// Registers the service worker and offers installing the app: the native
// prompt where the browser supports it, Share > Add to Home Screen steps on
// iPhone. Dismissal is remembered for 30 days. No tracking.
export default function PwaInstall() {
  const { t } = useLang();
  const [evt, setEvt] = useState<any>(null);
  const [manual, setManual] = useState<"" | "ios" | "ios_other" | "menu">("");
  const [steps, setSteps] = useState(false);
  // Only offer the install after the visitor has done something: from their
  // second page view in this visit (a search or any click through counts).
  const pathname = usePathname();
  const [engaged, setEngaged] = useState(false);
  useEffect(() => {
    try {
      const n = Number(sessionStorage.getItem("od_pv") ?? 0) + 1;
      sessionStorage.setItem("od_pv", String(n));
      if (n >= 2) setEngaged(true);
    } catch { setEngaged(true); }
  }, [pathname]);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    if (!BANNER_ON) return;
    const preview = new URLSearchParams(window.location.search).get("pwa_preview");
    if (preview === "native") { setEvt({ prompt() {}, userChoice: Promise.resolve() }); return; }
    if (preview === "ios" || preview === "ios_other" || preview === "menu") { setManual(preview); setSteps(new URLSearchParams(window.location.search).get("steps") === "1"); return; }
    const dismissed = Number(localStorage.getItem(KEY) ?? 0);
    if (standalone || Date.now() - dismissed < 30 * 86400000) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|Snapchat|Twitter|MicroMessenger|; wv\)/i.test(ua);
    const mobile = isIos || /Android/i.test(ua);
    let timer: number | undefined;
    if (isIos) {
      const realSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua) && !inApp;
      setManual(realSafari ? "ios" : "ios_other");
    } else if (mobile) {
      // Android: give the native prompt a moment; otherwise show the menu hint
      // (Firefox, Samsung Internet, in-app browsers). Desktop Firefox and
      // Safari cannot install, so nothing is shown there.
      timer = window.setTimeout(() => setManual((m) => m || "menu"), 4000);
    }
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); if (timer) window.clearTimeout(timer); };
  }, []);

  if (!engaged || (!evt && !manual)) return null;
  const close = () => { localStorage.setItem(KEY, String(Date.now())); setEvt(null); setManual(""); };

  const hint = manual === "ios" && !evt ? null : (evt ? t("pwa_body") : manual === "ios_other" ? t("pwa_ios_other") : t("pwa_menu"));
  const onInstall = async () => {
    if (evt) { evt.prompt(); await evt.userChoice; close(); } else setSteps(true);
  };

  return (
    <div role="dialog" aria-label={t("pwa_title")} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-4 shadow-2xl">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 flex-none rounded-xl" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{t("pwa_title")}</p>
          {(evt || !steps) && <p className="mt-0.5 text-xs text-zinc-400">{evt || manual === "ios" ? t("pwa_body") : hint}</p>}
        </div>
      </div>
      {steps && !evt && (
        manual === "ios" ? (
          <ol className="mt-3 space-y-1.5 text-sm text-zinc-200">
            <li>1. {t("pwa_step1")} <ShareIcon /></li>
            <li>2. {t("pwa_step2")}</li>
          </ol>
        ) : (
          <p className="mt-3 text-sm text-zinc-200">{hint}</p>
        )
      )}
      <div className="mt-3 flex gap-2">
        {steps && !evt ? (
          <button onClick={close} className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/20">{t("pwa_gotit")}</button>
        ) : (
          <>
            <button onClick={onInstall} className="flex-[2] rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/20">
              {t("pwa_install")}
            </button>
            <button onClick={close} className="flex-1 rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300">{t("pwa_later")}</button>
          </>
        )}
      </div>
    </div>
  );
}
