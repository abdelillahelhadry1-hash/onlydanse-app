"use client";

import { useRef, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useLang } from "./LangProvider";

const BUCKET = "event-images";
const MAX_IN = 10 * 1024 * 1024; // picked file; it is resized before upload
const MAX_W = 1600;

// our own file path inside the bucket, or null for an outside link
function ownPath(url: string, userId: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return null;
  const p = decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
  return p.startsWith(userId + "/") ? p : null;
}

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_W / bmp.width);
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
  if (blob && blob.type === "image/webp") return blob;
  const jpg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!jpg) throw new Error("encode");
  return jpg;
}

// One uploaded photo per event. `value` is the image URL (an upload or a
// pasted link); onChange gets the new URL, or "" when removed.
export default function PhotoUpload({ userId, value, onChange }: { userId: string; value: string; onChange: (url: string) => void }) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function drop(url: string) {
    const p = url ? ownPath(url, userId) : null;
    if (p) await supabaseBrowserClient().storage.from(BUCKET).remove([p]);
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    setErr("");
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr(t("ph_err_type"));
    if (f.size > MAX_IN) return setErr(t("ph_err_size"));
    setBusy(true);
    try {
      const blob = await shrink(f);
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const sb = supabaseBrowserClient();
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
      const old = value;
      onChange(data.publicUrl);
      await drop(old);
    } catch (e: any) {
      setErr(/row-level|policy|limit/i.test(String(e?.message)) ? t("ph_err_limit") : t("ph_err_fail"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-xs text-zinc-400">{t("ph_title")}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-20 w-32 rounded-lg border border-white/10 object-cover" />
        )}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-full border border-white/20 px-4 py-1.5 text-sm text-white hover:bg-white/10 disabled:opacity-50">
          {busy ? t("ph_busy") : value ? t("ph_replace") : t("ph_upload")}
        </button>
        {value && !busy && (
          <button type="button" onClick={async () => { const old = value; onChange(""); await drop(old); }} className="text-xs text-rose-400 hover:text-rose-300">
            {t("ph_remove")}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-zinc-500">{t("ph_hint")}</p>
      {err && <p className="mt-1 text-xs text-rose-400">{err}</p>}
    </div>
  );
}
