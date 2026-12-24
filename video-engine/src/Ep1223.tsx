import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer} from './lib/lighting';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure} from './lib/figureidle';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Wedge, CenterLine} from './lib/sonar';
import {Halibut, KingCrab} from './lib/fauna';
import {SearchReticle, PendingMark} from './lib/vision';
import {FishingBoat} from './lib/vehicles';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1223Ids';

// A Photo Teaches the Echo, 2026-12-23. art_direction.json rev 3. NOAA Fisheries (feature December 22nd, DOI 10.1002/lom3.70037):
// experts labeled towed stereo camera photos, a model classified the rest, and those labels taught a neural network to read the
// Gulf of Alaska seabed from single beam echosounder returns taken at the same spots. Per NOAA Fisheries about 94 percent
// precision on sand and mud, 78 on bedrock. WEDGE stands in for the network at its reading table, never aboard a ship. The beam
// is one narrow ruled gold line (CenterLine), never Wedge's fan. Salmon-pink is only the human hand and its labels.
// ROUGH CUT (Phase 5 step 3a): every shot staged at its time from the shelf, polish comes in passes after roughcut.mp4.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#061517', water0: '#2E6E66', water1: '#17423F', water2: '#0B2427', mote: '#9FC2BC',
  chart: '#0F2E30', contour: '#7E9A98', card: '#DDEBE6',
  sand: '#D9B77A', sandD: '#B8955A', kelp: '#5E8C3A', kelpD: '#46692B', rock: '#343C45', rockChart: '#6E7A86', strata: '#8A6E52',
  salmon: '#F58B7C', salmonD: '#C9645A', gold: '#F4ECC2', goldD: '#C9B26A', glass: '#BFE0D6', wedge: '#56646F',
  dash: '#A9B4BC', ivory: '#FFF8E6', trace: '#7FD3C4',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: pale mote card, ink type, one weight, sized to its string by arithmetic. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020}) => {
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
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={C.card} stroke={INK} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={INK}>{l}</text>
      ))}
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const IllusTag: React.FC = () => (
  <g data-band="ok">
    <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.card} strokeWidth={2.4} opacity={0.9} />
    <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.card}>{CHIP}</text>
  </g>
);
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; tag?: boolean; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.water2, tag = true, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 6 * Math.sin(p.f / 110), fy: 960};
  const zz = Math.max(1, c.z);
  const fx = Math.max(540 / zz, Math.min(1080 - 540 / zz, c.fx)), fy = Math.max(960 / zz, Math.min(1920 - 960 / zz, c.fy));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - fx * zz}px, ${960 - fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        {children}
      </div>
      {overlay && <SVG>{overlay}</SVG>}
      {tag && <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}><IllusTag /></svg>}
      <GradeLayer f={p.f} bloom={0.08} vignette={0.32} grain={0.05} warmth={0.03} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ shared sets and props
/** sunlit Gulf water: jade near the surface, haze only far down, god-rays from the surface key, pale motes. */
const Gulf: React.FC<{f: number; id: string; seabed?: number}> = ({f, id, seabed = 1260}) => (
  <g>
    <defs>
      <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.water0} />
        <stop offset="0.55" stopColor={C.water1} />
        <stop offset="1" stopColor={C.water2} />
      </linearGradient>
      <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DCEFE6" stopOpacity={0.22} />
        <stop offset="1" stopColor="#DCEFE6" stopOpacity={0} />
      </linearGradient>
    </defs>
    <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={`url(#${id}w)`} />
    {[0, 1, 2, 3].map((i) => {
      const x = 120 + i * 270 + 30 * Math.sin(f / 60 + i);
      return <polygon key={i} points={`${x - 30},0 ${x + 40},0 ${x + 170},${seabed} ${x + 20},${seabed}`} fill={`url(#${id}r)`} opacity={0.6 + 0.3 * Math.sin(f / 40 + i * 2)} />;
    })}
    {Array.from({length: 26}).map((_, i) => {
      const x = (i * 197 + f * (0.3 + (i % 3) * 0.1)) % 1080, y = (i * 311 + f * 0.4) % seabed;
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill={C.mote} opacity={0.35} />;
    })}
  </g>
);

/** the seabed band with sand ripples, a contact shade at its top edge. */
const Seabed: React.FC<{y: number; kind?: 'sand' | 'gravel' | 'mixed'; x0?: number; x1?: number}> = ({y, kind = 'sand', x0 = -40, x1 = 1120}) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={1920 - y} fill={kind === 'gravel' ? C.kelpD : C.sandD} stroke={INK} strokeWidth={4} />
    <rect x={x0} y={y} width={x1 - x0} height={22} fill={kind === 'gravel' ? C.kelp : C.sand} />
    {Array.from({length: 14}).map((_, i) => (
      <path key={i} d={`M ${x0 + 20 + i * 80} ${y + 50 + (i % 3) * 30} q 20 -12 40 0 t 40 0`} stroke={INK} strokeWidth={2.5} fill="none" opacity={0.35} />
    ))}
  </g>
);

/** a towed camera photo in a white border: sand ripples, gravel pebbles or slate bedrock. */
const Photo: React.FC<{x: number; y: number; w?: number; kind?: 'sand' | 'gravel' | 'rock'; rot?: number; s?: number}> = ({x, y, w = 260, kind = 'sand', rot = 0, s = 1}) => {
  const h = w * 0.72;
  const fill = kind === 'sand' ? C.sand : kind === 'gravel' ? C.kelp : C.rock;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} fill="#000" opacity={0.35} rx={4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={C.ivory} stroke={INK} strokeWidth={4} rx={4} />
      <rect x={-w / 2 + 14} y={-h / 2 + 14} width={w - 28} height={h - 28} fill={fill} stroke={INK} strokeWidth={3} />
      {kind === 'sand' && Array.from({length: 5}).map((_, i) => (
        <path key={i} d={`M ${-w / 2 + 24} ${-h / 2 + 34 + i * (h - 60) / 5} q ${w * 0.1} -10 ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.18} 0`} stroke={C.sandD} strokeWidth={4} fill="none" />
      ))}
      {kind === 'gravel' && Array.from({length: 14}).map((_, i) => (
        <ellipse key={i} cx={-w / 2 + 34 + ((i * 53) % (w - 68))} cy={-h / 2 + 30 + ((i * 37) % (h - 60))} rx={10 + (i % 3) * 3} ry={7 + (i % 2) * 3} fill={i % 2 ? C.kelpD : '#8FA46A'} stroke={INK} strokeWidth={2} />
      ))}
      {kind === 'rock' && (
        <g>
          <polygon points={`${-w / 2 + 14},${h / 2 - 14} ${-w * 0.2},${-h * 0.15} ${w * 0.05},${h * 0.05} ${w * 0.25},${-h * 0.25} ${w / 2 - 14},${h * 0.1} ${w / 2 - 14},${h / 2 - 14}`} fill="#4A535E" stroke={INK} strokeWidth={3} />
          {[0, 1, 2].map((i) => <line key={i} x1={-w / 2 + 20} x2={w / 2 - 20} y1={h * 0.1 + i * 14} y2={h * 0.1 + i * 14 - 6} stroke={C.strata} strokeWidth={2.5} />)}
        </g>
      )}
    </g>
  );
};

