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
