import { headers } from "next/headers";
import Link from "next/link";
import EventCard from "./EventCard";
import CrawlTrigger from "./CrawlTrigger";
import { getEvents } from "@/lib/events";
import { pickCity, metroLabel } from "@/lib/cityPref";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

type TabSearchParams = {
  query?: string;
  style_id?: string;
  city?: string;
  date?: string;
  from?: string;
  to?: string;
};

// Shared body for the Classes / Workshops / Festivals tabs. The selected
// city (and style/date filters) comes from the URL, carried across tabs by
// CategoryNav; with no city in the URL we scope to the visitor's detected
// city, and "everywhere" (city=anywhere) lists the type worldwide.
// CrawlTrigger keeps the on-demand city crawl working from every tab.
export default async function TypeEventsPage({
  typeSlug,
  title,
  subtitle,
  emptyTitle,
  emptyCta,
  browseLabel,
  searchParams,
}: {
  typeSlug: string;
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyCta: React.ReactNode;
  browseLabel: string;
  searchParams: TabSearchParams;
}) {
  const lang = getLang();
  const rawCity = searchParams.city?.trim() ?? "";
  const anywhere = rawCity.toLowerCase() === "anywhere";
  const city = pickCity(searchParams.city);

  const dayFrom = searchParams.date ? `${searchParams.date}T00:00:00` : null;
  const dayTo = searchParams.date ? `${searchParams.date}T23:59:59` : null;

  const events = await getEvents({
    type_slug: typeSlug,
    city,
    query: searchParams.query ?? null,
    style_id: searchParams.style_id ?? null,
    from: searchParams.from ?? dayFrom,
    to: searchParams.to ?? dayTo,
    limit: typeSlug === "festival" ? 120 : 48,
  });

  // Festivals read like a calendar: grouped under month headings with a jump row.
  const byMonth = typeSlug === "festival";
  const monthName = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(new Date(iso));
  const groups: { key: string; label: string; short: string; items: any[] }[] = [];
  if (byMonth) {
    for (const e of events as any[]) {
      const key = String(e.start_time).slice(0, 7);
      let g = groups[groups.length - 1];
      if (!g || g.key !== key) { g = { key, label: monthName(e.start_time, { month: "long", year: "numeric" }), short: monthName(e.start_time, { month: "short" }), items: [] }; groups.push(g); }
      g.items.push(e);
    }
  }

  const cityLabel = city ? await metroLabel(city) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        {cityLabel ? translate(lang, "tp_title_city", { title, city: cityLabel }) : title}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>

      {city && <CrawlTrigger key={city.toLowerCase()} city={city} count={events.length} />}

      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">
            {cityLabel ? translate(lang, "tp_empty_in", { empty: emptyTitle, city: cityLabel }) : emptyTitle}
          </p>
          <p className="mt-2 text-sm text-zinc-500">{emptyCta}</p>
          {city && (
            <Link
              href="?city=anywhere"
              className="mt-4 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300"
            >
              {browseLabel}
            </Link>
          )}
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm text-zinc-500">
            {cityLabel
              ? translate(lang, "tp_found_city", { n: String(events.length), city: cityLabel })
              : translate(lang, "tp_found", { n: String(events.length) })}
          </p>
          {byMonth ? (
            <>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {groups.map((g) => (
                  <a key={g.key} href={`#m-${g.key}`} className="shrink-0 rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-zinc-300 hover:bg-white/5">
                    {g.short} {g.key.slice(2, 4)} <span className="text-zinc-500">· {g.items.length}</span>
                  </a>
                ))}
              </div>
              {groups.map((g) => (
                <section key={g.key} id={`m-${g.key}`} className="scroll-mt-28">
                  <h2 className="mt-8 mb-4 text-lg font-semibold capitalize text-white">{g.label}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {g.items.map((event: any) => <EventCard key={event.id} event={event} />)}
                  </div>
                </section>
              ))}
            </>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((event: any) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
          {city && (
            <p className="mt-6 text-sm text-zinc-500">
              <Link href="?city=anywhere" className="text-fuchsia-400 hover:text-fuchsia-300">
                {browseLabel}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
