"use client";

import { useEffect, useState } from "react";
import { ONLINE_ON } from "@/lib/flags";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import PhotoUpload from "@/app/components/PhotoUpload";
import OwnedPages from "@/app/components/OwnedPages";
import { useLang } from "@/app/components/LangProvider";

// Organizer tools: publish an event instantly (no review step — the site
// owner's decision), import events from a public page or iCal feed, and
// manage (remove) your own listings. All writes go through row-level
// security: organizers can only create events as themselves and only
// change their own.

type Option = { id: string; name: string; slug: string };
type CityRow = { id: string; formatted_name: string; timezone: string | null };

const CURRENCIES = ["EUR", "USD", "GBP", "BRL", "CHF", "SEK", "DKK", "PLN", "AUD", "CAD", "JPY"];

function zonedToUtc(local: string, timeZone: string | null): string {
  // datetime-local gives "YYYY-MM-DDTHH:MM" as wall time in the event's city.
  if (!timeZone) return new Date(local).toISOString();
  const [dp, tp] = local.split("T");
  const [y, mo, d] = dp.split("-").map(Number);
  const [h, mi] = (tp ?? "00:00").split(":").map(Number);
  try {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = fmt.formatToParts(new Date(guess));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
    return new Date(guess - (asUtc - guess)).toISOString();
  } catch {
    return new Date(local).toISOString();
  }
}

