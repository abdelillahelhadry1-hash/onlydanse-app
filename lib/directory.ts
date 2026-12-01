import { supabaseRead } from "./supabaseRead";

// Real-world directory data: organizers and venues collected from crawled
// public listings (schema.org / iCal), plus claimed profiles.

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

export async function getOrganizerById(id: string): Promise<OrganizerRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseRead()
    .from("organizers")
    .select("id, name, slug, description, website, instagram, facebook, organization_name, events(count)")
    .eq("id", id)
    .maybeSingle();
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

export async function getVenueById(id: string): Promise<VenueRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseRead()
    .from("venues")
    .select("id, name, address, description, website, city_id, lat, lng, cities:city_id(formatted_name), events(count)")
    .eq("id", id)
    .maybeSingle();
  return data ? withCount([data])[0] : null;
}

export async function getEventsForOrganizer(organizerId: string) {
  const { data } = await supabaseRead()
    .from("events")
    .select(
      "*, cities:city_id(*), event_types:event_type_id(*), organizers:organizer_id(*), venues:venue_id(*), event_styles(style_id, styles(*)), event_images(*)"
    )
    .eq("organizer_id", organizerId)
    .gte("start_time", new Date().toISOString())
    .order("start_time", { ascending: true })
    .limit(24);
  return data ?? [];
}

export async function getEventsForVenue(venueId: string) {
  const { data } = await supabaseRead()
    .from("events")
    .select(
      "*, cities:city_id(*), event_types:event_type_id(*), organizers:organizer_id(*), venues:venue_id(*), event_styles(style_id, styles(*)), event_images(*)"
    )
    .eq("venue_id", venueId)
    .gte("start_time", new Date().toISOString())
    .order("start_time", { ascending: true })
    .limit(24);
  return data ?? [];
}
