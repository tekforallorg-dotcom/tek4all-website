import { cleared } from "@/lib/trainers/rules";
import { AUDIENCES, DAYS, NIGERIAN_STATES, SKILLS, SLOTS, TIMES, type TrainerApplication } from "@/lib/trainers/schema";
import { z } from "zod";

export const JOB_AUDIENCES = AUDIENCES.filter((a) => a !== "None yet");

export const jobSchema = z
  .object({
    title: z.string().trim().min(2, "Give the job a short name.").max(120, "Use 120 characters or fewer."),
    organisation: z.string().trim().max(120, "Use 120 characters or fewer."),
    skills: z.array(z.enum(SKILLS)).min(1, "Choose at least one skill."),
    audience: z.enum(JOB_AUDIENCES as [string, ...string[]], "Choose who will be taught."),
    with_children: z.boolean("Say whether anyone under 18 will be there."),
    delivery: z.enum(["in_person", "online"], "Choose in person or online."),
    state: z.union([z.enum(NIGERIAN_STATES), z.literal("")]),
    city: z.string().trim().max(80, "Use 80 characters or fewer."),
    slots: z.array(z.string().refine((s) => SLOTS.includes(s))).min(1, "Choose at least one time."),
    hours_per_week: z.number("Enter 1 to 40 hours.").int("Enter 1 to 40 hours.").min(1, "Enter 1 to 40 hours.").max(40, "Enter 1 to 40 hours."),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the first day."),
    notes: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  })
  .refine((j) => j.delivery === "online" || j.state, { path: ["state"], message: "Choose the state." });
export type JobInput = z.infer<typeof jobSchema>;
export type JobErrors = Partial<Record<keyof JobInput, string>>;

export interface TrainerJob extends Omit<JobInput, "organisation" | "state" | "city" | "notes"> {
  id: string;
  created_at: string;
  created_by: string;
  organisation: string | null;
  state: string | null;
  city: string | null;
  notes: string | null;
  status: "open" | "closed";
}

export interface Match {
  trainer: TrainerApplication;
  score: number;
  /** ready: can be asked today. checks: fits, but cannot work with children yet. no: misses something the job must have. */
  fit: "ready" | "checks" | "no";
  /** What the job must have and this trainer does not. */
  missing: string[];
  good: string[];
  watch: string[];
}

/** How the 100 points are shared out between people who can do the job. */
export const MATCH_WEIGHTS = { skills: 35, quality: 25, times: 20, place: 10, audience: 10 } as const;

const NOTICE_DAYS = { "2_days": 2, "1_week": 7, "2_weeks": 14, "1_month": 30 } as const;
const same = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

export const slotText = (slots: string[]) =>
  DAYS.map(([d, short]) => {
    const times = TIMES.filter(([t]) => slots.includes(`${d}-${t}`)).map(([, l]) => l.toLowerCase());
    return times.length ? `${short} ${times.join(", ")}` : "";
  }).filter(Boolean).join("; ");

/** No AI here: the same job and the same people always give the same order. */
export function matchTrainer(job: TrainerJob, t: TrainerApplication, today = new Date()): Match {
  const missing: string[] = [];
  const good: string[] = [];
  const watch: string[] = [];

  const skills = job.skills.filter((s) => t.skills.includes(s));
  if (!skills.length) missing.push(`Does not list ${job.skills.map(lower).join(" or ")}`);
  else {
    good.push(skills.length === job.skills.length ? "Has every skill" : `Has ${skills.length} of ${job.skills.length} skills`);
    const lacks = job.skills.filter((s) => !t.skills.includes(s));
    if (lacks.length) watch.push(`Does not list ${lacks.map(lower).join(", ")}`);
  }

  const online = job.delivery === "online";
  if (t.delivery !== "both" && t.delivery !== job.delivery) missing.push(online ? "Teaches in person only" : "Teaches online only");
  const near = same(t.state, job.state);
  let place = 1;
  if (!online) {
    place = near ? (same(t.city, job.city) ? 1 : 0.8) : 0.35;
    if (near) good.push(same(t.city, job.city) ? `Based in ${t.city}` : `Based in ${t.state}`);
    else if (t.can_travel) watch.push(`Would travel from ${t.state}`);
    else missing.push(`Based in ${t.state} and does not travel`);
  }

  const free = job.slots.filter((s) => t.slots.includes(s));
  if (!free.length) missing.push("Not free at any of these times");
  else if (free.length === job.slots.length) good.push("Free at every time");
  else watch.push(`Free ${slotText(free)} only`);

  if (t.start_date > job.start_date) missing.push(`Not available until ${new Date(t.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`);
  const days = Math.floor((Date.parse(job.start_date) - today.getTime()) / 86_400_000) + 1;
  if (days < NOTICE_DAYS[t.notice]) watch.push("Asked for more notice than this job gives");
  if (t.hours_per_week < job.hours_per_week) watch.push(`Offers ${t.hours_per_week} of the ${job.hours_per_week} hours a week`);
  const office = free.some((s) => !/^(sat|sun)|evening$/.test(s));
  if (office && t.employed && t.time_off !== "yes") watch.push(t.time_off === "no" ? "Has a job and cannot get time off" : "Has a job and can only sometimes get time off");

  const taught = t.audiences.includes(job.audience);
  if (taught) good.push(`Has taught ${lower(job.audience)}`);

  const w = MATCH_WEIGHTS;
  const score = Math.round(
    (w.skills * skills.length) / job.skills.length +
      // An unscored trainer sits in the middle instead of last.
      (w.quality * (t.ai_score ?? 50)) / 100 +
      (w.times * free.length) / job.slots.length +
      w.place * place +
      (taught ? w.audience : 0),
  );
  const fit = missing.length ? "no" : job.with_children && !cleared(t) ? "checks" : "ready";
  return { trainer: t, score, fit, missing, good, watch };
}

const ORDER = { ready: 0, checks: 1, no: 2 };
export const rankForJob = (job: TrainerJob, pool: TrainerApplication[]) =>
  pool
    .map((t) => matchTrainer(job, t))
    .sort((a, b) => ORDER[a.fit] - ORDER[b.fit] || a.missing.length - b.missing.length || b.score - a.score || a.trainer.created_at.localeCompare(b.trainer.created_at));
