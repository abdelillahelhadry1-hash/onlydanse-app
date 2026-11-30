import { supabaseAdmin } from "./supabaseAdmin";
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

type Item = { id: string; name: string; start_time: string; city?: string | null; tz?: string | null; image?: string | null };

function safeImage(value?: string | null) {
  try { const u = new URL(value ?? ""); return u.protocol === "https:" ? esc(u.href) : null; } catch { return null; }
}

function dateBadge(e: Item, lang: string) {
  const locale = ({ en: "en-GB", pt: "pt-PT", zh: "zh-CN" } as Record<string, string>)[lang] ?? lang;
  try {
    const date = new Date(e.start_time);
    const options = { timeZone: e.tz ?? "UTC" };
    return { day: new Intl.DateTimeFormat(locale, { ...options, day: "2-digit" }).format(date), month: new Intl.DateTimeFormat(locale, { ...options, month: "short" }).format(date) };
  } catch { return { day: "", month: "" }; }
}

function button(url: string, label: string, full = false) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${full ? ' width="100%"' : ""}><tr><td align="center" bgcolor="#C62744" style="border-radius:8px;mso-padding-alt:14px 22px"><a href="${esc(url)}" style="display:block;padding:14px 22px;border:1px solid #C62744;border-radius:8px;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;text-align:center;text-decoration:none">${esc(label)} &rarr;</a></td></tr></table>`;
}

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
  const rows = (opts.items ?? []).map((e) => {
    const url = `${SITE}/events/${encodeURIComponent(e.id)}`;
    const image = safeImage(e.image);
    const badge = dateBadge(e, lang);
    return `<tr><td style="padding:0 0 22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="border:1px solid #e8e3ec;border-radius:12px;border-collapse:separate;overflow:hidden">
${image ? `<tr><td align="center" bgcolor="#eee9f0" style="border-radius:12px 12px 0 0"><a href="${esc(url)}" style="text-decoration:none"><img src="${image}" width="550" alt="${esc(e.name)}" border="0" style="display:block;width:100%;max-width:550px;height:auto;border-radius:12px 12px 0 0;color:#38263c;font-size:14px;text-align:center"></a></td></tr>` : ""}
<tr><td class="card-pad" style="padding:22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="62" valign="top" style="width:62px"><table role="presentation" width="56" cellpadding="0" cellspacing="0" border="0" bgcolor="#faedf2" style="border:1px solid #f0cbd9;border-radius:9px"><tr><td align="center" style="padding:7px 3px 0;color:#a81e50;font-size:11px;line-height:16px;font-weight:700;text-transform:uppercase">${esc(badge.month)}</td></tr><tr><td align="center" style="padding:0 3px 7px;color:#421b38;font-size:25px;line-height:29px;font-weight:800">${esc(badge.day)}</td></tr></table></td>
<td valign="top" style="padding-left:10px"><a href="${esc(url)}" style="color:#25152e;font-size:19px;line-height:25px;font-weight:700;text-decoration:none">${esc(e.name)}</a>${e.city ? `<p style="margin:7px 0 0;color:#725a75;font-size:13px;line-height:20px">${esc(e.city)}</p>` : ""}</td>
</tr></table>
<p style="margin:17px 0 18px;color:#62566c;font-size:13px;line-height:21px">${esc(formatEventDate(e.start_time, e.tz))}</p>
${button(url, et(lang, "cta"), true)}
</td></tr></table></td></tr>`;
  }).join("");
  // Single-event reminders already have a clear event button. Avoid repeating it.
  const showCta = opts.cta && !(opts.items?.length === 1 && opts.cta.url === `${SITE}/events/${opts.items[0].id}`);
  const footer = opts.marketing
    ? `${esc(et(lang, "why"))}<br><a href="${esc(unsubscribeUrl(opts.email))}" style="color:#a51f58;text-decoration:underline">${esc(et(lang, "unsub"))}</a>`
    : esc(et(lang, "tx"));
  return `<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(opts.heading)}</title>
