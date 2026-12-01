"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import EventCard from "@/app/components/EventCard";
import { useLang } from "@/app/components/LangProvider";

type Followed = { target_type: "organizer" | "venue"; target_id: string; name: string; href: string };

// "Following" tab: who the dancer follows, plus upcoming events from those
// organizers and studios. Loaded client-side (follows is private, RLS).
export default function FollowingEvents() {
  const { t } = useLang();
  const [followed, setFollowed] = useState<Followed[] | null>(null);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setFollowed([]); return; }
      const { data: rows } = await supabase
        .from("follows")
        .select("target_type, target_id")
        .order("created_at", { ascending: false });
      const list = (rows ?? []) as { target_type: "organizer" | "venue"; target_id: string }[];
      const orgIds = list.filter((r) => r.target_type === "organizer").map((r) => r.target_id);
      const venIds = list.filter((r) => r.target_type === "venue").map((r) => r.target_id);

      const names: Record<string, string> = {};
      if (orgIds.length) {
        const { data: orgs } = await supabase.from("organizers").select("id, name").in("id", orgIds);
        for (const o of orgs ?? []) names[`organizer:${o.id}`] = o.name;
      }
      if (venIds.length) {
        const { data: vens } = await supabase.from("venues").select("id, name").in("id", venIds);
        for (const v of vens ?? []) names[`venue:${v.id}`] = v.name;
      }
      setFollowed(list.map((r) => ({
        ...r,
        name: names[`${r.target_type}:${r.target_id}`] ?? "",
        href: r.target_type === "organizer" ? `/instructors/${r.target_id}` : `/studios/${r.target_id}`,
      })));

      if (!list.length) { setEvents([]); return; }
      const now = new Date().toISOString();
      const sel = "*, cities:city_id(*), event_types:event_type_id(*), organizers:organizer_id(*), venues:venue_id(*), event_styles(style_id, styles(*)), event_images(*)";
      const [byOrg, byVen] = await Promise.all([
        orgIds.length
          ? supabase.from("events").select(sel).in("organizer_id", orgIds).gte("start_time", now).order("start_time", { ascending: true }).limit(24)
          : Promise.resolve({ data: [] as any[] }),
        venIds.length
          ? supabase.from("events").select(sel).in("venue_id", venIds).gte("start_time", now).order("start_time", { ascending: true }).limit(24)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const seen = new Set<string>();
      const merged = [...(byOrg.data ?? []), ...(byVen.data ?? [])]
        .filter((e: any) => e?.id && !seen.has(e.id) && seen.add(e.id))
        .sort((a: any, b: any) => String(a.start_time).localeCompare(String(b.start_time)))
        .slice(0, 24);
      setEvents(merged);
    });
  }, []);

  if (followed === null) return null; // loading quietly

  return (
    <section id="following" className="scroll-mt-24">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-white">{t("fol_upcoming_from")}</h2>
        {followed.length > 0 && <p className="text-xs text-zinc-500">{t("fol_n_following", { n: String(followed.length) })}</p>}
      </div>

      {followed.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
          <p className="text-sm text-zinc-400">{t("fol_empty")}</p>
          <Link
            href="/instructors"
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {t("fol_empty_cta")}
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-2">
            {followed.map((f) => (
              <Link
                key={`${f.target_type}:${f.target_id}`}
                href={f.href}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white"
              >
                ♥ {f.name}
              </Link>
            ))}
          </div>
          {events.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">{t("fol_no_events")}</p>
          )}
        </>
      )}
    </section>
  );
}
