// Names that must never be (re-)listed: the owner asked to be removed
// (e.g. Seven Dance Gràcia, Dec 2026). Rows live in blocked_listings so a
// removal does not need a deploy.

export function normalizeListingName(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type BlockedRow = { name: string; kind: string; city_id: string | null };

// One cache per serverless invocation; the table is tiny.
let cache: BlockedRow[] | null = null;

async function loadBlocked(supabase: any): Promise<BlockedRow[]> {
  if (cache) return cache;
  const { data } = await supabase.from("blocked_listings").select("name, kind, city_id").limit(500);
  cache = (data as BlockedRow[]) ?? [];
  return cache;
}

export async function isBlockedListing(
  supabase: any,
  kind: "venue" | "organizer",
  cityId: string | null,
  name: string
): Promise<boolean> {
  const n = normalizeListingName(name);
  if (n.length < 3) return false;
  for (const r of await loadBlocked(supabase)) {
    if (r.kind !== kind) continue;
    if (r.city_id && cityId && r.city_id !== cityId) continue;
    const b = normalizeListingName(r.name);
    if (!b) continue;
    // Exact match, or a "contains" match for longer names so variants like
    // "Seven Dance Gracia Barcelona" are caught too.
    if (n === b || (b.length >= 10 && (n.includes(b) || b.includes(n)))) return true;
  }
  return false;
}
