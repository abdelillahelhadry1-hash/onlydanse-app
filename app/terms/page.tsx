import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";

import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Terms of Service | OnlyDanse", description: "The terms for using OnlyDanse.", path: "/terms" });

export default function TermsPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  return (
    <LegalPage
      eyebrow={t("lg_eyebrow")}
      title={t("lg_terms_title")}
      updated="4 December 2026"
      draft
    >
      <LegalSection title={t("tm_s1_t")}>
        <p>{t("tm_s1_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s2_t")}>
        <p>{t("tm_s2_p1")}</p>
        <p>{t("tm_s2_p2")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s3_t")}>
        <p>{t("tm_s3_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s4_t")}>
        <p>{t("tm_s4_lead")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("tm_s4_b1")}</li>
          <li>{t("tm_s4_b2")}</li>
          <li>{t("tm_s4_b3")}</li>
          <li>{t("tm_s4_b4")}</li>
          <li>{t("tm_s4_b5")}</li>
        </ul>
      </LegalSection>

      <LegalSection title={t("tm_s5_t")}>
        <p>{t("tm_s5_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s6_t")}>
        <p>{t("tm_s6_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s7_t")}>
        <p>{t("tm_s7_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s8_t")}>
        <p>{t("tm_s8_p1")}</p>
      </LegalSection>

      <LegalSection title={t("tm_s9_t")}>
        <p>{t("tm_s9_p1")}</p>
      </LegalSection>
      <LegalSection title={t("tm_photo_t")}>
        <p>{t("tm_photo_p")}</p>
      </LegalSection>

    </LegalPage>
  );
}
