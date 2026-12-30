"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, Upload } from "lucide-react";
import { Choices, Consent, describe, Field, FieldError, Group } from "@/components/forms/Field";
import {
  AUDIENCES, DAYS, DELIVERY, detectCvKind, MAX_CV_BYTES, NIGERIAN_STATES, NOTICE, SKILLS, SLOTS, STEPS, TIME_OFF, TIMES,
  validateApplication, type FieldErrors, type FieldName,
} from "@/lib/trainers/schema";

const EMPTY = {
  full_name: "", email: "", phone: "", city: "", state: "", delivery: "", can_travel: null as boolean | null,
  skills: [] as string[], other_skills: "", years_experience: "", audiences: [] as string[], teaching_example: "",
  linkedin_url: "", portfolio_url: "",
  slots: [] as string[], hours_per_week: "", employed: null as boolean | null, time_off: "", notice: "", start_date: "",
  processing: false, ai_consent: null as boolean | null, safeguarding: false,
};
type Values = typeof EMPTY;

const LABELS: Record<FieldName | "cv", string> = {
  full_name: "Full name", email: "Email", phone: "Phone", city: "City", state: "State", delivery: "Delivery mode",
  can_travel: "Willing to travel", skills: "Skills", other_skills: "Other skills", years_experience: "Years of experience",
  audiences: "Audiences taught", teaching_example: "Teaching example", linkedin_url: "LinkedIn URL", portfolio_url: "Portfolio URL",
  cv: "CV", slots: "Available times", hours_per_week: "Hours per week", employed: "Currently employed",
  time_off: "Time off work", notice: "Booking notice needed", start_date: "Earliest start date",
  processing: "Application processing", ai_consent: "Review preference", safeguarding: "Safeguarding",
};

