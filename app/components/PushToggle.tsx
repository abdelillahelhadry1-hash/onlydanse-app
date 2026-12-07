"use client";
import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

const VAPID_PUBLIC = "BMJsUyW4NDPQmSMjlrb-w0ssVzar-JYF6GAWXn4_Cm1dDBoue7f_nZVncVDHP1We6PJAPrGg0wZmYxq7Vbe5Yfg";

function key(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(Array.from(raw).map((c) => c.charCodeAt(0)));
}

// Opt-in device notification for cancelled saved events. The browser's own
// permission prompt only appears when the user ticks this box.
export default function PushToggle() {
  const { t } = useLang();
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on" | "denied" | "error">("loading");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub && Notification.permission === "granted" ? "on" : Notification.permission === "denied" ? "denied" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function toggle() {
    try {
      const sb = supabaseBrowserClient();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      if (state === "on") {
        const sub = await reg.pushManager.getSubscription();
        if (sub) { await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
        return setState("off");
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState("denied");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(VAPID_PUBLIC) });
      const j: any = sub.toJSON();
      const { error } = await sb.from("push_subscriptions").upsert({ user_id: data.user.id, endpoint: sub.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: "endpoint" });
      setState(error ? "error" : "on");
    } catch { setState("error"); }
  }

  if (state === "loading" || state === "unsupported") return null;
  return (
    <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-[#14141F] p-4">
      <input type="checkbox" checked={state === "on"} onChange={toggle} className="mt-1 h-4 w-4 accent-fuchsia-500" />
      <span>
        <span className="block text-sm font-medium text-white">{t("pu_label")}</span>
        <span className="mt-1 block text-xs text-zinc-500">{t("pu_help")}</span>
        {state === "denied" && <span className="mt-1 block text-xs text-amber-400">{t("pu_denied")}</span>}
        {state === "error" && <span className="mt-1 block text-xs text-rose-400">!</span>}
      </span>
    </label>
  );
}
