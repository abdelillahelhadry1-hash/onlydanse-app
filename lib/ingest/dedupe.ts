// Cross-source duplicate detection. The same real-world event often shows up
// on several platforms (sabaki, Ticketmaster, a studio site, festival feeds)
// with different URLs, so external_url alone cannot dedupe it. Two events are
// treated as the same when they share a city and UTC day and their normalized
// names are equal or one contains the other.

export function normalizeEventName(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9 ]+/g, " ") // punctuation to space
    .replace(/\b(19|20)\d{2}\b/g, " ") // standalone year tokens ("2026 edition")
    .replace(/\s+/g, " ")
    .trim();
}

function utcDayKey(iso: string): string {
  const d = new Date(iso);
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${m}-${day}`;
}

export function namesMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  // Containment with a floor so "Social" never matches "Zouk Social Night".
  return shorter.length >= 6 && longer.includes(shorter);
}

// In-memory index for the bulk festival path: seed it with the events already
// stored for the resolved cities, then with each kept row, so a run dedupes
// against both the database and itself.
export class EventDedupeIndex {
  private byKey = new Map<string, string[]>(); // cityId|utcDay -> normalized names

  add(cityId: string, startIso: string, name: string) {
    const key = `${cityId}|${utcDayKey(startIso)}`;
    const list = this.byKey.get(key) ?? [];
    list.push(normalizeEventName(name));
    this.byKey.set(key, list);
  }

  has(cityId: string, startIso: string, name: string): boolean {
    const key = `${cityId}|${utcDayKey(startIso)}`;
    const norm = normalizeEventName(name);
    return (this.byKey.get(key) ?? []).some((n) => namesMatch(n, norm));
  }
}

// Single-event check for the per-source pipeline path. Returns the existing
// row when another event already covers this one, so the caller can backfill
// instead of inserting a twin.
export async function findDuplicateEvent(
  supabase: any,
  cityId: string | null,
  name: string,
  startIso: string,
  excludeExternalUrl: string
): Promise<{ id: string } | null> {
  const dayStart = new Date(startIso);
  dayStart.setUTCHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart.getTime() + 86400000);
  // cityId null = online event: compare with other online events that day.
  let sel = supabase.from("events").select("id, name");
  sel = cityId ? sel.eq("city_id", cityId) : sel.eq("is_online", true);
  const { data } = await sel
    .gte("start_time", dayStart.toISOString())
    .lt("start_time", dayEnd.toISOString())
    .neq("external_url", excludeExternalUrl)
    .limit(100);
  const norm = normalizeEventName(name);
  const hit = (data ?? []).find((r: any) => namesMatch(normalizeEventName(r.name), norm));
  return hit ? { id: hit.id } : null;
}

// Backfill what the duplicate knew and the stored row lacks (description,
// price, image); never overwrites existing data.
export async function backfillEvent(
  supabase: any,
  eventId: string,
  e: {
    description: string | null;
    image: string | null;
    price: number | null;
    currency: string | null;
  }
) {
  const { data: cur } = await supabase
    .from("events")
    .select("description, price_min, currency")
    .eq("id", eventId)
    .maybeSingle();
  if (cur) {
    const patch: any = {};
    if (!cur.description && e.description) patch.description = e.description;
    if (cur.price_min == null && e.price != null) {
      patch.price_min = e.price;
      patch.price_max = e.price;
      patch.currency = e.currency ?? cur.currency ?? "EUR";
    }
    if (Object.keys(patch).length) {
      await supabase.from("events").update(patch).eq("id", eventId);
    }
  }
  if (e.image) {
    const { data: imgs } = await supabase
      .from("event_images")
      .select("event_id")
      .eq("event_id", eventId)
      .limit(1);
    if (!imgs || imgs.length === 0) {
      await supabase.from("event_images").insert({ event_id: eventId, image_url: e.image });
    }
  }
}