/** the hand-written label: salmon-pink tag, wobbly marker type, optional float. */
const Label: React.FC<{x: number; y: number; text: string; write?: number; float?: boolean; rot?: number; s?: number; blank?: boolean}> =
({x, y, text, write = 1, float = false, rot = 0, s = 1, blank = false}) => {
  const n = Math.round(text.length * clamp01(write));
  const w = Math.max(120, monoW(text, 30) + 40);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {float && <g><line x1={0} y1={-30} x2={0} y2={-58} stroke={INK} strokeWidth={3} /><circle cx={0} cy={-70} r={16} fill={C.salmon} stroke={INK} strokeWidth={3.5} /><path d="M -10 -74 a 10 8 0 0 1 12 -6" stroke={C.ivory} strokeWidth={3} fill="none" /></g>}
      <rect x={-w / 2 + 5} y={-26 + 6} width={w} height={52} rx={8} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-26} width={w} height={52} rx={8} fill={blank ? C.ivory : C.salmon} stroke={INK} strokeWidth={4} />
      {!blank && <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} letterSpacing={2} fill={INK}>{text.slice(0, n)}</text>}
    </g>
  );
};

/** the echo trace at the surface end: smooth ripples for sand, jagged for gravel, flat when empty. */
const Trace: React.FC<{x: number; y: number; w?: number; kind?: 'sand' | 'gravel' | 'empty'; glow?: number; f: number}> = ({x, y, w = 360, kind = 'sand', glow = 0, f}) => {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, xx = -w / 2 + 20 + t * (w - 40);
    const yy = kind === 'empty' ? 0 : kind === 'sand' ? 16 * Math.sin(t * Math.PI * 4 + f / 9) : (i % 2 ? -1 : 1) * (14 + 12 * Math.abs(Math.sin(i * 1.7)));
    pts.push(`${xx},${yy}`);
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2 + 6} y={-58} width={w} height={116} rx={10} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-64} width={w} height={116} rx={10} fill={INK} stroke={C.card} strokeWidth={3} />
      <polyline points={pts.join(' ')} transform="translate(0 -6)" stroke={C.trace} strokeWidth={10} opacity={0.2 + 0.4 * glow} fill="none" />
      <polyline points={pts.join(' ')} transform="translate(0 -6)" stroke={C.trace} strokeWidth={4} fill="none" />
    </g>
  );
};

/** a legend chip: colour swatch, name, the precision figure. */
/** a legend chip, two rows: swatch and name on top, the figure under it, so it stays narrow beside the beam. */
const Chip: React.FC<{x: number; y: number; label: string; num: string; color: string; k?: number}> = ({x, y, label, num, color, k = 1}) => {
  if (k <= 0.01) return null;
  const w = Math.max(monoW(label, 22) + 56, monoW(num, 32)) + 32;
  return (
    <g transform={`translate(${x} ${y + (1 - clamp01(k)) * -60}) scale(${0.8 + 0.2 * clamp01(k)})`} opacity={clamp01(k * 2)}>
      <rect x={-w / 2 + 5} y={-36} width={w} height={84} rx={8} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-42} width={w} height={84} rx={8} fill={C.card} stroke={INK} strokeWidth={4} />
      <rect x={-w / 2 + 14} y={-32} width={28} height={28} rx={5} fill={color} stroke={INK} strokeWidth={3} />
      <text x={-w / 2 + 52} y={-10} fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{label}</text>
      <text x={0} y={32} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={32} fill={INK}>{num}</text>
    </g>
  );
};

/** the gold beam, vertical, from (x, y0) seabed end up to y1 surface end. */
const Beam: React.FC<{x: number; y0: number; y1: number; f: number; draw?: number}> = ({x, y0, y1, f, draw = 1}) => (
  <g transform={`translate(${x} ${y0})`}>
    <CenterLine f={f} R={(y0 - y1) / 0.97} mode="ruled" draw={draw} glow={0.6} />
  </g>
);

