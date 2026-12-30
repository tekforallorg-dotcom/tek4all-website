"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Mail, Phone, Plus } from "lucide-react";
import { Choices, describe, Field, FieldError, Group } from "@/components/forms/Field";
import { JOB_AUDIENCES, MATCH_WEIGHTS, rankForJob, slotText, type JobErrors, type Match, type TrainerJob } from "@/lib/trainers/match";
import { DAYS, NIGERIAN_STATES, SKILLS, TIMES, type TrainerApplication } from "@/lib/trainers/schema";
import { createJob, setJobStatus } from "../actions";

const EMPTY = {
  title: "", organisation: "", skills: [] as string[], audience: "", with_children: null as boolean | null, delivery: "",
  state: "", city: "", slots: [] as string[], hours_per_week: "", start_date: "", notes: "",
};
const same = (list: readonly string[]) => list.map((s) => [s, s] as const);
const toggle = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const jid = (name: string) => `job-${name}`;

function JobForm({ onSaved, onCancel }: { onSaved: (id: string) => void; onCancel?: () => void }) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<JobErrors>({});
  const [failure, setFailure] = useState("");
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof EMPTY>) => {
    setV((cur) => ({ ...cur, ...patch }));
    setErrors((cur) => {
      const next = { ...cur };
      for (const k of Object.keys(patch)) delete next[k as keyof JobErrors];
      return next;
    });
  };
  const text = (name: "title" | "organisation" | "city", label: string, help?: string) => (
    <Field id={jid(name)} label={label} help={help} error={errors[name]}>
      <input {...describe(jid(name), errors[name], help ? "help" : undefined)} className="field" value={v[name]} onChange={(e) => set({ [name]: e.target.value })} />
    </Field>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setFailure("");
      try {
        const r = await createJob({ ...v, hours_per_week: v.hours_per_week.trim() === "" ? NaN : Number(v.hours_per_week), with_children: v.with_children ?? undefined });
        if (r.ok && r.id) return onSaved(r.id);
        setErrors(r.errors ?? {});
        setFailure(r.message);
      } catch {
        setFailure("That did not work. Check your connection and sign in again if needed.");
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate className="card !p-5 md:!p-7">
      <h2 className="mb-6 text-xl font-semibold text-graphite">New job</h2>
      <div className="grid gap-x-6 gap-y-6 md:grid-cols-2">
        {text("title", "Job name", "For example, AI literacy for SS1")}
        {text("organisation", "School or organisation", "Optional")}
        <Group id={jid("skills")} label="Skills needed" help="Choose all that apply." error={errors.skills} className="md:col-span-2">
          <Choices id={jid("skills")} type="checkbox" options={same(SKILLS.filter((s) => s !== "Other"))} selected={v.skills} invalid={!!errors.skills} onToggle={(x) => set({ skills: toggle(v.skills, x) })} />
        </Group>
        <Group id={jid("audience")} label="Who will be taught?" error={errors.audience} className="md:col-span-2">
          <Choices id={jid("audience")} type="radio" options={same(JOB_AUDIENCES)} selected={[v.audience]} invalid={!!errors.audience} onToggle={(x) => set({ audience: x, ...(x === "School learners" ? { with_children: true } : {}) })} />
        </Group>
        <Group id={jid("with_children")} label="Will anyone under 18 be there?" help="If yes, only trainers with both safety checks are ready." error={errors.with_children}>
          <Choices id={jid("with_children")} type="radio" options={[["yes", "Yes"], ["no", "No"]]} selected={v.with_children === null ? [] : [v.with_children ? "yes" : "no"]} invalid={!!errors.with_children} onToggle={(x) => set({ with_children: x === "yes" })} />
        </Group>
        <Group id={jid("delivery")} label="How will it be taught?" error={errors.delivery}>
          <Choices id={jid("delivery")} type="radio" options={[["in_person", "In person"], ["online", "Online"]]} selected={[v.delivery]} invalid={!!errors.delivery} onToggle={(x) => set({ delivery: x })} />
        </Group>
        {v.delivery === "in_person" && (
          <>
            <Field id={jid("state")} label="State" error={errors.state}>
              <select {...describe(jid("state"), errors.state)} className="field" value={v.state} onChange={(e) => set({ state: e.target.value })}>
                <option value="">Choose a state</option>
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            {text("city", "City or town", "Optional. Trainers in the same place rank higher.")}
          </>
        )}
        <fieldset className="md:col-span-2" id={jid("slots")} tabIndex={-1}>
          <legend className="field-label">When is it?</legend>
          <p className="mb-3 text-sm text-dark-steel">Tick every time the job needs.</p>
          <div className="overflow-x-auto">
            <table className="border-separate border-spacing-1.5 text-sm font-ui">
              <thead><tr><td />{DAYS.map(([d, short, long]) => <th key={d} scope="col" abbr={long} className="w-12 font-medium text-dark-steel">{short}</th>)}</tr></thead>
              <tbody>
                {TIMES.map(([t, label, range]) => (
                  <tr key={t}>
                    <th scope="row" className="pr-3 text-left font-medium text-graphite">{label}<span className="block text-[13px] font-normal text-dark-steel">{range}</span></th>
                    {DAYS.map(([d, , long]) => {
                      const s = `${d}-${t}`;
                      return (
                        <td key={d}>
                          <label className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-[10px] border border-steel has-[:checked]:border-matte-black has-[:checked]:bg-matte-black has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-graphite">
                            <input type="checkbox" className="sr-only" checked={v.slots.includes(s)} onChange={() => set({ slots: toggle(v.slots, s) })} aria-label={`${long} ${label.toLowerCase()}`} />
                            {v.slots.includes(s) && <Check size={18} className="text-white" />}
                          </label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <FieldError id={`${jid("slots")}-error`}>{errors.slots}</FieldError>
        </fieldset>
        <Field id={jid("hours_per_week")} label="Hours a week" error={errors.hours_per_week}>
          <input {...describe(jid("hours_per_week"), errors.hours_per_week)} className="field" inputMode="numeric" maxLength={2} value={v.hours_per_week} onChange={(e) => set({ hours_per_week: e.target.value })} />
        </Field>
        <Field id={jid("start_date")} label="First day" error={errors.start_date}>
          <input {...describe(jid("start_date"), errors.start_date)} type="date" className="field" value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} />
        </Field>
        <Field id={jid("notes")} label="Notes" help="Optional. Only admins see this." error={errors.notes} className="md:col-span-2">
          <textarea {...describe(jid("notes"), errors.notes, "help")} className="field" rows={3} value={v.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-pale-silver pt-6">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Finding trainers" : "Find trainers"}</button>
        {onCancel && <button type="button" onClick={onCancel} className="btn btn-secondary">Cancel</button>}
        <p role="status" className="text-sm text-graphite">{failure}</p>
      </div>
    </form>
  );
}

function MatchCard({ m, place, withChildren }: { m: Match; place: number | null; withChildren: boolean }) {
  const t = m.trainer;
  return (
    <li className="card !p-5">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0">
          {place && <p className="text-[13px] font-medium tabular-nums text-dark-steel font-ui">Match {place}</p>}
          <h3 className="break-words text-lg font-semibold text-graphite">{t.full_name}</h3>
          <p className="text-sm text-dark-steel">{t.city}, {t.state}. Trainer score {t.ai_score ?? "not set"}</p>
        </div>
        {m.fit !== "no" && <p className="shrink-0 text-3xl font-bold leading-none tabular-nums text-graphite font-heading">{m.score}<span className="sr-only"> out of 100</span></p>}
      </div>
      <ul className="mt-4 space-y-1.5 text-sm">
        {m.missing.map((x) => <li key={x} className="flex gap-2 font-medium text-graphite"><AlertCircle size={16} className="mt-0.5 shrink-0" />{x}</li>)}
        {m.fit === "checks" && <li className="flex gap-2 font-medium text-graphite"><AlertCircle size={16} className="mt-0.5 shrink-0" />Safety checks not done. Tick them in the Trainer Pool first.</li>}
        {m.good.map((x) => <li key={x} className="flex gap-2 text-graphite"><Check size={16} className="mt-0.5 shrink-0" />{x}</li>)}
        {m.watch.map((x) => <li key={x} className="flex gap-2 text-dark-steel"><span aria-hidden="true" className="mx-[6px] mt-2 h-1 w-1 shrink-0 rounded-full bg-dark-steel" />{x}</li>)}
      </ul>
      {m.fit === "ready" && (
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={`mailto:${t.email}`} className="btn btn-sm btn-primary"><Mail size={15} /> Email</a>
          <a href={`tel:${t.phone}`} className="btn btn-sm btn-secondary"><Phone size={15} /> {t.phone}</a>
        </div>
      )}
      {m.fit === "ready" && withChildren && <p className="mt-3 text-[13px] text-dark-steel">Both safety checks are done.</p>}
    </li>
  );
}

export function JobBoard({ jobs, pool }: { jobs: TrainerJob[]; pool: TrainerApplication[] }) {
  const router = useRouter();
  const [chosen, setChosen] = useState<string | null>(jobs.find((j) => j.status === "open")?.id ?? null);
  const [adding, setAdding] = useState(!jobs.length);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const job = jobs.find((j) => j.id === chosen) ?? null;
  const ranked = useMemo(() => (job ? rankForJob(job, pool) : []), [job, pool]);
  const groups = [
    { fit: "ready" as const, title: "Ready to ask", empty: "Nobody in the pool fits everything this job needs." },
    { fit: "checks" as const, title: "Fits, but needs safety checks first", empty: "" },
    { fit: "no" as const, title: "Does not fit", empty: "" },
  ];

  const status = (j: TrainerJob) =>
    start(async () => {
      try {
        const r = await setJobStatus(j.id, j.status === "open" ? "closed" : "open");
        setNote(r.message);
      } catch {
        setNote("That did not work. Check your connection and sign in again if needed.");
      }
    });

  if (adding) {
    return <JobForm onCancel={jobs.length ? () => setAdding(false) : undefined} onSaved={(id) => { setChosen(id); setAdding(false); setNote(""); router.refresh(); }} />;
  }
  return (
    <>
      <div className="mb-7 flex flex-wrap items-center gap-2">
        {jobs.map((j) => (
          <button key={j.id} type="button" className="chip" aria-pressed={j.id === chosen} onClick={() => { setChosen(j.id); setNote(""); }}>
            {j.title}{j.status === "closed" && <span className="opacity-70"> closed</span>}
          </button>
        ))}
        <button type="button" onClick={() => setAdding(true)} className="btn btn-sm btn-primary sm:ml-auto"><Plus size={16} /> New job</button>
      </div>
      {!job ? <p className="card text-graphite">{chosen ? "Loading this job." : "Choose a job, or add a new one."}</p> : (
        <>
          <section className="card mb-8 !p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-graphite">{job.title}</h2>
                {job.organisation && <p className="text-dark-steel">{job.organisation}</p>}
              </div>
              <button type="button" disabled={pending} onClick={() => status(job)} className="btn btn-sm btn-secondary">{job.status === "open" ? "Close job" : "Reopen job"}</button>
            </div>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Skills", job.skills.join(", ")],
                ["Teaching", `${job.audience}${job.with_children ? ", under 18s present" : ""}`],
                ["Where", job.delivery === "online" ? "Online" : [job.city, job.state].filter(Boolean).join(", ")],
                ["When", `${slotText(job.slots)}. ${job.hours_per_week} ${job.hours_per_week === 1 ? "hour" : "hours"} a week from ${day(job.start_date)}`],
              ].map(([k, x]) => <div key={k}><dt className="text-dark-steel">{k}</dt><dd className="font-medium text-graphite">{x}</dd></div>)}
            </dl>
            {job.notes && <p className="mt-4 whitespace-pre-line text-sm text-dark-steel">{job.notes}</p>}
            <p role="status" className="mt-3 text-sm text-graphite empty:hidden">{note}</p>
          </section>
          {groups.map((g) => {
            const list = ranked.filter((m) => m.fit === g.fit);
            if (!list.length && !g.empty) return null;
            return (
              <section key={g.fit} className="mb-10">
                <h2 className="mb-4 text-lg font-semibold text-graphite">{g.title} <span className="tabular-nums text-dark-steel">{list.length}</span></h2>
                {list.length ? (
                  <ol className="grid items-start gap-4 xl:grid-cols-2">
                    {list.map((m, i) => <MatchCard key={m.trainer.id} m={m} place={g.fit === "no" ? null : i + 1} withChildren={job.with_children} />)}
                  </ol>
                ) : <p className="card text-graphite">{g.empty}</p>}
              </section>
            );
          })}
          <p className="max-w-2xl text-sm leading-relaxed text-dark-steel">
            How the match is scored: skills {MATCH_WEIGHTS.skills}, trainer score {MATCH_WEIGHTS.quality}, free at the right times {MATCH_WEIGHTS.times}, distance {MATCH_WEIGHTS.place}, has taught this audience {MATCH_WEIGHTS.audience}. Only trainers already in the pool are shown.
          </p>
        </>
      )}
    </>
  );
}
