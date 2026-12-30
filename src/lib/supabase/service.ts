import "server-only";
import { createClient } from "@supabase/supabase-js";

/*
 * Service-role Supabase client. SERVER ONLY. Bypasses RLS.
 * Never import into a client component; "server-only" enforces this at build time.
 * Used solely to call vetted SECURITY DEFINER RPCs (e.g. submit_quest_assessment).
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase service env not configured (URL or SERVICE_ROLE_KEY missing)");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
