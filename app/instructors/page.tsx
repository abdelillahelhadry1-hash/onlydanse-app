export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import Link from "next/link";
import { supabaseRead } from "@/lib/supabaseRead";
import { resolveCityId } from "@/lib/events";
import { pickCity, metroLabel } from "@/lib/cityPref";
import { getOrganizers } from "@/lib/directory";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
export async function generateMetadata({ searchParams }: { searchParams: { city?: string } }): Promise<Metadata> {
  const c = searchParams?.city?.trim();
  const named = c && c.toLowerCase() !== "anywhere" ? c.split(",")[0].slice(0, 60) : null;
  return pageMeta({
    title: named ? `Dance instructors and organizers in ${named} | OnlyDanse` : "Dance instructors and organizers | OnlyDanse",
    description: named ? `Dance instructors and organizers in ${named}: who teaches and runs the events.` : "Meet the dance teachers and organizers behind the events.",
    path: named ? `/instructors?city=${encodeURIComponent(named)}` : "/instructors",
  });
}


// Instructors tab: claimed teacher profiles first, then the organizers
// actually running events (collected from public listings). City rides in
// from the URL like the other tabs; city=anywhere lists everyone.
export default async function InstructorsPage({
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

  const { data: instructors } = await supabaseRead()
    .from("instructors")
    .select("user_id, bio, experience, profiles:user_id(name, avatar_url)")
    .limit(48);

  const organizers = city && !cityId ? [] : await getOrganizers(cityId);

  const cityLabel = city ? await metroLabel(city) : null;

  const empty = (!instructors || instructors.length === 0) && organizers.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
        {cityLabel ? translate(lang, "ins_title_city", { city: cityLabel }) : translate(lang, "nav_instructors")}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">{translate(lang, "ins_sub")}</p>

      {empty ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">
            {cityLabel ? translate(lang, "tp_empty_in", { empty: translate(lang, "ins_empty"), city: cityLabel }) : translate(lang, "ins_empty")}
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            {translate(lang, "ins_cta_pre")}{" "}
            <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">{translate(lang, "ins_cta_link")}</a>.
          </p>
          {city && (
            <Link
              href="?city=anywhere"
              className="mt-4 inline-block text-sm text-fuchsia-400 hover:text-fuchsia-300"
            >
              {translate(lang, "ins_browse")}
            </Link>
          )}
        </div>
      ) : (
        <>
          {instructors && instructors.length > 0 && (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {instructors.map((i: any) => (
                <div key={i.user_id} className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
                  <div className="h-11 w-11 rounded-full bg-gradient-to-br from-rose-500 to-amber-400 flex items-center justify-center font-bold text-white text-lg">
                    {i.profiles?.name?.[0]?.toUpperCase() ?? "D"}
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{i.profiles?.name ?? translate(lang, "ins_fallback")}</h3>
                  {i.experience && <p className="mt-1 text-xs text-fuchsia-400">{i.experience}</p>}
                  {i.bio && <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{i.bio}</p>}
                </div>
              ))}
            </div>
          )}

          {organizers.length > 0 && (
            <>
              <h2 className="mt-10 text-lg font-semibold text-white">
                {cityLabel ? translate(lang, "ins_organizers_city", { city: cityLabel }) : translate(lang, "ins_organizers")}
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {organizers.map((o) => (
                  <Link
                    key={o.id}
                    href={`/instructors/${o.id}`}
                    className="group rounded-2xl border border-white/10 bg-[#14141F] p-5 hover:border-fuchsia-400/40 transition"
                  >
                    <div className="h-11 w-11 rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-500 flex items-center justify-center font-bold text-white text-lg">
                      {o.name?.[0]?.toUpperCase() ?? "O"}
                    </div>
                    <h3 className="mt-3 font-semibold text-white group-hover:text-fuchsia-300 transition line-clamp-1">
                      {o.name}
                    </h3>
                    {o.organization_name && (
                      <p className="mt-1 text-sm text-zinc-500 line-clamp-1">{o.organization_name}</p>
                    )}
                    <p className="mt-2 text-xs text-fuchsia-400">
                      {translate(lang, o.event_count === 1 ? "st_listed_one" : "st_listed_many", { n: String(o.event_count) })}
                    </p>
                  </Link>
                ))}
              </div>
            </>
          )}

          {city && (
            <p className="mt-6 text-sm text-zinc-500">
              <Link href="?city=anywhere" className="text-fuchsia-400 hover:text-fuchsia-300">
                {translate(lang, "ins_browse")}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
