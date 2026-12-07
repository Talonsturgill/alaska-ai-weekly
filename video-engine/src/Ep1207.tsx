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
import {Character} from './lib/Character';
import {Petrel} from './lib/kit';
import {HeldTravel, HeldProp} from './lib/heldidle';
import {IdleFigure, FigureFinish} from './lib/figureidle';
import {IDS} from './Ep1207Ids';
import {ImpactStar} from './lib/FX';

// Rules First, 2026-12-07. art_direction.json (Gate 0D round 3): a fluorescent clerk's counter, a plum-to-apricot dusk
// rooftop facing north (Sleeping Lady low at left, the Chugach at right), a mint-lit console, a sodium street from above,
// a fluorescent records counter and a cream hand-ruled form. The POLICY 7.10 ledger is the pod's PLINTH, never its lid.
// The money never leaves the counter. The pilot presses LAUNCH before the lid opens; the mint tether is on every airborne
// frame; the trail draws BEHIND the drone. The dashboard is the policy's blank paper form, never a screen.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1A1820', cream: '#F3EEDF', paper: '#2A2036', hi: '#F2B27A', red: '#7A2E36',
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

// ------------------------------------------------------------------ world pieces

// ------------------------------------------------------------------ shared props
const sw = 5;

/** a plain paper-banded cash bundle seen from above. No face (Gate 0D): money is a thing, not a character. */
const Bundle: React.FC<{x: number; y: number; s?: number; sq?: number; rot?: number}> = ({x, y, s = 1, sq = 0, rot = 0}) => {
  const t = tones(C.green);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * (1 + 0.12 * sq)} ${s * (1 - 0.14 * sq)})`}>
      <ContactShadow cx={6} cy={60} rx={130} ry={18} opacity={0.32} />
      {[2, 1, 0].map((i) => (
        <rect key={i} x={-120 + i * 5} y={-62 - i * 7} width={240} height={124} rx={10} fill={i ? t.shade : t.core} stroke={INK} strokeWidth={sw} />
      ))}
      <rect x={-110} y={-56} width={220} height={112} rx={8} fill="none" stroke={t.shade} strokeWidth={3} />
      <ellipse cx={-62} cy={0} rx={30} ry={38} fill={t.key} stroke={t.shade} strokeWidth={3} />
      <ellipse cx={62} cy={0} rx={30} ry={38} fill={t.key} stroke={t.shade} strokeWidth={3} />
      <path d="M -112 -50 L 100 -54" stroke={t.key} strokeWidth={5} opacity={0.55} strokeLinecap="round" />
      <rect x={-58} y={-66} width={116} height={132} rx={4} fill={C.band} stroke={INK} strokeWidth={4} />
      <text data-hidden="ok" data-overlap="ok" x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>$50,000</text>
      <path d="M -44 -40 H 44 M -44 40 H 44" stroke="#C9BFA2" strokeWidth={3} />
    </g>
  );
};

/** a wire tray seen from above, its label on the near rim. */
const TrayTop: React.FC<{x: number; y: number; w?: number; h?: number; label: string; shake?: number}> = ({x, y, w = 380, h = 280, label, shake = 0}) => (
  <g transform={`translate(${x} ${y + 26 * Math.sin(Math.PI * shake) * (1 - shake)}) scale(${1 + 0.06 * Math.sin(Math.PI * shake)} ${1 - 0.08 * Math.sin(Math.PI * shake)})`}>
    <ContactShadow cx={8} cy={h / 2 + 8} rx={w * 0.55} ry={20} opacity={0.3} />
    <defs><linearGradient id={`tray${label.length}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#DADDDF" /><stop offset="1" stopColor="#9EA3A8" /></linearGradient></defs>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={`url(#tray${label.length})`} stroke={INK} strokeWidth={sw} />
    {Array.from({length: 13}, (_, i) => <path key={i} d={`M ${-w / 2 + 14 + i * ((w - 28) / 12)} ${-h / 2 + 10} V ${h / 2 - 10}`} stroke={C.wire} strokeWidth={3} />)}
    {Array.from({length: 9}, (_, i) => <path key={'h' + i} d={`M ${-w / 2 + 10} ${-h / 2 + 14 + i * ((h - 28) / 8)} H ${w / 2 - 10}`} stroke="#9EA2A6" strokeWidth={2} />)}
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="none" stroke="#E7EAEC" strokeWidth={8} opacity={0.6} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="none" stroke={INK} strokeWidth={sw} />
    <Lab text={label} x={0} y={h / 2 + 26} size={22} fill={C.cream} />
  </g>
);

