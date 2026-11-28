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
  price: number | null;
  currency: string | null;
};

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

      const { price, currency } = extractPrice(item.offers);

      out.push({
        name: String(item.name).slice(0, 200),
        url: absoluteUrl(item.url ?? null, baseUrl),
        start,
        end: toIso(item.endDate),
        description: item.description ? String(item.description).slice(0, 2000) : null,
        image: absoluteUrl(firstImage(item.image), baseUrl),
        venueName: flattenText(location) ,
        address: addressText,
        price,
        currency,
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
