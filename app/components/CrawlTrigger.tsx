"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "./LangProvider";

function DanceWait({ className }: { className?: string }) {
  // Two dancers swaying; animation is off for reduced-motion users.
  return (
    <span aria-hidden="true" className={`od-dance inline-flex items-end gap-1 ${className ?? ""}`}>
      <span className="od-d1">💃</span>
      <span className="od-d2">🕺</span>
      <style>{`
        .od-d1,.od-d2{display:inline-block;font-size:1.4rem;transform-origin:50% 90%;animation:od-sway 1.2s ease-in-out infinite}
        .od-d2{animation-delay:.6s}
        @keyframes od-sway{0%,100%{transform:rotate(-10deg) translateY(0)}50%{transform:rotate(10deg) translateY(-4px)}}
        @media (prefers-reduced-motion:reduce){.od-d1,.od-d2{animation:none}}
      `}</style>
    </span>
  );
}

type State =
  | "idle"
  | "searching"
  | "queued"
  | "none"
  | "unavailable"
  | "quiet";

// When a city search returns almost nothing, ask the server to go look for
// events in that city once, then refresh the page if it found some. The
// server applies its own rate limits; the localStorage guard below just
// avoids re-firing on every page view.
function Trigger({ city, count }: { city: string; count: number }) {
  const router = useRouter();
  const { t } = useLang();
  const [state, setState] = useState<State>("idle");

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
          case "queued":
          case "running":
            setState("queued");
            break;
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

  // Durable queued state: the worker runs on a schedule, so refresh the page
  // data a few times instead of holding a request open.
  useEffect(() => {
    if (state !== "queued") return;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      router.refresh();
      if (n >= 8) window.clearInterval(id);
    }, 45000);
    return () => window.clearInterval(id);
  }, [state, router]);

  if (state === "queued") {
    return (
      <div role="status" aria-live="polite" className="mt-4 flex items-center gap-3 rounded-2xl border border-[#C62744]/30 bg-[#C62744]/10 px-5 py-4 text-sm text-zinc-200">
        <DanceWait />
        {t("ct_queued", { city })}
      </div>
    );
  }

  if (state === "searching") {
    return (
      <div role="status" aria-live="polite" className="mt-4 flex items-center gap-3 rounded-2xl border border-[#C62744]/30 bg-[#C62744]/10 px-5 py-4 text-sm text-zinc-200">
        <DanceWait />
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

export default function CrawlTrigger({ city, count }: { city: string; count: number }) {
  const { t } = useLang();
  return (
    <>
      <Trigger city={city} count={count} />
      {count < 3 && (
        <Link href={`/subscribe?city=${encodeURIComponent(city)}`} className="mt-3 block text-sm font-medium text-[#ff6b86] hover:underline">
          {t("ct_notify", { city })}
        </Link>
      )}
    </>
  );
}
