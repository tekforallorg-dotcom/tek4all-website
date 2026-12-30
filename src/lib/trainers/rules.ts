import type { TrainerApplication } from "@/lib/trainers/schema";

/** The owner's rules, in one place. The dashboard shows these same numbers beside every result. */
export const ACCEPT_SCORE = 70;
export const ACCEPT_CONFIDENCE = 70;
/** A declined applicant may apply again after this long. */
export const REAPPLY_MONTHS = 6;

/** Working professionals come first. Teaching experience helps, but is never a barrier. */
export const CRITERIA = {
  subject_expertise: { label: "Knows the subject", weight: 35 },
  professional_practice: { label: "Works in the field", weight: 30 },
  teaching_experience: { label: "Teaching experience", weight: 10 },
  communication: { label: "Explains things clearly", weight: 10 },
  verifiable_evidence: { label: "Proof of claims", weight: 10 },
  audience_fit: { label: "Fits your audiences", weight: 5 },
} as const;
export type CriterionName = keyof typeof CRITERIA;
export const CRITERION_NAMES = Object.keys(CRITERIA) as CriterionName[];

/** Level 3 means "good enough for the pool", so it is worth exactly the pass mark. */
export const LEVEL_POINTS = [0, 25, 50, 70, 85, 100] as const;

export const FLAGS: Record<string, string> = {
  identity_mismatch: "The public profile seems to be someone else, or contradicts the CV",
  instructions_to_reviewer: "The application contains text trying to influence the review",
  safeguarding_concern: "Something to check before this person works with children",
  inconsistent_history: "Dates or roles in the CV do not agree with each other",
  unreadable_cv: "The CV could not be read properly",
  name_not_on_cv: "The applicant's name does not appear on the CV",
  possible_duplicate: "Another application uses the same phone number or the same CV",
  insufficient_evidence: "Too little evidence to be sure",
};

export const flagText = (flag: string) => FLAGS[flag] ?? flag.replace(/_/g, " ");

export interface Outcome {
  accept: boolean;
  /** Why it was or was not admitted, in plain words. */
  reasons: string[];
}

export function decide(score: number, confidence: number, flags: string[], autoAccept = true): Outcome {
  const against: string[] = [];
  if (score < ACCEPT_SCORE) against.push(`The score is ${score}. Automatic entry needs ${ACCEPT_SCORE}.`);
  if (confidence <= ACCEPT_CONFIDENCE) against.push(`Confidence is ${confidence}%. Automatic entry needs more than ${ACCEPT_CONFIDENCE}%.`);
  for (const f of flags) against.push(`${flagText(f)}.`);
  if (!against.length && !autoAccept) against.push("Automatic entry is switched off, so a person decides.");
  return against.length
    ? { accept: false, reasons: against }
    : { accept: true, reasons: [`Scored ${score} with ${confidence}% confidence, and nothing needed checking.`] };
}

export const LANES = {
  check: { label: "Check first", advice: "Read the warning before anything else. The score alone is not enough here." },
  likely: { label: "Likely yes", advice: "Meets the pass mark. Settle the open point, then approve." },
  strong: { label: "Strong professional, thin application", advice: "Good at the work, but the application undersells them. Ask one or two questions before you decide." },
  unsure: { label: "Could go either way", advice: "Some of what you need is there. The questions below will settle it." },
  weak: { label: "Weak match", advice: "Little evidence of current, relevant work. Usually a decline." },
  waiting: { label: "Not scored yet", advice: "The review has not finished. It tries again by itself, or you can run it now." },
} as const;
export type Lane = keyof typeof LANES;

/** Sorts everyone who was not admitted automatically, so the quick decisions come first. */
export function laneOf(t: Pick<TrainerApplication, "ai_score" | "ai_review">): Lane {
  if (t.ai_score === null || !t.ai_review) return "waiting";
  if (t.ai_review.flags.some((f) => f !== "insufficient_evidence")) return "check";
  if (t.ai_score >= ACCEPT_SCORE) return "likely";
  const points = (name: CriterionName) => t.ai_review!.criteria.find((c) => c.name === name)?.score ?? 0;
  if (points("subject_expertise") >= 70 && points("professional_practice") >= 70) return "strong";
  return t.ai_score >= 50 ? "unsure" : "weak";
}

export const CHECKS = { id: "ID seen", references: "References checked" } as const;
export type CheckName = keyof typeof CHECKS;
export const cleared = (t: Pick<TrainerApplication, "checks">) => (Object.keys(CHECKS) as CheckName[]).every((c) => t.checks?.[c]);

export const reapplyFrom = (declinedAt: string) => {
  const d = new Date(declinedAt);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + REAPPLY_MONTHS);
  // 31 August plus six months is the last day of February, not early March.
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return d;
};

/** Reviews saved before the engine changed have no reasons of their own. */
export const reasonsFor = (t: TrainerApplication): string[] =>
  t.ai_review?.reasons ?? (t.ai_score === null || !t.ai_review ? [] : decide(t.ai_score, t.ai_confidence ?? 0, t.ai_review.flags).reasons);