<style>body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}img{-ms-interpolation-mode:bicubic;border:0} @media only screen and (max-width:480px){.outer-pad{padding:14px 10px!important}.hero-pad{padding:28px 22px!important}.body-pad{padding:22px 16px 4px!important}.card-pad{padding:18px!important}.hero-title{font-size:28px!important;line-height:34px!important}}</style></head>
<body bgcolor="#f3f0f5" style="margin:0;padding:0;background-color:#f3f0f5;font-family:Arial,Helvetica,sans-serif;color:#25152e">
<div style="display:none;font-size:1px;line-height:1px;color:#f3f0f5;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${esc(opts.intro)}</div>
${opts.sample ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#f5d890" style="padding:7px;font-size:11px;font-weight:700;letter-spacing:2px;color:#4c3600">${esc(et(lang, "sample"))}</td></tr></table>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" class="outer-pad" style="padding:30px 12px">
<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fcfafc" style="max-width:600px;border-radius:16px;border-collapse:separate;overflow:hidden">
<tr><td height="6" bgcolor="#C62744" style="height:6px;font-size:1px;line-height:6px;background-image:linear-gradient(90deg,#C62744,#9333ea)">&nbsp;</td></tr>
<tr><td class="hero-pad" bgcolor="#28162f" style="padding:34px 30px;background-color:#28162f;background-image:linear-gradient(120deg,#42162d 0%,#28162f 55%,#49215e 100%)">
<a href="${SITE}" style="font-size:25px;line-height:32px;font-weight:800;letter-spacing:-1px;color:#ffffff;text-decoration:none">Only<span style="color:#f1a8d8">Danse</span><span style="color:#f1a8d8">.</span></a>
<h1 class="hero-title" style="margin:26px 0 12px;font-size:32px;line-height:39px;letter-spacing:-0.6px;font-weight:800;color:#ffffff">${esc(opts.heading)}</h1>
<p style="margin:0;color:#e4d2e8;font-size:15px;line-height:24px">${esc(opts.intro)}</p>
</td></tr>
<tr><td class="body-pad" style="padding:26px 24px 4px">
${opts.extra ? `<p style="margin:0 0 20px;color:#62566c;font-size:14px;line-height:23px">${opts.extra}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>
${showCta ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:0 0 22px">${button(opts.cta!.url, opts.cta!.label)}</td></tr></table>` : ""}
</td></tr>
<tr><td style="padding:22px 30px 26px;border-top:1px solid #e9e0ed;color:#75657d;font-size:12px;line-height:21px"><p style="margin:0 0 9px;font-size:15px;font-weight:800;color:#48243f">OnlyDanse</p>${footer}</td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}

export async function emailsEnabled(supabase: any): Promise<boolean> {
  const { data } = await supabase.from("app_settings").select("value").eq("key", "emails_enabled").maybeSingle();
  return data?.value === "true";
}

export async function sendEmail(opts: { to: string; subject: string; html: string; marketing: boolean }) {
  // Fail closed during owner review, including transactional claim messages.
  // Only an explicit later release of this setting allows other recipients.
  const { data: review } = await supabaseAdmin().from("app_settings").select("value").eq("key", "emails_owner_only").maybeSingle();
  if (review?.value !== "false" && opts.to.trim().toLowerCase() !== "abdelillahelhadry1@gmail.com") {
    return { ok: false, error: "owner review: recipient blocked" };
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "no RESEND_API_KEY" };
  const headers: Record<string, string> = {};
  if (opts.marketing) headers["List-Unsubscribe"] = `<${unsubscribeUrl(opts.to)}>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: opts.to, subject: opts.subject, html: opts.html, headers }),
  });
  return { ok: res.ok, error: res.ok ? undefined : await res.text().catch(() => "send failed") };
}
