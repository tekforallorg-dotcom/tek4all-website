"use client";

import { useState, type FormEvent, type InvalidEvent } from "react";
import { describe, Field } from "@/components/forms/Field";
import { FormStatus } from "@/components/ui/FormStatus";
import { createClient } from "@/lib/supabase/client";

const EMPTY = { name: "", email: "", phone: "", message: "" };
type FieldName = keyof typeof EMPTY;

const FIELDS: {
  name: FieldName;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}[] = [
  { name: "name", label: "Your full name", type: "text", autoComplete: "name", required: true },
  { name: "email", label: "Your email address", type: "email", autoComplete: "email", required: true },
  { name: "phone", label: "Your phone number", type: "tel", autoComplete: "tel" },
  { name: "message", label: "Tell us about your partnership interest" },
];

export function PartnershipForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const supabase = createClient();
      const { error } = await supabase.from("form_submissions").insert({
        form_type: "partnership",
        data: form,
      });
      if (error) throw error;
      setStatus("success");
      setForm(EMPTY);
    } catch {
      setStatus("error");
    }
  };

  const update = (name: FieldName, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (status !== "loading") setStatus("idle");
  };

  // Cancelling the native bubble also cancels the browser's focus move, so it is done here.
  const showError = (name: FieldName, e: InvalidEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.preventDefault();
    const field = e.currentTarget;
    const message = field.validationMessage;
    setErrors((prev) => ({ ...prev, [name]: message }));
    if (field.form?.querySelector(":invalid") === field) field.focus();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {FIELDS.map(({ name, label, type, required, ...rest }) => {
        const id = `partnership-${name}`;
        const error = errors[name];
        const shared = {
          ...rest,
          ...describe(id, error),
          name,
          required,
          value: form[name],
          className: "field",
        };
        return (
          <Field key={name} id={id} label={label} error={error} optional={!required}>
            {type ? (
              <input
                {...shared}
                type={type}
                onChange={(e) => update(name, e.target.value)}
                onInvalid={(e) => showError(name, e)}
              />
            ) : (
              <textarea
                {...shared}
                rows={4}
                onChange={(e) => update(name, e.target.value)}
                onInvalid={(e) => showError(name, e)}
              />
            )}
          </Field>
        );
      })}
      <div>
        <button type="submit" disabled={status === "loading"} className="btn btn-lg btn-primary w-full">
          {status === "loading" ? "Submitting..." : "Submit Partnership Enquiry"}
        </button>
        <FormStatus className="[&>p]:mt-4" status={status} success="Thank you! We'll be in touch." />
      </div>
    </form>
  );
}
