import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import LegalPage from "@/app/components/LegalPage";
import PayPalButton from "@/app/components/PayPalButton";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Support OnlyDanse | OnlyDanse",
  description: "OnlyDanse is free for dancers. Leave an optional tip to help with hosting and development.",
  path: "/support",
});

export default function SupportPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  return (
    <LegalPage eyebrow="OnlyDanse" title={t("sp_title")}>
      <p className="text-sm leading-relaxed text-zinc-400">{t("sp_intro")}</p>
      <div className="mt-6 max-w-sm"><PayPalButton /></div>
      <p className="mt-4 text-sm text-zinc-500">{t("sp_note")}</p>
      <p className="mt-4 text-sm">
        <a href="https://paypal.me/abdelillahELHADRY" target="_blank" rel="noopener noreferrer" className="text-fuchsia-300 underline underline-offset-2 hover:text-white">{t("sp_link")}</a>
      </p>
    </LegalPage>
  );
}
