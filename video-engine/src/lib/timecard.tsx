import React from 'react';
import {objectAct, ObjectAct} from './objectact';
import {MONO} from './prospect';

// TimeCard, NET-NEW 2026-12-12 ("The Card Stays"). A manila time card with thickness, a dented
// top corner and a rack hanger notch, whose FACE is its own printing: the two IN and OUT clock-stamp
// boxes are the eyes (violet stamp marks are the pupils), the column-header rules above them are
// the brows, and the NAME line is the mouth (it carries the label). Its body is a grid of hour
// cells as DATA: any cell can be punched (an orange-rimmed hole, opening 0..1) or filled (new
// work, a sea-glass cell, 0..1). Local space: the card is 300 wide and 440 tall with its top-left
// at (0, 0); place it with x, y (top-left) and s (scale). `cues` drive objectAct (lean, eyes,
// brows), so the card ACTS on its beats instead of only pulsing.

export const TC = {
  manila: '#E8CF95', manilaD: '#C9AE6E', manilaL: '#F6E6BC', edge: '#B39450',
  ink: '#1C2530', grid: '#4A4E5A', violet: '#5B4A8C', orange: '#FF7A2E', orangeD: '#C4541A',
  sea: '#3E9C86', seaD: '#2B7363', seaL: '#7CCAB5',
};

export const TC_W = 300, TC_H = 440;
export const TC_COLS = 5, TC_ROWS = 10;
const GX = 24, GY = 168, GW = 252, GH = 250; // the grid box, card-local
export const cellCentre = (i: number, cols = TC_COLS, rows = TC_ROWS) => {
  const c = i % cols, r = Math.floor(i / cols);
  return {x: GX + (c + 0.5) * (GW / cols), y: GY + (r + 0.5) * (GH / rows)};
};