const DRAFT_KEY = "tek4all-trainer-draft";
const DRAFT_HOURS = 24;
const YES_NO = [["yes", "Yes"], ["no", "No"]] as const;
const pairs = (o: Record<string, string>) => Object.entries(o) as [string, string][];
const same = (list: readonly string[]) => list.map((s) => [s, s] as const);
const yesNo = (v: boolean | null) => (v === null ? [] : [v ? "yes" : "no"]);
const fid = (name: string) => `trainer-${name}`;
const size = (bytes: number) => (bytes < 100_000 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

function toPayload(v: Values) {
  return {
    ...v,
    years_experience: v.years_experience.trim() === "" ? NaN : Number(v.years_experience),
    hours_per_week: v.hours_per_week.trim() === "" ? NaN : Number(v.hours_per_week),
    time_off: v.employed && v.time_off ? v.time_off : null,
  };
}

function summarise(v: Values, name: FieldName): string {
  switch (name) {
    case "delivery": return DELIVERY[v.delivery as keyof typeof DELIVERY] ?? "";
    case "notice": return NOTICE[v.notice as keyof typeof NOTICE] ?? "";
    case "time_off": return TIME_OFF[v.time_off as keyof typeof TIME_OFF] ?? "";
    case "start_date":
      return v.start_date && new Date(v.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    case "slots":
      return DAYS.map(([d, , long]) => {
        const t = TIMES.filter(([k]) => v.slots.includes(`${d}-${k}`)).map(([, l]) => l.toLowerCase());
        return t.length ? `${long} ${t.join(", ")}` : "";
      }).filter(Boolean).join(" · ");
    default: {
      const x = v[name];
      if (Array.isArray(x)) return x.join(", ");
      if (typeof x === "boolean") return x ? "Yes" : "No";
      return x ?? "";
    }
  }
}

export function TrainerForm() {
  const [v, setV] = useState<Values>(EMPTY);
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const [reference, setReference] = useState("");
  const [hasDraft, setHasDraft] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const submissionId = useRef("");
  const focusTarget = useRef<string | null>(null);

  // Only preferences are ever stored: no contact details, free text, links, CV, dates or consents.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
      if (!saved || Date.now() - saved.at > DRAFT_HOURS * 3_600_000) return sessionStorage.removeItem(DRAFT_KEY);
      setV((cur) => ({
        ...cur,
        delivery: saved.delivery in DELIVERY ? saved.delivery : "",
        skills: SKILLS.filter((s) => saved.skills?.includes(s)),
        slots: SLOTS.filter((s) => saved.slots?.includes(s)),
      }));
      setHasDraft(true);
    } catch {
      // Storage can be blocked or malformed. The form works without it.
    }
  }, []);

  const { delivery, skills, slots } = v;
  useEffect(() => {
    if (!delivery && !skills.length && !slots.length) return;
    const t = setTimeout(() => {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ delivery, skills, slots, at: Date.now() }));
        setHasDraft(true);
      } catch {
        // As above.
      }
    }, 500);
    return () => clearTimeout(t);
  }, [delivery, skills, slots]);

  useEffect(() => {
    const id = focusTarget.current;
    if (!id) return;
    focusTarget.current = null;
    if (id === "heading") {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "center" });
    } else if (id === "summary") summaryRef.current?.focus();
    else document.getElementById(fid(id))?.focus();
  });

  const set = (patch: Partial<Values>) => {
    setV((cur) => ({ ...cur, ...patch }));
    setErrors((cur) => {
      const next = { ...cur };
      for (const k of Object.keys(patch)) delete next[k as FieldName];
      return next;
    });
  };

  const goTo = (target: number, field?: string) => {
    focusTarget.current = field ?? "heading";
    setErrors({});
    setFailure("");
    setStep(target);
    setReached((r) => Math.max(r, target));
  };

  const stepErrors = (index: number): FieldErrors => {
    const { errors: found } = validateApplication(toPayload(v), STEPS[index].fields);
    if (index === 1 && !cv) found.cv = errors.cv ?? "Choose a PDF or DOCX.";
    return found;
  };

  const showErrors = (found: FieldErrors) => {
    focusTarget.current = "summary";
    setErrors(found);
  };

  const next = () => {
    const found = stepErrors(step);
    if (Object.keys(found).length) showErrors(found);
    else goTo(step + 1);
  };

  const chooseCv = async (file: File | undefined) => {
    setDragging(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const problem =
      file.size > MAX_CV_BYTES ? "File exceeds 4 MB."
      : detectCvKind(new Uint8Array(await file.arrayBuffer())) ? undefined
      : "Choose a PDF or DOCX.";
    setErrors((e) => ({ ...e, cv: problem }));
    if (!problem) setCv(file);
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // As above.
    }
    setHasDraft(false);
  };

  const submit = async () => {
    for (let i = 0; i < STEPS.length; i++) {
      const found = stepErrors(i);
      if (Object.keys(found).length) {
        setStep(i);
        showErrors(found);
        return;
      }
    }
    setSending(true);
    setFailure("");
    // Reused on retry, so a repeat after a dropped connection cannot create a second application.
    submissionId.current ||= crypto.randomUUID();
    const body = new FormData();
    body.set("submission_id", submissionId.current);
    body.set("payload", JSON.stringify(toPayload(v)));
    body.set("website", honeypotRef.current?.value ?? "");
    body.set("cv", cv!);
    try {
      const res = await fetch("/api/trainers/apply", { method: "POST", body });
      const result = (await res.json().catch(() => ({}))) as { reference?: string; error?: string; errors?: FieldErrors };
      if (res.ok) {
        clearDraft();
        setReference(result.reference ?? "");
        setV(EMPTY);
        setCv(null);
        focusTarget.current = "heading";
        return;
      }
      const found = result.errors ?? {};
      const names = Object.keys(found);
      if (names.length) {
        const at = STEPS.findIndex((s) => names.some((n) => (n === "cv" ? s.title === "Experience" : s.fields.includes(n as FieldName))));
        if (at >= 0) setStep(at);
        showErrors(found);
      }
      setFailure(result.error ?? "Submission failed. Your entries are still here. Try again.");
    } catch {
      setFailure("Submission failed. Your entries are still here. Try again.");
    } finally {
      setSending(false);
    }
  };

  if (reference) {
    return (
      <div className="soft-in py-6 text-center md:py-10">
        <CheckCircle2 size={44} strokeWidth={1.5} className="mx-auto text-matte-black" />
        <h3 ref={headingRef} tabIndex={-1} className="mt-5 text-3xl font-bold tracking-tight text-graphite outline-none">Application received</h3>
        <p className="mx-auto mt-3 max-w-md text-dark-steel">Thank you for applying. If you join the pool, a welcome email will come to the address you gave us.</p>
        <p className="mt-6 text-sm text-dark-steel">
          Your reference is <strong className="font-semibold tabular-nums text-graphite">{reference}</strong>. Quote it if you write to{" "}
          <a href="mailto:impact@tekforall.org" className="underline underline-offset-[3px]">impact@tekforall.org</a>.
        </p>
      </div>
    );
  }

  const text = (name: "full_name" | "email" | "phone" | "city" | "other_skills" | "linkedin_url" | "portfolio_url", props: React.InputHTMLAttributes<HTMLInputElement> = {}, help?: string) => (
    <input {...describe(fid(name), errors[name], help)} className="field" value={v[name]} onChange={(e) => set({ [name]: e.target.value })} {...props} />
  );
  const list = (name: "skills" | "audiences", value: string) => {
    const has = v[name].includes(value);
    const nextList = has ? v[name].filter((x) => x !== value) : value === "None yet" ? [value] : [...v[name].filter((x) => x !== "None yet"), value];
    set({ [name]: nextList, ...(name === "skills" && !nextList.includes("Other") ? { other_skills: "" } : {}) });
  };
  const toggleSlot = (slot: string) => set({ slots: v.slots.includes(slot) ? v.slots.filter((s) => s !== slot) : [...v.slots, slot] });
  const shownErrors = (Object.entries(errors) as [FieldName | "cv", string | undefined][]).filter(([, m]) => m);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (step < STEPS.length - 1) next();
        else submit();
      }}
    >
      {/* Progress */}
      <p className="mb-3 text-sm font-medium text-dark-steel font-ui md:hidden">Step {step + 1} of {STEPS.length}: {STEPS[step].title}</p>
      <ol className="mb-10 grid grid-cols-4 gap-2 md:gap-4">
        {STEPS.map((s, i) => {
          const canVisit = i <= reached && i !== step;
          return (
            <li key={s.title} aria-current={i === step ? "step" : undefined}>
              <button
                type="button"
                disabled={!canVisit}
                onClick={() => goTo(i)}
                className={`min-h-11 w-full border-t-[3px] pb-1 pt-3 text-left text-sm font-medium transition-colors font-ui ${
                  i <= step ? "border-matte-black text-graphite" : "border-pale-silver text-dark-steel"
                } ${canVisit ? "cursor-pointer hover:text-matte-black" : ""}`}
              >
                <span className="sr-only md:not-sr-only">
                  <span className="tabular-nums">{i + 1}</span>&ensp;{s.title}
                </span>
                {i < step && <Check size={14} className="ml-1.5 hidden align-[-2px] md:inline" aria-label="completed" />}
              </button>
            </li>
          );
        })}
      </ol>

      <h3 ref={headingRef} tabIndex={-1} className="mb-7 text-2xl font-bold tracking-tight text-graphite outline-none">{STEPS[step].title}</h3>

      {shownErrors.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="soft-in mb-8 rounded-[18px] border-2 border-matte-black p-5">
          <p className="flex items-center gap-2 font-medium text-graphite"><AlertCircle size={17} /> Please check {shownErrors.length === 1 ? "one answer" : `${shownErrors.length} answers`}</p>
          <ul className="mt-2 space-y-1 pl-[25px] text-sm">
            {shownErrors.map(([name, message]) => (
              <li key={name}>
                <a
                  href={`#${fid(name)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(fid(name))?.focus();
                  }}
                  className="underline underline-offset-[3px]"
                >
                  {LABELS[name]}
                </a>
                : {message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div key={step} className="soft-in grid gap-x-6 gap-y-7 md:grid-cols-2">
        {step === 0 && (
          <>
            <Field id={fid("full_name")} label="Full name" help="Your preferred professional name." error={errors.full_name}>
              {text("full_name", { autoComplete: "name", maxLength: 100 }, "help")}
            </Field>
            <Field id={fid("email")} label="Email" help="We will contact you here." error={errors.email}>
              {text("email", { type: "email", autoComplete: "email", maxLength: 200 }, "help")}
            </Field>
            <Field id={fid("phone")} label="Phone" help="Include the country code, for example +234." error={errors.phone}>
              {text("phone", { type: "tel", autoComplete: "tel", maxLength: 24 }, "help")}
            </Field>
            <Field id={fid("city")} label="City" help="Where you are based." error={errors.city}>
              {text("city", { autoComplete: "address-level2", maxLength: 80 }, "help")}
            </Field>
            <Field id={fid("state")} label="State" error={errors.state} className="md:col-span-2 md:max-w-[calc(50%-12px)]">
              <select {...describe(fid("state"), errors.state)} className="field" value={v.state} onChange={(e) => set({ state: e.target.value })}>
                <option value="" disabled>Choose your state or FCT</option>
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Group id={fid("delivery")} label="Delivery mode" error={errors.delivery}>
              <Choices id={fid("delivery")} type="radio" options={pairs(DELIVERY)} selected={[v.delivery]} invalid={!!errors.delivery} onToggle={(x) => set({ delivery: x })} />
            </Group>
            <Group id={fid("can_travel")} label="Willing to travel?" help="For in-person training." error={errors.can_travel}>
              <Choices id={fid("can_travel")} type="radio" options={YES_NO} selected={yesNo(v.can_travel)} invalid={!!errors.can_travel} onToggle={(x) => set({ can_travel: x === "yes" })} />
            </Group>
          </>
        )}

        {step === 1 && (
          <>
            <Group id={fid("skills")} label="Skills" help="Select all that apply." error={errors.skills} className="md:col-span-2">
              <Choices id={fid("skills")} type="checkbox" options={same(SKILLS)} selected={v.skills} invalid={!!errors.skills} onToggle={(x) => list("skills", x)} />
            </Group>
            {v.skills.includes("Other") && (
              <Field id={fid("other_skills")} label="Other skills" help="Separate skills with commas." error={errors.other_skills} className="soft-in md:col-span-2">
                {text("other_skills", { maxLength: 200 }, "help")}
              </Field>
            )}
            <Group id={fid("audiences")} label="Audiences taught" help="Select all that apply." error={errors.audiences} className="md:col-span-2">
              <Choices id={fid("audiences")} type="checkbox" options={same(AUDIENCES)} selected={v.audiences} invalid={!!errors.audiences} onToggle={(x) => list("audiences", x)} />
            </Group>
            <Field id={fid("years_experience")} label="Years of experience" help="Teaching or facilitation. Zero is welcome." error={errors.years_experience}>
              <input {...describe(fid("years_experience"), errors.years_experience, "help")} className="field" inputMode="numeric" maxLength={2} value={v.years_experience} onChange={(e) => set({ years_experience: e.target.value })} />
            </Field>
            <Field id={fid("teaching_example")} label="Teaching example" help={`Describe an activity and its outcome, or how you would approach one. Leave out names of learners. ${v.teaching_example.trim().length} of 50 to 800 characters.`} error={errors.teaching_example} className="md:col-span-2">
              <textarea {...describe(fid("teaching_example"), errors.teaching_example, "help")} className="field" maxLength={800} rows={5} value={v.teaching_example} onChange={(e) => set({ teaching_example: e.target.value })} />
            </Field>
            <Field id={fid("linkedin_url")} label="LinkedIn URL" optional error={errors.linkedin_url}>
              {text("linkedin_url", { type: "url", inputMode: "url", placeholder: "https://linkedin.com/in/your-name", maxLength: 300 })}
            </Field>
            <Field id={fid("portfolio_url")} label="Portfolio URL" optional error={errors.portfolio_url}>
              {text("portfolio_url", { type: "url", inputMode: "url", placeholder: "https://", maxLength: 300 })}
            </Field>
            <div className="md:col-span-2">
              <p className="field-label" id="trainer-cv-label">CV</p>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
                onDrop={(e) => { e.preventDefault(); chooseCv(e.dataTransfer.files[0]); }}
                className={`flex flex-col items-center gap-4 rounded-[18px] border p-6 text-center transition-colors sm:flex-row sm:text-left ${
                  dragging ? "border-matte-black bg-pale-silver/60" : cv ? "border-dark-steel bg-white" : "border-dashed border-dark-steel bg-soft-white"
                }`}
              >
                <span className="icon-tile">{cv ? <FileText size={21} strokeWidth={1.8} /> : <Upload size={21} strokeWidth={1.8} />}</span>
                <div className="min-w-0 flex-1" role="status">
                  <p className="truncate font-medium text-graphite">{dragging ? "Drop CV here" : cv ? cv.name : "Add your CV"}</p>
                  <p className="text-sm text-dark-steel">{cv ? `${size(cv.size)}. Ready to submit.` : "PDF or Word (.docx), up to 4 MB. Leave out ID numbers, date of birth and home address."}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" id={fid("cv")} aria-describedby={errors.cv ? "trainer-cv-label trainer-cv-error" : "trainer-cv-label"} onClick={() => fileRef.current?.click()} className="btn btn-sm btn-secondary">
                    {cv ? "Replace" : "Choose CV"}
                  </button>
                  {cv && <button type="button" onClick={() => setCv(null)} className="btn btn-sm btn-secondary">Remove</button>}
                </div>
                <input ref={fileRef} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => chooseCv(e.target.files?.[0])} />
              </div>
              <FieldError id="trainer-cv-error">{errors.cv}</FieldError>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Group id={fid("slots")} label="Available times" help="Select every slot that usually suits you. All times are West Africa Time." error={errors.slots} className="md:col-span-2">
              <table className="w-full border-separate border-spacing-1.5 text-sm font-ui sm:border-spacing-2">
                <thead>
                  <tr>
                    <td className="w-10 sm:w-14" />
                    {TIMES.map(([k, label, range]) => (
                      <th key={k} scope="col" className="pb-1 text-left font-medium text-graphite">
                        {label}
                        <span className="block text-xs font-normal text-dark-steel">{range}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map(([d, short, long], row) => (
                    <tr key={d}>
                      <th scope="row" className="text-left font-medium text-graphite"><abbr title={long} className="no-underline">{short}</abbr></th>
                      {TIMES.map(([t, label], col) => {
                        const slot = `${d}-${t}`;
                        const on = v.slots.includes(slot);
                        return (
                          <td key={t} className="p-0">
                            <label className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-graphite ${on ? "border-matte-black bg-matte-black text-white" : "border-pale-silver bg-soft-white hover:border-steel"}`}>
                              <input type="checkbox" id={row === 0 && col === 0 ? fid("slots") : undefined} checked={on} onChange={() => toggleSlot(slot)} className="sr-only" aria-label={`${long} ${label.toLowerCase()}`} />
                              {on && <Check size={17} aria-hidden="true" />}
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Group>
            <Field id={fid("hours_per_week")} label="Hours per week" help="A realistic commitment, from 1 to 40." error={errors.hours_per_week}>
              <input {...describe(fid("hours_per_week"), errors.hours_per_week, "help")} className="field" inputMode="numeric" maxLength={2} value={v.hours_per_week} onChange={(e) => set({ hours_per_week: e.target.value })} />
            </Field>
            <Field id={fid("notice")} label="Booking notice needed" help="The least notice you need before a session." error={errors.notice}>
              <select {...describe(fid("notice"), errors.notice, "help")} className="field" value={v.notice} onChange={(e) => set({ notice: e.target.value })}>
                <option value="" disabled>Choose a notice period</option>
                {pairs(NOTICE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <Group id={fid("employed")} label="Currently employed?" help="Helps us plan bookings." error={errors.employed}>
              <Choices id={fid("employed")} type="radio" options={YES_NO} selected={yesNo(v.employed)} invalid={!!errors.employed} onToggle={(x) => set({ employed: x === "yes", ...(x === "no" ? { time_off: "" } : {}) })} />
            </Group>
            {v.employed ? (
              <Group id={fid("time_off")} label="Can you get time off work?" help="For training bookings." error={errors.time_off} className="soft-in">
                <Choices id={fid("time_off")} type="radio" options={pairs(TIME_OFF)} selected={[v.time_off]} invalid={!!errors.time_off} onToggle={(x) => set({ time_off: x })} />
              </Group>
            ) : <div className="hidden md:block" />}
            <Field id={fid("start_date")} label="Earliest start date" help="The first day you could take a booking." error={errors.start_date}>
              <input {...describe(fid("start_date"), errors.start_date, "help")} type="date" className="field" value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} />
            </Field>
          </>
        )}

        {step === 3 && (
          <>
            <div className="space-y-6 md:col-span-2">
              {STEPS.slice(0, 3).map((s, i) => (
                <section key={s.title} aria-label={s.title} className="rounded-[18px] border border-pale-silver bg-soft-white p-5 md:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-base font-semibold text-graphite">{s.title}</h4>
                    <button type="button" onClick={() => goTo(i)} className="min-h-11 px-2 text-sm font-medium text-graphite underline underline-offset-[3px] font-ui">
                      Edit<span className="sr-only"> {s.title}</span>
                    </button>
                  </div>
                  <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                    {[...s.fields.map((f) => [LABELS[f], summarise(v, f), f] as const), ...(i === 1 && cv ? [["CV", `${cv.name}, ${size(cv.size)}`, "cv"] as const] : [])]
                      .filter(([, value]) => value)
                      .map(([label, value, key]) => (
                        <div key={key} className={key === "teaching_example" || key === "slots" ? "sm:col-span-2" : ""}>
                          <dt className="text-dark-steel">{label}</dt>
                          <dd className="break-words font-medium text-graphite">{value}</dd>
                        </div>
                      ))}
                  </dl>
                </section>
              ))}
            </div>
            <fieldset className="md:col-span-2" aria-describedby={errors.ai_consent ? "trainer-ai_consent-error" : undefined}>
              <legend className="field-label">Review preference</legend>
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { value: true, title: "AI-assisted review", body: "AI services from DeepSeek (China) and Anthropic (USA) read your CV and answers, and search the web for your public professional profile. Strong applications can be accepted straight away. A person decides all others. You are never rejected by AI." },
                  { value: false, title: "Human-only review", body: "A member of the Tek4All team reads your application. No AI and no profile search. This choice does not count against you, and it may take longer." },
                ].map((o, i) => (
                  <label key={o.title} className={`block cursor-pointer rounded-[18px] border p-5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-graphite ${v.ai_consent === o.value ? "border-matte-black shadow-[inset_0_0_0_1px_#0a0a0a]" : "border-pale-silver hover:border-steel"}`}>
                    <span className="flex items-center gap-3 font-medium text-graphite">
                      <input type="radio" name="trainer-review" id={i === 0 ? fid("ai_consent") : undefined} checked={v.ai_consent === o.value} onChange={() => set({ ai_consent: o.value })} className="h-5 w-5 accent-matte-black" />
                      {o.title}
                    </span>
                    <span className="mt-2 block text-sm leading-relaxed text-dark-steel">{o.body}</span>
                  </label>
                ))}
              </div>
              <FieldError id="trainer-ai_consent-error">{errors.ai_consent}</FieldError>
            </fieldset>
            <div className="space-y-2 md:col-span-2">
              <Consent id={fid("processing")} checked={v.processing} error={errors.processing} onChange={(c) => set({ processing: c })}>
                I agree to Tek4All using these details to handle my application, as set out in the{" "}
                <Link href="/privacy" target="_blank" className="font-medium underline underline-offset-[3px]">Privacy Policy</Link>.
              </Consent>
              <Consent id={fid("safeguarding")} checked={v.safeguarding} error={errors.safeguarding} onChange={(c) => set({ safeguarding: c })}>
                I agree to the Tek4All safeguarding policy and code of conduct.
              </Consent>
            </div>
          </>
        )}
      </div>

      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Website <input ref={honeypotRef} name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="mt-10 flex flex-col-reverse gap-3 border-t border-pale-silver pt-7 sm:flex-row sm:items-center">
        {step > 0 && (
          <button type="button" onClick={() => goTo(step - 1)} disabled={sending} className="btn btn-lg btn-secondary">
            <ArrowLeft size={16} /> Back
          </button>
        )}
        <button type="submit" disabled={sending} className="btn btn-lg btn-primary sm:ml-auto">
          {step < STEPS.length - 1 ? "Continue" : sending ? "Sending" : "Submit application"} <ArrowRight size={16} className="btn-arrow" />
        </button>
      </div>
      <div role="status">
        {failure && <p className="field-error soft-in mt-4"><AlertCircle size={14} /> {failure}</p>}
      </div>
      {hasDraft && (
        <p className="mt-5 text-[13px] text-dark-steel">
          Preferences saved for this tab. Personal details and CV are not saved.{" "}
          <button type="button" onClick={() => { clearDraft(); set({ delivery: "", skills: [], slots: [], other_skills: "" }); }} className="font-medium underline underline-offset-[3px]">Clear draft</button>
        </p>
      )}
    </form>
  );
}
