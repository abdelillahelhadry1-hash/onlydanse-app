import { Suspense } from "react";
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { headers } from "next/headers";
import EventCard from "../components/EventCard";
import CrawlTrigger from "../components/CrawlTrigger";
import { pickCity, metroLabel } from "@/lib/cityPref";
import { getEvents, eventTz, formatEventDate } from "@/lib/events";
import EventsMapLoader from "../components/EventsMapLoader";
import { supabaseRead } from "@/lib/supabaseRead";
import { logCitySearch } from "@/lib/logCitySearch";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { ONLINE_ON } from "@/lib/flags";
import OnlineFilters from "../components/OnlineFilters";
import OnlineSchools from "../components/OnlineSchools";
import DateShortcuts from "../components/DateShortcuts";
import Link from "next/link";
import type { Metadata } from "next";
export async function generateMetadata({ searchParams }: { searchParams: { city?: string } }): Promise<Metadata> {
  const c = searchParams?.city?.trim();
  const named = c && c.toLowerCase() !== "anywhere" ? Array.from(c.split(",")[0]).slice(0, 60).join("") : null;
  return pageMeta({
    title: named ? `Dance events in ${named} | OnlyDanse` : "Dance events near you | OnlyDanse",
    description: named ? `Upcoming dance events in ${named}: socials, classes, workshops and festivals, by style and date.` : "Find upcoming salsa, bachata, kizomba and other dance events: socials, classes, workshops and festivals in your city.",
    path: named ? `/events?city=${encodeURIComponent(named)}` : "/events",
  });
}


