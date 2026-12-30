"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Consent, describe, Field } from "@/components/forms/Field";
import { FormStatus } from "@/components/ui/FormStatus";

const onHash = (change: () => void) => {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
};
const readToken = () => window.location.hash.match(/^#sign=([0-9a-f-]{36})$/i)?.[1] ?? "";

/** The signing form, shown only to someone who opened their private link. */
export function SignAgreement() {
  const token = useSyncExternalStore(onHash, readToken, () => "");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [adult, setAdult] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; agree?: string; adult?: string }>({});
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "signed" | "already">("idle");
  const [problem, setProblem] = useState("");

  if (!token) {
    return (
      <p className="mt-10 rounded-[18px] border border-graphite p-5 leading-relaxed text-graphite md:p-6">
        Approved volunteers sign with the private link in their welcome email. Not a volunteer yet?{" "}
        <Link href="/work-with-us#volunteer" className="font-medium underline underline-offset-[3px]">Apply here</Link>.
      </p>
    );
  }

  if (status === "signed" || status === "already") {
    return (
      <div role="status" className="soft-in mt-10 rounded-[18px] border border-graphite p-6 text-graphite md:p-8">
        <p className="flex items-center gap-3 text-xl font-bold tracking-tight"><CheckCircle2 size={24} className="shrink-0" /> {status === "signed" ? "Thank you. You have signed." : "You have already signed."}</p>
        <p className="mt-3 leading-relaxed">{status === "signed" ? "We have emailed you a record. Next, we will contact you to agree your role and your start." : "There is nothing more to do here. We will contact you about your role."}</p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = {
      name: name.trim().length < 2 ? "Enter your full name." : undefined,
      agree: agree ? undefined : "Please confirm that you agree.",
      adult: adult ? undefined : "If you are under 18, email impact@tekforall.org before you sign.",
    };
    setErrors(found);
    const first = (["name", "agree", "adult"] as const).find((k) => found[k]);
    if (first) return document.getElementById(`sign-${first}`)?.focus();
    setStatus("loading");
    try {
      const res = await fetch("/api/volunteers/sign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, name, agree, adult }) });
      const reply = (await res.json()) as { already?: boolean; error?: string };
      setProblem(reply.error ?? "");
      setStatus(res.ok ? (reply.already ? "already" : "signed") : "error");
    } catch {
      setProblem("");
      setStatus("error");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-10 rounded-[18px] border border-graphite p-5 md:p-8" aria-labelledby="sign-title">
      <h2 id="sign-title" className="text-2xl font-bold tracking-tight text-graphite">Sign the agreement</h2>
      <Field id="sign-name" label="Your full name" help="Typing your name here is your signature." error={errors.name} className="mt-6">
        <input {...describe("sign-name", errors.name, "help")} className="field" autoComplete="name" maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setErrors({ ...errors, name: undefined }); }} />
      </Field>
      <div className="mt-5 space-y-2">
        <Consent id="sign-agree" checked={agree} error={errors.agree} onChange={(c) => { setAgree(c); setErrors({ ...errors, agree: undefined }); }}>
          I have read this Volunteer Agreement, the Safeguarding Policy and the Code of Conduct. I agree to follow them, and I know how to report a concern.
        </Consent>
        <Consent id="sign-adult" checked={adult} error={errors.adult} onChange={(c) => { setAdult(c); setErrors({ ...errors, adult: undefined }); }}>
          I am 18 or older.
        </Consent>
      </div>
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center">
        <button type="submit" disabled={status === "loading"} className="btn btn-lg btn-primary">{status === "loading" ? "Signing" : "Sign agreement"}</button>
        <FormStatus status={status} success="" error={problem || "That was not sent. Check your connection and try again."} />
      </div>
    </form>
  );
}
