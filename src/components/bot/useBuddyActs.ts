"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BuddyAct } from "@/components/bot/Buddy";

const LENGTH: Record<Exclude<BuddyAct, null>, number> = { wave: 1300, hop: 620, tilt: 1300, ping: 1000, swing: 2400, nod: 320, droop: 620, land: 260 };
const CLOSED: BuddyAct[] = ["wave", "hop", "tilt", "ping"];
const OPEN: BuddyAct[] = ["swing", "tilt", "ping", "wave"];

/** Plays one gesture at a time, and picks an occasional one by itself while nothing else is going on. */
export function useBuddyActs(open: boolean, quiet: boolean): [BuddyAct, (act: Exclude<BuddyAct, null>, after?: number) => void] {
  const [act, setAct] = useState<BuddyAct>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback((next: Exclude<BuddyAct, null>, after = 0) => {
    const run = () => {
      setAct(next);
      timers.current.push(setTimeout(() => setAct((now) => (now === next ? null : now)), LENGTH[next]));
    };
    if (after) timers.current.push(setTimeout(run, after));
    else run();
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const began = Date.now();
    let last: BuddyAct = null;
    let timer: ReturnType<typeof setTimeout>;
    const plan = () => {
      // Lively at first, then only now and then, so it never nags someone who is reading.
      const [least, spread] = open ? [18, 16] : Date.now() - began < 120_000 ? [11, 8] : [40, 25];
      timer = setTimeout(() => {
        const options = (open ? OPEN : CLOSED).filter((a) => a !== last);
        last = options[Math.floor(Math.random() * options.length)];
        if (!document.hidden && last) play(last);
        plan();
      }, (least + Math.random() * spread) * 1000);
    };
    plan();
    return () => clearTimeout(timer);
  }, [open, quiet, play]);

  return [act, play];
}
