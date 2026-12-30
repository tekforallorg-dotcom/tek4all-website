import { PHONE_RE, toInternational } from "@/lib/phone";
import { z } from "zod";

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River",
  "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano",
  "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export const SKILLS = [
  "Digital basics", "AI literacy", "Online safety", "Coding", "Data analysis",
  "Productivity tools", "Robotics and STEM", "Design and media", "Other",
] as const;

export const AUDIENCES = [
  "School learners", "Teachers", "Women's groups", "Organisations", "Community groups", "None yet",
] as const;

export const DAYS = [
  ["mon", "Mon", "Monday"], ["tue", "Tue", "Tuesday"], ["wed", "Wed", "Wednesday"],
  ["thu", "Thu", "Thursday"], ["fri", "Fri", "Friday"], ["sat", "Sat", "Saturday"], ["sun", "Sun", "Sunday"],
] as const;

export const TIMES = [
  ["morning", "Morning", "08:00 to 12:00"],
  ["afternoon", "Afternoon", "12:00 to 17:00"],
  ["evening", "Evening", "17:00 to 21:00"],
] as const;

export const SLOTS: string[] = DAYS.flatMap(([d]) => TIMES.map(([t]) => `${d}-${t}`));

export const DELIVERY = { in_person: "In person", online: "Online", both: "Both" } as const;
export const NOTICE = { "2_days": "2 days", "1_week": "1 week", "2_weeks": "2 weeks", "1_month": "1 month" } as const;
export const TIME_OFF = { yes: "Yes", no: "No", sometimes: "Sometimes" } as const;

export const MAX_CV_BYTES = 4_000_000;

const httpsUrl = (message: string, ok: (u: URL) => boolean = () => true) =>
  z.string().trim().max(300).refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" && ok(u);
    } catch {
      return false;
    }
  }, message);

const nameField = z.string().trim().min(2, "Enter 2 to 100 characters.").max(100, "Enter 2 to 100 characters.");
const emailField = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email."));

function todayInLagos() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

const fields = {
  full_name: nameField,
  email: emailField,
  phone: z.string().transform(toInternational).pipe(z.string().regex(PHONE_RE, "Enter a valid international number, for example +234 803 000 0000.")),
  city: z.string().trim().min(2, "Enter 2 to 80 characters.").max(80, "Enter 2 to 80 characters."),
  state: z.enum(NIGERIAN_STATES, "Choose a state or FCT."),
  delivery: z.enum(["in_person", "online", "both"], "Choose a delivery mode."),
  can_travel: z.boolean("Choose Yes or No."),

  skills: z.array(z.enum(SKILLS)).min(1, "Select a skill.").max(SKILLS.length),
  other_skills: z.string().trim().max(200, "Enter 2 to 200 characters."),
  years_experience: z.number("Enter 0 to 70 whole years.").int("Enter 0 to 70 whole years.").min(0, "Enter 0 to 70 whole years.").max(70, "Enter 0 to 70 whole years."),
  audiences: z.array(z.enum(AUDIENCES)).min(1, "Select an audience.").max(AUDIENCES.length),
  teaching_example: z.string().trim().min(50, "Enter 50 to 800 characters.").max(800, "Enter 50 to 800 characters."),
  linkedin_url: httpsUrl("Enter a LinkedIn profile URL, for example https://linkedin.com/in/your-name.", (u) => /(^|\.)linkedin\.com$/.test(u.hostname) && u.pathname.startsWith("/in/")),
  portfolio_url: httpsUrl("Enter a valid HTTPS URL."),

  slots: z.array(z.string().refine((s) => SLOTS.includes(s))).min(1, "Select an available time.").max(SLOTS.length),
  hours_per_week: z.number("Enter 1 to 40 hours.").int("Enter 1 to 40 hours.").min(1, "Enter 1 to 40 hours.").max(40, "Enter 1 to 40 hours."),
  employed: z.boolean("Choose Yes or No."),
  time_off: z.enum(["yes", "no", "sometimes"], "Choose an option.").nullable(),
  notice: z.enum(["2_days", "1_week", "2_weeks", "1_month"], "Choose a notice period."),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose today or a future date.").refine((d) => !Number.isNaN(Date.parse(d)) && d >= todayInLagos(), "Choose today or a future date."),

  processing: z.literal(true, "Please confirm application processing."),
  ai_consent: z.literal(true, "Please agree to the AI review so we can process your application."),
  safeguarding: z.literal(true, "Please accept the safeguarding policy and code of conduct."),
};

