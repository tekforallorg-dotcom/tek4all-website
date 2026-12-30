"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface FadeInProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait, so neighbours arrive one after another. */
  delay?: number;
  direction?: "up" | "none";
}

// One watcher for the whole page.
let watcher: IntersectionObserver | undefined;
const watch = () =>
  (watcher ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.removeAttribute("data-waiting");
        watcher?.unobserve(target);
      }
    },
    { rootMargin: "0px 0px -32px 0px" }
  ));

/**
 * Content that settles into place the first time it scrolls on screen. It is visible by default: only
 * content still below the screen is held back, so nothing goes blank if the script is slow or missing.
 */
export function FadeIn({ children, className = "", delay = 0, direction = "up" }: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.setAttribute("data-waiting", "");
    watch().observe(el);
    return () => watcher?.unobserve(el);
  }, []);

  const style = { "--from": direction === "up" ? "24px" : "0px", "--late": `${delay}s` } as CSSProperties;
  return <div ref={ref} className={`reveal ${className}`} style={style}>{children}</div>;
}
