import React from 'react';
import {tones, ContactShadow} from './lighting';
import {objectAct} from './objectact';

/**
 * SchoolLaptop ("LAPPY"), NET-NEW 2026-12-10, hero of "The Red Pen".
 *
 * A dented school-issue clamshell laptop WITH A FACE BUILT FROM ITS OWN SCREEN: the screen's two
 * rounded UI windows are its eyes (pupils are dark pixel blocks that look around), the webcam dot in
 * the top bezel is its nose, a progress-bar line low on the screen is its mouth, and the top bezel's
 * two thick ends tilt as brows. The LID ANGLE is its mood (`open` 1 flung open, 0.55 sagging,
 * sheepish), the screen glow warms from seafoam toward a pale apricot when it's happy (`warm`). A
 * scuffed silver asset-tag sticker (barcode only, no words), a dent in the lid corner and four rubber
 * feet on the base.
 *
 * THE CABLE ARM: a graphite charger cord leaves the right-hand port and ends in a small seafoam
 * plug-hand (two prongs that open and pinch). `reach` is the plug-hand's target in the SAME space as
 * x,y (scene space), so the arm points at things that exist; `reachK` 0..1 eases it from its coiled
 * rest beside the base out to the target, with follow-through. `pinch` 0..1 closes the prongs,
 * `freeze` 0..1 locks the arm with a fine tremble (a frozen reach is still alive). `armOff` hides it.
 *
 * Acting: `cues` / `act={{cues, toward}}` performs each cue through lib/objectact.ts (anticipation,
 * commit toward the cue, overshoot, settle, eyes turning and widening). Between cues a breath, a
 * sway on the rubber feet and a seeded blink (a lash line and a darker lid band, never an empty
 * disc) keep it alive. `hop` 0..1 is a little bounce on its feet.
 *
 * Origin: the bottom centre of the base on the desk. Size at s=1: base 420 wide, lid 400 wide and
 * 280 tall when fully open. `children` draw ON the screen in screen space (x -180..180, y -260..0
 * above the hinge, before the face), e.g. a highlighter page.
 */
export type LaptopEmotion = 'eager' | 'sheepish' | 'delighted' | 'shocked' | 'curious' | 'surprised' | 'steady' | 'warm' | 'proud' | 'startled';

export const LAP = {
  shell: '#5E6B78', lid: '#8A97A4', screen: '#BDF2DC', screenWarm: '#FBE3C2', bezel: '#22262D', ink: '#15161D',
  pupil: '#1B2A2E', cord: '#2B2F36', plug: '#8EE0C2', key: '#3A424C', tag: '#C9CED6', feet: '#1C1F24',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp01(t))).toString(16).padStart(2, '0')).join('');
};

export interface SchoolLaptopProps {
  f: number; x: number; y: number; s?: number;
  emotion?: LaptopEmotion;
  /** lid opening 0..1 (1 = flung open, ~0.55 = sagging); defaults by emotion */
  open?: number;
  /** -1..1 where the eyes look, added to the acting look */
  look?: number;
  lookY?: number;
  warm?: number;
  lean?: number;
  hop?: number;
  /** the plug-hand's target in scene space, and how far out it is 0..1 */
  reach?: {x: number; y: number};
  reachK?: number;
  pinch?: number;
  freeze?: number;
  armOff?: boolean;
  /** draw a BAN padlock clamped on the lid edge (0 = none, 1 = on); the caller animates its pop */
  shadow?: boolean;
  act?: {cues: number[]; toward?: number[]; seed?: number};
  cues?: number[];
  toward?: number[];
  gain?: number;
  children?: React.ReactNode;
}

const OPEN_BY: Record<LaptopEmotion, number> = {
  eager: 1, delighted: 1, shocked: 1, surprised: 0.96, curious: 0.9, steady: 0.86, warm: 0.92, proud: 0.95, startled: 1, sheepish: 0.58,
};

