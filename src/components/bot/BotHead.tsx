import type { Ref } from "react";

export type BotMood = "idle" | "happy" | "thinking" | "talking";

interface BotHeadProps {
  size?: number;
  mood?: BotMood;
  /** The part that turns to look at things. Move it with a transform. */
  gazeRef?: Ref<SVGGElement>;
}

/** Tek4All's own robot head: wide dome, side pods, ring eyes. Decorative; label the control around it. */
export function BotHead({ size = 64, mood = "idle", gazeRef }: BotHeadProps) {
  return (
    <span className="bot-float" data-mood={mood} aria-hidden="true" style={{ width: size }}>
      <svg viewBox="0 22 120 106" width={size} height={(size * 106) / 120} className="bot-head">
        <defs>
          <linearGradient id="bot-shell" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#4a4a4a" />
            <stop offset="0.4" stopColor="#171717" />
            <stop offset="1" stopColor="#0a0a0a" />
          </linearGradient>
          <linearGradient id="bot-shine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="bot-antenna">
          <path d="M60 40v16" stroke="#0a0a0a" strokeWidth="5" />
          <circle className="bot-signal" cx="60" cy="36" r="8" fill="none" stroke="#a3a3a3" strokeWidth="2" />
          <circle cx="60" cy="36" r="7.5" fill="url(#bot-shell)" stroke="#fff" strokeWidth="2.5" />
        </g>
        <rect x="4" y="76" width="16" height="28" rx="8" fill="#1c1c1c" stroke="#fff" strokeWidth="2.5" />
        <rect x="100" y="76" width="16" height="28" rx="8" fill="#1c1c1c" stroke="#fff" strokeWidth="2.5" />
        <path
          d="M13 88c0-22 19-36 47-36s47 14 47 36v10c0 16-11 26-27 26H40c-16 0-27-10-27-26z"
          fill="url(#bot-shell)"
          stroke="#fff"
          strokeWidth="2.5"
        />
        <path d="M23 80c3-14 17-23 37-23s34 9 37 23c-9-7-22-10-37-10s-28 3-37 10z" fill="url(#bot-shine)" />
        <g ref={gazeRef} className="bot-gaze">
          <g className="bot-look" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
            <g className="bot-rings">
              <circle className="bot-eye" cx="41" cy="92" r="10" />
              <circle className="bot-eye" cx="79" cy="92" r="10" />
            </g>
            <path className="bot-smile" d="M31 96c2-9 18-9 20 0M69 96c2-9 18-9 20 0" />
          </g>
        </g>
      </svg>
      <span className="bot-shadow" />
    </span>
  );
}
