"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ImpactStat } from "@/lib/types";

export default function AdminStatsPage() {
  const supabase = createClient();
  const [stats, setStats] = useState<ImpactStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ImpactStat | null>(null);
  const [form, setForm] = useState({ label: "", value: "" });
  const [saving, setSaving] = useState(false);

  const fetchStats = useCallback(async () => {
    const { data } = await supabase.from("impact_stats").select("*").order("sort_order");
    setStats((data ?? []) as ImpactStat[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const handleSave = async () => {
    if (!form.label.trim() || !form.value.trim()) return;
    setSaving(true);
    if (editing) {
      await supabase.from("impact_stats").update({ label: form.label, value: form.value }).eq("id", editing.id);
    } else {
      const maxOrder = stats.length > 0 ? Math.max(...stats.map((s) => s.sort_order)) + 1 : 0;
      await supabase.from("impact_stats").insert({ label: form.label, value: form.value, sort_order: maxOrder });
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm({ label: "", value: "" });
    fetchStats();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this stat?")) return;
    await supabase.from("impact_stats").delete().eq("id", id);
    fetchStats();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Impact Stats</h1>
          <p className="mt-2 text-dark-steel">Results shown across the site.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ label: "", value: "" }); }} className="btn btn-primary btn-sm">
          <Plus size={16} /> Add Stat
        </button>
      </div>

      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-dark-steel">
        The homepage shows four results: Community Members, Children &amp; Youth Reached, People Trained and Women Trained. Keep those labels as they are. The others appear on the About page and in the chat assistant, so removing one here removes it there too.
      </p>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-sm rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "Add"} Stat</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Value</label>
                <input type="text" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="e.g., 1,850+" className="field" />
              </div>
              <div>
                <label className="field-label">Label</label>
                <input type="text" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="e.g., Community Members" className="field" />
              </div>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary w-full">{saving ? "Saving..." : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <div className="h-40 animate-pulse rounded-[22px] bg-white" /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div key={stat.id} className="card p-6">
              <p className="text-3xl font-bold font-heading text-graphite">{stat.value}</p>
              <p className="text-sm text-dark-steel mt-1">{stat.label}</p>
              <div className="flex gap-1 mt-3">
                <button onClick={() => { setEditing(stat); setForm({ label: stat.label, value: stat.value }); setShowForm(true); }} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><Pencil size={17} /></button>
                <button onClick={() => handleDelete(stat.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
