"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function Spinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className ?? ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
    </svg>
  );
}

// When a city search returns almost nothing, ask the server to go look for
// events in that city once, then refresh the page if it found some. The
// server applies its own rate limits; the localStorage guard below just
// avoids re-firing on every page view.
export default function CrawlTrigger({ city, count }: { city: string; count: number }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "searching" | "done" | "quiet">("idle");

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
        if (data?.status === "added" && data.inserted > 0) {
          setState("done");
          router.refresh();
        } else {
          setState("quiet");
        }
      })
      .catch(() => setState("quiet"));
  }, [city, count, state, router]);

  if (state === "searching") {
    return (
      <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-zinc-400">
        <Spinner className="w-4 h-4 text-[#C62744]" />
        Looking for more events in {city}…
      </div>
    );
  }

  return null;
}
