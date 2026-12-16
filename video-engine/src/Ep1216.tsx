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
import {Rulebook} from './lib/polecam';
import {HoldPhone, CoilCord, hpCordAnchor, HP, HP_H} from './lib/holdphone';
import {IDS} from './Ep1216Ids';

// On Hold, 2026-12-16. art_direction.json revision 2 (Gates 0B, 0C, 0D round 1 applied). On December 10th Alaska's
// resources commissioner agreed to reconsider the November 10th decision to offer STAK Energy a 50-year lease near
// Deadhorse; under 11 AAC 02.060 a timely request holds the decision; "not a decision on the merits". HOLDEN, a beige
// desk phone with a red HOLD lamp, sits on a dark gravel pad by the Dalton. Polar noon: the sun is under the horizon,
// the light is an indigo dome over an ice-aqua band, and the HOLD lamp is the only warm emissive. The lamp is ON now,
// DARK for the past (S2 to S4), and snaps on when the rulebook lands (S5).
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1C2433', indigo: '#22345A', indigoL: '#33497A', aqua: '#8FC9C3', aquaL: '#C3E4DF', drift: '#A9B6D6', driftS: '#7E8BB4', driftD: '#56628F',
  gravel: '#5E5A55', gravelL: '#7A746C', ochre: '#B8913A', pipe: '#7D8794', pipeL: '#B3BAC4', parch: '#F4EDDC', parchD: '#DCD1B8', navy: '#2F5C8A',
  navyD: '#1F4066', ice: '#DCEFF2', brass: '#9C8A5E', box: '#B08A5C', boxD: '#8A6A44', cow: '#3A3550',
};
const INK = C.ink;
const HY = 700; // the declared horizon in eye-level shots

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

