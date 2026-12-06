import { supabaseRead } from "@/lib/supabaseRead";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";

type School = { id: string; name: string; website: string; styles: string[]; description: string };

// Directory of schools that teach online. Listed from public information;
// each card links out to the school's own site and offers a removal/claim link.
export default async function OnlineSchools({ styleName }: { styleName: string | null }) {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  const { data } = await supabaseRead()
    .from("online_schools")
    .select("id, name, website, styles, description")
    .eq("status", "listed")
    .order("name");
  const all = (data ?? []) as School[];
  const schools = styleName ? all.filter((s) => s.styles.includes(styleName)) : all;
  if (all.length === 0) return null;

  return (
    <section className="mt-14" aria-labelledby="online-schools-h">
      <h2 id="online-schools-h" className="text-xl sm:text-2xl font-bold tracking-tight text-white">{t("os_title")}</h2>
      <p className="mt-2 text-sm text-zinc-500">{t("os_sub")}</p>
      <p className="mt-1 text-xs text-zinc-600">{t("os_promise")}</p>

      {schools.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-400">{t("os_none")}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {schools.map((s) => (
            <li key={s.id} className="flex flex-col rounded-2xl border border-white/10 bg-[#14141F] p-5">
              <h3 className="text-base font-semibold text-white">{s.name}</h3>
              {s.styles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {s.styles.map((st) => (
                    <span key={st} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-zinc-300">{st}</span>
                  ))}
                </div>
              )}
              <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{s.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <a
                  href={s.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                >
                  {t("os_visit")}
                </a>
                <a
                  href={`/contact?topic=${encodeURIComponent("School listing")}&about=${encodeURIComponent(s.name)}`}
                  className="text-xs text-zinc-500 hover:text-zinc-300 underline"
                >
                  {t("os_remove")}
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
