import Link from "next/link";
import EventArt from "./EventArt";
import { eventImage, eventStyles, eventTz, formatEventDate } from "@/lib/events";

export default function FeaturedEventCard({ event }: { event: any }) {
  if (!event?.id) return null;

  const image = eventImage(event);

  return (
    <Link
      href={`/events/${event.id}`}
      className="group block min-w-[240px] max-w-[240px] overflow-hidden rounded-2xl border border-white/10 bg-[#14141F] hover:border-fuchsia-400/40 transition"
    >
      <div className="relative h-32 w-full overflow-hidden">
        {image ? (
          <img src={image} alt={event.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <EventArt styleSlug={eventStyles(event)[0]?.slug} name={event.name} />
        )}
      </div>
      <div className="p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-fuchsia-400">
          {formatEventDate(event.start_time, eventTz(event), !!event.is_online)}
        </p>
        <h3 className="mt-1 text-sm font-semibold text-white leading-snug line-clamp-2">{event.name}</h3>
        <p className="mt-1 text-xs text-zinc-500 line-clamp-1">{event.is_online ? "Online" : event.cities?.formatted_name ?? ""}</p>
      </div>
    </Link>
  );
}
