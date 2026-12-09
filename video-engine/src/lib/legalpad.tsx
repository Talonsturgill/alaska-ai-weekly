import React from 'react';
import {tones, ContactShadow} from './lighting';
import {objectAct} from './objectact';

/**
 * LegalPad ("LEGGY"), NET-NEW 2026-12-09, hero of "The Pen".
 *
 * A canary-yellow legal pad WITH A FACE that stands on two folded corner feet: a dark binding strip
 * across the top, a crimson margin line, pale blue ruled lines that are EMPTY (a blank page is the
 * point), a dog-eared top-right corner that works as a cowlick, and two big round eyes with tilted
 * brow bars and no mouth. It acts with its paper: the top sheet flutters for nerves (`flutter`),
 * lifts to check underneath (`peek`), the whole pad sags under weight (`sag`) and stretches thin and
 * pale when pulled (`thin`). `cowlick` 0 stands up, 1 flops. `act={{cues, toward}}` performs each cue
 * through lib/objectact.ts (anticipation, commit toward the cue, overshoot, settle, eyes turning).
 * `lying` drops the feet and the floor shadow for a straight-down overhead (the pad flat on a floor),
 * and `children` draw ON the page (sticky notes, a seal) in pad space: x -190..190, y -520..0.
 *
 * Origin: the bottom centre of the pad (between the feet). Size at s=1: 380 wide, 520 tall.
 */
export type PadEmotion = 'calm' | 'curious' | 'eager' | 'worried' | 'proud' | 'strained' | 'hopeful' | 'startled' | 'deflated';

