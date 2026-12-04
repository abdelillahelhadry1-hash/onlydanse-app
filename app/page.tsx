export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import Link from "next/link";
import { geoFromHeaders } from "@/lib/geo";
import { pickCity } from "@/lib/cityPref";
import { getEvents } from "@/lib/events";
import { supabaseRead } from "@/lib/supabaseRead";
import SearchBar from "./components/SearchBar";
import { ONLINE_ON } from "@/lib/flags";
import HorizontalScroller from "./components/HorizontalScroller";
import FeaturedEventCard from "./components/FeaturedEventCard";
import CrawlTrigger from "./components/CrawlTrigger";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { visiblePosts } from "@/lib/blog/posts";

const STYLE_GRADIENTS = [
  "from-rose-500 to-amber-400",
  "from-fuchsia-500 to-indigo-500",
  "from-violet-500 to-fuchsia-400",
  "from-orange-500 to-pink-500",
  "from-amber-400 to-rose-500",
  "from-indigo-500 to-fuchsia-500",
];

export default async function HomePage() {
  // Visitor's saved city (same as the search box) wins over IP detection.
  const geo = { ...geoFromHeaders(headers()), city: pickCity(null) };
  const lang = getLang();

  const supabase = supabaseRead();
  const [{ data: styles }, { data: studios }] = await Promise.all([
    supabase.from("styles").select("id, name, slug").order("name"),
    supabase.from("studios").select("user_id, studio_name, city_id").limit(8),
  ]);

  // City-specific events first, fall back to anything upcoming. Keep the
  // city's own count so the crawl trigger fires even when we fall back to
  // global events for an empty IP-detected city.
  let cityLabel: string | null = null;
  let cityEventCount = 0;
  let events: any[] = [];
  if (geo.city) {
    const { data: cityRows } = await supabase
      .from("cities")
      .select("formatted_name")
      .or(`city_name.ilike.${geo.city},formatted_name.ilike.${geo.city}`)
      .limit(1);
    events = await getEvents({ city: geo.city, limit: 12 });
    cityEventCount = events.length;
    if (events.length && cityRows?.[0]) cityLabel = cityRows[0].formatted_name;
  }
  if (!events.length) {
    events = await getEvents({ limit: 12 });
    cityLabel = null;
  }

  const festivals = await getEvents({ type_slug: "festival", limit: 8 });

  // Extra home sections, all derived from one pull of the same city (or
  // global) events: no invented data, just different cuts of real listings.
  const pool: any[] = cityEventCount
    ? await getEvents({ city: geo.city, limit: 120 })
    : await getEvents({ limit: 120 });
  const now = new Date();
  const dow = now.getDay(); // 0 Sun .. 6 Sat
  const wkStart = new Date(now);
  if (dow >= 1 && dow <= 4) wkStart.setDate(now.getDate() + (5 - dow)); // next Friday
  if (dow >= 1 && dow <= 4) wkStart.setHours(0, 0, 0, 0);
  const wkEnd = new Date(now);
  wkEnd.setDate(now.getDate() + ((7 - dow) % 7)); // this/next Sunday
  wkEnd.setHours(23, 59, 59, 999);
  const weekend = pool
    .filter((e) => {
      const t = new Date(e.start_time).getTime();
      return t >= Math.max(wkStart.getTime(), now.getTime()) && t <= wkEnd.getTime();
    })
    .slice(0, 12);
  const BEGINNER = /beginner|intro|d[eé]butant|principiante|inicia[cç]|initiation|anf[aä]nger|absolute|first[- ]time/i;
  const beginner = pool
    .filter((e) => BEGINNER.test(`${e.name ?? ""} ${e.description ?? ""}`.slice(0, 600)))
    .slice(0, 12);
  const shownIds = new Set([...events.map((e: any) => e.id), ...weekend.map((e: any) => e.id)]);
  const fresh = [...pool]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .filter((e) => !shownIds.has(e.id))
    .slice(0, 12);
  const onlineEvents: any[] = ONLINE_ON ? await getEvents({ online: true, limit: 12 }) : [];
  const blogPosts = visiblePosts(false).slice(0, 3);
  const loc = cityLabel ?? null;

  return (
    <div className="pb-10">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-fuchsia-600/25 blur-[140px]" />
        <div className="pointer-events-none absolute top-20 left-1/4 h-72 w-72 rounded-full bg-rose-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute top-24 right-1/4 h-72 w-72 rounded-full bg-amber-400/15 blur-[120px]" />

        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 pt-16 pb-14 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-fuchsia-400">
            {translate(lang, "hero_kicker")}
          </p>
          <h1 className="mt-4 text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.05]">
            {translate(lang, "hero_title_a")}{" "}
            <span className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 bg-clip-text text-transparent">
              {translate(lang, "hero_title_b")}
            </span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-zinc-400 max-w-xl mx-auto">
            {translate(lang, "hero_sub")}
          </p>

          <div className="mt-8 text-left">
            <SearchBar hero />
          </div>

          {geo.city && (
            <div className="mt-2 text-center">
              <CrawlTrigger key={String(geo.city).toLowerCase()} city={geo.city} count={cityEventCount} />
            </div>
          )}

          <p className="mt-4 text-center text-sm text-zinc-400">
            <Link href="/dashboard" className="underline decoration-white/30 underline-offset-4 hover:text-white">
              {translate(lang, "pub_cta")}
            </Link>
          </p>

          {styles && styles.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {styles.slice(0, 8).map((s) => (
                <Link
                  key={s.id}
                  href={`/events?style_id=${s.id}`}
                  className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-fuchsia-400/50 hover:text-white transition"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trending */}
      {events.length > 0 && (
        <HorizontalScroller
          title={cityLabel ? translate(lang, "trending_in", { city: cityLabel }) : translate(lang, "trending")}
          seeAllHref="/events"
          seeAllLabel={translate(lang, "see_all")}
        >
          {events.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* This weekend */}
      {weekend.length > 0 && (
        <HorizontalScroller
          title={loc ? translate(lang, "home_weekend_in", { city: loc }) : translate(lang, "home_weekend")}
          seeAllHref="/events"
          seeAllLabel={translate(lang, "see_all")}
        >
          {weekend.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* Beginner friendly */}
      {beginner.length > 0 && (
        <HorizontalScroller title={translate(lang, "home_beginner")} seeAllHref="/events?query=beginner" seeAllLabel={translate(lang, "see_all")}>
          {beginner.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* Newly added */}
      {fresh.length > 0 && (
        <HorizontalScroller
          title={loc ? translate(lang, "home_new_in", { city: loc }) : translate(lang, "home_new")}
          seeAllHref="/events"
          seeAllLabel={translate(lang, "see_all")}
        >
          {fresh.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* Online events (only when switched on and some exist) */}
      {onlineEvents.length > 0 && (
        <HorizontalScroller title={translate(lang, "ev_online_tab")} seeAllHref="/events?online=1" seeAllLabel={translate(lang, "see_all")}>
          {onlineEvents.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* Festivals */}
      {festivals.length > 0 && (
        <HorizontalScroller title={translate(lang, "home_fest")} seeAllHref="/festivals" seeAllLabel={translate(lang, "see_all")}>
          {festivals.map((event: any) => (
            <FeaturedEventCard key={event.id} event={event} />
          ))}
        </HorizontalScroller>
      )}

      {/* From the blog */}
      {blogPosts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{translate(lang, "home_blog")}</h2>
            <Link href="/blog" className="text-sm font-medium text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
              {translate(lang, "blog_back")} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {blogPosts.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group rounded-2xl border border-white/10 bg-[#14141F] overflow-hidden hover:border-fuchsia-400/40 transition-colors">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.cover} alt={p.coverAlt} width={1200} height={630} loading="lazy" className="w-full aspect-[1200/630] object-cover" />
                <div className="p-4">
                  <h3 className="text-sm font-semibold leading-snug text-white group-hover:text-fuchsia-200 line-clamp-2">{p.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-500">{translate(lang, "blog_min", { n: String(p.readingMinutes) })}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Browse by style */}
      {styles && styles.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-5">
            {translate(lang, "home_styles")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {styles.map((s, i) => (
              <Link
                key={s.id}
                href={`/events?style_id=${s.id}`}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${STYLE_GRADIENTS[i % STYLE_GRADIENTS.length]} p-[1px] group`}
              >
                <div className="rounded-2xl bg-[#0A0A12]/85 px-4 py-6 group-hover:bg-[#0A0A12]/60 transition">
                  <p className="font-bold text-white">{s.name}</p>
                  <p className="text-xs text-zinc-500 mt-1">{translate(lang, "home_ev_cl")} →</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* For organizers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-fuchsia-600/20 via-[#14141F] to-amber-500/10 p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {translate(lang, "home_org_t")}
          </h2>
          <p className="mt-3 text-zinc-400 max-w-lg mx-auto">
            {translate(lang, "home_org_s")}
          </p>
          <Link
            href="/auth"
            className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-8 py-3 text-sm font-bold text-white hover:opacity-90 transition"
          >
            {translate(lang, "home_org_b")}
          </Link>
        </div>
      </section>

      {/* Studios */}
      {studios && studios.length > 0 && (
        <HorizontalScroller title={translate(lang, "home_studios")} seeAllHref="/studios" seeAllLabel={translate(lang, "see_all")}>
          {studios.map((studio: any) => (
            <div
              key={studio.user_id}
              className="min-w-[240px] rounded-2xl border border-white/10 bg-[#14141F] p-4"
            >
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 flex items-center justify-center font-bold text-white">
                {studio.studio_name?.[0]?.toUpperCase() ?? "S"}
              </div>
              <p className="mt-3 font-semibold text-white">{studio.studio_name}</p>
            </div>
          ))}
        </HorizontalScroller>
      )}
    </div>
  );
}
