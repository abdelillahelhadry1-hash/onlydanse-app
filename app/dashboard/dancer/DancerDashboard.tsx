"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import EventCard from "@/app/components/EventCard";
import { useLang } from "@/app/components/LangProvider";
import SavedEvents from "./SavedEvents";
import FollowingEvents from "./FollowingEvents";

function Section({
  title,
  subtitle,
  events,
  emptyText,
  emptyHref,
  emptyCta,
}: {
  title: string;
  subtitle?: string;
  events: any[];
  emptyText: string;
  emptyHref: string;
  emptyCta: string;
}) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>
      {events && events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
          <p className="text-sm text-zinc-400">{emptyText}</p>
          <Link
            href={emptyHref}
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {emptyCta}
          </Link>
        </div>
      )}
    </section>
  );
}

export default function DancerDashboard({
  upcoming = [],
  recommended = [],
  city = null,
}: {
  upcoming?: any[];
  recommended?: any[];
  city?: string | null;
}) {
  const { t } = useLang();
  const [tab, setTab] = useState<"saved" | "following" | "upcoming" | "reco">("saved");
  useEffect(() => {
    const h = window.location.hash.replace("#", "");
    if (h === "upcoming" || h === "reco" || h === "saved" || h === "following") setTab(h);
  }, []);
  const tabs: ["saved" | "following" | "upcoming" | "reco", string][] = [
    ["saved", "♥ " + t("db_saved_events")],
    ["following", t("fol_tab")],
    ["upcoming", city ? t("db_upcoming_city", { city }) : t("db_upcoming")],
    ["reco", t("db_recommended")],
  ];
  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-white/10 pb-3 [scrollbar-width:none]">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === k ? "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-white" : "border border-white/10 bg-white/5 text-zinc-300 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "saved" && <SavedEvents />}

      {tab === "following" && <FollowingEvents />}

      {tab === "upcoming" && <Section
        title={city ? t("db_upcoming_city", { city }) : t("db_upcoming")}
        subtitle={t("db_from_scene")}
        events={upcoming}
        emptyText={
          city
            ? t("db_no_upcoming_city", { city })
            : t("db_set_city")
        }
        emptyHref="/events"
        emptyCta={t("db_browse_all")}
      />}

      {tab === "reco" && <Section
        title={t("db_recommended")}
        subtitle={t("db_trending")}
        events={recommended}
        emptyText={t("db_no_reco")}
        emptyHref="/events"
        emptyCta={t("db_explore")}
      />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
          <h3 className="font-semibold text-white">{t("db_follow_t")}</h3>
          <p className="mt-1.5 text-sm text-zinc-500">
            {t("db_follow_p2")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/instructors"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
            >
              {t("db_instructors")}
            </Link>
            <Link
              href="/studios"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
            >
              {t("db_studios")}
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-6">
          <h3 className="font-semibold text-white">{t("db_teach_t")}</h3>
          <p className="mt-1.5 text-sm text-zinc-500">
            {t("db_teach_p")}
          </p>
          <Link
            href="/onboarding/step3-roles"
            className="mt-4 inline-block rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
          >
            {t("db_manage_roles")}
          </Link>
        </div>
      </div>
    </div>
  );
}
