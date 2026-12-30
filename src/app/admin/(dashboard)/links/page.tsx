import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { loadLinks } from "@/lib/linksData";
import { LinkManager } from "./LinkManager";

export const metadata: Metadata = { title: "Links Page", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLinksPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "super_admin") redirect("/admin");

  const links = await loadLinks();
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-graphite">Links Page</h1>
      <p className="mb-8 mt-2 max-w-2xl text-dark-steel">
        The page for your Instagram bio and anywhere else you share one link. Changes show on the page straight away.
      </p>
      {links ? <LinkManager links={links} /> : <p role="alert" className="card max-w-2xl text-graphite">The links could not be loaded. Refresh in a moment.</p>}
    </div>
  );
}
