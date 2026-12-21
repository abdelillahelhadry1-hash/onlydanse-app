import { serializeJsonLd } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const revalidate = 0;

import GoingButton from "@/app/components/GoingButton";
import { safeSlice } from "@/lib/seo";
import AddToCalendar from "@/app/components/AddToCalendar";
import { googleCalendarUrl, outlookCalendarUrl, mapsUrl } from "@/lib/calendar";
import ShareButton from "@/app/components/ShareButton";
import { breadcrumbLd } from "@/lib/seo";
import ViewPing from "@/app/components/ViewPing";
import type { Metadata } from "next";
import Link from "next/link";
import { getEvents, getEventByIdForPage, eventStyles, eventTz, formatEventDate, formatEventPrice } from "@/lib/events";
import { sourceCredit } from "@/lib/sourceCredit";
import { SITE_URL } from "@/lib/site";
import EventPrice from "@/app/components/EventPrice";
import ReportButton from "@/app/components/ReportButton";
import ClaimButton from "@/app/components/ClaimButton";
import SaveEventButton from "@/app/components/SaveEventButton";
import EventCard from "@/app/components/EventCard";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

export async function generateMetadata(props: {
  params: { id: string };
}): Promise<Metadata> {
  const event = await getEventByIdForPage(props.params.id);
  if (!event) {
    return { title: "Event not found | OnlyDanse" };
  }
  const city = event.cities?.formatted_name ?? null;
  const when = formatEventDate(event.start_time, eventTz(event));
  const title = `${event.name}${event.is_online ? " (online)" : city ? ` in ${city}` : ""} | OnlyDanse`;
  const description =
    (event.description ? safeSlice(event.description, 160) : undefined) ??
    [event.name, city, when].filter(Boolean).join(" · ");
  const image = event.event_images?.[0]?.image_url ?? null;
  // No event photo: fall back to the site image so shared links still get a preview.
  const shareImage = image ?? `${SITE_URL}/blog/dance-outfits.png`;
  const canonical = `${SITE_URL}/events/${event.id}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "OnlyDanse",
      type: "website",
      images: [{ url: shareImage }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventByIdForPage(params.id);

  if (!event) {
    const lang0 = getLang();
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">{translate(lang0, "ed_not_found")}</h1>
        <p className="mt-2 text-zinc-500">
          {translate(lang0, "ed_not_found_sub")}
        </p>
        <Link href="/events" className="mt-6 inline-block text-fuchsia-400 hover:text-fuchsia-300">
          {translate(lang0, "ed_back")}
        </Link>
      </div>
    );
  }

  const lang = getLang();

  const images: string[] = (event.event_images ?? [])
    .map((img: any) => img.image_url)
    .filter(Boolean);
  const heroImage = images[0] ?? null;
  const styles = eventStyles(event);
  // More of the same style in the same area (same venue first). Skipped when there is nothing to show.
  const similar: any[] = event.city_id && styles[0]
    ? (await getEvents({ city_id: event.city_id, style_id: styles[0].id, online: !!event.is_online, limit: 12 }))
        .filter((e: any) => e.id !== event.id && !e.cancelled)
        .sort((a: any, b: any) => Number(b.venue_id === event.venue_id && !!event.venue_id) - Number(a.venue_id === event.venue_id && !!event.venue_id))
        .slice(0, 4)
    : [];
  const price = formatEventPrice(event, lang);
  const credit = sourceCredit(event.external_url);

  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: event.start_time,
    url: `${SITE_URL}/events/${event.id}`,
    eventStatus: event.cancelled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(event.end_time ? { endDate: event.end_time } : {}),
    ...(event.description ? { description: safeSlice(event.description, 500) } : {}),
    ...(images.length ? { image: images } : {}),
    ...(event.external_url ? { sameAs: event.external_url } : {}),
    location: {
      "@type": "Place",
      name: event.venues?.name ?? event.cities?.formatted_name ?? "TBA",
      ...(event.venues?.address ? { address: event.venues.address } : {}),
      ...(event.venues?.lat != null && event.venues?.lng != null
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: event.venues.lat,
              longitude: event.venues.lng,
            },
          }
        : {}),
    },
    ...(event.organizers?.name
      ? { organizer: { "@type": "Organization", name: event.organizers.name, url: event.organizers.id ? `${SITE_URL}/instructors/${event.organizers.id}` : SITE_URL } }
      : {}),
    ...(price
      ? {
          offers: {
            "@type": "Offer",
            price: event.price_max ?? event.price_min ?? 0,
            priceCurrency: event.currency ?? "EUR",
            availability: "https://schema.org/InStock",
            ...(event.created_at ? { validFrom: event.created_at } : {}),
            ...(event.external_url ? { url: event.external_url } : {}),
          },
        }
      : {}),
  };

  const evUrl = `${SITE_URL}/events/${event.id}`;
  const isOnline = !!event.is_online;
  const tz = eventTz(event);
  if (isOnline) {
    jsonLd.eventAttendanceMode = "https://schema.org/OnlineEventAttendanceMode";
    jsonLd.location = { "@type": "VirtualLocation", url: event.external_url ?? evUrl };
  }
  const where = isOnline
    ? ["Online", event.external_url].filter(Boolean).join(": ")
    : [event.venues?.name, event.venues?.address, event.cities?.formatted_name].filter(Boolean).join(", ");
  const mapLink = isOnline ? null : mapsUrl(event.venues, event.cities?.formatted_name);

  return (
    <div className="pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd([{ name: "OnlyDanse", path: "/" }, { name: "Events", path: "/events" }, { name: event.name, path: `/events/${event.id}` }])) }}
      />
      <div className="max-w-3xl mx-auto px-4 pt-6 flex items-center justify-between gap-3">
        <Link href="/events" className="text-sm text-fuchsia-400 hover:text-fuchsia-300">
          {translate(lang, "ed_back")}
        </Link>
        <ShareButton url={`${SITE_URL}/events/${event.id}`} name={event.name} />
      </div>

      <div
        className="relative mt-4 w-full h-72 bg-cover bg-center flex items-end"
        style={{
          backgroundImage: heroImage
            ? `url(${heroImage})`
            : "linear-gradient(to bottom right, #d946ef55, #f59e0b44)",
        }}
      >
        <SaveEventButton eventId={event.id} />
        <div className="w-full bg-gradient-to-t from-black/95 via-black/80 to-black/10 px-4 pb-6 pt-24">
          <div className="max-w-3xl mx-auto">
            <ViewPing eventId={event.id} />
            <h1 className="text-2xl sm:text-3xl font-bold text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">{event.name}</h1>
            {(event as any).cancelled && (
              <p className="mt-2 inline-block rounded-full bg-rose-500/20 px-3 py-1 text-xs font-semibold uppercase text-rose-300">{translate(lang, "og_cancelled")}</p>
            )}
            <p className="mt-1 text-zinc-200 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
              {isOnline ? translate(lang, "ev_online") : event.cities?.formatted_name ?? translate(lang, "ed_tba")} ·{" "}
              {formatEventDate(event.start_time, tz, isOnline)}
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
            {formatEventDate(event.start_time, tz, isOnline)}
            {event.end_time ? ` → ${formatEventDate(event.end_time, tz, isOnline)}` : ""}
          </p>
          <p className="text-zinc-400">
            {!isOnline && <span className="text-zinc-200 font-medium">{translate(lang, "ed_city")}</span>}{" "}
            {isOnline ? translate(lang, "ed_online_where") : event.cities?.formatted_name ?? "TBA"}
          </p>
          {!isOnline && (event.venues?.name || event.venues?.address) && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">{translate(lang, "ed_venue")}</span>{" "}
              {event.venues?.name ?? ""}
              {event.venues?.address ? ` — ${event.venues.address}` : ""}
            </p>
          )}
          {event.organizers?.name && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">{translate(lang, "ed_organizer")}</span>{" "}
              {event.organizers.name}
            </p>
          )}
          {event.event_types?.name && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">{translate(lang, "ed_type")}</span>{" "}
              {event.event_types.name}
            </p>
          )}
          {price && (
            <p className="text-zinc-400">
              <span className="text-zinc-200 font-medium">{translate(lang, "ed_price")}</span>{" "}
              <EventPrice event={event} />
            </p>
          )}
          {credit && (
            <p className="text-zinc-500 text-xs pt-1 border-t border-white/5">
              {translate(lang, "ed_source", { name: credit.name })}
              {credit.license ? ` · ${translate(lang, "ed_license", { license: credit.license })}` : ""}
            </p>
          )}
          {event.external_url && (
            <a
              href={event.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-bold text-white hover:opacity-90 transition"
            >
              {isOnline ? translate(lang, "ed_online_join") : translate(lang, "ed_tickets")}
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <GoingButton eventId={event.id} />
          <AddToCalendar google={googleCalendarUrl(event, evUrl, where)} outlook={outlookCalendarUrl(event, evUrl, where)} ics={`/api/events/${event.id}/ics`} />
          {mapLink && (
            <a href={mapLink} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-zinc-200 hover:bg-white/10">
              {translate(lang, "mp_open")}
            </a>
          )}
          <span className="basis-full text-xs text-zinc-500">{isOnline ? translate(lang, "ed_online_time", { tz: tz ?? "UTC" }) : translate(lang, "ed_local_time", { city: event.cities?.formatted_name ?? "" })}</span>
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

        {similar.length > 0 && (
          <section className="pt-2">
            <h2 className="mb-3 text-lg font-semibold text-white">{translate(lang, "bn_more")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">{similar.map((e: any) => <EventCard key={e.id} event={e} />)}</div>
          </section>
        )}

        <div className="pt-2 border-t border-white/5 space-y-3">
          {(event as any).verified_owner && (
            <p className="text-xs font-semibold text-emerald-400">✓ {translate(lang, "ev_verified")}</p>
          )}
          {!(event as any).created_by && <ClaimButton eventId={event.id} />}
          <ReportButton eventId={event.id} />
        </div>
      </div>
    </div>
  );
}
