import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const AI_MODEL = "claude-haiku-5-5";

let client: Anthropic | null = null;

/** Null when no key is configured, so callers can fall back to a human path. */
export function getAnthropic(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 2 });
  return client;
}
