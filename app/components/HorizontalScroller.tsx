"use client";

import { ReactNode } from "react";
import Link from "next/link";

export default function HorizontalScroller({
  title,
  seeAllHref,
  seeAllLabel = "See all",
  children,
}: {
  title: string;
  seeAllHref?: string;
  seeAllLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{title}</h2>
        {seeAllHref && (
          <Link href={seeAllHref} className="text-sm font-medium text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
            {seeAllLabel} →
          </Link>
        )}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
