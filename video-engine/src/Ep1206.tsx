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
import {AlaskaOutline, akProject} from './lib/akgeo';
import {Snowmachine} from './lib/vehicles';
import {Character} from './lib/Character';
import {Spruce} from './lib/rail';
import {tones, FormGradient} from './lib/lighting';
import {RoboMule, ShowBot, Pulk} from './lib/arcticcargo';
import {HeldTravel} from './lib/heldidle';
import {IDS} from './Ep1206Ids';

// What Reaches the Soldier, 2026-12-06. art_direction.json (Gate 0D round 2): cyan-steel overcast outdoors only, a charcoal
// and bone panel for the score, a pale Minnesota course. Every robot wears a CANDIDATE bib and nobody wins: both robots weigh a crate,
// both take one nudge, AUTONOMY stays lit one slot lower. VERMILION is only the criterion words when the '?' rewrites in the button.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#15202A', cream: '#F2F0E8', paper: '#2B2A27', hi: '#C8D69A', red: '#C7303A',
  housing: '#1B2228', rim: '#2E3740', glass: '#FFF4DC', bench: '#EEF2F3', splash: '#D5DDE1', steel: '#9AA4AB', steelL: '#C9D0D5', steelD: '#5E676E',
  graphite: '#3A4047', teal: '#2F7F86', plane: '#F4EEDC', skin: '#C98E64', skinD: '#9C6A45', plaster: '#D8D2C4',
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

// ------------------------------------------------------------------ world pieces
const SKY = {top: '#7FA6B8', mid: '#A9C6D3', band: '#DCE8EC'};
const SNOW = '#F1F2F7', SHADE = '#9DB0D6', EDGE = '#C6D2EA', SPRUCE = '#1F3A33';

/** the cold valley: overcast sky, a far ridge, two spruce rows with parallax, snow ground */
const Valley: React.FC<{f: number; px?: number; horizon?: number; seed?: number; far?: number; warm?: boolean}> = ({f, px = 0, horizon = 900, seed = 1, far = 1, warm = false}) => (
  <g>
    <defs>
      <linearGradient id={`vsky${seed}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SKY.top} /><stop offset="0.75" stopColor={warm ? '#C9C7C4' : SKY.mid} /><stop offset="1" stopColor={warm ? '#F3DDBF' : SKY.band} />
      </linearGradient>
      <linearGradient id={`vgnd${seed}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DCE3F0" /><stop offset="1" stopColor={SNOW} />
      </linearGradient>
    </defs>
    <rect data-band="ok" x={-400} y={-400} width={1880} height={horizon + 420} fill={`url(#vsky${seed})`} />
    <g transform={`translate(${px * 0.2} 0)`}>
      <path data-band="ok" d={`M -400 ${horizon - 40} L -120 ${horizon - 230} L 120 ${horizon - 120} L 380 ${horizon - 300} L 640 ${horizon - 150} L 900 ${horizon - 260} L 1180 ${horizon - 110} L 1480 ${horizon - 210} L 1480 ${horizon + 40} L -400 ${horizon + 40} Z`}
        fill="#B9C9D6" stroke={INK} strokeWidth={3} opacity={0.85 * far} />
      <path data-band="ok" d={`M 380 ${horizon - 300} L 330 ${horizon - 250} L 360 ${horizon - 255} L 400 ${horizon - 228} L 430 ${horizon - 262} Z M 900 ${horizon - 260} L 850 ${horizon - 215} L 905 ${horizon - 225} L 950 ${horizon - 205} Z`} fill="#F4F7FB" opacity={0.9 * far} />
    </g>
    <g transform={`translate(${px * 0.35} 0)`}>
      {Array.from({length: 16}).map((_, i) => <Spruce key={i} x={-380 + i * 120 + (i % 3) * 18} y={horizon + 10} h={150 + ((i * 37) % 60)} seed={i + seed} tone="#2C4A42" />)}
    </g>
    <rect data-band="ok" x={-400} y={horizon} width={1880} height={1520} fill={`url(#vgnd${seed})`} />
    <g transform={`translate(${px * 0.7} 0)`}>
      {Array.from({length: 10}).map((_, i) => <Spruce key={i} x={-420 + i * 210 + (i % 2) * 40} y={horizon + 90 + (i % 3) * 16} h={260 + ((i * 53) % 90)} seed={i + 7 + seed} tone={SPRUCE} />)}
    </g>
  </g>
);

/** wind-driven falling snow in two layers; gust 0..1 adds a horizontal sweep */
const Snowfall: React.FC<{f: number; gust?: number; n?: number; seed?: number}> = ({f, gust = 0, n = 70, seed = 1}) => (
  <g data-band="ok">
    {Array.from({length: n}).map((_, i) => {
      const near = i % 3 === 0;
      const sp = near ? 3.2 : 1.6;
      const x0 = h01(i, seed) * 1300 - 110;
      const y = ((h01(i, seed + 2) * 1920 + f * sp * 2.2) % 2000) - 40;
      const x = ((x0 + f * (0.6 + gust * 14) * (near ? 1.4 : 0.8) + Math.sin(f / 20 + i) * 12) % 1300 + 1300) % 1300 - 110;
      return <ellipse key={i} cx={x} cy={y} rx={(near ? 6 : 3.2) * (1 + gust * 2.2)} ry={near ? 6 : 3.2} fill="#FFFFFF" opacity={near ? 0.9 : 0.6} />;
    })}
  </g>
);

/** a soft drift mound, ink outlined, cobalt shade underside */
const Drift: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <g data-band="ok">
    <path d={`M ${x - w / 2} ${y} Q ${x - w * 0.3} ${y - h * 1.1} ${x} ${y - h} Q ${x + w * 0.32} ${y - h * 0.95} ${x + w / 2} ${y} Z`} fill={SNOW} stroke={INK} strokeWidth={4} />
    <path d={`M ${x - w * 0.42} ${y - 6} Q ${x} ${y - h * 0.35} ${x + w * 0.44} ${y - 6}`} fill="none" stroke={SHADE} strokeWidth={10} opacity={0.55} />
    <path d={`M ${x - w * 0.2} ${y - h * 0.85} Q ${x} ${y - h * 0.98} ${x + w * 0.18} ${y - h * 0.86}`} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
  </g>
);

