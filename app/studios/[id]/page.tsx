import { serializeJsonLd } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const revalidate = 0;

import type { Metadata } from "next";
import { breadcrumbLd } from "@/lib/seo";
import Link from "next/link";
import { getVenueById, getEventsForVenue } from "@/lib/directory";
import { SITE_URL } from "@/lib/site";
import EventCard from "@/app/components/EventCard";
import FollowButton from "@/app/components/FollowButton";
import ViewPing from "@/app/components/ViewPing";
import ListingClaim from "@/app/components/ListingClaim";
import { supabaseRead } from "@/lib/supabaseRead";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

export async function generateMetadata(props: {
  params: { id: string };
}): Promise<Metadata> {
  const venue = await getVenueById(props.params.id);
  if (!venue) return { title: "Venue not found | OnlyDanse" };
  const city = venue.cities?.formatted_name ?? null;
  const title = `${venue.name}${city ? `, ${city}` : ""} | OnlyDanse`;
  // No upcoming events and no weekly schedule: thin page, keep it out of Google's index (avoids soft 404).
  const [upcoming, weekly] = await Promise.all([
    getEventsForVenue(venue.id),
    supabaseRead().rpc("venue_weekly_schedule", { p_venue: venue.id }),
  ]);
  const thin = upcoming.length === 0 && !((weekly.data as any[] | null)?.length);
  const description = `Dance events at ${venue.name}${city ? ` in ${city}` : ""}${venue.address ? ` (${venue.address})` : ""}.`;
  return {
    title,
    description,
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: `${SITE_URL}/studios/${venue.id}` },
    openGraph: { title, description, siteName: "OnlyDanse", type: "website", url: `${SITE_URL}/studios/${venue.id}`, images: [{ url: "/blog/dance-outfits.png", width: 1200, height: 630, alt: "OnlyDanse" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/blog/dance-outfits.png"] },
  };
}

export default async function VenueDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const venue = await getVenueById(params.id);

  if (!venue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">{translate(getLang(), "vd_not_found")}</h1>
        <Link href="/studios" className="mt-6 inline-block text-fuchsia-400 hover:text-fuchsia-300">
          {translate(getLang(), "vd_back")}
        </Link>
      </div>
    );
  }

  const events = await getEventsForVenue(venue.id);
  const { data: weekly } = await supabaseRead().rpc("venue_weekly_schedule", { p_venue: venue.id });
  const lang = getLang();
  const dayName = (d: number) => new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + d)));
  const city = venue.cities?.formatted_name ?? null;

  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: venue.name,
    ...(venue.address ? { address: venue.address } : {}),
    ...(venue.lat != null && venue.lng != null
      ? { geo: { "@type": "GeoCoordinates", latitude: venue.lat, longitude: venue.lng } }
      : {}),
    url: `${SITE_URL}/studios/${venue.id}`,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd([{ name: "OnlyDanse", path: "/" }, { name: "Studios", path: "/studios" }, { name: venue.name, path: `/studios/${params.id}` }])) }}
      />
      <ViewPing venueId={venue.id} />
      <Link href="/studios" className="text-sm text-fuchsia-400 hover:text-fuchsia-300">
        ← Back to studios
      </Link>

      <div className="mt-4 flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 rounded-full bg-gradient-to-br from-rose-500 to-amber-400 flex items-center justify-center font-bold text-white text-2xl">
          {venue.name?.[0]?.toUpperCase() ?? "V"}
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">{venue.name}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {[city, venue.address].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-3">
            <FollowButton targetType="venue" targetId={venue.id} />
          </div>
          <ListingClaim type="venue" id={venue.id} />
          <a href={`/badge?u=${encodeURIComponent(`${SITE_URL}/studios/${venue.id}`)}`} className="mt-2 inline-block text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-300">{translate(getLang(), "bd_get")}</a>
        </div>
      </div>

      {venue.description && <p className="mt-6 max-w-3xl whitespace-pre-line text-zinc-300">{venue.description}</p>}
      {venue.website && /^https?:\/\//i.test(venue.website) && (
        <a href={venue.website} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300">
          {venue.website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")} ↗
        </a>
      )}

      {Array.isArray(weekly) && weekly.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-white">{translate(lang, "sd_sched")}</h2>
          <ul className="mt-2 space-y-1 text-sm text-zinc-300">
            {weekly.map((r: any) => (
              <li key={r.id}>
                <span className="text-white">{dayName(r.weekday)}</span> {String(r.start_local).slice(0, 5)}
                {r.end_local ? `–${String(r.end_local).slice(0, 5)}` : ""} · {r.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      {venue.lat != null && venue.lng != null && (
        <iframe
          width="100%"
          height="250"
          className="mt-6"
          style={{ border: 0, borderRadius: "1rem" }}
          loading="lazy"
          allowFullScreen
          src={`https://www.google.com/maps?q=${venue.lat},${venue.lng}&z=15&output=embed`}
        />
      )}

      <h2 className="mt-10 text-lg font-semibold text-white">
        {translate(getLang(), "vd_upcoming", { name: venue.name })}
      </h2>
      {events.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">{translate(getLang(), "vd_no_events")}</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((e: any) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
