const SITE = "https://tekforall.org";
const CONTACT = "impact@tekforall.org";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface Notice {
  subject: string;
  /** The line inboxes show beside the subject. */
  preview: string;
  heading: string;
  body: string[];
  rows?: [string, string][];
  list?: { title: string; items: string[] };
  button?: { label: string; url: string };
  closing?: string[];
  footer: string;
}

/** Shorter emails in the same look as the welcome email. */
export function noticeEmail(n: Notice) {
  const text = [
    n.heading, "", ...n.body.flatMap((p) => [p, ""]),
    ...(n.rows?.length ? [...n.rows.map(([k, v]) => `${k}: ${v}`), ""] : []),
    ...(n.list?.items.length ? [n.list.title, ...n.list.items.map((i) => `- ${i}`), ""] : []),
    ...(n.button ? [`${n.button.label}: ${n.button.url}`, ""] : []),
    ...(n.closing ?? []).flatMap((p) => [p, ""]),
    "The Tek4All team", `${CONTACT} | +234 703 106 4144`, SITE, "", n.footer,
  ].join("\n");

  const p = (t: string) => `<p style="margin:0 0 16px;">${esc(t)}</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><meta name="format-detection" content="telephone=no,date=no,address=no"><title>${esc(n.subject)}</title>
<style>a{color:#0a0a0a}@media (max-width:520px){.p{padding-left:24px!important;padding-right:24px!important}.o{padding:0!important}.c{border-radius:0!important;border-left:0!important;border-right:0!important}.h{font-size:28px!important}.b{display:block!important;text-align:center!important}}</style></head>
<body style="margin:0;padding:0;background:#f1f1f1;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${esc(n.preview)}${"&#8203;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f1f1f1"><tr><td class="o" align="center" style="padding:32px 16px;">
<table role="presentation" class="c" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border:1px solid #e5e5e5;border-radius:28px;border-collapse:separate;overflow:hidden;">
<tr><td class="p" bgcolor="#0a0a0a" style="background:#0a0a0a;padding:32px 44px 36px;">
<a href="${SITE}" style="color:#ffffff;text-decoration:none;"><img src="${SITE}/images/tek4all-logo-white.png" width="104" alt="Tek4All" style="display:block;border:0;height:auto;margin-left:-12px;color:#ffffff;font:600 20px ${FONT};"></a>
<h1 class="h" style="margin:30px 0 0;font:600 32px/1.15 ${FONT};letter-spacing:-.02em;color:#ffffff;">${esc(n.heading)}</h1>
</td></tr>
<tr><td class="p" style="padding:36px 44px 8px;font:400 17px/1.6 ${FONT};color:#1c1c1c;">${n.body.map(p).join("\n")}</td></tr>
${n.rows?.length ? `<tr><td class="p" style="padding:8px 44px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${n.rows.map(([k, v]) => `<tr><td width="112" valign="top" style="padding:11px 12px 11px 0;border-top:1px solid #e5e5e5;font:400 14px/1.5 ${FONT};color:#525252;">${esc(k)}</td><td valign="top" style="padding:11px 0;border-top:1px solid #e5e5e5;font:500 15px/1.5 ${FONT};color:#0a0a0a;">${esc(v)}</td></tr>`).join("\n")}
</table></td></tr>` : ""}
${n.list?.items.length ? `<tr><td class="p" style="padding:12px 44px 16px;font:400 15px/1.6 ${FONT};color:#1c1c1c;"><p style="margin:0 0 8px;font-weight:600;">${esc(n.list.title)}</p><ul style="margin:0;padding:0 0 0 20px;">${n.list.items.map((i) => `<li style="margin:0 0 6px;">${esc(i)}</li>`).join("")}</ul></td></tr>` : ""}
${n.button ? `<tr><td class="p" style="padding:12px 44px 20px;"><a class="b" href="${esc(n.button.url)}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;font:500 15px/20px ${FONT};padding:14px 26px;border-radius:24px;">${esc(n.button.label)}</a></td></tr>` : ""}
<tr><td class="p" style="padding:12px 44px 36px;font:400 16px/1.6 ${FONT};color:#1c1c1c;">${(n.closing ?? []).map(p).join("\n")}
<p style="margin:0;"><strong style="font-weight:600;">The Tek4All team</strong><br><a href="mailto:${CONTACT}" style="color:#0a0a0a;">${CONTACT}</a><br><a href="tel:+2347031064144" style="color:#0a0a0a;text-decoration:none;">+234 703 106 4144</a></p></td></tr>
<tr><td class="p" bgcolor="#fafafa" style="border-top:1px solid #e5e5e5;background:#fafafa;padding:22px 44px 26px;font:400 13px/1.65 ${FONT};color:#525252;">
<p style="margin:0 0 8px;">${esc(n.footer)} <a href="${SITE}/privacy" style="color:#525252;">Privacy policy</a></p>
<p style="margin:0;">Technology for All Initiative (Tek4All)<br>Ventures Park, 5 Kwaji Close, Maitama, Abuja, Nigeria</p>
</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: n.subject, html, text };
}