/** a soldier in overwhites with a pack, hauling via harness (the pulk is drawn by the scene) */
const Soldier: React.FC<{f: number; x: number; y: number; s?: number; facing?: 1 | -1; walk?: number; lean?: number; strap?: number; seed?: number; pose?: 'stand' | 'carry'}> =
({f, x, y, s = 1, facing = 1, walk = 0, lean = 0, strap = 0, seed = 1, pose = 'stand'}) => (
  <g transform={`translate(${x} ${y}) rotate(${lean * 7 * facing})`}>
    <g transform={`translate(${-60 * facing * s} ${-250 * s}) scale(${s})`}>
      <rect x={-40} y={0} width={80} height={120} rx={20} fill="#5B6340" stroke={INK} strokeWidth={5} />
      <rect x={-34} y={6} width={68} height={22} rx={8} fill="#6F7850" stroke={INK} strokeWidth={3} />
      <path d="M -30 60 H 30" stroke="#454B30" strokeWidth={5} />
      <path d="M -34 10 L 30 6" stroke="#B8BF98" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    </g>
    <Character frame={f} x={0} y={0} scale={s} facing={facing} outfit="overwhite" headgear="hood" pose={pose} emotion="neutral" walking={walk > 0} walkPhase={walk} skin={seed % 2 ? '#C98E64' : '#8E5E3E'} />
    <path d={`M ${-26 * facing * s} ${-300 * s} L ${30 * facing * s} ${-200 * s}`} stroke="#3A3F2A" strokeWidth={(6 + strap * 4) * s} strokeLinecap="round" />
  </g>
);

/** a breath puff */
const Breath: React.FC<{f: number; x: number; y: number; seed?: number}> = ({f, x, y, seed = 0}) => {
  const k = ((f + seed * 17) % 60) / 60;
  return <circle data-band="ok" cx={x + k * 40} cy={y - k * 30} r={8 + k * 18} fill="#FFFFFF" opacity={0.55 * (1 - k)} />;
};

/** the steel powered sled with a rivet face and one headlamp */
const PowerSled: React.FC<{f: number; x: number; y: number; s?: number; roll?: number}> = ({f, x, y, s = 1, roll = 0}) => {
  const t = tones('#8A939B');
  const lug = ((roll % 26) + 26) % 26;
  return (
    <g transform={`translate(${x} ${y + Math.sin(f / 9) * 1.5}) scale(${s})`}>
      <defs><FormGradient id="psled" t={t} softness={0.6} /></defs>
      <ContactShadow cx={0} cy={4} rx={150} ry={14} opacity={0.4} blur={7} />
      <rect x={-130} y={-40} width={190} height={30} rx={14} fill="#2A2F34" stroke={INK} strokeWidth={5} />
      {Array.from({length: 8}).map((_, i) => <rect key={i} x={-126 + ((i * 26 + lug) % 182)} y={-44} width={9} height={8} fill="#15181B" />)}
      <path d="M -150 -36 L -140 -100 Q -136 -112 -120 -112 L 96 -112 Q 128 -110 140 -80 L 150 -36 Z" fill="url(#psled)" stroke={INK} strokeWidth={5} />
      <path d="M 150 -36 Q 176 -36 176 -60" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M -128 -100 H 80" stroke="#D3D9DE" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
      {[-110, -70, -30, 10, 50].map((rx) => <circle key={rx} cx={rx} cy={-56} r={4} fill="#5E676E" stroke={INK} strokeWidth={2} />)}
      <circle cx={114} cy={-78} r={16} fill="#2A2F34" stroke={INK} strokeWidth={4} />
      <circle cx={114} cy={-78} r={9} fill="#FFF6D2" opacity={0.6 + 0.4 * (Math.sin(f / 7) > 0.9 ? 0 : 1)} />
      <circle cx={88} cy={-90} r={3.5} fill={INK} /><circle cx={100} cy={-94} r={3.5} fill={INK} />
      <path d="M 86 -66 Q 96 -60 106 -66" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <g transform={`translate(-150 -60) rotate(${-3 + 2 * Math.sin(f / 9)})`}>
        <rect x={-46} y={0} width={88} height={44} rx={5} fill="#F2F0E8" stroke={INK} strokeWidth={4} />
        <text x={-2} y={15} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={9} fill={INK}>CANDIDATE</text>
        <text x={-2} y={37} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>12</text>
      </g>
    </g>
  );
};

/** the follower trailer: a small steel tub on a short track, hitch light */
const Trailer: React.FC<{f: number; x: number; y: number; s?: number; roll?: number}> = ({f, x, y, s = 1, roll = 0}) => {
  const t = tones('#8A939B');
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs><FormGradient id="trl" t={t} softness={0.6} /></defs>
      <ContactShadow cx={0} cy={4} rx={90} ry={12} opacity={0.4} blur={6} />
      <rect x={-80} y={-30} width={150} height={26} rx={12} fill="#2A2F34" stroke={INK} strokeWidth={4} />
      {[-50, 0, 46].map((wx) => <circle key={wx} cx={wx} cy={-17} r={9} fill="#5E676E" stroke={INK} strokeWidth={3} transform={`rotate(${roll * 2} ${wx} -17)`} />)}
      <path d="M -88 -30 L -80 -84 L 76 -84 L 84 -30 Z" fill="url(#trl)" stroke={INK} strokeWidth={4} />
      <path d="M 84 -50 L 128 -46" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={-74} cy={-70} r={7} fill={(Math.floor(f / 12) % 2) ? '#F0552B' : '#7A2C1C'} stroke={INK} strokeWidth={2} />
      <path d="M -70 -78 H 60" stroke="#D3D9DE" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      <g transform="translate(-40 -84)">
        <rect x={-36} y={-36} width={72} height={34} rx={4} fill="#F2F0E8" stroke={INK} strokeWidth={3} />
        <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={7} fill={INK}>CANDIDATE</text>
        <text x={0} y={-8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>21</text>
      </g>
    </g>
  );
};

