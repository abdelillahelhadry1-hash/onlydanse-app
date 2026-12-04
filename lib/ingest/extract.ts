// Extracts schema.org Event objects from a web page's JSON-LD blocks.
// Works on any site that publishes structured data (studios, festivals, ticketing pages).

export type ExtractedEvent = {
  name: string;
  url: string | null;
  start: string; // ISO
  end: string | null;
  description: string | null;
  image: string | null;
  venueName: string | null;
  address: string | null;
  organizerName: string | null;
  price: number | null;
  currency: string | null;
  lat: number | null;
  lng: number | null;
  // True only when the source itself marks the event as online.
  online?: boolean;
};

// schema.org: OnlineEventAttendanceMode, or a VirtualLocation with no physical
// place alongside it. "Mixed" (online AND in person) stays a normal city event.
export function isOnlineJsonLd(item: any): boolean {
  const mode = String(item?.eventAttendanceMode ?? "");
  if (/MixedEventAttendanceMode/i.test(mode)) return false;
  const locs = ([] as any[]).concat(item?.location ?? []);
  const types = locs.map((l) => String(l?.["@type"] ?? "").toLowerCase());
  const hasPlace = types.some((t) => t && t !== "virtuallocation");
  if (hasPlace) return false;
  if (/OnlineEventAttendanceMode/i.test(mode)) return true;
  return types.length > 0 && types.every((t) => t === "virtuallocation");
}

// iCal LOCATION that is clearly an online room, not a place.
export function isOnlineIcsLocation(loc: string | null | undefined): boolean {
  const s = (loc ?? "").trim();
  if (!s) return false;
  return /^(online|virtual|zoom|live ?stream)\b/i.test(s) || /^https?:\/\/\S+$/i.test(s) || /(zoom\.us|meet\.google\.com|teams\.microsoft\.com)/i.test(s);
}

const EVENT_TYPES = new Set([
  "event",
  "danceevent",
  "socialevent",
  "educationevent",
  "festival",
  "musicevent",
  "exhibitionevent",
]);

function* walk(node: any): Generator<any> {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const n of node) yield* walk(n);
    return;
  }
  if (typeof node !== "object") return;
  yield node;
  if (node["@graph"]) yield* walk(node["@graph"]);
  if (node.itemListElement) yield* walk(node.itemListElement);
  if (node.item) yield* walk(node.item);
  if (node.subEvent) yield* walk(node.subEvent);
}

function toIso(value: any): string | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function firstImage(image: any): string | null {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) return firstImage(image[0]);
  if (typeof image === "object") return image.url ?? image.contentUrl ?? null;
  return null;
}

function flattenText(value: any): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return flattenText(value[0]);
  if (typeof value === "object") return value.name ?? null;
  return null;
}

function extractPrice(offers: any): { price: number | null; currency: string | null } {
  const list = !offers ? [] : Array.isArray(offers) ? offers : [offers];
  for (const o of list) {
    if (!o || typeof o !== "object") continue;
    const raw = o.price ?? o.lowPrice;
    if (raw == null) continue;
    const n = typeof raw === "number" ? raw : parseFloat(String(raw).replace(",", "."));
    if (!isNaN(n)) {
      return { price: n, currency: o.priceCurrency ?? null };
    }
  }
  return { price: null, currency: null };
}


// Source pages often HTML-escape their JSON-LD strings, sometimes twice
// ("&amp;#8211;"). Decode named and numeric entities until stable.
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "\u2013", mdash: "\u2014", hellip: "\u2026",
  rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C",
};
export function decodeEntities(value: string): string {
  let out = value;
  for (let i = 0; i < 3; i++) {
    const next = out.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body) => {
      if (body[0] === "#") {
        const code =
          body[1] === "x" || body[1] === "X"
            ? parseInt(body.slice(2), 16)
            : parseInt(body.slice(1), 10);
        if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
          try {
            return String.fromCodePoint(code);
          } catch {
            return m;
          }
        }
        return m;
      }
      return NAMED_ENTITIES[body] ?? m;
    });
    if (next === out) break;
    out = next;
  }
  return out;
}

function clean(value: string | null): string | null {
  return value == null ? null : decodeEntities(value).trim();
}

function absoluteUrl(url: string | null, base: string): string | null {
  if (!url) return null;
  try {
    return new URL(url, base).toString();
  } catch {
    return null;
  }
}

