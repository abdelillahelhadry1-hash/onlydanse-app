export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-white">{title}</h2>
      <div className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-zinc-400">{children}</div>
    </section>
  );
}

export default function LegalPage({
  eyebrow,
  title,
  updated,
  children,
  draft,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
  draft?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">{title}</h1>
      {updated && <p className="mt-2 text-xs text-zinc-600">Last updated: {updated}</p>}
      {draft && (
        <p className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-xs leading-relaxed text-amber-200/80">
          This text is a working draft written to describe how OnlyDanse operates. It is not legal
          advice and should be reviewed by a qualified lawyer before being relied upon.
        </p>
      )}
      <div>{children}</div>
    </div>
  );
}
