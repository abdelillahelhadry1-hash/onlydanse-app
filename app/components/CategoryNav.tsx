"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";
import type { DictKey } from "@/lib/i18n";

// Filters that make sense on every tab. The chosen city (and any style,
// date or text filters) rides along when switching between Events, Classes,
// Workshops etc., so a search in one tab stays put in the others.
const CARRIED_PARAMS = ["city", "style_id", "date", "from", "to", "query"];

export default function CategoryNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useLang();
  const router = useRouter();

  const carried = new URLSearchParams();
  for (const key of CARRIED_PARAMS) {
    const value = searchParams.get(key);
    if (value) carried.set(key, value);
  }
  const qs = carried.toString();

  const categories: { key: DictKey; href: string }[] = [
    { key: "nav_events", href: "/events" },
    { key: "nav_classes", href: "/classes" },
    { key: "nav_workshops", href: "/workshops" },
    { key: "nav_festivals", href: "/festivals" },
    { key: "nav_instructors", href: "/instructors" },
    { key: "nav_studios", href: "/studios" },
  ];

  return (
    <nav className="w-full border-b border-white/10 bg-[#0A0A12]/90 backdrop-blur sticky top-16 z-30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-12 flex items-center justify-center gap-6 overflow-x-auto">
        {categories.map((cat) => {
          const active = pathname.startsWith(cat.href);
          return (
            <Link
              key={cat.href}
              href={qs ? `${cat.href}?${qs}` : cat.href}
              onClick={(e) => {
                // The search box and the results must always agree: whatever
                // city the box shows right now goes with the click.
                const box = document.querySelector<HTMLInputElement>("input[data-od-city-input]");
                const shown = box?.value.trim();
                if (shown && searchParams.get("city") !== "anywhere" && shown !== searchParams.get("city")) {
                  e.preventDefault();
                  const p = new URLSearchParams(qs);
                  p.set("city", shown);
                  document.cookie = `od_city=${encodeURIComponent(shown)}; path=/; max-age=31536000; samesite=lax`;
                  router.push(`${cat.href}?${p.toString()}`);
                }
              }}
              className={`text-sm font-medium whitespace-nowrap transition-colors ${
                active
                  ? "text-transparent bg-gradient-to-r from-rose-400 to-amber-300 bg-clip-text border-b-2 border-fuchsia-400 pb-0.5"
                  : "text-zinc-500 hover:text-white"
              }`}
            >
              {t(cat.key)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
