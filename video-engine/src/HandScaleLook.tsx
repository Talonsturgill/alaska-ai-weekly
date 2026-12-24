import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Hand} from './lib/hand';

// =============================================================================
// HandScaleLook: the hand at film scale (machine pass 2026-12-23, queue panel-art-flat-props repeat 2).
// Top: Ep1223 S2's episode-local labelling hand as shipped (a fist blob with ellipse knuckles round a
// marker, s 0.62 and 0.8), which every round-2 seat called a mitten or paddle. Bottom: the lib Hand
// (lib/hand.tsx) in the same salmon skin, grip 'tool', the same marker as its child, at about the same
// on-screen size, writing on cues. figure_rig_check now fails an episode-local hand that skips it.
//   scripts/probe_frames.sh HandScaleLook 0.5,1.0,1.5
// =============================================================================

const INK = '#15161D';
const SALMON = '#F58B7C', SALMON_D = '#C9645A', IVORY = '#FFF8E6';

/** Ep1223's local Hand, copied verbatim for comparison (origin at the marker tip). */
const ShippedHand: React.FC<{x: number; y: number; rot?: number; s?: number}> = ({x, y, rot = -20, s = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {/* hand-rig: not a human hand (a frozen copy of the shipped defect, for the stand only) */}
    <polygon points="-9,0 9,0 14,-24 -14,-24" fill={INK} />
    <rect x={-16} y={-330} width={32} height={308} rx={9} fill={SALMON_D} stroke={INK} strokeWidth={4} />
    <rect x={-7} y={-320} width={7} height={290} rx={3} fill="#FFFFFF" opacity={0.3} />
    <rect x={-17} y={-384} width={34} height={60} rx={10} fill={IVORY} stroke={INK} strokeWidth={4} />
    <g transform="translate(0 -250)">
      <path d="M -58 -40 C -92 -10, -96 70, -60 120 C -30 160, 50 170, 92 130 C 120 100, 116 20, 86 -20 C 60 -52, -26 -64, -58 -40 Z" fill={SALMON} stroke={INK} strokeWidth={5} />
      <path d="M 70 120 C 96 92, 100 30, 80 -6" stroke={SALMON_D} strokeWidth={16} fill="none" opacity={0.6} strokeLinecap="round" />
      {[-42, -14, 14, 42].map((dx, i) => (
        <ellipse key={i} cx={dx} cy={128 - Math.abs(dx) * 0.12} rx={17} ry={15} fill={SALMON} stroke={INK} strokeWidth={4} />
      ))}
      <path d="M -66 40 C -44 60, -24 80, -8 104 C 0 118, 18 116, 18 102 C 14 82, -16 52, -42 24 Z" fill={SALMON} stroke={INK} strokeWidth={4} />
    </g>
  </g>
);

/** the same marker, drawn tip-down at the origin for lib Hand's tool slot */
const Marker: React.FC = () => (
  <g>
    <polygon points="-9,0 9,0 14,-24 -14,-24" fill={INK} />
    <rect x={-16} y={-250} width={32} height={228} rx={9} fill={SALMON_D} stroke={INK} strokeWidth={4} />
    <rect x={-7} y={-240} width={7} height={210} rx={3} fill="#FFFFFF" opacity={0.3} />
  </g>
);

export const HandScaleLook: React.FC = () => {
  const f = useCurrentFrame();
  const cues = [15, 45, 75, 105, 135];
  return (
    <AbsoluteFill style={{background: '#1E3A44'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={60} y={560} width={960} height={300} rx={14} fill="#E9E2CF" stroke={INK} strokeWidth={5} />
        <rect x={60} y={1360} width={960} height={300} rx={14} fill="#E9E2CF" stroke={INK} strokeWidth={5} />
        <text x={540} y={140} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#F4ECC2">EP1223 LOCAL HAND</text>
        <text x={540} y={1000} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#F4ECC2">LIB HAND, SAME SKIN</text>
        <ShippedHand x={330} y={700} rot={-24} s={0.62} />
        <ShippedHand x={760} y={720} rot={-22} s={0.8} />
        <Hand f={f} x={330} y={1500} s={0.62} angle={-24} cues={cues} strength={0.4} skin={SALMON} sleeve="#56646F" seed={1}><Marker /></Hand>
        <Hand f={f} x={760} y={1520} s={0.8} angle={-22} cues={cues.map((c) => c + 7)} strength={0.4} skin={SALMON} sleeve="#56646F" seed={2}><Marker /></Hand>
      </svg>
    </AbsoluteFill>
  );
};
