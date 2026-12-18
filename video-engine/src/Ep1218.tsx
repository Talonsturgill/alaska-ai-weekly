import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure} from './lib/figureidle';
import {VoiceProvider, useVoice} from './lib/voice';
import {entrance, POP, SNAP, SETTLE} from './lib/motion';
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

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number};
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
const MAGX = 805, MAGY = 750;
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
      <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.dark} />
      {/* the drawn linen blind, at a quarter in the dark */}
      <g opacity={0.25}>
        <rect x={150} y={260} width={780} height={560} rx={8} fill={C.blind} stroke={INK} strokeWidth={6} />
        {Array.from({length: 9}).map((_, i) => <line key={i} x1={160} x2={920} y1={320 + i * 58} y2={320 + i * 58} stroke={INK} strokeWidth={3} opacity={0.5} />)}
      </g>
      {/* the table */}
      <rect data-band="ok" x={-40} y={1000} width={1160} height={920} fill={C.walnutD} />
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
    <circle r={66} fill="#FFFFFF" fillOpacity={0.16} stroke={C.gun} strokeWidth={14} pointerEvents="none" />
    <circle r={66} fill="none" stroke={INK} strokeWidth={4} />
    <circle r={52} fill="none" stroke={INK} strokeWidth={3} opacity={0.5} />
    <path d="M-38 -30 Q-20 -48 6 -50" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.6 + 0.4 * glint} />
  </g>
);

const ROWS = ['1ST FLAG', '2ND INFRACTION', 'ACCURACY', 'PERSON REVIEWS A FLAG'];
/** Dotty with her penalty rows inked tomato and the rows past the pool's edge in the dark. `dark` 0..1 is how far the pool's edge
 * has fallen across rows 3-4; the cursor in the recessed ACCURACY field is the only light there. Drawn in her own frame so it sways with her. */
const DottyLit: React.FC<{x: number; y: number; f: number; scale?: number; mood?: React.ComponentProps<typeof Dotty>['mood']; armR?: number; armL?: number; lean?: number; dark?: number;
  cursor?: boolean; mag?: React.ReactNode; look?: number; glow?: number; id?: string; sq?: number; magRow?: number; faceLight?: number; cues?: number[]; gain?: number}> =
({x, y, f, scale = 1, mood = 'proud', armR = 12, armL = 12, lean = 0, dark = 1, cursor = true, mag, look = 0, glow = 0, id = 'dl', sq = 0, magRow = 0, faceLight = 0, cues = [], gain = 1}) => {
  const blink = Math.floor(f / 15) % 2 === 0;
  const inner = (
    <g data-overlap="ok">
      <defs>
        <linearGradient id={`${id}edge`} gradientUnits="userSpaceOnUse" x1="0" y1="-238" x2="0" y2="-206">
          <stop offset="0" stopColor={C.dark} stopOpacity={0} />
          <stop offset="1" stopColor={C.dark} stopOpacity={0.72 * dark} />
        </linearGradient>
      </defs>
      <text x={-104} y={-340 + 26} fontFamily={MONO} fontWeight={800} fontSize={19} fill={C.tomato}>WARNING</text>
      <text x={-104} y={-280 + 26} fontFamily={MONO} fontWeight={800} fontSize={19} fill={C.tomato}>AUTOMATIC FAIL</text>
      {glow > 0 && <rect x={-120} y={-346} width={240} height={124} rx={8} fill={C.lamp} opacity={0.3 * glow} />}
      <rect x={-116} y={-216} width={232} height={30} rx={5} fill={C.field} stroke={INK} strokeWidth={3.4} />
      <rect x={-112} y={-212} width={224} height={5} rx={2} fill="#000" opacity={0.45} />
      {[-96, 16].map((wx, i) => <rect key={i} x={wx} y={-153} width={80} height={24} rx={5} fill={C.field} stroke={dark < 0.6 ? C.cursor : C.slate} strokeWidth={3} />)}
      <rect x={-118} y={-238} width={236} height={198} fill={`url(#${id}edge)`} pointerEvents="none" />
      <rect x={-146} y={-206} width={292} height={166} fill={C.dark} opacity={0.6 * dark} />
      <text x={-56} y={-135} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={dark < 0.6 ? C.cursor : C.slate} opacity={0.4 + 0.6 * (1 - dark)}>YES</text>
      <text x={56} y={-135} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={dark < 0.6 ? C.cursor : C.slate} opacity={0.4 + 0.6 * (1 - dark)}>NO</text>
      {cursor && blink && <rect x={-104} y={-210} width={12} height={20} fill={C.cursor} />}
      {cursor && blink && <rect x={-110} y={-214} width={24} height={28} fill={C.cursor} opacity={0.18} />}
      {magRow > 0 && (
        <g opacity={Math.min(1, magRow * 1.4)}>
          {/* round 2 (j1, j2, j3): clear glass, not a dark disc. The lens magnifies the empty recessed field (its bevel and the
              cursor drawn 1.6x) with a cool rim glow, and sits up on the field so row 4's label stays clear. */}
          <defs><clipPath id={`${id}mg`}><circle cx={44} cy={-214} r={32} /></clipPath></defs>
          <g clipPath={`url(#${id}mg)`}>
            <rect x={0} y={-250} width={90} height={80} fill={C.field} />
            <rect x={0} y={-250} width={90} height={80} fill="#FFFFFF" opacity={0.1} />
            <rect x={0} y={-234} width={90} height={8} fill="#000" opacity={0.5} />
            <line x1={0} y1={-190} x2={90} y2={-190} stroke={C.slate} strokeWidth={3} opacity={0.8} />
            {blink && <rect x={30} y={-232} width={16} height={34} fill={C.cursor} />}
            <circle cx={38} cy={-214} r={30} fill={C.cursor} opacity={blink ? 0.22 : 0.1} />
            <path d="M22 -236 Q40 -244 60 -238" fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.55} strokeLinecap="round" />
          </g>
          <circle cx={44} cy={-214} r={35} fill="none" stroke={C.cursor} strokeWidth={3} opacity={0.5} />
          <Mag x={44} y={-214} s={0.49} rot={-82} glint={blink ? 0.8 : 0.3} />
        </g>
      )}
      {faceLight > 0 && (
        <g>
          <defs>
            <linearGradient id={`${id}fl`} gradientUnits="userSpaceOnUse" x1="0" y1="-360" x2="0" y2="-470">
              <stop offset="0" stopColor={C.cursor} stopOpacity={0.85 * faceLight * (blink ? 1 : 0.6)} />
              <stop offset="1" stopColor={C.cursor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={-134} y={-478} width={268} height={130} fill={`url(#${id}fl)`} pointerEvents="none" />
          <rect x={-140} y={-482} width={280} height={60} fill={C.dark} opacity={0.35 * faceLight} pointerEvents="none" />
          {[-46, 46].map((cx, i) => <ellipse key={i} cx={cx} cy={-388} rx={34} ry={16} fill={C.cursor} opacity={0.35 * faceLight * (blink ? 1 : 0.6)} pointerEvents="none" />)}
        </g>
      )}
    </g>
  );
  return (
    <IdleFigure f={f} x={x} footY={y} h={482 * scale} seed={id.length + Math.round(x)} cues={cues} gain={gain}>
      <g data-overlap="ok" data-hidden={dark > 0.5 ? 'ok' : undefined}>
        <Dotty x={x} y={y} f={f} scale={scale} mood={mood} armR={armR} armL={armL} lean={lean} look={look} labels={ROWS} holdR={mag} id={id} band={C.mustard} art={inner} sq={sq} />
      </g>
    </IdleFigure>
  );
};

