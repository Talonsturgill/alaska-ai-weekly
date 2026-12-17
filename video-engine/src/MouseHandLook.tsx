import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {MouseHand, MouseCursor, mousePath, cursorAt, mouseClick, MouseKey, CursorMap} from './lib/mousehand';
import {ContactShadow} from './lib/lighting';

// =============================================================================
// MouseHandLook: the look-dev stand for lib/mousehand.tsx (machine pass 2026-12-17, queue
// held-figure-motion, repeat 5). Top: 12-17 S4 as shipped, a static hand path beside the mouse and a
// cursor on its own loop ("hand and cursor disagree", "laptop shot near frozen"). Bottom: MouseHand,
// the same desk and screen, the cursor drawn at cursorAt(mousePath(...)) so the hand steers it, with
// two clicks.
//   scripts/probe_frames.sh MouseHandLook 0.6,1.0,1.4,2.2,3.0,3.8
// =============================================================================

const INK = '#15161D';
const WALL = '#3E4A52';
const PUTTY = '#CFC6B6';
const PARCH = '#EFE6D2';

const Screen: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    <ContactShadow cx={0} cy={4} rx={260} ry={12} opacity={0.45} />
    <path d="M-260 0 L260 0 L234 -22 L-234 -22 Z" fill="#9FA8B0" stroke={INK} strokeWidth={5} />
    <rect x={-220} y={-340} width={440} height={316} rx={12} fill="#3A3F48" stroke={INK} strokeWidth={6} />
    <rect x={-204} y={-324} width={408} height={284} rx={6} fill={PARCH} />
    <rect x={-204} y={-324} width={408} height={40} fill="#36504C" />
    {[0, 1, 2].map((i) => <rect key={i} x={-186 + i * 130} y={-266} width={112} height={96} rx={6} fill="#D9CDB4" stroke={INK} strokeWidth={3} />)}
    {[0, 1, 2].map((i) => <rect key={`l${i}`} x={-186 + i * 130} y={-150} width={86} height={12} rx={4} fill={INK} opacity={0.3} />)}
  </g>
);

const Desk: React.FC<{y: number}> = ({y}) => (
  <g>
    <rect x={0} y={y} width={1080} height={80} fill={PUTTY} stroke={INK} strokeWidth={6} />
    <rect x={0} y={y + 80} width={1080} height={40} fill="#2C353B" />
  </g>
);

/** 12-17 S4's hand and cursor as shipped: the hand is one path, the cursor loops on its own */
const Shipped: React.FC<{f: number}> = ({f}) => {
  const cx = 380 + 90 * Math.sin(f / 7.1), cy = 230 + 50 * Math.cos(f / 5.3);
  return (
    <g>
      <Screen x={380} y={420} />
      <g transform={`translate(${cx} ${cy})`}><path d="M0 0 L0 40 L10 30 L18 48 L26 44 L18 27 L32 27 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" /></g>
      <g transform={`translate(${800 + 14 * Math.sin(41 / 7)} ${400})`}>
        <ContactShadow cx={0} cy={18} rx={60} ry={8} opacity={0.4} />
        <ellipse cx={0} cy={0} rx={46} ry={26} fill="#E6E9EC" stroke={INK} strokeWidth={5} />
        <path d="M-30 -14 Q-10 -60 40 -54 L120 -40 L130 6 L40 10 Q0 14 -30 -14 Z" fill="#c98e64" stroke={INK} strokeWidth={5} />
        <path d="M40 -54 L120 -40 L130 6 L190 0 L180 -62 Z" fill="#D8CCB2" stroke={INK} strokeWidth={5} />
        <path d="M150 -58 L160 2" stroke="#5E7A4A" strokeWidth={10} />
      </g>
    </g>
  );
};

// the reach: across to the first card, a click, down-right to the third, a click, back to rest
const KEYS: MouseKey[] = [
  {f: 0, x: 0, y: 0}, {f: 12, x: 0, y: 0}, {f: 30, x: -60, y: -26}, {f: 50, x: -60, y: -26},
  {f: 72, x: 44, y: -20}, {f: 96, x: 44, y: -20}, {f: 120, x: 0, y: 0},
];
const CLICKS = [40, 84];

const Driven: React.FC<{f: number}> = ({f}) => {
  const map: CursorMap = {x0: 470, y0: 1390, gain: 2.6, clip: {x: 196, y: 1196, w: 392, h: 260}};
  const [cx, cy] = cursorAt(mousePath(f, KEYS, 1, 3), map);
  const press = mouseClick(f, CLICKS).press;
  return (
    <g>
      <Screen x={380} y={1500} />
      <MouseCursor x={cx} y={cy} press={press} ring="#36504C" />
      <MouseHand f={f} x={800} y={1480} s={1.15} keys={KEYS} clicks={CLICKS} seed={3} />
    </g>
  );
};

export const MouseHandLook: React.FC = () => {
  const f = useCurrentFrame() % 150;
  return (
    <AbsoluteFill style={{backgroundColor: WALL}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={WALL} />
        <Desk y={420} />
        <text x={40} y={80} fontFamily="monospace" fontSize={30} fontWeight={700} fill={PARCH}>12-17 S4 AS SHIPPED</text>
        <Shipped f={f} />
        <rect y={960} width={1080} height={6} fill={INK} />
        <Desk y={1500} />
        <text x={40} y={1040} fontFamily="monospace" fontSize={30} fontWeight={700} fill={PARCH}>MOUSEHAND · THE HAND STEERS</text>
        <Driven f={f} />
      </svg>
    </AbsoluteFill>
  );
};
