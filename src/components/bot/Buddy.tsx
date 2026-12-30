import type { ReactNode, Ref } from "react";

export type BuddyPose = "stand" | "hang";
export type BuddyMood = "idle" | "typing" | "thinking" | "answering";
export type BuddyAct = "wave" | "hop" | "tilt" | "ping" | "swing" | "nod" | "droop" | "land" | null;

const INK = "#0a0a0a";
const RIM = "#a3a3a3";
/** Line weight, and the thin pale edge that keeps his black parts visible on black pages. */
const LINE = 2.1;
const EDGE = 2.2;

const HEAD = "M80 33c33 0 57 16 57 38 0 21-25 36-57 36S23 92 23 71c0-22 24-38 57-38z";
const VISOR = "M59 56c7-1 13 3 21 3s14-4 21-3c10 1 15 11 14 21-1 8-6 11-14 12-7 1-14 1-21 1s-14 0-21-1c-8-1-13-4-14-12-1-10 4-20 14-21z";
const EARS = ["M25 58c-7 0-10.5 6-10.5 13S18 84 25 84z", "M135 58c7 0 10.5 6 10.5 13S142 84 135 84z"];
const TORSO = "M80 112c17 0 29 6 31 20 3 21-10 43-31 43s-34-22-31-43c2-14 14-20 31-20z";
const FOOT = "M-11 10c-1.5 0-2-1-2-2.500C-13 2-8-2 0-2s13 4 13 9.500c0 1.5-.5 2.5-2 2.500z";
const FINGERS = "M-2 5L-9 6M-1 6L-5 14M1.5 6L2.5 16M3 5.5L9 12";
const GRIP = "M-5.5 0h11a4.6 4.6 0 0 1 0 9.2h-11a4.6 4.6 0 0 1 0-9.2z";

/**
 * He is drawn twice: first a pale edge behind the black parts, then the whole figure on top,
 * so there are no seams where parts meet.
 */
type Pass = "edge" | "ink";

const Shell = ({ d, pass, fill = "#fff" }: { d: string; pass: Pass; fill?: string }) =>
  pass === "ink" ? <path d={d} fill={fill} stroke={INK} strokeWidth={LINE} strokeLinejoin="round" /> : null;

const Limb = ({ d, pass, width = 6.6 }: { d: string; pass: Pass; width?: number }) => (
  <path d={d} fill="none" stroke={pass === "edge" ? RIM : INK} strokeWidth={pass === "edge" ? width + EDGE : width} strokeLinecap="round" />
);

/** An open hand for greeting, and a closed one for holding on to the window. */
const Hand = () => (
  <>
    <g className="b-open" strokeLinecap="round" fill="none">
      <path d={FINGERS} stroke={INK} strokeWidth={4 + LINE * 1.5} />
      <circle cx="0" cy="5" r={5.6 + LINE * 0.75} fill={INK} />
      <path d={FINGERS} stroke="#fff" strokeWidth="4" />
      <circle cx="0" cy="5" r="5.6" fill="#fff" />
    </g>
    <g className="b-grip"><Shell d={GRIP} pass="ink" /></g>
  </>
);

/** Eight short links, each turned a little more than the last, so the arm always bends as one smooth curve. */
function Arm({ side, pass }: { side: "l" | "r"; pass: Pass }) {
  const link = (n: number): ReactNode => (
    <>
      <Limb d="M0 0v5.5" pass={pass} />
      <g transform="translate(0 5.5)">
        {n < 7 ? <g className="b-link">{link(n + 1)}</g> : pass === "ink" && <g className="b-hand"><Hand /></g>}
      </g>
    </>
  );
  return (
    <g transform={`translate(${side === "l" ? 54 : 106} 127)`}>
      <g className={`b-arm b-arm-${side}`}>{link(0)}</g>
    </g>
  );
}

function Lower({ pass }: { pass: Pass }) {
  return (
    <g className="b-lower">
      {(["l", "r"] as const).map((side) => (
        <g key={side} transform={`translate(${side === "l" ? 68 : 92} 168)`}>
          <g className={`b-leg b-leg-${side}`}>
            <Limb d="M0 0v28" pass={pass} />
            <g transform={`translate(${side === "l" ? -2 : 2} 30)`}><Shell d={FOOT} pass={pass} /></g>
          </g>
        </g>
      ))}
      <Arm side="l" pass={pass} />
      <Arm side="r" pass={pass} />
      <Shell d={TORSO} pass={pass} fill="url(#buddy-shell)" />
    </g>
  );
}

function Head({ pass, gazeRef }: { pass: Pass; gazeRef?: Ref<SVGGElement> }) {
  const edge = pass === "edge";
  const ink = edge ? RIM : INK;
  const grow = edge ? EDGE : 0;
  return (
    <g className="b-head">
      <g className="b-antenna">
        {!edge && <circle className="b-signal" cx="80" cy="25" r="9" fill="none" stroke="#a3a3a3" strokeWidth="2" />}
        <path d="M80 34L71 25M80 34L89 25" fill="none" stroke={ink} strokeWidth={4.4 + grow} strokeLinecap="round" />
        <circle cx="70.5" cy="24.5" r={3.8 + grow / 2} fill={ink} />
        <circle cx="89.5" cy="24.5" r={3.8 + grow / 2} fill={ink} />
      </g>
      {EARS.map((d) => <path key={d} d={d} fill={ink} stroke={ink} strokeWidth={1 + grow} />)}
      <Shell d={HEAD} pass={pass} fill="url(#buddy-shell)" />
      {!edge && (
        <>
          <path d="M31 66c3-14 18-25 40-27-17 5-32 14-40 27z" fill="#e5e5e5" />
          <path d={VISOR} fill={INK} />
          <g ref={gazeRef} className="b-gaze">
            <g className="b-look" fill="#fff">
              <circle className="b-eye" cx="66" cy="74" r="5.6" />
              <circle className="b-eye" cx="94" cy="74" r="5.6" />
            </g>
          </g>
        </>
      )}
    </g>
  );
}

const Shade = () => (
  <defs>
    <linearGradient id="buddy-shell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.7" stopColor="#fff" />
      <stop offset="1" stopColor="#e5e5e5" />
    </linearGradient>
  </defs>
);

/** Just the head, for when a phone keyboard leaves no room for the whole character. */
export function BuddyHead({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="12 18 136 92" width={size} height={(size * 92) / 136} aria-hidden="true" className="bot-mini"><Head pass="ink" /></svg>
  );
}

interface BuddyProps {
  pose: BuddyPose;
  mood: BuddyMood;
  act: BuddyAct;
  gazeRef?: Ref<SVGGElement>;
}

/**
 * Tek4All's mascot, standing in the corner or hanging from the chat window.
 * Point (80,116) of the drawing is his anchor: it is what lines up with the window's top edge.
 */
export function Buddy({ pose, mood, act, gazeRef }: BuddyProps) {
  return (
    <div className="bot-buddy" data-pose={pose} data-mood={mood} data-act={act ?? undefined} aria-hidden="true">
      <span className="b-ground" />
      <div className="b-y">
        <svg viewBox="0 0 160 220" width="160" height="220">
          <Shade />
          <g className="b-breathe">
            <g className="b-body">
              <Lower pass="edge" />
              <Head pass="edge" />
              <Lower pass="ink" />
              <Head pass="ink" gazeRef={gazeRef} />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
