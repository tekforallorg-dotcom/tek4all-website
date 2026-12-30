"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tek4Bot } from "@/components/bot/Tek4Bot";

/**
 * Wraps public pages in the navbar, footer and assistant. /quest and /admin
 * are self-contained and render their own shell.
 *
 * Navbar and Footer arrive as rendered nodes, so this client boundary works
 * whether they are server or client components.
 */
export function SiteChrome({ navbar, footer, children }: { navbar: ReactNode; footer: ReactNode; children: ReactNode }) {
  const pathname = usePathname() ?? "";
  if (/^\/(quest|admin)(\/|$)/.test(pathname)) return <>{children}</>;

  return (
    <>
      {navbar}
      <main className="flex-1">{children}</main>
      {footer}
      <Tek4Bot />
    </>
  );
}
