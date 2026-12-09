import React from 'react';
import {INK, tones, LIGHT} from './lighting';

/**
 * TopFigure, ENGINE ADVANCE, machine pass 2026-12-09 (queue topdown-figure-unreadable).
 *
 * A person seen from straight above that reads as a person at feed size. Ep1208's S3 drew its
 * overhead worker as one mustard hue for hood, shoulders, arms and head (an ellipse, a circle and
 * four small ellipses), and all three judges and the flow critic read it as "a mustard blob" across
 * eight rounds. What makes an overhead figure read is contrast between its parts, not detail:
 *   - the HEAD is a different value from the shoulders (a hard hat, a cap, hair, or a hood whose
 *     opening shows the dark hair), with a brim or a nose pointing the way the figure faces;
 *   - the SHOULDERS are a wide capsule, broader than the head by at least 2.3x, lit from the key with
 *     a form ramp and a hard cast shadow offset down-right on the ground;
 *   - two ARMS hang from the shoulder ends and swing opposite the legs, with hands in a skin tone;
 *   - BOOTS step out ahead of and behind the shoulders on the stride, so a walk is legible from above;
 *   - optional HI-VIS bands across the shoulders, the fastest cue that this is a worker.
 *
 * Local frame: origin at the head's centre, the figure FACES -y (screen up) at heading 0; `heading`
 * rotates clockwise in degrees. At s=1 the shoulders are 78 wide, so s=2.1 matches the 12-08 shot.
 * `walk` 0..1 blends from standing (a breath, a slow look side to side, a weight shift) to a full
 * stride whose phase runs from `f` at `cadence` steps per second at 30 fps. Carries data-figure so
 * held_beat_probe records its box like any IdleFigure.
 */
export type TopHat = 'hardhat' | 'cap' | 'hair' | 'hood';

