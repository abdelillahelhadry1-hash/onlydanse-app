import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Delete your account | OnlyDanse",
  description: "How to ask OnlyDanse to delete your account and personal data, what we delete and what we keep.",
  path: "/delete-account",
});

export default function DeleteAccountPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  return (
    <LegalPage eyebrow="OnlyDanse" title={t("da_title")}>
      <p className="text-sm leading-relaxed text-zinc-400">{t("da_intro")}</p>

      <LegalSection title={t("da_h1")}>
        <p>{t("da_s1")}</p>
        <p>
          <a
            href="/contact?topic=Delete%20my%20account"
            className="inline-block rounded-full bg-gradient-to-r from-pink-500 to-amber-400 px-5 py-2.5 text-sm font-bold text-white"
          >
            {t("da_btn")}
          </a>
        </p>
      </LegalSection>

      <LegalSection title={t("da_h2")}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("da_d1")}</li>
          <li>{t("da_d2")}</li>
          <li>{t("da_d3")}</li>
          <li>{t("da_d4")}</li>
          <li>{t("da_d5")}</li>
        </ul>
      </LegalSection>

      <LegalSection title={t("da_h3")}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("da_k1")}</li>
          <li>{t("da_k2")}</li>
        </ul>
      </LegalSection>

      <LegalSection title={t("da_h4")}>
        <p>{t("da_t1")}</p>
      </LegalSection>

      <LegalSection title={t("da_h5")}>
        <p>
          {t("da_o1")}{" "}
          <a href="/privacy" className="text-fuchsia-400 hover:text-fuchsia-300">/privacy</a>
        </p>
      </LegalSection>
    </LegalPage>
  );
}
