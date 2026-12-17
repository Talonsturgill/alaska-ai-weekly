import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {VoiceProvider} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {HeldProp, HeldTravel} from './lib/heldidle';
import {PennyTag} from './lib/pennytag';
import {GroceryShelf} from './lib/grocer';
import {ShoppingCart} from './lib/polecam';
import {Character} from './lib/Character';
import {IdleFigure, FigureFinish} from './lib/figureidle';
import {useVoice} from './lib/voice';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1217Ids';

// Two Jobs, 2026-12-17. art_direction.json. On December 16th Reps. Galvin (HD 14) and Hall (HD 16) wrote in the ADN that AI can
// help keep ferries on time, but their concern begins when a company uses the same technology to learn how much more it can charge
// you; they plan legislation (no bill yet). PENNY, a two-sided kraft price tag, hangs in a harbor store window: side A a ferry card
// ON TIME, side B a price field with a brass loupe eye. Every pricing beat sits inside a violet dashed WHAT IF frame. Violet means
// only the hypothetical; sticky-note yellow only the turn. Warm wood store at apricot dusk, a teal harbor and a lilac range outside.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#2A211B', teal: '#1F5A63', tealD: '#12343A', tealL: '#2F7A83', apricot: '#E9A77A', apricotL: '#F6C9A0', lilac: '#B9A9C9', lilacD: '#8E7FA6', lilacL: '#D8CCE3',
  wood: '#8A5A3B', woodD: '#6A4229', woodL: '#B07A52', floor: '#A9744A', floorD: '#7E5233', umber: '#3B2618', parch: '#F4ECDA', parchD: '#DCCFB5',
  navy: '#1F3A68', navyL: '#3B5C92', white: '#F2EFE6', gold: '#E3B23C', moss: '#5E7A4A', violet: '#7A5BC2', violetL: '#B7A2E6', note: '#F2E35B', brass: '#C9A247',
  water: '#2C6E78', waterL: '#4E9AA2', piling: '#5B4636', lamp: '#FFD9A0', glass: '#CFE3E6',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: parchment card, ink type, one weight, sized to its string by arithmetic. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; dark?: boolean}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020, dark = false}) => {
  const ls = displayLines ?? [text ?? ''];
  const w = Math.min(maxW, Math.max(...ls.map((l) => monoW(l, size))) + 56);
  const h = ls.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(ls.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  const fr = useCurrentFrame();
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const sc = (0.88 + 0.12 * Math.min(1, k * 1.15)) * (1 + 0.01 * Math.sin(fr / 11 + x * 0.01));
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={dark ? INK : C.parch} stroke={dark ? C.parch : INK} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={dark ? C.parch : INK}>{l}</text>
      ))}
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.wood, grade = {}, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const t = clamp01(p.f / Math.max(1, p.dur));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 8 * Math.sin(p.f / 110) + 6 * t, fy: 960};
  const zz = Math.max(1, c.z);
  const fx = Math.max(540 / zz, Math.min(1080 - 540 / zz, c.fx)), fy = Math.max(960 / zz, Math.min(1920 - 960 / zz, c.fy));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - fx * zz}px, ${960 - fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        {children}
      </div>
      {overlay && <SVG>{overlay}</SVG>}
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <g data-band="ok">
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.parch} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.parch}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.05} vignette={grade.vignette ?? 0.16} grain={0.05} warmth={grade.warmth ?? -0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ shared pieces
const WARM = {bloom: 0.07, vignette: 0.18, warmth: 0.05};

/** the harbor seen through glass: teal sky over an apricot band, a lilac range, the water, the dock and piling clock, the ferry.
 * Drawn in its own coordinates (0..1080, 0..1920) and clipped by the caller's window. `ferryX` is the ferry's bow x,
 * `clock` 0..1 the minute hand's sweep to the hour, `gull` 0..1 a wing flap. */
const Harbor: React.FC<{f: number; ferryX?: number; clock?: number; gull?: number; hy?: number}> = ({f, ferryX = 760, clock = 1, gull = 0, hy = 820}) => {
  const bob = 4 * Math.sin(f / 21);
  return (
    <g>
      <defs>
        <linearGradient id="hbsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.tealD} />
          <stop offset="0.55" stopColor={C.teal} />
          <stop offset="0.86" stopColor={C.apricot} />
          <stop offset="1" stopColor={C.apricotL} />
        </linearGradient>
        <linearGradient id="hbwater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.waterL} />
          <stop offset="1" stopColor={C.tealD} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={hy} fill="url(#hbsky)" />
      {/* the low sun glow behind the range */}
      <ellipse cx={300} cy={hy - 70} rx={420} ry={90} fill={C.apricotL} opacity={0.5} />
      {/* far range, then the near range, lilac with snow-lit ridges */}
      <path d={`M-20 ${hy - 60} L90 ${hy - 190} L170 ${hy - 140} L280 ${hy - 270} L380 ${hy - 170} L470 ${hy - 230} L600 ${hy - 120} L700 ${hy - 210} L820 ${hy - 110} L940 ${hy - 180} L1100 ${hy - 90} V${hy} H-20 Z`}
        fill="#7F9A9C" stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0.85} />
      <path d={`M-20 ${hy - 20} L120 ${hy - 120} L210 ${hy - 70} L330 ${hy - 180} L430 ${hy - 90} L560 ${hy - 150} L690 ${hy - 60} L800 ${hy - 130} L930 ${hy - 70} L1100 ${hy - 120} V${hy} H-20 Z`}
        fill="#C7A58F" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {[[330, 180], [120, 120], [560, 150], [800, 130]].map(([px, ph], i) => (
        <path key={i} d={`M${px} ${hy - ph} l-34 40 l16 -4 l18 18 l16 -20 l18 8 Z`} fill="#F1D3B8" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      ))}
      {/* the water */}
      <rect x={0} y={hy} width={1080} height={1920 - hy} fill="url(#hbwater)" />
      {Array.from({length: 16}, (_, i) => {
        const y = hy + 16 + (i % 8) * 22;
        const x = ((h01(i, 3) * 1200 + f * (0.6 + h01(i, 5))) % 1200) - 80;
        return <path key={i} d={`M${x} ${y} q20 -6 40 0`} stroke={C.waterL} strokeWidth={3} fill="none" opacity={0.6} strokeLinecap="round" />;
      })}
      {/* the ferry: navy hull, white superstructure, a gold band, a stack */}
      <g transform={`translate(${ferryX} ${hy + 62 + bob})`}>
        <path d="M-300 -10 L20 -10 L0 40 L-280 40 Z" fill={C.white} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <rect x={-290} y={-12} width={300} height={10} fill="#2E7F86" stroke={INK} strokeWidth={2.5} />
        <rect x={-250} y={-62} width={210} height={52} rx={6} fill={C.white} stroke={INK} strokeWidth={4} />
        <rect x={-210} y={-96} width={130} height={36} rx={5} fill={C.white} stroke={INK} strokeWidth={4} />
        {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-238 + i * 32} y={-50} width={18} height={14} rx={3} fill={C.lamp} stroke={INK} strokeWidth={2} />)}
        <rect x={-170} y={-128} width={30} height={34} fill="#2E7F86" stroke={INK} strokeWidth={4} />
        <rect x={-170} y={-128} width={30} height={8} fill={C.white} />
        <ellipse cx={-150} cy={44} rx={160} ry={8} fill={C.tealD} opacity={0.5} />
      </g>
      {/* the dock and the piling clock on the right */}
      <rect x={830} y={hy + 30} width={260} height={26} fill={C.piling} stroke={INK} strokeWidth={4} />
      {[860, 950, 1040].map((px) => <rect key={px} x={px - 12} y={hy + 50} width={24} height={110} fill={C.piling} stroke={INK} strokeWidth={4} />)}
      <g transform={`translate(950 ${hy - 120})`}>
        <rect x={-14} y={0} width={28} height={150} fill={C.piling} stroke={INK} strokeWidth={4} />
        <circle cx={0} cy={-10} r={52} fill={C.white} stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={-10} r={44} fill="none" stroke={C.navy} strokeWidth={3} />
        {Array.from({length: 12}, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={Math.sin(a) * 36} y1={-10 - Math.cos(a) * 36} x2={Math.sin(a) * 42} y2={-10 - Math.cos(a) * 42} stroke={INK} strokeWidth={i % 3 ? 2 : 4} />;
        })}
        <line x1={0} y1={-10} x2={0} y2={-34} stroke={INK} strokeWidth={5} strokeLinecap="round" transform="rotate(270 0 -10)" />
        <line x1={0} y1={-10} x2={0} y2={-48} stroke={C.navy} strokeWidth={4} strokeLinecap="round" transform={`rotate(${-50 + 50 * clamp01(clock)} 0 -10)`} />
        <circle cx={0} cy={-10} r={4} fill={INK} />
        {/* the gull on the clock's cap */}
        <g transform={`translate(10 -66)`}>
          <ellipse cx={0} cy={0} rx={18} ry={11} fill={C.white} stroke={INK} strokeWidth={3} />
          <circle cx={14} cy={-8} r={8} fill={C.white} stroke={INK} strokeWidth={3} />
          <path d="M20 -8 l10 2 l-10 3 Z" fill="#D98A4E" stroke={INK} strokeWidth={1.5} />
          <circle cx={16} cy={-10} r={1.8} fill={INK} />
          <path d={`M-6 -4 q-14 ${-18 * gull - 4} -26 ${-6 - 20 * gull}`} stroke={INK} strokeWidth={3} fill="#C9CED6" />
        </g>
      </g>
    </g>
  );
};

