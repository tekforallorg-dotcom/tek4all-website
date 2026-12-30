"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/supabase/requireSuperAdmin";
import { createServiceClient } from "@/lib/supabase/service";
import { CHECKS, type CheckName } from "@/lib/trainers/rules";
import { loadVolunteers, sendDecision } from "@/lib/volunteerApproval";
import { STAGES, type Stage } from "@/lib/volunteers";

type Result = { ok: boolean; message: string };

/** Saves where a volunteer has got to, or a private note. Nothing is emailed, so approving has its own action. */
export async function saveVolunteer(email: string, change: { stage?: Stage; note?: string }): Promise<Result> {
  const admin = await requireSuperAdmin();
  const row: Record<string, string> = { email: String(email).trim().toLowerCase(), updated_by: admin, updated_at: new Date().toISOString() };
  if (change.stage !== undefined) {
    if (!Object.hasOwn(STAGES, change.stage)) return { ok: false, message: "That stage does not exist." };
    if (change.stage === "active") return { ok: false, message: "Use Approve, so they get the welcome email and the agreement to sign." };
    row.stage = change.stage;
  }
  if (change.note !== undefined) row.note = String(change.note).trim().slice(0, 1000);
  const { error } = await createServiceClient().from("volunteer_records").upsert(row, { onConflict: "email" });
  if (error) {
    console.error("Volunteer could not be saved", error.message);
    return { ok: false, message: "That was not saved. Refresh and try again." };
  }
  revalidatePath("/admin/volunteers");
  return { ok: true, message: change.stage ? `Moved to ${STAGES[change.stage]}.` : "Note saved." };
}

/** Approves or declines someone and sends them one email about it. Also used to try a failed email again. */
export async function decideVolunteer(email: string, decision: "welcome" | "decline"): Promise<Result> {
  const admin = await requireSuperAdmin();
  if (decision !== "welcome" && decision !== "decline") return { ok: false, message: "That is not a decision." };
  // Only someone who signed up can be emailed from here.
  const person = (await loadVolunteers())?.find((p) => p.email === String(email).trim().toLowerCase());
  if (!person) return { ok: false, message: "This volunteer could not be found. Refresh and try again." };
  if (decision === "decline" && person.stage === "active") return { ok: false, message: "They are already active. Move them to Closed and tell them yourself." };
  const stage: Stage = decision === "welcome" ? "active" : "closed";
  const { error } = await createServiceClient()
    .from("volunteer_records")
    .upsert({ email: person.email, stage, updated_by: admin, updated_at: new Date().toISOString() }, { onConflict: "email" });
  if (error) {
    console.error("Volunteer could not be decided", error.message);
    return { ok: false, message: "That was not saved. Refresh and try again." };
  }
  const sent = await sendDecision(person, decision);
  revalidatePath("/admin/volunteers");
  const done = decision === "welcome" ? "Approved" : "Declined";
  if (!sent.ok) return { ok: false, message: `${done}, but the email failed. ${sent.error}` };
  if (sent.alreadySent) return { ok: true, message: `${done}. They already had this email, so it was not sent again.` };
  return { ok: true, message: decision === "welcome" ? "Approved. Welcome email sent, with the agreement to sign." : "Declined. A polite email was sent." };
}

/** Records who saw the ID or checked the references, and when. */
export async function setVolunteerCheck(email: string, check: CheckName, done: boolean): Promise<Result> {
  const admin = await requireSuperAdmin();
  if (!Object.hasOwn(CHECKS, check)) return { ok: false, message: "This check does not exist." };
  const db = createServiceClient();
  const { data } = await db.from("volunteer_records").select("checks").eq("email", email).eq("stage", "active").maybeSingle();
  if (!data) return { ok: false, message: "Checks can be recorded once someone is approved." };
  const checks = { ...((data.checks as object | null) ?? {}) } as Record<string, { by: string; at: string }>;
  if (done) checks[check] = { by: admin, at: new Date().toISOString() };
  else delete checks[check];
  const { error } = await db.from("volunteer_records").update({ checks, updated_by: admin, updated_at: new Date().toISOString() }).eq("email", email);
  revalidatePath("/admin/volunteers");
  return error ? { ok: false, message: "The check could not be saved." } : { ok: true, message: `${CHECKS[check]}: ${done ? "recorded" : "removed"}.` };
}
