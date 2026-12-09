import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {INK, ContactShadow} from './lib/lighting';
import {TopFigure} from './lib/topfigure';

// Look-dev stand for lib/topfigure.tsx (machine pass 2026-12-09, engine advance, queue
// topdown-figure-unreadable). Top half: Ep1208 S3's overhead worker as shipped (left, copied here
// verbatim at its scale 2.1, "a mustard blob" to every seat for eight rounds) beside TopFigure at the
// same scale and coat (right), both walking on the same plank dock. Bottom half: the four heads
// (hardhat with hi-vis, cap, hood, hair) at feed scale 1.3, two standing and two walking, at four
// headings. Probe: scripts/probe_frames.sh TopFigureLook 0.5,1.0,1.5
const ShippedTopWorker: React.FC<{x: number; y: number; f: number; walk: number}> = ({x, y, f, walk}) => {
  const st = Math.sin(walk * 0.4);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={4} cy={4} rx={30} ry={22} opacity={0.35} />
      <ellipse cx={-14} cy={14 * st} rx={8} ry={12} fill="#2A2E36" stroke={INK} strokeWidth={3} />
      <ellipse cx={14} cy={-14 * st} rx={8} ry={12} fill="#2A2E36" stroke={INK} strokeWidth={3} />
      <ellipse cx={-34} cy={-12 * st} rx={7} ry={11} fill="#C9B070" stroke={INK} strokeWidth={3} />
      <ellipse cx={34} cy={12 * st} rx={7} ry={11} fill="#C9B070" stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={0} rx={30} ry={18} fill="#C9B070" stroke={INK} strokeWidth={4} />
      <path d="M -26 -4 Q 0 -14 26 -4" stroke="#8A7A44" strokeWidth={4} fill="none" />
      <circle cx={0} cy={0} r={15} fill="#A8924E" stroke={INK} strokeWidth={3.5} />
      <path d="M -10 -6 Q 0 -14 10 -6" stroke="#7A5A44" strokeWidth={3} fill="none" />
      <path d="M -24 -12 L 28 -6" stroke="#E9C27A" strokeWidth={4} opacity={0.8} />
      <line x1={22} y1={2} x2={44} y2={8 + 4 * Math.sin(f / 9)} stroke="#C9B070" strokeWidth={8} strokeLinecap="round" />
    </g>
  );
};

export const TopFigureLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#4F6A73'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={0} width={1080} height={1920} fill="#4F6A73" />
        {Array.from({length: 24}).map((_, i) => (
          <path key={i} d={`M ${(i * 137) % 1100 - 60} ${(i * 83 + f * 0.8) % 1920} q 40 -4 80 0 t 80 0`} stroke="#6F8A92" strokeWidth={3} fill="none" opacity={0.6} />
        ))}
        <rect x={60} y={260} width={960} height={560} fill="#8C6A48" stroke={INK} strokeWidth={5} />
        {Array.from({length: 18}).map((_, i) => <line key={i} x1={60} y1={290 + i * 30} x2={1020} y2={290 + i * 30} stroke="#6E5236" strokeWidth={3} />)}
        <g transform={`translate(290 ${540 - (f % 90) * 1.2}) scale(2.1)`}>
          <ShippedTopWorker x={0} y={0} f={f} walk={f * 0.55} />
        </g>
        <TopFigure f={f} x={790} y={540 - (f % 90) * 1.2} s={2.1} walk={1} coat="#C9B070" hatColor="#E8E4DA" />
        <rect x={60} y={1000} width={960} height={820} fill="#7E7A70" stroke={INK} strokeWidth={5} />
        <TopFigure f={f} x={300} y={1200} s={1.3} heading={0} walk={0} hat="hardhat" hivis coat="#2F4A6E" seed={2} />
        <TopFigure f={f} x={780} y={1200} s={1.3} heading={90} walk={1} hat="cap" coat="#7A2E2E" hatColor="#2F5D50" seed={3} />
        <TopFigure f={f} x={300} y={1600} s={1.3} heading={200} walk={1} hat="hood" coat="#3E6B4A" seed={4} />
        <TopFigure f={f} x={780} y={1600} s={1.3} heading={-40} walk={0} hat="hair" coat="#5A4A7A" reach={1} seed={5} />
      </svg>
    </AbsoluteFill>
  );
};
