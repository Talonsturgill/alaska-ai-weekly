import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate, Easing} from 'remotion';
import {DialGauge} from './lib/dialgauge';

// =============================================================================
// DialGaugeLook: the look-dev stand for lib/dialgauge.tsx DialGauge (machine pass 2026-12-16, queue
// panel-art-flat-props). Top: 12-11 S3's dial as shipped (a brass disc, bare ticks, "gauge has no
// scale", "needle at about two thirds under 76%") beside DialGauge at the same size, both at 76.
// Middle: a 0 to 30 day scale with a threshold mark on a foot, a zoned dial, and the unnumbered
// form an absence claim needs. Bottom: one dial sweeping to 76 on the clock with the landing kick.
//   scripts/probe_frames.sh DialGaugeLook 0.5,2.0,3.5
// =============================================================================

const INK = '#141a22';
const DESK = '#7A8A7E';
const BRASS = '#C39A4A';
const CREAM = '#F3ECDA';
const COBALT = '#2F6FB3';

const ShippedDial: React.FC<{x: number; y: number; v: number; s: number}> = ({x, y, v, s}) => {
  const ang = -120 + 240 * (v / 100);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={0} r={170} fill={BRASS} stroke={INK} strokeWidth={8} />
      <circle cx={0} cy={0} r={148} fill={CREAM} stroke={INK} strokeWidth={5} />
      {Array.from({length: 11}, (_, i) => { const a = (-120 + 24 * i) * Math.PI / 180; return <line key={i} x1={Math.sin(a) * 118} y1={-Math.cos(a) * 118} x2={Math.sin(a) * 140} y2={-Math.cos(a) * 140} stroke={INK} strokeWidth={i % 5 === 0 ? 7 : 4} />; })}
      <path d={`M ${Math.sin(-120 * Math.PI / 180) * 100} ${-Math.cos(-120 * Math.PI / 180) * 100} A 100 100 0 ${ang > 60 ? 1 : 0} 1 ${Math.sin(ang * Math.PI / 180) * 100} ${-Math.cos(ang * Math.PI / 180) * 100}`} stroke={COBALT} strokeWidth={22} fill="none" />
      <g transform={`rotate(${ang})`}><path d="M -10 10 L 0 -128 L 10 10 Z" fill={INK} /></g>
      <circle cx={0} cy={0} r={18} fill="#8E6E2E" stroke={INK} strokeWidth={4} />
      <path d="M -120 -80 Q -60 -140 20 -136" stroke="#FFFFFF" strokeWidth={8} fill="none" opacity={0.5} />
    </g>
  );
};

export const DialGaugeLook: React.FC = () => {
  const f = useCurrentFrame();
  const cyc = f % 120;
  const v = 76 * Easing.out(Easing.cubic)(interpolate(cyc, [20, 44], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const kick = cyc < 44 ? 0 : Math.exp(-(cyc - 44) / 7);
  return (
    <AbsoluteFill style={{backgroundColor: DESK}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={DESK} />
        <rect y={0} width={1080} height={40} fill="#5E6A72" />
        <ShippedDial x={280} y={330} v={76} s={1.15} />
        <DialGauge f={f} x={800} y={330} s={1.15} value={76} zone={[0, 76]} unit="PERCENT" id="dg-a" />
        <DialGauge f={f} x={210} y={840} s={0.8} value={12} min={0} max={30} majors={6} minors={5} mark={30} unit="DAYS" foot id="dg-b" />
        <DialGauge f={f} x={540} y={840} s={0.8} value={41} zone={[60, 100]} zoneColor="#B5483C" metal="#8E99A3" id="dg-c" />
        <DialGauge f={f} x={870} y={840} s={0.8} value={50} numerals={false} metal="#5B6470" face="#E8EDF0" id="dg-d" />
        <DialGauge f={f} x={540} y={1470} s={1.75} value={v} kick={kick} zone={[0, v]} unit="PERCENT" foot id="dg-e" />
      </svg>
    </AbsoluteFill>
  );
};
