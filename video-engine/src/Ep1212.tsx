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
import {plateSeq} from './lib/plateseq';
import {Gull} from './lib/fauna';
import {TimeCard, Plug, cellCentre, TC, TC_W, TC_H} from './lib/timecard';
import {IDS} from './Ep1212Ids';

// The Card Stays, 2026-12-12. art_direction.json revision 3 (Gates 0B, 0C, 0D round 2 applied). Workforce 2100's
// Juneau brief: AI could take over 15.9 percent of Juneau's work (2,820 jobs' worth), #2 of 30 areas, yet Juneau ranks
// #17 on jobs lost in shrinking occupations. Juneau's work is ONE time card, PUNCHY, which never leaves its slot. A
// faceless gunmetal AI punch lifts 8 of its 50 hour cells (16 percent, the 15.9). One low December sun from frame
// right behind camera, long soft shadows falling left, on every shot. Orange is ONLY the lifted cells.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1C2530', snow: '#EEF2F3', snowD: '#C9D4D8', sky: '#DCE8EE', skyHi: '#C4D7E2', conifer: '#2E4A3E', coniferD: '#1E332B',
  ridge: '#9FB2BC', ridgeD: '#7C929D', water: '#7E9AA3', waterD: '#5F7D88', waterL: '#B7CCD2', float: '#8C9096', floatTop: '#C9CED1',
  cedar: '#7A5638', cedarD: '#553B25', cedarL: '#9C7650', manila: '#E8CF95', cream: '#F2EBDD', orange: '#FF7A2E', gun: '#5A6068', gunL: '#9AA1A8',
  gunD: '#3A3F46', graphite: '#4A4E5A', office: '#4F6D8F', officeD: '#38506B', sea: '#3E9C86', seaD: '#2B7363', seaL: '#7CCAB5', sun: '#FFE3B0',
  lampW: '#FFE9C4', blue: '#3E6E9A', blueprint: '#E9F1F6', shed: '#6E7A80', shedD: '#535D63', roof: '#4C5459', town: '#D8D2C4', townD: '#A99F8C',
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

type Tone = 'plate' | 'dark' | 'hot' | 'sea' | 'blue';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  hot: {fill: C.manila, fg: INK, edge: INK},
  sea: {fill: C.sea, fg: C.cream, edge: INK},
  blue: {fill: C.office, fg: C.cream, edge: INK},
};

/** THE NAMEPLATE: a mono plate sized to its string by arithmetic, clear of the crop lines and the caption band. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; tone?: Tone; p?: number; maxW?: number}> =
({text, displayLines, x = 540, y, size = 34, tone = 'plate', p = 1, maxW = 1020}) => {
  const ls = displayLines ?? [text ?? ''];
  const w = Math.min(maxW, Math.max(...ls.map((l) => monoW(l, size))) + 56);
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
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.26} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={t.fill} stroke={t.edge} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={t.fg}>{l}</text>
      ))}
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.sky, grade = {}, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.cream} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.cream}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.04} vignette={grade.vignette ?? 0.12} grain={0.05} warmth={grade.warmth ?? 0.08} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Juneau from the channel, looking northeast
/** far: sky, Mount Juneau (centre-left) and Mount Roberts (right) under snow; mid: downtown roofline and the low girder
 * Douglas bridge at frame left; the channel. `lift` raises the whole backdrop (crane), `lights` 0..1 bridge lights on. */
