import type { Metadata } from "next";
import "./globals.css";

import LayoutClient from "@/app/components/LayoutClient";

export const metadata: Metadata = {
  title: "OnlyDanse | Find dance events, classes and festivals",
  description:
    "Discover salsa, bachata, kizomba and more: dance classes, socials, workshops and festivals in your city.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <LayoutClient>{children}</LayoutClient>
      </body>
    </html>
  );
}
