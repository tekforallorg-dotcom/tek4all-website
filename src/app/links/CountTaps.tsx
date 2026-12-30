"use client";

import type { MouseEvent, ReactNode } from "react";

/** Counts taps without getting in their way: the links are ordinary links and work even if this fails. */
export function CountTaps({ children }: { children: ReactNode }) {
  const count = (e: MouseEvent) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-link]")?.dataset.link;
    // The preview in Admin is a frame, and its taps are not visits.
    if (id && window.self === window.top) navigator.sendBeacon("/api/links/click", id);
  };
  return <div onClick={count}>{children}</div>;
}
