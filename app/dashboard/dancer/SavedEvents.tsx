"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import EventCard from "@/app/components/EventCard";
import { useLang } from "@/app/components/LangProvider";
import PushToggle from "@/app/components/PushToggle";

// Events the signed-in user bookmarked with the heart. Loaded client-side
// because saved_events is private to the user (RLS).
export default function SavedEvents() {
  const { t } = useLang();
  const [all, setAll] = useState<any[] | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [alerts, setAlerts] = useState<boolean | null>(null);
  const [alertErr, setAlertErr] = useState(false);

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setAll([]);
        return;
      }
      const { data: pr } = await supabase.from("profiles").select("cancel_alerts_opt_in").eq("user_id", data.user.id).maybeSingle();
      setAlerts(!!(pr as any)?.cancel_alerts_opt_in);
      const { data: rows } = await supabase
        .from("saved_events")
        .select(
          "event_id, created_at, events(*, cities:city_id(*), event_types:event_type_id(*), event_styles(style_id, styles(*)), event_images(*))"
        )
        .order("created_at", { ascending: false });
      setAll((rows ?? []).map((r: any) => r.events).filter((e: any) => e?.id));
    });
  }, []);

  async function toggleAlerts() {
    const next = !alerts;
    setAlertErr(false);
    const sb = supabaseBrowserClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return;
    const patch: any = { cancel_alerts_opt_in: next, cancel_alerts_consent_at: next ? new Date().toISOString() : null };
    const { error } = await sb.from("profiles").update(patch).eq("user_id", data.user.id);
    if (error) setAlertErr(true); else setAlerts(next);
  }

  if (all === null) return null; // loading quietly
  const now = new Date();
  const pastCount = all.filter((e) => new Date(e.start_time) < now).length;
  const events = all.filter((e) => showPast || new Date(e.start_time) >= now);

  return (
    <section id="saved" className="scroll-mt-24">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-white">{t("db_saved_events")}</h2>
        {events.length > 0 && <p className="text-xs text-zinc-500">{t("db_n_saved", { n: String(events.length) })}</p>}
      </div>
      {alerts !== null && (
        <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-[#14141F] p-4">
          <input type="checkbox" checked={alerts} onChange={toggleAlerts} className="mt-1 h-4 w-4 accent-fuchsia-500" />
          <span>
            <span className="block text-sm font-medium text-white">{t("ca_label")}</span>
            <span className="mt-1 block text-xs text-zinc-500">{t("ca_help")}</span>
            {alertErr && <span className="mt-1 block text-xs text-rose-400">!</span>}
          </span>
        </label>
      )}
      {alerts !== null && <PushToggle />}
      {pastCount > 0 && (
        <button type="button" onClick={() => setShowPast(!showPast)} className="mb-4 text-xs font-medium text-fuchsia-400 hover:text-fuchsia-300">
          {showPast ? t("db_hide_past") : `${t("db_show_past")} (${pastCount})`}
        </button>
      )}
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
