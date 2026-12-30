import "server-only";
import { noticeEmail } from "@/lib/email/notice";
import { sendEmail } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/service";
import { AGREEMENT_VERSION, signingPath, toVolunteers, type Volunteer, type VolunteerRecord } from "@/lib/volunteers";

const SITE = "https://tekforall.org";
const TEAM = "impact@tekforall.org";
const firstName = (name: string) => name.trim().split(/\s+/)[0].slice(0, 40);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

/** Everyone who signed up, with what the team has recorded about them. Null when either cannot be read. */
export async function loadVolunteers(): Promise<Volunteer[] | null> {
  const db = createServiceClient();
  const [signups, records] = await Promise.all([
    db.from("form_submissions").select("data, created_at").eq("form_type", "volunteer").order("created_at", { ascending: false }).limit(1000),
    db.from("volunteer_records").select("*").limit(1000),
  ]);
  if (signups.error || records.error) {
    console.error("Volunteers failed to load", signups.error ?? records.error);
    return null;
  }
  return toVolunteers(signups.data, records.data as VolunteerRecord[]);
}

export function welcomeEmail(name: string, token: string) {
  const first = firstName(name);
  return noticeEmail({
    subject: `${first}, welcome to the Tek4All volunteers`,
    preview: "Read and sign your Volunteer Agreement to get started.",
    heading: `Welcome, ${first}.`,
    body: [
      "We have read your application, and we would love to have you as a Tek4All volunteer. Thank you for offering your time.",
      "Before you start, please read and sign our Volunteer Agreement. It takes about five minutes.",
    ],
    button: { label: "Read and sign", url: `${SITE}${signingPath(token)}` },
    list: {
      title: "What happens next",
      items: [
        "You read and sign the agreement, using the button in this email.",
        "We contact you to agree your role, your hours and the person you go to for help.",
        "You join a short orientation, and then you begin.",
      ],
    },
    closing: [
      "If your role involves children, we also check your ID and two references first.",
      "The link is yours alone, so please do not forward it. If you are under 18, or have a question, reply to this email before you sign.",
    ],
    footer: "You received this because you offered to volunteer at tekforall.org. To withdraw or have your details deleted, reply and tell us.",
  });
}

export function declineEmail(name: string) {
  return noticeEmail({
    subject: "Your Tek4All volunteer application",
    preview: "Thank you for offering to help.",
    heading: "Thank you for offering to help.",
    body: [
      `Hello ${firstName(name)},`,
      "A member of our team has read your volunteer application. We do not have a role that fits at the moment, so we are not taking it further this time.",
      "You are welcome to apply again at tekforall.org/work-with-us if your skills or availability change.",
    ],
    closing: ["If you think we missed something, reply to this email and tell us."],
    footer: "You received this because you offered to volunteer at tekforall.org. To have your details deleted, reply and tell us.",
  });
}

export function signedEmail(signedName: string, signedAt: string) {
  return noticeEmail({
    subject: "You signed the Tek4All Volunteer Agreement",
    preview: "Keep this email as your record.",
    heading: "Thank you. Your agreement is signed.",
    body: ["Keep this email as your record. We will contact you to agree your role and your start."],
    rows: [["Signed by", signedName], ["Date", day(signedAt)]],
    list: { title: "What you agreed to follow", items: [`Volunteer Agreement: ${SITE}/volunteer-agreement`, `Safeguarding Policy: ${SITE}/safeguarding`, `Code of Conduct: ${SITE}/code-of-conduct`] },
    closing: ["If you did not sign this, reply to this email straight away."],
    footer: "You received this because the Volunteer Agreement was signed with your private link.",
  });
}

/** Sends the welcome or decline email once per person and records the outcome. */
export async function sendDecision(person: Pick<Volunteer, "email" | "name">, decision: "welcome" | "decline"): Promise<{ ok: boolean; alreadySent?: boolean; error?: string }> {
  const db = createServiceClient();
  const { data } = await db.from("volunteer_records").select("*").eq("email", person.email).maybeSingle();
  const record = data as VolunteerRecord | null;
  if (!record || record.stage !== (decision === "welcome" ? "active" : "closed")) return { ok: false, error: "This volunteer has moved since. Refresh and try again." };
  const column = decision === "welcome" ? "welcomed_at" : "declined_at";
  if (record[column]) return { ok: true, alreadySent: true };
  const result = await sendEmail({
    to: person.email,
    ...(decision === "welcome" ? welcomeEmail(person.name, record.sign_token) : declineEmail(person.name)),
    idempotencyKey: `volunteer-${decision}-${record.sign_token}`,
  });
  const { error } = await db
    .from("volunteer_records")
    .update(result.ok ? { [column]: new Date().toISOString(), email_error: null } : { email_error: result.error })
    .eq("email", person.email);
  if (error) console.error("[volunteers] email outcome not recorded", error.message);
  return result;
}

/** Records a signature made with someone's private link. Signing twice keeps the first one. */
export async function signAgreement(token: string, name: string): Promise<"signed" | "already" | "invalid" | "failed"> {
  const db = createServiceClient();
  const at = new Date().toISOString();
  const { data, error } = await db
    .from("volunteer_records")
    .update({ signed_name: name, signed_at: at, signed_version: AGREEMENT_VERSION })
    .eq("sign_token", token)
    .eq("stage", "active")
    .is("signed_at", null)
    .select("email")
    .maybeSingle();
  if (error) {
    console.error("[volunteers] agreement not saved", error.message);
    return "failed";
  }
  if (!data) {
    const { data: known } = await db.from("volunteer_records").select("signed_at").eq("sign_token", token).eq("stage", "active").maybeSingle();
    return known?.signed_at ? "already" : "invalid";
  }
  const team = noticeEmail({
    subject: `${name} signed the Volunteer Agreement`,
    preview: "They are ready for a role.",
    heading: "Volunteer Agreement signed",
    body: [`${name} has signed. Next, agree their role, their hours and who supports them.`],
    rows: [["Email", data.email], ["Date", day(at)]],
    button: { label: "Open volunteers", url: `${SITE}/admin/volunteers` },
    footer: "Sent to the team by the Tek4All website.",
  });
  const sent = await Promise.all([
    sendEmail({ to: data.email, ...signedEmail(name, at), idempotencyKey: `volunteer-signed-${token}` }),
    sendEmail({ to: TEAM, ...team, reply_to: data.email, idempotencyKey: `volunteer-signed-team-${token}` }),
  ]);
  for (const r of sent) if (!r.ok) console.warn("[volunteers] signing email not sent", r.error);
  return "signed";
}