/** the agenda memo, seen from above: title, the not-to-exceed line, two typed names, a DECEMBER 1ST tab. */
const Memo: React.FC<{x: number; y: number; s?: number; rot?: number; boxes?: number[]; torn?: number; circle?: number}> =
({x, y, s = 1, rot = 0, boxes, torn = 0, circle = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ContactShadow cx={8} cy={196} rx={170} ry={16} opacity={0.3} />
    <path d={`M -160 -190 H 160 V ${torn ? 120 : 190} ${torn ? 'L 130 132 L 100 118 L 70 134 L 40 120 L 10 133 L -20 119 L -50 134 L -80 120 L -110 132 L -140 121 L -160 128' : 'H -160'} Z`}
      fill={C.cream} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
    <path d="M -150 -180 H 150" stroke="#FFFFFF" strokeWidth={6} opacity={0.6} />
    <text x={-138} y={-150} fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>AM 795-2026 · DEC 1ST</text>
    <text x={-138} y={-110} fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>APD SKYDIO PROJECT</text>
    <text x={-138} y={-74} fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>ENGINEERING</text>
    <text x={-138} y={-34} fontFamily={MONO} fontWeight={700} fontSize={15} fill={INK}>NOT TO EXCEED $50,000</text>
    {circle > 0 && <ellipse cx={-36} cy={-39} rx={124 + 6 * circle} ry={22 + 2 * circle} fill="none" stroke={C.oxblood} strokeWidth={4} />}
    {[0, 16].map((ly, i) => <path key={i} d={`M -138 ${ly} H ${110 - i * 30}`} stroke="#B9B2A0" strokeWidth={4} strokeLinecap="round" />)}
    <text x={-138} y={58} fontFamily={MONO} fontWeight={700} fontSize={14} fill={INK}>MAYOR LAFRANCE</text>
    <text x={-138} y={90} fontFamily={MONO} fontWeight={700} fontSize={14} fill={INK}>CHIEF CASE</text>
    <rect x={78} y={-208} width={104} height={34} rx={5} fill="#E3D6B4" stroke={INK} strokeWidth={4} />
    <text x={130} y={-185} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>DEC 1ST</text>
    {boxes && !torn && [0, 1, 2].map((i) => {
      const lab = ['WHERE', 'HOW MANY', 'WHEN'][i];
      const k = clamp01(boxes[i]);
      const inkScale = 1 + 0.35 * (1 - k);
      return (
        <g key={i} transform={`translate(${-104 + i * 104} 150)`}>
          <rect x={-46} y={-24} width={92} height={48} rx={4} fill={C.form} stroke={INK} strokeWidth={4} />
          {k > 0 && <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={C.oxblood}
            transform={`scale(${inkScale})`} opacity={Math.min(1, 0.3 + k)}>{lab}</text>}
          {k > 0 && k < 1 && <rect x={-50} y={-28} width={100} height={56} rx={6} fill="none" stroke={C.oxblood} strokeWidth={6 * (1 - k)} />}
        </g>
      );
    })}
  </g>
);

/** one blank memo box, torn loose. */
const LooseBox: React.FC<{x: number; y: number; rot?: number; label: string; s?: number}> = ({x, y, rot = 0, label, s = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -56 -40 H 56 V 30 L 40 38 L 22 30 L 4 40 L -14 30 L -32 39 L -56 32 Z" fill={C.cream} stroke={INK} strokeWidth={4} />
    <rect x={-44} y={-8} width={88} height={30} rx={3} fill={C.form} stroke={INK} strokeWidth={3} />
    <text x={0} y={-16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={C.oxblood}>{label}</text>
  </g>
);

/** the closed vendor brochure, glossy, the maker's name and a drone silhouette on its cover. It stays shut. */
const Brochure: React.FC<{x: number; y: number; rot?: number; curl?: number}> = ({x, y, rot = 0, curl = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <ContactShadow cx={6} cy={150} rx={140} ry={14} opacity={0.3} />
    <rect x={-130} y={-150} width={260} height={300} rx={8} fill="#EEF1F3" stroke={INK} strokeWidth={sw} />
    <rect x={-130} y={-150} width={260} height={120} rx={8} fill="#4B5560" stroke={INK} strokeWidth={sw} />
    <text x={0} y={-84} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill="#F4F6F8" letterSpacing={4}>SKYDIO</text>
    <g transform="translate(0 40)" opacity={0.85}>
      <path d="M -70 -10 L -20 0 M 70 -10 L 20 0 M -60 24 L -18 8 M 60 24 L 18 8" stroke="#4B5560" strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={0} cy={4} rx={32} ry={18} fill="#4B5560" />
      {[[-70, -10], [70, -10], [-60, 24], [60, 24]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx={30} ry={5} fill="#4B5560" opacity={0.6} />)}
    </g>
    <path d="M -110 110 H 60 M -110 128 H 20" stroke="#AEB6BE" strokeWidth={5} strokeLinecap="round" />
    <path d={`M 130 150 Q ${130 - 26 * curl} ${150 - 10 * curl} ${130 - 30 * curl} ${150 - 34 * curl} L 130 ${150 - 34 * curl} Z`} fill="#D9DEE2" stroke={INK} strokeWidth={3} />
    <path d="M -120 -142 L 100 -146" stroke="#FFFFFF" strokeWidth={5} opacity={0.5} strokeLinecap="round" />
  </g>
);

/** the POLICY 7.10 ledger seen side-on: oxblood slab, cream header, the FEBRUARY 20TH tab, and a folded PUBLIC DASHBOARD tab. */
const Ledger: React.FC<{x: number; y: number; w?: number; h?: number; tab?: number; riffle?: number}> = ({x, y, w = 600, h = 96, tab = 0.2, riffle = 0}) => {
  const t = tones(C.oxblood);
  const gid = `ledger${Math.round(x)}${Math.round(y)}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={0} cy={4} rx={w * 0.56} ry={22} opacity={0.4} />
      <defs><FormGradient id={gid} t={t} /></defs>
      {[3, 2, 1].map((i) => <rect key={i} x={-w / 2 + 10} y={-h + 8 + i * 6} width={w - 20} height={h - 16} rx={6} fill="#EFE6CF" stroke={INK} strokeWidth={3} />)}
      <rect x={-w / 2} y={-h} width={w} height={22} rx={8} fill={`url(#${gid})`} stroke={INK} strokeWidth={sw} />
      <rect x={-w / 2} y={-24} width={w} height={24} rx={8} fill={`url(#${gid})`} stroke={INK} strokeWidth={sw} />
      <rect x={-w / 2} y={-h} width={46} height={h} rx={8} fill={t.shade} stroke={INK} strokeWidth={sw} />
      <rect x={-w / 2 + 70} y={-h + 30} width={196} height={40} rx={4} fill={C.cream} stroke={INK} strokeWidth={4} />
      <text x={-w / 2 + 168} y={-h + 58} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>POLICY 7.10</text>
      <g transform={`translate(${-w / 2 + 330} ${-h + 50})`}>
        <rect x={-74} y={-18} width={148} height={36} rx={4} fill="#E9C46A" stroke={INK} strokeWidth={4} />
        <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>02/20/2026</text>
      </g>
      {[-w / 2 + 8, w / 2 - 30].map((cx, i) => <rect key={i} x={cx} y={-h - 2} width={22} height={22} rx={3} fill="#C9A44A" stroke={INK} strokeWidth={3} />)}
      <path d={`M ${-w / 2 + 50} ${-h + 6} H ${w / 2 - 14}`} stroke={t.key} strokeWidth={4} opacity={0.5} />
      {/* the folded PUBLIC DASHBOARD tab, pulled out by `tab` */}
      <g transform={`translate(${w / 2 - 230 + tab * 60} ${-h * 0.55}) rotate(${-4 + 3 * Math.sin(riffle)})`}>
        <path d="M -40 -26 H 150 L 170 -6 V 26 H -40 Z" fill={C.form} stroke={INK} strokeWidth={4} />
        <path d="M 150 -26 L 150 -6 L 170 -6" fill="#D9CFB4" stroke={INK} strokeWidth={3} />
        <path d="M -30 12 H 140" stroke={C.oxblood} strokeWidth={2} strokeDasharray="6 5" />
        <text x={56} y={4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>PUBLIC DASHBOARD</text>
      </g>
    </g>
  );
};

/** the slate rooftop drone pod. Its feet stand ON the ledger. `lid` 0 shut .. 1 open (hinged at the back left),
 *  `ring` 0..1 fills the READY segments clockwise. */
const Pod: React.FC<{f: number; x: number; y: number; w?: number; lid?: number; ring?: number; ringOn?: number; children?: React.ReactNode}> =
({f, x, y, w = 440, lid = 0, ring = 1, ringOn = 1, children}) => {
  const t = tones(C.slate);
  const h = 190;
  const gid = `pod${Math.round(x)}${Math.round(y)}`;
  const segs = 12;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><FormGradient id={gid} t={t} /></defs>
      {[-w / 2 + 40, w / 2 - 70].map((fx, i) => <rect key={i} x={fx} y={-18} width={30} height={18} rx={3} fill="#4C5560" stroke={INK} strokeWidth={4} />)}
      {children}
      <rect x={-w / 2} y={-h - 18} width={w} height={h} rx={16} fill={`url(#${gid})`} stroke={INK} strokeWidth={sw} />
      <path d={`M ${w / 2 - 110} ${-h - 18} H ${w / 2 - 16} Q ${w / 2} ${-h - 18} ${w / 2} ${-h} V -34 Q ${w / 2} -18 ${w / 2 - 16} -18 H ${w / 2 - 110} Z`} fill={t.shade} opacity={0.55} />
      {[-1, 0, 1].map((k) => <rect key={k} x={-40 + k * 70 - 22} y={-118} width={44} height={56} rx={5} fill="#2B3742" stroke={INK} strokeWidth={3} />)}
      {[-1, 0, 1].map((k) => <path key={'v' + k} d={`M ${-58 + k * 70} -108 H ${-22 + k * 70} M ${-58 + k * 70} -96 H ${-22 + k * 70} M ${-58 + k * 70} -84 H ${-22 + k * 70}`} stroke="#4E5D6B" strokeWidth={3} />)}
      {[[-w / 2 + 24, -h + 4], [w / 2 - 24, -h + 4], [-w / 2 + 24, -40], [w / 2 - 24, -40]].map(([rx, ry], i) => <circle key={i} cx={rx} cy={ry} r={6} fill="#5E6873" stroke={INK} strokeWidth={2.5} />)}
      {/* READY ring on the front face, segments fill clockwise */}
      <g transform={`translate(${w / 2 - 70} ${-112})`}>
        <circle r={34} fill="#22303A" stroke={INK} strokeWidth={4} />
        {Array.from({length: segs}, (_, i) => {
          const on = i < Math.round(ring * segs);
          const a0 = (i / segs) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 0.8) / segs) * Math.PI * 2 - Math.PI / 2;
          return <path key={i} d={`M ${Math.cos(a0) * 26} ${Math.sin(a0) * 26} A 26 26 0 0 1 ${Math.cos(a1) * 26} ${Math.sin(a1) * 26}`}
            stroke={on ? '#2FB5A8' : '#3A4A52'} strokeWidth={7} fill="none" opacity={on ? 0.75 + 0.25 * ringOn * (0.6 + 0.4 * Math.sin(f / 9)) : 1} />;
        })}
        <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill="#BFF3EA">READY</text>
      </g>
      {/* hinged lid: rotates about its back-left hinge */}
      <g transform={`translate(${-lid * w * 0.8} ${-lid * 10})`}><g transform={`translate(0 ${-h - 18})`}>
        <rect x={-w / 2 - 6} y={-30} width={w + 12} height={32} rx={10} fill={t.core} stroke={INK} strokeWidth={sw} />
        <rect x={-w / 2 + 6} y={-26} width={w - 12} height={10} rx={5} fill={t.key} opacity={0.45} />
        <path d={`M ${-w / 2 + 30} -6 H ${w / 2 - 30}`} stroke={lid < 0.05 ? '#2FB5A8' : '#3A4A52'} strokeWidth={4} opacity={0.6 + 0.3 * Math.sin(f / 9)} />
      </g></g>
    </g>
  );
};

/** the dashed mint control link from the pilot's stick, drawn on by `k`, with radio dashes, so it reads as a link not a string. */
const Tether: React.FC<{pts: [number, number][]; k: number; f: number}> = ({pts, k, f}) => {
  if (k <= 0.01) return null;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const pulses = [0, 1, 2, 3].map((i) => ((f * 0.03 + i / 4) % 1));
  const at = (t: number): [number, number] => {
    let rem = t * len;
    for (let i = 1; i < pts.length; i++) {
      const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (rem <= sl) { const u = rem / sl; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; }
      rem -= sl;
    }
    return pts[pts.length - 1];
  };
  const part: [number, number][] = [pts[0]];
  {
    let rem = k * len;
    for (let i = 1; i < pts.length; i++) {
      const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (rem >= sl) { part.push(pts[i]); rem -= sl; continue; }
      const u = rem / sl; part.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); break;
    }
  }
  const dk = 'M ' + part.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join(' L ');
  return (
    <g>
      <path d={dk} stroke={C.mint} strokeWidth={7} fill="none" strokeDasharray="2 20" strokeLinecap="round" opacity={0.85} strokeDashoffset={-f * 3} />
      {pulses.map((u, i) => {
        if (u > k) return null;
        const [px, py] = at(u);
        return <g key={i} transform={`translate(${px} ${py})`} opacity={0.9}>
          <path d="M -14 -6 A 16 16 0 0 1 14 -6" stroke={C.mint} strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M -22 -12 A 26 26 0 0 1 22 -12" stroke={C.mint} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />
        </g>;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ S1: the request (clerk's counter)
const DuskBand: React.FC<{y0: number; y1: number; f: number; px?: number}> = ({y0, y1, f, px = 0}) => {
  const hh = y1 - y0;
  return (
    <g>
      <defs>
        <linearGradient id={`dusk${y0}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.plum} /><stop offset="0.55" stopColor={C.mauve} /><stop offset="0.85" stopColor={C.apricot} /><stop offset="1" stopColor="#F7C994" />
        </linearGradient>
      </defs>
      <rect x={-40} y={y0} width={1160} height={hh} fill={`url(#dusk${y0})`} />
      <path d={`M ${-40 + px} ${y1 - hh * 0.12} Q ${160 + px} ${y1 - hh * 0.32} ${330 + px} ${y1 - hh * 0.16} L ${330 + px} ${y1} L ${-40 + px} ${y1} Z`} fill={C.lady} stroke={INK} strokeWidth={3} />
      <path d={`M ${560 + px} ${y1} L ${640 + px} ${y1 - hh * 0.36} L ${700 + px} ${y1 - hh * 0.26} L ${780 + px} ${y1 - hh * 0.5} L ${860 + px} ${y1 - hh * 0.3} L ${940 + px} ${y1 - hh * 0.44} L ${1120 + px} ${y1 - hh * 0.2} L ${1120 + px} ${y1} Z`}
        fill={C.chugach} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M ${756 + px} ${y1 - hh * 0.46} L ${780 + px} ${y1 - hh * 0.5} L ${806 + px} ${y1 - hh * 0.44} L ${790 + px} ${y1 - hh * 0.42} Z M ${922 + px} ${y1 - hh * 0.41} L ${940 + px} ${y1 - hh * 0.44} L ${962 + px} ${y1 - hh * 0.4} Z M ${626 + px} ${y1 - hh * 0.33} L ${640 + px} ${y1 - hh * 0.36} L ${656 + px} ${y1 - hh * 0.32} Z`} fill={C.snowcap} />
      {Array.from({length: 7}, (_, i) => <circle key={i} cx={(120 + i * 150 + f * 0.2) % 1100} cy={y0 + 30 + (i % 3) * 22} r={2} fill="#FFF3E0" opacity={0.5 + 0.3 * Math.sin(f / 20 + i)} />)}
    </g>
  );
};

const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t1 = b(1), t2 = b(2), t3 = b(3), t4 = b(4), t5 = b(5);
  // the bundle travels the dashed arc from OPERATING BUDGET to CAPITAL FUND, landing on 'fifty'
  const travel = easeIO(f, t1 - 6, t2 - t1 + 6);
  const ax = 270, ay = 960, bx = 810, by = 960;
  const skid = easeIO(f, t2, 14);
  const bxN = f < t2 ? lerp(ax, bx - 110, travel) : bx - 110 + 110 * skid, byN = lerp(ay, by, travel) - Math.sin(Math.PI * travel) * 230;
  const land = clamp01((f - t2) / 10);
  const sq = f >= t2 ? Math.sin(Math.PI * land) * (1 - land * 0.4) : 0;
  const arrowK = clamp01((f - t1 + 4) / 14);
  // the memo drops onto the bundle on 'police'
  const memoK = easeIO(f, t3 - 10, 12);
  const memoSkid = easeIO(f, t3, 14) * 70;
  const memoBounce = f > t3 ? Math.sin(clamp01((f - t3) / 12) * Math.PI) * 10 : 0;
  // the brochure lands outside the trays
  const broK = easeIO(f, t4 - 8, 10);
  // the cross-section: the top view folds away, the side view rises
  const xs = f >= t5 - 1 ? 1 : 0;
  const front = clamp01((f - t5 + 1) / 8);
  const open0 = 1 - easeIO(f, 0, 30);
  const cam = (fr: number): Cam => ({z: 1.0 + 0.05 * clamp01(fr / Math.max(1, dur)) + 0.45 * open0, fx: lerp(540, 380, open0), fy: lerp(lerp(960, 990, clamp01(fr / dur)), 900, open0)});
  const flick = (f % 53) < 3 ? 0.08 : 0;
  return (
    <Frame p={p} cam={cam} bg={C.wall} grade={{warmth: 0.0, vignette: 0.14}} overlay={<>
      <Plate x={540} text="ANCHORAGE MAYOR · AM 795-2026" y={1250} size={32} tone="dark" p={ease(f, t1, 6) * (1 - clamp01((f - t3) / 6))} />
      {f > t2 - 2 && <Plate x={540} text="UP TO $50,000" y={610} size={44} tone="hot" p={ease(f, t2, 6) * (1 - clamp01((f - t4) / 6))} />}
      {f > t3 && <Plate x={540} text="APD SKYDIO PROJECT ENGINEERING" y={1250} size={30} p={ease(f, t3, 6) * (1 - clamp01((f - t5) / 6))} />}{/* plate-overlap-ok: sequenced, the earlier plate retires before this one lands */}
      {f > t4 && <Plate x={540} text="SKYDIO · DRONE MAKER" y={610} size={30} tone="dark" p={ease(f, t4, 6) * (1 - clamp01((f - t5) / 6))} />}{/* plate-overlap-ok: sequenced */}
      {f > t5 && <Plate x={540} text="POLICY 7.10 · FEBRUARY 20TH" y={1250} size={34} tone="red" p={ease(f, t5, 6)} />}{/* plate-overlap-ok: sequenced */}
    </>}>
      <SVG>
        {/* window onto the dusk Chugach above the counter's far edge */}
        <rect x={-40} y={300} width={1160} height={420} fill="#7F978E" />
        <g>
          <clipPath id="s1win"><rect x={60} y={330} width={960} height={330} rx={6} /></clipPath>
          <g clipPath="url(#s1win)"><DuskBand y0={330} y1={660} f={f} /></g>
          <rect x={60} y={330} width={960} height={330} rx={6} fill="none" stroke={INK} strokeWidth={8} />
          <path d="M 540 330 V 660" stroke={INK} strokeWidth={8} />
          <rect x={60} y={330} width={960} height={330} rx={6} fill="#FFFFFF" opacity={0.06 + flick} />
        </g>
        {/* fluorescent fixture glow on the wall */}
        <rect x={-40} y={0} width={1160} height={300} fill="#8FA69D" />
        <rect x={180} y={250} width={720} height={26} rx={8} fill="#F4F7F2" stroke={INK} strokeWidth={4} opacity={0.95 - flick * 3} />
        {/* the counter top */}
        <g transform={`translate(0 ${-xs * 40})`} opacity={1 - xs}>
          <g transform={`translate(540 930) scale(1 ${1 - 0.9 * xs}) translate(-540 -930)`}>
            <rect x={-40} y={700} width={1160} height={620} fill={C.laminate} />
            <path d="M -40 700 H 1120" stroke={INK} strokeWidth={8} />
            {Array.from({length: 8}, (_, i) => <path key={i} d={`M ${-40} ${760 + i * 70} H 1120`} stroke="#CFCABC" strokeWidth={2} />)}
            <rect x={-40} y={700} width={1160} height={40} fill="#FFFFFF" opacity={0.18} />
            <TrayTop x={ax} y={ay} w={440} h={330} label="OPERATING BUDGET" />
            <TrayTop x={bx} y={by} w={440} h={330} label="CAPITAL FUND" shake={f > t2 - 2 && f < t2 + 16 ? (f - t2 + 2) / 18 : 0} />
            {/* the dashed arrow from tray to tray */}
            <path d={`M ${ax} ${ay - 150} Q 520 ${ay - 440} ${bx} ${by - 150}`} fill="none" stroke={INK} strokeWidth={14} strokeDasharray={`${900 * arrowK} 900`} opacity={0.7} />
            <path d={`M ${ax} ${ay - 150} Q 520 ${ay - 440} ${bx} ${by - 150}`} fill="none" stroke={C.cream} strokeWidth={6} strokeDasharray="22 16" opacity={arrowK} />
            {arrowK > 0.95 && <path d={`M ${bx - 34} ${by - 190} L ${bx + 8} ${by - 146} L ${bx + 20} ${by - 204} Z`} fill={C.cream} stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
            {f >= t2 && f < t2 + 12 && <g opacity={1 - (f - t2) / 12} transform={`translate(${bxN} ${byN}) scale(${0.6 + (f - t2) / 10}) translate(${-bxN} ${-byN})`}><ImpactStar cx={bxN} cy={byN - 10} r={150} color={C.hi} rot={f * 3} /></g>}
            <HeldProp f={f} px={bxN} py={byN + 60} w={240} h={130} kind="rest" sheen={0} seed={1} gain={f > t2 + 12 ? 1 : 0}>
              <Bundle x={bxN} y={byN} s={1.25} sq={sq} rot={-6 + 6 * travel} />
            </HeldProp>
            {memoK > 0 && (
              <HeldProp f={f} px={bx} py={by + 190} w={320} h={380} kind="rest" sheen={0} seed={2}>
                <Memo x={bx + 80 - memoSkid} y={by - 20 - (1 - memoK) * 500 - memoBounce} s={1.02} rot={4 - 6 * (1 - memoK)} />
              </HeldProp>
            )}
            {broK > 0 && xs < 0.5 && (
              <HeldTravel f={f} x={410} y={1020} w={260} h={300} mode="sweep" seed={3}>
                <Brochure x={540 - (1 - broK) * 700} y={1170} rot={-8 + 4 * broK} curl={0.5 + 0.5 * Math.sin((f - t4) / 14)} />
              </HeldTravel>
            )}
          </g>
        </g>
        {/* the cross-section of the CAPITAL FUND tray, read like strata: the ledger is its floor */}
        {xs > 0.02 && (
          <g opacity={xs} transform={`translate(540 1080) scale(1 ${0.2 + 0.8 * xs}) translate(-540 -1080)`}>
            <rect x={-40} y={420} width={1160} height={900} fill="#8FA69D" />
            <g><clipPath id="xswin"><rect x={60} y={440} width={960} height={250} rx={6} /></clipPath><g clipPath="url(#xswin)"><DuskBand y0={440} y1={690} f={f} /></g><rect x={60} y={440} width={960} height={250} rx={6} fill="none" stroke={INK} strokeWidth={8} /></g>
            <rect x={-40} y={1180} width={1160} height={140} fill={C.laminate} stroke={INK} strokeWidth={6} />
            <path d="M 150 1180 V 760 M 930 1180 V 760" stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <path d="M 150 1180 V 760 M 930 1180 V 760" stroke={C.wire} strokeWidth={5} strokeLinecap="round" />
            <Ledger x={540} y={1178} w={760} h={120} tab={0.1 + 0.5 * easeIO(f, t5 + 6, 30)} riffle={f / 4} />
            <g transform={`translate(540 ${1044 - 14 * Math.max(0, Math.sin(Math.PI * clamp01((f - t5) / 16)))}) scale(1 ${1 - 0.08 * Math.max(0, Math.sin(Math.PI * clamp01((f - t5 - 14) / 10)))})`}>
              <rect x={-300} y={-60} width={600} height={60} rx={6} fill={C.green} stroke={INK} strokeWidth={sw} />
              <rect x={-60} y={-64} width={120} height={68} rx={3} fill={C.band} stroke={INK} strokeWidth={4} />
              <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>$50,000</text>
            </g>
            <g transform={`translate(540 ${978 - 14 * Math.max(0, Math.sin(Math.PI * clamp01((f - t5) / 16)))})`}>
              <rect x={-340} y={-14} width={680} height={14} rx={3} fill={C.cream} stroke={INK} strokeWidth={4} />
              <g transform={`rotate(${6 * Math.sin(f / 5)} 250 -14)`}><rect x={250} y={-48} width={110} height={34} rx={4} fill="#E3D6B4" stroke={INK} strokeWidth={4} />
              <text x={305} y={-25} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>DEC 1ST</text></g>
            </g>
            <path d="M 150 760 H 930" stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <path d="M 150 760 H 930" stroke={C.wire} strokeWidth={5} strokeLinecap="round" />
            <rect x={420} y={714} width={240} height={44} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
            <text x={540} y={745} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>CAPITAL FUND</text>
          </g>
        )}
        {/* near plane under the caption: the counter's front edge and a blurred pen cup */}
        <rect data-band="ok" x={-40} y={1320} width={1160} height={640} fill="#8E8A80" />
        <rect data-band="ok" x={-40} y={1320} width={1160} height={34} fill="#B5B0A4" stroke={INK} strokeWidth={5} />
        <g data-band="ok">
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={40 + i * 340} y={1500} width={320} height={190} rx={8} fill="#A29D90" stroke={INK} strokeWidth={5} />
              <rect x={70 + i * 340} y={1530} width={260} height={130} rx={6} fill="#B3AEA2" stroke={INK} strokeWidth={4} />
              <rect x={170 + i * 340} y={1585} width={60} height={16} rx={8} fill="#6E6A60" stroke={INK} strokeWidth={3} />
            </g>
          ))}
          <rect x={-40} y={1720} width={1160} height={240} fill="#6E6A60" />
          {Array.from({length: 12}, (_, i) => <path key={i} d={`M ${i * 100} 1730 l 60 220`} stroke="#5E5A52" strokeWidth={6} />)}
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ the rooftop (S2 and S5)
const DriftClouds: React.FC<{f: number}> = ({f}) => (
  <g>
    {[0, 1, 2, 3, 4].map((i) => {
      const x = ((i * 380 + f * (3.2 + i * 0.7)) % 1800) - 420;
      const y = 470 + i * 62;
      return (
        <g key={i} transform={`translate(${x} ${y})`} opacity={0.75}>
          <ellipse rx={260} ry={30} fill="#B98AA6" stroke={INK} strokeWidth={2} />
          <ellipse cx={-120} cy={-18} rx={140} ry={28} fill="#D7AFC2" />
          <ellipse cx={130} cy={-12} rx={160} ry={26} fill="#C99AB4" />
          <path d="M -240 6 H 240" stroke="#F2C9A8" strokeWidth={4} opacity={0.6} />
        </g>
      );
    })}
  </g>
);

const Rooftop: React.FC<{f: number; dark?: number}> = ({f, dark = 0}) => (
  <g>
    <DuskBand y0={-60} y1={820} f={f} />
    <DriftClouds f={f} />
    <rect x={-40} y={-60} width={1160} height={880} fill="#120D1C" opacity={dark * 0.35} />
    {/* the city band below the parapet, amber windows that blink */}
    <rect x={-40} y={800} width={1160} height={120} fill="#2C2338" />
    {Array.from({length: 46}, (_, i) => {
      const bx = (i * 97) % 1100, by = 812 + ((i * 37) % 90);
      const on = Math.sin(f / 30 + i * 1.7) > -0.6;
      return <rect key={i} x={bx} y={by} width={10} height={14} fill={C.amber} opacity={on ? 0.85 : 0.25} />;
    })}
    {[[40, 760, 120], [210, 740, 90], [380, 770, 140], [700, 750, 110], [880, 735, 160]].map(([bx, by, bw], i) => (
      <rect key={'b' + i} x={bx} y={by} width={bw} height={160} fill="#3A2F48" stroke={INK} strokeWidth={3} />
    ))}
    {/* parapet and roof */}
    <rect x={-40} y={900} width={1160} height={60} fill={C.parapet} stroke={INK} strokeWidth={5} />
    <rect data-band="ok" x={-40} y={958} width={1160} height={1000} fill={C.roof} />
    {Array.from({length: 120}, (_, i) => <circle key={i} cx={(i * 137) % 1100} cy={980 + ((i * 59) % 900)} r={2 + (i % 3)} fill={i % 2 ? '#5C5860' : '#827E86'} />)}
    <rect x={820} y={1010} width={110} height={70} rx={8} fill="#5E5A62" stroke={INK} strokeWidth={4} />
    <path d="M 830 1010 Q 875 970 920 1010" fill="#6E6A72" stroke={INK} strokeWidth={4} />
    {/* near plane under the caption band: a conduit, a roof hatch, a cable tray, a vent stack */}
    <g data-band="ok">
      <rect x={-40} y={1440} width={1160} height={26} rx={10} fill="#8A8690" stroke={INK} strokeWidth={5} />
      {[120, 480, 860].map((cx, i) => <rect key={i} x={cx} y={1430} width={30} height={46} rx={4} fill="#6E6A72" stroke={INK} strokeWidth={4} />)}
      <rect x={60} y={1540} width={420} height={200} rx={10} fill="#5A5660" stroke={INK} strokeWidth={6} />
      <rect x={80} y={1560} width={380} height={160} rx={6} fill="#6E6A74" stroke={INK} strokeWidth={4} />
      <path d="M 100 1600 H 440 M 100 1640 H 440 M 100 1680 H 440" stroke="#4E4A54" strokeWidth={4} />
      <circle cx={270} cy={1640} r={18} fill="#3E3A44" stroke={INK} strokeWidth={4} />
      <rect x={560} y={1600} width={540} height={60} rx={6} fill="#7A7680" stroke={INK} strokeWidth={5} />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M ${580 + i * 58} 1600 V 1660`} stroke={INK} strokeWidth={4} />)}
      <rect x={760} y={1700} width={90} height={220} rx={8} fill="#8E8A94" stroke={INK} strokeWidth={6} />
      <ellipse cx={805} cy={1700} rx={60} ry={18} fill="#6E6A74" stroke={INK} strokeWidth={5} />
      <path d="M 760 1760 H 850 M 760 1820 H 850" stroke="#5E5A64" strokeWidth={5} />
    </g>
  </g>
);

/** wind-blown flurries across the roof: area motion that is the world's, not the camera's */
const Flurries: React.FC<{f: number; n?: number; seed?: number}> = ({f, n = 60, seed = 1}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const sp = 3 + h01(i, seed) * 5;
      const x = ((h01(i, seed + 1) * 1300 + f * sp) % 1300) - 110;
      const y = 420 + h01(i, seed + 2) * 1000 + Math.sin(f / 14 + i) * 18 + f * 0.8 * h01(i, 9);
      return <circle key={i} cx={x} cy={y % 1480} r={2 + h01(i, seed + 3) * 3.5} fill="#F4EEF6" opacity={0.55} />;
    })}
  </g>
);

/** the faint page edge that frames the rooftop shots: the policy's picture, not a sited deployment. */
const PageEdge: React.FC<{op?: number}> = ({op = 0.5}) => (
  <g opacity={op} data-band="ok">
    <defs>
      <radialGradient id="pagevig" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.72" stopColor="#F3EEDF" stopOpacity={0} />
        <stop offset="1" stopColor="#F3EEDF" stopOpacity={0.35} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#pagevig)" />
  </g>
);

/** the pilot at the console, under the RTCC wall sign. The thumb presses LAUNCH; the stick banks. */
const Console: React.FC<{f: number; p: SP; press: number; bank: number; trailK: number; cues: number[]}> = ({f, press, bank, trailK, cues}) => (
  <g>
    <rect x={-40} y={0} width={1160} height={1100} fill={C.graphite} />
    <rect x={40} y={20} width={300} height={90} rx={6} fill="#3B4A58" stroke={INK} strokeWidth={4} />
    <rect x={40} y={20} width={300} height={90} rx={6} fill="#8FB4D0" opacity={0.22} />
    <Lab text="RTCC" x={110} y={150} size={24} fill="#3A4048" ink={C.cream} />
    {/* the monitor: a street grid; the drone's trail draws BEHIND it */}
    <g transform="translate(640 30)">
      <rect x={-10} y={-10} width={360} height={230} rx={10} fill="#1C2026" stroke={INK} strokeWidth={sw} />
      <rect x={4} y={4} width={332} height={202} fill="#0F2A26" />
      {[40, 100, 160, 220, 280].map((gx, i) => <path key={i} d={`M ${gx} 4 V 206`} stroke={C.mint} strokeWidth={2} opacity={0.35} />)}
      {[40, 90, 140, 180].map((gy, i) => <path key={'g' + i} d={`M 4 ${gy} H 336`} stroke={C.mint} strokeWidth={2} opacity={0.35} />)}
      <path d={`M 30 180 L ${30 + 260 * trailK} ${180 - 140 * trailK}`} stroke={C.mint} strokeWidth={4} strokeDasharray="8 6" />
      <g transform={`translate(${30 + 260 * trailK} ${180 - 140 * trailK})`}>
        <circle r={9} fill={C.mint} /><circle r={16} fill="none" stroke={C.mint} strokeWidth={2} opacity={0.5 + 0.5 * Math.sin(f / 4)} />
      </g>
      <rect x={4} y={4} width={332} height={202} fill={C.mint} opacity={0.06 + 0.03 * Math.sin(f / 7)} />
    </g>
    {/* the pilot, lit at eye level by the monitor; the desk hides the legs */}
    <g transform={`rotate(${bank * 5 + 4 * Math.sin(f / 13)} 300 720) translate(${12 * Math.sin(f / 9)} ${7 * Math.sin(f / 7)}) translate(300 720) scale(${1 + 0.012 * Math.sin(f / 18)} ${1 + 0.025 * Math.sin(f / 18)}) translate(-300 -720)`}>
    <IdleFigure f={f} x={300} footY={720} h={720} seed={7} cues={cues}>
      <FigureFinish x={300} footY={720} w={260} h={720} keySide="right" outline={5} rimColor="#BFF3E2">
        <Character frame={f} x={300} y={720} scale={1.6} facing={1} outfit="puffer" headgear="bare" pose="stand" emotion="neutral" skin={C.skin} hair="#2E2420" />
      </FigureFinish>
    </IdleFigure>
    <path d="M 212 128 Q 320 -112 428 128" fill="none" stroke={INK} strokeWidth={12} />
    <path d="M 212 128 Q 320 -112 428 128" fill="none" stroke="#5A6068" strokeWidth={6} />
    <rect x={196} y={104} width={26} height={50} rx={9} fill="#30353C" stroke={INK} strokeWidth={4} />
    <rect x={418} y={104} width={26} height={50} rx={9} fill="#30353C" stroke={INK} strokeWidth={4} />
    <path d="M 430 150 Q 420 196 360 200" fill="none" stroke={INK} strokeWidth={5} />
    {(() => {
      const hx = lerp(556 + bank * 28, 762, press), hy = lerp(312, 300, press);
      const ex = lerp(440, 560, press), ey = 372;
      return <g>
        <path d={`M 380 286 L ${ex} ${ey} L ${hx - 10} ${hy + 10}`} fill="none" stroke={INK} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M 380 286 L ${ex} ${ey} L ${hx - 10} ${hy + 10}`} fill="none" stroke="#3F8F74" strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M 386 290 L ${ex} ${ey - 4}`} fill="none" stroke="#5FB394" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
        <path d={`M ${ex} ${ey - 6} L ${hx - 14} ${hy + 4}`} fill="none" stroke="#5FB394" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
        <circle cx={hx - 18} cy={hy + 12} r={15} fill="#2F6E58" stroke={INK} strokeWidth={4} />
      </g>;
    })()}
    </g>
    {/* desk */}
    <rect x={-40} y={400} width={1160} height={800} fill="#1E2126" stroke={INK} strokeWidth={6} />
    <rect x={-40} y={400} width={1160} height={22} fill="#3A3F47" />
    <rect x={140} y={470} width={330} height={60} rx={8} fill="#2E3238" stroke={INK} strokeWidth={4} />
    {Array.from({length: 10}, (_, i) => <rect key={i} x={152 + i * 31} y={482} width={24} height={16} rx={3} fill="#4A5058" />)}
    <g transform="translate(860 500)"><rect x={-34} y={-50} width={68} height={80} rx={10} fill="#C9D6D8" stroke={INK} strokeWidth={4} /><path d="M 34 -30 q 26 10 0 34" fill="none" stroke={INK} strokeWidth={6} /><ellipse cx={0} cy={-50} rx={34} ry={8} fill="#5A3A2A" stroke={INK} strokeWidth={3} /></g>
    {[0, 1, 2, 3].map((i) => <g key={i}><rect x={20 + i * 265} y={540} width={245} height={230} rx={6} fill="#272A30" stroke={INK} strokeWidth={4} /><rect x={110 + i * 265} y={570} width={66} height={14} rx={7} fill="#4A5058" stroke={INK} strokeWidth={3} /></g>)}
    <Lab text="PART 107" x={330} y={300} size={16} fill={C.mint} />
    <g transform={`translate(560 410) rotate(${bank * 18})`} data-band="ok">
      <rect x={-8} y={-90} width={16} height={92} rx={6} fill="#4A5058" stroke={INK} strokeWidth={4} />
      <circle cx={0} cy={-96} r={18} fill="#2A2E34" stroke={INK} strokeWidth={4} />
      <circle cx={-6} cy={-102} r={5} fill="#FFFFFF" opacity={0.4} />
    </g>
    {(() => {
      const hx = lerp(556 + bank * 28, 762, press), hy = lerp(312, 300, press);
      return <g transform={`translate(${hx} ${hy})`}>
        <ellipse cx={0} cy={0} rx={26} ry={22} fill={C.skin} stroke={INK} strokeWidth={4} />
        <path d="M -16 -8 Q -4 -14 8 -8 M -18 4 Q -4 -2 10 4" stroke="#9C6A45" strokeWidth={3} fill="none" />
        <path d="M 14 -14 Q 30 -6 22 8" stroke={INK} strokeWidth={4} fill={C.skin} />
      </g>;
    })()}
    <rect x={690} y={350} width={160} height={52} rx={8} fill="#30353C" stroke={INK} strokeWidth={4} />
    <g transform="translate(770 330)">
      <rect x={-70} y={-28} width={140} height={52} rx={8} fill="#2A2E34" stroke={INK} strokeWidth={4} />
      <rect x={-58} y={-20 + press * 6} width={116} height={36} rx={6} fill={press > 0.5 ? C.mint : '#5FAF95'} stroke={INK} strokeWidth={3} />
      <text x={0} y={5 + press * 6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>LAUNCH</text>
    </g>
  </g>
);

// ------------------------------------------------------------------ S2: the call
const easeOutC = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t6 = b(6), t7 = b(7), t8 = b(8), t9 = b(9), t10 = b(10);
  // the binder's page lifts away to reveal the roof
  const pageK = easeIO(f, 0, 30);
  const ring = clamp01((f - t7) / 30);
  // the call: bubble, split, LAUNCH, tether, THEN the lid, THEN the rise ('send one' about 18.3 s)
  const bubble = snapO(f, t8, 12);
  const split = easeIO(f, t8 + 4, 14);
  const press = clamp01((f - (t8 + 14)) / 6) * (1 - clamp01((f - (t8 + 28)) / 10));
  const tetherK = clamp01((f - (t8 + 20)) / 10);
  const lid = easeIO(f, t8 + 26, 12);
  const rise = easeIO(f, t8 + 34, 30);
  const bank = clamp01((f - t9) / 14) * (f < t10 ? 1 : 1 - clamp01((f - t10) / 30) * 0.5) * Math.sin((f - t9) / 18 + 0.6);
  const roofY = -lerp(0, 400, split);
  const podX = 540, podY = 1180 + 160 * (1 - easeOutC(f, 20, 44));
  const petX = podX + 120 * clamp01((f - t9) / 60) + 40 * bank;
  const petY = lerp(podY - 140, 920, rise) + 6 * Math.sin(f / 10);
  const trailK = clamp01((f - t9) / 60);
  const cam = (fr: number): Cam => ({z: 1.0 + 0.04 * clamp01(fr / Math.max(1, dur)), fx: 540, fy: 960});
  const consoleY = lerp(1920, 880, split);
  const stickTop: [number, number] = [560, consoleY + 314];
  return (
    <Frame p={p} cam={cam} bg={C.plum} grade={{warmth: 0.06, vignette: 0.18, bloom: 0.05}} overlay={<>
      {f > t6 - 2 && <Plate x={540} text="POLICY 7.10 · SINCE FEBRUARY 20TH" y={1250} size={32} tone="red" p={ease(f, t6, 6) * (1 - clamp01((f - t8 + 6) / 6))} />}
      {f > t7 && <Plate x={540} text="A POD ON A ROOF · READY STATUS" y={560} size={30} p={ease(f, t7, 6) * (1 - clamp01((f - t8) / 6))} />}
      {f > t8 && <Plate x={300} text="911 CALL" y={830} size={34} tone="dark" p={ease(f, t8, 5) * (1 - clamp01((f - t9) / 6))} />}{/* plate-overlap-ok: sequenced */}
      {f > t9 && <Plate x={320} text="LICENSED PILOT · FAA PART 107" y={830} size={23} p={ease(f, t9, 6) * (1 - clamp01((f - t10) / 6))} />}{/* plate-overlap-ok: sequenced */}
      {f > t10 && <Plate x={300} text="REAL TIME CRIME CENTER" y={830} size={27} tone="dark" p={ease(f, t10, 6)} />}{/* plate-overlap-ok: sequenced */}
    </>}>
      <SVG>
        <g transform={`translate(0 ${roofY})`}>
          <Rooftop f={f} />
          <Flurries f={f} seed={2} />
          <HeldTravel f={f} x={podX - 260} y={podY - 230} w={440} h={230} mode="sweep" seed={4}>
            <Pod f={f} x={podX} y={podY - 96} w={520} lid={lid} ring={ring} />
          </HeldTravel>
          <Ledger x={podX} y={podY} w={780} h={100} tab={0.15} riffle={f / 11} />
          {/* Petrel, inside the pod until the pilot launches; it moves only on the mint link */}
          {rise > 0 && (
            <IdleFigure f={f} x={petX} footY={petY + 130} h={260} seed={5} cues={[t8, t9, t10]}>
              <Petrel frame={f} x={petX} y={petY} scale={0.75} emotion="purposeful" heading={bank * 14} eyeDilate={0.6} />
            </IdleFigure>
          )}
          {/* the drone's trail, drawn BEHIND it as the pilot steers */}
          {trailK > 0 && <path d={`M ${podX} ${920} Q ${podX + 40} ${900} ${petX - 40} ${petY + 10}`} stroke={C.mint} strokeWidth={4} strokeDasharray="6 10" fill="none" opacity={0.7} />}
          <PageEdge op={0.45 * (1 - split)} />
        </g>
        {/* the 911 call bubble, over the city */}
        {bubble > 0.01 && (
          <g transform={`translate(250 ${640 + roofY * 0.2}) scale(${bubble})`}>
            <path d="M -110 -60 H 110 Q 130 -60 130 -40 V 30 Q 130 50 110 50 H -30 L -60 90 L -50 50 H -110 Q -130 50 -130 30 V -40 Q -130 -60 -110 -60 Z" fill={C.tangerine} stroke={INK} strokeWidth={6} />
            <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={56} fill={INK}>911</text>
          </g>
        )}
        {/* the console half slides up under the roof */}
        {split > 0.01 && (
          <g transform={`translate(0 ${consoleY})`}>
            <path d="M -40 0 H 1120" stroke={C.cream} strokeWidth={10} />
            <Console f={f} p={p} press={press} bank={bank} trailK={trailK} cues={[t8, t9, t10]} />
          </g>
        )}
        {/* the mint control link: stick to drone */}
        <Tether f={f} k={tetherK} pts={rise > 0 ? [stickTop, [stickTop[0] + 40, stickTop[1] - 220], [petX, petY + roofY + 60]] : [stickTop, [stickTop[0] + 20, stickTop[1] - 200], [podX, podY - 300 + roofY]]} />
        {tetherK > 0.5 && <g transform={`translate(${stickTop[0] + 30} ${stickTop[1] - 60})`} opacity={tetherK}>
          {[0, 1, 2].map((i) => <path key={i} d={`M ${-8 - i * 9} ${-8 - i * 9} A ${12 + i * 9} ${12 + i * 9} 0 0 1 ${8 + i * 9} ${-8 - i * 9}`} stroke={C.mint} strokeWidth={4} fill="none" opacity={0.5 + 0.5 * Math.sin(f / 4 - i)} />)}
        </g>}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the footage (street from above, then the records counter)
const TopCar: React.FC<{x: number; y: number; rot?: number; color?: string; patrol?: boolean; f?: number}> = ({x, y, rot = 0, color = '#5A6E7E', patrol = false, f = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <ContactShadow cx={6} cy={8} rx={56} ry={100} opacity={0.35} />
    <rect x={-48} y={-96} width={96} height={192} rx={26} fill={patrol ? '#EEF0F2' : color} stroke={INK} strokeWidth={sw} />
    <rect x={-38} y={-52} width={76} height={50} rx={10} fill="#2E3A44" stroke={INK} strokeWidth={3} />
    <rect x={-38} y={40} width={76} height={34} rx={8} fill="#2E3A44" stroke={INK} strokeWidth={3} />
    {patrol && <>
      <rect x={-48} y={-10} width={96} height={30} fill="#1E2A44" />
      <rect x={-34} y={4} width={34} height={14} rx={3} fill={(f % 12) < 6 ? '#E2483C' : '#5A2A2A'} stroke={INK} strokeWidth={2} />
      <rect x={0} y={4} width={34} height={14} rx={3} fill={(f % 12) >= 6 ? '#3D7BE0' : '#25304A'} stroke={INK} strokeWidth={2} />
    </>}
  </g>
);

const Reel: React.FC<{x: number; y: number; s?: number; spin?: number}> = ({x, y, s = 1, spin = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${spin})`}>
    <ContactShadow cx={4} cy={58} rx={60} ry={10} opacity={0.3} />
    <circle r={58} fill="#3E4650" stroke={INK} strokeWidth={sw} />
    <circle r={40} fill="#2A3038" stroke={INK} strokeWidth={3} />
    {[0, 1, 2].map((i) => <circle key={i} cx={Math.cos(i * 2.09) * 26} cy={Math.sin(i * 2.09) * 26} r={10} fill="#8E98A4" stroke={INK} strokeWidth={3} />)}
    <circle r={8} fill="#C9CED4" stroke={INK} strokeWidth={3} />
  </g>
);

const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t11 = b(11), t12 = b(12), t13 = b(13);
  const arrive = easeOutC(f, t11 - 2, 18);
  const capOff = clamp01((f - (t11 + 10)) / 14);
  const car = easeOutC(f, t11 - 4, 22);
  const drop = easeIO(f, t12 - 2, 16);
  const scrollY = -lerp(0, 1100, drop);
  const reelFall = easeIO(f, t12, 12);
  const drawer = clamp01((f - (t12 + 14)) / 14);
  const flips = f < t12 + 18 ? 1 : f < t12 + 30 ? 4 : f < t13 - 2 ? 8 : 14;
  const bin = clamp01((f - (t13 + 2)) / 10);
  const chew = f > t13 + 10 ? Math.sin((f - t13) / 1.6) * 4 : 0;
  const cam = (fr: number): Cam => ({z: 1.0 + 0.03 * clamp01(fr / Math.max(1, dur)), fx: 540, fy: 960});
  const petY = lerp(300, 700, arrive);
  return (
    <Frame p={p} cam={cam} bg={C.asphalt} grade={{warmth: 0.05, vignette: 0.2}} overlay={<>
      <Plate x={540} text="FOOTAGE · RECORDED ON SCENE ONLY" y={1250} size={26} p={ease(f, t11, 5) * (1 - clamp01((f - t12) / 5))} />
      {f > t12 && <Plate x={540} text="KEPT AS EVIDENCE" y={1250} size={32} tone="dark" p={ease(f, t12 + 4, 6) * (1 - clamp01((f - t13 + 2) / 4))} />}{/* plate-overlap-ok: sequenced */}
      {f > t13 - 1 && <Plate x={540} text="PURGED AFTER 14 DAYS" y={1250} size={34} tone="red" p={ease(f, t13, 5)} />}{/* plate-overlap-ok: sequenced */}
    </>}>
      <SVG>
        <g transform={`translate(0 ${scrollY})`}>
          {/* the empty lit street, straight down */}
          <rect data-band="ok" x={-40} y={-60} width={1160} height={1500} fill={C.asphalt} />
          <rect data-band="ok" x={-40} y={-60} width={330} height={1500} fill="#59565C" />
          <rect data-band="ok" x={790} y={-60} width={330} height={1500} fill="#59565C" />
          <rect data-band="ok" x={290} y={-60} width={500} height={1500} fill="#34343A" />
          <path d="M 540 -60 V 1440" stroke="#E8D37A" strokeWidth={6} strokeDasharray="40 30" />
          {Array.from({length: 7}, (_, i) => <rect key={i} x={300 + i * 70} y={1120} width={40} height={90} fill="#E9E9E4" opacity={0.85} />)}
          {[[290, 420], [790, 900], [290, 1240]].map(([lx, ly], i) => (
            <g key={i}>
              <circle cx={lx} cy={ly} r={190} fill={C.amber} opacity={0.18} />
              <circle cx={lx} cy={ly} r={110} fill={C.amber} opacity={0.15} />
              <path d={`M ${lx} ${ly} L ${lx + 230} ${ly + 120}`} stroke="#1E1E24" strokeWidth={18} opacity={0.5} strokeLinecap="round" />
              <circle cx={lx} cy={ly} r={16} fill="#2A2A30" stroke={INK} strokeWidth={4} />
            </g>
          ))}
          <HeldTravel f={f} x={0} y={300} w={1080} h={1000} mode="shadow" seed={13} period={2.4}>
            <TopCar x={200} y={720} color="#7E5A5A" />
          </HeldTravel>
          <TopCar x={880} y={500} color="#5A6E7E" rot={180} />
          <TopCar x={420} y={lerp(1700, 1020, car)} patrol f={f} />
          {/* Petrel arriving on its link from the top edge; the cap pops only on scene */}
          <Tether f={f} k={1} pts={[[540, -80], [560, 200], [600, petY - 40]]} />
          <IdleFigure f={f} x={600} footY={petY + 140} h={300} seed={6} cues={[t11, t12]}>
            <Petrel frame={f} x={600} y={petY} scale={0.95} emotion="purposeful" eyeDilate={0.5} heading={-4} />
          </IdleFigure>
          {capOff < 1 && (
            <g transform={`translate(${620 + capOff * 120} ${petY + 10 - capOff * 160 + capOff * capOff * 120}) rotate(${capOff * 300})`}>
              <circle r={16} fill="#2A2E34" stroke={INK} strokeWidth={4} /><circle r={7} fill="#5A6068" />
            </g>
          )}
          {f > t11 + 6 && <Reel x={lerp(600, 300, reelFall)} y={petY + 140 + reelFall * 900} s={0.8} spin={f * 6} />}
          {f > t11 + 6 && <Reel x={lerp(600, 760, reelFall)} y={petY + 140 + reelFall * 900} s={0.8} spin={-f * 6} />}
        </g>
        {/* the records counter, under the same flat fluorescent as the clerk's counter */}
        <g transform={`translate(0 ${1100 + scrollY})`}>
          <rect data-band="ok" x={-40} y={-100} width={1160} height={2100} fill="#B3B6B0" />
          <rect x={180} y={430} width={720} height={24} rx={8} fill="#F4F7F2" stroke={INK} strokeWidth={4} />
          <defs><radialGradient id="recpool" cx="0.5" cy="0.35" r="0.6"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} /><stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></radialGradient></defs>
          <rect x={-40} y={420} width={1160} height={900} fill="url(#recpool)" />
          <path d="M 180 454 L -40 1270 L 1120 1270 L 900 454 Z" fill="#FFFFFF" opacity={0.12} />
          <rect x={-40} y={420} width={60} height={850} fill="#000000" opacity={0.12} /><rect x={1060} y={420} width={60} height={850} fill="#000000" opacity={0.12} />
          {/* records shelving on the back wall: plain archive boxes, numbered, none labelled as a crime */}
          {[0, 1].map((r) => (
            <g key={r}>
              <rect x={20} y={500 + r * 170} width={1040} height={18} fill="#7E8286" stroke={INK} strokeWidth={4} />
              {Array.from({length: 7}, (_, i) => (
                <g key={i} transform={`translate(${40 + i * 145} ${500 + r * 170})`}>
                  <rect x={0} y={-120} width={128} height={120} rx={4} fill={i % 3 === 1 ? '#C9B48A' : '#BFA77A'} stroke={INK} strokeWidth={4} />
                  <rect x={34} y={-86} width={60} height={30} rx={3} fill="#EFE7CF" stroke={INK} strokeWidth={2.5} />
                  <path d="M 14 -110 H 114" stroke="#D9C79A" strokeWidth={4} />
                  <ContactShadow cx={64} cy={2} rx={60} ry={6} opacity={0.3} />
                </g>
              ))}
            </g>
          ))}
          <rect data-band="ok" x={-40} y={900} width={1160} height={1100} fill={C.steel} stroke={INK} strokeWidth={6} />
          <path d="M -40 930 H 1120" stroke="#DADDDF" strokeWidth={8} opacity={0.6} />
          <g data-band="ok">
            <rect x={-40} y={1270} width={1160} height={30} fill="#8E9398" stroke={INK} strokeWidth={5} />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={10 + i * 270} y={1320} width={250} height={300} rx={6} fill="#9EA3A8" stroke={INK} strokeWidth={5} />
                <rect x={95 + i * 270} y={1350} width={80} height={16} rx={8} fill="#5A6068" stroke={INK} strokeWidth={3} />
                <path d={`M ${20 + i * 270} 1460 H ${250 + i * 270}`} stroke="#7E8388" strokeWidth={4} />
                <rect x={95 + i * 270} y={1490} width={80} height={16} rx={8} fill="#5A6068" stroke={INK} strokeWidth={3} />
              </g>
            ))}
          </g>
          {/* the day counter on the wall above the purge bin */}
          <g transform="translate(760 650)">
            <path d="M -60 -120 L 0 -170 L 60 -120" fill="none" stroke={INK} strokeWidth={5} /><circle cx={0} cy={-172} r={8} fill="#5A6068" stroke={INK} strokeWidth={3} />
            <rect x={-92} y={-108} width={200} height={220} rx={8} fill="#000000" opacity={0.18} />
            <rect x={-100} y={-120} width={200} height={220} rx={8} fill={C.cream} stroke={INK} strokeWidth={sw} />
            <rect x={-100} y={-120} width={200} height={44} rx={8} fill={C.oxblood} stroke={INK} strokeWidth={sw} />
            <text x={0} y={-90} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.cream}>DAY</text>
            <text x={0} y={50} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={flips === 14 ? 104 : 86} fill={INK}>{flips}</text>
            {f > t13 - 4 && f < t13 + 16 && <g transform={`translate(${(f - t13 + 4) * 16} ${(f - t13 + 4) * -10}) rotate(${(f - t13 + 4) * 9})`}><rect x={-96} y={-72} width={192} height={150} fill={C.cream} stroke={INK} strokeWidth={4} /><text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={60} fill={INK}>13</text></g>}
          </g>
          {/* the KEPT AS EVIDENCE drawer: grey steel, no lid, no tag */}
          <HeldProp f={f} px={290} py={1200} w={360} h={210} kind="rest" sheen={0.3} seed={14}>
          <g transform="translate(290 1080)">
            <rect x={-180} y={-90} width={360} height={210} rx={8} fill="#8C9298" stroke={INK} strokeWidth={sw} />
            <g transform={`translate(0 ${lerp(-150, 0, drawer)})`}>
              <rect x={-160} y={-70} width={320} height={140} rx={6} fill="#A9AFB5" stroke={INK} strokeWidth={sw} />
              <text x={0} y={44} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>EVIDENCE</text>
              <rect x={-40} y={-30} width={80} height={18} rx={8} fill="#5A6068" stroke={INK} strokeWidth={3} />
            </g>
          </g>
          </HeldProp>
          {/* the purge bin with its chewing teeth */}
          <g transform={`translate(${760 + chew * 3} 1080) rotate(${chew * 1.5})`}>
            <path d="M -130 -90 H 130 L 110 120 H -110 Z" fill="#5E6873" stroke={INK} strokeWidth={sw} />
            <g transform={`rotate(${-38 * clamp01((f - t13 + 4) / 6) * (1 - clamp01((f - t13 - 10) / 8))} -140 -110)`}><rect x={-140} y={-110} width={280} height={30} rx={6} fill="#4A535C" stroke={INK} strokeWidth={4} /></g>
            {Array.from({length: 9}, (_, i) => <path key={i} d={`M ${-120 + i * 30} -80 l 14 ${18 + (bin > 0 ? 8 * Math.sin(f / 2 + i) : 0)} l 14 -18`} fill="#C9CED4" stroke={INK} strokeWidth={3} />)}
            <text x={0} y={60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.cream}>PURGE</text>
          </g>
          {drop > 0.5 && <Reel x={290} y={lerp(860, 1040, drawer)} s={0.9} spin={f * 3} />}
          {drop > 0.5 && <Reel x={760} y={lerp(860, 980, bin)} s={0.9 * (1 - 0.6 * bin)} spin={-f * 8} />}
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the promise (the policy's blank form)
/** a rubber stamp in the clerk's hand-tool register: it travels box to box and strikes on each word. */
const Magnifier: React.FC<{x: number; y: number; tilt?: number}> = ({x, y, tilt = 0}) => (
  <g data-hidden="ok" transform={`translate(${x} ${y}) rotate(${tilt}) scale(1.25)`}>
    <path data-hidden="ok" d="M 46 46 L 120 120" stroke={INK} strokeWidth={30} strokeLinecap="round" />
    <path data-hidden="ok" d="M 46 46 L 120 120" stroke="#6A4A30" strokeWidth={20} strokeLinecap="round" />
    <circle data-hidden="ok" r={64} fill="#CFE6F0" opacity={0.35} stroke={INK} strokeWidth={10} />
    <circle data-hidden="ok" r={64} fill="none" stroke="#9AA4AB" strokeWidth={5} />
    <path data-hidden="ok" d="M -38 -30 A 48 48 0 0 1 -6 -52" stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" />
  </g>
);

const Stamp: React.FC<{x: number; y: number; lift: number}> = ({x, y, lift}) => (
  <g transform={`translate(${x} ${y - lift})`}>
    <ContactShadow cx={0} cy={lift + 26} rx={46 * (1 - lift / 400)} ry={8} opacity={0.35 * (1 - lift / 300)} />
    <rect x={-48} y={-14} width={96} height={30} rx={4} fill={C.oxblood} stroke={INK} strokeWidth={5} />
    <rect x={-40} y={-34} width={80} height={22} rx={4} fill="#5A4A3A" stroke={INK} strokeWidth={4} />
    <path d="M -12 -34 Q -16 -80 0 -100 Q 16 -80 12 -34 Z" fill="#8A5A3A" stroke={INK} strokeWidth={4} />
    <circle cx={0} cy={-112} r={24} fill="#8A5A3A" stroke={INK} strokeWidth={5} />
    <circle cx={-8} cy={-120} r={7} fill="#B07A54" />
  </g>
);

const COLS = ['a. DATE', 'b. TIME', 'c. TYPE OF CRIME', 'd. DURATION', 'e. FLIGHT PATH'];
const HEADER = 'ALL DFR MISSIONS WILL BE REPORTED';

const Form: React.FC<{f: number; unfold: number; ink: number}> = ({f, unfold, ink}) => {
  const W0 = 860, H0 = 640;
  const n = HEADER.length;
  const shown = HEADER.slice(0, Math.round(n * ink));
  const cw = W0 / 5;
  return (
    <g>
      <ContactShadow cx={0} cy={H0 / 2 + 10} rx={W0 * 0.5} ry={24} opacity={0.4} />
      {[0, 1, 2, 3].map((i) => {
        const k = clamp01(unfold * 4 - i);
        return (
          <g key={i} transform={`translate(${-W0 / 2 + i * (W0 / 4)} ${-H0 / 2}) scale(${k} 1)`} opacity={k > 0.02 ? 1 : 0}>
            <rect x={0} y={0} width={W0 / 4} height={H0} fill={C.form} stroke={INK} strokeWidth={4} />
            <path d={`M 0 0 V ${H0}`} stroke="#D9CFB4" strokeWidth={6} />
          </g>
        );
      })}
      {unfold > 0.98 && (
        <g>
          <rect x={-W0 / 2} y={-H0 / 2} width={W0} height={H0} fill="none" stroke={INK} strokeWidth={sw} />
          <text x={-W0 / 2 + 24} y={-H0 / 2 + 52} fontFamily={MONO} fontWeight={800} fontSize={28} fill={C.oxblood}>{shown}</text>
          {COLS.map((c, i) => (
            <g key={i}>
              <text x={-W0 / 2 + i * cw + cw / 2} y={-H0 / 2 + 110} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>{c}</text>
              {i > 0 && <path d={`M ${-W0 / 2 + i * cw} ${-H0 / 2 + 80} V ${H0 / 2 - 16}`} stroke={C.oxblood} strokeWidth={2} />}
            </g>
          ))}
          <path d={`M ${-W0 / 2 + 10} ${-H0 / 2 + 126} H ${W0 / 2 - 10}`} stroke={C.oxblood} strokeWidth={4} />
          {Array.from({length: 9}, (_, r) => <path key={r} d={`M ${-W0 / 2 + 10} ${-H0 / 2 + 180 + r * 52} H ${W0 / 2 - 10}`} stroke={C.oxblood} strokeWidth={1.5} strokeDasharray="10 8" opacity={0.7} />)}
          <text x={W0 / 2 - 20} y={H0 / 2 - 24} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={14} fill={C.oxblood}>PER POLICY 7.10</text>
        </g>
      )}
    </g>
  );
};

const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t14 = b(14), t15 = b(15), t16 = b(16), t17 = b(17), t18 = b(18);
  const tHow = Math.round((34.66 - 27.48) * 30);
  const jolt = [b(17), tHow, b(18)].reduce((a, c) => a + Math.max(0, 1 - Math.abs(f - c) / 9), 0);
  const sheet = easeIO(f, t14 - 4, 14);
  const open = easeIO(f, t14 - 2, 12);
  const unfold = clamp01((f - (t14 + 8)) / 26);
  const ink = clamp01((f - t15 + 22) / 26);
  // the pullback: the form becomes the size of the city, then the camera comes back in for the memo
  const pull = easeIO(f, t14 + 20, 62) * (1 - easeIO(f, t16 - 4, 16));
  const sc = lerp(1, 0.42, pull);
  const memoIn = easeIO(f, t16, 16);
  const boxes = [clamp01((f - t17 + 2) / 14), clamp01((f - tHow + 2) / 14), clamp01((f - t18 + 2) / 14)];
  const tear = clamp01((f - (t18 + 4)) / 44);
  const cam = (fr: number): Cam => ({z: 1.0 + 0.08 * clamp01(fr / Math.max(1, dur)), fx: 540, fy: 960});
  return (
    <Frame p={p} cam={cam} bg="#5E412F" grade={{warmth: 0.04, vignette: 0.16}} overlay={<>
      <Plate x={540} text="EVERY FLIGHT · WILL BE REPORTED" y={1250} size={30} tone="dark" p={ease(f, t14, 6) * (1 - clamp01((f - t15) / 6))} />
      {f > t15 && <Plate x={540} text="PUBLIC DASHBOARD · PROMISED" y={1250} size={32} p={ease(f, t15, 6) * (1 - clamp01((f - t16) / 6))} />}{/* plate-overlap-ok: sequenced */}
      {f > t16 && <Plate x={540} text="THE MEMO · DECEMBER 1ST" y={1250} size={32} tone="dark" p={ease(f, t16, 6) * (1 - clamp01((f - t17) / 6))} />}{/* plate-overlap-ok: sequenced */}
      {f > t17 && <Plate x={540} text="WHERE · HOW MANY" y={1250} size={34} tone="red" p={ease(f, t17, 5) * (1 - clamp01((f - t18) / 5))} />}{/* plate-overlap-ok: sequenced */}
      {f > t18 && <Plate x={540} text="WHEN · NOT IN THE MEMO" y={1250} size={32} tone="red" p={ease(f, t18, 5)} />}{/* plate-overlap-ok: sequenced */}
    </>}>
      <SVG>
        {/* the dusk city grid from above, revealed by the pullback */}
        <rect data-band="ok" x={-40} y={-60} width={1160} height={2040} fill="#5E412F" />
        <g data-band="ok" opacity={1 - pull}>
          <rect x={-40} y={-60} width={1160} height={1160} fill="#3E3040" />
          {Array.from({length: 12}, (_, i) => <path key={i} d={`M -40 ${1130 + i * 72} C 300 ${1110 + i * 72} 700 ${1160 + i * 72} 1120 ${1130 + i * 72}`} stroke="#4E3526" strokeWidth={4} fill="none" />)}
          <rect x={-40} y={1480} width={1160} height={26} fill="#3E2A1E" />
          {[0, 1, 2].map((i) => <g key={i}><rect x={30 + i * 350} y={1520} width={320} height={260} rx={8} fill="#5E412F" stroke={INK} strokeWidth={5} /><rect x={150 + i * 350} y={1560} width={80} height={18} rx={9} fill="#C9A44A" stroke={INK} strokeWidth={3} /></g>)}
          <defs><radialGradient id="s4lamp" cx="0.45" cy="0.42" r="0.55"><stop offset="0" stopColor="#FFE2B0" stopOpacity={0.34} /><stop offset="1" stopColor="#1A1014" stopOpacity={0.35} /></radialGradient></defs>
          <rect x={-40} y={-60} width={1160} height={2040} fill="url(#s4lamp)" />
        </g>
        <g opacity={pull * clamp01((f - b(15) + 8) / 14)} transform={`translate(0 ${-(f % 96) * 3})`}>
          {Array.from({length: 26}, (_, i) => {
            const lane = i % 2 === 0;
            const sp = 9 + (i % 5) * 3;
            const v = ((f * sp + i * 173) % 2200) - 140;
            return lane
              ? <circle key={'hl' + i} cx={-40 + (i % 14) * 86 + 15} cy={v} r={9} fill="#FFE3A0" />
              : <circle key={'hl' + i} cx={v * 0.55} cy={-60 + (i % 22) * 96 + 13} r={9} fill="#FFB070" />;
          })}
          {Array.from({length: 14}, (_, i) => <rect data-band="ok" key={i} x={-40 + i * 86} y={-60} width={30} height={2040} fill="#3A3048" />)}
          {Array.from({length: 22}, (_, i) => <rect key={'h' + i} x={-40} y={-60 + i * 96} width={1160} height={26} fill="#5A4A72" />)}
          {Array.from({length: 90}, (_, i) => <rect key={'w' + i} x={(i * 113) % 1100} y={(i * 211) % 1900} width={8} height={10} fill={C.amber} opacity={0.6} />)}
          <path d="M 685 -60 V 2200" stroke={C.amber} strokeWidth={8} opacity={0.5} />
        </g>
        <g transform={`translate(${540 - 190 * memoIn} ${900 - 1.6 * Math.min(40, Math.max(0, f - b(16) - 16))}) rotate(${-2.6 * jolt}) scale(${sc * (1 - 0.3 * memoIn) * (1 - 0.26 * easeIO(f, b(17) - 4, 16))}) translate(-540 -900)`}>
          {/* a records-room desk under the form, so it never hovers */}
          <HeldTravel f={f} x={-40} y={1100} w={1160} h={900} mode="cast" period={1.4} seed={21} strength={0.36}>
            <rect data-band="ok" x={-40} y={1100} width={1160} height={900} fill="#5A3E2E" opacity={1 - pull} />
          </HeldTravel>
          <rect data-band="ok" x={-40} y={1096} width={1160} height={12} fill="#8A6448" opacity={1 - pull} />
          {Array.from({length: 10}, (_, i) => <path key={i} data-band="ok" d={`M -40 ${1140 + i * 80} C 300 ${1120 + i * 80} 700 ${1170 + i * 80} 1120 ${1140 + i * 80}`} stroke="#4A3226" strokeWidth={5} fill="none" opacity={1 - pull} />)}
          <g opacity={1 - pull} data-band="ok"><rect x={120} y={1460} width={260} height={60} rx={8} fill="#3A2A20" stroke={INK} strokeWidth={4} /></g>
          <g transform="translate(540 900)">
            <HeldProp f={f} px={0} py={330} w={880} h={660} kind="rest" sheen={0} seed={8}>
              {unfold <= 0.02 && (
                <g transform={`scale(${1 - open * 0.6} 1)`}>
                  <rect x={-300} y={-80} width={600} height={180} rx={10} fill={C.oxblood} stroke={INK} strokeWidth={sw} />
                  <rect x={-120} y={-20} width={240} height={48} rx={4} fill={C.cream} stroke={INK} strokeWidth={4} />
                  <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>POLICY 7.10</text>
                </g>
              )}
              {unfold > 0.02 && <Form f={f} unfold={unfold} ink={ink} />}
            </HeldProp>
          </g>
          {/* the DAY 14 sheet flutters onto the binder: the carry from the records room */}
          {sheet < 1 && (
            <g transform={`translate(${lerp(760, 600, sheet)} ${lerp(200, 860, sheet)}) rotate(${-30 + 40 * sheet + 10 * Math.sin(f / 3)})`} opacity={1 - clamp01((f - t14 - 10) / 8)}>
              <rect x={-80} y={-90} width={160} height={180} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
              <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={64} fill={INK}>14</text>
            </g>
          )}
        </g>
        {/* the FLIGHT PATH column lines up with a street: a lit band draws down the column and on into the grid */}
        {(() => {
          const band = clamp01((f - (b(15) - 8)) / 16) * (1 - clamp01((f - b(16) + 8) / 10));
          if (band <= 0.01) return null;
          const cx = 540 + 344 * sc * (1 - 0.3 * memoIn);
          return <rect data-band="ok" x={cx - 70} y={430} width={140} height={1500 * band} fill={C.amber} opacity={0.42} />;
        })()}
        {/* the memo slides out from under the binder edge; its boxes stamp on the words */}
        {memoIn > 0.01 && (
          <g transform={`translate(${lerp(1300, 800, memoIn) + 70 * easeIO(f, b(17) - 8, 22)} ${928 - tear * 40 + 30 * jolt - 52 * easeIO(f, b(17) - 8, 22)}) scale(${1 + 0.22 * easeIO(f, b(17) - 8, 22)})`}>
            <HeldProp f={f} px={0} py={200} w={340} h={400} kind="rest" sheen={0} seed={9}>
              <Memo x={0} y={0} s={0.9} rot={-3} boxes={tear > 0 ? undefined : boxes} torn={tear > 0 ? 1 : 0} />
            </HeldProp>
          </g>
        )}
        {/* beat 17: an oxblood pencil loop draws on around the empty lines of the memo, left to right, and stays */}
        {memoIn > 0.5 && tear < 0.05 && (() => {
          const d = clamp01((f - (b(17) + 3)) / 18);
          if (d <= 0.01) return null;
          const len = 1400;
          return <path d="M 600 1010 C 640 940, 1010 930, 1040 1000 C 1066 1070, 700 1100, 620 1060 C 580 1040, 590 1000, 640 985" fill="none" stroke={C.oxblood} strokeWidth={9} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - d)} opacity={0.9} />;
        })()}
        {tear > 0 && tear < 0.97 && ['WHERE', 'HOW MANY', 'WHEN'].map((lab, i) => (
          <LooseBox key={i} label={lab} x={650 - 94 + i * 94 + tear * (i - 1) * 80 - tear * 60} y={1040 - tear * 800 - i * 30 * tear} rot={(i - 1) * 24 * tear + 8 * Math.sin(f / 6 + i)} s={0.9 + 0.5 * tear} />
        ))}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: rules first (the button)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t19 = b(19), t20 = b(20);
  const tMoney = Math.round((37.64 - 37.46) * 30);
  const desc = easeIO(f, t19 - 8, 24);
  const lid = 1 - easeIO(f, t19 + 18, 16);
  const boxes = easeIO(f, t19 - 6, 22);
  const tab = lerp(0.9, 0.08, easeIO(f, t20, 16));
  const light = clamp01((f - (t20 + 4)) / 4);
  const circle = f > tMoney ? 1 + 0.4 * Math.sin(Math.PI * clamp01((f - tMoney) / 14)) : 1;
  const podX = 540, podY = 1180;
  const petY = lerp(380, podY - 160, desc);
  const cam = (fr: number): Cam => ({z: 1.06 - 0.04 * clamp01(fr / Math.max(1, dur)), fx: 540, fy: 1000});
  return (
    <Frame p={p} cam={cam} bg={C.plum} grade={{warmth: 0.08, vignette: 0.2, bloom: 0.05}} overlay={<>
      <Plate x={540} text="UP TO $50,000 · ASKED FOR" y={1250} size={32} tone="dark" p={ease(f, t19, 6)} />
      {f > t20 && <Plate x={540} text="THE DASHBOARD · A PROMISE" y={560} size={34} p={ease(f, t20, 6)} />}
    </>}>
      <SVG>
        <Rooftop f={f} dark={0.6} />
        <Flurries f={f} n={110} seed={5} />
        {/* the rooftop work light: clicks on at the end */}
        <g transform="translate(960 900)">
          <rect x={-10} y={-120} width={20} height={120} fill="#3A3640" stroke={INK} strokeWidth={4} />
          <path d="M -40 -150 H 40 L 30 -120 H -30 Z" fill="#4A4650" stroke={INK} strokeWidth={4} />
          <defs><linearGradient id="cone5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.amber} stopOpacity={0.3} /><stop offset="1" stopColor={C.amber} stopOpacity={0} /></linearGradient></defs>
          <path d="M -30 -122 L -380 330 L 120 330 L 30 -122 Z" fill="url(#cone5)" opacity={light} />
          <circle cx={0} cy={-128} r={10} fill={light > 0 ? '#FFE3A0' : '#5A5560'} />
        </g>
        {/* Petrel descends on the mint link into the pod, which stands on its ledger */}
        <Tether f={f} k={1 - clamp01((f - t19 - 30) / 10)} pts={[[620, -80], [600, 260], [podX, petY - 40]]} />
        {desc < 0.99 && (
          <IdleFigure f={f} x={podX} footY={petY + 120} h={240} seed={11} cues={[t19]}>
            <Petrel frame={f} x={podX} y={petY} scale={0.78} emotion="purposeful" eyeDilate={0.7} heading={8 * Math.sin(f / 6)} />
          </IdleFigure>
        )}
        <HeldTravel f={f} x={podX - 220} y={podY - 230} w={440} h={230} mode="sweep" seed={12}>
          <Pod f={f} x={podX} y={podY - 96} lid={lid} ring={1} />
        </HeldTravel>
        <Ledger x={podX} y={podY} w={660} h={96} tab={tab} riffle={f / 5} />
        {/* the torn memo clipped to the ledger's spine, its $50,000 line circled */}
        <g transform={`translate(${podX - 340} ${podY + 150}) rotate(-4) scale(0.72)`}>
          <Memo x={0} y={0} torn={1} circle={circle} />
          <rect x={-40} y={-214} width={80} height={36} rx={6} fill="#8E949A" stroke={INK} strokeWidth={4} />
        </g>
        {/* the three blank boxes settle on the ledger, not on the pod */}
        {['WHERE', 'HOW MANY', 'WHEN'].map((lab, i) => (
          <LooseBox key={i} label={lab} x={240 + i * 54 + (1 - boxes) * (i - 1) * 200} y={lerp(200, podY - 130 - i * 64, boxes) + 4 * Math.sin(f / 9 + i)} rot={(i - 1) * 9 + 30 * (1 - boxes)} s={0.95 + 0.4 * (1 - boxes)} />
        ))}
        <PageEdge op={0.45} />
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

export const ep1207Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1207Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1207: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 12.16, 23.32, 27.48, 37.46, 42.66].map((x) => Math.round(x * 30));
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
              backdrop={<Sequence from={-slots[slots.length - 1].dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={slots[slots.length - 1].from} dur={slots[slots.length - 1].dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};