/** the store's front window: a wood wall with a big mullioned window onto the Harbor, a pendant lamp, a sill hook for Penny. */
const StoreWindow: React.FC<{f: number; ferryX?: number; clock?: number; gull?: number; win?: [number, number, number, number]}> = ({f, ferryX, clock, gull, win = [70, 250, 940, 900]}) => {
  const [wx, wy, ww, wh] = win;
  return (
    <SVG>
      <defs>
        <clipPath id="winclip"><rect x={wx} y={wy} width={ww} height={wh} rx={10} /></clipPath>
        <linearGradient id="wallg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#36504C" /><stop offset="0.5" stopColor="#4F6B66" /><stop offset="1" stopColor="#36504C" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#wallg)" />
      {/* wall planks */}
      {Array.from({length: 12}, (_, i) => <line key={i} x1={i * 96 + 20} y1={0} x2={i * 96 + 20} y2={1920} stroke="#36504C" strokeWidth={3} opacity={0.6} />)}
      <g clipPath="url(#winclip)">
        <g transform={`translate(${wx} ${wy}) scale(${ww / 1080}) translate(0 ${-(820 - wh / (ww / 1080) * 0.72)})`}>
          <Harbor f={f} ferryX={ferryX} clock={clock} gull={gull} />
        </g>
        {/* glass reflection streaks */}
        <path d={`M${wx + 80} ${wy} L${wx + 220} ${wy} L${wx + 40} ${wy + wh} L${wx - 100} ${wy + wh} Z`} fill="#FFFFFF" opacity={0.06} />
        <path d={`M${wx + 300} ${wy} L${wx + 340} ${wy} L${wx + 160} ${wy + wh} L${wx + 120} ${wy + wh} Z`} fill="#FFFFFF" opacity={0.05} />
      </g>
      {/* the window frame and mullions */}
      <rect x={wx} y={wy} width={ww} height={wh} rx={10} fill="none" stroke={INK} strokeWidth={22} />
      <rect x={wx} y={wy} width={ww} height={wh} rx={10} fill="none" stroke={C.woodL} strokeWidth={12} />
      <line x1={wx + ww / 2} y1={wy} x2={wx + ww / 2} y2={wy + wh} stroke={C.woodL} strokeWidth={12} />
      <line x1={wx} y1={wy + wh * 0.38} x2={wx + ww} y2={wy + wh * 0.38} stroke={C.woodL} strokeWidth={10} />
      <line x1={wx + ww / 2} y1={wy} x2={wx + ww / 2} y2={wy + wh} stroke={INK} strokeWidth={3} opacity={0.5} />
      {/* the sill */}
      <rect x={wx - 30} y={wy + wh - 4} width={ww + 60} height={36} rx={6} fill={C.woodL} stroke={INK} strokeWidth={5} />
      {/* the pendant lamp above, its warm pool */}
      <g transform="translate(540 0)">
        <line x1={0} y1={0} x2={0} y2={150} stroke={INK} strokeWidth={5} />
        <path d="M-70 200 Q0 120 70 200 Z" fill="#36504C" stroke={INK} strokeWidth={5} />
        <ellipse cx={0} cy={202} rx={30} ry={10} fill={C.lamp} opacity={0.9 + 0.1 * Math.sin(f / 13)} />
        <ellipse cx={0} cy={260} rx={260} ry={110} fill={C.lamp} opacity={0.08} />
      </g>
    </SVG>
  );
};

/** the counter top and the floor below it, warm wood, with an optional back shelf. */
const CounterFloor: React.FC<{f: number; top?: number; shelf?: boolean}> = ({f, top = 1160, shelf = false}) => (
  <SVG>
    {shelf && <GroceryShelf x={540} y={top - 10} f={f} w={760} h={420} mess={0.3} seed={17} dim={0.25} />}
    <rect x={0} y={top} width={1080} height={70} fill={C.woodL} stroke={INK} strokeWidth={5} />
    <rect x={0} y={top + 6} width={1080} height={10} fill={C.parch} opacity={0.18} />
    <rect x={0} y={top + 70} width={1080} height={1920 - top - 70} fill={C.wood} />
    {Array.from({length: 8}, (_, i) => <line key={i} x1={0} y1={top + 110 + i * 70} x2={1080} y2={top + 110 + i * 70} stroke={C.woodD} strokeWidth={4} opacity={0.7} />)}
    {Array.from({length: 18}, (_, i) => <line key={`v${i}`} x1={(i * 173) % 1080} y1={top + 110 + (i % 8) * 70} x2={(i * 173) % 1080} y2={top + 180 + (i % 8) * 70} stroke="#36504C" strokeWidth={3} opacity={0.6} />)}
  </SVG>
);

