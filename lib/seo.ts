import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

const DEFAULT_IMAGE = { url: "/blog/dance-outfits.png", width: 1200, height: 630, alt: "OnlyDanse" };

// One place for per-page metadata: unique title and description, a canonical
// that points at the page itself (never the home page), Open Graph and Twitter
// cards with a share image.
export function pageMeta(o: { title: string; description: string; path: string; image?: string | null; noindex?: boolean }): Metadata {
  const url = `${SITE_URL}${o.path}`;
  const images = o.image ? [{ url: o.image }] : [DEFAULT_IMAGE];
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "OnlyDanse", url, title: o.title, description: o.description, images },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: images.map((i) => i.url) },
    ...(o.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

export const NOINDEX: Metadata = { robots: { index: false, follow: false } };

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
  };
}

// Cut text to n characters without splitting an emoji (a plain slice can leave
// half a surrogate pair, which makes the JSON-LD unparsable).
export function safeSlice(text: string, n: number): string {
  const out = Array.from(text).slice(0, n).join("");
  return out.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}

// Keep structured data as JSON and prevent markup inside its script element.
export function serializeJsonLd(value: unknown): string {
  return (JSON.stringify(value) ?? "null").replace(/</g, "\\u003c");
}
