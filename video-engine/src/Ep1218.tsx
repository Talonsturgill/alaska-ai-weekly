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
import {Dotty} from './lib/permit';
import {CashBlock} from './lib/grid';
import {Odometer} from './lib/sonar';
import {ScalePans} from './lib/fiber';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1218Ids';

// The Blank Row, 2026-12-18. art_direction.json rev 3. On December 11th Alaska's DMV issued ITB 2027-0200-0183 for an online
// driver knowledge test. The bid counts 8,939 online tests in 2025 (7,191 in 2024), no cost to the State, requires a control
// image and random photos compared automatically for a change in who's taking the test; first flag a warning, the applicant is
// told a second infraction means automatic failure. In 35 pages it sets no accuracy standard and doesn't say whether a person
// reviews a flag. DOTTY stands in one hard pendant cone: the light reaches her two penalty rows (tomato type) and stops short of
// ACCURACY and the review row, which sit past the pool's edge, lit only by a silver cursor. Slate means only the blank.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1B1A22', dark: '#2A1E16', darkL: '#3A2B20', blind: '#8A7A62', walnut: '#6B4A30', walnutD: '#4A3426', walnutL: '#8A6444',
  mustard: '#C99A2E', ivory: '#EDE6D3', paper: '#FFFDF4', paperS: '#E5DCC3', paperD: '#C9BD9D', gun: '#5B6168', gunD: '#3D4248', gunL: '#8A9096',
  tomato: '#D9482B', tomatoD: '#A8331C', slate: '#3E4A57', field: '#1C2127', cursor: '#E8ECF0', graphite: '#4B4A48', birch: '#C8A878', birchD: '#9C7F55',
  lamp: '#FFE7B0', lampD: '#F2C46A', green: '#5E8A5A',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: ivory card, ink type, one weight, sized to its string by arithmetic. */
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
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={dark ? C.field : C.ivory} stroke={dark ? C.cursor : INK} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={dark ? C.cursor : INK}>{l}</text>
      ))}
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, grade = {}, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 6 * Math.sin(p.f / 110), fy: 960};
  const zz = Math.max(1, c.z);
  const fx = Math.max(540 / zz, Math.min(1080 - 540 / zz, c.fx)), fy = Math.max(960 / zz, Math.min(1920 - 960 / zz, c.fy));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: C.dark}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - fx * zz}px, ${960 - fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        {children}
      </div>
      {overlay && <SVG>{overlay}</SVG>}
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <g data-band="ok">
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.ivory} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.ivory}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.06} vignette={grade.vignette ?? 0.3} grain={0.05} warmth={grade.warmth ?? 0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the room: one hard pendant cone
const POOL = {cx: 540, cy: 1150, rx: 470, ry: 150};
const MAGX = 760, MAGY = 720;
/** umber dark, a drawn linen blind, the pendant and its hard cone, the walnut table and the oilcloth only inside the pool. */
const Room: React.FC<{f: number; lamp?: number; id?: string}> = ({f, lamp = 1, id = 'rm'}) => {
  const fl = 1 + 0.015 * Math.sin(f / 7) * Math.sin(f / 13);
  const L = lamp * fl;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.lamp} stopOpacity={0.55 * L} />
          <stop offset="1" stopColor={C.lamp} stopOpacity={0.08 * L} />
        </linearGradient>
        <radialGradient id={`${id}pool`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.lamp} stopOpacity={0.5 * L} />
          <stop offset="0.85" stopColor={C.lamp} stopOpacity={0.18 * L} />
          <stop offset="1" stopColor={C.lamp} stopOpacity={0} />
        </radialGradient>
        <pattern id={`${id}check`} width="56" height="56" patternUnits="userSpaceOnUse">
          <rect width="56" height="56" fill={C.ivory} />
          <rect width="28" height="28" fill={C.mustard} opacity={0.75} />
          <rect x="28" y="28" width="28" height="28" fill={C.mustard} opacity={0.75} />
          <rect x="28" width="28" height="28" fill={C.mustard} opacity={0.32} />
          <rect y="28" width="28" height="28" fill={C.mustard} opacity={0.32} />
        </pattern>
        <clipPath id={`${id}pc`}><ellipse cx={POOL.cx} cy={POOL.cy} rx={POOL.rx} ry={POOL.ry} /></clipPath>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill={C.dark} />
      {/* the drawn linen blind, at a quarter in the dark */}
      <g opacity={0.25}>
        <rect x={150} y={260} width={780} height={560} rx={8} fill={C.blind} stroke={INK} strokeWidth={6} />
        {Array.from({length: 9}).map((_, i) => <line key={i} x1={160} x2={920} y1={320 + i * 58} y2={320 + i * 58} stroke={INK} strokeWidth={3} opacity={0.5} />)}
      </g>
      {/* the table */}
      <rect x={-40} y={1000} width={1160} height={920} fill={C.walnutD} />
      <rect x={-40} y={1000} width={1160} height={18} fill={C.walnut} opacity={0.6} />
      {/* oilcloth only inside the pool */}
      <g clipPath={`url(#${id}pc)`}>
        <g transform={`translate(0 ${POOL.cy}) scale(1 0.34) translate(0 ${-POOL.cy})`}>
          <rect x={0} y={POOL.cy - 600} width={1080} height={1200} fill={`url(#${id}check)`} />
        </g>
      </g>
      <ellipse cx={POOL.cx} cy={POOL.cy} rx={POOL.rx} ry={POOL.ry} fill={`url(#${id}pool)`} />
      <ellipse cx={POOL.cx} cy={POOL.cy} rx={POOL.rx} ry={POOL.ry} fill="none" stroke={C.dark} strokeWidth={14} opacity={0.5} />
      {/* the cone */}
      <path d={`M470 250 L600 250 L${POOL.cx + POOL.rx} ${POOL.cy} L${POOL.cx - POOL.rx} ${POOL.cy} Z`} fill={`url(#${id}cone)`} />
      {/* the pendant */}
      <line x1={540} y1={0} x2={540} y2={170} stroke={INK} strokeWidth={6} />
      <path d="M470 250 Q470 180 540 168 Q610 180 610 250 Z" fill={C.gun} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M484 240 Q490 196 530 184" fill="none" stroke={C.gunL} strokeWidth={5} strokeLinecap="round" opacity={0.7} />
      <ellipse cx={540} cy={252} rx={58} ry={12} fill={C.lamp} opacity={0.9 * L} />
      <circle cx={540} cy={258} r={14} fill="#FFFFFF" opacity={0.85 * L} />
    </g>
  );
};

