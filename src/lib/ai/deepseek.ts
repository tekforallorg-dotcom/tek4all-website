import "server-only";

export const WORKER_MODEL = "deepseek-flash";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export interface WebSource { url: string; title: string }

/** `retry` is false when another attempt cannot help, such as a bad key or an empty balance. */
export class DeepSeekError extends Error {
  constructor(message: string, readonly retry: boolean, readonly blocked = false) {
    super(message);
  }
}

// The Vercel variable was created as "Deepseek_API_Key" and names are case sensitive, so both work.
export const deepseekKey = () => process.env.DEEPSEEK_API_KEY || process.env.Deepseek_API_Key;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function deepseekFetch(path: string, init: { body?: object; signal: AbortSignal }): Promise<Response> {
  const key = deepseekKey();
  if (!key) throw new DeepSeekError("no key", false);
  let res: Response;
  try {
    res = await fetch(`${process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com"}${path}`, {
      method: init.body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: init.body && JSON.stringify(init.body),
      signal: init.signal,
      cache: "no-store",
    });
  } catch {
    throw new DeepSeekError("no response", true);
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const blocked = res.status === 400 && detail.includes("Content Exists Risk");
    throw new DeepSeekError(blocked ? "content blocked" : `HTTP ${res.status}`, res.status === 408 || res.status === 429 || res.status >= 500, blocked);
  }
  return res;
}

async function withTries<T>(tries: number, signal: AbortSignal, run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (err) {
      if (!(err instanceof DeepSeekError) || !err.retry || attempt >= tries || signal.aborted) throw err;
      await pause(400 * 3 ** (attempt - 1));
    }
  }
}

interface Completion {
  error?: { message?: string };
  choices?: {
    finish_reason: string;
    message: {
      content: string | null;
      annotations?: { url_citation?: { url: string; title?: string } }[];
      server_tool_calls?: { calls?: { sources?: { url?: string; title?: string }[] }[] }[];
    };
  }[];
}

async function complete(body: object, signal: AbortSignal) {
  const res = await deepseekFetch("/chat/completions", { body: { model: WORKER_MODEL, ...body }, signal });
  const data = (await res.json().catch(() => null)) as Completion | null;
  // Errors after generation starts arrive with status 200.
  const choice = data?.error ? undefined : data?.choices?.[0];
  if (choice?.finish_reason === "content_filter") throw new DeepSeekError("content blocked", false, true);
  if (choice?.finish_reason !== "stop" || !choice.message.content?.trim()) {
    throw new DeepSeekError(`no usable answer (${choice?.finish_reason ?? "error"})`, true);
  }
  return choice.message;
}

/** Asks for JSON and checks it. Blank or malformed output counts as a failed try. */
export function deepseekJson<T>(messages: ChatMessage[], check: (value: unknown) => T | null, signal: AbortSignal): Promise<T> {
  return withTries(3, signal, async () => {
    const message = await complete(
      { messages, response_format: { type: "json_object" }, reasoning_effort: "low", max_tokens: 12_000 },
      signal,
    );
    let value: T | null = null;
    try {
      value = check(JSON.parse(message.content!));
    } catch {}
    if (!value) throw new DeepSeekError("unexpected format", true);
    return value;
  });
}

/** Searches the web and returns plain notes with the pages behind them. */
export function deepseekSearch(messages: ChatMessage[], signal: AbortSignal): Promise<{ notes: string; sources: WebSource[] }> {
  return withTries(2, signal, async () => {
    const message = await complete(
      { messages, tools: [{ type: "deepseek_web_search" }], thinking: { type: "disabled" }, max_tokens: 2000 },
      signal,
    );
    const calls = message.server_tool_calls?.flatMap((step) => step.calls ?? []) ?? [];
    if (!calls.length) throw new DeepSeekError("did not search", true);
    const cited = message.annotations?.flatMap((a) => (a.url_citation ? [a.url_citation] : [])) ?? [];
    const found = cited.length ? cited : calls.flatMap((c) => c.sources ?? []);
    const sources = new Map(found.flatMap((s) => (s.url ? [[s.url, s.title || s.url] as const] : [])));
    return { notes: message.content!.trim(), sources: [...sources].map(([url, title]) => ({ url, title })) };
  });
}

const CHAT_TRIES = 3;
const FIRST_WORDS_MS = 5000;
const QUIET_MS = 8000;
/** No new try starts after this, so a visitor is never left waiting through three slow ones. */
const TRYING_MS = 9000;
const REST_MS = 60_000;
let restUntil = 0;

/**
 * Streams a chat answer. It tries again until the first words arrive; after that the
 * visitor has seen part of the answer, so a failure is passed on instead. When every
 * try fails, DeepSeek is skipped for a minute so later visitors do not wait for it.
 */
export async function* deepseekStream(messages: ChatMessage[], signal: AbortSignal): AsyncGenerator<string> {
  if (Date.now() < restUntil) throw new DeepSeekError("resting after repeated failures", false);
  let started = false;
  const giveUpAt = Date.now() + TRYING_MS;
  for (let attempt = 1; ; attempt++) {
    try {
      for await (const text of streamOnce(messages, signal)) {
        started = true;
        yield text;
      }
      return;
    } catch (err) {
      if (started || signal.aborted || (err instanceof DeepSeekError && err.blocked)) throw err;
      const retry = err instanceof DeepSeekError && err.retry;
      console.warn("[deepseek] chat try failed", { attempt, reason: err instanceof Error ? err.message : "unknown" });
      if (!retry || attempt >= CHAT_TRIES || Date.now() > giveUpAt) {
        restUntil = Date.now() + REST_MS;
        throw err;
      }
      await pause(300 * attempt);
    }
  }
}

async function* streamOnce(messages: ChatMessage[], signal: AbortSignal): AsyncGenerator<string> {
  // Restarted by every piece of text, so a stream that goes quiet also ends.
  const quiet = new AbortController();
  let timer = setTimeout(() => quiet.abort(), FIRST_WORDS_MS);
  try {
    const res = await deepseekFetch("/chat/completions", {
      body: { model: WORKER_MODEL, messages, stream: true, thinking: { type: "disabled" }, temperature: 0.3, max_tokens: 500 },
      signal: AbortSignal.any([signal, quiet.signal]),
    });
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let any = false;
    for (;;) {
      const { done, value } = await reader.read().catch(() => {
        throw new DeepSeekError("stream stopped", true);
      });
      if (done) throw new DeepSeekError("stream ended early", true);
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        let choice: { delta?: { content?: string | null }; finish_reason?: string | null } | undefined;
        try {
          choice = JSON.parse(data).choices?.[0];
        } catch {
          throw new DeepSeekError("unreadable stream", true);
        }
        const text = choice?.delta?.content;
        if (text) {
          any = true;
          clearTimeout(timer);
          timer = setTimeout(() => quiet.abort(), QUIET_MS);
          yield text;
        }
        const end = choice?.finish_reason;
        if (end === "content_filter") throw new DeepSeekError("content blocked", false, true);
        if (end === "stop" || end === "length") {
          if (!any) throw new DeepSeekError("blank answer", true);
          return;
        }
        if (end) throw new DeepSeekError(`stopped: ${end}`, true);
      }
    }
  } finally {
    clearTimeout(timer);
    quiet.abort();
  }
}
