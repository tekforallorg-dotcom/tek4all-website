import "server-only";
import { createHmac } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";

export interface Limit {
  name: string;
  /** Omit for a site-wide limit. */
  id?: string;
  max: number;
  windowSeconds: number;
}

export function clientIp(headers: Headers): string {
  return networkOf(headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown");
}

/**
 * One IPv6 connection owns a whole /64 block and can use a new address for every
 * request, so the block is counted rather than the address.
 */
export function networkOf(ip: string): string {
  const v4 = ip.match(/(\d+\.){3}\d+$/);
  if (v4 || !ip.includes(":")) return v4?.[0] ?? ip;
  const [head, tail = ""] = ip.toLowerCase().split("%")[0].split("::");
  const left = head.split(":").filter(Boolean);
  const right = tail.split(":").filter(Boolean);
  const full = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return full.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
}

const VISITOR_COOKIE = "t4a_visitor";

/**
 * A random, anonymous browser id. It lets one classroom or office share a connection
 * without using up each other's allowance. Clearing it only brings the visitor back
 * under the connection limit, which always applies.
 */
export function visitor(request: Request): { id?: string; setCookie?: string } {
  const id = request.headers.get("cookie")?.match(/(?:^|;\s*)t4a_visitor=([0-9a-f-]{36})(?:;|$)/)?.[1];
  if (id) return { id };
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return { setCookie: `${VISITOR_COOKIE}=${crypto.randomUUID()}; Path=/api; Max-Age=86400; HttpOnly; SameSite=Strict${secure}` };
}

/** Identifiers are keyed-hashed, so no IP address is ever written to the database. */
function hashId(id: string) {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(id).digest("hex").slice(0, 32);
}

/** Fails closed: if the counter cannot be read, the request is refused. */
export async function withinLimits(limits: Limit[]): Promise<boolean> {
  try {
    const supabase = createServiceClient();
    for (const l of limits) {
      const { data, error } = await supabase.rpc("take_rate_limit", {
        p_key: `${l.name}:${l.id ? hashId(l.id) : "all"}`,
        p_limit: l.max,
        p_window_seconds: l.windowSeconds,
      });
      if (error) throw new Error(error.message);
      if (data !== true) return false;
    }
    return true;
  } catch (err) {
    console.error("[rate-limit] unavailable, refusing", String(err));
    return false;
  }
}

/** Blocks other sites' pages from spending this site's quota through a visitor's browser. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