/** the gunmetal magnifier with a walnut grip, drawn at its glass centre. */
const Mag: React.FC<{x: number; y: number; s?: number; rot?: number; glint?: number}> = ({x, y, s = 1, rot = -20, glint = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-13} y={62} width={26} height={120} rx={12} fill={C.walnut} stroke={INK} strokeWidth={5} />
    <rect x={-9} y={52} width={18} height={18} fill={C.gunD} stroke={INK} strokeWidth={4} />
    <circle r={66} fill="#FFFFFF" fillOpacity={0.16} stroke={C.gun} strokeWidth={14} />
    <circle r={66} fill="none" stroke={INK} strokeWidth={4} />
    <circle r={52} fill="none" stroke={INK} strokeWidth={3} opacity={0.5} />
    <path d="M-38 -30 Q-20 -48 6 -50" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.6 + 0.4 * glint} />
  </g>
);

const ROWS = ['1ST FLAG', '2ND INFRACTION', 'ACCURACY', 'PERSON REVIEWS A FLAG'];
/** Dotty with her penalty rows inked tomato and the rows past the pool's edge in the dark. `dark` 0..1 is how far the pool's edge
 * has fallen across rows 3-4; the cursor in the recessed ACCURACY field is the only light there. Drawn in her own frame so it sways with her. */
