import Link from "next/link";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";

import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "About OnlyDanse", description: "OnlyDanse lists dance events, classes, workshops and festivals worldwide, so dancers can find a night out in any city.", path: "/about" });

export default function AboutPage() {
  const lang = getLang();
  return (
    <LegalPage eyebrow={translate(lang, "ab_eyebrow")} title={translate(lang, "ab_title")}>
      <LegalSection title={translate(lang, "ab_s1t")}>
        <p>
          {translate(lang, "ab_s1p1")}
        </p>
        <p>
          {translate(lang, "ab_s1p2")}
        </p>
      </LegalSection>

      <LegalSection title={translate(lang, "ab_s2t")}>
        <p>
          {translate(lang, "ab_s2p1")}
        </p>
        <p>
          {translate(lang, "ab_s2p2")}
        </p>
      </LegalSection>

      <LegalSection title={translate(lang, "ab_s3t")}>
        <p>
          {translate(lang, "ab_s3p1")}
        </p>
        <p>
          {translate(lang, "ab_s3p2")}
        </p>
      </LegalSection>

      <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
        <h2 className="text-xl font-bold text-white">{translate(lang, "ab_cta_t")}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          {translate(lang, "ab_cta_p")}
        </p>
        <Link
          href="/contact"
          className="mt-5 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {translate(lang, "ab_cta_b")}
        </Link>
      </div>
    </LegalPage>
  );
}
