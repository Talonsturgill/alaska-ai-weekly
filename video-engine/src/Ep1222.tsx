import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {IdleFigure} from './lib/figureidle';
import {HeldTravel} from './lib/heldidle';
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
import {AK_GEO_PATH, AK_GEO_BOX} from './lib/akgeo';
import {Spruce} from './lib/rail';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1222Ids';

// The Bar for These Ears, 2026-12-22. art_direction.json (Gate 0 round 2). Per the state's awards file, Alaska's health department
// notified 34 Year 2 Rural Health Transformation awards worth $12,151,966.91, and the largest so far, a preliminary $1,606,300 to
// OrthoAlaska LLC, moves the practice to a cloud record system that comes with an ambient AI scribe. HARK is the scribe, never the
// record system (the CloudCabinet is faceless). The yardstick is one randomized trial's about 22 minutes a day less on notes, drawn
// as one inked lime tick. A second trial found AI notes occasionally wrong, so the clinician's magenta pencil has the last word.
// Neither trial ran in Alaska: an empty frost-hatched ALASKA column with a ? stands beside the TRIALS tick, not yet measured. No vendor, nothing from the practice's site.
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
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; rule?: string; small?: string; smallPx?: number}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020, rule, small, smallPx}) => {
  const ls = displayLines ?? [text ?? ''];
  // round 2: the sub-credits at 0.62x read as texture at phone size, so a load-bearing subline sets its own px (22 or more)
  const smallSize = smallPx ?? Math.round(size * 0.62);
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
  lean?: number; stamp?: number; sq?: number; blur?: number; f: number; seed?: number; print?: number; trimOnly?: boolean}> =
