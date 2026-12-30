import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Server actions are public endpoints, so each one checks the caller itself. Returns the admin's name. */
export async function requireSuperAdmin(): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  const { data: profile } = await supabase.from("profiles").select("role, full_name, email").eq("id", user.id).single();
  if (profile?.role !== "super_admin") throw new Error("Not allowed");
  return profile.full_name || profile.email;
}