const DottyLit: React.FC<{x: number; y: number; f: number; scale?: number; mood?: React.ComponentProps<typeof Dotty>['mood']; armR?: number; armL?: number; lean?: number; dark?: number;
  cursor?: boolean; mag?: React.ReactNode; look?: number; glow?: number; id?: string; sq?: number}> =
({x, y, f, scale = 1, mood = 'proud', armR = 12, armL = 12, lean = 0, dark = 1, cursor = true, mag, look = 0, glow = 0, id = 'dl', sq = 0}) => {
  const blink = Math.floor(f / 15) % 2 === 0;
  const inner = (
    <g>
      <defs>
        <linearGradient id={`${id}edge`} gradientUnits="userSpaceOnUse" x1="0" y1="-262" x2="0" y2="-206">
          <stop offset="0" stopColor={C.dark} stopOpacity={0} />
          <stop offset="1" stopColor={C.dark} stopOpacity={0.72 * dark} />
        </linearGradient>
      </defs>
      <text x={-104} y={-340 + 26} fontFamily={MONO} fontWeight={800} fontSize={19} fill={C.tomato}>WARNING</text>
      <text x={-104} y={-280 + 26} fontFamily={MONO} fontWeight={800} fontSize={19} fill={C.tomato}>AUTOMATIC FAIL</text>
      {glow > 0 && <rect x={-120} y={-346} width={240} height={124} rx={8} fill={C.lamp} opacity={0.3 * glow} />}
      <rect x={-116} y={-216} width={232} height={30} rx={5} fill={C.field} stroke={INK} strokeWidth={3.4} />
      <rect x={-112} y={-212} width={224} height={5} rx={2} fill="#000" opacity={0.45} />
      {[-60, 40].map((wx, i) => <rect key={i} x={wx} y={-152} width={50} height={22} rx={4} fill={C.field} stroke={C.slate} strokeWidth={3} />)}
      <rect x={-118} y={-262} width={236} height={222} fill={`url(#${id}edge)`} />
      <rect x={-146} y={-206} width={292} height={166} fill={C.dark} opacity={0.6 * dark} />
      <text x={-60 + 25} y={-136} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={C.slate} opacity={0.4 + 0.6 * (1 - dark)}>YES</text>
      <text x={40 + 25} y={-136} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={C.slate} opacity={0.4 + 0.6 * (1 - dark)}>NO</text>
      {cursor && blink && <rect x={-104} y={-210} width={12} height={20} fill={C.cursor} />}
      {cursor && blink && <rect x={-110} y={-214} width={24} height={28} fill={C.cursor} opacity={0.18} />}
    </g>
  );
  return <Dotty x={x} y={y} f={f} scale={scale} mood={mood} armR={armR} armL={armL} lean={lean} look={look} labels={ROWS} holdR={mag} id={id} band={C.mustard} art={inner} sq={sq} />;
};

/** the lens view: the world inside a 900 px gunmetal ring at y880, umber dark outside it. */
const LENS = {cx: 540, cy: 880, r: 450};
const LensView: React.FC<{id: string; k?: number; children: React.ReactNode}> = ({id, k = 1, children}) => (
  <g>
    <defs><clipPath id={`${id}lc`}><circle cx={LENS.cx} cy={LENS.cy} r={LENS.r * k} /></clipPath></defs>
    <rect x={0} y={0} width={1080} height={1920} fill={C.dark} />
    <g clipPath={`url(#${id}lc)`}>{children}</g>
    <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r * k + 18} fill="none" stroke={C.gun} strokeWidth={40} />
    <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r * k + 38} fill="none" stroke={INK} strokeWidth={6} />
    <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r * k - 2} fill="none" stroke={INK} strokeWidth={5} />
    <path d={`M${LENS.cx - 300 * k} ${LENS.cy - 300 * k} A ${LENS.r * k} ${LENS.r * k} 0 0 1 ${LENS.cx + 60 * k} ${LENS.cy - 446 * k}`} fill="none" stroke="#FFFFFF" strokeWidth={8} opacity={0.35} />
  </g>
);

