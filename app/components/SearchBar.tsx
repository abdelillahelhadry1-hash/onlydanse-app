"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

type Option = { id: string; name: string; slug: string };

export default function SearchBar({ hero = false }: { hero?: boolean }) {
  const router = useRouter();

  const [city, setCity] = useState("");
  const [styleId, setStyleId] = useState("");
  const [eventTypeId, setEventTypeId] = useState("");
  const [showDatePicker, setShowDatePicker] = useState<false | "menu" | "custom">(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [styles, setStyles] = useState<Option[]>([]);
  const [eventTypes, setEventTypes] = useState<Option[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Dance styles and event types come from the database
  useEffect(() => {
    fetch("/api/taxonomy")
      .then((res) => res.json())
      .then((data) => {
        setStyles(data.styles ?? []);
        setEventTypes(data.eventTypes ?? []);
      })
      .catch(() => {});
  }, []);

  // Default city from the visitor's IP (server-side, matched against known cities)
  useEffect(() => {
    fetch("/api/ip-autofill")
      .then((res) => res.json())
      .then((data) => {
        if (data?.matched?.formatted_name) setCity(data.matched.formatted_name);
        else if (data?.city) setCity(data.city);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    setFrom(today.toISOString().split("T")[0]);
    setTo(nextWeek.toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSuggestions([]);
        setShowDatePicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (city.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    async function fetchCities() {
      try {
        const res = await fetch(`/api/places?input=${encodeURIComponent(city)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return setSuggestions([]);
        const data = await res.json();
        setSuggestions(data.predictions || []);
      } catch (err: any) {
        if (err.name !== "AbortError") setSuggestions([]);
      }
    }
    fetchCities();
    return () => controller.abort();
  }, [city]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (styleId) params.set("style_id", styleId);
    if (eventTypeId) params.set("event_type_id", eventTypeId);
    if (city) params.set("city", city.trim().toLowerCase());
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    router.push(`/events?${params.toString()}`);
  };

  const fieldClass =
    "w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-fuchsia-400/60 transition";

  return (
    <div
      ref={dropdownRef}
      className={`w-full relative z-30 ${
        hero
          ? "rounded-2xl border border-white/10 bg-[#14141F]/80 backdrop-blur-xl p-3 shadow-2xl shadow-black/50"
          : "border-b border-white/10 bg-[#0A0A12]"
      }`}
    >
      <div className={`${hero ? "" : "mx-auto max-w-7xl px-4 sm:px-6 py-3"} flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-center`}>
        <select value={styleId} onChange={(e) => setStyleId(e.target.value)} className={`${fieldClass} md:w-44`}>
          <option value="">Dance style</option>
          {styles.map((s) => (
            <option key={s.id} value={s.id} className="bg-[#14141F]">{s.name}</option>
          ))}
        </select>

        <select value={eventTypeId} onChange={(e) => setEventTypeId(e.target.value)} className={`${fieldClass} md:w-40`}>
          <option value="">Event type</option>
          {eventTypes.map((t) => (
            <option key={t.id} value={t.id} className="bg-[#14141F]">{t.name}</option>
          ))}
        </select>

        <div className="relative w-full md:w-40">
          <button
            onClick={() => setShowDatePicker(showDatePicker === "menu" ? false : "menu")}
            className={`${fieldClass} text-left`}
          >
            {from && to ? `${from.slice(5)} → ${to.slice(5)}` : "Dates"}
          </button>

          {showDatePicker === "menu" && (
            <div className="absolute top-full translate-y-2 z-50 w-48 rounded-xl border border-white/10 bg-[#14141F] p-2 shadow-xl shadow-black/50">
              {[
                { label: "Today", days: 0 },
                { label: "Tomorrow", days: 1 },
                { label: "This week", days: 7 },
              ].map((preset) => (
                <div
                  key={preset.label}
                  className="cursor-pointer rounded-lg p-2 text-sm text-zinc-300 hover:bg-white/10"
                  onClick={() => {
                    const start = new Date();
                    start.setDate(start.getDate() + (preset.days === 7 ? 0 : preset.days));
                    const end = new Date();
                    end.setDate(end.getDate() + preset.days);
                    setFrom(start.toISOString().split("T")[0]);
                    setTo(end.toISOString().split("T")[0]);
                    setShowDatePicker(false);
                  }}
                >
                  {preset.label}
                </div>
              ))}
              <div className="my-1.5 border-t border-white/10" />
              <div
                className="cursor-pointer rounded-lg p-2 text-sm text-zinc-300 hover:bg-white/10"
                onClick={() => setShowDatePicker("custom")}
              >
                Choose dates…
              </div>
            </div>
          )}

          {showDatePicker === "custom" && (
            <div className="absolute top-full translate-y-2 z-50 w-64 rounded-xl border border-white/10 bg-[#14141F] p-4 shadow-xl shadow-black/50">
              <label className="text-xs text-zinc-400">From</label>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${fieldClass} mb-3 [color-scheme:dark]`} />
              <label className="text-xs text-zinc-400">To</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${fieldClass} [color-scheme:dark]`} />
              <button
                onClick={() => setShowDatePicker(false)}
                className="mt-3 w-full rounded-lg bg-fuchsia-600 py-2 text-sm font-semibold text-white hover:bg-fuchsia-500"
              >
                Done
              </button>
            </div>
          )}
        </div>

        <div className="relative w-full md:w-48">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className={fieldClass}
          />
          {suggestions.length > 0 && (
            <div className="absolute top-full translate-y-2 left-0 w-full rounded-xl border border-white/10 bg-[#14141F] shadow-xl shadow-black/50 z-50 overflow-hidden">
              {suggestions.map((item: any, index: number) => (
                <div
                  key={index}
                  onClick={() => {
                    setCity(item.description);
                    setSuggestions([]);
                  }}
                  className="cursor-pointer p-3 text-sm text-zinc-300 hover:bg-white/10"
                >
                  {item.description}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleSearch}
          className="rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-3 text-sm font-bold text-white hover:opacity-90 transition md:w-auto w-full"
        >
          Search
        </button>
      </div>
    </div>
  );
}
