import { serializeJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { getPost, posts, isLive, PREVIEW_KEY } from "@/lib/blog/posts";
import type { Block, Post } from "@/lib/blog/types";

export const dynamic = "force-dynamic";

function visible(slug: string, preview: boolean): Post | undefined {
  const p = getPost(slug);
  if (!p) return undefined;
  return isLive(p) || preview ? p : undefined;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { preview?: string };
}): Promise<Metadata> {
  const preview = searchParams.preview === PREVIEW_KEY;
  const p = visible(params.slug, preview);
  if (!p) return { title: "Not found | OnlyDanse", robots: { index: false } };
  const url = `${SITE_URL}/blog/${p.slug}`;
  return {
    title: `${p.title} | OnlyDanse`,
    description: p.excerpt,
    keywords: p.tags,
    alternates: { canonical: url },
    robots: p.status === "draft" ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      url,
      title: p.title,
      description: p.excerpt,
      siteName: "OnlyDanse",
      publishedTime: p.date,
      modifiedTime: p.updated ?? p.date,
      tags: p.tags,
      images: [{ url: p.cover, width: 1200, height: 630, alt: p.coverAlt }],
    },
    twitter: { card: "summary_large_image", title: p.title, description: p.excerpt, images: [p.cover] },
  };
}

function hasAffiliate(body: Block[]) {
  return body.some((b) => b.type === "gear" && !!b.affiliateUrl);
}

function GearCard({ b }: { b: Extract<Block, { type: "gear" }> }) {
  return (
    <div className="my-5 rounded-2xl border border-white/10 bg-[#14141F] p-5">
      <h3 className="text-lg font-semibold text-white">{b.name}</h3>
      <p className="mt-2 text-zinc-300 leading-relaxed">{b.why}</p>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-fuchsia-300">What to look for</p>
      <ul className="mt-1 list-disc pl-5 text-zinc-300 space-y-1">
        {b.lookFor.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {b.affiliateUrl && (
        <a
          href={b.affiliateUrl}
          rel="sponsored nofollow noopener"
          target="_blank"
          className="mt-4 inline-block rounded-lg bg-fuchsia-500/20 px-3 py-1.5 text-sm text-fuchsia-200 hover:bg-fuchsia-500/30"
        >
          See options
        </a>
      )}
    </div>
  );
}

export default function BlogPost({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { preview?: string };
}) {
  const lang = getLang();
  const preview = searchParams.preview === PREVIEW_KEY;
  const p = visible(params.slug, preview);
  if (!p) notFound();
  const url = `${SITE_URL}/blog/${p.slug}`;
  const q = preview ? `?preview=${PREVIEW_KEY}` : "";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: p.title,
      description: p.excerpt,
      image: [`${SITE_URL}${p.cover}`],
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
      keywords: p.tags.join(", "),
      inLanguage: "en",
      author: { "@type": "Organization", name: "OnlyDanse", url: SITE_URL },
      publisher: {
        "@type": "Organization",
        name: "OnlyDanse",
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.png` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: p.title, item: url },
      ],
    },
  ];
  const date = new Date(p.date).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      {jsonLd.map((j, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(j) }} />
      ))}
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
        <Link href={`/blog${q}`} className="hover:text-white">
          ← {translate(lang, "blog_back")}
        </Link>
      </nav>
      {p.status === "draft" && (
        <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">
          {translate(lang, "blog_draft")}
        </p>
      )}
      <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">{p.title}</h1>
      <p className="mt-3 text-sm text-zinc-500">
        <time dateTime={p.date}>{date}</time> · {translate(lang, "blog_min", { n: String(p.readingMinutes) })}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.cover} alt={p.coverAlt} width={1200} height={630} className="mt-6 w-full rounded-2xl aspect-[1200/630] object-cover" />
      {hasAffiliate(p.body) && (
        <p className="mt-6 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-400">
          {translate(lang, "blog_disc")}
        </p>
      )}
      <div className="mt-8 text-[17px] leading-8 text-zinc-300">
        {p.body.map((b, i) => {
          switch (b.type) {
            case "h2":
              return (
                <h2 key={i} className="mt-10 mb-3 text-2xl font-bold text-white">
                  {b.text}
                </h2>
              );
            case "p":
              return (
                <p key={i} className="my-4">
                  {b.text}
                </p>
              );
            case "ul":
              return (
                <ul key={i} className="my-4 list-disc pl-6 space-y-1.5">
                  {b.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              );
            case "tip":
              return (
                <p key={i} className="my-6 rounded-xl border-l-4 border-fuchsia-400 bg-fuchsia-400/10 px-4 py-3 text-zinc-200">
                  <strong className="text-fuchsia-200">Tip: </strong>
                  {b.text}
                </p>
              );
            case "gear":
              return <GearCard key={i} b={b} />;
          }
        })}
      </div>
      <div className="mt-12 rounded-2xl border border-white/10 bg-[#14141F] p-6 text-center">
        <p className="text-lg font-semibold text-white">{translate(lang, "blog_cta")}</p>
        <p className="mt-1 text-sm text-zinc-400">{translate(lang, "blog_cta_sub")}</p>
        <Link href="/events" className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-500 px-6 py-2 text-sm font-semibold text-white">
          {translate(lang, "nav_events")}
        </Link>
      </div>
    </article>
  );
}

export function generateStaticParams() {
  return posts.filter((p) => p.status === "published").map((p) => ({ slug: p.slug }));
}