/** the violet dashed WHAT IF frame: snaps on (k 0..1 with overshoot) around a box, with its tab. Violet means only the hypothetical. */
const WhatIf: React.FC<{f: number; k: number; x?: number; y?: number; w?: number; h?: number}> = ({f, k, x = 40, y = 500, w = 1000, h = 800}) => {
  if (k <= 0.01) return null;
  const s = 1 + 0.06 * (1 - k) + (k > 0.9 ? 0 : 0.03 * Math.sin(k * 9));
  const dash = (f * 1.4) % 40;
  return (
    <g opacity={Math.min(1, k * 1.6)} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${s}) translate(${-(x + w / 2)} ${-(y + h / 2)})`}>
      <rect x={x} y={y} width={w} height={h} rx={18} fill={C.violet} opacity={0.07} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill="none" stroke={INK} strokeWidth={10} strokeDasharray="26 14" strokeDashoffset={-dash} opacity={0.55} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill="none" stroke={C.violet} strokeWidth={6} strokeDasharray="26 14" strokeDashoffset={-dash} />
      <g transform={`translate(${x + 30} ${y - 24})`}>
        <rect x={0} y={0} width={monoW('WHAT IF', 30) + 34} height={48} rx={8} fill={C.violet} stroke={INK} strokeWidth={4} />
        <text x={17} y={35} fontFamily={MONO} fontWeight={900} fontSize={30} letterSpacing={1.5} fill={C.parch}>WHAT IF</text>
      </g>
    </g>
  );
};

/** a plain shopper (no name): the lib rig in a moss puffer and a beanie, with idle life and finish. */
const Shopper: React.FC<{f: number; x: number; footY: number; s?: number; cues: number[]; emotion?: 'neutral' | 'worried' | 'smug' | 'shock'; facing?: 1 | -1; pose?: 'stand' | 'carry' | 'point'; gesture?: number; seed?: number}> =
({f, x, footY, s = 1, cues, emotion = 'neutral', facing = -1, pose = 'stand', gesture = 1, seed = 3}) => {
  const v = useVoice();
  const hgt = 454 * s;
  return (
    <FigureFinish x={x} footY={footY} w={200 * s} h={hgt + 20} keySide="left" outline={6 * s}>
      <IdleFigure f={f} x={x} footY={footY} h={hgt} seed={seed} cues={cues}>
        <Character frame={f} x={x} y={footY} scale={s} pose={pose} emotion={emotion} outfit="puffer" headgear="beanie" hair="#5a3a22" skin="#c98e64" facing={facing}
          talking={0 * v.opennessAt(f)} gesture={gesture} />
      </IdleFigure>
    </FigureFinish>
  );
};

/** a stamp that strikes at `at` and lifts away: anticipation, squash, a little ink puff. */
const Stamp: React.FC<{f: number; at: number; x: number; y: number; label?: string; ink?: string; lift?: number}> = ({f, at, x, y, label = '', ink = C.violet, lift = 120}) => {
  const u = f - at;
  if (u < -12 || u > 26) return null;
  const up = u < 0 ? lift * (1 - Math.pow((u + 12) / 12, 2)) * 0.2 + lift * 0.8 * (-u / 12) : lift * clamp01((u - 6) / 14);
  const sq = u >= 0 && u < 6 ? 1 - 0.16 * Math.sin((u / 6) * Math.PI) : 1;
  return (
    <g transform={`translate(${x} ${y - up}) scale(${1 / sq} ${sq})`}>
      <rect x={-22} y={-150} width={44} height={90} rx={10} fill={C.woodL} stroke={INK} strokeWidth={5} />
      <ellipse cx={0} cy={-150} rx={40} ry={18} fill={C.wood} stroke={INK} strokeWidth={5} />
      <rect x={-80} y={-64} width={160} height={50} rx={6} fill={C.woodD} stroke={INK} strokeWidth={5} />
      <rect x={-74} y={-16} width={148} height={14} rx={3} fill={ink} stroke={INK} strokeWidth={3} />
      {u >= 0 && u < 10 && <circle cx={0} cy={0} r={30 + u * 6} fill="none" stroke={ink} strokeWidth={4} opacity={(10 - u) / 14} />}
      {label && <title>{label}</title>}
    </g>
  );
};

const GREEN = '#4F6B66', GREEN_D = '#36504C', PUTTY = '#CFC6B6', PUTTY_D = '#A99F8D', TEAL_RIM = '#6FB3B8';

/** the two-world split: the harbor through the glass on the left half, the store's green-grey wall and shelves on the right,
 * the centre mullion at x 540 that Penny hangs on. */
const SplitWindow: React.FC<{f: number; ferryX?: number; clock?: number; gull?: number; top?: number; sill?: number}> = ({f, ferryX = 760, clock = 1, gull = 0, top = 160, sill = 1100}) => (
  <SVG>
    <defs>
      <clipPath id="splitglass"><rect x={40} y={top} width={500} height={sill - top} rx={8} /></clipPath>
    </defs>
    <rect data-band="ok" width={1080} height={1920} fill={GREEN} />
    {Array.from({length: 7}, (_, i) => <line key={i} x1={560 + i * 80} y1={0} x2={560 + i * 80} y2={1920} stroke={GREEN_D} strokeWidth={3} opacity={0.7} />)}
    <rect data-band="ok" x={0} y={0} width={40} height={1920} fill={GREEN_D} />
    {/* the store half: a shelf with goods, dimmed */}
    <GroceryShelf x={810} y={sill - 20} f={f} w={470} h={560} mess={0.3} seed={11} dim={0.35} />
    {/* the glass half */}
    <g clipPath="url(#splitglass)">
      <HeldTravel f={f} x={40} y={top} w={500} h={sill - top} mode="sweep" seed={9}>
        <g transform={`translate(40 ${top}) scale(${500 / 1080 * 1.55}) translate(-200 ${-(820 - (sill - top) / (500 / 1080 * 1.55) * 0.7)})`}>
          <Harbor f={f} ferryX={ferryX} clock={clock} gull={gull} />
        </g>
      </HeldTravel>
      <path d={`M120 ${top} L220 ${top} L80 ${sill} L-20 ${sill} Z`} fill="#FFFFFF" opacity={0.06} />
    </g>
    <rect x={40} y={top} width={500} height={sill - top} rx={8} fill="none" stroke={INK} strokeWidth={20} />
    <rect x={40} y={top} width={500} height={sill - top} rx={8} fill="none" stroke={GREEN_D} strokeWidth={11} />
    {/* the centre mullion, Penny's post, running full height */}
    <rect data-band="ok" x={526} y={0} width={28} height={sill + 30} fill={GREEN_D} stroke={INK} strokeWidth={6} />
    <rect x={532} y={0} width={6} height={sill + 30} fill={TEAL_RIM} opacity={0.5} />
    {/* the sill / counter */}
    <rect x={0} y={sill} width={1080} height={44} fill={C.woodL} stroke={INK} strokeWidth={5} />
    <rect x={0} y={sill + 6} width={1080} height={8} fill={C.parch} opacity={0.2} />
    <rect data-band="ok" x={0} y={sill + 44} width={1080} height={1920 - sill - 44} fill={C.floor} />
    {Array.from({length: 8}, (_, i) => <line key={i} x1={0} y1={sill + 90 + i * 72} x2={1080} y2={sill + 90 + i * 72} stroke={C.floorD} strokeWidth={4} />)}
    {/* the pendant over the store half */}
    <g transform="translate(820 0)">
      <line x1={0} y1={0} x2={0} y2={110} stroke={INK} strokeWidth={5} />
      <path d="M-60 150 Q0 80 60 150 Z" fill={GREEN_D} stroke={INK} strokeWidth={5} />
      <ellipse cx={0} cy={152} rx={24} ry={8} fill={C.lamp} opacity={0.9 + 0.1 * Math.sin(f / 13)} />
      <ellipse cx={0} cy={240} rx={240} ry={120} fill={C.lamp} opacity={0.08} />
    </g>
  </SVG>
);

/** the A COMPANY tag on the glove's cuff, sized to its string */
const CuffTag: React.FC = () => (
  <g transform="translate(90 30)">
    <rect x={-80} y={-20} width={160} height={40} rx={5} fill={C.parch} stroke={C.violet} strokeWidth={4} strokeDasharray="8 5" />
    <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={C.violet}>A COMPANY</text>
  </g>
);

/** the faceless violet company glove on a chain; `x,y` is the palm centre, `turn` 0..1 twists the wrist, `grip` 0..1 closes the fingers. */
const Glove: React.FC<{f: number; x: number; y: number; s?: number; turn?: number; grip?: number; chain?: boolean; tag?: boolean; rot?: number}> = ({f, x, y, s = 1, turn = 0, grip = 0, chain = true, tag = true, rot = 0}) => {
  const sway = 3 * Math.sin(f / 19);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot + sway * 0.4}) scale(${s})`}>
      {chain && Array.from({length: 14}, (_, i) => (
        <ellipse key={i} cx={sway * (i / 14)} cy={-120 - i * 34} rx={i % 2 ? 6 : 11} ry={16} fill="none" stroke={INK} strokeWidth={5} />
      ))}
      {chain && Array.from({length: 14}, (_, i) => (
        <ellipse key={`c${i}`} cx={sway * (i / 14)} cy={-120 - i * 34} rx={i % 2 ? 3 : 8} ry={13} fill="none" stroke="#9AA2AB" strokeWidth={2.5} />
      ))}
      {/* cuff */}
      <rect x={-46} y={-120} width={92} height={56} rx={10} fill="#5B4497" stroke={INK} strokeWidth={5} />
      <rect x={-46} y={-106} width={92} height={10} fill={C.violetL} opacity={0.5} />
      {tag && (
        <g transform={`translate(50 -100) rotate(${8 + 4 * Math.sin(f / 11)})`}>
          <line x1={0} y1={0} x2={18} y2={14} stroke={INK} strokeWidth={3} />
          <CuffTag />
        </g>
      )}
      {/* palm and fingers */}
      <g transform={`scale(${1 - 0.5 * Math.abs(Math.sin(turn * Math.PI))} 1)`}>
        <path d="M-52 -66 Q-62 10 -30 40 L34 40 Q60 10 52 -66 Z" fill={C.violet} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {[-34, -12, 10, 32].map((fx, i) => {
          const L = 62 - Math.abs(i - 1.5) * 8;
          const curl = grip * 0.7;
          return (
            <path key={i} d={`M${fx} 36 q${2 * (i - 1.5)} ${L * (1 - curl)} ${-4 + 22 * curl} ${L * (1 - curl * 0.6)}`} stroke={INK} strokeWidth={22} strokeLinecap="round" fill="none" />
          );
        })}
        {[-34, -12, 10, 32].map((fx, i) => {
          const L = 62 - Math.abs(i - 1.5) * 8;
          const curl = grip * 0.7;
          return <path key={`v${i}`} d={`M${fx} 36 q${2 * (i - 1.5)} ${L * (1 - curl)} ${-4 + 22 * curl} ${L * (1 - curl * 0.6)}`} stroke={C.violet} strokeWidth={12} strokeLinecap="round" fill="none" />;
        })}
        <path d="M-52 -40 q-40 20 -46 54" stroke={INK} strokeWidth={22} strokeLinecap="round" fill="none" />
        <path d="M-52 -40 q-40 20 -46 54" stroke={C.violet} strokeWidth={12} strokeLinecap="round" fill="none" />
        <path d="M-40 -56 Q-44 0 -24 28" stroke={C.violetL} strokeWidth={6} fill="none" opacity={0.6} />
        <path d="M-40 -60 L40 -60" stroke={INK} strokeWidth={3} strokeDasharray="6 6" opacity={0.6} />
      </g>
    </g>
  );
};

