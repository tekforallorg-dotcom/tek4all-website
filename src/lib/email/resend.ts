import "server-only";

interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  reply_to?: string;
  idempotencyKey: string;
}

export async function sendEmail({ idempotencyKey, ...email }: Email): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Email is not configured. Add RESEND_API_KEY." };
  try {
    const res = await fetch(`${process.env.RESEND_BASE_URL ?? "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? "Tek4All <impact@tekforall.org>",
        reply_to: "impact@tekforall.org",
        ...email,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, error: `Email was not sent (${res.status}). ${body?.message ?? ""}`.trim().slice(0, 300) };
  } catch {
    return { ok: false, error: "Email was not sent. The email service did not respond." };
  }
}
