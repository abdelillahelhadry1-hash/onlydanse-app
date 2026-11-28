export const dynamic = "force-dynamic";
export const revalidate = 0;

import EventCard from "../components/EventCard";
import CrawlTrigger from "../components/CrawlTrigger";
import { getEvents } from "@/lib/events";
import { supabaseRead } from "@/lib/supabaseRead";
import { logCitySearch } from "@/lib/logCitySearch";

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
  };
}) {
  const { query, style_id, event_type_id, city, date, from, to } = searchParams;

  await logCitySearch(city);

  // A single picked date means "that whole day".
  const dayFrom = date ? `${date}T00:00:00` : null;
  const dayTo = date ? `${date}T23:59:59` : null;

  const events = await getEvents({
    query: query ?? null,
    style_id: style_id ?? null,
    event_type_id: event_type_id ?? null,
    city: city ?? null,
    from: from ?? dayFrom,
    to: to ?? dayTo,
  });

  let styleName: string | null = null;
  if (style_id) {
    const { data } = await supabaseRead().from("styles").select("name").eq("id", style_id).maybeSingle();
    styleName = data?.name ?? null;
  }

  const cityLabel = city
    ? city.trim().replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        {styleName ? `${styleName} events` : "Dance events"}
        {cityLabel ? ` in ${cityLabel}` : ""}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        {events.length} {events.length === 1 ? "event" : "events"} found
      </p>

      {city && <CrawlTrigger city={city} count={events.length} />}

      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">No events found</p>
          <p className="mt-2 text-sm text-zinc-500">
            Try another city, style or date range. We add new events every day.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event: any) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
