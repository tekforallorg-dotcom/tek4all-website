"use client";

import { useState, useEffect, useCallback } from "react";
import { Mail, Handshake, Heart, Users, Check, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { FormSubmission } from "@/lib/types";

const TABS = [
  { type: "all", label: "All", icon: Mail },
  { type: "contact", label: "Contact", icon: Mail },
  { type: "partnership", label: "Partnership", icon: Handshake },
  { type: "volunteer", label: "Volunteer", icon: Heart },
  { type: "newsletter", label: "Newsletter", icon: Users },
];

export default function AdminFormsPage() {
  const supabase = createClient();
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    let query = supabase.from("form_submissions").select("*").order("created_at", { ascending: false });
    if (filter !== "all") query = query.eq("form_type", filter);
    const { data } = await query;
    setSubmissions((data ?? []) as FormSubmission[]);
    setLoading(false);
  }, [supabase, filter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const markRead = async (id: string) => {
    await supabase.from("form_submissions").update({ is_read: true }).eq("id", id);
    fetchData();
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-graphite md:text-3xl">Form Submissions</h1>
        <p className="mt-2 text-dark-steel">Contact, partnership, volunteer, and newsletter submissions.</p>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map((tab) => (
          <button key={tab.type} onClick={() => { setFilter(tab.type); setLoading(true); }} aria-pressed={filter === tab.type} className="chip">
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : submissions.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-dark-steel">No submissions yet.</p></div>
      ) : (
        <div className="space-y-2">
          {submissions.map((sub) => (
            <div key={sub.id} className="card overflow-hidden p-0">
              <button onClick={() => setExpanded(expanded === sub.id ? null : sub.id)} aria-expanded={expanded === sub.id} className="flex min-h-16 w-full cursor-pointer items-center gap-4 px-5 py-3 text-left">
                <span className="rounded-full border border-pale-silver bg-soft-white px-3 py-1 font-ui text-xs font-medium capitalize text-graphite">
                  {sub.form_type}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm text-graphite ${sub.is_read ? "" : "font-semibold"}`}>
                    {(sub.data as Record<string, string>).name || (sub.data as Record<string, string>).email || "Submission"}
                  </p>
                  <p className="text-xs text-dark-steel">{new Date(sub.created_at).toLocaleString()}</p>
                </div>
                {!sub.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-graphite"><span className="sr-only">Unread</span></span>}
                <ChevronDown size={16} className={`shrink-0 text-dark-steel transition-transform duration-200 ${expanded === sub.id ? "rotate-180" : ""}`} />
              </button>
              {expanded === sub.id && (
                <div className="soft-in border-t border-pale-silver px-5 pb-5 pt-4">
                  <div className="space-y-2">
                    {Object.entries(sub.data as Record<string, string>).map(([key, value]) => (
                      <div key={key}>
                        <span className="text-xs text-dark-steel capitalize">{key.replace(/_/g, " ")}</span>
                        <p className="text-sm text-graphite">{Array.isArray(value) ? value.join(", ") : value}</p>
                      </div>
                    ))}
                  </div>
                  {!sub.is_read && (
                    <button onClick={() => markRead(sub.id)} className="btn btn-secondary btn-sm mt-5">
                      <Check size={15} /> Mark as read
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