({x, y, w, h, trimOnly = false, blank = false, flip = 0, name = false, eyes = true, lookX = 0, lookY = 0, lean = 0, stamp = 0, sq = 0, blur = 0, f, seed = 0, print = 0}) => {
  // print 0..1 rolls the name panel onto the face top-down while the check stays square to camera (round 1: the
  // edge-on flip read as the check vanishing for a frame and popping back)
  const fl = Math.abs(Math.cos(clamp01(flip) * Math.PI));
  const pr = clamp01(print);
  const showName = name && (flip > 0.5 || pr > 0.01);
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
          {big && !(name && (flip > 0.5 || pr > 0.6)) && (
            <g>
              {[0.42, 0.52, 0.62].map((t, i) => <line key={i} x1={-w / 2 + 26} y1={-h + h * t} x2={w / 2 - 26 - i * 18} y2={-h + h * t} stroke={C.green} strokeWidth={3} opacity={0.6} />)}
              {/* round 4: trimOnly (the S6 callback) keeps the S1 trim and rules but never a $ field or an amount */}
              {!trimOnly && <rect x={-w / 2 + 26} y={-h + h * 0.7} width={w - 52} height={44} fill="#FFF8F4" stroke={C.green} strokeWidth={3} />}
              {!trimOnly && <text x={-w / 2 + 34} y={-h + h * 0.7 + 32} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.green}>$</text>}
              {!trimOnly && <path d={`M ${-w / 2 + 60} ${-h + h * 0.7 + 26} q 14 -12 28 0 t 28 0 t 28 0`} stroke={INK} strokeWidth={3} fill="none" />}
            </g>
          )}
          {!big && [0.5, 0.62].map((t, i) => <line key={i} x1={-w / 2 + 7} y1={-h + h * t} x2={w / 2 - 7} y2={-h + h * t} stroke={C.green} strokeWidth={2} opacity={0.5} />)}
          {showName && (
            <g transform={pr > 0.01 && pr < 1 ? `translate(0 ${-h + h * 0.4}) scale(1 ${Math.max(0.02, pr)}) translate(0 ${h - h * 0.4})` : undefined}>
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

/** wave: a staggered lean toward a point (S6, round 1: the 34 checks held almost still on the payoff). Each check leans
 *  toward wave.x in turn, nearest first, with a little hop and a look, and keeps a slow breathing sway after. */
const Ranks: React.FC<{f: number; riffle?: number; lean?: number; look?: number; blank?: boolean; lookY?: number; skipX?: [number, number];
  wave?: {at: number; x: number; amp: number}; trim?: boolean}> =
({f, riffle = 0, lean = 0, look = 0, blank = false, trim = false, lookY = -0.6, skipX, wave}) => {
  const wv = (cx: number) => {
    if (!wave) return {l: 0, hop: 0, lk: 0};
    const d = Math.abs(wave.x - cx), st = wave.at + d / 28;
    const k = ease(f, st, 10);
    return {l: Math.sign(wave.x - cx) * wave.amp * k + 1.5 * k * Math.sin((f - st) / 11), hop: -10 * Math.max(0, Math.sin(clamp01((f - st) / 9) * Math.PI)), lk: k};
  };
  return (
  <g>
    {RANKS.back.map((c, i) => {
      if (skipX && c.x > skipX[0] && c.x < skipX[1]) return null;
      const hop = riffle > 0 ? -18 * Math.max(0, Math.sin(clamp01(riffle * 2.2 - i * 0.06) * Math.PI)) : 0;
      const w = wv(c.x);
      return <Check key={`b${i}`} f={f} seed={i} x={c.x} y={1048 + hop + w.hop} w={34} h={c.h * 0.82} blank={blank} trimOnly={trim} lean={lean * 0.8 + 1.2 * Math.sin(f / 30 + i) + w.l * 0.8} lookX={wave ? lerp(look, Math.sign(wave.x - c.x), w.lk) : look} lookY={lookY} />;
    })}
    {RANKS.front.map((c, i) => {
      if (skipX && c.x > skipX[0] && c.x < skipX[1]) return null;
      const hop = riffle > 0 ? -24 * Math.max(0, Math.sin(clamp01(riffle * 2.2 - i * 0.06 - 0.1) * Math.PI)) : 0;
      const w = wv(c.x);
      return (
        <g key={`f${i}`}>
          <ContactShadow cx={c.x} cy={1082} rx={26} ry={5} opacity={0.35} blur={4} />
          <Check f={f} seed={i + 40} x={c.x} y={1080 + hop + w.hop} w={42} h={c.h} blank={blank} trimOnly={trim} lean={lean + 1.5 * Math.sin(f / 26 + i * 1.3) + w.l} lookX={wave ? lerp(look, Math.sign(wave.x - c.x), w.lk) : look} lookY={lookY} />
        </g>
      );
    })}
  </g>
  );
};

/**
 * the pale ash yardstick: an ink-line border, no printed numbers, an optional lime tick and the frost-hatched ALASKA unknown.
 * column (panel round 1): the unknown is an EMPTY hatched column standing beside the stick, level with the tick and carrying
 * a ? notch, and the tick is tagged TRIALS, so the trials' bar never sits inside a band labelled ALASKA (muted, that read as
 * "Alaska = 22 minutes"). tickTag draws that tag left of the tick.
 */
const Yardstick: React.FC<{x: number; top: number; bot: number; w?: number; tick?: number; tickY?: number; frost?: number; glow?: number; wobble?: number; id: string; shimmer?: number;
  column?: boolean; tickTag?: string; tagOn?: number}> =
({x, top, bot, w = 64, tick = 0, tickY = 760, frost = 0, glow = 0, wobble = 0, id, shimmer = 0, column = false, tickTag, tagOn = 1}) => {
  const fr = clamp01(frost);
  const colX = x + w / 2 + 20, colW = 58, colH = 250 * (0.4 + 0.6 * fr);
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
      {fr > 0.01 && column && (
        <g opacity={fr}>
          <rect x={colX + 6} y={tickY - colH / 2 + 8} width={colW} height={colH} rx={6} fill={INK} opacity={0.2} />
          <rect x={colX} y={tickY - colH / 2} width={colW} height={colH} rx={6} fill={C.plum} opacity={0.6} />
          <rect x={colX} y={tickY - colH / 2} width={colW} height={colH} rx={6} fill={`url(#${id}h)`} opacity={0.85 + 0.15 * Math.sin(shimmer)} stroke="#3B2340" strokeWidth={2.5} />
          {/* the ? notch, level with the tick: the practice's own number, not measured */}
          <circle cx={colX + colW / 2} cy={tickY} r={24} fill={C.card} stroke={INK} strokeWidth={3} />
          <text x={colX + colW / 2} y={tickY + 11} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={32} fill={INK}>?</text>
          <text x={colX + colW / 2} y={tickY - colH / 2 - 14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK} opacity={0.92}>ALASKA</text>
        </g>
      )}
      {fr > 0.01 && !column && (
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
          {tickTag && tagOn > 0.01 && (
            <g opacity={clamp01(tagOn)} transform={`translate(${x - w / 2 - 22} ${tickY})`}>
              <rect x={-monoW(tickTag, 22) - 22} y={-19} width={monoW(tickTag, 22) + 22} height={38} rx={5} fill={C.card} stroke={INK} strokeWidth={2.5} />
              <rect x={-monoW(tickTag, 22) - 22} y={13} width={monoW(tickTag, 22) + 22} height={6} rx={3} fill={C.lime} />
              <text x={-11} y={8} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{tickTag}</text>
            </g>
          )}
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
        {/* round 4: the headline plate that echoed this tag is cut, so the tag carries the words alone, set larger */}
        <rect x={0} y={-8} width={monoW('STATE HEALTH DEPT', 30) + 36} height={58} rx={7} fill={C.card} stroke={INK} strokeWidth={3.5} />
        <text x={(monoW('STATE HEALTH DEPT', 30) + 36) / 2} y={32} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>STATE HEALTH DEPT</text>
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

/**
 * the Mafi plate, engraved (round 1: BrassPlate set the quote in Arial Black with its second line smaller and olive, and the
 * credit floated as separate overlay text). Every quote word at ONE size in Fraunces, engraved as dark fill with a 1 px light
 * lip below, the credit engraved smaller on the same plate so the two can never land apart. Origin at the plate centre.
 */
const EngravedPlate: React.FC<{x: number; y: number; lines: string[]; credit: string; on?: number; sq?: number; size?: number; w?: number}> =
({x, y, lines, credit, on = 1, sq = 0, size = 38, w = 700}) => {
  const lh = size + 10, cs = 20;
  const h = 40 + lines.length * lh + cs + 20;
  const k = clamp01(on);
  if (k <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${1 + 0.05 * sq} ${1 - 0.06 * sq})`} opacity={Math.min(1, k * 1.6)}>
      <defs>
        <linearGradient id="ep1222brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1D58A" />
          <stop offset="0.45" stopColor="#D9B25A" />
          <stop offset="1" stopColor="#B08A3A" />
        </linearGradient>
      </defs>
      <ContactShadow cx={0} cy={h / 2 + 8} rx={w / 2} ry={12} opacity={0.45} blur={12} />
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={8} fill={INK} opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="url(#ep1222brass)" stroke={INK} strokeWidth={5} />
      <rect x={-w / 2 + 12} y={-h / 2 + 12} width={w - 24} height={h - 24} rx={4} fill="none" stroke="#7A5A22" strokeWidth={2} opacity={0.7} />
      <path d={`M ${-w / 2 + 10} ${-h / 2 + 5} L ${w / 2 - 10} ${-h / 2 + 5}`} stroke="#FFF3D0" strokeWidth={3} opacity={0.6} />
      {[[-w / 2 + 24, -h / 2 + 24], [w / 2 - 24, -h / 2 + 24], [-w / 2 + 24, h / 2 - 24], [w / 2 - 24, h / 2 - 24]].map(([sx, sy], i) => (
        <g key={i}>
          <circle cx={sx} cy={sy} r={6} fill="#B08A3A" stroke={INK} strokeWidth={2.5} />
          <line x1={sx - 3.6} y1={sy} x2={sx + 3.6} y2={sy} stroke={INK} strokeWidth={1.8} />
        </g>
      ))}
      {lines.map((L, i) => {
        const ty = -h / 2 + 30 + lh * (i + 0.5) + size * 0.34;
        return (
          <g key={i}>
            <text x={0} y={ty + 1.4} textAnchor="middle" fontFamily="Fraunces, serif" fontWeight={800} fontSize={size} letterSpacing={0.5} fill="#FFF0C4" opacity={0.75}>{L}</text>
            <text x={0} y={ty} textAnchor="middle" fontFamily="Fraunces, serif" fontWeight={800} fontSize={size} letterSpacing={0.5} fill="#24140A">{L}</text>
          </g>
        );
      })}
      <text x={0} y={h / 2 - 22 + 1.2} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={cs} letterSpacing={1} fill="#FFF0C4" opacity={0.7}>{credit}</text>
      <text x={0} y={h / 2 - 22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={cs} letterSpacing={1} fill="#24140A">{credit}</text>
    </g>
  );
};

// ------------------------------------------------------------------ the floor of the tall frame (master y 1468 to 1920), one job per act
const FY = 1468;
/** a near maple desk edge under the caption with a page of the awards file on it: 34 rows, the biggest one highlighted amber. */
const LedgerFloor: React.FC<{f: number; hi?: number; tick?: number}> = ({f, hi = 0, tick = 0}) => {
  const rows = 17;
  return (
    <g>
      <rect x={-60} y={FY - 6} width={1200} height={520} fill={EXAM.maple} stroke={INK} strokeWidth={4} />
      <rect x={-60} y={FY - 6} width={1200} height={16} fill={EXAM.mapleHi} stroke={INK} strokeWidth={3} />
      {Array.from({length: 7}).map((_, i) => <path key={i} d={`M -60 ${FY + 60 + i * 62} q 320 ${-10 + (i % 3) * 8} 640 3 t 600 -4`} stroke={EXAM.mapleD} strokeWidth={2} opacity={0.4} fill="none" />)}
      <g transform={`translate(560 ${FY + 250}) rotate(-4)`}>
        <rect x={-372} y={-206} width={760} height={440} fill={INK} opacity={0.25} />
        <rect x={-380} y={-214} width={760} height={440} rx={4} fill={EXAM.paper} stroke={INK} strokeWidth={4} />
        <rect x={-380} y={-214} width={760} height={44} rx={4} fill="#DCC3BC" stroke={INK} strokeWidth={3} />
        {[0, 1].map((col) => Array.from({length: rows}).map((_, r) => {
          const yy = -160 + r * 22, x0 = -356 + col * 376;
          const big = col === 0 && r === 4;
          return (
            <g key={`${col}${r}`}>
              {big && <rect x={x0 - 6} y={yy - 9} width={(352) * clamp01(hi)} height={18} fill={C.amber} opacity={0.75} />}
              <line x1={x0} y1={yy} x2={x0 + 150 + ((r * 37 + col * 11) % 60)} y2={yy} stroke={INK} strokeWidth={big ? 4 : 2.5} opacity={big ? 0.9 : 0.45} />
              <line x1={x0 + 240} y1={yy} x2={x0 + 300 + ((r * 13) % 40)} y2={yy} stroke={C.green} strokeWidth={big ? 4 : 2.5} opacity={big ? 0.9 : 0.5} />
            </g>
          );
        }))}
        <line x1={0} y1={-170} x2={0} y2={216} stroke={INK} strokeWidth={2} opacity={0.3} />
        {tick > 0.01 && <path d={`M 330 ${-160 + 4 * 22 - 4} l 10 12 l 22 -26`} stroke={C.green} strokeWidth={5} fill="none" strokeDasharray={60} strokeDashoffset={60 * (1 - clamp01(tick))} transform={`translate(-376 0)`} />}
      </g>
      <g transform={`translate(${900 + 3 * Math.sin(f / 40)} ${FY + 120}) rotate(28)`}>
        <rect x={-10} y={-120} width={20} height={240} rx={6} fill="#3A4A5C" stroke={INK} strokeWidth={3} />
        <path d="M -10 120 L 0 150 L 10 120 Z" fill={EXAM.mapleHi} stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

/** vinyl floor tiles in perspective, the exam table's step stool and a rolling stool. Drawn in world x (pans with the room). */
const TileFloor: React.FC<{f: number; x0?: number; x1?: number; tone?: string; toneB?: string; stoolX?: number; stepX?: number; spin?: number; pencilX?: number; pencilY?: number}> =
({f, x0 = -200, x1 = 1300, tone = '#5A3A5F', toneB = '#4A2F50', stoolX, stepX, spin = 0, pencilX, pencilY = FY + 330}) => {
  const rowsY = [FY, FY + 70, FY + 160, FY + 280, FY + 440];
  const vx = (x0 + x1) / 2;
  return (
    <g>
      <rect x={x0} y={FY - 4} width={x1 - x0} height={520} fill={tone} />
      {rowsY.slice(0, -1).map((y, r) => {
        const y2 = rowsY[r + 1];
        const cols: React.ReactNode[] = [];
        for (let c = -14; c <= 14; c++) {
          if ((c + r) % 2 === 0) continue;
          const a = vx + c * 130 * (1 + r * 0.35), b2 = vx + (c + 1) * 130 * (1 + r * 0.35);
          const a2 = vx + c * 130 * (1 + (r + 1) * 0.35), b3 = vx + (c + 1) * 130 * (1 + (r + 1) * 0.35);
          cols.push(<path key={c} d={`M ${a} ${y} L ${b2} ${y} L ${b3} ${y2} L ${a2} ${y2} Z`} fill={toneB} />);
        }
        return <g key={r}>{cols}<line x1={x0} y1={y} x2={x1} y2={y} stroke={INK} strokeWidth={2} opacity={0.5} /></g>;
      })}
      {Array.from({length: 29}).map((_, c) => {
        const k = c - 14;
        return <line key={c} x1={vx + k * 130} y1={FY} x2={vx + k * 130 * (1 + 4 * 0.35)} y2={FY + 440} stroke={INK} strokeWidth={2} opacity={0.4} />;
      })}
      <rect x={x0} y={FY - 14} width={x1 - x0} height={16} fill={EXAM.cabD} stroke={INK} strokeWidth={3} />
      {stepX !== undefined && (
        <g transform={`translate(${stepX} ${FY + 120})`}>
          <ContactShadow cx={0} cy={150} rx={170} ry={16} opacity={0.45} />
          <rect x={-150} y={0} width={300} height={70} rx={8} fill={EXAM.steel} stroke={INK} strokeWidth={4} />
          <rect x={-150} y={0} width={300} height={18} rx={6} fill="#2B2F3A" stroke={INK} strokeWidth={3} />
          <rect x={-130} y={70} width={20} height={80} fill={EXAM.steel} stroke={INK} strokeWidth={3} />
          <rect x={110} y={70} width={20} height={80} fill={EXAM.steel} stroke={INK} strokeWidth={3} />
          <rect x={-120} y={110} width={240} height={14} fill="#9EA4B2" stroke={INK} strokeWidth={2.5} />
        </g>
      )}
      {stoolX !== undefined && (
        <g transform={`translate(${stoolX} ${FY + 150})`}>
          <ContactShadow cx={0} cy={200} rx={150} ry={16} opacity={0.45} />
          <ellipse cx={0} cy={0} rx={120} ry={34} fill={EXAM.table} stroke={INK} strokeWidth={4} />
          <ellipse cx={-20} cy={-8} rx={60} ry={12} fill="#7C89C6" opacity={0.7} />
          <path d="M -120 0 Q -120 30 0 34 Q 120 30 120 0" fill={EXAM.tableD} stroke={INK} strokeWidth={4} />
          <rect x={-10} y={34} width={20} height={110} fill={EXAM.steel} stroke={INK} strokeWidth={3} />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = spin + (i * Math.PI * 2) / 5, dx = Math.cos(a) * 110, dy = Math.sin(a) * 26;
            return (
              <g key={i}>
                <line x1={0} y1={150} x2={dx} y2={170 + dy} stroke={INK} strokeWidth={8} />
                <circle cx={dx} cy={176 + dy} r={11} fill="#2B2F3A" stroke={INK} strokeWidth={2.5} />
              </g>
            );
          })}
        </g>
      )}
      {pencilX !== undefined && (
        <g transform={`translate(${pencilX} ${pencilY}) rotate(-12)`}>
          <ContactShadow cx={0} cy={14} rx={110} ry={7} opacity={0.4} />
          <rect x={-100} y={-9} width={180} height={18} rx={3} fill={C.magenta} stroke={INK} strokeWidth={3} />
          <path d="M 80 -9 L 112 0 L 80 9 Z" fill="#F2D3B0" stroke={INK} strokeWidth={3} />
          <path d="M 104 -2 L 112 0 L 104 2 Z" fill={INK} />
          <rect x={-114} y={-9} width={16} height={18} rx={3} fill="#F07AA0" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {/* a soft window patch of light on the floor, drifting */}
      <ellipse cx={vx - 200 + 20 * Math.sin(f / 70)} cy={FY + 90} rx={260} ry={40} fill="#F4F8FF" opacity={0.08} />
    </g>
  );
};

/** S3: the desk front runs down to the floor, a wastebasket fills with the notes that never got finished. */
const BinFloor: React.FC<{f: number; fill: number}> = ({f, fill}) => (
  <g>
    <rect x={-60} y={FY - 4} width={1200} height={520} fill="#4A2F50" />
    <line x1={-60} y1={FY + 40} x2={1140} y2={FY + 40} stroke={INK} strokeWidth={2} opacity={0.5} />
    <rect data-band="ok" x={40} y={1326} width={780} height={300} fill="#7F8BC4" stroke={INK} strokeWidth={4} />
    {[0, 1].map((i) => (
      <g key={i}>
        <rect data-band="ok" x={70 + i * 380} y={1350} width={340} height={110} rx={6} fill="#8E9AD0" stroke={INK} strokeWidth={3} />
        <rect data-band="ok" x={200 + i * 380} y={1396} width={80} height={16} rx={6} fill={EXAM.steel} stroke={INK} strokeWidth={2.5} />
      </g>
    ))}
    <ContactShadow cx={430} cy={1630} rx={420} ry={14} opacity={0.4} />
    <g transform="translate(900 1560)">
      <ContactShadow cx={0} cy={290} rx={150} ry={16} opacity={0.5} />
      {/* the pile behind the rim, growing */}
      {Array.from({length: 9}).map((_, i) => {
        const on = clamp01(fill * 9 - i);
        if (on <= 0) return null;
        const bx = -90 + ((i * 47) % 180), by = 10 - Math.floor(i / 3) * 34 - 20 * on;
        return (
          <g key={i} transform={`translate(${bx} ${by}) rotate(${i * 41})`}>
            <path d="M -34 -6 Q -30 -34 -4 -32 Q 26 -38 32 -10 Q 40 18 12 30 Q -18 38 -32 18 Z" fill={EXAM.paper} stroke={INK} strokeWidth={3} />
            <path d="M -16 -14 L 6 -4 L -6 12 M 10 -20 L 18 6" stroke={INK} strokeWidth={2} opacity={0.5} fill="none" />
          </g>
        );
      })}
      <path d="M -140 0 L 140 0 L 112 280 L -112 280 Z" fill="#5E6AA3" stroke={INK} strokeWidth={4} />
      {[-90, -45, 0, 45, 90].map((dx) => <line key={dx} x1={dx} y1={10} x2={dx * 0.8} y2={270} stroke={INK} strokeWidth={2} opacity={0.35} />)}
      <rect x={-150} y={-12} width={300} height={24} rx={8} fill="#7F8BC4" stroke={INK} strokeWidth={4} />
      <path d="M -110 30 L -96 250" stroke="#AEB8E0" strokeWidth={8} opacity={0.5} />
    </g>
    <ellipse cx={600 + 14 * Math.sin(f / 50)} cy={FY + 120} rx={200} ry={30} fill="#F4F8FF" opacity={0.07} />
  </g>
);

/** S4, top down: the keyboard S3 typed on, its front edge, and a coffee mug going cold. */
const KeysFloor: React.FC<{f: number; press?: number}> = ({f, press = -1}) => (
  <g>
    <g transform={`translate(520 ${FY + 170}) rotate(-3)`}>
      <rect x={-420} y={-110} width={860} height={300} rx={22} fill={INK} opacity={0.28} transform="translate(10 14)" />
      <rect x={-420} y={-110} width={860} height={300} rx={22} fill="#3A3F52" stroke={INK} strokeWidth={4} />
      {Array.from({length: 4}).map((_, r) => Array.from({length: 13 - (r === 3 ? 4 : 0)}).map((__, c) => {
        const kw = r === 3 && c === 4 ? 250 : 54;
        const kx = -396 + c * 62 + (r % 2) * 14 + (r === 3 && c > 4 ? 196 : 0);
        const down = press === r * 13 + c;
        return <rect key={`${r}${c}`} x={kx} y={-90 + r * 64 + (down ? 4 : 0)} width={kw} height={50} rx={8} fill={down ? '#AEB4C4' : EXAM.steel} stroke={INK} strokeWidth={2.5} />;
      }))}
    </g>
    <g transform={`translate(950 ${FY + 300})`}>
      <ContactShadow cx={10} cy={14} rx={92} ry={86} opacity={0.35} blur={6} />
      <circle r={86} fill="#E9E1D2" stroke={INK} strokeWidth={4} />
      <circle r={66} fill="#5A3A2A" stroke={INK} strokeWidth={3} />
      <ellipse cx={-18 + 6 * Math.sin(f / 30)} cy={-20} rx={22} ry={10} fill="#8E6A4C" opacity={0.6} />
      <rect x={80} y={-20} width={50} height={40} rx={18} fill="none" stroke={INK} strokeWidth={12} />
      <rect x={80} y={-20} width={50} height={40} rx={18} fill="none" stroke="#E9E1D2" strokeWidth={6} />
    </g>
  </g>
);

/** S5: snowshoe tracks walk from the clinic toward the stick across a foreground drift, spruce tips in the corners. */
const TracksFloor: React.FC<{f: number; walk: number}> = ({f, walk}) => (
  <g>
    <path d="M -40 1500 Q 300 1460 640 1490 Q 900 1510 1120 1470 L 1120 1960 L -40 1960 Z" fill="#F3F7FC" stroke={INK} strokeWidth={3} />
    <path d="M -40 1620 Q 420 1580 1120 1640 L 1120 1960 L -40 1960 Z" fill={C.snowS} opacity={0.45} />
    {Array.from({length: 12}).map((_, i) => {
      const t = i / 11;
      if (clamp01(walk * 12 - i) <= 0) return null;
      const x = lerp(1000, 380, t) + (i % 2 ? 34 : -34), y = lerp(1560, 1840, t * t);
      const sc = lerp(0.7, 1.3, t);
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${sc}) rotate(${-20 + 8 * t})`} opacity={clamp01(walk * 12 - i)}>
          <ellipse rx={30} ry={14} fill={C.snowS} stroke={INK} strokeWidth={2} />
          <line x1={-22} y1={0} x2={22} y2={0} stroke={INK} strokeWidth={1.6} opacity={0.5} />
          <line x1={-8} y1={-10} x2={-8} y2={10} stroke={INK} strokeWidth={1.6} opacity={0.5} />
          <line x1={8} y1={-10} x2={8} y2={10} stroke={INK} strokeWidth={1.6} opacity={0.5} />
        </g>
      );
    })}
    {/* two near spruces cut by the frame corners, a foreground plane */}
    <Spruce x={-30} y={2010} h={560} seed={11} tone="#3E4A5C" />
    <Spruce x={1110} y={2030} h={640} seed={12} tone="#3E4A5C" />
  </g>
);