/** the what-if bracket: violet dashed corners and a WHAT IF tab, rigid and sharp. Never fades once on. */
const Bracket: React.FC<{f: number; k: number; x: number; y: number; w: number; h: number}> = ({f, k, x, y, w, h}) => {
  if (k <= 0.01) return null;
  const s = 1 + 0.05 * (1 - k) + (k < 0.95 ? 0.025 * Math.sin(k * 9) : 0);
  const dash = (f * 1.2) % 32;
  const L = 120;
  const corner = (cx: number, cy: number, dx: number, dy: number) => `M${cx + dx * L} ${cy} L${cx} ${cy} L${cx} ${cy + dy * L}`;
  const d = [corner(x, y, 1, 1), corner(x + w, y, -1, 1), corner(x, y + h, 1, -1), corner(x + w, y + h, -1, -1)].join(' ');
  return (
    <g opacity={Math.min(1, k * 1.6)} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${s}) translate(${-(x + w / 2)} ${-(y + h / 2)})`}>
      <rect x={x} y={y} width={w} height={h} fill={C.violet} opacity={0.05} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={C.violet} strokeWidth={3} strokeDasharray="18 14" strokeDashoffset={-dash} opacity={0.7} />
      <path d={d} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="square" />
      <path d={d} fill="none" stroke={C.violet} strokeWidth={7} strokeLinecap="square" />
      <g transform={`translate(${x + w - monoW('WHAT IF', 28) - 54} ${y - 22})`}>
        <rect x={0} y={0} width={monoW('WHAT IF', 28) + 30} height={44} rx={4} fill={C.violet} stroke={INK} strokeWidth={4} />
        <text x={15} y={32} fontFamily={MONO} fontWeight={900} fontSize={28} letterSpacing={1.5} fill={C.parch}>WHAT IF</text>
      </g>
    </g>
  );
};

/** a small paper label on a prop, sized to its string by arithmetic. */
const Slip: React.FC<{x: number; y: number; text: string; size?: number; p?: number; dashed?: boolean; rot?: number; ink?: string; hidden?: boolean}> = ({x, y, text, size = 24, p = 1, dashed = false, rot = 0, ink = INK, hidden = false}) => {
  if (p <= 0.01) return null;
  const w = monoW(text, size) + 28, h = size + 22;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${0.85 + 0.15 * Math.min(1, p)})`} opacity={Math.min(1, p * 1.6)} data-overlap="ok" data-hidden={hidden ? 'ok' : undefined}>
      <rect x={-w / 2 + 4} y={-h / 2 + 5} width={w} height={h} rx={5} fill="#000" opacity={0.22} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={C.parch} stroke={dashed ? C.violet : INK} strokeWidth={dashed ? 4 : 3.5} strokeDasharray={dashed ? '9 6' : undefined} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={size} letterSpacing={1} fill={ink}>{text}</text>
    </g>
  );
};


/** a slow cast shadow wandering over the whole scene, so a held beat has area in motion (DISPATCH_STANDARD: wrap the ground, never an empty box). */
const Cast: React.FC<{f: number; seed: number; children: React.ReactNode}> = ({f, seed, children}) => (
  <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={seed}>{children}</HeldTravel>
);

