export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import Link from "next/link";
import { supabaseRead } from "@/lib/supabaseRead";
import { resolveCityId } from "@/lib/events";
import { geoFromHeaders } from "@/lib/geo";
import { getVenues } from "@/lib/directory";

// Studios tab. The selected city rides in from the URL (carried across tabs
// by CategoryNav); with no city in the URL we scope to the visitor's
// detected city, and city=anywhere lists every studio.
export default async function StudiosPage({
  searchParams,
}: {
  searchParams: { city?: string };
}) {
  const geo = geoFromHeaders(headers());
  const rawCity = searchParams.city?.trim() ?? "";
  const anywhere = rawCity.toLowerCase() === "anywhere";
  const city = anywhere ? null : rawCity || geo.city || null;

  let cityId: string | null = null;
  if (city) cityId = await resolveCityId(city);

  let query = supabaseRead()
    .from("studios")
    .select(
      "user_id, studio_name, address, description, website, city_id, cities:city_id(formatted_name)"
    )
    .limit(48);
  if (city && cityId) query = query.eq("city_id", cityId);

  // A named city that isn't in our city table yet simply has no studios.
  const { data: studios } = city && !cityId ? { data: [] as any[] } : await query;

  // Real venues where crawled dance events happen.
  const venues = city && !cityId ? [] : await getVenues(cityId);

  const cityLabel = city
    ? city.trim().replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  const empty = (!studios || studios.length === 0) && venues.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        Studios{cityLabel ? ` in ${cityLabel}` : ""}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">Find dance studios and venues in your area.</p>

      {empty ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">
            No studios listed{cityLabel ? ` in ${cityLabel}` : ""} yet
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            Studios and venues appear here as events are listed and owners join. Run a studio?{" "}
            <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
              Claim your listing
            </a>
            .
          </p>
          {city && (
            <Link
              href="?city=anywhere"
              className="mt-4 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300"
            >
              Browse studios everywhere →
            </Link>
          )}
        </div>
      ) : (
        <>
          {studios && studios.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-semibold text-white">Listed studios</h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {studios.map((s: any) => (
                  <div key={s.user_id} className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
                    <div className="h-11 w-11 rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 flex items-center justify-center font-bold text-white text-lg">
                      {s.studio_name?.[0]?.toUpperCase() ?? "S"}
                    </div>
                    <h3 className="mt-3 font-semibold text-white">{s.studio_name}</h3>
                    <p className="mt-1 text-sm text-zinc-500">{s.cities?.formatted_name ?? s.address ?? ""}</p>
                    {s.description && <p className="mt-2 text-sm text-zinc-400 line-clamp-2">{s.description}</p>}
                    {s.website && (
                      <a href={s.website} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300">
                        Visit website →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {venues.length > 0 && (
            <>
              <h2 className="mt-10 text-lg font-semibold text-white">
                Venues hosting dance events{cityLabel ? ` in ${cityLabel}` : ""}
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {venues.map((v) => (
                  <Link
                    key={v.id}
                    href={`/studios/${v.id}`}
                    className="group rounded-2xl border border-white/10 bg-[#14141F] p-5 hover:border-fuchsia-400/40 transition"
                  >
                    <div className="h-11 w-11 rounded-full bg-gradient-to-br from-rose-500 to-amber-400 flex items-center justify-center font-bold text-white text-lg">
                      {v.name?.[0]?.toUpperCase() ?? "V"}
                    </div>
                    <h3 className="mt-3 font-semibold text-white group-hover:text-fuchsia-300 transition line-clamp-1">
                      {v.name}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500 line-clamp-1">
                      {v.cities?.formatted_name ?? ""}
                      {v.address ? ` · ${v.address}` : ""}
                    </p>
                    <p className="mt-2 text-xs text-fuchsia-400">
                      {v.event_count} event{v.event_count === 1 ? "" : "s"} listed
                    </p>
                  </Link>
                ))}
              </div>
            </>
          )}

          {city && (
            <p className="mt-6 text-sm text-zinc-500">
              <Link href="?city=anywhere" className="text-fuchsia-400 hover:text-fuchsia-300">
                Browse studios everywhere →
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
