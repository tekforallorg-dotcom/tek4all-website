"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Choices, Consent, describe, Field, Group } from "@/components/forms/Field";
import { FormStatus } from "@/components/ui/FormStatus";
import { PHONE_RE, toInternational } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";
import { HOURS, PLACES, ROLES, TIMES_FREE } from "@/lib/volunteers";

const EMPTY = { name: "", email: "", phone: "", place: "", roles: [] as string[], free: [] as string[], hours: "", about: "", processing: false, safeguarding: false };
const same = (list: readonly string[]) => list.map((x) => [x, x] as const);
const toggle = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
type Errors = Partial<Record<keyof typeof EMPTY, string>>;

function check(v: typeof EMPTY): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2 || v.name.trim().length > 100) e.name = "Enter 2 to 100 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email.";
  if (!PHONE_RE.test(toInternational(v.phone))) e.phone = "Enter a valid phone number, for example 0803 000 0000.";
  if (!v.place) e.place = "Choose where you are.";
  if (!v.roles.length) e.roles = "Select at least one role.";
  if (!v.free.length) e.free = "Select at least one time.";
  if (!v.hours) e.hours = "Choose how many hours.";
  if (v.about.trim().length < 20 || v.about.trim().length > 500) e.about = "Enter 20 to 500 characters.";
  if (!v.processing) e.processing = "Please confirm application processing.";
  if (!v.safeguarding) e.safeguarding = "Please accept the safeguarding policy and code of conduct.";
  return e;
}

export function VolunteerForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = check(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`volunteer-${first}`)?.focus();
      return;
    }
    setStatus("loading");
    const { error } = await createClient().from("form_submissions").insert({
      form_type: "volunteer",
      data: { name: values.name.trim(), email: values.email.trim(), phone: toInternational(values.phone), place: values.place, roles: values.roles, free: values.free, hours: values.hours, about: values.about.trim() },
    });
    setStatus(error ? "error" : "success");
    if (!error) setValues(EMPTY);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 md:grid-cols-2">
      <Field id="volunteer-name" label="Full name" error={errors.name} className="md:col-span-2">
        <input {...describe("volunteer-name", errors.name)} className="field" autoComplete="name" maxLength={100} value={values.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field id="volunteer-email" label="Email" error={errors.email}>
        <input {...describe("volunteer-email", errors.email)} type="email" className="field" autoComplete="email" maxLength={200} value={values.email} onChange={(e) => set("email", e.target.value)} />
      </Field>
      <Field id="volunteer-phone" label="Phone" help="We use this to reach you when there is work. Outside Nigeria, include the country code." error={errors.phone}>
        <input {...describe("volunteer-phone", errors.phone, "help")} type="tel" className="field" autoComplete="tel" maxLength={24} value={values.phone} onChange={(e) => set("phone", e.target.value)} />
      </Field>
      <Field id="volunteer-place" label="Where are you based?" error={errors.place}>
        <select {...describe("volunteer-place", errors.place)} className="field" value={values.place} onChange={(e) => set("place", e.target.value)}>
          <option value="">Choose a state</option>
          {PLACES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </Field>
      <Group id="volunteer-hours" label="Hours a week you can give" help="The minimum is 4 hours a week, at times that suit you." error={errors.hours}>
        <Choices id="volunteer-hours" type="radio" options={same(HOURS)} selected={[values.hours]} invalid={!!errors.hours} onToggle={(x) => set("hours", x)} />
      </Group>
      <Group id="volunteer-roles" label="How would you like to help?" help="Select all that apply." error={errors.roles} className="md:col-span-2">
        <Choices id="volunteer-roles" type="checkbox" options={same(ROLES)} selected={values.roles} invalid={!!errors.roles} onToggle={(x) => set("roles", toggle(values.roles, x))} />
      </Group>
      <Group id="volunteer-free" label="When are you usually free?" help="Select all that apply." error={errors.free} className="md:col-span-2">
        <Choices id="volunteer-free" type="checkbox" options={same(TIMES_FREE)} selected={values.free} invalid={!!errors.free} onToggle={(x) => set("free", toggle(values.free, x))} />
      </Group>
      <Field id="volunteer-about" label="Tell us about yourself" help="Your experience, and why you would like to help." error={errors.about} className="md:col-span-2">
        <textarea {...describe("volunteer-about", errors.about, "help")} className="field" maxLength={500} value={values.about} onChange={(e) => set("about", e.target.value)} />
      </Field>
      <div className="space-y-2 md:col-span-2">
        <Consent id="volunteer-processing" checked={values.processing} error={errors.processing} onChange={(c) => set("processing", c)}>
          I agree to Tek4All using these details to handle my application, as set out in the{" "}
          <Link href="/privacy" target="_blank" className="font-medium underline underline-offset-[3px]">Privacy Policy</Link>.
        </Consent>
        <Consent id="volunteer-safeguarding" checked={values.safeguarding} error={errors.safeguarding} onChange={(c) => set("safeguarding", c)}>
          I agree to the Tek4All{" "}
          <Link href="/safeguarding" target="_blank" className="font-medium underline underline-offset-[3px]">Safeguarding Policy</Link> and{" "}
          <Link href="/code-of-conduct" target="_blank" className="font-medium underline underline-offset-[3px]">Code of Conduct</Link>.
        </Consent>
        <p className="field-help">
          If we approve your application, we email you our{" "}
          <Link href="/volunteer-agreement" target="_blank" className="font-medium underline underline-offset-[3px]">Volunteer Agreement</Link> to sign before you start.
        </p>
      </div>
      <div className="flex flex-col gap-4 md:col-span-2 md:flex-row md:items-center">
        <button type="submit" disabled={status === "loading"} className="btn btn-lg btn-primary">
          {status === "loading" ? "Sending" : "Send volunteer application"} <ArrowRight size={16} className="btn-arrow" />
        </button>
        <FormStatus status={status} success="Thank you for volunteering. We will email you with next steps." error="Submission failed. Your entries are still here. Try again." />
      </div>
    </form>
  );
}