export function extractEventsFromHtml(html: string, baseUrl: string): ExtractedEvent[] {
  const out: ExtractedEvent[] = [];
  const blocks = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );

  for (const block of blocks) {
    let data: any;
    try {
      data = JSON.parse(block[1]);
    } catch {
      continue;
    }

    for (const item of walk(data)) {
      const types = ([] as any[])
        .concat(item?.["@type"] ?? [])
        .map((t) => String(t).toLowerCase());
      if (!types.some((t) => EVENT_TYPES.has(t))) continue;

      const start = toIso(item.startDate);
      if (!item.name || !start) continue;

      const location = Array.isArray(item.location) ? item.location[0] : item.location;
      const address = location?.address;
      const addressText =
        typeof address === "string"
          ? address
          : [address?.streetAddress, address?.addressLocality]
              .filter(Boolean)
              .join(", ") || null;

      const online = isOnlineJsonLd(item);
      const { price, currency } = extractPrice(item.offers);
      const org = Array.isArray(item.organizer) ? item.organizer[0] : item.organizer;
      const organizerName = org
        ? typeof org === "string"
          ? org
          : org.name
            ? String(org.name)
            : null
        : null;
      const geo = location?.geo;
      const lat = geo?.latitude != null ? parseFloat(String(geo.latitude)) : null;
      const lng = geo?.longitude != null ? parseFloat(String(geo.longitude)) : null;

      out.push({
        name: clean(String(item.name))!.slice(0, 200),
        url: absoluteUrl(item.url ?? null, baseUrl),
        start,
        end: toIso(item.endDate),
        description: item.description ? clean(String(item.description))!.slice(0, 2000) : null,
        image: absoluteUrl(firstImage(item.image), baseUrl),
        venueName: online ? null : clean(flattenText(location)),
        address: online ? null : clean(addressText),
        ...(online ? { online: true } : {}),
        organizerName: organizerName ? clean(organizerName)!.slice(0, 200) : null,
        price,
        currency,
        lat: lat != null && Number.isFinite(lat) ? lat : null,
        lng: lng != null && Number.isFinite(lng) ? lng : null,
      });
    }
  }

  // dedupe by name+start
  const seen = new Set<string>();
  return out.filter((e) => {
    const key = `${e.name.toLowerCase()}|${e.start}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// iCal (.ics) feeds: studios and organizers often publish a public calendar
// feed; each VEVENT becomes an ExtractedEvent.
function unfoldIcs(text: string): string[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && out.length) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

// Convert a wall-clock time in an IANA zone to the UTC instant.
function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string): string | null {
  try {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    });
    const parts = fmt.formatToParts(new Date(guess));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
    return new Date(guess - (asUtc - guess)).toISOString();
  } catch {
    return null;
  }
}

function icsDate(value: string, tzid?: string): string | null {
  // DTSTART:20261205T190000Z | DTSTART;TZID=Europe/Lisbon:20261205T190000 | 20261205
  const v = value.trim();
  const m = v.match(/(\d{8})(?:T(\d{6})(Z?))?/);
  if (!m) return null;
  const [, d, t, z] = m;
  const y = Number(d.slice(0, 4)), mo = Number(d.slice(4, 6)), day = Number(d.slice(6, 8));
  const h = t ? Number(t.slice(0, 2)) : 0, mi = t ? Number(t.slice(2, 4)) : 0;
  if (z) return toIso(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}Z`);
  if (tzid && t) {
    const converted = zonedToUtc(y, mo, day, h, mi, tzid);
    if (converted) return converted;
  }
  // Floating local time: treat as UTC-naive (best effort without a zone).
  return toIso(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}:00`);
}

export function extractEventsFromIcs(text: string, baseUrl: string): ExtractedEvent[] {
  const lines = unfoldIcs(text);
  const out: ExtractedEvent[] = [];
  let cur: Record<string, string> | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      cur = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (cur) {
        const start = cur.DTSTART ? icsDate(cur.DTSTART, cur.DTSTART_TZID) : null;
        const name = cur.SUMMARY;
        if (name && start) {
          out.push({
            name: clean(name)!.slice(0, 200),
            url: absoluteUrl(cur.URL ?? null, baseUrl),
            start,
            end: cur.DTEND ? icsDate(cur.DTEND, cur.DTEND_TZID) : null,
            description: cur.DESCRIPTION
              ? clean(cur.DESCRIPTION.replace(/\\n/g, "\n").replace(/\\,/g, ","))!.slice(0, 2000)
              : null,
            image: null,
            venueName: isOnlineIcsLocation(cur.LOCATION) ? null : clean(cur.LOCATION ?? null),
            address: isOnlineIcsLocation(cur.LOCATION) ? null : clean(cur.LOCATION ?? null),
            ...(isOnlineIcsLocation(cur.LOCATION) ? { online: true } : {}),
            organizerName: cur.ORGANIZER_CN
              ? cur.ORGANIZER_CN.slice(0, 200)
              : cur.ORGANIZER && !cur.ORGANIZER.toLowerCase().startsWith("mailto:")
                ? cur.ORGANIZER.slice(0, 200)
                : null,
            lat: null,
            lng: null,
            price: null,
            currency: null,
          });
        }
      }
      cur = null;
      continue;
    }
    if (!cur) continue;
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const rawKey = line.slice(0, idx);
    const key = rawKey.split(";")[0].toUpperCase();
    const value = line.slice(idx + 1);
    if (!(key in cur)) cur[key] = value;
    const tz = rawKey.match(/TZID=([^;:]+)/i);
    if (tz && !(key + "_TZID" in cur)) cur[key + "_TZID"] = tz[1];
    if (key === "ORGANIZER") {
      const cn = rawKey.match(/CN=(?:"([^"]+)"|([^;:]+))/i);
      if (cn && !("ORGANIZER_CN" in cur)) cur.ORGANIZER_CN = cn[1] ?? cn[2];
    }
  }
  return out;
}
