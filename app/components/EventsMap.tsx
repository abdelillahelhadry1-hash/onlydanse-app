"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export type MapPoint = { id: string; name: string; when: string; venue: string; lat: number; lng: number };
type L10n = { near: string; locating: string; denied: string; km: string; open: string };

function dist(a: number, b: number, c: number, d: number) {
  const p = Math.PI / 180;
  const x = Math.sin(((c - a) * p) / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin(((d - b) * p) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

export default function EventsMap({ points, t }: { points: MapPoint[]; t: L10n }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const LRef = useRef<any>(null);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !el.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView([20, 0], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      draw();
      if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [30, 30], maxZoom: 13 });
    })();
    return () => { dead = true; mapRef.current?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const L = LRef.current; if (!L || !layerRef.current) return;
    layerRef.current.clearLayers();
    for (const p of points) {
      const km = me ? dist(me.lat, me.lng, p.lat, p.lng) : null;
      const html = `<strong>${esc(p.name)}</strong><br/>${esc(p.when)}<br/>${esc(p.venue)}${km != null ? `<br/>${esc(t.km.replace("{d}", km < 10 ? km.toFixed(1) : String(Math.round(km))))}` : ""}<br/><a href="/events/${esc(p.id)}">${esc(t.open)} →</a>`;
      L.circleMarker([p.lat, p.lng], { radius: 8, color: "#fff", weight: 2, fillColor: "#d946ef", fillOpacity: 0.9 }).bindPopup(html).addTo(layerRef.current);
    }
    if (me) L.circleMarker([me.lat, me.lng], { radius: 7, color: "#fff", weight: 2, fillColor: "#3b82f6", fillOpacity: 1 }).addTo(layerRef.current);
  }
  useEffect(draw, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  function locate() {
    if (!navigator.geolocation) { setMsg(t.denied); return; }
    setMsg(t.locating);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const m = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMe(m); setMsg("");
        const L = LRef.current;
        const near = points.filter((p) => dist(m.lat, m.lng, p.lat, p.lng) < 60);
        const b = L.latLngBounds([[m.lat, m.lng], ...near.slice(0, 200).map((p) => [p.lat, p.lng])]);
        mapRef.current?.fitBounds(b, { padding: [30, 30], maxZoom: 13 });
      },
      () => setMsg(t.denied),
      { timeout: 10000 }
    );
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={locate} className="mb-3 rounded-full border border-white/15 px-4 py-1.5 text-sm text-zinc-200 hover:bg-white/5">📍 {t.near}</button>
      {msg && <span className="ml-3 text-sm text-zinc-400">{msg}</span>}
      <div ref={el} className="h-[65vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-white/10" />
    </div>
  );
}
