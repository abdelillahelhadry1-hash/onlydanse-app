import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n";
import { supabaseRead } from "@/lib/supabaseRead";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const CITIES: Record<string, string> = { lisbon: "Lisbon", porto: "Porto" };

export function generateMetadata({ params }: { params: { city: string } }) {
  const name = CITIES[params.city];
  if (!name) return {};
  return pageMeta({
    title: `This weekend in ${name} | OnlyDanse`,
    description: `A short, hand-checked list of dance nights and events in ${name} this weekend, with times, places and prices when verified.`,
    path: `/weekend/${params.city}`,
  });
}

export default async function WeekendPage({ params }: { params: { city: string } }) {
  const name = CITIES[params.city];
  if (!name) notFound();
  const lang = getLang();
  const t = (k: string, v?: Record<string, string>) => translate(lang, k, v);
  const { data } = await supabaseRead()
    .from("weekend_picks")
    .select("id, sort, kind, when_text, price_text, beginner, note, verified_at, events(id, name, external_url, venues(name, address))")
    .eq("city_slug", params.city)
    .order("sort");
  const picks = (data ?? []).filter((p: any) => p.events);
  const checked = picks.length
    ? new Date(Math.max(...picks.map((p: any) => new Date(p.verified_at).getTime()))).toLocaleDateString(lang, { day: "numeric", month: "long" })
    : "";
  const badge = (k: string) =>
    k === "recurring" ? t("wk_recurring") : k === "festival" ? t("wk_festival") : t("wk_dated");

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">OnlyDanse</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-white">{t("wk_title", { city: name })}</h1>
      {picks.length > 0 && <p className="mt-2 text-sm text-zinc-400">{t("wk_sub", { date: checked })}</p>}

      {picks.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-white/10 bg-[#14141F] p-6 text-sm text-zinc-300">{t("wk_empty")}</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {picks.map((p: any) => {
            const ev = p.events;
            const place = [ev.venues?.name, ev.venues?.address && !ev.venues.address.includes(ev.venues.name) && !ev.venues.name.includes(ev.venues.address) ? ev.venues.address : null].filter(Boolean).join(" · ");
            return (
              <li key={p.id} className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-fuchsia-400/40 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-300">{badge(p.kind)}</span>
                  {p.beginner && <span className="rounded-full border border-emerald-400/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">{t("wk_beginner")}</span>}
                </div>
                <p className="mt-3 text-sm font-semibold text-[#ff6b86]">{p.when_text}</p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  <Link href={`/events/${ev.id}`} className="hover:underline">{ev.name}</Link>
                </h2>
                {place && <p className="mt-1 text-sm text-zinc-500">{place}</p>}
                {p.note && <p className="mt-3 text-sm leading-relaxed text-zinc-300">{p.note}</p>}
                {p.price_text && <p className="mt-2 text-sm text-zinc-300"><span className="text-zinc-500">{t("wk_price")}: </span>{p.price_text}</p>}
                {ev.external_url && (
                  <a href={ev.external_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium text-fuchsia-300 hover:underline">{t("wk_source")} ↗</a>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-xs text-zinc-500">{t("wk_how")}</p>
      <Link href={`/events?city=${encodeURIComponent(name)}`} className="mt-4 inline-block text-sm font-medium text-[#ff6b86] hover:underline">{t("wk_browse", { city: name })} →</Link>

      <section className="mt-10 rounded-2xl border border-white/10 bg-gradient-to-br from-fuchsia-500/10 to-amber-400/5 p-6">
        <h2 className="text-lg font-bold text-white">{t("wk_digest_h")}</h2>
        <p className="mt-1 text-sm text-zinc-300">{t("wk_digest_p", { city: name })}</p>
        <Link href={`/subscribe?city=${encodeURIComponent(name)}`} className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90">{t("wk_digest_btn")}</Link>
      </section>

      <p className="mt-8 text-sm text-zinc-500">
        {t("wk_other")}:{" "}
        {Object.entries(CITIES).filter(([s]) => s !== params.city).map(([s, n]) => (
          <Link key={s} href={`/weekend/${s}`} className="text-fuchsia-300 hover:underline">{n}</Link>
        ))}
      </p>
    </div>
  );
}
