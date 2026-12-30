"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { PartnerLogo } from "@/lib/types";
import "./partner-logos.css";

/** Trimmed copies of two uploads that carry stray lines at the edge. A new upload has a new name, so it is used as it is. */
const CLEAN: Record<string, string> = {
  "1773749889204.png": "/partners/hope-raisers.png",
  "1773764896876.jpeg": "/partners/women-voters.png",
};
const logoSrc = (url: string) => CLEAN[url.split("/").pop() ?? ""] ?? url;

/**
 * Partner logos in grey. Colour runs across them once as they come into view. A pointer brings one up in
 * full colour and a click opens its site. On a touch screen the first tap brings it up and the second opens it.
 */
export function PartnerLogos({ partners }: { partners: PartnerLogo[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const touch = useRef(false);
  const [lit, setLit] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-seen", "");
        watcher.disconnect();
      },
      { threshold: 0.4 },
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!lit) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setLit(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [lit]);

  const tap = (e: MouseEvent, id: string) => {
    if (!touch.current || lit === id) return;
    e.preventDefault();
    setLit(id);
  };

  return (
    <ul ref={ref} className="partners" data-lit={lit ? "" : undefined}>
      {partners.map((partner, i) => {
        const name = partner.name.trim();
        const inside = (
          <>
            <span className="partner-logo">
              <Image src={logoSrc(partner.logo_url)} alt={partner.website_url ? "" : name} fill sizes="192px" className="object-contain" />
            </span>
            <span className="partner-note">
              <span className="partner-name">{name}</span>
              {partner.website_url && (
                <span className="partner-visit">
                  Visit website <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              )}
            </span>
          </>
        );
        const tile = { className: "partner", "data-on": lit === partner.id ? "" : undefined, style: { "--i": i } as CSSProperties };
        return (
          <li key={partner.id}>
            {partner.website_url ? (
              <a
                {...tile}
                href={partner.website_url}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={(e) => { touch.current = e.pointerType === "touch"; }}
                onKeyDown={() => { touch.current = false; }}
                onClick={(e) => tap(e, partner.id)}
              >
                {inside}
              </a>
            ) : (
              <div {...tile} onClick={() => setLit(partner.id)}>{inside}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
