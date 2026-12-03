import type { Metadata } from "next";
import { TIP_URL } from "@/lib/shopConfig";

// Unlisted preview: not linked anywhere, not in the sitemap, blocked in robots, noindex.
export const metadata: Metadata = { title: "Preview: gear and tips", robots: { index: false, follow: false } };

const CATEGORIES = [
  { name: "Latin and ballroom shoes", note: "Suede soles, heel heights" },
  { name: "Salsa and bachata shoes", note: "Social dancing, comfort first" },
  { name: "Kizomba and urban", note: "Smooth soles, flat and low heels" },
  { name: "Practice wear", note: "Skirts, trousers, shirts" },
  { name: "Accessories", note: "Shoe brushes, bags, grip" },
];

function Mark({ n }: { n: number }) {
  return <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-fuchsia-500 text-xs font-bold text-white">{n}</span>;
}

export default function ShopPreview() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 text-zinc-200">
      <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
        Preview only. Not public, no real links, no accounts connected. Product slots are empty on purpose: real items are added only after an affiliate program is approved.
      </p>
      <h1 className="mt-8 text-3xl font-bold text-white">Where it would sit</h1>
      <ol className="mt-4 space-y-2 text-sm text-zinc-400">
        <li><Mark n={1} />A "Dance gear" page, linked from the footer (not the main menu).</li>
        <li><Mark n={2} />A small gear strip at the bottom of a style page, e.g. Salsa shows salsa shoes.</li>
        <li><Mark n={3} />A "Support OnlyDanse" tip button in the footer and on the thank-you state after confirming the weekly email. Never on event pages, never a pop-up.</li>
      </ol>

      <h2 className="mt-12 text-2xl font-bold text-white"><Mark n={1} />Dance gear page</h2>
      <div className="mt-4 rounded-2xl border border-white/10 bg-[#14141F] p-6">
        <p className="text-sm text-zinc-300">
          Some links on this page are affiliate links. If you buy through them, OnlyDanse earns a small commission at no extra cost to you. We only list things we would point a dancer to, and it never changes which events we show.
        </p>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <div key={c.name} className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
            <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-white/15 text-xs text-zinc-500">Product slot (empty)</div>
            <p className="mt-3 font-semibold text-white">{c.name}</p>
            <p className="text-xs text-zinc-500">{c.note}</p>
            <span className="mt-3 inline-block rounded-full border border-white/15 px-4 py-1.5 text-xs text-zinc-400">Link coming</span>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-2xl font-bold text-white"><Mark n={2} />Gear strip on a style page</h2>
      <div className="mt-4 rounded-2xl border border-white/10 bg-[#14141F] p-5">
        <p className="text-sm font-semibold text-white">Salsa gear</p>
        <p className="text-xs text-zinc-500">Affiliate links, see disclosure.</p>
        <div className="mt-3 flex gap-3">
          {[1, 2, 3].map((i) => <div key={i} className="flex h-20 w-28 items-center justify-center rounded-xl border border-dashed border-white/15 text-[10px] text-zinc-500">slot {i}</div>)}
        </div>
      </div>

      <h2 className="mt-12 text-2xl font-bold text-white"><Mark n={3} />Tip button</h2>
      <div className="mt-4 rounded-2xl border border-white/10 bg-[#14141F] p-6 text-center">
        <p className="text-sm text-zinc-300">OnlyDanse is free for dancers. If it helped you find a night out, you can say thanks.</p>
        <a
          href={TIP_URL || undefined}
          aria-disabled={!TIP_URL}
          className="mt-4 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white"
        >
          Support OnlyDanse
        </a>
        <p className="mt-3 text-xs text-zinc-500">{TIP_URL ? "Tip link set." : "Placeholder: the link is empty. Abdo adds his own payment link in lib/shopConfig.ts."}</p>
      </div>
    </div>
  );
}
