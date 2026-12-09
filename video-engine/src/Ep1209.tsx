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
import {HeldTravel, HeldProp} from './lib/heldidle';
import {IDS} from './Ep1209Ids';
import {LegalPad, PAD} from './lib/legalpad';
import {Raven} from './lib/fauna';
import {RaisedGavel} from './lib/auction';
import {HandSil} from './lib/stack';
import {TearCalendar} from './lib/canary';
import {WallClock} from './lib/fiber';
import {plateSeq} from './lib/plateseq';

// The Pen, 2026-12-09. art_direction.json revision 2 (Gate 0D round 2): LEGGY, a canary legal pad with a face, is the
// unwritten page the night a new coalition holds its kickoff town hall. The coalition is the BANNER that hosts the room,
// never the pad. A raven keeps the only pen. Warm canary and walnut inside the spotlight pool, deep spruce and bottle-green
// velvet everywhere else. The middle travels to an Anchorage street (JobRoute's exposure estimate as lit windows, never
// loss) and the empty capitol chamber in Juneau (lawmakers vote on text), then back to the room as its lights come up.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#15141A', cream: '#FFF1C9', paper: '#22363C', hi: '#F6D84A', red: '#B0283A',
  walnut: '#6B4528', honey: '#A8743F', velvet: '#1E4A48', velvetD: '#123230', fringe: '#D9A441', house: '#22363C', houseD: '#121A1D',
  pen: '#2D5BD8', step: '#FFC86B', jade: '#9EE3B5', sky: '#8CC7F0', coral: '#FF8A70', lilac: '#B9A3E3', persimmon: '#F07A1E',
  paint: '#17171B', blueHour: '#3B4F7A', night: '#1B2433', sodium: '#FFB347', snow: '#E6ECF4', chamber: '#D9D2C2', chamberD: '#A89F8C', dais: '#3A2A22',
  brass: '#C9A24A', glass: '#9FB4C8',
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



// ------------------------------------------------------------------ shared props