/** a paper sheet in the pool, ruled lines, optional graph ruling. */
const Sheet: React.FC<{x: number; y: number; w?: number; h?: number; rot?: number; graph?: boolean; header?: string; children?: React.ReactNode}> =
({x, y, w = 860, h = 1000, rot = 0, graph = false, header, children}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-w / 2 + 10} y={-h / 2 + 12} width={w} height={h} rx={8} fill="#000" opacity={0.3} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={C.paper} stroke={INK} strokeWidth={6} />
    {graph && Array.from({length: Math.floor(w / 40)}).map((_, i) => <line key={`v${i}`} x1={-w / 2 + 40 * (i + 1)} x2={-w / 2 + 40 * (i + 1)} y1={-h / 2} y2={h / 2} stroke="#9DB3C2" strokeWidth={1.4} opacity={0.6} />)}
    {graph && Array.from({length: Math.floor(h / 40)}).map((_, i) => <line key={`h${i}`} y1={-h / 2 + 40 * (i + 1)} y2={-h / 2 + 40 * (i + 1)} x1={-w / 2} x2={w / 2} stroke="#9DB3C2" strokeWidth={1.4} opacity={0.6} />)}
    {header && <text x={-w / 2 + 40} y={-h / 2 + 70} fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>{header}</text>}
    {children}
  </g>
);

/** a sketched applicant at a laptop, pencil line-art. */
const Sketch: React.FC<{x: number; y: number; s?: number; face?: number; brow?: number; sink?: number}> = ({x, y, s = 1, face = 0, brow = 0, sink = 0}) => (
  <g transform={`translate(${x} ${y + sink * 20}) scale(${s})`} fill="none" stroke={C.graphite} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
    <circle cx={0} cy={-150} r={52} />
    {face === 0 ? <path d="M-18 -158 L-18 -150 M18 -158 L18 -150 M-16 -126 Q0 -116 16 -126" /> : <path d="M-22 -160 L-10 -156 M10 -156 L22 -160 M-14 -122 L14 -128 M-30 -186 Q0 -214 30 -186" />}
    <path d={`M-30 ${-180 - brow * 10} L-8 ${-184 - brow * 14} M8 ${-184 - brow * 14} L30 ${-180 - brow * 10}`} />
    <path d="M-70 40 Q-70 -80 0 -92 Q70 -80 70 40" />
    <path d="M-150 40 L150 40 M-110 40 L-80 -40 L80 -40 L110 40" />
  </g>
);

const PhotoCard: React.FC<{x: number; y: number; rot?: number; s?: number; alt?: number}> = ({x, y, rot = 0, s = 1, alt = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-44} y={-54} width={88} height={108} rx={6} fill={C.paper} stroke={INK} strokeWidth={4} />
    <g fill="none" stroke={C.graphite} strokeWidth={3.4} strokeLinecap="round">
      <circle cx={0} cy={-10} r={alt > 0.5 ? 20 : 24} />
      {alt > 0.5 ? <path d="M-22 -30 Q0 -44 22 -30 M-8 2 L8 -2" /> : <path d="M-8 -14 L-8 -10 M8 -14 L8 -10 M-8 2 Q0 8 8 2" />}
      <path d="M-30 44 Q0 14 30 44" />
    </g>
  </g>
);

