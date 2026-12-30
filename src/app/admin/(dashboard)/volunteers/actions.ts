"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/supabase/requireSuperAdmin";
import { createServiceClient } from "@/lib/supabase/service";
import { STAGES, type Stage } from "@/lib/volunteers";

/** Saves where a volunteer has got to, or a private note. Nothing is emailed. */
export async function saveVolunteer(email: string, change: { stage?: Stage; note?: string }): Promise<{ ok: boolean; message: string }> {
  const admin = await requireSuperAdmin();
  const row: Record<string, string> = { email: String(email).trim().toLowerCase(), updated_by: admin, updated_at: new Date().toISOString() };
  if (change.stage !== undefined) {
    if (!Object.hasOwn(STAGES, change.stage)) return { ok: false, message: "That stage does not exist." };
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
