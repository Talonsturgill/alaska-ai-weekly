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
import {HeldTravel} from './lib/heldidle';
import {BushPlane} from './lib/vehicles';
import {Airliner} from './lib/groundstop';
import {Village} from './lib/serum';
import {Gavel, CourtBG} from './lib/auction';
import {AlaskaOutline, akProject, AK_TOWNS} from './lib/akgeo';
import {Dinger, Snail, IrisBowl, FareTicker, TM, dingEnv} from './lib/timer';
import {IDS} from './Ep1130Ids';

// Snail Speed, 2026-11-30. art_direction.json: Bethel-like village strip at winter blue hour, the blue light is the KEY in every set
// (hangar doors open on the strip, the court's cool window, the 1992 terminal glow). RULES OF COLOUR: runway orange is Dinger, the
// runway lights and the tag string only; GOLD is the public, allowed world; VIOLET with broken lines is private or alleged.
// The gavel is raised and never struck. Only unplated airliners pour into Iris. The 2017 slide is a SIMULATION in every frame.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const INK = TM.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lin = (f: number, a: number, d = 24) => clamp01((f - a) / Math.max(1, d));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const win = (f: number, a: number, b = 1e9) => clamp01((f - a) / 6) * clamp01((b - f) / 6);

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'gold' | 'violet';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: TM.plate, fg: TM.ink, edge: INK},
  dark: {fill: TM.dusk, fg: TM.plate, edge: TM.plate},
  gold: {fill: TM.goldL, fg: TM.ink, edge: INK},
  violet: {fill: TM.violet, fg: '#FFFFFF', edge: INK},
};

