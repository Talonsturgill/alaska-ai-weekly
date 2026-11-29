import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {TopCanopy} from './lib/canopy';

// CanopyLook: the look-dev stand for lib/canopy.tsx (machine pass 2026-11-29, queue basin-canopy-texture).
// Top: the overhead forest Ep1129 shipped (S5's Canopy, a lattice of inked circles in three hashed
// colours), which the flow critic labelled "bubble wrap at thumb scale". Bottom: TopCanopy at the same
// crown size with its defaults (stands, lobed broadleaf and star spruce crowns, key light, cast shadow,
// a travelling gust). Probe: scripts/probe_frames.sh CanopyLook 0,1; measured by scripts/canopy_check.py.
const INK = '#14201E';
const OLD = {spruce: '#1F4A44', leafD: '#4E6E38', leaf: '#7FA35A'};
const h01 = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const CANOPY_LOOK_BOXES = {old: [0, 120, 1080, 820], lib: [0, 1000, 1080, 820]};

const Lattice: React.FC<{x: number; y: number; w: number; h: number; seed?: number}> = ({x, y, w, h, seed = 9}) => {
  const els = [];
  for (let i = 0; i < Math.ceil(w / 40) + 1; i++) for (let j = 0; j < Math.ceil(h / 36) + 1; j++) {
    const v = h01(seed + i, j);
    els.push(<circle key={`${i}-${j}`} cx={i * 40 + (j % 2) * 20} cy={j * 36} r={18 + 5 * v}
      fill={v < 0.4 ? OLD.spruce : v < 0.8 ? OLD.leafD : OLD.leaf} stroke={INK} strokeWidth={1.2} />);
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id="lat"><rect width={w} height={h} /></clipPath>
      <g clipPath="url(#lat)"><rect width={w} height={h} fill={OLD.leafD} />{els}</g>
    </g>
  );
};

export const CanopyLook: React.FC = () => {
  const f = useCurrentFrame();
  const [ox, oy, ow, oh] = CANOPY_LOOK_BOXES.old;
  const [lx, ly, lw, lh] = CANOPY_LOOK_BOXES.lib;
  return (
    <AbsoluteFill style={{backgroundColor: '#E8E2D2'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill="#E8E2D2" />
        <text x={540} y={80} textAnchor="middle" fontFamily="monospace" fontSize={30} fill={INK}>EP1129 LATTICE (SHIPPED)</text>
        <Lattice x={ox} y={oy} w={ow} h={oh} />
        <text x={540} y={975} textAnchor="middle" fontFamily="monospace" fontSize={30} fill={INK}>LIB TOPCANOPY</text>
        <TopCanopy f={f} x={lx} y={ly} w={lw} h={lh} seed={7} crown={22} />
      </svg>
    </AbsoluteFill>
  );
};
