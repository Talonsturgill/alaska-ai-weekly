import React from 'react';
import {ContactShadow} from './lighting';
import {objectAct} from './objectact';

/**
 * SAFEMARK (net-new 2026-12-08, "Slack Water"; Gate 0D recast from a red nun).
 *
 * A SAFE-WATER MARK, the mid-channel buoy that belongs between the banks and favours neither: a
 * pillar buoy with RED AND WHITE VERTICAL STRIPES, a short lattice mast and a single RED BALL TOPMARK,
 * on a flared float collar. A red nun is a side marker (red right returning), so in a story about two
 * sides it would read as a mark for one of them; the safe-water mark is neutral by its own meaning.
 *
 * Its face is built from its own parts, never porthole rings: two bolted INSPECTION HATCHES on the
 * pillar are the eyes (each hatch has a dark glass slit that looks left and right, and its cover plate
 * lowers as a lid), the two lifting lugs above them tilt as brows, and a drain slot under them is the
 * mouth. It carries no number (a number on a buoy in a vote story reads as a tally).
 *
 * Acts: it LEANS with a current (`lean`, degrees), it BOBS (always), its topmark ball swings on its
 * stalk, it TURNS slowly on its mooring (`turn` 0..1 rolls the stripes round the pillar), and it
 * performs on `cues` (anticipation lift, dip, overshoot, settle). Emotions calm, curious, uneasy,
 * steady only: it never smiles or frowns at a side. Origin is the waterline centre; at s 1 it stands
 * about 360 px above the water and is 170 px wide at the collar.
 *
 * ACTING (machine pass 2026-12-08, opt-in `act`): judge 2 measured the 12-08 SafeMark strip at 5.5
 * percent ("a rigid tilting sprite") and judge 3 asked for a reaction to the 4 to 3. With
 * `act={{cues, toward}}` it performs each cue through lib/objectact.ts: it sinks and squashes in
 * anticipation, rises and leans into the cue as the hatches turn to it and open wide and the lugs
 * lift, overshoots, settles at a held lean toward it with a double blink, then lets go. `toward`
 * (-1..1 per cue) is the side the cue is on. Without `act` it draws exactly as before.
 */
