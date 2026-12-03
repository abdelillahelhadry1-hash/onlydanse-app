export const dynamic = "force-dynamic";

import TypeEventsPage from "../components/TypeEventsPage";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
export async function generateMetadata({ searchParams }: { searchParams: { city?: string } }): Promise<Metadata> {
  const c = searchParams?.city?.trim();
  const named = c && c.toLowerCase() !== "anywhere" ? c.split(",")[0].slice(0, 60) : null;
  return pageMeta({
    title: named ? `Dance workshops in ${named} | OnlyDanse` : "Dance workshops near you | OnlyDanse",
    description: named ? `Dance workshops in ${named}: upcoming sessions with visiting and local teachers.` : "Browse dance workshops and intensives for every style in your city.",
    path: named ? `/workshops?city=${encodeURIComponent(named)}` : "/workshops",
  });
}


export default async function WorkshopsPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
}) {
  const lang = getLang();
  return (
    <TypeEventsPage
      typeSlug="workshop"
      title={translate(lang, "wrk_title")}
      subtitle={translate(lang, "wrk_sub")}
      emptyTitle={translate(lang, "wrk_empty")}
      emptyCta={
        <>
          {translate(lang, "wrk_cta_pre")}{" "}
          <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
            {translate(lang, "wrk_cta_link")}
          </a>
          .
        </>
      }
      browseLabel={translate(lang, "wrk_browse")}
      searchParams={searchParams}
    />
  );
}
