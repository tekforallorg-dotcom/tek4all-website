import { NIGERIAN_STATES } from "@/lib/trainers/schema";

/** The roles offered on the form. The pattern finds the same interest in what earlier volunteers wrote. */
const ROLE_CLUES = {
  "Tech Training Facilitator": /\b(teach\w*|train(ing|er|ers)?|facilitat\w*|tutor\w*|coding|programming|instructor)\b/i,
  "Content Writer / Storyteller": /\b(writ(e|er|ing)|content|story\w*|copywrit\w*|blog\w*|journalis\w*)\b/i,
  "Social Media & Marketing": /\b(social media|marketing|publicity|branding|digital market\w*)\b/i,
  "Graphic Designer": /\b(graphics?|design(er|ing)?|canva|photoshop|illustrat\w*|ui\/?ux)\b/i,
  "Research & Data Analyst": /\b(research\w*|data|analy(st|sis|tics)|excel|power ?bi|statistic\w*)\b/i,
  "Community Outreach": /\b(outreach|community|communities|advoca\w*|mobili[sz]\w*|awareness)\b/i,
  "Programme Coordination": /\b(coordinat\w*|project manag\w*|programme manag\w*|program manag\w*|logistics|admin\w*|event\w*)\b/i,
  Mentorship: /\b(mentor\w*|coach\w*|guid(e|ing|ance))\b/i,
} as const;

export const ROLES = Object.keys(ROLE_CLUES) as (keyof typeof ROLE_CLUES)[];
export const TIMES_FREE = ["Weekday daytime", "Weekday evenings", "Saturdays", "Sundays"] as const;
export const HOURS = ["1 to 2", "3 to 5", "6 to 10", "More than 10"] as const;
export const PLACES = [...NIGERIAN_STATES, "Outside Nigeria"] as const;

export const STAGES = { new: "New", contacted: "Contacted", active: "Active", closed: "Closed" } as const;
export type Stage = keyof typeof STAGES;
export interface VolunteerRecord { email: string; stage: Stage; note: string }

export interface Volunteer {
  email: string;
  name: string;
  phone: string;
  roles: string[];
  /** True when the roles come from their message, because they signed up before the form asked. */
  guessed: boolean;
  place: string;
  free: string[];
  hours: string;
  /** What they wrote, newest first. More than one when they signed up again. */
  messages: { at: string; text: string }[];
  stage: Stage;
  note: string;
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const pick = (v: unknown, from: readonly string[]) => (Array.isArray(v) ? from.filter((x) => v.includes(x)) : []);

/** One entry per person, from sign-ups given newest first. Form data comes from the public, so every value is checked. */
export function toVolunteers(rows: { data: Record<string, unknown> | null; created_at: string }[], records: VolunteerRecord[]): Volunteer[] {
  const byEmail = new Map(records.map((r) => [r.email, r]));
  const people = new Map<string, Volunteer>();
  for (const { data, created_at } of rows) {
    const d = data ?? {};
    const email = text(d.email).toLowerCase().slice(0, 200);
    if (!email) continue;
    const message = { at: created_at, text: text(d.about) };
    const known = people.get(email);
    if (known) {
      known.messages.push(message);
      continue;
    }
    const chosen = pick(d.roles, ROLES);
    people.set(email, {
      email,
      name: text(d.name) || email,
      phone: text(d.phone),
      roles: chosen.length ? chosen : ROLES.filter((r) => ROLE_CLUES[r].test(message.text)),
      guessed: !chosen.length,
      place: pick([d.place], PLACES)[0] ?? "",
      free: pick(d.free, TIMES_FREE),
      hours: pick([d.hours], HOURS)[0] ?? "",
      messages: [message],
      stage: byEmail.get(email)?.stage ?? "new",
      note: byEmail.get(email)?.note ?? "",
    });
  }
  return [...people.values()];
}

/** A spreadsheet of these people. A cell that a spreadsheet would run as a formula is made plain text. */
export function toCsv(people: Volunteer[]): string {
  const cell = (v: string) => `"${(/^[=@\t\r-]|^\+(?!\d+$)/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return [
    ["Name", "Email", "Phone", "Stage", "Roles", "Location", "Free", "Hours a week", "Signed up", "Message", "Your note"],
    ...people.map((p) => [p.name, p.email, p.phone, STAGES[p.stage], p.roles.join("; "), p.place, p.free.join("; "), p.hours, p.messages[0].at.slice(0, 10), p.messages[0].text, p.note]),
  ].map((row) => row.map(cell).join(",")).join("\r\n");
}