/** THE NAMEPLATE: a mono plate sized to its string by arithmetic, clear of the crop lines and the caption band. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; tone?: Tone; p?: number; rot?: number}> =
({text, displayLines, x = 540, y, size = 34, tone = 'plate', p = 1, rot = 0}) => {
  const ls = displayLines ?? [text ?? ''];
  const w = Math.min(1020, Math.max(...ls.map((l) => monoW(l, size))) + 56);
  const h = ls.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(ls.join(' '), yy - h / 2, yy + h / 2);
  const t = TONES[tone];
  const k = clamp01(p);
  const fr = useCurrentFrame();
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const sc = (0.88 + 0.12 * Math.min(1, k * 1.15)) * (1 + 0.01 * Math.sin(fr / 11 + x * 0.01));
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) rotate(${rot}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.28} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={t.fill} stroke={t.edge} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={t.fg}>{l}</text>
      ))}
    </g>
  );
};

/** a small mono label on an object, sized to its string. */
const Lab: React.FC<{text: string; x: number; y: number; size?: number; fill?: string; ink?: string; rot?: number; op?: number}> =
({text, x, y, size = 24, fill = TM.plate, ink = TM.ink, rot = 0, op = 1}) => {
  const w = monoW(text, size) + 24;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={op}>
      <rect x={-w / 2} y={-size * 0.8} width={w} height={size * 1.6} rx={5} fill={fill} stroke={INK} strokeWidth={3} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={ink}>{text}</text>
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = TM.slate, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const t = clamp01(p.f / Math.max(1, p.dur));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 10 * Math.sin(p.f / 110) + 6 * t, fy: 960};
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={TM.dusk} stroke={TM.plate} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={TM.plate}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={0.05} vignette={0.22} grain={0.05} warmth={-0.02} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
/** the blue-hour sky: slate zenith, glacier toward the horizon, a low gold band and the sun on the left horizon, drifting snow haze */
const BlueSky: React.FC<{f: number; hy?: number; seed?: number}> = ({f, hy = 980, seed = 1}) => (
  <g>
    <defs>
      <linearGradient id={`bsky${seed}`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={TM.dusk} /><stop offset="0.45" stopColor={TM.slate} /><stop offset="0.85" stopColor={TM.glacier} /><stop offset="1" stopColor={TM.goldL} />
      </linearGradient>
      <radialGradient id={`bsun${seed}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFE7B8" /><stop offset="1" stopColor={TM.gold} stopOpacity={0} /></radialGradient>
    </defs>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={hy + 80} fill={`url(#bsky${seed})`} />
    <ellipse cx={120} cy={hy - 10} rx={260} ry={120} fill={`url(#bsun${seed})`} opacity={0.9} />
    <circle cx={120} cy={hy - 6} r={34} fill="#FFE7B8" />
    {/* high cloud streaks lit gold underneath */}
    {[0, 1, 2].map((i) => {
      const x = ((h01(seed, i) * 1200 + f * (0.18 + 0.06 * i)) % 1500) - 220;
      const y = 300 + 160 * i + 40 * h01(seed + 2, i);
      return <g key={i} opacity={0.75}><ellipse cx={x} cy={y} rx={220} ry={18} fill="#56708A" /><ellipse cx={x + 20} cy={y + 8} rx={180} ry={6} fill={TM.goldL} opacity={0.5} /></g>;
    })}
    {/* a pair of ravens crossing the top band */}
    {[0, 1].map((i) => {
      const x = ((f * (1.4 + 0.3 * i) + 300 * i) % 1400) - 160, y = 560 + 40 * i + 10 * Math.sin(f / 8 + i);
      const flap = Math.sin(f / 3 + i) * 10;
      return <path key={i} d={`M ${x - 22} ${y - flap} Q ${x - 8} ${y - 6} ${x} ${y} Q ${x + 8} ${y - 6} ${x + 22} ${y - flap}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />;
    })}
  </g>
);

/** snow ground from the horizon down, blue shaded, with long low-sun shadows and drifting haze */
const Snow: React.FC<{f: number; hy?: number; seed?: number}> = ({f, hy = 980, seed = 3}) => (
  <g>
    <defs><linearGradient id={`snow${seed}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={TM.snowS} /><stop offset="0.4" stopColor={TM.snow} /><stop offset="1" stopColor="#DCE3E6" /></linearGradient></defs>
    <rect data-band="ok" x={-80} y={hy} width={1240} height={2000 - hy} fill={`url(#snow${seed})`} />
    <path data-band="ok" d={`M -80 ${hy} L 1160 ${hy}`} stroke={TM.goldL} strokeWidth={4} opacity={0.7} />
    {/* low spruce line at the horizon */}
    {Array.from({length: 22}).map((_, i) => {
      const x = -40 + i * 54 + 20 * h01(seed, i), hh = 30 + 34 * h01(seed + 1, i);
      return <path key={i} d={`M ${x} ${hy + 2} L ${x + 10} ${hy - hh} L ${x + 20} ${hy + 2} Z`} fill="#2E4148" stroke={INK} strokeWidth={2} />;
    })}
    {/* drifting snow haze across the far plane */}
    {[0, 1, 2].map((i) => <ellipse key={i} cx={((f * (0.9 + 0.3 * i) + 400 * i) % 1500) - 200} cy={hy + 30 + 40 * i} rx={260} ry={16} fill="#FFFFFF" opacity={0.35} />)}
  </g>
);

/** the near plane under the caption band: drifts, runway light posts and a fuel drum */
const NearStrip: React.FC<{f: number; seed?: number; drum?: boolean}> = ({f, seed = 5, drum = true}) => (
  <g data-band="ok">
    <path d={`M -80 1560 Q 200 1500 420 1550 Q 700 1610 1160 1520 L 1160 2000 L -80 2000 Z`} fill="#E6ECEE" stroke={INK} strokeWidth={4} />
    <path d="M -80 1640 Q 300 1600 620 1660 Q 860 1700 1160 1640" stroke={TM.snowS} strokeWidth={10} fill="none" opacity={0.7} />
    {[120, 380, 700, 960].map((x, i) => (
      <g key={x} transform={`translate(${x} ${1600 + 20 * h01(seed, i)})`}>
        <rect x={-6} y={-70} width={12} height={70} fill={TM.chromeD} stroke={INK} strokeWidth={3} />
        <circle cx={0} cy={-76} r={12} fill={TM.orange} stroke={INK} strokeWidth={3} />
        <circle cx={0} cy={-76} r={26} fill={TM.orangeL} opacity={0.25 + 0.15 * Math.sin(f / 6 + i)} />
      </g>
    ))}
    {drum && (
      <g transform="translate(840 1720)">
        <ContactShadow cx={0} cy={4} rx={70} ry={12} opacity={0.35} />
        <rect x={-50} y={-120} width={100} height={120} rx={8} fill="#3F6E8C" stroke={INK} strokeWidth={5} />
        {[-90, -40].map((yy) => <path key={yy} d={`M -50 ${yy} L 50 ${yy}`} stroke={INK} strokeWidth={4} />)}
        <path d="M -40 -110 L -40 -10" stroke="#8FB3C9" strokeWidth={6} opacity={0.6} />
      </g>
    )}
  </g>
);

/** THE FARE TAG, the throughline. Origin = the eyelet. down 0..1 flips it face-down (violet seal), win 0..1 a gold PUBLIC window,
 *  winFall 0..1 the window dropping off, peep 0..1 a violet peephole with an hour-hand stamp, half 0..1 half gold half violet, tie 0..1 NOT PROVEN */
const FareTag: React.FC<{f: number; x: number; y: number; s?: number; down?: number; win?: number; winFall?: number; peep?: number; half?: number; tie?: number; sway?: number; seed?: number}> =
({f, x, y, s = 1, down = 0, win = 0, winFall = 0, peep = 0, half = 0, tie = 0, sway = 1, seed = 1}) => {
  const rock = sway * (6 * Math.sin(f / 13 + seed) + 3 * Math.sin(f / 5.3 + seed * 2));
  const flip = Math.cos(down * Math.PI); // 1 face up, -1 face down
  const back = flip < 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rock})`}>
      <path d="M 0 -60 L 0 0" stroke={TM.orange} strokeWidth={4} />
      <circle cx={0} cy={-62} r={6} fill={TM.chromeD} stroke={INK} strokeWidth={2} />
      <g transform={`scale(${Math.max(0.06, Math.abs(flip))} 1)`}>
        <ContactShadow cx={8} cy={200} rx={60} ry={8} opacity={0} />
        <path d="M -70 20 L -40 0 L 40 0 L 70 20 L 70 190 L -70 190 Z" fill={back ? TM.violetD : TM.paper} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={0} cy={18} r={8} fill={TM.dusk} stroke={INK} strokeWidth={3} />
        {!back && half > 0.01 && <path d="M 0 0 L 40 0 L 70 20 L 70 190 L 0 190 Z" fill={TM.violet} opacity={half} />}
        {!back && half > 0.01 && <path d="M 0 0 L -40 0 L -70 20 L -70 190 L 0 190 Z" fill={TM.goldL} opacity={half} />}
        {!back && <text x={0} y={92} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>FARE</text>}
        {!back && <path d="M -44 120 L 44 120 M -44 146 L 30 146" stroke={TM.snowS} strokeWidth={6} />}
        {back && <circle cx={0} cy={110} r={34} fill={TM.violet} stroke={INK} strokeWidth={4} />}
        {back && <path d="M -14 110 L 14 110 M 0 96 L 0 124" stroke={TM.violetL} strokeWidth={5} />}
        {/* the gold PUBLIC window frame */}
        {win > 0.01 && (
          <g transform={`translate(0 ${winFall * 520}) rotate(${winFall * 40})`} opacity={clamp01(win) * (1 - clamp01((winFall - 0.7) / 0.3))}>
            <rect x={-58} y={58} width={116} height={104} rx={6} fill="none" stroke={TM.gold} strokeWidth={12} />
            <rect x={-58} y={58} width={116} height={104} rx={6} fill="none" stroke={INK} strokeWidth={3} />
          </g>
        )}
        {peep > 0.01 && (
          <g>
            <circle cx={30} cy={160} r={22 * clamp01(peep)} fill={TM.violet} stroke={INK} strokeWidth={4} strokeDasharray="6 4" />
            <circle cx={30} cy={160} r={9 * clamp01(peep)} fill={TM.dusk} />
            <circle cx={-34} cy={162} r={14 * clamp01(peep)} fill="none" stroke={TM.violetD} strokeWidth={3} />
            <path d={`M -34 162 L -34 ${162 - 10 * clamp01(peep)} M -34 162 L ${-34 + 7 * clamp01(peep)} 166`} stroke={TM.violetD} strokeWidth={3} />
          </g>
        )}
      </g>
      {tie > 0.01 && (
        <g opacity={clamp01(tie)}>
          <path d="M 0 -30 q 30 10 60 40" stroke={INK} strokeWidth={3} fill="none" />
          <Lab text="NOT PROVEN" x={96} y={30} size={20} fill={TM.plate} />
        </g>
      )}
    </g>
  );
};

/** a name plate that flips up on an airliner's nose wheel */
const NamePlate: React.FC<{text: string; x: number; y: number; up?: number; size?: number}> = ({text, x, y, up = 1, size = 22}) => {
  const w = monoW(text, size) + 22;
  return (
    <g transform={`translate(${x} ${y}) scale(1 ${Math.max(0.05, clamp01(up))})`}>
      <path d="M 0 0 L 0 -16" stroke={INK} strokeWidth={4} />
      <rect x={-w / 2} y={-16 - size * 1.5} width={w} height={size * 1.5} rx={4} fill={TM.plate} stroke={INK} strokeWidth={3} />
      <text x={0} y={-16 - size * 0.42} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={INK}>{text}</text>
    </g>
  );
};

/** the strip: sky, snow, the village with its runway, the parked bush plane */
const StripWorld: React.FC<{f: number; seed?: number; plane?: boolean; village?: boolean}> = ({f, seed = 1, plane = true, village = true}) => (
  <g>
    <BlueSky f={f} hy={980} seed={seed} />
    <Snow f={f} hy={980} seed={seed + 2} />
    {village && <Village f={f} x={560} y={1010} s={0.62} seed={7} sign={false} />}
    {plane && <BushPlane f={f} x={770} y={1290} scale={1.25} facing={-1} mode="ground" body="#3F6E8C" tail="" />}
    <NearStrip f={f} seed={seed} />
  </g>
);

/** the plank hangar, keyed by blue daylight through the open doors on the left */
const Hangar: React.FC<{f: number; seed?: number; floor?: 'crate' | 'puddle' | 'scraps' | 'bench' | 'beam' | 'none'}> = ({f, seed = 2, floor = 'crate'}) => (
  <g>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#3B3A3F" />
    {Array.from({length: 14}).map((_, i) => <rect key={i} data-band="ok" x={-80 + i * 90} y={-80} width={86} height={1400} fill={i % 2 ? '#45444A' : '#3F3E44'} stroke={INK} strokeWidth={2} />)}
    {/* open doors onto the blue strip */}
    <g data-band="ok">
      <rect x={-20} y={420} width={420} height={880} fill={TM.glacier} stroke={INK} strokeWidth={6} />
      <rect x={-20} y={420} width={420} height={420} fill={TM.slate} />
      <rect x={-20} y={800} width={420} height={60} fill={TM.goldL} opacity={0.8} />
      <rect x={-20} y={860} width={420} height={440} fill={TM.snow} />
      {Array.from({length: 7}).map((_, i) => <path key={i} d={`M ${i * 60} 862 L ${i * 60 + 10} ${830 - 20 * h01(seed, i)} L ${i * 60 + 20} 862 Z`} fill="#2E4148" />)}
      <rect x={-20} y={1110} width={420} height={20} fill={TM.snowS} />
      <rect x={380} y={420} width={30} height={880} fill="#2B2A2F" stroke={INK} strokeWidth={4} />
      {/* the blue door light spilling across the floor */}
      <path d="M 400 1300 L 1160 1500 L 1160 1720 L 400 1300 Z" fill={TM.glacier} opacity={0.18} />
    </g>
    {/* roof trusses and a small warm bulb (a rim, not the key) */}
    <g data-band="ok">
      <path d="M -80 300 L 540 120 L 1160 300" stroke="#2B2A2F" strokeWidth={30} fill="none" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${60 + i * 240} ${280 - (i < 3 ? i : 4 - i) * 60} L ${60 + i * 240} 340`} stroke="#2B2A2F" strokeWidth={14} />)}
      <path d="M 760 200 L 760 360" stroke={INK} strokeWidth={3} />
      <circle cx={760} cy={372} r={16} fill="#FFD9A0" stroke={INK} strokeWidth={3} />
      <circle cx={760} cy={372} r={60 + 4 * Math.sin(f / 9)} fill="#FFD9A0" opacity={0.14} />
    </g>
    {/* plank floor with crate, chocks and rope in the near plane */}
    <rect data-band="ok" x={-80} y={1300} width={1240} height={700} fill="#56504A" />
    {Array.from({length: 9}).map((_, i) => <path key={i} data-band="ok" d={`M -80 ${1320 + i * 70} L 1160 ${1320 + i * 70}`} stroke="#3E3934" strokeWidth={4} />)}
    {floor === 'crate' && <g data-band="ok" transform="translate(140 1720)">
      <ContactShadow cx={0} cy={4} rx={120} ry={14} opacity={0.4} />
      <rect x={-110} y={-150} width={220} height={150} fill="#8A6B47" stroke={INK} strokeWidth={5} />
      <path d="M -110 -150 L 110 0 M 110 -150 L -110 0" stroke="#6B5236" strokeWidth={8} />
    </g>}
    {floor === 'crate' && <g data-band="ok" transform="translate(900 1760)">
      <ellipse cx={0} cy={0} rx={90} ry={26} fill="none" stroke="#C9A66B" strokeWidth={12} />
      <ellipse cx={0} cy={-6} rx={60} ry={16} fill="none" stroke="#B08F55" strokeWidth={10} />
    </g>}
    {floor === 'puddle' && <g data-band="ok"><ellipse cx={560} cy={1700} rx={360} ry={70} fill={TM.violet} opacity={0.55} stroke={TM.violetD} strokeWidth={4} />{[0, 1, 2].map((i) => <ellipse key={i} cx={560} cy={1700} rx={(f * 2 + i * 120) % 360} ry={((f * 2 + i * 120) % 360) * 0.2} fill="none" stroke={TM.violetL} strokeWidth={3} opacity={1 - ((f * 2 + i * 120) % 360) / 360} />)}</g>}
    {floor === 'scraps' && <g data-band="ok">{Array.from({length: 9}).map((_, i) => <rect key={i} x={120 + i * 100 + 20 * Math.sin(f / 20 + i)} y={1600 + 60 * h01(seed, i)} width={60} height={36} fill={TM.paper} stroke={INK} strokeWidth={3} transform={`rotate(${40 * h01(i, seed) - 20 + 6 * Math.sin(f / 15 + i)} ${150 + i * 100} ${1620 + 60 * h01(seed, i)})`} />)}</g>}
    {floor === 'bench' && <g data-band="ok"><rect x={60} y={1580} width={300} height={40} fill="#7A5C3E" stroke={INK} strokeWidth={4} /><g transform="translate(840 1660)"><ContactShadow cx={0} cy={4} rx={90} ry={12} opacity={0.4} /><rect x={-80} y={-90} width={160} height={90} rx={8} fill="#8A6B47" stroke={INK} strokeWidth={5} /><rect x={-80} y={-90} width={160} height={24} rx={8} fill="#A88560" stroke={INK} strokeWidth={4} /><circle cx={0} cy={-45} r={10} fill={TM.chromeD} stroke={INK} strokeWidth={3} /></g>{[0, 1, 2].map((i) => <circle key={i} cx={130 + i * 70} cy={1570 - 10 * Math.abs(Math.sin(f / 12 + i))} r={14} fill={TM.gold} stroke={INK} strokeWidth={3} />)}</g>}
    {floor === 'beam' && <g data-band="ok"><path d="M 860 1620 L 120 1900 L 1000 1900 Z" fill="#FFFDE6" opacity={0.08} />{Array.from({length: 14}).map((_, i) => <circle key={i} cx={300 + ((i * 97 + f * 1.5) % 700)} cy={1500 + ((i * 53 + f) % 380)} r={3} fill="#FFFDE6" opacity={0.5} />)}</g>}
  </g>
);

/** the courtroom, CourtBG pulled cool by its window light */
const Court: React.FC<{f: number; seed?: number; benchY?: number}> = ({f, seed = 0, benchY = 1180}) => (
  <g>
    <CourtBG f={f} benchY={benchY} seed={seed} />
    <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={TM.slate} opacity={0.22} />
    <path data-band="ok" d="M 60 -80 L 380 -80 L 760 1500 L 300 1500 Z" fill={TM.glacier} opacity={0.12} />
  </g>
);

/** the gavel raised and frozen, with its UNDECIDED tag; it is never struck */
const RaisedGavel: React.FC<{f: number; x: number; y: number; s?: number; p?: number; moth?: number; turn?: number}> = ({f, x, y, s = 1, p = 1, moth = 0, turn = 0}) => {
  const lift = 0.85 + 0.15 * ease(f, 0, 14) * p;
  const tremble = 0.6 * Math.sin(f / 4);
  return (
    <g transform={`translate(${x} ${y - 60 * lift - 40})`}>
      <g transform={`translate(0 ${-300 * s}) rotate(${180 + tremble})`}><Gavel x={0} y={0} s={s} glint={0.4 + 0.3 * Math.sin(f / 15)} /></g>
      <g transform={`translate(${30 * s} ${-60 * s}) rotate(${8 * Math.sin(f / 11) - turn * 8})`}>
        <path d="M 0 0 L 0 40" stroke={INK} strokeWidth={3} />
        <Lab text="UNDECIDED" x={0} y={66} size={22} fill={TM.plate} />
      </g>
      {moth > 0.01 && (
        <g transform={`translate(${(1 - moth) * 260} ${-320 * s - (1 - moth) * 160}) scale(2.2)`}>
          <ellipse cx={-10} cy={0} rx={16} ry={10 + 4 * Math.sin(f / 2)} fill="#D8CDB4" stroke={INK} strokeWidth={2} />
          <ellipse cx={10} cy={0} rx={16} ry={10 + 4 * Math.sin(f / 2)} fill="#D8CDB4" stroke={INK} strokeWidth={2} />
          <circle cx={-12} cy={-2} r={4} fill="#8A7A5C" />
          <circle cx={12} cy={-2} r={4} fill="#8A7A5C" />
          <ellipse cx={0} cy={4} rx={5} ry={14} fill="#5A4A38" stroke={INK} strokeWidth={2} />
          <circle cx={0} cy={-11} r={4} fill="#5A4A38" stroke={INK} strokeWidth={1.5} />
          <path d="M -2 -14 Q -8 -26 -14 -28 M 2 -14 Q 8 -26 14 -28" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

/** positions for a line of n airliners receding diagonally into depth: back small and high, front big and low */
const recede = (n: number, x0: number, y0: number, x1: number, y1: number, s0: number, s1: number) =>
  Array.from({length: n}).map((_, k) => {
    const t = n > 1 ? k / (n - 1) : 1;
    const e = t * t * 0.4 + t * 0.6;
    return {x: lerp(x0, x1, e), y: lerp(y0, y1, e), s: lerp(s0, s1, e)};
  });

// ------------------------------------------------------------------ S1 DING (hook)
const S1: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const d1 = dingEnv(f, 2) * 1.4;
  const jolt = d1 > 0 ? d1 * 6 : 0;
  const down = Math.max(easeIO(f, 3, 8) * (1 - easeIO(f, 20, 10)), easeIO(f, p.b(2) - 6, 14));
  return (
    <Frame p={p} cam={(ff) => ({z: 1.08 + 0.03 * lin(ff, 0, p.dur), fx: 560, fy: 1060})} overlay={<>
        <Plate x={540} text="A VILLAGE AIRSTRIP · ALASKA" y={1240} p={ease(f, 2, 10) * win(f, 0, p.b(2))} tone="dark" />
        <Plate x={540} text="HOW FAST SHOULD A RIVAL SEE YOUR FARE?" y={600} size={32} p={ease(f, p.b(2), 10)} />
      </>}>
      <SVG>
        <StripWorld f={f} seed={1} plane={false} />
        <g transform={`translate(0 ${-jolt})`}>
          <BushPlane f={f} x={770} y={1290} scale={1.25} facing={-1} mode="ground" body="#3F6E8C" tail="" />
        </g>
        <HeldTravel f={f} x={600} y={1060} w={170} h={170} mode="shadow" seed={1}>
          <FareTag f={f} x={680} y={1130} s={0.62} down={down} sway={1 + Math.max(0, d1) * 3 + 2 * Math.max(0, 1 - Math.abs(f - p.b(2)) / 30)} />
        </HeldTravel>
        <Dinger f={f} x={330 + 90 * easeIO(f, p.b(2) - 8, 30)} y={1290} s={1.25} emotion={f < p.b(2) ? 'eager' : 'curious'} ding={d1} twist={Math.sin(lin(f, 0, 9) * Math.PI) * 1} look={f > p.b(2) ? 1 : 0} cues={[p.b(1), p.b(2)]} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2 402 (map)
const MAPFIT = {x: 40, y: 600, w: 1000};
const S2: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const rise = easeIO(f, 0, 40);
  const sample = ease(f, p.b(4), 18);
  const dots = Object.values(AK_TOWNS).map(([lon, lat]) => akProject(lon, lat, MAPFIT));
  const [bx, by] = akProject(AK_TOWNS['Bethel'][0], AK_TOWNS['Bethel'][1], MAPFIT);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.6, 1.0, rise) + 0.02 * lin(ff, 40, p.dur), fx: lerp(bx, 540, rise), fy: lerp(by, 920, rise)})} bg={TM.dusk} overlay={<>
        <Plate x={540} text="402 COMMUNITIES · FLY YEAR-ROUND · ALASKA DOT" displayLines={['402 COMMUNITIES · FLY YEAR-ROUND', 'ALASKA DOT']} y={1230} size={30} p={ease(f, p.b(3), 10) * win(f, p.b(3), p.b(4))} tone="dark" />
        <Plate x={540} text="82% OF ALASKA COMMUNITIES · OFF THE ROAD SYSTEM · ALASKA DOT" displayLines={['82% OF ALASKA COMMUNITIES', 'OFF THE ROAD SYSTEM · ALASKA DOT']} y={556} size={28} p={ease(f, p.b(4), 10)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={TM.slate} />
        {Array.from({length: 18}).map((_, i) => <path key={i} data-band="ok" d={`M ${-80 + ((i * 137 + f * 0.6) % 1300)} ${300 + (i * 97) % 1600} q 20 -10 40 0 q 20 10 40 0`} stroke={TM.glacier} strokeWidth={3} fill="none" opacity={0.35} />)}
        <AlaskaOutline x={MAPFIT.x} y={MAPFIT.y} w={MAPFIT.w} fill={TM.snow} stroke={INK} strokeWidth={4} shadow={10} shadowColor={TM.slate} />
        {dots.map(([dx, dy], i) => {
          const pop = ease(f, 6 + i * 0.8, 10);
          return <circle key={i} cx={dx} cy={dy} r={13 * pop * (1 + 0.5 * Math.max(0, 1 - Math.abs(pop - 0.8) * 4))} fill={TM.orange} stroke={INK} strokeWidth={2.5} opacity={0.6 + 0.4 * Math.sin(f / 7 + i)} />;
        })}
        <circle cx={bx} cy={by} r={14} fill={TM.orangeL} stroke={INK} strokeWidth={3} />
        <BushPlane f={f} x={bx - 120 + 520 * lin(f, 0, 70)} y={by - 40 - 220 * lin(f, 0, 70)} scale={0.6} mode="fly" body="#3F6E8C" tail="" />
        {/* the sample row of ten: 8 of 10 with no road, 2 of 10 joined */}
        <g opacity={sample} transform={`translate(0 ${30 * (1 - sample)})`}>
<HeldTravel f={f} x={110} y={1150} w={860} h={130} mode="sweep" seed={2}>
          <rect x={110} y={1150} width={860} height={130} rx={14} fill={TM.dusk} stroke={INK} strokeWidth={4} opacity={0.9} />
        </HeldTravel>
          <path d="M 870 1215 L 950 1215" stroke={TM.goldL} strokeWidth={10} />
          {Array.from({length: 10}).map((_, i) => {
            const x = 160 + i * 86, ringed = i < 8;
            return (
              <g key={i}>
                <circle cx={x} cy={1215} r={20} fill={TM.orange} stroke={INK} strokeWidth={3} />
                {ringed && <circle cx={x} cy={1215} r={30 + 4 * Math.sin(f / 6 + i)} fill="none" stroke={TM.orangeL} strokeWidth={4} />}
              </g>
            );
          })}
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3 SEVEN PLANES (courtroom)
const JET_X = [0, 1, 2, 3, 4, 5, 6];
const S3: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const roll = easeIO(f, p.b(45) - 30, 40);
  const brake = ease(f, p.b(6) - 6, 10);
  const look = ease(f, p.b(7), 30);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.04, fx: lerp(500, 600, lin(ff, 0, p.dur)), fy: 980})} overlay={<>
        <Plate x={380} text="NOVEMBER 4TH · HAGENS BERMAN · FOR 2 TRAVELERS" displayLines={['NOVEMBER 4TH · HAGENS BERMAN', 'FOR 2 TRAVELERS']} y={600} size={26} p={ease(f, 2, 10) * win(f, 0, p.b(45))} />
        <Plate x={340} text="7 AIRLINES NAMED" y={700} p={ease(f, p.b(45), 10) * win(f, p.b(45), p.b(7))} />
        <Plate x={330} text="FEDERAL COURT · SEATTLE" y={780} size={28} p={ease(f, p.b(7), 10)} tone="dark" />
      </>}>
      <SVG>
        <Court f={f} benchY={1060} />
<HeldTravel f={f} x={700} y={500} w={320} h={420} mode="sweep" seed={3}>
        <RaisedGavel f={f - p.b(7)} x={860} y={900} s={1.2} p={f >= p.b(7) ? 1 : 0} />
        </HeldTravel>
        {/* the plaintiffs' table with two small travelers and duffels */}
        <g transform="translate(200 1300) scale(1.3)">
          <rect x={-150} y={-90} width={300} height={24} fill="#5B4A3E" stroke={INK} strokeWidth={4} />
          <rect x={-130} y={-66} width={14} height={66} fill="#4A3A30" /><rect x={116} y={-66} width={14} height={66} fill="#4A3A30" />
          {[-60, 60].map((tx, i) => (
            <g key={tx} transform={`translate(${tx} ${-90 + 2 * Math.sin(f / 14 + i)})`}>
              <ContactShadow cx={0} cy={4} rx={30} ry={6} opacity={0.4} />
              <rect x={-20} y={-84} width={40} height={78} rx={16} fill={i ? '#7A5A3E' : '#4F5A6A'} stroke={INK} strokeWidth={4} />
              <path d="M -14 -80 Q -18 -40 -10 -10" stroke={i ? '#5A402A' : '#38404C'} strokeWidth={8} fill="none" opacity={0.7} />
              <path d={`M 18 -70 Q ${34 + 10 * (1 - ease(f, 2, 18))} -50 ${30} ${-30 + 40 * (1 - ease(f, 2, 18))}`} stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
              <circle cx={0} cy={-104} r={22} fill="#E2B98A" stroke={INK} strokeWidth={4} />
              <path d="M -12 -112 Q 0 -120 12 -112" stroke="#B08A60" strokeWidth={4} fill="none" />
              <circle cx={-7} cy={-104} r={2.5} fill={INK} /><circle cx={7} cy={-104} r={2.5} fill={INK} />
            </g>
          ))}
          <g transform={`translate(0 ${-46 * (1 - ease(f, 2, 18))})`}>
            {[-100, 90].map((dx) => <g key={dx}><ContactShadow cx={dx} cy={2} rx={34} ry={6} opacity={0.4} /><rect x={dx - 32} y={-36} width={64} height={36} rx={12} fill={TM.gold} stroke={INK} strokeWidth={3} /><path d={`M ${dx - 14} -36 q 14 -16 28 0`} stroke={INK} strokeWidth={4} fill="none" /></g>)}
          </g>
        </g>
        {recede(7, 360, 1080, 820, 1330, 0.36, 0.95).map((q, i) => (
          <g key={i} transform={`translate(${lerp(900, 0, clamp01(roll * 1.3 - i * 0.07))} 0) rotate(${-5 * Math.max(0, dingEnv(f, (i === 6 ? p.b(6) - 4 : p.b(45) + i * 3)))} ${q.x - 200 * q.s} ${q.y})`}>
            <Airliner f={f} x={q.x} y={q.y} scale={q.s} facing={-1} emotion={i === 6 ? 'wince' : 'calm'} look={look * -0.6} strain={i === 6 ? brake * 0.6 + Math.max(0, dingEnv(f, p.b(6) - 4)) * 0.6 : Math.max(0, dingEnv(f, p.b(45) + i * 3)) * 0.5} seed={i + 2} cues={[p.b(45), p.b(7)]} />
          </g>
        ))}
        {recede(7, 360, 1080, 820, 1330, 0.36, 0.95).map((q, i) => (
          <g key={`n${i}`} transform={`translate(${lerp(900, 0, clamp01(roll * 1.3 - i * 0.07))} 0)`}>
            <NamePlate text={i === 6 ? 'ALASKA AIR GROUP' : ['DELTA', 'UNITED', 'AMERICAN', 'HAWAIIAN', 'SOUTHWEST', 'JETBLUE'][i]} x={i % 2 ? q.x + 120 * q.s : q.x - 120 * q.s} y={q.y - 150 * q.s - (i % 2) * 20} up={i === 6 ? brake : ease(f, p.b(45) + i * 3, 8)} size={Math.round(14 + 12 * q.s)} />
          </g>
        ))}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4 1992 (office)
const S4: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const tear = easeIO(f, 0, 18);
  const stamp = dingEnv(f, p.b(9) + 4);
  const flip = ease(f, p.b(10), 8);
  const paper = lin(f, p.b(11), 90);
  const spill = easeIO(f, p.b(40), 24);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.12, 1.03, easeIO(ff, 0, 60)), fx: 560, fy: 1000})} bg="#2C3330" overlay={<>
        <Plate x={540} text="1992 · JUSTICE DEPT. SUED ATPCO AND 8 AIRLINES" y={560} size={30} p={ease(f, p.b(8) + 10, 10) * win(f, 0, p.b(9))} />
        <Plate x={540} text="ATPCO · AIRLINE OWNED FARE DATABASE" y={640} size={30} p={ease(f, p.b(9), 10) * win(f, p.b(9), p.b(10) - 8)} tone="gold" />
        <Plate x={540} text="1992 · 8 AIRLINES SUED · ALASKA AMONG THEM" y={720} size={30} p={ease(f, p.b(10) - 6, 8) * win(f, p.b(10) - 6, p.b(11))} />
        <Plate x={540} text="1992 · DETAILED DAILY REPORTS · PER THE DOJ CASE" y={500} size={28} p={ease(f, p.b(11), 10)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#4C524A" />
        {Array.from({length: 6}).map((_, i) => <rect key={i} data-band="ok" x={-80 + i * 220} y={-80} width={216} height={420} fill="#565C54" stroke={INK} strokeWidth={2} />)}
        <rect data-band="ok" x={780} y={420} width={260} height={300} fill={TM.slate} stroke={INK} strokeWidth={6} />
        <g data-band="ok" transform="translate(300 300)"><circle cx={0} cy={0} r={70} fill={TM.paper} stroke={INK} strokeWidth={6} /><path d={`M 0 0 L 0 -50 M 0 0 L ${40 * Math.cos(f / 20)} ${40 * Math.sin(f / 20)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" /></g>
        <rect data-band="ok" x={-80} y={1300} width={1240} height={700} fill="#6A6458" />
        {/* the green terminal */}
        <g transform="translate(250 900) scale(1.3)">
          <rect x={-120} y={-200} width={240} height={190} rx={14} fill="#B9B29A" stroke={INK} strokeWidth={5} />
          <rect x={-96} y={-178} width={192} height={140} rx={8} fill="#123A26" />
          {Array.from({length: 5}).map((_, i) => <rect key={i} x={-80} y={-164 + i * 24} width={(60 + 80 * h01(i, Math.floor(f / 8))) } height={8} fill="#54E08A" opacity={0.85} />)}
          <circle cx={0} cy={-110} r={130} fill="#54E08A" opacity={0.08} />
        </g>
        {/* the ATPCO filing cabinet with its stamp */}
        <g transform={`translate(560 1290) scale(${1.1 * (1 + Math.max(0, stamp) * 0.03)} ${1.1 * (1 - Math.max(0, stamp) * 0.03)})`}>
          <ContactShadow cx={0} cy={4} rx={130} ry={14} opacity={0.4} />
<HeldTravel f={f} x={-110} y={-420} w={220} h={420} mode="sweep" seed={4}>
          <rect x={-110} y={-420} width={220} height={420} fill="#8C9298" stroke={INK} strokeWidth={6} />
        </HeldTravel>
          {[0, 1, 2, 3].map((i) => <g key={i}><rect x={-96} y={-404 + i * 102} width={192} height={88} fill="#A3A9AE" stroke={INK} strokeWidth={4} /><rect x={-30} y={-370 + i * 102} width={60} height={14} rx={5} fill={TM.chromeD} stroke={INK} strokeWidth={2} /></g>)}
          <Lab text="ATPCO" x={0} y={-380} size={28} fill={TM.goldL} />
          {f > p.b(9) && f < p.b(10) - 8 && <g opacity={ease(f, p.b(9) + 4, 6)}><rect x={-80} y={-330} width={160} height={60} fill="none" stroke="#9C2F2F" strokeWidth={6} transform="rotate(-8)" /><text x={0} y={-290} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill="#9C2F2F" transform="rotate(-8)">DOCKET</text></g>}
        </g>
        {/* eight boxy older airliners shuffling in around it */}
        {Array.from({length: 8}).map((_, i) => {
          const side = i < 4 ? -1 : 1, k = i % 4;
          const x = 560 + side * (210 + (3 - k) * 70), y = 1150 + k * 60;
          const inP = ease(f, p.b(9) + i * 3, 18);
          return (
            <g key={i} transform={`translate(${lerp(side * 1400, 0, inP)} 0)`}>
              <Airliner f={f} x={x} y={y} scale={0.3 + k * 0.12} facing={side > 0 ? -1 : 1} emotion={i === 2 && f > p.b(40) ? 'wide' : 'calm'} seed={i + 9} cues={[p.b(10), p.b(40)]} />

            </g>
          );
        })}
        {(() => { const k = 2, x = 560 - (210 + (3 - k) * 70), y = 1150 + k * 60; return <g transform={`translate(${lerp(-1400, 0, ease(f, p.b(9) + 6, 18))} 0)`}><NamePlate text="ALASKA" x={x} y={y - 120} up={flip} size={22} /></g>; })()}
        {/* the dot-matrix printer and its long printout */}
        <g transform="translate(870 980) scale(1.25)">
<HeldTravel f={f} x={-100} y={-90} w={200} h={90} mode="shadow" seed={5}>
          <rect x={-100} y={-90} width={200} height={90} rx={10} fill="#C7C1A8" stroke={INK} strokeWidth={5} />
        </HeldTravel>
          <rect x={-80} y={-110} width={160} height={24} fill={TM.paper} stroke={INK} strokeWidth={3} />
          {Array.from({length: 7}).map((_, i) => i / 7 < paper ? <g key={i}><rect x={-70} y={-150 - i * 46} width={140} height={44} fill={i % 2 ? '#E9E3D3' : TM.paper} stroke={INK} strokeWidth={3} />{[-62, 62].map((hx) => [0, 1, 2].map((hk) => <circle key={`${hx}${hk}`} cx={hx} cy={-140 - i * 46 + hk * 13} r={3} fill={INK} opacity={0.6} />))}</g> : null)}
          {paper > 0.2 && <Lab text="DAILY REPORT" x={0} y={-45} size={18} fill={TM.paper} />}
          {spill > 0.01 && <g transform={`translate(0 ${-150 - 7 * 46}) rotate(${-30 * spill})`}>{Array.from({length: 3}).map((_, i) => <rect key={i} x={-70 - i * 20 * spill} y={-44 - i * 30 * spill} width={140} height={44} fill={i % 2 ? '#E9E3D3' : TM.paper} stroke={INK} strokeWidth={3} transform={`rotate(${-20 * i * spill})`} />)}</g>}
        </g>
        {/* the 1992 page tearing away at the open */}
        {tear < 1 && <g data-band="ok" transform={`translate(${-700 * tear} ${200 * tear}) rotate(${-30 * tear} 540 960)`}><rect data-band="ok" x={-20} y={-20} width={1120} height={1960} fill={TM.paper} stroke={INK} strokeWidth={6} /><text x={540} y={900} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={180} fill={INK}>1992</text></g>}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5 SNAIL SPEED (the decree, retired in 2011)
const S5: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const glideIn = easeIO(f, 0, 50);
  const set = f > p.b(14) ? (f - p.b(14)) * 0.9 : 0;
  const stop = ease(f, p.b(15) + 20, 20);
  const sx = lerp(-200, 380, glideIn) + Math.min(set, 160);
  const screws = lin(f, p.b(15), 30);
  const drop = easeIO(f, p.b(15) + 30, 16);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.06, fx: lerp(480, 600, lin(ff, 0, p.dur)), fy: 1040})} overlay={<>
        <Plate x={540} text="ONLY WHAT THE PUBLIC COULD SEE" displayLines={['ONLY WHAT THE PUBLIC COULD SEE', 'PER THE COMPLAINT']} y={600} p={ease(f, p.b(12), 10) * win(f, p.b(12), p.b(14))} tone="gold" />
        <Plate x={540} text="1994 · NO FASTER THAN THE TRAVEL AGENTS" displayLines={['1994 · NO FASTER THAN THE TRAVEL AGENTS', 'PER THE COMPLAINT']} y={720} size={30} p={ease(f, p.b(14), 10) * win(f, p.b(14), p.b(15))} tone="gold" />
        <Plate x={540} text="LAST DECREE EXPIRED 2011 · PER THE COMPLAINT" y={840} size={30} p={ease(f, p.b(15), 10)} tone="dark" />
      </>}>
      <SVG>
        <StripWorld f={f} seed={6} plane={false} />
        <BushPlane f={f} x={900} y={1250} scale={1.0} facing={-1} mode="ground" body="#3F6E8C" tail="" />
        {/* the terminal shack and its decree post */}
        <g transform="translate(640 1270)">
          <ContactShadow cx={0} cy={4} rx={160} ry={14} opacity={0.35} />
<HeldTravel f={f} x={-140} y={-220} w={280} h={220} mode="sweep" seed={6}>
          <rect x={-140} y={-220} width={280} height={220} fill="#6E4A55" stroke={INK} strokeWidth={5} />
        </HeldTravel>
          <path d="M -160 -220 L 0 -300 L 160 -220 Z" fill="#EEE8F4" stroke={INK} strokeWidth={5} />
          <rect x={-40} y={-120} width={80} height={120} fill="#4A3A40" stroke={INK} strokeWidth={4} />
          <rect x={186} y={-200} width={14} height={200} fill={TM.chromeD} stroke={INK} strokeWidth={3} />
          <g transform={`translate(${193 + 60 * drop} ${-200 + drop * 218}) rotate(${drop * 88})`}>
            <rect x={-90} y={-60} width={180} height={70} rx={6} fill={TM.gold} stroke={INK} strokeWidth={4} />
            <text x={0} y={-16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>DECREE</text>
            {[-74, 74].map((sxx) => <circle key={sxx} cx={sxx + (screws * 10 * Math.sign(sxx))} cy={-26} r={6} fill={TM.chromeD} stroke={INK} strokeWidth={2} />)}
          </g>
        </g>
        <Snail f={f} x={sx} y={1300} s={1.1} glide={sx} trail={Math.max(0, sx + 200)} trailColor={TM.goldL} tangle={f > p.b(14) ? 1 : 0} emotion={stop > 0.5 ? 'puff' : 'steady'} cues={[p.b(12), p.b(14)]}>
          {f > p.b(12) && f < p.b(15) + 30 && <FareTag f={f} x={0} y={-40} s={0.4} win={ease(f, p.b(13), 10)} winFall={0} />}
        </Snail>
        {/* ETA flag on the shell */}
        <g transform={`translate(${sx - 80} 1120) rotate(${-stop * 70})`} opacity={ease(f, p.b(14), 10)}>
          <path d="M 0 0 L 0 -90" stroke={INK} strokeWidth={4} />
          <Lab text="ETA ?" x={45} y={-70} size={20} fill={TM.goldL} />
        </g>
        {/* after 2011 the tag blows away toward the hangar, its gold window falling */}
        {f > p.b(15) + 30 && <FareTag f={f} x={sx + 300 * lin(f, p.b(15) + 30, 50)} y={1180 - 500 * lin(f, p.b(15) + 30, 50)} s={0.4} win={1} winFall={lin(f, p.b(15) + 30, 30)} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6 THE SIMULATION (projector)
const S6: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const on = ease(f, 4, 10);
  const blind = ease(f, p.b(17), 14);
  // a dollar at a time: 350 -> 348 by beat 18, then a fast-forward time-lapse to 100 at beat 19
  const v = f < p.b(18) ? 350 : f < p.b(41) ? 350 - Math.min(2, Math.floor((f - p.b(18) + 6) / 9)) : f < p.b(19) ? lerp(348, 101, lin(f, p.b(41), p.b(19) - p.b(41))) : 100;
  const ff = f > p.b(41) && f < p.b(19);
  const slump = ease(f, p.b(19), 12);
  return (
    <Frame p={p} cam={(fr) => ({z: 1.03 + 0.04 * lin(fr, 0, p.dur), fx: 540, fy: 920})} overlay={<>
        <Plate x={540} text="2017 ATPCO SLIDE · A SIMULATION · PER THE COMPLAINT" displayLines={['2017 ATPCO SLIDE · A SIMULATION', 'PER THE COMPLAINT']} y={560} size={28} p={ease(f, p.b(16), 10) * win(f, p.b(16), p.b(18))} tone="violet" />
        <Plate x={540} text="$350 · A DOLLAR AT A TIME · DOWN TO ABOUT $100" displayLines={['$350 · A DOLLAR AT A TIME', 'DOWN TO ABOUT $100 · SIMULATION']} y={680} size={28} p={ease(f, p.b(18), 10)} />
      </>}>
      <SVG>
        <Hangar f={f} seed={3} floor="beam" />
        {/* the bedsheet screen */}
        <g transform={`translate(540 ${880})`}>
<HeldTravel f={f} x={-360} y={-300} w={720} h={500} mode="shadow" seed={7}>
          <path d={`M -360 -300 Q 0 ${-310 + 6 * Math.sin(f / 9)} 360 -300 L 360 200 Q 0 ${210 + 8 * Math.sin(f / 7)} -360 200 Z`} fill="#F4F1E8" stroke={INK} strokeWidth={5} />
        </HeldTravel>
          <g opacity={on}>
            <rect x={-330} y={-280} width={660} height={460} fill="#FFFDF4" opacity={0.6} />
            <rect x={-10} y={-200} width={20} height={300} fill={TM.chromeD} stroke={INK} strokeWidth={3} />
            {[-1, 1].map((sd) => (
              <g key={sd} transform={`translate(${sd * 170} ${-20 + slump * 40}) rotate(${sd * slump * 12})`}>
                <g transform="scale(1.6)">
                <path d={`M ${-sd * 90} 0 L ${sd * 90} -10 L ${-sd * 60} 40 Z`} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
                <path d={`M ${-sd * 10} -4 L ${-sd * 30} 30`} stroke={INK} strokeWidth={3} />
                <circle cx={sd * 50} cy={-4} r={7} fill={INK} />
                {blind > 0.01 && <rect x={sd * 50 - 22} y={-14} width={44 * blind} height={16} rx={4} fill="#3A3A3A" stroke={INK} strokeWidth={2} />}
                {f > p.b(18) && <path d={`M ${-sd * 20} ${-30 + ((f * 2) % 30)} q 6 10 0 14 q -6 -4 0 -14 Z`} fill={TM.glacier} stroke={INK} strokeWidth={2} />}
                </g>
              </g>
            ))}
          </g>
        </g>
<HeldTravel f={f} x={375} y={1070} w={330} h={220} mode="sweep" seed={8}>
        <FareTicker f={f} x={540} y={1150} s={1.1} value={v} flip={ff ? 1 : 0} sweat={f > p.b(18) ? lin(f, p.b(18), 30) : 0} />
        </HeldTravel>
        {ff && <path d="M 700 1180 l 30 20 l -30 20 Z M 735 1180 l 30 20 l -30 20 Z" fill={TM.orange} stroke={INK} strokeWidth={3} opacity={0.6 + 0.4 * Math.sin(f)} />}
        {/* the projector on its crate */}
        <g transform="translate(860 1620)">
          <rect x={-70} y={-60} width={140} height={60} rx={8} fill="#5A5A60" stroke={INK} strokeWidth={4} />
          <circle cx={-70} cy={-30} r={24} fill="#CFE6F2" stroke={INK} strokeWidth={4} />
          <path d={`M -90 -30 L -560 -800 L -560 -400 Z`} fill="#FFFDE6" opacity={0.06 * on} />
          {[0, 1].map((i) => <circle key={i} cx={-30 + i * 60} cy={-80} r={26} fill="none" stroke={INK} strokeWidth={4} transform={`rotate(${f * 6} ${-30 + i * 60} -80)`} strokeDasharray="10 8" />)}
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7 DINGER (PriceEye)
const S7: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const wind = Math.sin(lin(f, 0, p.b(42)) * Math.PI * 3);
  const tap = ease(f, p.b(42), 10);
  const dd = dingEnv(f, p.b(21));
  const snap = easeIO(f, p.b(21), 10) * (1 - easeIO(f, p.b(21) + 60, 30));
  return (
    <Frame p={p} cam={(ff) => ({z: 1.04 + 0.26 * snap, fx: lerp(540, 520, snap), fy: lerp(1000, 920, snap)})} overlay={<>
        <Plate x={540} text={'PRICEEYE · "REAL-TIME AI-POWERED ANALYTICS"'} displayLines={['PRICEEYE · "REAL-TIME AI-POWERED ANALYTICS"', '3VICTORS · PER THE COMPLAINT']} y={1240} size={28} p={ease(f, p.b(20), 10) * win(f, p.b(20), p.b(21))} />
        <Plate x={540} text={'"HOUR BY HOUR, NOT DAY BY DAY"'} displayLines={['"HOUR BY HOUR, NOT DAY BY DAY"', '3VICTORS']} y={1110} size={32} p={ease(f, p.b(21), 10)} tone="dark" />
      </>}>
      <SVG>
        <Hangar f={f} seed={4} floor="bench" />
        <rect data-band="ok" x={160} y={1180} width={760} height={40} fill="#7A5C3E" stroke={INK} strokeWidth={5} />
        <rect data-band="ok" x={200} y={1220} width={30} height={200} fill="#5A4430" /><rect data-band="ok" x={850} y={1220} width={30} height={200} fill="#5A4430" />
        {/* the 3VICTORS · PRICEEYE post with its sealed envelope; the fare tag caught on a nail behind */}
        <g transform="translate(820 1180)">
          <rect x={-10} y={-420} width={20} height={420} fill="#6B5236" stroke={INK} strokeWidth={4} />
          <Lab text="3VICTORS · PRICEEYE" x={-90} y={-200} size={22} fill={TM.plate} op={1} />
          <g transform={`rotate(${4 * Math.sin(f / 9)} 0 -330)`}>
            <rect x={-60} y={-340} width={120} height={80} fill={TM.paper} stroke={INK} strokeWidth={4} />
            <path d="M -60 -340 L 0 -296 L 60 -340" stroke={INK} strokeWidth={3} fill="none" />
            <circle cx={0} cy={-300} r={10} fill={TM.violet} stroke={INK} strokeWidth={2} />
            <text x={0} y={-266} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>JULY 2024</text>
          </g>
        </g>
        <FareTag f={f} x={980} y={760} s={0.42} />
        {/* the wall calendar flapping HOUR HOUR HOUR */}
        <g transform="translate(860 640)">
          <rect x={-80} y={-80} width={160} height={150} fill={TM.paper} stroke={INK} strokeWidth={4} />
          <Lab text={f > p.b(21) ? 'HOUR' : 'DAY'} x={0} y={0} size={30} fill={TM.paper} />
          {f > p.b(21) && f < p.b(21) + 50 && <path d={`M -80 -80 Q 0 ${-110 - 30 * Math.abs(Math.sin((f - p.b(21)) / 2))} 80 -80`} fill={TM.paper} stroke={INK} strokeWidth={3} />}
        </g>
        <Dinger f={f} x={lerp(330, 470, tap)} y={1180 - 30 * tap} s={1.3} hop={36 * Math.max(0, Math.sin((f - p.b(21)) / 4)) * (f > p.b(21) && f < p.b(21) + 40 ? 1 : 0)} emotion={f > p.b(21) && f < p.b(21) + 45 ? 'shrug' : f > p.b(21) ? 'proud' : 'eager'} twist={wind} ding={dd} cues={[p.b(20), p.b(42), p.b(21)]} look={tap > 0.5 ? 1 : 0} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S8 THE BOWL (Iris)
const S8: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const pull = easeIO(f, 6, 45);
  const level = lerp(0.2, 0.75, lin(f, 0, p.dur));
  const peep = ease(f, p.b(23), 16);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(2.6, 1.02, pull), fx: 540, fy: lerp(760, 960, pull)})} overlay={<>
        <Plate x={540} text="IRIS · POOLED SHOPPING DATA · ALLEGED" y={560} size={30} p={ease(f, p.b(22) + 30, 10) * win(f, 0, p.b(23))} tone="violet" />
        <Plate x={450} text={'"THE MORE YOU CONTRIBUTE, THE MORE YOU RECEIVE" · 3VICTORS · PER THE COMPLAINT'} displayLines={['"THE MORE YOU CONTRIBUTE,', 'THE MORE YOU RECEIVE"', '3VICTORS · PER THE COMPLAINT · ALLEGED']} y={660} size={26} p={ease(f, p.b(23), 10)} />
      </>}>
      <SVG>
        <Hangar f={f} seed={5} floor="puddle" />
<HeldTravel f={f} x={240} y={930} w={600} h={330} mode="sweep" seed={9}>
        <IrisBowl f={f} x={540} y={1260} s={1.3} level={level} />
        </HeldTravel>
        <Lab text="IRIS" x={540} y={1180} size={34} fill={TM.violet} ink="#FFFFFF" />
        {/* unplated airliners pour pitchers in from both edges */}
        {[-1, 1].map((sd) => [0, 1].map((k) => (
          <g key={`${sd}${k}`}>
            <Airliner f={f} x={540 + sd * (430 + k * 60)} y={900 + k * 180} scale={0.55} facing={sd > 0 ? -1 : 1} seed={sd * 3 + k} cues={[p.b(22), p.b(23)]} />
            <g transform={`translate(${540 + sd * (300 + k * 30)} ${800 + k * 170}) rotate(${sd * -40 + 8 * Math.sin(f / 10 + k)})`}>
              <path d="M -30 -40 L 30 -40 L 24 40 L -24 40 Z" fill="#CFE6F2" stroke={INK} strokeWidth={4} />
              <path d="M 30 -30 q 22 10 0 40" stroke={INK} strokeWidth={4} fill="none" />
            </g>
            <path d={`M ${540 + sd * (270 + k * 60)} ${790 + k * 140} Q ${540 + sd * 160} ${880 + k * 80} ${540 + sd * 60} 1000`} stroke={TM.violetL} strokeWidth={10} fill="none" strokeDasharray="22 10" strokeDashoffset={-f * 4} />
          </g>
        )))}
        {/* the first drop, tight at the open */}
        <circle cx={540} cy={lerp(700, 1000, lin(f, 0, 14))} r={18} fill={TM.violetL} stroke={INK} strokeWidth={3} opacity={1 - lin(f, 14, 6)} />
        {/* the fare tag on the far wall facing the bowl, its peephole opening toward it */}
<HeldTravel f={f} x={860} y={640} w={150} h={200} mode="shadow" seed={10}>
        <FareTag f={f} x={930} y={700} s={0.85} peep={peep} />
        </HeldTravel>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S9 THE RIBBON (signature)
const S9: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const bow = Math.sin(clamp01(lin(f, p.b(24), 40)) * Math.PI) * 0.8;
  const unroll = easeIO(f, p.b(24), 40);
  const snapT = ease(f, p.b(25), 8);
  const len = lerp(0, 760, unroll) * (1 - 0.82 * snapT);
  const dd = dingEnv(f, p.b(25));
  const chalk = lin(f, p.b(26), 30);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.05, fx: lerp(520, 580, lin(ff, 0, p.dur)), fy: 1000})} overlay={<>
        <Plate x={540} text="SCRAPED DATA · DAYS · PER THE COMPLAINT" y={560} size={30} p={ease(f, p.b(24), 10) * win(f, p.b(24), p.b(25))} />
        <Plate x={540} text="SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES" displayLines={['SEEN IN HOURS · HARDLY WORTH MAKING', 'THE COMPLAINT ALLEGES']} y={640} size={28} p={ease(f, p.b(25), 10) * win(f, p.b(25), p.b(26))} tone="dark" />
        <Plate x={540} text="FEWER PRICE WARS · PER RESEARCH THE COMPLAINT CITES" displayLines={['FEWER PRICE WARS · RESEARCH PREDICTS', 'PER RESEARCH THE COMPLAINT CITES']} y={760} size={28} p={ease(f, p.b(26), 10)} />
      </>}>
      <SVG>
        <Hangar f={f} seed={6} />
        {/* the chalkboard on the wall */}
        <g transform="translate(560 900) scale(0.9)">
<HeldTravel f={f} x={-200} y={-120} w={400} h={230} mode="sweep" seed={11}>
          <rect x={-200} y={-120} width={400} height={230} fill="#2F3B35" stroke="#6B5236" strokeWidth={14} />
        </HeldTravel>
          {chalk > 0 && <g stroke="#F1EEE6" strokeWidth={4} fill="none" opacity={0.9}>
            <path d={`M -170 30 l 120 -20 l -90 60 Z`} strokeWidth={6} strokeDasharray={400} strokeDashoffset={400 * (1 - chalk)} />
            <path d={`M 170 30 l -120 -20 l 90 60 Z`} strokeWidth={6} strokeDasharray={400} strokeDashoffset={400 * (1 - clamp01(chalk * 1.4 - 0.4))} />
            {chalk > 0.7 && <path d="M -30 -50 L 30 30 M 30 -50 L -30 30" strokeWidth={8} />}
          </g>}
          {chalk > 0 && chalk < 1 && <rect x={-150 + 300 * chalk} y={10} width={30} height={8} fill="#FFFFFF" transform={`rotate(-20 ${-150 + 300 * chalk} 10)`} />}
        </g>
        {/* the bowing airliner and its ribbon */}
        <g transform={`rotate(${-bow * 8} 760 1240)`}>
          <Airliner f={f} x={760} y={1180} scale={0.95} facing={-1} emotion={snapT > 0.3 ? 'glum' : 'hopeful'} seed={21} cues={[p.b(24), p.b(25)]} />
        </g>
        <path d={`M 1000 1230 Q ${1000 - len * 0.5} ${1280 + 20 * Math.sin(f / 9)} ${1000 - len} 1290`} stroke={INK} strokeWidth={62} fill="none" strokeLinecap="round" />
        <path d={`M 1000 1230 Q ${1000 - len * 0.5} ${1280 + 20 * Math.sin(f / 9)} ${1000 - len} 1290`} stroke={TM.gold} strokeWidth={52} fill="none" strokeLinecap="round" />
        {len > 100 && <text x={1000 - len * 0.4} y={1290} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>{snapT > 0.5 ? 'HOURS' : 'DAYS · DAYS · DAYS'}</text>}
        {snapT > 0.2 && <circle cx={1000 - len - 34} cy={1290} r={30 * snapT} fill="none" stroke={TM.gold} strokeWidth={12} />}
        <Dinger f={f} x={200} y={1290} s={1.0} emotion={f > p.b(25) ? 'proud' : 'calm'} ding={dd} cues={[p.b(24), p.b(25), p.b(26)]} look={1} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S10 THE DAYLIGHT BOARD
const S10: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const pull = easeIO(f, 4, 40);
  const clatter = f > p.b(43) && f < p.b(43) + 30;
  const swing = ease(f, p.b(43), 12);
  const polish = f > p.b(28) ? Math.sin((f - p.b(28)) / 3) : 0;
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(3.2, 1.0, pull) + 0.03 * lin(ff, 40, p.dur), fx: lerp(330, 540, pull), fy: lerp(1150, 960, pull)})} overlay={<>
        <Plate x={540} text="PUBLIC FARES · WATCHED FOR DECADES" y={600} size={32} p={ease(f, p.b(27) + 20, 10)} tone="gold" />
      </>}>
      <SVG>
        <StripWorld f={f} seed={9} plane={false} village={false} />
        {/* the public fare board */}
        <g transform="translate(540 980)">
<HeldTravel f={f} x={-380} y={-360} w={760} h={420} mode="sweep" seed={12}>
          <rect x={-380} y={-360} width={760} height={420} rx={10} fill={TM.gold} stroke={INK} strokeWidth={7} />
        </HeldTravel>
          <rect x={-350} y={-330} width={700} height={360} fill="#2A2A2A" stroke={INK} strokeWidth={4} />
          {Array.from({length: 5}).map((_, r) => Array.from({length: 4}).map((__, c) => {
            const flip = clatter && (r + c + Math.floor(f / 3)) % 3 === 0;
            const code = ['ANC', 'BET', 'FAI', 'OME', 'JNU', 'OTZ', 'SEA', 'KTN', 'DLG', 'ADQ', 'SIT', 'CDV', 'BRW', 'AKN', 'ENA', 'HOM', 'PSG', 'WRG', 'YAK', 'KSM'][(r * 4 + c + (clatter && Math.sin(f * 0.8 + r + c) > 0 ? 10 : 0)) % 20];
            return <g key={`${r}${c}`}><rect x={-330 + c * 170} y={-310 + r * 66} width={150} height={52} fill={flip ? TM.goldL : '#3A3A3A'} stroke={TM.goldD} strokeWidth={2} /><text x={-318 + c * 170} y={-274 + r * 66} fontFamily={MONO} fontWeight={800} fontSize={24} fill={flip ? INK : TM.goldL}>{code}</text><rect x={-262 + c * 170} y={-296 + r * 66} width={70} height={22} fill={flip ? TM.goldD : TM.gold} opacity={0.8} /></g>;
          }))}
          <rect x={-20} y={60} width={40} height={200} fill={TM.chromeD} stroke={INK} strokeWidth={4} />
        </g>
        {/* the crowd of airliners with binoculars */}
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 120 + i * 210, y = 1250 + (i % 2) * 60;
          return (
            <g key={i}>
              <Airliner f={f} x={x} y={y} scale={0.5} facing={i < 2 ? 1 : -1} seed={i + 30} cues={[p.b(43)]} />
              <g transform={`translate(${x + (i < 2 ? 125 : -125)} ${y - 62}) rotate(${i === 1 ? (f > p.b(28) ? 40 + 10 * polish : 0) : -10 * swing})`}>
                <rect x={-24} y={-12} width={22} height={24} rx={6} fill={INK} /><rect x={2} y={-12} width={22} height={24} rx={6} fill={INK} />
                <circle cx={-13} cy={-12} r={6} fill={TM.goldL} /><circle cx={13} cy={-12} r={6} fill={TM.goldL} />
              </g>
            </g>
          );
        })}
        {/* the fare tag pinned beside the board, half gold half violet; the Snail's dusty shell behind */}
        <FareTag f={f} x={980} y={760} s={0.45} half={1} />
        {pull < 0.98 && <g transform="translate(330 1150)" opacity={1 - pull}><circle cx={0} cy={0} r={52} fill={TM.chrome} stroke={INK} strokeWidth={6} /><circle cx={0} cy={0} r={42} fill={TM.dusk} /><Lab text="ANC" x={0} y={0} size={16} fill={TM.goldL} /><path d="M -30 -26 Q -10 -40 14 -34" stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.7} /></g>}
        <g transform="translate(250 1080) scale(0.5)" opacity={0.85}><Snail f={0} x={0} y={0} glide={0} bag={false} headset={false} asleep cues={[p.b(27)]} /></g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S11 THE ENVELOPE (July 2024)
const S11: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const open = ease(f, p.b(29), 12);
  const slide = easeIO(f, p.b(29) + 6, 20);
  const unroll = easeIO(f, p.b(30), 24);
  const card = ease(f, p.b(31), 10);
  const plate = ease(f, p.b(32), 12);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.08, fx: lerp(420, 660, easeIO(ff, p.b(30) - 10, 40)), fy: 1000})} overlay={<>
        <Plate x={540} text="JULY 2024 · ALASKA SIGNS PRICEEYE DEAL" y={560} size={30} p={ease(f, p.b(29), 10) * win(f, p.b(29), p.b(31))} />
        <Plate x={540} text="BEFORE IRIS EXISTED · PER THE COMPLAINT" y={640} size={30} p={ease(f, p.b(30), 10) * win(f, p.b(30), p.b(32))} tone="violet" />
        <Plate x={540} text={'"A PERFECT FIT" · ALASKA AIRLINES, 2024'} y={720} size={30} p={ease(f, p.b(31), 10) * win(f, p.b(31), p.b(32))} />
        <Plate x={540} text="ALASKA · NO PUBLIC COMMENT · PER PRESS REPORTS" y={800} size={30} p={ease(f, p.b(32), 10)} tone="dark" />
      </>}>
      <SVG>
        <Hangar f={f} seed={7} floor="none" />
        <Airliner f={f} x={330} y={1300} scale={0.95} facing={1} emotion="calm" seed={40} cues={[p.b(29), p.b(32)]} />
        <NamePlate text="ALASKA" x={500} y={1310} size={26} />
        {/* the post with the envelope tearing open and the contract sliding into the wing */}
        <g transform="translate(560 1180)">
          <rect x={-10} y={-420} width={20} height={420} fill="#6B5236" stroke={INK} strokeWidth={4} />
          <Lab text="3VICTORS · PRICEEYE" x={0} y={-150} size={22} fill={TM.plate} />
          <g transform="translate(0 -330)">
            <rect x={-60} y={-10} width={120} height={80} fill={TM.paper} stroke={INK} strokeWidth={4} />
            <path d={`M -60 -10 L 0 ${-10 + 44 * (1 - 2 * open)} L 60 -10`} stroke={INK} strokeWidth={3} fill={TM.paper} />
          </g>
          <g transform={`translate(${-220 * slide} ${-300 + 200 * slide}) rotate(${-10 * slide})`} opacity={open}>
<HeldTravel f={f} x={-80} y={-50} w={160} h={110} mode="shadow" seed={13}>
            <rect x={-80} y={-50} width={160} height={110} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        </HeldTravel>
            <path d="M -60 -20 L 60 -20 M -60 0 L 40 0 M -60 20 L 50 20" stroke={TM.snowS} strokeWidth={5} />
            <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>JULY 2024</text>
            {card > 0.01 && <path d="M -60 -20 q 30 -30 60 0" stroke={TM.gold} strokeWidth={6} fill="none" opacity={card} />}
          </g>
        </g>
        {/* the empty Iris blueprint, dated */}
        <g transform="translate(870 1080)" opacity={unroll}>
<HeldTravel f={f} x={-170} y={-150} w={340} h={300} mode="sweep" seed={14}>
          <rect x={-170 * unroll} y={-150} width={340 * unroll} height={300} fill="#2E4E7A" stroke={INK} strokeWidth={4} />
        </HeldTravel>
          {unroll > 0.6 && <g transform="translate(0 110) scale(0.5)"><IrisBowl f={f} x={0} y={0} dashed /></g>}
          {unroll > 0.8 && <Lab text="IRIS NOT BUILT YET" x={0} y={-124} size={16} fill={TM.plate} />}
          {unroll > 0.8 && <Lab text="PER THE COMPLAINT" x={0} y={-96} size={14} fill={TM.plate} />}
          {unroll > 0.8 && <Lab text="JULY 2024" x={0} y={130} size={18} fill={TM.plate} />}
        </g>
        {/* the empty speech plate on its string */}
        <g transform={`translate(250 ${960}) rotate(${10 * Math.sin(f / 16)})`} opacity={plate}>
          <path d="M 0 -80 L 0 0" stroke={INK} strokeWidth={3} />
<HeldTravel f={f} x={-90} y={0} w={180} h={116} mode="shadow" seed={15}>
          <path d="M -90 0 L 90 0 L 90 90 L 10 90 L -10 116 L -14 90 L -90 90 Z" fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        </HeldTravel>
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S12 NOT PROVEN (the gavel stays raised)
const S12: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const land = dingEnv(f, p.b(33) + 4);
  const back = easeIO(f, p.b(44), 16);
  const moth = easeIO(f, p.b(34) - 40, 34);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.1, easeIO(ff, 0, p.dur)), fx: 540, fy: lerp(1000, 880, easeIO(ff, 0, p.dur))})} overlay={<>
        <Plate x={340} text={'"BASICALLY ELIMINATING INDEPENDENT COMPETITION" · PLAINTIFFS\' LAWYER'} displayLines={['"BASICALLY ELIMINATING', 'INDEPENDENT COMPETITION"', "PLAINTIFFS' LAWYER"]} y={620} size={26} p={ease(f, p.b(33), 10) * win(f, p.b(33), p.b(34))} />
        <Plate x={540} text="ALLEGATIONS · NOT PROVEN" y={1240} size={36} p={ease(f, p.b(34), 10)} tone="dark" />
      </>}>
      <SVG>
        <Court f={f} benchY={1060} seed={1} />
<HeldTravel f={f} x={700} y={500} w={300} h={380} mode="sweep" seed={17}>
        <RaisedGavel f={f + 200} x={840} y={860} s={0.95} moth={moth} turn={moth} />
        </HeldTravel>
        {/* the easel with the lawyer's quote card */}
        <g transform={`translate(230 1290) rotate(${Math.max(0, land) * 4})`}>
          <path d="M -60 0 L 0 -320 L 60 0 M 0 -320 L 0 0" stroke="#6B5236" strokeWidth={10} />
          <g transform={`translate(0 ${-200 - 60 * (1 - ease(f, p.b(33), 8))})`}>
<HeldTravel f={f} x={-110} y={-70} w={220} h={140} mode="shadow" seed={16}>
            <rect x={-110} y={-70} width={220} height={140} fill={TM.plate} stroke={INK} strokeWidth={4} />
        </HeldTravel>
            <text x={-60} y={-10} fontFamily="Fraunces" fontWeight={900} fontSize={80} fill={INK}>"</text>
            <path d="M -40 20 L 80 20 M -40 40 L 60 40" stroke={TM.snowS} strokeWidth={6} />
          </g>
        </g>
        {recede(5, 480, 1110, 840, 1320, 0.4, 0.85).map((q, i) => (
          <Airliner key={i} f={f} x={q.x + 40 * back * q.s} y={q.y} scale={q.s} facing={-1} emotion={back > 0.5 ? 'wide' : 'calm'} look={-back} seed={i + 50} cues={[p.b(33), p.b(44)]} />
        ))}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S13 THE COURT DOLLY (private prices)
const S13: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const roll = interpolate(f, [0, 40, 50, 58], [0, 1.06, 0.98, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const stopJ = dingEnv(f, 40);
  const card = easeIO(f, p.b(36) - 4, 22);
  const filing = easeIO(f, p.b(37) - 4, 24);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.15, 1.04, easeIO(ff, 0, 40)), fx: 540, fy: lerp(820, 980, easeIO(ff, 0, 40))})} overlay={<>
        <Plate x={330} text="THE SUIT TARGETS PRIVATE PRICES" displayLines={['THE SUIT TARGETS', 'PRIVATE PRICES · ALLEGED']} y={600} size={26} p={ease(f, p.b(35), 10) * win(f, p.b(35), p.b(37))} tone="violet" />
        <Plate x={290} text="SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES" displayLines={['SEEN IN HOURS', 'HARDLY WORTH MAKING', 'THE COMPLAINT ALLEGES']} y={760} size={26} p={ease(f, p.b(36), 10) * win(f, p.b(36), p.b(37))} />
        <Plate x={290} text="SEEKS TRIPLE DAMAGES · A COURT ORDER" displayLines={['SEEKS TRIPLE DAMAGES', 'A COURT ORDER']} y={900} size={28} p={ease(f, p.b(37), 10)} tone="dark" />
      </>}>
      <SVG>
        <Court f={f} benchY={1060} seed={2} />
        <RaisedGavel f={f + 400} x={940} y={760} s={0.6} />
        {/* the filing sliding onto the bench */}
        <g opacity={filing > 0.01 ? 1 : 0} transform={`translate(${lerp(-200, 330, filing)} ${1240 - 260 * Math.sin(filing * Math.PI)}) rotate(${(1 - filing) * -160})`}>
          <g transform={`scale(${1 + 1.8 * (1 - filing)})`}>
          <rect x={-80} y={-40} width={160} height={80} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
          <path d="M -60 -16 L 60 -16 M -60 4 L 40 4" stroke={TM.snowS} strokeWidth={5} />
          </g>
          <Lab text="FILING · SEEKS" x={0} y={24} size={16} fill="#FFFFFF" />
        </g>
        {/* papers burst off the bench as the filing lands */}
        {f > p.b(37) - 2 && f < p.b(37) + 60 && Array.from({length: 7}).map((_, i) => {
          const k = lin(f, p.b(37) - 2, 46), a = -2.4 + i * 0.55;
          return <rect key={i} x={330 + Math.cos(a) * 420 * k - 30} y={1150 + Math.sin(a) * 380 * k + 300 * k * k - 20} width={90} height={60} fill="#FFFFFF" stroke={INK} strokeWidth={3} opacity={1 - k * 0.8} transform={`rotate(${i * 50 + k * 300} ${330 + Math.cos(a) * 420 * k} ${1150 + Math.sin(a) * 380 * k + 300 * k * k})`} />;
        })}
        {/* the exhibit cart with the ATPCO cabinet and its two slots */}
        <g transform={`translate(${lerp(-300, 690, roll)} 1300) rotate(${Math.max(0, stopJ) * 2}) scale(${1 + 0.04 * Math.max(0, dingEnv(f, p.b(36) + 14))} ${1 - 0.04 * Math.max(0, dingEnv(f, p.b(36) + 14))})`}>
          <ContactShadow cx={0} cy={6} rx={200} ry={16} opacity={0.4} />
          <rect x={-200} y={-40} width={400} height={30} fill="#5A5A60" stroke={INK} strokeWidth={4} />
          {[-160, 160].map((wx) => <circle key={wx} cx={wx} cy={-6} r={18} fill={INK} transform={`rotate(${f * 8} ${wx} -6)`} />)}
          <rect x={-160} y={-560} width={320} height={520} fill="#8C9298" stroke={INK} strokeWidth={6} />
          <Lab text="ATPCO" x={0} y={-500} size={26} fill={TM.goldL} />
          <rect x={-130} y={-430} width={110} height={40} rx={4} fill="#11181C" stroke={TM.gold} strokeWidth={6} />
          <Lab text="PUBLIC" x={-75} y={-350} size={26} fill={TM.goldL} />
          <rect x={20} y={-430} width={110} height={40} rx={4} fill="#11181C" stroke={TM.violetL} strokeWidth={6} strokeDasharray="10 6" />
          <Lab text="PRIVATE" x={75} y={-350} size={26} fill={TM.violet} ink="#FFFFFF" />
          {card < 1 && card > 0 && <g transform={`translate(${75 + 260 * (1 - card)} ${-410 - 900 * (1 - card)}) rotate(${(1 - card) * 260}) scale(${1 + 1.2 * (1 - card)})`}><rect x={-90} y={-60} width={180} height={120} rx={8} fill={TM.violet} stroke={INK} strokeWidth={5} /><circle cx={0} cy={0} r={28} fill="none" stroke={TM.violetL} strokeWidth={6} /><path d="M 0 0 L 0 -20 M 0 0 L 14 8" stroke={TM.violetL} strokeWidth={5} /></g>}
          {card >= 1 && <circle cx={75} cy={-470} r={16 + 4 * Math.sin(f / 5)} fill="none" stroke={TM.violetD} strokeWidth={4} />}
          <HeldTravel f={f} x={-160} y={-560} w={320} h={520} mode="sweep" seed={18}>
            {[0, 1, 2].map((i) => <rect key={i} x={-130 + (i === 1 ? 26 * Math.max(0, Math.sin(f / 14)) : 0)} y={-280 + i * 80} width={260} height={64} fill="#A3A9AE" stroke={INK} strokeWidth={4} />)}
          </HeldTravel>
          <rect x={-130} y={-446} width={110} height={16} fill={TM.goldD} transform={`rotate(${-20 * Math.abs(Math.sin(f / 9))} -130 -446)`} />
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S14 BACK ON THE DOOR (button)
const S14: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const dd = dingEnv(f, p.b(39) + 4);
  const jolt = dd > 0 ? dd * 6 : 0;
  return (
    <Frame p={p} cam={(ff) => ({z: 1.08 + 0.03 * lin(ff, 0, p.dur), fx: 560, fy: 1060})} overlay={<>
        <Plate x={540} text="LAST DECREE EXPIRED 2011 · PER THE COMPLAINT" y={560} size={30} p={ease(f, p.b(38), 10) * win(f, p.b(38), p.b(39))} tone="dark" />
        <Plate x={540} text="WITHIN HOURS · OR TRAVEL AGENT SPEED?" y={640} size={32} p={ease(f, p.b(39), 10)} />
      </>}>
      <SVG>
        <StripWorld f={f} seed={1} plane={false} />
        <g transform={`translate(0 ${-jolt})`}>
          <BushPlane f={f} x={770} y={1290} scale={1.25} facing={-1} mode="ground" body="#3F6E8C" tail="" />
        </g>
        <HeldTravel f={f} x={600} y={1060} w={170} h={170} mode="shadow" seed={19}>
          <FareTag f={f} x={680} y={1130} s={0.62} half={1} tie={ease(f, p.b(38), 12)} down={f > p.b(39) ? Math.min(1, (f - p.b(39)) / 18) * (f < p.b(39) + 18 ? 1 : 0) : 0} sway={1 + Math.max(0, dd) * 4} />
        </HeldTravel>
        <g transform="translate(790 1236) rotate(88)"><rect x={-90} y={-60} width={180} height={70} rx={6} fill={TM.gold} stroke={INK} strokeWidth={4} opacity={0.85} /></g>
        <g transform="translate(910 1330) scale(0.55)"><Snail f={0} x={0} y={0} glide={0} bag={false} headset={false} emotion="steady" asleep cues={[p.b(38)]} /></g>
        <Dinger f={f} x={300 + 110 * easeIO(f, p.b(39) - 6, 26)} y={1300} s={1.05} emotion="eager" ding={dd} twist={Math.sin(lin(f, p.b(39) - 10, 14) * Math.PI)} cues={[p.b(38), p.b(39)]} />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9, 10: S10, 11: S11, 12: S12, 13: S13, 14: S14};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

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

export const ep1130Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1130Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1130: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 4.22, 9.42, 16.72, 31.42, 42.34, 57.28, 68.04, 74.14, 80.46, 87.76, 98.14, 104.28, 114.94, 120.68].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: TM.slate}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={TM.dusk} ink={TM.plate} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
