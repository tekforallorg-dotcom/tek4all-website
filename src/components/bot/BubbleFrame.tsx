"use client";

import { useEffect, useRef, useState } from "react";

/** A speech bubble outline with pixel-stepped corners and a stepped tail, in whole pixels. `u` is one pixel block. */
function outline(w: number, h: number, u: number, tail: boolean): string {
  const row = Math.round(u * 0.8);
  const right = w - u * 10;
  const tailPath = tail ? `H${right} V${h + row * 3} H${right - u} V${h + row * 2} H${right - u * 2} V${h + row} H${right - u * 4} V${h}` : "";
  return (
    `M0 ${4 * u}H${u}V${2 * u}H${2 * u}V${u}H${4 * u}V0H${w - 4 * u}V${u}H${w - 2 * u}V${2 * u}H${w - u}V${4 * u}H${w}` +
    `V${h - 4 * u}H${w - u}V${h - 2 * u}H${w - 2 * u}V${h - u}H${w - 4 * u}V${h}${tailPath}H${4 * u}V${h - u}H${2 * u}V${h - 2 * u}H${u}V${h - 4 * u}H0Z`
  );
}

const headerBand = (w: number, u: number, y: number) =>
  `M0 ${4 * u}H${u}V${2 * u}H${2 * u}V${u}H${4 * u}V0H${w - 4 * u}V${u}H${w - 2 * u}V${2 * u}H${w - u}V${4 * u}H${w}V${y}H0Z`;

/** One pixel block, and the header height set in bot.css. */
const U = 4;
const HEAD = 50;

/** Draws the chat window behind its content. The shape is redrawn when the size changes, so the steps never stretch. */
export function BubbleFrame() {
  const ref = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current!;
    const measure = () => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) });
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const shape = w > 0 ? outline(w, h, U, true) : "";
  return (
    <div ref={ref} className="bot-frame" aria-hidden="true">
      {w > 0 && (
        <>
          <div className="bot-haze" />
          {/* The glass is see-through, so what is cast behind it is cut away where the window itself is. */}
          <div className="bot-cast" style={{ clipPath: `path(evenodd, "M-120 -120H${w + 120}V${h + 120}H-120Z${shape}")` }}>
            <svg className="bot-shade" width={w} height={h}><path d={shape} /></svg>
            <svg className="bot-depth" width={w} height={h}><path d={shape} fill="#525252" stroke="#0a0a0a" strokeWidth="2" /></svg>
          </div>
          <div className="bot-glass" style={{ clipPath: `path("${shape}")` }}>
            <svg width={w} height={h}><path d={shape} fill="none" stroke="#fff" strokeWidth="7" /></svg>
          </div>
          <svg className="bot-face" width={w} height={h}>
            <path d={headerBand(w, U, HEAD)} fill="#fff" fillOpacity="0.6" />
            <path d={`M0 ${HEAD}H${w}`} stroke="#0a0a0a" strokeOpacity="0.14" strokeWidth="1" />
            <path d={shape} fill="none" stroke="#0a0a0a" strokeWidth="2" />
          </svg>
        </>
      )}
    </div>
  );
}
