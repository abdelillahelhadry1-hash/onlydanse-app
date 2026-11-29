import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

export default function CheckEmailPage() {
  const lang = getLang();
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        OnlyDanse
      </p>
      <h1 className="mb-4 mt-2 text-3xl font-black text-white">{translate(lang, "ce_title")}</h1>

      <p className="mb-8 text-sm text-zinc-400">
        {translate(lang, "ce_body")}
      </p>

      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
        <p className="text-sm text-zinc-400">
          {translate(lang, "ce_spam")}
        </p>
      </div>
    </div>
  );
}
