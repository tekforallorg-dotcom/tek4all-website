import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { Briefcase } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { TrainerApplication } from "@/lib/trainers/schema";
import { CASES } from "@/lib/trainers/benchmark";
import { resumeReviews } from "@/lib/trainers/review";
import { ACCEPT_CONFIDENCE, ACCEPT_SCORE } from "@/lib/trainers/rules";
import { Connections } from "./Connections";
import { EngineTest } from "./EngineTest";
import { TrainerPool } from "./TrainerPool";

export const metadata: Metadata = { title: "Trainer Pool", robots: { index: false } };
export const dynamic = "force-dynamic";
// Reviews started from this page run after the response, inside this limit.
export const maxDuration = 300;

async function load(): Promise<{ trainers: TrainerApplication[]; problem?: string }> {
  try {
    const { data, error } = await createServiceClient()
      .from("trainer_applications")
      .select("*")
      .order("ai_score", { ascending: false, nullsFirst: false })
      .order("ai_confidence", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: true })
      .limit(1000);
    if (error) throw error;
    return { trainers: data as TrainerApplication[] };
  } catch (e) {
    console.error("Trainer pool failed to load", e);
    return { trainers: [], problem: "The trainer pool could not be loaded. Check that the trainer pool migration has been run and SUPABASE_SERVICE_ROLE_KEY is set." };
  }
}

export default async function TrainersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "super_admin") redirect("/admin");

  const { trainers, problem } = await load();
  // Finishes any review that a service outage or a timeout cut short.
  after(() => resumeReviews(trainers));
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
        <h1 className="text-3xl font-bold tracking-tight text-graphite">Trainer Pool</h1>
        <p className="mt-2 max-w-2xl text-dark-steel">
          Ranked by score. A score of {ACCEPT_SCORE} or more, with over {ACCEPT_CONFIDENCE}% confidence and no warnings, joins automatically. Everyone else waits for you.
        </p>
        </div>
        <Link href="/admin/trainers/jobs" className="btn btn-sm btn-primary"><Briefcase size={16} /> Find trainers for a job</Link>
      </div>
      {problem ? <p role="alert" className="card max-w-2xl text-graphite">{problem}</p> : <TrainerPool trainers={trainers} />}
      <EngineTest cases={CASES.map(({ id, label }) => ({ id, label }))} />
      <Connections />
    </div>
  );
}