const Backdrop: React.FC<{f: number; lift?: number; lights?: number; horizon?: number}> = ({f, lift = 0, lights = 0, horizon = 760}) => {
  const hy = horizon + lift;
  const snowFlakes = Array.from({length: 46}, (_, i) => {
    const x = (h01(i, 1) * 1180 + f * (0.4 + h01(i, 2) * 0.6) * (h01(i, 3) > 0.5 ? 1 : -1) * 0.6) % 1180 - 50;
    const y = (h01(i, 4) * 1920 + f * (1.2 + h01(i, 5) * 1.6)) % 1920;
    return <circle key={i} cx={x} cy={y} r={1.6 + h01(i, 6) * 2.6} fill="#FFFFFF" opacity={0.55 + 0.35 * h01(i, 7)} />;
  });
  const windows = Array.from({length: 34}, (_, i) => i);
  return (
    <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="bdsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.skyHi} />
          <stop offset="0.7" stopColor={C.sky} />
          <stop offset="1" stopColor="#F3ECE0" />
        </linearGradient>
        <linearGradient id="bdwater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.waterL} />
          <stop offset="0.25" stopColor={C.water} />
          <stop offset="1" stopColor={C.waterD} />
        </linearGradient>
      </defs>
      <rect width={1080} height={hy + 40} fill="url(#bdsky)" />
      {/* the low sun's warm glow at frame right */}
      <ellipse cx={1040} cy={hy - 140} rx={420} ry={260} fill={C.sun} opacity={0.35} />
      {/* far ridge haze */}
      <path d={`M-20 ${hy - 120} L120 ${hy - 260} L260 ${hy - 210} L420 ${hy - 330} L560 ${hy - 240} L700 ${hy - 300} L860 ${hy - 200} L1100 ${hy - 260} V${hy} H-20 Z`} fill={C.ridge} opacity={0.6} />
      {/* Mount Juneau, centre-left */}
      <path d={`M120 ${hy} L330 ${hy - 430} L380 ${hy - 470} L430 ${hy - 420} L620 ${hy} Z`} fill={C.conifer} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M330 ${hy - 430} L380 ${hy - 470} L430 ${hy - 420} L405 ${hy - 360} L380 ${hy - 395} L350 ${hy - 350} Z`} fill={C.snow} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => (
        <path key={`jc${i}`} d={`M${300 + i * 40} ${hy - 300 + i * 50} l18 50 l-26 40`} stroke={C.snow} strokeWidth={5} fill="none" opacity={0.8} strokeLinecap="round" />
      ))}
      <path d={`M380 ${hy - 470} L620 ${hy} H480 Z`} fill={C.coniferD} opacity={0.5} />
      {/* Mount Roberts, right */}
      <path d={`M560 ${hy} L790 ${hy - 360} L860 ${hy - 395} L920 ${hy - 350} L1110 ${hy - 120} V${hy} Z`} fill={C.conifer} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M790 ${hy - 360} L860 ${hy - 395} L920 ${hy - 350} L885 ${hy - 300} L860 ${hy - 330} L820 ${hy - 290} Z`} fill={C.snow} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M860 ${hy - 395} L1110 ${hy - 120} V${hy} H900 Z`} fill={C.coniferD} opacity={0.5} />
      {/* downtown roofline */}
      {windows.map((i) => {
        const x = 330 + i * 22, bh = 26 + h01(i, 9) * 58;
        return (
          <g key={`b${i}`}>
            <rect x={x} y={hy - bh} width={22} height={bh} fill={i % 3 ? C.town : C.townD} stroke={INK} strokeWidth={2} />
            <rect x={x - 1} y={hy - bh - 5} width={24} height={6} fill={C.snow} stroke={INK} strokeWidth={1.5} />
            <rect x={x + 6} y={hy - bh + 12} width={9} height={8} fill={lights > 0.5 ? C.lampW : C.roof} opacity={0.8} />
          </g>
        );
      })}
      {/* the low girder Douglas bridge at frame left */}
      <path d={`M-30 ${hy - 26} L330 ${hy - 46}`} stroke={C.shedD} strokeWidth={14} />
      <path d={`M-30 ${hy - 26} L330 ${hy - 46}`} stroke={INK} strokeWidth={3} fill="none" />
      {Array.from({length: 9}, (_, i) => {
        const x = -10 + i * 42, y0 = hy - 28 - i * 2.2;
        return (
          <g key={`g${i}`}>
            <path d={`M${x} ${y0} l21 -18 l21 18`} stroke={INK} strokeWidth={3} fill="none" />
            <rect x={x - 3} y={y0} width={8} height={hy - y0 + 6} fill={C.shedD} stroke={INK} strokeWidth={2} />
            <circle cx={x + 21} cy={y0 - 22} r={4 + 3 * clamp01(lights * 9 - i)} fill={C.lampW} opacity={0.2 + 0.8 * clamp01(lights * 9 - i)} />
          </g>
        );
      })}
      {/* the channel */}
      <rect y={hy} width={1080} height={1920 - hy} fill="url(#bdwater)" />
      {Array.from({length: 16}, (_, i) => {
        const yy = hy + 30 + i * 46 + 6 * Math.sin(f / 23 + i);
        const xx = (h01(i, 11) * 1000 + f * 0.6 * (i % 2 ? 1 : -1)) % 1100 - 20;
        return <path key={`w${i}`} d={`M${xx} ${yy} q30 -6 60 0 q30 6 60 0`} stroke={C.waterL} strokeWidth={3} fill="none" opacity={0.7} />;
      })}
      {lights > 0 && Array.from({length: 9}, (_, i) => (
        <rect key={`r${i}`} x={8 + i * 42 + 16} y={hy + 6} width={6} height={60 + 20 * Math.sin(f / 9 + i)} fill={C.lampW} opacity={0.35 * clamp01(lights * 9 - i)} />
      ))}
      {snowFlakes}
    </svg>
  );
};

/** the float dock: cedar-silver floats with snow tops, from y to the bottom of frame */
const FloatDock: React.FC<{y: number; f: number; v?: number; lit?: number}> = ({y, f, v = 0, lit = 0}) => (
  <g>
    <path d={`M-20 ${y} H1100 V1940 H-20 Z`} fill={C.float} stroke={INK} strokeWidth={4} />
    <path d={`M-20 ${y} H1100 V${y + 26} H-20 Z`} fill={C.floatTop} stroke={INK} strokeWidth={3} />
    {Array.from({length: 12}, (_, i) => (
      <line key={i} x1={-20} y1={y + 70 + i * 74} x2={1100} y2={y + 70 + i * 74} stroke={INK} strokeWidth={2.5} opacity={0.55} />
    ))}
    {Array.from({length: 8}, (_, i) => (
      <ellipse key={`s${i}`} cx={80 + i * 140 + 10 * Math.sin(i)} cy={y + 40 + (i % 3) * 120} rx={60} ry={9} fill={C.snow} opacity={0.75} />
    ))}
    {[60, 1020].map((x, i) => (
      <g key={`pl${i}`}>
        <rect x={x - 24} y={y - 170} width={48} height={200} fill={C.cedarD} stroke={INK} strokeWidth={4} />
        <ellipse cx={x} cy={y - 170} rx={24} ry={9} fill={C.snow} stroke={INK} strokeWidth={3} />
      </g>
    ))}
    <path d={`M-20 ${y + 6} H1100`} stroke={C.waterD} strokeWidth={2} opacity={0.4 + 0.1 * Math.sin(f / 15)} />
    <DockProps y={Math.max(y + 260, 1500)} f={f} v={v} lit={lit} />
  </g>
);

/** the near floor under the caption band: a cleat with a rope coil, a snow drift, a bucket and a lantern */
const DockProps: React.FC<{y: number; f: number; v?: number; lit?: number}> = ({y, f, v = 0, lit = 0}) => (
  <g transform={`translate(${v % 2 ? 1080 : 0} 0) scale(${v % 2 ? -1 : 1} 1) translate(${(v * 97) % 160 - 60} 0)`}>
    <ContactShadow cx={190} cy={y + 96} rx={150} ry={18} opacity={0.3} />
    <rect x={110} y={y + 50} width={170} height={36} rx={10} fill={C.gun} stroke={INK} strokeWidth={4} />
    <rect x={170} y={y + 20} width={50} height={36} fill={C.gunD} stroke={INK} strokeWidth={4} />
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={i} cx={330 + i * 4} cy={y + 80 - i * 7} rx={78 - i * 12} ry={26 - i * 4} fill="none" stroke="#B89A6A" strokeWidth={11} />
    ))}
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={`o${i}`} cx={330 + i * 4} cy={y + 80 - i * 7} rx={78 - i * 12} ry={26 - i * 4} fill="none" stroke={INK} strokeWidth={2} />
    ))}
    <path d={`M560 ${y + 110} Q640 ${y + 20} 760 ${y + 60} Q840 ${y + 30} 900 ${y + 110} Z`} fill={C.snow} stroke={INK} strokeWidth={3} />
    <ContactShadow cx={930} cy={y + 190} rx={70} ry={12} opacity={0.3} />
    <path d={`M880 ${y + 110} L980 ${y + 110} L966 ${y + 190} L894 ${y + 190} Z`} fill={C.office} stroke={INK} strokeWidth={4} />
    <ellipse cx={930} cy={y + 110} rx={50} ry={12} fill={C.officeD} stroke={INK} strokeWidth={3} />
    <g transform={`translate(700 ${y + 230})`}>
      <ContactShadow cx={0} cy={70} rx={50} ry={10} opacity={0.3} />
      <rect x={-30} y={-10} width={60} height={80} rx={8} fill={C.gunD} stroke={INK} strokeWidth={4} />
      <rect x={-20} y={4} width={40} height={50} rx={4} fill={C.lampW} opacity={0.35 + 0.6 * lit + 0.1 * Math.sin(f / 7)} />
      {lit > 0 && <circle cx={0} cy={30} r={70} fill={C.lampW} opacity={0.25 * lit} />}
      <path d="M-18 -10 Q0 -40 18 -10" stroke={INK} strokeWidth={4} fill="none" />
    </g>
  </g>
);

/** the cedar card rack that holds Punchy: posts, a back board, a top rail and a slot lip */
const Rack: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <g>
    <ContactShadow cx={x + w / 2 - 60} cy={y + h + 4} rx={w * 0.7} ry={18} opacity={0.3} />
    <rect x={x} y={y} width={w} height={h} fill={C.cedar} stroke={INK} strokeWidth={5} />
    {Array.from({length: Math.floor(w / 40)}, (_, i) => (
      <line key={i} x1={x + 20 + i * 40} y1={y + 6} x2={x + 20 + i * 40} y2={y + h - 6} stroke={C.cedarD} strokeWidth={2} opacity={0.55} />
    ))}
    <rect x={x - 16} y={y - 22} width={w + 32} height={26} rx={4} fill={C.cedarL} stroke={INK} strokeWidth={4} />
    <rect x={x - 14} y={y - 30} width={w + 28} height={10} fill={C.snow} stroke={INK} strokeWidth={2.5} />
    <rect x={x - 22} y={y - 22} width={30} height={h + 40} fill={C.cedarD} stroke={INK} strokeWidth={4} />
    <rect x={x + w - 8} y={y - 22} width={30} height={h + 40} fill={C.cedarD} stroke={INK} strokeWidth={4} />
    <rect x={x + w - 4} y={y - 22} width={6} height={h + 40} fill={C.sun} opacity={0.5} />
    <rect x={x + 6} y={y + h - 40} width={w - 12} height={36} fill={C.cedarD} stroke={INK} strokeWidth={4} />
  </g>
);

/** the faceless gunmetal AI punch: jaw at (x, y), `strike` 0..1 squash, a small die marked AI on its head */
const Punch: React.FC<{x: number; y: number; strike?: number; rot?: number; plug?: boolean}> = ({x, y, strike = 0, rot = 0, plug = false}) => {
  const sq = 1 - 0.14 * strike;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${1 + 0.06 * strike} ${sq})`}>
      <rect x={-12} y={-170} width={24} height={70} fill={C.gunD} stroke={INK} strokeWidth={4} />
      <rect x={-6} y={-170} width={5} height={70} fill={C.gunL} opacity={0.6} />
      <path d={`M-62 -110 H62 L48 -36 H-48 Z`} fill={C.gun} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M-56 -104 H20 L14 -44 H-44 Z`} fill={C.gunL} opacity={0.35} />
      <rect x={-22} y={-40} width={44} height={34} rx={4} fill={C.gunD} stroke={INK} strokeWidth={4} />
      <rect x={-14} y={-8} width={28} height={10} fill={C.gunL} stroke={INK} strokeWidth={3} />
      {plug && <Plug x={0} y={10} r={13} />}
      <g transform="translate(0 -82)">
        <rect x={-34} y={-18} width={68} height={36} rx={6} fill="#F4F6F7" stroke={INK} strokeWidth={3.5} />
        <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>AI</text>
      </g>
    </g>
  );
};

/** the punched cells and when each opens (shot-local frames), two uneven clusters, 8 of 50 */
const PUNCHED = [27, 26, 32, 31, 42, 43, 48, 47];
const punchTimes = (t1: number, t2: number) => [t1 + 8, ...PUNCHED.slice(1).map((_, i) => t2 + 4 + i * 9)];

const CARD_S = 1.3, CARD_X = 540 - (TC_W * 1.3) / 2, CARD_Y = 600;

/** the headline burned into frame 1 */
const Headline: React.FC<{f: number; out: number}> = ({f, out}) => {
  const k = 1 - easeIO(f, out, 12);
  if (k <= 0.01) return null;
  const line = 'AI COULD TAKE 15.9% OF THE WORK';
  const size = 44;
  const w = monoW(line, size) + 60;
  return (
    <g opacity={k} transform={`translate(540 ${528 + settle(f, 0, 6, 6)})`}>
      <rect x={-w / 2 + 7} y={-38} width={w} height={84} rx={8} fill="#000" opacity={0.25} />
      <rect x={-w / 2} y={-46} width={w} height={84} rx={8} fill={INK} stroke={C.cream} strokeWidth={4} />
      <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} letterSpacing={1.5} fill={C.cream}>{line}</text>
    </g>
  );
};

/** the paper source tag pinned to the rack post, swinging after it lands */
const SourceTag: React.FC<{f: number; x: number; y: number; at: number}> = ({f, x, y, at}) => {
  const k = ease(f, at - 4, 10);
  if (k <= 0) return null;
  const sw = 14 * Math.exp(-Math.max(0, f - at) / 26) * Math.sin(Math.max(0, f - at) / 4) + 2 * Math.sin(f / 31);
  return (
    <g transform={`translate(${x} ${y - (1 - k) * 80}) rotate(${sw})`} opacity={k}>
      <line x1={0} y1={0} x2={0} y2={26} stroke={C.cedarD} strokeWidth={2} />
      <circle cx={0} cy={0} r={5} fill={C.gunL} stroke={INK} strokeWidth={2} />
      <rect x={-96} y={26} width={192} height={64} rx={4} fill={C.cream} stroke={INK} strokeWidth={3} />
      <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>WORKFORCE 2100</text>
      <text x={0} y={74} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={11} fill={C.graphite}>NOT A STATE FORECAST</text>
    </g>
  );
};

/** S1 and S6 share this world: Punchy in the rack on the float dock, the punch and its plugs */
const CardWorld: React.FC<{v?: number; lit?: number; f: number; open: Record<number, number>; punchAt: {x: number; y: number; strike: number; rot: number; plug: boolean}; cues: number[]; lift: number; lights: number; flying: {x: number; y: number; rot: number}[]; tagAt?: number; look?: number}> =
({v = 0, lit = 0, f, open, punchAt, cues, lift, lights, flying, tagAt, look = 0}) => (
  <>
    <Backdrop f={f} lift={lift} lights={lights} />
    <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <g transform={`translate(0 ${lift * 0.5})`}>
        <FloatDock y={1240} f={f} v={v} lit={lit} />
        <Rack x={CARD_X - 50} y={CARD_Y - 40} w={TC_W * CARD_S + 100} h={TC_H * CARD_S + 100} />
        <HeldProp f={f} px={CARD_X + (TC_W * CARD_S) / 2} py={CARD_Y + TC_H * CARD_S} w={TC_W * CARD_S} h={TC_H * CARD_S} seed={3} kind="rest" sheen={0}>
          <TimeCard f={f} x={CARD_X} y={CARD_Y} s={CARD_S} label="JUNEAU · 17,800 JOBS" punched={open} cues={cues} toward={1} seed={5} look={look} />
        </HeldProp>
        {tagAt !== undefined && <SourceTag f={f} x={CARD_X - 36} y={CARD_Y + 40} at={tagAt} />}
        {flying.map((q, i) => <Plug key={i} x={q.x} y={q.y} rot={q.rot} r={13} />)}
        <Punch {...punchAt} />
      </g>
    </svg>
  </>
);

/** where the punch hovers, strikes and lifts for each cell; returns the punch pose and open amounts */
const punchState = (f: number, times: number[], restX: number, restY: number) => {
  const open: Record<number, number> = {};
  let px = restX, py = restY, strike = 0, plug = false;
  const flying: {x: number; y: number; rot: number}[] = [];
  times.forEach((t, i) => {
    const cell = PUNCHED[i];
    const c = cellCentre(cell);
    const cx = CARD_X + c.x * CARD_S, cy = CARD_Y + c.y * CARD_S;
    open[cell] = ease(f, t, 6);
    // the plug falls from the hole down and left off the dock, with gravity and spin
    const u = f - t - 4;
    if (u > 0 && u < 40) flying.push({x: cx - u * 4.5, y: cy + 20 + 0.55 * u * u, rot: u * 22 + i * 40});
  });
  // travel: the punch moves to the cell that is next, arriving 6 frames before its strike
  const nextI = times.findIndex((t) => f < t + 6);
  if (nextI >= 0) {
    const c = cellCentre(PUNCHED[nextI]);
    const tx = CARD_X + c.x * CARD_S, ty = CARD_Y + c.y * CARD_S - 6;
    const t = times[nextI];
    const prev = nextI > 0 ? cellCentre(PUNCHED[nextI - 1]) : null;
    const fx0 = prev ? CARD_X + prev.x * CARD_S : restX, fy0 = prev ? CARD_Y + prev.y * CARD_S - 20 : restY;
    const span = Math.max(6, t - (nextI > 0 ? times[nextI - 1] : t - 18));
    const m = easeIO(f, t - span + 2, Math.max(4, span - 8));
    px = lerp(fx0, tx, m);
    py = lerp(fy0, ty - 14, m) + 14 * clamp01((f - (t - 3)) / 3) * (f < t + 2 ? 1 : 0);
    strike = f >= t - 1 && f <= t + 4 ? 1 - Math.abs(f - (t + 1)) / 4 : 0;
    plug = f >= t && f < t + 4;
  } else {
    const last = times[times.length - 1];
    const c = cellCentre(PUNCHED[PUNCHED.length - 1]);
    const m = easeIO(f, last + 8, 24);
    px = lerp(CARD_X + c.x * CARD_S, restX, m);
    py = lerp(CARD_Y + c.y * CARD_S - 46, restY, m);
  }
  return {open, punch: {x: px, y: py, strike, rot: 0, plug}, flying};
};

// ------------------------------------------------------------------ S1: the punch
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t1 = b(1), t2 = b(2), t3 = b(3);
  const times = punchTimes(t1, t2);
  const st = punchState(f, times, CARD_X + TC_W * CARD_S + 110, CARD_Y + 380);
  const lift = -140 * (1 - easeIO(f, 0, 46));
  const T = [t1 + 14, t2, t3], O = {end: p.dur};
  return (
    <Frame p={p} z0={1.0} z1={1.05} overlay={<>
      <Headline f={f} out={t2 - 18} />
      <Gull f={f} x={-80 + f * 7} y={330 + 14 * Math.sin(f / 20)} scale={0.6} facing={1} />
      <Plate x={540} y={1250} size={36} tone="plate" text="JUNEAU · BY 2035" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={40} tone="hot" text="15.9% OF THE WORK" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={30} tone="dark" text="WORKFORCE 2100 · AN INDEPENDENT MODEL" p={plateSeq(f, T, 2, O)} />
    </>}>
      <CardWorld f={f} open={st.open} punchAt={st.punch} cues={[t2 + 34]} lift={lift} lights={0} flying={st.flying} tagAt={t3}
        look={st.punch.x > CARD_X + (TC_W * CARD_S) / 2 ? 0.5 : -0.4} />
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the jar and column one of the board
const Jar: React.FC<{f: number; x: number; y: number; fill: number; show: number; value: string}> = ({f, x, y, fill, show, value}) => {
  const n = Math.min(8, Math.round(8 * fill));
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={-30} cy={250} rx={150} ry={18} opacity={0.3} />
      <rect x={-110} y={0} width={220} height={250} rx={26} fill="#DDEBF0" opacity={0.55} stroke={INK} strokeWidth={5} />
      {Array.from({length: n}, (_, i) => (
        <Plug key={i} x={-66 + (i % 4) * 44 + (Math.floor(i / 4) % 2) * 20} y={222 - Math.floor(i / 4) * 30 + 3 * Math.exp(-Math.max(0, f - i * 6 - 20) / 8) * Math.sin(f / 2)} r={16} rot={i * 37} />
      ))}
      <path d="M-96 20 V220" stroke="#FFFFFF" strokeWidth={8} opacity={0.5} strokeLinecap="round" />
      <rect x={-124} y={-34} width={248} height={40} rx={8} fill={C.gun} stroke={INK} strokeWidth={4} />
      {/* the counter on the lid: shutter closed until it locks, then only the final value */}
      <rect x={-96} y={-104} width={192} height={64} rx={8} fill={C.cream} stroke={INK} strokeWidth={4} />
      <rect x={-84} y={-94} width={168} height={44} rx={4} fill={INK} />
      {show > 0 ? (
        <text x={0} y={-60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={36} fill={C.cream} opacity={show}>{value}</text>
      ) : (
        <rect x={-80} y={-90} width={160} height={36} rx={3} fill={C.graphite} />
      )}
    </g>
  );
};

const AREAS = 30;
/** a split-flap column: header, rows; `tab` row gets a manila JUNEAU tab, `first` row ANCHORAGE; flip animates rows */
const FlapColumn: React.FC<{f: number; x: number; y: number; w: number; rowH: number; header: string[]; tabRow: number; tabAt: number; firstRow?: boolean; rippleAt?: number; rows?: number; dim?: number}> =
({f, x, y, w, rowH, header, tabRow, tabAt, firstRow = true, rippleAt = -999, rows = AREAS, dim = 1}) => (
  <g transform={`translate(${x} ${y})`} opacity={dim}>
    <rect x={-10} y={-header.length * 34 - 26} width={w + 20} height={header.length * 34 + 22} rx={6} fill={INK} stroke={INK} strokeWidth={3} />
    {header.map((h, i) => (
      <text key={i} x={w / 2} y={-header.length * 34 + 4 + i * 34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={C.cream} letterSpacing={1}>{h}</text>
    ))}
    <rect x={-10} y={-4} width={w + 20} height={rows * rowH + 8} fill={C.shedD} stroke={INK} strokeWidth={4} />
    {Array.from({length: rows}, (_, r) => {
      const flipT = rippleAt + r * 1.5;
      const fl = f >= flipT && f < flipT + 6 ? Math.sin(((f - flipT) / 6) * Math.PI) : 0;
      const isTab = r + 1 === tabRow && f >= tabAt;
      const isFirst = firstRow && r === 0 && f >= tabAt - 10;
      const tabPop = isTab ? Math.max(0, Math.sin(clamp01((f - tabAt) / 8) * Math.PI)) : 0;
      return (
        <g key={r} transform={`translate(0 ${r * rowH}) scale(1 ${1 - 0.8 * fl})`}>
          <rect x={0} y={1} width={w} height={rowH - 3} rx={2} fill={isTab ? C.manila : isFirst ? C.cream : '#2F363C'} stroke={INK} strokeWidth={1.5} />
          <line x1={0} y1={rowH / 2} x2={w} y2={rowH / 2} stroke={INK} strokeWidth={1} opacity={0.5} />
          <text x={8} y={rowH * 0.72} fontFamily={MONO} fontWeight={800} fontSize={rowH * 0.62} fill={isTab || isFirst ? INK : '#7D868C'}>{String(r + 1).padStart(2, '0')}</text>
          {isTab && <text x={w - 10} y={rowH * 0.74} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={rowH * 0.66} fill={INK} transform={`translate(0 ${-tabPop * 3})`}>JUNEAU</text>}
          {isFirst && <text x={w - 10} y={rowH * 0.74} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={rowH * 0.66} fill={INK}>ANCHORAGE</text>}
          {!isTab && !isFirst && <text x={w - 12} y={rowH * 0.7} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={rowH * 0.5} fill="#69737A">· · ·</text>}
        </g>
      );
    })}
  </g>
);

const Shed: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={C.shed} stroke={INK} strokeWidth={5} />
    {Array.from({length: Math.floor(w / 36)}, (_, i) => (
      <line key={i} x1={x + 18 + i * 36} y1={y} x2={x + 18 + i * 36} y2={y + h} stroke={C.shedD} strokeWidth={3} />
    ))}
    <path d={`M${x - 30} ${y} L${x + w / 2} ${y - 120} L${x + w + 30} ${y} Z`} fill={C.roof} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d={`M${x - 24} ${y - 6} L${x + w / 2} ${y - 114} L${x + w + 24} ${y - 6}`} stroke={C.snow} strokeWidth={12} fill="none" strokeLinejoin="round" />
    <rect x={x + w - 14} y={y} width={14} height={h} fill={C.sun} opacity={0.35} />
  </g>
);

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t4 = b(4), t5 = b(5);
  const fill = easeIO(f, 0, 40) * 0.8 + 0.2 * easeIO(f, 40, 90);
  const show = ease(f, t4 + 16, 6); // locks on 2,820 at about 8.9 s, inside the spoken number
  const falling = Array.from({length: 8}, (_, i) => {
    const u = f - i * 5;
    return u > 0 && u < 26 ? {x: 300 + 30 * Math.sin(i * 2), y: 560 + u * u * 0.9, rot: u * 20} : null;
  }).filter(Boolean) as {x: number; y: number; rot: number}[];
  const T = [t4, t5], O = {end: p.dur};
  return (
    <Frame p={p} z0={1.0} z1={1.04} overlay={<>
      <Plate x={540} y={1250} size={34} tone="hot" text="2,820 JOBS' WORTH OF WORK" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={32} tone="dark" text="#2 OF 30 AREAS · ANCHORAGE #1" p={plateSeq(f, T, 1, O)} />
    </>}>
      <Backdrop f={f} lift={-60} />
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <FloatDock y={1120} f={f} v={1} />
        <Shed x={540} y={540} w={500} h={600} />
        <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={7}>
          <FlapColumn f={f} x={600} y={650} w={380} rowH={40} header={['WORK AI', 'TAKES OVER']} tabRow={2} tabAt={t5 + 10} rippleAt={t5 - 6} rows={10} />
          <text x={790} y={1092} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.cream}>· · · TO ROW 30</text>
        </HeldTravel>
        <HeldProp f={f} px={300} py={1160} w={250} h={360} seed={4} kind="rest" sheen={0.16}>
          <Jar f={f} x={300} y={900} fill={fill} show={show} value="2,820" />
        </HeldProp>
        {falling.map((q, i) => <Plug key={i} x={q.x} y={Math.min(q.y, 1100)} rot={q.rot} r={13} />)}
        <HeldProp f={f} px={95} py={1100} w={150} h={220} seed={14} kind="rest" sheen={0}>
          <TimeCard f={f} x={20} y={880} s={0.5} label="JUNEAU · 17,800 JOBS" punched={Object.fromEntries(PUNCHED.map((c) => [c, 1]))} cues={[t4 + 14, t5 + 8]} toward={1} seed={15} look={0.8} />
        </HeldProp>
      </svg>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: two columns and the tie line (signature)
const ROWH = 20, COLW = 360, COL1X = 70, COL2X = 650, COLY = 580;
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t6 = b(6), t7 = b(7), t8 = b(8), t9 = b(9);
  const slide = easeIO(f, t6 - 6, 20);
  const head2 = f < t6 + 14 ? ['· · ·', '· · ·'] : ['JOBS LOST IN', 'SHRINKING OCCUPATIONS'];
  // the tie line: from column one row 2's right edge, across the gap, then down column two to row 17
  const r2y = COLY + 1.5 * ROWH, r17y = COLY + 16.5 * ROWH;
  const ax = COL1X + COLW + 10, bx = COL2X - 30;
  const seg1 = bx - ax, seg2 = r17y - r2y;
  const draw = easeIO(f, t8, Math.max(8, t9 - t8 + 2));
  const L = (seg1 + seg2) * draw;
  const ex = L <= seg1 ? ax + L : bx, ey = L <= seg1 ? r2y : r2y + (L - seg1);
  const dot = ease(f, t9 + 1, 8);
  const T = [Math.max(t6, 0) + 12, t8, t9], O = {end: p.dur};
  return (
    <Frame p={p} cam={() => ({z: 1.0 + 0.03 * easeIO(f, 0, p.dur), fx: 540, fy: 960})} bg={C.shed} overlay={<>
      <Plate x={540} y={1250} size={30} tone="plate" text="MOST OF IT · WORKERS WHO KEEP THEIR JOBS" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={34} tone="dark" text="SAME TOWN · TWO MEASURES" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={40} tone="hot" text="#17 OF 30 ON JOBS LOST" p={plateSeq(f, T, 2, O)} />
    </>}>
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <rect width={1080} height={1920} fill={C.shed} />
        {Array.from({length: 30}, (_, i) => (
          <line key={i} x1={18 + i * 36} y1={0} x2={18 + i * 36} y2={1920} stroke={C.shedD} strokeWidth={4} />
        ))}
        <rect data-band="ok" x={1040} y={0} width={40} height={1920} fill={C.sun} opacity={0.28} />
        <rect data-band="ok" x={0} y={1300} width={1080} height={620} fill={C.shedD} />
        <path d="M0 1300 H1080" stroke={INK} strokeWidth={5} />
        <rect x={0} y={1310} width={1080} height={14} fill={C.snow} opacity={0.7} />
        <FloatDock y={1320} f={f} v={2} />
        <ContactShadow cx={480} cy={COLY + AREAS * ROWH + 30} rx={480} ry={20} opacity={0.3} />
        <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={9}>
          <FlapColumn f={f} x={COL1X} y={COLY} w={COLW} rowH={ROWH} header={['WORK AI', 'TAKES OVER']} tabRow={2} tabAt={-100} rippleAt={-999} />
          <g transform={`translate(${(1 - slide) * 560} 0)`}>
            <FlapColumn f={f} x={COL2X} y={COLY} w={COLW} rowH={ROWH} header={head2} tabRow={17} tabAt={t9} firstRow={false} rippleAt={t7 - 2} />
          </g>
        </HeldTravel>
        {draw > 0 && (
          <g>
            <polyline points={L <= seg1 ? `${ax},${r2y} ${ex},${ey}` : `${ax},${r2y} ${bx},${r2y} ${ex},${ey}`} fill="none" stroke={C.graphite} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={L <= seg1 ? `${ax},${r2y} ${ex},${ey}` : `${ax},${r2y} ${bx},${r2y} ${ex},${ey}`} fill="none" stroke="#9AA0AA" strokeWidth={2} strokeLinecap="round" />
            <circle cx={ax} cy={r2y} r={8} fill={C.graphite} stroke={INK} strokeWidth={2} />
            {draw < 1 && <g transform={`translate(${ex} ${ey}) rotate(${L <= seg1 ? 0 : 90})`}>
              <path d="M0 0 l-10 -46 l14 -4 z" fill="#F0C060" stroke={INK} strokeWidth={2.5} />
              <path d="M0 0 l-3 -12 l4 -1 z" fill={C.graphite} />
            </g>}
            {dot > 0 && <g>
              <path d={`M${bx} ${r17y} H${COL2X - 4}`} stroke={C.graphite} strokeWidth={7} strokeLinecap="round" opacity={dot} />
              <circle cx={COL2X - 4} cy={r17y} r={10 * dot} fill={C.graphite} stroke={INK} strokeWidth={2} />
            </g>}
          </g>
        )}
      </svg>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: two racks from above
const RackTop: React.FC<{f: number; x: number; y: number; cols: number; rows: number; color: string; colorD: string; label: string[]; dashed?: number[]; dashAt?: number; newSlot?: number; newAt?: number; filled: number}> =
({f, x, y, cols, rows, color, colorD, label, dashed = [], dashAt = 9999, newSlot = -1, newAt = 9999, filled}) => {
  const cw = 100, ch = 130, gap = 14;
  const w = cols * cw + (cols + 1) * gap, h = rows * ch + (rows + 1) * gap;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={w / 2 - 50} cy={h + 20} rx={w * 0.62} ry={24} opacity={0.32} />
      <path d={`M-40 ${h + 10} L${w - 40} ${h + 10} L${w} ${h - 30} L${w} -30 Z`} fill="#000" opacity={0.12} />
      <path d={`M${w} 8 L${w + 18} 26 V${h + 18} L18 ${h + 18} L0 ${h}`} fill={INK} opacity={0.55} />
      <rect x={0} y={0} width={w} height={h} rx={8} fill={colorD} stroke={INK} strokeWidth={5} />
      <rect x={4} y={4} width={w - 8} height={10} rx={4} fill="#FFFFFF" opacity={0.18} />
      {Array.from({length: cols * rows}, (_, i) => {
        const cx = gap + (i % cols) * (cw + gap), cy = gap + Math.floor(i / cols) * (ch + gap);
        const isDash = dashed.includes(i);
        const dk = isDash ? easeIO(f, dashAt + dashed.indexOf(i) * 8, 14) : 0;
        const isNew = i === newSlot;
        const nk = isNew ? ease(f, newAt + 8, 10) : 1;
        const present = i < filled || isNew;
        if (!present) return <rect key={i} x={cx} y={cy} width={cw} height={ch} rx={4} fill="none" stroke={INK} strokeWidth={2} opacity={0.3} />;
        return (
          <g key={i}>
            <rect x={cx + 4} y={cy + 6} width={cw} height={ch} rx={4} fill={INK} opacity={0.35} />
            <rect x={cx} y={cy - (isNew ? (1 - nk) * 160 : 0)} width={cw} height={ch} rx={4}
              fill={isDash ? colorD : color} fillOpacity={1 - 0.8 * dk} stroke={INK} strokeWidth={3.5}
              strokeDasharray={dk > 0.5 ? '10 7' : undefined} opacity={isNew ? Math.min(1, nk * 1.5) : 1} />
            {!isDash || dk < 0.5 ? (
              <g opacity={isNew ? nk : 1 - dk}>
                <rect x={cx + 14} y={cy + 16 - (isNew ? (1 - nk) * 160 : 0)} width={cw - 28} height={14} rx={3} fill="#FFFFFF" opacity={0.5} />
                <rect x={cx + 14} y={cy + 40 - (isNew ? (1 - nk) * 160 : 0)} width={cw - 44} height={8} rx={3} fill="#FFFFFF" opacity={0.35} />
              </g>
            ) : (
              <text x={cx + cw / 2} y={cy + ch / 2 + 8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.cream} opacity={dk}>2035</text>
            )}
          </g>
        );
      })}
      <g data-overlap="ok">
      <rect x={-6} y={-60} width={w + 12} height={label.length * 30 + 18} rx={6} fill={INK} stroke={C.cream} strokeWidth={2.5} />
      {label.map((l, i) => (
        <text key={i} x={w / 2} y={-34 + i * 30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.cream} letterSpacing={1}>{l}</text>
      ))}
      </g>
    </g>
  );
};

const Press: React.FC<{f: number; x: number; y: number; at: number; tint?: string}> = ({f, x, y, at, tint = C.gun}) => {
  const down = f >= at && f < at + 8 ? Math.sin(((f - at) / 8) * Math.PI) : 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-70} y={-70} width={140} height={60} rx={8} fill={tint} stroke={INK} strokeWidth={4} />
      <rect x={-10} y={-10} width={20} height={20 + 40 * down} fill={C.gunD} stroke={INK} strokeWidth={3} />
      <rect x={-50} y={10 + 40 * down} width={100} height={18} rx={4} fill={C.seaD} stroke={INK} strokeWidth={3} />
      <rect x={-8} y={-104} width={16} height={36} fill={C.cedar} stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={-108} rx={26} ry={12} fill={C.cedarL} stroke={INK} strokeWidth={3} />
      <path d="M-60 -60 H60" stroke="#FFFFFF" strokeWidth={4} opacity={0.3} />
    </g>
  );
};

const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t10 = b(10), t11 = b(11);
  const T = [t10, t11], O = {end: p.dur};
  const rise = easeIO(f, 0, p.dur);
  return (
    <Frame p={p} cam={() => ({z: 1.08 - 0.07 * rise, fx: 540, fy: 960 + 20 * rise})} bg={C.water} overlay={<>
      <Plate x={540} y={1250} size={30} tone="blue" text="OFFICE AND ADMIN WORK · −532 NET BY 2035" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={30} tone="sea" text="HEALTH CARE SECTOR · +379 BY 2035" p={plateSeq(f, T, 1, O)} />
    </>}>
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <rect width={1080} height={1920} fill={C.water} />
        <foreignObject x={0} y={0} width={1080} height={380}><div style={{width: 1080, height: 380, position: 'relative', overflow: 'hidden'}}><Backdrop f={f} horizon={360} /></div></foreignObject>
        {Array.from({length: 26}, (_, i) => (
          <path key={i} d={`M${(h01(i, 2) * 1100 + f * 0.8) % 1150 - 40} ${60 + i * 72} q26 -6 52 0 q26 6 52 0`} stroke={C.waterL} strokeWidth={3} fill="none" opacity={0.6} />
        ))}
        {/* two floats, the piling and the water strip between */}
        <rect x={40} y={460} width={470} height={820} rx={10} fill={C.float} stroke={INK} strokeWidth={5} />
        <rect x={590} y={460} width={450} height={820} rx={10} fill={C.float} stroke={INK} strokeWidth={5} />
        {[40, 590].map((x0) => Array.from({length: 10}, (_, i) => (
          <line key={`${x0}-${i}`} x1={x0} y1={540 + i * 74} x2={x0 + (x0 === 40 ? 470 : 450)} y2={540 + i * 74} stroke={INK} strokeWidth={2} opacity={0.45} />
        )))}
        {Array.from({length: 10}, (_, i) => (
          <ellipse key={`sn${i}`} cx={80 + (i % 5) * 220} cy={500 + Math.floor(i / 5) * 700} rx={70} ry={12} fill={C.snow} opacity={0.75} />
        ))}
        <ContactShadow cx={520} cy={900} rx={40} ry={16} opacity={0.35} />
        <circle cx={550} cy={880} r={34} fill={C.cedarD} stroke={INK} strokeWidth={5} />
        <circle cx={550} cy={880} r={22} fill={C.snow} stroke={INK} strokeWidth={3} />
        <HeldProp f={f} px={290} py={1180} w={400} h={560} seed={2} kind="rest" sheen={0.14}>
          <RackTop f={f} x={84} y={640} cols={3} rows={3} color={C.office} colorD={C.officeD} label={['OFFICE AND ADMIN WORK', 'OCCUPATION GROUP']} dashed={[2, 7]} dashAt={t10 + 6} filled={9} />
        </HeldProp>
        <HeldProp f={f} px={815} py={1180} w={300} h={560} seed={6} kind="rest" sheen={0.14}>
          <RackTop f={f} x={676} y={640} cols={2} rows={3} color={C.sea} colorD={C.seaD} label={['HEALTH CARE', 'SECTOR']} newSlot={5} newAt={t11} filled={5} />
        </HeldProp>
        <Press f={f} x={815} y={500} at={t11 + 2} tint={C.seaD} />
        <Press f={f} x={275} y={500} at={-999} tint={C.officeD} />
        <ContactShadow cx={540} cy={890} rx={70} ry={14} opacity={0.3} />
        <TimeCard f={f} x={490} y={706} s={0.4} label="JUNEAU" punched={Object.fromEntries(PUNCHED.map((c) => [c, 1]))} cues={[t10 + 8, t11 + 8]} toward={1} seed={21} look={f < t11 ? -0.9 : 0.9} />
      </svg>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the two-up, main case and stress test
const Sack: React.FC<{f: number; x: number; y: number; tip: number; blueprint?: boolean; empty?: number}> = ({f, x, y, tip, blueprint = false, empty = 0}) => {
  const col = blueprint ? '#D8E6EF' : '#C9B48A';
  const ln = blueprint ? C.blue : INK;
  return (
    <g transform={`translate(${x} ${y}) rotate(${-70 * tip + 3 * Math.sin(f / 19)})`}>
      <ContactShadow cx={-20} cy={70} rx={70} ry={10} opacity={0.25 * (1 - tip)} />
      <path d={`M-60 60 Q-74 -10 -40 -60 L40 -60 Q74 -10 60 60 Z`} fill={col} stroke={ln} strokeWidth={4.5} strokeDasharray={blueprint ? '9 6' : undefined} />
      <path d="M-40 -60 Q0 -78 40 -60" stroke={ln} strokeWidth={4} fill="none" />
      {empty > 0 && <path d={`M10 60 Q60 60 60 ${60 - 60 * empty} Z`} fill={blueprint ? '#C4D6E2' : '#A8946C'} opacity={0.8} />}
      <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={ln}>NEW DEMAND</text>
    </g>
  );
};

const Counter: React.FC<{x: number; y: number; show: number; value: string; blueprint?: boolean}> = ({x, y, show, value, blueprint = false}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-120} y={-44} width={240} height={88} rx={10} fill={blueprint ? C.blueprint : C.cream} stroke={blueprint ? C.blue : INK} strokeWidth={5} strokeDasharray={blueprint ? '10 7' : undefined} />
    <rect x={-104} y={-30} width={208} height={60} rx={6} fill={INK} />
    {show > 0 ? (
      <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={48} fill={C.cream} opacity={show}>{value}</text>
    ) : (
      <g>
        <rect x={-100} y={-26} width={200} height={52} rx={4} fill={C.graphite} />
        <line x1={-100} y1={0} x2={100} y2={0} stroke={INK} strokeWidth={2} />
      </g>
    )}
  </g>
);

const FILL_ORDER = [0, 1, 2, 3, 4, 5, 6, 7];
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t12 = b(12), t13 = b(13), t14 = b(14), t15 = b(15), t16 = b(16), t17 = b(17);
  const split = easeIO(f, t12 - 2, 16);
  const rightOn = easeIO(f, t15, 12);
  const open: Record<number, number> = {};
  PUNCHED.forEach((c) => (open[c] = 1));
  const leftFill: Record<number, number> = {};
  PUNCHED.forEach((c, i) => (leftFill[c] = ease(f, t13 + 4 + FILL_ORDER[i] * 3, 8)));
  const rightFill: Record<number, number> = {};
  PUNCHED.forEach((c, i) => (rightFill[c] = i < 6 ? ease(f, t16 + 4 + i * 3, 8) : 0));
  const tipL = easeIO(f, t13 - 4, 10) * (1 - easeIO(f, t13 + 40, 20));
  const tipR = easeIO(f, t16 - 4, 10) * (1 - easeIO(f, t16 + 40, 20));
  const pourL = f > t13 && f < t13 + 34, pourR = f > t16 && f < t16 + 26;
  const drops = (on: boolean, x0: number, t0: number, cx: number) => on ? Array.from({length: 7}, (_, i) => {
    const u = (f - t0 - i * 4);
    if (u < 0 || u > 22) return null;
    return <rect key={i} x={x0 + (cx - x0) * (u / 22) - 10} y={640 + u * u * 0.6} width={20} height={16} rx={3} fill={C.sea} stroke={C.seaD} strokeWidth={2} />;
  }) : null;
  const sc = 1.12, LX = 266 - (TC_W * sc) / 2, RX = 814 - (TC_W * sc) / 2, CY = 650;
  const T = [t12, t13, t14, t15, t16, t17], O = {end: p.dur};
  return (
    <Frame p={p} z0={1.0} z1={1.03} bg={C.float} overlay={<>
      <path d="M0 420 H1080" stroke={INK} strokeWidth={4} />
      <Plate x={270} y={1240} size={26} tone="plate" text="MAIN CASE" p={plateSeq(f, T, 0, O)} maxW={520} />
      <Plate x={270} y={1240} size={26} tone="sea" text="NEW DEMAND · NEW WORK" p={plateSeq(f, T, 1, O)} maxW={520} />
      <Plate x={270} y={1240} size={28} tone="hot" text="+489 JOBS BY 2035" p={plateSeq(f, T, 2, O)} maxW={520} />
      <Plate x={782} y={1240} size={24} tone="blue" text="STRESS TEST, NOT A FORECAST" p={plateSeq(f, T, 3, O)} maxW={520} />
      <Plate x={782} y={1240} size={22} tone="blue" text="NEW DEMAND REPLACES ONLY 3/4" p={plateSeq(f, T, 4, O)} maxW={520} />
      <Plate x={782} y={1240} size={18} tone="dark" text="−173 · STRESS TEST, NOT A FORECAST" p={plateSeq(f, T, 5, O)} maxW={520} />
    </>}>
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <rect width={1080} height={1920} fill={C.float} />
        <foreignObject x={0} y={0} width={1080} height={420}><div style={{width: 1080, height: 420, position: 'relative', overflow: 'hidden'}}><Backdrop f={f} horizon={400} /></div></foreignObject>
        {Array.from({length: 24}, (_, i) => (
          <line key={i} x1={0} y1={420 + i * 64} x2={1080} y2={420 + i * 64} stroke={INK} strokeWidth={2} opacity={0.35} />
        ))}
        <DockProps y={1500} f={f} v={3} />
        {/* the right panel: blueprint, dim until it switches on */}
        <g opacity={0.25 + 0.75 * rightOn}>
          <rect data-band="ok" x={540 + (1 - split) * 540} y={420} width={540} height={1500} fill={C.blueprint} />
          {Array.from({length: 22}, (_, i) => (
            <line key={`bp${i}`} x1={560} y1={440 + i * 60} x2={1060} y2={440 + i * 60} stroke={C.blue} strokeWidth={1.5} strokeDasharray="6 8" opacity={0.6 * split} />
          ))}
        </g>
        <line x1={540} y1={420} x2={540} y2={1920} stroke={INK} strokeWidth={6} opacity={split} />
        {/* left: main case */}
        <HeldProp f={f} px={270} py={CY + TC_H * sc} w={TC_W * sc} h={TC_H * sc} seed={8} kind="rest" sheen={0}>
          <TimeCard f={f} x={LX} y={CY} s={sc} label="JUNEAU · MAIN CASE" punched={open} filled={leftFill} blink={false} cues={[t14]} toward={1} seed={11} shadow />
        </HeldProp>
        <Sack f={f} x={470} y={610} tip={tipL} />
        {drops(pourL, 440, t13, 266)}
        <Counter x={266} y={530} show={ease(f, t14 + 2, 6)} value="+489" />
        {/* right: stress test */}
        <g opacity={0.25 + 0.75 * rightOn} transform={`translate(${(1 - split) * 540} 0)`}>
          <HeldProp f={f} px={810} py={CY + TC_H * sc} w={TC_W * sc} h={TC_H * sc} seed={12} kind="rest" sheen={0}>
            <TimeCard f={f} x={RX} y={CY} s={sc} label="JUNEAU · STRESS TEST" punched={open} filled={rightFill} blueprint blink={false} cues={[t17]} toward={-1} seed={13} shadow />
          </HeldProp>
          <Sack f={f} x={1010} y={610} tip={tipR} blueprint empty={easeIO(f, t16, 12) * 0.25} />
          {drops(pourR, 980, t16, 814)}
          <Counter x={814} y={530} show={ease(f, t17 + 2, 6)} value="−173" blueprint />
          {/* a plain lever with a hanging tag, switched with a neutral click */}
          <g transform={`translate(1040 500)`}>
            <rect x={-8} y={-10} width={16} height={60} fill={C.gun} stroke={INK} strokeWidth={3} />
            <g transform={`rotate(${-40 + 80 * rightOn})`}>
              <rect x={-4} y={-56} width={8} height={56} fill={C.gunL} stroke={INK} strokeWidth={2.5} />
              <circle cx={0} cy={-58} r={9} fill={C.gun} stroke={INK} strokeWidth={2.5} />
            </g>
          </g>
        </g>
      </svg>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the button, S1's framing
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t18 = b(18), t19 = b(19);
  const open: Record<number, number> = {};
  PUNCHED.forEach((c) => (open[c] = 1));
  const lights = easeIO(f, t18 + 6, 50);
  const rest = easeIO(f, t19 - 12, 20);
  const restX = CARD_X + TC_W * CARD_S + 40, restY = CARD_Y - 30;
  const punch = {x: lerp(CARD_X + TC_W * CARD_S + 190, restX, rest), y: lerp(CARD_Y - 220, restY, rest) + 4 * settle(f, t19 + 8, 1, 5), strike: 0, rot: lerp(-8, 0, rest), plug: false};
  const T = [t18, t19], O = {end: p.dur + 60};
  return (
    <Frame p={p} z0={1.04} z1={1.0} overlay={<>
      <Plate x={540} y={1250} size={40} tone="hot" text="15.9% OF THE WORK" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={34} tone="dark" text={'"WORK, NOT PEOPLE" · WORKFORCE 2100'} p={plateSeq(f, T, 1, O)} />
      {/* the punch's long shadow raking left across the card's top edge */}
      <path d={`M${restX - 20} ${CARD_Y + 6} L${CARD_X + 40} ${CARD_Y + 18} L${CARD_X + 40} ${CARD_Y + 34} L${restX - 20} ${CARD_Y + 24} Z`} fill={INK} opacity={0.18 * rest} />
    </>}>
      <CardWorld v={0} lit={easeIO(f, t18 + 20, 30)} f={f} open={open} punchAt={punch} cues={[t18 + 10, t19 + 4]} lift={0} lights={lights} flying={[]} look={f > t19 + 6 ? 0 : rest > 0.5 ? 0.6 : 0} />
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

export const ep1212Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1212Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1212: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 8.34, 14.46, 20.7, 25.24, 39.04, 45.84].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.sky}}>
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
