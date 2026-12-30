"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Programme } from "@/lib/types";

export type ProgrammeCard = Pick<
  Programme,
  "id" | "slug" | "title" | "category" | "short_description" | "cover_image_url"
>;

const ALL = "All";
const CATEGORY_ORDER = [
  "Schools & Youth",
  "Women & Communities",
  "Systems Change",
  "Infrastructure & Access",
  "B2B",
];

export function ProgrammeExplorer({ programmes }: { programmes: ProgrammeCard[] }) {
  const [active, setActive] = useState(ALL);

  // Categories come from the CMS, so any not in the preferred order are added after it.
  const present = new Set(programmes.map((p) => p.category));
  const categories = [
    ALL,
    ...CATEGORY_ORDER.filter((c) => present.has(c)),
    ...[...present].filter((c) => !CATEGORY_ORDER.includes(c)),
  ];
  const visible = active === ALL ? programmes : programmes.filter((p) => p.category === active);

  return (
    <>
      <div className="mb-10 flex flex-col gap-5 md:mb-12 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter programmes by category" className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={active === category}
              onClick={() => setActive(category)}
              className="chip"
            >
              {category}
            </button>
          ))}
        </div>
        <p role="status" className="shrink-0 text-sm text-dark-steel font-ui">
          {visible.length} {visible.length === 1 ? "programme" : "programmes"}
        </p>
      </div>

      {/* Keyed by category so the new set fades in as one */}
      <ul key={active} className="soft-in grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((prog) => (
          <li key={prog.id}>
            <Link
              href={prog.slug === "moondesk" ? "https://sabitek.app" : `/programmes/${prog.slug}`}
              className="card card-link group flex h-full flex-col overflow-hidden p-0"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-light-gray">
                {prog.cover_image_url ? (
                  <Image
                    src={prog.cover_image_url}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-linear-to-br from-soft-white to-pale-silver" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-6 md:p-7">
                <p className="mb-2 text-sm text-dark-steel">{prog.category}</p>
                <h2 className="text-xl text-graphite">{prog.title}</h2>
                <p className="mt-2.5 leading-relaxed text-dark-steel line-clamp-3">{prog.short_description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-6 text-sm font-medium text-graphite font-ui">
                  Learn more
                  <ChevronRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
