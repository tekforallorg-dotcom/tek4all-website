import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="field-error soft-in">
      <AlertCircle size={14} aria-hidden="true" /> {children}
    </p>
  );
}

/** Links a control to its help and error text. Spread onto the input. */
export function describe(id: string, error?: string, help?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  } as const;
}

interface FieldProps {
  id: string;
  label: string;
  help?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ id, label, help, error, optional, className = "", children }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label} {optional && <span className="font-normal text-dark-steel">(optional)</span>}
      </label>
      {children}
      {help && <p id={`${id}-help`} className="field-help">{help}</p>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

/** A labelled set of chips or radios. The first control carries the id so error links can focus it. */
export function Group({ id, label, help, error, className = "", children }: Omit<FieldProps, "optional">) {
  return (
    <fieldset className={className} aria-describedby={describe(id, error, help)["aria-describedby"]}>
      <legend className="field-label">{label}</legend>
      {children}
      {help && <p id={`${id}-help`} className="field-help">{help}</p>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  );
}

interface ChoiceProps {
  id: string;
  type: "radio" | "checkbox";
  options: readonly (readonly [value: string, label: string])[];
  selected: string[];
  invalid?: boolean;
  onToggle: (value: string) => void;
}

export function Choices({ id, type, options, selected, invalid, onToggle }: ChoiceProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([value, label], i) => (
        <label key={value} className="chip">
          <input
            type={type}
            id={i === 0 ? id : undefined}
            name={id}
            value={value}
            checked={selected.includes(value)}
            onChange={() => onToggle(value)}
            aria-invalid={invalid || undefined}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  );
}

interface ConsentProps {
  id: string;
  checked: boolean;
  error?: string;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

export function Consent({ id, checked, error, onChange, children }: ConsentProps) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 py-1.5 text-[15px] leading-relaxed text-graphite">
        <input
          type="checkbox"
          {...describe(id, error)}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-matte-black"
        />
        <span>{children}</span>
      </label>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
