"use client";

import Link from "next/link";

export default function InstructorDashboard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        Instructor
      </p>
      <h2 className="mt-3 text-2xl font-bold text-white">Instructor tools are coming soon</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
        Manage your classes, workshops and students from here. We are building these tools now.
        Want to be listed as an instructor in the meantime?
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
