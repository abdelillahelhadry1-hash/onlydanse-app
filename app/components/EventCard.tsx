"use client";

import Link from "next/link";
import { eventImage, eventStyles, eventTz, formatEventDate, formatEventPrice } from "@/lib/events";
import SaveEventButton from "./SaveEventButton";
import EventPrice from "./EventPrice";
import { useLang } from "./LangProvider";

const GRADIENTS = [
  "from-rose-500/80 to-amber-400/80",
  "from-fuchsia-500/80 to-indigo-500/80",
  "from-amber-400/80 to-rose-500/80",
  "from-violet-500/80 to-fuchsia-400/80",
  "from-orange-500/80 to-pink-500/80",
];

export default function EventCard({ event }: { event: any }) {
  const { lang, t } = useLang();
  if (!event?.id) return null;

  const image = eventImage(event);
  const styles = eventStyles(event);
  const price = formatEventPrice(event, lang);
  const gradient = GRADIENTS[(event.name?.length ?? 0) % GRADIENTS.length];

  return (
    <div className="relative">
      <SaveEventButton eventId={event.id} />
      <Link
        href={`/events/${event.id}`}
        className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#14141F] hover:border-fuchsia-400/40 hover:shadow-lg hover:shadow-fuchsia-500/10 transition"
      >
      <div className="relative h-44 w-full overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={event.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className={`h-full w-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
            <span className="text-5xl font-black text-white/40">
              {event.name?.[0]?.toUpperCase() ?? "?"}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        {price && (
          <EventPrice
            event={event}
            className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur"
          />
        )}
      </div>

      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-fuchsia-400">
          {formatEventDate(event.start_time, eventTz(event), !!event.is_online)}
        </p>
        <h3 className="mt-1.5 font-semibold text-white leading-snug line-clamp-2">
          {(event as any).cancelled && <span className="mr-1.5 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-300">{t("og_cancelled")}</span>}
          {event.name}
        </h3>
        <p className="mt-1 text-sm text-zinc-500 line-clamp-1">
          {event.venues?.name ? `${event.venues.name} · ` : ""}
          {event.is_online ? t("ev_online") : event.cities?.formatted_name ?? "Location TBA"}
        </p>
        {styles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {styles.slice(0, 3).map((s) => (
              <span key={s.id} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-400">
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>
      </Link>
    </div>
  );
}
