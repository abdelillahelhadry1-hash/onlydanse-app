import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { supabaseRead } from "@/lib/supabaseRead";
import { posts, isLive } from "@/lib/blog/posts";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now0 = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    "",
    "/events",
    "/workshops",
    "/festivals",
    "/classes",
    "/instructors",
    "/studios",
    "/about",
    "/contact",
    "/subscribe",
    "/weekend/lisbon",
    "/weekend/porto",
    "/support",
    "/blog",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now0,
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.7,
  }));

  const supabase = supabaseRead();
  const now = new Date();
  const { data: events } = await supabase
    .from("events")
    .select("id, city_id, created_at")
    .gte("start_time", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    .order("start_time", { ascending: true })
    .limit(2000);

  // lastModified is when the listing was added to OnlyDanse. The start time is
  // in the future, so it would be a wrong "last changed" date.
  const eventPages: MetadataRoute.Sitemap = (events ?? []).map((e: any) => ({
    url: `${SITE_URL}/events/${e.id}`,
    lastModified: e.created_at,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  // City pages: cities with at least 3 upcoming events (thinner ones stay out).
  const perCity = new Map<string, number>();
  for (const e of ((events ?? []) as any[]).filter((x) => x.city_id)) perCity.set(e.city_id, (perCity.get(e.city_id) ?? 0) + 1);
  const cityIds = Array.from(perCity.entries()).filter(([, n]) => n >= 3).map(([id]) => id);
  const { data: cityRows } = cityIds.length
    ? await supabase.from("cities").select("id, city_name").in("id", cityIds)
    : { data: [] as any[] };
  const cityPages: MetadataRoute.Sitemap = (cityRows ?? []).filter((c: any) => c.city_name).map((c: any) => ({
    url: `${SITE_URL}/events?city=${encodeURIComponent(c.city_name)}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  // Venues and organizers only when they have something upcoming: an empty page is a soft 404 for Google.
  // Capped (1000 / 800) to keep crawler load on the Vercel CPU budget flat.
  const upcoming: any[] = [];
  for (let from = 0; from < 5000; from += 1000) {
    const { data: page } = await supabase
      .from("events")
      .select("venue_id, organizer_id")
      .gte("start_time", new Date().toISOString())
      .range(from, from + 999);
    upcoming.push(...(page ?? []));
    if (!page || page.length < 1000) break;
  }
  const venueIds = Array.from(new Set(upcoming.map((r: any) => r.venue_id).filter(Boolean)));
  const orgIds = Array.from(new Set(upcoming.map((r: any) => r.organizer_id).filter(Boolean)));
  const studioPages: MetadataRoute.Sitemap = venueIds.slice(0, 1000).map((id) => ({
    url: `${SITE_URL}/studios/${id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.5,
  }));
  const instructorPages: MetadataRoute.Sitemap = orgIds.slice(0, 800).map((id) => ({
    url: `${SITE_URL}/instructors/${id}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const blogPages: MetadataRoute.Sitemap = posts
    .filter((p) => isLive(p))
    .map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated ?? p.date,
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [...staticPages, ...cityPages, ...blogPages, ...studioPages, ...instructorPages, ...eventPages];
}
