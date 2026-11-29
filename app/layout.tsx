import type { Metadata } from "next";
import "./globals.css";

import LayoutClient from "@/app/components/LayoutClient";
import { getLang } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "OnlyDanse | Find dance events, classes and festivals",
  description:
    "Discover salsa, bachata, kizomba and more: dance classes, socials, workshops and festivals in your city.",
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
        <LayoutClient initialLang={lang}>{children}</LayoutClient>
      </body>
    </html>
  );
}