export const PAD = {
  yellow: '#F6D84A', margin: '#C8323C', rule: '#7FA6C9', binding: '#2B2A33', ink: '#15141A', eye: '#FFFDF4', pupil: '#15141A',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export interface LegalPadProps {
  f: number; x: number; y: number; s?: number;
  emotion?: PadEmotion;
  /** -1..1 where the eyes look (added to the acting look) */
  look?: number;
  lookY?: number;
  sag?: number; thin?: number; flutter?: number; peek?: number; cowlick?: number;
  lean?: number;
  lying?: boolean;
  shadow?: boolean;
  act?: {cues: number[]; toward?: number[]; seed?: number};
  /** shorthand for act={{cues}}: frames this hero performs on (lib/objectact.ts) */
  cues?: number[];
  toward?: number[];
  gain?: number;
  /** a little hop on the folded feet, 0..1 */
  hop?: number;
  children?: React.ReactNode;
}

export const LegalPad: React.FC<LegalPadProps> = ({
  f, x, y, s = 1, emotion = 'calm', look = 0, lookY = 0, sag = 0, thin = 0, flutter = 0, peek = 0, cowlick = 0, lean = 0,
  lying = false, shadow = true, act: act0, cues, toward, gain = 1, hop = 0, children,
}) => {
  const act = act0 ?? (cues ? {cues, toward} : undefined);
  const A = act ? objectAct(f, act.cues, {toward: act.toward, seed: act.seed ?? Math.round(x), gain}) : null;
  const T = tones(PAD.yellow);
  const id = `lp${Math.round(x)}${Math.round(y)}${lying ? 'l' : 's'}`;
  // idle: a breath and a lateral sway on the feet, never still
  const breath = Math.sin(f / 21 + x * 0.01) * 0.012;
  const sway = lying ? 0 : Math.sin(f / 37 + x * 0.003) * 1.6;
  const tn = clamp01(thin), sg = clamp01(sag);
  const sx = (1 + breath * 0.4 + 0.16 * tn) * (A ? A.sx : 1);
  const sy = (1 + breath - 0.08 * sg - 0.1 * tn) * (A ? A.sy : 1);
  const lift = (A ? A.lift : 0) - 26 * Math.sin(Math.PI * clamp01(hop));
  const tilt = lean + sway + (A ? A.lean : 0) + clamp01(flutter) * 3.5 * Math.sin(f / 1.8);
  const W = 380, H = 520;
  const bow = 10 + 22 * sg;                                   // the page bows out under weight
  const body = `M ${-W / 2} ${-H} L ${W / 2} ${-H} Q ${W / 2 + bow * 0.3} ${-H / 2} ${W / 2} 0 L ${-W / 2} 0 Q ${-W / 2 - bow * 0.3} ${-H / 2} ${-W / 2} ${-H} Z`;
  // eyes
  const lookMix = A ? A.lookMix * A.lookDir : 0;
  const lx = Math.max(-1, Math.min(1, look + lookMix + (A ? A.saccade : 0)));
  const wide = A ? A.wide : 0;
  const blink = (A ? A.blink : false) || ((f + Math.round(x)) % 97) < 4;
  const eyeR = 46 * (1 + 0.18 * wide + (emotion === 'startled' ? 0.16 : 0)) * (1 - 0.25 * tn);
  const lid = blink ? 0.9 : ({worried: 0.22, strained: 0.42, deflated: 0.38, calm: 0.08, curious: 0.04, eager: 0, proud: 0.18, hopeful: 0.04, startled: 0}[emotion]) * (1 - wide);
  const browTilt = ({worried: 16, strained: 22, deflated: 12, calm: 0, curious: -6, eager: -8, proud: -12, hopeful: -10, startled: -16}[emotion]) + (A ? A.brow : 0);
  const eyeY = -H + 118;
  const cow = clamp01(cowlick);
  const fl = clamp01(flutter);
  const pk = clamp01(peek);
  const flap = pk * 70;   // top sheet lift, degrees about the binding
  const eye = (ex: number, side: 1 | -1) => (
    <g transform={`translate(${ex} ${eyeY})`}>
      <ellipse rx={eyeR} ry={eyeR * 1.08} fill={PAD.eye} stroke={PAD.ink} strokeWidth={6} />
      <circle cx={lx * eyeR * 0.42} cy={lookY * eyeR * 0.3 + 4} r={eyeR * 0.42} fill={PAD.pupil} />
      <circle cx={lx * eyeR * 0.42 - eyeR * 0.14} cy={lookY * eyeR * 0.3 - eyeR * 0.12} r={eyeR * 0.13} fill="#FFFFFF" />
      {lid > 0.01 && (
        <path d={`M ${-eyeR - 3} ${-eyeR * 1.1} L ${eyeR + 3} ${-eyeR * 1.1} L ${eyeR + 3} ${-eyeR * 1.1 + 2 * eyeR * 1.1 * lid} L ${-eyeR - 3} ${-eyeR * 1.1 + 2 * eyeR * 1.1 * lid} Z`}
          fill={T.shade} stroke={PAD.ink} strokeWidth={5} clipPath={`url(#${id}eye)`} />
      )}
      <rect x={-eyeR * 0.85} y={-eyeR * 1.42 - 8 * wide} width={eyeR * 1.7} height={13} rx={6} fill={PAD.ink}
        transform={`rotate(${browTilt * side} 0 ${-eyeR * 1.36})`} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y + lift * s}) scale(${s})`}>
      <defs>
        <clipPath id={`${id}eye`}><ellipse cx={0} cy={0} rx={eyeR + 2} ry={eyeR * 1.1 + 2} /></clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={T.key} />
          <stop offset="0.45" stopColor={T.base} />
          <stop offset="1" stopColor={T.shade} />
        </linearGradient>
        <clipPath id={`${id}page`}><path d={body} /></clipPath>
      </defs>
      {shadow && !lying && <ContactShadow cx={0} cy={4} rx={W * 0.6 * sx} ry={22} opacity={0.42} />}
      {shadow && lying && <rect x={-W / 2 + 14} y={-H + 18} width={W} height={H} rx={14} fill="#000" opacity={0.3} />}
      <g transform={`rotate(${tilt}) scale(${sx} ${sy})`} opacity={1 - 0.32 * tn}>
        {/* the folded corner feet */}
        {!lying && <>
          <path d={`M ${-W / 2 + 26} -6 L ${-W / 2 + 92} -6 L ${-W / 2 + 70} 18 L ${-W / 2 + 18} 18 Z`} fill={T.shade} stroke={PAD.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M ${W / 2 - 92} -6 L ${W / 2 - 26} -6 L ${W / 2 - 18} 18 L ${W / 2 - 70} 18 Z`} fill={T.shade} stroke={PAD.ink} strokeWidth={6} strokeLinejoin="round" />
        </>}
        {/* the back sheets, a thickness edge */}
        <path d={body} transform="translate(10 10)" fill={T.shade} stroke={PAD.ink} strokeWidth={6} />
        <path d={body} fill={`url(#${id}g)`} stroke={PAD.ink} strokeWidth={7} strokeLinejoin="round" />
        <g clipPath={`url(#${id}page)`}>
          {/* empty ruled lines, the blank page */}
          {Array.from({length: 14}, (_, i) => {
            const yy = -H + 200 + i * 23;
            return <line key={i} x1={-W / 2} y1={yy} x2={W / 2} y2={yy} stroke={PAD.rule} strokeWidth={2.6} opacity={0.75} />;
          })}
          <line x1={-W / 2 + 64} y1={-H + 40} x2={-W / 2 + 64} y2={0} stroke={PAD.margin} strokeWidth={4} opacity={0.85} />
          {/* a core shade on the side away from the key, and a warm bounce at the foot */}
          <rect x={W / 2 - 70} y={-H} width={70} height={H} fill={T.shade} opacity={0.35} />
          <rect x={-W / 2} y={-40} width={W} height={40} fill="#FFB25A" opacity={0.12} />
        </g>
        {/* the face */}
        {eye(-82, -1)}
        {eye(82, 1)}
        {/* the binding strip, the hairline */}
        <rect x={-W / 2 - 6} y={-H - 30} width={W + 12} height={48} rx={8} fill={PAD.binding} stroke={PAD.ink} strokeWidth={6} />
        <rect x={-W / 2 + 6} y={-H - 24} width={W - 12} height={8} rx={4} fill="#55535F" opacity={0.8} />
        {/* the top sheet lifting about the binding (flutter / peek) */}
        {flap > 0.5 && (
          <g transform={`translate(0 ${-H + 18}) scale(1 ${Math.cos((Math.min(flap, 85) * Math.PI) / 180)})`}>
            <path d={`M ${-W / 2 + 4} 0 L ${W / 2 - 4} 0 L ${W / 2 - 4} ${H * 0.32} Q 0 ${H * 0.36} ${-W / 2 + 4} ${H * 0.32} Z`}
              fill={T.key} stroke={PAD.ink} strokeWidth={5} opacity={0.92} />
          </g>
        )}
        {/* the dog-eared cowlick, top right */}
        <g transform={`translate(${W / 2 - 4} ${-H + 18}) rotate(${-12 + 70 * cow + 6 * Math.sin(f / 13)})`}>
          <path d="M 0 0 L -66 0 L 0 62 Z" fill={T.key} stroke={PAD.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -6 6 L -48 6 L -6 46 Z" fill={T.shade} opacity={0.4} />
        </g>
        {children}
      </g>
    </g>
  );
};
