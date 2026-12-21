import { unstable_cache } from "next/cache";
import { supabaseRead } from "./supabaseRead";

// Real-world directory data: organizers and venues collected from crawled
// public listings (schema.org / iCal), plus claimed profiles.

const profileIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OrganizerRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  organization_name: string | null;
  event_count: number;
};

export type VenueRow = {
  id: string;
  description?: string | null;
  website?: string | null;
  name: string;
  address: string | null;
  city_id: string | null;
  lat: number | null;
  lng: number | null;
  cities?: { formatted_name: string | null } | null;
  event_count: number;
};

function withCount(rows: any[]): any[] {
  return (rows ?? []).map((r: any) => ({
    ...r,
    event_count: r.events?.[0]?.count ?? 0,
  }));
}

export async function getOrganizers(cityId?: string | null): Promise<OrganizerRow[]> {
  const supabase = supabaseRead();
  let ids: string[] | null = null;
  if (cityId) {
    const { data: evs } = await supabase
      .from("events")
      .select("organizer_id")
      .eq("city_id", cityId)
      .gte("start_time", new Date().toISOString())
      .not("organizer_id", "is", null)
      .limit(500);
    ids = [...new Set((evs ?? []).map((e: any) => e.organizer_id))];
    if (!ids.length) return [];
  }
  let query = supabase
    .from("organizers")
    .select("id, name, slug, description, website, instagram, facebook, organization_name, events(count)")
    .limit(300);
  if (ids) query = query.in("id", ids);
  const { data } = await query;
  return withCount(data ?? [])
    .filter((o) => o.event_count > 0 || !cityId)
    .sort((a, b) => b.event_count - a.event_count)
    .slice(0, 48);
}

async function getOrganizerByIdUncached(id: string): Promise<OrganizerRow | null> {
  const { data, error } = await supabaseRead()
    .from("organizers")
    .select("id, name, slug, description, website, instagram, facebook, organization_name, events(count)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? withCount([data])[0] : null;
}

export async function getVenues(cityId?: string | null): Promise<VenueRow[]> {
  const supabase = supabaseRead();
  let query = supabase
    .from("venues")
    .select("id, name, address, city_id, lat, lng, cities:city_id(formatted_name), events(count)")
    .limit(300);
  if (cityId) query = query.eq("city_id", cityId);
  const { data } = await query;
  return withCount(data ?? [])
    .filter((v) => v.event_count > 0)
    .sort((a, b) => b.event_count - a.event_count)
    .slice(0, 48);
}

async function getVenueByIdUncached(id: string): Promise<VenueRow | null> {
  const { data, error } = await supabaseRead()
    .from("venues")
    .select("id, name, address, description, website, city_id, lat, lng, cities:city_id(formatted_name), events(count)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? withCount([data])[0] : null;
}

async function getEventsForOrganizerUncached(organizerId: string) {
  const { data, error } = await supabaseRead()
    .from("events")
    .select(
      "*, cities:city_id(*), event_types:event_type_id(*), organizers:organizer_id(*), venues:venue_id(*), event_styles(style_id, styles(*)), event_images(*)"
    )
    .eq("organizer_id", organizerId)
    .gte("start_time", new Date().toISOString())
    .order("start_time", { ascending: true })
    .limit(24);
  if (error) throw error;
  return data ?? [];
}

async function getEventsForVenueUncached(venueId: string) {
  const { data, error } = await supabaseRead()
    .from("events")
    .select(
      "*, cities:city_id(*), event_types:event_type_id(*), organizers:organizer_id(*), venues:venue_id(*), event_styles(style_id, styles(*)), event_images(*)"
    )
    .eq("venue_id", venueId)
    .gte("start_time", new Date().toISOString())
    .order("start_time", { ascending: true })
    .limit(24);
  if (error) throw error;
  return data ?? [];
}

// Cache the public data, never signed-in page HTML. Failed database reads
// are not cached as empty pages. Upcoming-event lists keep a shorter window.
const getOrganizerByIdCached = unstable_cache(getOrganizerByIdUncached, ["dir-organizer-by-id-v1"], { revalidate: 300 });
const getVenueByIdCached = unstable_cache(getVenueByIdUncached, ["dir-venue-by-id-v1"], { revalidate: 300 });
const getEventsForOrganizerCached = unstable_cache(getEventsForOrganizerUncached, ["dir-organizer-events-v1"], { revalidate: 120 });
const getEventsForVenueCached = unstable_cache(getEventsForVenueUncached, ["dir-venue-events-v1"], { revalidate: 120 });

export async function getOrganizerById(id: string) {
  if (!profileIdPattern.test(id)) return null;
  try { return await getOrganizerByIdCached(id); }
  catch (error) { console.error("getOrganizerById error:", error); return null; }
}
export async function getVenueById(id: string) {
  if (!profileIdPattern.test(id)) return null;
  try { return await getVenueByIdCached(id); }
  catch (error) { console.error("getVenueById error:", error); return null; }
}
export async function getEventsForOrganizer(id: string) {
  if (!profileIdPattern.test(id)) return [];
  try { return await getEventsForOrganizerCached(id); }
  catch (error) { console.error("getEventsForOrganizer error:", error); return []; }
}
export async function getEventsForVenue(id: string) {
  if (!profileIdPattern.test(id)) return [];
  try { return await getEventsForVenueCached(id); }
  catch (error) { console.error("getEventsForVenue error:", error); return []; }
}
