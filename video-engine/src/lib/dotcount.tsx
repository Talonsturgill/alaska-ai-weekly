import React from 'react';
import {ContactShadow, INK} from './lighting';
import {figureIdle, FigurePose} from './figureidle';

// THE DOT COUNT KIT, 2026-12-05 ("Dottie and the Rock"). For any survey, counting or computer-vision story where a machine learns to put
// marks where people put them. DOTTIE (`DotStamp`) is a lemon rubber dot-stamper with a face: a rubber foot that prints one round dot, a
// lemon body with round lens eyes, a springy coil handle and a knob. ROCKY (`FalseRock`) is a lichen-spotted granite boulder with a face,
// the thing that looks like an animal from the air. `FalseAlarm` gives the same face to a log, a snow patch and a wave crest. `AerialCaribou`
// is a caribou seen from about 450 m (a soft brown oval, pale rump and neck, a small antler fork) that can wear a dot. `SurveyPhoto` is a lit
// July tundra survey photo with ponds, sedge patches and snow patches, and `herdLayout` scatters a herd on it deterministically.
// Colour grammar the kit assumes: ORANGE marks are people's, LEMON marks are the machine's. Nothing here draws text.
export const DC = {
  lemon: '#F7D23E', lemonL: '#FFE77A', lemonD: '#C9A21E', lemonDD: '#8F6F0C', orange: '#FF7A1A', orangeD: '#C2540A',
  granite: '#8E9497', graniteL: '#B4B9BA', graniteD: '#5F6568', lichen: '#B9C46A', lichen2: '#D9A441',
  moss: '#7BA05B', mossD: '#5E7A3E', sedge: '#C8B35A', pond: '#5D8496', pondL: '#A9C6CF', snow: '#F4F7F5', snowD: '#C9D6DA',
  coat: '#7A5634', coatD: '#54391F', rump: '#EDE3CF', log: '#8A6243', logD: '#5C3F27', wave: '#4F87A0', waveL: '#CFE6EE',
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
let UID = 0;
const uid = (s: string) => `${s.replace(/[^a-z0-9]/gi, '')}${(UID++ % 100000).toString(36)}`;

type BeatPose = {skew: number; dip: number; tilt: number; on: boolean};
const NO_POSE: BeatPose = {skew: 0, dip: 0, tilt: 0, on: false};
/** the forest.tsx beat-idle pattern: each cue commits the weight to the other side, the face answers late */
function beatPose(f: number, seed: number, cues: number[] | undefined, h: number): BeatPose {
  if (!cues || !cues.length) return NO_POSE;
  const p: FigurePose = figureIdle(f, seed, 1, cues);
  const skew = (Math.atan2(p.shift * 2.2 * (h / 300), h) * 180) / Math.PI + p.lean * 0.7;
  return {skew, dip: p.dip * 1.4, tilt: p.headRot * 1.6, on: true};
}

/** a dot, the kit's one mark: a round ink blot with a wet highlight and a soft edge splat. p 0..1 is the strike (overshoot then settle). */
export const Dot: React.FC<{x: number; y: number; r?: number; color?: string; p?: number; splat?: boolean}> = ({x, y, r = 12, color = DC.orange, p = 1, splat = false}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const sc = k < 0.6 ? (k / 0.6) * 1.25 : 1.25 - 0.25 * ((k - 0.6) / 0.4);
  const deep = color === DC.lemon ? DC.lemonDD : DC.orangeD;
  return (
    <g transform={`translate(${x} ${y}) scale(${sc})`}>
      {splat && [0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={Math.cos(i * 1.3) * r * 1.35} cy={Math.sin(i * 1.3) * r * 1.35} r={r * 0.18} fill={color} stroke={INK} strokeWidth={1.2} />
      ))}
      <circle cx={0} cy={0} r={r + Math.max(1.8, r * 0.3)} fill={INK} />
      <circle cx={0} cy={0} r={r} fill={color} stroke="#FFF4DE" strokeWidth={Math.max(1.2, r * 0.14)} />
      <path d={`M ${-r * 0.7} ${r * 0.25} A ${r * 0.8} ${r * 0.8} 0 0 0 ${r * 0.55} ${r * 0.62}`} fill="none" stroke={deep} strokeWidth={r * 0.22} strokeLinecap="round" opacity={0.7} />
      <circle cx={-r * 0.32} cy={-r * 0.34} r={r * 0.26} fill="#FFFFFF" opacity={0.75} />
    </g>
  );
};

