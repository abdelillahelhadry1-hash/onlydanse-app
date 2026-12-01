"use client";

import { useEffect } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// Counts one page view per browser session for a studio page. Stores nothing
// about the visitor: the database only keeps a per-day total.
export default function ViewPing({ venueId }: { venueId: string }) {
  useEffect(() => {
    const key = `vv:${venueId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    supabaseBrowserClient().rpc("track_venue_view", { p_id: venueId }).then(() => {});
  }, [venueId]);
  return null;
}
