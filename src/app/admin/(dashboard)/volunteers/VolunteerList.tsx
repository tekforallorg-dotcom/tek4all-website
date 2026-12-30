"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Check, Copy, Download, Search } from "lucide-react";
import { HOURS, PLACES, ROLES, STAGES, TIMES_FREE, toCsv, type Stage, type Volunteer } from "@/lib/volunteers";
import { VolunteerCard } from "./VolunteerCard";

const NONE = { q: "", role: "", place: "", free: "", hours: "" };
const SORTS = {
  newest: ["Newest first", (a: Volunteer, b: Volunteer) => b.messages[0].at.localeCompare(a.messages[0].at)],
  oldest: ["Longest waiting", (a: Volunteer, b: Volunteer) => a.messages[0].at.localeCompare(b.messages[0].at)],
  name: ["Name, A to Z", (a: Volunteer, b: Volunteer) => a.name.localeCompare(b.name)],
  hours: ["Most hours", (a: Volunteer, b: Volunteer) => (HOURS as readonly string[]).indexOf(b.hours) - (HOURS as readonly string[]).indexOf(a.hours)],
} as const;
const PAGE = 20;

function matches(p: Volunteer, f: typeof NONE) {
  const q = f.q.trim().toLowerCase();
  const digits = q.replace(/\D/g, "").replace(/^0/, "");
  if (q && ![p.name, p.email, p.phone, p.place, p.note, ...p.roles, ...p.messages.map((m) => m.text)].join(" ").toLowerCase().includes(q)
    && !(digits.length > 4 && p.phone.replace(/\D/g, "").includes(digits))) return false;
  if (f.role && !p.roles.includes(f.role)) return false;
  if (f.place && p.place !== f.place) return false;
  if (f.free && !p.free.includes(f.free)) return false;
  return !f.hours || (HOURS as readonly string[]).indexOf(p.hours) >= (HOURS as readonly string[]).indexOf(f.hours);
}

export function VolunteerList({ people }: { people: Volunteer[] }) {
  const [stage, setStage] = useState<Stage | "">("");
  const [filters, setFilters] = useState(NONE);
  const [sort, setSort] = useState<keyof typeof SORTS>("newest");
  const [limit, setLimit] = useState(PAGE);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const found = useMemo(() => people.filter((p) => matches(p, filters)).sort(SORTS[sort][1]), [people, filters, sort]);
  const shown = stage ? found.filter((p) => p.stage === stage) : found;
  const active = Object.values(filters).some(Boolean);
  // Earlier sign-ups were never asked these, so a filter on them would hide those people without saying so.
  const unasked = filters.place || filters.free || filters.hours ? people.filter((p) => !p.hours).length : 0;
  const change = (next: Partial<typeof NONE>) => { setFilters({ ...filters, ...next }); setLimit(PAGE); };

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(shown.map((p) => p.email).join(", "));
      setResult({ ok: true, message: `${shown.length} ${shown.length === 1 ? "email" : "emails"} copied. Paste them into Bcc, so people do not see each other's addresses.` });
    } catch {
      setResult({ ok: false, message: "Your browser blocked copying. Use Download list instead." });
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob(["\ufeff", toCsv(shown)], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "tek4all-volunteers.csv" });
    link.click();
    URL.revokeObjectURL(url);
  };

  const select = (key: "role" | "place" | "free" | "hours", label: string, any: string, options: readonly string[], suffix = "") => (
    <div>
      <label htmlFor={`v-${key}`} className="field-label">{label}</label>
      <select id={`v-${key}`} className="field" value={filters[key]} onChange={(e) => change({ [key]: e.target.value })}>
        <option value="">{any}</option>
        {options.map((o) => <option key={o} value={o}>{o}{suffix}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Stage">
        {([["", "Everyone"], ...Object.entries(STAGES)] as [Stage | "", string][]).map(([key, label]) => (
          <button key={key} type="button" className="chip" aria-pressed={stage === key} onClick={() => { setStage(key); setLimit(PAGE); }}>
            {label} <span className="tabular-nums opacity-70">{key ? found.filter((p) => p.stage === key).length : found.length}</span>
          </button>
        ))}
      </div>

      <div className="card mb-6 !p-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="relative">
            <label htmlFor="v-q" className="field-label">Search</label>
            <input id="v-q" type="search" className="field !pl-11" placeholder="Name, email, phone or word" value={filters.q} onChange={(e) => change({ q: e.target.value })} />
            <Search size={17} aria-hidden="true" className="pointer-events-none absolute bottom-[15px] left-4 text-dark-steel" />
          </div>
          {select("role", "Role", "Any role", ROLES)}
          {select("place", "Location", "Anywhere", PLACES)}
          {select("free", "Free", "Any time", TIMES_FREE)}
          {select("hours", "Hours a week", "Any hours", HOURS.slice(0, -1), " or more")}
          <div>
            <label htmlFor="v-sort" className="field-label">Sort by</label>
            <select id="v-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
              {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
        </div>
        {active && (
          <button type="button" onClick={() => change(NONE)} className="mt-3 min-h-11 text-sm font-medium text-graphite underline underline-offset-[3px] font-ui">Clear filters</button>
        )}
        {unasked > 0 && <p className="mt-2 text-sm leading-relaxed text-dark-steel">{unasked} earlier volunteers are hidden, because the form did not ask for this when they signed up.</p>}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <p role="status" className="w-full text-sm tabular-nums text-dark-steel sm:mr-auto sm:w-auto">{shown.length} {shown.length === 1 ? "person" : "people"}</p>
        <button type="button" onClick={copyEmails} disabled={!shown.length} className="btn btn-sm btn-secondary"><Copy size={15} /> Copy emails</button>
        <button type="button" onClick={download} disabled={!shown.length} className="btn btn-sm btn-secondary"><Download size={15} /> Download list</button>
      </div>
      <p role="status" className="empty:hidden mb-5 flex items-start gap-2 text-sm leading-relaxed text-graphite">
        {result && <>{result.ok ? <Check size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />} {result.message}</>}
      </p>

      {shown.length === 0 ? (
        <p className="card py-14 text-center text-graphite">{active ? "No volunteers match these filters." : "Nobody is at this stage yet."}</p>
      ) : (
        <ol className="grid items-start gap-5 xl:grid-cols-2">
          {shown.slice(0, limit).map((p) => <VolunteerCard key={p.email} person={p} onResult={setResult} />)}
        </ol>
      )}
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn btn-secondary mx-auto mt-8 flex">Show more</button>
      )}
    </>
  );
}