/** the lens view: the world inside a 900 px gunmetal ring at y880, umber dark outside it. `cx`/`cy`/`r` override for the iris
 * that grows out of Dotty's glass at the push-through; `out` is the opacity of the dark outside the ring. */
const LENS = {cx: 540, cy: 880, r: 450};
const LensView: React.FC<{id: string; k?: number; cx?: number; cy?: number; r?: number; out?: number; children: React.ReactNode}> =
({id, k = 1, cx = LENS.cx, cy = LENS.cy, r, out = 1, children}) => {
  const R = r ?? LENS.r * k;
  const q = R / LENS.r;
  return (
    <g>
      <defs><clipPath id={`${id}lc`}><circle cx={cx} cy={cy} r={R} /></clipPath>
        <radialGradient id={`${id}lv`} cx="0.5" cy="0.5" r="0.5"><stop offset="0.72" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.28} /></radialGradient>
      </defs>
      {out > 0 && <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.dark} opacity={out} />}
      <g clipPath={`url(#${id}lc)`}>{children}<circle cx={cx} cy={cy} r={R} fill={`url(#${id}lv)`} pointerEvents="none" /></g>
      <circle cx={cx + 10 * q} cy={cy + 14 * q} r={R + 22 * q} fill="none" stroke="#000" strokeWidth={30 * q} opacity={0.35} />
      <circle cx={cx} cy={cy} r={R + 18 * q} fill="none" stroke={C.gun} strokeWidth={40 * q} />
      <path d={`M${cx - (R + 18 * q) * 0.94} ${cy + (R + 18 * q) * 0.34} A ${R + 18 * q} ${R + 18 * q} 0 0 1 ${cx - (R + 18 * q) * 0.2} ${cy - (R + 18 * q) * 0.98}`} fill="none" stroke={C.gunL} strokeWidth={10 * q} strokeLinecap="round" opacity={0.8} />
      <circle cx={cx} cy={cy} r={R + 38 * q} fill="none" stroke={INK} strokeWidth={6} />
      <circle cx={cx} cy={cy} r={R - 2} fill="none" stroke={INK} strokeWidth={5} />
      <path d={`M${cx - 300 * q} ${cy - 300 * q} A ${R} ${R} 0 0 1 ${cx + 60 * q} ${cy - 446 * q}`} fill="none" stroke="#FFFFFF" strokeWidth={8 * q} opacity={0.35} />
    </g>
  );
};

