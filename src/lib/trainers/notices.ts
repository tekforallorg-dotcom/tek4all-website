import "server-only";
import { noticeEmail } from "@/lib/email/notice";
import { sendEmail } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/service";
import { LANES, laneOf, reapplyFrom, reasonsFor } from "@/lib/trainers/rules";
import { DELIVERY, type TrainerApplication } from "@/lib/trainers/schema";

const TEAM = "impact@tekforall.org";
const DASHBOARD = "https://tekforall.org/admin/trainers";

const firstName = (t: TrainerApplication) => t.full_name.trim().split(/\s+/)[0];
const reference = (t: TrainerApplication) => t.id.slice(0, 8).toUpperCase();
const skills = (t: TrainerApplication) => [...t.skills.filter((s) => s !== "Other"), t.other_skills].filter(Boolean).join(", ");
const place = (t: TrainerApplication) => (t.city.toLowerCase() === t.state.toLowerCase() ? t.city : `${t.city}, ${t.state}`);

export function receivedEmail(t: TrainerApplication) {
  return noticeEmail({
    subject: `${firstName(t)}, we have your trainer pool application`,
    preview: "What happens next and how to reach us.",
    heading: "We have your application.",
    body: [
      `Hello ${firstName(t)},`,
      "Thank you for applying to the Tek4All trainer pool. Your answers and CV arrived safely, and we are reviewing them now.",
      "Strong matches often hear from us the same day. If our review is not sure, a member of the team reads your application and decides. We email you either way.",
    ],
    rows: [["Reference", reference(t)], ["You can teach", skills(t)], ["Based in", place(t)]],
    closing: ["To correct something, or to ask for a person to look at your application, reply to this email."],
    footer: "You received this because someone applied at tekforall.org with this address. If it was not you, reply and we will delete it.",
  });
}

export function newApplicationEmail(t: TrainerApplication) {
  return noticeEmail({
    subject: `New trainer application: ${t.full_name}`,
    preview: `${skills(t)}. ${place(t)}.`,
    heading: "New trainer application",
    body: [`${t.full_name} has applied to the trainer pool. The review has started, and you will get another email only if it needs your decision.`],
    rows: [["Can teach", skills(t)], ["Based in", place(t)], ["Delivery", `${DELIVERY[t.delivery]}${t.can_travel ? ", will travel" : ""}`], ["Reference", reference(t)]],
    button: { label: "Open the trainer pool", url: DASHBOARD },
    footer: "Sent to the team by the Tek4All website.",
  });
}

export function decisionNeededEmail(t: TrainerApplication) {
  const lane = LANES[laneOf(t)];
  return noticeEmail({
    subject: `Your decision is needed: ${t.full_name}`,
    preview: `${lane.label}. ${t.ai_score === null ? "Not scored." : `Score ${t.ai_score}, confidence ${t.ai_confidence}%.`}`,
    heading: `${t.full_name} needs your decision`,
    body: [t.ai_summary ?? "The AI review could not finish, so this one is waiting for you. It tries again by itself when you open the dashboard."],
    rows: [
      ["Suggested", lane.label],
      ...(t.ai_score === null ? [] : ([["Score", `${t.ai_score} out of 100`], ["Confidence", `${t.ai_confidence}%`]] as [string, string][])),
      ["Can teach", skills(t)],
      ["Based in", place(t)],
    ],
    list: { title: "Why it was not admitted automatically", items: reasonsFor(t) },
    button: { label: "See the full report", url: DASHBOARD },
    footer: "Sent to the team by the Tek4All website.",
  });
}

export function declinedEmail(t: TrainerApplication) {
  const from = reapplyFrom(t.decided_at ?? new Date().toISOString()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
  return noticeEmail({
    subject: "Your Tek4All trainer pool application",
    preview: "Our decision, and when you can apply again.",
    heading: "Thank you for applying.",
    body: [
      `Hello ${firstName(t)},`,
      "A member of our team has read your application to the trainer pool. We are not able to offer you a place this time.",
      `You are welcome to apply again from ${from}. It helps to show recent work in your field, with the names of clients, employers or projects, and dates.`,
    ],
    closing: ["If you think we missed something, reply to this email and tell us. You can also volunteer with us at tekforall.org/work-with-us."],
    footer: `Reference ${reference(t)}. To have your details deleted, reply and tell us.`,
  });
}

/** Tells the applicant and the team that an application arrived. */
export async function sendReceived(id: string): Promise<void> {
  const { data } = await createServiceClient().from("trainer_applications").select("*").eq("id", id).maybeSingle();
  if (!data) return;
  const app = data as TrainerApplication;
  const sent = await Promise.all([
    sendEmail({ to: app.email, ...receivedEmail(app), idempotencyKey: `trainer-received-${id}` }),
    sendEmail({ to: TEAM, ...newApplicationEmail(app), reply_to: app.email, idempotencyKey: `trainer-new-${id}` }),
  ]);
  for (const r of sent) if (!r.ok) console.warn("[trainers] arrival email not sent", { id, reason: r.error });
}

export async function sendDecisionNeeded(app: TrainerApplication): Promise<void> {
  const r = await sendEmail({ to: TEAM, ...decisionNeededEmail(app), reply_to: app.email, idempotencyKey: `trainer-decision-${app.id}` });
  if (!r.ok) console.warn("[trainers] decision email not sent", { id: app.id, reason: r.error });
}

/** Sent once, and only after a person declines an application. */
export async function sendDeclined(id: string): Promise<{ ok: boolean; error?: string }> {
  const db = createServiceClient();
  const { data } = await db.from("trainer_applications").select("*").eq("id", id).maybeSingle();
  const app = data as TrainerApplication | null;
  if (!app || app.status !== "declined") return { ok: false, error: "This application is not declined." };
  if (app.decline_email_sent_at) return { ok: true };
  const r = await sendEmail({ to: app.email, ...declinedEmail(app), idempotencyKey: `trainer-declined-${id}` });
  if (r.ok) await db.from("trainer_applications").update({ decline_email_sent_at: new Date().toISOString() }).eq("id", id);
  return r;
}
