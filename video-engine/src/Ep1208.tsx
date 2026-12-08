import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow, tones, FormGradient} from './lib/lighting';
import {VoiceProvider} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {HeldProp, HeldTravel} from './lib/heldidle';
import {IDS} from './Ep1208Ids';
import {SafeMark} from './lib/safemark';
import {FishingBoat} from './lib/vehicles';
import {Gull} from './lib/fauna';
import {Suit} from './lib/people';
import {plateSeq} from './lib/plateseq';

// Two Piers, 2026-12-08. art_direction.json revision 3 (Gate 0D round 3): Wrangell Narrows in steady rain under a warm
// umber lid on olive-pewter water, the rose seam the only pink. SAFEMARK, a red-and-white safe-water mark, rides a CONSTANT
// weather lean and never leans with the margin. Each tally has its own pier and its own boats (tarred dark for November 16th,
// ochre for November 30th) and no boat ever changes piers. The boom's extension touches the far piling with its shackle
// hanging open. The estimate is dashed. The study line is readied, never sounded. The rain never stops.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#15181F', cream: '#F1E6D0', paper: '#4C463F', hi: '#E9C27A', red: '#8A3A2C',
  plum: '#3B2A4A', mauve: '#7A5A7E', apricot: '#F2B27A', chugach: '#5A4A6E', snowcap: '#D9D3E6', lady: '#3A3048',
  roof: '#6E6A72', parapet: '#4A4650', amber: '#F6B54A', slate: '#8B98A6', oxblood: '#7A2E36', green: '#6F9A63',
  band: '#EFE7CF', mint: '#8FE3C2', graphite: '#2A2D33', tangerine: '#FF6A2B', laminate: '#E6D9BE', wire: '#A9ADB2',
  wall: '#9FB3AA', asphalt: '#3A3A40', steel: '#B8BCC0', form: '#F1EAD6', skin: '#C98E64',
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
const win = (f: number, a: number, b = 1e9) => clamp01((f - a) / 6) * clamp01((b - f) / 6);
const snapO = (f: number, a: number, d = 12) => {
  const t = clamp01((f - a) / d);
  if (t <= 0) return 0;
  return 1 - Math.pow(1 - t, 3) * Math.cos(t * 6.2);
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'hot' | 'red';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  hot: {fill: C.hi, fg: INK, edge: INK},
  red: {fill: C.red, fg: C.cream, edge: INK},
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
({text, x, y, size = 24, fill = C.cream, ink = INK, rot = 0, op = 1}) => {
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
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.paper, grade = {}, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.cream} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.cream}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.04} vignette={grade.vignette ?? 0.16} grain={0.05} warmth={grade.warmth ?? 0.04} />
    </AbsoluteFill>
  );
};


// ------------------------------------------------------------------ the shared world: Wrangell Narrows in steady rain
const T = {
  lid: '#4C463F', lidHi: '#5E574E', seam: '#B9A3A8', peak: '#2E2C28', snow: '#DCD8D2', conifer: '#1F2622', coniferL: '#2E3A32',
  water: '#74716A', waterD: '#5A5850', sheen: '#8A877D', rain: '#CFCBC2', piling: '#3A2F2A', plank: '#6A5A48', plankD: '#4A3E32',
  tar: '#2A2826', stripe: '#E9E1D0', ochre: '#8A6A3E', clap: '#D8D2C6', clapD: '#B4AC9E', roofRed: '#6E3A30', range: '#E8F0F4', bulb: '#F3E9C8',
  cream: '#F1E6D0', flat: '#5B4B3A', log: '#6B5340', logD: '#4A3828', chain: '#2B2B2B',
};

/** the rain lid: an umber-grey sky graded to a thin rose seam, cloud bands drifting. */
const Lid: React.FC<{f: number; y1: number; px?: number}> = ({f, y1, px = 0}) => (
  <g data-band="ok">
    <defs>
      <linearGradient id="lidG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3E3934" /><stop offset="0.7" stopColor={T.lid} /><stop offset="0.93" stopColor="#8E7C7E" /><stop offset="1" stopColor={T.seam} />
      </linearGradient>
    </defs>
    <rect x={-80} y={-60} width={1240} height={y1 + 60} fill="url(#lidG)" />
    {[0, 1, 2, 3, 4].map((i) => {
      const cx = ((i * 330 + f * (0.5 + 0.15 * i) + px) % 1500) - 200;
      return <ellipse key={i} cx={cx} cy={80 + i * 70} rx={260 + 40 * (i % 2)} ry={26 + 6 * i} fill={i % 2 ? T.lidHi : '#463F39'} opacity={0.55} />;
    })}
  </g>
);

