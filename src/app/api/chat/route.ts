import { z } from "zod";
import { AI_MODEL, getAnthropic } from "@/lib/ai/client";
import { DeepSeekError, deepseekKey, deepseekStream, type ChatMessage } from "@/lib/ai/deepseek";
import { plainDashStream } from "@/lib/ai/punctuation";
import { ANSWER_END } from "@/lib/ai/chatProtocol";
import { botSystemPrompt } from "@/lib/ai/siteKnowledge";
import { clientIp, sameOrigin, visitor, withinLimits, type Limit } from "@/lib/rateLimit";

export const maxDuration = 60;

const MAX_BODY = 12_000;

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(9)
    .refine((m) => m[0].role === "user" && m[m.length - 1].role === "user")
    .refine((m) => m.every((x) => x.role === "assistant" || x.content.length <= 400)),
});

const REFUSAL = "I cannot help with that one. Is there something about Tek4All I can answer?";

type Question = z.infer<typeof bodySchema>["messages"][number];

const reply = (status: number, error: string) => Response.json({ error }, { status });

class Refused extends Error {}

async function* claudeStream(system: string, messages: Question[], signal: AbortSignal): AsyncGenerator<string> {
  const client = getAnthropic();
  if (!client) throw new Error("no fallback key");
  const stream = client.messages.stream(
    { model: AI_MODEL, max_tokens: 500, thinking: { type: "disabled" }, output_config: { effort: "low" }, system, messages },
    { signal: AbortSignal.any([signal, AbortSignal.timeout(28_000)]), maxRetries: 1 },
  );
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    if (event.type === "message_delta" && event.delta.stop_reason === "refusal") throw new Refused();
  }
}

/**
 * DeepSeek answers, and Claude Haiku steps in only after DeepSeek has failed every try.
 * Setting CHAT_PRIMARY to "claude" swaps the two.
 */
async function* answer(system: string, messages: Question[], signal: AbortSignal): AsyncGenerator<string> {
  const thread: ChatMessage[] = [{ role: "system", content: system }, ...messages];
  const services = [
    { name: "DeepSeek", ask: () => deepseekStream(thread, signal) },
    { name: "Claude", ask: () => claudeStream(system, messages, signal) },
  ];
  if (process.env.CHAT_PRIMARY === "claude") services.reverse();
  const [first, second] = services;

  let started = false;
  try {
    for await (const text of first.ask()) {
      started = true;
      yield text;
    }
    return;
  } catch (err) {
    if (err instanceof DeepSeekError && err.blocked) throw new Refused();
    if (err instanceof Refused || started || signal.aborted) throw err;
    console.warn(`[chat] ${first.name} unavailable, using ${second.name}`, { reason: err instanceof Error ? err.message.slice(0, 200) : "unknown" });
  }
  try {
    yield* second.ask();
  } catch (err) {
    if (err instanceof DeepSeekError && err.blocked) throw new Refused();
    throw err;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply(403, "This request is not allowed.");

  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, "That message is too long.");
  let messages: Question[];
  try {
    messages = bodySchema.parse(JSON.parse(raw)).messages;
  } catch {
    return reply(400, "Please send a shorter question.");
  }

  if (!deepseekKey() && !getAnthropic()) return reply(503, "I am offline right now. Please email impact@tekforall.org.");

  // There is no login, so limits stack: the browser, then its connection, then the whole site.
  const ip = clientIp(request.headers);
  const { id: browser, setCookie } = visitor(request);
  const perBrowser: Limit[] = browser
    ? [
        { name: "chat-minute", id: browser, max: 6, windowSeconds: 60 },
        { name: "chat-hour", id: browser, max: 30, windowSeconds: 3600 },
        { name: "chat-day", id: browser, max: 60, windowSeconds: 86_400 },
      ]
    : [];
  const allowed = await withinLimits([
    ...perBrowser,
    { name: "chat-ip-minute", id: ip, max: 20, windowSeconds: 60 },
    { name: "chat-ip-hour", id: ip, max: 100, windowSeconds: 3600 },
    { name: "chat-ip-day", id: ip, max: 200, windowSeconds: 86_400 },
    { name: "chat-all", max: 1000, windowSeconds: 86_400 },
  ]);
  if (!allowed) return reply(429, "That is a lot of questions in a short time. Please try again later, or email impact@tekforall.org.");

  const headers = new Headers({ "Cache-Control": "no-store" });
  if (setCookie) headers.set("Set-Cookie", setCookie);

  const system = await botSystemPrompt();
  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort());
  const words = plainDashStream(answer(system, messages, abort.signal));
  const report = (err: unknown) => {
    if (!abort.signal.aborted) console.error("[chat] failed", { reason: err instanceof Error ? err.message.slice(0, 200) : "unknown" });
  };

  // Nothing is sent until there are words to send, so a total failure is a proper error the visitor can retry.
  let opening: string;
  try {
    const { value, done } = await words.next();
    opening = done ? REFUSAL : value;
  } catch (err) {
    if (!(err instanceof Refused)) {
      report(err);
      return Response.json({ error: "I could not answer just now. Please try again, or email impact@tekforall.org." }, { status: 502, headers });
    }
    opening = REFUSAL;
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(text));
      };
      send(opening);
      try {
        for await (const text of words) send(text);
        send(ANSWER_END);
      } catch (err) {
        // Without the end mark the page knows the answer was cut short.
        if (err instanceof Refused) send(`\n\n${REFUSAL}${ANSWER_END}`);
        else report(err);
      }
      if (!abort.signal.aborted) controller.close();
    },
    cancel() {
      abort.abort();
    },
  });
  headers.set("Content-Type", "text/plain; charset=utf-8");
  return new Response(body, { headers });
}
