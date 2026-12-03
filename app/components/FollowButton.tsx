"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "@/app/components/LangProvider";

// Heart-style follow toggle for organizer (instructor) and venue (studio)
// pages. Follows are private to the user (RLS); the count is a public
// aggregate via the follower_count rpc.
export default function FollowButton({
  targetType,
  targetId,
}: {
  targetType: "organizer" | "venue";
  targetId: string;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    supabase.rpc("follower_count", { p_target_type: targetType, p_target_id: targetId })
      .then(({ data }) => setCount(typeof data === "number" ? data : null));
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setState("out"); return; }
      const { data: row } = await supabase
        .from("follows")
        .select("id")
        .eq("target_type", targetType)
        .eq("target_id", targetId)
        .maybeSingle();
      setState(row ? "in" : "out");
    });
  }, [targetType, targetId]);

  async function toggle() {
    if (busy) return;
    const supabase = supabaseBrowserClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push("/auth"); return; }
    setBusy(true);
    if (state === "in") {
      const { error } = await supabase.from("follows").delete()
        .eq("user_id", data.user.id).eq("target_type", targetType).eq("target_id", targetId);
      if (!error) { setState("out"); setCount((c) => (c == null ? c : Math.max(0, c - 1))); }
    } else {
      const { error } = await supabase.from("follows").insert({ user_id: data.user.id, target_type: targetType, target_id: targetId });
      if (!error) { setState("in"); setCount((c) => (c == null ? c : c + 1)); }
    }
    setBusy(false);
  }

  const following = state === "in";
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={state === "loading" || busy}
        aria-pressed={following}
        className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
          following
            ? "border border-fuchsia-400/50 bg-fuchsia-500/10 text-fuchsia-300"
            : "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-white hover:opacity-90"
        } disabled:opacity-60`}
      >
        {following ? "♥ " + t("fol_following") : "♡ " + t("fol_follow")}
      </button>
      {count != null && count > 0 && (
        <span className="text-xs text-zinc-500">{t(count === 1 ? "fol_n_follower" : "fol_n_followers", { n: String(count) })}</span>
      )}
    </span>
  );
}
