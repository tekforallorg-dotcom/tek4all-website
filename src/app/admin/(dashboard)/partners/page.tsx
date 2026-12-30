"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { PartnerLogo } from "@/lib/types";

export default function AdminPartnersPage() {
  const supabase = createClient();
  const [partners, setPartners] = useState<PartnerLogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PartnerLogo | null>(null);
  const [form, setForm] = useState({ name: "", logo_url: "", website_url: "", tier: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    const { data } = await supabase.from("partner_logos").select("*").order("sort_order");
    setPartners((data ?? []) as PartnerLogo[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("partner-logos").upload(path, file);
    if (!error) {
      const { data: u } = supabase.storage.from("partner-logos").getPublicUrl(path);
      setForm({ ...form, logo_url: u.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.logo_url.trim()) return;
    setSaving(true);
    const payload = { name: form.name, logo_url: form.logo_url, website_url: form.website_url || null, tier: form.tier || null };
    if (editing) {
      await supabase.from("partner_logos").update(payload).eq("id", editing.id);
    } else {
      const maxOrder = partners.length > 0 ? Math.max(...partners.map((p) => p.sort_order)) + 1 : 0;
      await supabase.from("partner_logos").insert({ ...payload, sort_order: maxOrder });
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm({ name: "", logo_url: "", website_url: "", tier: "" });
    fetch();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this partner?")) return;
    await supabase.from("partner_logos").delete().eq("id", id);
    fetch();
  };

  const handleEdit = (p: PartnerLogo) => {
    setEditing(p);
    setForm({ name: p.name, logo_url: p.logo_url, website_url: p.website_url || "", tier: p.tier || "" });
    setShowForm(true);
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Partners</h1>
          <p className="mt-2 text-dark-steel">Logos appear in the homepage partner slider.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ name: "", logo_url: "", website_url: "", tier: "" }); }} className="btn btn-primary btn-sm">
          <Plus size={16} /> Add Partner
        </button>
      </div>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-md rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "Add"} Partner</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Organisation name" className="field" />
              </div>
              <div>
                <label className="field-label">Logo</label>
                {form.logo_url && <div className="relative w-24 h-12 mb-2"><Image src={form.logo_url} alt="Preview" fill className="object-contain" /></div>}
                <input type="file" accept="image/*" onChange={handleUpload} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
              <div>
                <label className="field-label">Website (optional)</label>
                <input type="url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://..." className="field" />
              </div>
              <div>
                <label className="field-label">Tier (optional)</label>
                <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} className="field">
                  <option value="">No tier</option>
                  <option value="sponsor">Sponsor</option>
                  <option value="partner">Partner</option>
                  <option value="collaborator">Collaborator</option>
                  <option value="supporter">Supporter</option>
                </select>
              </div>
              <button onClick={handleSave} disabled={saving || !form.name.trim() || !form.logo_url.trim()} className="btn btn-primary w-full">
                {saving ? "Saving..." : editing ? "Update" : "Add Partner"}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : partners.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-dark-steel">No partners yet.</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {partners.map((p) => (
            <div key={p.id} className={`card flex flex-wrap items-center gap-4 p-5 ${!p.is_visible ? "[&>*:not(:last-child)]:opacity-50" : ""}`}>
              <div className="w-16 h-10 relative shrink-0">{p.logo_url && <Image src={p.logo_url} alt={p.name} fill className="object-contain" />}</div>
              <div className="min-w-[8rem] flex-1">
                <p className="text-sm font-medium text-graphite truncate">{p.name}</p>
                {p.tier && <p className="text-xs text-dark-steel capitalize">{p.tier}</p>}
              </div>
              <div className="ml-auto flex items-center gap-1">
                <button onClick={() => handleEdit(p)} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><Pencil size={17} /></button>
                <button onClick={() => handleDelete(p.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