export type DotMood = 'calm' | 'eager' | 'proud' | 'sheepish' | 'focused';

/**
 * DOTTIE, the dot dauber (a bingo dauber, used nib-down). Origin (x, y) is the felt nib's contact point. About 290 tall at scale 1.
 * Not a stamp: it proposes a dot, it never approves or rejects.
 *  - press 0..1   squashes the bottle down onto its nib (anticipation is the caller's: lift before you press)
 *  - lift         px the dauber hovers above its contact (the contact shadow shrinks with it)
 *  - bow 0..1     tips the bottle forward over the nib
 *  - pad 0..1     fills the window on its belly with lemon ink (what it has learned)
 *  - mood, look -1..1, lookY, salute 0..1, facing, cues (beat frames) for the beat idle, seed
 */
export const Dauber: React.FC<{
  f: number; x: number; y: number; scale?: number; press?: number; lift?: number; bow?: number; pad?: number; mood?: DotMood; look?: number;
  lookY?: number; cues?: number[]; seed?: number; facing?: 1 | -1; salute?: number;
}> = ({f, x, y, scale = 1, press = 0, lift = 0, bow = 0, pad = 0, mood = 'calm', look = 0, lookY = 0, cues, seed = 5, facing = 1, salute = 0}) => {
  const id = uid(`daub${seed}`);
  const bp = beatPose(f, seed, cues, 290);
  const br = Math.sin(f / 17 + seed) * 0.018;
  const sq = clamp01(press);
  const sy = 1 - sq * 0.2 + br, sx = 1 + sq * 0.14 - br * 0.6;
  const blink = Math.sin(f / 47 + seed * 3.1) > 0.983 ? 0.1 : 1;
  const brow = mood === 'eager' ? 10 : mood === 'proud' ? 6 : mood === 'sheepish' ? -4 : mood === 'focused' ? -8 : 0;
  const lk = Math.max(-1, Math.min(1, look)) * 9, lky = Math.max(-1, Math.min(1, lookY)) * 6;
  const tip = bow * 24 * facing + bp.skew;
  const shadowK = 1 - clamp01(lift / 160) * 0.6;
  const fill = clamp01(pad);
  return (
    <g>
      <ContactShadow cx={x} cy={y + 4} rx={56 * scale * shadowK} ry={13 * scale * shadowK} opacity={0.38 * shadowK} blur={6} />
      <g transform={`translate(${x} ${y - lift + bp.dip * 3}) scale(${scale * facing} ${scale}) rotate(${tip * facing})`}>
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DC.lemonL} /><stop offset="0.55" stopColor={DC.lemon} /><stop offset="1" stopColor={DC.lemonD} />
          </linearGradient>
          <clipPath id={`${id}w`}><rect x={-30} y={-112} width={60} height={56} rx={10} /></clipPath>
        </defs>
        {/* the felt nib: a round foam dome that prints one dot */}
        <ellipse cx={0} cy={-6} rx={34} ry={12} fill={DC.lemonD} stroke={INK} strokeWidth={5} />
        <path d="M -34 -6 C -34 -26 34 -26 34 -6" fill={DC.lemon} stroke={INK} strokeWidth={5} />
        <path d="M -22 -14 C -14 -22 8 -22 18 -16" fill="none" stroke="#FFF7C8" strokeWidth={4} strokeLinecap="round" />
        <g transform={`scale(${sx} ${sy})`}>
          {/* the collar */}
          <rect x={-44} y={-46} width={88} height={26} rx={8} fill="#E9E4D4" stroke={INK} strokeWidth={5} />
          {[-28, -10, 8, 26].map((rx) => <line key={rx} x1={rx} y1={-44} x2={rx} y2={-22} stroke="#B8B19D" strokeWidth={3} />)}
          {/* the bottle */}
          <path d="M -44 -46 C -78 -60 -86 -150 -78 -200 C -72 -246 -40 -270 0 -272 C 40 -270 72 -246 78 -200 C 86 -150 78 -60 44 -46 Z" fill={`url(#${id}b)`} stroke={INK} strokeWidth={6} />
          <path d="M 58 -214 C 72 -170 70 -100 56 -62" fill="none" stroke={DC.lemonDD} strokeWidth={10} strokeLinecap="round" opacity={0.4} />
          <path d="M -56 -226 C -66 -196 -68 -160 -64 -128" fill="none" stroke="#FFF7C8" strokeWidth={8} strokeLinecap="round" opacity={0.85} />
          {/* the ink window on the belly */}
          <rect x={-30} y={-112} width={60} height={56} rx={10} fill="#2E2A22" stroke={INK} strokeWidth={4} />
          <g clipPath={`url(#${id}w)`}>
            <rect x={-30} y={-112 + 56 * (1 - fill)} width={60} height={56 * fill + 2} fill={DC.lemon} />
            {fill > 0.02 && fill < 0.99 && <path d={`M -30 ${-112 + 56 * (1 - fill)} q 15 ${-4 * Math.sin(f / 3)} 30 0 t 30 0`} fill={DC.lemonL} />}
          </g>
          <rect x={-24} y={-106} width={10} height={40} rx={4} fill="#FFFFFF" opacity={0.25} />
          {/* the face: round lens eyes */}
          {[-30, 30].map((ex, i) => (
            <g key={i} transform={`translate(${ex} -196)`}>
              <circle r={22} fill="#D9DDE0" stroke={INK} strokeWidth={5} />
              <ellipse rx={15} ry={15 * blink} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
              {blink > 0.5 && <circle cx={lk} cy={lky} r={7.5} fill={INK} />}
              {blink > 0.5 && <circle cx={lk - 3} cy={lky - 3} r={2.6} fill="#FFFFFF" />}
              <path d={`M -20 ${-30 - brow} Q 0 ${-38 - brow} 20 ${-30 - brow + (mood === 'sheepish' ? (i ? -6 : 6) : 0)}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
            </g>
          ))}
          {mood === 'sheepish'
            ? <path d="M -16 -152 Q -4 -146 6 -152 Q 12 -156 18 -150" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
            : mood === 'focused'
              ? <path d="M -12 -152 L 12 -152" stroke={INK} strokeWidth={5} strokeLinecap="round" />
              : <path d={`M -20 -156 Q 0 ${mood === 'proud' || mood === 'eager' ? -136 : -146} 20 -156`} fill={mood === 'eager' || mood === 'proud' ? '#8E3A1C' : 'none'} stroke={INK} strokeWidth={5} strokeLinecap="round" />}
          <ellipse cx={-54} cy={-160} rx={9} ry={6} fill="#F2A23A" opacity={0.55} />
          <ellipse cx={54} cy={-160} rx={9} ry={6} fill="#F2A23A" opacity={0.55} />
          {/* the rounded top with a small loop */}
          <g transform={`rotate(${bp.tilt + 3 * Math.sin(f / 13 + seed)} 0 -272)`}>
            <path d="M -14 -270 C -14 -296 14 -296 14 -270" fill="none" stroke={INK} strokeWidth={6} />
            <path d="M -14 -270 C -14 -296 14 -296 14 -270" fill="none" stroke="#C8CDD1" strokeWidth={3} />
          </g>
          {salute > 0.02 && (
            <g transform={`translate(72 -170) rotate(${-120 * clamp01(salute)})`}>
              <rect x={-6} y={-6} width={52} height={14} rx={7} fill={DC.lemon} stroke={INK} strokeWidth={4} />
              <circle cx={50} cy={1} r={10} fill={DC.lemon} stroke={INK} strokeWidth={4} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

export type RockMood = 'smug' | 'offended' | 'startled' | 'relieved' | 'wary' | 'deadpan';

/**
 * ROCKY, the false alarm. Origin (x, y) is the base centre. About 150 wide, 110 tall at scale 1.
 *  - dot 0..1      a lemon dot strikes and sits on his crown (machine mark)
 *  - dotLift 0..1  the dot peels up and away (a person removes it)
 *  - mood, look -1..1, lookUp 0..1 (eyes roll up to the dot), sigh 0..1 (a puff and a settle), cues, seed
 */
export const FalseRock: React.FC<{
  f: number; x: number; y: number; scale?: number; mood?: RockMood; dot?: number; dotLift?: number; look?: number; lookUp?: number;
  sigh?: number; cues?: number[]; seed?: number; shadow?: boolean; flat?: boolean; shape?: 'boulder' | 'oval'; standY?: number;
}> = ({f, x, y, scale = 1, mood = 'smug', dot = 0, dotLift = 0, look = 0, lookUp = 0, sigh = 0, cues, seed = 2, shadow = true, flat = false, shape = 'boulder', standY = 1}) => {
  const id = uid(`rock${seed}`);
  const bp = beatPose(f, seed, cues, 120);
  const sg = clamp01(sigh);
  const sy = 1 - 0.06 * Math.sin(Math.PI * sg) + 0.008 * Math.sin(f / 23 + seed);
  const blink = Math.sin(f / 53 + seed * 2.3) > 0.985 ? 0.12 : 1;
  const lk = Math.max(-1, Math.min(1, look)) * 7;
  const ly = -clamp01(lookUp) * 7;
  const lid = mood === 'smug' || mood === 'deadpan' ? 0.45 : mood === 'offended' ? 0.3 : mood === 'relieved' ? 0.55 : 0;
  const brow = mood === 'startled' ? 12 : mood === 'offended' ? -6 : mood === 'wary' ? -2 : 0;
  const body = shape === 'oval' ? 'M -96 -40 C -96 -76 -50 -88 0 -88 C 50 -88 96 -76 96 -40 C 96 -6 52 4 0 4 C -52 4 -96 -6 -96 -40 Z' : 'M -74 0 L -80 -38 L -58 -82 L -14 -104 L 34 -98 L 70 -66 L 80 -22 L 72 0 Z';
  const dl = clamp01(dotLift);
  return (
    <g>
      {shadow && <ContactShadow cx={x} cy={y + 3} rx={86 * scale} ry={14 * scale} opacity={0.4} blur={5} />}
      <g transform={`translate(${x} ${y + bp.dip}) scale(${scale} ${scale * sy * standY}) rotate(${bp.skew * 0.4})`}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={DC.graniteL} /><stop offset="0.6" stopColor={DC.granite} /><stop offset="1" stopColor={DC.graniteD} />
          </linearGradient>
          <clipPath id={`${id}c`}><path d={body} /></clipPath>
        </defs>
        <path d={body} fill={flat ? DC.granite : `url(#${id}g)`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <g clipPath={`url(#${id}c)`}>
          {/* facets */}
          <path d="M -58 -82 L -30 -46 L 10 -58 L 34 -98" fill="none" stroke={DC.graniteD} strokeWidth={3} opacity={0.6} />
          <path d="M -30 -46 L -44 0 M 10 -58 L 40 -20 L 80 -22" fill="none" stroke={DC.graniteD} strokeWidth={3} opacity={0.5} />
          <path d="M 34 -98 L 70 -66 L 80 -22 L 52 -30 Z" fill="#000" opacity={0.16} />
          {/* granite fleck */}
          {Array.from({length: 26}).map((_, i) => (
            <circle key={i} cx={-70 + 145 * h01(i, seed)} cy={-100 * h01(i, seed + 4)} r={1.4 + 1.6 * h01(i, 9)} fill={i % 3 ? '#E8EAEA' : '#3F4446'} opacity={0.7} />
          ))}
          {/* lichen */}
          {[[-52, -22, 14, DC.lichen], [44, -52, 11, DC.lichen2], [-10, -88, 9, DC.lichen], [58, -14, 8, DC.lichen2], [-62, -58, 7, DC.lichen2]].map(([lx, ly2, r, c], i) => (
            <g key={i}>
              <circle cx={lx as number} cy={ly2 as number} r={r as number} fill={c as string} stroke={INK} strokeWidth={1.6} opacity={0.92} />
              <circle cx={(lx as number) + (r as number) * 0.8} cy={(ly2 as number) + 3} r={(r as number) * 0.45} fill={c as string} stroke={INK} strokeWidth={1.2} />
            </g>
          ))}
          <path d="M -70 -36 L -52 -78 L -16 -98" fill="none" stroke="#E9EDEE" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
          {shape === 'oval' && <ellipse cx={-70} cy={-40} rx={30} ry={30} fill="#D9DFC8" stroke={INK} strokeWidth={2.5} opacity={0.95} />}
        </g>
        {/* face */}
        {[-22, 22].map((ex, i) => (
          <g key={i} transform={`translate(${ex} -56)`}>
            <ellipse rx={13} ry={13 * blink} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
            {blink > 0.5 && <circle cx={lk} cy={ly} r={5.5} fill={INK} />}
            {lid > 0 && blink > 0.5 && <path d={`M -14 ${-13 + 26 * lid} L 14 ${-13 + 26 * lid} L 14 -14 L -14 -14 Z`} fill={DC.granite} stroke={INK} strokeWidth={3} />}
            <path d={`M -15 ${-22 - brow + (mood === 'offended' ? (i ? 5 : -5) * -1 : 0)} L 15 ${-22 - brow + (mood === 'offended' ? (i ? -5 : 5) * -1 : 0)}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          </g>
        ))}
        {mood === 'startled'
          ? <ellipse cx={0} cy={-24} rx={8} ry={10} fill="#2A2A2A" stroke={INK} strokeWidth={3} />
          : mood === 'relieved'
            ? <path d="M -14 -28 Q 0 -18 14 -28" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
            : mood === 'smug'
              ? <path d="M -14 -26 Q 4 -20 16 -32" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
              : <path d="M -12 -26 L 12 -26" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
        {/* the sigh puff */}
        {sg > 0.05 && sg < 0.98 && (
          <g opacity={Math.sin(Math.PI * sg)} transform={`translate(${30 + 30 * sg} ${-30 - 20 * sg})`}>
            <circle r={8 + 10 * sg} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
            <circle cx={14} cy={-6} r={5 + 6 * sg} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
          </g>
        )}
        {/* the machine's dot on his crown */}
        {dot > 0.01 && <Dot x={-6 + 40 * dl} y={-108 - 120 * dl} r={17} color={DC.lemon} p={dot} splat={dl < 0.05} />}
      </g>
    </g>
  );
};

export type AlarmKind = 'log' | 'snow' | 'wave';
/** a log, a snow patch or a wave crest with Rocky's kind of face: what fools the counter from the air. Origin base centre. */
export const FalseAlarm: React.FC<{f: number; x: number; y: number; kind: AlarmKind; scale?: number; dot?: number; look?: number; seed?: number; cues?: number[]; shuffle?: number}> =
({f, x, y, kind, scale = 1, dot = 0, look = 0, seed = 1, cues, shuffle = 0}) => {
  const bp = beatPose(f, seed, cues, 110);
  const blink = Math.sin(f / 49 + seed * 4.1) > 0.984 ? 0.12 : 1;
  const lk = Math.max(-1, Math.min(1, look)) * 6;
  const wob = Math.sin(f / 9 + seed) * (kind === 'wave' ? 4 : 1);
  const face = (cx: number, cy: number) => (
    <g>
      {[-15, 15].map((ex, i) => (
        <g key={i} transform={`translate(${cx + ex} ${cy})`}>
          <ellipse rx={10} ry={10 * blink} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
          {blink > 0.5 && <circle cx={lk} cy={-2} r={4.5} fill={INK} />}
          <path d={`M -11 -15 L 11 ${-17 + (i ? 3 : -3)}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      <path d={`M ${cx - 8} ${cy + 18} Q ${cx} ${cy + 14} ${cx + 9} ${cy + 19}`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <ContactShadow cx={x + shuffle} cy={y + 3} rx={(kind === 'log' ? 100 : 80) * scale} ry={12 * scale} opacity={0.35} blur={5} />
      <g transform={`translate(${x + shuffle} ${y + bp.dip}) scale(${scale}) rotate(${bp.skew * 0.4})`}>
        {kind === 'log' && (
          <g>
            <path d="M -96 -8 L -92 -66 L 88 -60 L 92 -4 Z" fill={DC.log} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            {[-60, -20, 24, 60].map((gx) => <path key={gx} d={`M ${gx} -60 q 6 26 -2 54`} fill="none" stroke={DC.logD} strokeWidth={3} />)}
            <path d="M -92 -62 L 86 -58" stroke="#B08460" strokeWidth={5} strokeLinecap="round" />
            <ellipse cx={92} cy={-32} rx={14} ry={29} fill="#C79A6E" stroke={INK} strokeWidth={5} />
            {[8, 16, 24].map((r) => <ellipse key={r} cx={92} cy={-32} rx={r * 0.45} ry={r} fill="none" stroke={DC.logD} strokeWidth={2} />)}
            <path d="M -40 -64 l -10 -22 l 8 2 l 4 -12" fill="none" stroke={DC.logD} strokeWidth={5} strokeLinecap="round" />
            {face(-10, -40)}
          </g>
        )}
        {kind === 'snow' && (
          <g>
            <path d="M -88 0 C -96 -30 -70 -58 -40 -56 C -26 -78 18 -78 30 -60 C 60 -66 92 -40 84 0 Z" fill={DC.snow} stroke={INK} strokeWidth={5} />
            <path d="M -70 -14 C -40 -26 20 -20 70 -12" fill="none" stroke={DC.snowD} strokeWidth={6} strokeLinecap="round" />
            <path d="M -56 -44 C -40 -52 -26 -52 -16 -48" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
            {face(0, -30)}
          </g>
        )}
        {kind === 'wave' && (
          <g>
            <path d={`M -96 0 L -96 -20 C -60 -30 -40 ${-70 + wob} 0 ${-76 + wob} C 40 ${-80 + wob} 60 -40 30 -36 C 56 -24 80 -26 96 -22 L 96 0 Z`} fill={DC.wave} stroke={INK} strokeWidth={5} />
            <path d={`M -20 ${-72 + wob} C 10 ${-84 + wob} 40 ${-74 + wob} 34 -46`} fill="none" stroke={DC.waveL} strokeWidth={9} strokeLinecap="round" />
            {[0, 1, 2].map((i) => <circle key={i} cx={36 + i * 12} cy={-48 - i * 6 + wob} r={5 - i} fill="#FFFFFF" stroke={INK} strokeWidth={1.6} />)}
            {face(-24, -32)}
          </g>
        )}
        {dot > 0.01 && <Dot x={kind === 'log' ? -10 : kind === 'wave' ? -6 : 0} y={kind === 'log' ? -84 : kind === 'wave' ? -96 : -86} r={15} color={DC.lemon} p={dot} />}
      </g>
    </g>
  );
};

/** a caribou seen from about 450 m: body oval, pale rump, pale neck, head, a small antler fork. Origin body centre. */
export const AerialCaribou: React.FC<{x: number; y: number; s?: number; rot?: number; f?: number; seed?: number; dot?: 'none' | 'orange' | 'lemon'; dotP?: number; glance?: number}> =
({x, y, s = 1, rot = 0, f = 0, seed = 0, dot = 'none', dotP = 1, glance = 0}) => {
  const graze = Math.sin(f / (28 + 9 * h01(seed, 3)) + seed * 5) * 4;
  const head = clamp01(glance) * -10;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <ellipse cx={2} cy={4} rx={16} ry={9} fill="#000" opacity={0.22} />
      <ellipse cx={0} cy={0} rx={15} ry={8} fill={DC.coat} stroke={INK} strokeWidth={2.2} />
      <ellipse cx={-9} cy={0} rx={6} ry={6} fill={DC.rump} stroke={INK} strokeWidth={1.4} />
      <path d="M 4 -6 Q 10 -8 14 -4" fill="none" stroke={DC.coatD} strokeWidth={2} />
      <g transform={`translate(13 ${graze * 0.2}) rotate(${graze + head})`}>
        <ellipse cx={4} cy={0} rx={5} ry={4.4} fill={DC.rump} stroke={INK} strokeWidth={1.6} />
        <ellipse cx={11} cy={0} rx={4.2} ry={3.2} fill={DC.coatD} stroke={INK} strokeWidth={1.4} />
        <path d="M 9 -2 l 4 -7 l 3 2 M 9 2 l 4 7 l 3 -2" fill="none" stroke="#E6D9BE" strokeWidth={1.8} strokeLinecap="round" />
      </g>
      {dot !== 'none' && <Dot x={-1} y={-1} r={7} color={dot === 'lemon' ? DC.lemon : DC.orange} p={dotP} />}
    </g>
  );
};

/** deterministic herd scatter inside a w x h photo: clustered, some near ponds, never on the rock spot. */
export function herdLayout(seed: number, n: number, w: number, h: number, avoid?: {x: number; y: number; r: number}) {
  const out: {x: number; y: number; rot: number; k: number}[] = [];
  const clusters = [[0.3, 0.35], [0.62, 0.55], [0.45, 0.75], [0.75, 0.25]];
  let i = 0, tries = 0;
  while (out.length < n && tries < n * 20) {
    tries++;
    const c = clusters[i % clusters.length];
    const x = (c[0] + (h01(i, seed) - 0.5) * 0.36) * w;
    const y = (c[1] + (h01(i, seed + 7) - 0.5) * 0.3) * h;
    i++;
    if (x < 26 || x > w - 26 || y < 22 || y > h - 22) continue;
    if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < avoid.r) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 30)) continue;
    out.push({x, y, rot: -40 + 80 * h01(i, seed + 3) + (h01(i, 11) > 0.5 ? 180 : 0), k: out.length});
  }
  return out;
}

/** a lit July tundra survey photo, drawn at (x, y) top-left with size w x h: moss ground, sedge patches, ponds with pale rims, snow patches, a white border. */
export const SurveyPhoto: React.FC<{x: number; y: number; w: number; h: number; seed?: number; glow?: number; border?: number; children?: React.ReactNode}> =
({x, y, w, h, seed = 1, glow = 1, border = 10, children}) => {
  const id = uid(`ph${seed}`);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><clipPath id={`${id}c`}><rect x={0} y={0} width={w} height={h} /></clipPath></defs>
      <rect x={-border - 6} y={-border - 6} width={w + 2 * border + 12} height={h + 2 * border + 12} fill="#FFF6DC" opacity={0.35 * glow} rx={6} />
      <rect x={-border} y={-border} width={w + 2 * border} height={h + 2 * border} fill="#FBFAF4" stroke={INK} strokeWidth={4} rx={3} />
      <g clipPath={`url(#${id}c)`}>
        <rect x={0} y={0} width={w} height={h} fill={DC.moss} />
        {Array.from({length: 12}).map((_, i) => (
          <ellipse key={`s${i}`} cx={w * h01(i, seed)} cy={h * h01(i, seed + 1)} rx={w * (0.08 + 0.12 * h01(i, seed + 2))} ry={h * (0.04 + 0.06 * h01(i, seed + 3))}
            fill={i % 3 ? DC.sedge : DC.mossD} opacity={0.75} transform={`rotate(${-20 + 40 * h01(i, seed + 4)} ${w * h01(i, seed)} ${h * h01(i, seed + 1)})`} />
        ))}
        {Array.from({length: 4}).map((_, i) => {
          const cx = w * (0.15 + 0.7 * h01(i, seed + 20)), cy = h * (0.15 + 0.7 * h01(i, seed + 21)), rx = w * (0.05 + 0.05 * h01(i, seed + 22));
          return (
            <g key={`p${i}`}>
              <ellipse cx={cx} cy={cy} rx={rx + 6} ry={rx * 0.6 + 6} fill={DC.pondL} />
              <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.6} fill={DC.pond} stroke={INK} strokeWidth={2} />
              <path d={`M ${cx - rx * 0.5} ${cy - rx * 0.15} q ${rx * 0.3} -4 ${rx * 0.6} 0`} stroke="#DCEBEF" strokeWidth={2} fill="none" />
            </g>
          );
        })}
        {Array.from({length: 3}).map((_, i) => (
          <path key={`n${i}`} d={`M ${w * (0.1 + 0.8 * h01(i, seed + 30))} ${h * (0.1 + 0.8 * h01(i, seed + 31))} c 14 -8 30 -4 34 6 c -6 10 -26 12 -36 4 z`}
            fill={DC.snow} stroke={INK} strokeWidth={1.6} />
        ))}
        {Array.from({length: 40}).map((_, i) => (
          <circle key={`t${i}`} cx={w * h01(i, seed + 40)} cy={h * h01(i, seed + 41)} r={1.5 + 2 * h01(i, seed + 42)} fill={DC.mossD} opacity={0.6} />
        ))}
        {children}
      </g>
      <rect x={0} y={0} width={w} height={h} fill="none" stroke={INK} strokeWidth={2.5} />
    </g>
  );
};
