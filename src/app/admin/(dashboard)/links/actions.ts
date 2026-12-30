"use server";

import { revalidatePath } from "next/cache";
import { linkSchema, type LinkErrors, type LinkInput } from "@/lib/links";
import { requireSuperAdmin } from "@/lib/supabase/requireSuperAdmin";
import { createServiceClient } from "@/lib/supabase/service";

export interface LinkResult { ok: boolean; message: string; errors?: LinkErrors }

function finish(error: { message: string } | null, message: string): LinkResult {
  if (error) {
    console.error("[links] not saved", error.message);
    return { ok: false, message: "That was not saved. Refresh and try again." };
  }
  revalidatePath("/links");
  revalidatePath("/admin/links");
  return { ok: true, message };
}

/** Adds a link, or saves changes to the one with this id. Only one link is pinned at a time. */
export async function saveLink(id: string | null, input: LinkInput): Promise<LinkResult> {
  const updated_by = await requireSuperAdmin();
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success) {
    const errors: LinkErrors = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof LinkErrors] ??= issue.message;
    return { ok: false, message: "Please check the highlighted answers.", errors };
  }
  const db = createServiceClient();
  const row = { ...parsed.data, updated_by, updated_at: new Date().toISOString() };
  let saved;
  if (id) {
    saved = await db.from("site_links").update(row).eq("id", id).select("id").maybeSingle();
  } else {
    const { data: last } = await db.from("site_links").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    saved = await db.from("site_links").insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 }).select("id").maybeSingle();
  }
  if (!saved.error && !saved.data) return { ok: false, message: "This link no longer exists. Refresh the page." };
  let error = saved.error;
  if (!error && row.is_pinned) ({ error } = await db.from("site_links").update({ is_pinned: false }).eq("is_pinned", true).neq("id", saved.data!.id));
  return finish(error, id ? "Changes saved." : "Link added.");
}

export async function showLink(id: string, is_visible: boolean): Promise<LinkResult> {
  const updated_by = await requireSuperAdmin();
  const { error } = await createServiceClient().from("site_links").update({ is_visible: !!is_visible, updated_by, updated_at: new Date().toISOString() }).eq("id", id);
  return finish(error, is_visible ? "Showing on the page." : "Hidden from the page.");
}

export async function orderLinks(ids: string[]): Promise<LinkResult> {
  await requireSuperAdmin();
  if (!Array.isArray(ids) || ids.length > 200) return { ok: false, message: "That order could not be saved." };
  const { error } = await createServiceClient().rpc("order_site_links", { p_ids: ids.map(String) });
  return finish(error, "Moved.");
}

export async function deleteLink(id: string): Promise<LinkResult> {
  await requireSuperAdmin();
  const { error } = await createServiceClient().from("site_links").delete().eq("id", id);
  return finish(error, "Link deleted.");
}
