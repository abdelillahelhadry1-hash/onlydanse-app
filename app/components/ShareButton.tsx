"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "./LangProvider";

// Always shares the OnlyDanse event page (url comes from the server), never the
// organizer's or source site, so shares bring visitors to us.
export default function ShareButton({ url, name }: { url: string; name: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const text = t("sh_text", { name });

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function onShare() {
    if (typeof navigator !== "undefined" && typeof (navigator as any).share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try { await (navigator as any).share({ title: name, text, url }); return; } catch (e: any) { if (e?.name === "AbortError") return; }
    }
    setOpen((o) => !o);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url); } catch {
      const i = document.createElement("input"); i.value = url; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }
  const u = encodeURIComponent(url), x = encodeURIComponent(text);
  const links = [
    ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`],
    ["Telegram", `https://t.me/share/url?url=${u}&text=${x}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${x}`],
  ];
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={onShare} aria-haspopup="menu" aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm text-zinc-200 hover:bg-white/10">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>
        {t("sh_share")}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-white/10 bg-[#14141F] shadow-xl">
          {links.map(([n, href]) => (
            <a key={n} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/5">{n}</a>
          ))}
          <button role="menuitem" type="button" onClick={copy} className="block w-full px-4 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/5">{copied ? t("sh_copied") : t("sh_copy")}</button>
        </div>
      )}
    </div>
  );
}
