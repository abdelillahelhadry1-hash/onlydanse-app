"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";
import { BLOG_NUDGE_LIVE } from "@/lib/siteFlags";

const KEY = "od_nudge_until";
const SKIP = ["/dashboard", "/auth", "/onboarding", "/preview", "/subscribe", "/unsubscribe", "/blog", "/contact", "/terms", "/privacy", "/cookies", "/checkout", "/login"];

// Small corner card, never a full-screen overlay: it does not lock scrolling and
// leaves the page usable. Shows after ~20s or 50% scroll, dismiss is remembered 7 days.
export default function BlogNudge() {
  const { t } = useLang();
  const path = usePathname() ?? "/";
  const sp = useSearchParams();
  const preview = sp.get("nudge") === "preview";
  const [post, setPost] = useState<{ slug: string; title: string } | null>(null);
  const [show, setShow] = useState(false);
  const enabled = (BLOG_NUDGE_LIVE || preview) && !SKIP.some((p) => path === p || path.startsWith(p + "/"));

  useEffect(() => {
    setShow(false); setPost(null);
    if (!enabled) return;
    if (!preview && Number(localStorage.getItem(KEY) ?? 0) > Date.now()) return;
    let done = false;
    const reveal = async () => {
      if (done) return; done = true;
      try {
        const r = await fetch(`/api/blog-nudge?path=${encodeURIComponent(path)}&city=${encodeURIComponent(sp.get("city") ?? "")}`);
        const d = await r.json();
        if (d?.post) { setPost(d.post); setShow(true); }
      } catch {}
    };
    const timer = setTimeout(reveal, preview ? 1500 : 20000);
    const onScroll = () => {
      const h = document.documentElement;
      if (h.scrollHeight - innerHeight > 200 && (scrollY + innerHeight) / h.scrollHeight >= 0.5) reveal();
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); removeEventListener("scroll", onScroll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, enabled]);

  if (!show || !post) return null;
  const close = () => { localStorage.setItem(KEY, String(Date.now() + 7 * 864e5)); setShow(false); };
  return (
    <aside aria-label={t("nz_head")} className="fixed bottom-4 left-4 z-40 w-[min(17rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#14141F]/95 p-3 shadow-xl backdrop-blur">
      <button type="button" onClick={close} aria-label={t("nz_close")} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10">×</button>
      <p className="pr-6 text-[10px] font-semibold uppercase tracking-widest text-fuchsia-400">{t("nz_head")}</p>
      <Link href={`/blog/${post.slug}`} onClick={close} className="mt-1 block text-sm font-medium leading-snug text-white hover:underline">{post.title}</Link>
    </aside>
  );
}
