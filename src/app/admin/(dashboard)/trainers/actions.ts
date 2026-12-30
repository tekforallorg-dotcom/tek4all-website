"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { checkConnections, type Connection } from "@/lib/connections";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { sendAcceptanceEmail } from "@/lib/trainers/acceptance";
import { runCase, type CaseResult } from "@/lib/trainers/benchmark";
import { jobSchema, type JobErrors } from "@/lib/trainers/match";
import { sendDeclined } from "@/lib/trainers/notices";
import { reviewApplication } from "@/lib/trainers/review";
import { CHECKS, type CheckName } from "@/lib/trainers/rules";

export interface ActionResult {
  ok: boolean;
  message: string;
  url?: string;
}

/** Server actions are public endpoints, so each one checks the caller itself. */
async function requireSuperAdmin(): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  const { data: profile } = await supabase.from("profiles").select("role, full_name, email").eq("id", user.id).single();
  if (profile?.role !== "super_admin") throw new Error("Not allowed");
  return profile.full_name || profile.email;
}

export async function approveTrainer(id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const now = new Date().toISOString();
  const { data, error } = await createServiceClient()
    .from("trainer_applications")
    .update({ status: "accepted", decided_by: admin, decided_at: now, updated_at: now })
    .eq("id", id)
    .in("status", ["received", "needs_review", "declined"])
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, message: "This application could not be approved. Refresh and try again." };
  const email = await sendAcceptanceEmail(id);
  revalidatePath("/admin/trainers");
  return email.ok
    ? { ok: true, message: email.alreadySent ? "Back in the pool. They already had the welcome email." : "Added to the pool. Welcome email sent." }
    : { ok: false, message: `Added to the pool, but the welcome email failed. ${email.error}` };
}

/** Turns an application down and emails the applicant. Only a person can do this. */
export async function declineTrainer(id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const now = new Date().toISOString();
  const { data, error } = await createServiceClient()
    .from("trainer_applications")
    .update({ status: "declined", decided_by: admin, decided_at: now, updated_at: now })
    .eq("id", id)
    .in("status", ["received", "needs_review"])
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, message: "This application could not be changed. Refresh and try again." };
  const email = await sendDeclined(id);
  revalidatePath("/admin/trainers");
  return email.ok ? { ok: true, message: "Declined. A polite email was sent." } : { ok: false, message: `Declined, but the email failed. ${email.error}` };
}

/** Takes someone out of the pool. They are not emailed, so tell them yourself. */
export async function removeTrainer(id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const now = new Date().toISOString();
  const { data, error } = await createServiceClient()
    .from("trainer_applications")
    .update({ status: "declined", decided_by: admin, decided_at: now, updated_at: now })
    .eq("id", id)
    .eq("status", "accepted")
    .select("id")
    .maybeSingle();
  revalidatePath("/admin/trainers");
  return error || !data
    ? { ok: false, message: "This trainer could not be removed. Refresh and try again." }
    : { ok: true, message: "Moved out of the pool. No email was sent." };
}

export async function resendDecline(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const email = await sendDeclined(id);
  revalidatePath("/admin/trainers");
  return email.ok ? { ok: true, message: "Email sent." } : { ok: false, message: email.error ?? "Email was not sent." };
}

/** Records who saw the ID or checked the references, and when. */
export async function setCheck(id: string, check: CheckName, done: boolean): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  if (!Object.hasOwn(CHECKS, check)) return { ok: false, message: "This check does not exist." };
  const db = createServiceClient();
  const { data } = await db.from("trainer_applications").select("checks").eq("id", id).eq("status", "accepted").maybeSingle();
  if (!data) return { ok: false, message: "Checks can be recorded once someone is in the pool." };
  const checks = { ...((data.checks as object | null) ?? {}) } as Record<string, { by: string; at: string }>;
  if (done) checks[check] = { by: admin, at: new Date().toISOString() };
  else delete checks[check];
  const { error } = await db.from("trainer_applications").update({ checks, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin/trainers");
  return error ? { ok: false, message: "The check could not be saved." } : { ok: true, message: `${CHECKS[check]}: ${done ? "recorded" : "removed"}.` };
}

export async function rerunReview(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  // Also frees a review that was cut off part way through.
  await createServiceClient()
    .from("trainer_applications")
    .update({ status: "needs_review" })
    .eq("id", id)
    .eq("status", "reviewing")
    .lt("updated_at", new Date(Date.now() - 6 * 60_000).toISOString());
  after(() => reviewApplication(id));
  return { ok: true, message: "Review started. Refresh in about a minute." };
}

export async function resendWelcome(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const result = await sendAcceptanceEmail(id);
  revalidatePath("/admin/trainers");
  return result.ok ? { ok: true, message: "Welcome email sent." } : { ok: false, message: result.error ?? "Email was not sent." };
}

export async function testConnections(): Promise<Connection[]> {
  await requireSuperAdmin();
  return checkConnections();
}

export async function openCv(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const db = createServiceClient();
  const { data } = await db.from("trainer_applications").select("cv_path, cv_name").eq("id", id).maybeSingle();
  if (!data) return { ok: false, message: "This CV could not be found." };
  const { data: signed, error } = await db.storage.from("trainer-cvs").createSignedUrl(data.cv_path, 60, { download: data.cv_name });
  return error ? { ok: false, message: "This CV could not be opened." } : { ok: true, message: "", url: signed.signedUrl };
}

/** Runs one made-up applicant through the live engine. Nothing is saved and no email is sent. */
export async function testEngine(caseId: string): Promise<CaseResult | null> {
  await requireSuperAdmin();
  return runCase(caseId);
}

export async function createJob(input: unknown): Promise<ActionResult & { id?: string; errors?: JobErrors }> {
  const admin = await requireSuperAdmin();
  const parsed = jobSchema.safeParse(input);
  if (!parsed.success) {
    const errors: JobErrors = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof JobErrors] ??= issue.message;
    return { ok: false, message: "Please check the highlighted answers.", errors };
  }
  const j = parsed.data;
  const online = j.delivery === "online";
  const { data, error } = await createServiceClient()
    .from("trainer_jobs")
    .insert({ ...j, organisation: j.organisation || null, state: online ? null : j.state, city: online ? null : j.city || null, notes: j.notes || null, created_by: admin })
    .select("id")
    .single();
  revalidatePath("/admin/trainers/jobs");
  return error ? { ok: false, message: "The job could not be saved. Try again." } : { ok: true, message: "Job saved.", id: data.id };
}

export async function setJobStatus(id: string, status: "open" | "closed"): Promise<ActionResult> {
  await requireSuperAdmin();
  if (status !== "open" && status !== "closed") return { ok: false, message: "This job could not be changed." };
  const { error } = await createServiceClient().from("trainer_jobs").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin/trainers/jobs");
  return error ? { ok: false, message: "This job could not be changed." } : { ok: true, message: status === "open" ? "Job reopened." : "Job closed." };
}
