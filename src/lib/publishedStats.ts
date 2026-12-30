import "server-only";
import { createClient } from "@supabase/supabase-js";

const CHILDREN = { label: "Children & Youth Reached", value: "850+" };

/**
 * Adds the children and youth figure after People Trained. Once a stat with that label exists
 * in Admin, that one is used instead.
 */
export function withChildren<T extends { label: string; value: string }>(stats: T[]): (T | typeof CHILDREN)[] {
  if (stats.length === 0 || stats.some((s) => s.label.trim() === CHILDREN.label)) return stats;
  const at = stats.findIndex((s) => s.label.trim() === "People Trained") + 1 || stats.length;
  return [...stats.slice(0, at), CHILDREN, ...stats.slice(at)];
}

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
    withChildren(data ?? []).map((s) => [s.label.trim(), s.value.trim().replace(/^\d{4,}/, (n: string) => Number(n).toLocaleString("en"))]),
  );
}
