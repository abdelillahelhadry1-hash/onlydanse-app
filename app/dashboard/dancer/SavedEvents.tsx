"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import EventCard from "@/app/components/EventCard";
import { useLang } from "@/app/components/LangProvider";

// Events the signed-in user bookmarked with the heart. Loaded client-side
// because saved_events is private to the user (RLS).
export default function SavedEvents() {
  const { t } = useLang();
  const [events, setEvents] = useState<any[] | null>(null);

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setEvents([]);
        return;
      }
      const { data: rows } = await supabase
        .from("saved_events")
        .select(
          "event_id, created_at, events(*, cities:city_id(*), event_types:event_type_id(*), event_styles(style_id, styles(*)), event_images(*))"
        )
        .order("created_at", { ascending: false });
      const list = (rows ?? [])
        .map((r: any) => r.events)
        .filter((e: any) => e?.id && new Date(e.start_time) >= new Date());
      setEvents(list);
    });
  }, []);

  if (events === null) return null; // loading quietly

  return (
    <section id="saved" className="scroll-mt-24">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-white">{t("db_saved_events")}</h2>
        {events.length > 0 && <p className="text-xs text-zinc-500">{t("db_n_saved", { n: String(events.length) })}</p>}
      </div>
      {events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
          <p className="text-sm text-zinc-400">
            {t("db_nothing_saved")}
          </p>
        </div>
      )}
    </section>
  );
}
