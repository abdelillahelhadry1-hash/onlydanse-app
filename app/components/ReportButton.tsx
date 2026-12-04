"use client";

import { useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

// [translation key, canonical English value stored in the database]
const REASONS: [string, string][] = [
  ["rb_r1", "Not a dance event"],
  ["rb_r2", "Wrong date, time or place"],
  ["rb_r3", "Spam or scam"],
  ["rb_r4", "Duplicate listing"],
  ["rb_r5", "Inappropriate content"],
  ["rb_r7", "Problem with the photo"],
  ["rb_r6", "Other"],
];

// Small "report" control on the event page. Organizers publish instantly, so
// this is the community's way to flag a listing that should be pulled.
export default function ReportButton({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  const [reason, setReason] = useState(REASONS[0][1]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit() {
    setState("sending");
    try {
      const supabase = supabaseBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("event_reports").insert({
        event_id: eventId,
        reporter_id: user?.id ?? null,
        reason,
      });
      if (error) throw error;
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="text-xs text-zinc-500">
        {t("rb_done")}
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-zinc-600 hover:text-zinc-400 underline underline-offset-2 transition"
      >
        {t("rb_report")}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#14141F] p-4 space-y-3">
      <p className="text-sm text-zinc-300">{t("rb_why")}</p>
      <select
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-[#0A0A12] px-3 py-2 text-sm text-zinc-200"
      >
        {REASONS.map(([key, value]) => (
          <option key={key} value={value}>
            {t(key)}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={state === "sending"}
          className="rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-500 px-4 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 transition"
        >
          {state === "sending" ? t("rb_sending") : t("rb_send")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-zinc-500 hover:text-zinc-300 transition"
        >
          {t("rb_cancel")}
        </button>
        {state === "error" && (
          <span className="text-xs text-rose-400">
            {t("rb_error")}
          </span>
        )}
      </div>
    </div>
  );
}
