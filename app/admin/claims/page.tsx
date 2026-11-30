"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// Admin-only review queue for "claim this listing" requests. Access is
// enforced in the database (admins table + RLS); non-admins just see nothing.
export default function ClaimsAdmin() {
  const supabase = supabaseBrowserClient();
  const [ok, setOk] = useState<boolean | null>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState("");

  async function load() {
    const { data: admin } = await supabase.rpc("is_admin");
    setOk(!!admin);
    if (!admin) return;
    const { data } = await supabase
      .from("event_claims")
      .select("id,event_id,user_id,code,relationship,proof_url,message,status,created_at,events(name,start_time,source,cities:city_id(formatted_name))")
      .order("created_at", { ascending: false })
      .limit(100);
    setRows(data ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function review(id: string, approve: boolean) {
    setBusy(id);
    const note = approve ? null : window.prompt("Reason (optional)") || null;
    await fetch("/api/admin/review-claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, approve, note }) });
    setBusy("");
    load();
  }

  if (ok === null) return null;
  if (!ok) return <p className="mx-auto max-w-3xl px-6 py-16 text-zinc-400">Not found.</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 text-white">
      <h1 className="mb-6 text-2xl font-bold">Listing claims</h1>
      {rows.length === 0 && <p className="text-zinc-400">No claims yet.</p>}
      <div className="space-y-3">
        {rows.map((c) => (
          <div key={c.id} className="rounded-2xl border border-white/10 bg-[#14141F] p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/events/${c.event_id}`} className="font-semibold text-fuchsia-300 hover:underline">
                {c.events?.name ?? c.event_id}
              </Link>
              <span className="text-xs uppercase tracking-wide text-zinc-500">{c.status}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {c.events?.cities?.formatted_name} · source {c.events?.source ?? "n/a"} · {new Date(c.created_at).toLocaleString()}
            </p>
            <p className="mt-2 text-zinc-300">Role: {c.relationship}</p>
            <p className="text-zinc-300">
              Proof page:{" "}
              {c.proof_url ? (
                <a href={c.proof_url} target="_blank" rel="noopener noreferrer nofollow" className="text-fuchsia-400 underline break-all">
                  {c.proof_url}
                </a>
              ) : (
                "none"
              )}
            </p>
            <p className="text-zinc-300">
              Code to find on that page: <span className="font-mono text-fuchsia-300">{c.code}</span>
            </p>
            {c.message && <p className="mt-1 text-zinc-400">"{c.message}"</p>}
            {c.status === "pending" && (
              <div className="mt-3 flex gap-2">
                <button disabled={busy === c.id} onClick={() => review(c.id, true)} className="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold disabled:opacity-50">
                  Approve
                </button>
                <button disabled={busy === c.id} onClick={() => review(c.id, false)} className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-bold disabled:opacity-50">
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
