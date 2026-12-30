import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { programmesFor, trainerAcceptedEmail, type SuggestedProgramme } from "@/lib/email/trainerAccepted";
import type { TrainerApplication } from "@/lib/trainers/schema";

/** Sends the welcome email once per accepted trainer and records the outcome. */
export async function sendAcceptanceEmail(id: string): Promise<{ ok: boolean; alreadySent?: boolean; error?: string }> {
  const db = createServiceClient();
  const { data } = await db.from("trainer_applications").select("*").eq("id", id).maybeSingle();
  const app = data as TrainerApplication | null;
  if (!app || app.status !== "accepted") return { ok: false, error: "This trainer is not in the pool." };
  if (app.email_sent_at) return { ok: true, alreadySent: true };

  const wanted = programmesFor(app.audiences);
  const { data: live } = wanted.length
    ? await db.from("programmes").select("slug, title, short_description").eq("is_published", true).in("slug", wanted)
    : { data: [] };
  const programmes = wanted.flatMap((slug) => (live as SuggestedProgramme[] | null)?.find((p) => p.slug === slug) ?? []);

  let result: Awaited<ReturnType<typeof sendEmail>>;
  try {
    result = await sendEmail({
      to: app.email,
      ...trainerAcceptedEmail(app, programmes),
      idempotencyKey: `trainer-accepted-${app.id}`,
    });
  } catch (err) {
    // Recorded like any other failure, so the dashboard shows it and offers another try.
    console.error("[trainers] welcome email could not be written", { id, reason: err instanceof Error ? err.message : "unknown" });
    result = { ok: false, error: "The welcome email could not be written." };
  }
  await db
    .from("trainer_applications")
    .update(result.ok ? { email_sent_at: new Date().toISOString(), email_error: null } : { email_error: result.error })
    .eq("id", id);
  return result;
}
