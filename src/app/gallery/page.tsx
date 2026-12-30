import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GalleryAlbum } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos and moments from Tek4All's programmes across Nigeria.",
};

export default async function GalleryPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("gallery_albums")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");

  const albums = (data ?? []) as GalleryAlbum[];

  return (
    <>
      <PageHero
        eyebrow="Stories & Updates"
        title="Gallery"
        description="Moments from our programmes, events, and community engagements across Nigeria."
        image="/images/heroes/gallery.webp"
      />

      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          {albums.length === 0 ? (
            <FadeIn className="mx-auto flex max-w-md flex-col items-center text-center">
              <Image src="/images/art/empty-recess.webp" alt="" width={640} height={480} className="mb-8 h-auto w-72 rounded-[22px]" />
              <p className="mb-2 font-heading text-xl font-semibold text-graphite">No albums yet.</p>
              <p className="text-dark-steel">Albums will appear here once published from the admin panel.</p>
            </FadeIn>
          ) : (
            <div className="grid gap-x-6 gap-y-12 md:grid-cols-5 md:gap-y-16">
              {albums.map((album, i) => {
                // Rows alternate wide/narrow then narrow/wide; an odd last album takes the full row.
                const alone = i === albums.length - 1 && i % 2 === 0;
                const wide = i % 4 === 0 || i % 4 === 3;
                return (
                  <FadeIn
                    key={album.id}
                    delay={(i % 2) * 0.1}
                    className={alone ? "md:col-span-5" : wide ? "md:col-span-3" : "md:col-span-2"}
                  >
                    <Link href={`/gallery/${album.slug}`} className="group block">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-light-gray md:aspect-auto md:h-[340px] lg:h-[440px]">
                        {album.cover_image_url ? (
                          <Image
                            src={album.cover_image_url}
                            alt={album.title}
                            fill
                            priority={i === 0}
                            sizes={
                              alone
                                ? "(min-width: 1280px) 1232px, 100vw"
                                : wide
                                  ? "(min-width: 1280px) 730px, (min-width: 768px) 60vw, 100vw"
                                  : "(min-width: 1280px) 480px, (min-width: 768px) 40vw, 100vw"
                            }
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-gradient-to-br from-white to-pale-silver" />
                        )}
                      </div>
                      <div className="mt-5 flex items-start justify-between gap-6">
                        <div>
                          <h2 className="text-xl font-semibold text-graphite md:text-2xl">{album.title}</h2>
                          {album.description && (
                            <p className="mt-2 line-clamp-2 max-w-xl leading-relaxed text-dark-steel">{album.description}</p>
                          )}
                          {album.event_date && (
                            <p className="mt-2 font-ui text-sm text-dark-steel">
                              {new Date(album.event_date).toLocaleDateString("en-NG", { year: "numeric", month: "long" })}
                            </p>
                          )}
                        </div>
                        <ArrowRight
                          size={20}
                          strokeWidth={1.8}
                          aria-hidden="true"
                          className="mt-1 shrink-0 text-graphite transition-transform duration-300 group-hover:translate-x-0.5"
                        />
                      </div>
                    </Link>
                  </FadeIn>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
