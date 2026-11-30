import { EMAIL_TEXT } from "./emailText";
import { formatEventDate } from "./events";

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://onlydanse.com";
const FROM = "OnlyDanse <no-reply@onlydanse.com>";

export function et(lang: string, key: string, vars?: Record<string, string>) {
  let s = EMAIL_TEXT[lang]?.[key] ?? EMAIL_TEXT.en[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.split(`{${k}}`).join(v);
  return s;
}

export const esc = (s: string) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function unsubscribeUrl(email: string) {
  return `${SITE}/unsubscribe?email=${encodeURIComponent(email)}`;
}

type Item = { id: string; name: string; start_time: string; city?: string | null; tz?: string | null };

export function layout(opts: {
  lang: string;
  heading: string;
  intro: string;
  items?: Item[];
  cta?: { url: string; label: string };
  extra?: string;
  email: string;
  marketing: boolean;
  sample?: boolean;
}) {
  const { lang } = opts;
  const rows = (opts.items ?? [])
    .map(
      (e) => `<tr><td style="padding:12px 0;border-top:1px solid #2a2a3a">
<a href="${SITE}/events/${esc(e.id)}" style="color:#ffffff;font-weight:600;font-size:15px;text-decoration:none">${esc(e.name)}</a><br>
<span style="color:#a1a1b5;font-size:13px">${esc(formatEventDate(e.start_time, e.tz))}${e.city ? " · " + esc(e.city) : ""}</span></td></tr>`
    )
    .join("");
  const cta = opts.cta
    ? `<p style="margin:24px 0 0"><a href="${esc(opts.cta.url)}" style="background:#C62744;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;display:inline-block">${esc(opts.cta.label)}</a></p>`
    : "";
  const footer = opts.marketing
    ? `${esc(et(lang, "why"))}<br><a href="${esc(unsubscribeUrl(opts.email))}" style="color:#d946ef">${esc(et(lang, "unsub"))}</a>`
    : esc(et(lang, "tx"));
  const banner = opts.sample
    ? `<div style="background:#f59e0b;color:#000;font-weight:700;font-size:12px;text-align:center;padding:6px">${esc(et(lang, "sample"))}</div>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#0A0A12;font-family:Helvetica,Arial,sans-serif">
${banner}
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#14141F;border-radius:16px;padding:28px">
<tr><td style="font-size:20px;font-weight:800;color:#fff">Only<span style="color:#d946ef">Danse</span></td></tr>
<tr><td style="padding-top:18px;font-size:22px;font-weight:800;color:#fff">${esc(opts.heading)}</td></tr>
<tr><td style="padding-top:8px;font-size:14px;color:#c4c4d4;line-height:1.5">${esc(opts.intro)}</td></tr>
${opts.extra ? `<tr><td style="padding-top:8px;font-size:14px;color:#c4c4d4">${opts.extra}</td></tr>` : ""}
<tr><td><table width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">${rows}</table>${cta}</td></tr>
<tr><td style="padding-top:28px;font-size:12px;color:#7c7c92;line-height:1.5">${footer}</td></tr>
</table></td></tr></table></body></html>`;
  return html;
}

export async function emailsEnabled(supabase: any): Promise<boolean> {
  const { data } = await supabase.from("app_settings").select("value").eq("key", "emails_enabled").maybeSingle();
  return data?.value === "true";
}

export async function sendEmail(opts: { to: string; subject: string; html: string; marketing: boolean }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "no RESEND_API_KEY" };
  const headers: Record<string, string> = {};
  if (opts.marketing) {
    headers["List-Unsubscribe"] = `<${unsubscribeUrl(opts.to)}>`;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: opts.to, subject: opts.subject, html: opts.html, headers }),
  });
  return { ok: res.ok, error: res.ok ? undefined : await res.text().catch(() => "send failed") };
}
