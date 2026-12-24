import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {IdleFigure} from './lib/figureidle';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Hark, NoteRibbon, CloudCabinet, HopFile, KneeBrace, SCRIBE} from './lib/scribe';
import {ExamRoomBG, EXAM} from './lib/biomes';
import {Character} from './lib/Character';
import {Hand, HandPencil} from './lib/hand';
import {ModelledFolder} from './lib/folder';
import {BrassPlate} from './lib/bench';
import {AlaskaOutline} from './lib/akgeo';
import {Spruce} from './lib/rail';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1222Ids';

// The Bar for These Ears, 2026-12-22. art_direction.json (Gate 0 round 2). Per the state's awards file, Alaska's health department
// notified 34 Year 2 Rural Health Transformation awards worth $12,151,966.91, and the largest so far, a preliminary $1,606,300 to
// OrthoAlaska LLC, moves the practice to a cloud record system that comes with an ambient AI scribe. HARK is the scribe, never the
// record system (the CloudCabinet is faceless). The yardstick is one randomized trial's about 22 minutes a day less on notes, drawn
// as one inked lime tick. A second trial found AI notes occasionally wrong, so the clinician's magenta pencil has the last word.
// Neither trial ran in Alaska: the frost-hatched band straddles the tick, not yet measured. No vendor, nothing from the practice's site.
// ROUGH CUT (Phase 5 step 3a): every shot staged at its time with the net-new rig, polish comes in passes after roughcut.mp4.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1C1022', card: '#F4F2FA', wall: '#9AA6D6', rail: '#6F7DB8', floor: '#3B2340',
  maple: '#C9A27E', mapleD: '#8E6A4C', check: '#F3E1DC', checkD: '#DCC3BC', green: '#2F7A54',
  ash: '#E9E1D2', ashD: '#B9AE98', lime: '#B7E34A', limeD: '#86AD2A', amber: '#FFB000', magenta: '#D6336C',
  frost: '#DDE3F7', snow: '#EAF1FA', snowS: '#B8C4E0', sky0: '#C9D2EE', sky1: '#F7C8B0', spruce: '#4B5A6E',
  plum: '#3B2340', skin: '#C98E6A', skin2: '#8E5E3E', scrubs: '#5C6AA8',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lin = (f: number, a: number, d: number) => clamp01((f - a) / Math.max(1, d));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: pale lilac card, plum-black type, one weight, sized to its string by arithmetic. rule = a magenta or lime underline. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; rule?: string; small?: string}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020, rule, small}) => {
  const ls = displayLines ?? [text ?? ''];
  const smallSize = Math.round(size * 0.62);
  const w = Math.min(maxW, Math.max(...ls.map((l) => monoW(l, size)), small ? monoW(small, smallSize) : 0) + 56);
  const h = ls.length * (size + 16) + 14 + (small ? smallSize + 12 : 0);
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(ls.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  const fr = useCurrentFrame();
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const sc = (0.88 + 0.12 * Math.min(1, k * 1.15)) * (1 + 0.01 * Math.sin(fr / 11 + x * 0.01));
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill={INK} opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={C.card} stroke={INK} strokeWidth={4} />
      {rule && <rect x={-w / 2 + 14} y={h / 2 - 12} width={w - 28} height={5} rx={2.5} fill={rule} />}
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={INK}>{l}</text>
      ))}
      {small && <text x={0} y={h / 2 - 16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={smallSize} letterSpacing={1.2} fill="#4A3A55">{small}</text>}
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
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.wall, tag = true, children}) => {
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
      <GradeLayer f={p.f} bloom={0.08} vignette={0.3} grain={0.05} warmth={0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ shared props
/**
 * one ivory-rose award check standing upright on its bottom edge. Origin at its base centre. blank = the plain back (no $, no numeral),
 * flip 0..1 turns it edge-on and round to the name face, eyes gives it two ink dots that look up or back (lookX, lookY), lean in degrees.
 */
const Check: React.FC<{x: number; y: number; w: number; h: number; blank?: boolean; flip?: number; name?: boolean; eyes?: boolean; lookX?: number; lookY?: number;
  lean?: number; stamp?: number; sq?: number; blur?: number; f: number; seed?: number}> =
({x, y, w, h, blank = false, flip = 0, name = false, eyes = true, lookX = 0, lookY = 0, lean = 0, stamp = 0, sq = 0, blur = 0, f, seed = 0}) => {
  const fl = Math.abs(Math.cos(clamp01(flip) * Math.PI));
  const showName = name && flip > 0.5;
  const sx = Math.max(0.04, fl) * (1 + 0.1 * sq), sy = 1 - 0.1 * sq;
  const blink = (f + seed * 23) % 120 > 115;
  const big = w > 120;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${sx} ${sy})`}>
      {blur > 0.01 && [1, 2, 3].map((i) => <rect key={i} x={-w / 2} y={-h + i * 24 * blur} width={w} height={h} fill={C.check} opacity={0.18} />)}
      <rect x={-w / 2 + 6} y={-h + 8} width={w} height={h} fill={INK} opacity={0.2} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={3} fill={C.check} stroke={INK} strokeWidth={big ? 4 : 2.5} />
      <rect x={-w / 2} y={-h} width={w * 0.22} height={h} fill="#FFF2EE" opacity={0.6} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={3} fill="none" stroke={INK} strokeWidth={big ? 4 : 2.5} />
      {!blank && (
        <g>
          <rect x={-w / 2 + (big ? 10 : 4)} y={-h + (big ? 10 : 4)} width={w - (big ? 20 : 8)} height={h - (big ? 20 : 8)} fill="none" stroke={C.green} strokeWidth={big ? 4 : 2} />
          {big && !showName && (
            <g>
              {[0.42, 0.52, 0.62].map((t, i) => <line key={i} x1={-w / 2 + 26} y1={-h + h * t} x2={w / 2 - 26 - i * 18} y2={-h + h * t} stroke={C.green} strokeWidth={3} opacity={0.6} />)}
              <rect x={-w / 2 + 26} y={-h + h * 0.7} width={w - 52} height={44} fill="#FFF8F4" stroke={C.green} strokeWidth={3} />
              <text x={-w / 2 + 34} y={-h + h * 0.7 + 32} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.green}>$</text>
              <path d={`M ${-w / 2 + 60} ${-h + h * 0.7 + 26} q 14 -12 28 0 t 28 0 t 28 0`} stroke={INK} strokeWidth={3} fill="none" />
            </g>
          )}
          {!big && [0.5, 0.62].map((t, i) => <line key={i} x1={-w / 2 + 7} y1={-h + h * t} x2={w / 2 - 7} y2={-h + h * t} stroke={C.green} strokeWidth={2} opacity={0.5} />)}
          {showName && (
            <g>
              <rect x={-w / 2 + 16} y={-h + h * 0.4} width={w - 32} height={150} fill="#FFF8F4" stroke={C.green} strokeWidth={3} />
              <text x={0} y={-h + h * 0.4 + 46} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>ORTHOALASKA</text>
              <text x={0} y={-h + h * 0.4 + 72} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>LLC</text>
              <text x={0} y={-h + h * 0.4 + 116} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.green}>$1,606,300</text>
            </g>
          )}
        </g>
      )}
      {blank && <path d={`M ${-w / 2 + 14} ${-h * 0.3} q ${w * 0.3} -8 ${w - 28} 0`} stroke={C.checkD} strokeWidth={3} fill="none" />}
      {stamp > 0.01 && (
        <g transform={`translate(0 ${-h + h * 0.22}) rotate(-8)`} opacity={clamp01(stamp)}>
          <rect x={-w / 2 + 8} y={-24} width={w - 16} height={48} rx={4} fill="none" stroke={C.green} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(28, (w - 30) / 7.6)} letterSpacing={1} fill={C.green}>PRELIMINARY</text>
        </g>
      )}
      {eyes && fl > 0.3 && (
        <g transform={`translate(0 ${-h + Math.min(60, h * 0.16)})`}>
          {[-1, 1].map((sd) => (
            <g key={sd}>
              <ellipse cx={sd * w * 0.18} cy={0} rx={big ? 13 : 5} ry={blink ? 1.5 : big ? 15 : 6} fill="#FFFFFF" stroke={INK} strokeWidth={big ? 3 : 1.6} />
              {!blink && <circle cx={sd * w * 0.18 + lookX * (big ? 6 : 2.5)} cy={lookY * (big ? 7 : 3)} r={big ? 6.5 : 2.6} fill={INK} />}
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

/** the 33 narrow checks in two staggered receding ranks, the tallest's slot (x 420 to 660) left open. */
const RANKS = (() => {
  const back: {x: number; h: number}[] = [], front: {x: number; h: number}[] = [];
  for (let i = 0; i < 17; i++) back.push({x: 180 + i * 45, h: 150 + ((i * 53) % 110)});
  let i = 0;
  for (let x = 196; x <= 900 && front.length < 16; x += 46) {
    if (x > 400 && x < 680) continue;
    front.push({x, h: 180 + ((i * 71) % 130)});
    i++;
  }
  while (front.length < 16) front.push({x: 940 + (front.length - 14) * 40, h: 190});
  return {back, front};
})();

const Ranks: React.FC<{f: number; riffle?: number; lean?: number; look?: number; blank?: boolean; lookY?: number; skipX?: [number, number]}> =
({f, riffle = 0, lean = 0, look = 0, blank = false, lookY = -0.6, skipX}) => (
  <g>
    {RANKS.back.map((c, i) => {
      if (skipX && c.x > skipX[0] && c.x < skipX[1]) return null;
      const hop = riffle > 0 ? -18 * Math.max(0, Math.sin(clamp01(riffle * 2.2 - i * 0.06) * Math.PI)) : 0;
      return <Check key={`b${i}`} f={f} seed={i} x={c.x} y={1048 + hop} w={34} h={c.h * 0.82} blank={blank} lean={lean * 0.8 + 1.2 * Math.sin(f / 30 + i)} lookX={look} lookY={lookY} />;
    })}
    {RANKS.front.map((c, i) => {
      if (skipX && c.x > skipX[0] && c.x < skipX[1]) return null;
      const hop = riffle > 0 ? -24 * Math.max(0, Math.sin(clamp01(riffle * 2.2 - i * 0.06 - 0.1) * Math.PI)) : 0;
      return (
        <g key={`f${i}`}>
          <ContactShadow cx={c.x} cy={1082} rx={26} ry={5} opacity={0.35} blur={4} />
          <Check f={f} seed={i + 40} x={c.x} y={1080 + hop} w={42} h={c.h} blank={blank} lean={lean + 1.5 * Math.sin(f / 26 + i * 1.3)} lookX={look} lookY={lookY} />
        </g>
      );
    })}
  </g>
);

/** the pale ash yardstick: an ink-line border, no printed numbers, an optional lime tick and the frost-hatched ALASKA band. */
const Yardstick: React.FC<{x: number; top: number; bot: number; w?: number; tick?: number; tickY?: number; frost?: number; glow?: number; wobble?: number; id: string; shimmer?: number}> =
({x, top, bot, w = 64, tick = 0, tickY = 760, frost = 0, glow = 0, wobble = 0, id, shimmer = 0}) => {
  const fr = clamp01(frost);
  return (
    <g transform={`rotate(${wobble} ${x} ${bot})`}>
      <defs>
        <pattern id={`${id}h`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="16" height="16" fill={INK} opacity={0.6} />
          <rect width="7" height="16" fill={C.frost} />
        </pattern>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F6F0E4" />
          <stop offset="0.5" stopColor={C.ash} />
          <stop offset="1" stopColor={C.ashD} />
        </linearGradient>
      </defs>
      <ContactShadow cx={x} cy={bot + 2} rx={w * 0.9} ry={8} opacity={0.4} blur={6} />
      <rect x={x - w / 2 + 6} y={top + 8} width={w} height={bot - top} fill={INK} opacity={0.22} />
      <rect x={x - w / 2} y={top} width={w} height={bot - top} rx={4} fill={`url(#${id}a)`} stroke={INK} strokeWidth={4} />
      <rect x={x - w / 2 + 6} y={top + 6} width={w - 12} height={bot - top - 12} rx={2} fill="none" stroke={C.ashD} strokeWidth={2} />
      {Array.from({length: Math.floor((bot - top) / 40)}).map((_, i) => (
        <line key={i} x1={x - w / 2 + 6} y1={top + 20 + i * 40} x2={x - w / 2 + (i % 2 ? 16 : 24)} y2={top + 20 + i * 40} stroke={C.ashD} strokeWidth={2} opacity={0.2} />
      ))}
      {fr > 0.01 && (
        <g opacity={fr}>
          <rect x={x - w / 2 - 14} y={tickY - 60} width={w + 28} height={120} fill={C.plum} opacity={0.6} />
          <rect x={x - w / 2 - 14} y={tickY - 60} width={w + 28} height={120} fill={`url(#${id}h)`} opacity={0.85 + 0.15 * Math.sin(shimmer)} stroke="#3B2340" strokeWidth={1.5} />
          {/* the clear margin either side of the lime tick, unhatched */}
          <rect x={x - w / 2 - 14} y={tickY - 13} width={w + 28} height={26} fill={C.ash} />
          <text x={x + w / 2 + 22} y={tickY - 70} fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK} opacity={0.9}>ALASKA</text>
        </g>
      )}
      {tick > 0.01 && (
        <g>
          {glow > 0.01 && <rect x={x - w / 2 - 30} y={tickY - 22} width={w + 60} height={44} rx={10} fill={C.lime} opacity={0.35 * glow} />}
          <rect x={x - w / 2 - 12} y={tickY - 8} width={(w + 24) * clamp01(tick)} height={16} fill={C.lime} stroke={INK} strokeWidth={2} />
          <path d={`M ${x - w / 2 - 12} ${tickY - 8} l 10 8 l -10 8`} fill={INK} opacity={0.8} />
        </g>
      )}
    </g>
  );
};

