"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "./LangProvider";

export default function AddToCalendar({ google, outlook, ics }: { google: string; outlook: string; ics: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const item = "block px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/5";
  return (
    <div ref={ref} className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-zinc-200 hover:bg-white/10">
        {t("ac_add")}
      </button>
      {open && (
        <div role="menu" className="absolute left-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#14141F] shadow-xl">
          <a role="menuitem" className={item} href={google} target="_blank" rel="noopener noreferrer">Google Calendar</a>
          <a role="menuitem" className={item} href={outlook} target="_blank" rel="noopener noreferrer">Outlook</a>
          <a role="menuitem" className={item} href={ics}>{t("ac_ics")}</a>
        </div>
      )}
    </div>
  );
}