/** a mitten (olive-white overwhite cuff) that enters from an edge; tip at (x, y) */
const Mitten: React.FC<{x: number; y: number; rot?: number; s?: number; grip?: number}> = ({x, y, rot = 0, s = 1, grip = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={20} y={-34} width={380} height={68} rx={26} fill="#EEF0F2" stroke={INK} strokeWidth={5} />
    <path d="M 40 -20 H 380" stroke="#C4CCD6" strokeWidth={8} opacity={0.7} />
    <rect x={0} y={-40} width={36} height={80} rx={12} fill="#5B6340" stroke={INK} strokeWidth={4} />
    <path d={`M 4 -36 Q -60 ${-44 + grip * 8} -78 -6 Q -86 ${30 - grip * 6} -40 40 Q -6 46 4 30 Z`} fill="#6E7A3E" stroke={INK} strokeWidth={5} />
    <path d={`M -30 -34 Q -48 ${-62 + grip * 14} -24 -60 Q -8 -56 -6 -36`} fill="#6E7A3E" stroke={INK} strokeWidth={4} />
    <path d="M -54 -20 Q -66 0 -52 22" stroke="#8C9A55" strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);

/** the near plane per shot */
const NearDriftLip: React.FC<{f: number; v?: number}> = ({f, v = 0}) => (
  <g data-band="ok">
    <path d={`M -100 1940 L -100 ${1500 + v * 10} Q 160 ${1420 + v * 14} 380 ${1470} Q 620 ${1430 - v * 12} 820 ${1478} Q 1000 ${1440} 1180 ${1490} L 1180 1940 Z`} fill={SNOW} stroke={INK} strokeWidth={5} />
    <path d="M -60 1520 Q 300 1480 560 1530 Q 820 1560 1140 1520" fill="none" stroke={EDGE} strokeWidth={14} opacity={0.6} />
    {Array.from({length: 7}).map((_, i) => <circle key={i} cx={80 + i * 150 + Math.sin(f / 30 + i) * 6} cy={1560 + (i % 2) * 40} r={5} fill="#FFFFFF" opacity={0.8} />)}
  </g>
);


/** a seated snowmobile rider in overwhites, origin at the seat; looks back on cue */
const Rider: React.FC<{f: number; x: number; y: number; s?: number; facing?: 1 | -1; lookBack?: number}> = ({f, x, y, s = 1, facing = 1, lookBack = 0}) => {
  const turn = clamp01(lookBack);
  const bob = Math.sin(f / 7) * 1.5;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s * facing} ${s})`}>
      <path d="M -26 0 Q -30 -60 -14 -86 L 18 -86 Q 34 -60 30 0 Z" fill="#EEF0F2" stroke={INK} strokeWidth={4} />
      <path d="M -20 -70 Q 4 -78 26 -66" stroke="#C4CCD6" strokeWidth={6} fill="none" opacity={0.8} />
      <path d="M -10 -60 L 26 -6" stroke="#5B6340" strokeWidth={6} />
      <path d="M 16 -74 Q 46 -60 58 -44" stroke="#EEF0F2" strokeWidth={14} strokeLinecap="round" />
      <path d="M 16 -74 Q 46 -60 58 -44" stroke={INK} strokeWidth={18} strokeLinecap="round" opacity={0.0} />
      <circle cx={60} cy={-42} r={8} fill="#5B6340" stroke={INK} strokeWidth={3} />
      <g transform={`translate(2 -108) rotate(${-50 * turn})`}>
        <circle r={24} fill="#EEF0F2" stroke={INK} strokeWidth={4} />
        <ellipse cx={8 - 14 * turn} cy={2} rx={14} ry={16} fill="#B07A55" stroke={INK} strokeWidth={2.5} />
        <circle cx={4 - 14 * turn} cy={-2} r={2.4} fill={INK} /><circle cx={14 - 14 * turn} cy={-2} r={2.4} fill={INK} />
        <path d={`M ${4 - 14 * turn} 8 Q ${9 - 14 * turn} 11 ${14 - 14 * turn} 8`} stroke={INK} strokeWidth={2} fill="none" />
      </g>
    </g>
  );
};

const TINY = (p: number) => clamp01(p);

// ------------------------------------------------------------------ S1: the drift
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t1 = b(1), t2 = b(2), t3 = b(3), t4 = b(4);
  const hopK = clamp01((f - t2 + 4) / 16);
  const hop = Math.sin(Math.PI * hopK);
  const strain = f < t2 ? 1 : clamp01(1 - (f - t2) / 20);
  const lugX = lerp(300, 470, easeIO(f, t2 - 4, 22)) + Math.max(0, f - t2 - 20) * 1.2;
  const lugY = lerp(1220, 1180, easeIO(f, t2 - 2, 18));
  const gust = win(f, t3 - 4, t3 + 40) * (0.5 + 0.5 * Math.sin((f - t3) / 6));
  const walk = f * 2.2;
  const solX = 560 + f * 0.8;
  const push = easeIO(f, t4 - 10, 40);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.0, 0) + 0.04 * clamp01(fr / Math.max(1, dur)) + 0.28 * push,
    fx: lerp(560 + fr * 0.9, (solX + lugX) / 2 - 0.3 * fr, push), fy: lerp(960, 900, push)});
  return (
    <Frame p={p} cam={cam} bg={SKY.top} overlay={<>
        <Plate x={540} text="ARMY'S 11TH AIRBORNE · ALASKA" y={1250} size={34} tone="dark" p={ease(f, t1, 6) * (1 - clamp01((f - t3) / 6))} />
        {f > t2 && f < t3 + 6 && <Plate x={540} text="MACHINES · OVER SNOW" y={540} size={30} p={ease(f, t2, 8) * (1 - clamp01((f - t3) / 6))} />}
        {f > t3 && f < t4 + 4 && <Plate x={540} text="SOLDIERS ON FOOT" y={540} size={30} p={ease(f, t3, 8) * (1 - clamp01((f - t4) / 6))} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands */}
        {f > t4 && <Plate x={540} text="THE NOTICE · CAN IMPOSE SUBSTANTIAL PHYSICAL DEMANDS" displayLines={['THE NOTICE · CAN IMPOSE', 'SUBSTANTIAL PHYSICAL DEMANDS']} y={640} size={28} tone="dark" p={ease(f, t4, 8)} />}
      </>}>
      <SVG>
        <Valley f={f} px={-f * 0.9} horizon={720} />
        <g transform={`translate(${-f * 0.3} 0)`}>
          <Drift x={280} y={1230} w={640} h={150} />
          <Pulk x={solX - 150} y={1180} scale={1.1} f={f} poleX={110} poleY={-120} />
          <Soldier f={f} x={solX} y={1180} s={1.15} walk={walk} lean={0.6} strap={push} seed={1} />
          <Breath f={f} x={solX + 50} y={1180 - 370} seed={1} />
          <Pulk x={solX + 200} y={1140} scale={0.95} f={f} poleX={100} poleY={-110} />
          <Soldier f={f} x={solX + 350} y={1140} s={1.0} walk={walk + 9} lean={0.5} seed={2} />
          <Breath f={f} x={solX + 390} y={1140 - 330} seed={2} />
          <RoboMule cues={[p.b(1), p.b(2), p.b(4)]} f={f} x={lugX} y={lugY - hop * 60} scale={1.1} strain={strain} hop={0} trackRoll={f < t2 ? f * 9 : f * 4} spray={strain}
            whip={Math.sin(f / 3) * strain + (hop > 0.3 ? -0.8 : 0)} emotion={f < t2 ? 'strained' : f > t4 ? 'relieved' : 'determined'} look={f > t4 ? 0.8 : 0.2} bib="07" crate={0} seed={3} />
        </g>
        <Snowfall f={f} gust={gust} />
        <NearDriftLip f={f} v={0} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the notice
const MAP = {x: 4, y: 760, w: 580};
const ll = (lon: number, lat: number) => akProject(lon, lat, MAP);
const poly = (pts: [number, number][]) => 'M ' + pts.map(([lo, la]) => ll(lo, la).map((v) => v.toFixed(1)).join(' ')).join(' L ') + ' Z';
const CANADA: [number, number][] = [[-141, 69.6], [-130, 70], [-115, 68.6], [-100, 68], [-95, 71.5], [-85, 69.5], [-81, 63], [-78, 58], [-66, 59], [-60, 54], [-62, 46], [-67, 45], [-76, 44], [-83, 46], [-89, 48.2], [-95, 49], [-123, 49], [-131, 54.7], [-134, 58], [-141, 60.3]];
const US48: [number, number][] = [[-123, 49], [-95, 49], [-89, 48.2], [-83, 46], [-76, 44], [-67, 45], [-70, 42], [-75, 38], [-80, 32], [-82, 26], [-87, 30], [-97, 26], [-106, 31.5], [-117, 32.5], [-120, 34.5], [-124.5, 42]];

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t5 = b(5), t6 = b(6), t7 = b(7);
  const slap = ease(f, t5, 14);
  const mapIn = easeIO(f, t6 - 8, 14);
  const line = clamp01((f - t6) / 26);
  const [mx, my] = ll(-94, 46);
  const [ax, ay] = ll(-147.7, 64.8);
  const canada = clamp01((f - t6 - 6) / 16);
  const stamp = snapO(f, t7, 10);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.06, clamp01(fr / Math.max(1, dur))), fx: 540, fy: 960});
  const tumbleX = lerp(1300, 560, slap), tumbleR = lerp(220, -3, slap);
  return (
    <Frame p={p} cam={cam} bg="#D9DCDA" overlay={<>
        <Plate x={540} text="DEFENSE INNOVATION HUB · MINNESOTA" y={1250} size={30} tone="dark" p={ease(f, t5 + 6, 8)} />
        {f > t6 && f < t7 + 2 && <Plate x={540} text="WITH THE 11TH AIRBORNE" y={1170} size={28} p={ease(f, t6 + 4, 8) * (1 - clamp01((f - t7 + 6) / 6))} />}
        {f > t7 && <Plate x={540} text="CALL FOR TECHNOLOGY · DECEMBER 1ST" y={1170} size={28} p={ease(f, t7, 6)} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands*/}
      </>}>
      <SVG>
        {/* the insert: Lug's grille, very close, snow behind */}
        <g opacity={1 - mapIn}>
          <rect data-band="ok" x={-100} y={-100} width={1280} height={2120} fill={SKY.mid} />
          <Snowfall f={f} gust={0.6} n={40} seed={4} />
          <RoboMule cues={[p.b(5)]} tag={false} f={f} x={360} y={2050} scale={3.6} strain={0.15} emotion={slap > 0.5 ? 'curious' : 'determined'} look={slap > 0.5 ? -0.6 : 0} crate={0} bib="" seed={3} />
          <g transform={`translate(${tumbleX} ${lerp(500, 1000, slap)}) rotate(${tumbleR}) scale(${lerp(0.6, 1, slap)})`}>
            <rect x={-260} y={-180} width={520} height={360} rx={6} fill="#D9DCDA" stroke={INK} strokeWidth={5} />
            {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={-220} y1={-120 + k * 50} x2={220} y2={-120 + k * 50} stroke="#8D9496" strokeWidth={6} />)}
          </g>
        </g>
        {/* the printed map fills the frame as its own world */}
        {mapIn > 0 && (
          <g opacity={mapIn}>
            <HeldTravel f={f} x={60} y={470} w={960} h={110} mode="sweep" period={1.3} seed={5} strength={0.3} />
            <rect data-band="ok" x={-100} y={-100} width={1280} height={2120} fill="#D9DCDA" />
            {Array.from({length: 26}).map((_, k) => <line key={k} data-band="ok" x1={-100} y1={k * 80} x2={1280} y2={k * 80 + 6} stroke="#CDD1CF" strokeWidth={2} />)}
            <rect x={60} y={470} width={960} height={110} rx={4} fill={f > t7 - 4 && f < t7 + 6 ? "#E9E4D6" : "#2B2A27"} stroke={INK} strokeWidth={4} />
            <text x={540} y={515} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill="#E9E4D6">SOURCES SOUGHT · NORTH 27-1</text>
            <text x={540} y={556} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill="#B9BDB9">ARCTIC TACTICAL RESUPPLY · WINTER TERRAIN</text>
            <g opacity={canada}>
              <path d={poly(CANADA)} fill="#E6E8E4" stroke="#5E6466" strokeWidth={2.5} strokeDasharray="0" />
              <path d={poly(US48)} fill="#E2E4DF" stroke="#5E6466" strokeWidth={2.5} />
              <text x={ll(-110, 60)[0]} y={ll(-110, 60)[1]} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill="#6F7577">CANADA</text>
            </g>
            <AlaskaOutline x={MAP.x} y={MAP.y} w={MAP.w} fill="#EEF0EC" stroke={INK} strokeWidth={3} shadow={4} />
            <path d={`M ${mx} ${my} Q ${(mx + ax) / 2} ${Math.min(my, ay) - 220} ${ax} ${ay}`} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="14 12"
              pathLength={1} strokeDashoffset={0} opacity={line > 0 ? 1 : 0} style={{strokeDasharray: `${0.02} ${0.015}`}} />
            <path d={`M ${mx} ${my} Q ${(mx + ax) / 2} ${Math.min(my, ay) - 220} ${ax} ${ay}`} fill="none" stroke="#D9DCDA" strokeWidth={9}
              pathLength={1} strokeDasharray="1 1" strokeDashoffset={-line} />
            <g transform={`translate(${mx} ${my})`}>
              <ContactShadow cx={0} cy={4} rx={16} ry={5} opacity={0.4} blur={3} />
              <circle r={16} fill="#2B2A27" stroke={INK} strokeWidth={4} />
              <Lab text="DEFENSE INNOVATION HUB" x={-150} y={56} size={18} />
            </g>
            <g transform={`translate(${ax} ${ay - 30 * (1 - snapO(f, t6 + 22, 10))})`} opacity={clamp01((f - t6 - 20) / 4)}>
              <ContactShadow cx={0} cy={34} rx={16} ry={5} opacity={0.4} blur={3} />
              <path d="M 0 30 L -14 0 A 16 16 0 1 1 14 0 Z" fill="#B9D531" stroke={INK} strokeWidth={4} />
              <Lab text="11TH AIRBORNE" x={10} y={-50} size={20} />
            </g>
            {stamp > 0.01 && (
              <g transform={`translate(${mx - 250} ${my + 150 - 260 * (1 - stamp)}) scale(${(2.4 - 1.4 * stamp) * 0.8}) rotate(${-2 - 14 * (1 - stamp)})`} opacity={clamp01(stamp * 1.4)}>
                <rect x={-300} y={-42} width={600} height={84} rx={6} fill="none" stroke="#2B2A27" strokeWidth={6} />
                <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill="#2B2A27">CALL FOR TECHNOLOGY</text>
              </g>
            )}
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the candidates
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t8 = b(8), t9 = b(9);
  const roll = (a: number, from: number, to: number) => lerp(from, to, ease(f, a - 10, 22));
  const cam = (fr: number): Cam => ({z: lerp(1.04, 1.0, easeIO(fr, 0, Math.max(1, dur))), fx: 540, fy: lerp(900, 980, easeIO(fr, 0, Math.max(1, dur)))});
  const pin = snapO(f, 0, 12);
  const sx9 = lerp(1500, 980, ease(f, t9 - 8, 30));
  return (
    <Frame p={p} cam={cam} bg={SNOW} overlay={<>
        <Plate x={540} text="ROBOT MULES · SMALL GROUND ROBOTS · POWERED SLEDS" displayLines={['ROBOT MULES · SMALL GROUND', 'ROBOTS · POWERED SLEDS']} y={545} size={28} p={ease(f, t8 + 4, 8) * (1 - clamp01((f - t9 + 4) / 5))} />
        {f > t9 && <Plate x={540} text="TRAILERS THAT FOLLOW" y={545} size={30} p={ease(f, t9 + 4, 8)} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands */}
      </>}>
      <SVG>
        <rect data-band="ok" x={-100} y={-100} width={1280} height={2120} fill="#E4E9F3" />
        {Array.from({length: 7}).map((_, i) => <Spruce key={i} x={-60 + i * 190} y={640 + (i % 2) * 30} h={210} seed={i + 30} tone={SPRUCE} />)}
        <path data-band="ok" d="M -100 800 Q 540 740 1180 810 L 1180 1480 Q 540 1420 -100 1490 Z" fill={SNOW} stroke={INK} strokeWidth={4} />
        <path data-band="ok" d="M -100 1000 Q 540 960 1180 1010 L 1180 1160 Q 540 1110 -100 1170 Z" fill="#E1E7F2" />
        {Array.from({length: 14}).map((_, i) => <ellipse key={i} data-band="ok" cx={-40 + i * 90} cy={1080 + Math.sin(i) * 14} rx={16} ry={7} fill={SHADE} opacity={0.45} />)}
        {Array.from({length: 6}).map((_, i) => <Spruce key={`n${i}`} x={-80 + i * 230} y={1720 + (i % 2) * 30} h={300} seed={i + 40} tone={SPRUCE} />)}
        {Array.from({length: 9}).map((_, i) => <Spruce key={`m${i}`} x={-40 + i * 140} y={790 + (i % 3) * 14} h={150 + (i % 3) * 30} seed={i + 60} tone="#2C4A42" />)}
        <g transform={`translate(600 ${1180 - 40 * (1 - pin)})`}>
          <ContactShadow cx={0} cy={6} rx={22} ry={6} opacity={0.4} blur={3} />
          <rect x={-5} y={-90} width={10} height={90} fill="#6A5640" stroke={INK} strokeWidth={3} />
          <path d="M 0 -84 L -22 -120 A 26 26 0 1 1 22 -120 Z" fill="#B9D531" stroke={INK} strokeWidth={4} />
        </g>
        <RoboMule cues={[p.b(8), p.b(9)]} f={f} x={roll(t8, -300, 190)} y={1200} scale={0.8} trackRoll={roll(t8, -300, 220)} emotion="eager" look={0.4} crate={0} bib="07" seed={3} />
        <ShowBot cues={[p.b(8), p.b(9)]} f={f} x={roll(t8 + 6, -300, 450)} y={1215} scale={0.8} roll={roll(t8 + 6, -300, 430)} emotion="curious" dial={0.6} dishTilt={0.2} />
        <PowerSled f={f} x={roll(t8 + 12, -400, 760)} y={1230} s={0.85} roll={roll(t8 + 12, -400, 760)} />
        {f > t9 - 30 && (
          <g>
            <Trailer f={f} x={sx9 + 230} y={1250} s={0.75} roll={f} />
            <Snowmachine f={f} x={sx9} y={1250} scale={1.05} facing={-1} speed={1 - ease(f, t9 - 8, 30)} body="#6B7048" />
            <Rider f={f} x={sx9 + 46} y={1192} s={0.62} facing={-1} lookBack={ease(f, t9 + 24, 10)} />
          </g>
        )}
        <Snowfall f={f} gust={0.2} n={45} seed={6} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the score (charcoal panel)
const GAUGES = ['MISSION PERFORMANCE', 'AUTONOMY LEVEL', 'ROUTE COMPLETED', 'SETUP TIME'];
const Gauge: React.FC<{f: number; label: string; x: number; y: number; w?: number; lit?: number; needle?: number; big?: boolean}> = ({f, label, x, y, w = 600, lit = 1, needle = 0.5, big = false}) => {
  const h = big ? 150 : 110;
  const r = big ? 50 : 38;
  const a = (-120 + 240 * needle - 90) * Math.PI / 180;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} rx={12} fill="#161513" opacity={0.6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#3A3833" stroke={INK} strokeWidth={5} />
      <path d={`M ${-w / 2 + 14} ${-h / 2 + 8} H ${w / 2 - 20}`} stroke="#8E8A80" strokeWidth={4} strokeLinecap="round" />
      <circle cx={-w / 2 + r + 22} cy={0} r={r} fill="#E9E4D6" stroke={INK} strokeWidth={4} opacity={0.5 + 0.5 * lit} />
      <line x1={-w / 2 + r + 22} y1={0} x2={-w / 2 + r + 22 + (r - 8) * Math.cos(a)} y2={(r - 8) * Math.sin(a)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <text x={-w / 2 + 2 * r + 44} y={big ? 14 : 10} fontFamily={MONO} fontWeight={800} fontSize={big ? 34 : 26} fill="#E9E4D6" opacity={0.55 + 0.45 * lit}>{label}</text>
      <circle cx={w / 2 - 26} cy={0} r={9} fill="#5A574F" stroke={INK} strokeWidth={2} />
    </g>
  );
};

const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t10 = b(10), t11 = b(11), t12 = b(12), t13 = b(13), t14 = b(14);
  const climb = easeIO(f, t11 - 5, 14);
  const casc = ease(f, t12 - 4, 16);
  // slot y for each gauge: autonomy climbs from slot 2 to slot 0, then MISSION seats at 0 and autonomy drops to 1
  const slotY = (i: number) => 592 + i * 142;
  const autoSlot = f < t12 ? lerp(2, 0, climb) : lerp(0, 1, casc);
  const missSlot = f < t12 ? lerp(-1.4, -1.4, 0) : lerp(-1.4, 0, casc);
  const routeSlot = f < t11 ? 1 : lerp(1, 2, climb);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.015, clamp01(fr / Math.max(1, dur))), fx: 540, fy: 960});
  const scaleIn = ease(f, t13 - 6, 10);
  const nudge1 = win(f, t14 + 2, t14 + 14), nudge2 = win(f, t14 + 20, t14 + 32);
  const step1 = f > t14 + 8 ? 1 : 0, step2 = f > t14 + 24 ? 1 : 0;
  const exit = easeIO(f, t14 + 36, 24);
  const tagIn = (k: number) => snapO(f, t10 - 5 + k * 4, 9);
  return (
    <Frame p={p} cam={cam} bg="#2B2A27" grade={{warmth: 0.06}} overlay={<>
        {f < t12 + 2 && <Plate x={540} text="REMOTE · SUPERVISED · AUTONOMOUS" y={1250} size={30} tone="dark" p={ease(f, t10, 8) * (1 - clamp01((f - t12 + 6) / 6))} />}
        {f > t12 && f < t13 + 2 && <Plate x={540} text="MISSION PERFORMANCE · NOT AUTONOMY LEVEL ALONE" displayLines={['MISSION PERFORMANCE', 'NOT AUTONOMY LEVEL ALONE']} y={1225} size={30} tone="dark" p={ease(f, t12 + 4, 8) * (1 - clamp01((f - t13 + 6) / 6))} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands*/}
                {f > t14 && <Plate x={540} text="OPERATOR INTERVENTION" y={1250} size={30} tone="dark" p={ease(f, t14, 8)} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands*/}
      </>}>
      <SVG>
        <rect data-band="ok" x={-100} y={-100} width={1280} height={2120} fill="#2B2A27" />
        {Array.from({length: 12}).map((_, k) => <circle key={k} data-band="ok" cx={70 + (k % 2) * 940} cy={520 + Math.floor(k / 2) * 150} r={7} fill="#4A473F" stroke={INK} strokeWidth={2} />)}
        <rect x={170} y={490} width={740} height={600} rx={18} fill="#24231F" stroke={INK} strokeWidth={6} />
        {/* mode tags on the rail */}
        {['REMOTE', 'SUPERVISED', 'AUTONOMOUS'].map((m, k) => (
          <g key={m} transform={`translate(${385 + k * 212} ${498 - 180 * (1 - tagIn(k))}) rotate(${12 * (1 - tagIn(k)) * (k - 1)})`} opacity={clamp01(tagIn(k) * 2)}>
            <rect x={-92} y={-22} width={184} height={38} rx={6} fill="#E9E4D6" stroke={INK} strokeWidth={4} />
            <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>{m}</text>
          </g>
        ))}
        <HeldTravel f={f} x={170} y={490} w={740} h={600} mode="sweep" period={1.2} seed={2} strength={0.14} />
        <Gauge f={f} label={GAUGES[3]} x={540} y={slotY(3)} lit={0.6} needle={0.5} />
        <Gauge f={f} label={GAUGES[2]} x={540} y={slotY(routeSlot)} lit={0.7} needle={0.5} />
        <Gauge f={f} label={GAUGES[1]} x={540} y={slotY(autoSlot)} lit={1} needle={0.5} />
        {f >= t12 - 2 && <Gauge f={f} label={GAUGES[0]} x={540} y={slotY(missSlot)} w={680} lit={1} needle={0.5} big />}
        {/* the floor: steel kick plate, scale, counters */}
        <rect data-band="ok" x={-100} y={1290} width={1280} height={660} fill="#1D1C19" />
        <rect data-band="ok" x={-100} y={1290} width={1280} height={18} fill="#6B6A63" stroke={INK} strokeWidth={4} />
        <g data-band="ok">
          {Array.from({length: 60}).map((_, k) => {
            const cx = -60 + (k % 12) * 110 + (Math.floor(k / 12) % 2) * 55, cy = 1360 + Math.floor(k / 12) * 110;
            return <path key={k} d={`M ${cx - 26} ${cy + 8} L ${cx + 18} ${cy - 10}`} stroke="#3A3833" strokeWidth={9} strokeLinecap="round" />;
          })}
          {[1500, 1740].map((yy) => <rect key={yy} x={-100} y={yy} width={1280} height={10} fill="#2E2C27" />)}
          {Array.from({length: 9}).map((_, k) => <circle key={`r${k}`} cx={40 + k * 125} cy={1322} r={6} fill="#8E8A80" stroke={INK} strokeWidth={2} />)}
        </g>
        <g transform={`translate(540 ${1180})`} opacity={scaleIn}>
          <rect x={-300} y={-14} width={600} height={28} rx={6} fill="#8A939B" stroke={INK} strokeWidth={4} />
          <rect x={-300} y={-70} width={600} height={40} rx={6} fill="#E9E4D6" stroke={f > t13 + 4 ? '#C8D69A' : INK} strokeWidth={f > t13 + 4 ? 7 : 4} strokeDasharray="14 8" />
          <text x={0} y={-42} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>MAY INCLUDE · PAYLOAD DELIVERED</text>
        </g>
        {[[150, step1, 'L', 1085], [930, step2, 'G', 1048]].map(([cx, st, , cy]) => (
          <g key={String(cx)} transform={`translate(${cx} ${cy})`}>
            <rect x={-80} y={-44} width={160} height={40} rx={6} fill="#E9E4D6" stroke={INK} strokeWidth={4} />
            <text x={0} y={-16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>{`STEP-INS ${Number(st) > 0 ? '?' : ' '}`}</text>
            <path d={`M 0 -44 Q ${540 - Number(cx) > 0 ? 60 : -60} -200 ${540 - Number(cx)} ${slotY(autoSlot) - Number(cy) + 30}`} fill="none" stroke="#8E8A80" strokeWidth={3} strokeDasharray="6 8" opacity={f > t14 ? 0.9 : 0} />
          </g>
        ))}
        <g transform={`translate(${900 * exit} 0)`}>
          <RoboMule cues={[p.b(10), p.b(12), p.b(13), p.b(14)]} f={f} x={130 + nudge1 * 14} y={1290} scale={0.62} trackRoll={f * (exit > 0 ? 8 : 1)} emotion={f > t13 ? 'pleased' : 'curious'} look={f < t13 ? 0.3 : 0} crate={1} bib="07"
            tagPulse={win(f, t13, t13 + 20)} seed={3} />
          <ShowBot cues={[p.b(10), p.b(12), p.b(13), p.b(14)]} f={f} x={955 - nudge2 * 14} y={1290} scale={0.58} roll={f * (exit > 0 ? 8 : 1)} emotion={f > t13 ? 'pleased' : 'curious'} dial={0.6} dishTilt={f > t12 ? 0.3 : 0} />
        </g>
        {f > t14 - 6 && f < t14 + 22 && <Mitten x={lerp(-260, 240, ease(f, t14 - 6, 9)) - 120 * clamp01((f - t14 - 14) / 8)} y={1222} rot={180} s={0.7} grip={nudge1} />}
        {f > t14 + 12 && <Mitten x={lerp(1340, 830, ease(f, t14 + 12, 9))} y={1120} rot={0} s={0.7} grip={nudge2} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: Minnesota, then the bubble
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t15 = b(15), t16 = b(16), t17 = b(17);
  const cross = clamp01((f - t15 + 6) / Math.max(1, t17 - t15));
  const enter = ease(f, t15 - 6, 10);
  const rx = lerp(450, 662, cross) - 760 * (1 - enter), ry = lerp(1280, 912, cross);
  const letters = 'RELEVANT EVIDENCE';
  const shown = Math.round(letters.length * clamp01((f - t15 + 4) / Math.max(10, t16 - t15 + 6)));
  const bub = ease(f, t16 - 5, 9);
  const swell = easeIO(f, t17 - 6, 18);
  const bx = 760, by = 700 - 30 * bub;
  const br = lerp(10, 230, bub) + swell * 1500;
  const rise = easeIO(f, t17 + 18, Math.max(30, dur - t17 - 18));
  const cam = (fr: number): Cam => ({z: 1.0, fx: 540, fy: 960});
  return (
    <Frame p={p} cam={cam} bg="#DAD7CF" grade={{warmth: 0.02}} overlay={<>
        {f < t16 + 2 && <Plate x={540} text="PLANNED · CAMP RIPLEY, MINNESOTA · MARCH 2027" y={540} size={26} p={ease(f, t15, 8) * (1 - clamp01((f - t16 + 6) / 6))} />}
        {f > t16 && f < t17 + 2 && <Plate x={540} text="RELEVANT EVIDENCE · NOT A SUBSTITUTE FOR ARCTIC TESTING" displayLines={['RELEVANT EVIDENCE · NOT A', 'SUBSTITUTE FOR ARCTIC TESTING']} y={560} size={28} tone="dark" p={ease(f, t16, 8) * (1 - clamp01((f - t17 + 6) / 6))} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands*/}
        {f > t17 + 10 && <Plate x={540} text="ALASKA" y={560} size={34} tone="dark" p={ease(f, t17 + 12, 8)} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands */}
      </>}>
      <SVG>
        <rect data-band="ok" x={-100} y={-100} width={1280} height={920} fill="#DAD7CF" />
        <path data-band="ok" d="M -100 640 Q 200 600 500 630 Q 800 660 1180 610 L 1180 700 Q 700 740 300 700 Q 100 690 -100 720 Z" fill="#CFCBC2" />
        <path data-band="ok" d="M -100 460 Q 300 430 700 470 Q 950 490 1180 450 L 1180 520 Q 800 560 400 520 Q 100 500 -100 540 Z" fill="#E3E0D9" />
        <path data-band="ok" d="M -100 820 Q 300 800 600 812 Q 900 820 1180 806 L 1180 840 L -100 840 Z" fill="#B8B4AA" stroke={INK} strokeWidth={3} />
        {Array.from({length: 18}).map((_, i) => <path key={i} data-band="ok" d={`M ${-60 + i * 70} 820 l 14 -40 l 14 40 Z`} fill="#8F948A" stroke={INK} strokeWidth={2} opacity={0.8} />)}
        <rect data-band="ok" x={-100} y={830} width={1280} height={1100} fill="#ECEDEE" />
        {/* two plowed lanes on a long diagonal into depth */}
        <path data-band="ok" d="M -260 1920 L 600 900 L 690 900 L 240 1920 Z" fill="#F7F7F5" stroke={INK} strokeWidth={4} />
        {Array.from({length: 14}).map((_, k) => <path key={`rt${k}`} data-band="ok" d={`M ${lerp(-150, 610, k / 14)} ${lerp(1920, 900, k / 14)} l ${lerp(30, 6, k / 14)} -2`} stroke="#C9CDD3" strokeWidth={lerp(6, 2, k / 14)} />)}
        <path data-band="ok" d="M 360 1920 L 720 900 L 810 900 L 900 1920 Z" fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        <path data-band="ok" d="M 300 1920 L 705 900 M 960 1920 L 825 900 M -320 1920 L 585 900" stroke="#B9BEC6" strokeWidth={10} opacity={0.6} />
        {[0, 1, 2].map((k) => <path key={k} data-band="ok" d={`M ${-40 + k * 360} 1440 Q ${200 + k * 300} 1400 ${380 + k * 330} 1450`} fill="none" stroke="#CFD2D6" strokeWidth={30} />)}
        <g data-band="ok" data-hidden="ok">
          {shown > 0 && <text data-hidden="ok" x={300} y={1250} fontFamily={MONO} fontWeight={800} fontSize={38} fill="#6E747C" transform="rotate(-58 300 1250)">{letters.slice(0, shown)}</text>}
        </g>
        {/* the Camp Ripley sign */}
        <g transform="translate(150 1010)" data-hidden="ok">
          <ContactShadow cx={0} cy={6} rx={60} ry={10} opacity={0.4} blur={5} />
          <rect x={-8} y={-210} width={16} height={210} fill="#6A5640" stroke={INK} strokeWidth={4} />
          <g transform={`rotate(${2 * Math.sin(f / 14) + 26 * Math.exp(-Math.max(0, f - t15 + 4) / 14) * Math.sin(Math.max(0, f - t15 + 4) / 2.5) * (f > t15 - 4 ? 1 : 0)} 0 -200)`}>
            <rect x={-150} y={-280} width={300} height={90} rx={8} fill="#2F4A3A" stroke={INK} strokeWidth={5} />
            <path d="M -150 -276 Q 0 -300 150 -276 L 150 -270 L -150 -270 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} />
            <text x={0} y={-238} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill="#EDEBE3">CAMP RIPLEY</text>
            <text x={0} y={-208} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#C9CDC2">MINNESOTA</text>
          </g>
        </g>
        <RoboMule cues={[p.b(15), p.b(16)]} f={f} x={rx} y={ry} scale={lerp(0.6, 0.2, cross)} trackRoll={f * 5} emotion="determined" look={f > t16 ? 0.6 : 0.2} crate={1} bib="07" seed={3} />
        <ShowBot cues={[p.b(15), p.b(16)]} f={f} x={rx + lerp(150, 70, cross)} y={ry + lerp(40, 18, cross)} scale={lerp(0.58, 0.19, cross)} roll={f * 5} emotion="curious" dial={0.6} dishTilt={f > t16 ? -0.3 : 0} />
        <Snowfall f={f} gust={win(f, t15 - 8, t15 + 30) * 1.6} n={130} seed={12} />
        <HeldTravel f={f} x={40} y={900} w={770} h={520} mode="shadow" period={2.4} seed={7} strength={0.3} clipD="M 40 1420 L 600 900 L 810 900 L 640 1420 Z" />
        {/* the Alaska drift bubble: a miniature spruce valley in a blizzard */}
        {bub > 0.01 && (
          <g>
            <defs><clipPath id="bubclip"><circle cx={bx} cy={by} r={br} /></clipPath></defs>
            <g clipPath="url(#bubclip)">
              <g transform={`translate(${lerp(bx - 540 * Math.min(1, br / 960), 0, swell)} ${lerp(by - 960 * Math.min(1, br / 960), 0, swell) + rise * 260}) scale(${lerp(Math.min(1, br / 960), 1, swell)})`}>
                <Valley f={f} px={0} horizon={900} seed={9} />
                <Snowfall f={f} gust={0.8} n={60} seed={9} />
                {swell > 0.5 && (
                  <g opacity={clamp01((swell - 0.5) * 3)}>
                    <path d="M 200 1300 Q 540 1150 900 1000" fill="none" stroke="#DCE3F0" strokeWidth={30} />
                    {[470, 560].map((mx, k) => <g key={mx} transform={`translate(${mx} ${1200 - k * 14}) scale(2.6)`}><rect x={-7} y={-34} width={14} height={30} rx={5} fill="#EEF0F2" stroke={INK} strokeWidth={2} /><circle cx={0} cy={-40} r={7} fill="#EEF0F2" stroke={INK} strokeWidth={2} /><rect x={-11} y={-30} width={8} height={14} rx={2} fill="#5B6340" /></g>)}
                    <rect x={600} y={1150} width={90} height={30} rx={8} fill="#5B6340" stroke={INK} strokeWidth={3} />
                  </g>
                )}
              </g>
            </g>
            {swell < 0.9 && <circle cx={bx} cy={by} r={br} fill="none" stroke={INK} strokeWidth={5} />}
            {swell < 0.2 && [0, 1, 2].map((k) => <circle key={k} cx={lerp(rx + 30, bx - br * 0.8, (k + 1) / 4)} cy={lerp(ry - 120, by + br * 0.8, (k + 1) / 4)} r={6 + k * 4} fill="#FFFFFF" stroke={INK} strokeWidth={3} opacity={bub} />)}
            {swell < 0.3 && <line x1={bx - br - 40} y1={by + br + 20} x2={bx - br - 40} y2={by - br - 20} stroke={INK} strokeWidth={4} strokeDasharray="12 10" opacity={bub * (1 - swell * 3)} />}
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the trail edge
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t18 = b(18), t19 = b(19);
  const arrive = (d: number) => ease(f, t18 - 14 + d, 22);
  const lift = easeIO(f, t19 - 4, 22);
  const tagR = clamp01((f - t19 - 4) / 22);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, Math.max(1, dur))), fx: 540, fy: lerp(960, 930, easeIO(fr, 0, Math.max(1, dur)))});
  const crateX = lerp(780, 560, lift), crateY = lerp(960, 966, lift) - 70 * Math.sin(Math.PI * lift);
  return (
    <Frame p={p} cam={cam} bg={SKY.top} overlay={<>
        {f < t19 + 2 && <Plate x={540} text="NOT A COMMITMENT TO PROCURE" y={540} size={30} p={ease(f, t18 + 6, 8) * (1 - clamp01((f - t19 + 6) / 6))} />}
        {f > t19 - 2 && <Plate x={540} text="WHAT REACHES THE SOLDIER" y={545} size={36} tone="dark" p={ease(f, t19, 8)} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands*/}
      </>}>
      <SVG>
        <Valley f={f} px={-f * 0.2} horizon={700} seed={3} warm />
        {/* the trail */}
        <path data-band="ok" d="M -100 1180 Q 540 1040 1180 980 L 1180 1100 Q 540 1150 -100 1300 Z" fill="#E1E7F2" stroke={INK} strokeWidth={3} />
        {/* the empty trail cache */}
        <g transform="translate(540 990)">
          <ContactShadow cx={0} cy={8} rx={90} ry={12} opacity={0.4} blur={6} />
          <rect x={-80} y={-24} width={160} height={24} rx={4} fill="#8B6A46" stroke={INK} strokeWidth={4} />
          {[-60, 60].map((lx) => <rect key={lx} x={lx - 8} y={0} width={16} height={30} fill="#6A5640" stroke={INK} strokeWidth={3} />)}
        </g>
        {/* the stake tag */}
        <g transform="translate(150 1080)">
          <ContactShadow cx={0} cy={4} rx={22} ry={6} opacity={0.4} blur={3} />
          <rect x={-6} y={-170} width={12} height={170} fill="#6A5640" stroke={INK} strokeWidth={3} />
          <g transform={`translate(0 -160) rotate(${8 + 10 * Math.sin(f / 5)})`}>
            <path d="M 0 0 L 6 14" stroke={INK} strokeWidth={2} />
            <rect x={-10} y={14} width={70} height={42} rx={4} fill="#C9B48A" stroke={INK} strokeWidth={3} />
            <path d="M 0 26 H 46 M 0 36 H 40" stroke="#8C7A55" strokeWidth={3} />
          </g>
        </g>
        {/* the soldiers' pulk and the soldier */}
        <Pulk x={880} y={990} scale={0.7} f={f} poleX={90} poleY={-90} load />
        <Soldier f={f} x={700} y={1000} s={0.72} facing={-1} lean={0.2} seed={1} pose={lift > 0.05 && lift < 0.98 ? 'carry' : 'stand'} />
        <Soldier f={f} x={980} y={950} s={0.6} facing={-1} seed={4} />
        <g transform={`translate(${crateX} ${crateY})`}>
          <ContactShadow cx={0} cy={4} rx={50} ry={8} opacity={0.35 * lift} blur={4} />
          <rect x={-46} y={-56} width={92} height={56} rx={4} fill="#B98A55" stroke={INK} strokeWidth={4} />
          {[-24, 0, 24].map((cx) => <line key={cx} x1={cx} y1={-56} x2={cx} y2={0} stroke="#8A6236" strokeWidth={3} />)}
        </g>
        {/* the four candidates roll up and wait */}
        <Trailer f={f} x={lerp(-300, 150, arrive(18))} y={1240} s={0.62} roll={f} />
        <Snowmachine f={f} x={lerp(-300, 330, arrive(14))} y={1240} scale={0.7} speed={1 - arrive(14)} body="#6B7048" />
        <Rider f={f} x={lerp(-300, 330, arrive(14)) - 31} y={1203} s={0.42} facing={1} lookBack={0} />
        <PowerSled f={f} x={lerp(-300, 520, arrive(10))} y={1225} s={0.55} roll={f * (1 - arrive(10))} />
        <ShowBot cues={[p.b(18), p.b(19)]} f={f} x={lerp(-300, 700, arrive(5))} y={1215} scale={0.5} roll={lerp(-300, 700, arrive(5))} emotion="neutral" dial={0.6} look={-0.4} />
        <RoboMule cues={[p.b(18), p.b(19)]} f={f} x={lerp(1350, 880, arrive(0))} y={1205} scale={0.6} trackRoll={lerp(1350, 880, arrive(0))} emotion="curious" look={-0.6}
          crate={0} bib="07" tagPulse={win(f, t19, t19 + 40)} facing={-1} seed={3} />
        <Snowfall f={f} gust={0.3} n={50} seed={8} />
        <NearDriftLip f={f} v={2} />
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

export const ep1206Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1206Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1206: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 10.2, 15.1, 20.6, 31.3, 38.0, 43.4].map((x) => Math.round(x * 30));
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
            <EndCredits data={credits} durationInFrames={credits.frames} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