/** the PRELIMINARY rubber stamp with its STATE HEALTH DEPT handle tag. Origin at the stamp face centre. */
const Stamp: React.FC<{x: number; y: number; s?: number; sq?: number; tag?: boolean}> = ({x, y, s = 1, sq = 0, tag = true}) => (
  <g transform={`translate(${x} ${y}) scale(${s * (1 + 0.12 * sq)} ${s * (1 - 0.14 * sq)})`}>
    <rect x={-90} y={-26} width={180} height={26} rx={4} fill="#3E4A3A" stroke={INK} strokeWidth={4} />
    <rect x={-96} y={-58} width={192} height={34} rx={6} fill="#8E6A4C" stroke={INK} strokeWidth={4} />
    <rect x={-22} y={-150} width={44} height={96} rx={10} fill="#5A3A5F" stroke={INK} strokeWidth={4} />
    <ellipse cx={0} cy={-162} rx={50} ry={28} fill="#5A3A5F" stroke={INK} strokeWidth={4} />
    <ellipse cx={-14} cy={-170} rx={16} ry={7} fill="#7E5A86" />
    {tag && (
      <g transform="translate(50 -128) rotate(8)">
        <line x1={-22} y1={0} x2={0} y2={10} stroke={INK} strokeWidth={3} />
        <rect x={0} y={-4} width={252} height={44} rx={6} fill={C.card} stroke={INK} strokeWidth={3} />
        <text x={126} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={21} fill={INK}>STATE HEALTH DEPT</text>
      </g>
    )}
  </g>
);

