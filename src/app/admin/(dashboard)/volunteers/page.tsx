import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { loadVolunteers } from "@/lib/volunteerApproval";
import { VolunteerList } from "./VolunteerList";

export const metadata: Metadata = { title: "Volunteers", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VolunteersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "super_admin") redirect("/admin");

  const people = await loadVolunteers();
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-graphite">Volunteers</h1>
      <p className="mb-8 mt-2 max-w-2xl text-dark-steel">
        Everyone who has offered to help. Find the right people, contact them, and approve the ones you want. Approve and Decline each send one email. Changing the stage sends nothing.
      </p>
      {people ? <VolunteerList people={people} /> : <p role="alert" className="card max-w-2xl text-graphite">The volunteers could not be loaded. Refresh in a moment.</p>}
    </div>
  );
}
