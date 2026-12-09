"use client";

import { useEffect, useRef, useState } from "react";
import { LOCALES } from "@/lib/i18n";
import { useLang } from "./LangProvider";

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
    </svg>
  );
}

export default function LanguagePicker() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t("language")}
        title={t("language")}
        className="flex items-center gap-1 sm:gap-1.5 rounded-full border border-white/15 bg-white/5 px-2 sm:px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 transition-colors"
      >
        <GlobeIcon className="w-4 h-4" />
        <span className="uppercase text-xs tracking-wide">{lang}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-44 rounded-xl border border-white/10 bg-[#14141F] shadow-xl shadow-black/50 z-50 overflow-hidden">
          {LOCALES.map((l) => (
            <button
              key={l.code}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={`block w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 ${
                l.code === lang ? "text-white font-semibold" : "text-zinc-300"
              }`}
            >
              {l.code === lang ? "✓ " : ""}
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
