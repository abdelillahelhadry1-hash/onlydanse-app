import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { supabaseRead } from "@/lib/supabaseRead";
import { posts } from "@/lib/blog/posts";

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

  const { data: venues } = await supabase.from("venues").select("id, created_at").limit(5000);
  const studioPages: MetadataRoute.Sitemap = (venues ?? []).map((v: any) => ({
    url: `${SITE_URL}/studios/${v.id}`,
    lastModified: v.created_at,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  // Organizers/instructors that have at least one event listed.
  const { data: orgEv } = await supabase.from("events").select("organizer_id").not("organizer_id", "is", null).limit(5000);
  const orgIds = Array.from(new Set((orgEv ?? []).map((r: any) => r.organizer_id)));
  const instructorPages: MetadataRoute.Sitemap = orgIds.map((id) => ({
    url: `${SITE_URL}/instructors/${id}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const blogPages: MetadataRoute.Sitemap = posts
    .filter((p) => p.status === "published")
    .map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated ?? p.date,
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [...staticPages, ...cityPages, ...blogPages, ...studioPages, ...instructorPages, ...eventPages];
}
