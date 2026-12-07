// Default card art for events that have no image of their own. Inline SVG, so it
// adds no image download. One look per dance family, in the OnlyDanse dark
// pink/purple palette. Organizer images are never replaced by this.

type Family = "salsa" | "bachata" | "kizomba" | "zouk" | "swing" | "tango" | "urban" | "elegant" | "generic";

const BY_SLUG: Record<string, Family> = {
  salsa: "salsa", samba: "salsa",
  bachata: "bachata",
  kizomba: "kizomba",
  zouk: "zouk",
  forro: "swing", swing: "swing", "west-coast-swing": "swing",
  tango: "tango",
  "hip-hop": "urban", breaking: "urban", dancehall: "urban", reggaeton: "urban", heels: "urban", "k-pop": "urban", "afro-house": "urban", "pole-dance": "urban",
  ballroom: "elegant", ballet: "elegant", contemporary: "elegant", flamenco: "elegant",
};

const KEYWORDS: [RegExp, Family][] = [
  [/salsa|mambo|cha ?cha|samba/i, "salsa"], [/bachata/i, "bachata"], [/kizomba|semba|urban kiz/i, "kizomba"], [/zouk/i, "zouk"],
  [/swing|lindy|forr[oó]|jive|rock ?n/i, "swing"], [/tango/i, "tango"],
  [/hip.?hop|break|dancehall|reggaeton|heels|k-?pop|afro|house/i, "urban"], [/ballet|contemporary|flamenco|ballroom|waltz/i, "elegant"],
];

export function artFamily(styleSlug?: string | null, name?: string | null): Family {
  if (styleSlug && BY_SLUG[styleSlug]) return BY_SLUG[styleSlug];
  for (const [re, f] of KEYWORDS) if (name && re.test(name)) return f;
  return "generic";
}

const PALETTE: Record<Family, [string, string, string]> = {
  salsa: ["#f43f5e", "#fb923c", "#4c0519"],
  bachata: ["#ec4899", "#8b5cf6", "#2e1065"],
  kizomba: ["#6366f1", "#c026d3", "#1e1b4b"],
  zouk: ["#a855f7", "#f472b6", "#3b0764"],
  swing: ["#fbbf24", "#f43f5e", "#451a03"],
  tango: ["#be123c", "#7c2d12", "#0c0a09"],
  urban: ["#d946ef", "#f43f5e", "#18181b"],
  elegant: ["#fda4af", "#c084fc", "#2a1236"],
  generic: ["#f43f5e", "#a855f7", "#1e1030"],
};

