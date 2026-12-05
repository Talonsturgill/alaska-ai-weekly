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
import {BushPlane} from './lib/vehicles';
import {Dauber, FalseRock, FalseAlarm, AerialCaribou, SurveyPhoto, herdLayout, Dot, DC} from './lib/dotcount';
import {HeldProp, HeldTravel} from './lib/heldidle';
import {IDS} from './Ep1205Ids';

// Dottie and the Rock, 2026-12-05. art_direction.json (Gate 0D round 2): S1 Fish and Game's graphite light table lit from below, S3 and S5 a
// clear white Sherbrooke lab bench, so neither the machine nor the review sits on Fish and Game's table. ORANGE is Fish and Game's dots only,
// LEMON every machine dot, GRAPHITE the reviewer's pencil. DOTTIE (lib/dotcount Dauber) is a felt-nib dot dauber, never a stamp. ROCKY is a
// caribou-shaped boulder: Fish and Game's dot skips him in frame 1, the machine dots him at the rehook, a person lifts that dot in the button.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#13232A', cream: '#FFF4DE', paper: '#1B2228', hi: '#8FD8CF', red: '#C7303A', orange: DC.orange, orangeD: DC.orangeD,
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
/** S1: Fish and Game's photo light table, a graphite housing around warm glowing glass that is the only key, lit from below */
const Table: React.FC<{f: number; glass?: {x: number; y: number; w: number; h: number}}> = ({f, glass = {x: 40, y: 440, w: 1000, h: 860}}) => (
  <g>
    <defs>
      <radialGradient id="glassglow" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0" stopColor="#FFFBEE" /><stop offset="0.7" stopColor={C.glass} /><stop offset="1" stopColor="#F2E2BC" />
      </radialGradient>
      <radialGradient id="spill" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#FFE9B8" stopOpacity={0.35 + 0.03 * Math.sin(f / 23)} /><stop offset="1" stopColor="#FFE9B8" stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect data-band="ok" x={-200} y={-200} width={1480} height={2400} fill={C.housing} />
    {Array.from({length: 40}).map((_, k) => (
      <line key={k} data-band="ok" x1={-200} y1={-160 + k * 58} x2={1280} y2={-150 + k * 58} stroke={k % 2 ? '#222A31' : '#161C21'} strokeWidth={3} />
    ))}
    <rect data-band="ok" x={-200} y={-200} width={1480} height={2400} fill="url(#spill)" />
    <rect data-band="ok" x={glass.x - 24} y={glass.y - 24} width={glass.w + 48} height={glass.h + 48} rx={18} fill={C.rim} stroke={INK} strokeWidth={5} />
    {[[glass.x - 10, glass.y - 10], [glass.x + glass.w + 10, glass.y - 10], [glass.x - 10, glass.y + glass.h + 10], [glass.x + glass.w + 10, glass.y + glass.h + 10]].map(([sx, sy], i) => (
      <circle key={i} data-band="ok" cx={sx} cy={sy} r={6} fill="#56616B" stroke={INK} strokeWidth={2} />
    ))}
    <rect data-band="ok" x={glass.x} y={glass.y} width={glass.w} height={glass.h} rx={8} fill="url(#glassglow)" stroke={INK} strokeWidth={4} />
  </g>
);

/** S3 and S5: a clear white Sherbrooke lab bench, pale steel backsplash, cool window daylight from the left */
const Bench: React.FC<{f: number; top?: number; window?: boolean}> = ({f, top = 820, window = true}) => (
  <g>
    <defs>
      <linearGradient id="splash" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E4EBEE" /><stop offset="1" stopColor={C.splash} /></linearGradient>
      <linearGradient id="benchtop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor={C.bench} /></linearGradient>
    </defs>
    <rect data-band="ok" x={-200} y={-200} width={1480} height={top + 200} fill="url(#splash)" />
    {Array.from({length: 7}).map((_, i) => <line key={i} data-band="ok" x1={-100} y1={160 + i * 100} x2={1200} y2={160 + i * 100} stroke="#C7D1D6" strokeWidth={3} />)}
    {window && (
      <g data-band="ok">
        <rect x={-40} y={150} width={330} height={540} fill="#BFDDEA" stroke={INK} strokeWidth={6} />
        <path d="M -40 560 L 60 560 L 60 500 L 150 500 L 150 540 L 290 540 L 290 690 L -40 690 Z" fill="#C9B9A3" stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={-20 + i * 70} y={580} width={30} height={40} fill="#E9F1F4" stroke={INK} strokeWidth={2} />)}
        <line x1={125} y1={150} x2={125} y2={690} stroke={INK} strokeWidth={6} />
        <line x1={-40} y1={420} x2={290} y2={420} stroke={INK} strokeWidth={6} />
      </g>
    )}
    <rect data-band="ok" x={-200} y={top} width={1480} height={1920 - top} fill="url(#benchtop)" />
    <rect data-band="ok" x={-200} y={top} width={1480} height={16} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
    {Array.from({length: 6}).map((_, i) => <line key={`g${i}`} data-band="ok" x1={-100} y1={top + 120 + i * 110} x2={1200} y2={top + 130 + i * 110} stroke="#DCE3E6" strokeWidth={3} />)}
  </g>
);

