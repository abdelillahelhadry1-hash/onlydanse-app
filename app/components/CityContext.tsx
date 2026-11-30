"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// One current preference per account, not a history of searches or visits.
export default function CityContext() {
  const path = usePathname();
  const params = useSearchParams();
  const city = params.get("city")?.trim() ?? "";
  useEffect(() => {
    const sb = supabaseBrowserClient();
    let active = true;
    const capture = async () => {
      const { data: { session } } = await sb.auth.getSession();
      if (!active || !session) return;
      let saved = "";
      try { saved = localStorage.getItem("od_city") ?? ""; } catch {}
      await fetch("/api/profile/city-context", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ city: city || saved }),
      }).catch(() => {});
    };
    void capture();
    const { data: { subscription } } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") setTimeout(() => { void capture(); }, 0);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [path, city]);
  return null;
}