/** the enamel towed camera pod with two matched lenses on its tow cable. */
const Pod: React.FC<{x: number; y: number; f: number; blink?: number; s?: number; swing?: number}> = ({x, y, f, blink = 0, s = 1, swing = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${swing}) scale(${s})`}>
    <line x1={0} y1={-60} x2={0} y2={-900} stroke={INK} strokeWidth={4} />
    <rect x={-110} y={-62} width={220} height={124} rx={40} fill="#E9A23B" stroke={INK} strokeWidth={5} />
    <rect x={-96} y={-52} width={192} height={30} rx={14} fill="#F6C66A" opacity={0.7} />
    {[-50, 50].map((dx) => (
      <g key={dx}>
        <circle cx={dx} cy={14} r={34} fill={INK} stroke={C.card} strokeWidth={4} />
        <ellipse cx={dx} cy={14} rx={22} ry={22 * (1 - clamp01(blink))} fill="#2B6F8C" />
        <circle cx={dx - 8} cy={6} r={6} fill={C.ivory} opacity={1 - clamp01(blink)} />
      </g>
    ))}
  </g>
);

/** Wedge's pale mote-card reading-table inset with its desk practical. */
const WedgeInset: React.FC<{x: number; y: number; w: number; h: number; f: number; warm?: number; mood?: React.ComponentProps<typeof Wedge>['mood']; look?: number; tally?: number; cues?: number[]; children?: React.ReactNode}> =
({x, y, w, h, f, warm = 0, mood = 'reading', look = 0, tally = 0, cues = [], children}) => (
  <g>
    <rect x={x + 8} y={y + 10} width={w} height={h} rx={12} fill="#000" opacity={0.35} />
    <rect x={x} y={y} width={w} height={h} rx={12} fill={C.card} stroke={C.chart} strokeWidth={6} />
    {Array.from({length: Math.floor(w / 40)}).map((_, i) => <line key={i} x1={x + 20 + i * 40} x2={x + 20 + i * 40} y1={y + 8} y2={y + h - 8} stroke={C.contour} strokeWidth={1.5} opacity={0.5} />)}
    <rect x={x + 16} y={y + h - 54} width={w - 32} height={20} rx={4} fill="#8A6E52" stroke={INK} strokeWidth={3} />
    <circle cx={x + w - 50} cy={y + 50} r={14} fill={C.gold} stroke={INK} strokeWidth={3} opacity={0.9} />
    <g opacity={0.25 + 0.15 * Math.sin(f / 9)}><circle cx={x + w - 50} cy={y + 50} r={34} fill={C.gold} /></g>
    <IdleFigure f={f} x={x + w * 0.3} footY={y + h - 62} h={h * 0.7} seed={x * 0.01} cues={cues}>
      <Wedge x={x + w * 0.3} y={y + h - 62} s={Math.min(w, h) / 760} f={f} mood={mood} look={look} lit={0.6 + 0.4 * warm} tallyR={tally} blobs={20} />
    </IdleFigure>
    {children}
  </g>
);

/** THE HAND: a shaded salmon-pink fist, four knuckles and a thumb wrapped round a marker with cap and tip.
 *  Origin at the marker tip, the barrel runs up from it into the fist (rot 0 writes straight down). */
const Hand: React.FC<{x: number; y: number; rot?: number; s?: number; op?: number}> = ({x, y, rot = -20, s = 1, op = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <polygon points="-9,0 9,0 14,-24 -14,-24" fill={INK} />
    <rect x={-16} y={-330} width={32} height={308} rx={9} fill={C.salmonD} stroke={INK} strokeWidth={4} />
    <rect x={-7} y={-320} width={7} height={290} rx={3} fill="#FFFFFF" opacity={0.3} />
    <rect x={-17} y={-384} width={34} height={60} rx={10} fill={C.ivory} stroke={INK} strokeWidth={4} />
    <g transform="translate(0 -250)">
      <path d="M -58 -40 C -92 -10, -96 70, -60 120 C -30 160, 50 170, 92 130 C 120 100, 116 20, 86 -20 C 60 -52, -26 -64, -58 -40 Z" fill={C.salmon} stroke={INK} strokeWidth={5} />
      <path d="M 70 120 C 96 92, 100 30, 80 -6" stroke={C.salmonD} strokeWidth={16} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d="M -70 30 C -66 70, -48 100, -16 116" stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.3} strokeLinecap="round" />
      {[-42, -14, 14, 42].map((dx, i) => (
        <g key={i}><ellipse cx={dx} cy={128 - Math.abs(dx) * 0.12} rx={17} ry={15} fill={C.salmon} stroke={INK} strokeWidth={4} />
          <path d={`M ${dx - 8} ${136 - Math.abs(dx) * 0.12} q 8 6 16 0`} stroke={C.salmonD} strokeWidth={3} fill="none" /></g>
      ))}
      <path d="M -66 40 C -44 60, -24 80, -8 104 C 0 118, 18 116, 18 102 C 14 82, -16 52, -42 24 Z" fill={C.salmon} stroke={INK} strokeWidth={4} />
      <ellipse cx={8} cy={104} rx={10} ry={7} fill={C.ivory} stroke={INK} strokeWidth={2.5} opacity={0.9} />
    </g>
  </g>
);

const Cast: React.FC<{f: number; seed: number; children: React.ReactNode}> = ({f, seed, children}) => (
  <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={seed}>{children}</HeldTravel>
);

/** THE FLOOR UNDER THE CAPTION (master y 1468 to 1920) has a job per act: stones and kelp on the seabed, the desk edge
 *  under the lens, the chart sheet's margin with its scale bar and legend swatches. */
const Floor: React.FC<{f: number; act: 'seabed' | 'desk' | 'chart'; seed?: number}> = ({f, act, seed = 0}) => {
  const rnd = (i: number) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
  if (act === 'chart') {
    return (
      <g>
        <rect x={-20} y={1470} width={1120} height={470} fill="#0A2224" stroke={C.contour} strokeWidth={3} />
        {Array.from({length: 23}).map((_, i) => <line key={i} x1={40 + i * 44} x2={40 + i * 44} y1={1500} y2={i % 5 === 0 ? 1560 : 1530} stroke={C.contour} strokeWidth={3} />)}
        <rect x={40} y={1500} width={968} height={10} fill="none" stroke={C.contour} strokeWidth={2} />
        {Array.from({length: 6}).map((_, i) => <rect key={i} x={40 + i * 161} y={1500} width={80} height={10} fill={C.contour} />)}
        {[C.sand, C.kelp, C.rock, C.dash].map((c, i) => (
          <g key={i} transform={`translate(${110 + i * 240} 1640)`}>
            <rect x={-46} y={-30} width={92} height={60} rx={6} fill={c} stroke={C.card} strokeWidth={3} />
            {i === 2 && [0, 1, 2].map((k) => <line key={k} x1={-40} x2={40} y1={-14 + k * 14} y2={-20 + k * 14} stroke={C.strata} strokeWidth={3} />)}
            {i === 3 && <line x1={-40} x2={40} y1={0} y2={0} stroke={INK} strokeWidth={4} strokeDasharray="10 8" />}
          </g>
        ))}
        <g transform="translate(960 1790)"><circle r={60} fill="none" stroke={C.contour} strokeWidth={3} /><polygon points="0,-56 12,0 0,56 -12,0" fill={C.mote} stroke={INK} strokeWidth={2} /></g>
        {Array.from({length: 40}).map((_, i) => <circle key={i} cx={60 + rnd(i) * 820} cy={1730 + rnd(i + 50) * 160} r={3 + rnd(i + 9) * 3} fill={C.mote} opacity={0.7} />)}
        {Array.from({length: 5}).map((_, i) => <path key={i} d={`M 40 ${1720 + i * 40} C 300 ${1700 + i * 40}, 600 ${1760 + i * 40}, 880 ${1720 + i * 42}`} stroke={C.contour} strokeWidth={2} fill="none" />)}
      </g>
    );
  }
  if (act === 'desk') {
    return (
      <g>
        <rect x={-20} y={1470} width={1120} height={470} fill="#5A4632" stroke={INK} strokeWidth={5} />
        <rect x={-20} y={1470} width={1120} height={20} fill="#7A6044" />
        {Array.from({length: 9}).map((_, i) => <path key={i} d={`M -20 ${1500 + i * 46} C 300 ${1490 + i * 46}, 700 ${1520 + i * 46}, 1100 ${1500 + i * 47}`} stroke="#3E3022" strokeWidth={3} fill="none" />)}
        {Array.from({length: 7}).map((_, i) => (
          <g key={i} transform={`translate(${110 + i * 140} ${1610 + (i % 2) * 70}) rotate(${(rnd(i) - 0.5) * 16})`}>
            <rect x={-56} y={-40} width={112} height={80} fill={C.ivory} stroke={INK} strokeWidth={3} />
            <rect x={-46} y={-30} width={92} height={60} fill={[C.sand, C.kelp, C.rock][i % 3]} stroke={INK} strokeWidth={2} />
            <rect x={-30} y={30} width={60} height={20} rx={5} fill={i < 3 ? C.salmon : C.gold} stroke={INK} strokeWidth={2} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      {Array.from({length: 34}).map((_, i) => {
        const x = rnd(i) * 1080, y = 1480 + rnd(i + 100) * 420, r = 18 + rnd(i + 200) * 34;
        const c = [C.sandD, '#8FA46A', C.rock, '#A68A5C', C.kelpD][i % 5];
        return <g key={i}><ellipse cx={x} cy={y + r * 0.5} rx={r * 1.1} ry={r * 0.3} fill={INK} opacity={0.35} /><ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={c} stroke={INK} strokeWidth={3} /><ellipse cx={x - r * 0.3} cy={y - r * 0.2} rx={r * 0.35} ry={r * 0.15} fill="#FFFFFF" opacity={0.25} /></g>;
      })}
      {Array.from({length: 7}).map((_, i) => {
        const x = 60 + i * 160 + rnd(i + 7) * 40, sw = 14 * Math.sin(f / 22 + i);
        return <path key={i} d={`M ${x} 1920 C ${x + sw} 1800, ${x - sw} 1700, ${x + sw * 1.6} ${1560 + rnd(i) * 60}`} stroke={C.kelp} strokeWidth={14} strokeLinecap="round" fill="none" />;
      })}
      {Array.from({length: 7}).map((_, i) => {
        const x = 60 + i * 160 + rnd(i + 7) * 40, sw = 14 * Math.sin(f / 22 + i);
        return <path key={i} d={`M ${x} 1920 C ${x + sw} 1800, ${x - sw} 1700, ${x + sw * 1.6} ${1560 + rnd(i) * 60}`} stroke={INK} strokeWidth={3} fill="none" opacity={0.6} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ the poster (S1, and S6's button)
const PX = 540, SEAY = 1080, SURY = 720;
const Poster: React.FC<{f: number; id: string; kind?: 'sand' | 'rock'; write?: number; rise?: number; traceKind?: 'sand' | 'empty'; glow?: number; ledge?: number; blank?: boolean; brow?: number; marker?: number; land?: number; puff?: number; ledgeS?: number; hop?: number; pulse?: number}> =
({f, id, kind = 'sand', write = 1, rise = 0, traceKind = 'sand', glow = 0, ledge = 0, blank = false, brow = 0, marker = 0, land = -999, puff = -999, ledgeS = 1, hop = -999, pulse = 0}) => {
  const bump = settle(f, land, 1, 7);
  const pk = clamp01((f - puff) / 16);
  const ly = lerp(SEAY - 60, SURY + 120, easeIO(rise, 0, 1));
  return (
    <g>
      <Gulf f={f} id={id} seabed={1260} />
      <Seabed y={1250} />
      <Floor f={f} act="seabed" seed={kind === 'rock' ? 6 : 1} />
      {ledge > 0 && (
        <g transform={`translate(${860 - 40 * (ledgeS - 1)} ${1250 + (1 - clamp01(ledge)) * 160 - 46 * Math.abs(settle(f, hop, 1, 6))}) scale(${ledgeS * (1 + 0.06 * settle(f, hop + 4, 1, 5))} ${ledgeS * (1 - 0.06 * settle(f, hop + 4, 1, 5))})`}>
          <polygon points="-120,0 -80,-110 -10,-150 60,-100 110,0" fill={C.rock} stroke={INK} strokeWidth={5} />
          <path d="M -80 -110 L -10 -150 L 60 -100" stroke={C.strata} strokeWidth={3} fill="none" />
          <ellipse cx={0} cy={4} rx={130} ry={14} fill={INK} opacity={0.5} />
          {[-34, 14].map((dx) => (
            <g key={dx}>
              <ellipse cx={dx} cy={-70} rx={13} ry={11 * (Math.floor(f / 50) % 5 === 0 && f % 50 < 4 ? 0.15 : 1)} fill={C.ivory} stroke={INK} strokeWidth={3} />
              <circle cx={dx - 4 + 3 * Math.sin(f / 37)} cy={-67} r={6} fill={INK} />
            </g>
          ))}
          <path d={`M -54 ${-92 - 14 * brow} Q -34 ${-104 - 18 * brow} -16 ${-92 - 10 * brow}`} stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none" />
          <path d="M -2 -90 Q 14 -98 30 -90" stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none" />
          <path d="M -24 -40 Q -8 -46 8 -40" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
        </g>
      )}
      <Beam x={PX} y0={SEAY - 140} y1={SURY + 60} f={f} />
      {pulse > 0.01 && [0, 1, 2].map((i) => {
        const u = ((f + i * 9) % 27) / 27;
        return <g key={i} opacity={pulse * (1 - u) * 0.95}><ellipse cx={PX} cy={lerp(SEAY - 140, SURY + 60, u)} rx={34 - 14 * u} ry={12 - 4 * u} fill={C.gold} stroke={C.goldD} strokeWidth={3} /></g>;
      })}
      <g transform={`translate(${PX} ${SURY}) scale(${1 + 0.1 * bump}) translate(${-PX} ${-SURY})`}><Trace x={PX} y={SURY} w={480} kind={traceKind} glow={glow + 0.6 * Math.abs(bump)} f={f} /></g>
      {land > -999 && f > land && f < land + 30 && <ellipse cx={PX} cy={SURY} rx={240 + 12 * (f - land)} ry={60 + 4 * (f - land)} fill="none" stroke={C.trace} strokeWidth={6} opacity={1 - (f - land) / 30} />}
      {f > puff && f < puff + 40 && Array.from({length: 9}).map((_, i) => <circle key={i} cx={PX - 180 + i * 45 + 40 * pk * Math.sin(i)} cy={SEAY - 100 - 240 * pk - (i % 3) * 24} r={30 + 50 * pk} fill={C.sand} stroke={C.sandD} strokeWidth={3} opacity={0.75 * (1 - clamp01((f - puff - 16) / 24))} />)}
      <Photo x={PX} y={SEAY} w={400} kind={kind} />
      {marker > 0.01 && (
        <Hand x={PX + 110 + 6 * Math.sin(f / 4) * (write < 1 ? 1 : 0)} y={SEAY + 60 - 30 * (1 - marker)} rot={-24} s={0.62} op={clamp01(marker * 2)} />
      )}
      {(land <= -999 || f < land + 14) && <Label x={rise > 0 ? PX : PX + 80} y={rise > 0 ? ly : SEAY + 70} text="SAND" write={write} float={rise > 0} blank={blank} rot={rise > 0 ? 0 : -6} s={land > -999 ? 1 - ease(f, land + 2, 12) * 0.98 : 1} />}
    </g>
  );
};

// ------------------------------------------------------------------ S1: photo teaches echo
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const write = ease(f, 0, 30);
  // the hook moves from frame 0: gold pulses climb the beam, the 94 chip snaps on at frame 6, the label peels up the beam from 1.3 s
  const rise = easeIO(f, b(20) - 30, 36);
  const glow = ease(f, b(20) + 8, 20);
  const chipA = ease(f, 6, 12), chipB = ease(f, b(3), 16), ledge = ease(f, 4, 18);
  const pulse = 1 - ease(f, b(2), 30);
  const card = ease(f, b(4), 18) * (1 - ease(f, b(5) + 50, 10)), pod = easeIO(f, b(5), 30);
  const keep = 1 - ease(f, b(5) + 50, 10);
  const cam = (fr: number): Cam => {
    const push = easeIO(fr, b(5) + 62, Math.max(12, p.dur - b(5) - 62));
    return {z: lerp(1.12, 1.0, easeIO(fr, 0, 70)) + 0.32 * push, fx: lerp(540, 330, push), fy: lerp(lerp(1000, 960, easeIO(fr, 0, 70)), 900, push)};
  };
  const T1 = [0, b(20), b(3), b(4)], T2 = [0, b(5)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={560} size={40} text="A PHOTO TEACHES THE ECHO · ABOUT 94% · PER NOAA FISHERIES" displayLines={['A PHOTO TEACHES THE ECHO', 'ABOUT 94% · PER NOAA FISHERIES']} p={plateSeq(f, T1, 0)} />
      <Plate x={540} y={545} size={32} text="SAND AND MUD · ABOUT 94% PRECISION" p={plateSeq(f, T1, 1)} />
      <Plate x={540} y={545} size={34} text="BEDROCK · 78% PRECISION" p={plateSeq(f, T1, 2)} />
      <Plate x={540} y={545} size={28} text="NOAA FISHERIES · DECEMBER 22ND · GULF OF ALASKA" p={plateSeq(f, T1, 3)} />
      <Plate x={540} y={1240} size={28} text="PER NOAA FISHERIES" p={plateSeq(f, T2, 0)} />
      <Plate x={540} y={1240} size={28} text="TOWED CAMERA · GULF OF ALASKA" p={plateSeq(f, T2, 1)} />
    </>}>
      <SVG>
        <Cast f={f} seed={1}><Poster f={f} id="p1" land={b(20) + 6} puff={b(2) - 4} write={write} rise={rise} glow={glow} pulse={pulse} ledge={ledge} brow={ease(f, b(4) + 14, 8) * (1 - ease(f, b(4) + 40, 20))} marker={1 - ease(f, 36, 16)} ledgeS={1.55} hop={b(3) + 2} /></Cast>
        <Chip x={810} y={830} label="SAND AND MUD" num="ABOUT 94%" color={C.sand} k={chipA * keep} />
        <Chip x={810} y={926} label="BEDROCK" num="78%" color={C.rock} k={chipB * keep} />
        {card > 0.01 && (
          <g transform={`translate(${lerp(1300, 830, card)} ${1028 + 8 * settle(f, b(4) + 16, 1, 6)}) rotate(${lerp(14, -4, card) + 3 * settle(f, b(4) + 18)})`}>
            <rect x={-150} y={-50} width={300} height={100} rx={8} fill={C.card} stroke={INK} strokeWidth={4} />
            <text x={0} y={-8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>NOAA FISHERIES</text>
            <text x={0} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>DECEMBER 22ND</text>
          </g>
        )}
        {pod > 0.01 && <Pod x={250} y={lerp(-200, 900, pod)} f={f} swing={8 * settle(f, b(5) + 30, 1, 8)} blink={Math.max(0, Math.sin((f - b(5) - 40) / 4)) * (f > b(5) + 40 && f < b(5) + 52 ? 1 : 0)} s={1.1} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: human labels, through the pod's lenses
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const w1 = ease(f, 6, 24), w2 = ease(f, 34, 22);
  const riff = clamp01((f - b(8)) / 70);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.1, easeIO(fr, 0, p.dur)), fx: lerp(500, 580, easeIO(fr, 0, p.dur)), fy: 900});
  const handX = f < 34 ? 440 : lerp(440, 860, ease(f, 30, 10));
  const T = [0, b(8)];
  const top = Math.min(8, Math.floor(riff * 9));
  return (
    <Frame p={p} cam={cam} bg={C.ink} overlay={<>
      <Plate x={540} y={545} size={34} text="TOWED STEREO CAMERA · HUMAN LABELS" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={545} size={34} text="THE REST, SORTED · BY A MODEL" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1236} size={22} text="SANDY · SAND-MUD OVER 80% · ROCKY · BEDROCK OVER 20%" displayLines={['SANDY · SAND-MUD OVER 80% · ROCKY · BEDROCK OVER 20%', 'TRAINING LABELS · PER NOAA FISHERIES']} p={ease(f, b(8) + 10, 12)} />
    </>}>
      <SVG><Cast f={f} seed={2}>
        <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.ink} />
        <Floor f={f} act="desk" seed={2} />
        <circle cx={540} cy={920} r={470} fill={C.water1} stroke={C.card} strokeWidth={8} />
        <circle cx={540} cy={920} r={470} fill="none" stroke={INK} strokeWidth={30} opacity={0.5} />
        {riff <= 0 ? (
          <g>
            <Photo x={330} y={900} w={300} kind="sand" />
            <Photo x={750} y={900} w={300} kind="sand" />
            <Halibut x={750} y={910} scale={0.45} f={f} />
            <Label x={330} y={1010} text="SAND" write={w1} rot={-4} />
            <Label x={750} y={1010} text="SAND" write={w2} rot={4} blank={w2 <= 0.01} />
          </g>
        ) : (
          <g>
            {Array.from({length: 9}).map((_, i) => {
              const k = clamp01(riff * 9 - i);
              const kind = (['sand', 'gravel', 'rock'] as const)[i % 3];
              return (
                <g key={i} transform={`translate(${lerp(1300, 540 + (i - 4) * 6, k)} ${900 - i * 6})`}>
                  <Photo x={0} y={0} w={300} kind={kind} rot={(i % 2 ? 3 : -3)} />
                  {k > 0.9 && i === top && <g transform="translate(0 120)"><rect x={-70} y={-22} width={140} height={44} rx={10} fill={C.gold} stroke={INK} strokeWidth={3} /><text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>{['SAND', 'GRAVEL', 'BEDROCK'][i % 3]}</text></g>}
                </g>
              );
            })}
          </g>
        )}
        <Hand x={handX + 40} y={1010 - 10 * Math.sin(f / 3)} rot={-22} s={0.8} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: same spot, then Wedge learns
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const r1 = easeIO(f, 10, 30), r2 = easeIO(f, b(10) - 5, 20);
  const inset = ease(f, b(11), 20);
  const tally = Math.floor(clamp01((f - b(11)) / (b(21) - b(11) + 1)) * 6);
  const named = ease(f, b(21) + 10, 14);
  const cam = (fr: number): Cam => ({z: 1.06, fx: lerp(480, 600, easeIO(fr, 0, p.dur)), fy: 980});
  const T = [0, b(10), b(11), b(21)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={545} size={30} text="SAME SPOT · PHOTO AND PING" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={545} size={30} text="GRAVEL · A ROUGHER ECHO" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={545} size={28} text="SINGLE-BEAM SONAR · NEURAL NETWORK" p={plateSeq(f, T, 2)} />
      <Plate x={540} y={545} size={30} text="NAMED FROM THE ECHO ALONE" p={plateSeq(f, T, 3)} />
      {inset > 0.01 && (
        <g opacity={inset} transform={`translate(0 ${(1 - inset) * -40})`}>
          <WedgeInset x={300} y={598} w={560} h={255} f={f} warm={tally / 6} tally={tally} cues={[b(11), b(21)]} mood={named > 0.5 ? 'proud' : 'reading'} look={Math.sin(f / 12)}>
            <Trace x={700} y={700} w={240} kind={tally % 2 ? 'gravel' : 'sand'} f={f} />
            {named > 0.01 && <g opacity={named}><rect x={640} y={770} width={120} height={42} rx={10} fill={C.gold} stroke={INK} strokeWidth={3} /><text x={700} y={800} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>SAND</text></g>}
          </WedgeInset>
        </g>
      )}
    </>}>
      <SVG><Cast f={f} seed={3}>
        <Gulf f={f} id="g3" seabed={1250} />
        <Seabed y={1250} />
        <Floor f={f} act="seabed" seed={3} />
        <Beam x={360} y0={1160} y1={1010} f={f} />
        <Beam x={760} y0={1160} y1={1010} f={f} draw={ease(f, b(10) - 6, 12)} />
        <Trace x={360} y={950} w={300} kind="sand" glow={ease(f, 40, 12)} f={f} />
        <Trace x={760} y={950} w={300} kind={r2 > 0.9 ? 'gravel' : 'empty'} glow={ease(f, b(10) + 40, 12)} f={f} />
        <Photo x={360} y={1200} w={240} kind="sand" />
        <Photo x={760} y={1200} w={240} kind="gravel" />
        <Label x={360} y={lerp(1180, 1040, r1)} text="SAND" float s={0.9} />
        {f > b(10) && <Label x={760} y={lerp(1180, 1040, r2)} text="GRAVEL" float s={0.9} />}
        {f > b(10) && f < b(10) + 30 && <ellipse cx={760} cy={1250} rx={80 + 10 * (f - b(10))} ry={16 + 3 * (f - b(10))} fill="none" stroke={C.card} strokeWidth={4} opacity={1 - (f - b(10)) / 30} />}
        {f > b(10) - 5 && f < b(10) + 22 && Array.from({length: 8}).map((_, i) => { const u = f - b(10) + 5; return <circle key={i} cx={690 + i * 22 + 3 * u * Math.sin(i)} cy={1180 - 9 * u - i * 6} r={22 + 2.4 * u} fill="#8FA46A" stroke={C.kelpD} strokeWidth={3} opacity={0.8 * (1 - u / 27)} />; })}
        <ellipse cx={360} cy={1250} rx={60 + 120 * clamp01((f - 40) / 30)} ry={12 + 20 * clamp01((f - 40) / 30)} fill="none" stroke={C.card} strokeWidth={3} opacity={1 - clamp01((f - 40) / 30)} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: single beam vs multibeam, the price tag, the crab
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const build = ease(f, 0, 24);
  const tag = ease(f, b(22), 16);
  const roll = interpolate(f, [b(13) - 4, b(13) + 56], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const bx = lerp(680, 960, roll);
  const mbOp = Math.max(0, 1 - roll * 2);
  const T = [0, b(22), b(13)];
  return (
    <Frame p={p} z0={1.0} z1={1.04} overlay={<>
      <Plate x={540} y={545} size={32} text="SINGLE BEAM · MULTIBEAM" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={545} size={30} text="SINGLE BEAM · CHEAPER THAN MULTIBEAM" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={545} size={32} text="SONAR PINGS ALL SURVEY LONG" p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={26} text="PER NOAA FISHERIES" p={ease(f, 6, 12)} />
    </>}>
      <SVG><Cast f={f} seed={4}>
        <Gulf f={f} id="g4" seabed={1200} />
        <rect x={0} y={730} width={1080} height={6} fill={C.card} opacity={0.5} />
        <Seabed y={1200} kind="mixed" />
        <Floor f={f} act="seabed" seed={4} />
        {/* the multibeam: hull glyph and 15 dashed ice-grey spokes, unlit */}
        <path d={`M 300 740 L ${300 - 450 * Math.tan(65 * Math.PI / 180) * build} 1190 L ${300 + 450 * Math.tan(65 * Math.PI / 180) * build} 1190 Z`} fill={C.dash} opacity={0.22 * (1 - ease(f, b(13) - 4, 12))} />
        <rect x={bx - 50} y={745} width={100} height={445} fill={C.gold} opacity={0.18 * ease(f, b(13) - 4, 8)} />
        <g transform="translate(300 740)" opacity={roll > 0 ? 1 - roll * 2 : 1}>
          {Array.from({length: 15}).map((_, i) => {
            const a = ((-65 + i * (130 / 14)) * Math.PI) / 180, L = 450 * build / Math.cos(a);
            return <line key={i} x1={0} y1={0} x2={Math.sin(a) * L} y2={Math.cos(a) * L} stroke={C.dash} strokeWidth={3} strokeDasharray="14 12" opacity={0.8} />;
          })}
        </g>
        <g opacity={roll > 0 ? Math.max(0.25, 1 - roll * 2) : 1}><FishingBoat x={300} y={742} scale={0.85} f={f} heave={0.6} hull="#7C8A96" /></g>
        <text x={300} y={800} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.card} stroke={INK} strokeWidth={6} paintOrder="stroke" opacity={mbOp}>MULTIBEAM</text>
        {/* the single beam */}
        <g>
          <FishingBoat x={bx} y={742} scale={0.55} f={f} heave={0.8} hull="#C9B26A" />
          <Beam x={bx} y0={1190} y1={750} f={f} draw={build} />
          <text x={bx - 24} y={812} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.gold} stroke={INK} strokeWidth={6} paintOrder="stroke">SINGLE BEAM</text>
          {tag > 0.01 && roll < 0.33 && (
            <g opacity={1 - roll * 3} transform={`translate(${bx + 6} ${lerp(790, 880, tag)}) rotate(${10 * settle(f, b(22) + 16, 1, 7)}) scale(${1.8 * (1 + 0.12 * settle(f, b(22) + 14, 1, 5))})`}>
              <line x1={0} y1={-30} x2={0} y2={0} stroke={INK} strokeWidth={3} />
              <path d="M 0 0 L 70 0 L 90 24 L 70 48 L 0 48 Z" fill="#D9B77A" stroke={INK} strokeWidth={4} />
              <circle cx={14} cy={24} r={6} fill={INK} />
              <text x={50} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>$</text>
            </g>
          )}
        </g>
        {roll > 0 && (
          <g>
            {Array.from({length: 22}).map((_, i) => {
              const x = 120 + i * 36;
              return x < bx ? <rect key={i} x={x} y={1182} width={8} height={18} fill={C.dash} stroke={INK} strokeWidth={1.5} /> : null;
            })}
            {[260, 520].map((x) => x < bx && <circle key={x} cx={x} cy={1172} r={14} fill={C.salmon} stroke={INK} strokeWidth={3} />)}
            <KingCrab x={lerp(60, bx - 190, roll)} y={1196} scale={1.15} f={f} scuttle={1} clawSnap={Math.sin(f / 5) > 0.7 ? 1 : 0} />
          </g>
        )}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ the chart (S5, S6)
const TRACK = Array.from({length: 13}).map((_, i) => ({x: 110 + i * 71, y: 860 + 110 * Math.sin(i / 2.2)}));
const KIND = ['sand', 'sand', 'gravel', 'gravel', 'sand', 'rock', 'rock', 'rock', 'sand', 'gravel', 'sand', 'sand'] as const;
const KC = {sand: C.sand, gravel: C.kelp, rock: C.rock};
const STITCH = [1, 4, 8, 11];
const Chart: React.FC<{f: number; bleed: number; stitches: number; runner?: number; gulfLabel?: boolean}> = ({f, bleed, stitches, runner = -1, gulfLabel = true}) => (
  <g>
    {runner >= 0 && runner < 1 && (() => { const t = runner * (TRACK.length - 1), i = Math.min(TRACK.length - 2, Math.floor(t)), u = t - i; const x = lerp(TRACK[i].x, TRACK[i + 1].x, u), y = lerp(TRACK[i].y, TRACK[i + 1].y, u); return <g><circle cx={x} cy={y} r={40} fill={C.gold} opacity={0.25} /><circle cx={x} cy={y} r={14} fill={C.gold} stroke={INK} strokeWidth={3} /></g>; })()}
    <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.chart} />
    <defs><radialGradient id="chb" cx="0.5" cy="0.46" r="0.42"><stop offset="0" stopColor="#24585A" /><stop offset="0.6" stopColor="#17403F" /><stop offset="1" stopColor={C.chart} stopOpacity={0} /></radialGradient></defs>
    <rect x={-100} y={420} width={1280} height={900} fill="url(#chb)" />
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={560 + 30 * i} cy={880} rx={500 - i * 110} ry={300 - i * 66} fill="none" stroke={C.contour} strokeWidth={2.5} opacity={0.35 + 0.1 * i} />)}
    {Array.from({length: 9}).map((_, i) => (
      <path key={i} d={`M -20 ${700 + i * 70} C 300 ${660 + i * 70 + 40 * Math.sin(i)}, 700 ${760 + i * 70}, 1100 ${700 + i * 72}`} stroke={C.contour} strokeWidth={2} fill="none" opacity={0.6} />
    ))}
    <path d="M -40 470 C 120 520, 230 600, 380 610 C 520 618, 640 560, 760 590 C 880 620, 980 700, 1120 690 L 1120 380 L -40 380 Z" fill="#163A3B" stroke={C.card} strokeWidth={4} opacity={0.9} />
    <path d="M -40 492 C 120 542, 230 622, 380 632 C 520 640, 640 582, 760 612 C 880 642, 980 722, 1120 712" stroke={C.card} strokeWidth={2} fill="none" opacity={0.4} strokeDasharray="6 10" />
    {gulfLabel && <text x={300} y={1250} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} letterSpacing={8} fill={C.mote} opacity={0.55}>GULF OF ALASKA</text>}
    {Array.from({length: 60}).map((_, i) => <circle key={i} cx={80 + (i % 20) * 48} cy={620 + Math.floor(i / 20) * 14 - 20 * Math.sin(i / 3)} r={3} fill={C.mote} opacity={0.6} />)}
    {[0, 1, 2].map((pass) => TRACK.slice(0, -1).map((a, i) => {
      const bb = TRACK[i + 1];
      const d = Math.min(...STITCH.slice(0, stitches).map((s) => Math.abs(s - i)));
      const lit = clamp01(bleed * 6 - d);
      if (pass === 0 && lit > 0) return <g key={`d${i}`}><line x1={a.x} y1={a.y} x2={bb.x} y2={bb.y} stroke={C.dash} strokeWidth={10} strokeDasharray="16 12" strokeDashoffset={-f * 2} opacity={1 - lit} /><line x1={a.x + 8} y1={a.y + 14} x2={bb.x + 8} y2={bb.y + 14} stroke="#000" strokeWidth={70 * lit + 9} strokeLinecap="round" opacity={0.4} /></g>;
      if (pass === 0) return <line key={`d${i}`} x1={a.x} y1={a.y} x2={bb.x} y2={bb.y} stroke={C.dash} strokeWidth={10 + 3 * Math.sin(f / 4 + i)} strokeDasharray="16 12" strokeDashoffset={-f * 2} opacity={1 - lit} />;
      if (lit <= 0) return null;
      return pass === 1
        ? <line key={`o${i}`} x1={a.x} y1={a.y} x2={bb.x} y2={bb.y} stroke={INK} strokeWidth={70 * lit + 9} strokeLinecap="round" />
        : <g key={`c${i}`}>
            <line x1={a.x} y1={a.y} x2={bb.x} y2={bb.y} stroke={KC[KIND[i]]} strokeWidth={70 * lit} strokeLinecap="round" />
            {KIND[i] === 'rock' && [-18, 0, 18].map((o) => <line key={o} x1={a.x + 6} y1={a.y + o * lit} x2={bb.x - 6} y2={bb.y + o * lit - 6} stroke={C.strata} strokeWidth={5} opacity={lit} />)}
            <line x1={a.x} y1={a.y - 26 * lit} x2={bb.x} y2={bb.y - 26 * lit} stroke={C.card} strokeWidth={4} opacity={0.55 * lit} strokeLinecap="round" />
          </g>;
    }))}
    {STITCH.slice(0, stitches).map((s) => <g key={s} transform={`translate(${TRACK[s].x} ${TRACK[s].y - 64})`}><line x1={0} y1={30} x2={0} y2={64} stroke={INK} strokeWidth={5} /><circle cx={0} cy={64} r={12} fill={C.salmon} stroke={INK} strokeWidth={4} /><rect x={-40} y={-28} width={80} height={58} rx={18} fill="#E9A23B" stroke={INK} strokeWidth={5} /><circle cx={-16} cy={2} r={12} fill={INK} stroke={C.card} strokeWidth={3} /><circle cx={16} cy={2} r={12} fill={INK} stroke={C.card} strokeWidth={3} /><circle cx={-19} cy={-1} r={3.5} fill={C.ivory} /><circle cx={13} cy={-1} r={3.5} fill={C.ivory} /></g>)}
  </g>
);

// ------------------------------------------------------------------ S5: read the rest (the signature)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const stitches = 2 + Math.floor(clamp01(f / Math.max(1, b(15) - 4)) * 2.99);
  const bleed = clamp01((f - b(15) + 6) / 30);
  const rise = easeIO(f, b(15), 60);
  const T = [0, b(15) + 20];
  const cam = (fr: number): Cam => {
    const r = easeIO(fr, b(15), 60);
    return {z: lerp(2.2, 1.0, r), fx: lerp(400, 540, r), fy: lerp(1000, 960, r)};
  };
  return (
    <Frame p={p} cam={cam} bg={C.chart} overlay={<>
      <g transform={`translate(0 ${(1 - ease(f, 0, 12)) * 200})`}><Floor f={f} act="chart" seed={5} /></g>
      <Plate x={540} y={545} size={32} text="CAMERA SPOTS · THE REST OF THE TRACK" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={545} size={30} text="SAND · GRAVEL · BEDROCK · READ FROM THE ECHO" p={plateSeq(f, T, 1)} />
      <g transform={`translate(0 ${(1 - ease(f, 0, 14)) * 80})`} opacity={ease(f, 0, 10)}><WedgeInset x={570} y={990} w={470} h={300} f={f} warm={bleed} mood={bleed > 0.8 ? 'proud' : f < b(15) - 10 ? 'reading' : 'wide'} look={bleed > 0.1 ? -0.7 : 0.3 * Math.sin(f / 14)} tally={Math.round(bleed * 6)} cues={[b(15) - 6, b(15) + 30]}>
        <Trace x={930} y={1100} w={180} kind={bleed > 0.5 ? 'gravel' : 'sand'} glow={bleed} f={f} />
      </WedgeInset></g>
    </>}>
      <SVG>
        <Cast f={f} seed={5}><Chart f={f} bleed={bleed} stitches={stitches} runner={clamp01(f / Math.max(1, b(15)))} /></Cast>
        {f < 20 && <circle cx={TRACK[STITCH[1]].x} cy={TRACK[STITCH[1]].y} r={20 + 9 * f} fill={C.salmon} opacity={0.45 * (1 - f / 20)} />}
        {f > b(15) - 4 && f < b(15) + 16 && STITCH.map((st) => <circle key={st} cx={TRACK[st].x} cy={TRACK[st].y} r={10 + 8 * (f - b(15) + 4)} fill={KC[KIND[Math.min(KIND.length - 1, st)]]} opacity={0.5 * (1 - (f - b(15) + 4) / 20)} />)}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: harder call, could help, the button
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lock = ease(f, b(17), 10);
  const chips = ease(f, 4, 14);
  const err = ease(f, b(17) + 2, 14);
  const ring = ease(f, b(18), 24);
  // the iris is a MASK: it opens only after the closing caption has played over the flagged slate stretch, and every frame
  // shows chart outside the dashed ring and the frame-1 bedrock poster inside it, never an empty field
  const irisAt = b(19) + 14;
  const iris = easeIO(f, irisAt, 20);
  const done = iris >= 0.999;
  const inCredits = f >= p.dur;
  // the reticle hunts: slides past the slate stretch, overshoots back, hunts again, locks with a pop on the thunk
  const L = Math.max(8, b(17));
  const hx = interpolate(f, [0, L * 0.3, L * 0.55, L * 0.8, L], [-260, 170, -130, 60, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const hy = interpolate(f, [0, L * 0.4, L * 0.75, L], [-70, 50, -30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const rx = TRACK[6].x + hx, ry = TRACK[6].y + hy;
  const pop = 1 + 0.35 * Math.abs(settle(f, b(17), 1, 5));
  const cx = 540, cy = 960, R = lerp(0, 1300, iris);
  const ringR = lerp(50, 220, easeIO(f, b(19) - 4, 10));
  const mask = iris > 0 ? `radial-gradient(circle at ${cx}px ${cy}px, transparent ${R}px, black ${R + 1}px)` : undefined;
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.6, easeIO(fr, 0, 40)), fx: TRACK[6].x, fy: TRACK[6].y});
  const T = [0, b(17), b(18), irisAt];
  const hide = inCredits ? 0 : 1;
  return (
    <AbsoluteFill>
      {iris > 0 && (
        <Frame p={p} cam={() => ({z: 1.0, fx: 540, fy: 960})} bg={C.water2} tag={false}>
          <SVG><Cast f={f} seed={7}><Poster f={f} id="p6" kind="rock" write={0} traceKind="empty" blank marker={ease(f, irisAt + 14, 14)} /></Cast></SVG>
        </Frame>
      )}
      {!done && (
        <AbsoluteFill style={{WebkitMaskImage: mask, maskImage: mask}}>
          <Frame p={p} cam={cam} bg={C.chart} tag={false} overlay={<>
            <Chip x={820} y={1040} label="SAND AND MUD" num="ABOUT 94%" color={C.sand} k={chips} />
            <Chip x={820} y={1136} label="BEDROCK" num="78%" color={C.rock} k={chips} />
            <Chip x={820} y={1232} label="ERROR" num="ABOUT 12%" color={C.salmon} k={err} />
            <WedgeInset x={36} y={990} w={470} h={300} f={f} warm={1} mood={lock < 0.5 ? 'squint' : ring > 0.5 ? 'wide' : 'idle'} look={ring > 0.5 ? 0.8 : 0} cues={[b(16), b(17), b(18)]} />
          </>}>
            <SVG>
              <Cast f={f} seed={6}>
                <Chart f={f} bleed={1} stitches={4} gulfLabel={false} />
                <Floor f={f} act="chart" seed={6} />
                {lock < 1 && <circle cx={rx} cy={ry} r={150} fill={C.gold} opacity={0.2 * (1 - lock)} />}
                <g transform={`translate(${rx} ${ry}) scale(${1.3 * pop})`}><SearchReticle x={0} y={0} f={f} lock={lock} color={C.gold} /></g>
                {ring > 0.01 && <circle cx={TRACK[6].x} cy={TRACK[6].y} r={lerp(320, 80, ring)} fill={C.salmon} opacity={0.22} />}
                {ring > 0.01 && <PendingMark x={TRACK[6].x} y={TRACK[6].y} f={f} r={lerp(320, 80, ring)} color={C.salmon} op={Math.min(1, ring * 2)} />}
                {ring > 0.01 && <g transform={`translate(${TRACK[6].x + 70} ${TRACK[6].y - 60 - 150 * easeIO(f, b(19) - 3, 10)}) rotate(${lerp(-90, 0, ease(f, b(18) + 4, 10)) + 18 * easeIO(f, b(19) - 3, 10)})`}><line x1={0} y1={0} x2={0} y2={-110} stroke={INK} strokeWidth={5} /><path d="M 0 -110 L 80 -90 L 0 -66 Z" fill={C.salmon} stroke={INK} strokeWidth={3} /></g>}
              </Cast>
            </SVG>
          </Frame>
        </AbsoluteFill>
      )}
      <SVG>
        <IllusTag />
        {f >= b(19) - 4 && !done && <circle cx={cx} cy={cy} r={Math.max(R, ringR)} fill="none" stroke={C.salmon} strokeWidth={48} opacity={0.3} />}
        {f >= b(19) - 4 && !done && <circle cx={cx} cy={cy} r={Math.max(R, ringR)} fill="none" stroke={C.salmon} strokeWidth={16} strokeDasharray="28 18" strokeDashoffset={-f * 3} opacity={iris > 0 ? 1 : ease(f, b(19) - 4, 2)} />}
        {iris > 0 && !done && R > ringR && <circle cx={cx} cy={cy} r={R + 7} fill="none" stroke={INK} strokeWidth={4} />}
        <Plate x={540} y={545} size={32} text="BEDROCK · THE HARDER CALL" p={plateSeq(f, T, 0)} />
        <Plate x={540} y={545} size={30} text="ABOUT 12% ERROR · PER NOAA FISHERIES" p={plateSeq(f, T, 1)} />
        <Plate x={540} y={560} size={30} text="HARD TO SURVEY GROUND · COULD HELP TRAWL SURVEYS · PER NOAA" displayLines={['HARD TO SURVEY GROUND', 'COULD HELP TRAWL SURVEYS · PER NOAA']} p={plateSeq(f, T, 2)} />
        <Plate x={540} y={545} size={40} text="A PHOTO TEACHES THE ECHO" p={plateSeq(f, T, 3) * hide} />
      </SVG>
    </AbsoluteFill>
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
  const voice = useVoice();
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f)};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1223Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1223Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1223: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 13.85, 19.35, 28.45, 35.75, 42.1, 44.0].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.water2}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.card} /></Sequence>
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
