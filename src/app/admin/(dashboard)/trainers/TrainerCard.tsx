"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Check, ChevronDown, ExternalLink, FileText, Mail, RotateCw, X } from "lucide-react";
import { DAYS, DELIVERY, NOTICE, TIMES, type TrainerApplication } from "@/lib/trainers/schema";
import { approveTrainer, declineTrainer, openCv, rerunReview, resendWelcome, type ActionResult } from "./actions";

interface TrainerCardProps {
  trainer: TrainerApplication;
  rank: number | null;
  /** Reported upwards because a decision moves the card to another list. */
  onResult: (result: ActionResult) => void;
}

const STATUS = { received: "Received", reviewing: "AI is reviewing", needs_review: "Needs your decision", accepted: "In the pool", declined: "Declined" } as const;
const words = (key: string) => key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

function workNote(t: TrainerApplication) {
  if (!t.employed) return "Not currently employed";
  return { yes: "Employed, can get time off", sometimes: "Employed, can sometimes get time off", no: "Employed, cannot get time off" }[t.time_off ?? "no"];
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-dark-steel">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-medium text-graphite">{children}</dd>
    </div>
  );
}

function Week({ slots }: { slots: string[] }) {
  return (
    <table className="border-separate border-spacing-1 text-xs font-ui">
      <caption className="sr-only">Weekly availability</caption>
      <thead>
        <tr>
          <td />
          {DAYS.map(([d, short, long]) => <th key={d} scope="col" abbr={long} className="w-9 font-medium text-dark-steel">{short}</th>)}
        </tr>
      </thead>
      <tbody>
        {TIMES.map(([t, label]) => (
          <tr key={t}>
            <th scope="row" className="pr-2 text-left font-medium text-dark-steel">{label}</th>
            {DAYS.map(([d]) => {
              const on = slots.includes(`${d}-${t}`);
              return <td key={d} className={`h-6 rounded-md ${on ? "bg-matte-black" : "bg-pale-silver/60"}`}><span className="sr-only">{on ? "Free" : "Not free"}</span></td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TrainerCard({ trainer: t, rank, onResult }: TrainerCardProps) {
  const [open, setOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [pending, start] = useTransition();
  const review = t.ai_review;
  const setResult = (r: ActionResult) => onResult({ ...r, message: `${t.full_name}: ${r.message}` });
  const undecided = t.status === "received" || t.status === "needs_review";

  const run = (action: (id: string) => Promise<ActionResult>) =>
    start(async () => {
      setDeclining(false);
      try {
        setResult(await action(t.id));
      } catch {
        setResult({ ok: false, message: "That did not work. Check your connection and sign in again if needed." });
      }
    });

  const cv = () =>
    start(async () => {
      try {
        const res = await openCv(t.id);
        if (res.url) window.location.assign(res.url);
        else setResult(res);
      } catch {
        setResult({ ok: false, message: "This CV could not be opened." });
      }
    });

  return (
    <li className="card !p-0">
      <div className="p-5 md:p-7">
        <div className="flex items-start gap-5">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-dark-steel font-ui">
              {rank !== null && <span className="tabular-nums">Rank {rank} · </span>}
              {STATUS[t.status]}
            </p>
            <h2 className="mt-1 break-words text-xl font-bold tracking-tight text-graphite md:text-2xl">{t.full_name}</h2>
            <p className="mt-1 text-sm text-dark-steel">
              {t.city}, {t.state} · {t.years_experience} {t.years_experience === 1 ? "year" : "years"} teaching
            </p>
          </div>
          <div className="shrink-0 text-right">
            {t.ai_score === null ? (
              <p className="text-sm text-dark-steel">Not scored</p>
            ) : (
              <>
                <p className="text-4xl font-bold leading-none tracking-tight tabular-nums text-graphite font-heading">
                  {t.ai_score}<span className="sr-only"> out of 100</span>
                </p>
                <p className="mt-2 text-[13px] tabular-nums text-dark-steel">{t.ai_confidence}% confident</p>
              </>
            )}
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills">
          {[...t.skills.filter((s) => s !== "Other"), ...(t.other_skills ? [t.other_skills] : [])].map((s) => (
            <li key={s} className="rounded-full bg-soft-white px-3 py-1 text-[13px] text-graphite ring-1 ring-inset ring-pale-silver">{s}</li>
          ))}
        </ul>

        {t.ai_summary && <p className="mt-4 text-[15px] leading-relaxed text-dark-steel">{t.ai_summary}</p>}
        {review && review.flags.length > 0 && (
          <div className="mt-4 rounded-[14px] border border-graphite p-4 text-sm text-graphite">
            <p className="flex items-center gap-2 font-medium"><AlertCircle size={16} /> {undecided ? "Check before deciding" : "Flagged by the AI"}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-9">{review.flags.map((f) => <li key={f}>{words(f)}</li>)}</ul>
          </div>
        )}
        {!t.ai_consent && <p className="mt-4 text-sm text-dark-steel">Asked for a human-only review. No AI has read this application.</p>}
        {t.status === "accepted" && t.email_error && !t.email_sent_at && (
          <p className="mt-4 flex items-start gap-2 text-sm font-medium text-graphite"><AlertCircle size={16} className="mt-0.5 shrink-0" /> The welcome email has not been sent. Open Details to try again.</p>
        )}
        {t.ai_error && <p className="mt-4 text-sm text-dark-steel">AI review unavailable. {t.ai_error}</p>}

        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <Week slots={t.slots} />
          <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3">
            <Fact label="Hours a week">{t.hours_per_week}</Fact>
            <Fact label="Notice">{NOTICE[t.notice]}</Fact>
            <Fact label="Delivery">{DELIVERY[t.delivery]}{t.can_travel ? ", will travel" : ""}</Fact>
            <Fact label="Work">{workNote(t)}</Fact>
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-pale-silver px-5 py-4 md:px-7">
        {(undecided || t.status === "declined") && (
          <button type="button" disabled={pending} onClick={() => run(approveTrainer)} className="btn btn-sm btn-primary"><Check size={16} /> {pending ? "Working" : "Approve and email"}</button>
        )}
        {(undecided || t.status === "accepted") && !declining && (
          <button type="button" disabled={pending} onClick={() => setDeclining(true)} className="btn btn-sm btn-secondary"><X size={16} /> {t.status === "accepted" ? "Remove" : "Decline"}</button>
        )}
        {declining && (
          <span className="flex items-center gap-2 text-sm text-graphite">
            {t.status === "accepted" ? "Remove from the pool?" : "Decline this application?"}
            <button type="button" autoFocus disabled={pending} onClick={() => run(declineTrainer)} className="btn btn-sm btn-primary">Yes</button>
            <button type="button" onClick={() => setDeclining(false)} className="btn btn-sm btn-secondary">Cancel</button>
          </span>
        )}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn btn-sm btn-secondary ml-auto">
          Details <ChevronDown size={16} className={open ? "rotate-180" : ""} />
        </button>
      </div>

      {open && (
        <div className="soft-in space-y-7 rounded-b-[21px] border-t border-pale-silver bg-soft-white p-5 md:p-7">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <Fact label="Email"><a href={`mailto:${t.email}`} className="break-all underline underline-offset-[3px]">{t.email}</a></Fact>
            <Fact label="Phone"><a href={`tel:${t.phone}`} className="underline underline-offset-[3px]">{t.phone}</a></Fact>
            <Fact label="Has taught">{t.audiences.join(", ")}</Fact>
            <Fact label="Can start">{date(t.start_date)}</Fact>
            <Fact label="Applied">{date(t.created_at)}</Fact>
            {t.decided_at && <Fact label="Decision">{t.decided_by}, {date(t.decided_at)}</Fact>}
            {t.status === "accepted" && <Fact label="Welcome email">{t.email_sent_at ? `Sent ${date(t.email_sent_at)}` : `Not sent. ${t.email_error ?? ""}`}</Fact>}
          </dl>

          <section>
            <h3 className="text-base font-semibold text-graphite">Teaching example</h3>
            <p className="mt-2 max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-dark-steel">{t.teaching_example}</p>
          </section>

          {review && (
            <section>
              <h3 className="text-base font-semibold text-graphite">How the AI scored it</h3>
              <ul className="mt-3 divide-y divide-pale-silver border-y border-pale-silver">
                {review.criteria.map((c) => (
                  <li key={c.name} className="grid gap-x-6 gap-y-1 py-3.5 text-sm sm:grid-cols-[170px_1fr]">
                    <span className="flex justify-between font-medium text-graphite">{words(c.name)} <span className="tabular-nums">{c.score}</span></span>
                    <span className="leading-relaxed text-dark-steel">{c.evidence}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 grid gap-6 text-sm sm:grid-cols-2">
                {([["Strengths", review.strengths], ["Questions to ask", review.concerns]] as const).map(([title, items]) => items.length > 0 && (
                  <div key={title}>
                    <h4 className="text-sm font-semibold text-graphite">{title}</h4>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed text-dark-steel">{items.map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                ))}
              </div>
              {review.public_profile && (
                <div className="mt-5 text-sm">
                  <h4 className="text-sm font-semibold text-graphite">Public profile check</h4>
                  <p className="mt-1.5 leading-relaxed text-dark-steel">{review.public_profile}</p>
                  <ul className="mt-2 space-y-1">
                    {review.sources.filter((s) => /^https?:\/\//.test(s.url)).map((s) => (
                      <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="break-words text-graphite underline underline-offset-[3px]">{s.title || s.url}</a></li>
                    ))}
                  </ul>
                </div>
              )}
              {t.ai_reviewed_at && <p className="mt-4 text-[13px] text-dark-steel">Reviewed {date(t.ai_reviewed_at)} with {review.model}. AI can be wrong, including about who a profile belongs to.</p>}
            </section>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={cv} className="btn btn-sm btn-secondary"><FileText size={16} /> Download CV</button>
            {t.linkedin_url && <a href={t.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-sm btn-secondary">LinkedIn <ExternalLink size={15} /></a>}
            {t.portfolio_url && <a href={t.portfolio_url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-sm btn-secondary">Portfolio <ExternalLink size={15} /></a>}
            {t.ai_consent && t.status !== "accepted" && t.status !== "declined" && (
              <button type="button" disabled={pending} onClick={() => run(rerunReview)} className="btn btn-sm btn-secondary"><RotateCw size={15} /> Run AI review again</button>
            )}
            {t.status === "accepted" && !t.email_sent_at && (
              <button type="button" disabled={pending} onClick={() => run(resendWelcome)} className="btn btn-sm btn-secondary"><Mail size={15} /> Send welcome email</button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