/** the royal-blue pen with an ivory glint along its barrel. Origin at the nib. */
const Pen: React.FC<{x: number; y: number; rot?: number; s?: number; glint?: number}> = ({x, y, rot = 0, s = 1, glint = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M 0 0 L 16 -26 L 30 -18 Z" fill="#D8D2C2" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <rect x={10} y={-210} width={28} height={190} rx={8} transform="rotate(30 24 -20)" fill={C.pen} stroke={INK} strokeWidth={5} />
    <rect x={14} y={-200} width={8} height={170} rx={4} transform="rotate(30 24 -20)" fill="#6E8FF0" opacity={0.8} />
    <rect x={8} y={-226} width={32} height={30} rx={8} transform="rotate(30 24 -20)" fill="#1C2E6E" stroke={INK} strokeWidth={5} />
    {glint > 0.01 && <rect x={16} y={-190} width={6} height={140} rx={3} transform="rotate(30 24 -20)" fill={C.cream} opacity={glint} />}
  </g>
);

/** a sticky note with a 3 px inked icon, landing with squash, a hard shadow and a curled corner. */
type Icon = 'stethoscope' | 'wheel' | 'tag' | 'house' | 'hat';
const NoteIcon: React.FC<{k: Icon}> = ({k}) => {
  const s = {stroke: INK, strokeWidth: 7, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  if (k === 'stethoscope') return (<g><path d="M -34 -40 L -34 -6 Q -34 22 -6 22 Q 22 22 22 -6 L 22 -40" {...s} /><path d="M -6 22 L -6 40 Q -6 56 12 56 L 30 56" {...s} /><circle cx={40} cy={50} r={13} fill="#C8CED6" stroke={INK} strokeWidth={6} /><circle cx={-34} cy={-44} r={6} fill={INK} /><circle cx={22} cy={-44} r={6} fill={INK} /></g>);
  if (k === 'wheel') return (<g><circle r={46} {...s} /><circle r={12} fill={INK} /><path d="M -44 0 L -12 0 M 12 0 L 44 0 M 0 12 L 0 44" {...s} /></g>);
  if (k === 'tag') return (<g><path d="M -40 -30 L 20 -30 L 46 0 L 20 30 L -40 30 Z" fill="#E8C98E" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><circle cx={22} cy={0} r={7} fill="none" stroke={INK} strokeWidth={5} /><path d="M -26 -8 L 2 -8 M -26 10 L -6 10" {...s} strokeWidth={5} /></g>);
  if (k === 'house') return (<g><path d="M -40 10 L 0 -34 L 40 10" stroke="#C8323C" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M -30 8 L -30 44 L 30 44 L 30 8" stroke="#2D5BD8" strokeWidth={7} fill="none" strokeLinecap="round" /><path d="M -6 44 L -6 22 L 8 22 L 8 44" stroke="#2E8B57" strokeWidth={6} fill="none" /><circle cx={38} cy={-36} r={11} stroke="#E8A21E" strokeWidth={6} fill="none" /></g>);
  return (<g><path d="M -46 24 Q -46 -34 0 -34 Q 46 -34 46 24 Z" fill="#F6C443" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><rect x={-58} y={20} width={116} height={16} rx={6} fill="#F6C443" stroke={INK} strokeWidth={6} /><path d="M 0 -34 L 0 20" stroke={INK} strokeWidth={5} /></g>);
};
const Note: React.FC<{f: number; at: number; x: number; y: number; rot: number; col: string; icon: Icon; label: string; s?: number; lean?: number; fly?: number; fx?: number; fy?: number; bare?: boolean}> =
({f, at, x, y, rot, col, icon, label, s = 1, fly = 0, fx = 0, fy = 0, bare = false}) => {
  const k = clamp01((f - at + 10) / 10);
  if (k <= 0) return null;
  const land = f >= at;
  const drop = land ? 0 : 1 - k;
  const sq = land ? 1 - 0.18 * Math.exp(-(f - at) / 3) * Math.cos((f - at) / 1.6) : 1;
  const xx = lerp(x, fx, fly), yy = lerp(y, fy, fly);
  const sc = s * (1 + 0.6 * drop) * (1 - 0.35 * fly);
  const curl = 10 + 6 * Math.sin(f / 17 + x);
  const ls = label.split('|');
  const w = Math.max(...ls.map((l) => monoW(l, 14))) + 14;
  return (
    <g transform={`translate(${xx} ${yy}) rotate(${rot + 30 * drop}) scale(${sc * (2 - sq)} ${sc * sq})`} opacity={Math.min(1, k * 2)}>
      <rect x={-75 + 14 + 26 * drop} y={-75 + 18 + 30 * drop} width={150} height={150} rx={6} fill="#000" opacity={0.45 - 0.25 * drop} />
      <path d={`M -75 -75 L 75 -75 L 75 ${75 - curl} L ${75 - curl} 75 L -75 75 Z`} fill={col} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M 75 ${75 - curl} L ${75 - curl} 75 L ${75 - curl - 4} ${75 - curl - 4} Z`} fill="#000" opacity={0.25} stroke={INK} strokeWidth={3} />
      <rect x={-75} y={-75} width={150} height={20} fill="#fff" opacity={0.18} />
      <g transform="translate(0 -8) scale(0.95)"><NoteIcon k={icon} /></g>
      {!bare && <g data-overlap="ok" transform={`translate(0 ${ls.length > 1 ? 46 : 56})`}>
        <rect x={-w / 2} y={-12} width={w} height={8 + 17 * ls.length} rx={4} fill="#FFFDF4" stroke={INK} strokeWidth={2.5} />
        {ls.map((l, i) => <text key={i} x={0} y={5 + 17 * i} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>{l}</text>)}
      </g>}
    </g>
  );
};
const NOTES: {col: string; icon: Icon; label: string}[] = [
  {col: C.jade, icon: 'stethoscope', label: 'HEALTHCARE'},
  {col: C.sky, icon: 'wheel', label: 'DRIVERLESS|VEHICLES'},
  {col: C.coral, icon: 'tag', label: 'SURVEILLANCE|PRICING'},
  {col: C.lilac, icon: 'house', label: "CHILDREN'S|MENTAL HEALTH"},
  {col: C.persimmon, icon: 'hat', label: "WORKERS'|RIGHTS"},
];

/** the stage set: walnut floor in perspective, bottle-green velvet, gold fringe, the painted Chugach flat, footlights. */
const StageSet: React.FC<{f: number; pool?: number; banner?: number; bannerY?: number}> = ({f, pool = 1, banner = 0, bannerY = 300}) => {
  const folds = Array.from({length: 12}, (_, i) => i);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill={C.houseD} data-band="ok" />
      {/* the painted Chugach flat: stylized scenery with a visible frame edge, lit by a pale cyc wash */}
      <g>
        <rect x={150} y={420} width={780} height={560} fill="#5E7FA0" stroke={INK} strokeWidth={6} />
        <path d="M 150 860 L 260 700 L 330 760 L 430 600 L 520 700 L 600 640 L 700 560 L 800 690 L 860 650 L 930 720 L 930 980 L 150 980 Z" fill="#3B4F7A" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M 410 628 L 430 600 L 452 630 L 438 626 L 428 640 Z M 682 584 L 700 560 L 722 590 L 706 586 L 696 600 Z M 312 740 L 330 760 L 300 770 Z" fill="#E6ECF4" stroke={INK} strokeWidth={3} />
        <path d="M 150 900 Q 400 860 640 890 T 930 880 L 930 980 L 150 980 Z" fill="#2A3B5C" />
        {Array.from({length: 22}, (_, i) => (<path key={i} d={`M ${170 + i * 35} 975 l 14 -46 l 14 46 Z`} fill="#1E2D45" stroke={INK} strokeWidth={2} />))}
        <rect x={150} y={420} width={780} height={560} fill="url(#wash)" opacity={0.25} />
      </g>
      {/* the curtains, true bottle green with warm fold highlights where the spot spills */}
      {[-1, 1].map((side) => (
        <g key={side}>
          {folds.map((i) => {
            const x0 = side < 0 ? i * 16 : 1080 - (i + 1) * 16;
            const sway = 3 * Math.sin(f / 31 + i * 0.7 + side);
            return <path key={i} d={`M ${x0} 0 L ${x0 + 16} 0 L ${x0 + 16 + sway} 1180 L ${x0 + sway} 1180 Z`} fill={i % 2 ? '#1F4A30' : '#173A25'} stroke={INK} strokeWidth={2} />;
          })}
          <path d={side < 0 ? 'M 0 0 L 192 0 L 192 1180 L 0 1180 Z' : 'M 888 0 L 1080 0 L 1080 1180 L 888 1180 Z'} fill="none" stroke={INK} strokeWidth={6} />
          <rect x={side < 0 ? 150 : 888} y={0} width={42} height={1180} fill="#3E6B4A" opacity={0.45} />
        </g>
      ))}
      {/* the valance and gold fringe across the top */}
      <rect x={0} y={0} width={1080} height={150} fill="#1F4A30" stroke={INK} strokeWidth={6} />
      {Array.from({length: 54}, (_, i) => (<path key={i} d={`M ${i * 20} 150 l 10 ${26 + 6 * Math.sin(f / 9 + i)} l 10 ${-26 - 6 * Math.sin(f / 9 + i)}`} fill={C.fringe} stroke={INK} strokeWidth={2} />))}
      {/* the walnut stage in perspective */}
      <path d="M -40 1000 L 1120 1000 L 1080 1500 L 0 1500 Z" fill={C.walnut} stroke={INK} strokeWidth={6} />
      {Array.from({length: 18}, (_, i) => { const x = -40 + i * 68; return <line key={i} x1={540 + (x - 540) * 0.8} y1={1000} x2={x} y2={1500} stroke="#4E321C" strokeWidth={3} />; })}
      {[1080, 1170, 1270, 1390].map((y, i) => <line key={i} x1={0} y1={y} x2={1080} y2={y} stroke="#4E321C" strokeWidth={2} opacity={0.7} />)}
      <path d="M 380 1260 l 60 0 M 410 1230 l 0 60" stroke="#E6DCC6" strokeWidth={7} opacity={0.55} />
      {/* stage lip and footlights */}
      <rect x={0} y={1500} width={1080} height={70} fill="#3A2418" stroke={INK} strokeWidth={6} />
      {Array.from({length: 9}, (_, i) => (<g key={i}><ellipse cx={80 + i * 115} cy={1512} rx={30} ry={10} fill={C.step} opacity={0.85 + 0.1 * Math.sin(f / 7 + i)} /><ellipse cx={80 + i * 115} cy={1500} rx={90} ry={30} fill={C.step} opacity={0.12} /></g>))}
      <rect x={0} y={1570} width={1080} height={350} fill={C.houseD} />
      {[0, 1, 2].map((r) => (<g key={r}>{Array.from({length: 9}, (_, i) => <path key={i} d={`M ${i * 124 - 30 + (r % 2) * 62} ${1660 + r * 96} q 56 -60 112 0 l 0 90 l -112 0 Z`} fill={r ? "#141C1E" : "#1E2A2C"} stroke={INK} strokeWidth={4} />)}<rect x={0} y={1600 + r * 96} width={1080} height={6} fill={C.step} opacity={0.12 - r * 0.03} /></g>))}
      {/* the spotlight pool */}
      <ellipse cx={540} cy={1250} rx={340} ry={110} fill={C.cream} opacity={0.32 * pool} />
      <path d="M 300 0 L 120 1250 L 880 1250 L 520 0 Z" fill={C.cream} opacity={0.07 * pool} />
      {banner > 0.01 && (
        <g transform={`translate(540 ${bannerY}) rotate(${2 * Math.sin(f / 13)})`}>
          <line x1={-330} y1={-200} x2={-330} y2={-10} stroke={INK} strokeWidth={4} />
          <line x1={330} y1={-200} x2={330} y2={-10} stroke={INK} strokeWidth={4} />
          <g transform={`scale(1 ${banner})`}>
            <rect x={-360} y={-10} width={720} height={150} rx={8} fill="#1F4A30" stroke={INK} strokeWidth={6} />
            <rect x={-348} y={2} width={696} height={126} rx={6} fill="none" stroke={C.fringe} strokeWidth={4} />
            <text x={0} y={60} textAnchor="middle" fontFamily="Fraunces" fontWeight={900} fontSize={48} fill={C.cream}>GUARDRAILS FOR AI NOW</text>
            <text x={0} y={108} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} letterSpacing={3} fill={C.fringe}>GAIN · KICKOFF TOWN HALL</text>
          </g>
          <ellipse cx={0} cy={-16} rx={372} ry={16} fill="#1F4A30" stroke={INK} strokeWidth={5} />
        </g>
      )}
      <defs>
        <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9D4F0" /><stop offset="1" stopColor="#5E7FA0" stopOpacity={0} /></linearGradient>
      </defs>
    </g>
  );
};

// ------------------------------------------------------------------ S1: the pen (0 to 11.4 s)
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t1 = b(1), t2 = b(2), t19 = b(19), t3 = b(3), t4 = b(4);
  // the raven: dives in from upper left, snatches the pen at 0.5 s, circles up out of the pool, lands on the fly rope at t19
  const snatch = 15;
  const rx = f < snatch ? lerp(80, 600, Easing.in(Easing.quad)(clamp01(f / snatch))) : f < t19 ? 600 + 260 * Math.sin((f - snatch) / 22) : lerp(860, 960, easeIO(f, t19 - 10, 14));
  const ry = f < snatch ? lerp(300, 610, Easing.in(Easing.quad)(clamp01(f / snatch))) : f < t19 ? 460 - 110 * clamp01((f - snatch) / 30) + 40 * Math.cos((f - snatch) / 22) : lerp(340, 556, easeIO(f, t19 - 10, 14));
  const perched = f >= t19 + 4;
  const facing: 1 | -1 = f < snatch ? 1 : f < t19 ? (Math.cos((f - snatch) / 22) > 0 ? 1 : -1) : -1;
  const banner = easeIO(f, t3 - 4, 12);
  const rope = f > t19 - 2 && f < t19 + 30 ? 6 * Math.sin((f - t19) / 2) * Math.exp(-(f - t19) / 12) : 0;
  const torn = clamp01((f - t4 + 6) / 16);
  const hand = lerp(4, 6, easeIO(f, t4, 24));
  const lookX = f < snatch ? 0 : f < t2 - 6 ? clamp01((rx - 540) / 300) : f < t3 - 6 ? 0 : f < t4 - 4 ? -0.1 : 0.8;
  const lookY = f >= t2 - 6 && f < t2 + 30 ? 0.7 : f >= t3 - 6 && f < t4 - 4 ? -0.8 : 0;
  const peek = f >= t2 ? Math.sin(Math.PI * clamp01((f - t2) / 26)) : 0;
  const cam = (fr: number): Cam => ({z: 1.02 + 0.06 * easeIO(fr, 0, dur), fx: 540 + 6 * Math.sin(fr / 50), fy: 960 - 30 * easeIO(fr, 0, dur)});
  const T1 = [t1, t2, t19, t3, t4];
  return (
    <Frame p={p} cam={cam} bg={C.houseD} grade={{warmth: 0.05, vignette: 0.2}} overlay={<>
      <Plate x={540} text="5 TOPICS · NO BILL TEXT YET" y={560} size={48} tone="hot" p={f < t19 - 8 ? 1 - clamp01((f - t19 + 14) / 6) : 0} />
      <Plate x={540} y={1265} size={34} tone="dark" text="GUARDRAILS FOR AI NOW · GAIN" p={plateSeq(f, T1, 3)} />
      <Plate x={540} y={1265} size={34} tone="hot" text="KICKOFF TOWN HALL · DECEMBER 10TH" p={plateSeq(f, T1, 4)} />
    </>}>
      <SVG>
        <StageSet f={f} banner={banner} bannerY={232} />
        {/* the fly rope the raven lands on */}
        {f > t19 - 14 && <path d={`M 760 560 Q 920 ${570 + rope} 1080 560`} stroke="#8B7355" strokeWidth={8} fill="none" />}
        <g><rect x={540 - (monoW("WILDA MARSTON THEATRE · ANCHORAGE", 17) + 40) / 2} y={1514} width={monoW("WILDA MARSTON THEATRE · ANCHORAGE", 17) + 40} height={40} rx={6} fill={C.ink} stroke={C.fringe} strokeWidth={3} /><text x={540} y={1540} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={C.cream}>WILDA MARSTON THEATRE · ANCHORAGE</text></g>
        {/* the proscenium calendar and clock */}
        <g opacity={easeIO(f, t4 - 30, 20)}>
          <TearCalendar f={f} x={880} y={800} s={0.55} top={'NOV 30'} under={'DEC 10TH'} torn={torn} seed={3} />
          <WallClock x={200} y={800} s={0.42} f={f} hand={hand} />
        </g>
        <HeldTravel f={f} x={300} y={640} w={480} h={620} mode="shadow" seed={4}>
          <LegalPad f={f} x={540} y={1180} s={1.02} emotion={f < snatch ? 'calm' : f < t2 - 4 ? 'startled' : f < t3 - 4 ? 'worried' : 'eager'}
            look={lookX} lookY={lookY} peek={peek} flutter={f > snatch - 4 && f < snatch + 26 ? 1 : 0} cowlick={f > snatch && f < t3 ? 1 : 0.1}
            cues={[snatch, t2, t3, t4]} toward={[1, 0, -0.2, 1]}>
            <g opacity={1 - easeIO(f, t3, 20)}>{[-120, -60, 0, 60, 120].map((dx, i) => <rect key={i} x={dx - 26} y={-150 + (i % 2) * 18} width={52} height={52} rx={4} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="8 6" opacity={0.75} />)}</g>
          </LegalPad>
        </HeldTravel>
        {/* the pen: tucked under the binding until the snatch, then in the raven's beak */}
        {f < snatch ? <Pen x={640} y={652} rot={-28} s={0.8} /> : <Pen x={rx + 38 * facing} y={ry + 10} rot={facing > 0 ? 60 : -40} s={0.55} />}
        <Raven x={rx} y={ry} scale={1.55} f={f} facing={facing} mode={perched ? 'perch' : 'fly'} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: five notes, overhead on black stage paint (11.4 to 19.3 s)
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t = [b(5), b(6), b(7), b(8), b(9)];
  const sag = easeIO(f, t[4], 10);
  const pos = [[372, 912, -8], [544, 902, 7], [716, 914, -5], [458, 1100, 9], [630, 1104, -6]];
  const cam = (fr: number): Cam => ({z: 1.06 - 0.05 * easeIO(fr, 0, dur), fx: 540, fy: 960});
  return (
    <Frame p={p} cam={cam} bg={C.walnut} grade={{warmth: 0.05, vignette: 0.3}} overlay={<>
      <Plate x={540} y={1265} size={34} tone="plate" text="HEALTHCARE" p={plateSeq(f, t, 0)} />
      <Plate x={540} y={1265} size={34} tone="plate" text="DRIVERLESS VEHICLES" p={plateSeq(f, t, 1)} />
      <Plate x={540} y={1265} size={34} tone="plate" text="SURVEILLANCE PRICING" p={plateSeq(f, t, 2)} />
      <Plate x={540} y={1265} size={34} tone="plate" text="CHILDREN'S MENTAL HEALTH" p={plateSeq(f, t, 3)} />
      <Plate x={540} y={1265} size={34} tone="hot" text="WORKERS' RIGHTS" p={plateSeq(f, t, 4)} />
    </>}>
      <SVG>
        <rect x={0} y={0} width={1080} height={1920} fill={C.walnut} data-band="ok" />
        {Array.from({length: 24}, (_, i) => <rect key={i} x={0} y={i * 80} width={1080} height={78} fill={i % 2 ? "#6B4528" : "#734B2C"} stroke="#4E321C" strokeWidth={3} data-band="ok" />)}
        <ellipse cx={540} cy={920} rx={520} ry={600} fill={C.cream} opacity={0.22} />
        <ellipse cx={540} cy={920} rx={360} ry={430} fill={C.cream} opacity={0.12} />
        {/* walnut board edges at the margins, gaffer tape, scuffs */}
        <path d="M 170 420 l 70 0 M 205 385 l 0 70 M 860 1480 l 70 0 M 895 1445 l 0 70" stroke="#E6DCC6" strokeWidth={9} opacity={0.6} />
        {Array.from({length: 9}, (_, i) => <ellipse key={i} cx={80 + i * 115} cy={1880} rx={70} ry={26} fill={C.step} opacity={0.35} />)}
        {/* the raking key from upper left: a long hard shadow under the pad */}
        <rect x={330} y={600} width={460} height={640} rx={16} fill="#000" opacity={0.55} transform="translate(30 36)" />
        <HeldTravel f={f} x={300} y={540} w={480} h={700} mode="sweep" seed={8}>
          <LegalPad f={f} x={540} y={1240} s={1.25} lying shadow={false} emotion={f < t[4] ? 'curious' : 'strained'} sag={sag}
            look={f < t[0] ? 0 : [-0.6, 0.6, -0.6, 0.6, 0][Math.max(0, t.filter((x) => f >= x - 4).length - 1)]} lookY={0.2}
            cues={t} toward={[-1, 1, -1, 1, 0]}>
            <g transform="translate(0 0) scale(0.8)" />
          </LegalPad>
        </HeldTravel>
        {NOTES.map((n, i) => (
          <Note key={i} f={f} at={t[i]} x={pos[i][0]} y={pos[i][1] + 20 * sag} rot={pos[i][2]} col={n.col} icon={n.icon} label={n.label} s={0.98} />
        ))}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: an Anchorage street at blue hour, two facades of 100 windows (19.3 to 28.0 s)
const ALASKA_LIT = [12, 37, 58, 64, 81];          // 5 full windows, plus a half window at 46
const US_LIT = [7, 23, 35, 52, 69, 88];           // 6 full windows, plus nine tenths of window 74
const Facade: React.FC<{f: number; x: number; y: number; w: number; h: number; fill: string; sign: string; lit: number[]; part?: number; partK: number; at: number; partAt: number}> =
({f, x, y, w, h, fill, sign, lit, part, partK, at, partAt}) => {
  const cw = (w - 40) / 10, ch = (h - 120) / 10;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={6} />
      {Array.from({length: 12}, (_, i) => <line key={i} x1={x} y1={y + 18 + i * (h / 12)} x2={x + w} y2={y + 18 + i * (h / 12)} stroke={INK} strokeWidth={1.5} opacity={0.25} />)}
      <rect x={x + w / 2 - 110} y={y + 16} width={220} height={52} rx={4} fill={INK} stroke={C.cream} strokeWidth={3} />
      <text x={x + w / 2} y={y + 52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.cream}>{sign}</text>
      {Array.from({length: 100}, (_, i) => {
        const cx = x + 20 + (i % 10) * cw, cy = y + 96 + Math.floor(i / 10) * ch;
        const k = lit.indexOf(i);
        const on = k >= 0 ? clamp01((f - at - k * 5) / 4) : 0;
        const pk = i === part ? clamp01((f - partAt) / 6) * partK : 0;
        return (
          <g key={i}>
            <rect x={cx + 4} y={cy + 4} width={cw - 8} height={ch - 8} fill="#2B3442" stroke={INK} strokeWidth={2} />
            {on > 0 && <rect x={cx + 4} y={cy + 4} width={cw - 8} height={(ch - 8) * on} fill={C.cream} />}
            {pk > 0 && <rect x={cx + 4} y={cy + 4 + (ch - 8) * (1 - pk)} width={cw - 8} height={(ch - 8) * pk} fill={C.cream} />}
            {on > 0 && on < 1 && <rect x={cx + 4} y={cy + 4 + (ch - 8) * on} width={cw - 8} height={5} fill="#C9C1A8" stroke={INK} strokeWidth={1.5} />}
          </g>
        );
      })}
    </g>
  );
};
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t18 = b(18), t10 = b(10), t20 = b(20), t11 = b(11);
  const gust = clamp01((f - t20 + 4) / 30) * (1 - clamp01((f - t20 - 40) / 30));
  const flip = easeIO(f, t20 - 4, 9);
  const drop = easeIO(f, t18 - 4, 9);
  const cam = (fr: number): Cam => ({z: 1.04, fx: 520 + 60 * easeIO(fr, 0, dur), fy: 960});
  const T3 = [t18, t10, t11];
  return (
    <Frame p={p} cam={cam} bg="#16243A" grade={{warmth: -0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} y={1265} size={34} tone="plate" text="JOBROUTE ESTIMATE" p={plateSeq(f, T3, 0)} />
      <Plate x={540} y={1265} size={34} tone="hot" text="ALASKA 5.5% · HIGHLY AI EXPOSED" p={plateSeq(f, T3, 1)} />
      <Plate x={540} y={1265} size={34} tone="dark" text="ALASKA 5.5% · US 6.9%" p={plateSeq(f, T3, 2)} />
    </>}>
      <SVG>
        <defs><linearGradient id="bh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16243A" /><stop offset="0.6" stopColor="#24406A" /><stop offset="1" stopColor="#3B4F7A" /></linearGradient></defs>
        <rect x={-100} y={0} width={1280} height={900} fill="url(#bh)" />
        <path d="M -100 640 L 60 520 L 160 580 L 300 450 L 420 560 L 540 480 L 680 400 L 800 520 L 940 470 L 1180 600 L 1180 900 L -100 900 Z" fill="#1A2433" stroke={INK} strokeWidth={4} />
        <path d="M 280 470 L 300 450 L 322 474 Z M 660 420 L 680 400 L 704 428 Z M 920 488 L 940 470 L 962 492 Z" fill="#C9D6E3" />
        <HeldTravel f={f} x={40} y={500} w={1020} h={720} mode="shadow" seed={21}>
        <Facade f={f} x={40} y={500} w={470} h={720} fill="#4A5563" sign="ALASKA" lit={ALASKA_LIT} part={46} partK={0.5} at={t10} partAt={t10 + 26} />
        <Facade f={f} x={590} y={500} w={470} h={720} fill="#A9A69E" sign="US" lit={US_LIT} part={74} partK={0.9} at={t11} partAt={t11 + 30} />
        </HeldTravel>
        {/* the worker silhouette who keeps working in a lit window */}
        <g opacity={clamp01((f - t10 - 10) / 8)}>
          <circle cx={40 + 20 + 2 * 43 + 21} cy={500 + 96 + 1 * 60 + 24} r={9} fill="#3A3A44" />
          <rect x={40 + 20 + 2 * 43 + 9} y={500 + 96 + 1 * 60 + 32} width={24} height={20} rx={4} fill="#3A3A44" transform={`rotate(${4 * Math.sin(f / 9)} ${40 + 20 + 2 * 45 + 22} ${560 + 96 + 76 + 50})`} />
        </g>
        {/* snowy sidewalk and street */}
        <rect x={-100} y={1230} width={1280} height={690} fill="#C9D3DE" stroke={INK} strokeWidth={5} data-band="ok" />
        <rect x={-100} y={1560} width={1280} height={360} fill="#5A6578" data-band="ok" />
        {[[-20, 1600, "#7A4A3A"], [330, 1620, "#3E5A73"], [700, 1600, "#5E7A5A"]].map(([x, y, col], i) => (<g key={i}><rect x={Number(x)} y={Number(y)} width={300} height={110} rx={30} fill={String(col)} stroke={INK} strokeWidth={5} /><rect x={Number(x) + 40} y={Number(y) - 50} width={200} height={70} rx={20} fill={String(col)} stroke={INK} strokeWidth={5} /><rect x={Number(x) + 30} y={Number(y) - 60} width={220} height={24} rx={12} fill={C.snow} stroke={INK} strokeWidth={3} /><circle cx={Number(x) + 70} cy={Number(y) + 110} r={30} fill="#14181D" stroke={INK} strokeWidth={4} /><circle cx={Number(x) + 230} cy={Number(y) + 110} r={30} fill="#14181D" stroke={INK} strokeWidth={4} /><rect x={Number(x)} y={Number(y) + 60} width={300} height={50} rx={20} fill="#000" opacity={0.25} /><rect x={Number(x) + 10} y={Number(y) + 8} width={280} height={10} rx={5} fill="#fff" opacity={0.18} /><rect x={Number(x) + 60} y={Number(y) - 40} width={70} height={44} rx={6} fill="#9FB4C8" /><rect x={Number(x) + 150} y={Number(y) - 40} width={70} height={44} rx={6} fill="#9FB4C8" /></g>))}

        <ellipse cx={540} cy={1250} rx={180} ry={30} fill="#E6EEF5" opacity={0.5} />
        {/* the lamppost with the JobRoute tag and the raven against the sky band */}
        <rect x={528} y={330} width={24} height={920} fill="#3E4652" stroke={INK} strokeWidth={5} />
        <path d="M 540 340 Q 540 290 600 290 L 640 290" stroke="#3E4652" strokeWidth={18} fill="none" />
        <rect x={610} y={290} width={70} height={26} rx={6} fill="#E6EEF5" stroke={INK} strokeWidth={4} />
        <ellipse cx={645} cy={322} rx={60} ry={14} fill="#E6EEF5" opacity={0.35} />
        <g transform={`translate(0 ${-140 * (1 - drop)}) rotate(${gust * 26 * Math.sin(f / 3) + 25 * (1 - drop)} 400 330)`} opacity={drop}>
          <HeldProp f={f} px={400} py={330} w={230} h={130} seed={23} kind="hang" sheen={0}>
            <path d="M 528 330 L 400 330 L 400 352" stroke={INK} strokeWidth={4} fill="none" />
            {(() => { const sx = Math.cos(flip * Math.PI); const back = sx < 0; return (
              <g transform={`translate(400 352) scale(${Math.max(0.04, Math.abs(sx))} 1)`}>
                <path d="M -96 0 L 96 0 L 116 22 L 116 104 L -116 104 L -116 22 Z" fill={back ? '#D7B07E' : '#C49A6C'} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                <circle cx={0} cy={12} r={6} fill={C.houseD} stroke={INK} strokeWidth={3} />
                <text x={0} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>{back ? 'EXPOSURE,' : 'JOBROUTE'}</text>
                <text x={0} y={88} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{back ? 'NOT LOSS' : 'ESTIMATE'}</text>
              </g>); })()}
          </HeldProp>
        </g>
        <Raven x={645} y={288 - 4 * gust} scale={1.0 + 0.06 * gust * Math.sin(f / 1.5)} f={f} facing={-1} mode="perch" />
        {gust > 0.02 && Array.from({length: 26}, (_, i) => { const y = 380 + h01(i, 9) * 1100; const x0 = -200 + ((f - t20) * 60 + h01(i, 8) * 900) % 1500; return <path key={i} d={`M ${x0} ${y} l ${120 + 80 * h01(i, 3)} ${18 + 10 * h01(i, 4)}`} stroke="#F2F6FA" strokeWidth={3 + 3 * h01(i, 5)} strokeLinecap="round" opacity={0.7 * gust} />; })}
        {/* falling snow, swept sideways by the gust */}
        {Array.from({length: 70}, (_, i) => {
          const sp = 1.4 + h01(i, 3) * 1.4;
          const x = ((h01(i, 1) * 1300 + f * (0.6 + 9 * gust) * sp) % 1300) - 110;
          const y = (h01(i, 2) * 1500 + f * sp * 2.2) % 1500 + 300;
          return <circle key={i} cx={x} cy={y} r={2 + 3 * h01(i, 4)} fill="#F2F6FA" opacity={0.85} />;
        })}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the empty capitol chamber in Juneau (28.0 to 40.0 s)
const DESKS = [[170, 1330], [355, 1380], [540, 1400], [725, 1380], [910, 1330]];
const NPOS = [[384, 1070], [462, 1062], [540, 1070], [618, 1062], [696, 1070]];
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b, dur} = p;
  const t12 = b(12), t13 = b(13), t14 = b(14), t15 = b(15);
  const heading = clamp01((f - t12) / 18);
  const ravenK = easeIO(f, t13 - 18, 18);
  const pull = easeIO(f, t15 + 8, 30);
  const flyK = easeIO(f, t15 - 4, 30);
  const lamps = (i: number) => clamp01((f - t15 - 18 - i * 6) / 5);
  const tremble = f >= t14 ? 1.6 + 1.4 * Math.exp(-(f - t14) / 20) : 0.6;
  const cam = (fr: number): Cam => { const g = easeIO(fr, t14 - 4, 10) * (1 - easeIO(fr, t15 - 8, 18)); return {z: 1.0 + 0.1 * easeIO(fr, 0, t14) + 0.42 * g, fx: lerp(540, 720, g), fy: lerp(1000 - 120 * easeIO(fr, 0, t14), 430, g)}; };
  const T4 = [t12, t13, t14, t15];
  const padX = 540, padY = 1200;
  return (
    <Frame p={p} cam={cam} bg={C.chamber} grade={{warmth: 0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} y={1265} size={34} tone="dark" text="THE COALITION'S STATED GOAL" p={plateSeq(f, T4, 0)} />
      <Plate x={540} y={1265} size={34} tone="plate" text="LEGISLATIVE GUARDRAILS ON AI" p={plateSeq(f, T4, 1)} />
      <Plate x={540} y={1265} size={34} tone="hot" rot={-1.5} text="LAWMAKERS VOTE ON TEXT, NOT TOPICS" p={plateSeq(f, T4, 2)} />
      <Plate x={540} y={1265} size={34} tone="hot" rot={1.5} text="5 COULD SPREAD THIN" p={plateSeq(f, T4, 3)} />
    </>}>
      <SVG>
        <rect x={0} y={0} width={1080} height={1920} fill="#E6DCC6" data-band="ok" />
        <defs><linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#CFC3A8" /><stop offset="1" stopColor="#E6DCC6" stopOpacity={0} /></linearGradient></defs>
        <rect x={0} y={0} width={1080} height={820} fill="url(#wallg)" />
        {Array.from({length: 6}, (_, i) => <rect key={i} x={40 + i * 180} y={180} width={60} height={600} fill="#D1C6AE" stroke={INK} strokeWidth={3} />)}
        <rect x={0} y={780} width={1080} height={30} fill={C.chamberD} stroke={INK} strokeWidth={4} />
        {/* the dais */}
        <rect x={260} y={620} width={560} height={260} fill="#C8B896" stroke={INK} strokeWidth={6} />
        <rect x={260} y={700} width={560} height={180} fill={INK} />
        <rect x={420} y={520} width={240} height={110} rx={10} fill="#8A6A4A" stroke={INK} strokeWidth={5} />
        <rect x={250} y={610} width={580} height={20} fill="#B4A47E" stroke={INK} strokeWidth={4} />
        <g transform={`translate(0 ${f >= t14 - 6 && f < t15 ? -18 * Math.sin(Math.PI * clamp01((f - t14 + 6) / 16)) + 5 * Math.sin((f - t14) / 1.6) * Math.exp(-Math.max(0, f - t14) / 30) : 0})`}><RaisedGavel f={f} x={720} benchY={612} s={1.1} air={150} tremble={tremble * 2.4} glint={0.6} /></g>
        <rect x={440} y={448} width={200} height={44} rx={4} fill="#2A2224" stroke={C.brass} strokeWidth={3} />
        <text x={540} y={478} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} letterSpacing={3} fill={C.brass}>JUNEAU</text>
        {/* carpet and rows of desks in perspective */}
        <path d="M 0 880 L 1080 880 L 1080 1920 L 0 1920 Z" fill="#34455A" />
        {[0, 1, 2].map((r) => (
          <g key={r}>
            {Array.from({length: 6}, (_, i) => {
              const y = 930 + r * 110, x = 70 + i * 170 + r * 10;
              return <g key={i}><ellipse cx={x + 65} cy={y + 94} rx={74} ry={10} fill="#000" opacity={0.28} /><rect x={x} y={y} width={130} height={60} rx={4} fill="#C8B896" stroke={INK} strokeWidth={4} /><path d={`M ${x + 8} ${y + 18} l 114 0 M ${x + 8} ${y + 34} l 90 0`} stroke="#A8966E" strokeWidth={2} opacity={0.7} /><rect x={x} y={y + 60} width={130} height={30} fill="#9E8E6C" stroke={INK} strokeWidth={4} /><circle cx={x + 104} cy={y + 14} r={9} fill={C.brass} stroke={INK} strokeWidth={3} /></g>;
            })}
          </g>
        ))}
        {/* the five near desks the notes fly to, each with a lamp that lights */}
        {DESKS.map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y + 116} rx={90} ry={12} fill="#000" opacity={0.3} />
            <rect x={x - 80} y={y} width={160} height={70} rx={5} fill="#C8B896" stroke={INK} strokeWidth={5} />
            <path d={`M ${x - 70} ${y + 20} l 140 0 M ${x - 70} ${y + 40} l 110 0`} stroke="#A8966E" strokeWidth={2} opacity={0.7} />
            <rect x={x - 80} y={y + 70} width={160} height={40} fill="#9E8E6C" stroke={INK} strokeWidth={5} />
            <path d={`M ${x + 50} ${y} l 0 -50 l -22 -10`} stroke={C.brass} strokeWidth={6} fill="none" />
            <ellipse cx={x + 24} cy={y - 62} rx={22} ry={12} fill={lamps(i) > 0.5 ? '#FFE3A8' : C.brass} stroke={INK} strokeWidth={3} />
            {lamps(i) > 0 && <ellipse cx={x + 10} cy={y + 8} rx={70} ry={18} fill={C.cream} opacity={0.4 * lamps(i)} />}
          </g>
        ))}
        {/* the clerk's desk with its practical lamp keying LEGGY */}
        <rect x={360} y={1180} width={360} height={60} rx={6} fill="#C8B896" stroke={INK} strokeWidth={6} />
        <rect x={384} y={1176} width={312} height={44} rx={4} fill="#1F4A30" stroke={INK} strokeWidth={4} />
        <ellipse cx={540} cy={1188} rx={170} ry={14} fill="#000" opacity={0.45} />
        <rect x={360} y={1240} width={360} height={120} fill="#9E8E6C" stroke={INK} strokeWidth={6} data-band="ok" />
        <ellipse cx={540} cy={1060} rx={260} ry={200} fill="#FFE3A8" opacity={0.18} />
        {/* the strings from LEGGY to the flying notes */}
        {NOTES.map((n, i) => {
          const sx = padX + (i - 2) * 50, sy = padY - 180;
          const ex = lerp(NPOS[i][0], DESKS[i][0], flyK), ey = lerp(NPOS[i][1], DESKS[i][1] - 20, flyK);
          const slack = 60 * (1 - pull);
          return flyK > 0.02 ? <path key={i} d={`M ${sx} ${sy} Q ${(sx + ex) / 2} ${(sy + ey) / 2 + slack} ${ex} ${ey}`} stroke={INK} strokeWidth={4} fill="none" /> : null;
        })}
        <HeldTravel f={f} x={340} y={560} w={400} h={660} mode="sweep" seed={12}>
          <LegalPad f={f} x={padX} y={padY - 20} s={0.95} emotion={f < t14 ? 'hopeful' : f < t15 ? 'worried' : 'strained'} thin={pull} look={f > t13 ? 0.5 : 0} lookY={f > t13 && f < t15 ? -0.6 : 0}
            cues={[t12, t13, t14, t15]} toward={[0, 0.6, 0.6, 0]} />
        </HeldTravel>
        {heading > 0 && (
          <g opacity={heading * (1 - easeIO(f, t14 - 6, 8) * (1 - easeIO(f, t15 - 8, 18)))} transform={`translate(${padX} ${padY - 20}) scale(0.95)`}>
            <rect x={-170} y={-330} width={340} height={78} rx={4} fill="#FFFDF4" opacity={0.85} />
            <rect x={-162} y={-322} width={52} height={62} rx={4} fill="#1F4A30" stroke={INK} strokeWidth={3} />
            <text x={-136} y={-284} textAnchor="middle" fontFamily="Fraunces" fontWeight={900} fontSize={18} fill={C.cream}>GAIN</text>
            <text x={-98} y={-300} fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>{'GOAL · LEGISLATIVE'.slice(0, Math.ceil(18 * heading))}</text>
            <text x={-98} y={-272} fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>{'GUARDRAILS ON AI'.slice(0, Math.max(0, Math.ceil(16 * (heading * 2 - 1))))}</text>
          </g>
        )}
        {NOTES.map((n, i) => (
          <Note key={i} f={f} at={0} x={NPOS[i][0]} y={NPOS[i][1]} rot={(i - 2) * 5} col={n.col} icon={n.icon} label={n.label} s={0.5} bare
            fly={flyK} fx={DESKS[i][0]} fy={DESKS[i][1] - 20} />
        ))}
        <Raven x={lerp(1150, 300, ravenK)} y={lerp(300, 600, ravenK)} scale={1.0} f={f} facing={-1} mode={ravenK > 0.95 ? 'perch' : 'fly'} />
        {ravenK > 0.95 && <Pen x={262} y={612} rot={-50} s={0.5} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the room (40.0 s to the end)
const HANDS: [number, number, number][] = [[170, 1150, 8], [330, 1010, 4], [880, 1120, 12], [700, 900, 0], [520, 1210, 10], [960, 980, 6]];
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t16 = b(16), t17 = b(17);
  const up = easeIO(f, t16 - 4, 34);                    // the crane up and back
  const sc = lerp(1, 0.5, up), cy = lerp(960, 560, up);
  const lightsUp = clamp01((f - t16) / 30) * 0.5;
  const glide = easeIO(f, t16 + 6, Math.max(8, t17 - t16 - 10));
  const rx = lerp(1040, 728, glide), ry = lerp(260, 640, glide);
  const caught = f >= t17 + 8;
  const away = clamp01((f - t17) / 26);
  const cam = (fr: number): Cam => { const pk = easeIO(fr, b(17) - 2, 18); return {z: 1.0 + 0.03 * clamp01(fr / 200) + 0.4 * pk, fx: lerp(540, 680, pk), fy: lerp(960, 760, pk)}; };
  const T5 = [t16, t17];
  return (
    <Frame p={p} cam={cam} bg={C.houseD} grade={{warmth: 0.05, vignette: 0.22}} overlay={<>
      <Plate x={540} y={1265} size={34} tone="plate" text="PUBLIC Q&A · ORGANIZERS SAY" p={plateSeq(f, T5, 0)} />
      <Plate x={540} y={1265} size={32} tone="hot" text="DECEMBER 10TH · BEFORE ANY BILL TEXT" p={plateSeq(f, T5, 1)} />
    </>}>
      <SVG>
        <rect x={0} y={0} width={1080} height={1920} fill={C.houseD} data-band="ok" />
        {/* the stage, receding as the view cranes back over the house */}
        <g transform={`translate(540 ${cy}) scale(${sc}) translate(-540 -960)`}>
          <StageSet f={f} banner={1} bannerY={232} pool={1} />
          <LegalPad f={f} x={540} y={1240} s={1.02} emotion={caught ? 'hopeful' : 'eager'} look={caught ? 0.7 : 0.2} lookY={caught ? 0.7 : 0.4} cues={[t16, t17]} toward={[0, 1]} />
        </g>
        {[150, 930].map((x, i) => <g key={i} opacity={0.6 + lightsUp}><ellipse cx={x} cy={620} rx={120} ry={160} fill={C.step} opacity={0.14} /><path d={`M ${x - 26} 640 l 52 0 l -10 -60 l -32 0 Z`} fill="#C9A24A" stroke={INK} strokeWidth={4} /><ellipse cx={x} cy={578} rx={20} ry={8} fill={C.step} /></g>)}
        {/* the house: rows of seat backs between the stage lip and the caption band, lights coming up to half */}
        <rect x={0} y={lerp(1560, 840, up)} width={1080} height={1100} fill="#1A2427" data-band="ok" />
        {[0, 1, 2, 3, 4].map((r) => {
          const y = lerp(1600, 880, up) + r * 120;
          return (
            <g key={r}>
              {Array.from({length: 10}, (_, i) => <path key={i} d={`M ${i * 116 - 40 + (r % 2) * 58} ${y + 60} q 52 -62 104 0 l 0 70 l -104 0 Z`} fill={r < 2 ? '#22302F' : '#162022'} stroke={INK} strokeWidth={4} />)}
              <rect x={524} y={y + 30} width={32} height={10} rx={4} fill={C.step} opacity={0.8} />
            </g>
          );
        })}
        <rect x={0} y={0} width={1080} height={1920} fill="#5A6A6E" opacity={lightsUp * 0.45} data-band="ok" />
        {/* the hands rising in silhouette; the front-row catcher in a narrow ivory spill */}
        <HeldTravel f={f} x={80} y={700} w={920} h={640} mode="shadow" seed={31}>
        {HANDS.map(([x, y, d], i) => {
          const k = easeIO(f, t16 + 22 + d * 0.6, 14);
          const isCatcher = i === 3;
          const yy = lerp(y + 260, y, k);
          return (
            <g key={i} opacity={k > 0.01 ? 1 : 0}>
              {isCatcher && <ellipse cx={x} cy={yy - 70} rx={90} ry={130} fill={C.cream} opacity={0.18 * k} />}
              {isCatcher && <HandSil x={x} y={yy + 2} s={0.875} curl={caught ? 0.75 : 0} fill="#F3D9A0" />}
              <HandSil x={x} y={yy} s={isCatcher ? 0.85 : 0.65} curl={isCatcher && caught ? 0.75 : 0} fill={isCatcher ? '#3A4A54' : '#101618'} />
            </g>
          );
        })}
        </HeldTravel>
        {/* the pen in the raven's beak, then caught and held up, nib toward the stage, never touching the page */}
        {(() => { const dk = easeIO(f, t17 - 4, 12); const bx = rx - 26, by = ry + 26; return <Pen x={lerp(bx, 700, dk)} y={lerp(by, 760, dk) - 40 * Math.sin(Math.PI * dk)} rot={lerp(-30, -10, dk) + 200 * dk * (1 - dk)} s={lerp(0.55, 0.62, dk)} glint={dk > 0.99 ? 0.55 + 0.35 * Math.sin(f / 5) : glide} />; })()}
        {f < t17 + 26 && <Raven x={caught ? lerp(rx, 1180, away) : rx} y={caught ? lerp(ry, 380, away) : ry} scale={1.05} f={f} facing={caught ? 1 : -1} mode="fly" />}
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

export const ep1209Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1209Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1209: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 11.42, 19.26, 28.0, 40.04, 46.52].map((x) => Math.round(x * 30));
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

