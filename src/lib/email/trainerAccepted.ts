import { DAYS, DELIVERY, NOTICE, type TrainerApplication } from "@/lib/trainers/schema";

const SITE = "https://tekforall.org";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function trainerAcceptedEmail(app: Pick<TrainerApplication, "full_name" | "skills" | "other_skills" | "delivery" | "slots" | "notice" | "hours_per_week">) {
  const first = app.full_name.split(/\s+/)[0];
  const skills = [...app.skills.filter((s) => s !== "Other"), app.other_skills].filter(Boolean).join(", ");
  const days = DAYS.filter(([d]) => app.slots.some((s) => s.startsWith(`${d}-`))).map(([, , long]) => long).join(", ");
  const rows: [string, string][] = [
    ["Skills", skills],
    ["Delivery", DELIVERY[app.delivery]],
    ["Days", days],
    ["Hours a week", String(app.hours_per_week)],
    ["Notice needed", NOTICE[app.notice]],
  ];
  const steps = [
    ["We match you", "When a school, community or organisation needs your skills, we check your availability first."],
    ["You choose", "We send you the details. You can accept or pass on any opportunity."],
    ["We prepare together", "Before your first session we go through the plan, our safeguarding policy and our code of conduct with you."],
  ];

  const subject = "Welcome to the Tek4All trainer pool";
  const text = [
    `Hello ${first},`,
    "",
    "You are in. Your application to the Tek4All trainer pool has been accepted.",
    "",
    "What happens next",
    ...steps.map(([t, d], i) => `${i + 1}. ${t}. ${d}`),
    "",
    "The details we will match on",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Has something changed? Reply to this email and we will update it.",
    "",
    "Tek4All",
    SITE,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f8f8f8;">
<div style="display:none;max-height:0;overflow:hidden;">Your application has been accepted. Here is what happens next.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8f8;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e5e5e5;border-radius:28px;overflow:hidden;">
<tr><td style="background:#0a0a0a;padding:40px 40px 12px;">
<img src="${SITE}/images/tek4all-logo-white.png" width="112" alt="Tek4All" style="display:block;border:0;height:auto;color:#ffffff;font:600 18px ${FONT};">
<p style="margin:44px 0 12px;font:600 12px ${FONT};letter-spacing:.16em;text-transform:uppercase;color:#a3a3a3;">Trainer pool</p>
<h1 style="margin:0;font:600 38px/1.1 ${FONT};letter-spacing:-.02em;color:#ffffff;">You are in, ${esc(first)}.</h1>
</td></tr>
<tr><td style="background:#0a0a0a;font-size:0;line-height:0;"><img src="${SITE}/images/art/email-seam.png" width="600" alt="" style="display:block;border:0;width:100%;height:auto;"></td></tr>
<tr><td style="padding:36px 40px 8px;font:400 16px/1.6 ${FONT};color:#1c1c1c;">
<p style="margin:0;">Your application to the Tek4All trainer pool has been accepted. Thank you for offering your time and skills.</p>
<h2 style="margin:32px 0 16px;font:600 19px ${FONT};color:#0a0a0a;">What happens next</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${steps.map(([t, d], i) => `<tr><td width="44" valign="top" style="padding:0 0 18px;"><div style="width:28px;height:28px;border-radius:14px;background:#0a0a0a;color:#ffffff;text-align:center;font:600 13px/28px ${FONT};">${i + 1}</div></td><td valign="top" style="padding:3px 0 18px;font:400 15px/1.55 ${FONT};color:#525252;"><strong style="color:#0a0a0a;">${t}</strong><br>${d}</td></tr>`).join("\n")}
</table>
</td></tr>
<tr><td style="padding:8px 40px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8f8;border-radius:22px;"><tr><td style="padding:22px 24px 10px;">
<p style="margin:0 0 12px;font:600 15px ${FONT};color:#0a0a0a;">The details we will match on</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td width="130" valign="top" style="padding:9px 0;border-top:1px solid #e5e5e5;font:400 14px/1.5 ${FONT};color:#525252;">${k}</td><td valign="top" style="padding:9px 0;border-top:1px solid #e5e5e5;font:500 14px/1.5 ${FONT};color:#0a0a0a;">${esc(v)}</td></tr>`).join("\n")}
</table></td></tr></table>
</td></tr>
<tr><td style="padding:28px 40px 40px;font:400 15px/1.6 ${FONT};color:#525252;">
<p style="margin:0 0 24px;">Has something changed? Reply to this email and we will update it.</p>
<a href="${SITE}/programmes" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;font:500 15px ${FONT};padding:15px 28px;border-radius:999px;">See our programmes</a>
</td></tr>
<tr><td style="border-top:1px solid #e5e5e5;padding:22px 40px;font:400 12px/1.6 ${FONT};color:#525252;">Technology for All Initiative (Tek4All)<br>Ventures Park, 5 Kwaji Close, Maitama, Abuja, Nigeria<br>You received this because you applied at tekforall.org.</td></tr>
</table></td></tr></table></body></html>`;

  return { subject, html, text };
}
