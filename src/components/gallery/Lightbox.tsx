"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import type { GalleryPhoto } from "@/lib/types";

interface LightboxProps {
  albumTitle: string;
  photos: Pick<GalleryPhoto, "id" | "image_url" | "caption">[];
}

// The global :focus-visible rule is unlayered and dark: without the overrides the ring vanishes on this backdrop.
const control = "btn btn-outline-inverse w-12 shrink-0 px-0 focus-visible:rounded-full! focus-visible:outline-white!";

export function Lightbox({ albumTitle, photos }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  const count = photos.length;
  const altFor = (i: number) => photos[i].caption || `${albumTitle}, photo ${i + 1} of ${count}`;
  const step = (by: number) => setIndex((i) => ((i ?? 0) + by + count) % count);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const show = (i: number, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setIndex(i);
    setOpen(true);
    dialogRef.current?.showModal();
  };

  // Safari does not focus a clicked button, so the browser's own focus return misses it.
  const handleClose = () => {
    setOpen(false);
    openerRef.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (count < 2 || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  };

  // The neighbours are mounted unseen so the next photo is already loaded.
  const mounted = index === null ? [] : [...new Set([index, (index + 1) % count, (index - 1 + count) % count])];

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {photos.map((photo, i) => (
          <li key={photo.id} className={i === 0 ? "col-span-2 row-span-2" : undefined}>
            <FadeIn delay={(i % 4) * 0.06}>
              <button
                type="button"
                aria-label={`View larger: ${altFor(i)}`}
                aria-haspopup="dialog"
                onClick={(e) => show(i, e.currentTarget)}
                className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-[18px] bg-light-gray"
              >
                <Image
                  src={photo.image_url}
                  alt={altFor(i)}
                  fill
                  priority={i === 0}
                  sizes={
                    i === 0
                      ? "(min-width: 1280px) 610px, (min-width: 1024px) 50vw, (min-width: 768px) 66vw, 100vw"
                      : "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                  }
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                {photo.caption && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-matte-black/85 via-matte-black/55 to-transparent px-4 pb-3.5 pt-12 text-left text-sm leading-snug text-white">
                    <span className="line-clamp-2">{photo.caption}</span>
                  </span>
                )}
              </button>
            </FadeIn>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={`${albumTitle} photos`}
        onClose={handleClose}
        onKeyDown={handleKeyDown}
        className="fixed inset-0 h-dvh max-h-none w-full max-w-none flex-col bg-matte-black p-4 text-white opacity-0 transition-[opacity,display,overlay] transition-discrete duration-[140ms] open:flex open:opacity-100 open:duration-200 starting:open:opacity-0 md:p-6"
      >
        <div className="flex items-center justify-between gap-6">
          <p className="font-ui text-sm tabular-nums text-white/70">
            {(index ?? 0) + 1} / {count}
          </p>
          <button type="button" aria-label="Close" onClick={() => dialogRef.current?.close()} className={control}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="relative my-4 min-h-0 flex-1">
          {mounted.map((i) => (
            <Image
              key={photos[i].id}
              src={photos[i].image_url}
              alt={i === index ? altFor(i) : ""}
              aria-hidden={i !== index}
              fill
              loading="eager"
              sizes="100vw"
              className={`object-contain transition-opacity duration-200 ${i === index ? "" : "opacity-0"}`}
            />
          ))}
        </div>

        <div className="flex min-h-12 items-center justify-between gap-6">
          <p aria-live="polite" className="max-w-3xl leading-relaxed text-white/85">
            {index !== null && (photos[index].caption || <span className="sr-only">{altFor(index)}</span>)}
          </p>
          {count > 1 && (
            <div className="flex gap-2">
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className={control}>
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)} className={control}>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
