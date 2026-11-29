"use client";

import Link from "next/link";
import { useLang } from "@/app/components/LangProvider";

export default function InstructorDashboard() {
  const { t } = useLang();
  return (
    <div className="rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        {t("db_role_instructor")}
      </p>
      <h2 className="mt-3 text-2xl font-bold text-white">{t("db_instructor_soon_t")}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
        {t("db_instructor_soon_p")}
      </p>
      <Link
        href="/contact"
        className="mt-6 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
      >
        {t("db_get_in_touch")}
      </Link>
    </div>
  );
}
