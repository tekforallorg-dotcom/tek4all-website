import { NextResponse } from "next/server";
import { clientIp, sameOrigin, withinLimits } from "@/lib/rateLimit";
import { signAgreement } from "@/lib/volunteerApproval";
import { TOKEN_RE } from "@/lib/volunteers";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "This request is not allowed.");
  if (!(await withinLimits([{ name: "sign-hour", id: clientIp(request.headers), max: 20, windowSeconds: 3600 }]))) {
    return fail(429, "Please try again later, or email impact@tekforall.org.");
  }
  const body = (await request.json().catch(() => null)) as { token?: unknown; name?: unknown; agree?: unknown; adult?: unknown } | null;
  const token = String(body?.token ?? "").toLowerCase();
  const name = String(body?.name ?? "").replace(/\s+/g, " ").trim();
  if (!TOKEN_RE.test(token)) return fail(400, "This link is not complete. Open it again from your welcome email.");
  if (name.length < 2 || name.length > 100 || body?.agree !== true || body?.adult !== true) return fail(422, "Please check your answers.");

  const result = await signAgreement(token, name);
  if (result === "invalid") return fail(404, "This link no longer works. Email impact@tekforall.org and we will help.");
  if (result === "failed") return fail(500, "That was not saved. Your answers are still here. Try again.");
  return NextResponse.json({ ok: true, already: result === "already" });
}
