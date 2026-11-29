"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const CARRIED = ["city", "style_id", "date", "from", "to", "query"];

// A section link (Events, Classes, Festivals, Studios...) that keeps the
// current search with it: city shown in the search box, plus any style/date
// filters in the URL. Used where hooks on search params are unwanted (header).
export default function TabLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        const cur = new URLSearchParams(window.location.search);
        const p = new URLSearchParams();
        for (const k of CARRIED) {
          const v = cur.get(k);
          if (v) p.set(k, v);
        }
        const box = document.querySelector<HTMLInputElement>("input[data-od-city-input]");
        const shown = box?.value.trim();
        if (shown && p.get("city") !== "anywhere") {
          p.set("city", shown);
          document.cookie = `od_city=${encodeURIComponent(shown)}; path=/; max-age=31536000; samesite=lax`;
        }
        const qs = p.toString();
        if (qs) {
          e.preventDefault();
          router.push(`${href}?${qs}`);
        }
      }}
    >
      {children}
    </Link>
  );
}
