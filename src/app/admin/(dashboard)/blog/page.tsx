"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Eye, EyeOff, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { BlogPost } from "@/lib/types";

export default function AdminBlogPage() {
  const supabase = createClient();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [form, setForm] = useState({ title: "", slug: "", excerpt: "", body: "", cover_image_url: "", read_time: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPosts = useCallback(async () => {
    const { data } = await supabase.from("blog_posts").select("*").order("created_at", { ascending: false });
    setPosts((data ?? []) as BlogPost[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("blog").upload(path, file);
    if (!error) {
      const { data: u } = supabase.storage.from("blog").getPublicUrl(path);
      setForm({ ...form, cover_image_url: u.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async (publish: boolean) => {
    if (!form.title.trim()) return;
    setSaving(true);
    const slug = form.slug || slugify(form.title);
    const payload = {
      title: form.title, slug, excerpt: form.excerpt || null, body: form.body || null,
      cover_image_url: form.cover_image_url || null, read_time: form.read_time || null,
      status: publish ? "published" as const : "draft" as const,
      published_at: publish ? new Date().toISOString() : null,
    };
    if (editing) {
      await supabase.from("blog_posts").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("blog_posts").insert(payload);
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm({ title: "", slug: "", excerpt: "", body: "", cover_image_url: "", read_time: "" });
    fetchPosts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    await supabase.from("blog_posts").delete().eq("id", id);
    fetchPosts();
  };

  const handleEdit = (p: BlogPost) => {
    setEditing(p);
    setForm({ title: p.title, slug: p.slug, excerpt: p.excerpt || "", body: p.body || "", cover_image_url: p.cover_image_url || "", read_time: p.read_time || "" });
    setShowForm(true);
  };

  const togglePublish = async (post: BlogPost) => {
    const newStatus = post.status === "published" ? "draft" : "published";
    await supabase.from("blog_posts").update({
      status: newStatus,
      published_at: newStatus === "published" ? new Date().toISOString() : null,
    }).eq("id", post.id);
    fetchPosts();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Blog Posts</h1>
          <p className="mt-2 text-dark-steel">Create and manage blog content.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ title: "", slug: "", excerpt: "", body: "", cover_image_url: "", read_time: "" }); }} className="btn btn-primary btn-sm">
          <Plus size={16} /> New Post
        </button>
      </div>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-2xl rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "New"} Blog Post</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Title</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} className="field" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Slug</label>
                  <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="field" />
                </div>
                <div>
                  <label className="field-label">Read Time</label>
                  <input type="text" value={form.read_time} onChange={(e) => setForm({ ...form, read_time: e.target.value })} placeholder="e.g., 3 min read" className="field" />
                </div>
              </div>
              <div>
                <label className="field-label">Excerpt</label>
                <textarea rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Short summary for cards" className="field min-h-[88px]" />
              </div>
              <div>
                <label className="field-label">Body</label>
                <textarea rows={10} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write your post content here..." className="field font-mono" />
              </div>
              <div>
                <label className="field-label">Featured Image</label>
                {form.cover_image_url && <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-2"><Image src={form.cover_image_url} alt="Cover" fill className="object-cover" /></div>}
                <input type="file" accept="image/*" onChange={handleUpload} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
              <div className="flex gap-3">
                <button onClick={() => handleSave(false)} disabled={saving || !form.title.trim()} className="btn btn-secondary flex-1">
                  {saving ? "Saving..." : "Save Draft"}
                </button>
                <button onClick={() => handleSave(true)} disabled={saving || !form.title.trim()} className="btn btn-primary flex-1">
                  {saving ? "Publishing..." : "Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : posts.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-dark-steel">No blog posts yet.</p></div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-5">
              <div className="w-16 h-12 rounded-lg overflow-hidden bg-light-gray shrink-0 relative">
                {post.cover_image_url && <Image src={post.cover_image_url} alt="" fill className="object-cover" />}
              </div>
              <div className="min-w-[10rem] flex-1">
                <p className="text-sm font-medium text-graphite truncate">{post.title}</p>
                <p className="text-xs text-dark-steel">{post.published_at ? new Date(post.published_at).toLocaleDateString() : "Draft"}</p>
              </div>
              <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium capitalize font-ui ${post.status === "published" ? "bg-graphite text-white border-graphite" : "bg-white text-dark-steel border-pale-silver"}`}>
                {post.status}
              </span>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button onClick={() => togglePublish(post)} className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite" title={post.status === "published" ? "Unpublish" : "Publish"} aria-label={post.status === "published" ? "Unpublish" : "Publish"}>
                  {post.status === "published" ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
                <button onClick={() => handleEdit(post)} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><Pencil size={17} /></button>
                <button onClick={() => handleDelete(post.id)} className="btn btn-secondary btn-sm px-4"><Trash2 size={15} aria-hidden="true" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
