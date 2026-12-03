"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

// "I'm going": signed-in users toggle an event_going row. Only an anonymous
// count is shown, never names. Visitors are sent to sign in first.
export default function GoingButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { t } = useLang();
  const [going, setGoing] = useState(false);
  const [count, setCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowserClient();
    sb.rpc("event_going_count", { p_id: eventId }).then(({ data }) => setCount(Number(data ?? 0)));
    sb.auth.getUser().then(({ data }) => {
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;
      sb.from("event_going").select("event_id").eq("user_id", uid).eq("event_id", eventId).maybeSingle().then(({ data: r }) => setGoing(!!r));
    });
  }, [eventId]);

  const toggle = async () => {
    if (busy) return;
    if (!userId) { router.push("/auth"); return; }
    setBusy(true);
    const sb = supabaseBrowserClient();
    if (going) {
      const { error } = await sb.from("event_going").delete().eq("event_id", eventId).eq("user_id", userId);
      if (!error) { setGoing(false); setCount((c) => Math.max(0, c - 1)); }
    } else {
      const { error } = await sb.from("event_going").insert({ event_id: eventId, user_id: userId });
      if (!error) { setGoing(true); setCount((c) => c + 1); }
    }
    setBusy(false);
  };

  return (
    <div className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={going}
        className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${going ? "bg-[#C62744] text-white" : "border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"}`}
      >
        {going ? `✓ ${t("go_going")}` : t("go_btn")}
      </button>
      {count > 0 && <span className="text-sm text-zinc-400">{count === 1 ? t("go_one") : t("go_many", { n: String(count) })}</span>}
    </div>
  );
}
