import EventArt from "@/app/components/EventArt";
export default function P() {
  const f = ["salsa","bachata","kizomba","zouk","swing","tango","hip-hop","ballet","other"];
  return (<div className="mx-auto max-w-md p-4 grid grid-cols-2 gap-3">{f.map((s) => (<div key={s}><div className="h-44 overflow-hidden rounded-2xl border border-white/10"><EventArt styleSlug={s} name={s} /></div><p className="mt-1 text-xs text-zinc-400">{s}</p></div>))}</div>);
}
