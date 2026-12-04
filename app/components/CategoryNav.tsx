"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";
import { carriedParams } from "@/lib/carry";
import type { DictKey } from "@/lib/i18n";
import { ONLINE_ON } from "@/lib/flags";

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
        {categories.flatMap((cat) => {
          const onlineView = pathname.startsWith("/events") && searchParams.get("online") === "1";
          const active = pathname.startsWith(cat.href) && !(cat.href === "/events" && onlineView);
          const onlineLink =
            ONLINE_ON && cat.href === "/events" ? (
              <Link
                key="online"
                href="/events?online=1"
                className={`text-sm font-medium whitespace-nowrap transition-colors ${
                  onlineView
                    ? "text-transparent bg-gradient-to-r from-rose-400 to-amber-300 bg-clip-text border-b-2 border-fuchsia-400 pb-0.5"
                    : "text-zinc-500 hover:text-white"
                }`}
              >
                {t("ev_online")}
              </Link>
            ) : null;
          const main = (
            <Link
              key={cat.href}
              href={qs ? `${cat.href}?${qs}` : cat.href}
              onClick={(e) => {
                const p = carriedParams();
                const next = p.toString();
                if (next !== qs) {
                  e.preventDefault();
                  router.push(next ? `${cat.href}?${next}` : cat.href);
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
          return onlineLink ? [main, onlineLink] : [main];
        })}
      </div>
    </nav>
  );
}