export interface TopFigureProps {
  f: number; x: number; y: number; s?: number;
  heading?: number;
  walk?: number;
  cadence?: number;
  coat?: string;
  hatColor?: string;
  hat?: TopHat;
  skin?: string;
  hair?: string;
  boots?: string;
  hivis?: boolean;
  /** 0..1 reach both hands forward (pushing, holding a rail, carrying) */
  reach?: number;
  seed?: number;
  shadow?: boolean;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const TopFigure: React.FC<TopFigureProps> = ({
  f, x, y, s = 1, heading = 0, walk = 0, cadence = 1.8, coat = '#2F6E8E', hatColor = '#F2A33A', hat = 'hardhat',
  skin = '#C98E6A', hair = '#2B2220', boots = '#23262E', hivis = false, reach = 0, seed = 1, shadow = true,
}) => {
  const w = clamp01(walk);
  const rc = clamp01(reach);
  const phase = (f / 30) * cadence * Math.PI + seed;            // one step per half cycle
  const st = Math.sin(phase) * w;                               // stride, -1..1
  const idleLook = (1 - w) * 14 * Math.sin(f / 41 + seed);      // a standing figure looks about
  const breath = 1 + 0.025 * Math.sin(f / 19 + seed) * (1 - 0.6 * w);
  const sway = 3.5 * Math.sin(phase) * w + (1 - w) * 1.5 * Math.sin(f / 53 + seed);   // shoulder roll on the step
  const bob = 1 + 0.03 * Math.abs(Math.cos(phase)) * w;          // the head rises a touch at mid stride
  const C = tones(coat), H = tones(hatColor), K = tones(skin);
  const id = `tf${Math.round(x)}_${Math.round(y)}_${seed}`;
  // the cast shadow falls away from the key (LIGHT.dir points toward the light)
  const shX = -LIGHT.dir.x * 14, shY = LIGHT.dir.y * 14 + 10;
  const SW = 39, SH = 19;                                        // shoulder half width, half depth
  const foot = (side: -1 | 1) => {
    const fwd = -side * st * 24 - 4;                             // left foot leads on a positive stride
    return <ellipse key={`b${side}`} cx={side * 12} cy={fwd} rx={8.5} ry={13} fill={boots} stroke={INK} strokeWidth={3} />;
  };
  const arm = (side: -1 | 1) => {
    // arms swing opposite their own leg; reach pulls both hands ahead of the chest
    const swing = side * st * 18;
    const hx = side * (SW + 4) - side * 14 * rc;
    const hy = swing * (1 - rc) - 34 * rc + 6;
    const sx0 = side * (SW - 8);
    return (
      <g key={`a${side}`}>
        <path d={`M ${sx0} 0 Q ${side * (SW + 3)} ${hy * 0.4} ${hx} ${hy}`} stroke={INK} strokeWidth={15} fill="none" strokeLinecap="round" />
        <path d={`M ${sx0} 0 Q ${side * (SW + 3)} ${hy * 0.4} ${hx} ${hy}`} stroke={side < 0 ? C.key : C.core} strokeWidth={9} fill="none" strokeLinecap="round" />
        <circle cx={hx} cy={hy + (hy < 0 ? -3 : 3)} r={6.5} fill={K.base} stroke={INK} strokeWidth={2.5} />
      </g>
    );
  };
  const shoulders = `M ${-SW} 0 C ${-SW} ${-SH * 1.25} ${SW} ${-SH * 1.25} ${SW} 0 C ${SW} ${SH * 1.15} ${-SW} ${SH * 1.15} ${-SW} 0 Z`;
  const head = () => {
    if (hat === 'hardhat') {
      return (
        <g>
          {/* the brim reaches ahead of the dome, so the figure points where it faces */}
          <ellipse cx={0} cy={-3} rx={17} ry={19} fill={H.core} stroke={INK} strokeWidth={3} />
          <circle cx={0} cy={1} r={13.5} fill={`url(#${id}h)`} stroke={INK} strokeWidth={3} />
          <path d="M 0 -12 L 0 13" stroke={H.shade} strokeWidth={3.5} strokeLinecap="round" />
          <ellipse cx={-5} cy={-4} rx={4.5} ry={3} fill="#FFFFFF" opacity={0.55} />
        </g>
      );
    }
    if (hat === 'cap') {
      return (
        <g>
          <path d="M -12 -4 Q -13 -27 0 -29 Q 13 -27 12 -4 Z" fill={H.core} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx={0} cy={1} r={13} fill={`url(#${id}h)`} stroke={INK} strokeWidth={3} />
          <circle cx={0} cy={2} r={2.4} fill={H.shade} />
        </g>
      );
    }
    if (hat === 'hood') {
      return (
        <g>
          <ellipse cx={0} cy={4} rx={17} ry={18} fill={C.core} stroke={INK} strokeWidth={3} />
          <ellipse cx={0} cy={-2} rx={10} ry={11} fill={hair} stroke={INK} strokeWidth={2} />
          <ellipse cx={0} cy={-11} rx={5} ry={3.2} fill={K.base} />
          <path d="M -15 6 Q 0 18 15 6" stroke={C.key} strokeWidth={3} fill="none" />
        </g>
      );
    }
    return (
      <g>
        <ellipse cx={0} cy={-12} rx={5} ry={4} fill={K.base} stroke={INK} strokeWidth={2.5} />
        <circle cx={0} cy={1} r={13} fill={hair} stroke={INK} strokeWidth={3} />
        <path d="M -6 -5 Q 0 -9 6 -5" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.3} fill="none" />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) rotate(${heading}) scale(${s})`} data-figure={`top-${seed}`}>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.key} /><stop offset="0.45" stopColor={C.base} />
          <stop offset="0.8" stopColor={C.core} /><stop offset="1" stopColor={C.shade} />
        </linearGradient>
        <radialGradient id={`${id}h`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={H.key} /><stop offset="0.6" stopColor={H.base} /><stop offset="1" stopColor={H.shade} />
        </radialGradient>
      </defs>
      {shadow && (
        <g transform={`translate(${shX} ${shY})`} opacity={0.3}>
          <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={5} /></filter>
          <ellipse cx={0} cy={0} rx={SW + 6} ry={SH + 12 + 10 * Math.abs(st)} fill={INK} filter={`url(#${id}b)`} />
        </g>
      )}
      {foot(-1)}
      {foot(1)}
      <g transform={`rotate(${sway})`}>
        {arm(-1)}
        {arm(1)}
        <path d={shoulders} fill={`url(#${id}c)`} stroke={INK} strokeWidth={4} transform={`scale(${breath})`} />
        {hivis && <>
          <path d={`M ${-SW + 9} ${-SH * 0.55} L ${-9} ${SH * 0.75}`} stroke="#D8F25A" strokeWidth={6} strokeLinecap="round" />
          <path d={`M ${SW - 9} ${-SH * 0.55} L ${9} ${SH * 0.75}`} stroke="#D8F25A" strokeWidth={6} strokeLinecap="round" />
          <path d={`M ${-SW + 9} ${-SH * 0.55} L ${-9} ${SH * 0.75}`} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
          <path d={`M ${SW - 9} ${-SH * 0.55} L ${9} ${SH * 0.75}`} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        </>}
        {/* a key rim on the lit shoulder edge */}
        <path d={`M ${-SW + 4} -4 C ${-SW + 6} ${-SH} ${-6} ${-SH * 1.1} 6 ${-SH * 1.02}`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.35} strokeLinecap="round" />
        <g transform={`rotate(${idleLook}) scale(${bob})`}>{head()}</g>
      </g>
    </g>
  );
};
