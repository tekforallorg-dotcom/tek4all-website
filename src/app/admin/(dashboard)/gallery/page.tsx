"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Pencil, Trash2, ImageIcon, Eye, EyeOff, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { GalleryAlbum } from "@/lib/types";

export default function AdminGalleryPage() {
  const supabase = createClient();
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GalleryAlbum | null>(null);
  const [form, setForm] = useState({ title: "", slug: "", description: "", cover_image_url: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchAlbums = useCallback(async () => {
    const { data } = await supabase.from("gallery_albums").select("*").order("sort_order");
    setAlbums((data ?? []) as GalleryAlbum[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchAlbums(); }, [fetchAlbums]);

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `covers/${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("gallery").upload(path, file);
    if (!error) {
      const { data: u } = supabase.storage.from("gallery").getPublicUrl(path);
      setForm({ ...form, cover_image_url: u.publicUrl });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const slug = form.slug || slugify(form.title);
    const payload = { title: form.title, slug, description: form.description || null, cover_image_url: form.cover_image_url || null };
    if (editing) {
      await supabase.from("gallery_albums").update(payload).eq("id", editing.id);
    } else {
      const maxOrder = albums.length > 0 ? Math.max(...albums.map((a) => a.sort_order)) + 1 : 0;
      await supabase.from("gallery_albums").insert({ ...payload, sort_order: maxOrder });
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    setForm({ title: "", slug: "", description: "", cover_image_url: "" });
    fetchAlbums();
  };

  const togglePublish = async (album: GalleryAlbum) => {
    await supabase.from("gallery_albums").update({ is_published: !album.is_published }).eq("id", album.id);
    fetchAlbums();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this album and all its photos?")) return;
    await supabase.from("gallery_albums").delete().eq("id", id);
    fetchAlbums();
  };

  const handleEdit = (a: GalleryAlbum) => {
    setEditing(a);
    setForm({ title: a.title, slug: a.slug, description: a.description || "", cover_image_url: a.cover_image_url || "" });
    setShowForm(true);
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">Gallery</h1>
          <p className="mt-2 text-dark-steel">Create programme/event albums and upload photos.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ title: "", slug: "", description: "", cover_image_url: "" }); }} className="btn btn-primary btn-sm">
          <Plus size={16} /> New Album
        </button>
      </div>

      {showForm && (
        <div className="soft-in fixed inset-0 z-50 flex overflow-y-auto bg-matte-black/45 p-4 md:p-6" onClick={() => setShowForm(false)}>
          <div className="card pop-in m-auto w-full max-w-md rounded-[28px] shadow-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-graphite">{editing ? "Edit" : "Create"} Album</h2>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="-mr-3 btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="field-label">Title</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: slugify(e.target.value) })} placeholder="e.g., Women-in-Tek March 2025" className="field" />
              </div>
              <div>
                <label className="field-label">Slug</label>
                <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="field" />
              </div>
              <div>
                <label className="field-label">Description (optional)</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field min-h-[88px]" />
              </div>
              <div>
                <label className="field-label">Cover Image</label>
                {form.cover_image_url && <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-2"><Image src={form.cover_image_url} alt="Cover" fill className="object-cover" /></div>}
                <input type="file" accept="image/*" onChange={handleUploadCover} className="block w-full text-sm text-dark-steel file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-pale-silver file:bg-white file:px-5 file:font-ui file:font-medium file:text-graphite" />
                {uploading && <p className="text-xs text-dark-steel mt-1">Uploading...</p>}
              </div>
              <button onClick={handleSave} disabled={saving || !form.title.trim()} className="btn btn-primary w-full">
                {saving ? "Saving..." : editing ? "Update Album" : "Create Album"}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-[22px] bg-white" />)}</div>
      ) : albums.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-dark-steel">No albums yet. Create one to start uploading photos.</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {albums.map((album) => (
            <div key={album.id} className="card overflow-hidden p-0">
              <div className="relative aspect-video bg-light-gray">
                {album.cover_image_url ? <Image src={album.cover_image_url} alt={album.title} fill className="object-cover" /> : (
                  <div className="absolute inset-0 flex items-center justify-center"><ImageIcon size={32} className="text-steel" /></div>
                )}
                <div className="absolute top-2 right-2 flex gap-1">
                  <span className={`rounded-full border px-3 py-1 text-xs font-medium font-ui ${album.is_published ? "bg-graphite text-white border-graphite" : "bg-white text-dark-steel border-pale-silver"}`}>
                    {album.is_published ? "Published" : "Draft"}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <h3 className="mb-1 text-lg font-semibold text-graphite">{album.title}</h3>
                {album.description && <p className="line-clamp-1 text-sm text-dark-steel">{album.description}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <Link href={`/admin/gallery/${album.id}`} className="btn btn-secondary btn-sm mb-1 w-full">
                    Manage Photos
                  </Link>
                  <button onClick={() => togglePublish(album)} className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite" title={album.is_published ? "Unpublish" : "Publish"} aria-label={album.is_published ? "Unpublish" : "Publish"}>
                    {album.is_published ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button onClick={() => handleEdit(album)} aria-label="Edit" title="Edit" className="btn btn-sm w-11 px-0 text-dark-steel hover:bg-light-gray hover:text-graphite"><Pencil size={17} /></button>
                  <button onClick={() => handleDelete(album.id)} className="btn btn-secondary btn-sm ml-auto px-4"><Trash2 size={15} aria-hidden="true" /> Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
