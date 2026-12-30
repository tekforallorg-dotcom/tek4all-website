import { notFound } from "next/navigation";
import Image from "next/image";
import { Lightbox } from "@/components/gallery/Lightbox";
import { PageHero } from "@/components/ui/PageHero";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GalleryAlbum, GalleryPhoto } from "@/lib/types";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("gallery_albums")
    .select("title, description")
    .eq("slug", slug)
    .single();
  if (!data) return { title: "Album Not Found" };
  return { title: data.title, description: data.description ?? undefined };
}

export default async function AlbumDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: albumData } = await supabase
    .from("gallery_albums")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (!albumData) notFound();
  const album = albumData as GalleryAlbum;

  const { data: photosData } = await supabase
    .from("gallery_photos")
    .select("*")
    .eq("album_id", album.id)
    .order("sort_order");

  const photos = (photosData ?? []) as GalleryPhoto[];

  return (
    <>
      <PageHero title={album.title} description={album.description} back={{ href: "/gallery", label: "All Albums" }} />

      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          {photos.length === 0 ? (
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <Image src="/images/art/empty-recess.webp" alt="" width={640} height={480} className="mb-8 h-auto w-72 rounded-[22px]" />
              <p className="text-lg text-dark-steel">No photos in this album yet.</p>
            </div>
          ) : (
            // Client props reach the browser, so internal_note and the consent flags must not be passed on.
            <Lightbox
              albumTitle={album.title}
              photos={photos.map(({ id, image_url, caption }) => ({ id, image_url, caption }))}
            />
          )}
        </div>
      </section>
    </>
  );
}
