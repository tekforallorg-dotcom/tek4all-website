"use client";

import { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import type { CaseResult } from "@/lib/trainers/benchmark";
import { testEngine } from "./actions";

/** Runs made-up applicants with known right answers, so the owner can see that the engine still judges as asked. */
export function EngineTest({ cases }: { cases: { id: string; label: string }[] }) {
  const [results, setResults] = useState<Record<string, CaseResult | "failed">>({});
  const [running, setRunning] = useState(false);
  const done = Object.values(results);
  const passed = done.filter((r) => r !== "failed" && r.pass).length;

  async function start() {
    setRunning(true);
    setResults({});
    for (const { id } of cases) {
      const r = await testEngine(id).catch(() => null);
      setResults((cur) => ({ ...cur, [id]: r ?? "failed" }));
    }
    setRunning(false);
  }

  return (
    <section className="card mt-10 !p-5" aria-labelledby="engine-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="engine-title" className="text-lg text-graphite">Test the engine</h2>
          <p className="mt-1 max-w-2xl text-sm text-dark-steel">Scores {cases.length} made-up applicants whose right answer is already known. Nothing is saved and no email is sent. It takes a few minutes.</p>
        </div>
        <button type="button" onClick={start} disabled={running} className="btn btn-sm btn-secondary">{running ? `Testing ${done.length + 1} of ${cases.length}` : "Run the test"}</button>
      </div>
      {done.length > 0 && (
        <div className="soft-in mt-4 border-t border-pale-silver">
          <p role="status" className="py-3 text-sm font-medium text-graphite">{passed} of {done.length} as expected{running ? " so far" : ""}</p>
          <ul className="divide-y divide-pale-silver border-t border-pale-silver">
            {cases.filter((c) => results[c.id]).map((c) => {
              const r = results[c.id];
              const ok = r !== "failed" && r.pass;
              return (
                <li key={c.id} className="flex gap-3 py-3 text-sm">
                  {ok ? <Check size={18} className="mt-0.5 shrink-0" aria-label="As expected" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" aria-label="Not as expected" />}
                  <div>
                    <p className="font-medium text-graphite">{c.label}</p>
                    <p className="text-dark-steel">
                      {r === "failed" ? "The test could not run." : `${r.got}${r.score === null ? "" : `. Score ${r.score}, confidence ${r.confidence}%`}. Expected: ${r.expected}.`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
