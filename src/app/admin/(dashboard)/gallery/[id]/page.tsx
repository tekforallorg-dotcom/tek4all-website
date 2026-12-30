"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { GalleryAlbum, GalleryPhoto } from "@/lib/types";

export default function AdminAlbumPhotosPage() {
  const params = useParams();
  const albumId = params.id as string;
  const supabase = createClient();

  const [album, setAlbum] = useState<GalleryAlbum | null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchData = useCallback(async () => {
    const [albumRes, photosRes] = await Promise.all([
      supabase.from("gallery_albums").select("*").eq("id", albumId).single(),
      supabase.from("gallery_photos").select("*").eq("album_id", albumId).order("sort_order"),
    ]);
    setAlbum(albumRes.data as GalleryAlbum | null);
    setPhotos((photosRes.data ?? []) as GalleryPhoto[]);
    setLoading(false);
  }, [supabase, albumId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);

    const maxOrder = photos.length > 0 ? Math.max(...photos.map((p) => p.sort_order)) : 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split(".").pop();
      const path = `${albumId}/${Date.now()}-${i}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file);
      if (!error) {
        const { data: u } = supabase.storage.from("gallery").getPublicUrl(path);
        await supabase.from("gallery_photos").insert({
          album_id: albumId,
          image_url: u.publicUrl,
          sort_order: maxOrder + i + 1,
        });
      }
    }

    setUploading(false);
    fetchData();
    e.target.value = "";
  };

  const handleDelete = async (photoId: string) => {
    if (!confirm("Remove this photo?")) return;
    await supabase.from("gallery_photos").delete().eq("id", photoId);
    fetchData();
  };

  const toggleConsent = async (photo: GalleryPhoto) => {
    await supabase.from("gallery_photos").update({ consent_confirmed: !photo.consent_confirmed }).eq("id", photo.id);
    fetchData();
  };

  const toggleMinors = async (photo: GalleryPhoto) => {
    await supabase.from("gallery_photos").update({ minors_present: !photo.minors_present }).eq("id", photo.id);
    fetchData();
  };

  if (loading) return <div className="h-64 animate-pulse rounded-[22px] bg-white" />;
  if (!album) return <p className="text-dark-steel">Album not found.</p>;

  return (
    <div>
      <Link href="/admin/gallery" className="mb-4 inline-flex min-h-11 items-center gap-2 font-ui text-sm text-dark-steel transition-colors hover:text-graphite">
        <ArrowLeft size={14} /> Back to Albums
      </Link>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite md:text-3xl">{album.title}</h1>
          <p className="mt-2 text-dark-steel">{photos.length} photos</p>
        </div>
        <label className="btn btn-primary btn-sm relative focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-graphite">
          {uploading ? <><Upload size={16} className="animate-spin" /> Uploading...</> : <><Plus size={16} /> Upload Photos</>}
          <input type="file" accept="image/*" multiple onChange={handleUploadPhotos} className="sr-only" disabled={uploading} />
        </label>
      </div>

      {photos.length === 0 ? (
        <div className="card py-14 text-center">
          <p className="text-dark-steel">No photos yet. Upload some to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((photo) => (
            <div key={photo.id} className="card overflow-hidden p-0">
              <div className="relative aspect-square">
                <Image src={photo.image_url} alt={photo.caption || "Photo"} fill className="object-cover" />
                <button onClick={() => handleDelete(photo.id)} className="btn btn-secondary btn-sm absolute right-2 top-2 px-4"><Trash2 size={15} aria-hidden="true" /> Remove</button>
              </div>
              <div className="px-4 py-1">
                <div className="flex flex-wrap items-center gap-x-5">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-dark-steel">
                    <input type="checkbox" checked={photo.consent_confirmed} onChange={() => toggleConsent(photo)} className="h-4 w-4 accent-matte-black" />
                    Consent
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-dark-steel">
                    <input type="checkbox" checked={photo.minors_present} onChange={() => toggleMinors(photo)} className="h-4 w-4 accent-matte-black" />
                    Minors
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
