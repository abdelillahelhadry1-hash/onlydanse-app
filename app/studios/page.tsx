export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import Link from "next/link";
import { supabaseRead } from "@/lib/supabaseRead";
import { resolveCityId } from "@/lib/events";
import { pickCity, metroLabel } from "@/lib/cityPref";
import { getVenues } from "@/lib/directory";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
export async function generateMetadata({ searchParams }: { searchParams: { city?: string } }): Promise<Metadata> {
  const c = searchParams?.city?.trim();
  const named = c && c.toLowerCase() !== "anywhere" ? c.split(",")[0].slice(0, 60) : null;
  return pageMeta({
    title: named ? `Dance studios in ${named} | OnlyDanse` : "Dance studios and venues | OnlyDanse",
    description: named ? `Dance studios and venues in ${named}: where to learn and dance, with upcoming events.` : "Find dance studios and venues in your city, with their upcoming events.",
    path: named ? `/studios?city=${encodeURIComponent(named)}` : "/studios",
  });
}


// Studios tab. The selected city rides in from the URL (carried across tabs
// by CategoryNav); with no city in the URL we scope to the visitor's
// detected city, and city=anywhere lists every studio.
export default async function StudiosPage({
  searchParams,
}: {
  searchParams: { city?: string };
}) {
  const lang = getLang();
  const rawCity = searchParams.city?.trim() ?? "";
  const anywhere = rawCity.toLowerCase() === "anywhere";
  const city = pickCity(searchParams.city);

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

  const cityLabel = city ? await metroLabel(city) : null;

  const empty = (!studios || studios.length === 0) && venues.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        {cityLabel ? translate(lang, "st_title_city", { city: cityLabel }) : translate(lang, "nav_studios")}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">{translate(lang, "st_sub")}</p>

      {empty ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">
            {cityLabel ? translate(lang, "tp_empty_in", { empty: translate(lang, "st_empty"), city: cityLabel }) : translate(lang, "st_empty")}
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            {translate(lang, "st_cta_pre")}{" "}
            <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
              {translate(lang, "st_cta_link")}
            </a>
            .
          </p>
          {city && (
            <Link
              href="?city=anywhere"
              className="mt-4 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300"
            >
              {translate(lang, "st_browse")}
            </Link>
          )}
        </div>
      ) : (
        <>
          {studios && studios.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-semibold text-white">{translate(lang, "st_listed")}</h2>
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
                        {translate(lang, "st_visit")}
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
                {cityLabel ? translate(lang, "st_venues_city", { city: cityLabel }) : translate(lang, "st_venues")}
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
                      {translate(lang, v.event_count === 1 ? "st_listed_one" : "st_listed_many", { n: String(v.event_count) })}
                    </p>
                  </Link>
                ))}
              </div>
            </>
          )}

          {city && (
            <p className="mt-6 text-sm text-zinc-500">
              <Link href="?city=anywhere" className="text-fuchsia-400 hover:text-fuchsia-300">
                {translate(lang, "st_browse")}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
