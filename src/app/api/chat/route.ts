import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { AI_MODEL, getAnthropic } from "@/lib/ai/client";
import { botSystemPrompt } from "@/lib/ai/siteKnowledge";
import { clientIp, sameOrigin, withinLimits } from "@/lib/rateLimit";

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

const reply = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply(403, "This request is not allowed.");

  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, "That message is too long.");
  let messages: Anthropic.MessageParam[];
  try {
    messages = bodySchema.parse(JSON.parse(raw)).messages;
  } catch {
    return reply(400, "Please send a shorter question.");
  }

  const client = getAnthropic();
  if (!client) return reply(503, "I am offline right now. Please email impact@tekforall.org.");

  const ip = clientIp(request.headers);
  const allowed = await withinLimits([
    { name: "chat-minute", id: ip, max: 6, windowSeconds: 60 },
    { name: "chat-hour", id: ip, max: 30, windowSeconds: 3600 },
    { name: "chat-day", id: ip, max: 60, windowSeconds: 86_400 },
    { name: "chat-all", max: 1000, windowSeconds: 86_400 },
  ]);
  if (!allowed) return reply(429, "That is a lot of questions in a short time. Please try again later, or email impact@tekforall.org.");

  const system = await botSystemPrompt();
  const encoder = new TextEncoder();
  const abort = new AbortController();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let sent = false;
      try {
        const stream = client.messages.stream(
          { model: AI_MODEL, max_tokens: 500, thinking: { type: "disabled" }, output_config: { effort: "low" }, system, messages },
          { signal: abort.signal },
        );
        stream.on("text", (text) => {
          sent = true;
          controller.enqueue(encoder.encode(text));
        });
        const final = await stream.finalMessage();
        if (!sent || final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode(`${sent ? "\n\n" : ""}I cannot help with that one. Is there something about Tek4All I can answer?`));
        }
      } catch (err) {
        if (!abort.signal.aborted) {
          console.error("[chat] failed", String(err));
          controller.enqueue(encoder.encode(`${sent ? "\n\n" : ""}Something went wrong on my side. Please try again, or email impact@tekforall.org.`));
        }
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