export const SchoolLaptop: React.FC<SchoolLaptopProps> = ({
  f, x, y, s = 1, emotion = 'steady', open, look = 0, lookY = 0, warm = 0, lean = 0, hop = 0,
  reach, reachK = 0, pinch = 0, freeze = 0, armOff = false, shadow = true, act: act0, cues, toward, gain = 1, children,
}) => {
  const act = act0 ?? (cues ? {cues, toward} : undefined);
  const A = act ? objectAct(f, act.cues, {toward: act.toward, seed: act.seed ?? Math.round(x), gain}) : null;
  const T = tones(LAP.shell);
  const TL = tones(LAP.lid);
  const id = `lap${Math.round(x)}${Math.round(y)}`;
  const breath = Math.sin(f / 19 + x * 0.01) * 0.012;
  const sway = Math.sin(f / 33 + x * 0.004) * 1.4;
  const lift = (A ? A.lift : 0) - 30 * Math.sin(Math.PI * clamp01(hop));
  const tilt = lean + sway + (A ? A.lean : 0);
  const sx = (1 + breath * 0.3) * (A ? A.sx : 1);
  const sy = (1 + breath) * (A ? A.sy : 1);
  const op = clamp01(open ?? OPEN_BY[emotion]);
  // the lid as seen from the front: hinge at y=-44, height foreshortened by the opening, a slight lean back
  const BW = 420, LW = 400, LH = 280 * (0.25 + 0.75 * op);
  const hingeY = -44;
  const lidTop = hingeY - LH;
  const wide = A ? A.wide : 0;
  const lookMix = A ? A.lookMix * A.lookDir : 0;
  const lx = Math.max(-1, Math.min(1, look + lookMix + (A ? A.saccade : 0)));
  const blink = (A ? A.blink : false) || ((f + Math.round(x)) % 103) < 3;
  const lidLow = blink ? 0.92 : ({sheepish: 0.42, steady: 0.12, curious: 0.04, eager: 0, delighted: 0, shocked: 0, surprised: 0, warm: 0.16, proud: 0.2, startled: 0}[emotion]) * (1 - wide);
  const browTilt = ({sheepish: 14, steady: 0, curious: -6, eager: -10, delighted: -12, shocked: -18, surprised: -16, warm: -6, proud: -10, startled: -18}[emotion]) + (A ? A.brow : 0);
  const glow = mixHex(LAP.screen, LAP.screenWarm, clamp01(warm + (emotion === 'delighted' || emotion === 'warm' ? 0.45 : 0)));
  const sc = (LH - 40) / 240;                  // the screen face scales with the lid
  const mouthY = lidTop + 30 + 190 * sc;
  const mouthCurve = ({sheepish: -10, steady: 0, curious: 4, eager: 16, delighted: 26, shocked: -2, surprised: -4, warm: 14, proud: 12, startled: -6}[emotion]);
  const mouthOpen = emotion === 'shocked' || emotion === 'surprised' || emotion === 'startled' ? 22 : emotion === 'delighted' ? 12 : 0;
  const bez = 66 * (0.55 + 0.45 * sc);
  const eyeCY = lidTop + 4 + bez * 0.52;
  const eyeR = 22 * (1 + 0.18 * wide + (emotion === 'shocked' || emotion === 'startled' || emotion === 'surprised' ? 0.16 : 0));
  const browLift = (_side: number) => (emotion === 'shocked' || emotion === 'surprised' || emotion === 'startled' ? 6 : 0) + 5 * wide;
  const eye = (ex: number, side: 1 | -1) => (
    <g transform={`translate(${ex} ${eyeCY})`}>
      {/* the housing ring and the lens: a glass iris that looks around */}
      <circle r={eyeR + 9} fill="#2E343C" stroke={LAP.ink} strokeWidth={5} />
      <circle r={eyeR} fill="#EAF4F1" stroke="#0E1014" strokeWidth={3} />
      <circle cx={lx * eyeR * 0.38} cy={lookY * eyeR * 0.3} r={eyeR * 0.58} fill={side < 0 ? '#2C6B7A' : '#3B5F6E'} />
      <circle cx={lx * eyeR * 0.38} cy={lookY * eyeR * 0.3} r={eyeR * 0.3} fill={LAP.pupil} />
      <circle cx={lx * eyeR * 0.38 - eyeR * 0.22} cy={lookY * eyeR * 0.3 - eyeR * 0.24} r={eyeR * 0.16} fill="#FFFFFF" />
      {/* the privacy shutter: a slider that comes down as the eyelid, with a lash line on its edge */}
      {lidLow > 0.01 && (
        <g clipPath={`url(#${id}eye${side})`}>
          <rect x={-eyeR - 2} y={-eyeR - 2} width={eyeR * 2 + 4} height={(eyeR * 2 + 4) * lidLow} fill="#4E5661" />
          <rect x={-eyeR - 2} y={-eyeR - 2} width={eyeR * 2 + 4} height={4} fill="#6B7480" />
          <line x1={-eyeR - 2} y1={-eyeR - 2 + (eyeR * 2 + 4) * lidLow} x2={eyeR + 2} y2={-eyeR - 2 + (eyeR * 2 + 4) * lidLow} stroke={LAP.ink} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <defs><clipPath id={`${id}eye${side}`}><circle r={eyeR + 1} /></clipPath></defs>
    </g>
  );
  // the cable arm, in local (unscaled) laptop space
  const port = {x: BW / 2 - 6, y: -22};
  const rest = {x: BW / 2 + 70, y: 6};
  const rk = clamp01(reachK);
  const tgt = reach ? {x: (reach.x - x) / s, y: (reach.y - (y + lift * s)) / s} : rest;
  const trem = clamp01(freeze) * 2.2;
  const tip = {
    x: lerp(rest.x, tgt.x, rk) + Math.sin(f * 1.9) * trem + (1 - clamp01(freeze)) * Math.sin(f / 7) * 4 * rk,
    y: lerp(rest.y, tgt.y, rk) + Math.cos(f * 2.3) * trem + (1 - clamp01(freeze)) * Math.cos(f / 9) * 3 * rk,
  };
  const sag = 60 * (1 - rk) + 24;
  const c1 = {x: port.x + 70, y: port.y + sag * 0.6};
  const c2 = {x: lerp(tip.x, port.x, 0.35), y: Math.max(tip.y, port.y) + sag};
  const ang = Math.atan2(tip.y - c2.y, tip.x - c2.x) * 180 / Math.PI;
  const pr = clamp01(pinch);
  return (
    <g transform={`translate(${x} ${y + lift * s}) scale(${s})`}>
      <defs>
        <linearGradient id={`${id}scr`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={mixHex(glow, '#FFFFFF', 0.35)} />
          <stop offset="0.6" stopColor={glow} />
          <stop offset="1" stopColor={mixHex(glow, '#5E8C80', 0.35)} />
        </linearGradient>
        <linearGradient id={`${id}lid`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={TL.key} /><stop offset="0.5" stopColor={TL.base} /><stop offset="1" stopColor={TL.shade} />
        </linearGradient>
        <linearGradient id={`${id}base`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={T.key} /><stop offset="1" stopColor={T.shade} />
        </linearGradient>
      </defs>
      {shadow && <ContactShadow cx={0} cy={4} rx={BW * 0.62 * sx} ry={20} opacity={0.42} />}
      <g transform={`rotate(${tilt}) scale(${sx} ${sy})`}>
        {/* the cable arm, behind the base where it leaves the port */}
        {!armOff && (
          <g>
            <path d={`M ${port.x} ${port.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${tip.x} ${tip.y}`} fill="none" stroke={LAP.ink} strokeWidth={22} strokeLinecap="round" />
            <path d={`M ${port.x} ${port.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${tip.x} ${tip.y}`} fill="none" stroke={LAP.cord} strokeWidth={13} strokeLinecap="round" />
            <path d={`M ${port.x} ${port.y - 3} C ${c1.x} ${c1.y - 3} ${c2.x} ${c2.y - 3} ${tip.x} ${tip.y - 3}`} fill="none" stroke="#58606B" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
            {/* the plug-hand: a seafoam plug body and two prongs that open and pinch */}
            <g transform={`translate(${tip.x} ${tip.y}) rotate(${ang})`}>
              <rect x={-30} y={-17} width={40} height={34} rx={9} fill={LAP.plug} stroke={LAP.ink} strokeWidth={5} />
              <rect x={-24} y={-11} width={12} height={22} rx={4} fill="#FFFFFF" opacity={0.45} />
              <g transform={`rotate(${-22 + 18 * pr} 10 -8)`}><rect x={8} y={-14} width={30} height={9} rx={4} fill="#D9DEE4" stroke={LAP.ink} strokeWidth={4} /></g>
              <g transform={`rotate(${22 - 18 * pr} 10 8)`}><rect x={8} y={5} width={30} height={9} rx={4} fill="#D9DEE4" stroke={LAP.ink} strokeWidth={4} /></g>
            </g>
          </g>
        )}
        {/* the lid, standing up from the hinge */}
        <path d={`M ${-LW / 2} ${hingeY} L ${-LW / 2 + 6} ${lidTop} Q ${-LW / 2 + 8} ${lidTop - 10} ${-LW / 2 + 22} ${lidTop - 10} L ${LW / 2 - 22} ${lidTop - 10} Q ${LW / 2 - 8} ${lidTop - 10} ${LW / 2 - 6} ${lidTop} L ${LW / 2} ${hingeY} Z`}
          fill={`url(#${id}lid)`} stroke={LAP.ink} strokeWidth={7} strokeLinejoin="round" />
        {/* the dent in the top right corner */}
        <path d={`M ${LW / 2 - 40} ${lidTop - 9} q 10 10 26 6`} fill="none" stroke={LAP.ink} strokeWidth={3} opacity={0.55} />
        {/* the bezel and the screen */}
        <rect x={-LW / 2 + 16} y={lidTop + 4} width={LW - 32} height={hingeY - lidTop - 14} rx={12} fill={LAP.bezel} />
        <rect x={-LW / 2 + 28} y={lidTop + 8 + 66 * (0.55 + 0.45 * sc)} width={LW - 56} height={Math.max(20, hingeY - lidTop - 30 - 66 * (0.55 + 0.45 * sc))} rx={8} fill={`url(#${id}scr)`} stroke={LAP.ink} strokeWidth={4} />
        <g transform={`translate(0 ${lidTop + 8 + 66 * (0.55 + 0.45 * sc)})`}>
          {children ?? (
            <g opacity={0.9}>
              <rect x={-LW / 2 + 44} y={14} width={150} height={9} rx={4} fill="#5E8C80" opacity={0.6} />
              <rect x={-LW / 2 + 44} y={32} width={220} height={7} rx={3} fill="#5E8C80" opacity={0.35} />
              <rect x={-LW / 2 + 44} y={46} width={190} height={7} rx={3} fill="#5E8C80" opacity={0.35} />
              <rect x={-LW / 2 + 44 + ((f / 3) % 190)} y={60} width={3} height={14} fill={LAP.ink} opacity={((f / 15) | 0) % 2 ? 0.9 : 0.2} />
            </g>
          )}
        </g>
        {/* THE FACE IS THE HARDWARE: the chunky school-issue top bezel holds two big round camera housings
            (the webcam lens and its matched light sensor) as eyes, privacy shutters slide down over them as
            eyelids, the bezel's thick ends lift as brows. The screen stays a screen. */}
        <path d={`M ${-LW / 2 + 16} ${lidTop + 4} L ${LW / 2 - 16} ${lidTop + 4} L ${LW / 2 - 16} ${lidTop + 4 + bez} L ${-LW / 2 + 16} ${lidTop + 4 + bez} Z`} fill={LAP.bezel} />
        <rect x={-LW / 2 + 40} y={lidTop + 2 - browLift(-1)} width={96} height={12} rx={6} fill="#4A525D" transform={`rotate(${-browTilt} ${-LW / 2 + 88} ${lidTop + 8})`} />
        <rect x={LW / 2 - 136} y={lidTop + 2 - browLift(1)} width={96} height={12} rx={6} fill="#4A525D" transform={`rotate(${browTilt} ${LW / 2 - 88} ${lidTop + 8})`} />
        {eye(-64, -1)}
        {eye(64, 1)}
        {/* the activity LED between them */}
        <circle cx={0} cy={lidTop + 4 + bez * 0.55} r={4} fill={warm > 0.3 ? '#9BF0B5' : '#3E8F6A'} />
        {/* the base: a slab with a keyboard face, a front edge, rubber feet */}
        <path d={`M ${-BW / 2 + 18} ${hingeY} L ${BW / 2 - 18} ${hingeY} L ${BW / 2} -14 L ${-BW / 2} -14 Z`} fill={`url(#${id}base)`} stroke={LAP.ink} strokeWidth={6} strokeLinejoin="round" />
        {Array.from({length: 3}, (_, r) => Array.from({length: 11}, (_, c) => {
          const t = (r + 0.5) / 3;
          const xl = lerp(-BW / 2 + 30, -BW / 2 + 16, t), xr = lerp(BW / 2 - 30, BW / 2 - 16, t);
          const kw = (xr - xl) / 11;
          return <rect key={`${r}-${c}`} x={xl + c * kw + 2} y={hingeY + 3 + r * 9} width={kw - 4} height={6} rx={1.5} fill={LAP.key} opacity={0.85} />;
        }))}
        <rect x={-BW / 2} y={-16} width={BW} height={16} rx={5} fill={T.shade} stroke={LAP.ink} strokeWidth={6} />
        {/* the scuffed asset tag: barcode only */}
        <g transform={`translate(${-BW / 2 + 46} -13)`}>
          <rect x={0} y={0} width={70} height={11} rx={2} fill={LAP.tag} stroke={LAP.ink} strokeWidth={2} />
          {Array.from({length: 12}, (_, i) => <rect key={i} x={5 + i * 5} y={2} width={i % 3 === 0 ? 2.6 : 1.4} height={7} fill="#3A3F47" />)}
        </g>
        <rect x={-BW / 2 + 22} y={-2} width={34} height={8} rx={3} fill={LAP.feet} />
        <rect x={BW / 2 - 56} y={-2} width={34} height={8} rx={3} fill={LAP.feet} />
        {/* a rim on the key side (window at left) */}
        <path d={`M ${-LW / 2 + 4} ${hingeY - 6} L ${-LW / 2 + 9} ${lidTop + 2}`} stroke="#F7C9B8" strokeWidth={4} opacity={0.7} strokeLinecap="round" />
      </g>
    </g>
  );
};
