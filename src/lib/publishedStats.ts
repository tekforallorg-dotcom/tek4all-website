import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * The homepage results, by label. Other pages read their figures here so the site never
 * shows two different numbers for the same thing. They are edited in Admin, under Stats.
 */
export async function publishedStats(): Promise<Record<string, string>> {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data } = await db.from("impact_stats").select("label, value").eq("is_visible", true);
  return Object.fromEntries(
    (data ?? []).map((s) => [s.label.trim(), s.value.trim().replace(/^\d{4,}/, (n: string) => Number(n).toLocaleString("en"))]),
  );
}
