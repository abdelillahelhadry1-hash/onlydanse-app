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
    title: named ? `Dance classes in ${named} | OnlyDanse` : "Dance classes near you | OnlyDanse",
    description: named ? `Dance classes in ${named}: salsa, bachata, kizomba and more, with dates and prices.` : "Browse dance classes for every style and level in your city.",
    path: named ? `/classes?city=${encodeURIComponent(named)}` : "/classes",
  });
}


export default async function ClassesPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
}) {
  const lang = getLang();
  return (
    <TypeEventsPage
      typeSlug="class"
      title={translate(lang, "cls_title")}
      subtitle={translate(lang, "cls_sub")}
      emptyTitle={translate(lang, "cls_empty")}
      emptyCta={
        <>
          {translate(lang, "cls_cta_pre")}{" "}
          <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
            {translate(lang, "cls_cta_link")}
          </a>
          .
        </>
      }
      browseLabel={translate(lang, "cls_browse")}
      searchParams={searchParams}
    />
  );
}
