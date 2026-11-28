export const dynamic = "force-dynamic";

import EventCard from "../components/EventCard";
import { getEvents } from "@/lib/events";

export default async function WorkshopsPage() {
  const events = await getEvents({ type_slug: "workshop", limit: 48 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Workshops</h1>
      <p className="mt-2 text-sm text-zinc-500">Intensives, bootcamps and masterclasses.</p>

      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">No workshops listed yet</p>
          <p className="mt-2 text-sm text-zinc-500">We add new workshops as we find them.</p>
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
