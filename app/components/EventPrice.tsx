"use client";

import { useEffect, useState } from "react";
import { formatEventPrice } from "@/lib/events";
import { useLang } from "./LangProvider";

const PREF_KEY = "od_currency";

export function getPreferredCurrency(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(PREF_KEY) ?? "";
}

export function setPreferredCurrency(code: string) {
  if (typeof window === "undefined") return;
  if (code) window.localStorage.setItem(PREF_KEY, code);
  else window.localStorage.removeItem(PREF_KEY);
}

const rateCache: Record<string, Promise<Record<string, number>>> = {};
function getRates(base: string): Promise<Record<string, number>> {
  if (!rateCache[base]) {
    rateCache[base] = fetch(`/api/rates?base=${base}`)
      .then((r) => r.json())
      .then((d) => d.rates ?? {})
      .catch(() => ({}));
  }
  return rateCache[base];
}

// Shows the event's own currency. When the visitor picked a different
// display currency (dashboard preference), adds an approximate conversion
// marked with "~" - rates are daily reference rates, not payment quotes.
export default function EventPrice({ event, className }: { event: any; className?: string }) {
  const { lang } = useLang();
  const original = formatEventPrice(event, lang);
  const [converted, setConverted] = useState<string | null>(null);

  useEffect(() => {
    const pref = getPreferredCurrency();
    const cur = event?.currency ?? "EUR";
    const amount = event?.price_min ?? event?.price_max;
    if (!pref || pref === cur || amount == null || Number(amount) === 0) return;
    getRates(cur).then((rates) => {
      const rate = rates[pref];
      if (!rate) return;
      const fmt = (n: number) =>
        new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: pref,
          maximumFractionDigits: 0,
        }).format(n);
      const min = event.price_min;
      const max = event.price_max;
      const text =
        min != null && max != null && Number(max) > Number(min)
          ? `~${fmt(Number(min) * rate)} – ${fmt(Number(max) * rate)}`
          : `~${fmt(Number(amount) * rate)}`;
      setConverted(text);
    });
  }, [event]);

  if (!original && !converted) return null;

  return (
    <span className={className} title={converted ? "Approximate conversion (daily reference rate)" : undefined}>
      {original}
      {converted && <span className="opacity-80"> · {converted}</span>}
    </span>
  );
}