function Motif({ f }: { f: Family }) {
  const w = "#fff";
  switch (f) {
    case "salsa":
      return (<g>
        {Array.from({ length: 13 }).map((_, i) => { const a = (-90 + (i - 6) * 13) * Math.PI / 180; return <line key={i} x1="200" y1="210" x2={200 + Math.cos(a) * 320} y2={210 + Math.sin(a) * 320} stroke={w} strokeOpacity={0.14} strokeWidth="10" />; })}
        <circle cx="200" cy="190" r="70" fill={w} fillOpacity="0.16" /><circle cx="200" cy="190" r="40" fill={w} fillOpacity="0.2" />
        <path d="M-10 150 C80 90 140 190 220 120 S360 100 420 60" stroke={w} strokeOpacity="0.35" strokeWidth="3" fill="none" />
      </g>);
    case "bachata":
      return (<g>
        <circle cx="160" cy="92" r="64" fill={w} fillOpacity="0.14" /><circle cx="240" cy="92" r="64" fill={w} fillOpacity="0.14" />
        <path d="M200 135 C150 100 160 60 190 70 C198 73 200 80 200 80 C200 80 202 73 210 70 C240 60 250 100 200 135Z" fill={w} fillOpacity="0.4" />
        <path d="M-10 160 C90 130 150 190 250 150 S380 140 420 120" stroke={w} strokeOpacity="0.25" strokeWidth="3" fill="none" />
      </g>);
    case "kizomba":
      return (<g fill="none" stroke={w}>
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-10 ${60 + i * 20} C70 ${20 + i * 20} 130 ${100 + i * 20} 210 ${60 + i * 20} S350 ${20 + i * 20} 420 ${70 + i * 20}`} strokeOpacity={0.12 + i * 0.05} strokeWidth="3" />)}
      </g>);
    case "zouk":
      return (<g fill="none" stroke={w}>
        {[28, 52, 76, 100, 124].map((r, i) => <path key={r} d={`M${200 - r} 176 A${r} ${r} 0 0 1 ${200 + r} 176`} strokeOpacity={0.5 - i * 0.07} strokeWidth="4" transform={`rotate(${(i - 2) * 8} 200 176)`} />)}
        <circle cx="310" cy="46" r="22" fill={w} fillOpacity="0.18" stroke="none" />
      </g>);
    case "swing":
      return (<g>
        <circle cx="280" cy="88" r="78" fill="#000" fillOpacity="0.28" />
        {[70, 52, 34].map((r) => <circle key={r} cx="280" cy="88" r={r} fill="none" stroke={w} strokeOpacity="0.2" strokeWidth="2" />)}
        <circle cx="280" cy="88" r="14" fill={w} fillOpacity="0.55" />
        {Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={20 + (i % 6) * 34} cy={30 + Math.floor(i / 6) * 40} r="5" fill={w} fillOpacity="0.2" />)}
      </g>);
    case "tango":
      return (<g>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={-40 + i * 70} y1="190" x2={60 + i * 70} y2="-10" stroke={w} strokeOpacity={0.1 + (i % 3) * 0.06} strokeWidth="16" />)}
        <circle cx="200" cy="88" r="26" fill="none" stroke={w} strokeOpacity="0.45" strokeWidth="3" />
      </g>);
    case "urban":
      return (<g>
        {[0, 1, 2, 3, 4].map((i) => <polygon key={i} points={`${40 + i * 78},150 ${70 + i * 78},96 ${100 + i * 78},150`} fill={w} fillOpacity={0.1 + (i % 2) * 0.1} />)}
        {[40, 80, 120].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y} stroke={w} strokeOpacity="0.07" strokeWidth="2" />)}
        <rect x="170" y="38" width="60" height="60" fill="none" stroke={w} strokeOpacity="0.4" strokeWidth="3" transform="rotate(14 200 68)" />
      </g>);
    case "elegant":
      return (<g fill="none" stroke={w}>
        <circle cx="200" cy="88" r="70" strokeOpacity="0.22" strokeWidth="2" /><circle cx="200" cy="88" r="46" strokeOpacity="0.28" strokeWidth="2" />
        <path d="M60 150 C120 40 160 160 200 88 S290 20 350 120" strokeOpacity="0.45" strokeWidth="3" />
      </g>);
    default:
      return (<g>
        <polygon points="200,-10 120,176 280,176" fill={w} fillOpacity="0.1" />
        <polygon points="200,-10 160,176 240,176" fill={w} fillOpacity="0.12" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={20 + i * 46} y="150" width="40" height="40" fill={w} fillOpacity={i % 2 ? 0.1 : 0.04} />)}
        <circle cx="200" cy="96" r="10" fill={w} fillOpacity="0.5" />
      </g>);
  }
}

export default function EventArt({ styleSlug, name, className = "" }: { styleSlug?: string | null; name?: string | null; className?: string }) {
  const f = artFamily(styleSlug, name);
  const [a, b, base] = PALETTE[f];
  const id = `od-art-${f}`;
  return (
    <div className="relative h-full w-full">
    <svg viewBox="0 0 400 176" preserveAspectRatio="xMidYMid slice" className={`h-full w-full ${className}`} role="img" aria-label={name ? `${name}` : "Dance event"}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} /><stop offset="0.6" stopColor={b} /><stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      <rect width="400" height="176" fill={`url(#${id})`} />
      <Motif f={f} />
    </svg>
    <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(/dance/${f}.webp)` }} />
    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
    </div>
  );
}
