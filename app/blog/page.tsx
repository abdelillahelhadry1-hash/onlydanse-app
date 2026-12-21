import { serializeJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { visiblePosts, PREVIEW_KEY } from "@/lib/blog/posts";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { preview?: string };
}): Promise<Metadata> {
  const preview = searchParams.preview === PREVIEW_KEY;
  return {
    title: "Blog | OnlyDanse: dance gear, styles and stories",
    description:
      "Dance shoes, outfits, styles and stories for social dancers: salsa, bachata, kizomba, tango and swing.",
    alternates: { canonical: `${SITE_URL}/blog` },
    robots: preview ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      url: `${SITE_URL}/blog`,
      title: "The OnlyDanse Blog",
      description: "Dance gear, styles and stories for social dancers.",
      siteName: "OnlyDanse",
      images: [{ url: "/blog/dance-outfits.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function BlogIndex({ searchParams }: { searchParams: { preview?: string } }) {
  const lang = getLang();
  const preview = searchParams.preview === PREVIEW_KEY;
  const list = visiblePosts(preview);
  const q = preview ? `?preview=${PREVIEW_KEY}` : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "The OnlyDanse Blog",
    url: `${SITE_URL}/blog`,
    blogPost: list
      .filter((p) => p.status === "published")
      .map((p) => ({
        "@type": "BlogPosting",
        headline: p.title,
        url: `${SITE_URL}/blog/${p.slug}`,
        datePublished: p.date,
      })),
  };
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">{translate(lang, "blog_title")}</h1>
      <p className="mt-2 text-zinc-400">{translate(lang, "blog_sub")}</p>
      {preview && (
        <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">
          {translate(lang, "blog_draft")}
        </p>
      )}
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((p) => (
          <Link
            key={p.slug}
            href={`/blog/${p.slug}${q}`}
            className="group rounded-2xl border border-white/10 bg-[#14141F] overflow-hidden hover:border-fuchsia-400/40 transition-colors"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.cover} alt={p.coverAlt} width={1200} height={630} loading="lazy" className="w-full aspect-[1200/630] object-cover" />
            <div className="p-5">
              <div className="flex flex-wrap gap-2 text-xs text-fuchsia-300">
                {p.tags.slice(0, 2).map((t) => (
                  <span key={t}>#{t.replace(/\s+/g, "")}</span>
                ))}
                {p.status === "draft" && <span className="text-amber-300">DRAFT</span>}
              </div>
              <h2 className="mt-2 text-lg font-semibold leading-snug text-white group-hover:text-fuchsia-200">{p.title}</h2>
              <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{p.excerpt}</p>
              <p className="mt-3 text-xs text-zinc-500">{translate(lang, "blog_min", { n: String(p.readingMinutes) })}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
