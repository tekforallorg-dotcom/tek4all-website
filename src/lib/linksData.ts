import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import type { SiteLink } from "@/lib/links";

/** Every link in the order it is shown, or null when the list could not be read. */
export async function loadLinks(): Promise<SiteLink[] | null> {
  try {
    const { data, error } = await createServiceClient()
      .from("site_links")
      .select("id, title, note, url, icon, is_pinned, is_visible, hide_after, clicks")
      .order("is_pinned", { ascending: false })
      .order("sort_order")
      .order("created_at");
    if (error) throw new Error(error.message);
    return data as SiteLink[];
  } catch (err) {
    console.error("[links] could not be read", err instanceof Error ? err.message : "unknown");
    return null;
  }
}
