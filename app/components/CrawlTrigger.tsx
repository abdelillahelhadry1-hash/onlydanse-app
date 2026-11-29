"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "./LangProvider";

function Spinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className ?? ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
    </svg>
  );
}

type State =
  | "idle"
  | "searching"
  | "none"
  | "unavailable"
  | "quiet";

// When a city search returns almost nothing, ask the server to go look for
// events in that city once, then refresh the page if it found some. The
// server applies its own rate limits; the localStorage guard below just
// avoids re-firing on every page view.
export default function CrawlTrigger({ city, count }: { city: string; count: number }) {
  const router = useRouter();
  const { t } = useLang();
  const [state, setState] = useState<State>("idle");
  const [added, setAdded] = useState(0);

  useEffect(() => {
    const name = city.trim();
    if (!name || count >= 3 || state !== "idle") return;

    const key = `od_crawl_${name.toLowerCase()}`;
    const last = Number(window.localStorage.getItem(key) ?? 0);
    if (Date.now() - last < 60 * 60 * 1000) return; // once per hour per city

    window.localStorage.setItem(key, String(Date.now()));
    setState("searching");

    fetch("/api/crawl-city", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ city: name }),
    })
      .then((r) => r.json())
      .then((data) => {
        switch (data?.status) {
          case "added":
            setAdded(data.inserted ?? 0);
            router.refresh();
            setState("quiet");
            break;
          case "none_found":
          case "no_source":
          case "unknown_city":
            setState("none");
            break;
          case "unavailable":
            setState("unavailable");
            break;
          default:
            // cooldown / rate_limited / busy: checked recently, stay silent
            setState("quiet");
        }
      })
      .catch(() => setState("quiet"));
  }, [city, count, state, router]);

  if (state === "searching") {
    return (
      <div role="status" aria-live="polite" className="mt-4 flex items-center gap-3 rounded-2xl border border-[#C62744]/30 bg-[#C62744]/10 px-5 py-4 text-sm text-zinc-200">
        <Spinner className="w-5 h-5 text-[#C62744]" />
        {t("ct_searching", { city })}
      </div>
    );
  }

  if (state === "none") {
    return (
      <p className="mt-4 text-sm text-zinc-500">
        {t("ct_none", { city })}
      </p>
    );
  }

  if (state === "unavailable") {
    return (
      <p className="mt-4 text-sm text-zinc-500">
        {t("ct_unavailable")}
      </p>
    );
  }

  return null;
}
