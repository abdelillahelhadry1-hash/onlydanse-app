import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { supabaseRead } from "@/lib/supabaseRead";
import { posts } from "@/lib/blog/posts";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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
    "/blog",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.7,
  }));

  const supabase = supabaseRead();
  const { data: events } = await supabase
    .from("events")
    .select("id, start_time")
    .gte("start_time", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    .order("start_time", { ascending: true })
    .limit(2000);

  const eventPages: MetadataRoute.Sitemap = (events ?? []).map((e: any) => ({
    url: `${SITE_URL}/events/${e.id}`,
    lastModified: e.start_time,
    changeFrequency: "hourly",
    priority: 0.8,
  }));

  const blogPages: MetadataRoute.Sitemap = posts
    .filter((p) => p.status === "published")
    .map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated ?? p.date,
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [...staticPages, ...blogPages, ...eventPages];
}
