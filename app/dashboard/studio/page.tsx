"use client";

import Link from "next/link";

export default function StudioDashboard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">Studio</p>
      <h2 className="mt-3 text-2xl font-bold text-white">Studio tools are coming soon</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
        Manage your studio profile, schedule and teachers from here. We are building these tools
        now. Want your studio listed in the meantime?
      </p>
      <Link
        href="/contact"
        className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
      >
        Get in touch
      </Link>
    </div>
  );
}
