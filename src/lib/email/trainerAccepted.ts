import { plainDashes } from "@/lib/ai/punctuation";
import { DAYS, DELIVERY, NOTICE, TIMES, type TrainerApplication } from "@/lib/trainers/schema";

const SITE = "https://tekforall.org";
const CONTACT = "impact@tekforall.org";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

export interface SuggestedProgramme {
  slug: string;
  title: string;
  short_description: string | null;
}

export type AcceptedTrainer = Pick<
  TrainerApplication,
  "id" | "full_name" | "city" | "state" | "skills" | "other_skills" | "audiences" | "years_experience" | "delivery" | "can_travel" | "slots" | "notice" | "hours_per_week" | "start_date"
>;

/** Which programmes to mention for each audience, best match first. Unpublished ones are left out when sending. */
const FITS: Record<string, string[]> = {
  "School learners": ["ai4all-school-tours", "nextgen-innovators", "nextgen-ai-club"],
  Teachers: ["tek4teachers"],
  "Women's groups": ["women-in-tek"],
  "Community groups": ["tek-centers", "konnect-me"],
};

export function programmesFor(audiences: string[]): string[] {
  const lists = audiences.map((a) => FITS[a] ?? []);
  // One from each audience before a second from any, so a mixed background shows a mixed pair.
  const mixed = [0, 1, 2].flatMap((i) => lists.flatMap((l) => l[i] ?? []));
  return [...new Set(mixed)];
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const list = (items: string[]) => {
  if (items.length < 2) return items[0] ?? "";
  // "coding, and robotics and STEM" needs the extra comma to read properly.
  const joint = items.some((i) => i.includes(" and ")) ? ", and " : " and ";
  return `${items.slice(0, -1).join(", ")}${joint}${items[items.length - 1]}`;
};

/** "Coding" becomes "coding" mid-sentence; "AI literacy" keeps its capitals. */
const mid = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** Groups days that share the same times: "Monday and Wednesday: morning, evening". */
function availability(slots: string[]): string[] {
  const groups = new Map<string, string[]>();
  for (const [day, , long] of DAYS) {
    const times = TIMES.filter(([t]) => slots.includes(`${day}-${t}`)).map(([, label]) => label.toLowerCase()).join(", ");
    if (times) groups.set(times, [...(groups.get(times) ?? []), long]);
  }
  return [...groups].map(([times, days]) => `${list(days)}: ${times}`);
}

function background(app: AcceptedTrainer): string {
  const skills = list([...app.skills.filter((s) => s !== "Other").map(mid), app.other_skills?.trim()].filter((s): s is string => !!s));
  const taught = app.audiences.filter((a) => a !== "None yet").map((a) => a.toLowerCase());
  const years = app.years_experience === 1 ? "a year" : `${app.years_experience} years`;
  const first = `You told us you can teach ${skills}`;
  if (!taught.length) return `${first}. This would be your first time training a group, so we will go through your first session plan with you in detail.`;
  return app.years_experience > 0 ? `${first}, with ${years} of experience, and that you have worked with ${list(taught)}.` : `${first}, and that you have worked with ${list(taught)}.`;
}

export function trainerAcceptedEmail(app: AcceptedTrainer, programmes: SuggestedProgramme[] = []) {
  const first = app.full_name.trim().split(/\s+/)[0];
  const reference = app.id.slice(0, 8).toUpperCase();
  const start = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(app.start_date.slice(0, 10)));
  const travel = app.delivery === "online" ? "" : app.can_travel ? ", and you can travel" : ", close to home";

  const state = app.state === "FCT Abuja" ? "FCT" : app.state;
  const rows: [string, string[]][] = [
    ["Based in", [app.city.toLowerCase() === state.toLowerCase() ? app.city : `${app.city}, ${state}`]],
    ["Delivery", [`${{ ...DELIVERY, both: "In person and online" }[app.delivery]}${travel}`]],
    ["Available", availability(app.slots)],
    ["Time", [`Up to ${app.hours_per_week} ${app.hours_per_week === 1 ? "hour" : "hours"} a week`]],
    ["Notice", [`${NOTICE[app.notice]} before a session`]],
    ["From", [start]],
  ];
  const steps: [string, string][] = [
    ["We contact you about a session", "When a school, community or organisation needs what you teach, we email or call you with the date, place, audience and terms."],
    ["You decide", "Say yes or no to each one. Saying no does not affect your place in the pool."],
    ["We prepare with you", "Before your first session we agree the terms and the plan, check your ID and references, and go through our safeguarding policy and code of conduct."],
  ];
  const intro = "We have reviewed your application, and you are now part of the Tek4All trainer pool. Thank you for offering your time.";
  const about = background(app);
  const fit = programmes.slice(0, 2).map((p) => ({ title: p.title, about: plainDashes(p.short_description ?? ""), url: `${SITE}/programmes/${p.slug}` }));
  const fitTitle = fit.length > 1 ? "Two programmes to read about first" : "A programme to read about first";
  const fine = "Being in the pool is not a job offer and does not guarantee sessions.";
  const change = `mailto:${CONTACT}?subject=${encodeURIComponent(`Trainer pool ${reference}: update my details`)}`;

  const subject = `${first}, you are in the Tek4All trainer pool`;
  const text = [
    `Hello ${first},`, "", intro, "", about, "",
    "WHAT HAPPENS NEXT", ...steps.map(([t, d], i) => `${i + 1}. ${t}. ${d}`), "",
    "YOUR DETAILS", ...rows.map(([k, v]) => `${k}: ${v.join("; ")}`), `Reference: ${reference}`, "",
    "If any of this is wrong or changes, reply to this email and we will update it.", "",
    ...(fit.length ? [fitTitle.toUpperCase(), ...fit.map((p) => `${p.title}: ${p.about} ${p.url}`), ""] : []),
    fine, "", "The Tek4All team", `${CONTACT} | +234 703 106 4144`, SITE, "",
    "Technology for All Initiative (Tek4All), Ventures Park, 5 Kwaji Close, Maitama, Abuja, Nigeria",
    `You received this because you applied at tekforall.org. To leave the pool or have your details deleted, reply and tell us. Privacy: ${SITE}/privacy`,
  ].join("\n");

  const h2 = (t: string) => `<h2 style="margin:0 0 18px;font:600 20px/1.3 ${FONT};letter-spacing:-.01em;color:#0a0a0a;">${t}</h2>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><meta name="format-detection" content="telephone=no,date=no,address=no"><title>${esc(subject)}</title>
<style>a{color:#0a0a0a}@media (max-width:520px){.p{padding-left:24px!important;padding-right:24px!important}.o{padding:0!important}.c{border-radius:0!important;border-left:0!important;border-right:0!important}.h{font-size:34px!important}.b{display:block!important;text-align:center!important}}</style></head>
<body style="margin:0;padding:0;background:#f1f1f1;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">What happens next, the details we will match you on, and how to change them.${"&#8203;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f1f1f1"><tr><td class="o" align="center" style="padding:32px 16px;">
<table role="presentation" class="c" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border:1px solid #e5e5e5;border-radius:28px;border-collapse:separate;overflow:hidden;">
<tr><td class="p" bgcolor="#0a0a0a" style="background:#0a0a0a;padding:36px 44px 28px;">
<a href="${SITE}" style="color:#ffffff;text-decoration:none;"><img src="${SITE}/images/tek4all-logo-white.png" width="116" alt="Tek4All" style="display:block;border:0;height:auto;margin-left:-13px;color:#ffffff;font:600 20px ${FONT};"></a>
<h1 class="h" style="margin:44px 0 0;font:600 42px/1.08 ${FONT};letter-spacing:-.025em;color:#ffffff;">Welcome to the<br>trainer pool, ${esc(first)}.</h1>
</td></tr>
<tr><td bgcolor="#0a0a0a" style="background:#0a0a0a;font-size:0;line-height:0;"><img src="${SITE}/images/art/email-seam.png" width="600" alt="" style="display:block;border:0;width:100%;height:auto;"></td></tr>
<tr><td class="p" style="padding:40px 44px 0;font:400 17px/1.6 ${FONT};color:#1c1c1c;">
<p style="margin:0 0 16px;">Hello ${esc(first)},</p>
<p style="margin:0 0 16px;">${intro}</p>
<p style="margin:0;">${esc(about)}</p>
</td></tr>
<tr><td class="p" style="padding:40px 44px 0;">
${h2("What happens next")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${steps.map(([t, d], i) => `<tr><td width="46" valign="top" style="padding:0 0 20px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="30" height="30" align="center" bgcolor="#0a0a0a" style="width:30px;height:30px;border-radius:15px;background:#0a0a0a;color:#ffffff;font:600 14px/30px ${FONT};">${i + 1}</td></tr></table></td><td valign="top" style="padding:3px 0 20px;font:400 15px/1.6 ${FONT};color:#525252;"><strong style="font-weight:600;font-size:16px;color:#0a0a0a;">${t}</strong><br>${d}</td></tr>`).join("\n")}
</table>
</td></tr>
<tr><td class="p" style="padding:20px 44px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f6f6f6" style="background:#f6f6f6;background-image:linear-gradient(160deg,#fafafa,#ececec);border-radius:22px;border-collapse:separate;"><tr><td style="padding:26px 24px 24px;">
${h2("Your details")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td width="96" valign="top" style="padding:11px 12px 11px 0;border-top:1px solid #dcdcdc;font:400 14px/1.5 ${FONT};color:#525252;">${k}</td><td valign="top" style="padding:11px 0;border-top:1px solid #dcdcdc;font:500 15px/1.5 ${FONT};color:#0a0a0a;">${v.map(esc).join("<br>")}</td></tr>`).join("\n")}
</table>
<p style="margin:16px 0 18px;font:400 14px/1.6 ${FONT};color:#525252;">We use these to match you to sessions. If any are wrong or change, tell us.</p>
<a class="b" href="${change}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;font:500 15px/20px ${FONT};padding:14px 26px;border-radius:24px;">Update my details</a>
</td></tr></table>
</td></tr>
${fit.length ? `<tr><td class="p" style="padding:40px 44px 0;">
${h2(fitTitle)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${fit.map((p) => `<tr><td style="padding:16px 0;border-top:1px solid #e5e5e5;font:400 15px/1.55 ${FONT};color:#525252;"><a href="${p.url}" style="font-weight:600;font-size:16px;color:#0a0a0a;text-decoration:underline;text-underline-offset:3px;">${esc(p.title)}</a><br>${esc(p.about)}</td></tr>`).join("\n")}
</table>
</td></tr>` : ""}
<tr><td class="p" style="padding:32px 44px 40px;font:400 16px/1.6 ${FONT};color:#1c1c1c;">
<p style="margin:0 0 20px;">Questions? Reply to this email and a member of the team will answer.</p>
<p style="margin:0;"><strong style="font-weight:600;">The Tek4All team</strong><br><a href="mailto:${CONTACT}" style="color:#0a0a0a;">${CONTACT}</a><br><a href="tel:+2347031064144" style="color:#0a0a0a;text-decoration:none;">+234 703 106 4144</a></p>
</td></tr>
<tr><td class="p" bgcolor="#fafafa" style="border-top:1px solid #e5e5e5;background:#fafafa;padding:24px 44px 28px;font:400 13px/1.65 ${FONT};color:#525252;">
<p style="margin:0 0 10px;">Reference ${reference}. ${fine}</p>
<p style="margin:0 0 10px;">You received this because you applied at tekforall.org. To leave the pool or have your details deleted, reply and tell us. <a href="${SITE}/privacy" style="color:#525252;">Privacy policy</a></p>
<p style="margin:0;">Technology for All Initiative (Tek4All)<br>Ventures Park, 5 Kwaji Close, Maitama, Abuja, Nigeria</p>
</td></tr>
</table></td></tr></table></body></html>`;

  return { subject, html, text };
}
