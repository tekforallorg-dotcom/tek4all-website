import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { TrainerJob } from "@/lib/trainers/match";
import type { TrainerApplication } from "@/lib/trainers/schema";
import { JobBoard } from "./JobBoard";

export const metadata: Metadata = { title: "Trainer Jobs", robots: { index: false } };
export const dynamic = "force-dynamic";

async function load(): Promise<{ jobs: TrainerJob[]; pool: TrainerApplication[]; problem?: string }> {
  try {
    const db = createServiceClient();
    const [jobs, pool] = await Promise.all([
      db.from("trainer_jobs").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("trainer_applications").select("*").eq("status", "accepted").limit(1000),
    ]);
    if (jobs.error) throw jobs.error;
    if (pool.error) throw pool.error;
    return { jobs: jobs.data as TrainerJob[], pool: pool.data as TrainerApplication[] };
  } catch (e) {
    console.error("Trainer jobs failed to load", e);
    return { jobs: [], pool: [], problem: "Jobs could not be loaded. Refresh and try again." };
  }
}

export default async function TrainerJobsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "super_admin") redirect("/admin");

  const { jobs, pool, problem } = await load();
  return (
    <div>
      <Link href="/admin/trainers" className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-graphite underline-offset-[3px] hover:underline font-ui">
        <ArrowLeft size={16} /> Trainer Pool
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-graphite">Find trainers for a job</h1>
      <p className="mb-8 mt-2 max-w-2xl text-dark-steel">
        Enter what a school, community or organisation needs. You get the trainers in your pool who can do it, best match first.
      </p>
      {problem ? <p role="alert" className="card max-w-2xl text-graphite">{problem}</p> : <JobBoard jobs={jobs} pool={pool} />}
    </div>
  );
}
