"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { checkConnections, type Connection } from "@/lib/connections";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { sendAcceptanceEmail } from "@/lib/trainers/acceptance";
import { reviewApplication } from "@/lib/trainers/review";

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

export async function declineTrainer(id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const now = new Date().toISOString();
  const { data, error } = await createServiceClient()
    .from("trainer_applications")
    .update({ status: "declined", decided_by: admin, decided_at: now, updated_at: now })
    .eq("id", id)
    .in("status", ["received", "needs_review", "accepted"])
    .select("id")
    .maybeSingle();
  revalidatePath("/admin/trainers");
  return error || !data
    ? { ok: false, message: "This application could not be changed. Refresh and try again." }
    : { ok: true, message: "Moved out of the pool. No email was sent." };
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
