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
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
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
