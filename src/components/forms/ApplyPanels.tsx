"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { TrainerForm } from "@/components/forms/TrainerForm";
import { VolunteerForm } from "@/components/forms/VolunteerForm";

const PANELS = [
  { id: "trainer-pool", title: "Join our trainer pool", detail: "Four short steps and your CV", Form: TrainerForm },
  { id: "volunteer", title: "Volunteer", detail: "One short form", Form: VolunteerForm },
];

export function ApplyPanels() {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (!PANELS.some((p) => p.id === id)) return;
      setOpen(id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  return (
    <div className="space-y-4">
      {PANELS.map(({ id, title, detail, Form }) => {
        const expanded = open === id;
        return (
          <section key={id} id={id} className="scroll-mt-24 rounded-[28px] border border-pale-silver bg-white shadow-soft">
            <h2>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`${id}-form`}
                onClick={() => setOpen(expanded ? null : id)}
                className="group flex w-full cursor-pointer items-center gap-4 rounded-[28px] px-5 py-7 text-left md:px-10 md:py-9"
              >
                <span className="flex-1">
                  <span className="block text-2xl font-bold tracking-tight text-graphite md:text-[2rem]">{title}</span>
                  <span className="mt-1.5 block text-base font-normal tracking-normal text-dark-steel font-body">{detail}</span>
                </span>
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${expanded ? "border-matte-black bg-matte-black text-white" : "border-pale-silver text-graphite group-hover:border-steel"}`}>
                  <Plus size={20} className={`transition-transform duration-200 ${expanded ? "rotate-45" : ""}`} />
                </span>
              </button>
            </h2>
            {/* Hidden rather than unmounted, so answers survive closing the panel. */}
            <div id={`${id}-form`} hidden={!expanded} className="soft-in border-t border-pale-silver px-5 py-8 md:px-10 md:py-10">
              <Form />
            </div>
          </section>
        );
      })}
    </div>
  );
}