/** the bid's cover sheet as the lens sees it, lying in the lamp's pool. */
const CoverSheet: React.FC<{f: number; type?: number; titleK?: number}> = ({f, type = 1, titleK = 1}) => (
  <g>
    <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.walnutD} />
    <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.lamp} opacity={0.3} />
    <Sheet x={540} y={940} w={960} h={1160} rot={-2}>
      <g data-overlap="ok">
      <rect x={-350} y={-410} width={700} height={100} fill={C.paper} />
      <text x={0} y={-370} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>STATE OF ALASKA · DMV</text>
      <text x={0} y={-326} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={C.graphite}>INVITATION TO BID</text>
      </g>
      <line x1={-300} x2={300} y1={-300} y2={-300} stroke={INK} strokeWidth={4} />
      <g opacity={titleK}>
      {type > 0 && <text x={-300} y={-200} fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>{'AT-HOME DRIVER'.slice(0, Math.ceil(14 * clamp01(type * 2)))}</text>}
      {type > 0.5 && <text x={-300} y={-140} fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>{'KNOWLEDGE TEST'.slice(0, Math.ceil(14 * clamp01(type * 2 - 1)))}</text>}
      {type > 0 && <rect x={-300} y={-110} width={600 * clamp01(type * 1.2)} height={8} fill={C.mustard} />}
      <text x={-300} y={-60} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.graphite} opacity={clamp01(type * 3 - 2)}>ISSUED DECEMBER 11TH</text>
      </g>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-340} y={250 + i * 34} width={680 - i * 110} height={12} rx={5} fill={C.graphite} opacity={0.28} />)}
    </Sheet>
    {/* the caustic: the glass focusing the lamp on the page */}
    <ellipse cx={720 + 20 * Math.sin(f / 40)} cy={600} rx={120} ry={70} fill="#FFFFFF" opacity={0.16} />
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
  <g transform={`translate(${x} ${y + sink * 20}) scale(${s})`} fill="none" stroke={C.graphite} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
    {/* graphite tone pass (round 1, j1): soft tone in the body and under the laptop, a hatched cast shadow on the page */}
    <path d="M-70 40 Q-70 -80 0 -92 Q70 -80 70 40 Z" fill={C.graphite} opacity={0.16} stroke="none" />
    <circle cx={8} cy={-144} r={50} fill={C.graphite} opacity={0.1} stroke="none" />
    <path d="M-110 40 L-80 -40 L80 -40 L110 40 Z" fill={C.graphite} opacity={0.2} stroke="none" />
    <ellipse cx={20} cy={58} rx={190} ry={20} fill={C.graphite} opacity={0.18} stroke="none" />
    {Array.from({length: 11}).map((_, i) => <path key={i} d={`M${-150 + i * 32} 74 L${-128 + i * 32} 46`} strokeWidth={2.6} opacity={0.45} />)}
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
      </g>
    )}
    {!bare && marks > 1 && (
      <g opacity={clamp01((marks - 1) * 2)}>
        <rect x={-38} y={-590} width={76} height={18} fill={C.tomato} stroke={INK} strokeWidth={3} />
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

/** the near table under the caption bar: the walnut edge closest to camera, with a job per act. v 0 the hook (pencil and the
 * bid's folder corner), 1 inside the lens (the magnifier's own walnut grip running out of frame), 2 the sticks (a ruler and
 * eraser crumbs), 3 the signature (the folder the 35 pages came out of), 4 the button (a mug and the pencil). */
const NearTable: React.FC<{f: number; v: number}> = ({f, v}) => {
  const top = 1452;
  const grain = Array.from({length: 7}, (_, i) => `M-20 ${top + 40 + i * 64} C 260 ${top + 20 + i * 64 + 18 * Math.sin(i)} 700 ${top + 70 + i * 64} 1100 ${top + 36 + i * 64}`);
  return (
    <g data-band="ok">
      <rect x={-20} y={top} width={1120} height={1920 - top + 20} fill={C.walnut} />
      <rect x={-20} y={top} width={1120} height={14} fill={C.walnutL} />
      <rect x={-20} y={top + 14} width={1120} height={6} fill={C.walnutD} opacity={0.7} />
      {grain.map((d, i) => <path key={i} d={d} fill="none" stroke={C.walnutD} strokeWidth={i % 2 ? 3 : 5} opacity={0.55} />)}
      <ellipse cx={540} cy={top + 60} rx={520} ry={70} fill={C.lamp} opacity={0.1} />
      {(v === 1 || v === 5 || v === 6) && (
        <g>
          <rect x={496} y={1360} width={88} height={64} rx={8} fill={C.gunD} stroke={INK} strokeWidth={6} />
          <rect x={502} y={1416} width={76} height={540} rx={30} fill={C.walnut} stroke={INK} strokeWidth={6} />
          <path d="M520 1440 L520 1900" stroke={C.walnutL} strokeWidth={8} strokeLinecap="round" opacity={0.7} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={506} x2={574} y1={1520 + i * 70} y2={1520 + i * 70} stroke={C.walnutD} strokeWidth={4} />)}
        </g>
      )}
      {(v === 0 || v === 4 || v === 1) && (
        <g transform={`translate(${v === 1 ? 200 : 760} ${v === 1 ? 1700 : 1640}) rotate(${v === 1 ? 14 : -18})`}>
          <ContactShadow cx={0} cy={22} rx={220} ry={12} opacity={0.4} blur={6} />
          <rect x={-200} y={-14} width={340} height={28} fill={C.mustard} stroke={INK} strokeWidth={5} />
          <rect x={-200} y={-14} width={340} height={8} fill="#FFFFFF" opacity={0.25} />
          <rect x={140} y={-14} width={40} height={28} fill={C.gunL} stroke={INK} strokeWidth={5} />
          <rect x={180} y={-14} width={34} height={28} rx={8} fill={C.paperD} stroke={INK} strokeWidth={5} />
          <path d="M-200 -14 L-252 0 L-200 14 Z" fill={C.birch} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-238 -4 L-252 0 L-238 4 Z" fill={C.graphite} />
        </g>
      )}
      {(v === 0 || v === 3) && (
        <g transform={`translate(${v === 0 ? 220 : 540} 1760) rotate(${v === 0 ? 6 : 0})`}>
          <ContactShadow cx={0} cy={110} rx={300} ry={18} opacity={0.45} />
          <rect x={-290} y={-110} width={580} height={240} rx={8} fill={C.paperS} stroke={INK} strokeWidth={6} />
          <path d="M-290 -110 L-290 -150 Q-290 -160 -280 -160 L-110 -160 L-80 -110 Z" fill={C.mustard} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <rect x={-270} y={-96} width={540} height={10} fill="#FFFFFF" opacity={0.4} />
          {v === 3 && Array.from({length: 5}).map((_, i) => <rect key={i} x={-280 + i * 4} y={-104 - i * 6} width={560} height={14} rx={2} fill={C.paper} stroke={INK} strokeWidth={2.5} />)}
        </g>
      )}
      {v === 5 && (
        <g>
          <g transform="translate(250 1700) rotate(-12)">
            <ContactShadow cx={0} cy={36} rx={110} ry={12} opacity={0.45} blur={6} />
            <rect x={-90} y={-30} width={180} height={60} rx={10} fill="#E9A6A0" stroke={INK} strokeWidth={5} />
            <rect x={-90} y={-30} width={60} height={60} rx={10} fill={C.paperS} stroke={INK} strokeWidth={5} />
          </g>
          {Array.from({length: 7}).map((_, i) => <path key={i} d={`M${700 + i * 34} ${1640 + (i % 3) * 26} q 12 -14 24 0 q -12 8 -24 0`} fill={C.birch} stroke={INK} strokeWidth={2.5} />)}
          <g transform={`translate(850 1780) rotate(${8 + 1.5 * Math.sin(f / 40)})`}>
            <ContactShadow cx={0} cy={60} rx={70} ry={10} opacity={0.4} blur={5} />
            <rect x={-50} y={-60} width={100} height={120} rx={5} fill={C.paper} stroke={INK} strokeWidth={4} />
            <circle cx={0} cy={-14} r={22} fill="none" stroke={C.graphite} strokeWidth={4} />
            <path d="M-32 50 Q0 10 32 50" fill="none" stroke={C.graphite} strokeWidth={4} />
          </g>
        </g>
      )}
      {v === 6 && (
        <g>
          <g transform="translate(250 1690)">
            <ContactShadow cx={0} cy={72} rx={110} ry={14} opacity={0.5} />
            <path d="M-70 70 L-80 -10 Q-80 -40 -40 -46 L40 -46 Q80 -40 80 -10 L70 70 Z" fill={C.gunD} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <rect x={-34} y={-80} width={68} height={38} rx={6} fill={C.gun} stroke={INK} strokeWidth={5} />
            <path d="M-60 40 L60 40" stroke={C.tomato} strokeWidth={22} opacity={0.9} />
            <path d="M-62 -20 Q-66 10 -58 34" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.3} fill="none" />
          </g>
          <g transform="translate(780 1700) rotate(-22)">
            <ContactShadow cx={0} cy={22} rx={240} ry={12} opacity={0.4} blur={6} />
            <rect x={-220} y={-12} width={360} height={24} rx={10} fill={C.walnutD} stroke={INK} strokeWidth={5} />
            <rect x={140} y={-10} width={60} height={20} fill={C.gunL} stroke={INK} strokeWidth={4} />
            <path d="M200 -8 L250 0 L200 8 Z" fill={C.tomato} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          </g>
          {[0, 1, 2].map((i) => <circle key={i} cx={560 + i * 46} cy={1610 + (i % 2) * 22} r={8 - i * 2} fill={C.tomato} opacity={0.85} />)}
        </g>
      )}
      {v === 2 && (
        <g>
          <g transform="translate(300 1700) rotate(-8)">
            <ContactShadow cx={0} cy={30} rx={300} ry={12} opacity={0.4} blur={6} />
            <rect x={-300} y={-26} width={600} height={52} rx={4} fill={C.birch} stroke={INK} strokeWidth={5} />
            {Array.from({length: 24}).map((_, i) => <line key={i} x1={-290 + i * 25} x2={-290 + i * 25} y1={-26} y2={i % 4 === 0 ? 4 : -10} stroke={INK} strokeWidth={3} />)}
          </g>
          {Array.from({length: 6}).map((_, i) => <ellipse key={i} cx={720 + i * 38 + 6 * Math.sin(i * 3)} cy={1620 + (i % 3) * 30} rx={12} ry={6} fill={C.paperD} stroke={INK} strokeWidth={2.5} />)}
        </g>
      )}
      {v === 4 && (
        <g transform="translate(240 1700)">
          <ContactShadow cx={0} cy={120} rx={130} ry={18} opacity={0.5} />
          <path d="M100 -20 Q170 -20 170 40 Q170 90 100 90" fill="none" stroke={INK} strokeWidth={30} />
          <path d="M100 -20 Q170 -20 170 40 Q170 90 100 90" fill="none" stroke={C.gun} strokeWidth={18} />
          <rect x={-110} y={-80} width={220} height={200} rx={20} fill={C.gun} stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={-80} rx={110} ry={26} fill={C.gunD} stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={-76} rx={90} ry={17} fill={C.walnutD} />
          <rect x={-90} y={-50} width={20} height={150} rx={8} fill={C.gunL} opacity={0.6} />
          {[0, 1].map((i) => <path key={i} d={`M${-30 + i * 40} -110 q 14 -30 0 -60`} fill="none" stroke={C.ivory} strokeWidth={5} strokeLinecap="round" opacity={0.3 + 0.2 * Math.sin(f / 9 + i)} />)}
        </g>
      )}
    </g>
  );
};