/** THE PLATE: parchment card, ink type, one weight, sized to its string by arithmetic. */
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
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={dark ? INK : C.parch} stroke={dark ? C.parch : INK} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={dark ? C.parch : INK}>{l}</text>
      ))}
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.indigo, grade = {}, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.parch} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.parch}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.05} vignette={grade.vignette ?? 0.16} grain={0.05} warmth={grade.warmth ?? -0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the North Slope set
/** sky dome, ice-aqua horizon band, low bluff line, the pipeline on its supports, the Dalton's gravel and berm, reflector
 * posts, twilight drifts, blowing snow (stopped when `hush` is 1), a caribou cow on the horizon (`cow` 0..1 head lift). */
const Slope: React.FC<{f: number; hy?: number; road?: boolean; pipe?: boolean; cow?: number; cowX?: number; hush?: number; glint?: number; berm?: boolean}> =
({f, hy = HY, road = true, pipe = true, cow = -1, cowX = 860, hush = 0, glint = 0, berm = true}) => {
  const blow = 1 - clamp01(hush);
  const streaks = Array.from({length: 34}, (_, i) => {
    const sp = 9 + h01(i, 2) * 8;
    const x = ((h01(i, 1) * 1300 + f * sp * blow + (1 - blow) * 400) % 1400) - 160;
    const y = hy + 40 + h01(i, 4) * (1920 - hy - 60);
    return <path key={i} d={`M${x} ${y} l${40 + h01(i, 5) * 60} ${-4 - h01(i, 6) * 6}`} stroke="#E8EEFA" strokeWidth={2 + h01(i, 7) * 2.5} opacity={0.35 + 0.35 * h01(i, 8)} strokeLinecap="round" />;
  });
  const vsm = Array.from({length: 14}, (_, i) => i);
  const posts = [0, 1, 2, 3, 4, 5, 6];
  return (
    <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="slsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18264A" />
          <stop offset="0.55" stopColor={C.indigo} />
          <stop offset="0.86" stopColor={C.indigoL} />
          <stop offset="1" stopColor={C.aqua} />
        </linearGradient>
        <linearGradient id="slground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.drift} />
          <stop offset="0.4" stopColor={C.driftS} />
          <stop offset="1" stopColor={C.driftD} />
        </linearGradient>
      </defs>
      <rect width={1080} height={hy + 2} fill="url(#slsky)" />
      {/* the southern glow band: the sun is under the horizon */}
      <ellipse cx={420} cy={hy + 10} rx={760} ry={90} fill={C.aquaL} opacity={0.45} />
      {/* a low bluff line far off */}
      <path d={`M-20 ${hy} L80 ${hy - 26} L210 ${hy - 18} L300 ${hy - 40} L430 ${hy - 30} L520 ${hy - 46} L640 ${hy - 28} L760 ${hy - 36} L900 ${hy - 20} L1100 ${hy - 30} V${hy + 4} H-20 Z`}
        fill="#4E5F8C" stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0.9} />
      <rect y={hy} width={1080} height={1920 - hy} fill="url(#slground)" />
      {/* drift ridges */}
      {Array.from({length: 9}, (_, i) => {
        const y = hy + 60 + i * i * 14 + i * 30;
        return <path key={`d${i}`} d={`M-20 ${y} Q${200 + i * 37} ${y - 18 - i * 2} ${520 + i * 13} ${y} T1100 ${y - 6}`} stroke={C.driftD} strokeWidth={3 + i * 0.4} fill="none" opacity={0.55} />;
      })}
      {/* the pipeline zigzag on its vertical supports */}
      {pipe && (
        <g>
          {vsm.map((i) => {
            const x = -40 + i * 88, yb = hy + 26 + (i % 2) * 10;
            return (
              <g key={`v${i}`}>
                <rect x={x - 3} y={yb - 22} width={6} height={22} fill={C.pipe} stroke={INK} strokeWidth={1.8} />
                <rect x={x - 12} y={yb - 25} width={24} height={4} fill={C.pipe} stroke={INK} strokeWidth={1.4} />
              </g>
            );
          })}
          <path d={vsm.map((i) => `${i ? 'L' : 'M'}${-40 + i * 88} ${hy + 1 + (i % 2) * 10}`).join(' ')} stroke={INK} strokeWidth={11} fill="none" strokeLinejoin="round" />
          <path d={vsm.map((i) => `${i ? 'L' : 'M'}${-40 + i * 88} ${hy + 1 + (i % 2) * 10}`).join(' ')} stroke={C.pipe} strokeWidth={7} fill="none" strokeLinejoin="round" />
          <path d={vsm.map((i) => `${i ? 'L' : 'M'}${-40 + i * 88} ${hy - 1 + (i % 2) * 10}`).join(' ')} stroke={C.pipeL} strokeWidth={2} fill="none" opacity={0.8} />
        </g>
      )}
      {/* the Dalton Highway, gravel under packed snow, from the near left to the horizon */}
      {road && (
        <g>
          <path d={`M-200 1920 L360 1920 L600 ${hy + 4} L568 ${hy + 4} Z`} fill={C.gravel} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M60 1920 L584 ${hy + 4}`} stroke={C.gravelL} strokeWidth={5} strokeDasharray="40 50" opacity={0.6} />
          {berm && <path d={`M360 1920 L604 ${hy + 4} L630 ${hy + 4} Q520 1300 480 1920 Z`} fill={C.drift} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />}
          {posts.map((i) => {
            const t = i / 6.5, x = lerp(420, 612, t * t * 0.2 + t * 0.8), y = lerp(1760, hy + 8, t), sc = lerp(1, 0.12, t);
            return (
              <g key={`p${i}`} transform={`translate(${x} ${y}) scale(${sc})`}>
                <rect x={-7} y={-120} width={14} height={120} fill={C.ochre} stroke={INK} strokeWidth={3} />
                <rect x={-7} y={-120} width={14} height={20} fill={glint > 0 ? `rgba(216,38,58,${0.5 * glint})` : '#E6C877'} stroke={INK} strokeWidth={2} />
              </g>
            );
          })}
        </g>
      )}
      {/* a caribou cow on the horizon band, an ink silhouette, head down grazing until `cow` lifts it */}
      {cow >= 0 && (
        <g transform={`translate(${cowX} ${hy - 4}) scale(0.9)`}>
          <path d="M-40 0 L-36 -34 L-30 -46 L20 -50 L30 -46 L34 0 M-30 0 L-28 -30 M22 0 L24 -30" stroke={C.cow} strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d="M-34 -36 Q-6 -58 26 -46 L30 -34 Q0 -26 -34 -30 Z" fill={C.cow} stroke={INK} strokeWidth={2} />
          <g transform={`rotate(${lerp(48, -6, clamp01(cow))} 26 -44)`}>
            <path d="M26 -44 L46 -58 L58 -54 L50 -44 Z" fill={C.cow} stroke={INK} strokeWidth={2} />
            <path d="M44 -58 l-4 -10 M50 -58 l4 -9" stroke={C.cow} strokeWidth={3} strokeLinecap="round" />
          </g>
        </g>
      )}
      {streaks}
    </svg>
  );
};

/** the dark wind-scoured gravel pad Holden sits on, with snow in the lee of its lumps */
const Pad: React.FC<{x: number; y: number; w?: number}> = ({x, y, w = 760}) => (
  <g>
    <ellipse cx={x} cy={y + 10} rx={w / 2} ry={70} fill={C.gravel} stroke={INK} strokeWidth={4} />
    <ellipse cx={x - 20} cy={y} rx={w / 2 - 30} ry={52} fill={C.gravelL} opacity={0.5} />
    {Array.from({length: 16}, (_, i) => {
      const a = h01(i, 3) * Math.PI * 2, r = h01(i, 4);
      const px = x + Math.cos(a) * r * (w / 2 - 60), py = y + 8 + Math.sin(a) * r * 48;
      return (
        <g key={i}>
          <ellipse cx={px} cy={py} rx={10 + h01(i, 5) * 12} ry={6 + h01(i, 6) * 5} fill={C.gravel} stroke={INK} strokeWidth={2} />
          <ellipse cx={px + 10} cy={py - 2} rx={9} ry={4} fill={C.drift} opacity={0.8} />
        </g>
      );
    })}
  </g>
);

/** the MERITS gauge on a post: YES left, NO right, the needle at `needle` (0 is dead centre, -1 YES, 1 NO) */
const MeritsGauge: React.FC<{f: number; x: number; y: number; s?: number; needle?: number}> = ({f, x, y, s = 1, needle = 0}) => {
  const ang = needle * 70 + 1.2 * Math.sin(f / 7);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={8} cy={2} rx={46} ry={9} opacity={0.4} />
      <rect x={-7} y={-200} width={14} height={200} fill={C.pipe} stroke={INK} strokeWidth={3.5} />
      <g transform="translate(0 -250)">
        <circle cx={0} cy={0} r={86} fill={C.brass} stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={0} r={74} fill={C.parch} stroke={INK} strokeWidth={3} />
        <path d="M-58 -8 A60 60 0 0 1 -20 -56" stroke="#6E8F6A" strokeWidth={9} fill="none" />
        <path d="M58 -8 A60 60 0 0 0 20 -56" stroke="#7E6E8A" strokeWidth={9} fill="none" />
        {Array.from({length: 9}, (_, i) => {
          const a = ((-70 + i * 17.5) * Math.PI) / 180;
          return <line key={i} x1={Math.sin(a) * 52} y1={-Math.cos(a) * 52} x2={Math.sin(a) * 62} y2={-Math.cos(a) * 62} stroke={INK} strokeWidth={i === 4 ? 4 : 2} />;
        })}
        <text x={-44} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>YES</text>
        <text x={44} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>NO</text>
        <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} letterSpacing={2} fill={INK}>MERITS</text>
        <g transform={`rotate(${ang})`}>
          <path d="M-4 6 L0 -60 L4 6 Z" fill={INK} />
        </g>
        <circle cx={0} cy={0} r={8} fill={INK} />
        <ellipse cx={-26} cy={-34} rx={22} ry={10} fill="#FFFFFF" opacity={0.25} transform="rotate(-30 -26 -34)" />
      </g>
    </g>
  );
};

/** the lease scroll lying from Holden's handset, unrolled `k` 0..1 along a path */
const Scroll: React.FC<{x0: number; y0: number; x1: number; y1: number; k: number; w?: number; sign?: boolean}> = ({x0, y0, x1, y1, k, w = 70, sign = true}) => {
  const ex = lerp(x0, x1, k), ey = lerp(y0, y1, k);
  const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang) * w / 2, ny = Math.cos(ang) * w / 2;
  return (
    <g>
      <path d={`M${x0 + nx} ${y0 + ny} L${ex + nx} ${ey + ny} L${ex - nx} ${ey - ny} L${x0 - nx} ${y0 - ny} Z`} fill={C.parch} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {Array.from({length: 8}, (_, i) => {
        const t = (i + 1) / 9;
        if (t > k) return null;
        const px = lerp(x0, x1, t), py = lerp(y0, y1, t);
        return <line key={i} x1={px + nx * 0.6} y1={py + ny * 0.6} x2={px - nx * 0.6} y2={py - ny * 0.6} stroke={C.parchD} strokeWidth={3} />;
      })}
      {sign && k > 0.4 && <line x1={lerp(x0, x1, 0.38) + nx * 0.5} y1={lerp(y0, y1, 0.38) + ny * 0.5} x2={lerp(x0, x1, 0.38) - nx * 0.5} y2={lerp(y0, y1, 0.38) - ny * 0.5} stroke={INK} strokeWidth={3} strokeDasharray="8 6" />}
      <ellipse cx={ex} cy={ey} rx={Math.abs(nx) + 12} ry={Math.abs(ny) + 12} fill={C.parchD} stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** a parchment envelope on thin straight stick legs, walking (`walk` drives the stride), printed REQUEST */
const WalkEnvelope: React.FC<{f: number; x: number; y: number; s?: number; walk?: number; flap?: number; tag?: string; sit?: number; seed?: number}> =
({f, x, y, s = 1, walk = 0, flap = 0, tag, sit = 0, seed = 0}) => {
  const ph = f / 3.2 + seed;
  const st = walk * Math.sin(ph) * 28;
  const bob = walk * Math.abs(Math.sin(ph)) * -16;
  const legH = lerp(70, 10, clamp01(sit));
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      <ContactShadow cx={0} cy={4} rx={80} ry={10} opacity={0.4} />
      <line x1={-30} y1={-legH} x2={-30 + st} y2={0} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <line x1={30} y1={-legH} x2={30 - st} y2={0} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <g transform={`translate(0 ${-legH}) rotate(${walk * 3 * Math.sin(ph + 1)})`}>
        <rect x={-90} y={-112} width={180} height={112} rx={5} fill={C.parch} stroke={INK} strokeWidth={5} />
        <path d={`M-90 -112 L0 ${-112 + 58 - 120 * clamp01(flap)} L90 -112 Z`} fill={C.parchD} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M-90 0 L-14 -52 M90 0 L14 -52" stroke={INK} strokeWidth={3} opacity={0.6} />
        <path d="M10 -112 H90 V0 H10 Z" fill="#3A4670" opacity={0.14} />
        <path d="M-88 -110 H60" stroke="#FFFFFF" strokeWidth={4} opacity={0.5} />
        <text x={0} y={-22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={2} fill={INK}>REQUEST</text>
        {tag && flap > 0.3 && (
          <g transform={`translate(0 ${-112 - 70 * clamp01(flap)}) rotate(${4 * Math.sin(f / 9)})`}>
            <rect x={-monoW(tag, 18) / 2 - 14} y={-30} width={monoW(tag, 18) + 28} height={40} rx={4} fill={C.parch} stroke={INK} strokeWidth={3} />
            <text x={0} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>{tag}</text>
          </g>
        )}
      </g>
    </g>
  );
};

/** the faceless commissioner's desk: a nameplate (flip 0..1 shows SAME COMMISSIONER) and an unlit gooseneck lamp */
const Desk: React.FC<{f: number; x: number; y: number; s?: number; nod?: number; flip?: number; stamp?: number; card?: boolean; big?: boolean}> = ({f, x, y, s = 1, nod = 0, flip = 0, stamp = 0, card = true, big = false}) => {
  const fl = clamp01(flip);
  const plateW = 300 * Math.abs(Math.cos(fl * Math.PI));
  const plateTxt = fl < 0.5 ? 'COMMISSIONER' : 'SAME COMMISSIONER';
  const st = clamp01(stamp);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={10} cy={4} rx={200} ry={16} opacity={0.4} />
      {[-150, 150].map((lx) => <rect key={lx} x={lx - 10} y={-130} width={20} height={130} fill={C.boxD} stroke={INK} strokeWidth={4} />)}
      <rect x={-190} y={-168} width={380} height={42} rx={4} fill={C.box} stroke={INK} strokeWidth={5} />
      <rect x={-180} y={-162} width={360} height={10} fill="#C9A675" opacity={0.7} />
      <rect x={-190} y={-140} width={380} height={14} fill="#6E5234" opacity={0.45} />
      {[-150, 150].map((lx) => <rect key={`s${lx}`} x={lx + 2} y={-126} width={8} height={126} fill="#5E4428" opacity={0.5} />)}
      {/* the nameplate */}
      <g transform="translate(-70 -168)">
        <rect x={-plateW / 2} y={-46} width={plateW} height={42} rx={3} fill={C.brass} stroke={INK} strokeWidth={4} />
        {plateW > 60 && <text x={0} y={-17} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(20, (plateW - 20) / (plateTxt.length * 0.602))} fill={INK}>{plateTxt}</text>}
      </g>
      {/* the gooseneck lamp, unlit, its head nodding */}
      <g transform="translate(130 -168)">
        <path d="M0 0 Q10 -70 -30 -100" stroke={INK} strokeWidth={8} fill="none" />
        <path d="M0 0 Q10 -70 -30 -100" stroke={C.pipe} strokeWidth={4} fill="none" />
        <g transform={`translate(-30 -100) rotate(${20 + nod * 22 + 3 * Math.sin(f / 13)})`}>
          <path d="M-34 0 L34 0 L22 -30 L-22 -30 Z" fill={C.pipe} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
        <ellipse cx={0} cy={2} rx={34} ry={8} fill={C.pipe} stroke={INK} strokeWidth={3} />
      </g>
      {/* the date card and stamp */}
      {card && (
        <g transform={`translate(40 ${big ? -262 : -250}) scale(${big ? 1.6 : 1})`}>
          <rect x={-122} y={-6} width={244} height={20} rx={2} fill={C.parch} stroke={INK} strokeWidth={3} />
          {st > 0.6 && <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={INK}>DECEMBER 10TH · RECONSIDER</text>}
          <g transform={`translate(0 ${-130 * (1 - st) - 10 * Math.sin(st * Math.PI)}) scale(${1 + 0.12 * Math.sin(clamp01((st - 0.85) / 0.15) * Math.PI)} ${1 - 0.12 * Math.sin(clamp01((st - 0.85) / 0.15) * Math.PI)})`}>
            <rect x={-30} y={-60} width={60} height={20} rx={3} fill={C.navy} stroke={INK} strokeWidth={3} />
            <rect x={-8} y={-110} width={16} height={52} fill={C.boxD} stroke={INK} strokeWidth={3} />
            <rect x={-40} y={-42} width={80} height={36} rx={4} fill={C.boxD} stroke={INK} strokeWidth={3.5} />
          </g>
        </g>
      )}
    </g>
  );
};

/** the dashed plant outline drawn by Holden's own cord, pale ice, no ink, a faint fill; `k` 0..1 draws it */
const DashedPlant: React.FC<{f: number; x: number; y: number; s?: number; k: number}> = ({f, x, y, s = 1, k}) => {
  const off = -f * 1.6;
  const L = 2600;
  const d = 'M-260 0 V-220 H-140 V-300 H-60 V-220 H40 V-520 H90 V-220 H180 V-380 H230 V-220 H280 V0 Z M-220 -140 H-170 V-100 H-220 Z M-120 -140 H-70 V-100 H-120 Z M110 -160 H160 V-120 H110 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(k * 3)}>
      <path d={d} fill={C.ice} opacity={0.07 * clamp01(k)} />
      <path d={d} fill="none" stroke={C.ice} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="22 14" strokeDashoffset={off}
        style={{clipPath: `inset(${(1 - clamp01(k)) * 100}% 0 0 0)`}} />
      {/* steam that is also dashed: a hypothetical plume */}
      {k > 0.8 && [0, 1, 2].map((i) => (
        <circle key={i} cx={65 + 10 * Math.sin(f / 20 + i)} cy={-560 - i * 50 - ((f * 0.8 + i * 30) % 40)} r={18 + i * 8} fill="none" stroke={C.ice} strokeWidth={4} strokeDasharray="10 10" opacity={0.6 * (k - 0.8) * 5} />
      ))}
      <path d={`M-${L} 0`} />
    </g>
  );
};

/** the headline burned into frame 1 */
const Headline: React.FC<{f: number; out: number}> = ({f, out}) => {
  const k = 1 - easeIO(f, out, 10);
  if (k <= 0.01) return null;
  const line = 'A 50-YEAR LEASE, ON HOLD';
  const size = 50;
  const w = monoW(line, size) + 60;
  const sl = settle(f, 0, 8, 6);
  return (
    <g opacity={k} transform={`translate(540 ${540 + sl}) scale(${1 + 0.06 * Math.exp(-f / 5)})`}>
      <rect x={-w / 2 + 7} y={-38} width={w} height={90} rx={8} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-46} width={w} height={90} rx={8} fill={INK} stroke={C.parch} strokeWidth={4} />
      <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} letterSpacing={1.5} fill={C.parch}>{line}</text>
    </g>
  );
};

// Holden's standard placement on the pad in the eye-level shots
const HX = 540, HYB = 1196, HS = 1.12;

/** the eye-level pad world: Slope + pad + gauge + Holden + scroll + cord */
const PadWorld: React.FC<{f: number; light: number; glow?: number; lift?: number; cues?: number[]; toward?: number; mood?: 'calm' | 'startled' | 'patient' | 'puzzled' | 'proud';
  look?: number; lookUp?: number; needle?: number; scrollK?: number; hush?: number; cow?: number; cowX?: number; hop?: number; children?: React.ReactNode; front?: React.ReactNode; gaugeX?: number}> =
({f, light, glow = 1, lift = 0, cues = [], toward = 1, mood = 'calm', look = 0, lookUp = 0, needle = 0, scrollK = 0.18, hush = 0, cow = -1, cowX = 860, hop = 0, children, front, gaugeX = 880}) => {
  const ca = hpCordAnchor(lift);
  return (
    <>
      <Slope f={f} hush={hush} cow={cow} cowX={cowX} glint={light} />
      <SVG>
        <Pad x={HX} y={HYB + 6} />
        {/* the red light pool, the film's only directional light */}
        {light > 0.05 && <ellipse cx={HX} cy={HYB + 30} rx={460} ry={90} fill="#D8263A" opacity={0.16 * light} />}
        {children}
        <HeldTravel f={f} x={gaugeX - 100} y={HYB - 300} w={200} h={340} mode="sweep">
          <MeritsGauge f={f} x={gaugeX} y={HYB + 40} s={1.05} needle={needle} />
        </HeldTravel>
        <Scroll x0={HX - 60} y0={HYB - 40} x1={HX - 470} y1={HYB + 150} k={scrollK} />
        <HeldTravel f={f} x={HX - 270} y={HYB - 360} w={540} h={380} mode="shadow">
          <HoldPhone f={f} x={HX} y={HYB - hop} s={HS} light={light} glow={glow} lift={lift} cues={cues} toward={toward} mood={mood} look={look} lookUp={lookUp} seed={7} />
        </HeldTravel>
        <CoilCord x0={HX + ca.x * HS} y0={HYB - hop + ca.y * HS} x1={HX - 200} y1={HYB - 40} sag={50} f={f} />
        {front}
      </SVG>
    </>
  );
};

/** the state rulebook resting on Holden's lamp after the fall, cream spine lettering, parchment page block */
const BookOnLamp: React.FC<{f: number; x: number; y: number; s?: number; rot?: number; open?: number; label?: boolean}> = ({f, x, y, s = 1, rot = -18, open = 0, label = true}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-80} y={-226} width={160} height={14} fill={C.parch} stroke={INK} strokeWidth={3} />
    <Rulebook f={f} x={0} y={0} color={C.navy} deep={C.navyD} title={''} sub={undefined} w={150} h={210} />
    <path d="M-30 -60 h26 M16 -60 h26" stroke={C.parch} strokeWidth={6} strokeLinecap="round" />
    {label && open <= 0.05 && <text x={6} y={-130} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.parch}>11 AAC</text>}
    {label && open <= 0.05 && <text x={6} y={-96} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.parch}>02</text>}
    {open > 0.05 && (
      <g transform={`translate(-75 -210) scale(${open} 1)`}>
        <rect x={0} y={0} width={150} height={200} fill={C.parch} stroke={INK} strokeWidth={4} />
        <rect x={10} y={60} width={130} height={22} fill="#FFE3D6" stroke="#D8263A" strokeWidth={2} />
        <text x={75} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={INK}>02.060</text>
        {[100, 120, 140, 160].map((yy) => <line key={yy} x1={14} y1={yy} x2={136} y2={yy} stroke={C.parchD} strokeWidth={5} />)}
      </g>
    )}
  </g>
);
const LAMP_X = HX, LAMP_Y = HYB - 0.6 * HP_H * HS;

// ------------------------------------------------------------------ S1: the hook
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t2 = b(2), t3 = b(3);
  const on = clamp01(f / 2);
  const pulse = 1 + 0.35 * Math.exp(-Math.max(0, f - t2) / 6) * (f >= t2 ? 1 : 0) + 0.35 * Math.exp(-Math.max(0, f - t3) / 6) * (f >= t3 ? 1 : 0) + 0.5 * Math.exp(-f / 5);
  const needle = f < t3 - 4 ? 0 : 0.95 * Math.exp(-Math.max(0, f - t3 + 4) / 9) * Math.cos((f - t3 + 4) / 2.6);
  const T = [t2, t3], O = {end: p.dur + 40};
  return (
    <Frame p={p} cam={(fr) => ({z: lerp(1.9, 1.02, easeIO(fr, 0, 40)), fx: 540, fy: lerp(1000, 980, easeIO(fr, 0, 40))})} overlay={<>
      <Headline f={f} out={t2 - 8} />
      <Plate x={540} y={560} size={40} text="ON HOLD" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={560} size={40} text="NOT A NO" p={plateSeq(f, T, 1, O)} />
    </>}>
      <PadWorld f={f} light={on * Math.min(1.3, pulse)} cues={[t2, t3]} mood={f < t2 ? 'startled' : 'patient'} look={f > t3 ? 0.7 * clamp01((f - t3) / 6) * (1 - clamp01((f - t3 - 30) / 10)) : 0}
        needle={needle} cow={0} hop={48 * Math.sin(clamp01((f - t3 + 5) / 12) * Math.PI)} />
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: the offer, in the past (lamp dark)
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t4 = b(4), t5 = b(5), t6 = b(6);
  const roll = easeIO(f, t4 - 4, 22);
  const fence = ease(f, t5, 18);
  const lift = easeIO(f, t6, 36);
  const lamp = 1 - easeIO(f, t4, 14);
  const T = [t4, t5, t6], O = {end: p.dur + 40};
  // high view: Holden small at the lower left, the road receding, the plot by the road
  const PX = 640, PY = 1060;
  const posts = [[PX - 170, PY - 70], [PX + 170, PY - 70], [PX + 200, PY + 90], [PX - 200, PY + 90]];
  return (
    <Frame p={p} cam={(fr) => ({z: lerp(1.25, 1.0, easeIO(fr, 0, p.dur)), fx: lerp(460, 560, easeIO(fr, 0, p.dur)), fy: lerp(1160, 980, easeIO(fr, 0, p.dur))})} overlay={<>
      <Plate x={540} y={540} size={32} text="NOVEMBER 10TH · OFFER · STAK ENERGY" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={540} size={32} text="715 ACRES · 26 MILES SOUTH OF DEADHORSE" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={540} size={40} text="UP TO 3 GIGAWATTS" p={plateSeq(f, T, 2, O)} />
    </>}>
      <Slope f={f} hy={620} cow={0} cowX={900} />
      <SVG>
        {/* the dashed plant, drawn up from the cord */}
        <DashedPlant f={f} x={PX + 20} y={PY - 50} s={1.25} k={lift} />
        {/* road sign */}
        <g transform="translate(330 900)">
          <rect x={-5} y={0} width={10} height={110} fill={C.pipe} stroke={INK} strokeWidth={3} />
          <rect x={-122} y={-50} width={244} height={56} rx={4} fill="#2E5E4A" stroke={INK} strokeWidth={4} />
          <rect x={-116} y={-44} width={232} height={44} rx={3} fill="none" stroke="#E8EEFA" strokeWidth={2} />
          <text x={0} y={-14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill="#E8EEFA">DEADHORSE 26 MI</text>
        </g>
        {/* the fence: the cord looped around four reflector posts */}
        {posts.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(0.7)`}>
            <ContactShadow cx={4} cy={2} rx={18} ry={5} opacity={0.4} />
            <rect x={-7} y={-120} width={14} height={120} fill={C.ochre} stroke={INK} strokeWidth={3} />
            <rect x={-7} y={-120} width={14} height={20} fill="#E6C877" stroke={INK} strokeWidth={2} transform={`rotate(${6 * settle(f, t5 + i * 2, 1, 5)} 0 -110)`} />
          </g>
        ))}
        {fence > 0.02 && (
          <path d={`M${posts.map(([x, y]) => `${x} ${y - 60}`).join(' L')} Z`} fill="none" stroke={HP.beigeD} strokeWidth={6} strokeDasharray={`${1400 * fence} 2000`}
            opacity={1 - 0.7 * lift} />
        )}
        {fence > 0.02 && <path d={`M${posts.map(([x, y]) => `${x} ${y - 60}`).join(' L')} Z`} fill={C.ice} opacity={0.08 * fence} />}
        {lift > 0.02 && <path d={`M${posts.map(([x, y]) => `${x} ${y - 60}`).join(' L')} Z`} fill="none" stroke={C.ice} strokeWidth={5} strokeDasharray="22 14" strokeDashoffset={-f * 1.6} opacity={lift} />}
        {/* the scroll down the road */}
        <Scroll x0={250} y0={1260} x1={lerp(250, 520, roll)} y1={lerp(1260, 760, roll)} k={1} w={44} />
        {/* Holden small at the lower left, lamp going dark for the past */}
        <HeldTravel f={f} x={60} y={1090} w={320} h={230} mode="shadow">
        <HoldPhone f={f} x={210} y={1290} s={0.62} light={lamp} glow={lamp} cues={[t4, t5, t6]} toward={1} mood={f > t6 ? 'proud' : 'calm'} look={0.8} lookUp={lift * 0.6} seed={7} />
        </HeldTravel>
        <CoilCord x0={210 - 110} y0={1290 - 170} x1={posts[3][0]} y1={posts[3][1] - 60} sag={40} f={f} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the decision page, flat from above
