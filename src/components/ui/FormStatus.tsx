import { AlertCircle, CheckCircle2 } from "lucide-react";

interface FormStatusProps {
  status: "idle" | "loading" | "success" | "error";
  success: string;
  error?: string;
  className?: string;
}

/** Stays mounted while empty so screen readers announce the change. */
export function FormStatus({ status, success, error = "Something went wrong. Please try again.", className = "" }: FormStatusProps) {
  const done = status === "success";
  return (
    <div role="status" className={className}>
      {(done || status === "error") && (
        <p className="soft-in flex items-start gap-2 text-sm font-medium font-ui">
          {done ? <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> : <AlertCircle size={17} className="mt-0.5 shrink-0" />}
          {done ? success : error}
        </p>
      )}
    </div>
  );
}
