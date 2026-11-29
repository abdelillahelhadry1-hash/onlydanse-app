"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { carriedParams } from "@/lib/carry";

// A section link (Events, Classes, Festivals, Studios...) that keeps the
// current search with it: city shown in the search box, plus any style/date
// filters in the URL. Used where hooks on search params are unwanted (header).
export default function TabLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        const p = carriedParams();
        const qs = p.toString();
        if (qs) {
          e.preventDefault();
          router.push(`${href}?${qs}`);
        }
      }}
    >
      {children}
    </Link>
  );
}
