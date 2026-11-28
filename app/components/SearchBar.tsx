"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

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

type Suggestion = {
  type: "city" | "category";
  label: string;
  detail?: string;
};

const SAVED_CITY_KEY = "od_city";

export function getSavedCity(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(SAVED_CITY_KEY) ?? "";
}

export function saveCity(city: string) {
  if (typeof window === "undefined" || !city) return;
  window.localStorage.setItem(SAVED_CITY_KEY, city);
}

export default function SearchBar({ hero = false }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeField, setActiveField] = useState<"query" | "city" | null>(null);
  const [locating, setLocating] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Pre-fill the city: visitor's saved choice wins; otherwise fall back to an
  // IP-based guess. Changing the city saves the new choice automatically.
  useEffect(() => {
    const saved = getSavedCity();
    if (saved) {
      setCity(saved);
      return;
    }
    const controller = new AbortController();
    fetch("/api/ip-autofill", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.city) setCity(data.city);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Fetch suggestions from the API
  useEffect(() => {
    const searchTerm = activeField === "city" ? city : query;
    if (!searchTerm || searchTerm.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?query=${encodeURIComponent(searchTerm)}`);
        const data = await res.json();
        if (data.predictions) {
          const newSuggestions: Suggestion[] = data.predictions.map((p: any) => ({
            type: p.types?.includes("locality") ? "city" : "category",
            label: p.structured_formatting?.main_text || p.description,
            detail: p.structured_formatting?.secondary_text,
          }));
          setSuggestions(newSuggestions);
          setShowSuggestions(true);
        }
      } catch (error) {
        console.error("Error fetching suggestions:", error);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, city, activeField]);

  // Close suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = () => {
    saveCity(city.trim());
    const params = new URLSearchParams();
    if (query.trim()) params.append("query", query.trim());
    if (city.trim()) params.append("city", city.trim());
    if (date) params.append("date", date);

    router.push(`/events?${params.toString()}`);
    setShowSuggestions(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleSuggestionClick = (suggestion: Suggestion) => {
    if (suggestion.type === "city") {
      setCity(suggestion.label);
      saveCity(suggestion.label);
    } else {
      setQuery(suggestion.label);
    }
    setShowSuggestions(false);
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
            saveCity(data.city);
          }
        } catch {
          // location lookup failed; leave the field as-is
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <div className={`flex items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-full shadow-2xl shadow-black/30 transition-all hover:bg-white/15 hover:border-white/30 ${
        hero ? "p-2" : "p-1.5"
      }`}>
        {/* Search Query */}
        <div className="flex-1 flex items-center gap-3 px-4 border-r border-white/10">
          <SearchIcon className={`${hero ? "w-5 h-5" : "w-4 h-4"} text-[#C62744] flex-shrink-0`} />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveField("query");
            }}
            onFocus={() => setActiveField("query")}
            onKeyPress={handleKeyPress}
            placeholder="What are you looking for?"
            className={`w-full bg-transparent border-none focus:outline-none text-white placeholder-white/50 ${
              hero ? "text-base py-3" : "text-sm py-2"
            }`}
          />
        </div>

        {/* City */}
        <div className="flex-1 flex items-center gap-3 px-4 border-r border-white/10 relative">
          <MapPinIcon className={`${hero ? "w-5 h-5" : "w-4 h-4"} text-[#C62744] flex-shrink-0`} />
          <input
            type="text"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setActiveField("city");
            }}
            onFocus={() => setActiveField("city")}
            onKeyPress={handleKeyPress}
            placeholder="Choose a city"
            className={`w-full bg-transparent border-none focus:outline-none text-white placeholder-white/50 ${
              hero ? "text-base py-3" : "text-sm py-2"
            }`}
          />
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            title="Use my current location"
            aria-label="Use my current location"
            className="flex-shrink-0 text-white/50 hover:text-[#C62744] transition-colors disabled:opacity-40"
          >
            <NavigationIcon className={`${hero ? "w-4 h-4" : "w-3.5 h-3.5"} ${locating ? "animate-pulse" : ""}`} />
          </button>
        </div>

        {/* Date */}
        <div className="hidden md:flex flex-1 items-center gap-3 px-4">
          <CalendarIcon className={`${hero ? "w-5 h-5" : "w-4 h-4"} text-[#C62744] flex-shrink-0`} />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            onKeyPress={handleKeyPress}
            className={`w-full bg-transparent border-none focus:outline-none text-white placeholder-white/50 [color-scheme:dark] ${
              hero ? "text-base py-3" : "text-sm py-2"
            }`}
          />
        </div>

        {/* Search Button */}
        <button
          onClick={handleSearch}
          className={`bg-[#C62744] hover:bg-[#a01f38] text-white rounded-full font-semibold transition-all hover:scale-105 shadow-lg shadow-[#C62744]/50 ${
            hero ? "px-8 py-3 text-base" : "px-6 py-2 text-sm"
          }`}
        >
          Search
        </button>
      </div>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute top-full left-0 right-0 mt-2 bg-[#151515]/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionClick(suggestion)}
              className="w-full px-6 py-4 flex items-start gap-3 hover:bg-white/5 transition-colors text-left border-b border-white/10 last:border-0"
            >
              {suggestion.type === "city" ? (
                <MapPinIcon className="w-4 h-4 text-[#C62744] mt-0.5 flex-shrink-0" />
              ) : (
                <SearchIcon className="w-4 h-4 text-[#C62744] mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium truncate">{suggestion.label}</div>
                {suggestion.detail && (
                  <div className="text-white/50 text-sm truncate">{suggestion.detail}</div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
