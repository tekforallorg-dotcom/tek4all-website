"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Check, Link2, Mail, MessageCircle, Phone, X } from "lucide-react";
import { CHECKS, type CheckName } from "@/lib/trainers/rules";
import { STAGES, type Stage, type Volunteer } from "@/lib/volunteers";
import { PHONE_RE, toInternational } from "@/lib/phone";
import { decideVolunteer, saveVolunteer, setVolunteerCheck } from "./actions";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

export function VolunteerCard({ person: p, onResult }: { person: Volunteer; onResult: (r: { ok: boolean; message: string }) => void }) {
  const [note, setNote] = useState(p.note);
  const [full, setFull] = useState(false);
  const [asking, setAsking] = useState<"welcome" | "decline" | null>(null);
  const [pending, start] = useTransition();
  const phone = toInternational(p.phone);
  const callable = PHONE_RE.test(phone);
  const facts = [p.place, p.free.join(", "), p.hours && `${p.hours} hours a week`].filter(Boolean);
  const id = `v-${p.email}`;
  const long = p.messages.length > 1 || p.messages[0].text.length > 220;

  const run = (action: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      try {
        const r = await action();
        onResult({ ...r, message: `${p.name.slice(0, 80)}: ${r.message}` });
      } catch {
        onResult({ ok: false, message: "That was not saved. Check your connection and sign in again if needed." });
      }
      setAsking(null);
    });
  const save = (change: { stage?: Stage; note?: string }) => run(() => saveVolunteer(p.email, change));
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://tekforall.org${p.signing}`);
      onResult({ ok: true, message: `Signing link copied. Send it only to ${p.name.slice(0, 80)}.` });
    } catch {
      onResult({ ok: false, message: "Your browser blocked copying the link." });
    }
  };
  const approved = p.stage === "active";
  const failed = p.email_error && (approved ? !p.welcomed_at && "welcome" : p.stage === "closed" && !p.declined_at && "decline");

  return (
    <li className="card !p-5 md:!p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="line-clamp-2 break-words text-xl font-bold tracking-tight text-graphite">{p.name}</h2>
          <p className="mt-1 text-sm text-dark-steel">Signed up {date(p.messages[0].at)}{p.messages.length > 1 && ` · ${p.messages.length} times`}</p>
        </div>
        <div className="w-40">
          <label htmlFor={`${id}-stage`} className="sr-only">Stage for {p.name.slice(0, 80)}</label>
          <select id={`${id}-stage`} className="field" value={p.stage} disabled={pending} onChange={(e) => save({ stage: e.target.value as Stage })}>
            {Object.entries(STAGES).filter(([key]) => key !== "active" || approved).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </div>

      <p className="mt-3 break-all text-[15px] font-medium text-graphite">{p.email}</p>
      <p className="mt-0.5 text-[15px] font-medium tabular-nums text-graphite">{callable ? phone : p.phone}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`mailto:${encodeURIComponent(p.email)}`} className="btn btn-sm btn-primary"><Mail size={15} /> Email</a>
        {callable && <a href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary"><MessageCircle size={15} /> WhatsApp</a>}
        {callable && <a href={`tel:${phone}`} className="btn btn-sm btn-secondary"><Phone size={15} /> Call</a>}
      </div>

      {p.roles.length > 0 && (
        <>
          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Roles">
            {p.roles.map((r) => <li key={r} className="rounded-full bg-soft-white px-3 py-1 text-[13px] text-graphite ring-1 ring-inset ring-pale-silver">{r}</li>)}
          </ul>
          {p.guessed && <p className="mt-2 text-[13px] text-dark-steel">Suggested from their message</p>}
        </>
      )}
      {facts.length > 0 && <p className="mt-3 text-sm text-dark-steel">{facts.join(" · ")}</p>}

      <div className="mt-4 space-y-3">
        {(full ? p.messages : p.messages.slice(0, 1)).map((m) => (
          <div key={m.at}>
            {full && p.messages.length > 1 && <p className="text-[13px] text-dark-steel">{date(m.at)}</p>}
            <p className={`whitespace-pre-line break-words text-[15px] leading-relaxed text-dark-steel ${full ? "" : "line-clamp-3"}`}>{m.text}</p>
          </div>
        ))}
      </div>
      {long && (
        <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className="min-h-11 text-sm font-medium text-graphite underline underline-offset-[3px] font-ui">{full ? "Show less" : "Read all"}</button>
      )}

      <div className="mt-5 border-t border-pale-silver pt-4">
        {asking ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm">
            <p className="mr-auto text-[15px] font-medium text-graphite">{asking === "welcome" ? "Approve and send the welcome email?" : "Decline and email them?"}</p>
            <button type="button" autoFocus disabled={pending} onClick={() => run(() => decideVolunteer(p.email, asking))} className="btn btn-sm btn-primary">{pending ? "Working" : asking === "welcome" ? "Yes, approve" : "Yes, decline"}</button>
            <button type="button" disabled={pending} onClick={() => setAsking(null)} className="btn btn-sm btn-secondary">Cancel</button>
          </div>
        ) : approved ? (
          <>
            <p className="flex items-start gap-2 text-[15px] font-medium text-graphite">
              {p.signed_at ? <><Check size={17} className="mt-0.5 shrink-0" /> Agreement signed {date(p.signed_at)} by {p.signed_name}</> : p.welcomed_at ? `Welcome email sent ${date(p.welcomed_at)}. Not signed yet.` : "Approved. Not signed yet."}
            </p>
            {p.signing && <button type="button" onClick={copyLink} className="btn btn-sm btn-secondary mt-3"><Link2 size={15} /> Copy signing link</button>}
            <fieldset className="mt-4">
              <legend className="text-sm text-dark-steel">Needed before any work with children</legend>
              {(Object.keys(CHECKS) as CheckName[]).map((c) => (
                <label key={c} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-graphite">
                  <input type="checkbox" className="h-5 w-5 shrink-0 accent-matte-black" checked={!!p.checks[c]} disabled={pending} onChange={(e) => { const on = e.target.checked; run(() => setVolunteerCheck(p.email, c, on)); }} />
                  <span>{CHECKS[c]}{p.checks[c] && <span className="text-dark-steel"> · {p.checks[c].by}, {date(p.checks[c].at)}</span>}</span>
                </label>
              ))}
            </fieldset>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => setAsking("welcome")} className="btn btn-sm btn-primary"><Check size={16} /> Approve and email</button>
            {p.stage !== "closed" && <button type="button" disabled={pending} onClick={() => setAsking("decline")} className="btn btn-sm btn-secondary"><X size={16} /> Decline</button>}
            {p.declined_at && <p className="w-full text-sm text-dark-steel">Decline email sent {date(p.declined_at)}</p>}
          </div>
        )}
        {failed && !asking && (
          <div className="mt-3">
            <p className="flex items-start gap-2 text-sm text-graphite"><AlertCircle size={16} className="mt-0.5 shrink-0" /> {p.email_error}</p>
            <button type="button" disabled={pending} onClick={() => run(() => decideVolunteer(p.email, failed))} className="btn btn-sm btn-secondary mt-2"><Mail size={15} /> {pending ? "Sending" : "Send the email again"}</button>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-pale-silver pt-4">
        <label htmlFor={`${id}-note`} className="field-label">Private note</label>
        <textarea id={`${id}-note`} rows={2} maxLength={1000} className="field !min-h-20" value={note} onChange={(e) => setNote(e.target.value)} />
        {note.trim() !== p.note && <button type="button" disabled={pending} onClick={() => save({ note })} className="btn btn-sm btn-primary mt-3">{pending ? "Saving" : "Save note"}</button>}
      </div>
    </li>
  );
}
