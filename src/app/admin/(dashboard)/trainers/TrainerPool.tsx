"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AlertCircle, Check, RefreshCw, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { DAYS, NOTICE, SKILLS, TIMES, type TrainerApplication } from "@/lib/trainers/schema";
import { LANES, laneOf, type Lane } from "@/lib/trainers/rules";
import type { ActionResult } from "./actions";
import { TrainerCard } from "./TrainerCard";

const VIEWS = {
  review: { label: "Needs you", empty: "Nobody is waiting for a decision.", match: (t: TrainerApplication) => ["received", "reviewing", "needs_review"].includes(t.status) },
  pool: { label: "In the pool", empty: "No trainers in the pool yet.", match: (t: TrainerApplication) => t.status === "accepted" },
  declined: { label: "Declined", empty: "Nobody has been declined.", match: (t: TrainerApplication) => t.status === "declined" },
  all: { label: "Everyone", empty: "No applications yet.", match: () => true },
} as const;
type View = keyof typeof VIEWS;

const NONE = { q: "", skill: "", day: "", time: "", delivery: "", notice: "", hours: "", release: "" };
const NOTICE_ORDER = Object.keys(NOTICE);

function matches(t: TrainerApplication, f: typeof NONE) {
  const q = f.q.trim().toLowerCase();
  if (q && ![t.full_name, t.email, t.city, t.state, t.other_skills ?? "", ...t.skills].join(" ").toLowerCase().includes(q)) return false;
  if (f.skill && !t.skills.includes(f.skill)) return false;
  if ((f.day || f.time) && !t.slots.some((s) => {
    const [day, time] = s.split("-");
    return (!f.day || day === f.day) && (!f.time || time === f.time);
  })) return false;
  if (f.delivery && t.delivery !== f.delivery && t.delivery !== "both") return false;
  if (f.notice && NOTICE_ORDER.indexOf(t.notice) > NOTICE_ORDER.indexOf(f.notice)) return false;
  if (f.hours && t.hours_per_week < Number(f.hours)) return false;
  if (f.release && t.employed && t.time_off === "no") return false;
  if (f.release === "yes" && t.employed && t.time_off !== "yes") return false;
  return true;
}

export function TrainerPool({ trainers }: { trainers: TrainerApplication[] }) {
  const router = useRouter();
  const waiting = trainers.filter(VIEWS.review.match).length;
  const [view, setView] = useState<View>(waiting ? "review" : "pool");
  const [lane, setLane] = useState<Lane | "">("");
  const [filters, setFilters] = useState(NONE);
  const [result, setResult] = useState<ActionResult | null>(null);
  const filtered = useMemo(() => trainers.filter((t) => matches(t, filters)), [trainers, filters]);
  const inView = filtered.filter(VIEWS[view].match);
  const lanes = view === "review" ? (Object.keys(LANES) as Lane[]).map((l) => ({ lane: l, count: inView.filter((t) => laneOf(t) === l).length })).filter((l) => l.count) : [];
  // A group that has emptied falls back to showing everyone.
  const picked = lanes.some((l) => l.lane === lane) ? lane : "";
  const shown = picked ? inView.filter((t) => laneOf(t) === picked) : inView;
  const active = Object.values(filters).some(Boolean);

  const select = (key: keyof typeof NONE, label: string, any: string, options: readonly (readonly [string, string])[]) => (
    <div>
      <label htmlFor={`pool-${key}`} className="field-label">{label}</label>
      <select id={`pool-${key}`} className="field" value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
        <option value="">{any}</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(Object.keys(VIEWS) as View[]).map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={view === key} onClick={() => setView(key)}>
            {VIEWS[key].label} <span className="tabular-nums opacity-70">{filtered.filter(VIEWS[key].match).length}</span>
          </button>
        ))}
        <button type="button" onClick={() => router.refresh()} className="btn btn-sm btn-secondary sm:ml-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="card mb-8 !p-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <label htmlFor="pool-q" className="field-label">Search</label>
            <input id="pool-q" type="search" className="field !pl-11" placeholder="Name, place or skill" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
            <Search size={17} aria-hidden="true" className="pointer-events-none absolute bottom-[15px] left-4 text-dark-steel" />
          </div>
          {select("skill", "Skill", "Any skill", SKILLS.map((s) => [s, s] as const))}
          {select("day", "Day", "Any day", DAYS.map(([d, , long]) => [d, long] as const))}
          {select("time", "Time", "Any time", TIMES.map(([t, label, range]) => [t, `${label}, ${range}`] as const))}
          {select("delivery", "Delivery", "Any mode", [["in_person", "In person"], ["online", "Online"]])}
          {select("notice", "Can start within", "Any notice", Object.entries(NOTICE))}
          {select("hours", "Hours per week", "Any hours", ["2", "5", "10", "20"].map((h) => [h, `${h} or more`] as const))}
          {select("release", "Free from work", "Anyone", [["yes", "Always"], ["sometimes", "Always or sometimes"]])}
        </div>
        {active && (
          <button type="button" onClick={() => setFilters(NONE)} className="mt-3 min-h-11 text-sm font-medium text-graphite underline underline-offset-[3px] font-ui">
            Clear filters
          </button>
        )}
      </div>

      {lanes.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Suggested decision">
          <button type="button" className="chip" aria-pressed={!picked} onClick={() => setLane("")}>All waiting</button>
          {lanes.map((l) => (
            <button key={l.lane} type="button" className="chip" aria-pressed={picked === l.lane} onClick={() => setLane(l.lane)}>
              {LANES[l.lane].label} <span className="tabular-nums opacity-70">{l.count}</span>
            </button>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">{shown.length} shown</p>
      <div role="status" className="fixed bottom-6 left-1/2 z-50 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 empty:hidden">
        {result && (
          <div className="pop-in flex items-start gap-3 rounded-[18px] bg-matte-black py-3 pl-5 pr-2 text-sm text-white shadow-lift">
            {result.ok ? <Check size={17} className="mt-3 shrink-0" /> : <AlertCircle size={17} className="mt-3 shrink-0" />}
            <p className="flex-1 py-2.5 leading-relaxed">{result.message}</p>
            <button type="button" onClick={() => setResult(null)} aria-label="Dismiss" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10"><X size={17} /></button>
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <div className="card flex flex-col items-center py-12 text-center">
          <Image src="/images/art/empty-recess.webp" alt="" width={224} height={168} className="mb-6 rounded-[18px]" />
          <p className="text-graphite">{active ? "No trainers match these filters." : VIEWS[view].empty}</p>
        </div>
      ) : (
        <ol className="grid items-start gap-5 2xl:grid-cols-2">
          {shown.map((t, i) => <TrainerCard key={t.id} trainer={t} rank={t.ai_score === null ? null : i + 1} onResult={setResult} />)}
        </ol>
      )}
    </>
  );
}
