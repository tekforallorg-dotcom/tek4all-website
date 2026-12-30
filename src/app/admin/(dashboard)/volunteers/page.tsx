import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { toVolunteers, type Volunteer, type VolunteerRecord } from "@/lib/volunteers";
import { VolunteerList } from "./VolunteerList";

export const metadata: Metadata = { title: "Volunteers", robots: { index: false } };
export const dynamic = "force-dynamic";

async function load(): Promise<Volunteer[] | null> {
  const db = createServiceClient();
  const [signups, records] = await Promise.all([
    db.from("form_submissions").select("data, created_at").eq("form_type", "volunteer").order("created_at", { ascending: false }).limit(1000),
    db.from("volunteer_records").select("email, stage, note").limit(1000),
  ]);
  if (signups.error || records.error) {
    console.error("Volunteers failed to load", signups.error ?? records.error);
    return null;
  }
  return toVolunteers(signups.data, records.data as VolunteerRecord[]);
}

export default async function VolunteersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "super_admin") redirect("/admin");

  const people = await load();
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-graphite">Volunteers</h1>
      <p className="mb-8 mt-2 max-w-2xl text-dark-steel">
        Everyone who has offered to help. Find the right people, contact them, and keep track of where each one is. Moving someone does not email them.
      </p>
      {people ? <VolunteerList people={people} /> : <p role="alert" className="card max-w-2xl text-graphite">The volunteers could not be loaded. Refresh in a moment.</p>}
    </div>
  );
}