/** big foreground flakes and a spindrift gust, drawn in the screen overlay so they travel against the camera. */
// avoid (round 4): a screen rect no flake crosses (a flake over the TRIALS tag read as '.IALS')
const Snowfall: React.FC<{f: number; gust?: number; avoid?: [number, number, number, number]}> = ({f, gust = 0, avoid}) => (
  <g data-band="ok" data-hidden="ok">
    {Array.from({length: 26}).map((_, i) => {
      const sp = 5 + (i % 4) * 2;
      const x = (i * 173 + f * (2 + (i % 3))) % 1120 - 20, y = ((i * 311 + f * sp) % 2000) - 40;
      const r = 4 + (i % 5) * 2.2;
      if (avoid && x > avoid[0] - r - 4 && x < avoid[2] + r + 4 && y > avoid[1] - r - 4 && y < avoid[3] + r + 4) return null;
      return <circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" stroke="#9AA6D6" strokeWidth={1} opacity={0.85} />;
    })}
    {gust > 0 && gust < 1 && [0, 1, 2].map((i) => (
      <path key={i} d={`M ${lerp(-500, 1300, gust) - i * 160} ${700 + i * 120} q 160 -30 320 0 t 320 -6`} stroke="#FFFFFF" strokeWidth={14 - i * 3} strokeLinecap="round" fill="none" opacity={0.7 - i * 0.15} />
    ))}
  </g>
);