/** wordless speech bubbles drifting from (x0, y0) toward a cup at (x1, y1). */
const Bubbles: React.FC<{f: number; x0: number; y0: number; x1: number; y1: number; n?: number; on?: number}> = ({f, x0, y0, x1, y1, n = 4, on = 1}) => (
  <g opacity={clamp01(on)}>
    {Array.from({length: n}).map((_, i) => {
      const t = ((f * 0.022 + i / n) % 1);
      const x = lerp(x0, x1, t), y = lerp(y0, y1, t) - 60 * Math.sin(t * Math.PI);
      const sc = 1 - 0.6 * t;
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${sc})`} opacity={t < 0.85 ? 1 : (1 - t) / 0.15}>
          <path d="M -34 -22 Q -34 -40 0 -40 Q 34 -40 34 -22 Q 34 -4 4 -4 L -10 10 L -6 -4 Q -34 -4 -34 -22 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} />
          {[-14, 0, 14].map((dx) => <circle key={dx} cx={dx} cy={-22} r={3.5} fill={INK} />)}
        </g>
      );
    })}
  </g>
);

// ------------------------------------------------------------------ S1: the biggest check has ears
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k3 = b(3), k4 = b(4), k5 = b(5);
  // the tallest rockets up: already in flight on frame 0, lands with a squash
  const rise = interpolate(f, [0, 9, 13, 18], [0.55, 1.06, 0.97, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const tallH = 420 * rise;
  const blur = f < 10 ? 1 - f / 10 : 0;
  const sq = Math.max(0, settle(f, 9, 1, 4));
  // the ears pop on 'comes' with a boing; never above y575 at max overshoot
  const pop = ease(f, k3, 14);
  const stalk = 266 * pop + 10 * settle(f, k3 + 8, 1, 5);
  // the stamp: a slow menacing descent from the top edge, then the drop
  const desc = easeIO(f, k4, Math.max(8, k5 - k4 - 6));
  const drop = ease(f, k5 - 6, 6);
  const stampY = f < k4 ? -260 : lerp(lerp(-260, 470, desc), 660, drop);
  const landed = f >= k5;
  const stampSq = landed ? Math.max(0, settle(f, k5, 1, 4)) : 0;
  const flip = easeIO(f, k5 + 14, 16);
  const ink = landed ? 1 : 0;
  const duck = ease(f, k5, 8);
  const flatten = Math.max(ease(f, k4 + 10, 20) * 0.6, duck);
  const yaw = f > k4 && f < k5 ? -20 : 18 * Math.sin(f / 14) * pop * (1 - flatten);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, p.dur)), fx: 540, fy: lerp(960, 900, easeIO(fr, 0, p.dur))});
  const T = [0, k3, k5];
  return (
    <Frame p={p} cam={cam} bg={C.wall} overlay={<>
        <Plate x={540} y={525} size={36} text="THE BIGGEST CHECK SO FAR HAS EARS" p={plateSeq(f, T, 0)} />
        <Plate x={540} y={525} size={36} text="COMES WITH EARS" p={plateSeq(f, T, 1)} />
        <Plate x={540} y={545} size={30} text="$1,606,300 · ORTHOALASKA LLC" displayLines={['$1,606,300 · ORTHOALASKA LLC', "PRELIMINARY · PER THE STATE'S AWARDS FILE"]} p={plateSeq(f, T, 2)} />
        <Plate x={540} y={1150} size={34} text="34 AWARDS · $12,151,966.91" p={ease(f, 2, 10) * (1 - ease(f, k5 - 4, 8))} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="side" counterY={1080} id="s1room" />
        <Ranks f={f} riffle={clamp01(f / 26)} lean={-6 * ease(f, 12, 14) + 4 * ease(f, k3 + 4, 10)} look={f > k3 ? 0.6 : 0} lookY={f > k3 ? -0.8 : -0.4} />
        <Hark f={f} x={540} y={1080} s={1} stalk={stalk * (1 - 0.45 * duck)} perk={0.5 + 0.5 * pop} droop={flatten} earYawL={yaw} earYawR={yaw} id="s1h" mood="curious" />
        <ContactShadow cx={540} cy={1084} rx={120} ry={10} opacity={0.4} />
        <Check f={f} x={540} y={1080} w={200} h={tallH} sq={sq} blur={blur} flip={flip} name stamp={ink * (1 - flip * 2)} lookX={f > k3 && f < k4 ? -0.6 : f > k4 ? 0 : 0.2}
          lookY={f > k3 && f < k4 ? -1 : f > k4 ? -1 : 0} lean={f > k3 && f < k3 + 20 ? -3 * Math.sin((f - k3) / 2) : 0} />
        {f >= k4 && f < k5 + 40 && <ellipse cx={540} cy={790} rx={lerp(30, 110, desc)} ry={lerp(10, 30, desc)} fill={INK} opacity={0.22 * desc * (1 - ease(f, k5 + 8, 20))} />}
        {f >= k4 && <g opacity={1 - ease(f, k5 + 12, 10)}><Stamp x={540} y={stampY} s={1} sq={stampSq} /></g>}
        {blur > 0 && [0, 1, 2, 3].map((i) => <line key={i} x1={455 + i * 30} y1={1080 - tallH + 40} x2={455 + i * 30} y2={1080 - tallH + 160} stroke="#FFFFFF" strokeWidth={4} opacity={0.6 * blur} />)}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the record system, and the AI part
const TABLE_X = 1260; // world x of the exam table
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k7 = b(7), k8 = b(8), k9 = b(9), k10 = b(10), k12 = b(12);
  // the whip in, the records wall, then the truck to the exam table
  const whip = 1 - ease(f, 0, 14);
  const truck = easeIO(f, k9 - 22, 26);
  const pan = -260 * whip + 720 * truck;
  // Hark: on the counter at world 640, hops onto the exam table at world 1330 during the truck
  const hop = easeIO(f, k9 - 22, 24);
  const hx = lerp(720, 1330, hop), hy = lerp(1080, 1000, hop) - 160 * Math.sin(hop * Math.PI);
  const jam = f > k7 && f < k7 + 26 ? 1 : 0;
  const cobweb = ease(f, k7 + 10, 16);
  const files = [0, 1, 2, 3].map((i) => lin(f, k7 + 18 + i * 7, 16));
  const stickOn = ease(f, k8, 7);
  const peel = easeIO(f, k8 + 34, 14);
  const voice = useVoice();
  const accent = voice.accentAt(p.from + f);
  const nod = f > k9 ? Math.max(0, Math.sin((f - k9) / 4)) * (f < k9 + 40 ? 1 : 0.3) : 0;
  const ribbon = lin(f, k10, 40);
  const stick = ease(f, k12, 10);
  const knock = settle(f, k12 + 8, 1, 4);
  const T = [0, k7, k8, k10, k12];
  const handLift = clamp01(1 - Math.abs(f - (k8 - 2)) / 8);
  return (
    <Frame p={p} cam={() => ({z: 1.0, fx: 540, fy: 960})} bg={C.wall} overlay={<>
        <Plate x={540} y={520} size={30} text="NEARLY 600 STAFF · STATEWIDE · THE PRACTICE SAYS" displayLines={['NEARLY 600 STAFF · STATEWIDE', 'THE PRACTICE SAYS']} p={plateSeq(f, T, 0)} />
        <Plate x={540} y={1240} size={32} text="LEGACY RECORDS · CLOUD RECORD SYSTEM" p={plateSeq(f, T, 1)} />
        <Plate x={540} y={1240} size={32} text="AMBIENT SCRIBE · THE AI PART" displayLines={['LEGACY RECORDS · CLOUD · AMBIENT SCRIBE', 'THE SCRIBE IS THE AI PART']} p={plateSeq(f, T, 2)} rule={C.amber} />
        <g opacity={ease(f, k9, 8) * (1 - ease(f, k10 + 20, 10))}>
          <Plate x={790} y={780} size={20} text="IN A TRIAL · PATIENTS TOLD · COULD DECLINE" displayLines={['IN A TRIAL · PATIENTS TOLD', 'COULD DECLINE · 22 DECLINED']} p={1} />
        </g>
        <Plate x={420} y={560} size={32} text="LISTENS · DRAFTS THE NOTE" p={plateSeq(f, T, 3)} />
        <Plate x={380} y={600} size={34} text="SO WHAT'S IT WORTH?" p={plateSeq(f, T, 4)} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} pan={pan} window="back" windowX={1500} windowY={560} windowW={300} windowH={360} counterY={1080} lightboxX={1060} doorX={-40} id="s2room" />
        <g transform={`translate(${-pan} 0)`}>
          {/* the blank brushed door tag, rattling on its hook */}
          <g transform={`translate(${60} 700) rotate(${f < 50 ? 8 * Math.sin(f / 2) * (1 - f / 50) : 0})`}>
            <line x1={0} y1={-30} x2={0} y2={0} stroke={INK} strokeWidth={3} />
            <rect x={-60} y={0} width={120} height={70} rx={6} fill="#C9CED8" stroke={INK} strokeWidth={3.5} />
            <rect x={-52} y={8} width={104} height={54} rx={4} fill="#DDE1E8" />
          </g>
          <CloudCabinet f={f} x={250} y={1080} variant="legacy" label="LEGACY RECORDS" jam={jam} cobweb={cobweb} drawer={ease(f, k7 + 4, 10) * 0.5} wheeze={lin(f, k7 + 2, 18)} id="s2leg" />
          <CloudCabinet f={f} x={520} y={1080} variant="cloud" label="CLOUD RECORD SYSTEM" sticker={stickOn * (1 - peel)} id="s2cld" />
          {files.map((t, i) => t > 0 && t < 1 ? <HopFile key={i} x0={300} y0={880} x1={500} y1={790} p={t} h={140} s={1} /> : null)}
          {/* the record system arrow keeps pointing at the cabinet */}
          <g opacity={ease(f, k8 + 30, 10)}>
            <path d="M 420 640 L 470 700" stroke={INK} strokeWidth={5} />
            <path d="M 470 700 l -22 -4 l 10 -16 Z" fill={INK} />
            <rect x={282} y={604} width={212} height={36} rx={5} fill={C.card} stroke={INK} strokeWidth={2.5} />
            <text x={388} y={630} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>RECORD SYSTEM</text>
          </g>
          {/* the label maker swoops in and slaps the sticker */}
          {f > k8 - 14 && f < k8 + 20 && (
            <g transform={`translate(${lerp(200, 560, ease(f, k8 - 14, 12))} ${lerp(500, 900, ease(f, k8 - 14, 12)) - 40 * handLift})`}>
              <rect x={-40} y={-30} width={80} height={60} rx={10} fill="#3A3F52" stroke={INK} strokeWidth={3} />
              <rect x={-30} y={-20} width={40} height={20} rx={3} fill="#B7E3FF" />
            </g>
          )}
          {/* the exam table set: patient seated in a knee brace, clinician beside her */}
          <IdleFigure f={f} x={TABLE_X + 210} footY={1300} h={420} seed={3} cues={[k9, k9 + 20]}>
            <Character frame={f} x={TABLE_X + 210} y={1300} scale={1.25} facing={-1} outfit="scrubs" pose={f > k9 - 4 && f < k10 + 10 ? 'point' : 'stand'} gesture={ease(f, k9 - 4, 10)} hair="#2E2420" skin={C.skin2} />
          </IdleFigure>
          <IdleFigure f={f} x={TABLE_X - 120} footY={1180} h={400} seed={7} cues={[k9, k9 + 14, k10]}>
          <g transform={`rotate(${3 * nod} ${TABLE_X - 120} 900)`}>
            <Character frame={f} x={TABLE_X - 120} y={1180} scale={1.15} facing={1} outfit="flannel" pose="stand" hair="#5a3a22" hairStyle="long" skin={C.skin} look={-8 + 10 * nod} talking={f > k9 + 12 ? voice.opennessAt(p.from + f) : 0} />
          </g>
          </IdleFigure>
          {/* the table front hides her hips, her shins dangle with the brace */}
          <rect x={TABLE_X - 260} y={1040} width={520} height={70} rx={18} fill={EXAM.table} stroke={INK} strokeWidth={4} />
          <rect x={TABLE_X - 250} y={1036} width={500} height={14} fill={EXAM.paper} stroke={INK} strokeWidth={2} />
          {[-150, -96].map((dx, i) => (
            <g key={i} transform={`rotate(${i === 0 ? 4 * Math.sin(f / 12) : 0} ${TABLE_X + dx} 1090)`}>
              <rect x={TABLE_X + dx - 20} y={1090} width={40} height={170} rx={14} fill="#3A4A5C" stroke={INK} strokeWidth={3} />
              <rect x={TABLE_X + dx - 24} y={1252} width={52} height={24} rx={10} fill="#2B2F3A" stroke={INK} strokeWidth={3} />
            </g>
          ))}
          <KneeBrace x={TABLE_X - 150} y={1110} s={0.7} flex={f > k9 + 12 ? 0.5 + 0.5 * Math.sin(f / 5) : 0} />
          {f > k9 + 8 && <Bubbles f={f} x0={TABLE_X - 80} y0={760} x1={hx - 60} y1={hy - 200} on={ease(f, k9 + 8, 8)} />}
          {ribbon > 0 && <NoteRibbon f={f} x={hx + 30} y={hy - 34} s={0.5} w={520} progress={ribbon} id="s2nr" curl={0.8} />}
          <Hark f={f} x={hx} y={hy} s={0.95} id="s2h" sticker={peel > 0.5 ? 1 : 0} perk={0.6 + 0.4 * ease(f, k8 + 40, 10) + 0.2 * accent} slot={ribbon > 0 ? 1 : 0}
            mood={f > k12 + 4 ? 'gulp' : ribbon > 0 ? 'beam' : f > k8 ? 'curious' : 'idle'} lookY={f > k12 ? -1 : 0} look={f > k12 ? 0.8 : f < k9 ? -0.6 : -0.4}
            listen={f > k9 ? 1 : 0.3} earYawL={f > k9 ? -24 : 0} earYawR={f > k9 + 20 ? -30 : 0} squash={hop > 0.95 && hop < 1 ? 0.6 : 0} />
          {peel > 0.02 && peel < 0.98 && (
            <g transform={`translate(${lerp(550, hx + 50, peel)} ${lerp(910, hy - 80, peel) - 80 * Math.sin(peel * Math.PI)}) rotate(${peel * 360})`}>
              <rect x={-38} y={-20} width={76} height={40} rx={6} fill={C.amber} stroke={INK} strokeWidth={3} />
              <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>AI</text>
            </g>
          )}
        </g>
        {/* the blank yardstick knocks up at screen x760 beside Hark */}
        {stick > 0.01 && (
          <g transform={`translate(${lerp(300, 0, stick)} 0)`}>
            <Yardstick x={760} top={470} bot={1000} id="s2y" wobble={2.5 * knock} />
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the 22-minute slice (the signature, one locked frame)
const CLK = {x: 380, y: 680, r: 150};
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k14 = b(14), k15 = b(15);
  const unwind = easeIO(f, k14, Math.max(10, k15 - k14 - 4));
  const m0 = 288, m1 = 156; // minute hand degrees: 10:48 unwinding 22 minutes to 10:26
  const mA = f < k14 ? m0 + 6 * Math.floor(f / 30) * 0.5 : lerp(m0, m1, unwind);
  const peel = lin(f, k15, 6);
  const fly = easeIO(f, k15 + 6, 14);
  const slam = f >= k15 + 20;
  const wob = slam ? settle(f, k15 + 20, 3, 6) : 0;
  const tick = slam ? 1 : 0;
  // the wedge's centre of mass flies from the dial to the stick, crossing mid-frame at about (580, 720)
  const sx = lerp(CLK.x + 40, 780, fly), sy = lerp(CLK.y + 10, 760, fly) - 60 * Math.sin(fly * Math.PI);
  const wedgeScale = lerp(1, 0.25, fly);
  const lift = ease(f, k14 + 4, 10);
  const stretch = ease(f, k15 + 22, 14);
  const notesFall = ease(f, 10, 18);
  const wedgePath = (r: number, a0: number, a1: number) => {
    const P = (a: number) => [r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)];
    const [x0, y0] = P(a0), [x1, y1] = P(a1);
    return `M 0 0 L ${x0} ${y0} A ${r} ${r} 0 0 0 ${x1} ${y1} Z`;
  };
  const T = [0, k14, k15];
  const accent = p.acc;
  return (
    <Frame p={p} cam={(fr) => ({z: lerp(1.0, 1.02, easeIO(fr, 0, p.dur)), fx: 560, fy: 900})} bg={C.wall} overlay={<>
        <Plate x={540} y={1240} size={30} text="RANDOMIZED TRIAL · WISCONSIN + ILLINOIS" p={plateSeq(f, T, 0)} />
        <Plate x={420} y={525} size={32} text="TIME ON NOTES" p={plateSeq(f, T, 1)} />
        <Plate x={400} y={560} size={24} text="ABOUT 22 MIN A DAY LESS ON NOTES · 8-HOUR WORKDAY" displayLines={['RANDOMIZED TRIAL · WISCONSIN + ILLINOIS', 'ABOUT 22 MIN A DAY LESS ON NOTES', '8-HOUR WORKDAY']} p={plateSeq(f, T, 2)} rule={C.lime} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="back" windowX={160} windowY={560} windowW={200} windowH={300} counter={false} railY={980} id="s3room" />
        {/* the clock */}
        <g transform={`translate(${CLK.x} ${CLK.y})`}>
          <circle cx={8} cy={10} r={CLK.r + 14} fill={INK} opacity={0.25} />
          <circle r={CLK.r + 14} fill="#6F7DB8" stroke={INK} strokeWidth={6} />
          <circle r={CLK.r} fill="#FBF8F1" stroke={INK} strokeWidth={4} />
          {Array.from({length: 60}).map((_, i) => {
            const t = (i * 6 * Math.PI) / 180, big = i % 5 === 0;
            return <line key={i} x1={Math.sin(t) * CLK.r * (big ? 0.8 : 0.88)} y1={-Math.cos(t) * CLK.r * (big ? 0.8 : 0.88)} x2={Math.sin(t) * CLK.r * 0.94} y2={-Math.cos(t) * CLK.r * 0.94} stroke={INK} strokeWidth={big ? 6 : 2} />;
          })}
          {f >= k14 && peel < 1 && <path d={wedgePath(CLK.r * 0.86, m0, mA)} fill={C.lime} stroke={INK} strokeWidth={3} opacity={0.9} />}
          <line x1={0} y1={0} x2={0} y2={-CLK.r * 0.5} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${10.6 * 30 + (mA - m0) / 12})`} />
          {f >= k14 && f < k15 && [1, 2, 3].map((i) => <line key={i} x1={0} y1={0} x2={0} y2={-CLK.r * 0.8} stroke={INK} strokeWidth={5} opacity={0.18} transform={`rotate(${mA + i * 7})`} />)}
          <line x1={0} y1={0} x2={0} y2={-CLK.r * 0.8} stroke={INK} strokeWidth={6} strokeLinecap="round" transform={`rotate(${mA})`} />
          <circle r={10} fill="#3B2340" stroke={INK} strokeWidth={2} />
          <path d={`M ${-CLK.r * 0.6} ${-CLK.r * 0.55} q ${CLK.r * 0.3} ${-CLK.r * 0.3} ${CLK.r * 0.7} ${-CLK.r * 0.32}`} stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.5} />
        </g>
        {/* the clinician, hunched over the desk, hands lifting off the keys, then the stretch */}
        <IdleFigure f={f} x={CLK.x} footY={1310} h={480} seed={5} cues={[k14 + 4, k15 + 22]}>
          <Character frame={f} x={CLK.x} y={1310 - 30 * (1 - lift)} scale={1.4} facing={1} outfit="scrubs" pose={stretch > 0.3 ? 'raise' : lift > 0.5 ? 'raise' : 'stand'}
            gesture={stretch > 0.3 ? stretch : lift * 0.45} emotion={f < k14 ? 'worried' : 'neutral'} hair="#2E2420" skin={C.skin2} />
        </IdleFigure>
        {/* the desk */}
        <rect x={60} y={1060} width={700} height={36} fill={C.maple} stroke={INK} strokeWidth={4} />
        <rect x={80} y={1096} width={660} height={230} fill="#7F8BC4" stroke={INK} strokeWidth={4} />
        <rect x={200} y={1030} width={240} height={30} rx={6} fill="#3A3F52" stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={212 + i * 44} y={1036 + (f < k14 && (f + i * 3) % 6 < 2 ? 3 : 0)} width={36} height={14} rx={3} fill="#C9CED8" />)}
        {/* the unfinished notes slide off the edge and flop */}
        <g transform={`translate(${lerp(640, 720, notesFall)} ${lerp(1040, 1300, notesFall * notesFall)}) rotate(${lerp(0, 50, notesFall)})`}>
          {[0, 1, 2].map((i) => <rect key={i} x={-50 + i * 6} y={-20 - i * 6} width={100} height={30} fill="#FBF8F1" stroke={INK} strokeWidth={2.5} />)}
        </g>
        {/* Hark, 140 px wide, on the desk corner a plane forward */}
        {f > k14 && <NoteRibbon f={f} x={640} y={1010} s={0.4} w={480} progress={lin(f, k14, 50)} id="s3nr" />}
        <Hark f={f} x={620} y={1064} s={0.78} id="s3h" listen={1} slot={f > k14 ? 1 : 0} mood={slam ? 'beam' : f > k15 ? 'wide' : 'idle'} look={fly > 0 ? 0.8 : -0.6} lookY={fly > 0 ? -0.6 : -0.3}
          perk={0.5 + 0.5 * (slam ? ease(f, k15 + 20, 8) : 0) + 0.2 * accent} earYawL={-20} earYawR={fly > 0 ? 30 : -10} />
        <Yardstick x={780} top={470} bot={1300} id="s3y" tick={tick} tickY={760} wobble={wob} glow={slam ? 1 - ease(f, k15 + 24, 30) : 0} />
        {/* the lime wedge peeling off and flying to the stick */}
        {peel > 0 && !slam && (
          <g transform={`translate(${sx} ${sy}) scale(${wedgeScale}) rotate(${lerp(0, 90, fly)})`}>
            {fly > 0.1 && fly < 0.9 && [1, 2].map((i) => <path key={i} d={wedgePath(CLK.r * 0.86, m0, m1)} transform={`translate(${-40 * i} ${10 * i})`} fill={C.lime} opacity={0.2} />)}
            <path d={wedgePath(CLK.r * 0.86, m0, m1)} transform={`translate(${-40} ${-10})`} fill={C.lime} stroke={INK} strokeWidth={4} />
          </g>
        )}
        {slam && f < k15 + 30 && <circle cx={780} cy={760} r={20 + 8 * (f - k15 - 20)} fill="none" stroke={C.lime} strokeWidth={6} opacity={1 - (f - k15 - 20) / 10} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the pencil has the last word
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k17 = b(17), k18 = b(18);
  const slide = easeIO(f, 0, 70);
  const glow = ease(f, 40, 14);
  // the hush, then the slam an inch before the drawer
  const slamT = ease(f, k17 - 3, 3);
  const handY = f < k17 - 3 ? lerp(-60, 260, easeIO(f, 0, 40)) + 10 * Math.sin(f / 9) : lerp(270, 880, slamT);
  const strike = lin(f, k17, 6);
  const write = lin(f, k17 + 6, 18);
  const handX = f < k17 ? 560 : lerp(500, 640, strike) + (write > 0 ? 60 * write : 0);
  const handGone = ease(f, k18 + 10, 14);
  const snap = f >= k17 ? 1 + 0.2 * (1 - easeIO(f, k17 + 2, 26)) : 1;
  const drop = easeIO(f, k18 + 30, 16);
  const shut = ease(f, k18 + 46, 10);
  const hide = clamp01(ease(f, k17, 5) * (1 - ease(f, k18 + 8, 10)));
  const offer = ease(f, k18 + 50, 12);
  const ribbonX = lerp(-420, 230, slide);
  const T = [0, k17];
  return (
    <Frame p={p} cam={() => ({z: snap, fx: 650, fy: 1000})} bg={C.maple} overlay={<>
        <Plate x={540} y={1240} size={28} text="NOTES OCCASIONALLY WRONG · UCLA TRIAL" displayLines={['NOTES OCCASIONALLY WRONG · 1 MILD SAFETY EVENT', 'UCLA TRIAL']} p={plateSeq(f, T, 0)} />
        <Plate x={540} y={520} size={34} text="A CLINICIAN REVIEWS EVERY NOTE" p={plateSeq(f, T, 1)} rule={C.magenta} />
        <g opacity={ease(f, k18 + 8, 10)}>
          <text x={500} y={1318} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>DR. JOHN MAFI, UCLA HEALTH INTERNIST</text>
        </g>
      </>}>
      <SVG>
        {/* looking down on the maple counter */}
        <rect data-band="ok" x={-40} y={-40} width={1160} height={2000} fill={C.maple} />
        {Array.from({length: 14}).map((_, i) => <path key={i} d={`M -40 ${200 + i * 130} q 300 ${-20 + (i % 3) * 14} 600 4 t 620 -6`} stroke={C.mapleD} strokeWidth={2} opacity={0.35} fill="none" />)}
        <rect x={-40} y={-40} width={1160} height={330} fill="#9AA6D6" opacity={0.9} />
        <rect x={-40} y={280} width={1160} height={18} fill="#6F7DB8" stroke={INK} strokeWidth={3} />
        {/* the lit tick on the yardstick at the upper edge, by the window: the carry into S5 */}
        <Yardstick x={940} top={120} bot={560} w={50} id="s4y" tick={1} tickY={430} glow={0.4 + 0.3 * Math.sin(f / 8)} />
        <ModelledFolder f={f} x={540} y={1050} w={440} h={300} color="#C3B6DA" open={1 - shut} seed={2} id="s4mf" />
        <g transform={`translate(0 ${lerp(0, 130, drop)}) scale(1)`} opacity={1 - 0.6 * shut}>
          <NoteRibbon f={f} x={ribbonX} y={900} s={1} w={620} h={150} progress={1} word="HE" wordAt={0.5} wordSize={92} glow={glow * (1 - strike)} strike={strike} replaceText="SHE" write={write} id="s4nr" />
        </g>
        <Hark f={f} x={830} y={1180} s={0.85} id="s4h" mood={hide > 0.5 ? 'hide' : f < k17 ? 'hum' : 'idle'} arm={offer > 0.01 ? 'offer' : 'hide'} armK={offer > 0.01 ? offer : hide}
          flush={hide} perk={0.4 + 0.4 * offer} droop={hide * 0.6} listen={0.6} earYawL={f < k17 ? 6 * Math.sin(f / 6) : 0} earYawR={f < k17 ? -6 * Math.sin(f / 6) : 0} />
        {handGone < 1 && (
          <g opacity={1 - handGone}>
            <Hand f={f} x={handX} y={handY} s={1.1} angle={-12} cues={[k17]} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={420}>
              <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
            </Hand>
          </g>
        )}
        {f < k17 - 3 && <ellipse cx={handX + 20} cy={940} rx={60} ry={18} fill={INK} opacity={0.12 + 0.1 * easeIO(f, 0, 40)} />}
        <BrassPlate x={500} y={1236} lines={['ACTIVE PHYSICIAN OVERSIGHT', 'NOT PASSIVE ACCEPTANCE']} size={30} w={640} set={ease(f, k18, 12)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: not yet measured (outside, the scale pull-back)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k20 = b(20), k21 = b(21);
  const cam = (fr: number): Cam => ({z: lerp(3.2, 1.0, easeIO(fr, 0, 34)), fx: 540, fy: lerp(760, 960, easeIO(fr, 0, 34))});
  const pins = [lin(f, 14, 6), lin(f, 22, 6)];
  const card = ease(f, k20 + 4, 10) * (1 - ease(f, k21 - 8, 8));
  const frost = ease(f, k21, 18);
  const cloud = lin(f, k21, 80);
  const dim = cloud > 0 ? Math.sin(Math.min(1, cloud) * Math.PI) * 0.2 : 0;
  const dishTurn = ease(f, k20, 12) * 8;
  const arc = lin(f, k20 + 4, 16);
  const T = [0, k21];
  return (
    <Frame p={p} cam={cam} bg={C.snow} overlay={<>
        <Plate x={300} y={1030} size={28} text="NEITHER TRIAL RAN IN ALASKA" displayLines={['NEITHER TRIAL', 'RAN IN ALASKA']} p={plateSeq(f, T, 0) * ease(f, 8, 8)} />
        {card > 0.01 && (
          <g transform={`translate(0 ${-30 * (1 - card)})`}>
            <Plate x={330} y={540} size={26} text="LIMITED BROADBAND AND SATELLITE CAPACITY" displayLines={['LIMITED BROADBAND AND', 'SATELLITE CAPACITY']} small="PER THE STATE" p={card} />
          </g>
        )}
        <Plate x={300} y={1040} size={28} text="THIS PRACTICE · NOT YET MEASURED" displayLines={['THIS PRACTICE', 'NOT YET MEASURED']} p={plateSeq(f, T, 1)} />
      </>}>
      <SVG>
        <defs>
          <linearGradient id="s5sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.sky0} />
            <stop offset="0.75" stopColor={C.sky1} />
            <stop offset="1" stopColor="#FBE2D4" />
          </linearGradient>
        </defs>
        <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill="url(#s5sky)" />
        {/* the far ridge, upper left, with the dish */}
        <path d="M -20 820 Q 200 640 420 700 Q 620 760 820 720 Q 980 690 1100 740 L 1100 1000 L -20 1000 Z" fill="#DCE3F2" stroke={INK} strokeWidth={3} />
        <g transform="translate(240 660)">
          <rect x={-5} y={-10} width={10} height={90} fill="#5A5F72" stroke={INK} strokeWidth={2.5} />
          <g transform={`rotate(${-30 + dishTurn})`}>
            <path d="M -46 -20 Q 0 30 46 -20 Z" fill="#E6E9F0" stroke={INK} strokeWidth={3} />
            <line x1={0} y1={4} x2={0} y2={-34} stroke={INK} strokeWidth={3} />
          </g>
          {arc > 0 && arc < 1 && <path d={`M -20 -60 Q 0 ${-80 - 30 * arc} 20 -60`} stroke={C.ashD} strokeWidth={4} fill="none" opacity={1 - arc} transform={`translate(0 ${-40 * arc})`} />}
        </g>
        {[80, 170, 330, 700, 860, 990].map((x, i) => <Spruce key={i} x={x} y={i % 2 ? 840 : 870} h={180 + (i % 3) * 40} seed={i} tone={C.spruce} />)}
        {/* the snowfield */}
        <path d="M -20 960 Q 300 920 600 950 Q 860 975 1100 940 L 1100 1920 L -20 1920 Z" fill={C.snow} stroke={INK} strokeWidth={3} />
        <path d="M -20 1420 Q 400 1380 1100 1440 L 1100 1920 L -20 1920 Z" fill={C.snowS} opacity={0.5} />
        {/* the clinic, small, lower right: one lit window */}
        <g transform="translate(930 1050)">
          <rect x={-80} y={-120} width={200} height={140} fill="#B5A6CF" stroke={INK} strokeWidth={3} />
          <path d="M -90 -120 L 20 -170 L 130 -120 Z" fill="#EAF1FA" stroke={INK} strokeWidth={3} />
          <rect x={-40} y={-90} width={70} height={56} fill="#FFE7B8" stroke={INK} strokeWidth={3} />
        </g>
        {/* the Alaska outline pressed flat into the drift, no town labels */}
        <g transform="translate(540 1225) scale(1 0.3) translate(-540 -1225)">
          <AlaskaOutline x={120} y={900} w={840} fill="#C9D2EE" stroke="#3B2340" strokeWidth={6} shadow={10} shadowColor="#B8C4E0" />
        </g>
        {/* two blank trial pins far outside the edge */}
        {[{x: 1010, y: 1180}, {x: 60, y: 1210}].map((pn, i) => pins[i] > 0 && (
          <g key={i} transform={`translate(${pn.x} ${lerp(pn.y - 300, pn.y, pins[i])})`}>
            <line x1={0} y1={0} x2={0} y2={-70} stroke={INK} strokeWidth={4} />
            <circle cx={0} cy={-80} r={16} fill="#FBF8F1" stroke={INK} strokeWidth={3.5} />
            {pins[i] >= 1 && <ellipse cx={0} cy={2} rx={24} ry={6} fill={C.snowS} />}
          </g>
        ))}
        <Yardstick x={540} top={470} bot={1260} id="s5y" tick={1} tickY={760} frost={frost} shimmer={f / 6} glow={0.5} />
        <Hark f={f} x={610} y={1262} s={0.42} id="s5h" mood={frost > 0.5 ? 'squint' : 'curious'} lookY={-1} look={-0.4} earYawL={frost * 30} earYawR={-frost * 30} perk={0.7} />
        {/* the cloud shadow sliding across the snow */}
        {cloud > 0 && cloud < 1 && <ellipse cx={lerp(-300, 1400, cloud)} cy={1150} rx={420} ry={120} fill="#3B2340" opacity={0.12} />}
        {dim > 0 && <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill="#2A2350" opacity={dim} />} {/* caption-band-ok: a full-frame cloud dim */}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the bar for these ears (the button)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k23 = b(23);
  const rise = ease(f, 4, 26);
  const swivel = ease(f, k23, 14);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.06, easeIO(fr, 0, 120)), fx: 600, fy: lerp(1000, 900, easeIO(fr, 0, 120))});
  const T = [0, k23];
  const inCredits = f >= p.dur;
  return (
    <Frame p={p} cam={cam} bg={C.wall} overlay={<>
        <Plate x={540} y={520} size={32} text="ABOUT 22 MIN · A DAY LESS ON NOTES" p={plateSeq(f, T, 0) * ease(f, 6, 8)} rule={C.lime} />
        <Plate x={540} y={520} size={40} text="THE BAR FOR THESE EARS" p={plateSeq(f, T, 1) * (inCredits ? 0 : 1)} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="side" counterY={1080} id="s6room" />
        <Ranks f={f} blank lean={4 * ease(f, 20, 20)} look={0.9} lookY={-0.4} skipX={[300, 540]} />
        <Hark f={f} x={420} y={1080} s={1} id="s6h" stalk={lerp(60, 200, rise) + 6 * settle(f, 30, 1, 6)} perk={0.9} earYawL={lerp(0, 50, swivel)} earYawR={lerp(0, 50, swivel)} listen={0.4} mood="curious" />
        <Check f={f} x={420} y={1080} w={200} h={340} blank lookX={0.8} lookY={-0.6} />
        <Yardstick x={860} top={470} bot={1080} id="s6y" tick={1} tickY={700} frost={1} shimmer={f / 10} glow={swivel > 0 ? 0.5 + 0.5 * Math.sin((f - k23) / 5) : 0.3} />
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
  const voice = useVoice();
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f)};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1222Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1222Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1222: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 12.04, 22.46, 27.5, 35.56, 40.78, 45.78].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.wall}}>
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
