"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { SocialPost } from "@/lib/types";

export default function AdminSocialPage() {
  const supabase = createClient();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{ platform: "instagram" | "linkedin"; title: string; excerpt: string; image_url: string; external_url: string }>({ platform: "instagram", title: "", excerpt: "", image_url: "", external_url: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPosts = useCallback(async () => {
    const { data } = await supabase.from("social_posts").select("*").order("sort_order");
    setPosts((data ?? []) as SocialPost[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `social/${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("general").upload(path, file);
    if (!error) {
      const { data: u } = supabase.storage.from("general").getPublicUrl(path);
      setForm({ ...form, image_url: u.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.external_url.trim()) return;
    setSaving(true);
    const maxOrder = posts.length > 0 ? Math.max(...posts.map((p) => p.sort_order)) + 1 : 0;
    await supabase.from("social_posts").insert({ ...form, title: form.title || null, excerpt: form.excerpt || null, image_url: form.image_url || null, sort_order: maxOrder });
    setSaving(false);
    setShowForm(false);
    setForm({ platform: "instagram", title: "", excerpt: "", image_url: "", external_url: "" });
    fetchPosts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this post?")) return;
    await supabase.from("social_posts").delete().eq("id", id);
    fetchPosts();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Social Posts</h1>
          <p className="mt-2 text-dark-steel">Curate Instagram and LinkedIn posts for the homepage.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary btn-sm">
          <Plus size={16} /> Add Post
        </button>
      </div>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-md rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">Add Social Post</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Platform</label>
                <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as "instagram" | "linkedin" })} className="field">
                  <option value="instagram">Instagram</option>
                  <option value="linkedin">LinkedIn</option>
                </select>
              </div>
              <div>
                <label className="field-label">Post URL</label>
                <input type="url" value={form.external_url} onChange={(e) => setForm({ ...form, external_url: e.target.value })} placeholder="https://instagram.com/p/..." className="field" />
              </div>
              <div>
                <label className="field-label">Caption Excerpt (optional)</label>
                <textarea rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="field min-h-[88px]" />
              </div>
              <div>
                <label className="field-label">Screenshot/Image</label>
                {form.image_url && <div className="relative w-20 h-20 rounded-xl overflow-hidden mb-2"><Image src={form.image_url} alt="" fill className="object-cover" /></div>}
                <input type="file" accept="image/*" onChange={handleUpload} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
              <button onClick={handleSave} disabled={saving || !form.external_url.trim()} className="btn btn-primary w-full">{saving ? "Saving..." : "Add Post"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <div className="h-40 animate-pulse rounded-[22px] bg-white" /> : posts.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-dark-steel">No curated posts yet.</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {posts.map((post) => (
            <div key={post.id} className="card overflow-hidden p-0">
              <div className="relative aspect-square bg-light-gray">
                {post.image_url && <Image src={post.image_url} alt="" fill className="object-cover" />}
                <span className="absolute top-2 left-2 rounded-full bg-white px-3 py-1 font-ui text-xs font-medium capitalize text-graphite">{post.platform}</span>
              </div>
              <div className="flex flex-col items-start gap-3 p-4">
                <p className="line-clamp-1 w-full break-all text-sm text-dark-steel">{post.excerpt || post.external_url}</p>
                <button onClick={() => handleDelete(post.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