const LIST = ['HYPERSCALE DATA CENTERS', 'ARTIFICIAL INTELLIGENCE COMPUTING FACILITIES', 'CLOUD COMPUTING FACILITIES', 'DIGITAL PROCESSING CENTERS'];
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t7 = b(7), t8 = b(8), t9 = b(9);
  const stamp = ease(f, t7 - 6, 8);
  const T = [t7, t8, t9], O = {end: p.dur + 40};
  const pointer = easeIO(f, t9 - 10, 12);
  return (
    <Frame p={p} bg="#2A2A38" cam={(fr) => ({z: 1.04, fx: 540, fy: lerp(860, 1010, easeIO(fr, 0, p.dur))})} overlay={<>
            <Plate x={540} y={560} size={32} text="DATA CENTERS · CLOUD COMPUTING" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={560} size={19} text={'"ARTIFICIAL INTELLIGENCE COMPUTING FACILITIES" · DNR DECISION'} p={plateSeq(f, T, 2, O)} />
    </>}>
      <SVG>
        {/* the desk under the page, a cool table in the dim */}
        <rect x={0} y={0} width={1080} height={1920} fill="#2F3346" data-band="ok" />
        {Array.from({length: 12}, (_, i) => <line key={i} x1={0} y1={120 + i * 160} x2={1080} y2={80 + i * 160} stroke="#262A3A" strokeWidth={6} />)}
        <HeldTravel f={f} x={110} y={640} w={860} h={1200} mode="sweep">
          <g>
            <rect x={124} y={660} width={860} height={1220} fill="#000" opacity={0.3} data-band="ok" />
            <rect x={110} y={640} width={860} height={1220} fill={C.parch} stroke={INK} strokeWidth={5} data-band="ok" />
            <text x={150} y={706} fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>FINAL FINDING AND DECISION</text>
            <text x={150} y={740} fontFamily={MONO} fontWeight={700} fontSize={20} fill="#5A5A66">ADL 422741 · NOVEMBER 10TH · STAK ENERGY</text>
            <line x1={150} y1={760} x2={930} y2={760} stroke={INK} strokeWidth={3} />
            {/* a small dashed sketch of the plant on the page */}
            <g transform="translate(300 960) scale(0.42)">
              <path d="M-260 0 V-220 H-140 V-300 H-60 V-220 H40 V-520 H90 V-220 H180 V-380 H230 V-220 H280 V0 Z" fill="none" stroke="#5A6A9A" strokeWidth={8} strokeDasharray="22 14" />
            </g>
            <text x={560} y={860} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#5A5A66">UP TO 3 GIGAWATTS</text>
            <text x={560} y={890} fontFamily={MONO} fontWeight={700} fontSize={18} fill="#5A5A66">715.4 ACRES · 50 YEARS</text>
            <text x={150} y={1060} fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>INFRASTRUCTURE NECESSARY TO SUPPORT</text>
            {LIST.map((l, i) => {
              const t = t8 + i * 7;
              const k = ease(f, t, 6);
              if (k <= 0) return null;
              const lit = ease(f, t9, 8);
              const isAI = i === 1;
              const allLit = i <= 2 ? lit : 0;
              return (
                <g key={i} opacity={k}>
                  {allLit > 0 && <rect x={140} y={1086 + i * 74} width={800} height={58} rx={6} fill={isAI ? '#FFE9A8' : '#EFE3B8'} opacity={0.9 * allLit} />}
                  <text x={160} y={1126 + i * 74} fontFamily={MONO} fontWeight={800} fontSize={Math.min(28, 760 / (l.length * 0.602))} fill={INK}>{l}</text>
                </g>
              );
            })}
            {Array.from({length: 9}, (_, i) => <line key={i} x1={150} y1={1440 + i * 30} x2={150 + 700 - h01(i, 2) * 260} y2={1440 + i * 30} stroke="#8C8676" strokeWidth={3} strokeDasharray={`${18 + h01(i, 3) * 30} 8`} opacity={0.55} />)}
            <line x1={560} y1={1760} x2={900} y2={1760} stroke={INK} strokeWidth={3} />
          </g>
        </HeldTravel>
        {/* the brass pointer that slides down the list and lands on the AI line */}
        <g transform={`translate(${lerp(-60, 118, pointer)} ${lerp(1000, 1160, pointer) + 4 * settle(f, t9 + 2, 1, 4)}) rotate(${180 + 18})`}>
          <ContactShadow cx={-40} cy={14} rx={60} ry={8} opacity={0.4} />
          <path d="M0 0 L-90 -10 L-90 10 Z" fill={C.brass} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <rect x={0} y={-8} width={160} height={16} rx={6} fill={C.brass} stroke={INK} strokeWidth={4} />
        </g>
        {/* the NOT BUILT stamp, ink on parchment, landing on the sketch */}
        <g transform={`translate(${lerp(1100, 300, stamp)} ${lerp(1030, 930, stamp)}) rotate(${-8 + 4 * settle(f, t7, 1, 4)})`}>
          {stamp > 0.95 && (
            <g transform="translate(0 40)">
              <rect x={-170} y={-36} width={340} height={72} fill="none" stroke={INK} strokeWidth={7} />
              <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46} letterSpacing={4} fill={INK}>NOT BUILT</text>
            </g>
          )}
          <g opacity={1 - easeIO(f, t7 + 8, 14)} transform={`translate(0 ${-200 * easeIO(f, t7 + 8, 14)})`}>
            <rect x={-150} y={-30} width={300} height={44} rx={6} fill={C.navy} stroke={INK} strokeWidth={5} />
            <rect x={-26} y={-76} width={52} height={50} fill={C.boxD} stroke={INK} strokeWidth={5} />
            <ellipse cx={0} cy={-80} rx={50} ry={16} fill={C.box} stroke={INK} strokeWidth={5} />
          </g>
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the road, the requests, the desk
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t10 = b(10), t11 = b(11), t22 = b(22), t12 = b(12), t13 = b(13);
  const walk = 1 - easeIO(f, t22 - 4, 12);
  const travel = easeIO(f, t10 - 30, t22 - t10 + 26);
  const hop = ease(f, t13 + 2, 16);
  const T = [t10, t11, t22, t12, t13], O = {end: p.dur + 40};
  const ex = lerp(120, 250, travel);
  return (
    <Frame p={p} cam={(fr) => ({z: 1.38, fx: lerp(470, 600, easeIO(fr, 0, t22 + 10)), fy: lerp(1090, 1000, easeIO(fr, t13, 30))})} overlay={<>
      <Plate x={540} y={505} size={40} text="2 REQUESTS" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={505} size={32} text="ONE FROM A CONSERVATION GROUP" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={505} size={36} text="RESOURCES COMMISSIONER" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={505} size={40} text="DECEMBER 10TH" p={plateSeq(f, T, 3, O)} />
      <Plate x={540} y={505} size={36} text="AGREED TO RECONSIDER" p={plateSeq(f, T, 4, O)} />
    </>}>
      <Slope f={f} hy={760} road={false} />
      <SVG>
        {/* the road seen low along its length: gravel band, the berm behind, ochre reflector posts marching past */}
        <path d="M-40 1010 L1120 960 L1120 1500 L-40 1500 Z" fill={C.gravel} stroke={INK} strokeWidth={4} />
        <path d="M-40 1250 L1120 1210" stroke={C.gravelL} strokeWidth={6} strokeDasharray="60 70" strokeDashoffset={-f * 6 * walk} opacity={0.6} />
        <path d="M-40 1010 Q300 900 640 880 T1120 900 L1120 960 L-40 1010 Z" fill={C.drift} stroke={INK} strokeWidth={4} />
        {Array.from({length: 7}, (_, i) => {
          const x = ((i * 220 - f * 6 * walk - (1 - walk) * 6 * (t22 - 4)) % 1540 + 1540) % 1540 - 230;
          return (
            <g key={i} transform={`translate(${x} 1520)`}>
              <rect x={-9} y={-200} width={18} height={200} fill={C.ochre} stroke={INK} strokeWidth={4} />
              <rect x={-9} y={-200} width={18} height={30} fill="#E6C877" stroke={INK} strokeWidth={3} />
            </g>
          );
        })}
        {/* the rulebook lying on the berm crest, spine readable, and the top of Holden's handset under the berm edge */}
        <g transform="translate(700 990)">
          <rect x={-58} y={-172} width={10} height={160} fill={C.parch} stroke={INK} strokeWidth={3} />
          <Rulebook f={f} x={0} y={-10} color={C.navy} deep={C.navyD} title="11 AAC 02" w={120} h={160} />
        </g>
        <g opacity={ease(f, t13 - 10, 14)}>
          <path d="M760 1012 Q840 980 940 1000 L940 1030 L760 1030 Z" fill={HP.beige} stroke={INK} strokeWidth={4} />
        </g>
        {/* the desk standing on the road ahead, revealed by the truck */}
        <HeldProp f={f} px={780} py={1300} w={360} h={240} seed={4} kind="rest">
          <Desk f={f} x={780 + 520 * (1 - ease(f, t22 - 10, 16))} y={1300} s={1.0} big nod={ease(f, t12 + 6, 8) * (1 - ease(f, t12 + 24, 10))} stamp={ease(f, t12 - 4, 8)} />
        </HeldProp>
        {/* the envelopes: walk, halt at the desk, hop up onto the berm and sit on the book */}
        <WalkEnvelope f={f} x={lerp(ex + 190, 650, hop)} y={lerp(1230, 860, hop) - 120 * Math.sin(hop * Math.PI)} walk={walk * (1 - hop)} flap={ease(f, t11, 10) * (1 - hop)} tag="CONSERVATION GROUP" sit={hop} seed={0} s={lerp(1, 0.5, hop)} />
        <WalkEnvelope f={f} x={lerp(ex + 10, 750, hop)} y={lerp(1250, 862, hop) - 120 * Math.sin(hop * Math.PI)} walk={walk * (1 - hop)} sit={hop} seed={1.7} s={lerp(0.94, 0.5, hop)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: who pressed hold (the signature)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t14 = b(14), t15 = b(15), t16 = b(16);
  const fall = easeIO(f, t15 - 12, 12);
  const landed = f >= t15;
  const flare = landed ? 1 + 0.3 * Math.exp(-(f - t15) / 8) : 0;
  const hush = clamp01((f - t14 - 26) / 6) * (1 - clamp01((f - t16) / 10));
  const lean = clamp01((f - t14) / 10) + 0.4 * clamp01((f - t15 + 18) / 6);
  const bookX = lerp(400, 430, fall), bookY = lerp(814, LAMP_Y + 172, fall) + (landed ? 6 * settle(f, t15, 1, 4) : 0);
  const T = [t14, t15, t16], O = {end: p.dur + 40};
  // the staggered look chain: envelopes look down (t14), Holden's eyes up (t14+15), then down to his own lamp (t14+30)
  const g2 = f > t14 + 15, g3 = f > t14 + 30;
  return (
    <Frame p={p} cam={(fr) => ({z: 1.45, fx: 590, fy: 930})} overlay={<>
      <Plate x={540} y={505} size={40} text="WHO PRESSED HOLD?" p={plateSeq(f, T, 0, O)} />
      <Plate x={600} y={505} size={26} text="ON HOLD DURING REVIEW · 11 AAC 02.060" p={plateSeq(f, T, 1, O)} />
      <Plate x={600} y={505} size={26} text="A TIMELY REQUEST HOLDS THE DECISION" p={plateSeq(f, T, 2, O)} />
    </>}>
      <PadWorld f={f} light={landed ? flare : 0} glow={landed ? 1 : 0} cues={[t14 + 15, t15]} toward={-1} mood={landed ? 'startled' : 'puzzled'}
        look={landed ? 0 : g3 ? 0 : g2 ? -0.4 : 0} lookUp={landed ? 1 : g3 ? -0.6 : g2 ? 0.9 : 0}
        needle={landed ? 0.4 * Math.exp(-(f - t15) / 6) * Math.cos((f - t15) / 2) : 0}
        hush={hush} cow={landed ? clamp01((f - t15 - 6) / 8) : 0} cowX={760} gaugeX={870}
        front={
          <g>
            {landed && <BookOnLamp f={f} x={430} y={LAMP_Y + 172 + 6 * settle(f, t15, 1, 4)} s={0.7} rot={20} open={ease(f, t16, 12)} />}
            {landed && <ellipse cx={LAMP_X - 60} cy={LAMP_Y + 130} rx={120 + (f - t15) * 3} ry={22} fill="#E8EEFA" opacity={0.6 * Math.exp(-(f - t15) / 8)} />}
            {!landed && fall > 0 && <BookOnLamp f={f} x={bookX} y={bookY} s={0.7} rot={lerp(-60, 20, fall)} label={false} />}
          </g>
        }>
          <g>
            {/* the plowed berm, an opaque snowbank behind Holden at frame left */}
            <ContactShadow cx={400} cy={976} rx={260} ry={18} opacity={0.35} />
            <path d="M130 980 Q210 830 400 808 Q570 814 670 970 Z" fill={C.drift} stroke={INK} strokeWidth={4} />
            <path d="M160 970 Q240 860 400 842 Q550 848 640 962 Z" fill={C.driftS} opacity={0.55} />
            <path d="M210 870 Q310 820 400 816 Q490 818 570 850" stroke="#E8EEFA" strokeWidth={5} fill="none" opacity={0.85} />
            {!landed && fall === 0 && <BookOnLamp f={f} x={400} y={814} s={0.7} label={false} rot={-60 + 3 * Math.sin(f / 3) * clamp01((f - t15 + 20) / 8)} />}
            <g transform={`rotate(${12 * lean} 350 770)`}><WalkEnvelope f={f} x={350} y={774} sit={1} walk={0} s={0.5} /></g>
            <g transform={`rotate(${16 * lean} 460 760)`}><WalkEnvelope f={f} x={460} y={764} sit={1} walk={0} s={0.5} seed={2} /></g>
          </g>
        </PadWorld>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: the fair case, a wide two-up
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t17 = b(17), t18 = b(18), t19 = b(19);
  const boxIn = ease(f, -4, 14);
  const rew = clamp01((f - t18) / 10);
  const boxX = lerp(1500, 860, boxIn) + rew * 480;
  const T = [t17, t18], O = {end: p.dur + 40};
  const lampX = 250, lampY = 1170 - 0.6 * HP_H * 0.78;
  return (
    <Frame p={p} cam={(fr) => ({z: 1.04, fx: 540, fy: 1000})} overlay={<>
      <Plate x={540} y={520} size={30} text="NEW GOVERNOR · DECEMBER 7TH · 3 DAYS BEFORE" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={520} size={32} text="REQUESTS FILED BEFORE DECEMBER 7TH" p={plateSeq(f, T, 1, O)} />
      {rew > 0 && <rect x={0} y={0} width={1080} height={1920} fill={C.aqua} opacity={0.2 * rew} data-band="ok" />}
      {rew > 0 && Array.from({length: 6}, (_, i) => <rect key={i} x={0} y={(i * 340 + f * 40) % 1920} width={1080} height={8} fill="#E8FFFA" opacity={0.25 * rew * (f < t18 + 20 ? 1 : 0.4)} />)}
    </>}>
      <Slope f={f} cow={0.2} cowX={980} glint={1 - rew} />
      <SVG>
        <HeldTravel f={f} x={0} y={880} w={1080} h={480} mode="shadow">
          <g>
        <Pad x={260} y={1176} w={480} />
        {/* the berm behind Holden, envelopes sitting on it; in the rewound past the book is back under them */}
        <path d="M430 1010 Q540 950 660 1000 L670 1050 Q540 1040 430 1060 Z" fill={C.drift} stroke={INK} strokeWidth={4} />
        {rew > 0.5 && <g transform="translate(560 1010)"><Rulebook f={f} x={0} y={0} color={C.navy} deep={C.navyD} title="11 AAC 02" w={180} h={110} /></g>}
        <WalkEnvelope f={f} x={500} y={rew > 0.5 ? 898 : 1010} sit={1} s={0.45} />
        <WalkEnvelope f={f} x={610} y={rew > 0.5 ? 900 : 1012} sit={1} s={0.45} seed={2} />
        <HoldPhone f={f} x={250} y={1170} s={0.78} light={1 - rew} glow={1 - rew} cues={[t17, t19]} toward={1} mood="calm" look={0.8} seed={7} />
        {rew < 0.5 && <BookOnLamp f={f} x={lampX - 70} y={lampY + 64} s={0.48} rot={-30} />}
        {/* the desk in the lower-centre foreground, its nameplate wide */}
        <HeldTravel f={f} x={500} y={1080} w={360} h={250} mode="sweep">
          <Desk f={f} x={680} y={1320} s={0.95} flip={0} card={false} nod={0.3 + 0.7 * Math.sin(clamp01((f - t19) / 16) * Math.PI)} />
        </HeldTravel>
        {/* the moving box on the far side, no arrow from it */}
        <g transform={`translate(${boxX} 1090) scale(0.85) rotate(${2 * settle(f, t17 + 14, 1, 6)})`}>
          <ContactShadow cx={0} cy={4} rx={130} ry={14} opacity={0.4} />
          <rect x={-120} y={-180} width={240} height={180} fill="#8E8676" stroke={INK} strokeWidth={5} />
          <path d="M-120 -180 L-90 -220 L90 -220 L120 -180 Z" fill="#A39C8C" stroke={INK} strokeWidth={4} />
          <rect x={-112} y={-136} width={224} height={56} fill={C.parch} stroke={INK} strokeWidth={3} />
          <text x={0} y={-99} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>NEW GOVERNOR</text>
        </g>
          </g>
        </HeldTravel>
        {/* the commissioner's nameplate on a foreground pin, lower centre, spinning to SAME COMMISSIONER */}
        {(() => {
          const fl = ease(f, t19 - 4, 14);
          const w = 380 * Math.max(0.06, Math.abs(Math.cos(fl * Math.PI)));
          const txt = fl < 0.5 ? 'COMMISSIONER' : 'SAME COMMISSIONER';
          const jump = 130 * Math.sin(clamp01((f - t19 + 8) / 14) * Math.PI);
          return (
            <g transform={`translate(540 ${1250 - jump})`}>
              <ContactShadow cx={0} cy={50 + jump} rx={120} ry={10} opacity={0.4} />
              <rect x={-6} y={0} width={12} height={50 + jump} fill={C.pipe} stroke={INK} strokeWidth={3} />
              <rect x={-w / 2} y={-62} width={w} height={62} rx={4} fill={C.brass} stroke={INK} strokeWidth={5} />
              <rect x={-w / 2 + 6} y={-56} width={Math.max(0, w - 12)} height={10} fill="#C9B77E" opacity={0.6} />
              {w > 200 && <text x={0} y={-20} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>{txt}</text>}
            </g>
          );
        })()}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7: not a decision on the merits; the button
const RIBBON = ['"NOT', 'A', 'DECISION', 'ON', 'THE', 'MERITS"'];
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t20 = b(20), t21 = b(21);
  const lift = ease(f, t20, 12) * 0.3;
  const push = easeIO(f, t21 + 36, 30);
  const tick = f > t21;
  // the ribbon unrolls word by word with the spoken quote ('not' about 0.8 s into the line)
  const q0 = t20 + 24, step = 6;
  const shown = RIBBON.filter((_, i) => f >= q0 + i * step).length;
  const ribK = clamp01(shown / RIBBON.length);
  return (
    <Frame p={p} cam={(fr) => ({z: lerp(1.12, 1.0, easeIO(fr, 0, 24)) * lerp(1, 3.4, push), fx: lerp(540, LAMP_X, push), fy: lerp(990, LAMP_Y + 20, push)})} overlay={<>
      {shown > 0 && (
        <g transform={`translate(540 ${540 + settle(f, q0, 3, 5)})`} opacity={1 - push}>
          <rect x={-470} y={-50} width={940} height={84} rx={6} fill={C.parch} stroke={INK} strokeWidth={4} transform={`scale(${0.2 + 0.8 * ribK} 1)`} />
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={38} letterSpacing={1} fill={INK}>{RIBBON.slice(0, shown).join(' ')}</text>
          <rect x={-190} y={44} width={380} height={34} rx={4} fill={INK} opacity={ribK} />
          <text x={0} y={68} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={C.parch} opacity={ribK}>DNR LETTER · VIA ANCHORAGE PRESS</text>
        </g>
      )}
      <Plate x={700} y={1220} size={28} text="STAK · 30 DAYS TO RESPOND" p={ease(f, t20 + 30, 8) * (1 - push)} />
    </>}>
      <PadWorld f={f} light={1 + 0.35 * Math.exp(-Math.max(0, f - t21) / 6) * (f >= t21 ? 1 : 0)} lift={lift} cues={[t20, t21]} toward={1} mood="calm" needle={0.05 * Math.sin(f / 5)} scrollK={0.3} hop={48 * Math.sin(clamp01((f - t21 + 5) / 12) * Math.PI)}
        front={
          <g>
            <BookOnLamp f={f} x={LAMP_X - 150} y={LAMP_Y + 110} s={0.7} rot={-30} open={1} />
            <g transform={`translate(${HX - 250} ${HYB + 40 - 120 * Math.sin(clamp01((f - t21 + 6) / 14) * Math.PI)}) scale(1.6) rotate(${18 * settle(f, t21 + 8, 1, 5)})`}>
              <ContactShadow cx={0} cy={4} rx={48} ry={8} opacity={0.4} />
              <ellipse cx={0} cy={-40} rx={44} ry={42} fill={C.parch} stroke={INK} strokeWidth={4} />
              <ellipse cx={0} cy={-62} rx={30} ry={12} fill={C.parchD} stroke={INK} strokeWidth={3} />
              <g transform={`rotate(${tick ? (f - t21) * 6 : 0} 0 -40)`}><line x1={0} y1={-40} x2={0} y2={-70} stroke={INK} strokeWidth={4} strokeLinecap="round" /></g>
              <text x={0} y={-12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={INK}>STAK</text>
            </g>
          </g>
        } />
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

export const ep1216Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1216Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1216: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 5.34, 12.48, 19.5, 27.41, 33.5, 38.42, 42.88].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.indigo}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.parch} /></Sequence>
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
