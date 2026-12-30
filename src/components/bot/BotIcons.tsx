const PATHS = {
  send: "M10 16V4M5 9l5-5 5 5",
  down: "M10 4v12M5 11l5 5 5-5",
  close: "M5 5l10 10M15 5L5 15",
  compose: "M9 4H4v12h12v-5M9 11l7-7",
  globe: "M7 3h6l4 4v6l-4 4H7l-4-4V7zM3 10h14M10 3c-3 4-3 10 0 14M10 3c3 4 3 10 0 14",
  check: "M4 10l4 4 8-8",
  retry: "M16 4v4h-4M16 8l-3-3H7L4 8v4l3 3h6l2-2",
  next: "M4 10h12M11 5l5 5-5 5",
} as const;

/** One family: 20px grid, 2px lines, square ends and mitred corners. */
export function BotIcon({ name, size = 20 }: { name: keyof typeof PATHS | "stop"; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      {name === "stop" ? <path d="M6 6h8v8H6z" fill="currentColor" stroke="none" /> : <path d={PATHS[name]} />}
    </svg>
  );
}