function utcToLocalInput(iso: string | null, timeZone: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  try {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone ?? undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
    const g = (t: string) => f.find((p) => p.type === t)!.value;
    return `${g("year")}-${g("month")}-${g("day")}T${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
  } catch {
    return iso.slice(0, 16);
  }
}

const inputCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-fuchsia-400/50 focus:outline-none";
const labelCls = "block text-xs text-zinc-500";

export default function OrganizerDashboard({ embedded = false }: { embedded?: boolean }) {
  const supabase = supabaseBrowserClient();
  const { t } = useLang();
  const [userId, setUserId] = useState<string | null>(null);
  const [styles, setStyles] = useState<Option[]>([]);
  const [types, setTypes] = useState<Option[]>([]);

  // form state
  const [name, setName] = useState("");
  const [typeId, setTypeId] = useState("");
  const [styleIds, setStyleIds] = useState<string[]>([]);
  const [cityQuery, setCityQuery] = useState("");
  const [cityPicks, setCityPicks] = useState<{ description: string }[]>([]);
  const [city, setCity] = useState<CityRow | null>(null);
  const [venueName, setVenueName] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const browserTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
  // Studios this user owns: events at one of them are linked to its page.
  const [studios, setStudios] = useState<{ id: string; name: string; city_id: string | null }[]>([]);
  const [studioId, setStudioId] = useState("");
  useEffect(() => {
    if (!userId) return;
    supabase.from("venues").select("id, name, city_id").eq("owner_user_id", userId).then(({ data }) => setStudios((data as any[]) ?? []));
  }, [userId]);
  async function pickStudio(id: string) {
    setStudioId(id);
    const st = studios.find((x) => x.id === id);
    if (!st) return;
    setVenueName(st.name);
    if (st.city_id) {
      const { data } = await supabase.from("cities").select("id, formatted_name, timezone").eq("id", st.city_id).maybeSingle();
      if (data) { setCity(data as CityRow); setCityQuery((data as CityRow).formatted_name ?? ""); }
    }
  }
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [ticketUrl, setTicketUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  // iCal subscription state
  const [icalUrl, setIcalUrl] = useState("");
  const [icalCity, setIcalCity] = useState("");
  const [icalBusy, setIcalBusy] = useState(false);
  const [icalNote, setIcalNote] = useState<string | null>(null);

  // import state
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<any[]>([]);
  const [importNote, setImportNote] = useState<string | null>(null);

  // my events
  const [mine, setMine] = useState<any[]>([]);
  const [stats, setStats] = useState<Record<string, { views: number; saves: number }>>({});
  const [followers, setFollowers] = useState<number | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [edit, setEdit] = useState<any>(null);
  const [editNote, setEditNote] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    fetch("/api/taxonomy")
      .then((r) => r.json())
      .then((d) => {
        setStyles(d.styles ?? []);
        setTypes(d.eventTypes ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!userId) return;
    loadMine();
  }, [userId]);

  async function loadMine() {
    if (!userId) return;
    const { data } = await supabase
      .from("events")
      .select("id, name, start_time, cancelled, is_online, cities:city_id(formatted_name)")
      .eq("created_by", userId)
      .gte("start_time", new Date(Date.now() - 86400000).toISOString())
      .order("start_time", { ascending: true });
    setMine(data ?? []);
    const { data: st } = await supabase.rpc("my_event_stats");
    const m: Record<string, { views: number; saves: number }> = {};
    for (const r of (st as any[]) ?? []) m[r.event_id] = { views: Number(r.views_30d), saves: Number(r.saves) };
    setStats(m);
    const { data: f } = await supabase.rpc("my_organizer_followers");
    setFollowers(typeof f === "number" ? f : f != null ? Number(f) : null);
  }

  // City typeahead against our own directory (needs a cities row for the id).
  useEffect(() => {
    if (city || cityQuery.trim().length < 2) {
      setCityPicks([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/places?input=${encodeURIComponent(cityQuery.trim())}`);
      const data = await res.json().catch(() => ({}));
      setCityPicks((data.predictions ?? []).slice(0, 5));
    }, 250);
    return () => clearTimeout(t);
  }, [cityQuery, city]);

  async function pickCity(description: string) {
    setCityPicks([]);
    setCityQuery(description);
    const { data } = await supabase
      .from("cities")
      .select("id, formatted_name, timezone")
      .eq("formatted_name", description)
      .maybeSingle();
    if (data) {
      setCity(data as CityRow);
    } else {
      setCity(null);
      setMessage({
        kind: "err",
        text: t("og_city_unknown", { city: description }),
      });
    }
  }

  async function insertEvent(e: {
    name: string;
    description: string | null;
    startIso: string;
    endIso: string | null;
    priceMin: number | null;
    priceMax: number | null;
    currency: string | null;
    url: string | null;
    image: string | null;
    venueName?: string | null;
    styleIdList?: string[];
    typeIdVal?: string | null;
  }): Promise<{ id?: string; error?: string }> {
    if (!userId || (!city && !isOnline)) return { error: "missing user or city" };

    let venueId: string | null = isOnline ? null : studioId || null;
    if (!isOnline && !venueId && e.venueName?.trim() && city) {
      const { data: v } = await supabase
        .from("venues")
        .insert({ name: e.venueName.trim(), city_id: city.id })
        .select("id")
        .single();
      venueId = v?.id ?? null;
    }

    const { data: ev, error } = await supabase
      .from("events")
      .insert({
        name: e.name.trim(),
        description: e.description,
        start_time: e.startIso,
        end_time: e.endIso,
        city_id: isOnline ? null : city!.id,
        is_online: isOnline,
        event_type_id: e.typeIdVal || null,
        price_min: e.priceMin,
        price_max: e.priceMax,
        currency: e.currency || "EUR",
        external_url: e.url,
        venue_id: venueId,
        timezone: isOnline ? browserTz : city!.timezone,
        source: "organizer",
        // organizer_id is a foreign key to the organizers directory (used by
        // crawled listings), not to auth users — ownership is created_by.
        created_by: userId,
      })
      .select("id")
      .single();
    if (error || !ev) return { error: error?.message ?? "insert failed" };

    for (const sid of e.styleIdList ?? []) {
      await supabase.from("event_styles").insert({ event_id: ev.id, style_id: sid });
    }
    if (e.image) {
      await supabase.from("event_images").insert({ event_id: ev.id, image_url: e.image });
    }
    return { id: ev.id };
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setMessage(null);
    setPublishedUrl(null);
    if (!name.trim() || !start || (!isOnline && !city)) {
      setMessage({ kind: "err", text: t("og_required") });
      return;
    }
    if (isOnline && !ticketUrl.trim()) {
      setMessage({ kind: "err", text: t("og_online_link_req") });
      return;
    }
    const tzUsed = isOnline ? browserTz : city!.timezone;
    setSaving(true);
    const r = await insertEvent({
      name,
      description: description.trim() || null,
      startIso: zonedToUtc(start, tzUsed),
      endIso: end ? zonedToUtc(end, tzUsed) : null,
      priceMin: priceMin ? Number(priceMin) : null,
      priceMax: priceMax ? Number(priceMax) : null,
      currency,
      url: ticketUrl.trim() || null,
      image: imageUrl.trim() || null,
      venueName,
      styleIdList: styleIds,
      typeIdVal: typeId || null,
    });
    setSaving(false);
    if (r.error) {
      setMessage({ kind: "err", text: t("og_publish_failed", { error: r.error }) });
      return;
    }
    setPublishedUrl(`/events/${r.id}`);
    setMessage({ kind: "ok", text: t("og_published") });
    setName("");
    setVenueName("");
    setStart("");
    setEnd("");
    setPriceMin("");
    setPriceMax("");
    setTicketUrl("");
    setImageUrl("");
    setDescription("");
    setStyleIds([]);
    loadMine();
  }

  async function handleImportFetch() {
    setImportNote(null);
    setImported([]);
    if (!importUrl.trim()) return;
    setImporting(true);
    const res = await fetch("/api/import-events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: importUrl.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setImporting(false);
    if (data.status === "ok") {
      setImported(data.events.map((e: any) => ({ ...e, selected: true })));
    } else if (data.status === "blocked_by_robots") {
      setImportNote(t("og_robots_import"));
    } else if (data.status === "fetch_failed") {
      setImportNote(t("og_fetch_failed"));
    } else if (data.error) {
      setImportNote(data.error);
    } else {
      setImportNote(t("og_none_found"));
    }
  }

  async function handleImportSelected() {
    if (!city) {
      setImportNote(t("og_need_city_first"));
      return;
    }
    const chosen = imported.filter((e) => e.selected);
    setImporting(true);
    let ok = 0;
    let failed = 0;
    for (const e of chosen) {
      const r = await insertEvent({
        name: e.name,
        description: e.description,
        startIso: e.start,
        endIso: e.end,
        priceMin: e.price,
        priceMax: e.price,
        currency: e.currency,
        url: e.url,
        image: e.image,
        venueName: e.venueName,
        styleIdList: [],
        typeIdVal: null,
      });
      if (r.error) failed++;
      else ok++;
    }
    setImporting(false);
    setImported([]);
    setImportUrl("");
    setImportNote(
      failed
        ? t("og_import_done_fail", { n: String(ok), f: String(failed) })
        : t("og_import_done", { n: String(ok) })
    );
    loadMine();
  }

  async function handleIcalSubmit() {
    setIcalNote(null);
    if (!icalUrl.trim() || !icalCity.trim()) {
      setIcalNote(t("og_ical_need_both"));
      return;
    }
    setIcalBusy(true);
    const res = await fetch("/api/sources/submit-ical", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: icalUrl.trim(), city: icalCity.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setIcalBusy(false);
    if (data.status === "subscribed") {
      setIcalNote(
        t("og_ical_subscribed", {
          n: String(data.upcoming),
          city: data.city,
          inserted: String(data.inserted),
        })
      );
      setIcalUrl("");
      setIcalCity("");
    } else if (data.status === "blocked_by_robots") {
      setIcalNote(t("og_robots_sub"));
    } else if (data.status === "blocked_target") {
      setIcalNote(t("og_unreachable"));
    } else if (data.status === "not_ical") {
      setIcalNote(data.message ?? t("og_not_ical"));
    } else if (data.status === "no_future_events") {
      setIcalNote(data.message ?? t("og_no_future"));
    } else if (data.status === "unknown_city") {
      setIcalNote(t("og_unknown_city"));
    } else {
      setIcalNote(data.error ?? t("og_feed_failed"));
    }
  }

  async function openEdit(id: string) {
    if (editId === id) { setEditId(null); return; }
    const { data } = await supabase
      .from("events")
      .select("id, name, description, start_time, end_time, price_min, price_max, currency, external_url, timezone, cancelled, event_images(image_url)")
      .eq("id", id).maybeSingle();
    if (!data) return;
    setEdit({
      name: data.name ?? "", description: data.description ?? "", tz: data.timezone,
      start: utcToLocalInput(data.start_time, data.timezone), end: utcToLocalInput(data.end_time, data.timezone),
      priceMin: data.price_min ?? "", priceMax: data.price_max ?? "", currency: data.currency ?? "EUR",
      url: data.external_url ?? "", cancelled: !!data.cancelled,
      image: (data as any).event_images?.[0]?.image_url ?? "", imageWas: (data as any).event_images?.[0]?.image_url ?? "",
    });
    setEditNote("");
    setEditId(id);
  }

  async function saveEdit(cancelledOverride?: boolean) {
    if (!editId || !userId || !edit || !edit.name.trim() || !edit.start) return;
    const cancelled = cancelledOverride ?? edit.cancelled;
    const { error } = await supabase.from("events").update({
      name: edit.name.trim(),
      description: edit.description.trim() || null,
      start_time: zonedToUtc(edit.start, edit.tz),
      end_time: edit.end ? zonedToUtc(edit.end, edit.tz) : null,
      price_min: edit.priceMin === "" ? null : Number(edit.priceMin),
      price_max: edit.priceMax === "" ? null : Number(edit.priceMax),
      currency: edit.currency,
      external_url: edit.url.trim() || null,
      cancelled,
    }).eq("id", editId).eq("created_by", userId);
    if (error) { setEditNote(t("og_publish_failed", { error: error.message })); return; }
    if ((edit.image ?? "") !== (edit.imageWas ?? "")) {
      await supabase.from("event_images").delete().eq("event_id", editId);
      if (edit.image) await supabase.from("event_images").insert({ event_id: editId, image_url: edit.image });
    }
    setEdit({ ...edit, cancelled, imageWas: edit.image ?? "" });
    setEditNote(t("og_edit_saved"));
    loadMine();
  }

  async function handleDuplicate(id: string) {
    const { data } = await supabase
      .from("events")
      .select("name, description, event_type_id, price_min, price_max, currency, external_url, venues:venue_id(name), cities:city_id(id, formatted_name, timezone), event_styles(style_id), event_images(image_url)")
      .eq("id", id).maybeSingle();
    if (!data) return;
    const d: any = data;
    setName(d.name ?? "");
    setDescription(d.description ?? "");
    setTypeId(d.event_type_id ?? "");
    setStyleIds((d.event_styles ?? []).map((x: any) => x.style_id));
    setVenueName(d.venues?.name ?? "");
    setPriceMin(d.price_min != null ? String(d.price_min) : "");
    setPriceMax(d.price_max != null ? String(d.price_max) : "");
    setCurrency(d.currency ?? "EUR");
    setTicketUrl(d.external_url ?? "");
    setImageUrl(d.event_images?.[0]?.image_url ?? "");
    if (d.cities) { setCity(d.cities as CityRow); setCityQuery(d.cities.formatted_name ?? ""); }
    setStart(""); setEnd("");
    setPublishedUrl(null);
    setMessage({ kind: "ok", text: t("og_dup_note") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string, eventName: string) {
    if (!window.confirm(t("og_remove_confirm", { name: eventName }))) return;
    await supabase.from("events").delete().eq("id", id);
    loadMine();
  }

  return (
    <div className="flex flex-col gap-8">
      {embedded ? <h2 className="text-xl font-bold text-white">{t("ev_title")}</h2> : <OwnedPages showEmpty={false} />}
      {/* Publish form */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">{t("og_publish_t")}</h2>
        <p className="mt-1 text-xs text-zinc-500">{t("og_publish_sub")}</p>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            {t("og_name")}
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Friday Kizomba Social" />
          </label>

          <label className={labelCls}>
            {t("og_type")}
            <select value={typeId} onChange={(e) => setTypeId(e.target.value)} className={`${inputCls} [&>option]:bg-[#14141F]`}>
              <option value="">{t("og_choose")}</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>

          {ONLINE_ON && (
            <label className="sm:col-span-2 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-zinc-200">
              <input type="checkbox" checked={isOnline} onChange={(e) => setIsOnline(e.target.checked)} className="mt-1 h-4 w-4" />
              <span>
                <span className="font-medium text-white">{t("og_online")}</span>
                <span className="block text-xs text-zinc-400">{t("og_online_hint")}</span>
              </span>
            </label>
          )}

          <label className={`${labelCls} ${isOnline ? "hidden" : ""}`}>
            {t("og_city")}
            <input
              value={cityQuery}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setCity(null);
              }}
              className={inputCls}
              placeholder={t("og_city_ph")}
            />
            {cityPicks.length > 0 && (
              <div className="mt-1 rounded-xl border border-white/10 bg-[#14141F]">
                {cityPicks.map((p) => (
                  <button
                    key={p.description}
                    type="button"
                    onClick={() => pickCity(p.description)}
                    className="block w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-white/5"
                  >
                    {p.description}
                  </button>
                ))}
              </div>
            )}
            {city && (
              <p className="mt-1 text-xs text-emerald-400">
                {city.formatted_name}{city.timezone ? ` · ${t("og_times_in", { tz: city.timezone.split("/")[1]?.replace("_", " ") ?? city.timezone })}` : ""}
              </p>
            )}
          </label>

          {studios.length > 0 && !isOnline && (
            <label className={labelCls}>
              {t("og_studio_pick")}
              <select value={studioId} onChange={(e) => pickStudio(e.target.value)} className={inputCls}>
                <option value="">–</option>
                {studios.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          )}

          <label className={`${labelCls} ${isOnline ? "hidden" : ""}`}>
            {t("og_venue")}
            <input value={venueName} onChange={(e) => { setVenueName(e.target.value); setStudioId(""); }} className={inputCls} placeholder={t("og_venue_ph")} />
          </label>

          <label className={labelCls}>
            {t("og_starts")}
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          </label>

          <label className={labelCls}>
            {t("og_ends")}
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className={labelCls}>
              {t("og_price_min")}
              <input type="number" min="0" step="0.01" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} className={inputCls} placeholder="0" />
            </label>
            <label className={labelCls}>
              {t("og_price_max")}
              <input type="number" min="0" step="0.01" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} className={inputCls} placeholder="0" />
            </label>
            <label className={labelCls}>
              {t("og_currency")}
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${inputCls} [&>option]:bg-[#14141F]`}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <label className={labelCls}>
            {t("og_ticket")}
            <input type="url" value={ticketUrl} onChange={(e) => setTicketUrl(e.target.value)} className={inputCls} placeholder="https://…" />
          </label>

          {userId && <PhotoUpload userId={userId} value={imageUrl} onChange={setImageUrl} />}

          <label className={`${labelCls} sm:col-span-2`}>
            {t("og_image")}
            <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={inputCls} placeholder={t("og_image_ph")} />
          </label>

          <label className={`${labelCls} sm:col-span-2`}>
            {t("og_description")}
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputCls} placeholder={t("og_description_ph")} />
          </label>

          {styles.length > 0 && (
            <div className="sm:col-span-2">
              <p className="text-xs text-zinc-500">{t("og_styles")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {styles.map((s) => {
                  const on = styleIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setStyleIds(on ? styleIds.filter((x) => x !== s.id) : [...styleIds, s.id])
                      }
                      className={`rounded-full px-3 py-1 text-xs transition ${
                        on
                          ? "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-white"
                          : "border border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
            >
              {saving ? t("og_publishing") : t("og_publish_btn")}
            </button>
            {message && (
              <span className={`text-xs ${message.kind === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
                {message.text}
              </span>
            )}
            {publishedUrl && (
              <Link href={publishedUrl} className="text-xs text-fuchsia-400 hover:text-fuchsia-300">
                {t("og_view")}
              </Link>
            )}
          </div>
        </form>
      </section>

      {/* Import from a link */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">{t("og_import_t")}</h2>
        <p className="mt-1 text-xs text-zinc-500">{t("og_import_sub")}</p>
        <div className="mt-3 flex gap-2">
          <input
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            className={inputCls}
            placeholder="https://yourstudio.com/events or https://…/calendar.ics"
          />
          <button
            onClick={handleImportFetch}
            disabled={importing}
            className="flex-shrink-0 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-fuchsia-400/50 hover:text-white disabled:opacity-50"
          >
            {importing ? t("og_reading") : t("og_read_btn")}
          </button>
        </div>
        {importNote && <p className="mt-2 text-xs text-zinc-400">{importNote}</p>}
        {imported.length > 0 && (
          <div className="mt-3">
            {imported.map((e, i) => (
              <label key={i} className="mt-1 flex items-start gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={e.selected}
                  onChange={() =>
                    setImported(imported.map((x, j) => (j === i ? { ...x, selected: !x.selected } : x)))
                  }
                  className="mt-1"
                />
                <span>
                  {e.name}
                  <span className="text-zinc-500"> · {new Date(e.start).toLocaleString()}</span>
                </span>
              </label>
            ))}
            <button
              onClick={handleImportSelected}
              disabled={importing}
              className="mt-3 rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
            >
              {importing ? t("og_publishing") : t("og_publish_selected", { n: String(imported.filter((e) => e.selected).length) })}
            </button>
          </div>
        )}
      </section>

      {/* Subscribe an iCal feed */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">{t("og_sync_t")}</h2>
        <p className="mt-1 text-xs text-zinc-500">{t("og_sync_sub")}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_220px_auto]">
          <input
            value={icalUrl}
            onChange={(e) => setIcalUrl(e.target.value)}
            className={inputCls}
            placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
          />
          <input
            value={icalCity}
            onChange={(e) => setIcalCity(e.target.value)}
            className={inputCls}
            placeholder={t("og_ical_city_ph")}
          />
          <button
            onClick={handleIcalSubmit}
            disabled={icalBusy}
            className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
          >
            {icalBusy ? t("og_checking") : t("og_subscribe")}
          </button>
        </div>
        {icalNote && <p className="mt-2 text-xs text-zinc-400">{icalNote}</p>}
      </section>

      {/* My events */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">{t("og_your_events")}</h2>
        {followers ? <p className="mt-1 text-xs text-zinc-400">{t("og_stat_followers")}: {followers}</p> : null}
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">{t("og_nothing")}</p>
        ) : (
          <div className="mt-3 divide-y divide-white/5">
            {mine.map((e) => (
              <div key={e.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Link href={`/events/${e.id}`} className="text-sm font-medium text-white hover:text-fuchsia-300">
                      {e.name}
                    </Link>
                    {e.cancelled && <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-300">{t("og_cancelled")}</span>}
                    <p className="text-xs text-zinc-500">
                      {new Date(e.start_time).toLocaleString()} · {e.is_online ? t("ev_online") : e.cities?.formatted_name ?? ""}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {stats[e.id]?.views ?? 0} {t("og_stat_views")} · {stats[e.id]?.saves ?? 0} {t("og_stat_saves")}
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 gap-2">
                    <button onClick={() => openEdit(e.id)} className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-white transition hover:bg-white/10">
                      {editId === e.id ? t("og_close") : t("og_edit")}
                    </button>
                    <button onClick={() => handleDuplicate(e.id)} className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-white transition hover:bg-white/10">
                      {t("og_duplicate")}
                    </button>
                    <button
                      onClick={() => handleDelete(e.id, e.name)}
                      className="rounded-full border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/10"
                    >
                      {t("og_remove")}
                    </button>
                  </div>
                </div>
                {editId === e.id && edit && (
                  <div className="mt-3 grid gap-3 rounded-xl bg-black/20 p-4 sm:grid-cols-2">
                    <label className={`${labelCls} sm:col-span-2`}>{t("og_name")}
                      <input value={edit.name} onChange={(x) => setEdit({ ...edit, name: x.target.value })} className={inputCls} /></label>
                    <label className={labelCls}>{t("og_starts")}
                      <input type="datetime-local" value={edit.start} onChange={(x) => setEdit({ ...edit, start: x.target.value })} className={inputCls} /></label>
                    <label className={labelCls}>{t("og_ends")}
                      <input type="datetime-local" value={edit.end} onChange={(x) => setEdit({ ...edit, end: x.target.value })} className={inputCls} /></label>
                    <label className={labelCls}>{t("og_price_min")}
                      <input type="number" min="0" value={edit.priceMin} onChange={(x) => setEdit({ ...edit, priceMin: x.target.value })} className={inputCls} /></label>
                    <label className={labelCls}>{t("og_price_max")}
                      <input type="number" min="0" value={edit.priceMax} onChange={(x) => setEdit({ ...edit, priceMax: x.target.value })} className={inputCls} /></label>
                    <label className={`${labelCls} sm:col-span-2`}>{t("og_ticket")}
                      <input value={edit.url} onChange={(x) => setEdit({ ...edit, url: x.target.value })} className={inputCls} /></label>
                    {userId && <PhotoUpload userId={userId} value={edit.image ?? ""} onChange={(u) => setEdit({ ...edit, image: u })} />}
                    <label className={`${labelCls} sm:col-span-2`}>{t("og_description")}
                      <textarea rows={3} value={edit.description} onChange={(x) => setEdit({ ...edit, description: x.target.value })} className={inputCls} /></label>
                    <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                      <button onClick={() => saveEdit()} className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white">{t("og_save_changes")}</button>
                      <button onClick={() => saveEdit(!edit.cancelled)} className="rounded-full border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/10">
                        {edit.cancelled ? t("og_reopen_ev") : t("og_cancel_ev")}
                      </button>
                      {editNote && <span className="text-xs text-emerald-400">{editNote}</span>}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
