import type { Metadata } from "next";
import "./globals.css";

import { Analytics } from "@vercel/analytics/react";
import LayoutClient from "@/app/components/LayoutClient";
import { getLang } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";

export const viewport = { themeColor: "#09090b" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "OnlyDanse | Find dance events, classes and festivals",
  description:
    "Discover salsa, bachata, kizomba and more: dance classes, socials, workshops and festivals in your city.",
  openGraph: {
    type: "website",
    siteName: "OnlyDanse",
    title: "OnlyDanse | Find dance events, classes and festivals",
    description:
      "Discover salsa, bachata, kizomba and more: dance classes, socials, workshops and festivals in your city.",
    images: [{ url: "/blog/dance-outfits.png", width: 1200, height: 630, alt: "OnlyDanse" }],
  },
  appleWebApp: { capable: true, title: "OnlyDanse", statusBarStyle: "black-translucent" },
  twitter: { card: "summary_large_image" },
  // Versioned icon URLs: browsers cache /favicon.ico hard (they often skip
  // revalidation for tab icons), so a plain swap keeps showing the old
  // Vercel icon. The ?v=2 query makes it a new URL and forces the refresh.
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = getLang();
  return (
    <html lang={lang}>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              { "@context": "https://schema.org", "@type": "Organization", name: "OnlyDanse", url: SITE_URL, logo: `${SITE_URL}/icon.png` },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "OnlyDanse",
                url: SITE_URL,
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${SITE_URL}/events?city={search_term_string}`,
                  "query-input": "required name=search_term_string",
                },
              },
            ]),
          }}
        />
        <LayoutClient initialLang={lang}>{children}</LayoutClient>
        <Analytics />
      </body>
    </html>
  );
}
