interface BotHeadProps {
  size?: number;
  /** Draws the cord it hangs from. */
  hanging?: boolean;
  thinking?: boolean;
  className?: string;
}

/** Tek4All's own robot head: wide dome, side pods, ring eyes. Decorative; label the control around it. */
export function BotHead({ size = 72, hanging = false, thinking = false, className = "" }: BotHeadProps) {
  const top = hanging ? 0 : 26;
  const height = 128 - top;
  return (
    <svg
      viewBox={`0 ${top} 120 ${height}`}
      width={size}
      height={(size * height) / 120}
      aria-hidden="true"
      className={`bot-head ${thinking ? "is-thinking" : ""} ${className}`}
    >
      <defs>
        <linearGradient id="bot-shell" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#3a3a3a" />
          <stop offset="0.42" stopColor="#141414" />
          <stop offset="1" stopColor="#0a0a0a" />
        </linearGradient>
      </defs>
      {hanging && <path d="M60 0v34" stroke="#525252" strokeWidth="2.5" />}
      <circle cx="60" cy="36" r="7.5" fill="url(#bot-shell)" stroke="#fff" strokeWidth="2.5" />
      <path d="M60 43v12" stroke="#0a0a0a" strokeWidth="5" />
      <rect x="4" y="76" width="16" height="28" rx="8" fill="#1c1c1c" stroke="#fff" strokeWidth="2.5" />
      <rect x="100" y="76" width="16" height="28" rx="8" fill="#1c1c1c" stroke="#fff" strokeWidth="2.5" />
      <path
        d="M13 88c0-22 19-36 47-36s47 14 47 36v10c0 16-11 26-27 26H40c-16 0-27-10-27-26z"
        fill="url(#bot-shell)"
        stroke="#fff"
        strokeWidth="2.5"
      />
      <path d="M31 66c7-5 17-8 29-8" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
      <g className="bot-eyes" fill="none" stroke="#fff" strokeWidth="5">
        <circle cx="41" cy="90" r="10" />
        <circle cx="79" cy="90" r="10" />
      </g>
    </svg>
  );
}
