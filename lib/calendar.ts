// Calendar links for an event. Times are UTC, so every calendar app shows the right local time.
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function calendarRange(ev: { start_time: string; end_time?: string | null }) {
  const start = new Date(ev.start_time);
  const end = ev.end_time ? new Date(ev.end_time) : new Date(start.getTime() + 2 * 3600e3);
  return { s: stamp(start.toISOString()), e: stamp(end.toISOString()) };
}

export function googleCalendarUrl(ev: any, url: string, where: string) {
  const { s, e } = calendarRange(ev);
  const q = new URLSearchParams({ action: "TEMPLATE", text: ev.name, dates: `${s}/${e}`, details: `${url}`, location: where });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function outlookCalendarUrl(ev: any, url: string, where: string) {
  const start = new Date(ev.start_time);
  const end = ev.end_time ? new Date(ev.end_time) : new Date(start.getTime() + 2 * 3600e3);
  const q = new URLSearchParams({ path: "/calendar/action/compose", rru: "addevent", subject: ev.name, startdt: start.toISOString(), enddt: end.toISOString(), body: url, location: where });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q.toString()}`;
}

const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function icsFile(ev: any, url: string, where: string) {
  const { s, e } = calendarRange(ev);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OnlyDanse//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${ev.id}@onlydanse.com`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${s}`, `DTEND:${e}`,
    `SUMMARY:${esc(ev.name)}`, `LOCATION:${esc(where)}`, `URL:${url}`, `DESCRIPTION:${esc(url)}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

export function mapsUrl(venue: any, cityName?: string | null) {
  if (venue?.lat != null && venue?.lng != null) return `https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}`;
  const text = [venue?.name, venue?.address, cityName].filter(Boolean).join(", ");
  return text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}` : null;
}

// One calendar feed with many events, for "subscribe in your calendar app".
export function icsFeed(events: any[], siteUrl: string, calName: string) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OnlyDanse//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(calName)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"];
  for (const ev of events) {
    const { s, e } = calendarRange(ev);
    const where = ev.is_online ? ["Online", ev.external_url].filter(Boolean).join(": ") : [ev.venues?.name, ev.venues?.address, ev.cities?.formatted_name].filter(Boolean).join(", ");
    lines.push("BEGIN:VEVENT", `UID:${ev.id}@onlydanse.com`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${s}`, `DTEND:${e}`,
      `SUMMARY:${esc(ev.name)}`, `LOCATION:${esc(where)}`, `URL:${siteUrl}/events/${ev.id}`, `DESCRIPTION:${esc(`${siteUrl}/events/${ev.id}`)}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
