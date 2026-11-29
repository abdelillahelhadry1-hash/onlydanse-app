export const dynamic = "force-dynamic";

import TypeEventsPage from "../components/TypeEventsPage";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

export default async function FestivalsPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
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
