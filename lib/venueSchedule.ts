// Recurring venue schedules: read a weekly pattern a venue states on its own
// public page, then expand it into dated nights. Nothing is inferred: a rule
// needs a weekday word and a clock range in the same public statement.

const DAYS: Record<string, number> = {
  // pt / es / fr / en, singular and plural, accents stripped
  domingo: 0, domingos: 0, dimanche: 0, sunday: 0, sundays: 0,
  segunda: 1, segundas: 1, lunes: 1, lundi: 1, monday: 1, mondays: 1,
  terca: 2, tercas: 2, martes: 2, mardi: 2, tuesday: 2, tuesdays: 2,
  quarta: 3, quartas: 3, miercoles: 3, mercredi: 3, wednesday: 3, wednesdays: 3,
  quinta: 4, quintas: 4, jueves: 4, jeudi: 4, thursday: 4, thursdays: 4,
  sexta: 5, sextas: 5, viernes: 5, vendredi: 5, friday: 5, fridays: 5,
  sabado: 6, sabados: 6, samedi: 6, saturday: 6, saturdays: 6,
};
const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export type WeeklyRule = { weekday: number; start: string; end: string | null; statement: string };

// Finds sentences like "Abertos todas as Terças, Sextas, Sábados ... das 23H00 ás 04H00".
export function parseWeeklyRules(text: string): WeeklyRule[] {
  const rules: WeeklyRule[] = [];
  const seen = new Set<string>();
  for (const sentence of text.split(/[\n.]+/)) {
    const flat = strip(sentence);
    const time = flat.match(/(\d{1,2})\s*[h:]\s*(\d{2})?\D{1,12}?(\d{1,2})\s*[h:]\s*(\d{2})?/);
    if (!time) continue;
    const fmt = (h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`;
    const start = fmt(time[1], time[2]);
    const end = fmt(time[3], time[4]);
    for (const w of flat.match(/[a-z]+/g) ?? []) {
      if (!(w in DAYS)) continue;
      const k = `${DAYS[w]}|${start}`;
      if (seen.has(k)) continue;
      seen.add(k);
      rules.push({ weekday: DAYS[w], start, end, statement: sentence.trim().slice(0, 240) });
    }
  }
  return rules;
}

// Local date parts in the venue timezone for a given instant.
function localParts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return { ymd: `${g("year")}-${g("month")}-${g("day")}`, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")) };
}

export type Night = { date: string; weekday: number; start_local: string; end_local: string | null; recurring: true };

export function expandNights(rules: WeeklyRule[], tz: string, from = new Date(), weeks = 6, cancelled: Set<string> = new Set()): Night[] {
  const out: Night[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const { ymd, wd } = localParts(new Date(from.getTime() + i * 86400000), tz);
    for (const r of rules) {
      if (r.weekday === wd && !cancelled.has(`${ymd}|${r.start}`)) out.push({ date: ymd, weekday: wd, start_local: r.start, end_local: r.end, recurring: true });
    }
  }
  return out;
}

// robots.txt for the "*" group: returns false when the path is disallowed.
export function robotsAllows(robotsTxt: string, path: string): boolean {
  let applies = false, any = false;
  const dis: string[] = [], allow: string[] = [];
  for (const raw of robotsTxt.split("\n")) {
    const line = raw.split("#")[0].trim();
    const m = line.match(/^([a-zA-Z-]+)\s*:\s*(.*)$/);
    if (!m) { if (!line) any = false; continue; }
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!any) applies = false; any = true; if (v === "*") applies = true; }
    else { any = false; if (applies && k === "disallow" && v) dis.push(v); if (applies && k === "allow" && v) allow.push(v); }
  }
  const hit = (list: string[]) => Math.max(0, ...list.filter((p) => path.startsWith(p.replace(/\$$/, ""))).map((p) => p.length));
  return hit(allow) >= hit(dis);
}

// Converts a local wall-clock time in a timezone to a UTC ISO string.
export function localToUtc(ymd: string, hhmm: string, tz: string): string {
  const [y, mo, d] = ymd.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess));
    const g = (t: string) => Number(f.find((p) => p.type === t)!.value);
    const shown = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
    guess += Date.UTC(y, mo - 1, d, h, mi) - shown;
  }
  return new Date(guess).toISOString();
}
