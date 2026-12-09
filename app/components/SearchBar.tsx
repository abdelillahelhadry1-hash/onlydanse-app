"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useLang } from "./LangProvider";
import { ONLINE_ON } from "@/lib/flags";

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function NavigationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 11 19-9-9 19-2-8-8-2Z" />
    </svg>
  );
}

interface SearchBarProps {
  hero?: boolean;
}

type Option = { id: string; name: string; slug: string };

type TextSuggestion = {
  kind: "style" | "type";
  id: string;
  name: string;
};

type CitySuggestion = {
  description: string;
  city_name: string;
  country_name?: string | null;
};

const SAVED_CITY_KEY = "od_city";

export function getSavedCity(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(SAVED_CITY_KEY) ?? "";
}

export function saveCity(city: string) {
  if (typeof window === "undefined" || !city) return;
  window.localStorage.setItem(SAVED_CITY_KEY, city);
  document.cookie = `od_city=${encodeURIComponent(city)}; path=/; max-age=31536000; samesite=lax`;
}

export default function SearchBar({ hero = false }: SearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  // Quick date choice: default "This week" per product decision; "custom"
  // uses the native calendar input below.
  const [dateOpt, setDateOpt] = useState<"any" | "today" | "tomorrow" | "weekend" | "week" | "month" | "custom">("week");
  const [styles, setStyles] = useState<Option[]>([]);
  const [eventTypes, setEventTypes] = useState<Option[]>([]);
  const [styleId, setStyleId] = useState("");
  const [eventTypeId, setEventTypeId] = useState("");
  const [online, setOnline] = useState(false);
  const [textSuggestions, setTextSuggestions] = useState<TextSuggestion[]>([]);
  const [citySuggestions, setCitySuggestions] = useState<CitySuggestion[]>([]);
  const { t } = useLang();
  const [activeField, setActiveField] = useState<"query" | "city" | "date" | null>(null);
  const [locating, setLocating] = useState(false);
  // A city the visitor picked or typed themselves sticks across visits; an
  // IP-autofilled guess does not (so detection re-runs next visit).
  const cityChosenManually = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // On the results page the bar mirrors the URL, so searching from the Online
  // view stays in the Online view (and keeps the typed text and filters).
  useEffect(() => {
    if (pathname !== "/events") return;
    let last = "\u0000";
    const sync = () => {
      if (window.location.search === last) return;
      last = window.location.search;
      const p = new URLSearchParams(last);
      setOnline(p.get("online") === "1");
      setQuery(p.get("query") ?? "");
      setStyleId(p.get("style_id") ?? "");
      setEventTypeId(p.get("event_type_id") ?? "");
    };
    sync();
    const id = window.setInterval(sync, 400);
    return () => window.clearInterval(id);
  }, [pathname]);

  // Dance styles + event types for the dropdowns and query suggestions
  useEffect(() => {
    fetch("/api/taxonomy")
      .then((res) => res.json())
      .then((data) => {
        setStyles(data.styles ?? []);
        setEventTypes(data.eventTypes ?? []);
      })
      .catch(() => {});
  }, []);

  // City on load: the city in the URL (a search in progress) wins; then the
  // visitor's own saved choice; otherwise IP detection.
  useEffect(() => {
    const urlCity = new URLSearchParams(window.location.search)
      .get("city")
      ?.trim();
    if (urlCity) {
      setCity(urlCity);
      cityChosenManually.current = true;
      saveCity(urlCity);
      return;
    }
    const saved = getSavedCity();
    if (saved) {
      setCity(saved);
      cityChosenManually.current = true;
      return;
    }
    const controller = new AbortController();
    fetch("/api/ip-autofill", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const detected = data?.matched?.formatted_name ?? data?.city;
        if (detected && !cityChosenManually.current) setCity(detected);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Text-query suggestions: matching dance styles and event types
  useEffect(() => {
    if (activeField !== "query" || query.trim().length < 2) {
      setTextSuggestions([]);
      return;
    }
    const q = query.trim().toLowerCase();
    const styleHits: TextSuggestion[] = styles
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((s) => ({ kind: "style", id: s.id, name: s.name }));
    const typeHits: TextSuggestion[] = eventTypes
      .filter((t) => t.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((t) => ({ kind: "type", id: t.id, name: t.name }));
    setTextSuggestions([...typeHits, ...styleHits].slice(0, 6));
  }, [query, activeField, styles, eventTypes]);

  // City suggestions from 1 letter
  useEffect(() => {
    if (activeField !== "city" || city.trim().length < 1) {
      setCitySuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?input=${encodeURIComponent(city.trim())}`, {
          signal: controller.signal,
        });
        if (!res.ok) return setCitySuggestions([]);
        const data = await res.json();
        setCitySuggestions(data.predictions ?? []);
      } catch {
        // aborted or offline
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [city, activeField]);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setActiveField(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // The date choice as URL params (also published on the container so the
  // section links can carry it without a Search click).
  const dateParams = (): [string, string][] => {
    const out: [string, string][] = [];
    const isoDay = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (dateOpt === "custom" && date) {
      out.push(["date", date]);
    } else if (dateOpt === "today" || dateOpt === "tomorrow") {
      const d = new Date();
      if (dateOpt === "tomorrow") d.setDate(d.getDate() + 1);
      out.push(["date", isoDay(d)]);
    } else if (dateOpt === "weekend") {
      // Friday 00:00 to Sunday 23:59 (if it is already the weekend: from now).
      const now = new Date();
      const dow = now.getDay();
      const start = new Date(now);
      if (dow >= 1 && dow <= 4) { start.setDate(now.getDate() + (5 - dow)); start.setHours(0, 0, 0, 0); }
      const end = new Date(now);
      end.setDate(now.getDate() + ((7 - dow) % 7));
      end.setHours(23, 59, 59, 999);
      out.push(["from", start.toISOString()], ["to", end.toISOString()]);
    } else if (dateOpt === "month") {
      const end = new Date();
      end.setDate(end.getDate() + 30);
      end.setHours(23, 59, 59, 999);
      out.push(["from", new Date().toISOString()], ["to", end.toISOString()]);
    } else if (dateOpt === "week") {
      // "This week" = rolling next 7 days (on a Sunday, "through Sunday" was only today).
      const end = new Date();
      end.setDate(end.getDate() + 7);
      end.setHours(23, 59, 59, 999);
      out.push(["from", new Date().toISOString()], ["to", end.toISOString()]);
    }
    return out;
  };

  const handleSearch = () => {
    if (cityChosenManually.current) saveCity(city.trim());
    const params = new URLSearchParams();
    if (query.trim()) params.append("query", query.trim());
    if (styleId) params.append("style_id", styleId);
    if (eventTypeId) params.append("event_type_id", eventTypeId);
    if (online) params.append("online", "1");
    else if (city.trim()) params.append("city", city.trim());

    // Online search: the default "This week" would hide most online events.
    if (!(online && dateOpt === "week")) for (const [k, v] of dateParams()) params.append(k, v);
    if (online && ["today", "tomorrow", "weekend", "month"].includes(dateOpt)) params.append("when", dateOpt);
    // dateOpt === "any": no date filter

    router.push(`/events?${params.toString()}`);
    setActiveField(null);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  const pickCity = (s: CitySuggestion) => {
    setCity(s.description);
    cityChosenManually.current = true;
    saveCity(s.description);
    setActiveField(null);
  };

  const pickTextSuggestion = (s: TextSuggestion) => {
    if (s.kind === "style") setStyleId(s.id);
    else setEventTypeId(s.id);
    setQuery("");
    setActiveField(null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/nearest-city", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          });
          const data = await res.json();
          if (data?.city) {
            setCity(data.city);
            cityChosenManually.current = true;
            saveCity(data.city);
          }
        } catch {
          // lookup failed; leave the field as-is
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  const inputClass = `w-full bg-transparent border-none focus:outline-none text-white placeholder-white/50 ${
    hero ? "text-base py-3" : "text-sm py-2"
  }`;
  const iconClass = `${hero ? "w-5 h-5" : "w-4 h-4"} text-[#C62744] flex-shrink-0`;
  const selectClass = `bg-transparent border-none focus:outline-none text-white ${
    hero ? "text-base py-3" : "text-sm py-2"
  } w-full [&>option]:bg-[#151515] [&>option]:text-white`;

  return (
    <div ref={containerRef} data-od-dates={JSON.stringify(dateParams())} className={`relative w-full max-w-6xl mx-auto ${hero ? "" : "px-4 sm:px-6"}`}>
      <div className="relative">
      <div
        className={`flex flex-wrap lg:flex-nowrap items-stretch lg:items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl lg:rounded-full shadow-2xl shadow-black/30 transition-all hover:bg-white/15 hover:border-white/30 ${
          hero ? "p-2" : "p-1.5"
        }`}
      >
        {/* Text query */}
        <div className="flex-1 min-w-[160px] flex items-center gap-3 px-4 border-b lg:border-b-0 lg:border-r border-white/10">
          <SearchIcon className={iconClass} />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveField("query");
            }}
            onFocus={() => setActiveField("query")}
            onKeyPress={handleKeyPress}
            placeholder={t("search_placeholder")}
            className={inputClass}
          />
        </div>

        {/* Dance style */}
        <div className="lg:w-36 flex-shrink-0 flex items-center gap-2 px-4 border-b lg:border-b-0 lg:border-r border-white/10">
          <select
            value={styleId}
            onChange={(e) => setStyleId(e.target.value)}
            className={selectClass}
            aria-label={t("search_dance_style")}
          >
            <option value="">{t("search_dance_style")}</option>
            {styles.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {!online && (<>
        {/* Event type */}
        <div className="lg:w-32 flex-shrink-0 flex items-center gap-2 px-4 border-b lg:border-b-0 lg:border-r border-white/10">
          <select
            value={eventTypeId}
            onChange={(e) => setEventTypeId(e.target.value)}
            className={selectClass}
            aria-label={t("search_event_type")}
          >
            <option value="">{t("search_event_type")}</option>
            {eventTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* City */}
        <div className="flex-1 min-w-[150px] flex items-center gap-3 px-4 border-b lg:border-b-0 lg:border-r border-white/10">
          <MapPinIcon className={iconClass} />
          <input
            type="text"
            data-od-city-input="1"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              cityChosenManually.current = true;
              setActiveField("city");
            }}
            onFocus={(e) => {
              setActiveField("city");
              // Select the detected/saved city so typing replaces it directly,
              // no manual deleting needed.
              e.currentTarget.select();
            }}
            onKeyPress={handleKeyPress}
            placeholder={t("search_city")}
            className={inputClass}
          />
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            title={t("search_use_location")}
            aria-label={t("search_use_location")}
            className="flex-shrink-0 text-white/50 hover:text-[#C62744] transition-colors disabled:opacity-40"
          >
            <NavigationIcon
              className={`${hero ? "w-4 h-4" : "w-3.5 h-3.5"} ${locating ? "animate-pulse" : ""}`}
            />
          </button>
        </div>

        {/* Date: quick options + calendar, default This week */}
        <button
          type="button"
          onClick={() => setActiveField(activeField === "date" ? null : "date")}
          className={`flex w-full lg:w-44 flex-shrink-0 items-center gap-3 px-4 border-t lg:border-t-0 border-white/10 text-left ${
            hero ? "py-3" : "py-2"
          }`}
          aria-label={t("date_choose")}
        >
          <CalendarIcon className={iconClass} />
          <span
            className={`${
              dateOpt === "custom" && date ? "text-white" : "text-white/70"
            } ${hero ? "text-base" : "text-sm"}`}
          >
            {dateOpt === "custom" && date
              ? date
              : dateOpt === "today"
              ? t("date_today")
              : dateOpt === "tomorrow"
              ? t("date_tomorrow")
              : dateOpt === "weekend"
              ? t("date_weekend")
              : dateOpt === "month"
              ? t("date_30d")
              : dateOpt === "any"
              ? t("date_any")
              : t("date_this_week")}
          </span>
        </button>

        </>)}
      </div>

      {/* Query suggestions (styles + event types) */}
      {activeField === "query" && textSuggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#151515]/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50">
          {textSuggestions.map((s) => (
            <button
              key={`${s.kind}-${s.id}`}
              onClick={() => pickTextSuggestion(s)}
              className="w-full px-6 py-3.5 flex items-center gap-3 hover:bg-white/5 transition-colors text-left border-b border-white/10 last:border-0"
            >
              <SearchIcon className="w-4 h-4 text-[#C62744] flex-shrink-0" />
              <span className="text-white font-medium flex-1 truncate">{s.name}</span>
              <span className="text-white/40 text-xs uppercase tracking-wide">
                {s.kind === "style" ? t("search_style_tag") : t("search_event_type")}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Date quick options */}
      {activeField === "date" && (
        <div className="absolute top-full right-0 mt-2 w-72 bg-[#151515]/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50 p-2">
          {(
            [
              ["any", t("date_any")],
              ["today", t("date_today")],
              ["tomorrow", t("date_tomorrow")],
              ["week", t("date_this_week")],
              ["weekend", t("date_weekend")],
              ["month", t("date_30d")],
            ] as const
          ).map(([opt, label]) => (
            <button
              key={opt}
              onClick={() => {
                setDateOpt(opt);
                setActiveField(null);
              }}
              className={`w-full px-4 py-3 flex items-center gap-3 rounded-xl hover:bg-white/5 transition-colors text-left ${
                dateOpt === opt ? "text-[#C62744] font-semibold" : "text-white"
              }`}
            >
              <CalendarIcon className="w-4 h-4 text-[#C62744] flex-shrink-0" />
              <span className={hero ? "text-base" : "text-sm"}>{label}</span>
            </button>
          ))}
          <div className="mt-1 px-4 py-3 border-t border-white/10">
            <label className="block text-white/40 text-xs uppercase tracking-wide mb-2">
              {t("date_pick")}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setDateOpt("custom");
              }}
              aria-label={t("date_pick")}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-[#C62744]/60"
            />
          </div>
        </div>
      )}

      {/* City suggestions */}
      {activeField === "city" && citySuggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#151515]/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50">
          {citySuggestions.map((s, i) => (
            <button
              key={`${s.description}-${i}`}
              onClick={() => pickCity(s)}
              className="w-full px-6 py-3.5 flex items-center gap-3 hover:bg-white/5 transition-colors text-left border-b border-white/10 last:border-0"
            >
              <MapPinIcon className="w-4 h-4 text-[#C62744] flex-shrink-0" />
              <span className="text-white font-medium truncate">{s.description}</span>
            </button>
          ))}
        </div>
      )}
      </div>

      {/* Search: its own button below the bar, not a zone inside it */}
      <button
        onClick={handleSearch}
        className={`mt-3 w-full bg-[#C62744] hover:bg-[#a01f38] text-white rounded-full font-semibold transition-all shadow-lg shadow-[#C62744]/50 ${
          hero ? "px-8 py-3.5 text-base" : "px-6 py-3 text-sm"
        }`}
      >
        {t("search_button")}
      </button>

      {ONLINE_ON && (
        <div className="mt-3 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setOnline((v) => !v)}
            aria-pressed={online}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              online ? "border-fuchsia-400 bg-fuchsia-500/25 text-white" : "border-white/25 bg-white/10 text-white/90 hover:bg-white/15"
            }`}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
            {t("ev_online_tab")}
            {online && <span aria-hidden>✓</span>}
          </button>
          {online && <p className="mt-2 w-full px-4 text-center text-xs text-white/60">{t("ev_online_hint")}</p>}
        </div>
      )}

    </div>
  );
}