/** a slow cast shadow wandering over the whole picture, so a held beat has area in motion. */
const Cast: React.FC<{f: number; seed: number; children: React.ReactNode}> = ({f, seed, children}) => (
  <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={seed}>{children}</HeldTravel>
);

// ------------------------------------------------------------------ S1: the hook, Dotty in the cone, crane down and push through the glass
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lift = ease(f, 0, 14);
  const t2 = b(2);
  const push = easeIO(f, t2 - 12, 16);
  const iris = easeIO(f, t2 - 4, 16);
  const ring = settle(f, t2 + 12, 1, 5);
  // round 1 (j1, flow): the push no longer drops into a void. The camera only leans in (1.3x), the iris opens out of the glass
  // where it sits on screen and lands centred, and the lit room (cone, oilcloth pool, table) stays in frame round the ring,
  // the ring's lower arc resting on the pool's dark edge.
  // as the iris opens the camera settles back, so the finished ring sits over the pool with its lower arc on the pool's edge
  const pk = (fr: number) => { const pu = easeIO(fr, t2 - 12, 16), ir = easeIO(fr, t2 - 4, 16); return pu * (1 - 0.9 * ir); };
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, t2)) * lerp(1, 1.3, pk(fr)), fx: lerp(540, MAGX, pk(fr)), fy: lerp(980, MAGY, pk(fr))});
  const mag = <Mag x={-10} y={-60} s={1.1} rot={-40 + 10 * lift} glint={lift} />;
  const c0 = cam(f), z0 = Math.max(1, c0.z);
  const fxc = Math.max(540 / z0, Math.min(1080 - 540 / z0, c0.fx)), fyc = Math.max(960 / z0, Math.min(1920 - 960 / z0, c0.fy));
  const msx = 540 + (MAGX - fxc) * z0, msy = 960 + (MAGY - fyc) * z0;
  const gcx = lerp(msx, LENS.cx, iris), gcy = lerp(msy, LENS.cy, iris);
  const gr = lerp(96 * z0, LENS.r, iris) * (1 + 0.02 * ring);
  return (
    <Frame p={p} cam={cam} overlay={<>
      {push > 0.4 && (
        <LensView id="l1" cx={gcx} cy={gcy} r={gr} out={0.42 * clamp01((push - 0.4) * 2)}>
          <g transform={`translate(${gcx} ${gcy}) scale(${gr / LENS.r}) translate(${-LENS.cx} ${-LENS.cy})`}>
            <CoverSheet f={f} type={clamp01((f - t2 - 6) / 40)} />
          </g>
        </LensView>
      )}
      <Plate x={540} y={545} size={40} text="YOUR PENALTY IS SPELLED OUT. ONE ROW ISN'T." displayLines={['YOUR PENALTY IS SPELLED OUT.', "ONE ROW ISN'T."]} p={plateSeq(f, [b(1), b(2)], 0)} />
      <Plate x={540} y={1240} size={32} text="ALASKA DMV BID · ISSUED DECEMBER 11TH" p={plateSeq(f, [b(1), b(2) + 8], 1)} />
    </>}>
      <SVG>
        <Room f={f} id="r1" />
        {iris < 0.98 && <DottyLit cues={[b(1), b(2) - 12]} x={540} y={1240} f={f} scale={1.15} armR={lerp(12, 120, lift) + 4 * Math.sin(f / 19)} mag={mag} mood={push > 0.2 ? 'read' : 'proud'}
          lean={-3 * push} sq={0.5 * p.acc - 0.3 * settle(f, 10, 1, 4)} id="d1" />}
        <NearTable f={f} v={0} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: inside the lens, the count, the brick, a blink in the dark
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // round 1 (editor c9): the wheels never show a figure the bid doesn't print. They drop in already reading 8,939 and lock
  // on the spoken number; the 2024 figure is a labelled second line, never a wheel reading.
  const rise = entrance(f, 30, Math.max(1, b(3) - 2), {drop: 260, preset: SNAP});
  const v = 8939;
  const yr = ease(f, b(4), 14);
  const up = easeIO(f, b(5) - 8, 14);
  const slip = clamp01((f - b(6)) / 6) * (1 - clamp01((f - b(6) - 26) / 6));
  const lock = settle(f, Math.max(1, b(3) + 8), 1, 6) + 0.6 * settle(f, b(4), 1, 5);
  const T = [b(3), b(4), b(5), b(6)];
  const sheets = 9;
  const land = (i: number) => b(5) + 4 + i * 5;
  const nOn = Array.from({length: sheets}).filter((_, i) => f >= land(i) - 6).length;
  const lean = Math.min(nOn, sheets) / sheets;
  const lastLand = nOn > 0 ? land(nOn - 1) : 0;
  const knock = nOn > 0 ? settle(f, lastLand, 0.25, 3) : 0;
  return (
    <Frame p={p} z0={1.0} z1={1.03} grade={{vignette: 0.25}} overlay={<>
      <NearTable f={f} v={1} />
      <Plate x={540} y={1240} size={28} text="8,939 ONLINE TESTS IN 2025 · PER THE STATE'S BID" maxW={1040} p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={28} text="UP FROM 7,191 IN 2024 · PER THE STATE'S BID" maxW={1040} p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={30} text="A WAY TO TEST AT HOME · NO COST TO THE STATE" maxW={1040} p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={30} dark text="PAST THE LAMP'S EDGE" p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <Room f={f + p.from} id="r2" lamp={0.8} />
        <LensView id="l2" out={0.5}><Cast f={f} seed={2}>
          <g transform={`translate(${-slip * 760} 0)`}>
            <CoverSheet f={f + p.from} titleK={1 - easeIO(f, 0, 10)} />
            <g transform={`translate(${540} ${lerp(820, 700, up) - 14 * lock + rise.dy}) scale(${lerp(1, 0.62, up) * (1 + 0.05 * lock)}) translate(-240 0)`}>
              {rise.on && <Odometer x={0} y={0} value={v} digits={4} size={130} fg={C.ink} bg={C.ivory} id="od2" />}
              {yr > 0 && (
                <g data-overlap="ok" transform={`translate(240 ${350 + 30 * (1 - yr)})`} opacity={Math.min(1, yr * 1.6) * (1 - easeIO(f, b(5) - 12, 6))}>
                  <rect x={-150} y={-36} width={300} height={72} rx={8} fill={C.mustard} stroke={INK} strokeWidth={5} />
                  <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={50} fill={INK}>IN 2025</text>
                </g>
              )}
            </g>
            {lock > 0.05 && Array.from({length: 6}).map((_, i) => (
              <circle key={i} cx={540 + Math.cos(i) * (120 + 260 * (1 - Math.abs(lock)))} cy={760 + Math.sin(i * 2) * 60 - 40 * (1 - Math.abs(lock))} r={8} fill={C.paperD} opacity={0.5 * Math.abs(lock)} />
            ))}
            {f >= b(5) - 6 && (
              <g opacity={clamp01((f - b(5) + 6) / 5)}>
                <ContactShadow cx={420} cy={1140} rx={240} ry={22} opacity={0.4} blur={8} />
                <IdleFigure f={f} x={360} footY={1140} h={260} seed={5} cues={[b(5)]}><CashBlock x={360} y={1140} f={f} scale={1.0} band="STATE" emotion="puffed" squash={-knock} id="cb2" /></IdleFigure>
                <g transform={`translate(690 1150) rotate(${-5 * lean} -120 0)`}>
                  {Array.from({length: sheets}).map((_, i) => {
                    const e = entrance(f, 30, land(i), {drop: 260, preset: SNAP});
                    if (!e.on) return null;
                    return (
                      <g key={i} transform={`translate(${(i % 2) * 6 - 3} ${-i * 34 - e.dy}) scale(${e.sx} ${e.sy})`}>
                        <rect x={-120} y={-32} width={240} height={32} rx={3} fill={i % 2 ? C.paper : C.paperS} stroke={INK} strokeWidth={3.4} />
                        <line x1={-100} x2={60} y1={-16} y2={-16} stroke={C.graphite} strokeWidth={2.4} opacity={0.6} />
                      </g>
                    );
                  })}
                  <text x={0} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>AT HOME</text>
                </g>
              </g>
            )}
          </g>
          {slip > 0 && (
            <g transform={`translate(${(1 - slip) * 760} 0)`}>
              <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.dark} />
              <rect x={60} y={560} width={760} height={700} rx={14} fill={C.darkL} stroke={INK} strokeWidth={6} />
              <defs><linearGradient id="s2sl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={C.lamp} stopOpacity={0.55} /><stop offset="0.45" stopColor={C.lamp} stopOpacity={0} /></linearGradient></defs>
              <rect x={60} y={560} width={760} height={700} rx={14} fill="url(#s2sl)" />
              <text x={130} y={752} fontFamily={MONO} fontWeight={800} fontSize={54} letterSpacing={2} fill={C.paperS} opacity={0.85}>ACCURACY</text>
              <rect x={130} y={780} width={600} height={96} rx={10} fill={C.field} stroke={INK} strokeWidth={6} />
              <rect x={136} y={786} width={588} height={10} rx={4} fill="#000" opacity={0.5} />
              {Math.floor((f - b(6)) / 9) % 2 === 0 && <rect x={170} y={800} width={30} height={60} fill={C.cursor} />}
              {Math.floor((f - b(6)) / 9) % 2 === 0 && <ellipse cx={185} cy={830} rx={70} ry={60} fill={C.cursor} opacity={0.12} />}
              <g transform="translate(920 1240) rotate(-9)"><Stick x={0} y={0} s={0.85} bare f={f} /></g>
              <rect x={884} y={700} width={4} height={420} fill={C.cursor} opacity={0.5} transform="rotate(-9 920 1240)" />
            </g>
          )}
        </Cast></LensView>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: page 13, the requirements as line-art
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const wipe = easeIO(f, 0, 14);
  const frame = ease(f, b(7) + 6, 10);
  const shut = f >= b(7) + 16;
  const pops = [0, 1, 2].map((i) => entrance(f, 30, b(8) + 1 + i * 10, {drop: 0, preset: POP}));
  const popT = [0, 1, 2].map((i) => ease(f, b(8) + 1 + i * 10, 18));
  const scaleE = entrance(f, 30, b(9), {drop: 0, preset: SETTLE});
  const swap = clamp01((f - b(10) - 1) / 10);
  const tilt = lerp(0, 0.55, ease(f, b(10) + 2, 16)) + settle(f, b(10) + 20, 0.08);
  const clack = settle(f, b(9) + 10, 0.4, 5);
  const brow = Math.max(...pops.map((e, i) => (f >= b(8) + 4 + i * 10 ? Math.exp(-(f - b(8) - 4 - i * 10) / 8) : 0))) + 0.4 * p.acc;
  const T = [b(7), b(8), b(9), b(10)];
  const landX = [640, 740, 840], landY = [600, 580, 610];
  return (
    <Frame p={p} z0={1.0} z1={1.04} overlay={<>
      <NearTable f={f} v={5} />
      <Plate x={540} y={1240} size={32} text="THE BID REQUIRES · CONTROL IMAGE CAPTURE" maxW={1040} p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={34} text="RANDOM PHOTOS DURING THE TEST" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={27} text="AUTOMATED FACE MATCHING · VENDOR NOT YET CHOSEN" maxW={1040} p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={32} text="A CHANGE IN WHO'S TAKING THE TEST" p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <Room f={f + p.from} id="r3" lamp={0.8} />
        <LensView id="l3" out={0.5}><Cast f={f} seed={3}>
          {wipe < 0.999 && <CoverSheet f={f + p.from} />}
          <g transform={`translate(0 ${(1 - wipe) * 1100}) rotate(${-3 * (1 - wipe)} 540 900)`}>
            <Sheet x={540} y={900} w={980} h={1200} graph rot={1}>
              <text x={-200} y={-350} fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>PAGE 13</text>
            </Sheet>
            {/* a pencil window behind the applicant: a mountain line under snow, the home in Alaska */}
            <g transform="translate(78 600) scale(0.9)" fill="none" stroke={C.graphite} strokeLinecap="round" strokeLinejoin="round">
              <rect x={0} y={0} width={230} height={170} fill={C.paper} strokeWidth={6} />
              <path d="M115 0 L115 170 M0 85 L230 85" strokeWidth={4} />
              <path d="M6 150 L60 70 L92 112 L140 46 L224 150" strokeWidth={4.5} />
              <path d="M46 92 L60 70 L72 86 M128 62 L140 46 L154 66" strokeWidth={3} />
              {Array.from({length: 9}).map((_, i) => <circle key={i} cx={14 + i * 25 + 4 * Math.sin(f / 20 + i)} cy={(14 + i * 37 + f * (1 + (i % 3) * 0.4)) % 160 + 6} r={3.5} fill={C.graphite} stroke="none" opacity={0.6} />)}
            </g>
            {/* the applicant at a laptop */}
            <g transform="translate(380 840) scale(1.1)">
              <Sketch x={0} y={0} brow={brow} face={0} />
              <circle cx={0} cy={-44} r={6} fill={C.graphite} />
              {f >= b(7) && f < b(7) + 30 && <path d="M0 -44 L-30 -140 M0 -44 L30 -140" stroke={C.graphite} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.6} />}
              {frame > 0 && (
                <g transform={`translate(0 -150) scale(${lerp(1.5, 1, frame)})`} opacity={Math.min(1, frame * 1.5)}>
                  <rect x={-72} y={-70} width={144} height={140} rx={10} fill="none" stroke={C.ink} strokeWidth={4.5} strokeDasharray={shut ? '0' : '14 9'} />
                  {shut && [[-72, -70], [72, -70], [-72, 70], [72, 70]].map(([x, y], i) => <path key={i} d={`M${x} ${y + (y < 0 ? 24 : -24)} L${x} ${y} L${x + (x < 0 ? 24 : -24)} ${y}`} fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round" />)}
                </g>
              )}
            </g>
            {pops.map((e, i) => {
              if (!e.on || f < b(8) + 1 + i * 10) return null;
              const t = popT[i];
              const gone = easeIO(f, b(9) + 2, 10);
              const x = lerp(380, landX[i], t), y = lerp(780, landY[i], t) - 160 * Math.sin(Math.PI * t);
              return <PhotoCard key={i} x={x} y={y} rot={lerp(0, -12 + i * 12, t) + 20 * (1 - t)} s={0.9 * e.scale * (1 - gone * 0.0)} alt={0} />;
            })}
            {scaleE.on && f >= b(9) && (
              <g transform={`translate(600 ${1190 - 6 * clack}) scale(${0.62 * scaleE.scale})`}>
                <ellipse cx={0} cy={30} rx={300} ry={34} fill={C.graphite} opacity={0.2} />
                {Array.from({length: 14}).map((_, i) => <path key={i} d={`M${-260 + i * 38} 58 L${-236 + i * 38} 22`} stroke={C.graphite} strokeWidth={3} opacity={0.4} />)}
                <ScalePans x={0} y={0} s={1} tilt={tilt} f={f}
                  left={<PhotoCard x={0} y={-60} s={1.2} />} right={<PhotoCard x={0} y={-60} s={1.2} alt={swap} />} />
              </g>
            )}
            {f >= b(10) && f < b(10) + 18 && <path d={`M 860 ${980} q 30 -40 60 0`} fill="none" stroke={C.graphite} strokeWidth={4} opacity={1 - (f - b(10)) / 18} />}
          </g>
        </Cast></LensView>
      </SVG>
    </Frame>
  );
};

/** one of Dotty's inked rows as the lens sees it, close: the form's paper margin, the row box, tomato type. */
const RowStrip: React.FC<{y: number; label: string; ink: string; nod?: number; tight?: number}> = ({y, label, ink, nod = 0, tight = 0}) => (
  <g transform={`translate(540 ${y}) rotate(${-2 * nod})`}>
    <rect x={-470} y={-130} width={940} height={260} fill={C.paper} />
    <line x1={-470} x2={470} y1={-126} y2={-126} stroke={C.paperD} strokeWidth={4} />
    <text x={-290} y={-62} fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.graphite}>{label}</text>
    <rect x={-300} y={-40} width={600} height={110} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={6} />
    <rect x={-294} y={-34} width={588} height={10} rx={4} fill={C.paperS} />
    <text x={0} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={52 * (1 - 0.06 * tight)} letterSpacing={2 - 3 * tight} fill={C.tomato}>{ink}</text>
  </g>
);

// ------------------------------------------------------------------ S4: the penalty rows, warning note, cushion, the drop and the slam
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t11 = b(11), t12 = b(12), t13 = b(13), t14 = b(14);
  const noteT = ease(f, t11, 16);
  const noteLand = settle(f, t11 + 20, 1, 4);
  const cushion = ease(f, t12, 18);
  const nod = settle(f, t12 + 4, 1, 6);
  const descend = easeIO(f, t13 - 10, 16);
  const swell = clamp01((f - t13) / Math.max(6, t14 - t13 - 4));
  const fall = clamp01((f - (t14 - 4)) / 4);
  const slam = f >= t14 ? 1 : 0;
  const ring = clamp01((f - t14) / 14);
  const lean = ease(f, t14 + 2, 12);
  const bar = ease(f, t14, 8);
  const T = [t11, t12, t13, t14];
  const dy = -700 * descend;
  return (
    <Frame p={p} z0={1.0} z1={1.03} overlay={<>
      <NearTable f={f} v={6} />
      <Plate x={540} y={1240} size={36} text="1ST FLAG · WARNING" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={1240} size={36} text="1ST FLAG = WARNING" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={1240} size={36} text="2ND INFRACTION" p={plateSeq(f, T, 2)} />
      <Plate x={540} y={1240} size={28} text="YOU'RE TOLD · 2ND INFRACTION = AUTOMATIC FAIL" maxW={1040} p={plateSeq(f, T, 3)} />
    </>}>
      <SVG>
        <Room f={f + p.from} id="r4" lamp={0.8} />
        <LensView id="l4" out={0.5}><Cast f={f} seed={4}>
          <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.paper} />
          <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.lamp} opacity={0.16} />
          <g transform={`translate(0 ${dy})`}>
            <RowStrip y={640} label="1ST FLAG" ink="WARNING" nod={nod} />
            {descend > 0.02 && <g opacity={clamp01(descend * 3)}><RowStrip y={1340} label="2ND INFRACTION" ink="AUTOMATIC FAIL" tight={swell} /></g>}
            {/* the swelling drop hangs under row 2 */}
            {f >= t13 && !slam && (
              <g transform={`translate(${700} ${lerp(1450, 1780, fall * fall)})`}>
                <path d={`M0 ${-30 - 50 * swell} Q ${24 + 20 * swell} ${10} 0 ${30 + 26 * swell} Q ${-24 - 20 * swell} 10 0 ${-30 - 50 * swell} Z`} fill={C.tomato} stroke={INK} strokeWidth={5} />
                <ellipse cx={-8} cy={0} rx={6} ry={12} fill="#FFFFFF" opacity={0.5} />
              </g>
            )}
          </g>
          {/* the note and the cushion live with row 1 and leave with it */}
          <g transform={`translate(0 ${dy})`} opacity={1 - descend}>
            {f >= t11 && (
              <g transform={`translate(${lerp(640, 700, noteT)} ${lerp(640, 900, noteT) - 120 * Math.sin(Math.PI * noteT)}) rotate(${lerp(0, -8, noteT) + 4 * noteLand}) scale(${lerp(0.3, 1, Math.min(1, noteT * 2))})`}>
                <rect x={-110} y={-58} width={220} height={116} rx={6} fill={C.paper} stroke={INK} strokeWidth={5} />
                <path d="M-110 -10 L110 -10" stroke={C.paperD} strokeWidth={3} />
                <text x={0} y={-22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.tomato}>WARNING</text>
                <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={C.graphite}>1ST FLAG</text>
              </g>
            )}
          </g>
          {/* the applicant stays in frame while the rows move past */}
          <g transform={`translate(0 ${lerp(0, -40, descend)})`}>
            {cushion > 0 && (
              <g opacity={1 - descend}>
                <ellipse cx={400} cy={1090} rx={240 * cushion} ry={80 * cushion} fill={C.tomato} opacity={0.32} stroke={C.tomatoD} strokeWidth={4} />
                <ellipse cx={360} cy={1070} rx={90 * cushion} ry={16 * cushion} fill="#FFFFFF" opacity={0.3} />
              </g>
            )}
            <g transform={`translate(400 1080) rotate(${10 * lean})`}><Sketch x={0} y={0} s={0.9} sink={2 * cushion * (1 - descend)} brow={0.6 * lean + 0.4 * p.acc} face={0} /></g>
          </g>
          {/* the sketched test sheet the drop lands on */}
          <g opacity={descend}>
            <g transform={`translate(700 ${1080 + 20 * (1 - descend)})`}>
              <rect x={-200} y={-120} width={400} height={240} rx={6} fill={C.paper} stroke={C.graphite} strokeWidth={4} />
              {[0, 1, 2, 3].map((i) => <line key={i} x1={-160} x2={160 - i * 40} y1={-80 + i * 40} y2={-80 + i * 40} stroke={C.graphite} strokeWidth={3} opacity={0.5} />)}
              {slam > 0 && (
                <g>
                  <ellipse cx={0} cy={0} rx={300 * ring} ry={110 * ring} fill="none" stroke={C.tomato} strokeWidth={7} opacity={1 - ring} />
                  {Array.from({length: 7}).map((_, i) => <circle key={i} cx={Math.cos(i * 0.9) * 230 * ring} cy={Math.sin(i * 0.9) * 90 * ring - 30 * ring} r={9 * (1 - ring)} fill={C.tomato} />)}
                  <g transform={`translate(0 ${-60 * (1 - bar)}) scale(${(1 + 0.25 * settle(f, t14 + 6, 1, 3)) * lerp(0.4, 1, bar)} ${1 - 0.25 * settle(f, t14 + 6, 1, 3)})`}>
                    <rect x={-210} y={-44} width={420} height={88} rx={6} fill={C.tomato} stroke={INK} strokeWidth={5} />
                    <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={C.paper}>AUTOMATIC FAIL</text>
                  </g>
                </g>
              )}
            </g>
          </g>
        </Cast></LensView>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the rehook, two sticks on a diagonal, rack to the bare one
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t0 = b(15);
  const m1 = ease(f, t0 + 1, 12), m2 = ease(f, t0 + 12, 12);
  const rack = easeIO(f, t0 + 28, 30);
  const creep = easeIO(f, t0 + 60, Math.max(20, p.dur - t0 - 60));
  // round 2 (j1, j2, j3): the penalty stick stays tack sharp; only the bare stick comes up out of soft focus. The creep stays centred
  // so the AUTOMATIC FAIL tag keeps 48 px inside the frame, and each tag hangs on a leader line to its mark.
  const cam = (fr: number): Cam => ({z: 1.0 + 0.08 * creep, fx: 540, fy: lerp(960, 900, creep)});
  const tag = (y: number, text: string, k: number) => (
    <g opacity={Math.min(1, k * 1.5)} transform={`translate(${-60 - 160 * (1 - k)} ${y})`}>
      <rect x={-monoW(text, 26) - 30} y={-26} width={monoW(text, 26) + 24} height={44} rx={5} fill={C.ivory} stroke={INK} strokeWidth={4} />
      <text x={-18} y={6} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.tomato}>{text}</text>
      <line x1={-6} y1={-4} x2={44} y2={-4} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={46} cy={-4} r={5} fill={C.tomato} stroke={INK} strokeWidth={2} />
    </g>
  );
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={1240} size={32} text="PENALTY · EVERY STEP MARKED ACCURACY · ?" displayLines={['PENALTY · EVERY STEP MARKED', 'ACCURACY · ?']} p={plateSeq(f, [t0 + 4], 0)} />
    </>}>
      <SVG>
        <Room f={f} id="r5" />
        <NearTable f={f} v={2} />
        <Cast f={f} seed={5}>
        <g transform={`rotate(${0.8 * Math.sin(f / 9) * Math.exp(-Math.max(0, f - t0 - 14) / 30)} 420 1180)`}>
          <Stick x={420} y={1180} s={1.0} marks={m1 + m2} f={f} />
        </g>
        <g transform="translate(420 1180)">{tag(-462, 'WARNING', m1)}{tag(-582, 'AUTOMATIC FAIL', m2)}</g>
        <g style={{filter: `blur(${lerp(4, 0, rack)}px)`}}>
          <Stick x={740} y={1040} s={0.92} bare f={f} />
          <rect x={704} y={1040 - 0.92 * 636} width={3} height={0.92 * 630} fill={C.cursor} opacity={0.9 * rack} />
        </g>
        </Cast>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the signature, overhead, 35 pages fan, the blank row
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const fan = ease(f, b(17), 30);
  const span = Math.max(10, b(18) - b(17) - 24);
  const count = Math.min(35, Math.floor(1 + 34 * clamp01((f - b(17) - 2) / span)));
  const sweep = clamp01((f - b(17) - 2) / span);
  const tickPop = settle(f, b(17) + 2 + Math.floor(((count - 1) / 34) * span), 1, 2);
  const move = easeIO(f, b(18) - 14, 22);
  const bend = easeIO(f, b(18) - 2, 14);
  const row4 = ease(f, b(19), 16);
  const look = f >= b(19) + 8 ? Math.sign(Math.sin((f - b(19) - 8) / 14)) : 0;
  const T = [b(17), b(18), b(19)];
  const ang = lerp(-62, 62, sweep);
  const cam = (fr: number): Cam => ({z: lerp(1.08, 1.0, easeIO(fr, 0, b(18) - 14)) * lerp(1, 1.18, move), fx: 540, fy: lerp(900, 880, move)});
  const pivot = {x: 540, y: 1220};
  const tx = pivot.x + 470 * Math.sin((ang * Math.PI) / 180), ty = pivot.y - 470 * Math.cos((ang * Math.PI) / 180);
  return (
    <Frame p={p} cam={cam} overlay={<>
      <NearTable f={f} v={3} />
      <Plate x={540} y={1240} size={40} text="35 PAGES" p={plateSeq(f, T, 0, {around: true})} />
      <Plate x={540} y={1240} size={30} dark text="35 PAGES · NO ACCURACY STANDARD IN THE BID" maxW={1040} p={plateSeq(f, T, 1, {around: true})} />
      <Plate x={540} y={1240} size={28} dark text="PERSON REVIEWS A FLAG · THE BID DOESN'T SAY" maxW={1040} p={plateSeq(f, T, 2, {around: true})} />
    </>}>
      <SVG>
        <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill={C.dark} />
        <rect data-band="ok" x={-40} y={0} width={1160} height={1920} fill={C.walnutD} opacity={0.5} />
        <ellipse cx={540} cy={860} rx={500} ry={460} fill={C.lamp} opacity={0.2 * (1 - 0.7 * move)} />
        <g opacity={1 - 0.55 * move}>
          {Array.from({length: 35}).map((_, i) => {
            const a = lerp(-70, 70, i / 34) * fan;
            const near = Math.abs(a - ang) < 5 && move < 0.5 && sweep > 0 && sweep < 1;
            return (
              <g key={i} transform={`translate(${pivot.x} ${pivot.y}) rotate(${a}) translate(0 -380)`}>
                <rect x={-86} y={-144} width={184} height={250} rx={5} fill="#000" opacity={0.22} />
                <rect x={-92} y={-150} width={184} height={250} rx={5} fill={near ? '#FFFFFF' : i % 2 ? C.paper : C.paperS} stroke={INK} strokeWidth={3} />
                <rect x={-92} y={60} width={184} height={40} fill={C.paperD} opacity={0.35} />
                <rect x={-92} y={-150} width={10} height={250} fill="#FFFFFF" opacity={0.35} />
                {[0, 1, 2, 3, 4].map((j) => <line key={j} x1={-62} x2={62 - (j % 2) * 30} y1={-110 + j * 36} y2={-110 + j * 36} stroke={C.graphite} strokeWidth={3} opacity={0.45} />)}
              </g>
            );
          })}
        </g>
        {/* the caustic spot travels page to page and finds no accuracy row */}
        {sweep > 0 && sweep < 1 && move < 1 && <circle cx={tx} cy={ty} r={150} fill={C.lamp} opacity={0.35 * (1 - move)} />}
        {sweep > 0 && sweep < 1 && move < 1 && <circle cx={tx} cy={ty} r={70} fill="#FFFFFF" opacity={0.75 * (1 - move)} />}
        {sweep > 0 && sweep < 1 && move < 1 && <circle cx={tx} cy={ty} r={28} fill="#FFFFFF" opacity={0.95 * (1 - move)} />}
        {/* the folder tab counter */}
        <g opacity={fan * (1 - move)} transform={`translate(540 520) scale(${1 + 0.12 * tickPop})`}>
          <path d="M-120 30 L-100 -34 L100 -34 L120 30 Z" fill={C.mustard} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>{`${count} / 35`}</text>
        </g>
        {/* Dotty at the fan's head bends into the glass over her ACCURACY row; the cursor lights her face from below */}
        {move > 0 && (
          <g opacity={Math.min(1, move * 1.6)} transform={`translate(0 ${lerp(140, 0, move)})`}>
            <DottyLit cues={[b(18), b(19)]} x={540} y={1180} f={f} scale={1.55} mood={f >= b(19) ? 'wary' : 'read'} dark={1 - 0.55 * row4} lean={-3 * bend} sq={0.35 * bend + 0.4 * p.acc}
              look={look} magRow={bend} faceLight={bend} armR={lerp(30, 6, bend)} armL={12 + 4 * Math.sin(f / 17)} id="d6" gain={1.8} />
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
        <NearTable f={f} v={4} />
        <Stick x={860} y={1160} s={0.7} bare f={f} />
        <DottyLit cues={[b(20), b(20) + 22, b(21)]} x={540} y={1240} f={f} scale={1.15} armR={lerp(40, 120, lift) + 5 * Math.sin(f / 13)} armL={12 + 6 * Math.sin(f / 17 + 1)} glow={swell} mag={mag} mood="curious" id="d7"
          gain={1.8} lean={2.2 * Math.sin(f / 21)} sq={0.3 * Math.sin(f / 16) + 0.3 * settle(f, b(20) + 4, 1, 5)} look={f > b(20) + 18 && f < b(21) ? 1 : 0} />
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
  const voice = useVoice();
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f)};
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
