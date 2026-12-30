"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Eye, EyeOff, Star, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Programme } from "@/lib/types";
import { PROGRAMME_CATEGORIES } from "@/lib/types";

const EMPTY = { title: "", slug: "", category: "Schools & Youth", short_description: "", body: "", cover_image_url: "", who_it_serves: "", outcomes: "" };

export default function AdminProgrammesPage() {
  const supabase = createClient();
  const [items, setItems] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Programme | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const { data } = await supabase.from("programmes").select("*").order("sort_order");
    setItems((data ?? []) as Programme[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("programmes").upload(path, file);
    if (!error) {
      const { data: u } = supabase.storage.from("programmes").getPublicUrl(path);
      setForm({ ...form, cover_image_url: u.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const slug = form.slug || slugify(form.title);
    const payload = { title: form.title, slug, category: form.category, short_description: form.short_description || null, body: form.body || null, cover_image_url: form.cover_image_url || null, who_it_serves: form.who_it_serves || null, outcomes: form.outcomes || null };
    if (editing) {
      await supabase.from("programmes").update(payload).eq("id", editing.id);
    } else {
      const maxOrder = items.length > 0 ? Math.max(...items.map((p) => p.sort_order)) + 1 : 0;
      await supabase.from("programmes").insert({ ...payload, sort_order: maxOrder });
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY);
    fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this programme?")) return;
    await supabase.from("programmes").delete().eq("id", id);
    fetchData();
  };

  const handleEdit = (p: Programme) => {
    setEditing(p);
    setForm({ title: p.title, slug: p.slug, category: p.category, short_description: p.short_description || "", body: p.body || "", cover_image_url: p.cover_image_url || "", who_it_serves: p.who_it_serves || "", outcomes: p.outcomes || "" });
    setShowForm(true);
  };

  const toggleFeatured = async (p: Programme) => {
    await supabase.from("programmes").update({ is_featured: !p.is_featured }).eq("id", p.id);
    fetchData();
  };

  const togglePublish = async (p: Programme) => {
    await supabase.from("programmes").update({ is_published: !p.is_published }).eq("id", p.id);
    fetchData();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Programmes</h1>
          <p className="mt-2 text-dark-steel">Manage programme pages and content.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm(EMPTY); }} className="btn btn-primary btn-sm">
          <Plus size={16} /> Add Programme
        </button>
      </div>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-2xl rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "Add"} Programme</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="-mx-1 max-h-[70vh] space-y-4 overflow-y-auto px-1 pb-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Title</label>
                  <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} className="field" />
                </div>
                <div>
                  <label className="field-label">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="field">
                    {PROGRAMME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label">Short Description</label>
                <textarea rows={2} value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="field min-h-[88px]" />
              </div>
              <div>
                <label className="field-label">Full Content</label>
                <textarea rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="field font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Who It Serves</label>
                  <input type="text" value={form.who_it_serves} onChange={(e) => setForm({ ...form, who_it_serves: e.target.value })} className="field" />
                </div>
                <div>
                  <label className="field-label">Outcomes</label>
                  <input type="text" value={form.outcomes} onChange={(e) => setForm({ ...form, outcomes: e.target.value })} className="field" />
                </div>
              </div>
              <div>
                <label className="field-label">Cover Image</label>
                {form.cover_image_url && <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-2"><Image src={form.cover_image_url} alt="" fill className="object-cover" /></div>}
                <input type="file" accept="image/*" onChange={handleUpload} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
            </div>
            <button onClick={handleSave} disabled={saving || !form.title.trim()} className="btn btn-primary w-full mt-4">
              {saving ? "Saving..." : editing ? "Update" : "Add Programme"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : (
        <div className="space-y-2">
          {items.map((p) => (
            <div key={p.id} className={`card flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-5 ${!p.is_published ? "[&>*:not(:last-child)]:opacity-50" : ""}`}>
              <div className="w-12 h-8 rounded-lg overflow-hidden bg-light-gray shrink-0 relative">
                {p.cover_image_url && <Image src={p.cover_image_url} alt="" fill className="object-cover" />}
              </div>
              <div className="min-w-[10rem] flex-1">
                <p className="text-sm font-medium text-graphite truncate">{p.title}</p>
                <p className="text-xs text-dark-steel">{p.category}</p>
              </div>
              {p.is_featured && <Star size={14} className="fill-graphite text-graphite shrink-0" />}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button onClick={() => toggleFeatured(p)} className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite" title="Toggle featured" aria-label="Toggle featured" aria-pressed={p.is_featured}><Star size={17} /></button>
                <button onClick={() => togglePublish(p)} title={p.is_published ? "Unpublish" : "Publish"} aria-label={p.is_published ? "Unpublish" : "Publish"} className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite">{p.is_published ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                <button onClick={() => handleEdit(p)} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><Pencil size={17} /></button>
                <button onClick={() => handleDelete(p.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
