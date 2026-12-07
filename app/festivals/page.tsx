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
    title: named ? `Dance festivals in ${named} | OnlyDanse` : "Dance festivals worldwide | OnlyDanse",
    description: named ? `Dance festivals in ${named}: salsa, bachata, kizomba and more, with dates and tickets.` : "Find dance festivals and congresses around the world, with dates and tickets.",
    path: named ? `/festivals?city=${encodeURIComponent(named)}` : "/festivals",
  });
}


export default async function FestivalsPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string; m?: string };
}) {
  const lang = getLang();
  return (
    <TypeEventsPage
      typeSlug="festival"
      title={translate(lang, "nav_festivals")}
      subtitle={translate(lang, "fes_sub")}
      emptyTitle={translate(lang, "fes_empty")}
      emptyCta={<>{translate(lang, "fes_cta")}</>}
      browseLabel={translate(lang, "fes_browse")}
      searchParams={searchParams}
    />
  );
}
