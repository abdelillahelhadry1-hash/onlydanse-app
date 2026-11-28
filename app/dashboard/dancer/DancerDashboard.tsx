"use client";

import Link from "next/link";
import EventCard from "@/app/components/EventCard";
import SavedEvents from "./SavedEvents";

function Section({
  title,
  subtitle,
  events,
  emptyText,
  emptyHref,
  emptyCta,
}: {
  title: string;
  subtitle?: string;
  events: any[];
  emptyText: string;
  emptyHref: string;
  emptyCta: string;
}) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>
      {events && events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
          <p className="text-sm text-zinc-400">{emptyText}</p>
          <Link
            href={emptyHref}
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {emptyCta}
          </Link>
        </div>
      )}
    </section>
  );
}

export default function DancerDashboard({
  upcoming = [],
  recommended = [],
  city = null,
}: {
  upcoming?: any[];
  recommended?: any[];
  city?: string | null;
}) {
  return (
    <div className="flex flex-col gap-10">
      <SavedEvents />

      <Section
        title={city ? `Upcoming in ${city}` : "Upcoming dance events"}
        subtitle="From your city's scene"
        events={upcoming}
        emptyText={
          city
            ? `No upcoming events listed in ${city} yet. New events are added daily.`
            : "Set your city in your profile to see events near you."
        }
        emptyHref="/events"
        emptyCta="Browse all events"
      />

      <Section
        title="Recommended for you"
        subtitle="Trending across Europe"
        events={recommended}
        emptyText="No recommendations yet. Check back soon."
        emptyHref="/events"
        emptyCta="Explore events"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
          <h3 className="font-semibold text-white">Follow instructors &amp; studios</h3>
          <p className="mt-1.5 text-sm text-zinc-500">
            Following and personalized feeds are coming soon. For now, explore who is teaching
            near you.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/instructors"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
            >
              Instructors
            </Link>
            <Link
              href="/studios"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
            >
              Studios
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
          <h3 className="font-semibold text-white">Organize or teach?</h3>
          <p className="mt-1.5 text-sm text-zinc-500">
            Add the instructor, organizer or studio role to list your own classes and events.
          </p>
          <Link
            href="/onboarding/step3-roles"
            className="mt-4 inline-block rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
          >
            Manage roles
          </Link>
        </div>
      </div>
    </div>
  );
}
