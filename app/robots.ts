import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Heavy filter views (map, month tabs, date/style/free filters) are not worth crawling and cost
// server time; plain city pages stay open. Bulk SEO/AI scrapers are blocked outright.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/preview", "/dashboard", "/onboarding", "/*view=map", "/*&m=", "/*?m=", "/*date=", "/*from=", "/*to=", "/*free=", "/*style_id=", "/*event_type_id=", "/*online=1"],
      },
      { userAgent: ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "Bytespider", "GPTBot", "CCBot", "ClaudeBot", "Amazonbot", "DataForSeoBot", "BLEXBot"], disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
