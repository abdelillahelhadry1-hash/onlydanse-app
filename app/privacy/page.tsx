import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";

import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Privacy Policy | OnlyDanse", description: "How OnlyDanse handles your data: what we collect, why, and your choices.", path: "/privacy" });

export default function PrivacyPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  return (
    <LegalPage
      eyebrow={t("lg_eyebrow")}
      title={t("lg_privacy_title")}
      updated={t("pv_updated_date")}
      draft
    >
      <LegalSection title={t("pv_s1_t")}>
        <p>{t("pv_s1_p1")}</p>
      </LegalSection>

      <LegalSection title={t("pv_s2_t")}>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="text-zinc-300">{t("pv_s2_l1")}</span> {t("pv_s2_b1")}
          </li>
          <li>
            <span className="text-zinc-300">{t("pv_s2_l2")}</span> {t("pv_s2_b2")}
          </li>
          <li>
            <span className="text-zinc-300">{t("pv_s2_l3")}</span> {t("pv_s2_b3")}
          </li>
          <li>
            <span className="text-zinc-300">{t("pv_s2_l4")}</span> {t("pv_s2_b4")}
          </li>
        </ul>
      </LegalSection>

      <LegalSection title={t("pv_s3_t")}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("pv_s3_b1")}</li>
          <li>{t("pv_s3_b2")}</li>
          <li>{t("pv_s3_b3")}</li>
          <li>{t("pv_s3_b4")}</li>
          <li>{t("pv_s3_b5")}</li>
          <li>{t("pv_s3_b6")}</li>
        </ul>
        <p>{t("pv_s3_p1")}</p>
        <p>{t("pv_email")}</p>
        <p>{t("pv_city")}</p>
        <p>{t("pv_analytics")}</p>
        <p>{t("pv_affiliate")}</p>
        <p>{t("pv_paypal")}</p>
        <p>{t("pv_alerts")}</p>
        <p>{t("pv_social_claim")}</p>
        <p>
          {t("pv_s3_p2a")}<a href="/unsubscribe" className="text-fuchsia-400 hover:text-fuchsia-300">onlydanse.com/unsubscribe</a>{t("pv_s3_p2b")}
        </p>
      </LegalSection>

      <LegalSection title={t("pv_s4_t")}>
        <p>{t("pv_s4_p1")}</p>
      </LegalSection>

      <LegalSection title={t("pv_s5_t")}>
        <p>{t("pv_s5_p1")}</p>
        <p>{t("pv_providers_extra")}</p>
        <p>{t("pv_s5_p2")}</p>
      </LegalSection>

      <LegalSection title={t("pv_s6_t")}>
        <p>{t("pv_s6_p1")}</p>
        <p><a href="/delete-account" className="text-fuchsia-400 hover:text-fuchsia-300">{t("da_title")}</a></p>
      </LegalSection>

      <LegalSection title={t("pv_s7_t")}>
        <p>{t("pv_s7_p1")}</p>
      </LegalSection>

      <LegalSection title={t("pv_s8_t")}>
        <p>{t("pv_s8_p1")}</p>
      </LegalSection>

      <LegalSection title={t("pv_s9_t")}>
        <p>{t("pv_s9_p1")}</p>
      </LegalSection>
      <LegalSection title={t("pv_photo_t")}>
        <p>{t("pv_photo_p")}</p>
      </LegalSection>

    </LegalPage>
  );
}