/** Devil's Thumb over the Coast Mountains, far and desaturated. */
const Peaks: React.FC<{y: number; x?: number; s?: number}> = ({y, x = 0, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -100 40 L 60 -60 L 160 -10 L 260 -90 L 360 -20 L 470 -70 L 560 0 L 640 -40 L 700 -140 L 722 -230 L 740 -150 L 790 -60 L 900 -110 L 1000 -30 L 1180 -80 L 1180 60 L -100 60 Z" fill={T.peak} stroke={INK} strokeWidth={4} opacity={0.92} />
    <path d="M 700 -140 L 722 -230 L 740 -150 Z M 250 -82 L 262 -90 L 280 -70 Z M 460 -64 L 470 -70 L 490 -50 Z M 890 -104 L 900 -110 L 920 -86 Z" fill={T.snow} opacity={0.9} />
    <path d="M 712 -170 L 718 -120 M 730 -190 L 734 -150" stroke={T.snow} strokeWidth={3} opacity={0.7} />
  </g>
);

/** a bank of spruce along a line, receding (s0 near to s1 far). */
const Spruces: React.FC<{x0: number; y0: number; x1: number; y1: number; s0: number; s1: number; n: number; f: number; seed?: number}> =
({x0, y0, x1, y1, s0, s1, n, f, seed = 0}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const k = n === 1 ? 0 : i / (n - 1);
      const kk = 1 - k;
      const x = lerp(x1, x0, kk) + 18 * (h01(i, seed) - 0.5), y = lerp(y1, y0, kk);
      const s = lerp(s1, s0, kk) * (0.8 + 0.4 * h01(i + 3, seed));
      const sway = 1.5 * Math.sin(f / 31 + i);
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${sway})`}>
          <path d="M 0 -170 L 34 -96 L 20 -96 L 52 -36 L 32 -36 L 66 22 L -66 22 L -32 -36 L -52 -36 L -20 -96 L -34 -96 Z" fill={T.conifer} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 0 -170 L -34 -96 L -20 -96 L -52 -36 L -32 -36 L -66 22 L -10 22 Z" fill={T.coniferL} opacity={0.7} />
        </g>
      );
    })}
  </g>
);

/** channel water from y0 down: olive-pewter, ripple lines, the seam's reflection. */
const Water: React.FC<{f: number; y0: number; drift?: number}> = ({f, y0, drift = 1}) => (
  <g data-band="ok">
    <defs>
      <linearGradient id="wG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={T.sheen} /><stop offset="0.25" stopColor={T.water} /><stop offset="1" stopColor={T.waterD} />
      </linearGradient>
    </defs>
    <rect x={-80} y={y0} width={1240} height={1980 - y0} fill="url(#wG)" />
    <rect x={-80} y={y0} width={1240} height={14} fill={T.seam} opacity={0.35} />
    {Array.from({length: 26}).map((_, i) => {
      const yy = y0 + 18 + Math.pow(i / 25, 1.6) * (1960 - y0);
      const w = 60 + i * 9;
      const xx = ((i * 197 + f * drift * (0.6 + i * 0.05)) % 1300) - 120;
      return <path key={i} d={`M ${xx} ${yy} q ${w / 2} -${3 + i * 0.2} ${w} 0`} stroke={i % 3 ? T.sheen : '#9E9A8F'} strokeWidth={2 + i * 0.12} fill="none" opacity={0.55} />;
    })}
  </g>
);

/** steady rain at one speed and slant (two calls give two planes). */
const Rain: React.FC<{f: number; n?: number; seed?: number; len?: number; sp?: number; op?: number}> = ({f, n = 70, seed = 1, len = 34, sp = 26, op = 0.5}) => (
  <g data-band="ok" opacity={op}>
    {Array.from({length: n}).map((_, i) => {
      const x = h01(i, seed) * 1240 - 80, y0 = h01(i + 7, seed) * 2000;
      const y = ((y0 + f * sp) % 2000) - 40;
      return <line key={i} x1={x + (y / 2000) * 60} y1={y} x2={x + (y / 2000) * 60 - 8} y2={y + len} stroke={T.rain} strokeWidth={2.2} strokeLinecap="round" />;
    })}
  </g>
);

/** rain rings on the water near the camera */
const Rings: React.FC<{f: number; y0: number; y1: number; n?: number; seed?: number}> = ({f, y0, y1, n = 14, seed = 2}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const ph = ((f + i * 13) % 40) / 40;
      const x = h01(i, seed) * 1080, y = lerp(y0, y1, h01(i + 5, seed));
      return <ellipse key={i} cx={x} cy={y} rx={6 + 26 * ph} ry={2 + 7 * ph} fill="none" stroke={T.rain} strokeWidth={2} opacity={0.6 * (1 - ph)} />;
    })}
  </g>
);

/** a wooden pier seen in perspective from (x0,y0) near to (x1,y1) far, with pilings and a range light at the far head. */
const Pier: React.FC<{f: number; x0: number; y0: number; x1: number; y1: number; w0?: number; w1?: number; light?: boolean}> =
({f, x0, y0, x1, y1, w0 = 120, w1 = 30, light = true}) => {
  const L = (k: number) => ({x: lerp(x0, x1, k), y: lerp(y0, y1, k), w: lerp(w0, w1, k)});
  const a = L(0), b = L(1);
  const blink = 0.55 + 0.45 * Math.max(0, Math.sin(f / 9));
  return (
    <g>
      {Array.from({length: 9}).map((_, i) => {
        const p = L(i / 8);
        return [-1, 1].map((sd) => (
          <g key={`${i}${sd}`}>
            <rect x={p.x + sd * p.w / 2 - p.w * 0.06} y={p.y - p.w * 0.1} width={p.w * 0.12} height={p.w * 0.5} fill={T.piling} stroke={INK} strokeWidth={Math.max(1.5, p.w * 0.03)} />
          </g>
        ));
      })}
      <path d={`M ${a.x - a.w / 2} ${a.y} L ${b.x - b.w / 2} ${b.y} L ${b.x + b.w / 2} ${b.y} L ${a.x + a.w / 2} ${a.y} Z`} fill={T.plank} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {Array.from({length: 14}).map((_, i) => {
        const p = L(i / 13);
        return <line key={i} x1={p.x - p.w / 2} y1={p.y} x2={p.x + p.w / 2} y2={p.y} stroke={T.plankD} strokeWidth={Math.max(1, p.w * 0.025)} />;
      })}
      <path d={`M ${a.x - a.w / 2} ${a.y} L ${a.x + a.w / 2} ${a.y} L ${a.x + a.w / 2} ${a.y + a.w * 0.12} L ${a.x - a.w / 2} ${a.y + a.w * 0.12} Z`} fill={T.plankD} stroke={INK} strokeWidth={3} />
      {light && (
        <g transform={`translate(${b.x} ${b.y})`}>
          <rect x={-4} y={-b.w * 2.2} width={8} height={b.w * 2.2} fill={T.piling} stroke={INK} strokeWidth={2.5} />
          <circle cx={0} cy={-b.w * 2.3} r={b.w * 0.42} fill={T.range} stroke={INK} strokeWidth={2.5} />
          <circle cx={0} cy={-b.w * 2.3} r={b.w * 1.4} fill={T.range} opacity={0.18 * blink} />
        </g>
      )}
    </g>
  );
};

/** a painted sign board on two posts, sized to its lines. */
const SignBoard: React.FC<{x: number; y: number; lines: string[]; size?: number; tilt?: number; op?: number}> = ({x, y, lines, size = 30, tilt = 0, op = 1}) => {
  const w = Math.max(...lines.map((l) => monoW(l, size))) + 40;
  const h = lines.length * (size + 12) + 18;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} opacity={op}>
      <rect x={-w / 2 + 14} y={0} width={10} height={70} fill={T.piling} stroke={INK} strokeWidth={3} />
      <rect x={w / 2 - 24} y={0} width={10} height={70} fill={T.piling} stroke={INK} strokeWidth={3} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={5} fill={T.cream} stroke={INK} strokeWidth={4.5} />
      <rect x={-w / 2 + 6} y={-h + 6} width={w - 12} height={8} fill="#fff" opacity={0.35} />
      {lines.map((l, i) => (
        <text key={i} x={0} y={-h + 12 + (size + 12) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={INK}>{l}</text>
      ))}
    </g>
  );
};

/** a row of moored seiners along a pier side, receding from near (k 0) to far (k 1). */
const Moored: React.FC<{f: number; n: number; x0: number; y0: number; x1: number; y1: number; s0: number; s1: number; hull: string; facing?: 1 | -1; lamps?: number; seed?: number; stripe?: boolean}> =
({f, n, x0, y0, x1, y1, s0, s1, hull, facing = 1, lamps = -1, seed = 0, stripe = false}) => (
  <g>
    {Array.from({length: n}).map((_, j) => {
      const i = n - 1 - j; // draw far first
      const k = n === 1 ? 0 : i / (n - 1);
      const x = lerp(x0, x1, k), y = lerp(y0, y1, k), s = lerp(s0, s1, k);
      const lit = lamps >= 0 && i < lamps;
      return (
        <g key={i}>
          <ContactShadow cx={x} cy={y + 4} rx={170 * s} ry={12 * s} opacity={0.3} />
          <FishingBoat x={x} y={y} scale={s} f={f + i * 17 + seed} facing={facing} heave={0.7} hull={hull} />
          {stripe && <path d={`M ${x - 140 * s * facing} ${y - 52 * s} L ${x + 150 * s * facing} ${y - 60 * s}`} stroke={T.stripe} strokeWidth={5 * s} opacity={0.9} />}
          {lit && <circle cx={x + 84 * s * facing} cy={y - 104 * s} r={26 * s} fill="#FFF8E8" opacity={0.85} />}
          {lit && <circle cx={x + 84 * s * facing} cy={y - 104 * s} r={70 * s} fill="#FFF8E8" opacity={0.18} />}
        </g>
      );
    })}
  </g>
);

/** wet pier planks and a cleat with coiled line in the near plane under the caption. */
const NearPlanks: React.FC<{f: number; y?: number}> = ({f, y = 1490}) => (
  <g data-band="ok">
    <rect x={-80} y={y} width={1240} height={1980 - y} fill={T.plankD} />
    {Array.from({length: 7}).map((_, i) => (
      <g key={i}>
        <rect x={-80} y={y + 10 + i * 64} width={1240} height={56} fill={i % 2 ? T.plank : '#5E5040'} stroke={INK} strokeWidth={4} />
        <path d={`M ${120 + i * 90} ${y + 20 + i * 64} q 40 6 90 0`} stroke="#8A7A66" strokeWidth={3} fill="none" opacity={0.6} />
      </g>
    ))}
    <g transform={`translate(840 ${y + 70})`}>
      <ContactShadow cx={0} cy={30} rx={90} ry={14} opacity={0.35} />
      <path d="M -70 20 Q -70 -10 -40 -10 L 40 -10 Q 70 -10 70 20 Z" fill="#3E3A36" stroke={INK} strokeWidth={5} />
      <rect x={-12} y={-30} width={24} height={30} fill="#3E3A36" stroke={INK} strokeWidth={4} />
      {[0, 1, 2].map((i) => <ellipse key={i} cx={-150} cy={20 - i * 9} rx={70 - i * 12} ry={22 - i * 3} fill="none" stroke="#C9B48A" strokeWidth={9} />)}
      {[0, 1, 2].map((i) => <ellipse key={`o${i}`} cx={-150} cy={20 - i * 9} rx={70 - i * 12} ry={22 - i * 3} fill="none" stroke={INK} strokeWidth={2} />)}
    </g>
    {Array.from({length: 8}).map((_, i) => {
      const ph = ((f + i * 9) % 30) / 30;
      return <ellipse key={`r${i}`} cx={80 + i * 130} cy={y + 40 + (i % 3) * 120} rx={4 + 16 * ph} ry={2 + 5 * ph} fill="none" stroke={T.rain} strokeWidth={2} opacity={0.6 * (1 - ph)} />;
    })}
  </g>
);


/** the near plane as water: a mooring line and bull kelp swaying, under the caption. */
const NearKelp: React.FC<{f: number; y?: number}> = ({f, y = 1490}) => (
  <g data-band="ok">
    <rect x={-80} y={y} width={1240} height={1980 - y} fill={T.waterD} />
    {Array.from({length: 9}).map((_, i) => <path key={i} d={`M -80 ${y + 30 + i * 48} q 300 -10 600 0 t 640 0`} stroke={T.sheen} strokeWidth={3} fill="none" opacity={0.45} transform={`translate(${(f * (0.6 + i * 0.1)) % 120 - 60} 0)`} />)}
    {[120, 380, 760, 960].map((x, i) => {
      const sw = 10 * Math.sin(f / 22 + i);
      return (
        <g key={x}>
          <path d={`M ${x} ${y + 400} Q ${x + sw} ${y + 200} ${x + 2 * sw} ${y + 40}`} stroke="#5C4A2A" strokeWidth={7} fill="none" />
          <ellipse cx={x + 2 * sw} cy={y + 34} rx={20} ry={16} fill="#6B5530" stroke={INK} strokeWidth={3} />
          {[-1, 1].map((d) => <path key={d} d={`M ${x + 2 * sw} ${y + 34} q ${d * 60} ${-10 + 6 * Math.sin(f / 15 + d)} ${d * 120} 10`} stroke="#7A6436" strokeWidth={9} fill="none" strokeLinecap="round" />)}
        </g>
      );
    })}
    <path d={`M -80 ${y + 120} Q 540 ${y + 200 + 8 * Math.sin(f / 20)} 1160 ${y + 90}`} stroke="#C9B48A" strokeWidth={10} fill="none" />
  </g>
);

/** a hanging tag on a chain that turns face-out (turn 0 edge-on .. 1 face-out with overshoot). */
const ChainTag: React.FC<{x: number; y: number; lines: string[]; turn: number; f: number; size?: number}> = ({x, y, lines, turn, f, size = 24}) => {
  const w = Math.max(...lines.map((l) => monoW(l, size))) + 30;
  const h = lines.length * (size + 8) + 16;
  const sc = Math.max(0.06, turn);
  const sway = 4 * Math.sin(f / 15 + x * 0.02);
  return (
    <g transform={`translate(${x} ${y}) rotate(${sway})`}>
      <line x1={0} y1={0} x2={0} y2={22} stroke={T.chain} strokeWidth={4} />
      <g transform={`translate(0 22) scale(${sc} 1)`}>
        <rect x={-w / 2} y={0} width={w} height={h} rx={6} fill={T.cream} stroke={INK} strokeWidth={4} />
        <circle cx={0} cy={10} r={4} fill={INK} />
        {sc > 0.5 && lines.map((l, i) => (
          <text key={i} x={0} y={14 + (size + 8) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={INK}>{l}</text>
        ))}
      </g>
    </g>
  );
};

/** a floating log boom from (x0,y) of length L, rolling on the swell; `open` draws the unpinned shackle at the far end. */
const Boom: React.FC<{f: number; x0: number; y: number; L: number; ang?: number; s?: number; open?: boolean}> = ({f, x0, y, L, ang = 0, s = 1, open = true}) => {
  const n = Math.max(1, Math.round(L / (110 * s)));
  const seg = L / n;
  return (
    <g transform={`translate(${x0} ${y}) rotate(${ang})`}>
      <ContactShadow cx={L / 2} cy={14 * s} rx={L * 0.55} ry={10 * s} opacity={0.25} />
      <line x1={0} y1={-4 * s} x2={L} y2={-4 * s} stroke={T.chain} strokeWidth={5 * s} strokeDasharray={`${10 * s} ${6 * s}`} />
      {Array.from({length: n}).map((_, i) => {
        const bob = 3 * s * Math.sin(f / 14 + i * 0.9);
        return (
          <g key={i} transform={`translate(${i * seg + seg / 2} ${bob})`}>
            <rect x={-seg / 2 + 4 * s} y={-16 * s} width={seg - 8 * s} height={30 * s} rx={15 * s} fill={T.log} stroke={INK} strokeWidth={4 * s} />
            <rect x={-seg / 2 + 10 * s} y={-12 * s} width={seg - 22 * s} height={7 * s} rx={3 * s} fill="#8C7056" opacity={0.7} />
            <ellipse cx={seg / 2 - 6 * s} cy={-1 * s} rx={6 * s} ry={13 * s} fill={T.logD} stroke={INK} strokeWidth={2.5 * s} />
          </g>
        );
      })}
      {open && (
        <g transform={`translate(${L + 6 * s} ${-2 * s}) rotate(${20 + 8 * Math.sin(f / 12)})`}>
          <path d={`M 0 0 L ${14 * s} 0 Q ${30 * s} 0 ${30 * s} ${16 * s} Q ${30 * s} ${32 * s} ${14 * s} ${32 * s} L 0 ${32 * s}`} fill="none" stroke={T.chain} strokeWidth={6 * s} strokeLinecap="round" />
          <line x1={-4 * s} y1={-6 * s} x2={-4 * s} y2={40 * s} stroke={T.chain} strokeWidth={4 * s} strokeDasharray={`${4 * s} ${4 * s}`} opacity={0.6} />
        </g>
      )}
    </g>
  );
};


/** a rain squall: a dense band of slanted rain sweeping across the frame from right to left over [a, a + d]. */
const Squall: React.FC<{f: number; a: number; d?: number; seed?: number}> = ({f, a, d = 26, seed = 7}) => {
  const k = (f - a) / d;
  if (k < 0 || k > 1) return null;
  const cx = lerp(1500, -420, k);
  return (
    <g data-band="ok" opacity={0.9 * Math.sin(Math.PI * k)}>
      <defs><linearGradient id={`sq${seed}`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={T.rain} stopOpacity={0} /><stop offset="0.5" stopColor={T.rain} stopOpacity={0.2} /><stop offset="1" stopColor={T.rain} stopOpacity={0} /></linearGradient></defs>
      <rect x={cx - 260} y={-60} width={520} height={2040} fill={`url(#sq${seed})`} />
      {Array.from({length: 120}).map((_, i) => {
        const x = cx - 260 + h01(i, seed) * 520, y = h01(i + 3, seed) * 1960 - 40 + f * 30 % 60;
        return <line key={i} x1={x} y1={y} x2={x - 16} y2={y + 70} stroke="#E4E0D8" strokeWidth={3.2} strokeLinecap="round" opacity={0.85} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ S1: two piers at water level
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t1 = b(1), t2 = b(2), t3 = b(3);
  // the camera travels down-channel from the first pier to the second on 'four'
  const tr = easeIO(f, t2 - 4, 22);
  const shift = -1180 * tr;
  const gullUp = Easing.out(Easing.quad)(clamp01((f - t3 + 4) / 22));
  const cam = (fr: number): Cam => ({z: 1.02 + 0.04 * clamp01(fr / Math.max(1, dur)), fx: 540 + 8 * Math.sin(fr / 40), fy: 960});
  const T16 = [t1 - 1, t3];
  return (
    <Frame p={p} cam={cam} bg={T.lid} grade={{warmth: 0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} text="UNANIMOUS, THEN SPLIT" y={600} size={46} tone="hot" p={plateSeq(f, T16, 0)} />
      <Plate x={540} text="PETERSBURG ASSEMBLY · DATA CENTER PAUSE" y={600} size={30} tone="dark" p={plateSeq(f, T16, 1)} />
    </>}>
      <SVG>
        <Lid f={f} y1={720} px={shift * 0.15} />
        <g transform={`translate(${shift * 0.12} 0)`}><Peaks y={640} x={-60} s={1.1} /><Peaks y={650} x={1120} s={1.05} /></g>
        <Water f={f} y0={700} />
        <g transform={`translate(${shift * 0.55} 0)`}>
          <Spruces x0={-120} y0={720} x1={2400} y1={720} s0={0.42} s1={0.42} n={46} f={f} seed={3} />
        </g>
        {/* station A: the NOVEMBER 16TH pier, seven tarred dark boats along one side */}
        <g transform={`translate(${shift} 0)`}>
          <Pier f={f} x0={300} y0={1270} x1={560} y1={760} w0={150} w1={32} />
          <Moored f={f} n={7} x0={520} y0={1220} x1={640} y1={790} s0={0.95} s1={0.2} hull={T.tar} stripe facing={-1} seed={0} />
          <SignBoard x={200} y={1250} lines={['NOVEMBER 16TH', '7 TO 0']} size={36} tilt={-3} />
        </g>
        {/* station B: the separate NOVEMBER 30TH pier, four ochre boats on one side and three on the other */}
        <g transform={`translate(${shift + 1180} 0)`}>
          <Pier f={f} x0={540} y0={1280} x1={560} y1={760} w0={150} w1={30} />
          <Moored f={f} n={4} x0={330} y0={1190} x1={500} y1={790} s0={0.9} s1={0.2} hull={T.ochre} facing={1} seed={40} />
          <Moored f={f} n={3} x0={760} y0={1190} x1={610} y1={800} s0={0.9} s1={0.25} hull={T.ochre} facing={-1} seed={80} />
          <SignBoard x={540} y={1262} lines={['NOVEMBER 30TH', '4 TO 3', 'PER THE PETERSBURG PILOT']} size={30} />
          <g transform={`translate(${640 + 360 * gullUp} ${1118 - 520 * gullUp})`}>
            <Gull x={0} y={0} scale={1.6} f={f} mode={gullUp > 0.02 ? 'fly' : 'perch'} facing={1} />
          </g>
        </g>
        {/* the safe-water mark in the near water at the harbor approach, its lean constant */}
        <g transform={`translate(${shift * 0.72} 0)`}>
          <HeldProp f={f} px={830} py={1290} w={200} h={420} seed={11} kind="float" sheen={0}>
            <SafeMark f={f} x={lerp(1130, 830, Easing.out(Easing.cubic)(clamp01(f / 26)))} y={1290} s={1.08} lean={6} emotion="curious" look={-0.5} cues={[t1 + 4, t2, t3]} />
          </HeldProp>
          <Lab text="ORDINANCE 2026-24A" x={lerp(1130, 830, Easing.out(Easing.cubic)(clamp01(f / 26)))} y={1310} size={20} fill={T.cream} op={1 - clamp01(tr * 3)} />
        </g>
        <Rings f={f} y0={1180} y1={1320} />
        {/* a swell from a passing boat rolls in toward the camera as the gull lifts */}
        {f > t3 - 8 && f < t3 + 30 && (() => { const k = clamp01((f - t3 + 8) / 34); const yy = lerp(900, 1360, k); return (
          <g opacity={1 - k * 0.6}><path d={`M -60 ${yy} Q 270 ${yy - 30} 540 ${yy} T 1140 ${yy}`} stroke={T.rain} strokeWidth={18 + 30 * k} fill="none" opacity={0.75} /><path d={`M -60 ${yy + 26} Q 270 ${yy} 540 ${yy + 26} T 1140 ${yy + 26}`} stroke={T.waterD} strokeWidth={30 + 30 * k} fill="none" opacity={0.6} /></g>); })()}
        <Rain f={f} n={60} seed={4} sp={30} op={0.45} />
        <Rain f={f} n={40} seed={9} len={52} sp={44} op={0.6} />
        <Squall f={f} a={-4} d={30} seed={7} />
        <NearPlanks f={f} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the first draft, one short boom across the cannery slip
const Cannery: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={-40} y={430} width={760} height={560} fill={T.clap} stroke={INK} strokeWidth={6} />
    {Array.from({length: 22}).map((_, i) => <line key={i} x1={-40} y1={452 + i * 25} x2={720} y2={452 + i * 25} stroke={T.clapD} strokeWidth={3} />)}
    <path d="M -60 440 L 340 300 L 740 440 Z" fill="#5A4A44" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -60 440 L 740 440" stroke={T.roofRed} strokeWidth={14} />
    {[60, 220, 380, 540].map((x) => (
      <g key={x}>
        <rect x={x} y={520} width={90} height={110} fill="#2A2A2E" stroke={INK} strokeWidth={5} />
        <path d={`M ${x + 45} 520 V 630 M ${x} 575 H ${x + 90}`} stroke={T.clapD} strokeWidth={4} />
        <path d={`M ${x + 8} 528 L ${x + 30} 528 L ${x + 8} 560 Z`} fill="#fff" opacity={0.12} />
      </g>
    ))}
    <rect x={420} y={760} width={200} height={230} fill="#3A3436" stroke={INK} strokeWidth={5} />
    {Array.from({length: 7}).map((_, i) => <rect key={i} x={-20 + i * 110} y={990} width={26} height={60} fill={T.piling} stroke={INK} strokeWidth={4} />)}
    <rect x={-40} y={975} width={760} height={22} fill={T.plank} stroke={INK} strokeWidth={4} />
    {Array.from({length: 4}).map((_, i) => {
      const ph = ((f + i * 23) % 50) / 50;
      return <line key={i} x1={40 + i * 180} y1={990 + ph * 50} x2={40 + i * 180} y2={998 + ph * 50} stroke={T.rain} strokeWidth={3} opacity={1 - ph} />;
    })}
  </g>
);

const Barge: React.FC<{x: number; y: number; f: number; s?: number}> = ({x, y, f, s = 1}) => (
  <g transform={`translate(${x} ${y + 3 * Math.sin(f / 13)}) scale(${s})`}>
    <ContactShadow cx={0} cy={10} rx={230} ry={14} opacity={0.3} />
    <path d="M -220 -40 L 220 -40 L 200 10 L -200 10 Z" fill="#4E5A5E" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-210} y={-52} width={420} height={14} fill="#6B777A" stroke={INK} strokeWidth={4} />
    <rect x={80} y={-150} width={110} height={98} rx={6} fill={T.clap} stroke={INK} strokeWidth={5} />
    <rect x={96} y={-134} width={78} height={34} fill="#2A2A2E" stroke={INK} strokeWidth={3} />
    <rect x={-160} y={-96} width={170} height={44} fill={T.ochre} stroke={INK} strokeWidth={4} />
    <circle cx={130} cy={-170} r={6} fill={T.range} opacity={0.6 + 0.4 * Math.sin(f / 7)} />
  </g>
);

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t4 = b(4), t5 = b(5), t6 = b(6), t7 = b(7);
  const bx = lerp(1500, 960, clamp01(f / 30)) + 10 * snapO(f, t5, 14) * (f > t5 ? -1 : 0);
  const turns = [t5, t6, t7].map((t) => clamp01(snapO(f, t - 4, 14)));
  const cam = (fr: number): Cam => ({z: lerp(1.08, 1.0, easeIO(fr, 0, Math.max(1, dur))), fx: lerp(600, 520, clamp01(fr / dur)), fy: 980});
  return (
    <Frame p={p} cam={cam} bg={T.lid} grade={{warmth: 0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} text="FIRST READING · 5 TO 1 · NOVEMBER 2ND" y={600} size={32} tone="dark" p={ease(f, t4, 6) * (1 - clamp01((f - t7 - 20) / 6))} />
    </>}>
      <SVG>
        <Lid f={f} y1={520} />
        <Peaks y={470} x={300} s={0.7} />
        <Spruces x0={600} y0={560} x1={1200} y1={560} s0={0.6} s1={0.5} n={10} f={f} seed={5} />
        <Water f={f} y0={980} drift={0.5} />
        <Spruces x0={740} y0={990} x1={1200} y1={990} s0={0.9} s1={0.8} n={6} f={f} seed={31} />
        <SafeMark f={f} x={930} y={1010} s={0.42} lean={6} emotion="curious" look={-0.8} cues={[t5, t7]} />
        <Cannery f={f} />
        {/* the worker on the slip deck by the boom's pivot, getting ready */}
        <g transform={`translate(0 ${2.5 * Math.sin(f / 7.6)}) rotate(${1.4 * Math.sin(f / 24)} 150 975)`}><Suit f={f} x={150} y={975} s={0.72} seed={4} cues={[t4, t5, t7]} coat="#5E3B2E" talk={1} facing={1} face={false} reach={0.6 * easeIO(f, t5 - 6, 14) * (1 - easeIO(f, t7 + 10, 14))} /></g>
        {/* the one short boom across the slip, its chain carrying three tags, far shackle resting open */}
        <HeldProp f={f} px={540} py={1060} w={760} h={60} seed={2} kind="float" sheen={0}>
          <Boom f={f} x0={150} y={1060} L={760} s={1} open />
        </HeldProp>
        <rect x={900} y={980} width={34} height={150} fill={T.piling} stroke={INK} strokeWidth={4} />
        <ChainTag x={225} y={1070} lines={['GRID CAPACITY']} turn={turns[0]} f={f} size={30} />
        <ChainTag x={540} y={1070} lines={['GENERATORS', 'OUTAGES EXEMPT']} turn={turns[1]} f={f} size={30} />
        <ChainTag x={855} y={1070} lines={['OPEN COOLING']} turn={turns[2]} f={f} size={30} />
        {f < 40 && <path d={`M ${bx + 150} 1305 L ${bx + 520} 1290 L ${bx + 520} 1330 Z`} fill={T.rain} opacity={0.6 * (1 - f / 40)} />}
        <Barge x={bx} y={1300} f={f} s={1.1} />
        <Rings f={f} y0={1120} y1={1320} seed={6} />
        <Rain f={f} n={60} seed={7} sp={30} op={0.45} />
        <Rain f={f} n={30} seed={13} len={52} sp={44} op={0.6} />
        <Squall f={f} a={-2} d={30} seed={8} />
        <NearKelp f={f} y={1495} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: from straight above, the boom widened across the channel
const TopBoat: React.FC<{x: number; y: number; f: number; lit: number; i: number}> = ({x, y, f, lit, i}) => (
  <g transform={`translate(${x} ${y + 2 * Math.sin(f / 15 + i)}) rotate(${1.5 * Math.sin(f / 21 + i)})`}>
    <ContactShadow cx={6} cy={8} rx={34} ry={80} opacity={0.3} />
    <path d="M 0 -78 Q 30 -50 28 30 Q 26 70 0 74 Q -26 70 -28 30 Q -30 -50 0 -78 Z" fill={T.tar} stroke={INK} strokeWidth={4} />
    <path d="M 0 -70 Q 24 -46 22 28" stroke={T.stripe} strokeWidth={3} fill="none" opacity={0.8} />
    <rect x={-16} y={-24} width={32} height={34} rx={4} fill={T.clap} stroke={INK} strokeWidth={3} />
    <circle cx={0} cy={44} r={12} fill="#3A3A3A" stroke={INK} strokeWidth={2.5} />
    <circle cx={0} cy={-8} r={8} fill={lit > 0 ? '#FFF8E8' : '#2A2A2E'} stroke={INK} strokeWidth={2} />
    {lit > 0 && <circle cx={0} cy={-8} r={30} fill="#FFF8E8" opacity={0.25 * lit} />}
  </g>
);

const TopWorker: React.FC<{x: number; y: number; f: number; walk: number}> = ({x, y, f, walk}) => {
  const st = Math.sin(walk * 0.4);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={4} cy={4} rx={30} ry={22} opacity={0.35} />
      <ellipse cx={-14} cy={14 * st} rx={8} ry={12} fill="#2A2E36" stroke={INK} strokeWidth={3} />
      <ellipse cx={14} cy={-14 * st} rx={8} ry={12} fill="#2A2E36" stroke={INK} strokeWidth={3} />
      <ellipse cx={-34} cy={-12 * st} rx={7} ry={11} fill="#C9B070" stroke={INK} strokeWidth={3} />
      <ellipse cx={34} cy={12 * st} rx={7} ry={11} fill="#C9B070" stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={0} rx={30} ry={18} fill="#C9B070" stroke={INK} strokeWidth={4} />
      <path d="M -26 -4 Q 0 -14 26 -4" stroke="#8A7A44" strokeWidth={4} fill="none" />
      <circle cx={0} cy={0} r={15} fill="#A8924E" stroke={INK} strokeWidth={3.5} />
      <path d="M -10 -6 Q 0 -14 10 -6" stroke="#7A5A44" strokeWidth={3} fill="none" />
      <path d="M -24 -12 L 28 -6" stroke="#E9C27A" strokeWidth={4} opacity={0.8} />
      <line x1={22} y1={2} x2={44} y2={8 + 4 * Math.sin(f / 9)} stroke="#C9B070" strokeWidth={8} strokeLinecap="round" />
    </g>
  );
};

const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t8 = b(8), t9 = b(9), t10 = b(10);
  // the worker walks the extension out, then it swings across the channel to the far piling on 'every'
  const walkK = Easing.inOut(Easing.sin)(clamp01((f - t8 + 4) / Math.max(10, t9 - t8 - 4)));
  const sw = easeIO(f, t9 - 8, 18) * 1 + 0.06 * Math.sin(Math.PI * clamp01((f - t9 + 2) / 12)) * (f > t9 ? 1 : 0);
  const ang = lerp(90, 0, Math.min(1.06, sw));
  const tagK = ease(f, t9 + 12, 8);
  const lamps = f < t10 ? 0 : Math.min(7, 1 + Math.floor((f - t10) / 4));
  const cam = (fr: number): Cam => ({z: lerp(1.48, 1.4, easeIO(fr, 0, Math.max(1, dur))), fx: 590, fy: lerp(940, 990, clamp01(fr / dur))});
  const T3 = [t8, t10];
  return (
    <Frame p={p} cam={cam} bg={T.waterD} grade={{warmth: 0.01, vignette: 0.16}} overlay={<>
      <Plate x={540} text="NOVEMBER 16TH · WIDENED 5 TO 2" y={510} size={34} tone="dark" p={plateSeq(f, T3, 0)} />
      <Plate x={540} text="SECOND READING · 7 TO 0" y={510} size={36} tone="hot" p={plateSeq(f, T3, 1)} />
    </>}>
      <SVG>
        <rect x={-80} y={-60} width={1240} height={2040} fill={T.water} data-band="ok" />
        {Array.from({length: 40}).map((_, i) => {
          const y = (i * 53 + f * 0.8) % 2000 - 40;
          return <path key={i} d={`M ${(i * 137) % 1100 - 60} ${y} q 40 -4 80 0 t 80 0`} stroke={T.sheen} strokeWidth={3} fill="none" opacity={0.5} />;
        })}
        {/* current streaks running down the channel */}
        {Array.from({length: 9}).map((_, i) => {
          const y = ((i * 211 + f * 2.2) % 1500) + 300, x = 380 + h01(i, 41) * 520;
          return <path key={`cs${i}`} d={`M ${x} ${y} q 12 60 0 140`} stroke="#B9B4A6" strokeWidth={4} fill="none" opacity={0.35} strokeLinecap="round" />;
        })}
        {/* the two banks seen from above, spruce crowns */}
        {[{x: -80, w: 250}, {x: 990, w: 230}].map((bk, j) => (
          <g key={j}>
            <rect x={bk.x} y={-60} width={bk.w} height={2040} fill={T.flat} data-band="ok" />
            {Array.from({length: 18}).map((_, i) => {
              const cx = bk.x + 30 + h01(i, j + 3) * (bk.w - 60), cy = i * 112 - 20;
              return (
                <g key={i} transform={`translate(${cx} ${cy}) rotate(${(f * 0.2 + i * 40) % 360 * 0})`}>
                  <ContactShadow cx={10} cy={10} rx={50} ry={50} opacity={0.3} />
                  <polygon points={Array.from({length: 16}).map((_, k) => { const r = k % 2 ? 26 : 50; const a = (k / 16) * Math.PI * 2; return `${r * Math.cos(a)},${r * Math.sin(a)}`; }).join(' ')} fill={T.conifer} stroke={INK} strokeWidth={3} />
                  <circle r={12} fill={T.coniferL} />
                </g>
              );
            })}
          </g>
        ))}
        {/* the slip and its dock, the worker, the short boom and its extension */}
        <rect x={170} y={660} width={170} height={190} fill={T.plank} stroke={INK} strokeWidth={5} />
        {Array.from({length: 6}).map((_, i) => <line key={i} x1={170} y1={680 + i * 30} x2={340} y2={680 + i * 30} stroke={T.plankD} strokeWidth={3} />)}
        {(() => {
          // the worker walks the top run to the pivot, then out along the extension, and rides it as it swings
          const kA = clamp01(walkK / 0.45), kB = clamp01((walkK - 0.45) / 0.55);
          const r = 40 + 170 * kB;
          const wx = walkK < 0.45 ? lerp(290, 600, kA) : 600 + r * Math.cos((ang * Math.PI) / 180) + 40 * Math.sin((ang * Math.PI) / 180);
          const wy = walkK < 0.45 ? 770 : 760 + r * Math.sin((ang * Math.PI) / 180) + 22 * (1 - ang / 90);
          const rot = walkK < 0.45 ? 0 : ang - 90 + 90 * (1 - Math.min(1, kB * 4));
          return <g transform={`translate(${wx} ${wy}) rotate(${rot}) scale(2.1)`}><TopWorker x={0} y={0} f={f} walk={walkK > 0 && walkK < 1 ? f * 0.55 : 0} /></g>;
        })()}
        <Boom f={f} x0={340} y={760} L={260} s={0.8} open={false} />
        <g>
          <Boom f={f} x0={600} y={760} L={290} s={0.8} ang={ang} open />
          {tagK > 0.01 && (
            <g transform={`translate(700 ${760 + 128})`} opacity={tagK}>
              <rect x={-215} y={-52} width={430} height={84} rx={6} fill={T.cream} stroke={INK} strokeWidth={4} />
              <text x={0} y={-12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>ALL DATA CENTERS</text>
              <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>NEW BUILDS · EXPANSIONS · REMODELS</text>
            </g>
          )}
        </g>
        <ContactShadow cx={892} cy={770} rx={26} ry={30} opacity={0.35} />
        <rect x={882} y={736} width={30} height={48} fill={T.piling} stroke={INK} strokeWidth={4} />
        {/* the NOVEMBER 16TH pier from above, seven boats along one side */}
        <rect x={170} y={1060} width={420} height={60} fill={T.plank} stroke={INK} strokeWidth={5} />
        {Array.from({length: 10}).map((_, i) => <line key={i} x1={190 + i * 40} y1={1060} x2={190 + i * 40} y2={1120} stroke={T.plankD} strokeWidth={3} />)}
        <rect x={390} y={1000} width={220} height={46} rx={5} fill={T.cream} stroke={INK} strokeWidth={4} />
        <text x={500} y={1031} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>NOVEMBER 16TH</text>
        {Array.from({length: 7}).map((_, i) => {
          const k = i < lamps ? clamp01((f - t10 - i * 4) / 4) : 0;
          return k > 0 ? <rect key={`refl${i}`} x={192 + i * 58} y={1260} width={16} height={330 * k} rx={8} fill="#FFF8E8" opacity={0.35 * k} /> : null;
        })}
        <HeldTravel f={f} x={160} y={1120} w={440} h={180} mode="shadow" seed={3}>
          <g>{Array.from({length: 7}).map((_, i) => (
            <TopBoat key={i} x={200 + i * 58} y={1206} f={f} i={i} lit={i < lamps ? clamp01((f - t10 - i * 4) / 4) : 0} />
          ))}</g>
        </HeldTravel>
        <Rain f={f} n={50} seed={21} len={10} sp={6} op={0.35} />
        {Array.from({length: 16}).map((_, i) => {
          const ph = ((f + i * 11) % 36) / 36;
          return <circle key={i} cx={h01(i, 4) * 1080} cy={h01(i + 2, 4) * 1900} r={4 + 20 * ph} fill="none" stroke={T.rain} strokeWidth={2} opacity={0.5 * (1 - ph)} />;
        })}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the signature pullback, the NOVEMBER 30TH pier and the whole harbor
const Town: React.FC<{f: number; x: number; y: number; s?: number}> = ({f, x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -60 80 Q 120 -40 340 -10 Q 460 10 560 80 Z" fill="#3A4236" stroke={INK} strokeWidth={4} />
    {Array.from({length: 14}).map((_, i) => {
      const hx = -20 + (i % 7) * 70 + (i > 6 ? 30 : 0), hy = 40 - (i > 6 ? 46 : 0) - 10 * Math.sin(i);
      const lit = (i * 7 + Math.floor(f / 60)) % 5 !== 0;
      return (
        <g key={i} transform={`translate(${hx} ${hy})`}>
          <rect x={-18} y={-22} width={36} height={26} fill={i % 3 ? T.clap : '#A8907A'} stroke={INK} strokeWidth={2.5} />
          <path d="M -22 -22 L 0 -38 L 22 -22 Z" fill={i % 2 ? T.roofRed : '#4A4440'} stroke={INK} strokeWidth={2.5} />
          <rect x={-6} y={-14} width={10} height={9} fill={lit ? '#F3E9C8' : '#2A2A2E'} />
        </g>
      );
    })}
  </g>
);

const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t11 = b(11), t12 = b(12), t13 = b(13);
  // a real pullback: tight on the sign, out to the wedge of the harbor, landing on 'next'
  const pk = easeIO(f, t11, Math.max(10, t12 - t11));
  const land = f >= t12 ? Math.exp(-(f - t12) / 6) * Math.sin((f - t12) / 2) * 0.012 : 0;
  const cam = (fr: number): Cam => ({z: lerp(2.6, 1.0, pk) + land, fx: lerp(540, 540, pk), fy: lerp(1180, 960, pk)});
  const T4 = [t11, t12];
  return (
    <Frame p={p} cam={cam} bg={T.lid} grade={{warmth: 0.02, vignette: 0.16}} overlay={<>
      <Plate x={540} text="NOVEMBER 30TH · 4 TO 3 · PER THE PETERSBURG PILOT" y={600} size={28} tone="dark" p={plateSeq(f, T4, 0)} />
      <Plate x={265} text="YES 4 · MEUCCI · MARTIN · VALENTINE · NEWMAN" displayLines={['YES 4', 'MEUCCI · MARTIN', 'VALENTINE · NEWMAN']} y={830} size={26} tone="plate" p={plateSeq(f, T4, 1)} />
      <Plate x={815} text="NO 3 · LYNN · STANTON GREGOR · MARSH" displayLines={['NO 3', 'LYNN · MARSH ·', 'STANTON GREGOR']} y={985} size={26} tone="plate" p={plateSeq(f, T4, 1)} />
    </>}>
      <SVG>
        <Lid f={f} y1={600} />
        <Peaks y={560} x={-20} s={1.0} />
        <Town f={f} x={60} y={600} s={0.9} />
        <Water f={f} y0={640} drift={0.6} />
        <Spruces x0={-60} y0={660} x1={1140} y1={660} s0={0.3} s1={0.3} n={30} f={f} seed={8} />
        {/* the open boom across the channel beyond, shackle unpinned at the far piling */}
        <Boom f={f} x0={60} y={720} L={880} s={0.4} open />
        <rect x={944} y={706} width={12} height={26} fill={T.piling} stroke={INK} strokeWidth={2} />
        {/* the wedge: the pier and its two sides of boats converging toward the vanishing point */}
        <Pier f={f} x0={540} y0={1300} x1={540} y1={780} w0={180} w1={26} />
        <Moored f={f} n={4} x0={310} y0={1240} x1={500} y1={800} s0={1.0} s1={0.2} hull={T.ochre} facing={1} seed={40} />
        <Moored f={f} n={3} x0={780} y0={1240} x1={590} y1={820} s0={1.0} s1={0.26} hull={T.ochre} facing={-1} seed={80} />
        <SignBoard x={540} y={1262} lines={['NOVEMBER 30TH', '4 TO 3', 'PER THE PETERSBURG PILOT']} size={26} op={1 - ease(f, t13, 6)} />
        <SignBoard x={540} y={1262} lines={['NOVEMBER 30TH', 'ADVANCED · 4 TO 3', 'PER THE PETERSBURG PILOT']} size={26} op={ease(f, t13, 6)} />
        {/* the safe-water mark at the apex of the open water, constant lean */}
        <HeldProp f={f} px={540} py={770} w={80} h={170} seed={12} kind="float" sheen={0}>
          <SafeMark f={f} x={540} y={770} s={0.46} lean={6} emotion="curious" swell={2.4} look={lerp(-0.9, 0.9, easeIO(f, t12, 40))} turn={clamp01((f - t12) / 70)} cues={[t12, t13]} />
        </HeldProp>
        <Rings f={f} y0={900} y1={1320} seed={9} />
        <Rain f={f} n={60} seed={14} sp={30} op={0.45} />
        <Rain f={f} n={30} seed={15} len={52} sp={44} op={0.55} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the estimate, drawn dashed on the water
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t14 = b(14), t21 = b(21), t15 = b(15), t16 = b(16);
  const arrow = clamp01((f - t16 + 4) / 9);
  const door = Math.sin(f / 9) * 0.5 + 0.5 * snapO(f, t14, 16);
  const tender = Easing.out(Easing.cubic)(clamp01((f - t21 + 6) / 30));
  const ink = clamp01((f - t15 + 2) / 18);
  const wake = clamp01((f - t15 - 6) / 26);
  const pencil = clamp01((f - t16 + 2) / 20);
  const bulb = 0.75 + 0.25 * Math.sin(f / 5);
  const cam = (fr: number): Cam => ({z: 1.3, fx: lerp(460, 630, easeIO(fr, 0, Math.max(1, dur))), fy: 1010});
  return (
    <Frame p={p} cam={cam} bg={T.lid} grade={{warmth: 0.03, vignette: 0.24}} overlay={<>
      <Plate x={540} text="PETERSBURG UTILITY" y={1250} size={34} tone="dark" p={ease(f, t14, 6) * (1 - clamp01((f - t21 + 2) / 6))} />
      <Plate x={540} text="PROPOSED · FORMER OCEAN BEAUTY CANNERY" y={1180} size={28} tone="plate" p={ease(f, t21, 6) * (1 - clamp01((f - t15 + 2) / 6))} />
    </>}>
      <SVG>
        <Lid f={f} y1={760} />
        <Spruces x0={-80} y0={800} x1={1160} y1={800} s0={0.55} s1={0.5} n={18} f={f} seed={17} />
        <Water f={f} y0={820} drift={0.5} />
        {/* the empty cannery dock pilings at right */}
        {Array.from({length: 6}).map((_, i) => <rect key={i} x={700 + i * 70} y={860 - (i % 2) * 20} width={24} height={160 + (i % 2) * 20} fill={T.piling} stroke={INK} strokeWidth={4} />)}
        {/* the dashed ghost tender at anchor off the pilings, one clear hull silhouette, its figure on a plate of its own */}
        {tender > 0.01 && (
          <g transform={`translate(${lerp(1220, 700, tender)} ${1210 + 4 * Math.sin(f / 13)})`} opacity={0.4 + 0.6 * tender}>
            <path d="M -200 -60 Q -210 -10 -170 14 L 160 14 Q 210 -10 220 -70 L 120 -70 L 100 -130 L -20 -130 L -30 -64 Z" fill={T.cream} fillOpacity={0.24} stroke={T.cream} strokeWidth={6} strokeDasharray="18 11" strokeLinejoin="round" />
            <path d="M -10 -118 L 90 -118 L 104 -76 L -18 -76 Z" fill="none" stroke={T.cream} strokeWidth={4} strokeDasharray="10 8" />
            {[-150, -90, -30, 30, 90, 150].map((hx) => <path key={hx} d={`M ${hx - 30} 10 L ${hx + 30} -56`} stroke={T.cream} strokeWidth={3} opacity={0.45} />)}
            <path d="M -190 18 L 210 18" stroke={T.cream} strokeWidth={4} opacity={0.6} />
            <path d="M -170 26 Q 0 60 170 26" stroke={T.cream} strokeWidth={3} fill="none" opacity={0.3} />
            {[0, 1, 2].map((i) => <path key={`wk${i}`} d={`M 230 ${10 - i * 4} L ${250 + i * 16} ${-10 - i * 10} M 230 ${18 + i * 4} L ${250 + i * 16} ${38 + i * 10}`} stroke={T.cream} strokeWidth={4} strokeDasharray="12 9" opacity={(0.7 - i * 0.18) * tender} />)}
          </g>
        )}
        {ink > 0.01 && (
          <g transform={`translate(${lerp(1220, 700, tender) + 80} 960)`} opacity={ink}>
            <rect x={-monoW('OVER $2 MILLION A YEAR', 26) / 2 - 18} y={-30} width={monoW('OVER $2 MILLION A YEAR', 26) + 36} height={84} rx={6} fill={T.cream} stroke={INK} strokeWidth={4} strokeDasharray="12 6" />
            <text x={0} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>UTILITY ESTIMATE</text>
            <text x={0} y={36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>OVER $2 MILLION A YEAR</text>
            <path d="M -40 54 L -80 120" stroke={T.cream} strokeWidth={3} strokeDasharray="6 5" />
          </g>
        )}
        {/* the dashed wake from the tender to the utility's float */}
        {wake > 0.01 && (
          <path d={`M 570 1160 Q 520 ${1150 + 10 * Math.sin(f / 10)} 560 1100`} fill="none" stroke={T.cream} strokeWidth={5} strokeDasharray="14 10" strokeDashoffset={-f * 2}
            pathLength={1} style={{strokeDasharray: `${0.04} ${0.03}`}} opacity={wake} />
        )}
        {/* the utility's float with its powerhouse shed, bare bulb and tide board */}
        <HeldProp f={f} px={380} py={1100} w={480} h={340} seed={5} kind="float" sheen={0}>
        <g transform={`translate(380 ${1080 + 4 * Math.sin(f / 15)}) rotate(${1.2 * Math.sin(f / 19)})`}>
          <ContactShadow cx={0} cy={16} rx={250} ry={16} opacity={0.35} />
          <rect x={-230} y={-10} width={460} height={34} fill={T.plank} stroke={INK} strokeWidth={5} />
          <rect x={-170} y={-230} width={240} height={220} fill="#4A4E4A" stroke={INK} strokeWidth={5} />
          <path d="M -190 -230 L -50 -300 L 90 -230 Z" fill="#3A3634" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <g transform={`translate(-110 -10) scale(${1 - 0.6 * door} 1)`}>
            <rect x={0} y={-150} width={80} height={150} fill="#2E302E" stroke={INK} strokeWidth={4} />
          </g>
          <line x1={-70} y1={-230} x2={-70 + 6 * Math.sin(f / 11)} y2={-190} stroke={INK} strokeWidth={2} />
          <circle cx={-70 + 6 * Math.sin(f / 11)} cy={-184} r={9} fill={T.bulb} opacity={bulb} stroke={INK} strokeWidth={2} />
          <defs><radialGradient id="bulbG"><stop offset="0" stopColor={T.bulb} stopOpacity={0.55} /><stop offset="1" stopColor={T.bulb} stopOpacity={0} /></radialGradient></defs>
          <circle cx={-70} cy={-184} r={120} fill="url(#bulbG)" opacity={bulb} />
          <rect x={-170} y={-230} width={30} height={220} fill="#2E322E" opacity={0.55} />
          <rect x={40} y={-230} width={30} height={220} fill="#6A706A" opacity={0.5} />
          <Lab text="PETERSBURG UTILITY" x={-50} y={-252} size={16} fill={T.cream} />
          {/* the posted tide board */}
          <g transform={`translate(170 -170) scale(1.35) translate(0 ${-6 * arrow})`}>
            <rect x={-4} y={0} width={8} height={180} fill={T.piling} stroke={INK} strokeWidth={3} />
            <rect x={-95} y={-150} width={190} height={170} rx={4} fill={T.cream} stroke={INK} strokeWidth={4} />
            <text x={0} y={-124} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={INK}>PER THE UTILITY</text>
            <text x={0} y={-100} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={11} fill={INK}>PLANNED RATE INCREASES</text>
            {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-88} y1={-88 + i * 24} x2={88} y2={-88 + i * 24} stroke="#9A9080" strokeWidth={2} />)}
            <line x1={0} y1={-86} x2={0} y2={4} stroke="#9A9080" strokeWidth={2} />
            {[[-86, -146], [86, -146]].map(([px, py], i) => <circle key={i} cx={px} cy={py} r={5} fill={T.roofRed} stroke={INK} strokeWidth={2} />)}
            {[0, 1, 2].map((i) => <path key={`rs${i}`} d={`M ${-60 + i * 50} -84 q 3 ${30 + i * 10} -2 ${60 + i * 10}`} stroke="#B8AE9C" strokeWidth={2} fill="none" opacity={0.5} />)}
            {arrow > 0.01 && (
              <g>
                <path d={`M -60 -84 L -60 ${-84 + 80 * arrow}`} stroke={T.roofRed} strokeWidth={10} strokeLinecap="round" />
                <path d={`M -82 ${-26 + 80 * arrow - 80} L -60 ${-4 + 80 * arrow - 80} L -38 ${-26 + 80 * arrow - 80}`} stroke={T.roofRed} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={arrow} />
              </g>
            )}
            {pencil > 0.01 && (
              <g opacity={pencil}>
                <clipPath id="s5pen"><rect x={0} y={-70} width={10 + 80 * pencil} height={50} /></clipPath>
                <g clipPath="url(#s5pen)">
                  <rect x={4} y={-58} width={monoW('SMALLER', 16) + 12} height={24} rx={3} fill="none" stroke="#5A5A5A" strokeWidth={1.5} strokeDasharray="3 3" />
                  <text x={10 + monoW('SMALLER', 16) / 2} y={-40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill="#5A5A5A">SMALLER</text>
                </g>
                <path d={`M 10 -30 L ${10 + 80 * pencil} -30`} stroke="#5A5A5A" strokeWidth={2} strokeDasharray="5 4" />
                <g transform={`translate(${10 + 80 * pencil} ${-36 - 30 * (1 - pencil)}) rotate(-30)`}>
                  <rect x={0} y={-4} width={44} height={8} fill="#D8A35A" stroke={INK} strokeWidth={2} />
                  <path d="M 0 -4 L -8 0 L 0 4 Z" fill="#3A3A3A" />
                </g>
              </g>
            )}
          </g>
        </g>
        </HeldProp>
        {tender > 0.01 && (
          <g transform={`translate(${lerp(1220, 700, tender)} ${1250 + 4 * Math.sin(f / 13)}) scale(1 -0.55)`} opacity={0.22 * tender}>
            <path d="M -200 -60 Q -210 -10 -170 14 L 160 14 Q 210 -10 220 -70 L 120 -70 L 100 -130 L -20 -130 L -30 -64 Z" fill={T.cream} stroke={T.cream} strokeWidth={4} strokeDasharray="18 11" />
          </g>
        )}
        {Array.from({length: 12}).map((_, i) => (
          <path key={`cl${i}`} d={`M ${-40 + ((i * 290 + f * 1.4) % 1200)} ${1290 + i * 14} l 150 -6`} stroke="#B9B4A6" strokeWidth={4} opacity={0.4} strokeLinecap="round" />
        ))}
        <Rings f={f} y0={1120} y1={1320} seed={18} />
        <Rain f={f} n={70} seed={19} sp={30} op={0.5} />
        <Rain f={f} n={40} seed={20} len={52} sp={44} op={0.6} />
        <NearKelp f={f} />
        {f > t16 - 8 && f < t16 + 40 && (
          <g transform={`translate(${lerp(1150, 480, clamp01((f - t16 + 8) / 40))} ${lerp(520, 500, clamp01((f - t16 + 8) / 40))})`}>
            <Gull x={0} y={0} scale={1.8} f={f} mode="fly" facing={-1} />
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the line readied, unsounded, then the daymark
const Skiff: React.FC<{f: number; x: number; y: number}> = ({f, x, y}) => (
  <g transform={`translate(${x} ${y + 4 * Math.sin(f / 14)}) rotate(${1.5 * Math.sin(f / 17)})`}>
    <ContactShadow cx={0} cy={14} rx={330} ry={18} opacity={0.35} />
    <path d="M -330 -60 L 330 -70 Q 360 -70 340 -30 L 300 20 L -300 20 Q -330 0 -330 -60 Z" fill="#5E6A5E" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M -320 -50 L 320 -60" stroke={T.stripe} strokeWidth={6} />
    <path d="M -300 -40 L 310 -50" stroke="#3E4A3E" strokeWidth={8} opacity={0.7} />
    {[-220, -110, 0, 110, 220].map((rx) => <path key={rx} d={`M ${rx} -46 Q ${rx + 6} -10 ${rx} 12`} stroke="#3E4A3E" strokeWidth={5} opacity={0.6} />)}
    <ellipse cx={40} cy={4} rx={160} ry={8} fill="#8A877D" opacity={0.6} />
  </g>
);

const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t17 = b(17), t18 = b(18), t19 = b(19), t20 = b(20);
  const lift = Easing.out(Easing.cubic)(clamp01((f - t17 + 3) / 18));
  const flips = [t18 - 2, t18 + 14, t18 + 30, t18 + 44].map((t) => clamp01(snapO(f, t, 12)));
  const rest = easeIO(f, t18 + 56, 14);
  // the camera trucks sideways at eye level from the skiff to the channel and the daymark
  const tk = Easing.inOut(Easing.quad)(clamp01((f - t19 + 6) / 36));
  const shift = -1100 * tk;
  const dm = easeIO(f, t20 - 8, 22);
  const turn = clamp01((f - t20) / 60);
  const cam = (fr: number): Cam => ({z: 1.03, fx: 540 + 6 * Math.sin(fr / 37), fy: 960});
  const T6 = [t17, t19];
  return (
    <Frame p={p} cam={cam} bg={T.lid} grade={{warmth: 0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} text="IF ADOPTED · MAY STUDY · REPORT BY JUNE 21ST 2027" displayLines={['IF ADOPTED · MAY STUDY', 'REPORT BY JUNE 21ST 2027']} y={600} size={32} tone="dark" p={plateSeq(f, T6, 0)} />
      <Plate x={540} text="7 TO 0 · 4 TO 3" y={600} size={36} tone="plate" p={plateSeq(f, T6, 1) * (1 - clamp01((f - t20 + 2) / 6))} />
    </>}>
      <SVG>
        <Lid f={f} y1={760} px={shift * 0.15} />
        <g transform={`translate(${shift * 0.12} 0)`}><Peaks y={700} x={200} s={0.8} /></g>
        <Water f={f} y0={780} />
        <g transform={`translate(${shift * 0.5} 0)`}>
          <Spruces x0={-120} y0={800} x1={2400} y1={800} s0={0.5} s1={0.5} n={40} f={f} seed={23} />
        </g>
        {/* station A: the skiff and the manager with the tagged coil, surging on two swells */}
        <g transform={`translate(${shift - 70 * easeIO(f, t17 - 6, 16) - 120 * easeIO(f, t18 - 6, 16)} ${-30 * Math.sin(Math.PI * clamp01((f - t17 + 6) / 16)) - 45 * Math.sin(Math.PI * clamp01((f - t18 + 6) / 16))})`}>
          <Suit f={f} x={330} y={1215} s={1.0} seed={9} cues={[t17, t18, t18 + 30]} coat="#4A5A6A" seated talk={1} reach={Math.max(0, ...[t18 - 2, t18 + 14, t18 + 30, t18 + 44].map((t) => { const q = clamp01((f - t + 10) / 24); return q < 0.17 ? -0.0 : Math.sin(Math.PI * Math.min(1, (q - 0.17) / 0.7)) * (q < 0.87 ? 1 : 1); }))} facing={1} face={false} />
          <Skiff f={f} x={500} y={1220} />
          <HeldProp f={f} px={640} py={1150} w={200} h={80} seed={5} kind="rest" sheen={0}>
            <g transform="translate(640 1150)">
              {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={0} cy={-i * 10} rx={80 - i * 10} ry={24 - i * 3} fill="none" stroke="#C9B48A" strokeWidth={10} />)}
              {[0, 1, 2, 3].map((i) => <ellipse key={`o${i}`} cx={0} cy={-i * 10} rx={80 - i * 10} ry={24 - i * 3} fill="none" stroke={INK} strokeWidth={2} />)}
            </g>
          </HeldProp>
          {[[540, 1000], [690, 950], [860, 1000], [660, 1090]].map(([tx, ty0], i) => (
            <path key={i} d={`M 640 1120 Q ${(640 + tx) / 2} ${ty0 - 60 * flips[i] + 120} ${tx} ${ty0 - 60 * flips[i]}`} stroke="#C9B48A" strokeWidth={5} fill="none" />
          ))}
          <ChainTag x={540} y={1000 - 60 * flips[0]} lines={['NOISE']} turn={flips[0]} f={f} size={34} />
          <ChainTag x={690} y={950 - 60 * flips[1]} lines={['WATER']} turn={flips[1]} f={f} size={34} />
          <ChainTag x={860} y={1000 - 60 * flips[2]} lines={['EMERGENCY', 'SERVICES']} turn={flips[2]} f={f} size={28} />
          <ChainTag x={660} y={1090 - 60 * flips[3]} lines={['ECONOMY']} turn={flips[3]} f={f} size={34} />
        </g>
        {/* station B: the channel, the mark riding as in frame 1, two small piers, the daymark */}
        <g transform={`translate(${shift + 1100} 0)`}>
          <Pier f={f} x0={120} y0={980} x1={260} y1={830} w0={50} w1={14} />
          <Moored f={f} n={7} x0={200} y0={960} x1={270} y1={840} s0={0.22} s1={0.08} hull={T.tar} stripe facing={-1} seed={0} />
          <Pier f={f} x0={420} y0={960} x1={420} y1={830} w0={44} w1={14} />
          <Moored f={f} n={4} x0={360} y0={940} x1={405} y1={840} s0={0.2} s1={0.08} hull={T.ochre} facing={1} seed={40} />
          <Moored f={f} n={3} x0={480} y0={940} x1={440} y1={845} s0={0.2} s1={0.09} hull={T.ochre} facing={-1} seed={80} />
          <HeldProp f={f} px={560} py={1230} w={200} h={420} seed={11} kind="float" sheen={0}>
            <SafeMark f={f} x={560} y={1230} s={1.0} lean={6} emotion="calm" look={0.4} turn={turn} cues={[t19, t20]} />
          </HeldProp>
          <Lab text="ORDINANCE 2026-24A" x={560} y={1250} size={20} fill={T.cream} />
          <g transform={`translate(860 ${1130 + 380 * (1 - dm)})`}>
            <rect x={-12} y={-330} width={24} height={330} fill={T.piling} stroke={INK} strokeWidth={4} />
            <SignBoard x={0} y={-300} lines={['FINAL VOTE', 'DECEMBER 14TH', 'NOT YET LAW']} size={24} />
          </g>
        </g>
        <Rings f={f} y0={1150} y1={1320} seed={24} />
        <Rain f={f} n={60} seed={25} sp={30} op={0.45} />
        <Rain f={f} n={40} seed={26} len={52} sp={44} op={0.6} />
        <NearPlanks f={f} />
      </SVG>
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

export const ep1208Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1208Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1208: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 5.48, 12.21, 18.66, 23.39, 31.89, 43.08].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.paper}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.cream} /></Sequence>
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

