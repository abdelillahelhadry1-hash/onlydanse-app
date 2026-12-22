"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";

type State =
  | "idle"
  | "searching"
  | "queued"
  | "none"
  | "unavailable"
  | "quiet";

// Record demand once for sparse city searches. The scheduled worker handles it
// later; do not start a worker or poll the page on behalf of this visitor.
function Trigger({ city, count }: { city: string; count: number }) {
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
  }, [city, count, state]);

  if ((state === "queued" || state === "searching") && count >= 3) return null;

  if (state === "queued") {
    return (
      <p role="status" className="mt-4 text-sm text-zinc-400">
        {t("ct_scheduled", { city })}
      </p>
    );
  }

  if (state === "searching") {
    return (
      <div role="status" aria-live="polite" className="mt-4 flex items-center gap-3 rounded-2xl border border-[#C62744]/30 bg-[#C62744]/10 px-5 py-4 text-sm text-zinc-200">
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
