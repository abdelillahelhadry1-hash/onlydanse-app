// Keyword detection: maps free-text event pages onto OnlyDanse styles and event types.

const STYLE_KEYWORDS: Record<string, string[]> = {
  salsa: ["salsa", "rueda", "casino"],
  bachata: ["bachata"],
  kizomba: ["kizomba", "semba", "tarraxinha", "urban kiz", "urbankiz"],
  zouk: ["zouk"],
  tango: ["tango", "milonga"],
  swing: ["swing", "lindy", "charleston", "balboa", "shag"],
  "west-coast-swing": ["west coast swing", "wcs"],
  "hip-hop": ["hip hop", "hip-hop", "hiphop", "street dance"],
  breaking: ["breaking", "breakdance", "bboy", "bgirl"],
  ballroom: ["ballroom", "foxtrot", "waltz", "quickstep", "viennese"],
  "afro-house": ["afro house", "afrohouse", "afrobeat"],
  dancehall: ["dancehall"],
  contemporary: ["contemporary"],
  ballet: ["ballet"],
  "pole-dance": ["pole dance", "pole dance", "pole fitness"],
  flamenco: ["flamenco"],
  samba: ["samba"],
  forro: ["forró", "forro"],
  reggaeton: ["reggaeton", "regueton"],
  heels: ["heels"],
  "k-pop": ["k-pop", "kpop"],
};

const TYPE_KEYWORDS: Record<string, string[]> = {
  festival: ["festival", "congress", "festival weekend"],
  workshop: ["workshop", "bootcamp", "intensive", "masterclass", "master class"],
  class: ["class", "classes", "lesson", "aula", "course", "curso", "beginner course"],
  social: ["social", "social dance", "practica", "baile social"],
  party: ["party", "fiesta", "night", "club"],
};

export function detectSlugs(text: string, table: Record<string, string[]>): string[] {
  const hay = ` ${text.toLowerCase()} `;
  const found: string[] = [];
  for (const [slug, keywords] of Object.entries(table)) {
    if (keywords.some((k) => hay.includes(k))) found.push(slug);
  }
  return found;
}

export function detectStyleSlugs(name: string, description?: string | null): string[] {
  return detectSlugs(`${name} ${description ?? ""}`, STYLE_KEYWORDS);
}

// Positive dance signals: general dance vocabulary that marks an event as
// dance-related even when no specific style keyword appears.
const DANCE_SIGNALS = [
  "dance",
  "dança",
  "danca",
  "dancing",
  "baile",
  "bailar",
  "bailando",
  "choreography",
  "coreografia",
  "zumba",
  "ecstatic",
  "5rhythms",
  "roller disco",
  "roller dance",
  "bellydance",
  "belly dance",
];

// Clear non-dance junk that shows up on dance-tagged directory pages.
const BLOCKLIST = [
  "pub crawl",
  "pubcrawl",
  "bar crawl",
  "boat party",
  "boat tour",
  "sunset boat",
  "wine tasting",
  "speed dating",
  "singles event",
  "comedy",
  "stand-up",
  "stand up",
  "theater",
  "theatre",
  "toy factory",
  "cabaret",
  "dinner show",
  "quiz night",
  "karaoke",
  "paint and sip",
  "walking tour",
  "clubbing",
];

// Gate: keep only events that look like actual dance events.
export function isDanceEvent(name: string, description?: string | null): boolean {
  const hay = ` ${name} ${description ?? ""} `.toLowerCase();
  if (BLOCKLIST.some((k) => hay.includes(k))) return false;
  if (DANCE_SIGNALS.some((k) => hay.includes(k))) return true;
  return detectStyleSlugs(name, description).length > 0;
}

// For sources that already classify events as dance (Ticketmaster Discovery
// API), the keyword gate would drop real dance shows with sparse titles
// ("The Nutcracker"). Trust the source classification, keep the blocklist.
export function isBlockedEvent(name: string, description?: string | null): boolean {
  const hay = ` ${name} ${description ?? ""} `.toLowerCase();
  return BLOCKLIST.some((k) => hay.includes(k));
}

export function detectTypeSlug(name: string, description?: string | null): string {
  const text = `${name} ${description ?? ""}`;
  const found = detectSlugs(text, TYPE_KEYWORDS);
  if (found.includes("festival")) return "festival";
  if (found.includes("workshop")) return "workshop";
  if (found.includes("class")) return "class";
  if (found.includes("social")) return "social";
  if (found.includes("party")) return "party";
  return "social";
}
