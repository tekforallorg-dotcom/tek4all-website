"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Check } from "lucide-react";
import type { Connection } from "@/lib/connections";
import { testConnections } from "./actions";

export function Connections() {
  const [results, setResults] = useState<Connection[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  const check = () =>
    start(async () => {
      setFailed(false);
      try {
        setResults(await testConnections());
      } catch {
        setFailed(true);
      }
    });

  return (
    <section className="card mt-10 !p-5" aria-labelledby="connections-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="connections-title" className="text-lg text-graphite">Connections</h2>
          <p className="mt-1 text-sm text-dark-steel">Asks each service one small question. No email is sent.</p>
        </div>
        <button type="button" onClick={check} disabled={pending} className="btn btn-sm btn-secondary">
          {pending ? "Checking" : "Check now"}
        </button>
      </div>
      <div aria-live="polite">
        {failed && <p className="mt-4 text-sm text-graphite">The check could not run. Refresh and try again.</p>}
        {results && (
          <ul className="soft-in mt-4 divide-y divide-pale-silver border-t border-pale-silver">
            {results.map((r) => (
              <li key={r.name} className="flex gap-3 py-3 text-sm">
                {r.ok ? <Check size={18} className="mt-0.5 shrink-0" aria-hidden /> : <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />}
                <div>
                  <p className="font-medium text-graphite">{r.name}: {r.ok ? "working" : "needs attention"}</p>
                  <p className="text-dark-steel">{r.job}. {r.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