export const SM = {
  ink: '#15181F',
  red: '#D8402E',
  redL: '#F2705A',
  redD: '#93281C',
  white: '#F2EEE6',
  whiteD: '#C9C1B6',
  collar: '#3A3438',
  collarL: '#5C5258',
  steel: '#A9A39F',
  glass: '#1E2228',
  foam: '#E4E0E2',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** cue envelope: an anticipation lift, a dip, an overshoot and a settle (frames) */
export function safeMarkPulse(f: number, cues: number[] = []): number {
  let best = 1e9;
  for (const c of cues) {
    const t = f - c;
    if (t >= -6 && t < 48 && Math.abs(t) < Math.abs(best)) best = t;
  }
  if (best > 48) return 0;
  if (best < 0) return -0.3 * (1 + best / 6);
  const u = best / 28;
  return Math.exp(-3.2 * u) * Math.sin(Math.PI * Math.min(1, best / 9)) * (1 - 0.35 * Math.cos(8 * u));
}

export type SafeMarkEmotion = 'calm' | 'curious' | 'uneasy' | 'steady';

export interface SafeMarkProps {
  f: number;
  x: number;
  y: number;
  s?: number;
  /** degrees the mark leans with the current (positive tips the topmark toward +x) */
  lean?: number;
  /** 0..1 the stripes roll round the pillar as it turns on its mooring */
  turn?: number;
  emotion?: SafeMarkEmotion;
  /** -1..1 where the hatch slits look */
  look?: number;
  cues?: number[];
  swell?: number;
  rain?: boolean;
  shadow?: boolean;
  gain?: number;
  /** opt-in acting beats (lib/objectact.ts): frames to perform on, and the side each cue is on */
  act?: {cues: number[]; toward?: number[]; seed?: number};
}

export const SafeMark: React.FC<SafeMarkProps> = ({
  f, x, y, s = 1, lean = 0, turn = 0, emotion = 'calm', look: look0 = 0, cues = [], swell = 1, rain = true, shadow = true, gain = 1,
  act,
}) => {
  const A = act ? objectAct(f, act.cues, {toward: act.toward, seed: act.seed ?? Math.round(x), gain}) : null;
  const look = A ? Math.max(-1, Math.min(1, look0 + (A.lookDir - look0) * A.lookMix + A.saccade)) : look0;
  const pulse = safeMarkPulse(f, cues) * gain;
  const bob = gain * swell * (6 * Math.sin(f / 17 + x * 0.004) + 2.5 * Math.sin(f / 6.7 + 1.1));
  const rock = gain * swell * 2.4 * Math.sin(f / 21 + 0.4) - pulse * 7;
  const tilt = lean + rock + (A ? A.lean : 0);
  const swing = -tilt * 0.6 + 5 * Math.sin(f / 13 + 0.8) * gain;
  const id = `sm${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const blink = A ? A.blink : (f + Math.round(x * 0.7)) % 107 < 4;
  const lid = (emotion === 'uneasy' ? 0.42 : emotion === 'steady' ? 0.24 : emotion === 'curious' ? 0.08 : 0.3) * (A ? 1 - A.wide : 1) * (blink ? 0 : 1) + (blink ? 0.92 : 0);
  const brow = (emotion === 'uneasy' ? 8 : emotion === 'curious' ? -7 : emotion === 'steady' ? 2 : 0) + (A ? A.brow : 0);
  // pillar geometry (local, waterline 0): collar -34..0 half width 85, pillar -34..-250 tapering 58 -> 44
  const PB = -34, PT = -250, WB = 58, WT = 44;
  const pillar = `M ${-WB} ${PB} L ${-WT} ${PT} Q 0 ${PT - 14} ${WT} ${PT} L ${WB} ${PB} Z`;
  // vertical stripes: 6 bands across the visible face, rolled by `turn`
  const roll = clamp01(turn) * 2;
  const stripes: {c0: number; c1: number; isRed: boolean; k: number}[] = [];
  for (let k = -2; k < 8; k++) {
    const a0 = -Math.PI / 2 + (k + (roll % 2)) * (Math.PI / 6);
    const a1 = a0 + Math.PI / 6;
    const lo = Math.max(-Math.PI / 2, a0), hi = Math.min(Math.PI / 2, a1);
    if (hi <= lo) continue;
    stripes.push({c0: Math.sin(lo), c1: Math.sin(hi), isRed: ((k % 2) + 2) % 2 === 0, k});
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow && <ContactShadow cx={tilt * 1.2} cy={10} rx={120} ry={13} opacity={0.3} />}
      {/* mooring chain under the waterline */}
      <path d={`M 0 8 Q ${10 * Math.sin(f / 30)} 120 -6 240`} stroke={SM.ink} strokeWidth={6} fill="none" strokeDasharray="10 7" opacity={0.35} />
      <g transform={A ? `translate(0 ${bob - pulse * 16 + A.lift}) rotate(${tilt} 0 0) scale(${A.sx} ${A.sy})` : `translate(0 ${bob - pulse * 16}) rotate(${tilt} 0 0)`}>
        <defs>
          <clipPath id={`${id}p`}><path d={pillar} /></clipPath>
          <linearGradient id={`${id}sh`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity={0.22} /><stop offset="0.35" stopColor="#fff" stopOpacity={0} />
            <stop offset="0.7" stopColor="#000" stopOpacity={0.05} /><stop offset="1" stopColor="#000" stopOpacity={0.32} />
          </linearGradient>
        </defs>
        {/* lattice mast and the topmark ball on its stalk */}
        <path d={`M -18 ${PT + 4} L -8 ${PT - 70} M 18 ${PT + 4} L 8 ${PT - 70} M -15 ${PT - 20} L 13 ${PT - 44} M 15 ${PT - 20} L -13 ${PT - 44}`} stroke={SM.ink} strokeWidth={6} strokeLinecap="round" />
        <path d={`M -8 ${PT - 70} L 8 ${PT - 70}`} stroke={SM.ink} strokeWidth={7} strokeLinecap="round" />
        <g transform={`translate(0 ${PT - 72}) rotate(${swing})`}>
          <line x1={0} y1={0} x2={0} y2={-30} stroke={SM.ink} strokeWidth={6} />
          <circle cx={0} cy={-58} r={28} fill={SM.red} stroke={SM.ink} strokeWidth={6} />
          <circle cx={-9} cy={-67} r={9} fill={SM.redL} opacity={0.8} />
          <path d="M 12 -42 A 26 26 0 0 0 22 -66" stroke={SM.redD} strokeWidth={6} fill="none" opacity={0.7} />
        </g>
        {/* the pillar with vertical stripes */}
        <path d={pillar} fill={SM.white} />
        <g clipPath={`url(#${id}p)`}>
          {stripes.filter((st) => st.isRed).map((st) => (
            <path key={st.k} d={`M ${st.c0 * WB} ${PB} L ${st.c0 * WT} ${PT - 14} L ${st.c1 * WT} ${PT - 14} L ${st.c1 * WB} ${PB} Z`} fill={SM.red} />
          ))}
          <rect x={-WB} y={PT - 20} width={WB * 2} height={PB - PT + 20} fill={`url(#${id}sh)`} />
          {[0.3, 0.62].map((k) => <path key={k} d={`M ${-WB} ${PB + (PT - PB) * k} Q 0 ${PB + (PT - PB) * k + 6} ${WB} ${PB + (PT - PB) * k}`} stroke={SM.ink} strokeWidth={2.5} opacity={0.35} fill="none" />)}
        </g>
        <path d={pillar} fill="none" stroke={SM.ink} strokeWidth={7} strokeLinejoin="round" />
        {/* the face: two bolted inspection hatches as eyes, lifting lugs as brows, a drain slot mouth */}
        {[-24, 24].map((cx, i) => (
          <g key={i} transform={`translate(${cx} ${PB - 150})`}>
            <rect x={-19} y={-17} width={38} height={34} rx={9} fill={SM.whiteD} stroke={SM.ink} strokeWidth={4.5} />
            <rect x={-11} y={-6} width={22} height={13} rx={6} fill={SM.glass} />
            <ellipse cx={-4 + look * (A ? 9 : 6)} cy={0} rx={4.5} ry={4} fill="#EDE8DF" opacity={0.85} />
            {/* the cover plate lowers as a lid */}
            <rect x={-19} y={-17} width={38} height={4 + 30 * lid} rx={8} fill={SM.steel} stroke={SM.ink} strokeWidth={3} />
            {[[-14, -12], [14, -12], [-14, 12], [14, 12]].map(([bx, by], j) => <circle key={j} cx={bx} cy={by} r={2.2} fill={SM.ink} />)}
          </g>
        ))}
        {[-24, 24].map((cx, i) => (
          <g key={`l${i}`} transform={`translate(${cx} ${PB - 182}) rotate(${(i === 0 ? 1 : -1) * brow})`}>
            <rect x={-14} y={-5} width={28} height={10} rx={4} fill={SM.steel} stroke={SM.ink} strokeWidth={3.5} />
          </g>
        ))}
        <rect x={-14} y={PB - 112} width={28} height={7} rx={3.5} fill={SM.ink} transform={`translate(0 ${emotion === 'uneasy' ? 2 : 0})`} />
        {/* float collar */}
        <path d={`M -86 ${PB} Q -92 -8 -70 4 L 70 4 Q 92 -8 86 ${PB} Q 0 ${PB - 16} -86 ${PB} Z`} fill={SM.collar} stroke={SM.ink} strokeWidth={6} />
        <path d={`M -78 ${PB + 6} Q 0 ${PB - 6} 78 ${PB + 6}`} stroke={SM.collarL} strokeWidth={5} fill="none" />
        {rain && Array.from({length: 4}).map((_, k) => {
          const ph = ((f + k * 11) % 40) / 40;
          return <ellipse key={k} cx={-66 + k * 44} cy={-2 + ph * 30} rx={2.5} ry={5} fill={SM.foam} opacity={0.7 * (1 - ph)} />;
        })}
      </g>
      <path d={`M -118 ${4 + bob * 0.3} ${Array.from({length: 10}).map((_, k) => {
        const xx = -118 + (k + 0.5) * 23.6;
        const yy = 4 + bob * 0.3 - (3 + 5 * Math.abs(Math.sin(k * 1.9 + f / 10)));
        return `Q ${xx - 6} ${yy} ${xx + 11.8} ${4 + bob * 0.3}`;
      }).join(' ')} L 118 ${12 + bob * 0.3} L -118 ${12 + bob * 0.3} Z`} fill={SM.foam} stroke={SM.ink} strokeWidth={2} opacity={0.88} />
      {Math.abs(lean) > 1 && Array.from({length: 5}).map((_, k) => {
        const ph = ((f * 1.4 + k * 17) % 70) / 70;
        const dir = lean > 0 ? 1 : -1;
        return <path key={`w${k}`} d={`M ${dir * (100 + ph * 220)} ${12 + k * 6} l ${dir * 40} 0`} stroke={SM.foam} strokeWidth={4} strokeLinecap="round" opacity={(1 - ph) * clamp01(Math.abs(lean) / 10)} />;
      })}
    </g>
  );
};
