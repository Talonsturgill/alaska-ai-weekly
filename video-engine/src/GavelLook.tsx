import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Gavel, RaisedGavel} from './lib/auction';

// GavelLook: the look-dev stand for RaisedGavel in lib/auction.tsx (machine pass 2026-11-30, queue
// lib-gavel-raised). Top: the move 11-30's cut 1 made, the rest Gavel rotated to "raise" it, which tips
// its head toward the bench and read as mid-strike to the editor and the flow critic. Bottom: RaisedGavel,
// head up and handle down with air and a soft shadow under it, an UNDECIDED tag swaying from its hang
// point. Probe: scripts/probe_frames.sh GavelLook 0.5,2.5.
const INK = '#14201E';
const Bench: React.FC<{y: number}> = ({y}) => (
  <g>
    <rect x={140} y={y} width={800} height={36} rx={6} fill="#6B4A32" stroke={INK} strokeWidth={5} />
    <rect x={180} y={y + 36} width={720} height={300} fill="#57391F" stroke={INK} strokeWidth={5} />
    <rect x={180} y={y + 36} width={720} height={40} fill="#000" opacity={0.18} />
  </g>
);

export const GavelLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#E8E2D2'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill="#E8E2D2" />
        <rect x={0} y={958} width={1080} height={4} fill={INK} opacity={0.3} />
        <Bench y={700} />
        <Gavel x={560} y={560} s={1.1} rot={-60 + 3 * Math.sin(f / 9)} glint={0.4} />
        <Bench y={1620} />
        <RaisedGavel f={f} x={540} benchY={1620} s={1.1} air={150} tag="UNDECIDED" />
      </svg>
    </AbsoluteFill>
  );
};
