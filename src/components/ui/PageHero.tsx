import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string | null;
  /** Decorative artwork shown beside the title on large screens. */
  image?: string;
  back?: { href: string; label: string };
  children?: ReactNode;
}

export function PageHero({ eyebrow, title, description, image, back, children }: PageHeroProps) {
  return (
    <section className="gradient-dark relative isolate overflow-hidden bg-matte-black pb-20 pt-36 md:pb-28 md:pt-44">
      {image && (
        <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[62%] lg:block" aria-hidden="true">
          <Image
            src={image}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 62vw, 1px"
            className="object-cover object-right"
            style={{
              maskImage: "linear-gradient(to right, transparent 0%, #000 45%), linear-gradient(to top, transparent 0%, #000 22%)",
              maskComposite: "intersect",
              WebkitMaskComposite: "source-in",
            }}
          />
        </div>
      )}
      <div className="mx-auto max-w-7xl px-6">
        <FadeIn className={image ? "lg:max-w-[56%]" : "max-w-4xl"}>
          {back && (
            <Link
              href={back.href}
              className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-white/70 transition-colors hover:text-white font-ui"
            >
              <ArrowLeft size={15} /> {back.label}
            </Link>
          )}
          {eyebrow && <p className="mb-6"><span className="section-label text-steel">{eyebrow}</span></p>}
          <h1 className="text-[clamp(2.4rem,5.5vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-white">
            {title}
          </h1>
          {description && (
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70 md:text-xl">{description}</p>
          )}
          {children}
        </FadeIn>
      </div>
    </section>
  );
}
