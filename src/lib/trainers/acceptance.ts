import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { trainerAcceptedEmail } from "@/lib/email/trainerAccepted";
import type { TrainerApplication } from "@/lib/trainers/schema";

/** Sends the welcome email once per accepted trainer and records the outcome. */
export async function sendAcceptanceEmail(id: string): Promise<{ ok: boolean; alreadySent?: boolean; error?: string }> {
  const db = createServiceClient();
  const { data } = await db.from("trainer_applications").select("*").eq("id", id).maybeSingle();
  const app = data as TrainerApplication | null;
  if (!app || app.status !== "accepted") return { ok: false, error: "This trainer is not in the pool." };
  if (app.email_sent_at) return { ok: true, alreadySent: true };

  const result = await sendEmail({
    to: app.email,
    ...trainerAcceptedEmail(app),
    idempotencyKey: `trainer-accepted-${app.id}`,
  });
  await db
    .from("trainer_applications")
    .update(result.ok ? { email_sent_at: new Date().toISOString(), email_error: null } : { email_error: result.error })
    .eq("id", id);
  return result;
}