// ------------------------------------------------------------------ S1: the biggest check has ears
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k3 = b(3), k4 = b(4), k5 = b(5);
  // the tallest rockets up: already in flight on frame 0, lands with a squash
  // round 2 (hook): the rise has to BE the first second, not a few pixels. It starts low on frame 0, stretches up through
  // frame 10, overshoots, squashes on landing and the short ranks lean back from it
  const rise = interpolate(f, [0, 10, 14, 19], [0.36, 1.1, 0.95, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const tallH = 420 * rise;
  const blur = f < 11 ? 1 - f / 11 : 0;
  const sq = f < 10 ? -0.9 * Math.sin((f / 10) * Math.PI) : Math.max(0, settle(f, 10, 1.2, 4));
  // the ear tips peek over the top edge for half a second around 1.5 s and duck back: the gag is planted inside 2 s
  const peek = interpolate(f, [38, 44, 54, 60], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)}) * (f < k3 ? 1 : 0);
  // the ears pop on 'comes' with a boing; never above y575 at max overshoot
  const pop = ease(f, k3, 14);
  const stalk = 266 * pop + 10 * settle(f, k3 + 8, 1, 5) + 250 * peek + 6 * peek * Math.sin(f / 2.5);
  // the stamp (panel round 1: the old ease-in-out kept it above the frame until about 7.5 s, so the whoosh played over
  // nothing): it DROPS into frame on the whoosh, in view by k4 + 6, hangs swaying and sinking over the tall check while
  // the ears track it, then slams on 'preliminary'
  // round 2: no constant slow float. It drops in on the whoosh and HOLDS high, swaying, then winds up (a small lift) and
  // comes down fast on 'preliminary'
  const enter = interpolate(f, [k4, k4 + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))});
  const desc = easeIO(f, k4 + 10, Math.max(8, k5 - k4 - 24));
  const windup = easeIO(f, k5 - 15, 8);
  const drop = interpolate(f, [k5 - 7, k5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const stampY = f < k4 ? -260 : lerp(lerp(lerp(-260, 300, enter), 330, desc) - 55 * windup, 660, drop);
  const sway = f < k5 - 7 ? 7 * Math.sin((f - k4) / 6) * (1 - 0.7 * windup) : 0;
  const near = interpolate(f, [k5 - 4, k5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const landed = f >= k5;
  const stampSq = landed ? Math.max(0, settle(f, k5, 1, 4)) : 0;
  const print = easeIO(f, k5 + 10, 14);
  const ink = landed ? 1 : 0;
  const duck = ease(f, k5, 8);
  const flatten = Math.max(ease(f, k4 + 10, 20) * 0.6, duck);
  const yaw = f > k4 && f < k5 ? -20 : 18 * Math.sin(f / 14) * pop * (1 - flatten);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, p.dur)), fx: 540, fy: lerp(960, 900, easeIO(fr, 0, p.dur))});
  const T = [0, k3, k4, k5];
  return (
    <Frame p={p} cam={cam} bg={C.wall} overlay={<>
        <Plate x={540} y={525} size={36} text="THE BIGGEST CHECK SO FAR HAS EARS" p={plateSeq(f, T, 0)} />
        <Plate x={540} y={525} size={36} text="COMES WITH EARS" p={plateSeq(f, T, 1)} />
        <Plate x={540} y={545} size={30} text="$1,606,300 · ORTHOALASKA LLC" displayLines={['$1,606,300 · ORTHOALASKA LLC', "PRELIMINARY · PER THE STATE'S AWARDS FILE"]} p={plateSeq(f, T, 3)} />
        <Plate x={540} y={1150} size={30} text="34 AWARDS · $12,151,966.91" displayLines={['34 AWARDS · $12,151,966.91', "PRELIMINARY · PER THE STATE'S AWARDS FILE"]} p={ease(f, 2, 10) * (1 - ease(f, k5 - 4, 8))} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="side" counterY={1080} id="s1room" />
        <LedgerFloor f={f} hi={ease(f, k5, 12)} tick={ease(f, k5 + 10, 10)} />
        <Ranks f={f} riffle={clamp01(f / 26)} lean={-9 * ease(f, 9, 8) + 3 * ease(f, 24, 20) + 4 * ease(f, k3 + 4, 10)} look={f > k3 ? 0.6 : 0} lookY={f > k3 ? -0.8 : -0.4} />
        <Hark f={f} x={540} y={1080} s={1} stalk={stalk * (1 - 0.45 * duck)} perk={0.5 + 0.5 * pop} droop={flatten} earYawL={yaw} earYawR={yaw} id="s1h" mood="curious" />
        <ContactShadow cx={540} cy={1084} rx={120} ry={10} opacity={0.4} />
        <Check f={f} x={540} y={1080} w={200} h={tallH} sq={Math.max(-1, Math.min(1, sq + 0.7 * stampSq - 0.25 * near))} blur={blur} print={print} name stamp={ink} lookX={f > k3 && f < k4 ? -0.6 : f > k4 ? 0 : 0.2}
          lookY={f > k3 && f < k4 ? -1 : f > k4 ? -1 : 0} lean={f > k3 && f < k3 + 20 ? -3 * Math.sin((f - k3) / 2) : 0} />
        {/* a soft contact shadow that only sharpens in the last 4 frames of the drop (round 2: a grey smudge over the eyes) */}
        {f >= k4 && f < k5 + 40 && <ellipse cx={540} cy={1080 - tallH + 70} rx={lerp(60, 104, near)} ry={lerp(16, 22, near)} fill={INK}
          opacity={(0.06 * enter + 0.22 * near) * (1 - ease(f, k5 + 8, 20))} style={{filter: `blur(${lerp(6, 1, near)}px)`}} />}
        {/* the STATE HEALTH DEPT tag rides the stamp's handle and swings with it (round 2: the board's 'handle tagged') */}
        {f >= k4 && <g opacity={1 - ease(f, k5 + 12, 10)} transform={`rotate(${sway} 540 ${stampY - 160})`}><Stamp x={540} y={stampY} s={1} sq={stampSq} tag /></g>}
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
  const hx = lerp(720, 1330, hop), hy = lerp(1080, 1030, hop) - 190 * Math.sin(hop * Math.PI);
  // round 2: the hop stretches on the rise and squashes on landing on the pad
  const hopSq = hop > 0.02 && hop < 0.98 ? -0.7 * Math.sin(hop * Math.PI) : f >= k9 + 2 ? 0.9 * Math.max(0, settle(f, k9 + 2, 1, 4)) : 0;
  const jam = f > k7 - 6 && f < k7 + 26 ? 1 : 0;
  const cobweb = ease(f, k7 - 4, 12);
  const files = [0, 1, 2, 3].map((i) => lin(f, k7 - 3 + i * 8, 14));
  const stickOn = ease(f, k8, 7);
  const peel = easeIO(f, k8 + 3, 8); // round 4: off the CLOUD RECORD SYSTEM cabinet by k8 + 11 (under 0.4 s), framing hard rule
  const voice = useVoice();
  const accent = voice.accentAt(p.from + f);
  const nod = f > k9 - 3 ? Math.max(0, Math.sin((f - k9 + 3) / 4)) * (f < k9 + 40 ? 1.6 : 0.4) : 0;
  const turn = ease(f, k9 - 4, 10); // her head turns from the clinician to Hark's cups, monotonic across the beat
  const ribbon = lin(f, k10 - 2, 24);
  const stick = ease(f, k12, 10);
  const knock = settle(f, k12 + 8, 1, 4);
  const T = [0, k7, k8, k10, k12];
  const handLift = clamp01(1 - Math.abs(f - (k8 - 2)) / 8);
  return (
    <Frame p={p} cam={() => ({z: 1.0, fx: 540, fy: 960})} bg={C.wall} overlay={<>
        {/* the staff line in the file's own wording (hard rule), held about 2.7 s, top band, while the records plate lands low */}
        <Plate x={540} y={520} size={30} text="NEARLY 600 MEDICAL AND SUPPORT STAFF STATEWIDE" displayLines={['NEARLY 600 MEDICAL AND', 'SUPPORT STAFF STATEWIDE']} small="THE PRACTICE SAYS" smallPx={24}
          p={ease(f, 2, 8) * (1 - ease(f, k7 + 30, 8))} /> {/* plate-overlap-ok: top band vs the low records plate, different bands */}
        <Plate x={540} y={1240} size={32} text="LEGACY RECORDS · CLOUD RECORD SYSTEM" p={plateSeq(f, T, 1)} />
        {/* the c4 plate clears before the exam table so LISTENS · DRAFTS THE NOTE is the only primary plate there */}
        <Plate x={540} y={1240} size={32} text="AMBIENT SCRIBE · THE AI PART" displayLines={['LEGACY RECORDS · CLOUD · AMBIENT SCRIBE', 'THE SCRIBE IS THE AI PART']} p={plateSeq(f, T, 2) * (1 - ease(f, k9 - 8, 6))} rule={C.amber} />
        <Plate x={420} y={650} size={32} text="LISTENS · DRAFTS THE NOTE" p={plateSeq(f, T, 3)} />
        <Plate x={380} y={600} size={34} text="SO WHAT'S THAT WORTH?" p={plateSeq(f, T, 4)} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} pan={pan} window="back" windowX={1500} windowY={560} windowW={300} windowH={360} counterY={1080} lightboxX={1060} doorX={-40} id="s2room" />
        <g transform={`translate(${-pan} 0)`}>
          <TileFloor f={f} x0={-500} x1={2400} stepX={TABLE_X + 30} stoolX={TABLE_X + 470} spin={0.4 + f / 60} />
          {/* the blank brushed door tag, rattling on its hook */}
          <g transform={`translate(${60} 700) rotate(${f < 50 ? 8 * Math.sin(f / 2) * (1 - f / 50) : 0})`}>
            <line x1={0} y1={-30} x2={0} y2={0} stroke={INK} strokeWidth={3} />
            <rect x={-60} y={0} width={120} height={70} rx={6} fill="#C9CED8" stroke={INK} strokeWidth={3.5} />
            <rect x={-52} y={8} width={104} height={54} rx={4} fill="#DDE1E8" />
          </g>
          <CloudCabinet f={f} x={250} y={1080} variant="legacy" label="LEGACY RECORDS" jam={jam} cobweb={cobweb} drawer={ease(f, k7 - 6, 8) * 0.5} wheeze={lin(f, k7 - 4, 18)} id="s2leg" />
          <CloudCabinet f={f} x={520} y={1080} variant="cloud" label="CLOUD RECORD SYSTEM" sticker={stickOn * (1 - peel)} id="s2cld" />
          {files.map((t, i) => t > 0 && t < 1 ? <HopFile key={i} x0={300} y0={880} x1={500} y1={790} p={t} h={140} s={1} /> : null)}
          {/* the record system arrow keeps pointing at the cabinet */}
          <g opacity={ease(f, k8 + 3, 8)}>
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
          <IdleFigure f={f} x={TABLE_X + 305} footY={1300} h={420} seed={3} cues={[k9, k9 + 20, k12 + 6]}>
            <g transform={`rotate(${-5 * ease(f, k12 + 4, 6) * (1 - ease(f, k12 + 26, 16))} ${TABLE_X + 305} 1300)`}>
            <Character frame={f} x={TABLE_X + 305} y={1300} scale={1.25} facing={-1} outfit="scrubs" pose={f > k9 - 4 && f < k10 + 10 ? 'point' : 'stand'} gesture={ease(f, k9 - 4, 10)} hair="#2E2420" skin={C.skin2}
              look={f > k12 + 2 ? 14 : 0} emotion={f > k12 + 2 ? 'worried' : 'neutral'} />
            </g>
          </IdleFigure>
          <IdleFigure f={f} x={TABLE_X - 150} footY={1180} h={400} seed={7} cues={[k9, k9 + 14, k10]}>
          <g transform={`rotate(${3 * nod + 4 * turn} ${TABLE_X - 150} 1180) translate(0 ${6 * nod})`}>
            <Character frame={f} x={TABLE_X - 150} y={1180} scale={1.15} facing={1} outfit="flannel" pose="stand" hair="#5a3a22" hairStyle="long" skin={C.skin} look={-14 + 22 * turn + 6 * nod} talking={f > k9 + 12 ? voice.opennessAt(p.from + f) : 0} />
          </g>
          </IdleFigure>
          {/* the exam table (round 2: a bare slab with no base, and her torso stood behind it with loose legs in front). Now a
              padded top she sits ON, a cabinet apron that hides her standing figure's legs, a pedestal and a foot plate with a
              contact shadow, and her thighs drawn on the pad, foreshortened toward camera, knees bending over the front edge */}
          <ContactShadow cx={TABLE_X} cy={1300} rx={250} ry={16} opacity={0.45} blur={8} />
          <rect x={TABLE_X - 170} y={1284} width={340} height={18} rx={6} fill="#4A4F66" stroke={INK} strokeWidth={3} />
          <rect x={TABLE_X - 56} y={1180} width={112} height={108} fill="#5A607A" stroke={INK} strokeWidth={3.5} />
          <rect x={TABLE_X - 40} y={1184} width={18} height={100} fill="#7A80A0" opacity={0.6} />
          <rect x={TABLE_X - 240} y={1096} width={480} height={96} rx={8} fill="#6E7698" stroke={INK} strokeWidth={4} />
          <rect x={TABLE_X - 228} y={1110} width={210} height={66} rx={5} fill="none" stroke={INK} strokeWidth={2} opacity={0.45} />
          <rect x={TABLE_X + 18} y={1110} width={210} height={66} rx={5} fill="none" stroke={INK} strokeWidth={2} opacity={0.45} />
          <rect x={TABLE_X - 260} y={1040} width={520} height={70} rx={18} fill={EXAM.table} stroke={INK} strokeWidth={4} />
          <rect x={TABLE_X - 250} y={1036} width={500} height={14} fill={EXAM.paper} stroke={INK} strokeWidth={2} />
          <ContactShadow cx={TABLE_X - 152} cy={1044} rx={78} ry={9} opacity={0.4} blur={4} />
          {[-180, -126].map((dx, i) => {
            const sw = i === 0 ? 4 * Math.sin(f / 12) : 1.5 * Math.sin(f / 15 + 1);
            return (
              <g key={i}>
                {/* the thigh on the pad, foreshortened toward camera, and the knee over the front edge */}
                <rect x={TABLE_X + dx - 25} y={1016} width={50} height={52} rx={22} fill="#3A4A5C" stroke={INK} strokeWidth={3} />
                <path d={`M ${TABLE_X + dx - 16} 1024 q 8 -5 18 0`} stroke="#6A7C92" strokeWidth={4} fill="none" strokeLinecap="round" />
                <g transform={`rotate(${sw} ${TABLE_X + dx} 1062)`}>
                  <rect x={TABLE_X + dx - 20} y={1056} width={40} height={180} rx={14} fill="#3A4A5C" stroke={INK} strokeWidth={3} />
                  <rect x={TABLE_X + dx - 24} y={1228} width={52} height={24} rx={10} fill="#2B2F3A" stroke={INK} strokeWidth={3} />
                </g>
                <ellipse cx={TABLE_X + dx} cy={1060} rx={23} ry={13} fill="#44566B" stroke={INK} strokeWidth={3} />
              </g>
            );
          })}
          <KneeBrace x={TABLE_X - 180} y={1088} s={0.7} flex={f > k9 - 2 ? ease(f, k9 - 2, 8) * (0.5 + 0.5 * Math.sin((f - k9 + 2) / 5)) : 0} />
          {f > k9 - 2 && <Bubbles f={f} x0={TABLE_X - 64} y0={905} x1={hx - 72} y1={hy - 175} n={3} on={ease(f, k9 - 2, 6)} />}
          {ribbon > 0 && <NoteRibbon f={f} x={hx + 30} y={hy - 34} s={0.5} w={520} progress={ribbon} id="s2nr" curl={0.8} />}
          <Hark f={f} x={hx} y={hy} s={0.95} id="s2h" sticker={peel > 0.5 ? 1 : 0} perk={0.6 + 0.4 * ease(f, k8 + 40, 10) + 0.2 * accent} slot={ribbon > 0 ? 1 : 0}
            mood={f > k12 + 4 ? 'gulp' : ribbon > 0 ? 'beam' : f > k8 ? 'curious' : 'idle'} lookY={f > k12 ? -1 : 0} look={f > k12 ? 0.8 : f < k9 ? -0.6 : -0.4}
            listen={f > k9 ? 1 : 0.3} earYawL={f > k9 ? -24 : 0} earYawR={f > k9 + 20 ? -42 : 0} squash={hopSq} />
          {peel > 0.02 && peel < 0.98 && (
            <g transform={`translate(${lerp(550, hx + 50, peel)} ${lerp(910, hy - 80, peel) - 80 * Math.sin(peel * Math.PI)}) rotate(${peel * 360})`}>
              <rect x={-38} y={-20} width={76} height={40} rx={6} fill={C.amber} stroke={INK} strokeWidth={3} />
              <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>AI</text>
            </g>
          )}
        </g>
        {/* the blank yardstick knocks up at screen x950, clear of the clinician (round 1: it planted across his face) */}
        {stick > 0.01 && (
          <g transform={`translate(${lerp(200, 0, stick)} 0)`}>
            <Yardstick x={950} top={470} bot={1000} id="s2y" wobble={2.5 * knock} />
          </g>
        )}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the 22-minute slice (the signature, one locked frame)
const CLK = {x: 590, y: 700, r: 140};
const S3X = {who: 300, hark: 690, stick: 870};
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k14 = b(14), k15 = b(15);
  const unwind = interpolate(f, [k14, Math.max(k14 + 8, k15 - 4)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const m0 = 288, m1 = 156; // minute hand degrees: 10:48 unwinding 22 minutes to 10:26
  const mA = f < k14 - 3 ? m0 + 6 * Math.floor(f / 30) * 0.5 : lerp(m0, m1, unwind);
  const peel = lin(f, k15, 6);
  const fly = easeIO(f, k15 + 6, 14);
  const slam = f >= k15 + 20;
  const wob = slam ? settle(f, k15 + 20, 3, 6) : 0;
  const tick = slam ? 1 : 0;
  // the wedge's centre of mass flies from the dial to the stick, crossing mid-frame at about (580, 720)
  const sx = lerp(CLK.x + 40, S3X.stick + 40, fly), sy = lerp(CLK.y + 10, 770, fly) - 60 * Math.sin(fly * Math.PI);
  const wedgeScale = lerp(1, 0.25, fly);
  const lift = ease(f, k14 + 2, 9);
  const stretch = ease(f, k15 + 22, 14);
  const notesFall = lin(f, 0, 26);
  // the typing: two shaded hands at the ends of his arms, an alternating tap every 4 frames until the slice, then a lift
  // with a small overshoot (EZ) as he sits up, the whole body rising with them so the hands stay on the arms
  const liftK = interpolate(f, [k14 + 2, k14 + 11], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
  const s3BodyY = 1280 - 30 * liftK + (f < k14 ? 4 * Math.abs(Math.sin(f / 2.6)) : 0) - 8 * Math.max(0, settle(f, k15 + 24, 1, 5));
  const wedgePath = (r: number, a0: number, a1: number) => {
    const P = (a: number) => [r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)];
    const [x0, y0] = P(a0), [x1, y1] = P(a1);
    return `M 0 0 L ${x0} ${y0} A ${r} ${r} 0 0 0 ${x1} ${y1} Z`;
  };
  const T = [0, k14, k15];
  const TL = [0, k15]; // the low band: the trial plate holds until the slice result replaces it
  const accent = p.acc;
  return (
    <Frame p={p} cam={(fr) => ({z: lerp(1.0, 1.02, easeIO(fr, 0, p.dur)), fx: 560, fy: 900})} bg={C.wall} overlay={<>
        {/* the trial plate carries the trial's consent line (moved here from the exam room, round 1 editor: in the room it read as
            the practice's or Alaska's rule), and holds low until the slice result replaces it, TIME ON NOTES sits in the top band */}
        <Plate x={540} y={1236} size={30} text="RANDOMIZED TRIAL · WISCONSIN + ILLINOIS" small="IN A TRIAL · PATIENTS TOLD · COULD DECLINE" smallPx={26} p={plateSeq(f, TL, 0)} />
        <Plate x={590} y={500} size={32} text="TIME ON NOTES" p={plateSeq(f, T, 1)} />
        <Plate x={480} y={1200} size={24} text="ABOUT 22 MIN A DAY LESS ON NOTES · 8-HOUR WORKDAY" displayLines={['RANDOMIZED TRIAL · WISCONSIN + ILLINOIS', 'ABOUT 22 MIN A DAY LESS ON NOTES', '8-HOUR WORKDAY']} p={plateSeq(f, TL, 1)} rule={C.lime} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="back" windowX={160} windowY={560} windowW={200} windowH={300} counter={false} railY={980} id="s3room" />
        {/* the clock, a glint crossing its glass */}
        <HeldTravel f={f} x={CLK.x - CLK.r - 14} y={CLK.y - CLK.r - 14} w={2 * CLK.r + 28} h={2 * CLK.r + 28} rx={CLK.r + 14} mode="sweep" seed={22} period={1.6}>
        <g transform={`translate(${CLK.x} ${CLK.y})`}>
          <circle cx={8} cy={10} r={CLK.r + 14} fill={INK} opacity={0.25} />
          <circle r={CLK.r + 14} fill="#6F7DB8" stroke={INK} strokeWidth={6} />
          <circle r={CLK.r} fill="#FBF8F1" stroke={INK} strokeWidth={4} />
          {Array.from({length: 60}).map((_, i) => {
            const t = (i * 6 * Math.PI) / 180, big = i % 5 === 0;
            return <line key={i} x1={Math.sin(t) * CLK.r * (big ? 0.8 : 0.88)} y1={-Math.cos(t) * CLK.r * (big ? 0.8 : 0.88)} x2={Math.sin(t) * CLK.r * 0.94} y2={-Math.cos(t) * CLK.r * 0.94} stroke={INK} strokeWidth={big ? 6 : 2} />;
          })}
          {f >= k14 - 3 && peel < 1 && <path d={wedgePath(CLK.r * 0.86, m0, mA)} fill={C.lime} stroke={INK} strokeWidth={3} opacity={0.9} />}
          {/* the slot the slice left behind stays drawn on the dial, so the 22 minutes keep a big home after the slam */}
          {peel >= 1 && <path d={wedgePath(CLK.r * 0.86, m0, m1)} fill={C.lime} opacity={0.22 + 0.08 * Math.sin(f / 7)} stroke={C.limeD} strokeWidth={4} strokeDasharray="12 9" />}
          <line x1={0} y1={0} x2={0} y2={-CLK.r * 0.5} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${10.6 * 30 + (mA - m0) / 12})`} />
          {f >= k14 - 3 && peel < 1 && (() => {
            const rr = CLK.r + 7, P = (d: number) => `${rr * Math.sin((d * Math.PI) / 180)} ${-rr * Math.cos((d * Math.PI) / 180)}`;
            return <g><path d={`M ${P(m0)} A ${rr} ${rr} 0 0 0 ${P(mA)}`} stroke={C.lime} strokeWidth={30} fill="none" opacity={0.35} /><path d={`M ${P(m0)} A ${rr} ${rr} 0 0 0 ${P(mA)}`} stroke={C.lime} strokeWidth={14} strokeLinecap="round" fill="none" /></g>;
          })()}
          {f >= k14 - 3 && f < k15 && [1, 2, 3].map((i) => <line key={i} x1={0} y1={0} x2={0} y2={-CLK.r * 0.8} stroke={INK} strokeWidth={5} opacity={0.18} transform={`rotate(${mA + i * 7})`} />)}
          <line x1={0} y1={0} x2={0} y2={-CLK.r * 0.8} stroke={INK} strokeWidth={6} strokeLinecap="round" transform={`rotate(${mA})`} />
          <circle r={10} fill="#3B2340" stroke={INK} strokeWidth={2} />
          <path d={`M ${-CLK.r * 0.6} ${-CLK.r * 0.55} q ${CLK.r * 0.3} ${-CLK.r * 0.3} ${CLK.r * 0.7} ${-CLK.r * 0.32}`} stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.5} />
        </g>
        </HeldTravel>
        {/* the clinician, hunched over the desk typing, sits up as his hands come off the keys on the slice, then points at the
            stick as the 22 minutes land on it (round 2: the 'raise' stretch read as scratching his head, and the arms ended in
            no hands at all) */}
        <IdleFigure f={f} x={S3X.who} footY={1310} h={480} seed={5} cues={[k14 + 4, k15 + 22]}>
          <Character frame={f} x={S3X.who + (f < k14 ? 3 * Math.sin(f / 2.2) : 0)} y={s3BodyY} scale={1.4} facing={1} outfit="scrubs" pose={stretch > 0.3 ? 'point' : 'stand'}
            gesture={stretch > 0.3 ? stretch : 0} aim={30} emotion={f < k14 ? 'worried' : 'neutral'} hair="#2E2420" skin={C.skin2} />
        </IdleFigure>
        {/* round 4: the point LANDS on the lime tick. His raised aim runs under the clock's rim, and a short dotted lime sight
            line draws from the fingertip to the tick as the slice lands, then fades, so the point never reads as at the clock */}
        {(() => {
          const g = ease(f, k15 + 30, 8) * (1 - ease(f, k15 + 72, 12));
          if (g <= 0.01) return null;
          const x0 = 566, y0 = s3BodyY - 1280 + 832, x1 = S3X.stick - 46, y1 = 776;
          return <path d={`M ${x0} ${y0} L ${lerp(x0, x1, ease(f, k15 + 30, 10))} ${lerp(y0, y1, ease(f, k15 + 30, 10))}`} stroke={C.limeD} strokeWidth={5} strokeDasharray="4 11" strokeLinecap="round" fill="none" opacity={0.9 * g} />;
        })()}
        {/* the desk */}
        <BinFloor f={f} fill={0.3 + 0.5 * clamp01((notesFall - 0.7) / 0.3)} />
        <rect x={40} y={1096} width={780} height={230} fill="#7F8BC4" stroke={INK} strokeWidth={4} />
        <rect x={20} y={1060} width={820} height={36} fill={C.maple} stroke={INK} strokeWidth={4} />
        <rect x={150} y={1030} width={240} height={30} rx={6} fill="#3A3F52" stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={162 + i * 44} y={1036 + (f < k14 && (f + i * 3) % 6 < 2 ? 3 : 0)} width={36} height={14} rx={3} fill="#C9CED8" />)}
        {[{x: 217, sd: -1 as const, ph: 0}, {x: 375, sd: 1 as const, ph: 4}].map((hd) => {
          const typing = f < k14 + 2;
          const tap = typing && (f + hd.ph) % 8 < 3 ? 1 : 0;
          const gone = hd.sd === 1 ? ease(f, k15 + 20, 6) : 0;
          if (gone >= 0.99) return null;
          const hy = s3BodyY - 1280 + 1056 + (typing ? -6 + 6 * tap : 0);
          return (
            <g key={hd.x} opacity={1 - gone}>
              <Hand f={f} x={hd.x + (typing ? 3 * Math.sin((f + hd.ph) / 3) : 0)} y={hy} s={0.27} angle={hd.sd * 8} grip="point" press={tap} gain={0.4} seed={hd.ph}
                skin={C.skin2} sleeve={C.scrubs} cuff="#465390" arm={0} side={hd.sd} shadow={false} />
            </g>
          );
        })}
        {/* the unfinished notes slide off the edge and flop */}
        <g transform={`translate(${lerp(520, 900, 1 - (1 - notesFall) ** 2)} ${lerp(1036, 1530, notesFall * notesFall)}) rotate(${lerp(0, 160, notesFall)})`} opacity={notesFall < 0.97 ? 1 : 0}>
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-70 + i * 7 + 60 * i * notesFall} y={-24 - i * 8 - 30 * i * notesFall} width={140} height={38} transform={`rotate(${i * 14 * notesFall})`} fill="#FBF8F1" stroke={INK} strokeWidth={2.5} />)}
        </g>
        {/* Hark, 140 px wide, on the desk corner a plane forward */}
        {f > k14 && <NoteRibbon f={f} x={S3X.hark + 20} y={1010} s={0.4} w={480} progress={lin(f, k14, 50)} id="s3nr" />}
        <Hark f={f} x={S3X.hark} y={1064} s={0.78} id="s3h" listen={1} slot={f > k14 ? 1 : 0} mood={slam ? 'beam' : f > k15 ? 'wide' : 'idle'} look={fly > 0 ? 0.8 : -0.6} lookY={fly > 0 ? -0.6 : -0.3}
          perk={0.5 + 0.5 * (slam ? ease(f, k15 + 20, 8) : 0) + 0.2 * accent} earYawL={-20} earYawR={fly > 0 ? 30 : -10} />
        <Yardstick x={S3X.stick} top={470} bot={1300} id="s3y" tick={tick} tickY={760} wobble={wob} glow={slam ? 1 - 0.5 * ease(f, k15 + 24, 20) + 0.25 * Math.sin((f - k15) / 5) : 0} />
        {/* the lime wedge peeling off and flying to the stick */}
        {peel > 0 && !slam && (
          <g transform={`translate(${sx} ${sy}) scale(${wedgeScale}) rotate(${lerp(0, 90, fly)})`}>
            {fly > 0.1 && fly < 0.9 && [1, 2].map((i) => <path key={i} d={wedgePath(CLK.r * 0.86, m0, m1)} transform={`translate(${-40 * i} ${10 * i})`} fill={C.lime} opacity={0.2} />)}
            <path d={wedgePath(CLK.r * 0.86, m0, m1)} transform={`translate(${-40} ${-10})`} fill={C.lime} stroke={INK} strokeWidth={4} />
          </g>
        )}
        {slam && f < k15 + 30 && <circle cx={S3X.stick} cy={760} r={20 + 8 * (f - k15 - 20)} fill="none" stroke={C.lime} strokeWidth={6} opacity={1 - (f - k15 - 20) / 10} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the pencil has the last word
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k17 = b(17), k18 = b(18);
  const slide = interpolate(f, [0, 56], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const glow = ease(f, 40, 14);
  // the hush, then the slam an inch before the drawer
  const slamT = ease(f, k17 - 3, 3);
  // the match cut (round 1: only a pencil tip showed until about 31 s): the cuff, hand and pencil are IN FRAME on frame 0 at the
  // top edge where S3's lifted hand was, then the pencil reads along the sliding ribbon, hovering and bobbing word to word
  // round 2: the hover parked for about a second and the hand sat high over empty wood. It now comes in lower and the tip
  // creeps along the ribbon toward HE, sinking as it takes aim, with a slow bob and a pencil twirl, then rises a touch to wind up
  const read = interpolate(f, [8, Math.max(20, k17 - 10)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const windS = easeIO(f, k17 - 12, 8);
  const handY = f < k17 - 3 ? lerp(300, 560, read) + 6 * Math.sin(f / 9) - 70 * windS : lerp(490, 880, slamT);
  const twirl = f < k17 - 3 ? 9 * Math.sin(f / 6) * (1 - windS) - 10 * windS : 0;
  const strike = lin(f, k17, 6);
  const write = lin(f, k17 + 6, 18);
  const handX = f < k17 ? lerp(330, 500, read) + 14 * Math.sin(f / 5) * (1 - read) : lerp(500, 640, strike) + (write > 0 ? 60 * write : 0);
  const handGone = ease(f, k18 + 16, 14);
  const away = easeIO(f, k17 + 25, 12);
  const snap = f >= k17 ? 1 + 0.2 * (1 - easeIO(f, k17 + 2, 26)) : 1;
  // as the plate lands, the corrected note settles toward the chart and the folder's cover swings part-closed behind it
  const drop = easeIO(f, k18 + 1, 12);
  const cover = easeIO(f, k18 - 2, 14);
  // Hark comes out of hiding as the plate lands and offers his pencil arm, travelling across the plate's beat window
  const hide = clamp01(ease(f, k17, 5) * (1 - ease(f, k18 + 2, 10)));
  const offer = ease(f, k18 + 4, 14);
  const ribbonX = lerp(-420, 230, slide);
  const T = [0, k17];
  return (
    <Frame p={p} cam={() => ({z: snap, fx: 650, fy: 1000})} bg={C.maple} overlay={<>
        <Plate x={540} y={1240} size={28} text="NOTES OCCASIONALLY WRONG · UCLA TRIAL" displayLines={['NOTES OCCASIONALLY WRONG · 1 MILD SAFETY EVENT', 'UCLA TRIAL']} p={plateSeq(f, T, 0)} />
        {/* round 2: the slamming sleeve crossed this plate's type in the top band, so it takes the low slot from the UCLA plate */}
        <Plate x={540} y={1240} size={34} text="A CLINICIAN HAS TO REVIEW EVERY NOTE" p={plateSeq(f, T, 1)} rule={C.magenta} />
      </>}>
      <SVG>
        {/* looking down on the maple counter */}
        <rect data-band="ok" x={-40} y={-40} width={1160} height={2000} fill={C.maple} />
        {Array.from({length: 14}).map((_, i) => <path key={i} d={`M -40 ${200 + i * 130} q 300 ${-20 + (i % 3) * 14} 600 4 t 620 -6`} stroke={C.mapleD} strokeWidth={2} opacity={0.35} fill="none" />)}
        <rect x={-40} y={-40} width={1160} height={330} fill="#9AA6D6" opacity={0.9} />
        <rect x={-40} y={280} width={1160} height={18} fill="#6F7DB8" stroke={INK} strokeWidth={3} />
        {/* the lit tick on the yardstick at the upper edge, by the window: the carry into S5 */}
        <Yardstick x={940} top={120} bot={560} w={50} id="s4y" tick={1} tickY={430} glow={0.4 + 0.3 * Math.sin(f / 8)} />
        <ModelledFolder f={f} x={540} y={1050} w={440} h={300} color="#C3B6DA" open={1 - 0.55 * cover} seed={2} id="s4mf" />
        {/* the corrected note stays fully opaque above the open folder (round 1: the fade stacked three translucent layers) */}
        <g transform={`translate(0 ${lerp(0, 70, drop)}) scale(1)`}>
          <NoteRibbon f={f} x={ribbonX} y={900} s={1} w={620} h={150} progress={1} word="HE" wordAt={0.5} wordSize={92} glow={glow * (1 - strike)} strike={strike} replaceText="SHE" write={write} id="s4nr"
            watermarkAt={0.16} watermarkOpacity={0.3 * (1 - strike)} />
        </g>
        <Hark f={f} x={830} y={1180} s={0.85} id="s4h" mood={hide > 0.5 ? 'hide' : f < k17 ? 'hum' : 'idle'} arm={offer > 0.01 ? 'offer' : 'hide'} armK={offer > 0.01 ? offer : hide}
          flush={hide} perk={0.4 + 0.4 * offer} droop={hide * 0.6} listen={0.6} earYawL={f < k17 ? 6 * Math.sin(f / 6) : 0} earYawR={f < k17 ? -6 * Math.sin(f / 6) : 0} />
        {handGone < 1 && (
          <g opacity={1 - handGone}>
            <Hand f={f} x={handX + 240 * away} y={handY - 320 * away} s={1.1} angle={-12 + twirl} cues={[k17]} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={420}>
              <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
            </Hand>
          </g>
        )}
        {f < k17 - 3 && <ellipse cx={handX + 20} cy={940} rx={lerp(70, 44, read)} ry={lerp(20, 13, read)} fill={INK} opacity={0.1 + 0.14 * read} />}
        <KeysFloor f={f} />
        {/* the engraved plate and its credit are ONE object, landing together before 33.0 s (round 1 editor and judge) */}
        <g transform={`translate(0 ${lerp(-420, 0, interpolate(f, [k18 - 3, k18 + 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)}))})`}>
          <EngravedPlate x={470} y={610} size={32} w={640} lines={['ACTIVE PHYSICIAN OVERSIGHT', 'NOT PASSIVE ACCEPTANCE']} credit="DR. JOHN MAFI, UCLA HEALTH INTERNIST" on={ease(f, k18 - 3, 3)} sq={Math.max(0, settle(f, k18 + 5, 1, 4))} />
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: not yet measured (outside, the scale pull-back)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k20 = b(20), k21 = b(21);
  // round 2: the card drops from frame 6 so it holds about 1.8 s alone (the pull-back stays 34 frames, held_plan needs its travel)
  const SX = 620; // the stick stands 80 px right of the outline's centroid so the outline's west coast and body read
  const cam = (fr: number): Cam => ({z: lerp(3.2, 1.0, easeIO(fr, 0, 34)), fx: lerp(SX, 540, easeIO(fr, 0, 34)), fy: lerp(760, 960, easeIO(fr, 0, 34))});
  const pins = [lin(f, 12, 6), lin(f, 18, 6)];
  // the broadband card hangs from the DISH's own pole on a short cord (round 2: it hung from the trial stick), alone in its
  // pocket (the NEITHER TRIAL plate is cut, the caption carries those words), up from about frame 6 and off before 'this'
  const card = ease(f, 6, 8) * (1 - ease(f, k21 - 6, 5));
  // round 4: the card hangs BELOW the dish head on the pole (the bowl and its arcs read clear above it) and stays left of
  // the TRIALS tag (x 465 up) through its whole swing and exit
  const cardSwing = 3.5 * Math.sin((f - 6) / 6) * Math.exp(-Math.max(0, f - 6) / 45);
  const frost = ease(f, k21, 18);
  const cloud = lin(f, k21, 80);
  const dim = cloud > 0 ? Math.sin(Math.min(1, cloud) * Math.PI) * 0.2 : 0;
  // round 2: the dish SEARCHES (a slow sweep across the sky) and fires two weak arcs that fizzle, so the beat moves
  const dishTurn = ease(f, 14, 12) * 8 + 26 * Math.sin(Math.max(0, f - 10) / 9) * (1 - ease(f, k21 - 4, 8));
  const arc = Math.max(lin(f, k20 - 2, 14) % 1, f > k20 + 14 ? lin(f, k20 + 14, 14) : 0);
  const T = [0, k21];
  return (
    <Frame p={p} cam={cam} bg={C.snow} overlay={<>
        <Snowfall f={f} gust={lin(f, 0, 22)} avoid={(() => {
          // the TRIALS tag's world box (x 455 to 572, y 735 to 785) mapped through the shot camera to the screen
          const c = cam(f), sx = (wx: number) => 540 - c.fx * c.z + wx * c.z, sy = (wy: number) => 960 - c.fy * c.z + wy * c.z;
          return [sx(450) - 6, sy(730) - 6, sx(578) + 6, sy(790) + 6] as [number, number, number, number];
        })()} />
        {card > 0.01 && (
          <g transform={`translate(0 ${-30 * (1 - card)}) rotate(${cardSwing} 240 706)`}>
            <path d="M 240 706 L 240 742" stroke={INK} strokeWidth={3} opacity={Math.min(1, card * 1.7)} />
            <circle cx={240} cy={706} r={5} fill={INK} opacity={Math.min(1, card * 1.7)} />
            <Plate x={236} y={808} size={25} text="LIMITED BROADBAND AND SATELLITE CAPACITY" displayLines={['LIMITED BROADBAND AND', 'SATELLITE CAPACITY']} small="PER THE STATE" smallPx={22} p={card} />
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
        {/* a frost glint sweeping the dish while it searches (held_plan: the dish beat is the held strip in S5) */}
        <HeldTravel f={f} x={170} y={560} w={150} h={190} rx={30} mode="sweep" seed={18} period={1.4}>
        <g transform="translate(240 660)">
          <rect x={-5} y={-10} width={10} height={90} fill="#5A5F72" stroke={INK} strokeWidth={2.5} />
          <g transform={`rotate(${-30 + dishTurn})`}>
            <path d="M -46 -20 Q 0 30 46 -20 Z" fill="#E6E9F0" stroke={INK} strokeWidth={3} />
            <line x1={0} y1={4} x2={0} y2={-34} stroke={INK} strokeWidth={3} />
          </g>
          {arc > 0 && arc < 1 && [0, 1].map((r) => <path key={r} d={`M ${-24 - 22 * r} -60 Q 0 ${-90 - 40 * arc - 18 * r} ${24 + 22 * r} -60`} stroke={C.limeD} strokeWidth={5} fill="none" opacity={(1 - arc) * (1 - 0.4 * r)} transform={`translate(0 ${-60 * arc - 16 * r})`} />)}
        </g>
        </HeldTravel>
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
        {/* the Alaska outline pressed flat into the drift as a packed-snow relief, no town labels (round 1: the squashed 6 px
            stroke broke into scratches and the offset shadow read as a grey slab). One clean 2.5 px ink line that does not scale
            with the foreshortening, a light fill, and a soft blurred AO edge instead of a hard copy. */}
        <defs>
          <filter id="s5ao" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
        </defs>
        <g transform="translate(540 1225) scale(1 0.5) translate(-540 -1225)">
          <path d={AK_GEO_PATH} transform={`translate(${-10 + 4} ${860 + 16}) scale(${1000 / AK_GEO_BOX.w})`} fill="#8E9AC0" opacity={0.6} filter="url(#s5ao)" />
          <path d={AK_GEO_PATH} transform={`translate(-10 860) scale(${1000 / AK_GEO_BOX.w})`} fill="#BCC7E8" stroke="#3B2340" strokeWidth={4.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </g>
        {/* the two trial pins, grouped together far outside the outline at the left (round 4: WI stood under the clinic house) */}
        {[{x: 142, y: 1226, t: 'WI'}, {x: 46, y: 1214, t: 'IL'}].map((pn, i) => pins[i] > 0 && (
          <g key={i} transform={`translate(${pn.x} ${lerp(pn.y - 300, pn.y, pins[i])})`}>
            <line x1={0} y1={0} x2={0} y2={-70} stroke={INK} strokeWidth={4} />
            {/* round 2: blank posts read as lamp posts, so each trial pin flies its state (the trial ran in Wisconsin and Illinois) */}
            <rect x={pn.x > 540 ? -52 : 0} y={-110} width={52} height={34} rx={4} fill={C.card} stroke={INK} strokeWidth={3} />
            <text x={pn.x > 540 ? -26 : 26} y={-85} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{pn.t}</text>
            <circle cx={0} cy={-76} r={9} fill="#FBF8F1" stroke={INK} strokeWidth={3} />
            {pins[i] >= 1 && <ellipse cx={0} cy={2} rx={24} ry={6} fill={C.snowS} />}
          </g>
        ))}
        <Yardstick x={SX} top={470} bot={1260} id="s5y" tick={1} tickY={760} frost={frost} shimmer={f / 6} glow={0.5} column tickTag="TRIALS" tagOn={ease(f, 20, 8)} />
        {/* round 4: the ? on the empty ALASKA column (centre x 701, y 760) frost-sparkles once at about 39.5 s */}
        {(() => {
          const sp = lin(f, k21 + 48, 16);
          return sp > 0 && sp < 1 ? [[-30, -60, 1], [34, -20, 0.8], [-24, 50, 0.7], [30, 80, 0.9]].map(([dx, dy, k], i) => {
            const t = clamp01(sp * 1.6 - i * 0.18), r = 16 * k * Math.sin(t * Math.PI), cx = 701 + dx, cy = 760 + dy;
            return r > 0.5 ? <path key={i} d={`M ${cx} ${cy - r} L ${cx + r * 0.25} ${cy - r * 0.25} L ${cx + r} ${cy} L ${cx + r * 0.25} ${cy + r * 0.25} L ${cx} ${cy + r} L ${cx - r * 0.25} ${cy + r * 0.25} L ${cx - r} ${cy} L ${cx - r * 0.25} ${cy - r * 0.25} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={2} /> : null;
          }) : null;
        })()}
        <Hark f={f} x={SX + 72} y={1262} s={0.42} id="s5h" mood={frost > 0.5 ? 'squint' : 'curious'} lookY={-1} look={-0.4} earYawL={frost * 30} earYawR={-frost * 30} perk={0.7} />
        {/* the cloud shadow sliding across the snow */}
        {cloud > 0 && cloud < 1 && <ellipse cx={lerp(-300, 1400, cloud)} cy={1150} rx={420} ry={120} fill="#3B2340" opacity={0.12} />}
        <TracksFloor f={f} walk={1} />
        {dim > 0 && <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill="#2A2350" opacity={dim} />} {/* caption-band-ok: a full-frame cloud dim */}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the bar for these ears (the button)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const k23 = b(23);
  const rise = ease(f, 0, 16);
  // round 2: Hark's body never appeared, only cups on long stalks. Now the cream puck RISES over the tall check's top edge
  // (eyes clear by about 60 px) with an overshoot and settle, the cups wind the other way for 2 frames and swivel to the lit
  // TRIALS tick on 'bar', he blinks as it glows, then turns to the empty ALASKA column, which sparkles once: the button
  const up = interpolate(f, [4, 16, 21, 27], [0, 1.12, 0.96, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const harkY = lerp(1080, 742, up); // round 4: the whole puck clears the check's top edge (740), so Hark reads fully
  const harkSq = f < 16 && f > 4 ? -0.5 * Math.sin(((f - 4) / 12) * Math.PI) : Math.max(0, settle(f, 16, 0.8, 4));
  const wind = ease(f, k23 - 3, 3) * (1 - ease(f, k23, 3));
  const swivel = ease(f, k23, 14);
  const toCol = ease(f, k23 + 26, 10);
  const sparkle = lin(f, k23 + 34, 16);
  const blinkHark = f > k23 + 10 && f < k23 + 14;
  // the button as a performance: the tall check dips in anticipation just before 'bar', then leans toward the stick with the ears
  const antic = ease(f, k23 - 10, 6) * (1 - ease(f, k23, 5));
  // round 4: the lean toward the stick returns UPRIGHT (it held about 6 degrees and the button read as tipping over)
  const leanTo = 7 * ease(f, k23, 10) * (1 - easeIO(f, k23 + 20, 16)) + 0.6 * Math.sin(f / 13) * ease(f, k23 + 10, 20);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.06, easeIO(fr, 0, 120)), fx: 600, fy: lerp(1000, 900, easeIO(fr, 0, 120))});
  const inCredits = f >= p.dur;
  return (
    <Frame p={p} cam={cam} bg={C.wall} overlay={<>
        {/* round 4: ONE headline plate, held from the shot's first frames (the TRIALS tag and the VO carry the 22) */}
        <Plate x={480} y={510} size={40} text="THE BAR FOR THESE EARS" p={ease(f, 0, 8) * (inCredits ? 0 : 1)} />
      </>}>
      <SVG>
        <ExamRoomBG f={f} window="side" counterY={1080} id="s6room" />
        <TileFloor f={f} x0={-80} x1={1160} tone="#3E2A55" toneB="#2F1F44" stoolX={230} pencilX={720} pencilY={FY + 245} spin={0.9} />
        <Ranks f={f} trim lean={-4 + 12 * ease(f, 0, 16)} look={0.9} lookY={-0.4} skipX={[300, 540]} wave={{at: 14, x: 860, amp: 6}} />
        <g transform={`rotate(${leanTo} 420 1080)`}>
          <Hark f={f} x={420} y={harkY + 14 * antic} s={1} id="s6h" stalk={10 * Math.max(0, settle(f, k23 + 2, 1, 5)) + 3 + 3 * Math.sin(f / 9)} squash={harkSq}
            perk={0.9} earYawL={lerp(-40, 0, rise) - 22 * wind + lerp(0, 50, swivel) + 6 * Math.sin(f / 8)} earYawR={lerp(40, 0, rise) - 22 * wind + lerp(0, 50, swivel) - 6 * Math.sin(f / 8 + 1)}
            listen={0.4} mood={blinkHark ? 'squint' : swivel > 0.5 ? 'beam' : 'curious'} look={lerp(lerp(0.2, 0.9, rise), 1, toCol)} lookY={lerp(-0.2, -0.6, swivel) + 0.4 * toCol} />
          <Check f={f} x={420} y={1080} w={200} h={340} trimOnly lookX={lerp(0.8, 1, swivel)} lookY={lerp(-0.6, -1, swivel)} sq={0.8 * antic + Math.max(0, settle(f, k23 + 2, 0.6, 4))} />
        </g>
        <Yardstick x={860} top={470} bot={1080} id="s6y" tick={1} tickY={700} frost={1} shimmer={f / 10 + 6 * sparkle} glow={swivel > 0 ? 0.5 + 0.5 * Math.sin((f - k23) / 5) : 0.3} column tickTag="TRIALS" />
        {/* the frost sparkle on the ALASKA column's ? (column centre x 941), once, then stillness before the credits */}
        {sparkle > 0 && sparkle < 1 && [[-30, -70, 1], [34, -20, 0.8], [-22, 60, 0.7], [28, 96, 0.9]].map(([dx, dy, k], i) => {
          const t = clamp01(sparkle * 1.6 - i * 0.18), r = 16 * k * Math.sin(t * Math.PI);
          return r > 0.5 ? <path key={i} d={`M ${941 + dx} ${700 + dy - r} L ${941 + dx + r * 0.25} ${700 + dy - r * 0.25} L ${941 + dx + r} ${700 + dy} L ${941 + dx + r * 0.25} ${700 + dy + r * 0.25} L ${941 + dx} ${700 + dy + r} L ${941 + dx - r * 0.25} ${700 + dy + r * 0.25} L ${941 + dx - r} ${700 + dy} L ${941 + dx - r * 0.25} ${700 + dy - r * 0.25} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={2} /> : null;
        })}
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

// round 4: the caption plate is fully opaque inside S3 (the desk drawer lines showed through it), 0.95 elsewhere as before
const Captions: React.FC<{cues: {t: number; d: number; text: string}[]; s3?: {from: number; dur: number}}> = ({cues, s3}) => {
  const fr = useCurrentFrame();
  const opaque = s3 !== undefined && fr >= s3.from && fr < s3.from + s3.dur;
  return <CaptionBar cues={cues} bar={INK} ink={C.card} opacity={opaque ? 1 : 0.95} />;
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
        <Sequence from={0} durationInFrames={end}><Captions cues={cues} s3={slots[2]} /></Sequence>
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
