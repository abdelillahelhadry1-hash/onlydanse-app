"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./LangProvider";

const KEY = "od_support_until";
const SKIP = ["/support", "/dashboard", "/auth", "/onboarding", "/preview", "/subscribe", "/unsubscribe", "/contact", "/terms", "/privacy", "/cookies", "/delete-account", "/admin"];

// Small side card, never an overlay. Appears after ~45s on a page, at most once
// every 14 days; closing it is remembered for 30 days. Sits on the right so it
// does not collide with the blog nudge on the left.
export default function SupportTeaser() {
  const { t } = useLang();
  const path = usePathname() ?? "/";
  const [show, setShow] = useState(false);
  const enabled = !SKIP.some((p) => path === p || path.startsWith(p + "/"));

  useEffect(() => {
    setShow(false);
    if (!enabled) return;
    if (Number(localStorage.getItem(KEY) ?? 0) > Date.now()) return;
    const timer = setTimeout(() => {
      setShow(true);
      localStorage.setItem(KEY, String(Date.now() + 14 * 864e5));
    }, 45000);
    return () => clearTimeout(timer);
  }, [path, enabled]);

  if (!show) return null;
  const close = () => { localStorage.setItem(KEY, String(Date.now() + 30 * 864e5)); setShow(false); };
  return (
    <aside aria-label={t("sp_aria")} className="fixed bottom-36 right-4 sm:bottom-4 z-40 w-[min(15rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#14141F]/95 p-3 shadow-xl backdrop-blur">
      <button type="button" onClick={close} aria-label={t("sp_close")} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10">×</button>
      <p className="pr-6 text-sm text-zinc-200">{t("sp_teaser")}</p>
      <Link href="/support" onClick={close} className="mt-2 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-1.5 text-sm font-semibold text-white">♥ {t("sp_teaser_cta")}</Link>
    </aside>
  );
}
