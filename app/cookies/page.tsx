import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";

import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Cookie Policy | OnlyDanse", description: "The few cookies OnlyDanse uses and why.", path: "/cookies" });

export default function CookiesPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  return (
    <LegalPage
      eyebrow={t("lg_eyebrow")}
      title={t("lg_cookies_title")}
      updated="28 November 2026"
      draft
    >
      <LegalSection title={t("ck_s1_t")}>
        <p>{t("ck_s1_p1")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="text-zinc-300">{t("ck_s1_l1")}</span>{t("ck_s1_b1")}
          </li>
          <li>
            <span className="text-zinc-300">{t("ck_s1_l2")}</span>{t("ck_s1_b2")}
          </li>
        </ul>
      </LegalSection>

      <LegalSection title={t("ck_s2_t")}>
        <p>{t("ck_s2_p1")}</p>
      </LegalSection>

      <LegalSection title={t("ck_s3_t")}>
        <p>{t("ck_s3_p1")}</p>
      </LegalSection>

      <LegalSection title={t("ck_s4_t")}>
        <p>{t("ck_s4_p1")}</p>
      </LegalSection>

      <LegalSection title={t("ck_s5_t")}>
        <p>{t("ck_s5_p1")}</p>
      </LegalSection>
    </LegalPage>
  );
}