export const TimeCard: React.FC<{
  f: number;
  x: number;
  y: number;
  s?: number;
  /** the NAME line, printed on the mouth rule */
  label?: string;
  /** cell index -> opening 0..1 */
  punched?: Record<number, number>;
  /** cell index -> new-work fill 0..1 (drawn over a punched hole) */
  filled?: Record<number, number>;
  /** dashed blueprint register (the stress test copy) */
  blueprint?: boolean;
  cues?: number[];
  /** side the cue is on: -1 left, 1 right */
  toward?: number;
  seed?: number;
  /** extra look, -1..1, added to the act's look (eyes follow a thing) */
  look?: number;
  /** 0..1 mouth smile; negative is a small frown */
  smile?: number;
  shadow?: boolean;
  /** false holds the eyes open (a beat where a blink would read as sleep) */
  blink?: boolean;
}> = ({f, x, y, s = 1, label = 'NAME', punched = {}, filled = {}, blueprint = false, cues = [], toward = 1, seed = 0, look = 0, smile = 0.15, shadow = true, blink = true}) => {
  const a: ObjectAct = objectAct(f, cues, {toward: cues.map(() => toward), seed});
  const lookX = Math.max(-1, Math.min(1, look + a.lookMix * a.lookDir + a.saccade * 0.3));
  const lineCol = blueprint ? '#3E6E9A' : TC.ink;
  const body = blueprint ? '#EEF4F8' : TC.manila;
  const bodyD = blueprint ? '#D6E3EC' : TC.manilaD;
  const dash = blueprint ? '9 6' : undefined;
  const cellW = GW / TC_COLS, cellH = GH / TC_ROWS;
  const eye = (cx: number, txt: string) => {
    const bw = 74, bh = 44;
    const lid = blink && a.blink && f > 30 ? 1 : 0;
    return (
      <g>
        <text x={cx} y={70} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={TC.grid} letterSpacing={1}>{txt}</text>
        {/* the brow: the column-header rule, lifting and furrowing */}
        <line x1={cx - bw / 2} y1={78} x2={cx + bw / 2} y2={78} stroke={lineCol} strokeWidth={4} strokeLinecap="round"
          transform={`rotate(${(txt === 'IN' ? -1 : 1) * a.brow * 0.6} ${cx} 78) translate(0 ${-a.wide * 5})`} />
        <rect x={cx - bw / 2} y={84} width={bw} height={bh} rx={6} fill="#FBF3DA" stroke={lineCol} strokeWidth={3.5} strokeDasharray={dash} />
        {lid ? (
          <g>
            <rect x={cx - bw / 2 + 2} y={86} width={bw - 4} height={bh - 4} rx={5} fill={bodyD} />
            <path d={`M${cx - 26} ${106} Q${cx} ${114} ${cx + 26} ${106}`} stroke={lineCol} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g transform={`translate(${lookX * 14} ${-a.wide * 2})`}>
            {/* the violet time stamp as the pupil: a smudged rounded mark with a tiny printed time */}
            <ellipse cx={cx} cy={106} rx={13 + a.wide * 2} ry={13 + a.wide * 2} fill={TC.violet} opacity={0.92} />
            <ellipse cx={cx - 4} cy={101} rx={4} ry={4} fill="#FFFFFF" opacity={0.85} />
            <path d={`M${cx - 8} ${116} h16`} stroke="#3B2E63" strokeWidth={2} opacity={0.6} />
          </g>
        )}
      </g>
    );
  };
  const sm = Math.max(-1, Math.min(1, smile + a.perform * 0.12));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`translate(${TC_W / 2} ${TC_H}) rotate(${a.lean * 0.6}) translate(0 ${-a.lift * 0.6}) scale(${a.sx} ${a.sy}) translate(${-TC_W / 2} ${-TC_H})`}>
        {shadow && <ellipse cx={TC_W / 2 + 10} cy={TC_H + 6} rx={TC_W * 0.52} ry={14} fill="#1C2530" opacity={0.22} />}
        {/* thickness: a darker card edge offset down-right */}
        <path d={`M8 10 H${TC_W - 22} L${TC_W + 6} 38 V${TC_H + 6} H8 Z`} fill={TC.edge} opacity={blueprint ? 0.25 : 1} />
        {/* the card face with its dented top-right corner and the hanger notch */}
        <path d={`M0 0 H${TC_W - 30} L${TC_W - 12} 10 L${TC_W} 30 V${TC_H} H0 Z`} fill={body} stroke={lineCol} strokeWidth={5} strokeLinejoin="round" strokeDasharray={dash} />
        <path d={`M${TC_W - 30} 0 L${TC_W - 22} 20 L${TC_W} 30`} fill={bodyD} stroke={lineCol} strokeWidth={3} strokeLinejoin="round" />
        {!blueprint && <path d={`M0 ${TC_H * 0.55} H${TC_W} V${TC_H} H0 Z`} fill={bodyD} opacity={0.35} />}
        {!blueprint && <path d={`M10 14 H${TC_W - 44}`} stroke={TC.manilaL} strokeWidth={6} strokeLinecap="round" opacity={0.8} />}
        <rect x={TC_W / 2 - 20} y={14} width={40} height={16} rx={8} fill={TC.ink} opacity={0.85} />
        {/* header band rules and the eyes */}
        <path d={`M14 54 H${TC_W - 14}`} stroke={lineCol} strokeWidth={2.5} strokeDasharray={dash} />
        {eye(96, 'IN')}
        {eye(204, 'OUT')}
        {/* the NAME line as the mouth */}
        <text x={24} y={158} fontFamily={MONO} fontWeight={700} fontSize={11} fill={TC.grid}>NAME</text>
        <path d={`M62 ${160} Q${TC_W / 2} ${160 + sm * 8} ${TC_W - 24} ${160}`} stroke={lineCol} strokeWidth={3} fill="none" strokeLinecap="round" />
        <text x={TC_W / 2 + 18} y={153} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={TC.ink} letterSpacing={0.5}>{label}</text>
        {/* the grid of hour cells */}
        <rect x={GX} y={GY} width={GW} height={GH} fill="none" stroke={lineCol} strokeWidth={3} strokeDasharray={dash} />
        {Array.from({length: TC_COLS - 1}, (_, i) => (
          <line key={`c${i}`} x1={GX + cellW * (i + 1)} y1={GY} x2={GX + cellW * (i + 1)} y2={GY + GH} stroke={TC.grid} strokeWidth={1.6} strokeDasharray={dash} opacity={0.8} />
        ))}
        {Array.from({length: TC_ROWS - 1}, (_, i) => (
          <line key={`r${i}`} x1={GX} y1={GY + cellH * (i + 1)} x2={GX + GW} y2={GY + cellH * (i + 1)} stroke={TC.grid} strokeWidth={1.6} strokeDasharray={dash} opacity={0.8} />
        ))}
        {Array.from({length: TC_COLS * TC_ROWS}, (_, i) => {
          const c = cellCentre(i);
          const o = Math.max(0, Math.min(1, punched[i] ?? 0));
          const fl = Math.max(0, Math.min(1, filled[i] ?? 0));
          return (
            <g key={`p${i}`}>
              {o > 0 && (
                <g>
                  <ellipse cx={c.x} cy={c.y} rx={(cellW * 0.36) * o + 1} ry={(cellH * 0.38) * o + 1} fill={TC.orange} />
                  <ellipse cx={c.x} cy={c.y + 1} rx={(cellW * 0.27) * o} ry={(cellH * 0.27) * o} fill={TC.ink} />
                  <ellipse cx={c.x - 3} cy={c.y - 3} rx={(cellW * 0.1) * o} ry={(cellH * 0.08) * o} fill="#FFC79E" opacity={0.7} />
                </g>
              )}
              {fl > 0 && (
                <g transform={`translate(${c.x} ${c.y}) scale(${0.4 + 0.6 * fl}) translate(${-c.x} ${-c.y})`} opacity={Math.min(1, fl * 1.6)}>
                  <rect x={c.x - cellW * 0.4} y={c.y - cellH * 0.38} width={cellW * 0.8} height={cellH * 0.76} rx={4} fill={TC.sea} stroke={TC.seaD} strokeWidth={2.4} />
                  <rect x={c.x - cellW * 0.32} y={c.y - cellH * 0.3} width={cellW * 0.3} height={cellH * 0.18} rx={2} fill={TC.seaL} opacity={0.8} />
                </g>
              )}
            </g>
          );
        })}
        {/* printed row hours down the left margin */}
        {Array.from({length: TC_ROWS}, (_, r) => (
          <text key={`h${r}`} x={GX - 6} y={GY + cellH * (r + 0.66)} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={9} fill={TC.grid} opacity={0.8}>{r + 8}</text>
        ))}
        <text x={GX} y={GY + GH + 15} fontFamily={MONO} fontWeight={800} fontSize={11} fill={TC.grid} letterSpacing={1}>HOURS OF WORK</text>
      </g>
    </g>
  );
};

/** a lifted cell: a round orange plug, for chips in flight and in the jar */
export const Plug: React.FC<{x: number; y: number; r?: number; rot?: number; o?: number}> = ({x, y, r = 14, rot = 0, o = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
    <ellipse cx={2} cy={3} rx={r} ry={r * 0.9} fill={TC.orangeD} />
    <ellipse cx={0} cy={0} rx={r} ry={r * 0.9} fill={TC.orange} stroke={TC.ink} strokeWidth={2.4} />
    <ellipse cx={-r * 0.3} cy={-r * 0.3} rx={r * 0.3} ry={r * 0.22} fill="#FFC79E" opacity={0.75} />
  </g>
);
