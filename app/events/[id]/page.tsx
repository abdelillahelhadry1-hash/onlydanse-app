export const dynamic = "force-dynamic";
export const revalidate = 0;

import type { Metadata } from "next";
import Link from "next/link";
import { getEventById, eventStyles, formatEventDate, formatEventPrice } from "@/lib/events";
import EventPrice from "@/app/components/EventPrice";
import ReportButton from "@/app/components/ReportButton";

export async function generateMetadata(props: {
  params: { id: string };
}): Promise<Metadata> {
  const event = await getEventById(props.params.id);
  if (!event) {
    return { title: "Event not found | OnlyDanse" };
  }
  return {
    title: `${event.name} | OnlyDanse`,
    description: event.description?.slice(0, 160) ?? "",
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventById(params.id);

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">Event not found</h1>
        <p className="mt-2 text-zinc-500">
          This event doesn&apos;t exist or may have been removed.
        </p>
        <Link href="/events" className="mt-6 inline-block text-fuchsia-400 hover:text-fuchsia-300">
          ← Back to events
        </Link>
      </div>
    );
  }

  const images: string[] = (event.event_images ?? [])
    .map((img: any) => img.image_url)
    .filter(Boolean);
  const heroImage = images[0] ?? null;
  const styles = eventStyles(event);
  const price = formatEventPrice(event);

  return (
    <div className="pb-20">
      <div className="max-w-3xl mx-auto px-4 pt-6">
        <Link href="/events" className="text-sm text-fuchsia-400 hover:text-fuchsia-300">
          ← Back to events
        </Link>
      </div>

      <div
        className="mt-4 w-full h-72 bg-cover bg-center flex items-end"
        style={{
          backgroundImage: heroImage
            ? `url(${heroImage})`
            : "linear-gradient(to bottom right, #d946ef55, #f59e0b44)",
        }}
      >
        <div className="w-full bg-gradient-to-t from-black/80 to-transparent px-4 py-8">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">{event.name}</h1>
            <p className="mt-1 text-zinc-300">
              {event.cities?.formatted_name ?? "Location TBA"} ·{" "}
              {formatEventDate(event.start_time, event.cities?.timezone)}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {styles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {styles.map((s) => (
              <span key={s.id} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
                {s.name}
              </span>
            ))}
          </div>
        )}

        {event.description && (
          <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{event.description}</p>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-5 space-y-3 text-sm">
          <p className="text-white font-medium">
            {formatEventDate(event.start_time, event.cities?.timezone)}
            {event.end_time ? ` → ${formatEventDate(event.end_time, event.cities?.timezone)}` : ""}
          </p>
          <p className="text-zinc-400">
            <span className="text-zinc-200 font-medium">City:</span>{" "}
            {event.cities?.formatted_name ?? "TBA"}
          </p>
          {(event.venues?.name || event.venues?.address) && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">Venue:</span>{" "}
              {event.venues?.name ?? ""}
              {event.venues?.address ? ` — ${event.venues.address}` : ""}
            </p>
          )}
          {event.organizers?.name && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">Organizer:</span>{" "}
              {event.organizers.name}
            </p>
          )}
          {event.event_types?.name && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">Type:</span>{" "}
              {event.event_types.name}
            </p>
          )}
          {price && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">Price:</span>{" "}
              <EventPrice event={event} />
            </p>
          )}
          {event.external_url && (
            <a
              href={event.external_url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-bold text-white hover:opacity-90 transition"
            >
              Visit event page →
            </a>
          )}
        </div>

        {images.length > 1 && (
          <div className="grid grid-cols-2 gap-4">
            {images.slice(1).map((url) => (
              <img key={url} src={url} alt={event.name} className="rounded-2xl border border-white/10" />
            ))}
          </div>
        )}

        {event.venues?.lat != null && event.venues?.lng != null && (
          <iframe
            width="100%"
            height="250"
            style={{ border: 0, borderRadius: "1rem" }}
            loading="lazy"
            allowFullScreen
            src={`https://www.google.com/maps?q=${event.venues.lat},${event.venues.lng}&z=15&output=embed`}
          />
        )}

        <div className="pt-2 border-t border-white/5">
          <ReportButton eventId={event.id} />
        </div>
      </div>
    </div>
  );
}
