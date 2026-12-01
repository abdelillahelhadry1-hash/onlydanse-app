// Decides whether a listing claim can be approved automatically. Pure helpers,
// no I/O, so they are easy to test.

export const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
  "yahoo.com", "yahoo.fr", "yahoo.es", "yahoo.de", "yahoo.it", "yahoo.co.uk", "ymail.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me",
  "gmx.com", "gmx.de", "gmx.net", "web.de", "mail.com", "zoho.com", "yandex.com", "yandex.ru",
  "mail.ru", "qq.com", "163.com", "126.com", "naver.com", "daum.net", "hanmail.net",
  "orange.fr", "free.fr", "wanadoo.fr", "laposte.net", "sapo.pt", "outlook.pt", "hotmail.fr",
  "hotmail.es", "hotmail.it", "hotmail.de", "libero.it", "tiscali.it", "t-online.de", "tutanota.com",
  "fastmail.com", "hey.com", "duck.com",
]);

// Second-level public suffixes we need for a registrable domain.
const SLD = new Set(["co.uk", "org.uk", "com.au", "com.br", "com.pt", "com.es", "co.jp", "co.kr", "com.mx", "com.ar", "co.nz", "co.za", "com.tw", "com.hk", "com.sg"]);

export function registrableDomain(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  const parts = h.split(".");
  if (parts.length <= 2) return h;
  const last2 = parts.slice(-2).join(".");
  if (SLD.has(last2)) return parts.slice(-3).join(".");
  return last2;
}

export function domainOfEmail(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const d = email.slice(at + 1).trim().toLowerCase();
  return d.includes(".") ? registrableDomain(d) : null;
}

export function isFreeMail(domain: string): boolean {
  return FREE_MAIL.has(domain) || FREE_MAIL.has(registrableDomain(domain));
}

export function domainOfUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
    if (!u.hostname.includes(".")) return null;
    return registrableDomain(u.hostname);
  } catch {
    return null;
  }
}

export function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// The page of the claimer's own website must mention the listing's name.
export function pageMentionsName(html: string, name: string): boolean {
  const n = normText(name);
  if (n.length < 4) return false;
  const text = normText(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "));
  return (" " + text + " ").includes(" " + n + " ");
}

export type ClaimDecision = { status: "approved" | "pending"; reason: string; website?: string };

// emailVerified: the auth provider confirmed the address. listingWebsite: the
// listing's own site if we hold one. typedWebsite: what the claimer entered.
// fetchHome: fetches the typed site's home page (null on failure).
export async function decideClaim(opts: {
  email: string;
  emailVerified: boolean;
  listingName: string;
  listingWebsite: string | null;
  typedWebsite: string | null;
  fetchHome: (url: string) => Promise<string | null>;
}): Promise<ClaimDecision> {
  if (!opts.emailVerified) return { status: "pending", reason: "email_unverified" };
  const ed = domainOfEmail(opts.email);
  if (!ed) return { status: "pending", reason: "bad_email" };
  if (isFreeMail(ed)) return { status: "pending", reason: "free_mail" };

  const lw = domainOfUrl(opts.listingWebsite);
  if (lw) {
    return lw === ed
      ? { status: "approved", reason: "email_matches_listing_website" }
      : { status: "pending", reason: "email_not_listing_domain" };
  }

  const tw = domainOfUrl(opts.typedWebsite);
  if (!tw) return { status: "pending", reason: "no_website" };
  if (tw !== ed) return { status: "pending", reason: "email_not_website_domain" };
  const url = /^https?:\/\//i.test(opts.typedWebsite!.trim()) ? opts.typedWebsite!.trim() : `https://${opts.typedWebsite!.trim()}`;
  const html = await opts.fetchHome(url);
  if (html && pageMentionsName(html, opts.listingName)) {
    return { status: "approved", reason: "email_matches_site_that_names_listing", website: url };
  }
  return { status: "pending", reason: "site_does_not_name_listing" };
}

// Hosts anyone can publish on: control of a page there proves nothing about a
// business, so a code placed there does not count.
const OPEN_HOSTS = ["facebook.com","fb.com","instagram.com","linktr.ee","tiktok.com","twitter.com","x.com","youtube.com","wordpress.com","blogspot.com","medium.com","github.io","notion.site","notion.so","wixsite.com","weebly.com","google.com","gmail.com","docs.google.com","eventbrite.com","allevents.in","meetup.com","pastebin.com","t.me","linkedin.com","substack.com","carrd.co","squarespace.com"];
export function isOpenHost(domain: string): boolean {
  return OPEN_HOSTS.some((h) => domain === h || domain.endsWith("." + h));
}

// Follow-up check: the claimer placed our code on a page they control that
// also names the listing. Never fetches social profiles.
export async function verifyCodeClaim(opts: {
  code: string;
  url: string;
  listingName: string;
  listingWebsite: string | null;
  fetchPage: (url: string) => Promise<string | null>;
}): Promise<ClaimDecision> {
  const d = domainOfUrl(opts.url);
  if (!d || isOpenHost(d)) return { status: "pending", reason: "open_host" };
  const lw = domainOfUrl(opts.listingWebsite);
  if (lw && lw !== d) return { status: "pending", reason: "not_listing_website" };
  const url = /^https?:\/\//i.test(opts.url.trim()) ? opts.url.trim() : `https://${opts.url.trim()}`;
  const html = await opts.fetchPage(url);
  if (!html) return { status: "pending", reason: "page_unreachable" };
  if (!html.includes(opts.code)) return { status: "pending", reason: "code_not_found" };
  if (!pageMentionsName(html, opts.listingName)) return { status: "pending", reason: "name_not_found" };
  return { status: "approved", reason: "code_on_own_site", website: url };
}
