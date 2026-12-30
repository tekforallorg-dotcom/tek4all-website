"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, GripVertical, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { TeamMember } from "@/lib/types";

export default function AdminTeamPage() {
  const supabase = createClient();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [form, setForm] = useState({ name: "", role: "", image_url: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(async () => {
    const { data } = await supabase.from("team_members").select("*").order("sort_order");
    setMembers((data ?? []) as TeamMember[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("team-photos").upload(path, file);
    if (!error) {
      const { data: urlData } = supabase.storage.from("team-photos").getPublicUrl(path);
      setForm({ ...form, image_url: urlData.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.role.trim()) return;
    setSaving(true);
    if (editing) {
      await supabase.from("team_members").update({ name: form.name, role: form.role, image_url: form.image_url || null }).eq("id", editing.id);
    } else {
      const maxOrder = members.length > 0 ? Math.max(...members.map((m) => m.sort_order)) + 1 : 0;
      await supabase.from("team_members").insert({ name: form.name, role: form.role, image_url: form.image_url || null, sort_order: maxOrder });
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm({ name: "", role: "", image_url: "" });
    fetchMembers();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this team member?")) return;
    await supabase.from("team_members").delete().eq("id", id);
    fetchMembers();
  };

  const handleEdit = (member: TeamMember) => {
    setEditing(member);
    setForm({ name: member.name, role: member.role, image_url: member.image_url || "" });
    setShowForm(true);
  };

  const handleToggleVisibility = async (member: TeamMember) => {
    await supabase.from("team_members").update({ is_visible: !member.is_visible }).eq("id", member.id);
    fetchMembers();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Team Members</h1>
          <p className="mt-2 text-dark-steel">Manage who appears on the About page.</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); setForm({ name: "", role: "", image_url: "" }); }}
          className="btn btn-primary btn-sm"
        >
          <Plus size={16} /> Add Member
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-md rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "Add"} Team Member</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="field" />
              </div>
              <div>
                <label className="field-label">Role</label>
                <input type="text" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Job title" className="field" />
              </div>
              <div>
                <label className="field-label">Photo</label>
                {form.image_url && (
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden mb-2">
                    <Image src={form.image_url} alt="Preview" fill className="object-cover" />
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleUpload} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
              <button onClick={handleSave} disabled={saving || !form.name.trim() || !form.role.trim()} className="btn btn-primary w-full">
                {saving ? "Saving..." : editing ? "Update" : "Add Member"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : members.length === 0 ? (
        <div className="card py-14 text-center">
          <p className="text-dark-steel">No team members yet. Click &ldquo;Add Member&rdquo; to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((member) => (
            <div key={member.id} className={`card flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-5 ${!member.is_visible ? "[&>*:not(:last-child)]:opacity-50" : ""}`}>
              <GripVertical size={16} className="text-steel cursor-grab shrink-0" />
              <div className="w-10 h-10 rounded-full overflow-hidden bg-light-gray shrink-0">
                {member.image_url ? (
                  <Image src={member.image_url} alt={member.name} width={40} height={40} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-dark-steel text-xs font-bold">{member.name.charAt(0)}</div>
                )}
              </div>
              <div className="min-w-[9rem] flex-1">
                <p className="text-sm font-medium text-graphite truncate">{member.name}</p>
                <p className="text-xs text-dark-steel">{member.role}</p>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <button onClick={() => handleToggleVisibility(member)} className="btn btn-sm px-4 text-dark-steel hover:bg-light-gray hover:text-graphite">
                  {member.is_visible ? "Hide" : "Show"}
                </button>
                <button onClick={() => handleEdit(member)} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite">
                  <Pencil size={17} />
                </button>
                <button onClick={() => handleDelete(member.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
