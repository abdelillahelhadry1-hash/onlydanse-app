export const dynamic = "force-dynamic";

import EventCard from "../components/EventCard";
import { getEvents } from "@/lib/events";

export default async function ClassesPage() {
  const events = await getEvents({ type_slug: "class", limit: 48 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Dance classes</h1>
      <p className="mt-2 text-sm text-zinc-500">Weekly classes and courses near you.</p>

      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">No classes listed yet</p>
          <p className="mt-2 text-sm text-zinc-500">
            We are collecting classes in your area. Teach?{" "}
            <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">List your class</a>.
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
