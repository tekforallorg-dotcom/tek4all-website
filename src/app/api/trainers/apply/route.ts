import { after, NextResponse } from "next/server";
import { clientIp, sameOrigin, withinLimits } from "@/lib/rateLimit";
import { createServiceClient } from "@/lib/supabase/service";
import { sendReceived } from "@/lib/trainers/notices";
import { reviewApplication } from "@/lib/trainers/review";
import { reapplyFrom } from "@/lib/trainers/rules";
import { detectCvKind, MAX_CV_BYTES, validateApplication } from "@/lib/trainers/schema";

export const maxDuration = 300;

const HOUR = 3600;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const fail = (status: number, error: string, errors?: object) => NextResponse.json({ error, errors }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "This request is not allowed.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_CV_BYTES + 100_000) {
    return fail(413, "File exceeds 4 MB.", { cv: "File exceeds 4 MB." });
  }

  const ip = clientIp(request.headers);
  const allowed = await withinLimits([
    { name: "apply-hour", id: ip, max: 6, windowSeconds: HOUR },
    { name: "apply-day", id: ip, max: 15, windowSeconds: 24 * HOUR },
    { name: "apply-all", max: 200, windowSeconds: 24 * HOUR },
  ]);
  if (!allowed) return fail(429, "We cannot take this application right now. Please try again later, or email impact@tekforall.org.");

  let form: FormData;
  let payload: unknown;
  try {
    form = await request.formData();
    payload = JSON.parse(String(form.get("payload") ?? ""));
  } catch {
    return fail(400, "The application could not be read. Please try again.");
  }

  // Hidden from people; only automated form fillers complete it.
  if (form.get("website")) return NextResponse.json({ ok: true });

  const id = String(form.get("submission_id") ?? "");
  if (!UUID_RE.test(id)) return fail(400, "The application could not be read. Please try again.");

  const { data, errors } = validateApplication(payload);
  const cv = form.get("cv");
  const file = cv instanceof File ? cv : null;
  const bytes = file && file.size <= MAX_CV_BYTES ? new Uint8Array(await file.arrayBuffer()) : null;
  const kind = bytes && detectCvKind(bytes);
  if (file && file.size > MAX_CV_BYTES) errors.cv = "File exceeds 4 MB.";
  else if (!kind) errors.cv = "Choose a PDF or DOCX.";
  if (!data || !file || !bytes || !kind || errors.cv) return fail(422, "Please check the highlighted answers.", errors);

  try {
    const db = createServiceClient();
    const existing = await db
      .from("trainer_applications")
      .select("id, status, decided_at")
      .eq("email", data.email)
      .order("created_at", { ascending: false });
    if (existing.error) throw existing.error;
    if (existing.data.some((a) => a.id === id)) return NextResponse.json({ ok: true, reference: id.slice(0, 8).toUpperCase() });
    if (existing.data.some((a) => a.status !== "declined")) {
      return fail(409, "We already have an application from this email. To update it, write to impact@tekforall.org.", {
        email: "We already have an application from this email.",
      });
    }
    const declinedAt = existing.data.map((a) => a.decided_at).filter(Boolean).sort().at(-1);
    const from = declinedAt && reapplyFrom(declinedAt);
    if (from && from > new Date()) {
      const day = from.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
      return fail(409, `You can apply again from ${day}. If something important has changed, write to impact@tekforall.org.`, {
        email: `You can apply again from ${day}.`,
      });
    }

    const path = `${id}/cv.${kind}`;
    const upload = await db.storage.from("trainer-cvs").upload(path, bytes, { contentType: MIME[kind], upsert: true });
    if (upload.error) throw upload.error;

    const { error } = await db.from("trainer_applications").insert({
      id,
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      city: data.city,
      state: data.state,
      delivery: data.delivery,
      can_travel: data.can_travel,
      skills: data.skills,
      other_skills: data.skills.includes("Other") ? data.other_skills : null,
      years_experience: data.years_experience,
      audiences: data.audiences,
      teaching_example: data.teaching_example,
      linkedin_url: data.linkedin_url || null,
      portfolio_url: data.portfolio_url || null,
      cv_path: path,
      cv_name: file.name.replace(/[^\w.\- ()]/g, "_").slice(-120),
      cv_kind: kind,
      slots: data.slots,
      hours_per_week: data.hours_per_week,
      employed: data.employed,
      time_off: data.employed ? data.time_off : null,
      notice: data.notice,
      start_date: data.start_date,
      ai_consent: data.ai_consent,
    });
    if (error) {
      await db.storage.from("trainer-cvs").remove([path]);
      throw error;
    }
  } catch (err) {
    const e = err as { code?: string; message?: string };
    console.error("[trainers] save failed", { code: e.code, message: e.message });
    return fail(500, "Submission failed. Your entries are still here. Try again.");
  }

  // Separate, so a slow email never holds up the review and a failed review never stops the email.
  after(() => sendReceived(id));
  after(() => reviewApplication(id));
  return NextResponse.json({ ok: true, reference: id.slice(0, 8).toUpperCase() });
}
