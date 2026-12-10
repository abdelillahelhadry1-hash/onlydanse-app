import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage from "@/app/components/LegalPage";
import BadgeBuilder from "@/app/components/BadgeBuilder";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Listed on OnlyDanse badge | OnlyDanse",
  description: "Add a Listed on OnlyDanse badge to your studio or event website. Copy and paste the code.",
  path: "/badge",
});

export default function BadgePage({ searchParams }: { searchParams: { u?: string } }) {
  const lang = getLang();
  const u = typeof searchParams?.u === "string" ? searchParams.u.slice(0, 200) : "";
  return (
    <LegalPage eyebrow="OnlyDanse" title={translate(lang, "bd_title")}>
      <p className="text-sm leading-relaxed text-zinc-400">{translate(lang, "bd_intro")}</p>
      <BadgeBuilder initialUrl={u} />
    </LegalPage>
  );
}
