import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import {ModelledFolder} from './lib/folder';

// =============================================================================
// FolderLook: the look-dev stand for lib/folder.tsx ModelledFolder (machine pass 2026-12-11, queue
// panel-art-flat-props). Top: 12-11 S3's folder as shipped (a dark trapezoid in a lighter one, "a dark
// tray" to every seat) beside ModelledFolder in the same ink navy at the same size. Middle: manila
// at open 0, 0.35, 0.7 and 1. Bottom: one folder opening and closing on the clock, with a riffle.
//   scripts/probe_frames.sh FolderLook 0.5,2.0,3.5
// =============================================================================

const INK = '#141a22';
const DESK = '#6F7D72';
const NAVY = '#2B2F3A';

const ShippedTray: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y}) scale(0.62)`}>
    <path d="M -220 100 L 220 100 L 200 -20 L -200 -20 Z" fill={NAVY} stroke={INK} strokeWidth={6} />
    <path d="M -196 -16 L 196 -16 L 214 94 L -214 94 Z" fill="#3B4150" />
    <path d="M -200 -20 L 200 -20 L 186 -44 L -186 -44 Z" fill="#454C5C" stroke={INK} strokeWidth={5} />
    <path d="M -220 100 L 220 100 L 240 150 L -240 150 Z" fill="#3A3F4C" stroke={INK} strokeWidth={6} />
  </g>
);

export const FolderLook: React.FC = () => {
  const f = useCurrentFrame();
  const cyc = (f % 120) / 120;
  const open = interpolate(cyc, [0, 0.15, 0.5, 0.65, 1], [0, 0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: DESK}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={DESK} />
        <rect y={0} width={1080} height={40} fill="#5E6A72" />
        <ShippedTray x={280} y={330} />
        <ModelledFolder x={790} y={340} s={0.72} color={NAVY} label="FILED" seed={1} />
        <ModelledFolder x={300} y={720} s={0.7} open={0} label="DRAFT" seed={2} />
        <ModelledFolder x={790} y={720} s={0.7} open={0.35} label="DRAFT" seed={3} />
        <ModelledFolder x={300} y={1060} s={0.66} open={0.7} label="DRAFT" seed={4} />
        <ModelledFolder x={810} y={1060} s={0.66} open={1} label="DRAFT" seed={5} />
        <ModelledFolder f={f} x={540} y={1560} s={1.05} color="#B5483C" open={open}
          riffle={0.5 + 0.5 * Math.sin(f / 9)} tilt={0.7} label="MINUTES" seed={9} />
      </svg>
    </AbsoluteFill>
  );
};
