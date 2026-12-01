"use client";

import { useEffect } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// Counts one page view per browser session for a studio or event page. Stores
// nothing about the visitor: the database only keeps a per-day total.
export default function ViewPing({ venueId, eventId }: { venueId?: string; eventId?: string }) {
  useEffect(() => {
    const id = venueId ?? eventId;
    if (!id) return;
    const key = `vv:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    const sb = supabaseBrowserClient();
    (venueId ? sb.rpc("track_venue_view", { p_id: venueId }) : sb.rpc("track_event_view", { p_id: id })).then(() => {});
  }, [venueId, eventId]);
  return null;
}
