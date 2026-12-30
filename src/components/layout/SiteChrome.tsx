"use client";

import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { Tek4Bot } from "@/components/bot/Tek4Bot";

/**
 * Wraps public pages in the navbar, footer and assistant. /quest and /admin
 * are self-contained and render their own shell. So is /links, which also answers
 * at links.tekforall.org, where the address says "/" and only the segment is right.
 *
 * Navbar and Footer arrive as rendered nodes, so this client boundary works
 * whether they are server or client components.
 */
export function SiteChrome({ navbar, footer, children }: { navbar: ReactNode; footer: ReactNode; children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const segment = useSelectedLayoutSegment();
  if (segment === "links" || /^\/(quest|admin)(\/|$)/.test(pathname)) return <>{children}</>;

  return (
    <>
      {navbar}
      <main className="flex-1">{children}</main>
      {footer}
      <Tek4Bot />
    </>
  );
}