/** the floor's near plane under the caption band: a produce crate, a rag rug and a bucket, varied per shot. */
const FloorProps: React.FC<{f: number; v: number; dark?: boolean}> = ({f, v, dark = false}) => {
  const flip = v % 2 ? -1 : 1;
  const cx = 540 + flip * 250;
  return (
    <g data-band="ok">
      <ellipse cx={540 - flip * 120} cy={1700} rx={300} ry={60} fill={dark ? '#3E4A52' : '#7E5233'} opacity={0.5} />
      <g transform={`translate(${540 - flip * 120} 1700)`}>
        <ellipse rx={280} ry={52} fill={dark ? '#4A565E' : '#B65E44'} stroke={INK} strokeWidth={5} />
        <ellipse rx={220} ry={38} fill="none" stroke={dark ? '#6B7880' : '#E9A77A'} strokeWidth={8} strokeDasharray="22 12" strokeDashoffset={f * 0.2} />
        <ellipse rx={150} ry={24} fill="none" stroke={dark ? '#5C6870' : '#2E7F86'} strokeWidth={7} />
      </g>
      <g transform={`translate(${cx} 1640) scale(${flip} 1)`}>
        <ContactShadow cx={0} cy={150} rx={190} ry={16} opacity={0.45} />
        <rect x={-170} y={0} width={340} height={150} fill={dark ? '#6B5A48' : C.woodL} stroke={INK} strokeWidth={6} />
        {[0, 1, 2].map((i) => <rect key={i} x={-170} y={14 + i * 46} width={340} height={10} fill={dark ? '#4A3E32' : C.wood} />)}
        {Array.from({length: 7}, (_, i) => (
          <g key={i} transform={`translate(${-130 + i * 44} ${-6 - (i % 2) * 14 + 2 * Math.sin(f / 23 + i)})`}>
            <circle r={26} fill={['#C8493B', '#E2A23B', '#5BA66A', '#C8493B', '#8E5FA8', '#E2A23B', '#5BA66A'][(i + v) % 7]} stroke={INK} strokeWidth={4} />
            <ellipse cx={-8} cy={-9} rx={7} ry={4} fill="#FFFFFF" opacity={0.45} />
          </g>
        ))}
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ S1: the hook, the split window, the first job
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t2 = b(2), t3 = b(3), t4 = b(4), t26 = b(26), t5 = b(5), t6 = b(6);
  const settleA = f >= t2 ? 0.34 * Math.exp(-(f - t2) / 6) * Math.cos((f - t2) / 2) : 0;
  const flip = f < t2 ? 0.5 + 0.5 * Math.cos(f * 0.5) : Math.abs(settleA);
  const ferryX = 560 + 700 * easeIO(f, t6 - 10, 80);
  const paperOpen = ease(f, t3 - 4, 12);
  const quote = ease(f, t5, 12);
  return (
    <Frame p={p} grade={WARM} cam={(fr) => ({z: lerp(1.12, 1.02, easeIO(fr, 0, 50)), fx: 540, fy: lerp(700, 820, easeIO(fr, 0, p.dur))})} overlay={<>
      <Plate x={540} y={1250} size={36} text="SAME TECHNOLOGY. TWO JOBS. ONE LINE." maxW={1030} p={f < t3 - 2 ? 1 : 1 - ease(f, t3 - 6, 6)} />
    </>}>
      <SplitWindow f={f} ferryX={ferryX} clock={ease(f, t6 - 4, 14)} gull={0.5 + 0.5 * Math.sin(f / 4) * ease(f, t6, 6) * (1 - ease(f, t6 + 30, 10))} />
      <SVG><Cast f={f} seed={1}>
        <FloorProps f={f} v={0} dark={false} />
        {/* JOB 1 and JOB 2 chalk onto the two halves */}
        {[['JOB 1', 290, 300], ['JOB 2', 810, 300]].map(([txt, x, y], i) => {
          const k = ease(f, t2 - 4 + i * 5, 10);
          if (k <= 0.01) return null;
          return (
            <g key={String(txt)} opacity={k}>
              <text x={Number(x)} y={Number(y)} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} letterSpacing={3} fill="none" stroke="#F4ECDA" strokeWidth={3}
                strokeDasharray={400} strokeDashoffset={400 * (1 - k)}>{txt}</text>
              <text x={Number(x)} y={Number(y)} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} letterSpacing={3} fill="#F4ECDA" opacity={0.75 * k}>{txt}</text>
            </g>
          );
        })}
        {/* a gull crosses the glass half */}
        {(() => {
          const g = clamp01((f - (t2 - 8)) / Math.max(1, t3 + 12 - (t2 - 8)));
          if (g <= 0 || g >= 1) return null;
          const gx = lerp(70, 500, g), gy = lerp(420, 300, g) + 10 * Math.sin(g * 9);
          const w = Math.sin(f / 2.2) * 16;
          return (
            <g transform={`translate(${gx} ${gy})`}>
              <path d={`M-34 ${-w} Q-16 -4 0 0 Q16 -4 34 ${-w}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
              <path d={`M-34 ${-w} Q-16 -4 0 0 Q16 -4 34 ${-w}`} stroke={C.white} strokeWidth={4} fill="none" strokeLinecap="round" />
            </g>
          );
        })()}
        {/* the op-ed on the sill, opinion page up */}
        <HeldProp f={f} px={250} py={1100} w={300} h={110} kind="rest" seed={3} sheen={0}>
          <g transform={`translate(${lerp(-160, 250, ease(f, t3 - 5, 10))} 1100) rotate(${-14 * (1 - ease(f, t3 - 5, 10))})`}>
            <ContactShadow cx={0} cy={4} rx={160} ry={10} opacity={0.35} />
            <path d={`M-150 0 L150 0 L${140 - 40 * (1 - paperOpen)} ${-60 - 40 * paperOpen} L${-140 + 20 * (1 - paperOpen)} ${-70 - 30 * paperOpen} Z`} fill={C.parch} stroke={INK} strokeWidth={4} />
            {[0, 1, 2, 3].map((i) => <line key={i} x1={-110} y1={-22 - i * 16 * paperOpen} x2={110} y2={-22 - i * 16 * paperOpen} stroke={INK} strokeWidth={3} opacity={0.35} />)}
          </g>
        </HeldProp>
        <Slip x={250} y={1010} text="ADN OP-ED · DEC. 16" size={24} p={paperOpen} />
        {/* the pull-quote lifts off the page */}
        <Slip x={lerp(250, 280, quote)} y={lerp(1040, 880, quote)} text="THEY WRITE · AI CAN HELP" size={24} p={quote} rot={-3 * quote} />
        {/* the two name cards on stands, on the store side of the sill */}
        {[0, 1].map((i) => {
          const at = i === 0 ? t4 : t26;
          const k = ease(f, at, 12);
          const txt = i === 0 ? 'REP. GALVIN · HD 14' : 'REP. HALL · HD 16';
          const cx = 800;
          const cy = 1100 - i * 0;
          if (k <= 0.01) return null;
          const w = monoW(txt, 22) + 30;
          return (
            <g key={i} transform={`translate(${cx + (i ? 0 : 0)} ${cy - i * 0}) translate(0 ${i * 0})`}>
              <g transform={`translate(0 ${i ? -8 : -90}) scale(${k}) translate(0 ${settle(f, at + 10, 5, 5)}) rotate(${i === 0 ? 6 * settle(f, t26 + 4, 1, 5) : 0})`}>
                {i === 1 && <ContactShadow cx={0} cy={3} rx={w / 2} ry={6} opacity={0.35} />}
                <path d={`M${-w / 2 + 10} 0 L${-w / 2 + 24} -70 L${w / 2 - 24} -70 L${w / 2 - 10} 0 Z`} fill={C.parchD} stroke={INK} strokeWidth={4} />
                <rect x={-w / 2} y={-74} width={w} height={46} rx={4} fill={C.parch} stroke={INK} strokeWidth={4} />
                <text x={0} y={-43} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{txt}</text>
              </g>
            </g>
          );
        })}
        {/* the FERRIES ON TIME label rides the glass by the clock */}
        <Slip x={280} y={560} text="FERRIES ON TIME" size={26} p={ease(f, t6, 10)} />
        {/* Penny on the mullion */}
        <PennyTag f={f} x={540} y={226 + 24 * ease(f, t2 - 4, 8)} s={1.06} flip={flip} cues={[t2, t6]} toward={-1} seed={1} look={f > t6 ? -0.8 : f > t5 ? -0.3 : 0} mood={f > t6 ? 'proud' : 'calm'}
          onTime={ease(f, t6, 12)} keySide={1} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: what if; the company glove turns Penny
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t7 = b(7), t8 = b(8), t9 = b(9), t10 = b(10);
  const bk = ease(f, t7, 8);
  const drop = ease(f, t8, 14);
  const turn = ease(f, t9, 12);
  const crank = f > t10 ? (f - t10) * 0.25 : 0;
  return (
    <Frame p={p} grade={WARM} cam={(fr) => ({z: lerp(1.0, 1.07, easeIO(fr, 0, p.dur)), fx: lerp(500, 580, easeIO(fr, 0, p.dur)), fy: 880})} overlay={<>
      <Plate x={540} y={1250} size={30} text="HOW MUCH MORE IT CAN CHARGE YOU" p={ease(f, t10, 8)} />
    </>}>
      <SVG><Cast f={f} seed={2}>
        <FloorProps f={f} v={1} dark={false} />
        <rect data-band="ok" width={1080} height={1920} fill={GREEN} />
        {Array.from({length: 14}, (_, i) => <line key={i} x1={i * 80} y1={0} x2={i * 80} y2={1920} stroke={GREEN_D} strokeWidth={3} opacity={0.7} />)}
        {/* a small window high on the wall keeps the harbor in the set */}
        <g>
          <rect x={700} y={150} width={320} height={230} rx={6} fill={C.teal} stroke={INK} strokeWidth={10} />
          <path d="M700 330 L760 270 L820 300 L900 240 L1020 310 V380 H700 Z" fill="#C7A58F" stroke={INK} strokeWidth={3} />
          <path d="M900 240 l-20 22 l10 -2 l10 10 l12 -14 Z" fill="#F1D3B8" stroke={INK} strokeWidth={2} />
          <rect x={700} y={340} width={320} height={40} fill={C.water} />
          <line x1={860} y1={150} x2={860} y2={380} stroke={C.woodL} strokeWidth={8} />
        </g>
        <GroceryShelf x={560} y={1150} f={f} w={1000} h={560} mess={0.3} seed={17} dim={0.3} />
        <rect data-band="ok" x={0} y={1150} width={1080} height={770} fill={C.floor} />
        {Array.from({length: 9}, (_, i) => <line key={i} x1={0} y1={1200 + i * 80} x2={1080} y2={1200 + i * 80} stroke={C.floorD} strokeWidth={4} />)}
        <ellipse cx={360} cy={1160} rx={360} ry={60} fill={C.lamp} opacity={0.08} />
        <Bracket f={f} k={bk} x={40} y={520} w={1000} h={780} />
        <ShoppingCart f={f} x={760} y={1240} scale={1.6} />
        <Shopper f={f} x={950} footY={1290} s={0.8} cues={[t9, t10]} emotion={f > t10 ? 'worried' : 'neutral'} facing={-1} pose="carry" gesture={1} />
        {/* the company glove drops in on its chain beside Penny, turns her, cranks her eyelet key */}
        <Glove f={f} x={lerp(640, 600, turn) + 20 * Math.sin(crank)} y={lerp(-200, 560, drop) + (f > t10 ? 6 * Math.sin(crank * 2) : 0)} s={0.9} turn={turn * (1 - turn)} grip={turn} rot={10 - 30 * turn} />
        <PennyTag f={f} x={380} y={300} s={0.98} flip={turn} sway={-4 * turn} cues={[t9, t10]} toward={1} seed={2} look={f > t9 ? 0.9 : -0.6} mood={f > t9 ? 'curious' : 'calm'}
          priceUp={ease(f, t10, 30)} whatIf={bk} loupe={1} keySide={1} rim={0.4} />
        {/* the loupe's look toward the cart, a thin violet line of sight, hypothetical */}
        {f > t9 + 10 && <path d="M330 600 L740 1100" stroke={C.violet} strokeWidth={3} strokeDasharray="10 10" opacity={0.5 * ease(f, t9 + 10, 10)} />}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: what it reads, the price gun at the cart flag
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t11 = b(11), t12 = b(12), t27 = b(27), t13 = b(13), t14 = b(14);
  const shots = [['BROWSING', t11], ['LOCATION', t12], ['PURCHASES', t27]] as const;
  const ring = f > t13 && f < t14 ? Math.sin((f - t13) * 1.6) * 7 : 0;
  const no = ease(f, t14, 10);
  const T3 = [t13, t14 + 2];
  const gunRecoil = (at: number) => (f >= at && f < at + 8 ? 18 * Math.sin(((f - at) / 8) * Math.PI) : 0);
  const recoil = shots.reduce((a, [, at]) => a + gunRecoil(at), 0);
  return (
    <Frame p={p} grade={WARM} cam={(fr) => ({z: lerp(1.0, 1.06, easeIO(fr, 0, p.dur)), fx: 540, fy: lerp(840, 920, easeIO(fr, 0, p.dur))})} overlay={<>
      <Plate x={540} y={1250} size={30} text="A GUESS AT YOUR URGENCY" p={plateSeq(f, T3, 0)} />
      <Plate x={540} y={1250} size={28} text="SHOULDN'T SET YOUR PRICE, THEY SAY" maxW={1030} p={plateSeq(f, T3, 1)} />
    </>}>
      <SVG><Cast f={f} seed={3}>
        <FloorProps f={f} v={2} dark={false} />
        <rect data-band="ok" width={1080} height={1920} fill={GREEN} />
        <GroceryShelf x={540} y={1060} f={f} w={1000} h={620} mess={0.4} seed={23} dim={0.5} />
        <rect data-band="ok" x={0} y={1180} width={1080} height={740} fill={C.floor} />
        {Array.from({length: 9}, (_, i) => <line key={i} x1={0} y1={1220 + i * 80} x2={1080} y2={1220 + i * 80} stroke={C.floorD} strokeWidth={4} />)}
        <Bracket f={f} k={1} x={30} y={500} w={1020} h={780} />
        {/* the cart handle bar, close, raked by the low pendant */}
        <HeldTravel f={f} x={80} y={880} w={920} h={60} mode="sweep" seed={4}>
          <g>
            <rect x={80} y={880 + recoil * 0.1} width={920} height={56} rx={28} fill="#C9D0D6" stroke={INK} strokeWidth={7} />
            <rect x={100} y={890} width={880} height={12} rx={6} fill="#FFFFFF" opacity={0.5} />
            <rect x={300} y={936} width={30} height={260} fill="#9FA8B0" stroke={INK} strokeWidth={6} />
            <rect x={760} y={936} width={30} height={260} fill="#9FA8B0" stroke={INK} strokeWidth={6} />
          </g>
        </HeldTravel>
        <ContactShadow cx={540} cy={1200} rx={420} ry={20} opacity={0.35} />
        {/* the flag post */}
        <rect x={528} y={600} width={14} height={290} fill={INK} transform={`rotate(${-recoil * 0.15} 535 890)`} />
        {/* the dashed violet tags fly from the gun and land on the flag */}
        {shots.map(([txt, at], i) => {
          const fly = ease(f, at, 7);
          if (fly <= 0.01) return null;
          const tx = lerp(140, 560, fly), ty = lerp(480, 640 + i * 78, fly);
          return <g key={txt} data-hidden="ok"><Slip x={tx + (monoW(txt, 30) + 28) / 2 - 10} y={ty} text={txt} size={30} p={1} dashed hidden ink={C.violet} rot={(1 - fly) * -30 + 2 * Math.sin(f / 9 + i) * (no > 0.5 ? 0 : 1)} /></g>;
        })}
        {/* the price gun in the glove, upper left */}
        <g transform={`translate(${120 - recoil * 0.6} ${440 - recoil * 0.3}) rotate(${18 - recoil * 0.4})`}>
          <path d="M-60 -30 L120 -30 L140 0 L-60 0 Z" fill="#5B4497" stroke={INK} strokeWidth={6} />
          <rect x={-40} y={0} width={46} height={90} rx={10} fill="#5B4497" stroke={INK} strokeWidth={6} />
          <rect x={20} y={-22} width={70} height={14} rx={4} fill={C.parch} stroke={INK} strokeWidth={3} />
        </g>
        <Glove f={f} x={110} y={510} s={0.7} grip={1} chain={false} tag={false} rot={10} />
        {/* the little alarm clock */}
        <g transform={`translate(860 ${850 - Math.abs(ring)}) rotate(${ring})`}>
          <ContactShadow cx={0} cy={32} rx={50} ry={6} opacity={0.4} />
          <circle cx={-34} cy={-52} r={16} fill="#9AA2AB" stroke={INK} strokeWidth={4} />
          <circle cx={34} cy={-52} r={16} fill="#9AA2AB" stroke={INK} strokeWidth={4} />
          <circle cx={0} cy={-10} r={50} fill={C.parch} stroke={INK} strokeWidth={6} />
          <line x1={0} y1={-10} x2={0} y2={-46} stroke={INK} strokeWidth={5} strokeLinecap="round" transform={`rotate(${f > t13 ? (f - t13) * 22 * (1 - no) + 40 : 40} 0 -10)`} />
          <line x1={0} y1={-10} x2={24} y2={-10} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <path d="M-30 30 l-10 16 M30 30 l10 16" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        </g>
        {/* the NO bar slides across the tags and the clock */}
        {no > 0.01 && (
          <g transform={`translate(${lerp(-700, 0, no)} 0)`}>
            <g transform="translate(0 128) rotate(-4 540 780)">
              <rect x={120} y={754} width={860} height={52} rx={6} fill={C.parch} stroke={INK} strokeWidth={6} />
              <text x={540} y={792} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} letterSpacing={4} fill={INK}>NO</text>
              <rect x={140} y={716} width={monoW('THEY SAY', 20) + 20} height={34} rx={4} fill={C.parch} stroke={INK} strokeWidth={3} />
              <text x={150} y={740} fontFamily={MONO} fontWeight={900} fontSize={20} fill={INK}>THEY SAY</text>
            </g>
          </g>
        )}
        {/* Penny peeks in from the top right, her loupe turned to the flag, recoiling at the NO */}
        <PennyTag f={f} x={880} y={60} s={0.9} flip={1} cues={[t11, t14]} toward={-1} seed={3} look={f > t13 && f < t14 ? 0.2 : -0.9} mood={no > 0.3 ? 'calm' : 'curious'}
          priceUp={1} whatIf={1} loupe={1} sway={6 * no} rim={0.4} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: off the store, the card table; the rehook
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t15 = b(15), t16 = b(16), t17 = b(17);
  const live = f < t16;
  const fr = live ? f : t16;
  const cx = 540 + 150 * Math.sin(fr / 7) + 40 * Math.sin(fr / 3.1);
  const cy = 800 + 60 * Math.cos(fr / 5.3);
  const slideIn = ease(f, t15 - 12, 11);
  const wake = easeIO(f, t15 + 1, 9);
  const flare = f >= t16 - 2 ? Math.exp(-Math.max(0, f - t16 - 4) / 10) * ease(f, t16 - 2, 5) : 0;
  const pop = f >= t16 && f < t16 + 6 ? 0.08 * Math.sin(((f - t16) / 6) * Math.PI) : 0;
  const dollarX = 540 + (live ? 0.35 * (cx - 540) : 0.35 * (cx - 540));
  const dollarY = 470 + (live ? 0.25 * (cy - 800) : 0.25 * (cy - 800));
  const slip = ease(f, t17, 16);
  const T4 = [t16, t17 + 2];
  return (
    <Frame p={p} grade={{bloom: 0.08, vignette: 0.22, warmth: 0}} cam={(fr2) => ({z: lerp(1.04, 1.1, easeIO(fr2, 0, p.dur)), fx: 540, fy: 860})} overlay={<>
      <Plate x={540} y={1250} size={34} text="EVEN MOUSE MOVEMENTS" p={plateSeq(f, T4, 0)} />
      <Plate x={540} y={1250} size={34} text="INDIVIDUAL PRICES" p={plateSeq(f, T4, 1)} />
    </>}>
      <SVG><Cast f={f} seed={4}>
        <FloorProps f={f} v={3} dark={true} />
        {/* a plain room: no store, no window */}
        <rect data-band="ok" width={1080} height={1920} fill="#3E4A52" />
        <radialGradient id="s4pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#CFE6F2" stopOpacity={0.28} /><stop offset="1" stopColor="#CFE6F2" stopOpacity={0} /></radialGradient>
        <ellipse cx={540} cy={820} rx={560} ry={460} fill="url(#s4pool)" opacity={0.4 + 0.6 * wake + 0.9 * flare} />
        {/* the card table */}
        <rect x={0} y={1080} width={1080} height={90} fill={PUTTY} stroke={INK} strokeWidth={6} />
        <rect data-band="ok" x={0} y={1170} width={1080} height={750} fill="#2C353B" />
        {[120, 960].map((lx) => <rect data-band="ok" key={lx} x={lx - 10} y={1170} width={20} height={300} fill={PUTTY_D} stroke={INK} strokeWidth={5} />)}
        {/* the laptop slides in; its lid carries the FTC tab */}
        <g transform={`translate(${540 - 640 * (1 - slideIn)} 1080)`}>
          <ContactShadow cx={0} cy={4} rx={300} ry={14} opacity={0.45} />
          <path d="M-300 0 L300 0 L270 -24 L-270 -24 Z" fill="#9FA8B0" stroke={INK} strokeWidth={5} />
          <rect x={-250} y={-400} width={500} height={370} rx={14} fill="#3A3F48" stroke={INK} strokeWidth={6} />
          <rect x={-232} y={-382} width={464} height={334} rx={6} fill="#1E2428" />
          <rect x={-232} y={-382} width={464} height={334} rx={6} fill={C.parch} opacity={wake} />
          <rect x={-232} y={-382} width={464} height={44} fill={GREEN_D} opacity={wake} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={-210 + i * 148} y={-318 + 40 * (1 - ease(f, t15 - 2 + i * 3, 6))} width={128} height={110} rx={6} fill={C.parchD} stroke={INK} strokeWidth={3} opacity={ease(f, t15 - 2 + i * 3, 6)} />
              <rect x={-196 + i * 148} y={-194} width={100} height={14} rx={4} fill={INK} opacity={0.3} />
            </g>
          ))}
          <g transform={`translate(0 ${-160 * (1 - ease(f, t15 - 4, 10))})`}><Slip x={0} y={-430} text="FTC · 2025 · STUDY" size={24} p={ease(f, t15 - 4, 6)} /></g>
        </g>
        {/* the cursor on the screen, tethered to the dashed dollar sign */}
        {slideIn > 0.9 && (
          <g>
            <path d={`M${cx + 6} ${cy} L${dollarX} ${dollarY + 60}`} stroke={C.violet} strokeWidth={live ? 4 : 6} strokeDasharray={live ? '4 10' : 'none'} strokeLinecap="round" opacity={live ? 0.6 + 0.3 * Math.sin(f / 2) : 1} />
            <g transform={`translate(${cx} ${cy})`}>
              <path d="M0 0 L0 40 L10 30 L18 48 L26 44 L18 27 L32 27 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            </g>
          </g>
        )}
        {/* the company's violet glove holds the far end of the tether: the reader */}
        <Glove f={f} x={dollarX + 120 + 300 * (1 - ease(f, t15, 9))} y={dollarY - 150 - 260 * (1 - ease(f, t15, 9)) - 40 * ease(f, t16 - 2, 8)} s={0.6} grip={0.8} chain={false} tag={false} rot={150} />
        {/* the dashed dollar sign the shopper's mouse is moving */}
        <g transform={`translate(${dollarX} ${dollarY}) scale(${(1 + pop) * (0.4 + 0.6 * ease(f, t15 + 1, 8))})`} opacity={ease(f, t15, 6)}>
          <circle r={86} fill="#3E4A52" stroke={C.violet} strokeWidth={5} strokeDasharray="12 8" />
          {!live && <circle r={104} fill="none" stroke={C.violet} strokeWidth={8} strokeDasharray={654} strokeDashoffset={654 * (1 - ease(f, t16 - 2, 8))} />}
          <text x={0} y={38} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={120} fill="none" stroke={C.violet} strokeWidth={4} strokeDasharray="10 6">$</text>
          {[0, 1, 2].map((i) => <path key={i} d={`M${96} ${-10 - i * 28} l20 -16 l20 16`} stroke={C.violet} strokeWidth={8} fill="none" strokeLinecap="round" />)}
        </g>
        {/* the personal price slip ratchets out of the dollar sign */}
        {slip > 0.01 && (
          <g transform={`translate(${dollarX + 190} ${dollarY + 40})`}>
            <rect x={-60} y={0} width={120} height={130 * slip} fill={C.parch} stroke={C.violet} strokeWidth={4} strokeDasharray="10 6" />
            {slip > 0.5 && <path d="M-24 40 L-24 70 L-16 62 L-10 76 L-4 74 L-10 60 L2 60 Z" fill={INK} />}
            {slip > 0.7 && <circle cx={22} cy={60} r={14} fill="none" stroke={INK} strokeWidth={4} />}
            {slip > 0.7 && <path d="M2 100 Q22 80 42 100" stroke={INK} strokeWidth={4} fill="none" />}
          </g>
        )}
        {/* the glove on a mouse at the right */}
        <g transform={`translate(${860 + (live ? 14 * Math.sin(f / 7) : 14 * Math.sin(t16 / 7)) + 40 * ease(f, t16 - 3, 10)} ${1060 - 34 * ease(f, t16 - 3, 10)})`}>
          <ContactShadow cx={0} cy={18} rx={60} ry={8} opacity={0.4} />
          <ellipse cx={0} cy={0} rx={46} ry={26} fill="#E6E9EC" stroke={INK} strokeWidth={5} />
          <path d="M-30 -14 Q-10 -60 40 -54 L120 -40 L130 6 L40 10 Q0 14 -30 -14 Z" fill="#c98e64" stroke={INK} strokeWidth={5} />
          <path d="M40 -54 L120 -40 L130 6 L190 0 L180 -62 Z" fill="#D8CCB2" stroke={INK} strokeWidth={5} />
          <path d="M150 -58 L160 2" stroke="#5E7A4A" strokeWidth={10} />
          {!live && <path d="M-50 -70 l-14 -14 M-30 -82 l-4 -18 M-6 -84 l6 -16" stroke={C.parch} strokeWidth={4} strokeLinecap="round" opacity={1 - ease(f, t16 + 20, 10)} />}
        </g>
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the fair case, flat from above on the card table
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t18 = b(18), t19 = b(19), t20 = b(20);
  const card = ease(f, t18 - 4, 10);
  const nat = ease(f, t19 + 1, 6);
  const ghost = ease(f, t20, 12);
  const pencil = ease(f, t20 + 4, 14);
  const lift = ease(f, t20 + 34, 14);
  return (
    <Frame p={p} grade={{bloom: 0.05, vignette: 0.16, warmth: 0.02}} cam={(fr) => ({z: lerp(1.0, 1.05, easeIO(fr, 0, p.dur)), fx: lerp(520, 580, easeIO(fr, 0, p.dur)), fy: 880})} overlay={<>
      <Plate x={540} y={1250} size={32} text="ONLY A PLAN · NO BILL YET" p={ease(f, t20 + 6, 8)} />
    </>}>
      <SVG><Cast f={f} seed={5}>
        <FloorProps f={f} v={4} dark={false} />
        <rect data-band="ok" width={1080} height={1920} fill={PUTTY} />
        {Array.from({length: 40}, (_, i) => <circle key={i} cx={(i * 137) % 1080} cy={(i * 251) % 1920} r={2 + (i % 3)} fill={PUTTY_D} opacity={0.6} />)}
        {/* the seam: below it the store's wooden counter, where the op-ed and the ghost bill sit */}
        <rect data-band="ok" x={0} y={860} width={1080} height={1060} fill={C.woodL} />
        {Array.from({length: 8}, (_, i) => <line key={i} x1={0} y1={900 + i * 130} x2={1080} y2={910 + i * 130} stroke={C.wood} strokeWidth={6} />)}
        <rect x={0} y={852} width={1080} height={16} fill={INK} />
        {/* the open op-ed at the lower left, the only real document */}
        <g transform="translate(270 1060) rotate(-6)">
          <rect x={-200} y={-150} width={400} height={300} fill="#000" opacity={0.18} transform="translate(8 10)" />
          <rect x={-200} y={-150} width={400} height={300} fill={C.parch} stroke={INK} strokeWidth={4} />
          <text x={-176} y={-108} fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>OPINION</text>
          {Array.from({length: 7}, (_, i) => <line key={i} x1={-176} y1={-76 + i * 30} x2={176} y2={-76 + i * 30} stroke={INK} strokeWidth={3} opacity={0.3} />)}
        </g>
        {/* the FTC card slides in, already printed */}
        <HeldProp f={f} px={520} py={640} w={560} h={300} kind="rest" seed={5} sheen={0}>
          <g transform={`translate(${520 - 860 * (1 - card)} 640) rotate(-4)`}>
            <rect x={-280} y={-150} width={560} height={300} rx={8} fill="#000" opacity={0.22} transform="translate(10 12)" />
            <rect x={-280} y={-150} width={560} height={300} rx={8} fill={C.parch} stroke={INK} strokeWidth={5} />
            <line x1={-280} y1={-92} x2={280} y2={-92} stroke="#C8493B" strokeWidth={3} />
            {Array.from({length: 4}, (_, i) => <line key={i} x1={-280} y1={-44 + i * 46} x2={280} y2={-44 + i * 46} stroke={C.navyL} strokeWidth={2} opacity={0.45} />)}
            <text x={-250} y={-108} fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>FTC STAFF STUDY · 2025</text>
            <text x={-250} y={-20} fontFamily={MONO} fontWeight={900} fontSize={40} fill={INK}>6 FIRMS</text>
            <text x={-250} y={40} fontFamily={MONO} fontWeight={900} fontSize={36} fill={INK}>AT LEAST 250 CLIENTS</text>
            {nat > 0.01 && (
              <g transform={`translate(150 118) rotate(-12) scale(${1 + 0.3 * (1 - nat)})`} opacity={nat}>
                <rect x={-130} y={-34} width={260} height={68} rx={8} fill={C.parch} stroke={INK} strokeWidth={6} />
                <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} letterSpacing={2} fill={INK}>NATIONAL</text>
              </g>
            )}
          </g>
        </HeldProp>
        <Stamp f={f} at={t19 + 1} x={672} y={770} ink={INK} />
        {/* the ghost bill: a dashed outline with no paper, beside the op-ed; a pencil hovers and lifts away without writing */}
        {ghost > 0.01 && (
          <g opacity={ghost} transform="translate(780 1010) rotate(4)">
            <rect x={-170} y={-210} width={340} height={420} fill={C.violet} opacity={0.05} />
            <rect x={-170} y={-210} width={340} height={420} fill="none" stroke={C.violet} strokeWidth={5} strokeDasharray="16 10" />
            <text x={-140} y={-160} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.violet}>BILL NO.</text>
            <rect x={10} y={-190} width={130} height={44} fill="none" stroke={C.violet} strokeWidth={4} strokeDasharray="8 6" />
            {Array.from({length: 6}, (_, i) => <line key={i} x1={-140} y1={-100 + i * 44} x2={140} y2={-100 + i * 44} stroke={C.violet} strokeWidth={3} strokeDasharray="12 10" opacity={0.45} />)}
            {pencil > 0.01 && (
              <g transform={`translate(${lerp(260, 90, pencil)} ${lerp(-120, -170, pencil) - 160 * lift}) rotate(${-38 - 10 * Math.sin(f / 6) * (1 - lift)})`}>
                <ContactShadow cx={-20} cy={60 + 160 * lift} rx={40} ry={8} opacity={0.25 * (1 - lift)} />
                <rect x={-12} y={-170} width={24} height={170} fill="#E8B84B" stroke={INK} strokeWidth={4} />
                <path d="M-12 0 L0 34 L12 0 Z" fill="#E9CDA0" stroke={INK} strokeWidth={4} />
                <path d="M-4 22 L0 34 L4 22 Z" fill={INK} />
                <rect x={-12} y={-190} width={24} height={22} fill="#D98A8A" stroke={INK} strokeWidth={4} />
              </g>
            )}
          </g>
        )}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the turn and the button, the line on the floor
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t21 = b(21), t22 = b(22), t23 = b(23), t28 = b(28), t29 = b(29), t24 = b(24), t25 = b(25);
  const note = easeIO(f, t21, 16);
  const written = ease(f, t22, 14);
  const loupe = 1 - 0.55 * ease(f, t21 + 4, 10);
  const pocket = ease(f, t23 - 4, 14);
  const slipK = ease(f, t28, 14);
  const ghost = ease(f, t29, 14);
  const line = easeIO(f, t24 - 4, 24);
  const backA = ease(f, t25 - 2, 16);
  const flip = 1 - backA;
  const ferryX = lerp(1400, 560, easeIO(f, t29 - 10, 70));
  // the line runs from the spool at the mullion's foot diagonally down-right along the bracket's left edge
  const L0 = {x: 560, y: 1110}, L1 = {x: 980, y: 1300};
  const lx = lerp(L0.x, L1.x, line), ly = lerp(L0.y, L1.y, line);
  const sort = ease(f, t24 + 6, 16);
  const T6 = [t23 + 2, t28 + 2, t29 + 2, t25];
  return (
    <Frame p={p} grade={WARM} cam={(fr) => ({z: lerp(1.08, 1.0, easeIO(fr, t29 - 10, 40)), fx: 540, fy: lerp(760, 900, easeIO(fr, t29 - 10, 40))})} overlay={<>
      <Plate x={540} y={1250} size={28} text="WITHOUT HANDING OVER PERSONAL INFORMATION" maxW={1030} p={plateSeq(f, T6, 0)} />
      <Plate x={540} y={1250} size={30} text="THEY SAY · SALE PRICE" p={plateSeq(f, T6, 1)} />
      <Plate x={540} y={1250} size={30} text="THE PLANNED BILL" p={plateSeq(f, T6, 2)} />
      <Plate x={540} y={1250} size={30} text="OPEN QUESTION" p={plateSeq(f, T6, 3)} />
    </>}>
      <SplitWindow f={f} ferryX={ferryX} clock={ease(f, t25, 10)} sill={1060} top={140} />
      <SVG><Cast f={f} seed={6}>
        <FloorProps f={f} v={5} dark={false} />
        <Bracket f={f} k={1} x={570} y={420} w={480} h={880} />
        <ellipse cx={760} cy={1210} rx={420} ry={90} fill={C.lamp} opacity={0.12} />
        {/* the spool at the mullion's foot pays out the twine */}
        <g transform={`translate(540 1090) rotate(${line * 900})`}>
          <circle r={28} fill="#D8C49A" stroke={INK} strokeWidth={5} />
          <path d="M-18 -6 Q0 -20 18 -6 M-20 6 Q0 -8 20 6" stroke={INK} strokeWidth={2.5} fill="none" />
        </g>
        {line > 0.01 && (
          <g>
            <path d={`M${L0.x + 8} ${L0.y + 10} L${lx + 8} ${ly + 10}`} stroke="#3B2618" strokeWidth={22} opacity={0.35} strokeLinecap="round" />
            <path d={`M${L0.x} ${L0.y} L${lx} ${ly}`} stroke={INK} strokeWidth={30} strokeLinecap="round" />
            <path d={`M${L0.x} ${L0.y} L${lx} ${ly}`} stroke="#D8C49A" strokeWidth={20} strokeLinecap="round" />
            <path d={`M${L0.x} ${L0.y - 5} L${lx} ${ly - 5}`} stroke={TEAL_RIM} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
            {Array.from({length: 12}, (_, i) => (i / 12 < line ? <path key={i} d={`M${lerp(L0.x, L1.x, i / 12) - 6} ${lerp(L0.y, L1.y, i / 12) - 8} l12 14`} stroke="#A99060" strokeWidth={3} /> : null))}
            <g transform={`translate(${lx} ${ly}) rotate(${line * 1080})`}>
              <circle r={20} fill="#D8C49A" stroke={INK} strokeWidth={4} />
              <path d="M-12 -4 Q0 -14 12 -4" stroke={INK} strokeWidth={2} fill="none" />
            </g>
          </g>
        )}
        {/* what the line sorts: window side, the ferry chip and the plain SALE PRICE slip; data side, the personal price slip wearing the dashed tags */}
        {line > 0.3 && (
          <g>
            <g transform={`translate(${lerp(640, 430, sort)} ${lerp(1180, 1210, sort)}) scale(0.9)`}>
              <ContactShadow cx={0} cy={22} rx={80} ry={8} opacity={0.35} />
              <path d="M-70 0 L60 0 L46 20 L-60 20 Z" fill={C.white} stroke={INK} strokeWidth={4} />
              <rect x={-66} y={-2} width={124} height={6} fill="#2E7F86" />
              <rect x={-44} y={-30} width={70} height={28} rx={4} fill={C.white} stroke={INK} strokeWidth={3.5} />
            </g>
            <Slip x={lerp(660, 300, sort)} y={1290} text="SALE PRICE" size={22} p={ease(f, t24, 8)} rot={-4} />
            <g transform={`translate(${lerp(700, 870, sort)} ${lerp(1150, 1170, sort)}) rotate(6)`}>
              <rect x={-50} y={-70} width={100} height={150} fill={C.parch} stroke={C.violet} strokeWidth={4} strokeDasharray="10 6" />
              <path d="M-24 -40 L-24 -10 L-16 -18 L-10 -4 L-4 -6 L-10 -20 L2 -20 Z" fill={INK} />
              {['BROWSING', 'LOCATION', 'PURCHASES'].map((t, i) => (
                <g key={t} transform={`translate(${-44 + i * 4} ${4 + i * 30}) rotate(${-3 + i * 2})`}>
                  <rect x={0} y={-11} width={monoW(t, 14) + 12} height={20} rx={3} fill={C.parch} stroke={C.violet} strokeWidth={2.5} strokeDasharray="5 3" />
                  <text x={6} y={4} fontFamily={MONO} fontWeight={900} fontSize={14} fill={C.violet}>{t}</text>
                </g>
              ))}
            </g>
          </g>
        )}
        <Slip x={740} y={1020} text="ONE LINE · YOUR DATA" size={26} p={ease(f, t24 + 6, 8)} />
        {/* the ghost bill drifts in and hovers over the line, unlanded */}
        {ghost > 0.01 && (
          <g opacity={ghost} transform={`translate(${lerp(980, 760, ghost)} ${880 + 8 * Math.sin(f / 9)}) scale(0.42)`}>
            <rect x={-170} y={-210} width={340} height={420} fill={C.violet} opacity={0.05} />
            <rect x={-170} y={-210} width={340} height={420} fill="none" stroke={C.violet} strokeWidth={8} strokeDasharray="20 12" />
            <text x={-140} y={-150} fontFamily={MONO} fontWeight={800} fontSize={36} fill={C.violet}>BILL NO.</text>
            <rect x={30} y={-186} width={120} height={50} fill="none" stroke={C.violet} strokeWidth={6} strokeDasharray="10 8" />
          </g>
        )}
        {/* the shopper at the checkout pockets the phone, takes the slip, then steps back and looks at the ghost bill */}
        <Shopper f={f} x={lerp(930, 1000, ease(f, t29, 20))} footY={1250} s={0.72} cues={[t23, t28, t29]} emotion="neutral" facing={-1} pose="carry" gesture={1} seed={6} />
        <g transform={`translate(${lerp(800, 930, pocket)} ${lerp(930, 1080, pocket)}) rotate(${-30 + 60 * pocket})`} opacity={1 - 0.85 * pocket}>
          <rect x={-18} y={-32} width={36} height={64} rx={6} fill="#2C353B" stroke={INK} strokeWidth={4} />
          <rect x={-12} y={-24} width={24} height={44} rx={3} fill="#CFE6F2" />
        </g>
        {slipK > 0.01 && line < 0.3 && (
          <g transform={`translate(${lerp(600, 860, slipK)} ${lerp(720, 950, slipK)}) rotate(${-8 + 8 * slipK})`}>
            <rect x={-92} y={-22} width={184} height={44} rx={4} fill={C.parch} stroke={INK} strokeWidth={4} />
            <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={INK}>SALE PRICE</text>
          </g>
        )}
        {/* Penny on the mullion: the blank note flutters on, SALE PRICE is written, then she spins back to her ferry face */}
        <PennyTag f={f} x={540} y={150} s={0.95} flip={flip} sway={(4 * Math.sin(f / 10) * note + 14 * ease(f, t21 - 3, 8) * Math.exp(-Math.max(0, f - t21 - 5) / 20)) * (1 - backA)} cues={[t21, t28, t25]} toward={1} seed={6} look={0.3}
          mood={f > t25 ? 'proud' : f > t21 ? 'blind' : 'calm'} priceUp={1 - 0.6 * ease(f, t23 - 3, 10)} whatIf={1 - backA} loupe={loupe}
          note={note * (1 - backA)} noteText={written > 0.5 ? ['SALE PRICE'] : ['']} onTime={backA} keySide={-1} rim={1} />
        {note > 0.5 && backA < 0.5 && <Slip x={320} y={270} text="THEY SAY" size={24} p={note} rot={-6} />}
        {f > t22 - 6 && f < t22 + 24 && (
          <g transform={`translate(${lerp(300, 470, ease(f, t22 - 6, 20))} ${470 + 10 * Math.sin((f - t22) * 0.9)}) rotate(-30)`}>
            <rect x={-14} y={-150} width={28} height={150} rx={6} fill={GREEN_D} stroke={INK} strokeWidth={4} />
            <path d="M-14 0 L0 24 L14 0 Z" fill={INK} />
          </g>
        )}
      </Cast></SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6];

type Beat = {id: number; at: number; label: string};
const Shot: React.FC<{n: number; from: number; dur: number; beats: Beat[]; kicks: number[]}> = ({n, from, dur, beats, kicks}) => {
  const f = useCurrentFrame();
  const b = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) - from : 0;
  };
  const bt = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) : 0;
  };
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1217Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1217Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1217: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 8.32, 15.82, 23.14, 29.95, 34.58, 42.72].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.wood}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.parch} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames}
              backdropDim={0.42} backdrop={<Sequence from={-slots[slots.length - 1].dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={slots[slots.length - 1].from} dur={slots[slots.length - 1].dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
