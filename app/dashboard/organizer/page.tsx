"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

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

const inputCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-fuchsia-400/50 focus:outline-none";
const labelCls = "block text-xs text-zinc-500";

export default function OrganizerDashboard() {
  const supabase = supabaseBrowserClient();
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
      .select("id, name, start_time, cities:city_id(formatted_name)")
      .eq("created_by", userId)
      .gte("start_time", new Date(Date.now() - 86400000).toISOString())
      .order("start_time", { ascending: true });
    setMine(data ?? []);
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
        text: `${description} is not in our city directory yet — search for it on the events page first so we add it.`,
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
    if (!userId || !city) return { error: "missing user or city" };

    let venueId: string | null = null;
    if (e.venueName?.trim()) {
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
        city_id: city.id,
        event_type_id: e.typeIdVal || null,
        price_min: e.priceMin,
        price_max: e.priceMax,
        currency: e.currency || "EUR",
        external_url: e.url,
        venue_id: venueId,
        timezone: city.timezone,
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
    if (!name.trim() || !start || !city) {
      setMessage({ kind: "err", text: "Name, city and start date/time are required." });
      return;
    }
    setSaving(true);
    const r = await insertEvent({
      name,
      description: description.trim() || null,
      startIso: zonedToUtc(start, city.timezone),
      endIso: end ? zonedToUtc(end, city.timezone) : null,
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
      setMessage({ kind: "err", text: `Could not publish: ${r.error}` });
      return;
    }
    setPublishedUrl(`/events/${r.id}`);
    setMessage({ kind: "ok", text: "Published — your event is live now." });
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
      setImportNote("That site disallows automated reading (robots.txt), so we can't import from it.");
    } else if (data.status === "fetch_failed") {
      setImportNote("Couldn't load that page. Check the link and try again.");
    } else if (data.error) {
      setImportNote(data.error);
    } else {
      setImportNote("No events found on that page. We read schema.org event markup and iCal feeds.");
    }
  }

  async function handleImportSelected() {
    if (!city) {
      setImportNote("Pick the event's city above first — imported events need a city.");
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
    setImportNote(`Imported ${ok} event${ok === 1 ? "" : "s"}${failed ? `, ${failed} failed` : ""}. They are live now.`);
    loadMine();
  }

  async function handleIcalSubmit() {
    setIcalNote(null);
    if (!icalUrl.trim() || !icalCity.trim()) {
      setIcalNote("Add both the feed link and its city.");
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
        `Subscribed! ${data.upcoming} upcoming event${data.upcoming === 1 ? "" : "s"} in ${data.city} — ${data.inserted} published now, and we re-read the feed every day.`
      );
      setIcalUrl("");
      setIcalCity("");
    } else if (data.status === "blocked_by_robots") {
      setIcalNote("That site disallows automated reading (robots.txt), so we can't subscribe to it.");
    } else if (data.status === "blocked_target") {
      setIcalNote("That address can't be reached from here.");
    } else if (data.status === "not_ical") {
      setIcalNote(data.message ?? "That link is not an iCal feed.");
    } else if (data.status === "no_future_events") {
      setIcalNote(data.message ?? "The feed works but has no upcoming events.");
    } else if (data.status === "unknown_city") {
      setIcalNote("Couldn't place that city. Try the nearest larger city.");
    } else {
      setIcalNote(data.error ?? "Couldn't load that feed. Check the link and try again.");
    }
  }

  async function handleDelete(id: string, eventName: string) {
    if (!window.confirm(`Remove "${eventName}"? This takes it off the site immediately.`)) return;
    await supabase.from("events").delete().eq("id", id);
    loadMine();
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Publish form */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Publish an event</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Goes live instantly — no review step. You can remove it anytime below.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            Event name *
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Friday Kizomba Social" />
          </label>

          <label className={labelCls}>
            Event type
            <select value={typeId} onChange={(e) => setTypeId(e.target.value)} className={`${inputCls} [&>option]:bg-[#14141F]`}>
              <option value="">Choose…</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            City *
            <input
              value={cityQuery}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setCity(null);
              }}
              className={inputCls}
              placeholder="Start typing your city"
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
                {city.formatted_name}{city.timezone ? ` · times in ${city.timezone.split("/")[1]?.replace("_", " ")} time` : ""}
              </p>
            )}
          </label>

          <label className={labelCls}>
            Venue
            <input value={venueName} onChange={(e) => setVenueName(e.target.value)} className={inputCls} placeholder="Studio or venue name" />
          </label>

          <label className={labelCls}>
            Starts *
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          </label>

          <label className={labelCls}>
            Ends
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className={labelCls}>
              Price min
              <input type="number" min="0" step="0.01" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} className={inputCls} placeholder="0" />
            </label>
            <label className={labelCls}>
              Price max
              <input type="number" min="0" step="0.01" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} className={inputCls} placeholder="0" />
            </label>
            <label className={labelCls}>
              Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${inputCls} [&>option]:bg-[#14141F]`}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <label className={labelCls}>
            Ticket / info link
            <input type="url" value={ticketUrl} onChange={(e) => setTicketUrl(e.target.value)} className={inputCls} placeholder="https://…" />
          </label>

          <label className={`${labelCls} sm:col-span-2`}>
            Image link
            <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={inputCls} placeholder="https://… (poster or photo)" />
          </label>

          <label className={`${labelCls} sm:col-span-2`}>
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputCls} placeholder="What dancers should know" />
          </label>

          {styles.length > 0 && (
            <div className="sm:col-span-2">
              <p className="text-xs text-zinc-500">Dance styles</p>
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
              {saving ? "Publishing…" : "Publish event"}
            </button>
            {message && (
              <span className={`text-xs ${message.kind === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
                {message.text}
              </span>
            )}
            {publishedUrl && (
              <Link href={publishedUrl} className="text-xs text-fuchsia-400 hover:text-fuchsia-300">
                View it →
              </Link>
            )}
          </div>
        </form>
      </section>

      {/* Import from a link */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Import from your site or calendar</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Paste a public page with event markup (schema.org) or an iCal feed (.ics, e.g. a public
          Google Calendar). We read the events; you review and publish them under your name.
        </p>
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
            {importing ? "Reading…" : "Read events"}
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
              {importing ? "Publishing…" : `Publish ${imported.filter((e) => e.selected).length} selected`}
            </button>
          </div>
        )}
      </section>

      {/* Subscribe an iCal feed */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Keep your calendar synced automatically</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Paste a public iCal feed (.ics) with your events — for example your public Google
          Calendar's "Secret address in iCal format" or your studio site's calendar feed. We read it
          now and re-read it every day, so new events appear on OnlyDanse by themselves.
        </p>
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
            placeholder="City (e.g. Lisbon)"
          />
          <button
            onClick={handleIcalSubmit}
            disabled={icalBusy}
            className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
          >
            {icalBusy ? "Checking…" : "Subscribe"}
          </button>
        </div>
        {icalNote && <p className="mt-2 text-xs text-zinc-400">{icalNote}</p>}
      </section>

      {/* My events */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Your events</h2>
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Nothing published yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-white/5">
            {mine.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/events/${e.id}`} className="text-sm font-medium text-white hover:text-fuchsia-300">
                    {e.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {new Date(e.start_time).toLocaleString()} · {e.cities?.formatted_name ?? ""}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(e.id, e.name)}
                  className="flex-shrink-0 rounded-full border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/10"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
