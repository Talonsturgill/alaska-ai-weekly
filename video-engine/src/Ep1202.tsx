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
import {Suit} from './lib/people';
import {Hand, HandPencil} from './lib/hand';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {Tabby, RenewalParcel, TB} from './lib/tabby';
import {IDS} from './Ep1202Ids';

// It Came in the Box, 2026-12-02. art_direction.json: a warm lamplit December office in sage plaster, honey oak and kraft
// under a silver rain window onto a sea-green channel and a spruce ridge (a ferry crossing), the clock carried by ceiling
// light banks coming on, never by a darkening sky. Tabby (aubergine lacquer, brass snout, mustard flags) only ever hands a
// flag to the lawyer's hand. Manila is only what the office wrote, pale sky-tint only the vendor's note, graphite only the
// price, aged brass the council's toggles. No red flag, no courtroom, no gavel. The council room and the split take one even
// overhead key so the light never judges a side.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#26211C', sage: '#C9D3B8', sageD: '#A3B394', sageDD: '#869A78', oak: '#C8955A', oakD: '#9C6E3C', oakL: '#DDB07A',
  window: '#8C969A', sea: '#3F5F63', seaL: '#6D8F8C', spruce: '#1F3A33', cream: '#FFF4DE', paper: '#F7F1E3',
  manila: '#C9A24A', manilaL: '#DDBB6A', sky: '#BFD9E8', graphite: '#6B6F76', graphiteL: '#8A8F96', brass: '#A8873E',
  roak: '#6E4B2E', moss: '#4E6B4A', mossD: '#3B5438', amber: '#F2B04A', charcoal: '#3A3A3C', warmgrey: '#7A726A',
  blueprint: '#DCE3E2', blueprintD: '#B9C6C6', wall: '#D7D2C2', wallD: '#BDB6A3',
};
const INK = C.ink;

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
/** a drop that lands at `at` with a squash bounce, returns y offset (negative = above) */
const drop = (f: number, at: number, hgt = 500, d = 10) => {
  if (f < at - d) return -hgt;
  if (f < at) { const u = (f - (at - d)) / d; return -hgt * (1 - u * u); }
  const t = f - at;
  return -18 * Math.exp(-t / 5) * Math.abs(Math.sin(t / 2.6));
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'manila' | 'sky';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  manila: {fill: C.manila, fg: INK, edge: INK},
  sky: {fill: C.sky, fg: INK, edge: INK},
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
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.sage, children}) => {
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
      <GradeLayer f={p.f} bloom={0.05} vignette={0.2} grain={0.05} warmth={0.03} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
/** the research-room window: silver rain sky, a sea-green channel, a spruce ridge, a ferry crossing, rain running down */
const RainWindow: React.FC<{f: number; x: number; y: number; w: number; h: number; seed?: number}> = ({f, x, y, w, h, seed = 1}) => {
  const id = `rw${seed}${Math.round(x)}`;
  const ferryX = x + ((f * 0.55 + seed * 90) % (w + 240)) - 120;
  return (
    <g>
      <defs>
        <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
        <linearGradient id={`${id}s`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#A9B3B6" /><stop offset="0.55" stopColor={C.window} /><stop offset="1" stopColor="#9FB0AE" />
        </linearGradient>
      </defs>
      <rect x={x - 26} y={y - 26} width={w + 52} height={h + 52} rx={6} fill={C.oakD} stroke={INK} strokeWidth={6} />
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}s)`} />
        {[0, 1, 2].map((k) => (
          <ellipse key={k} cx={x + ((k * 230 + f * (0.25 + 0.1 * k)) % (w + 300)) - 150} cy={y + 60 + k * 70} rx={160} ry={26} fill="#C6CDCF" opacity={0.55} />
        ))}
        {/* far mountains and the spruce ridge */}
        <path d={`M ${x} ${y + h * 0.52} L ${x + w * 0.18} ${y + h * 0.36} L ${x + w * 0.34} ${y + h * 0.46} L ${x + w * 0.55} ${y + h * 0.3} L ${x + w * 0.78} ${y + h * 0.44} L ${x + w} ${y + h * 0.38} L ${x + w} ${y + h} L ${x} ${y + h} Z`}
          fill="#5E7A78" stroke={INK} strokeWidth={3} />
        <path d={`M ${x} ${y + h * 0.6} ${Array.from({length: 22}).map((_, k) => { const xx = x + (k / 21) * w; const tip = y + h * (0.5 + 0.06 * h01(k, seed)); return `L ${xx - 10} ${tip + 26} L ${xx} ${tip} L ${xx + 10} ${tip + 26}`; }).join(' ')} L ${x + w} ${y + h * 0.66} L ${x + w} ${y + h} L ${x} ${y + h} Z`}
          fill={C.spruce} stroke={INK} strokeWidth={2.5} />
        {/* the channel */}
        <rect x={x} y={y + h * 0.66} width={w} height={h * 0.34} fill={C.sea} />
        {Array.from({length: 7}).map((_, k) => (
          <line key={k} x1={x + ((k * 97 + f * 0.8) % w)} y1={y + h * (0.7 + 0.04 * k)} x2={x + ((k * 97 + f * 0.8) % w) + 60} y2={y + h * (0.7 + 0.04 * k)} stroke={C.seaL} strokeWidth={3} opacity={0.7} />
        ))}
        {/* a small white ferry */}
        <g transform={`translate(${ferryX} ${y + h * 0.69})`}>
          <path d="M -54 0 L 54 0 L 44 14 L -46 14 Z" fill="#F3F1EA" stroke={INK} strokeWidth={2.5} />
          <rect x={-30} y={-14} width={50} height={14} fill="#F3F1EA" stroke={INK} strokeWidth={2.5} />
          <rect x={-4} y={-26} width={10} height={12} fill="#3F5F63" stroke={INK} strokeWidth={2} />
          {[-24, -12, 0, 12].map((d) => <rect key={d} x={d} y={-10} width={6} height={5} fill={C.sea} />)}
        </g>
        {/* rain running down the glass */}
        {Array.from({length: 26}).map((_, k) => {
          const rx = x + h01(k, seed + 3) * w;
          const ry = y + ((h01(k, seed + 4) * h + f * (5 + 4 * h01(k, 9))) % (h + 80)) - 40;
          return <line key={k} x1={rx} y1={ry} x2={rx - 3} y2={ry + 26 + 18 * h01(k, 2)} stroke="#E8EEF0" strokeWidth={2.4} opacity={0.6} />;
        })}
      </g>
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={C.oakD} strokeWidth={14} />
      <line x1={x} y1={y + h * 0.5} x2={x + w} y2={y + h * 0.5} stroke={C.oakD} strokeWidth={12} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth={4} />
      <rect x={x - 40} y={y + h + 18} width={w + 80} height={24} rx={4} fill={C.oakL} stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** a ceiling light bank, n tubes lit (the film's clock) */
const LightBank: React.FC<{x: number; y: number; w: number; lit: number; f: number}> = ({x, y, w, lit, f}) => (
  <g>
    <rect x={x} y={y} width={w} height={34} rx={6} fill="#E9E4D6" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((k) => {
      const on = clamp01(lit - k);
      const flick = on > 0 && on < 1 ? (Math.sin(f * 2.3 + k) > 0 ? 1 : 0.3) : 1;
      return <rect key={k} x={x + 14 + k * ((w - 28) / 3)} y={y + 8} width={(w - 28) / 3 - 10} height={18} rx={4} fill={on > 0 ? '#FFF6D8' : '#CFC9BA'} opacity={0.5 + 0.5 * on * flick} stroke={INK} strokeWidth={2} />;
    })}
    {lit > 0 && <path d={`M ${x} ${y + 34} L ${x + w} ${y + 34} L ${x + w + 160} ${y + 520} L ${x - 160} ${y + 520} Z`} fill="#FFF6D8" opacity={0.07 * Math.min(3, lit)} />}
  </g>
);

/** the office: sage wall and dado, the rain window, a light bank, a honey oak desk, a warm lamp, the near desk lip */
const Office: React.FC<{f: number; deskY?: number; lit?: number; seed?: number; windowX?: number; lamp?: boolean; near?: 'pencils' | 'bills' | 'cable'}> =
({f, deskY = 1180, lit = 1, seed = 1, windowX = 110, lamp = true, near = 'pencils'}) => (
  <g>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={deskY + 100} fill={C.sage} />
    {Array.from({length: 14}).map((_, k) => <rect key={k} x={-80 + k * 92} y={-80} width={46} height={deskY + 100} fill="#fff" opacity={0.035} />)}
    <rect x={-80} y={deskY - 260} width={1240} height={260} fill={C.sageD} />
    <rect x={-80} y={deskY - 268} width={1240} height={14} fill={C.sageDD} stroke={INK} strokeWidth={3} />
    <RainWindow f={f} x={windowX} y={170} w={420} h={560} seed={seed} />
    <LightBank x={560} y={40} w={420} lit={lit} f={f} />
    {lamp && (
      <g>
        <path d={`M 880 ${deskY - 330} L 1040 ${deskY - 330} L 1180 ${deskY} L 740 ${deskY} Z`} fill={C.amber} opacity={0.16 + 0.02 * Math.sin(f / 9)} />
        <path d={`M 960 ${deskY - 10} L 960 ${deskY - 300}`} stroke={INK} strokeWidth={10} />
        <path d={`M 960 ${deskY - 10} L 960 ${deskY - 300}`} stroke={C.brass} strokeWidth={5} />
        <path d={`M 880 ${deskY - 300} L 1040 ${deskY - 300} L 1010 ${deskY - 380} L 910 ${deskY - 380} Z`} fill="#3F5F45" stroke={INK} strokeWidth={5} />
        <ellipse cx={960} cy={deskY - 296} rx={70} ry={10} fill="#FFE3A0" />
        <ellipse cx={960} cy={deskY - 4} rx={60} ry={12} fill={C.brass} stroke={INK} strokeWidth={4} />
      </g>
    )}
    <rect data-band="ok" x={-80} y={deskY} width={1240} height={1920 - deskY + 80} fill={C.oak} />
    {Array.from({length: 18}).map((_, k) => (
      <path key={k} data-band="ok" d={`M -80 ${deskY + 30 + k * 42} q 300 ${10 * Math.sin(k)} 620 ${4 * Math.cos(k)} t 620 ${6 * Math.sin(k + 1)}`} stroke={C.oakD} strokeWidth={2.5} fill="none" opacity={0.45} />
    ))}
    <rect data-band="ok" x={-80} y={deskY} width={1240} height={16} fill={C.oakL} />
    <line data-band="ok" x1={-80} y1={deskY} x2={1160} y2={deskY} stroke={INK} strokeWidth={5} />
    {/* near plane under the caption band */}
    <g data-band="ok">
      {near === 'pencils' && [0, 1, 2, 3].map((k) => (
        <g key={k} transform={`translate(${160 + k * 230} ${1620 + 30 * h01(k, seed)}) rotate(${-12 + 24 * h01(k, seed + 2)})`}>
          <rect x={-120} y={-11} width={240} height={22} rx={4} fill={['#E0B33A', '#3F5F45', '#8E2F6B', '#E0B33A'][k]} stroke={INK} strokeWidth={4} />
          <path d="M 120 -11 L 150 0 L 120 11 Z" fill="#E8C99A" stroke={INK} strokeWidth={3} />
        </g>
      ))}
      {near === 'bills' && [0, 1, 2, 3, 4].map((k) => (
        <rect key={k} x={140 + k * 6} y={1700 - k * 24} width={300} height={22} rx={3} fill={k % 2 ? C.paper : '#E6DCC6'} stroke={INK} strokeWidth={3} />
      ))}
      {near === 'cable' && <path d="M -40 1760 C 200 1690 420 1840 700 1740 S 1000 1700 1140 1780" stroke={INK} strokeWidth={14} fill="none" />}
    </g>
  </g>
);

/** eight aged-brass toggles on an oak rail; yea[i] 0..1 throws each */
const Toggles: React.FC<{f: number; x: number; y: number; s?: number; yea: number[]; label?: boolean; tally?: number}> = ({f, x, y, s = 1, yea, label = true, tally = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow cx={0} cy={44} rx={420} ry={14} opacity={0.3} />
    <rect x={-420} y={-30} width={840} height={74} rx={12} fill={C.roak} stroke={INK} strokeWidth={6} />
    <rect x={-404} y={-22} width={808} height={10} rx={5} fill="#8E6A48" opacity={0.7} />
    {yea.map((v, i) => {
      const cx = -350 + i * 100;
      const a = lerp(34, -34, clamp01(v));
      const ov = v > 0 && v < 1 ? 0 : 0;
      return (
        <g key={i}>
          <rect x={cx - 30} y={-14} width={60} height={46} rx={8} fill="#8A6E36" stroke={INK} strokeWidth={4} />
          <g transform={`rotate(${a + ov} ${cx} ${18})`}>
            <rect x={cx - 7} y={-46} width={14} height={64} rx={7} fill={C.brass} stroke={INK} strokeWidth={4} />
            <circle cx={cx} cy={-48} r={12} fill="#D8B866" stroke={INK} strokeWidth={4} />
          </g>
          {label && <text x={cx} y={60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={C.cream} opacity={0.9}>{v > 0.5 ? 'YEA' : '·'}</text>}
        </g>
      );
    })}
    {tally > 0.01 && (
      <g opacity={clamp01(tally * 2)}>
        <rect x={-175} y={-118} width={350} height={62} rx={8} fill={INK} stroke={C.brass} strokeWidth={4} />
        <text x={0} y={-76} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={32} fill={C.cream}>8 YEAS · 0 NAYS</text>
      </g>
    )}
  </g>
);

/** a strip of meeting record fed up out of a small brass typewriter; its last line folded under until `unfold` */
const RecordStrip: React.FC<{f: number; x: number; y: number; s?: number; feed?: number; unfold?: number; glow?: number}> = ({f, x, y, s = 1, feed = 1, unfold = 0, glow = 0}) => {
  const fd = clamp01(feed);
  const uf = clamp01(unfold);
  const words = 'HEARING AND SEEING NONE';
  const n = Math.round(words.length * uf);
  const top = -120 - 300 * fd;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={8} rx={190} ry={14} opacity={0.3} />
      {/* the strip */}
      <HeldProp f={f} px={(-140) + (280) / 2} py={(top) + (-120 - top)} w={280} h={-120 - top} seed={13} kind="rest" sheen={0.16}>
        <g>
          <rect x={-140} y={top} width={280} height={-120 - top} fill={C.paper} stroke={INK} strokeWidth={4} />
          {fd > 0.45 && <text x={0} y={top + 36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>MEETING RECORD</text>}
          {fd > 0.55 && <text x={0} y={top + 62} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>NOVEMBER 30TH</text>}
          {fd > 0.5 && [0, 1, 2, 3].map((k) => <rect key={k} x={-116} y={top + 84 + k * 26} width={232 - 50 * h01(k, 4)} height={10} rx={4} fill="#CFC6B2" />)}
          {/* the folded last line */}
          {fd > 0.8 && (
            <g transform={`translate(0 ${top + 200})`}>
              {glow > 0 && <rect x={-136} y={-24} width={272} height={50} fill="#FFE9A0" opacity={0.55 * glow} />}
              <g transform={`scale(1 ${lerp(-0.25, 1, uf)})`}>
                <rect x={-136} y={-20} width={272} height={42} fill={uf < 0.5 ? '#E6DCC6' : C.paper} stroke={INK} strokeWidth={3} />
                {uf > 0.5 && <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill="#3F3A60">{words.slice(0, n)}</text>}
                {uf <= 0.5 && Array.from({length: 14}).map((_, k) => <rect key={k} x={-118 + k * 17} y={-20} width={9} height={5} fill="#3F3A60" opacity={0.8} />)}
              </g>
            </g>
          )}
        </g>
      </HeldProp>
      {/* the typewriter */}
      <path d="M -190 0 L 190 0 L 160 -120 L -160 -120 Z" fill="#3B3F44" stroke={INK} strokeWidth={6} />
      <rect x={-200} y={-150} width={400} height={40} rx={18} fill="#2A2D31" stroke={INK} strokeWidth={5} />
      <rect x={-170} y={-172} width={340} height={30} rx={15} fill="#1E2023" stroke={INK} strokeWidth={4} />
      <rect x={-170} y={-168} width={340} height={8} rx={4} fill="#5A5E64" />
      <circle cx={-186} cy={-157} r={14} fill="#3B3F44" stroke={INK} strokeWidth={4} />
      <circle cx={186} cy={-157} r={14} fill="#3B3F44" stroke={INK} strokeWidth={4} />
      <rect x={-150} y={-188} width={300} height={8} rx={4} fill={C.brass} stroke={INK} strokeWidth={2} />
      <rect x={-196 + 8 * Math.sin(f / 5) * (fd > 0 && fd < 1 ? 1 : 0)} y={-146} width={30} height={32} rx={8} fill={C.brass} stroke={INK} strokeWidth={4} />
      {Array.from({length: 3}).map((_, r) => Array.from({length: 9}).map((__, k) => (
        <circle key={`${r}-${k}`} cx={-130 + k * 32 + r * 8} cy={-90 + r * 28} r={11} fill="#E9E4D6" stroke={INK} strokeWidth={3} />
      )))}
    </g>
  );
};

/** the parcel's packing slip, declared: sits on the parcel's front below its stencil */
const Slip: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(-3)`}>
    <rect x={-95} y={-100} width={190} height={84} fill={C.paper} stroke={INK} strokeWidth={4} />
    <text x={0} y={-72} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>PACKING SLIP</text>
    <text x={0} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>INCLUDES</text>
    <text x={0} y={-26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>AI TOOLS</text>
  </g>
);

/** a book spine on a shelf */
const Spine: React.FC<{x: number; y: number; w: number; h: number; color: string; title: string; rot?: number}> = ({x, y, w, h, color, title, rot = 0}) => (
  <g transform={`rotate(${rot} ${x + w / 2} ${y + h})`}>
    <rect x={x} y={y} width={w} height={h} rx={8} fill={color} stroke={INK} strokeWidth={6} />
    <rect x={x + 10} y={y + 10} width={w * 0.18} height={h - 20} rx={4} fill="#fff" opacity={0.22} />
    <rect x={x} y={y + 40} width={w} height={14} fill={C.brass} stroke={INK} strokeWidth={3} />
    <rect x={x} y={y + h - 54} width={w} height={14} fill={C.brass} stroke={INK} strokeWidth={3} />
    <text transform={`translate(${x + w / 2 + 12} ${y + h / 2}) rotate(-90)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(46, (h - 160) / (title.length * 0.62))} fill={C.cream}>{title}</text>
  </g>
);

/** a presentation easel; `page` 0..1 flips the cover page over the top */
const Easel: React.FC<{f: number; x: number; y: number; s?: number; title: string; page?: number; children?: React.ReactNode}> = ({f, x, y, s = 1, title, page = 1, children}) => {
  const pg = clamp01(page);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={6} rx={240} ry={16} opacity={0.3} />
      <path d="M -170 0 L -110 -560 M 170 0 L 110 -560 M 0 -40 L 0 -560" stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d="M -170 0 L -110 -560 M 170 0 L 110 -560 M 0 -40 L 0 -560" stroke={C.oakD} strokeWidth={8} strokeLinecap="round" />
      <rect x={-190} y={-210} width={380} height={22} rx={6} fill={C.oak} stroke={INK} strokeWidth={5} />
      <HeldProp f={f} px={(-180) + (360) / 2} py={(-620) + (410)} w={360} h={410} seed={11} kind="rest" sheen={0.16}>
        <g>
          <rect x={-180} y={-620} width={360} height={410} fill={C.paper} stroke={INK} strokeWidth={6} />
          {pg > 0.5 && <text x={0} y={-570} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(28, 330 / (title.length * 0.62))} fill={INK}>{title}</text>}
          <line x1={-150} y1={-552} x2={150} y2={-552} stroke={INK} strokeWidth={3} />
          {children}
        </g>
      </HeldProp>
      {pg < 0.999 && (
        <g transform={`translate(0 -620) scale(1 ${Math.cos(Math.PI * pg)})`}>
          <rect x={-180} y={0} width={360} height={410} fill={pg < 0.5 ? '#EDE4CF' : '#D9CFB8'} stroke={INK} strokeWidth={6} />
          {pg < 0.5 && [0, 1, 2, 3].map((k) => <rect key={k} x={-140} y={60 + k * 60} width={280 - 70 * h01(k, 5)} height={14} rx={5} fill="#C7BBA0" />)}
        </g>
      )}
    </g>
  );
};

/** a graphite price block */
const Block: React.FC<{x: number; y: number; w: number; h: number; label?: string; dy?: number}> = ({x, y, w, h, label, dy = 0}) => (
  <g transform={`translate(0 ${dy})`}>
    <ContactShadow cx={x + w / 2} cy={y + 4} rx={w * 0.6} ry={10} opacity={0.32} />
    <rect x={x} y={y - h} width={w} height={h} rx={6} fill={C.graphite} stroke={INK} strokeWidth={6} />
    <rect x={x} y={y - h} width={w} height={18} rx={6} fill={C.graphiteL} stroke={INK} strokeWidth={4} />
    <rect x={x + 10} y={y - h + 24} width={12} height={h - 34} rx={5} fill="#fff" opacity={0.18} />
    {label && <text x={x + w / 2} y={y - 22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(26, (w - 16) / (label.length * 0.62))} fill={C.cream}>{label}</text>}
  </g>
);

/** a small seated worker at a desk for the office-floor overhead: head, shoulders, arms typing */
const Worker: React.FC<{f: number; x: number; y: number; s?: number; seed?: number; speed?: number; coat?: string}> = ({f, x, y, s = 1, seed = 0, speed = 1, coat = '#5E6E7A'}) => {
  const tp = Math.sin(f * 0.6 * speed + seed * 2);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={18} rx={40} ry={24} fill={coat} stroke={INK} strokeWidth={4} />
      <circle cx={0} cy={-6} r={20} fill="#C99A78" stroke={INK} strokeWidth={4} />
      <path d={`M -20 -16 Q 0 -34 20 -16 Q 10 -22 0 -20 Q -12 -22 -20 -16 Z`} fill={['#4A3A30', '#2A221C', '#8A6A48', '#6A5040'][seed % 4]} stroke={INK} strokeWidth={3} />
      <rect x={-26 + 3 * tp} y={34} width={14} height={30} rx={6} fill={coat} stroke={INK} strokeWidth={3} />
      <rect x={12 - 3 * tp} y={34} width={14} height={30} rx={6} fill={coat} stroke={INK} strokeWidth={3} />
    </g>
  );
};

// ------------------------------------------------------------------ scenes
/** S1, 9.8 s: the declared parcel thumps onto the desk and bumps, the toggles throw, the record strip feeds up folded */
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const dy = drop(f, 8, 700, 9);
  const bump = f > b(2) - 2 ? 28 * easeIO(f, b(2) - 2, 8) : 0;
  const glint = win(f, b(2), b(2) + 24);
  const yea = Array.from({length: 8}).map((_, i) => easeIO(f, b(3) + i * 4, 8));
  const rail = easeIO(f, b(3) - 6, 22);
  const feed = lin(f, b(4) - 10, 26);
  return (
    <Frame p={p} z0={1.04} z1={1.1}
      overlay={<>
        <Plate text="WESTLAW RENEWAL" x={540} y={560} p={win(f, 10, b(2) - 2)} />
        <Plate text="FOR THE LEGISLATURE'S LAWYERS" x={540} y={630} p={win(f, b(2) + 4, b(3) - 2)} tone="manila" />
        <Plate text="8 YEAS · 0 NAYS" x={540} y={700} p={win(f, b(3) + 30, b(4))} size={40} />
        <Plate text="THE RECORD'S LAST LINE?" x={540} y={770} p={win(f, b(4) + 4, 1e9)} />
      </>}>
      <SVG>
        <Office f={f} deskY={1180} lit={1} near="pencils" />
        <g transform={`translate(${lerp(-900, 0, rail)} 0)`}>
          <Toggles f={f} x={540} y={880} s={0.8} yea={yea} label={false} tally={0} />
        </g>
        <RecordStrip f={f} x={820} y={1150} s={0.7} feed={feed} unfold={0} glow={win(f, b(4) + 6, b(4) + 40)} />
        <g transform={`translate(${bump} ${dy})`}>
          <RenewalParcel f={f} x={400} y={1290} s={0.9} cues={[8, b(2), b(3) + 2, b(3) + 14, b(3) + 26]} label="WESTLAW RENEWAL" />
          <Slip x={400} y={1284} s={0.85} />
          {glint > 0 && (
            <g opacity={glint}>
              <path d={`M 440 ${1290 - 226 - 18 * glint} q 30 -14 54 6 l -14 10 q -16 -8 -40 4 Z`} fill={TB.brass} stroke={INK} strokeWidth={4} />
              <path d={`M 500 ${1290 - 250} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`} fill="#FFF1B0" stroke={INK} strokeWidth={2} />
            </g>
          )}
        </g>
      </SVG>
    </Frame>
  );
};

/** the council room: wall, two light banks, a framed Alaska map, eight members behind a long table, moss carpet */
const Council: React.FC<{f: number; seed?: number; lit?: number; members?: boolean; lean?: number; turn?: number}> = ({f, seed = 1, lit = 3, members = true, lean = 0, turn = 0}) => {
  const fitW = 420;
  return (
    <g>
      <rect data-band="ok" x={-80} y={-80} width={1240} height={1180} fill={C.wall} />
      {Array.from({length: 12}).map((_, k) => <rect key={k} x={-80 + k * 110} y={-80} width={8} height={1180} fill={C.wallD} opacity={0.6} />)}
      <LightBank x={120} y={40} w={360} lit={lit} f={f} />
      <LightBank x={600} y={40} w={360} lit={lit} f={f + 7} />
      <g>
        <rect x={330} y={170} width={fitW + 60} height={300} rx={6} fill={C.oakD} stroke={INK} strokeWidth={6} />
        <rect x={350} y={190} width={fitW + 20} height={260} fill="#E8E2D0" stroke={INK} strokeWidth={3} />
        <AlaskaOutline x={370} y={205} w={fitW - 20} fill="#CFD8B8" stroke={INK} strokeWidth={3} />
      </g>
      {members && Array.from({length: 8}).map((_, i) => {
        const x = 110 + i * 123;
        const l = (i === 3 || i === 4) ? lean : 0;
        return (
          <g key={i} transform={`rotate(${l * (i === 3 ? 3 : -3)} ${x} 1030)`}>
            <Suit f={f} x={x} y={1030} s={0.74} seed={seed * 10 + i} face facing={((turn > 0.5) !== (i === 2 || i === 6)) ? -1 : 1}
              coat={['#3A3E44', '#6E5A4E', '#4E5E4A', '#5E6E7A', '#7A5A44', '#3A3632', '#5A4E62', '#4A5A6A'][i]} trousers="#2E2C2A"
              skin={['#C99A78', '#8E6248', '#E0B896', '#A87A58', '#D4A884', '#6E4A36', '#BE8E6A', '#E6C4A2'][i]}
              hair={['#4A3A30', '#1E1A18', '#9A8A78', '#2A2220', '#B8A890', '#1A1614', '#6A4A30', '#3A2A20'][i]}
              longHair={i === 1 || i === 4 || i === 7} reach={i % 3 === 0 ? 0.2 : 0} gain={1} cues={[Math.round(40 + i * 9)]} />
          </g>
        );
      })}
      <path d="M -60 960 L 1140 960 L 1180 1110 L -100 1110 Z" fill={C.roak} stroke={INK} strokeWidth={6} />
      <path d="M -60 960 L 1140 960 L 1146 984 L -66 984 Z" fill="#8E6A48" />
      {Array.from({length: 8}).map((_, i) => (
        <g key={i}>
          <rect x={92 + i * 123} y={930} width={36} height={30} rx={4} fill="#2A2A2C" stroke={INK} strokeWidth={3} />
          <path d={`M ${70 + i * 123} 990 l 80 0 l ${-8 + 16 * Math.sin(f / 30 + i)} 14 l -76 0 Z`} fill={C.manilaL} stroke={INK} strokeWidth={3} />
        </g>
      ))}
      <rect data-band="ok" x={-80} y={1110} width={1240} height={900} fill={C.moss} />
      {Array.from({length: 10}).map((_, k) => <path key={k} data-band="ok" d={`M ${-80 + k * 130} 1110 L ${-200 + k * 160} 1990`} stroke={C.mossD} strokeWidth={3} opacity={0.6} />)}
      {Array.from({length: 3}).map((_, k) => <ellipse key={k} data-band="ok" cx={200 + k * 340} cy={1200} rx={180} ry={26} fill="#2E4430" opacity={0.45} />)}
      {Array.from({length: 6}).map((_, k) => (
        <g key={`ch${k}`} data-band="ok" transform={`translate(${90 + k * 180} 1600)`}>
          <rect x={-70} y={0} width={140} height={150} rx={18} fill="#5A3E2E" stroke={INK} strokeWidth={5} />
          <rect x={-58} y={12} width={30} height={120} rx={10} fill="#7A5A44" opacity={0.6} />
          <rect x={-80} y={140} width={160} height={30} rx={8} fill="#4A3226" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      {Array.from({length: 60}).map((_, k) => <circle key={`p${k}`} data-band="ok" cx={h01(k, 3) * 1080} cy={1130 + h01(k, 5) * 800} r={2 + 2 * h01(k, 7)} fill={C.mossD} opacity={0.7} />)}
    </g>
  );
};

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slide = easeIO(f, b(6) - 10, 30);
  const roll = lin(f, b(7) - 2, 12);
  const n = Math.round(439355 * roll);
  const ribbon = ease(f, b(7) + 8, 20);
  const lean = easeIO(f, b(6) + 10, 20);
  return (
    <Frame p={p} z0={1.0} z1={1.06} bg={C.wall}
      overlay={<>
        <Plate text="LEGISLATIVE COUNCIL · NOVEMBER 30TH" x={540} y={560} p={win(f, 6, 1e9)} />
        <Plate text="WESTLAW CONTRACT" x={540} y={640} p={win(f, b(6) + 4, b(7) - 2)} tone="manila" />
        <Plate text="$439,355 · 5 YEARS" x={540} y={720} p={win(f, b(7) + 12, 1e9)} size={40} />
      </>}>
      <SVG>
        <Council f={f} lit={lerp(1, 2, lin(f, 0, 30))} lean={lean} />
        <g transform={`translate(${lerp(1150, 560, slide)} 1040) rotate(${lerp(-14, -3, slide) + 3 * Math.sin(Math.PI * slide)})`}>
          <HeldProp f={f} px={(-150) + (300) / 2} py={(-40) + (90)} w={300} h={90} seed={4} kind="rest" sheen={0.16}>
            <g>
              <ContactShadow cx={0} cy={54} rx={160} ry={10} opacity={0.3} />
              <path d="M -150 -40 L 150 -40 L 160 50 L -160 50 Z" fill={C.manila} stroke={INK} strokeWidth={5} />
              {slide > 0.45 && <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>WESTLAW CONTRACT</text>}
            </g>
          </HeldProp>
          {roll > 0 && (
            <g transform="translate(0 -110)">
              <rect x={-150} y={-36} width={300} height={66} rx={8} fill={INK} stroke={C.brass} strokeWidth={4} />
              <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={C.cream}>${n.toLocaleString('en-US')}</text>
              <path d={`M 150 0 Q ${150 + 80 * ribbon} ${-20} ${150 + 140 * ribbon} ${10 * ribbon}`} stroke={C.manila} strokeWidth={16} fill="none" opacity={ribbon} />
            </g>
          )}
        </g>
      </SVG>
    </Frame>
  );
};

/** S3, 7.1 s: the WESTLAW and LEXISNEXIS spines lean together; the LEGISLATIVE LEGAL SERVICES door swings open */
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lean = Math.sin(f / 18) * 1.5 + 3 * ease(f, 4, 20);
  const door = easeIO(f, b(9) - 6, 20);
  return (
    <Frame p={p} z0={1.02} z1={1.08}
      overlay={<>
        <Plate text="ALREADY 1 OF 2 MAIN RESEARCH TOOLS" x={540} y={560} p={win(f, 6, b(9) - 2)} />
        <Plate text="LEGISLATIVE LEGAL SERVICES · THE LEGISLATURE'S LAWYERS" displayLines={['LEGISLATIVE LEGAL SERVICES', "THE LEGISLATURE'S LAWYERS"]} x={540} y={660} p={win(f, b(9) + 6, 1e9)} />
      </>}>
      <SVG>
        <Office f={f} deskY={1240} lit={1.5} windowX={600} lamp={false} near="bills" />
        <g>
          <rect x={60} y={420} width={330} height={820} fill={C.oakD} stroke={INK} strokeWidth={6} />
          <g transform={`translate(80 0) scale(${1 - 0.55 * door} 1) translate(-80 0)`}>
            <rect x={80} y={440} width={290} height={800} fill={C.oak} stroke={INK} strokeWidth={6} />
            <rect x={110} y={480} width={230} height={300} fill="#D9E2DE" stroke={INK} strokeWidth={4} opacity={0.9} />
            <rect x={120} y={820} width={210} height={110} rx={4} fill={C.cream} stroke={INK} strokeWidth={3} />
            <text x={225} y={856} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>LEGISLATIVE</text>
            <text x={225} y={886} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>LEGAL</text>
            <text x={225} y={916} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>SERVICES</text>
            <circle cx={340} cy={1000} r={14} fill={C.brass} stroke={INK} strokeWidth={4} />
          </g>
        </g>
        <rect x={430} y={1180} width={620} height={30} fill={C.oakD} stroke={INK} strokeWidth={5} />
        <HeldTravel f={f} x={470} y={760} w={520} h={420} mode="sweep" seed={2}>
          <g>
            <Spine x={540} y={760} w={170} h={420} color="#7A2A2A" title="WESTLAW" rot={lean} />
            <Spine x={830} y={760} w={170} h={420} color="#2F4E6E" title="LEXISNEXIS" rot={-lean} />
            {[0, 1, 2].map((k) => <rect key={k} x={470 + k * 26} y={880 + k * 20} width={22} height={300 - k * 20} rx={4} fill={['#8A7A5A', '#5A6A5A', '#7A6A8A'][k]} stroke={INK} strokeWidth={3} />)}
          </g>
        </HeldTravel>
        <circle cx={720 + 120 * Math.sin(f / 30)} cy={700 + 60 * Math.cos(f / 25)} r={4} fill="#FFF6D8" opacity={0.7} />
      </SVG>
    </Frame>
  );
};

/** S4, 6.5 s: Nauman lifts the lid, the packing slip unfolds big, Tabby goes onto the shelf beside the spines */
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const open = easeIO(f, b(10) + 4, 22);
  const slip = ease(f, b(11) - 6, 14);
  const lift = easeIO(f, b(11) + 6, 30);
  const tx = lerp(440, 820, lift), ty = lerp(1240, 960, lift) - 140 * Math.sin(Math.PI * lift);
  return (
    <Frame p={p} z0={1.02} z1={1.08}
      overlay={<>
        <Plate text="INSIDE THE RENEWAL" x={540} y={560} p={win(f, 4, b(11) - 2)} />
        <Plate text="SUBSCRIPTION INCLUDES AI TOOLS" x={540} y={630} p={win(f, b(11) + 4, 1e9)} tone="manila" />
      </>}>
      <SVG>
        <Office f={f} deskY={1240} lit={1.5} near="pencils" seed={2} lamp={false} />
        {/* the shelf with the two spines at right, a gap waiting */}
        <rect x={620} y={960} width={440} height={26} fill={C.oakD} stroke={INK} strokeWidth={5} />
        <Spine x={900} y={640} w={70} h={320} color="#7A2A2A" title="WESTLAW" />
        <Spine x={980} y={640} w={70} h={320} color="#2F4E6E" title="LEXISNEXIS" />
        <Suit f={f} x={160} y={1250} s={1.1} seed={21} cues={[b(10), b(11)]} coat={C.warmgrey} trousers="#3A3632" longHair reach={Math.min(1, 0.2 + 1.2 * easeIO(f, 0, b(10) + 8))} />
        <Lab text="NAUMAN" x={160} y={1272} size={22} />
        {lift < 0.05 && <Tabby f={f} x={440} y={1240} s={0.5} emotion="curious" look={0.5} cues={[b(10)]} />}
        <RenewalParcel f={f} x={440} y={1320} s={0.9} open={open} cues={[b(10)]} />
        {/* the packing slip unfolds big across the open lid */}
        <g transform={`translate(600 ${1320 - 300 - 120 * slip}) scale(${0.4 + 0.6 * slip}) rotate(${-3 * (1 - slip) + 2 * Math.sin(f / 13)})`} opacity={slip}>
          <HeldProp f={f} px={(-230) + (460) / 2} py={(-80) + (160)} w={460} h={160} seed={17} kind="rest" sheen={0.16}><rect x={-230} y={-80} width={460} height={160} fill={C.paper} stroke={INK} strokeWidth={5} /></HeldProp>
          <text x={0} y={-40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>PACKING SLIP · WESTLAW RENEWAL</text>
          <line x1={-200} y1={-24} x2={200} y2={-24} stroke={INK} strokeWidth={3} />
          <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>SUBSCRIPTION</text>
          <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>INCLUDES AI TOOLS</text>
        </g>
        {lift >= 0.05 && <Tabby f={f} x={tx} y={ty} s={0.5} emotion={lift > 0.9 ? 'proud' : 'eager'} spin={lift} cues={[b(11) + 36]} />}
      </SVG>
    </Frame>
  );
};

/** S5, 8.6 s: on a blueprint sheet a brief rides to Tabby; two flags pop by a gap and a misquoted line; the hand takes one */
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const ride = easeIO(f, 0, b(14) - 4);
  const flag = ease(f, b(14) - 4, 14);
  const flag2 = ease(f, b(14) + 6, 14);
  const reach = easeIO(f, b(15) - 16, 18);
  const taken = easeIO(f, b(15) + 2, 18);
  const briefX = lerp(-200, 330, ride);
  return (
    <Frame p={p} z0={1.0} z1={1.05} bg={C.blueprint}
      overlay={<>
        <Plate text="COCOUNSEL · REVIEWS DOCUMENTS · PER ALASKANEWS" displayLines={['COCOUNSEL · REVIEWS DOCUMENTS', 'PER ALASKANEWS']} x={540} y={580} p={win(f, 4, b(14) - 2)} size={32} />
        <Plate text="FLAGS OMISSIONS · MISCHARACTERIZATIONS" x={540} y={700} p={win(f, b(14) + 4, b(15) - 2)} tone="manila" size={30} />
        <Plate text="IN LEGAL ARGUMENTS · PER ALASKANEWS" x={540} y={770} p={win(f, b(15) + 6, 1e9)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={C.blueprint} />
        {Array.from({length: 24}).map((_, k) => <line key={k} data-band="ok" x1={-80 + k * 60} y1={-80} x2={-80 + k * 60} y2={2000} stroke={C.blueprintD} strokeWidth={2} />)}
        {Array.from({length: 36}).map((_, k) => <line key={k} data-band="ok" x1={-80} y1={-80 + k * 60} x2={1160} y2={-80 + k * 60} stroke={C.blueprintD} strokeWidth={2} />)}
        <rect x={60} y={120} width={960} height={80} fill="none" stroke={INK} strokeWidth={4} />
        <text x={540} y={172} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>FIG. · HOW A FLAG REACHES A LAWYER</text>
        <rect x={-40} y={1180} width={760} height={46} rx={23} fill="#8E9A9A" stroke={INK} strokeWidth={6} />
        {Array.from({length: 9}).map((_, k) => (
          <g key={k} transform={`rotate(${f * 8} ${-10 + k * 90} 1203)`}>
            <circle cx={-10 + k * 90} cy={1203} r={18} fill="#B9C2C2" stroke={INK} strokeWidth={4} />
            <line x1={-10 + k * 90 - 14} y1={1203} x2={-10 + k * 90 + 14} y2={1203} stroke={INK} strokeWidth={3} />
          </g>
        ))}
        <g transform={`translate(${briefX} 1180)`}>
          <HeldProp f={f} px={(-150) + (300) / 2} py={(-380) + (380)} w={300} h={380} seed={9} kind="rest" sheen={0.16}>
            <g>
              <rect x={-150} y={-380} width={300} height={380} fill={C.paper} stroke={INK} strokeWidth={5} />
              <text x={0} y={-342} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>ARGUMENT</text>
              {Array.from({length: 9}).map((_, k) => k === 3
                ? <rect key={k} x={-120} y={-310 + k * 32} width={240} height={14} rx={4} fill="none" stroke="#B05A2A" strokeWidth={3} strokeDasharray="8 6" />
                : k === 6 ? <path key={k} d={`M -120 ${-304 + k * 32} q 30 -10 60 0 t 60 0 t 60 0 t 60 0`} stroke="#B05A2A" strokeWidth={4} fill="none" />
                  : <rect key={k} x={-120} y={-310 + k * 32} width={240 - 50 * h01(k, 2)} height={12} rx={4} fill="#C7BBA0" />)}
              {flag2 > 0.01 && (
                <g transform={`translate(130 ${-110}) scale(${flag2})`}>
                  <path d="M 0 0 L 0 -70 L 70 -66 L 56 -48 L 70 -30 L 12 -32 L 12 0 Z" fill={TB.flag} stroke={INK} strokeWidth={4} />
                </g>
              )}
            </g>
          </HeldProp>
        </g>
        <Tabby f={f} x={760} y={1226} s={0.95} facing={-1} emotion={flag > 0.5 ? 'eager' : 'curious'} flag={flag} taken={taken} flagText="OMISSION?" cues={[b(14)]} />
        <Hand f={f} x={lerp(1260, 640, reach) - 220 * taken} y={lerp(560, 860, reach) - 40 * taken} s={0.9} angle={120} grip="point" cues={[b(15)]} arm={240} sleeve="#4A5A6A" />
      </SVG>
    </Frame>
  );
};

/** S6, 7.0 s: Nauman turns the easel page; two calendar months tear off past Tabby in its TRIAL tag; three staff nod */
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pg = easeIO(f, 2, 22);
  const tear = [lin(f, b(17) - 30, 20)];
  const nod = (i: number) => Math.sin(Math.PI * clamp01((f - b(18) - i * 5) / 14)) * 8;
  return (
    <Frame p={p} z0={1.0} z1={1.06}
      overlay={<>
        <Plate text="EMILY NAUMAN · DIRECTOR, LEGISLATIVE LEGAL SERVICES" displayLines={['EMILY NAUMAN', 'DIRECTOR, LEGISLATIVE LEGAL SERVICES']} x={540} y={580} p={win(f, 4, b(17) - 4)} size={30} />
        <Plate text="TESTED FOR 2 MONTHS" x={540} y={700} p={win(f, b(17), 1e9)} tone="manila" />
        <Plate text={'"WELL RECEIVED BY OUR STAFF" · NAUMAN'} x={540} y={780} p={win(f, b(18) + 18, 1e9)} size={30} />
      </>}>
      <SVG>
        <Office f={f} deskY={1240} lit={2} windowX={620} lamp={false} near="bills" seed={3} />
        <Easel f={f} x={300} y={1300} s={0.8} title="TRIAL · AI TOOLS" page={pg} />
        {pg > 0.6 && <text x={300} y={926} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>2 MONTHS</text>}
        {pg > 0.6 && [0, 1].map((k) => <rect key={k} x={204 + k * 104} y={956} width={88} height={88} rx={6} fill={C.manilaL} stroke={INK} strokeWidth={4} />)}
        <Suit f={f} x={520} y={1250} s={1.05} seed={21} cues={[b(16), b(17)]} coat={C.warmgrey} trousers="#3A3632" longHair reach={0.5 + 0.2 * Math.sin(f / 20)} facing={-1} />
        <Lab text="NAUMAN" x={520} y={1290} size={22} />
        <g transform="translate(700 935)">
          <rect x={-70} y={-60} width={140} height={120} rx={6} fill={C.paper} stroke={INK} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>MONTH 2</text>
          {tear.map((t, i) => t < 1 && (
            <g key={i} transform={`translate(${200 * t * (i ? 1 : -1)} ${380 * t * t}) rotate(${120 * t * (i ? 1 : -1)})`} opacity={1 - t * 0.6}>
              <rect x={-70} y={-60} width={140} height={120} rx={6} fill={i ? '#F3E6C6' : '#EFE3C9'} stroke={INK} strokeWidth={4} />
              <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>MONTH {i + 1}</text>
            </g>
          ))}
        </g>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`rotate(${nod(i)} ${780 + i * 110} 1060)`}>
            <Suit f={f} x={780 + i * 110} y={1190} s={0.55} seed={60 + i} cues={[b(18) + i * 5]} coat={['#5E6E7A', '#6E5A4E', '#4E5E4A'][i]} reach={i === 1 ? easeIO(f, b(18), 12) : 0} face />
          </g>
        ))}
        <rect x={700} y={1180} width={360} height={30} fill={C.oakD} stroke={INK} strokeWidth={4} />
        <Tabby f={f} x={880} y={1180} s={0.42} facing={-1} emotion="steady" cues={[b(17)]} />
        <g transform={`translate(${880 - 20} ${1180 - 90}) rotate(${8 * Math.sin(f / 11)})`}>
          <line x1={0} y1={0} x2={30} y2={-30} stroke={INK} strokeWidth={3} />
          <rect x={16} y={-60} width={96} height={34} rx={4} fill={C.manilaL} stroke={INK} strokeWidth={3} />
          <text x={64} y={-36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>TRIAL</text>
        </g>
      </SVG>
    </Frame>
  );
};

/** S7, 13.4 s: the manila binder opens, the policy tape unrolls, the CONFIDENTIAL folder is shut in a drawer, the hand tabs a page AI-ASSISTED and ticks it */
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const binder = ease(f, 2, 18);
  const tape = easeIO(f, b(20) - 4, 26);
  const folder = easeIO(f, b(21) - 22, 22);
  const drawer = easeIO(f, b(21) - 2, 10);
  const back = easeIO(f, b(21) + 2, 14);
  const page = easeIO(f, b(22) - 20, 20);
  const reach = easeIO(f, b(22) - 12, 14);
  const press = clamp01((f - b(22) + 2) / 8);
  const tick = lin(f, b(46) - 6, 50);
  return (
    <Frame p={p} z0={1.02} z1={1.07}
      overlay={<>
        <Plate text="WHO WROTE THE RULES?" x={540} y={560} p={win(f, 4, b(20) - 2)} />
        <Plate text="OFFICE POLICY · THE OFFICE'S OWN" x={540} y={630} p={win(f, b(20) + 6, b(21) - 4)} tone="manila" />
        <Plate text="NO CONFIDENTIAL CLIENT INFO IN AI TOOLS" size={30} x={540} y={700} p={win(f, b(21) + 4, b(22) - 2)} tone="manila" />
        <Plate text="AI-ASSISTED" x={540} y={770} p={win(f, b(22) + 4, b(46) - 2)} tone="manila" />
        <Plate text="AI WORK FLAGGED AND REVIEWED · PER ALASKANEWS" displayLines={['AI WORK FLAGGED AND REVIEWED', 'PER ALASKANEWS']} x={540} y={850} p={win(f, b(46) + 4, 1e9)} tone="manila" />
      </>}>
      <SVG>
        <Office f={f} deskY={1180} lit={2} near="pencils" seed={4} />
        <g transform="translate(220 1160)">
          <ContactShadow cx={0} cy={10} rx={170} ry={12} opacity={0.3} />
          <rect x={-150} y={-200} width={300} height={200} rx={6} fill={C.manila} stroke={INK} strokeWidth={5} />
          <g transform={`translate(-150 -200) scale(${1 - 1.9 * binder} 1)`}>
            <rect x={0} y={0} width={300} height={200} rx={6} fill={C.manilaL} stroke={INK} strokeWidth={5} />
            {binder < 0.5 && <text x={150} y={110} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>OFFICE POLICY</text>}
          </g>
          {binder > 0.5 && [0, 1, 2, 3].map((k) => <rect key={k} x={-120} y={-170 + k * 36} width={240 - 40 * h01(k, 7)} height={12} rx={4} fill="#8A6E2E" opacity={0.6} />)}
          {tape > 0.01 && <rect x={-170} y={-64} width={340 * tape} height={40} fill={C.manilaL} stroke={INK} strokeWidth={4} />}
          {tape > 0.6 && <text x={0} y={-36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>OFFICE POLICY</text>}
        </g>
        <g transform="translate(220 1260)">
          <rect x={-170} y={0} width={340} height={70} fill={C.oakD} stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={35} r={10} fill={C.brass} stroke={INK} strokeWidth={3} />
        </g>
        <g transform={`translate(${lerp(1200, 620, folder) - 420 * back} ${1100 + 180 * back})`} opacity={1 - clamp01((back - 0.7) * 4)}>
          <rect x={-120} y={-80} width={240} height={160} rx={6} fill="#E6DCC6" stroke={INK} strokeWidth={5} />
          <rect x={-100} y={-24} width={200} height={42} rx={4} fill="none" stroke={INK} strokeWidth={4} />
          <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>CONFIDENTIAL</text>
        </g>
        {drawer > 0 && drawer < 1 && <rect x={50} y={1260 + 70 * (1 - drawer)} width={340} height={8} fill={INK} opacity={0.4} />}
        <RenewalParcel f={f} x={560} y={1300} s={0.7} open={1} cues={[b(20) + 20]} />
        <Slip x={560} y={1296} s={0.6} />
        {/* Tabby on its shelf at right, with its out-tray */}
        <rect x={760} y={1000} width={300} height={22} fill={C.oakD} stroke={INK} strokeWidth={4} />
        <Tabby f={f} x={900} y={1000} s={0.5} facing={-1} emotion={f > b(21) && f < b(21) + 30 ? 'surprised' : 'steady'} look={-0.6 * folder * (1 - back)} cues={[b(21)]} />
        {/* a page out of Tabby's tray slides onto the desk; the hand tabs it AI-ASSISTED and ticks it */}
        <g transform={`translate(${lerp(900, 640, page)} ${lerp(1030, 1110, page)}) rotate(${lerp(-6, 2, page)})`}>
          <HeldProp f={f} px={(-110) + (220) / 2} py={(-130) + (260)} w={220} h={260} seed={15} kind="rest" sheen={0.16}>
            <g>
              <rect x={-110} y={-130} width={220} height={260} fill={C.paper} stroke={INK} strokeWidth={4} />
              {Array.from({length: 7}).map((_, k) => <rect key={k} x={-86} y={-100 + k * 30} width={150 - 40 * h01(k, 3)} height={10} rx={4} fill="#C7BBA0" />)}
              {Array.from({length: 7}).map((_, k) => tick * 7 > k && <path key={`t${k}`} d={`M 76 ${-96 + k * 30} l 7 7 l 14 -16`} stroke="#3F3A60" strokeWidth={5} fill="none" strokeLinecap="round" />)}
            </g>
          </HeldProp>
          {press > 0 && (
            <g transform={`translate(-60 ${-150 + 22 * (1 - press)})`}>
              <rect x={-78} y={-18} width={166} height={36} rx={4} fill={C.manila} stroke={INK} strokeWidth={4} />
              <text x={5} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>AI-ASSISTED</text>
            </g>
          )}
        </g>
        <Hand f={f} x={lerp(1250, 740 + 120 * tick, reach)} y={lerp(700, 970 + 160 * tick, reach)} s={0.85} angle={40} grip="tool" cues={[b(22), b(46)]} arm={260} sleeve="#4A5A6A"><HandPencil /></Hand>
      </SVG>
    </Frame>
  );
};

/** S8, 7.8 s: a sky-tint envelope drops through the brass mail slot; the letter unfolds on the floor; its rows stamp in */
const S8: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slot = Math.sin(Math.PI * clamp01((f - 4) / 14));
  const fall = easeIO(f, 6, 18);
  const out = easeIO(f, b(47) - 8, 22);
  const unfold = easeIO(f, b(47) + 8, 16);
  const rows = ['INPUTS NOT', 'USED FOR', 'TRAINING'];
  const typed = Array.from({length: 3}).map((_, i) => lin(f, b(24) - 10 + i * 6, 6));
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.1, easeIO(ff, 0, p.dur)), fx: 540, fy: lerp(960, 1020, easeIO(ff, 0, p.dur))})}
      overlay={<>
        <Plate text="WEST PUBLISHING · THOMSON REUTERS" x={540} y={560} p={win(f, 10, b(47) - 2)} tone="sky" />
        <Plate text="WHO VOTED ON THESE RULES?" x={540} y={640} p={win(f, b(47) + 2, b(24) - 2)} />
        <Plate text="INPUTS NOT USED FOR TRAINING · PER THE VENDOR" displayLines={['INPUTS NOT USED FOR TRAINING', 'PER THE VENDOR']} x={540} y={720} p={win(f, b(24) + 8, 1e9)} tone="sky" />
      </>}>
      <SVG>
        {/* the inside of the office door, the slot, and the floor */}
        <rect data-band="ok" x={-80} y={-80} width={1240} height={1180} fill={C.sage} />
        <rect x={250} y={-80} width={580} height={1180} fill={C.oak} stroke={INK} strokeWidth={8} />
        {Array.from({length: 14}).map((_, k) => <path key={k} d={`M ${270 + k * 40} -80 q ${10 * Math.sin(k)} 590 ${-6 + 12 * h01(k, 3)} 1180`} stroke={C.oakD} strokeWidth={3} fill="none" opacity={0.5} />)}
        <rect x={790} y={-80} width={40} height={1180} fill={C.oakD} opacity={0.35} />
        {[0, 1].map((k) => <rect key={k} x={300} y={60 + k * 480} width={480} height={400} rx={8} fill="none" stroke={C.oakD} strokeWidth={10} />)}
        <rect x={360} y={120} width={360} height={240} fill="#D9E2DE" stroke={INK} strokeWidth={5} />
        <text x={540} y={230} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>LEGISLATIVE LEGAL SERVICES</text>
        <g transform="translate(540 760)">
          <rect x={-130} y={-26} width={260} height={52} rx={8} fill={C.brass} stroke={INK} strokeWidth={6} />
          <g transform={`rotate(${-50 * slot} -120 -14)`}><rect x={-120} y={-14} width={240} height={14} rx={4} fill="#D8B866" stroke={INK} strokeWidth={4} /></g>
          <rect x={-120} y={0} width={240} height={10} fill={INK} />
        </g>
        <rect data-band="ok" x={-80} y={1100} width={1240} height={900} fill="#7A5A3E" />
        {Array.from({length: 9}).map((_, k) => <line key={k} data-band="ok" x1={-80} y1={1130 + k * 90} x2={1160} y2={1130 + k * 90} stroke="#5E4430" strokeWidth={4} />)}
        <path d="M 400 1100 L 680 1100 L 820 1500 L 260 1500 Z" fill="#FFE9B0" opacity={0.28 + 0.03 * Math.sin(f / 9)} />
        <rect data-band="ok" x={150} y={1520} width={780} height={300} rx={10} fill="#9A7A52" stroke={INK} strokeWidth={4} />
        {Array.from({length: 26}).map((_, k) => <line key={k} data-band="ok" x1={170 + k * 29} y1={1535} x2={170 + k * 29 + 8} y2={1805} stroke="#7A5E3C" strokeWidth={4} opacity={0.7} />)}
        {/* the envelope falls from the slot and lands; the letter slides out and unfolds */}
        <g transform={`translate(${540 + 60 * fall + 260 * out} ${lerp(770, 1200, fall) + 60 * out}) rotate(${lerp(-4, 12, fall)})`}>
          <ContactShadow cx={0} cy={60} rx={200} ry={12} opacity={0.3 * fall} />
          <HeldProp f={f} px={(-170) + (340) / 2} py={(-60) + (120)} w={340} h={120} seed={22} kind="rest" sheen={0.16}><rect x={-170} y={-60} width={340} height={120} fill={C.sky} stroke={INK} strokeWidth={5} /></HeldProp>
          <path d="M -170 -60 L 0 10 L 170 -60" fill="none" stroke={INK} strokeWidth={4} />
          <text x={-70} y={40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>WEST PUBLISHING</text>
        </g>
        {out > 0 && (
          <g transform={`translate(${lerp(560, 430, out)} ${lerp(1200, 1080, out)}) rotate(${lerp(10, -4, out)})`}>
            <g transform={`scale(1 ${0.35 + 0.65 * unfold})`}>
              <HeldProp f={f} px={(-150) + (300) / 2} py={(-120) + (250)} w={300} h={250} seed={21} kind="rest" sheen={0.16}><rect x={-150} y={-120} width={300} height={250} fill="#EEF4F8" stroke={INK} strokeWidth={5} /></HeldProp>
              <rect x={-150} y={-120} width={300} height={22} fill="#8FB4C9" />
              <text x={0} y={-70} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>WEST PUBLISHING</text>
              {rows.map((r, i) => <text key={i} x={0} y={-14 + i * 46} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK} opacity={typed[i]}>{r.slice(0, Math.round(r.length * typed[i]))}</text>)}
              <line x1={-120} y1={0} x2={120} y2={0} stroke="#C9D6DE" strokeWidth={2} opacity={1 - unfold} />
            </g>
          </g>
        )}
      </SVG>
    </Frame>
  );
};

/** S9, 11.1 s: on a green-ruled ledger page the price blocks land; the tag hangs reading BID EXEMPTION SOUGHT; a pencil question mark in the margin */
const S9: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const now = drop(f, b(25) + 6, 260, 8);
  const y1 = drop(f, b(26), 280, 9);
  const steps = [0, 1, 2, 3].map((i) => drop(f, b(27) + i * 5, 240, 7));
  const tagIn = ease(f, b(28) - 10, 16);
  const pen = lin(f, b(29) - 4, 40);
  const base = 190;
  const hs = [base * 1.43, base * 1.43 * 1.06, base * 1.43 * 1.06 ** 2, base * 1.43 * 1.06 ** 3, base * 1.43 * 1.06 ** 4];
  const penPath = (t: number) => {
    const a = Math.PI * 2 * Math.min(1, t * 1.3);
    return [405 + 95 * Math.cos(a - Math.PI / 2), 1240 - hs[0] * 0.62 + hs[0] * 0.4 * Math.sin(a - Math.PI / 2)];
  };
  const [px, py] = pen < 0.75 ? penPath(pen) : [lerp(620, 1180, clamp01((pen - 0.75) * 4)), 1100 - 500 * clamp01((pen - 0.75) * 4)];
  return (
    <Frame p={p} z0={1.0} z1={1.05} bg="#E8E6D2"
      overlay={<>
        <Plate text="THE PRICE · PER ALASKANEWS" x={540} y={560} p={win(f, 4, b(26) - 2)} />
        <Plate text="YEAR 1 ABOUT 43% MORE · PER ALASKANEWS" x={540} y={630} p={win(f, b(26) + 4, b(28) - 2)} size={32} />
        <Plate text="+6% A YEAR · PER ALASKANEWS" x={540} y={700} p={win(f, b(27) + 8, b(28) - 2)} />
        <Plate text="BID EXEMPTION SOUGHT · PER ALASKANEWS" size={30} x={540} y={770} p={win(f, b(28) + 4, b(29) - 2)} />
        <Plate text="NO SOURCE WE READ TIES THE RISE TO THE AI" displayLines={['NO SOURCE WE READ', 'TIES THE RISE TO THE AI']} x={540} y={834} p={win(f, b(29) + 4, 1e9)} tone="manila" />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={C.oakD} />
        <rect data-band="ok" x={40} y={200} width={1000} height={1700} fill="#F1EFDA" stroke={INK} strokeWidth={6} />
        {Array.from({length: 40}).map((_, k) => <line key={k} data-band="ok" x1={40} y1={260 + k * 42} x2={1040} y2={260 + k * 42} stroke="#A8C4A0" strokeWidth={2} />)}
        <line data-band="ok" x1={170} y1={200} x2={170} y2={1900} stroke="#D08080" strokeWidth={3} />
        <line data-band="ok" x1={880} y1={200} x2={880} y2={1900} stroke="#A8C4A0" strokeWidth={4} />
        {[0, 1, 2].map((k) => <circle key={k} cx={100} cy={400 + k * 420} r={18} fill="#B9B4A0" stroke={INK} strokeWidth={4} />)}
        <text x={510} y={300} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill="#3F5F45">WESTLAW · 5-YEAR CONTRACT</text>
        <line x1={200} y1={1240} x2={860} y2={1240} stroke={INK} strokeWidth={5} />
        <HeldTravel f={f} x={210} y={700} w={680} h={545} mode="sweep" seed={23}>
        <g>
        <Block x={220} y={1240} w={110} h={base} label="NOW" dy={f < b(25) ? -300 : now} />
        {f >= b(26) - 9 && <Block x={350} y={1240} w={110} h={hs[0]} label="YEAR 1" dy={y1} />}
        {steps.map((d, i) => f >= b(27) + i * 5 - 7 && <Block key={i} x={480 + i * 96} y={1240} w={86} h={hs[i + 1]} label={`Y${i + 2}`} dy={d} />)}
        </g>
        </HeldTravel>
        <line x1={220} y1={1240 - base} x2={460} y2={1240 - base} stroke={INK} strokeWidth={3} strokeDasharray="10 8" opacity={win(f, b(26) + 6, 1e9)} />
        {/* the pencil circles YEAR 1 and leaves a question mark in the margin */}
        {pen > 0 && (
          <g>
            <path d={`M ${405} ${1240 - hs[0] * 1.02} ${Array.from({length: Math.max(2, Math.round(40 * Math.min(1, pen / 0.75)))}).map((_, k, arr) => { const [x, y] = penPath((k / (arr.length - 1)) * Math.min(0.75, pen)); return `L ${x} ${y}`; }).join(' ')}`}
              stroke="#5A5650" strokeWidth={5} fill="none" opacity={0.85} />
            <g transform={`translate(${px} ${py}) rotate(-35)`}>
              <rect x={-8} y={-150} width={16} height={140} rx={4} fill="#E0B33A" stroke={INK} strokeWidth={3} />
              <path d="M -8 -10 L 0 10 L 8 -10 Z" fill="#E8C99A" stroke={INK} strokeWidth={2} />
            </g>
          </g>
        )}
      </SVG>
    </Frame>
  );
};

/** S10, 9.1 s: THE FAIR CASE at the council table: Nauman swings the easel to the members beside the opened parcel, three cards drop onto it */
const S10: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const swing = easeIO(f, 0, 20);
  const cards = [b(31), b(32), b(33)].map((t) => ({y: drop(f, t, 300, 8), on: f >= t - 8}));
  const labels = ['ALREADY IN USE', 'AI TESTED 2 MONTHS', 'POLICY BARS CLIENT SECRETS'];
  return (
    <Frame p={p} z0={1.0} z1={1.05} bg={C.wall}
      overlay={<>
        <Plate text="THE FAIR CASE" x={540} y={560} p={win(f, 4, b(31) - 2)} size={40} />
        <Plate text="ALREADY IN USE" x={540} y={620} p={win(f, b(31) + 2, b(32))} tone="manila" />
        <Plate text="AI TESTED 2 MONTHS" x={540} y={690} p={win(f, b(32) + 2, b(33))} tone="manila" />
        <Plate text="OFFICE POLICY BARS CLIENT SECRETS" displayLines={['OFFICE POLICY BARS', 'CLIENT SECRETS']} size={26} x={300} y={1035} p={win(f, b(33) + 2, 1e9)} tone="manila" />
      </>}>
      <SVG>
        <Council f={f} lit={3} turn={swing} />
        <RenewalParcel f={f} x={200} y={1290} s={0.6} open={1} />
        <Slip x={200} y={1286} s={0.55} />
        <g transform={`rotate(${lerp(25, 0, swing)} 820 1400)`}>
          <Easel f={f} x={820} y={1400} s={0.85} title="THE OFFICE'S CASE" page={1}>
            {cards.map((c, i) => c.on && (
              <g key={i} transform={`translate(0 ${c.y})`}>
                <rect x={-160} y={-520 + i * 96} width={320} height={80} rx={6} fill={C.manila} stroke={INK} strokeWidth={5} />
                <circle cx={0} cy={-512 + i * 96} r={8} fill="#B03A2E" stroke={INK} strokeWidth={3} />
                <text x={0} y={-472 + i * 96} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(24, 300 / (labels[i].length * 0.62))} fill={INK}>{labels[i]}</text>
              </g>
            ))}
          </Easel>
        </g>
        <Suit f={f} x={560} y={1290} s={1.0} seed={21} cues={[b(30), b(31), b(32), b(33)]} coat={C.warmgrey} trousers="#3A3632" longHair reach={0.25 + 0.15 * Math.sin(f / 16)} />
        <Lab text="NAUMAN" x={560} y={1270} size={22} />
      </SVG>
    </Frame>
  );
};

/** S11, 5.6 s: Nauman lifts the easel page to a small Alaska map; a dashed arrow swings to a courthouse beside a capitol */
const S11: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pg = easeIO(f, 0, 18);
  const arrow = easeIO(f, b(34) - 12, 24);
  const fit = {x: 300, y: 640, w: 480};
  const [jx, jy] = akProject(-134.42, 58.3, fit);
  const [ax, ay] = akProject(-149.9, 61.22, fit);
  const cx = ax, cy = ay;
  return (
    <Frame p={p} z0={1.06} z1={1.12} bg={C.wall}
      overlay={<>
        <Plate text="NAUMAN TO THE COUNCIL" x={540} y={560} p={win(f, 4, b(34) - 2)} />
        <Plate text={'"IN LINE WITH OTHER BRANCHES" · NAUMAN'} size={30} x={540} y={1250} p={win(f, b(34) + 8, 1e9)} />
      </>}>
      <SVG>
        <Council f={f} lit={3} />
        <rect x={240} y={580} width={600} height={560} fill={C.paper} stroke={INK} strokeWidth={8} />
        <AlaskaOutline x={fit.x} y={fit.y} w={fit.w} fill="#CFD8B8" stroke={INK} strokeWidth={4} />
        <g transform={`translate(${cx} ${cy})`}>
          <path d="M -60 0 L -60 -48 L -32 -72 L -4 -48 L -4 0 Z" fill={C.cream} stroke={INK} strokeWidth={4} />
          {[-52, -38, -24, -10].map((x) => <rect key={x} x={x} y={-42} width={6} height={36} fill={INK} />)}
          <path d="M 8 0 L 8 -44 L 60 -44 L 60 0 Z" fill={C.cream} stroke={INK} strokeWidth={4} />
          <path d="M 4 -44 L 34 -68 L 64 -44 Z" fill={C.cream} stroke={INK} strokeWidth={4} />
        </g>
        <Lab text="COURTS" x={cx} y={cy + 40} size={18} />
        {pg < 1 && (
          <g transform={`translate(240 580) scale(1 ${1 - pg})`}>
            <rect x={0} y={0} width={600} height={560} fill="#EDE4CF" stroke={INK} strokeWidth={8} />
            <text x={300} y={120} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>THE OFFICE'S CASE</text>
          </g>
        )}
        {arrow > 0 && (
          <path d={`M ${jx} ${jy} Q ${lerp(jx, (jx + cx) / 2, arrow)} ${lerp(jy, Math.min(jy, cy) - 160, arrow)} ${lerp(jx, cx + 10, arrow)} ${lerp(jy, cy - 90, arrow)}`}
            stroke={INK} strokeWidth={10} fill="none" strokeDasharray="22 14" strokeLinecap="round" />
        )}
        <circle cx={jx} cy={jy} r={14} fill={C.manila} stroke={INK} strokeWidth={4} />
        <Lab text="LEGISLATURE" x={jx - 40} y={jy + 46} size={18} />
        <Suit f={f} x={870} y={1290} s={0.95} seed={21} cues={[b(49), b(34)]} coat={C.warmgrey} trousers="#3A3632" longHair reach={0.4 + 0.5 * arrow} facing={-1} />
      </SVG>
    </Frame>
  );
};

/** S12, 8.5 s: from above, fifteen attorneys at one long desk, four more roll in at a second; a clock sweeps */
const S12: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const in2 = ease(f, b(48) - 8, 18);
  const fast = 1 + 1.5 * ease(f, b(36) - 4, 14);
  const sweep = f * 6 * fast;
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.12, 1.0, easeIO(ff, 0, p.dur)), fx: 540, fy: 960})} bg="#B9AE98"
      overlay={<>
        <Plate text="15 ATTORNEYS · PER ALASKANEWS" x={540} y={580} p={win(f, 4, b(36) - 2)} />
        <Plate text="+4 VICTIMS' RIGHTS · PER ALASKANEWS" x={540} y={660} p={win(f, b(48) + 4, b(36) - 2)} />
        <Plate text={'"TIGHT LEGISLATIVE TIMELINES" · NAUMAN, PER ALASKANEWS'} displayLines={['"TIGHT LEGISLATIVE TIMELINES"', 'NAUMAN, PER ALASKANEWS']} x={540} y={580} p={win(f, b(36) + 4, 1e9)} size={32} />{/* plate-overlap-ok: 15 ATTORNEYS retires at b(36)-2, this lands at b(36)+4 */}
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#B9AE98" />
        {Array.from({length: 30}).map((_, k) => <rect key={k} data-band="ok" x={-80 + (k % 6) * 210} y={-80 + Math.floor(k / 6) * 420} width={200} height={410} fill="#C4BAA4" opacity={0.5} />)}
        <g transform="translate(860 300)">
          <circle r={90} fill={C.cream} stroke={INK} strokeWidth={8} />
          {Array.from({length: 12}).map((_, k) => <line key={k} x1={0} y1={-70} x2={0} y2={-80} stroke={INK} strokeWidth={5} transform={`rotate(${k * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-66} stroke={INK} strokeWidth={6} transform={`rotate(${sweep})`} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={-44} stroke={INK} strokeWidth={9} transform={`rotate(${sweep / 12 + 40})`} strokeLinecap="round" />
        </g>
        <HeldTravel f={f} x={80} y={760} w={920} h={160} mode="shadow" seed={24}><rect x={80} y={760} width={920} height={160} rx={10} fill={C.oak} stroke={INK} strokeWidth={6} /></HeldTravel>
        {Array.from({length: 15}).map((_, i) => {
          const row = i < 8 ? 0 : 1;
          const col = row === 0 ? i : i - 8;
          const x = row === 0 ? 140 + col * 115 : 197 + col * 115;
          const y = row === 0 ? 700 : 1000;
          return (
            <g key={i}>
              <rect x={x - 34} y={row === 0 ? 772 : 862} width={68} height={44} rx={4} fill={C.paper} stroke={INK} strokeWidth={3} />
              <g transform={row === 1 ? `translate(${x} ${y}) rotate(180) translate(${-x} ${-y})` : undefined}>
                <Worker f={f} x={x} y={y} s={0.95} seed={i} speed={fast} coat={['#5E6E7A', '#6E5A4E', '#4E5E4A', '#7A6A5A'][i % 4]} />
              </g>
            </g>
          );
        })}
        <rect x={300} y={1150} width={480} height={110} rx={10} fill={C.oak} stroke={INK} strokeWidth={6} />
        {Array.from({length: 4}).map((_, i) => (
          <g key={i} transform={`translate(${lerp(-500 - i * 60, 0, in2)} 0)`}>
            <Worker f={f} x={360 + i * 120} y={1100} s={0.95} seed={i + 20} speed={fast} coat="#5A4E6E" />
          </g>
        ))}
        <rect data-band="ok" x={120} y={1520} width={840} height={360} rx={30} fill="#8E5A4A" stroke={INK} strokeWidth={5} />
        <rect data-band="ok" x={150} y={1550} width={780} height={300} rx={22} fill="none" stroke="#B98A6A" strokeWidth={6} strokeDasharray="20 12" />
        {Array.from({length: 7}).map((_, k) => <rect key={k} data-band="ok" x={190} y={1590 + k * 36} width={700} height={14} rx={7} fill={k % 2 ? '#A86E58' : '#6E3E32'} opacity={0.8} />)}
        <ellipse cx={540} cy={860} rx={520} ry={150} fill="#FFF6D8" opacity={0.14} />
        <g transform={`translate(840 ${720 - 6 * Math.min(6, Math.floor(f / 20))})`}>{Array.from({length: Math.min(8, 2 + Math.floor(f / 20))}).map((_, k) => <rect key={k} x={0} y={-k * 12} width={120} height={12} fill={k % 2 ? C.manila : C.manilaL} stroke={INK} strokeWidth={2} />)}</g>
      </SVG>
    </Frame>
  );
};

/** S13, 5.3 s: the chair raises OBJECTION FOR DISCUSSION, Nauman presents in open session, the chair lowers it and the rail lights for the roll */
const S13: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const up = ease(f, 0, 12) * (1 - easeIO(f, b(39) - 4, 14));
  const swingUp = interpolate(f, [2, 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.5, -0.45, 0.35, 1.5)});
  const swingDn = easeIO(f, b(39) - 4, 14);
  const ang = lerp(lerp(150, -6, swingUp), 90, swingDn);
  const pg = easeIO(f, b(38) - 6, 18);
  const railLit = ease(f, b(39), 12);
  return (
    <Frame p={p} z0={1.04} z1={1.08} bg={C.wall}
      overlay={<>
        <Plate text="THE CHAIR · OBJECTION FOR DISCUSSION" size={30} x={540} y={560} p={win(f, 4, b(38) - 2)} />
        <Plate text="NAUMAN PRESENTS · OPEN SESSION" x={540} y={630} p={win(f, b(38) + 2, b(39) - 2)} />
        <Plate text="ROLL CALL" x={540} y={700} p={win(f, b(39) + 4, 1e9)} />
      </>}>
      <SVG>
        <Council f={f} lit={3} />
        <Suit f={f} x={300} y={1240} s={0.95} seed={31} cues={[b(37), b(39)]} coat={C.charcoal} trousers="#2E2C2A" reach={0.3 + 0.6 * up} face />
        {swingDn < 0.95 && <g opacity={1 - swingDn} transform={`translate(422 1052) rotate(${ang}) translate(0 -150)`}>
          <rect x={-6} y={0} width={12} height={160} fill={C.oakD} stroke={INK} strokeWidth={3} />
          <rect x={-130} y={-80} width={260} height={90} rx={6} fill={C.cream} stroke={INK} strokeWidth={5} />
          {Math.abs(ang) < 60 && <text x={0} y={-42} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>OBJECTION FOR</text>}
          {Math.abs(ang) < 60 && <text x={0} y={-12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>DISCUSSION</text>}
        </g>}
        <Lab text="HANNAN · CHAIR" x={300} y={1270} size={22} />
        <Easel f={f} x={820} y={1220} s={0.7} title="WESTLAW CONTRACT" page={pg} />
        {pg > 0.6 && <Lab text="AI TOOLS INCLUDED" x={820} y={985} size={20} />}
        <Suit f={f} x={620} y={1240} s={0.85} seed={21} cues={[b(38)]} coat={C.warmgrey} trousers="#3A3632" longHair reach={0.3 + 0.5 * pg} />
        <Lab text="NAUMAN" x={620} y={1270} size={22} />
        <g transform="translate(540 1505)">
          <Toggles f={f} x={0} y={0} s={0.7} yea={Array.from({length: 8}).map(() => 0)} label={false} />
          <rect x={-300} y={-28} width={600} height={6} fill="#FFE9A0" opacity={0.8 * railLit} />
        </g>
      </SVG>
    </Frame>
  );
};

/** S14, 8.5 s: THE SPLIT under one even light: the office side and the council side, a plain table edge between */
const S14: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const split = easeIO(f, 0, 18);
  const turn = easeIO(f, b(41) - 8, 18);
  const folder = easeIO(f, b(42) - 4, 14);
  const noteLift = 30 * Math.sin(Math.PI * turn);
  return (
    <Frame p={p} z0={1.0} z1={1.04} bg={C.wall}
      overlay={<>
        <Plate text="OFFICE POLICY · VENDOR'S WORD" x={540} y={560} p={win(f, 6, b(41) - 2)} tone="manila" />
        <Plate text="VENDOR'S PROMISE · OFFICE'S POLICY" x={540} y={640} p={win(f, b(41) + 2, b(42) - 2)} tone="sky" />
        <Plate text="THE VOTE · THE CONTRACT, NOT THE RULES" size={30} x={540} y={720} p={win(f, b(42) + 4, 1e9)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={1300} fill={C.wall} />
        <LightBank x={60} y={40} w={460} lit={3} f={f} />
        <LightBank x={560} y={40} w={460} lit={3} f={f + 3} />
        {/* office side (left) */}
        <g opacity={0.4 + 0.6 * split}>
          <RainWindow f={f} x={60} y={180} w={300} h={360} seed={8} />
          <rect data-band="ok" x={-80} y={1120} width={620} height={900} fill={C.oak} />
          {Array.from({length: 9}).map((_, k) => <line key={k} data-band="ok" x1={-80} y1={1160 + k * 46} x2={540} y2={1160 + k * 46} stroke={C.oakD} strokeWidth={4} opacity={0.55} />)}
          <ellipse data-band="ok" cx={280} cy={1300} rx={300} ry={130} fill="#FFF1C8" opacity={0.32} />
          <ellipse data-band="ok" cx={280} cy={1300} rx={190} ry={80} fill="#FFF6DC" opacity={0.3} />
          <ellipse data-band="ok" cx={150} cy={1320} rx={120} ry={22} fill={INK} opacity={0.22} />
          <ellipse data-band="ok" cx={350} cy={1318} rx={90} ry={16} fill={INK} opacity={0.22} />
          <line x1={-80} y1={1120} x2={540} y2={1120} stroke={INK} strokeWidth={5} />
          <RenewalParcel f={f} x={130} y={1250} s={0.4} open={1} />
          <Slip x={130} y={1246} s={0.38} />
          <HeldProp f={f} px={(150) + (200) / 2} py={(980) + (130)} w={200} h={130} seed={25} kind="rest" sheen={0.16}><rect x={150} y={980} width={200} height={130} rx={6} fill={C.manila} stroke={INK} strokeWidth={5} /></HeldProp>
          <text x={250} y={1054} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>OFFICE POLICY</text>
          <rect x={360} y={930 - noteLift} width={170} height={110} fill="#EEF4F8" stroke={INK} strokeWidth={4} />
          <rect x={360} y={930 - noteLift} width={170} height={14} fill="#8FB4C9" />
          <text x={445} y={976 - noteLift} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>INPUTS NOT USED</text>
          <text x={445} y={1000 - noteLift} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>FOR TRAINING</text>
          <Tabby f={f} x={330} y={1300} s={0.45} emotion="steady" cues={[b(41)]} />
        </g>
        {/* council side (right) */}
        <g opacity={0.4 + 0.6 * split}>
          <rect data-band="ok" x={540} y={1120} width={620} height={900} fill={C.moss} />
          {Array.from({length: 6}).map((_, k) => <rect key={k} data-band="ok" x={560} y={1150 + k * 64} width={580} height={22} rx={11} fill="#2E4430" opacity={0.35} />)}
          <ellipse data-band="ok" cx={830} cy={1250} rx={300} ry={130} fill="#FFF1C8" opacity={0.28} />
          <ellipse data-band="ok" cx={830} cy={1250} rx={180} ry={70} fill="#FFF6DC" opacity={0.26} />
          <ellipse data-band="ok" cx={850} cy={1140} rx={330} ry={26} fill={INK} opacity={0.25} />
          {[0, 1, 2, 3].map((i) => <Suit key={i} f={f} x={620 + i * 118} y={1060} s={0.82} seed={40 + i} face coat={i % 2 ? C.charcoal : C.warmgrey} gain={0.8} cues={[b(42) + i * 6]} />)}
          <path d="M 540 930 L 1140 930 L 1160 1120 L 540 1120 Z" fill={C.roak} stroke={INK} strokeWidth={5} />
          <g transform="translate(830 1000)"><Toggles f={f} x={0} y={0} s={0.34} yea={Array.from({length: 8}).map(() => 1)} label={false} /></g>
          {folder > 0.02 && <rect x={lerp(1500, 640, folder)} y={1000} width={380} height={116} rx={4} fill={C.manilaL} stroke={INK} strokeWidth={5} transform={`rotate(${-12 * (1 - folder)} 830 1060)`} />}
          {folder > 0.6 && <text x={830} y={1086} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>5-YEAR CONTRACT</text>}
        </g>
        {/* the plain table edge between */}
        <rect data-band="ok" x={528} y={-80} width={24} height={2100} fill={C.oakD} stroke={INK} strokeWidth={4} />
      </SVG>
    </Frame>
  );
};

/** S15, 3.5 s + tail: the toggles at 8 YEAS · 0 NAYS, the record strip unfolds its last line, the opened parcel settles beside it */
const S15: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tally = ease(f, 2, 10);
  const unfold = easeIO(f, b(44) - 4, 22);
  const settle = drop(f, 10, 620, 10);
  return (
    <Frame p={p} z0={1.04} z1={1.0}
      overlay={<>
        <Plate text="8 YEAS · 0 NAYS" x={540} y={560} p={win(f, 4, b(44) - 2)} size={40} />
        <Plate text={'"HEARING AND SEEING NONE" · THE CHAIR'} displayLines={['"HEARING AND SEEING NONE"', 'THE CHAIR · THE MEETING RECORD']} x={540} y={660} p={win(f, b(44) + 18, 1e9)} size={32} />
      </>}>
      <SVG>
        <Office f={f} deskY={1180} lit={3} near="pencils" />
        <g transform={`translate(${-60 * unfold} ${-30 * unfold})`}><RecordStrip f={f} x={800} y={1290} s={0.85 + 0.12 * unfold} feed={1} unfold={unfold} glow={win(f, b(44), b(44) + 50)} /></g>
        <g transform={`translate(${lerp(-800, 330, easeIO(f, 0, 14))} 1010)`}><Toggles f={f} x={0} y={0} s={0.66} yea={Array.from({length: 8}).map(() => 1)} label={false} tally={tally} /></g>
        <g transform={`translate(0 ${settle})`}>
          <RenewalParcel f={f} x={300} y={1300} s={0.62} open={1} cues={[4, 16, b(45) + 4]} />
          <Slip x={300} y={1296} s={0.55} />
        </g>
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9, 10: S10, 11: S11, 12: S12, 13: S13, 14: S14, 15: S15};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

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

export const ep1202Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1202Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1202: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 9.82, 17.12, 24.18, 30.72, 39.3, 46.3, 59.68, 67.44, 78.56, 87.64, 93.26, 101.8, 107.12, 115.66, 121.12].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.sage}}>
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
