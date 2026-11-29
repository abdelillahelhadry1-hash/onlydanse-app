// Human-readable credit for the place an event was imported from, derived
// from the external (original listing) URL. `license` is set when the
// source's content is under a license that requires attribution (e.g. CC BY)
// so the event page can show it.
export type SourceCredit = { name: string; license?: string };

const CREDITS: [RegExp, SourceCredit][] = [
  [/eventbrite\./i, { name: "Eventbrite" }],
  [/sabaki\.dance/i, { name: "Sabaki" }],
  [/allevents\.in/i, { name: "AllEvents" }],
  [/ticketmaster\./i, { name: "Ticketmaster" }],
  [/viralagenda\./i, { name: "Viral Agenda" }],
  [/ra\.co/i, { name: "Resident Advisor" }],
  [/songkick\./i, { name: "Songkick" }],
  [/10times\./i, { name: "10times" }],
  [/shotgun\.live/i, { name: "Shotgun" }],
  [/jazzy\./i, { name: "Jazzy" }],
];

export function sourceCredit(externalUrl?: string | null): SourceCredit | null {
  if (!externalUrl) return null;
  for (const [re, credit] of CREDITS) {
    if (re.test(externalUrl)) return credit;
  }
  try {
    const host = new URL(externalUrl).hostname.replace(/^www\./, "");
    return host ? { name: host } : null;
  } catch {
    return null;
  }
}