/** the near plane under the caption band: a steel rim with a loupe, a pencil cup and loose photo corners, varied by act */
const Near: React.FC<{f: number; v?: number; bench?: boolean}> = ({f, v = 0, bench = false}) => {
  const lx = [760, 180, 640][v % 3], cx = [170, 820, 320][v % 3];
  return (
    <g>
      <rect data-band="ok" x={-100} y={1480} width={1280} height={460} fill={bench ? '#DDE4E7' : C.rim} />
      <rect data-band="ok" x={-100} y={1480} width={1280} height={22} fill={bench ? '#FFFFFF' : '#56616B'} stroke={INK} strokeWidth={4} />
      {bench ? (
      <g data-band="ok" transform={`translate(${lx} 1700)`}>
        <ContactShadow cx={0} cy={110} rx={80} ry={14} opacity={0.35} blur={6} />
        <path d="M -22 -60 L -22 -10 L -70 100 L 70 100 L 22 -10 L 22 -60 Z" fill="#E8F4F6" opacity={0.85} stroke={INK} strokeWidth={6} />
        <path d="M -52 60 L 52 60 L 70 100 L -70 100 Z" fill="#9FD3C9" stroke={INK} strokeWidth={4} />
        <rect x={-30} y={-74} width={60} height={16} rx={4} fill="#C9D3D8" stroke={INK} strokeWidth={4} />
        <path d="M -12 -40 L -12 30" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      </g>
      ) : (
      <g data-band="ok" transform={`translate(${lx} 1720)`}>
        <ContactShadow cx={10} cy={70} rx={90} ry={16} opacity={0.4} blur={6} />
        <circle cx={0} cy={0} r={74} fill="#DDEFF2" opacity={0.55} stroke={INK} strokeWidth={8} />
        <path d="M -40 -36 A 56 56 0 0 1 20 -54" stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round" />
        <rect x={56} y={44} width={130} height={30} rx={12} transform="rotate(38 56 44)" fill="#2F343A" stroke={INK} strokeWidth={4} />
      </g>
      )}
      <g data-band="ok" transform={`translate(${cx} 1650)`}>
        <ContactShadow cx={0} cy={130} rx={80} ry={14} opacity={0.4} blur={6} />
        {[-26, 0, 24].map((px, i) => <rect key={i} x={px - 7} y={-40 - i * 14} width={14} height={120} rx={4} fill={['#3A4047', '#2F7F86', '#9AA4AB'][i]} stroke={INK} strokeWidth={3} transform={`rotate(${-8 + i * 8 + Math.sin(f / 40 + i)} ${px} 80)`} />)}
        <path d="M -62 20 L -52 130 L 52 130 L 62 20 Z" fill={bench ? '#7F98A6' : '#4A5560'} stroke={INK} strokeWidth={5} />
        <path d="M -56 40 L 56 40" stroke={bench ? '#A9BCC6' : '#6B7782'} strokeWidth={6} />
      </g>
      {[0, 1].map((i) => (
        <g key={i} data-band="ok" transform={`translate(${[420, 600][i] + 40 * v} ${1820 + 30 * i}) rotate(${-12 + 20 * i})`}>
          <rect x={-90} y={-60} width={180} height={120} fill="#FBFAF4" stroke={INK} strokeWidth={4} />
          <rect x={-80} y={-50} width={160} height={100} fill={DC.moss} />
          <ellipse cx={-20} cy={0} rx={40} ry={18} fill={DC.sedge} opacity={0.8} />
          <ellipse cx={40} cy={20} rx={20} ry={12} fill={DC.pond} stroke={INK} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};

/** the steel odometer with Fish and Game orange trim: a human count, nothing yellow on it */
const Odo: React.FC<{x: number; y: number; value: number; f: number; s?: number; lock?: number}> = ({x, y, value, f, s = 1, lock = 0}) => {
  const digits = Math.max(0, Math.round(value)).toString().padStart(6, '0').split('');
  const shake = lock > 0 && lock < 1 ? 3 * Math.sin(lock * 40) * (1 - lock) : 0;
  return (
    <g transform={`translate(${x + shake} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={58} rx={170} ry={18} opacity={0.45} blur={6} />
      <rect x={-170} y={-50} width={340} height={104} rx={18} fill={C.steel} stroke={INK} strokeWidth={6} />
      <rect x={-170} y={34} width={340} height={20} rx={8} fill={C.orange} stroke={INK} strokeWidth={4} />
      <rect x={-160} y={-42} width={320} height={14} rx={7} fill={C.steelL} opacity={0.9} />
      {digits.map((d, i) => (
        <g key={i} transform={`translate(${-135 + i * 54} 0)`}>
          <rect x={-22} y={-30} width={44} height={60} rx={5} fill="#FBF6E6" stroke={INK} strokeWidth={4} />
          <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={42} fill={INK}>{d}</text>
          <rect x={-22} y={-4} width={44} height={3} fill="#000" opacity={0.15} />
        </g>
      ))}
      {lock > 0 && lock < 1 && [0, 1, 2, 3].map((i) => (
        <circle key={i} cx={-140 + i * 90 + (i - 1.5) * 60 * lock} cy={62 + 30 * lock} r={14 + 34 * lock} fill="#FFF4DC" opacity={0.75 * (1 - lock)} stroke={INK} strokeWidth={2} />
      ))}
    </g>
  );
};

/** a small faced steel hand tally with orange trim (the sight gag): clicks, sweats and dabs */
const Ticker: React.FC<{x: number; y: number; f: number; s?: number; strain?: number; cues?: number[]}> = ({x, y, f, s = 1, strain = 1, cues}) => {
  const click = Math.sin(f * 1.4) > 0 ? 1 : 0;
  const sw = (k: number) => ((f * 0.9 + k * 13) % 26) / 26;
  const lean = cues && cues.length ? 3 * Math.sin(f / 9) : 0;
  return (
    <g>
      <ContactShadow cx={x - 14} cy={y + 4} rx={70 * s} ry={12 * s} opacity={0.45} blur={5} />
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
        <rect x={-14} y={-150 + 8 * click} width={28} height={36} rx={8} fill={C.orange} stroke={INK} strokeWidth={4} />
        <circle cx={0} cy={-62} r={62} fill={C.steel} stroke={INK} strokeWidth={6} />
        <circle cx={-18} cy={-84} r={16} fill={C.steelL} opacity={0.9} />
        <rect x={-34} y={-46} width={68} height={28} rx={5} fill="#FBF6E6" stroke={INK} strokeWidth={3} />
        <text x={0} y={-25} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>{(Math.floor(f * 3) % 10000).toString().padStart(4, '0')}</text>
        {[-20, 20].map((ex, i) => (
          <g key={i} transform={`translate(${ex} -78)`}>
            <ellipse rx={10} ry={11} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
            <circle cx={i ? -2 : 2} cy={-3} r={4.5} fill={INK} />
            <path d={`M -10 -16 L 10 ${i ? -10 : -22}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          </g>
        ))}
        <path d="M -12 -54 Q 0 -60 12 -54" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        {strain > 0.2 && [0, 1, 2].map((k) => (
          <path key={k} d="M 0 0 q 6 8 0 14 q -6 -6 0 -14 z" fill="#BFE6F2" stroke={INK} strokeWidth={2}
            transform={`translate(${44 + 10 * k} ${-110 + 70 * sw(k)})`} opacity={1 - sw(k)} />
        ))}
        <rect x={-54} y={-8} width={24} height={14} rx={6} fill={C.steelD} stroke={INK} strokeWidth={3} />
        <rect x={30} y={-8} width={24} height={14} rx={6} fill={C.steelD} stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

/** a person's hand with a graphite pencil (neutral, the authors' statement). Origin is the pencil tip. */
const PencilHand: React.FC<{x: number; y: number; rot?: number; s?: number; press?: number}> = ({x, y, rot = -35, s = 1, press = 0}) => (
  <g transform={`translate(${x} ${y + 4 * press}) rotate(${rot}) scale(${s})`}>
    <ContactShadow cx={60} cy={34} rx={60} ry={12} opacity={0.3} blur={6} />
    <path d="M 0 0 L 22 -10 L 22 10 Z" fill="#E8D3B0" stroke={INK} strokeWidth={3} />
    <path d="M 0 0 L 8 -4 L 8 4 Z" fill={C.graphite} />
    <rect x={22} y={-11} width={250} height={22} rx={3} fill={C.graphite} stroke={INK} strokeWidth={4} />
    <rect x={22} y={-11} width={250} height={7} fill="#5E6670" />
    <path d="M 120 -30 C 150 -46 200 -44 222 -24 C 236 -10 234 22 214 34 C 186 48 140 44 120 26 C 108 14 108 -18 120 -30 Z" fill={C.skin} stroke={INK} strokeWidth={4} />
    <path d="M 132 -22 q 12 -8 24 0 M 156 -26 q 12 -8 24 0 M 180 -24 q 12 -8 22 2" fill="none" stroke={C.skinD} strokeWidth={3} />
    <path d="M 118 10 C 104 18 100 30 116 34 C 130 36 138 26 136 16" fill={C.skin} stroke={INK} strokeWidth={4} />
    <path d="M 196 -30 C 210 0 210 30 196 40" fill="none" stroke={C.skinD} strokeWidth={6} opacity={0.6} />
    <rect x={226} y={-46} width={140} height={92} rx={14} fill="#55606B" stroke={INK} strokeWidth={5} />
    <path d="M 240 -38 L 240 38" stroke="#77838E" strokeWidth={6} />
  </g>
);

/** a graphite check mark (the reviewer's) */
const Tick: React.FC<{x: number; y: number; p: number; s?: number}> = ({x, y, p, s = 1}) => {
  const k = clamp01(p);
  if (k <= 0) return null;
  return <path d="M -10 0 L -3 9 L 14 -12" transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={C.graphite} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - k)} />;
};

// the frame 1 photo, shared by S1 and the S5 bookend
const PHX = 70, PHY = 470, PHW = 940, PHH = 740;
const ROCK = {x: 640, y: 420};
const HERD = herdLayout(7, 30, PHW, PHH, {x: ROCK.x, y: ROCK.y - 30, r: 110});
const nearRock = (c: {x: number; y: number}) => Math.hypot(c.x - ROCK.x, c.y - ROCK.y + 30);
const HERD_ORDER = HERD.slice().sort((a, b) => nearRock(a) - nearRock(b));
const rankOf = (k: number) => HERD_ORDER.findIndex((c) => c.k === k);
const RX = PHX + ROCK.x, RY = PHY + ROCK.y; // Rocky in canvas space

// ------------------------------------------------------------------ S1: 107,527 dots
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t19 = b(19), t2 = b(2), t3 = b(3), t4 = b(4);
  // the camera opens at caribou scale on Rocky and rises out onto the table by the odometer lock
  const rise = easeIO(f, 18, Math.max(20, t2 - 20));
  const cam = () => ({z: lerp(2.7, 1.0, rise), fx: lerp(RX - 40, 540, rise), fy: lerp(RY - 40, 960, rise)});
  const shrink = easeIO(f, t3, 26);
  const sc = lerp(1, 0.185, shrink);
  const tx = lerp(PHX, 92, shrink), ty = lerp(PHY, 640, shrink);
  const dotAt = (k: number) => rankOf(k) * (rankOf(k) < 6 ? 2 : 1.4);
  const count = 107527 * easeIO(f, t19 - 30, Math.max(10, t2 - t19 + 30));
  const lock = clamp01((f - t2 + 4) / 12);
  const glanceK = HERD_ORDER[2].k;
  // the hovering orange dot: comes in over Rocky, wavers, and skips him to the next caribou
  const hov = clamp01((f - 8) / 34);
  const next = HERD_ORDER[3];
  const hx = lerp(ROCK.x - 160, next.x, easeIO(f, 26, 14)) + (hov < 0.6 ? 0 : 0), hy = ROCK.y - 70 + 8 * Math.sin(f / 3) * (1 - easeIO(f, 26, 14));
  const hoverX = f < 26 ? lerp(ROCK.x - 240, ROCK.x, easeIO(f, 0, 20)) : hx;
  const grid = clamp01((f - t3 - 8) / 14);
  const FORTY = 2;
  const rowOn = ease(f, t4, 10);
  const pins: [string, number, number][] = [['WESTERN ARCTIC', -160, 67.6], ['TESHEKPUK', -153.6, 70.4], ['CENTRAL ARCTIC', -149, 69.9], ['PORCUPINE', -143.6, 69.4], ['FORTYMILE', -142.6, 64.3]];
  const AKX = 700, AKY = 640, AKW = 330;
  const [fpx, fpy] = akProject(-142.6, 64.3, {x: AKX, y: AKY, w: AKW});
  const [b1x, b1y] = akProject(-141, 69.6, {x: AKX, y: AKY, w: AKW});
  const [b2x, b2y] = akProject(-141, 60.4, {x: AKX, y: AKY, w: AKW});
  return (
    <Frame p={p} cam={cam} bg={C.housing} overlay={<>
        <Plate x={540} text="FISH AND GAME · 107,527 DOTS" y={1250} size={38} tone="dark" p={1 - ease(f, t2 - 4, 6)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="IN SURVEY PHOTOS" y={1250} size={34} tone="plate" p={ease(f, t2 - 2, 8) * (1 - ease(f, t3 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="25 PHOTOS · 5 HERDS" y={1250} size={34} tone="plate" p={ease(f, t3 + 4, 8) * (1 - ease(f, t4 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="FORTYMILE · 13,651 MARKED" y={1250} size={34} tone="hot" p={ease(f, t4, 8)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>}>
      <SVG>
        <Table f={f} />
        <g transform={`translate(${tx} ${ty}) scale(${sc})`}>
          <HeldProp f={f} px={PHW / 2} py={PHH} w={PHW} h={PHH} seed={3} kind="rest" sheen={0} gain={1 - shrink}>
            <SurveyPhoto x={0} y={0} w={PHW} h={PHH} seed={7}>
              {HERD.map((c) => (
                <AerialCaribou key={c.k} x={c.x + (rankOf(c.k) < 8 ? 3 * Math.min(f, 40) * (rankOf(c.k) % 2 ? 1 : -1) : 0)} y={c.y} s={1.25} rot={c.rot} f={f} seed={c.k} dot="orange" dotP={clamp01((f - dotAt(c.k)) / 7)}
                  glance={c.k === glanceK ? ease(f, t2, 8) * (1 - ease(f, t2 + 30, 10)) : 0} />
              ))}
              <FalseRock f={f} x={ROCK.x} y={ROCK.y} scale={0.42} shape="oval" mood={f < 30 ? 'wary' : 'smug'} look={f < 30 ? (hoverX - ROCK.x) / 160 : 0.5} lookUp={f > 6 && f < 30 ? 1 : 0} cues={[t19, t2, t3]} seed={4} />
              {f < 46 && <Dot x={f < 26 ? hoverX : hx} y={f < 26 ? ROCK.y - 70 + 8 * Math.sin(f / 3) : hy} r={8} color={C.orange} p={1} />}
            </SurveyPhoto>
          </HeldProp>
        </g>
        {grid > 0 && Array.from({length: 25}).map((_, i) => {
          if (i === 0) return null;
          const r = Math.floor(i / 5), c = i % 5;
          const x = 92 + c * 118, y = 640 + r * 104 - (0);
          const k = clamp01((grid * 25 - i * 0.6) / 3);
          return (
            <g key={i} opacity={k} transform={`translate(${x} ${y + 20 * (1 - k)})`}>
              <SurveyPhoto x={0} y={0} w={174} h={137} seed={20 + i} border={4} glow={0.4}>
                {herdLayout(30 + i, 6, 174, 137).map((cc) => <AerialCaribou key={cc.k} x={cc.x} y={cc.y} s={0.9} rot={cc.rot} seed={cc.k} dot="orange" />)}
              </SurveyPhoto>
            </g>
          );
        })}
        {rowOn > 0 && <HeldTravel f={f} x={80} y={640 + FORTY * 104 - 8} w={600} h={120} mode="sweep" seed={9} />}
        {rowOn > 0 && <rect x={78} y={640 + FORTY * 104 - 12} width={5 * 118 + 4} height={128} rx={8} fill="none" stroke={C.orange} strokeWidth={8 * rowOn} opacity={rowOn} />}
        {grid > 0 && (
          <g opacity={grid}>
            <HeldTravel f={f} x={AKX - 10} y={AKY - 10} w={AKW + 20} h={AKW * 0.9} mode="sweep" seed={6}><AlaskaOutline x={AKX} y={AKY} w={AKW} fill="#E9E1C8" stroke={INK} strokeWidth={4} shadow={6} shadowColor="#0E1317" /></HeldTravel>
            {rowOn > 0 && <path d={`M ${b1x} ${b1y} L ${lerp(b1x, b2x, rowOn)} ${lerp(b1y, b2y, rowOn)}`} stroke={C.cream} strokeWidth={5} strokeDasharray="10 8" />}
            {rowOn > 0 && <Lab text="YUKON" x={Math.min(1030, b1x + 34)} y={b1y + 30} size={16} fill={C.cream} op={rowOn} />}
            {pins.map(([n, lo, la], i) => {
              const [px, py] = akProject(lo, la, {x: AKX, y: AKY, w: AKW});
              const hot = i === 4 ? rowOn : 0;
              const ring = i === 4 ? clamp01((f - t4 + 3) / 12) : 0;
              return <g key={n}>{ring > 0 && ring < 1 && <circle cx={px} cy={py} r={12 + 90 * ring} fill="none" stroke={C.orange} strokeWidth={6 * (1 - ring)} />}<circle cx={px} cy={py} r={9 + 6 * hot * (0.6 + 0.4 * Math.sin(f / 4))} fill={hot > 0 ? C.orange : C.ink} stroke={C.cream} strokeWidth={2.5} /></g>;
            })}
            <Lab text="5 HERDS" x={AKX + AKW / 2} y={AKY - 24} size={20} />
          </g>
        )}
        {rowOn > 0 && (
          <g opacity={rowOn} transform={`translate(${Math.min(900, fpx - 20) - 120 * (1 - rowOn)} ${fpy + 120 - 140 * (1 - rowOn)}) rotate(${3 * Math.sin(f / 12) + 12 * (1 - rowOn)})`}>
            <line x1={20} y1={-120} x2={20} y2={-14} stroke={C.cream} strokeWidth={3} />
            <Lab text="ONE HERD · TWO COUNTRIES" x={0} y={0} size={18} fill={C.cream} />
          </g>
        )}
<HeldTravel f={f} x={lerp(760, 820, shrink) - 200} y={lerp(420, 540, shrink) - 380} w={400} h={480} mode="sweep" seed={8}>
        <Odo x={lerp(760, 820, shrink)} y={lerp(420, 540, shrink) - 300 * (1 - easeIO(f, t2 - 8, 12))} value={count} f={f} s={lerp(1.3, 0.62, shrink)} lock={lock} />
        </HeldTravel>
        <Near f={f} v={0} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the survey
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t6 = b(6);
  const px = lerp(150, 760, f / Math.max(1, dur));
  const py = 700 + 10 * Math.sin(f / 14);
  const un = easeIO(f, t6 - 8, 30);
  const stripLen = 1400 * un;
  const sway = 46 * Math.sin(f / 13);
  return (
    <Frame p={p} bg="#9CC7DE" z0={1.0} z1={1.05} grade={{warmth: 0.06}} overlay={<>
        <Plate x={540} text="UP TO 25,000 x 25,000 PIXELS" y={1250} size={34} tone="hot" p={ease(f, t6 - 4, 6)} />
      </>}>
      <SVG>
        <defs>
          <linearGradient id="s2sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7DB5D6" /><stop offset="1" stopColor="#D8EBF2" /></linearGradient>
        </defs>
        <rect data-band="ok" x={-100} y={-100} width={1280} height={1200} fill="url(#s2sky)" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${((i * 420 - f * 0.6) % 1500) + 1200 - 1500} ${300 + i * 120})`}>
            <path d="M 0 40 Q 30 0 80 20 Q 120 -10 170 20 Q 220 10 230 40 Z" fill="#FFFFFF" stroke={INK} strokeWidth={4} />
            <path d="M 10 40 L 222 40" stroke="#DCE9EF" strokeWidth={6} />
          </g>
        ))}
        <path data-band="ok" d="M -100 960 L 40 860 L 120 900 L 230 800 L 330 880 L 420 830 L 540 900 L 650 810 L 760 880 L 880 820 L 1000 890 L 1180 840 L 1180 1000 L -100 1000 Z" fill="#9AA7B8" stroke={INK} strokeWidth={4} />
        <path data-band="ok" d="M 230 800 L 260 830 L 210 830 Z M 650 810 L 690 845 L 615 842 Z M 880 820 L 905 840 L 860 842 Z" fill="#FFFFFF" />
        <HeldTravel f={f} x={-100} y={980} w={1280} h={500} mode="shadow" period={1.6}>
        <rect data-band="ok" x={-100} y={980} width={1280} height={1000} fill={DC.moss} />
        {Array.from({length: 22}).map((_, i) => (
          <ellipse key={i} data-band="ok" cx={((i * 173) % 1300) - 60} cy={1000 + (i * 97) % 900} rx={60 + 50 * h01(i, 1)} ry={10 + 12 * h01(i, 2) + (i * 97 % 900) / 60} fill={i % 3 ? DC.sedge : DC.mossD} opacity={0.75} />
        ))}
        {[[200, 1110, 90], [760, 1180, 120], [420, 1420, 150], [900, 1640, 120]].map(([cx, cy, rx], i) => (
          <g key={i} data-band="ok"><ellipse cx={cx} cy={cy} rx={rx + 8} ry={rx * 0.28 + 6} fill={DC.pondL} /><ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.28} fill={DC.pond} stroke={INK} strokeWidth={3} /></g>
        ))}
        </HeldTravel>
        <ellipse cx={px - 40} cy={1300} rx={90} ry={14} fill="#000" opacity={0.18} />
        {un > 0 && (
          <g>
            <path d={`M ${px - 12} ${py + 84} q ${sway} ${stripLen * 0.5} ${sway * 2} ${stripLen}`} stroke="#000" strokeWidth={130} fill="none" opacity={0.18} />
            <path d={`M ${px - 30} ${py + 70} q ${sway} ${stripLen * 0.5} ${sway * 2} ${stripLen}`} stroke="#FBFAF4" strokeWidth={130} fill="none" />
            <path d={`M ${px - 30} ${py + 70} q ${sway} ${stripLen * 0.5} ${sway * 2} ${stripLen}`} stroke={DC.moss} strokeWidth={110} fill="none" />
            {Array.from({length: 18}).map((_, i) => {
              const tt = (i + 0.5) / 18;
              if (tt * 1400 > stripLen) return null;
              const yy = py + 70 + tt * 1400, xx = px - 30 + sway * 2 * tt;
              return (
                <g key={i}>
                  <ellipse cx={xx - 20 + 30 * h01(i, 4)} cy={yy} rx={18} ry={8} fill={i % 2 ? DC.sedge : DC.pond} opacity={0.8} />
                  <AerialCaribou x={xx + 20 - 30 * h01(i, 5)} y={yy + 20} s={0.9} rot={90 * h01(i, 6)} seed={i} dot="orange" />
                </g>
              );
            })}
            <path d={`M ${px - 95} ${py + 70} q ${sway} ${stripLen * 0.5} ${sway * 2} ${stripLen}`} stroke={INK} strokeWidth={4} fill="none" />
            <path d={`M ${px + 35} ${py + 70} q ${sway} ${stripLen * 0.5} ${sway * 2} ${stripLen}`} stroke={INK} strokeWidth={4} fill="none" />
            <path d={`M ${px - 96} ${py + 74} q 66 -22 132 0 q -10 18 -66 18 q -56 0 -66 -18 Z`} fill="#F2EEE2" stroke={INK} strokeWidth={4} />
          </g>
        )}
        <BushPlane x={px} y={py} f={f} scale={1.5} mode="fly" body={C.plane} tail="" />
        <g transform={`translate(${px - 30} ${py + 54})`}>
          <rect x={-46} y={-8} width={92} height={30} rx={14} fill="#E8E2D2" stroke={INK} strokeWidth={4} />
          <rect x={-46} y={10} width={92} height={8} fill={C.teal} />
          <circle cx={0} cy={22} r={12} fill="#2C3E50" stroke={INK} strokeWidth={4} />
          <circle cx={-4} cy={18} r={4} fill={Math.sin(f / 5) > 0 ? '#9FE3E8' : '#FFFFFF'} />
        </g>
        <Lab text="ABOUT 450 M UP · 2017 SURVEY" x={Math.min(780, Math.max(490, px))} y={py - 210} size={22} op={ease(f, 2, 6)} />
        <Ticker x={830} y={1080} f={f} s={0.95} strain={ease(f, t6 - 6, 10)} cues={[t6]} />
        <Lab text="COUNTED BY HAND" x={830} y={1120} size={22} op={ease(f, t6, 6)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: Dottie on the Sherbrooke bench
const NEW = herdLayout(41, 12, 760, 330);
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t8 = b(8), t9 = b(9), t10 = b(10), t11 = b(11);
  const land = easeIO(f, 0, 12);
  const drop = f < t8 ? 900 : Math.max(0, 900 * (1 - ease(f, t8, 14)));
  const settle = clamp01((f - t8 - 10) / 10);
  const pressA = f >= t9 - 4 && f < t9 + 16 ? Math.sin(Math.PI * clamp01((f - t9 + 4) / 20)) : 0;
  const fill = clamp01((f - t9) / Math.max(20, t10 - t9 - 6));
  const slide = easeIO(f, t10 - 6, 16);
  const workK = clamp01((f - t10 - 2) / Math.max(10, t11 - t10 - 8));
  const nIdx = Math.min(NEW.length - 1, Math.floor(workK * NEW.length));
  const cyc = ((f - t10) % 8) / 8;
  const stampP = f > t10 && f < t11 - 4 ? Math.sin(Math.PI * cyc) : 0;
  const towers = easeIO(f, t11 - 10, 18);
  const off = clamp01((f - t11 + 4) / 16);
  const dx = f < t10 ? 540 : lerp(Math.min(760, Math.max(560, 170 + NEW[nIdx].x)), 540, clamp01((f - t11 + 10) / 10));
  const dy = 1150 - drop;
  const OLDX = 160, OLDY = 900;
  return (
    <Frame p={p} bg={C.bench} cam={(ff) => ({z: 1.22 + 0.05 * clamp01(ff / Math.max(1, p.dur)), fx: 540, fy: 1010})} overlay={<>
        <Plate x={540} text="UNIVERSITE DE SHERBROOKE · QUEBEC" y={1250} size={32} tone="plate" p={ease(f, t8 + 2, 8) * (1 - ease(f, t9 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="TRAINED ON THOSE MARKS" y={1250} size={34} tone="plate" p={ease(f, t9, 8) * (1 - ease(f, t10 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="PHOTOS IT NEVER TRAINED ON" y={1250} size={34} tone="plate" p={ease(f, t10, 8) * (1 - ease(f, t11 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="TOTAL OFF BY 0.1%" y={1250} size={40} tone="hot" p={ease(f, t11, 8)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>}>
      <SVG>
        <Bench f={f} top={840} />
        {/* the Sherbrooke pennant on its stand, cream with ink type */}
        <g transform={`translate(860 ${470 + 6 * Math.sin(f / 20)})`}>
          <ContactShadow cx={0} cy={372} rx={60} ry={12} opacity={0.4} blur={5} />
          <rect x={-5} y={0} width={10} height={370} fill="#6E7880" stroke={INK} strokeWidth={3} />
          <rect x={-40} y={362} width={80} height={14} rx={5} fill="#4A535B" stroke={INK} strokeWidth={3} />
          <path d={`M -5 10 L ${-230 - 8 * Math.sin(f / 7)} ${44 + 6 * Math.sin(f / 9)} L -5 84 Z`} fill={C.cream} stroke={INK} strokeWidth={4} />
          <circle cx={-60} cy={47} r={16} fill="#2E6B4A" stroke={INK} strokeWidth={3} />
          <path d="M -68 52 l 8 -14 l 8 14 Z" fill={C.cream} />
        </g>
        {/* the unspooled photo lands on the bench still wearing Fish and Game's dots; pale copies stream into Dottie, the originals stay */}
        <g opacity={1 - slide} transform={`translate(0 ${-300 * (1 - land)})`}>
          <SurveyPhoto x={OLDX} y={OLDY} w={760} h={330} seed={12}>
            {NEW.map((c, i) => <AerialCaribou key={i} x={(c.x * 1.1 + 40) % 740} y={c.y} s={1.1} rot={c.rot + 30} seed={i + 50} dot="orange" />)}
          </SurveyPhoto>
          {f > t9 - 2 && NEW.map((c, i) => {
            const k = clamp01((f - t9 - i * 2) / 16);
            if (k <= 0 || k >= 1) return null;
            const sx = OLDX + (c.x * 1.1 + 40) % 740, sy = OLDY + c.y;
            return <g key={i} opacity={0.55}><Dot x={lerp(sx, 540, k)} y={lerp(sy, 1050, k) - 140 * Math.sin(Math.PI * k)} r={9} color={C.orange} /></g>;
          })}
        </g>
        {slide > 0 && (
          <g transform={`translate(${lerp(1100, 0, slide)} 0)`} opacity={1 - towers * 0.6}>
            <SurveyPhoto x={170} y={900} w={760} h={330} seed={33}>
              {NEW.map((c, i) => <AerialCaribou key={i} x={c.x} y={c.y} s={1.1} rot={c.rot} seed={i} dot="lemon" dotP={workK * NEW.length > i ? clamp01((workK * NEW.length - i) * 2) : 0} />)}
            </SurveyPhoto>
            <g transform="translate(300 872) rotate(-4)" opacity={1 - towers}>
              <rect x={-118} y={-22} width={236} height={44} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
              <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>NEVER TRAINED ON</text>
            </g>
          </g>
        )}
        <HeldTravel f={f} x={160} y={640} w={760} h={560} mode="sweep" seed={3}>
        {towers > 0 && [0, 1].map((i) => {
          const x = i ? 820 : 260;
          const h = 480 * towers - (i ? 12 * off : 0);
          return (
            <g key={i}>
              <ContactShadow cx={x} cy={1180} rx={100} ry={16} opacity={0.4} blur={6} />
              {Array.from({length: 12}).map((_, k) => {
                const yy = 1180 - (k + 1) * (h / 12);
                return <rect key={k} x={x - 80} y={yy} width={160} height={h / 12 - 3} rx={4} fill={i ? DC.lemon : C.orange} stroke={INK} strokeWidth={4} />;
              })}
              <rect x={x - 70} y={1180 - h + 6} width={30} height={Math.max(0, h - 12)} fill="#FFFFFF" opacity={0.25} />
              <Lab text={i ? 'MACHINE' : 'FISH AND GAME'} x={x} y={1180 - h - 34} size={20} fill={C.cream} />
            </g>
          );
        })}
        </HeldTravel>
        {towers > 0.9 && (
          <g transform={`translate(540 ${1180 - 480 - 10}) scale(${0.8 + 0.2 * ease(f, t11, 10)})`} opacity={ease(f, t11, 6)}>
            <path d="M 0 -60 L 16 -22 L 58 -30 L 30 2 L 54 38 L 12 26 L 0 64 L -12 26 L -54 38 L -30 2 L -58 -30 L -16 -22 Z" fill={C.hi} stroke={INK} strokeWidth={5} />
          </g>
        )}
        <HeldTravel f={f} x={dx - 120} y={dy - 380} w={240} h={390} mode="sweep" seed={2}>
        <Dauber f={f} x={dx} y={dy - (f > t10 && f < t11 ? 40 * (1 - stampP) : 0)} scale={1.25} press={Math.max(pressA, stampP * 0.9, (1 - settle) * (f > t8 + 10 ? 0.8 : 0))}
          pad={fill} mood={f > t11 ? 'proud' : f > t10 ? 'focused' : 'eager'} look={f > t11 ? 0.2 : f > t10 ? 0 : -0.4} lookY={f > t9 - 6 && f < t10 ? 1 : 0}
          cues={[t8 + 10, t9, t10, t11]} seed={5} />
        </HeldTravel>
        <Near f={f} v={2} bench />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: false alarms
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t12 = b(12), t13 = b(13), t14 = b(14), t15 = b(15);
  const dab = f >= t12 + 3 ? clamp01((f - t12 - 3) / 4) : 0;
  const dabSq = f < t12 + 10 ? Math.sin(Math.PI * clamp01((f - t12 + 2) / 12)) : 0;
  const wall = easeIO(f, t13 - 10, 18);
  const pop = (d: number) => {
    const k = clamp01((f - t13 - d) / 10);
    return k <= 0 ? 0.001 : (k < 0.7 ? (k / 0.7) * 1.15 : 1.15 - 0.15 * ((k - 0.7) / 0.3));
  };
  const card = clamp01((f - t14) / 12);
  const swing = card > 0 ? 14 * Math.exp(-(f - t14) / 18) * Math.sin((f - t14) / 3) + (f > t15 ? 8 * Math.exp(-(f - t15) / 14) * Math.sin((f - t15) / 2.6) : 0) : 0;
  const tagDrop = clamp01((f - t15) / 8);
  const shuffle = 30 * easeIO(f, t13 + 18, 14) - 30 * easeIO(f, t15 - 6, 8);
  const lineY = 1100;
  const rockX0 = 560;
  const rockX = lerp(rockX0, 190, wall);
  return (
    <Frame p={p} bg={C.plaster} cam={() => ({z: lerp(2.0, 1.0, wall), fx: lerp(rockX0, 540, wall), fy: lerp(1000, 900, wall)})} overlay={<>
        <Plate x={540} text="FALSE ALARM" y={1250} size={36} tone="hot" p={ease(f, t12 + 8, 8) * (1 - ease(f, t13 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="ROCKS · LOGS · SNOW PATCHES · WAVES" y={1250} size={32} tone="plate" p={ease(f, t13, 8) * (1 - ease(f, t14 - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="ANOTHER YEAR · 5 PHOTOS · 1 HERD" y={1250} size={32} tone="plate" p={ease(f, t14 + 4, 8)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>}>
      <SVG>
        <Bench f={f} top={1110} window={false} />
        {/* the photo strip on the bench the cutouts pop out of */}
        <g transform={`translate(0 ${120 * wall})`} opacity={1 - 0.4 * wall}>
          <SurveyPhoto x={60} y={1120} w={960} h={170} seed={44}>
            {herdLayout(55, 8, 960, 170, {x: 500, y: 90, r: 160}).map((cc) => <AerialCaribou key={cc.k} x={cc.x} y={cc.y} s={1.1} rot={cc.rot} seed={cc.k} dot="lemon" />)}
          </SurveyPhoto>
        </g>
        <g>
          <rect x={40} y={430} width={1000} height={690} fill={C.plaster} stroke={INK} strokeWidth={5} />
          {Array.from({length: 8}).map((_, i) => (
            <g key={i}>
              <line x1={40} y1={1100 - i * 84} x2={1040} y2={1100 - i * 84} stroke="#B9B09C" strokeWidth={3} />
              {i > 2 && i < 7 && <text x={1000} y={1092 - i * 84} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={22} fill="#8F8672">{i}</text>}
            </g>
          ))}
          <path d="M 120 1060 q 20 -6 40 0 q 10 4 26 -2" stroke={DC.lemon} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.8} />
          <circle cx={540} cy={500} r={7} fill="#5A5A5A" stroke={INK} strokeWidth={3} />
          {card > 0 && (
            <g transform={`translate(540 ${500 - 200 * (1 - card) * (1 - card)}) rotate(${swing}) scale(1.6)`}>
              <path d="M 0 0 L -90 40 M 0 0 L 90 40" stroke={INK} strokeWidth={3} />
              <rect x={-140} y={40} width={280} height={210} fill="#5E676E" stroke={INK} strokeWidth={6} />
              <rect x={-122} y={58} width={244} height={174} fill="#FBFAF4" stroke={INK} strokeWidth={3} />
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={i} transform={`translate(${-112 + (i % 3) * 78} ${70 + Math.floor(i / 3) * 72})`}>
                  <SurveyPhoto x={0} y={0} w={66} h={56} seed={60} border={2} glow={0}>
                    {herdLayout(70, 3, 66, 56).map((cc) => <AerialCaribou key={cc.k} x={cc.x} y={cc.y} s={0.6} rot={cc.rot} seed={cc.k} />)}
                  </SurveyPhoto>
                </g>
              ))}
              <Lab text="CENTRAL ARCTIC" x={0} y={246} size={18} />
              {tagDrop > 0 && (
                <g transform={`translate(0 ${-30 + 34 * tagDrop}) rotate(${10 * Math.sin((f - t15) / 3) * Math.exp(-(f - t15) / 20)}) scale(0.7)`}>
                  <line x1={0} y1={-40 * tagDrop} x2={0} y2={0} stroke={INK} strokeWidth={2.5} />
                  <rect x={-108} y={0} width={216} height={50} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
                  <text x={0} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>OFF BY 3.1%</text>
                </g>
              )}
            </g>
          )}
        </g>
        {wall > 0.02 && (
          <g>
            <g transform={`translate(430 ${lineY}) scale(1 ${pop(0)}) translate(-430 ${-lineY})`}><FalseAlarm f={f} x={430} y={lineY} kind="log" scale={1.35} dot={clamp01((f - t13 - 4) / 7)} look={-0.4} seed={2} cues={[t13, t14]} shuffle={-shuffle} /></g>
            <g transform={`translate(660 ${lineY}) scale(1 ${pop(5)}) translate(-660 ${-lineY})`}><FalseAlarm f={f} x={660} y={lineY} kind="snow" scale={1.3} dot={clamp01((f - t13 - 10) / 7)} look={0.3} seed={3} cues={[t13, t15]} /></g>
            <g transform={`translate(890 ${lineY}) scale(1 ${pop(10)}) translate(-890 ${-lineY})`}><FalseAlarm f={f} x={890} y={lineY - 24 * Math.sin(Math.PI * clamp01((f - t13 - 16) / 14))} kind="wave" scale={1.25} dot={clamp01((f - t13 - 22) / 7)} look={-0.2} seed={4} cues={[t13 + 22, t14, t15]} /></g>
          </g>
        )}
        <g transform={`translate(${rockX} ${lineY}) scale(1 ${lerp(0.55, 1, wall)}) translate(${-rockX} ${-lineY})`}>
          <FalseRock f={f} x={rockX} y={lineY} scale={lerp(1.0, 1.35, wall)} shape="oval" mood={dab > 0 ? (wall > 0.5 ? 'deadpan' : 'startled') : 'smug'} dot={dab}
            lookUp={dab > 0 && f < t12 + 34 ? 1 : 0} look={f > t12 + 34 && wall < 0.5 ? -0.9 : f > t14 ? 0.8 : 0} cues={[t12 + 16, t13, t14]} seed={4} />
        </g>
        {wall < 0.3 && (
          <g opacity={1 - clamp01(wall * 3.4)}>
            <Dauber f={f} x={rockX - 20} y={lineY - 70 - 60 * (1 - dabSq) + 60} scale={0.8} press={dabSq * 0.9} mood={f > t12 + 26 ? 'sheepish' : dab > 0.5 ? 'proud' : 'focused'}
              look={f > t12 + 26 ? -0.8 : f > t12 + 14 ? 0.7 : 0.2} lookY={f > t12 + 14 ? 0 : 1} lift={0} bow={0.4 * clamp01((f - t12 - 16) / 8)} cues={[t12, t12 + 14, t12 + 26, t13]} seed={5} />
          </g>
        )}
        <Near f={f} v={1} bench />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: a person checks
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t16 = b(16), t17 = b(17);
  const push = easeIO(f, t17 - 24, Math.max(30, dur - t17 + 10));
  const PX = 90, PY = 520, PS = 0.96; // the photo on the bench
  const rx = PX + ROCK.x * PS, ry = PY + ROCK.y * PS;
  const cam = () => ({z: lerp(1.0, 2.8, push), fx: lerp(540, rx, push), fy: lerp(940, ry - 40, push)});
  const tickK = clamp01((f - t16 - 2) / Math.max(10, t17 - t16 - 8));
  const nTick = tickK * HERD_ORDER.length;
  const order = HERD_ORDER.slice().reverse();
  const cur = order[Math.min(order.length - 1, Math.floor(nTick))];
  const toRock = clamp01((f - t17 + 8) / 10);
  const lift = clamp01((f - t17 - 2) / 14);
  const tipX = lerp(PX + (cur.x + 14) * PS, rx + 20, toRock), tipY = lerp(PY + (cur.y - 8) * PS, ry - 54 - 70 * lift, toRock);
  const enter = ease(f, 0, 12);
  const pressP = Math.abs(Math.sin(nTick * Math.PI)) * (1 - toRock);
  return (
    <Frame p={p} cam={cam} bg={C.bench} overlay={<>
        <Plate x={540} text="THE AUTHORS SAY · HUMAN REVIEW STILL NECESSARY" y={1250} size={28} tone="dark" p={ease(f, t16, 8)} />
      </>}>
      <SVG>
        <Bench f={f} top={460} window={false} />
        <g transform={`translate(${PX - 620 * (1 - easeIO(f, 0, 14))} ${PY}) scale(${PS})`}>
          <HeldProp f={f} px={PHW / 2} py={PHH} w={PHW} h={PHH} seed={9} kind="rest" sheen={0}>
            <SurveyPhoto x={0} y={0} w={PHW} h={PHH} seed={7}>
              {HERD.map((c) => <AerialCaribou key={c.k} x={c.x} y={c.y} s={1.25} rot={c.rot} f={f} seed={c.k} dot="lemon" />)}
              {order.map((c, i) => <Tick key={c.k} x={c.x + 26} y={c.y - 22} s={0.7} p={clamp01((nTick - i) * 1.5)} />)}
              <FalseRock f={f} x={ROCK.x} y={ROCK.y} scale={0.42} shape="oval" mood={lift > 0.6 ? 'relieved' : 'wary'} dot={1} dotLift={lift} sigh={clamp01((f - t17 - 14) / 20)}
                look={toRock > 0 ? 0.5 : 0} lookUp={toRock > 0.5 && lift < 0.6 ? 1 : 0} cues={[t16, t17]} seed={4} />
            </SurveyPhoto>
          </HeldProp>
        </g>
        {enter > 0 && <PencilHand x={lerp(1300, tipX, enter)} y={lerp(1500, tipY, enter)} rot={-35} s={1.0} press={pressP} />}
        <Near f={f} v={2} bench />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5};
const SHOT_ORDER = [1, 2, 3, 4, 5];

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

export const ep1205Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1205Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1205: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 12.4, 15.8, 27.3, 40.1, 45.2].map((x) => Math.round(x * 30));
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