export default async function EventsPage({
  searchParams,
}: {
  searchParams: {
    query?: string;
    style_id?: string;
    event_type_id?: string;
    city?: string;
    date?: string;
    from?: string;
    to?: string;
    online?: string;
    free?: string;
    view?: string;
  };
}) {
  const { query, style_id } = searchParams;
  // Online view filters by dance style only; ended/cancelled online events are hidden inside getEvents.
  const event_type_id = searchParams.online === "1" ? undefined : searchParams.event_type_id;
  const date = searchParams.online === "1" ? undefined : searchParams.date;
  const from = searchParams.online === "1" ? undefined : searchParams.from;
  const to = searchParams.online === "1" ? undefined : searchParams.to;
  const onlineMode = searchParams.online === "1";
  const lang = getLang();

  // No city in the URL: fall back to the visitor's IP-detected city so the
  // results page automatically shows what is on near them.
  const city = onlineMode ? undefined : pickCity(searchParams.city) ?? undefined;

  await logCitySearch(searchParams.city);

  // A single picked date means "that whole day".
  const dayFrom = date ? `${date}T00:00:00` : null;
  const dayTo = date ? `${date}T23:59:59` : null;

  const filters = {
    query: query ?? null,
    style_id: style_id ?? null,
    event_type_id: event_type_id ?? null,
    city: city ?? null,
    online: onlineMode,
    free: searchParams.free === "1",
  };
  const inRange = await getEvents({ ...filters, from: from ?? dayFrom, to: to ?? dayTo });
  // Nothing in the chosen dates (the default is "this week"): show the
  // city's next upcoming events instead of a dead end, clearly labelled.
  const hadRange = !!(from || to || date);
  const later = inRange.length === 0 && hadRange && city ? await getEvents({ ...filters, from: null, to: null }) : [];
  const widened = later.length > 0;
  const events = widened ? later : inRange;
  // Dates were picked (the search box defaults to "This week") and there are more upcoming events outside them:
  // say so and offer the full list, so a short list never looks like missing events.
  const rangePicked = !!(searchParams.from || searchParams.to || searchParams.date) && !onlineMode;
  let totalUpcoming = 0;
  if (rangePicked && !widened && city && inRange.length > 0) {
    totalUpcoming = (await getEvents({ ...filters, from: null, to: null, limit: 200 })).length;
  }
  const allHref = (() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) if (v && !["from", "to", "date", "when"].includes(k)) p.set(k, String(v));
    return `/events?${p.toString()}`;
  })();

  let styleName: string | null = null;
  if (style_id) {
    const { data } = await supabaseRead().from("styles").select("name").eq("id", style_id).maybeSingle();
    styleName = data?.name ?? null;
  }

  let onlineStyles: any[] = [];
  let onlineTypes: any[] = [];
  if (onlineMode) {
    const sb = supabaseRead();
    const [s, t] = await Promise.all([
      sb.from("styles").select("id, name").order("name"),
      sb.from("event_types").select("id, name").order("name"),
    ]);
    onlineStyles = s.data ?? [];
    onlineTypes = t.data ?? [];
  }

  const cityLabel = city ? await metroLabel(city) : null;

  // The Near you / Online pills carry the search the visitor already made, so
  // going Online and back lands on the same list (same dates, same city).
  const keep = new URLSearchParams();
  for (const k of ["city", "from", "to", "date", "when", "style_id", "event_type_id", "query", "free"] as const) {
    const v = (searchParams as Record<string, string | undefined>)[k];
    if (v) keep.set(k, v);
  }
  const nearHref = keep.toString() ? `/events?${keep.toString()}` : "/events";
  const mapMode = searchParams.view === "map" && !onlineMode;
  const viewHref = (v: "list" | "map") => { const q = new URLSearchParams(keep); if (v === "map") q.set("view", "map"); return `/events?${q.toString()}`; };
  const points = (events as any[])
    .filter((e) => e.venues?.lat != null && e.venues?.lng != null)
    .map((e) => ({ id: e.id, name: e.name, when: formatEventDate(e.start_time, eventTz(e), !!e.is_online), venue: e.venues?.name ?? "", lat: Number(e.venues.lat), lng: Number(e.venues.lng) }));
  const onlineHref = keep.toString() ? `/events?online=1&${keep.toString()}` : "/events?online=1";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {(ONLINE_ON || onlineMode) && (
        <div className="mb-5 flex gap-2">
          <Link href={nearHref} className={`rounded-full border px-4 py-1.5 text-sm ${!onlineMode ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>
            {translate(lang, "ev_nearby_tab")}
          </Link>
          <Link href={onlineHref} className={`rounded-full border px-4 py-1.5 text-sm ${onlineMode ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>
            {translate(lang, "ev_online_tab")}
          </Link>
        </div>
      )}
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        {onlineMode ? translate(lang, "ev_online_title") : styleName
          ? cityLabel
            ? translate(lang, "ev_style_city", { style: styleName, city: cityLabel })
            : translate(lang, "ev_style_events", { style: styleName })
          : cityLabel
          ? translate(lang, "ev_title_city", { city: cityLabel })
          : translate(lang, "nav_events")}
      </h1>
      {onlineMode && <OnlineFilters styles={onlineStyles} types={onlineTypes} />}
      {!onlineMode && city && <Suspense fallback={null}><DateShortcuts /></Suspense>}
      <p className="mt-4 text-sm text-zinc-500">
        {translate(lang, events.length === 1 ? "ev_count_one" : "ev_count_many", { n: String(events.length) })}
        {totalUpcoming > events.length && (
          <>
            {" · "}{translate(lang, "ev_range_note")}{" "}
            <Link href={allHref} className="font-medium text-[#ff6b86] hover:underline">
              {translate(lang, "ev_range_all", { n: String(totalUpcoming) })}
            </Link>
          </>
        )}
      </p>

      {!onlineMode && ["lisbon", "porto"].includes((cityLabel ?? "").toLowerCase()) && (
        <p className="mt-3 text-sm"><Link href={`/weekend/${(cityLabel ?? "").toLowerCase()}`} className="font-medium text-fuchsia-300 hover:underline">{translate(lang, "wk_link", { city: cityLabel ?? "" })} →</Link></p>
      )}

      {city && <CrawlTrigger key={city.toLowerCase()} city={city} count={events.length} />}

      {widened && city && (
        <p className="mt-4 rounded-xl border border-white/10 bg-[#14141F] px-4 py-3 text-sm text-zinc-300">
          {translate(lang, "ev_widened", { city: cityLabel ?? city })}
        </p>
      )}

      {onlineMode && events.length === 0 && <OnlineSchools styleName={styleName} />}
      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          {onlineMode && !query && !style_id && !event_type_id && !from && !to && !date ? (
            <>
              <p className="text-lg font-semibold text-white">{translate(lang, "ev_online_empty")}</p>
              <p className="mt-2 text-sm text-zinc-500">{translate(lang, "ev_online_empty_sub")}</p>
              <Link href="/dashboard" className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90">
                {translate(lang, "ev_online_publish")}
              </Link>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-white">{translate(lang, "ev_empty")}</p>
              <p className="mt-2 text-sm text-zinc-500">{translate(lang, "ev_empty_sub")}</p>
            </>
          )}
        </div>
      ) : (
        <>
          {!onlineMode && (
            <div className="mt-6 flex gap-2">
              <Link href={viewHref("list")} className={`rounded-full border px-4 py-1.5 text-sm ${!mapMode ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>{translate(lang, "mp_list")}</Link>
              <Link href={viewHref("map")} className={`rounded-full border px-4 py-1.5 text-sm ${mapMode ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-white" : "border-white/15 text-zinc-300 hover:bg-white/5"}`}>{translate(lang, "mp_map")}</Link>
            </div>
          )}
          {mapMode ? (
            <>
              <EventsMapLoader points={points} t={{ near: translate(lang, "mp_near"), locating: translate(lang, "mp_locating"), denied: translate(lang, "mp_denied"), km: translate(lang, "mp_km", { d: "{d}" }), open: translate(lang, "mp_open") }} />
              {events.length > points.length && <p className="mt-3 text-sm text-zinc-500">{translate(lang, "mp_nopin", { n: String(events.length - points.length) })}</p>}
            </>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((event: any) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </>
      )}
      {onlineMode && events.length > 0 && <OnlineSchools styleName={styleName} />}
    </div>
  );
}