export type FieldName = keyof typeof fields;

export const STEPS: { title: string; fields: FieldName[] }[] = [
  { title: "About you", fields: ["full_name", "email", "phone", "city", "state", "delivery", "can_travel"] },
  { title: "Experience", fields: ["skills", "other_skills", "years_experience", "audiences", "teaching_example", "linkedin_url", "portfolio_url"] },
  { title: "Availability", fields: ["slots", "hours_per_week", "employed", "time_off", "notice", "start_date"] },
  { title: "Review and consent", fields: ["processing", "ai_consent", "safeguarding"] },
];

export const applicationSchema = z.object(fields);
export type ApplicationInput = z.infer<typeof applicationSchema>;
export type FieldErrors = Partial<Record<FieldName | "cv", string>>;

/** Validates everything, or only the named fields when `only` is given. */
export function validateApplication(input: unknown, only?: FieldName[]): { data?: ApplicationInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as FieldName;
      errors[key] ??= issue.message;
    }
  }
  const raw = (input ?? {}) as Partial<ApplicationInput>;
  if (raw.skills?.includes("Other") && (raw.other_skills ?? "").trim().length < 2) errors.other_skills ??= "Enter 2 to 200 characters.";
  if (raw.employed === true && !raw.time_off) errors.time_off ??= "Choose an option.";
  if (raw.audiences?.includes("None yet") && raw.audiences.length > 1) errors.audiences ??= "Choose None yet on its own, or remove it.";

  if (only) {
    for (const key of Object.keys(errors) as FieldName[]) if (!only.includes(key)) delete errors[key];
  }
  return { data: parsed.success && Object.keys(errors).length === 0 ? parsed.data : undefined, errors };
}

/** Checks the file's own leading bytes; the browser-supplied type is not trusted. */
export function detectCvKind(bytes: Uint8Array): "pdf" | "docx" | null {
  const head = String.fromCharCode(...bytes.slice(0, 5));
  if (head === "%PDF-") return "pdf";
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const text = new TextDecoder("latin1").decode(bytes);
    return text.includes("word/document.xml") ? "docx" : null;
  }
  return null;
}

export type TrainerStatus = "received" | "reviewing" | "needs_review" | "accepted" | "declined";

export interface AiReview {
  criteria: {
    name: string;
    score: number;
    evidence: string;
    /** The rest is missing on reviews made before the two-reviewer engine. */
    weight?: number;
    quote?: string;
    proven?: boolean;
    levels?: number[];
    settled?: boolean;
  }[];
  strengths: string[];
  concerns: string[];
  flags: string[];
  /** Why it was or was not admitted automatically. */
  reasons?: string[];
  /** What lowered the confidence, and by how much. */
  doubts?: { reason: string; points: number }[];
  public_profile: string;
  sources: { title: string; url: string }[];
  model: string;
}

export interface TrainerApplication {
  id: string;
  created_at: string;
  updated_at: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  delivery: keyof typeof DELIVERY;
  can_travel: boolean;
  skills: string[];
  other_skills: string | null;
  years_experience: number;
  audiences: string[];
  teaching_example: string;
  linkedin_url: string | null;
  portfolio_url: string | null;
  cv_path: string;
  cv_name: string;
  cv_kind: "pdf" | "docx";
  slots: string[];
  hours_per_week: number;
  employed: boolean;
  time_off: keyof typeof TIME_OFF | null;
  notice: keyof typeof NOTICE;
  start_date: string;
  ai_consent: boolean;
  consented_at: string;
  status: TrainerStatus;
  decided_by: string | null;
  decided_at: string | null;
  ai_score: number | null;
  ai_confidence: number | null;
  ai_recommendation: "accept" | "human_review" | null;
  ai_summary: string | null;
  ai_review: AiReview | null;
  ai_reviewed_at: string | null;
  ai_error: string | null;
  email_sent_at: string | null;
  email_error: string | null;
  ai_attempts: number;
  cv_hash: string | null;
  checks: Partial<Record<"id" | "references", { by: string; at: string }>> | null;
  decline_email_sent_at: string | null;
}