/** a measuring stick standing on its foot. `marks` draws the two tomato marks. */
const Stick: React.FC<{x: number; y: number; s?: number; marks?: number; bare?: boolean; face?: boolean; f: number}> = ({x, y, s = 1, marks = 0, bare = false, face = false, f}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${1.2 * Math.sin(f / 31)})`}>
    <ContactShadow cx={0} cy={4} rx={60} ry={10} opacity={0.4} blur={6} />
    <rect x={-34} y={-640} width={68} height={640} rx={8} fill={bare ? C.slate : C.birch} stroke={INK} strokeWidth={6} />
    {!bare && Array.from({length: 15}).map((_, i) => <line key={i} x1={-34} x2={i % 3 === 0 ? 4 : -12} y1={-40 - i * 40} y2={-40 - i * 40} stroke={INK} strokeWidth={4} />)}
    {!bare && marks > 0 && (
      <g opacity={clamp01(marks * 2)}>
        <rect x={-38} y={-470} width={76} height={18} fill={C.tomato} stroke={INK} strokeWidth={3} />
        <text x={50} y={-454} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.tomato}>WARNING</text>
      </g>
    )}
    {!bare && marks > 1 && (
      <g opacity={clamp01((marks - 1) * 2)}>
        <rect x={-38} y={-590} width={76} height={18} fill={C.tomato} stroke={INK} strokeWidth={3} />
        <text x={50} y={-574} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.tomato}>AUTOMATIC FAIL</text>
      </g>
    )}
    {face && (
      <g>
        <circle cx={-12} cy={-360} r={5} fill={C.cursor} />
        <circle cx={12} cy={-360} r={5} fill={C.cursor} />
        <path d="M-10 -336 L10 -336" stroke={C.cursor} strokeWidth={4} strokeLinecap="round" />
      </g>
    )}
  </g>
);

// ------------------------------------------------------------------ S1: the hook, Dotty in the cone, crane down and push through the glass
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lift = ease(f, 0, 14);
  const push = easeIO(f, b(2) - 8, 26);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, b(2))) * lerp(1, 4.2, push), fx: lerp(540, MAGX, push), fy: lerp(980, MAGY, push)});
  const mag = <Mag x={-10} y={-60} s={1.1} rot={-40 + 10 * lift} glint={lift} />;
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={545} size={40} displayLines={['YOUR PENALTY IS SPELLED OUT.', "ONE ROW ISN'T."]} p={plateSeq(f, [b(1), b(2)], 0)} />
      <Plate x={540} y={1240} size={32} text="ALASKA DMV BID · ISSUED DECEMBER 11TH" p={plateSeq(f, [b(1), b(2)], 1)} />
      {push > 0.6 && <rect x={0} y={0} width={1080} height={1920} fill={C.dark} opacity={(push - 0.6) * 2.2} />}
    </>}>
      <SVG>
        <Room f={f} id="r1" />
        <DottyLit x={540} y={1240} f={f} scale={1.15} armR={lerp(12, 120, lift) + 4 * Math.sin(f / 19)} mag={mag} mood="proud" id="d1" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: inside the lens, the count, the brick, a blink in the dark
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k = ease(f, 0, 12);
  const roll = easeIO(f, 0, Math.max(10, b(4)));
  const v = f < b(4) ? lerp(7191, 8939, roll) : 8939;
  const stack = easeIO(f, b(5), 40);
  const slip = clamp01((f - b(6)) / 6) * (1 - clamp01((f - b(6) - 22) / 6));
  const T = [b(3), b(4), b(5), b(6)];
  return (
    <Frame p={p} z0={1.0} z1={1.04} grade={{vignette: 0.25}} overlay={<>
      <Plate x={540} y={1240} size={34} text="UP FROM 7,191 IN 2024" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={28} text="8,939 ONLINE TESTS IN 2025 · PER THE STATE'S BID" maxW={1040} p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={30} text="A WAY TO TEST AT HOME · NO COST TO THE STATE" maxW={1040} p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={30} dark text="PAST THE LAMP'S EDGE" p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <LensView id="l2" k={k}>
          <g transform={`translate(${-slip * 700} 0)`}>
            <rect x={0} y={0} width={1080} height={1920} fill={C.lamp} opacity={0.25} />
            <Sheet x={540} y={900} w={1000} h={1100}>
              <text x={0} y={-360} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={36} fill={INK}>STATE OF ALASKA · DMV</text>
              <text x={0} y={-300} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={C.graphite}>INVITATION TO BID</text>
              <line x1={-330} x2={330} y1={-270} y2={-270} stroke={INK} strokeWidth={4} />
              {[0, 1, 2].map((i) => <rect key={i} x={-300} y={240 + i * 34} width={600 - i * 120} height={12} rx={5} fill={C.graphite} opacity={0.3} />)}
            </Sheet>
            <g transform={`translate(0 ${-12 * settle(f, b(4), 1, 6)})`}><Odometer x={300} y={830} value={v} digits={4} size={130} fg={C.ink} bg={C.ivory} id="od2" /></g>
            {f >= b(5) - 6 && (
              <g opacity={clamp01((f - b(5) + 6) / 6)}>
                <CashBlock x={380} y={1180} f={f} scale={1.35} band="STATE" emotion="smug" knock={settle(f, b(5) + 10, 0.6)} />
                {Array.from({length: Math.round(stack * 7)}).map((_, i) => (
                  <rect key={i} x={590} y={1170 - i * 22} width={260} height={20} rx={3} fill={C.paper} stroke={INK} strokeWidth={3} />
                ))}
              </g>
            )}
          </g>
          {slip > 0 && (
            <g transform={`translate(${(1 - slip) * 700} 0)`}>
              <rect x={0} y={0} width={1080} height={1920} fill={C.dark} />
              <rect x={240} y={820} width={600} height={90} rx={10} fill={C.field} stroke={INK} strokeWidth={6} />
              <rect x={280} y={838} width={30} height={54} fill={C.cursor} opacity={Math.floor(f / 6) % 2 ? 1 : 0.2} />
              <Stick x={900} y={1250} s={0.9} bare f={f} />
            </g>
          )}
        </LensView>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: page 13, the requirements as line-art
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const wipe = ease(f, 0, 12);
  const frame = ease(f, b(7) + 4, 10);
  const pops = [0, 1, 2].map((i) => ease(f, b(8) + i * 8, 14));
  const scaleK = ease(f, b(9), 14);
  const swap = clamp01((f - b(10)) / 12);
  const tilt = lerp(0, 0.6, easeIO(f, b(10) + 6, 16)) + settle(f, b(10) + 22, 0.08);
  const T = [b(7), b(8), b(9), b(10)];
  return (
    <Frame p={p} z0={1.0} z1={1.05} overlay={<>
      <Plate x={540} y={1240} size={32} text="THE BID REQUIRES · CONTROL IMAGE CAPTURE" maxW={1040} p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={34} text="RANDOM PHOTOS DURING THE TEST" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={30} text="AUTOMATED FACE MATCHING · VENDOR NOT YET CHOSEN" maxW={1040} p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={32} text="A CHANGE IN WHO'S TAKING THE TEST" p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <LensView id="l3">
          <rect x={0} y={0} width={1080} height={1920} fill={C.lamp} opacity={0.25} />
          <g transform={`translate(0 ${(1 - wipe) * 900})`}>
            <Sheet x={540} y={900} w={920} h={1100} graph header="PAGE 13">
              <g transform="translate(-170 -40) scale(1.45)">
                <Sketch x={0} y={0} s={1} brow={pops[0] + pops[1] + pops[2] > 0 ? 0.6 : 0} />
                {frame > 0 && <rect x={-70} y={-218} width={140} height={136} rx={10} fill="none" stroke={C.graphite} strokeWidth={4} strokeDasharray="12 8" transform={`scale(${lerp(1.4, 1, frame)})`} opacity={frame} />}
                {pops.map((k, i) => (k > 0 ? <PhotoCard key={i} x={-60 + i * 60} y={-80 - 220 * k + 60 * k * k * i} rot={-14 + i * 14} s={0.7} /> : null))}
              </g>
              {scaleK > 0 && (
                <g opacity={scaleK} transform="translate(230 260)">
                  <ScalePans x={0} y={0} s={1.35} tilt={tilt} f={f}
                    left={<PhotoCard x={0} y={-40} s={0.6} />} right={<PhotoCard x={0} y={-40} s={0.6} alt={swap} />} />
                </g>
              )}
            </Sheet>
          </g>
        </LensView>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the penalty rows, warning note, cushion, the drop and the slam
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const note = ease(f, b(11), 16);
  const cushion = ease(f, b(12), 18);
  const drop = easeIO(f, b(13), Math.max(8, b(14) - b(13)));
  const slam = ease(f, b(14), 8);
  const ring = clamp01((f - b(14)) / 14);
  const descend = easeIO(f, b(13) - 10, 20);
  const T = [b(11), b(12), b(13), b(14)];
  return (
    <Frame p={p} z0={1.0} z1={1.04} overlay={<>
      <Plate x={540} y={1240} size={36} text="1ST FLAG · WARNING" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={36} text="1ST FLAG = WARNING" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={36} text="2ND INFRACTION" p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={28} text="YOU'RE TOLD · 2ND INFRACTION = AUTOMATIC FAIL" maxW={1040} p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <LensView id="l4">
          <rect x={0} y={0} width={1080} height={1920} fill={C.lamp} opacity={0.22} />
          <g transform={`translate(0 ${-descend * 260})`}>
            <Sheet x={540} y={1000} w={940} h={1400}>
              <rect x={-420} y={-560} width={840} height={110} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
              <text x={0} y={-490} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={C.tomato}>1ST FLAG · WARNING</text>
              <rect x={-420} y={-160} width={840} height={110} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
              <text x={0} y={-90} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={C.tomato}>2ND INFRACTION</text>
            </Sheet>
            {note > 0 && (
              <g transform={`translate(${lerp(540, 380, note)} ${lerp(500, 760, note)}) rotate(${-8 * note})`}>
                <rect x={-90} y={-50} width={180} height={100} rx={6} fill={C.paper} stroke={C.tomato} strokeWidth={5} />
                <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.tomato}>WARNING</text>
              </g>
            )}
            {cushion > 0 && <ellipse cx={680} cy={880} rx={180 * cushion} ry={50 * cushion} fill={C.tomato} opacity={0.45} stroke={INK} strokeWidth={4} />}
            <Sketch x={680} y={850} s={0.8} sink={cushion} />
            <rect x={460} y={1300} width={440} height={260} rx={6} fill={C.paper} stroke={C.graphite} strokeWidth={4} />
            {drop > 0 && slam < 0.05 && <ellipse cx={680} cy={lerp(1060, 1180, drop)} rx={34} ry={34 + 20 * drop} fill={C.tomato} stroke={INK} strokeWidth={4} />}
            {slam > 0 && (
              <g>
                <ellipse cx={680} cy={1430} rx={260 * ring} ry={70 * ring} fill="none" stroke={C.tomato} strokeWidth={6} opacity={1 - ring} />
                <rect x={470} y={1390} width={420} height={80 * slam} fill={C.tomato} stroke={INK} strokeWidth={4} />
                <text x={680} y={1444} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={C.paper} opacity={slam}>AUTOMATIC FAIL</text>
              </g>
            )}
          </g>
        </LensView>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the rehook, two sticks on a diagonal, rack to the bare one
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t0 = b(15);
  const marks = (f >= t0 + 5 ? 1 : 0) + (f >= t0 + 14 ? 1 : 0);
  const rack = easeIO(f, t0 + 28, 30);
  const creep = easeIO(f, t0 + 60, Math.max(20, p.dur - t0 - 60));
  const cam = (fr: number): Cam => ({z: 1.0 + 0.12 * creep, fx: lerp(540, 640, creep), fy: lerp(960, 900, creep)});
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={1240} size={32} displayLines={['PENALTY · EVERY STEP MARKED', 'ACCURACY · ?']} p={plateSeq(f, [t0 + 4], 0)} />
    </>}>
      <SVG>
        <Room f={f} id="r5" />
        <g style={{filter: `blur(${lerp(0, 5, rack)}px)`}}><Stick x={400} y={1230} s={1.05} marks={marks} f={f} /></g>
        <g style={{filter: `blur(${lerp(5, 0, rack)}px)`}}><Stick x={680} y={1000} s={0.85} bare face={rack > 0.5} f={f} /></g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the signature, overhead, 35 pages fan, the blank row
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const fan = ease(f, b(17), 30);
  const count = Math.min(35, Math.floor(1 + 34 * easeIO(f, b(17), Math.max(10, b(18) - b(17) - 4))));
  const sweep = easeIO(f, b(17), Math.max(10, b(18) - b(17)));
  const bend = easeIO(f, b(18) - 6, 14);
  const row4 = ease(f, b(19), 16);
  const T = [b(17), b(18), b(19)];
  const ang = lerp(-60, 60, sweep);
  const sx = 540 + 330 * Math.sin((ang * Math.PI) / 180), sy = 1060 - 300 * Math.cos((ang * Math.PI) / 180);
  return (
    <Frame p={p} z0={1.06} z1={1.0} overlay={<>
      <Plate x={540} y={540} size={40} text="35 PAGES" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={30} dark text="NO ACCURACY STANDARD IN THE BID" maxW={1040} p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={28} dark text="PERSON REVIEWS A FLAG · THE BID DOESN'T SAY" maxW={1040} p={plateSeq(f, T, 2)} />
    </>}>
      <SVG>
        <rect x={0} y={0} width={1080} height={1920} fill={C.dark} />
        <ellipse cx={540} cy={900} rx={480} ry={420} fill={C.lamp} opacity={0.22} />
        {Array.from({length: 35}).map((_, i) => {
          const a = lerp(-70, 70, i / 34) * fan;
          return (
            <g key={i} transform={`translate(540 1250) rotate(${a}) translate(0 -360)`}>
              <rect x={-90} y={-130} width={180} height={240} rx={5} fill={C.paper} stroke={INK} strokeWidth={3} />
              {[0, 1, 2, 3].map((j) => <line key={j} x1={-60} x2={60} y1={-80 + j * 40} y2={-80 + j * 40} stroke={C.graphite} strokeWidth={3} opacity={0.5} />)}
            </g>
          );
        })}
        <circle cx={sx} cy={sy} r={60} fill={C.lamp} opacity={0.5 * (1 - bend)} />
        <rect x={430} y={430} width={220} height={60} rx={8} fill={C.gun} stroke={INK} strokeWidth={4} opacity={fan} />
        <text x={540} y={472} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={C.ivory} opacity={fan}>{count}</text>
        {bend > 0 && (
          <g opacity={bend}>
            <rect x={0} y={0} width={1080} height={1920} fill={C.dark} opacity={0.75} />
            <DottyLit x={540} y={1260} f={f} scale={1.7} mood="flat" dark={1 - 0.6 * row4} lean={-4 * bend}
              mag={<Mag x={0} y={0} s={0.9} />} id="d6" />
            <circle cx={540} cy={1260 - 1.7 * 200} r={90} fill={C.cursor} opacity={0.12 + 0.06 * Math.sin(f / 4)} />
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7: the button, pull back to the cone, frame-1 pose
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const swell = ease(f, b(20), 20);
  const lift = ease(f, b(21) + 6, 18);
  const T = [b(20), b(21)];
  const mag = <Mag x={-10} y={-60} s={1.1} rot={-40 + 10 * lift} glint={Math.floor(f / 15) % 2 ? 0 : 1} />;
  return (
    <Frame p={p} z0={1.12} z1={1.0} overlay={<>
      <Plate x={540} y={1240} size={34} text="WARNING · AUTOMATIC FAIL" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={34} text="BIDS DUE DECEMBER 29TH" p={plateSeq(f, T, 1)} />
    </>}>
      <SVG>
        <Room f={f} lamp={1 + 0.35 * swell} id="r7" />
        <Stick x={860} y={1160} s={0.7} bare f={f} />
        <DottyLit x={540} y={1240} f={f} scale={1.15} armR={lerp(40, 120, lift)} glow={swell} mag={mag} mood="curious" id="d7" />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7];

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

export const ep1218Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1218Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1218: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 4.5, 12.0, 20.0, 28.0, 31.5, 38.0, 42.5].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.dark}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.ivory} /></Sequence>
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
