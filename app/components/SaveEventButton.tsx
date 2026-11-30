"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import AppPromo from "@/app/components/AppPromo";
import { HAS_APP_LINKS } from "@/lib/appLinks";
import { useLang } from "./LangProvider";

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

// Heart on an event card. Signed-in users toggle a saved_events row;
// visitors are sent to log in first.
export default function SaveEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { t } = useLang();
  const [saved, setSaved] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAppPromo, setShowAppPromo] = useState(false);

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;
      supabase
        .from("saved_events")
        .select("event_id")
        .eq("user_id", uid)
        .eq("event_id", eventId)
        .maybeSingle()
        .then(({ data: row }) => setSaved(!!row));
    });
  }, [eventId]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    if (!userId) {
      // Once the apps exist (store links configured), suggest the app first;
      // until then go straight to sign up / log in as before.
      if (HAS_APP_LINKS) {
        setShowAppPromo(true);
      } else {
        router.push("/login");
      }
      return;
    }
    setBusy(true);
    const supabase = supabaseBrowserClient();
    if (saved) {
      const { error } = await supabase.from("saved_events").delete().eq("event_id", eventId);
      if (!error) { setSaved(false); window.dispatchEvent(new Event("od-saved-changed")); }
    } else {
      const { error } = await supabase.from("saved_events").insert({ event_id: eventId, user_id: userId });
      if (!error) { setSaved(true); window.dispatchEvent(new Event("od-saved-changed")); }
    }
    setBusy(false);
  };

  return (
    <>
      {showAppPromo && (
        <AppPromo
          onContinue={() => {
            setShowAppPromo(false);
            router.push("/login");
          }}
          onDismiss={() => setShowAppPromo(false)}
        />
      )}
      <button
        type="button"
        onClick={toggle}
      disabled={busy}
      aria-label={saved ? t("sv_remove") : t("sv_save")}
      title={saved ? t("sv_saved") : t("sv_later")}
      className={`absolute right-3 top-3 z-10 rounded-full p-2 backdrop-blur-md transition ${
        saved
          ? "bg-[#C62744] text-white"
          : "bg-black/40 text-white/80 hover:bg-black/60 hover:text-white"
      } disabled:opacity-50`}
    >
        <HeartIcon filled={saved} className="h-4 w-4" />
      </button>
    </>
  );
}
