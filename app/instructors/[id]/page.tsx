import { serializeJsonLd } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const revalidate = 0;

import type { Metadata } from "next";
import { breadcrumbLd } from "@/lib/seo";
import Link from "next/link";
import { getOrganizerById, getEventsForOrganizer } from "@/lib/directory";
import { SITE_URL } from "@/lib/site";
import EventCard from "@/app/components/EventCard";
import FollowButton from "@/app/components/FollowButton";
import ListingClaim from "@/app/components/ListingClaim";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

export async function generateMetadata(props: {
  params: { id: string };
}): Promise<Metadata> {
  const organizer = await getOrganizerById(props.params.id);
  if (!organizer) return { title: "Organizer not found | OnlyDanse" };
  const title = `${organizer.name} | OnlyDanse`;
  const description = `Dance events organized by ${organizer.name} on OnlyDanse.`;
  const thin = (await getEventsForOrganizer(organizer.id)).length === 0;
  return {
    title,
    description,
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: `${SITE_URL}/instructors/${organizer.id}` },
    openGraph: { title, description, siteName: "OnlyDanse", type: "profile", url: `${SITE_URL}/instructors/${organizer.id}`, images: [{ url: "/blog/dance-outfits.png", width: 1200, height: 630, alt: "OnlyDanse" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/blog/dance-outfits.png"] },
  };
}

export default async function InstructorDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const organizer = await getOrganizerById(params.id);

  if (!organizer) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">{translate(getLang(), "od_not_found")}</h1>
        <p className="mt-2 text-zinc-500">
          {translate(getLang(), "od_not_found_sub")}
        </p>
        <Link href="/instructors" className="mt-6 inline-block text-fuchsia-400 hover:text-fuchsia-300">
          {translate(getLang(), "od_back")}
        </Link>
      </div>
    );
  }

  const events = await getEventsForOrganizer(organizer.id);

  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: organizer.name,
    ...(organizer.website ? { url: organizer.website } : {}),
    sameAs: [organizer.website, organizer.instagram, organizer.facebook].filter(Boolean),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd([{ name: "OnlyDanse", path: "/" }, { name: "Instructors", path: "/instructors" }, { name: organizer.name, path: `/instructors/${params.id}` }])) }}
      />
      <Link href="/instructors" className="text-sm text-fuchsia-400 hover:text-fuchsia-300">
        {translate(getLang(), "od_back")}
      </Link>

      <div className="mt-4 flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-500 flex items-center justify-center font-bold text-white text-2xl">
          {organizer.name?.[0]?.toUpperCase() ?? "O"}
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">{organizer.name}</h1>
          {organizer.organization_name && (
            <p className="mt-1 text-sm text-zinc-500">{organizer.organization_name}</p>
          )}
          <div className="mt-3">
            <FollowButton targetType="organizer" targetId={organizer.id} />
          </div>
          <ListingClaim type="organizer" id={organizer.id} />
          <a href={`/badge?u=${encodeURIComponent(`${SITE_URL}/instructors/${organizer.id}`)}`} className="mt-2 inline-block text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-300">{translate(getLang(), "bd_get")}</a>
        </div>
      </div>

      {organizer.description && (
        <p className="mt-6 max-w-3xl text-zinc-300 leading-relaxed whitespace-pre-line">
          {organizer.description}
        </p>
      )}

      {(organizer.website || organizer.instagram || organizer.facebook) && (
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {organizer.website && (
            <a href={organizer.website} target="_blank" rel="noopener noreferrer" className="text-fuchsia-400 hover:text-fuchsia-300">
              Website →
            </a>
          )}
          {organizer.instagram && (
            <a href={organizer.instagram} target="_blank" rel="noopener noreferrer" className="text-fuchsia-400 hover:text-fuchsia-300">
              Instagram →
            </a>
          )}
          {organizer.facebook && (
            <a href={organizer.facebook} target="_blank" rel="noopener noreferrer" className="text-fuchsia-400 hover:text-fuchsia-300">
              Facebook →
            </a>
          )}
        </div>
      )}

      <h2 className="mt-10 text-lg font-semibold text-white">
        {translate(getLang(), "od_upcoming", { name: organizer.name })}
      </h2>
      {events.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">{translate(getLang(), "od_no_events")}</p>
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
