import { NextResponse } from "next/server";
import { CASES, runCase } from "@/lib/trainers/benchmark";

export const maxDuration = 300;

/** For testing the engine on a preview, which sits behind the Vercel login. It does not exist on the live site. */
export async function GET(request: Request) {
  if (process.env.VERCEL_ENV !== "preview") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const id = new URL(request.url).searchParams.get("case");
  if (!id) return NextResponse.json({ cases: CASES.map((c) => c.id) });
  const result = await runCase(id);
  return result ? NextResponse.json(result) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
