"use client";

import { useEffect, useRef } from "react";

const LIFE = 650; // ms a tile takes to clear
const TILES = 96;

/** Fixed, even scatter, so the server and the browser draw the same tiles. */
const jitter = (i: number) => ((i * 61) % 97) / 97;

/**
 * Two light touches over the hero photo. On load it is uncovered tile by tile, in CSS alone, so it never waits for
 * a script. After that, a pointer leaves a short trail of the photo in large pixels. Sits between the photo and its shading.
 */
export function HeroPixels() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.closest<HTMLElement>("section");
    const photo = hero?.querySelector("img");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hero || !photo || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tiny = document.createElement("canvas");
    const alive = new Map<string, number>();
    let size = 32, cols = 0, frame = 0, ready = false;

    // One pixel of `tiny` is one tile, cropped the way object-cover crops the photo.
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = hero;
      ready = false;
      if (!photo.complete || !photo.naturalWidth) return;
      size = w < 768 ? 22 : 32;
      cols = Math.ceil(w / size);
      canvas.width = w;
      canvas.height = h;
      tiny.width = cols;
      tiny.height = Math.ceil(h / size);
      const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
      const [pw, ph] = [photo.naturalWidth * scale, photo.naturalHeight * scale];
      tiny.getContext("2d")?.drawImage(photo, (w - pw) / 2 / size, (h - ph) / 2 / size, pw / size, ph / size);
      ready = true;
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      for (const [key, born] of alive) {
        const left = 1 - (now - born) / LIFE;
        if (left <= 0) { alive.delete(key); continue; }
        const [x, y] = key.split(",").map(Number);
        ctx.globalAlpha = Math.min(1, left * 1.6);
        ctx.drawImage(tiny, x, y, 1, 1, x * size, y * size, size, size);
      }
      frame = alive.size ? requestAnimationFrame(draw) : 0;
    };

    const trail = (e: PointerEvent) => {
      if (!ready) return;
      const box = hero.getBoundingClientRect();
      const [cx, cy] = [Math.floor((e.clientX - box.left) / size), Math.floor((e.clientY - box.top) / size)];
      const reach = e.type === "pointerdown" ? 3 : 2;
      const now = performance.now();
      for (let x = -reach; x <= reach; x++)
        for (let y = -reach; y <= reach; y++) {
          const far = Math.hypot(x, y);
          if (far > reach + 0.2 || (far > 1 && Math.random() > 0.45)) continue;
          alive.set(`${cx + x},${cy + y}`, now - far * 70);
        }
      frame ||= requestAnimationFrame(draw);
    };

    fit();
    photo.addEventListener("load", fit);
    const resized = new ResizeObserver(fit);
    resized.observe(hero);
    hero.addEventListener("pointermove", trail, { passive: true });
    hero.addEventListener("pointerdown", trail, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      photo.removeEventListener("load", fit);
      resized.disconnect();
      hero.removeEventListener("pointermove", trail);
      hero.removeEventListener("pointerdown", trail);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      <div className="hero-tiles" aria-hidden="true">
        {Array.from({ length: TILES }, (_, i) => (
          <span key={i} style={{ animationDelay: `${Math.round(120 + jitter(i) * 620 + (i / TILES) * 260)}ms` }} />
        ))}
      </div>
    </>
  );
}
