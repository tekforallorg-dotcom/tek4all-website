"use client";

import { useEffect, useRef } from "react";

const DURATION = 1600;
const SETTLE = 700; // on landing, lets the photo above finish assembling first

/**
 * A result that counts up the first time it is properly on screen, not while it is still peeking over the edge.
 * The real figure is in the page from the start, so it is right without scripts and for search engines.
 */
export function StatCounter({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    const target = parseInt(value.replace(/[^0-9]/g, ""), 10);
    if (!el || isNaN(target) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const suffix = value.replace(/[0-9,]/g, "");
    let frame = 0;

    const count = (start: number) => {
      const step = (now: number) => {
        const progress = Math.min(Math.max(now - start, 0) / DURATION, 1);
        el.textContent = progress < 1 ? Math.floor((1 - Math.pow(1 - progress, 3)) * target).toLocaleString("en") + suffix : value;
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    el.textContent = `0${suffix}`;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        count(Math.max(performance.now(), SETTLE + 300));
      },
      { threshold: 1, rootMargin: "0px 0px -24px 0px" },
    );
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value]);

  return (
    <>
      <p ref={ref} className="font-heading text-[1.95rem] font-bold leading-none tracking-tight text-graphite tabular-nums md:text-[2.1rem] lg:text-[2.38rem]">{value}</p>
      <p className="mt-1.5 text-[13.5px] leading-snug text-dark-steel font-ui lg:text-[15px] xl:text-base">{label}</p>
    </>
  );
}
