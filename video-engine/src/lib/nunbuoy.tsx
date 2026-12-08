import React from 'react';
import {ContactShadow} from './lighting';
import {MONO, monoW} from './prospect';

/**
 * NUNBUOY (net-new 2026-12-08, "Slack Water").
 *
 * A red NUN channel buoy, the conical kind that marks one side of a channel: a vermilion cone on a short
 * drum, a cream number band round the drum, a lifting eye and a ring of chain at the cone's tip, and a
 * ballast skirt that shows faintly under the waterline. Its face sits on the cone: two porthole eyes
 * ringed in steel with two rust weld seams over them as brows, and a small mouth just above the number
 * band, so the buoy emotes with its eyes, brows and lean, never with a plate.
 *
 * Its acts: it LEANS with a current (`lean`, degrees, positive toward +x), it BOBS on the swell (always),
 * it TURNS slowly on its mooring (`turn` 0..1 narrows and re-widens the cone as if rotating), and it
 * performs on `cues` (a dip, an overshoot and a settle). Emotions are calm, curious, uneasy and steady
 * only. It never smiles or frowns at a side: a neutral channel marker in a story about a split vote.
 * Origin is the waterline centre. At s 1 it stands about 330 px above the water and 210 px wide.
 */
export const NB = {
  ink: '#15181F',
  red: '#E2452F',
  redL: '#FF7A5C',
  redD: '#9E2A1E',
  band: '#F1E6D0',
  bandD: '#CDBFA4',
  steel: '#B9C2C8',
  steelD: '#7E8A93',
  rust: '#7A3A22',
  water: '#1F4A4C',
  foam: '#DCEBEA',
  eye: '#F6F3EA',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** cue envelope: a dip with an anticipation lift, an overshoot and a settle (frames) */
export function nunPulse(f: number, cues: number[] = []): number {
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

export type NunEmotion = 'calm' | 'curious' | 'uneasy' | 'steady';

export interface NunBuoyProps {
  f: number;
  x: number;
  y: number;
  s?: number;
  /** degrees the buoy leans with the current (positive leans its tip toward +x) */
  lean?: number;
  /** 0..1 the cone narrows and re-widens as the buoy turns on its mooring */
  turn?: number;
  emotion?: NunEmotion;
  /** -1..1 look direction */
  look?: number;
  /** frames the buoy performs on */
  cues?: number[];
  /** swell amplitude multiplier */
  swell?: number;
  /** the number painted on the band (nun buoys carry even numbers); omit for none */
  num?: string;
  /** rain dripping off the cone */
  rain?: boolean;
  shadow?: boolean;
  gain?: number;
}

export const NunBuoy: React.FC<NunBuoyProps> = ({
  f, x, y, s = 1, lean = 0, turn = 0, emotion = 'calm', look = 0, cues = [], swell = 1, num = '4', rain = true, shadow = true, gain = 1,
}) => {
  const pulse = nunPulse(f, cues) * gain;
  const bob = gain * swell * (6 * Math.sin(f / 17 + x * 0.004) + 2.5 * Math.sin(f / 6.7 + 1.1));
  const rock = gain * swell * 2.6 * Math.sin(f / 21 + 0.4) + pulse * -7;
  const tilt = lean + rock;
  const tw = 1 - 0.16 * Math.sin(Math.PI * clamp01(turn));
  const id = `nb${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const blink = (f + Math.round(x * 0.7)) % 103 < 4;
  const open = blink ? 0.1 : 1;
  const lid = emotion === 'uneasy' ? 0.36 : emotion === 'steady' ? 0.22 : emotion === 'curious' ? 0.06 : 0.28;
  const browTilt = emotion === 'uneasy' ? 7 : emotion === 'curious' ? -6 : emotion === 'steady' ? 2 : 0;
  const mouthC = emotion === 'uneasy' ? -3 : emotion === 'curious' ? 1 : 2;
  // geometry (local, waterline at 0): drum from y -110 to 0 at half width 96, cone from -110 to -300
  const DW = 96, DT = -112, CT = -300;
  const cone = `M ${-DW + 6} ${DT} L ${-14} ${CT + 12} Q 0 ${CT} 14 ${CT + 12} L ${DW - 6} ${DT} Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow && <ContactShadow cx={tilt * 1.2} cy={10} rx={130} ry={14} opacity={0.32} />}
      {/* ballast skirt and chain under the waterline, seen through the water */}
      <g opacity={0.42}>
        <path d={`M ${-DW + 18} 4 L ${-40} 120 L 40 120 L ${DW - 18} 4 Z`} fill={NB.redD} stroke={NB.ink} strokeWidth={5} />
        <path d={`M 0 120 Q ${8 + 10 * Math.sin(f / 30)} 200 ${-4} 280`} stroke={NB.ink} strokeWidth={6} fill="none" strokeDasharray="10 7" />
      </g>
      <g transform={`translate(0 ${bob - pulse * 18}) rotate(${tilt} 0 0)`}>
        <defs>
          <linearGradient id={`${id}c`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={NB.redL} /><stop offset="0.38" stopColor={NB.red} /><stop offset="0.8" stopColor={NB.redD} /><stop offset="1" stopColor="#7E1F15" />
          </linearGradient>
          <linearGradient id={`${id}d`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={NB.red} /><stop offset="0.5" stopColor={NB.redD} /><stop offset="1" stopColor="#6E1A12" />
          </linearGradient>
        </defs>
        <g transform={`scale(${tw} 1)`}>
          {/* drum */}
          <path d={`M ${-DW} ${DT} L ${DW} ${DT} L ${DW} -8 Q 0 14 ${-DW} -8 Z`} fill={`url(#${id}d)`} stroke={NB.ink} strokeWidth={7} strokeLinejoin="round" />
          {/* number band */}
          <path d={`M ${-DW + 2} -84 L ${DW - 2} -84 L ${DW - 2} -40 Q 0 -30 ${-DW + 2} -40 Z`} fill={NB.band} stroke={NB.ink} strokeWidth={4} />
          <path d={`M ${DW * 0.35} -82 L ${DW - 4} -82 L ${DW - 4} -44 Q ${DW * 0.6} -40 ${DW * 0.35} -38 Z`} fill={NB.bandD} opacity={0.7} />
          {/* rivets along the drum seam */}
          {Array.from({length: 9}).map((_, k) => <circle key={k} cx={-DW + 14 + k * 21} cy={DT + 12} r={3.2} fill={NB.redD} stroke={NB.ink} strokeWidth={1.2} />)}
          {/* cone */}
          <path d={cone} fill={`url(#${id}c)`} stroke={NB.ink} strokeWidth={7} strokeLinejoin="round" />
          {/* the key-side highlight and the far-side core shade on the cone */}
          <path d={`M ${-DW + 30} ${DT - 6} L ${-18} ${CT + 30}`} stroke="#fff" strokeWidth={9} opacity={0.28} strokeLinecap="round" />
          <path d={`M ${DW - 26} ${DT - 4} L ${18} ${CT + 26} L ${30} ${CT + 34} L ${DW - 10} ${DT - 2} Z`} fill={NB.ink} opacity={0.18} />
          {/* weld seam rings round the cone */}
          {[0.32, 0.62].map((k) => {
            const yy = DT + (CT - DT) * k;
            const hw = (DW - 6) * (1 - k) + 14 * k;
            return <path key={k} d={`M ${-hw} ${yy} Q 0 ${yy + 7} ${hw} ${yy}`} stroke={NB.redD} strokeWidth={4} fill="none" />;
          })}
          {/* rust streaks under the brows */}
          <path d={`M -34 ${DT - 60} q -3 20 2 34 M 40 ${DT - 56} q 4 18 -1 30`} stroke={NB.rust} strokeWidth={3} opacity={0.5} fill="none" />
          {/* the number */}
          {num && <text x={0} y={-51} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={NB.ink}
            textLength={Math.min(DW * 1.4, monoW(num, 34))}>{num}</text>}
          {/* the face: porthole eyes, weld-seam brows, a small mouth above the band */}
          {[-30, 30].map((cx, i) => (
            <g key={i} transform={`translate(${cx} ${DT - 74})`}>
              <circle r={19} fill={NB.steel} stroke={NB.ink} strokeWidth={4.5} />
              <circle r={13} fill={NB.eye} stroke={NB.ink} strokeWidth={2.5} />
              <ellipse cx={look * 4} cy={1.5} rx={6.8} ry={7.8 * open} fill={NB.ink} />
              {open > 0.5 && <circle cx={look * 4 + 2.4} cy={-2.2} r={2.2} fill="#fff" />}
              <path d={`M -13 ${-13 + 26 * lid * open + (1 - open) * 24} L 13 ${-13 + 26 * lid * open + (1 - open) * 24} L 13 -13.5 L -13 -13.5 Z`} fill={NB.redD} />
              {[45, 135, 225, 315].map((r) => <circle key={r} cx={16.5 * Math.cos(r * Math.PI / 180)} cy={16.5 * Math.sin(r * Math.PI / 180)} r={1.7} fill={NB.ink} />)}
            </g>
          ))}
          {[-30, 30].map((cx, i) => (
            <path key={`b${i}`} d={`M ${cx - 20} ${DT - 100 + (i === 0 ? browTilt : -browTilt) * 0.5} L ${cx + 20} ${DT - 100 + (i === 0 ? -browTilt : browTilt) * 0.5}`}
              stroke={NB.rust} strokeWidth={6} strokeLinecap="round" />
          ))}
          <path d={`M -14 ${DT - 30} Q 0 ${DT - 30 + mouthC} 14 ${DT - 30}`} stroke={NB.ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          {/* lifting eye and chain ring at the tip */}
          <circle cx={0} cy={CT - 8} r={12} fill="none" stroke={NB.ink} strokeWidth={8} />
          <circle cx={0} cy={CT - 8} r={12} fill="none" stroke={NB.steel} strokeWidth={3} />
        </g>
        {/* rain dripping off the drum rim */}
        {rain && Array.from({length: 4}).map((_, k) => {
          const ph = ((f + k * 11) % 40) / 40;
          return <ellipse key={k} cx={-DW + 20 + k * 52} cy={-6 + ph * 34} rx={2.5} ry={5} fill={NB.foam} opacity={0.75 * (1 - ph)} />;
        })}
      </g>
      {/* the foam ring at the waterline, over the drum foot */}
      <path d={`M ${-DW - 40} ${4 + bob * 0.3} ${Array.from({length: 10}).map((_, k) => {
        const xx = -DW - 40 + (k + 0.5) * ((2 * DW + 80) / 10);
        const yy = 4 + bob * 0.3 - (3 + 5 * Math.abs(Math.sin(k * 1.9 + f / 10)));
        return `Q ${xx - 6} ${yy} ${xx + (2 * DW + 80) / 20} ${4 + bob * 0.3}`;
      }).join(' ')} L ${DW + 40} ${12 + bob * 0.3} L ${-DW - 40} ${12 + bob * 0.3} Z`} fill={NB.foam} stroke={NB.ink} strokeWidth={2} opacity={0.88} />
      {/* current wake streaming off the down-current side */}
      {Math.abs(lean) > 1 && Array.from({length: 5}).map((_, k) => {
        const ph = ((f * 1.4 + k * 17) % 70) / 70;
        const dir = lean > 0 ? 1 : -1;
        return <path key={`w${k}`} d={`M ${dir * (DW + 10 + ph * 220)} ${12 + k * 6} l ${dir * 40} 0`} stroke={NB.foam} strokeWidth={4} strokeLinecap="round" opacity={(1 - ph) * clamp01(Math.abs(lean) / 10)} />;
      })}
    </g>
  );
};
