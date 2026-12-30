import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL, getAnthropic } from "@/lib/ai/client";
import { deepseekFetch, deepseekKey, WORKER_MODEL } from "@/lib/ai/deepseek";
import { createServiceClient } from "@/lib/supabase/service";

export interface Connection {
  name: string;
  job: string;
  ok: boolean;
  detail: string;
}

const LIMIT_MS = 15_000;

async function deepseek(): Promise<string> {
  if (!deepseekKey()) throw new Error("No key. Add DEEPSEEK_API_KEY in Vercel, then redeploy.");
  const res = await deepseekFetch("/chat/completions", {
    body: { model: WORKER_MODEL, messages: [{ role: "user", content: "Reply with OK." }], thinking: { type: "disabled" }, max_tokens: 5 },
    signal: AbortSignal.timeout(LIMIT_MS),
  }).catch((err: Error) => {
    if (err.message === "HTTP 401") throw new Error("The key was refused.");
    if (err.message === "HTTP 402") throw new Error("The account has no balance. Top it up at platform.deepseek.com.");
    throw new Error(`No answer (${err.message}).`);
  });
  const body = await res.json();
  if (!body.choices?.length) throw new Error("It answered with an error.");
  return "Answered a test question.";
}

async function claude(): Promise<string> {
  const client = getAnthropic();
  if (!client) throw new Error("No key. Add ANTHROPIC_API_KEY in Vercel, then redeploy.");
  try {
    await client.messages.create(
      { model: AI_MODEL, max_tokens: 5, thinking: { type: "disabled" }, messages: [{ role: "user", content: "Reply with OK." }] },
      { timeout: LIMIT_MS, maxRetries: 0 },
    );
    return "Answered a test question.";
  } catch (err) {
    if (!(err instanceof Anthropic.APIError)) throw err;
    if (err.status === 401) throw new Error("The key was refused.");
    if (/credit balance/i.test(err.message)) throw new Error("The account has no credit. Add some in the Claude Console under Billing.");
    throw new Error(`No answer (${err.status ?? "no response"}).`);
  }
}

async function resend(): Promise<string> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("No key. Add RESEND_API_KEY in Vercel, then redeploy.");
  const res = await fetch(`${process.env.RESEND_BASE_URL ?? "https://api.resend.com"}/domains`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(LIMIT_MS),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as { name?: string; data?: { name: string; status: string }[] } | null;
  if (body?.name === "restricted_api_key") return "Key accepted. It can only send, so check in Resend that tekforall.org is verified.";
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? "The key was refused." : `No answer (HTTP ${res.status}).`);
  const domain = body?.data?.find((d) => d.name === "tekforall.org" || d.name.endsWith(".tekforall.org"));
  if (!domain) throw new Error("Key works, but tekforall.org has not been added in Resend, so emails will fail.");
  if (domain.status !== "verified") throw new Error(`Key works, but ${domain.name} is not verified yet (${domain.status}).`);
  if (domain.name !== "tekforall.org") throw new Error(`Only ${domain.name} is verified. Set RESEND_FROM to an address on it.`);
  return "Key works and tekforall.org is verified. No email was sent.";
}

async function database(): Promise<string> {
  const db = createServiceClient();
  const { error } = await db.from("trainer_applications").select("id", { count: "exact", head: true });
  if (error) throw new Error("The trainer pool table could not be read.");
  return "Trainer pool is readable.";
}

/** Asks each service one tiny question. Never returns a key or a raw provider error. */
export async function checkConnections(): Promise<Connection[]> {
  const run = async (name: string, job: string, check: () => Promise<string>): Promise<Connection> => {
    try {
      return { name, job, ok: true, detail: await check() };
    } catch (err) {
      const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      return { name, job, ok: false, detail: timedOut ? "No answer in time." : err instanceof Error ? err.message.slice(0, 200) : "Failed." };
    }
  };
  return Promise.all([
    run("DeepSeek", "Chatbot, profile search and first review", deepseek),
    run("Claude Haiku", "Final review and backup", claude),
    run("Resend", "Welcome emails", resend),
    run("Supabase", "Applications and rate limits", database),
  ]);
}
