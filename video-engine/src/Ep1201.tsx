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
import {HeldTravel} from './lib/heldidle';
import {Suit} from './lib/people';
import {Snowmachine} from './lib/vehicles';
import {Ptarmigan} from './lib/fauna';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {SnowCore, RatingCard, SC, DANGER} from './lib/snowcore';
import {IDS} from './Ep1201Ids';

// Goes Second, 2026-12-01. art_direction.json: true alpenglow over Turnagain Pass (the sun below the pass, peaks and top edges
// peach-rose, valleys in soft lilac shade, no raking shadows), a warm Girdwood office, a cool morning wall, a flat grey Act 3 test,
// a night core lab and dusk at the button. RULES OF COLOUR: the five danger hues only for ratings and odds, always on a parchment
// backer with an ink outline; accuracy columns are rime (CORE), grey paper (the copier) and lagoon (the humans) on one shared
// scale. Every scene where the tool is used carries the AS DESIGNED · PER THE PAPER chip. November 30th, 2023 is an anonymous
// archive slip with only the 52 column drawn, and nobody is drawn as right.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const INK = SC.ink;
const LAGOON = '#3A8A8F';
const GREYP = '#B8B4AC';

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

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'peach' | 'lagoon';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: SC.parchment, fg: INK, edge: INK},
  dark: {fill: INK, fg: SC.parchment, edge: SC.parchment},
  peach: {fill: '#FBD9C8', fg: INK, edge: INK},
  lagoon: {fill: LAGOON, fg: '#FFFFFF', edge: INK},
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
({text, x, y, size = 24, fill = SC.parchment, ink = INK, rot = 0, op = 1}) => {
  const w = monoW(text, size) + 24;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={op}>
      <rect x={-w / 2} y={-size * 0.8} width={w} height={size * 1.6} rx={5} fill={fill} stroke={INK} strokeWidth={3} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={ink}>{text}</text>
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
const PCHIP = 'AS DESIGNED · PER THE PAPER';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; paper?: boolean; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = SC.plum, paper = false, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={SC.parchment} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={SC.parchment}>{CHIP}</text>
          {paper && (
            <g>
              <rect x={1030 - monoW(PCHIP, 20) - 30} y={436} width={monoW(PCHIP, 20) + 30} height={38} rx={5} fill={SC.parchment} stroke={INK} strokeWidth={2.4} />
              <text x={1030 - monoW(PCHIP, 20) - 15} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={INK}>{PCHIP}</text>
            </g>
          )}
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={0.05} vignette={0.22} grain={0.05} warmth={0.02} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
/** true alpenglow sky: plum zenith, periwinkle, a peach-rose band at the ridgeline; drifting high cloud */
const AlpenSky: React.FC<{f: number; hy?: number; seed?: number; grey?: number; night?: number}> = ({f, hy = 900, seed = 1, grey = 0, night = 0}) => {
  const top = grey > 0 ? '#8C8A97' : night > 0 ? '#1E1830' : SC.plum;
  const mid = grey > 0 ? '#A9A7B3' : night > 0 ? '#3A3156' : SC.peri;
  const low = grey > 0 ? '#C4C2CC' : night > 0 ? '#5C4E7A' : SC.peach;
  return (
    <g>
      <defs>
        <linearGradient id={`as${seed}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={top} /><stop offset="0.55" stopColor={mid} /><stop offset="1" stopColor={low} />
        </linearGradient>
      </defs>
      <rect data-band="ok" x={-120} y={-120} width={1320} height={hy + 120} fill={`url(#as${seed})`} />
      {[0, 1, 2, 3].map((i) => {
        const x = ((h01(seed, i) * 1300 + f * (0.2 + 0.07 * i)) % 1600) - 260;
        const y = 180 + 150 * i + 50 * h01(seed + 2, i);
        return <g key={i} opacity={grey > 0 ? 0.5 : 0.7}><ellipse cx={x} cy={y} rx={230} ry={20} fill={grey > 0 ? '#9F9DAA' : '#7E7DB2'} /><ellipse cx={x + 24} cy={y + 9} rx={190} ry={7} fill={grey > 0 ? '#D0CED6' : SC.peach} opacity={0.6} /></g>;
      })}
      {night > 0 && Array.from({length: 40}).map((_, k) => <circle key={k} cx={h01(k, 3) * 1080} cy={h01(k, 7) * hy * 0.8} r={1.6 + h01(k, 9) * 1.6} fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(f / 20 + k))} />)}
    </g>
  );
};

/** the Chugach: jagged peaks, peach-rose only on the upper faces, lilac shade below, spindrift off the ridges, conifer stands at the foot */
const Peaks: React.FC<{f: number; y: number; seed?: number; s?: number; lit?: number; dim?: number}> = ({f, y, seed = 1, s = 1, lit = 1, dim = 0}) => {
  const n = 7;
  const pts: [number, number][] = [[-80, y]];
  for (let i = 0; i <= n; i++) {
    const x = -80 + (1240 / n) * i;
    pts.push([x - 60, y - (190 + 230 * h01(seed, i)) * s]);
    pts.push([x + 30, y - (90 + 120 * h01(seed + 1, i)) * s]);
  }
  pts.push([1180, y]);
  const d = 'M ' + pts.map((p) => `${p[0]} ${p[1]}`).join(' L ') + ' Z';
  const shade = dim > 0 ? '#9C99A8' : SC.lilacD;
  return (
    <g>
      <path d={d} fill={shade} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {pts.slice(1, -1).filter((_, i) => i % 2 === 0).map(([px, py], i) => (
        <g key={i}>
          <path d={`M ${px} ${py} L ${px - 70 * s} ${py + 110 * s} L ${px - 10} ${py + 80 * s} L ${px + 30 * s} ${py + 120 * s} Z`} fill={dim > 0 ? '#C9C7D2' : SC.peach} opacity={0.9 * lit} />
          <path d={`M ${px} ${py} L ${px + 60 * s} ${py + 90 * s}`} stroke={SC.powder} strokeWidth={4} opacity={0.8} />
          {/* spindrift off the ridge */}
          <ellipse cx={px + 30 + ((f * 2.2 + i * 40) % 160)} cy={py - 8} rx={36} ry={7} fill="#fff" opacity={0.35 * (1 - ((f * 2.2 + i * 40) % 160) / 160)} />
        </g>
      ))}
      <rect data-band="ok" x={-100} y={y - 4} width={1280} height={22} fill={SC.lilac} />
      {Array.from({length: 22}).map((_, i) => {
        const tx = -60 + i * 56 + 20 * h01(seed + 4, i), th = 60 + 50 * h01(seed + 5, i);
        return <path key={i} d={`M ${tx} ${y + 14} L ${tx + 16} ${y + 14 - th} L ${tx + 32} ${y + 14} Z`} fill={SC.conifer} stroke={INK} strokeWidth={3} />;
      })}
    </g>
  );
};

/** the snow-pit wall: layered strata seen straight on, ink hairlines, a few crystals */
const PitWall: React.FC<{f: number; x?: number; y: number; w?: number; h: number; seed?: number}> = ({f, x = -60, y, w = 1200, h, seed = 3}) => {
  const bands = 14;
  return (
    <g>
      <rect data-band="ok" x={x} y={y} width={w} height={h} fill={SC.powder} stroke={INK} strokeWidth={5} />
      {Array.from({length: bands}).map((_, i) => {
        const yy = y + (h / bands) * i;
        const wob = (k: number) => 6 * Math.sin(k * 0.013 + i * 1.7 + seed);
        return (
          <g key={i}>
            <rect data-band="ok" x={x} y={yy} width={w} height={h / bands} fill={[SC.powder, SC.frost, SC.lilac][i % 3]} opacity={0.7} />
            <path d={`M ${x} ${yy + wob(0)} ` + Array.from({length: 12}).map((_, k) => `L ${x + (w / 11) * k} ${yy + wob(k * 100)}`).join(' ')} stroke={INK} strokeWidth={1.8} fill="none" opacity={0.6} />
          </g>
        );
      })}
      {Array.from({length: 18}).map((_, k) => (
        <circle key={k} cx={x + h01(k, seed) * w} cy={y + h01(k, seed + 1) * h} r={2.4} fill="#fff" opacity={0.5 + 0.5 * Math.sin(f / 6 + k)} />
      ))}
    </g>
  );
};

/** a gloved hand on a sleeve, pointing in from a frame edge; (x, y) is the fingertip, angle the sleeve direction */
const Glove: React.FC<{f: number; x: number; y: number; angle?: number; s?: number; pinch?: boolean; children?: React.ReactNode}> = ({f, x, y, angle = 0, s = 1, pinch = false, children}) => {
  const tremor = 1.5 * Math.sin(f / 5.3);
  return (
    <g transform={`translate(${x} ${y + tremor}) rotate(${angle}) scale(${s})`}>
      <path d="M 30 44 L 420 62 L 420 80 L 30 60 Z" fill="#000" opacity={0.18} />
      <path d="M 40 -34 L 420 -44 L 420 50 L 40 34 Z" fill={LAGOON} stroke={INK} strokeWidth={6} />
      <path d="M 40 10 L 420 14 L 420 50 L 40 34 Z" fill="#2A6468" opacity={0.6} />
      <path d="M 60 -28 L 420 -38" stroke={SC.peach} strokeWidth={7} opacity={0.85} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${110 + k * 80} -38 q 14 30 0 76`} stroke="#25585C" strokeWidth={4} fill="none" />)}
      <rect x={28} y={-40} width={36} height={80} rx={10} fill="#E8E0D0" stroke={INK} strokeWidth={5} />
      <path d={pinch ? 'M 30 -26 Q -6 -30 -16 -8 Q -20 6 -2 10 Q -14 22 4 30 Q 20 38 30 28 Z' : 'M 30 -28 Q -10 -30 -30 -14 Q -44 -4 -28 6 Q -20 14 -4 10 Q -12 22 6 30 Q 22 36 30 28 Z'} fill="#6B4F3A" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 18 -18 Q 4 -16 -6 -10" stroke="#8C6C55" strokeWidth={4} fill="none" />
      {children}
    </g>
  );
};

/** a pencil whose TIP is the origin, pointing down-left at angle */
const Pencil: React.FC<{x: number; y: number; angle?: number; s?: number}> = ({x, y, angle = -35, s = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
    <path d="M 0 0 L 22 -9 L 22 9 Z" fill="#E9C9A0" stroke={INK} strokeWidth={3} />
    <path d="M 0 0 L 7 -3 L 7 3 Z" fill={SC.pencil} />
    <rect x={22} y={-9} width={150} height={18} fill="#F2C14E" stroke={INK} strokeWidth={3} />
    <rect x={172} y={-9} width={16} height={18} fill="#B9B4B0" stroke={INK} strokeWidth={3} />
    <rect x={188} y={-9} width={18} height={18} rx={5} fill="#E7948A" stroke={INK} strokeWidth={3} />
  </g>
);

/** a weather mast with spinning cups and a solar panel; (x, y) its foot */
const Mast: React.FC<{f: number; x: number; y: number; s?: number; glow?: number; label?: string}> = ({f, x, y, s = 1, glow = 0, label}) => {
  const a = f * 0.35;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={4} rx={40} ry={8} opacity={0.3} />
      {glow > 0 && <circle cx={0} cy={-230} r={90} fill="#FFE4C8" opacity={0.45 * glow} />}
      <rect x={-6} y={-260} width={12} height={260} fill="#8C8794" stroke={INK} strokeWidth={4} />
      <path d="M -60 -150 L 60 -150" stroke={INK} strokeWidth={6} />
      <rect x={14} y={-120} width={50} height={34} fill="#3D4A72" stroke={INK} strokeWidth={4} transform="rotate(-20 39 -103)" />
      <g transform="translate(0 -262)">
        {[0, 1, 2].map((k) => {
          const ang = a + (k * Math.PI * 2) / 3;
          const cx = 34 * Math.cos(ang), cy = 10 * Math.sin(ang);
          return <g key={k}><line x1={0} y1={0} x2={cx} y2={cy} stroke={INK} strokeWidth={4} /><circle cx={cx} cy={cy} r={9} fill={SC.powder} stroke={INK} strokeWidth={3} /></g>;
        })}
        <circle cx={0} cy={0} r={6} fill={INK} />
      </g>
      {label && <Lab text={label} x={0} y={30} size={20} />}
    </g>
  );
};

/** the timber office in the pass (exterior), a lit window */
const Office: React.FC<{f: number; x: number; y: number; s?: number}> = ({f, x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow cx={0} cy={4} rx={150} ry={14} opacity={0.3} />
    <rect x={-130} y={-140} width={260} height={140} fill="#7A5A44" stroke={INK} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={-130} y1={-120 + k * 26} x2={130} y2={-120 + k * 26} stroke="#5C4231" strokeWidth={3} />)}
    <path d="M -160 -136 L 0 -236 L 160 -136 Z" fill={SC.powder} stroke={INK} strokeWidth={5} />
    <path d="M -160 -136 L 0 -236" stroke="#fff" strokeWidth={6} />
    <rect x={-80} y={-100} width={70} height={56} fill="#FFD9A0" stroke={INK} strokeWidth={4} opacity={0.85 + 0.15 * Math.sin(f / 9)} />
    <rect x={30} y={-90} width={46} height={90} fill="#4A3426" stroke={INK} strokeWidth={4} />
    <rect x={56} y={-176} width={22} height={50} fill="#5C4231" stroke={INK} strokeWidth={4} />
    <ellipse cx={67 + 10 * Math.sin(f / 13)} cy={-196 - (f % 40)} rx={12} ry={8} fill="#E6E2EC" opacity={0.6 * (1 - (f % 40) / 40)} />
  </g>
);

/** a faced photocopier with a sheet in its tray */
const Copier: React.FC<{f: number; x: number; y: number; s?: number; jam?: number; emotion?: 'smug' | 'strain'}> = ({f, x, y, s = 1, jam = 0, emotion = 'smug'}) => {
  const shiver = jam > 0 && jam < 1 ? 4 * Math.sin(f * 2.3) * (1 - jam) : 0;
  return (
    <g transform={`translate(${x + shiver} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={4} rx={130} ry={14} opacity={0.32} />
      <rect x={-120} y={-180} width={240} height={180} rx={12} fill="#D8D4CC" stroke={INK} strokeWidth={6} />
      <rect x={-120} y={-180} width={240} height={30} rx={8} fill={GREYP} stroke={INK} strokeWidth={5} />
      <rect x={-100} y={-206 - 10 * Math.max(0, Math.sin(f / 6))} width={200} height={26} rx={6} fill="#C4BFB6" stroke={INK} strokeWidth={5} />
      <ellipse cx={-44} cy={-112} rx={16} ry={18} fill="#fff" stroke={INK} strokeWidth={4} />
      <ellipse cx={44} cy={-112} rx={16} ry={18} fill="#fff" stroke={INK} strokeWidth={4} />
      <circle cx={-40} cy={-108} r={7} fill={INK} /><circle cx={48} cy={-108} r={7} fill={INK} />
      <path d={emotion === 'smug' ? 'M -60 -134 L -26 -128 M 60 -134 L 26 -128' : 'M -60 -128 L -26 -136 M 60 -128 L 26 -136'} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d={emotion === 'smug' ? 'M -24 -70 Q 10 -56 30 -74' : 'M -24 -64 Q 0 -78 24 -64'} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
      <rect x={120} y={-90} width={70} height={14} fill="#B0AAA0" stroke={INK} strokeWidth={4} />
      <g transform={`translate(${130 + 120 * jam} ${-96 + 70 * jam * jam}) rotate(${30 * jam})`}>
        <rect x={0} y={-50} width={70} height={50} fill="#fff" stroke={INK} strokeWidth={3} />
        {[0, 1, 2].map((k) => <line key={k} x1={10} y1={-38 + k * 12} x2={60} y2={-38 + k * 12} stroke="#9A95A0" strokeWidth={3} />)}
      </g>
      <Lab text="SAME AS YESTERDAY" x={0} y={-10} size={16} fill="#F1EEE6" />
    </g>
  );
};

/** the shared accuracy chart: columns on one scale from 0 to 100 inside a parchment panel */
type Col = {v: number; color: string; label?: string; k?: number};
const Chart: React.FC<{f: number; x: number; y: number; w: number; h: number; cols: Col[]; ticks?: number[]; groups?: string[]}> = ({f, x, y, w, h, cols, ticks = [0, 50, 100], groups}) => {
  const bw = Math.min(70, (w - 80) / cols.length - 12);
  const base = y + h - 46, top = y + 30;
  const sc = (v: number) => (base - top) * (v / 100);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill={SC.parchment} stroke={INK} strokeWidth={5} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x + 60} y1={base - sc(t)} x2={x + w - 16} y2={base - sc(t)} stroke="#D9CDB4" strokeWidth={2} />
          <text x={x + 50} y={base - sc(t) + 8} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{t}</text>
        </g>
      ))}
      <line x1={x + 60} y1={base} x2={x + w - 16} y2={base} stroke={INK} strokeWidth={4} />
      {cols.map((c, i) => {
        const k = clamp01(c.k ?? 1);
        const cx = x + 80 + i * ((w - 100) / cols.length);
        const hh = sc(c.v) * k;
        return (
          <g key={i}>
            <rect x={cx} y={base - hh} width={bw} height={hh} rx={8} fill={c.color} stroke={INK} strokeWidth={3.5} />
            <rect x={cx + bw - 14} y={base - hh + 4} width={10} height={Math.max(0, hh - 8)} rx={4} fill="#000" opacity={0.12} />
            {k > 0.95 && <text x={cx + bw / 2} y={base - hh - 10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>{c.v}</text>}
            {c.label && <text x={cx + bw / 2} y={base + 30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>{c.label}</text>}
          </g>
        );
      })}
      {groups && groups.map((g, i) => <text key={i} x={x + 80 + (i + 0.5) * ((w - 100) / groups.length)} y={y + h + 34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>{g}</text>)}
      <circle cx={x + w - 30} cy={y + 24} r={6} fill={SC.cons} opacity={0.5 + 0.5 * Math.sin(f / 8)} />
    </g>
  );
};

/** the paper's page, a blueprint register: parchment, a faint grid, ruled header */
const PaperPage: React.FC<{f: number; title?: string; dusk?: number}> = ({f, title = 'FIG. · DECISION SUPPORT, AS DESIGNED', dusk = 0}) => (
  <g>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={dusk > 0 ? '#3B2F4C' : '#C9BFA6'} />
    <g transform={`rotate(${-1.2 + 0.2 * Math.sin(f / 60)} 540 960)`}>
      <rect data-band="ok" x={40} y={300} width={1000} height={1500} fill={SC.parchment} stroke={INK} strokeWidth={6} />
      {Array.from({length: 26}).map((_, k) => <line key={k} x1={40} y1={340 + k * 56} x2={1040} y2={340 + k * 56} stroke="#E6DCC4" strokeWidth={2} />)}
      {Array.from({length: 18}).map((_, k) => <line key={`v${k}`} x1={70 + k * 56} y1={300} x2={70 + k * 56} y2={1800} stroke="#EEE5D0" strokeWidth={1.5} />)}
      <line x1={80} y1={1700} x2={1000} y2={1700} stroke="#8C7F66" strokeWidth={3} />
      <text x={80} y={1736} fontFamily={MONO} fontWeight={800} fontSize={22} fill="#8C7F66">{title}</text>
    </g>
  </g>
);

// ------------------------------------------------------------------ scenes
const PIT_TP: [number, number] = [-149.18, 60.78]; // Turnagain Pass

/** S1, 0 s: top-down on a snow-pit shelf, a glove slaps PREDICTS AVALANCHES? on a clipboard, strikes it through, pins the undated card face-down */
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slap = ease(f, -4, 8);
  const strike = easeIO(f, b(51) - 6, 10);
  const flip = easeIO(f, b(3) - 6, 14);
  const away = easeIO(f, b(51) + 8, 16);
  const penX = lerp(lerp(860, 720, ease(f, 0, 30)), 360, strike) + 600 * away;
  const penY = lerp(960, 975, strike) + 140 * away + (f < b(51) - 6 ? -40 * Math.sin(f / 3) : 0);
  const jump = Math.exp(-Math.max(0, f - b(51) - 4) / 6) * (f > b(51) - 4 ? 10 : 0);
  const crust = clamp01((f - b(2)) / 26);
  return (
    <Frame p={p} z0={1.02} z1={1.1} bg={SC.lilac}
      overlay={<>
        <Plate text="TURNAGAIN PASS" x={540} y={580} p={win(f, b(2), b(3) + 30)} />
        <Plate text="NOT QUITE" x={540} y={660} p={win(f, b(51), 1e9)} tone="peach" size={40} />
        <Plate text="THE FORECASTER'S CALL · FACE-DOWN" x={540} y={740} p={win(f, b(3) + 4, 1e9)} />
      </>}>
      <SVG>
        <PitWall f={f} y={-40} h={700} seed={2} />
        <g opacity={1 - crust}><path d={`M 640 ${560 + 400 * crust * crust} l 60 -10 l 20 30 l -70 14 Z`} fill={SC.powder} stroke={INK} strokeWidth={3} /></g>
        <rect data-band="ok" x={-60} y={640} width={1200} height={1340} fill={SC.powder} />
        {Array.from({length: 30}).map((_, k) => <ellipse key={k} cx={h01(k, 4) * 1080} cy={700 + h01(k, 5) * 1200} rx={30 + 40 * h01(k, 6)} ry={6} fill={SC.lilac} opacity={0.5} />)}
        <ellipse cx={((f * 4) % 1400) - 200} cy={780} rx={120} ry={10} fill="#fff" opacity={0.5} />
        <g transform={`translate(0 ${-jump}) translate(540 1040) scale(${1.22 + 0.04 * Math.sin(Math.PI * clamp01(f / 10))}) translate(-540 -1040)`}>
          <HeldTravel f={f} x={300} y={760} w={480} h={560} mode="shadow" seed={3}>
            <g>
              <ContactShadow cx={540} cy={1330} rx={250} ry={22} opacity={0.35} />
              <rect x={300} y={760} width={480} height={560} rx={16} fill="#9C7A5A" stroke={INK} strokeWidth={6} />
              <rect x={330} y={800} width={420} height={490} fill="#F7F3EA" stroke={INK} strokeWidth={4} />
              {/* the sticky label */}
              <g transform={`translate(540 ${lerp(700, 880, slap)}) rotate(${-4 + 4 * slap})`}>
                <rect x={-210} y={-36} width={420} height={72} fill="#FFE9A0" stroke={INK} strokeWidth={4} />
                <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>PREDICTS AVALANCHES?</text>
                <line x1={-176} y1={0} x2={-176 + 352 * strike} y2={-6 * strike} stroke={INK} strokeWidth={8} strokeLinecap="round" />
              </g>
              {/* the undated card flips face-down under the clip */}
              <RatingCard f={f} x={540} y={lerp(1300, 1110, flip)} s={1.15} rot={2 + 14 * (1 - flip)} down={1} pencil={1} circled={1} lit={5} />
              <rect x={470} y={742 + 8 * Math.sin(Math.PI * clamp01((f - b(3)) / 8))} width={140} height={46} rx={8} fill="#B9B4B0" stroke={INK} strokeWidth={5} />
            </g>
          </HeldTravel>
        </g>
        <Glove f={f} x={penX} y={penY} angle={-18} s={1.05} pinch>
          <Pencil x={-14} y={8} angle={-120} s={0.9} />
        </Glove>
        {/* near plane: a probe pole and snow lumps under the caption */}
        <g data-band="ok"><rect x={120} y={1380} width={26} height={600} fill="#C9C4CF" stroke={INK} strokeWidth={4} />
          {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={200 + k * 240} cy={1560 + 40 * h01(k, 2)} rx={150} ry={50} fill={SC.frost} stroke={INK} strokeWidth={4} />)}</g>
      </SVG>
    </Frame>
  );
};

/** S2, 8.3 s: along the Seward Highway through the pass to the office; a snowmachine; the trailhead board flips to its dated slot */
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const sm = lin(f, b(5) - 10, 60);
  const flip = easeIO(f, b(6) - 4, 14);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.04, fx: lerp(420, 640, easeIO(ff, 0, p.dur)), fy: 960})}
      overlay={<>
        <Plate text="CHUGACH AVALANCHE CENTER · GIRDWOOD" x={540} y={560} p={win(f, 4, 1e9)} />
        <Plate text="TURNAGAIN MOTORIZED AREA · OPENING TO SNOWMACHINES" x={540} y={640} size={26} p={win(f, b(5), 1e9)} />
        <Plate text="DAILY FORECASTS SET TO START NOVEMBER 28TH" x={540} y={720} size={32} p={win(f, b(6) + 4, 1e9)} tone="peach" />
      </>}>
      <SVG>
        <AlpenSky f={f} hy={960} seed={2} />
        <Peaks f={f} y={960} seed={3} s={1.15} />
        <rect data-band="ok" x={-100} y={960} width={1300} height={1100} fill={SC.powder} />
        {/* the motorized slope */}
        <path d="M -100 1040 Q 300 980 700 1060 L 700 1100 L -100 1100 Z" fill={SC.frost} stroke={INK} strokeWidth={3} />
        <path d={`M ${-60 + 700 * sm - 260} 1060 Q ${-60 + 700 * sm - 120} 1036 ${-60 + 700 * sm} 1046`} stroke="#fff" strokeWidth={14} fill="none" opacity={0.8} />
        <Snowmachine x={-60 + 760 * sm} y={1050} scale={0.7} f={f} speed={0.9} body={LAGOON} />
        {/* the highway */}
        <path data-band="ok" d="M -120 1320 C 200 1220 420 1180 640 1150 S 1000 1120 1200 1110" stroke="#5B5566" strokeWidth={70} fill="none" />
        <path d="M -120 1320 C 200 1220 420 1180 640 1150 S 1000 1120 1200 1110" stroke="#F3E6A0" strokeWidth={4} strokeDasharray="30 26" fill="none" strokeDashoffset={-f * 3} />
        <circle cx={-40 + ((f * 5) % 1300)} cy={1300 - ((f * 5) % 1300) * 0.14} r={8} fill="#FFE6A8" />
        <HeldTravel f={f} x={690} y={900} w={270} h={220} mode="shadow" seed={21}><Office f={f} x={820} y={1110} s={0.8} /></HeldTravel>
        {/* the trailhead board */}
        <HeldTravel f={f} x={200} y={990} w={260} h={270} mode="shadow" seed={22}>
        <g transform="translate(330 1250)">
          <ContactShadow cx={0} cy={6} rx={110} ry={12} opacity={0.35} />
          <rect x={-8} y={-210} width={16} height={210} fill="#5C4231" stroke={INK} strokeWidth={4} />
          <rect x={-120} y={-250} width={240} height={150} rx={8} fill="#7A5A44" stroke={INK} strokeWidth={5} />
          <rect x={-100} y={-232} width={200} height={110} fill={SC.parchment} stroke={INK} strokeWidth={4} />
          <rect x={-60} y={-192} width={120} height={46} rx={6} fill="#F2EBDA" stroke={INK} strokeWidth={3} strokeDasharray="8 6" />
          <g transform={`translate(0 -232) scale(1 ${Math.cos(Math.PI * flip)})`}>
            <rect x={-100} y={0} width={200} height={110} fill="#8B6A50" stroke={INK} strokeWidth={4} />
            {flip < 0.5 && <text x={0} y={64} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={SC.parchment}>FORECAST</text>}
          </g>
        </g>
        </HeldTravel>
        {/* near plane: snowbank, guardrail and wands */}
        <g data-band="ok">
          <path d="M -100 1500 Q 300 1430 700 1490 T 1200 1470 L 1200 2000 L -100 2000 Z" fill={SC.frost} stroke={INK} strokeWidth={5} />
          {[0, 1, 2, 3, 4, 5].map((k) => <g key={k}><rect x={60 + k * 180} y={1440} width={12} height={110} fill="#E2563E" stroke={INK} strokeWidth={3} /><rect x={60 + k * 180} y={1440} width={12} height={24} fill="#fff" /></g>)}
        </g>
      </SVG>
    </Frame>
  );
};

/** office interior shared by S3 and S4: wall, window onto the peaks, shelves of binders */
const OfficeRoom: React.FC<{f: number; light?: 'warm' | 'morning'; seed?: number}> = ({f, light = 'warm', seed = 1}) => (
  <g>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={light === 'warm' ? '#8C6A58' : '#9AA2B2'} />
    {Array.from({length: 16}).map((_, k) => <line key={k} x1={-80} y1={k * 120} x2={1160} y2={k * 120} stroke={light === 'warm' ? '#7A5A48' : '#8A92A2'} strokeWidth={4} />)}
    <g transform="translate(560 180)">
      <rect x={0} y={0} width={440} height={520} rx={8} fill={SC.peri} stroke={INK} strokeWidth={8} />
      <svg x={0} y={0} width={440} height={520} viewBox="0 0 1080 1280" overflow="hidden">
        <AlpenSky f={f} hy={900} seed={seed + 4} />
        <Peaks f={f} y={900} seed={seed + 5} s={1.3} />
        <rect data-band="ok" x={0} y={900} width={1080} height={400} fill={SC.powder} />
      </svg>
      <line x1={220} y1={0} x2={220} y2={520} stroke={INK} strokeWidth={8} />
      <line x1={0} y1={260} x2={440} y2={260} stroke={INK} strokeWidth={8} />
    </g>
    <g transform="translate(40 300)">
      {[0, 1].map((r) => (
        <g key={r}>
          <rect x={0} y={r * 200} width={440} height={16} fill="#5C4231" stroke={INK} strokeWidth={4} />
          {Array.from({length: 9}).map((_, k) => <rect key={k} x={10 + k * 47} y={r * 200 - 130 + 10 * h01(k, r)} width={40} height={130 - 10 * h01(k, r)} rx={3} fill={['#4E6E8E', '#8E5A4E', '#6E7A4E', '#9A8A5E'][(k + r) % 4]} stroke={INK} strokeWidth={3} />)}
        </g>
      ))}
    </g>
  </g>
);

/** the office desk top edge and lamp, foreground */
const Desk: React.FC<{f: number; y?: number; lampOn?: number}> = ({f, y = 1180, lampOn = 1}) => (
  <g>
    <rect data-band="ok" x={-80} y={y} width={1240} height={1000} fill="#6E4E3A" stroke={INK} strokeWidth={6} />
    <rect data-band="ok" x={-80} y={y} width={1240} height={30} fill="#8C6A50" />
    {lampOn > 0 && <ellipse cx={680} cy={y + 60} rx={420} ry={160} fill="#FFE2B0" opacity={0.22 * lampOn} />}
    {Array.from({length: 9}).map((_, k) => <path key={`g${k}`} d={`M -80 ${y + 80 + k * 70} q 300 ${-14 + 10 * h01(k, 3)} 620 0 t 620 0`} stroke="#5C3E2C" strokeWidth={3} fill="none" opacity={0.7} />)}
    {[0, 1, 2].map((k) => <g key={`d${k}`}><rect x={60 + k * 340} y={y + 300} width={300} height={170} rx={8} fill="#7A583F" stroke={INK} strokeWidth={5} /><rect x={170 + k * 340} y={y + 372} width={80} height={20} rx={8} fill="#C9A060" stroke={INK} strokeWidth={3} /></g>)}
    {[0, 1, 2, 3].map((k) => <rect key={`p${k}`} x={300 + k * 24} y={y + 36 - k * 4} width={180} height={12} rx={3} fill={['#F2C14E', '#E7948A', '#9AB6D0', SC.parchment][k]} stroke={INK} strokeWidth={2} transform={`rotate(${-6 + 4 * k} ${390 + k * 24} ${y + 40})`} />)}
    <g transform={`translate(600 ${y}) rotate(${2 * Math.sin(f / 20)})`}>
      <rect x={-50} y={-14} width={100} height={18} fill="#3A3442" stroke={INK} strokeWidth={4} />
      <path d="M 0 -14 L 30 -220 L 90 -250" stroke="#3A3442" strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d="M 60 -270 L 160 -230 L 130 -190 L 40 -220 Z" fill="#3E7A6E" stroke={INK} strokeWidth={5} />
      {lampOn > 0 && <ellipse cx={110} cy={-196} rx={30} ry={10} fill="#FFF1C8" opacity={lampOn} />}
    </g>
    <g data-band="ok" transform={`translate(900 ${y + 70})`}><rect x={-46} y={-60} width={92} height={90} rx={10} fill={SC.frost} stroke={INK} strokeWidth={5} /><path d="M 46 -40 q 34 10 0 40" stroke={INK} strokeWidth={6} fill="none" />
      <ellipse cx={0} cy={-60} rx={46} ry={10} fill="#5C3A28" stroke={INK} strokeWidth={4} /><ellipse cx={10 * Math.sin(f / 12)} cy={-90 - (f % 50)} rx={10} ry={6} fill="#fff" opacity={0.5 * (1 - (f % 50) / 50)} /></g>
  </g>
);

/** S3, 14.7 s: the Girdwood office, lamp chain clicks on, the wall poster's five blocks pop out */
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lamp = ease(f, b(7) + 4, 8);
  const pull = Math.sin(Math.PI * clamp01((f - b(7) + 4) / 10));
  return (
    <Frame p={p} z0={1.0} z1={1.06}
      overlay={<Plate text="5 DANGER LEVELS · LOW TO EXTREME" x={540} y={600} p={win(f, 3, 1e9)} />}>
      <SVG>
        <OfficeRoom f={f} seed={1} />
        {/* the danger poster on the wall with its ledge */}
        <HeldTravel f={f} x={100} y={760} w={420} h={400} mode="shadow" seed={23}>
        <g transform="translate(100 760)">
          <rect x={0} y={0} width={420} height={240} rx={8} fill={SC.parchment} stroke={INK} strokeWidth={6} />
          <text x={20} y={40} fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>AVALANCHE DANGER</text>
          {DANGER.map((c, i) => {
            const k = ease(f, b(8) + i * 6, 12);
            const bx = 20 + i * 78;
            return (
              <g key={i}>
                <rect x={bx} y={70} width={66} height={80} rx={6} fill="#F2EBDA" stroke={INK} strokeWidth={3} strokeDasharray="6 5" />
                <g transform={`translate(${bx} ${lerp(70, 300, k)}) rotate(${-10 * Math.sin(Math.PI * k)})`}>
                  <rect x={0} y={0} width={66} height={80} rx={6} fill={c} stroke={INK} strokeWidth={4} />
                  {i === 1 && <rect x={50} y={5} width={11} height={70} rx={4} fill="#C9A51F" />}
                  {i === 4 && <rect x={5} y={5} width={56} height={70} rx={4} fill="none" stroke="#fff" strokeWidth={3} />}
                  <text x={33} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={i >= 3 ? '#fff' : INK}>{i + 1}</text>
                </g>
              </g>
            );
          })}
          <rect x={0} y={380} width={420} height={20} fill="#5C4231" stroke={INK} strokeWidth={4} />
        </g>
        </HeldTravel>
        <Desk f={f} lampOn={lamp} />
        <Suit f={f} x={780} y={1300} s={1.55} seed={4} cues={[b(7), b(8), b(8) + 30]} coat={LAGOON} seated reachL={pull} reach={0.6 * Math.sin(Math.PI * clamp01((f - b(8)) / 40))} facing={-1} rimColor={SC.peach} />
        <path d={`M 690 930 L 690 ${960 + 30 * pull}`} stroke={INK} strokeWidth={3} />
      </SVG>
    </Frame>
  );
};

/** S4, 19.8 s: the paper lands, a past forecaster's pencil wobbles over a blank archive card, PROCEEDINGS stamp, the old pages stream out the window */
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const drop = ease(f, -2, 12);
  const open = easeIO(f, b(9) + 6, 16);
  const tab2 = ease(f, b(44), 10);
  const wob = f > b(10) ? 26 * Math.sin((f - b(10)) / 3.2) * Math.exp(-(f - b(10)) / 90) : 0;
  const penIn = ease(f, b(10) - 10, 12);
  const stampK = clamp01((f - b(11) + 8) / 8);
  const stamp = f < b(11) ? -80 * Math.sin(Math.PI * stampK * 0.5) : 0;
  const stream = lin(f, b(12) - 4, 90);
  return (
    <Frame p={p} z0={1.0} z1={1.08}
      overlay={<>
        <Plate text="SCHAUER AND SYKES · CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY" displayLines={['SCHAUER AND SYKES', 'CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY']} x={540} y={580} size={24} p={win(f, 4, b(10) + 4)} />
        <Plate text={'"A LARGE DEGREE OF SUBJECTIVE JUDGMENT" · PER THE AUTHORS'} displayLines={['"A LARGE DEGREE OF SUBJECTIVE JUDGMENT"', 'PER THE AUTHORS']} x={540} y={700} size={30} p={win(f, b(10), b(11) + 6)} tone="peach" />
        <Plate text="SNOW SCIENCE WORKSHOP PROCEEDINGS · WHISTLER · FALL 2026" displayLines={['SNOW SCIENCE WORKSHOP PROCEEDINGS', 'WHISTLER · FALL 2026']} x={540} y={820} size={30} p={win(f, b(11) + 2, b(12) + 4)} />
        <Plate text="A TOOL TO SUGGEST THE RATING" x={540} y={930} p={win(f, b(12) + 2, 1e9)} tone="dark" />
      </>}>
      <SVG>
        <OfficeRoom f={f} seed={1} />
        {/* the old pages stream out the window */}
        {Array.from({length: 18}).map((_, k) => {
          const t = clamp01(stream * 1.4 - k * 0.04);
          if (t <= 0 || t >= 1) return null;
          const x0 = 100 + 30 * (k % 6), y0 = 200 + 20 * (k % 4);
          const x1 = 820 + 80 * h01(k, 2), y1 = 360 + 120 * h01(k, 3);
          return <rect key={k} x={lerp(x0, x1, t)} y={lerp(y0, y1, t) - 120 * Math.sin(Math.PI * t)} width={50} height={64} fill={SC.parchment} stroke={INK} strokeWidth={3} transform={`rotate(${360 * t + k * 20} ${lerp(x0, x1, t) + 25} ${lerp(y0, y1, t) + 32})`} />;
        })}
        <Desk f={f} y={1000} lampOn={1} />
        {/* the paper */}
        <g transform={`translate(560 ${lerp(700, 1110, drop)})`}>
          <ContactShadow cx={0} cy={100} rx={240} ry={20} opacity={0.35} />
          <rect x={-220} y={-110} width={440} height={300} rx={6} fill="#EFE7D6" stroke={INK} strokeWidth={5} />
          <g transform={`translate(-220 -110) scale(${1 - 0.92 * open} 1)`}>
            <rect x={0} y={0} width={440} height={300} rx={6} fill="#3E5C8A" stroke={INK} strokeWidth={5} />
            <text x={30} y={70} fontFamily={MONO} fontWeight={800} fontSize={26} fill={SC.parchment}>MACHINE LEARNING</text>
            <text x={30} y={104} fontFamily={MONO} fontWeight={800} fontSize={26} fill={SC.parchment}>FOR PUBLIC AVALANCHE</text>
            <text x={30} y={138} fontFamily={MONO} fontWeight={800} fontSize={26} fill={SC.parchment}>FORECASTING</text>
          </g>
          <rect x={-200} y={-150} width={80} height={44} rx={5} fill={SC.parchment} stroke={INK} strokeWidth={4} />
          <rect x={-100} y={-150 + 40 * (1 - tab2)} width={80} height={44 * tab2} rx={5} fill="#C8102E" stroke={INK} strokeWidth={4} />
          {stampK > 0 && (
            <g transform={`translate(120 ${60 + stamp}) rotate(-10)`} opacity={f < b(11) ? 0.9 : 1}>
              <rect x={-120} y={-30} width={240} height={60} rx={8} fill="none" stroke={INK} strokeWidth={6} />
              <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>PROCEEDINGS</text>
            </g>
          )}
        </g>
        {/* the blank archive card and a past forecaster's pencil wobbling over it */}
        <HeldTravel f={f} x={170} y={1180} w={300} h={210} mode="shadow" seed={7}>
          <RatingCard f={f} x={320} y={1290} s={0.95} rot={-6} lit={5} />
        </HeldTravel>
        <g opacity={penIn}><Pencil x={330 + wob} y={1250 - 40 * (1 - penIn)} angle={-60} s={1.1} /></g>
      </SVG>
    </Frame>
  );
};

/** S5, 31.12 s: in a snow pit on the pass the pages pack into CORE, three station cables run down from three masts, Sunburst rimes over */
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pack = easeIO(f, -6, 40);
  const cab = (k: number) => easeIO(f, b(14) + k * 9, 16);
  const rime = ease(f, b(15), 20);
  const masts: [number, number, number, string][] = [[110, 560, 0.95, 'SUNBURST'], [930, 760, 0.75, ''], [1010, 840, 0.6, '']];
  return (
    <Frame p={p} z0={1.0} z1={1.06}
      overlay={<>
        <Plate text="FORECASTS · DECEMBER 2009 TO APRIL 2025" x={540} y={560} size={32} p={win(f, 6, 1e9)} />
        <Plate text="3 WEATHER STATIONS ON THE PASS" x={540} y={640} p={win(f, b(14) + 2, 1e9)} />
        <Plate text="SUNBURST · 3,800 FT" x={540} y={720} p={win(f, b(15), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <AlpenSky f={f} hy={900} seed={5} />
        {/* the ridge rising left to right, three masts at three heights */}
        <path d="M -100 560 L 110 550 L 520 680 L 930 770 L 1180 850 L 1180 900 L -100 900 Z" fill={SC.lilacD} stroke={INK} strokeWidth={5} />
        <path d="M -100 560 L 110 550 L 260 600 L 60 600 Z" fill={SC.peach} opacity={0.85} />
        {masts.map(([x, y, sc, lab], k) => (
          <g key={k}>
            <Mast f={f + k * 13} x={x} y={y} s={sc} glow={k === 0 ? ease(f, b(15), 12) : 0} />
            {k === 0 && rime > 0 && [0, 1, 2, 3].map((r) => <path key={r} d={`M ${x - 30 + r * 20} ${y - 250 * sc} l 6 ${-14 * rime} l 6 ${14 * rime}`} stroke="#fff" strokeWidth={4} fill="none" />)}
          </g>
        ))}
        <rect data-band="ok" x={-100} y={880} width={1300} height={1200} fill={SC.powder} />
        {/* the cables run down from the masts into the pit */}
        {masts.map(([x, y], k) => {
          const t = cab(k);
          const x2 = lerp(x, 470 + k * 70, t), y2 = lerp(y, 1240, t);
          return (
            <g key={k}>
              <path d={`M ${x} ${y - 20} Q ${(x + x2) / 2 + 60} ${(y + y2) / 2 - 40} ${x2} ${y2}`} stroke={INK} strokeWidth={9} fill="none" />
              <path d={`M ${x} ${y - 20} Q ${(x + x2) / 2 + 60} ${(y + y2) / 2 - 40} ${x2} ${y2}`} stroke="#5E7A9A" strokeWidth={4} fill="none" />
              {t > 0.98 && f - (b(14) + k * 9 + 16) < 8 && <circle cx={x2} cy={y2} r={22} fill="#FFF1C2" opacity={0.8} />}
            </g>
          );
        })}
        {/* the pit, cut into the snow */}
        <path d="M 200 1000 L 880 1000 L 840 1330 L 240 1330 Z" fill={SC.lilac} stroke={INK} strokeWidth={6} />
        <HeldTravel f={f} x={240} y={1000} w={600} h={330} mode="shadow" seed={24}><PitWall f={f} x={240} y={1000} w={600} h={330} seed={7} /></HeldTravel>
        {/* falling pages pack into CORE */}
        {Array.from({length: 12}).map((_, k) => {
          const t = clamp01(pack * 1.6 - k * 0.05);
          if (t >= 1) return null;
          return <rect key={k} x={lerp(200 + k * 60, 520, t)} y={lerp(700, 1150, t)} width={40} height={52} fill={SC.parchment} stroke={INK} strokeWidth={3} transform={`rotate(${200 * t + k * 30} ${lerp(200 + k * 60, 520, t) + 20} ${lerp(700, 1150, t) + 26})`} />;
        })}
        <SnowCore f={f} x={540} y={1300} s={1.0} rise={0.25 + 0.75 * pack} emotion={f > b(14) ? 'eager' : 'proud'} cut={ease(f, 20, 20)} bottomLabel="DECEMBER 2009" topLabel="APRIL 2025" cues={[b(13), b(14), b(15)]} look={f > b(15) ? -0.8 : 0} />
        {/* near plane: a shovel and snow blocks under the caption */}
        <g data-band="ok">
          <path d="M -100 1420 Q 400 1380 1180 1440 L 1180 2000 L -100 2000 Z" fill={SC.frost} stroke={INK} strokeWidth={5} />
          <g transform="translate(1000 1320) rotate(-20)"><rect x={-8} y={-200} width={16} height={200} fill="#8C6A50" stroke={INK} strokeWidth={4} /><path d="M -40 0 L 40 0 L 30 80 L -30 80 Z" fill="#E2563E" stroke={INK} strokeWidth={4} /></g>
          {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={140 + k * 230} cy={1560 + 30 * h01(k, 3)} rx={130} ry={44} fill={SC.powder} stroke={INK} strokeWidth={4} />)}
          <g transform="translate(160 1700) rotate(-8)"><rect x={-120} y={-20} width={240} height={40} rx={8} fill="#3A3442" stroke={INK} strokeWidth={4} /><Lab text="PROBE · 300 CM" x={0} y={-50} size={16} /></g>
        </g>
      </SVG>
    </Frame>
  );
};

/** S6, 37.68 s: on the paper's blueprint page CORE waits, a glove traces the card back's PROBLEMS as a dashed copy into its slot, odds grow (shape illustrative) */
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const flat = 1 - easeIO(f, -8, 18);
  const trace = lin(f, b(17) - 4, 30);
  const slide = easeIO(f, b(17) + 26, 18);
  const odds = ease(f, b(18) - 4, 22);
  return (
    <Frame p={p} z0={1.0} z1={1.05} paper bg="#C9BFA6"
      overlay={<>
        <Plate text="BUILT FOR FORECASTER INPUT FIRST · MODEL RETURNS ODDS" displayLines={['BUILT FOR FORECASTER INPUT FIRST', 'MODEL RETURNS ODDS']} x={540} y={620} size={32} p={win(f, 4, 1e9)} />
        <Plate text="A SPREAD OF ODDS · NOT ONE ANSWER · SHAPE ILLUSTRATIVE" displayLines={['A SPREAD OF ODDS · NOT ONE ANSWER', 'SHAPE ILLUSTRATIVE']} x={540} y={760} size={30} p={win(f, b(18), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <PaperPage f={f} />
        {/* the page turns over the pit as CORE flattens into its own diagram */}
        {flat > 0.02 && <rect data-band="ok" x={40} y={300} width={1000 * flat} height={1500} fill={SC.lilac} opacity={flat} />}
        <g transform="translate(0 40)">
          <SnowCore f={f} x={720} y={1260} s={0.9} emotion={odds > 0.5 ? 'curious' : 'steady'} arms={f < b(18) ? 'folded' : 'down'} slot={f > b(17) + 26 && f < b(17) + 50 ? 1 : 0}
            odds={[0.18, 0.42, 0.62, 0.3, 0.06]} oddsP={odds} cues={[b(16), b(17), b(18)]} look={f < b(17) ? -0.7 : 0} />
        </g>
        {/* the real card, face-down, stays on the page; a glove traces its PROBLEMS lines as a dashed copy */}
        <HeldTravel f={f} x={130} y={1080} w={330} h={230} mode="shadow" seed={11}>
          <RatingCard f={f} x={290} y={1190} s={1.0} rot={-4} down={1} pencil={1} />
        </HeldTravel>
        <g transform={`translate(${lerp(300, 650, slide)} ${lerp(950, 1010 - 230 * 0.9, slide)}) scale(${1 - 0.4 * slide})`} opacity={trace > 0 ? 1 - 0.8 * Math.max(0, slide - 0.85) / 0.15 : 0}>
          <rect x={-140} y={-50} width={280} height={100} rx={8} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="12 9" />
          {[0, 1, 2].map((k) => <path key={k} d={`M -120 ${-24 + k * 24} l ${240 * clamp01(trace * 3 - k)} 0`} stroke={INK} strokeWidth={3} strokeDasharray="10 8" />)}
        </g>
        <Glove f={f} x={lerp(240, 410, trace) + 900 * easeIO(f, b(17) + 30, 7)} y={1160 - 14 * Math.sin(trace * 12)} angle={-20} s={0.9} pinch>
          <Pencil x={-14} y={8} angle={200} s={0.7} />
        </Glove>
        <rect data-band="ok" x={-80} y={1810} width={1240} height={200} fill="#6E4E3A" />
      </SVG>
    </Frame>
  );
};

/** S7, 45.28 s: a snow track of held-out season hurdles; CORE's band columns rise to 79, 73, 73; the copier jams and stops a little lower */
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const core = ease(f, b(20) - 6, 28);
  const cop = ease(f, b(21) - 4, 24);
  const jam = lin(f, 66, 24);
  const run = lerp(0, 120, easeIO(f, 0, p.dur));
  return (
    <Frame p={p} cam={(ff) => ({z: 1.03, fx: 540 + 40 * Math.sin(ff / 90), fy: 960})} paper
      overlay={<>
        <Plate text="SEASONS IT NEVER SAW · HELD OUT" x={540} y={540} p={win(f, 3, b(20) + 2)} />
        <Plate text="73 TO 79% WEIGHTED · BY ELEVATION BAND · HELD-OUT SEASONS" displayLines={['73 TO 79% WEIGHTED', 'BY ELEVATION BAND · HELD-OUT SEASONS']} x={540} y={625} size={26} p={win(f, b(20), 1e9)} />
        <Plate text="COPYING YESTERDAY · 63% TO 68%" x={540} y={715} p={win(f, b(21), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <AlpenSky f={f} hy={1000} seed={7} />
        <Peaks f={f} y={1000} seed={8} s={0.8} />
        <rect data-band="ok" x={-100} y={1000} width={1300} height={1100} fill={SC.powder} />
        {/* the chart, on one shared scale */}
        <g transform="translate(0 -10)">
          <HeldTravel f={f} x={120} y={770} w={840} h={360} mode="shadow" seed={30}>
          <Chart f={f} x={120} y={770} w={840} h={300} ticks={[0, 50, 100]} cols={[
            {v: 79, color: SC.frost, label: 'ALP', k: core}, {v: 73, color: SC.frost, label: 'TL', k: core}, {v: 73, color: SC.frost, label: 'BTL', k: core},
            {v: 63, color: GREYP, label: 'ALP', k: cop}, {v: 67, color: GREYP, label: 'TL', k: cop}, {v: 68, color: GREYP, label: 'BTL', k: cop},
          ]} groups={['CORE', 'COPYING YESTERDAY']} />
          </HeldTravel>
        </g>
        {/* the track with season-disc hurdles */}
        <path d="M -100 1300 L 1200 1270" stroke="#E6DEEF" strokeWidth={60} />
        {[0, 1, 2, 3].map((k) => {
          const hx = 260 + k * 230 - run;
          return (
            <g key={k} transform={`translate(${hx} 1290)`}>
              <rect x={-4} y={-60} width={8} height={60} fill={INK} />
              <ellipse cx={0} cy={-70} rx={34} ry={14} fill={SC.frost} stroke={INK} strokeWidth={4} />
              
            </g>
          );
        })}
        <SnowCore f={f} x={330 + run * 0.3} y={1300} s={0.55} emotion="eager" cues={[b(19), b(20)]} />
        <Copier f={f} x={760} y={1300} s={0.85} jam={jam} emotion={f > b(21) ? 'strain' : 'smug'} />
        <g data-band="ok"><path d="M -100 1460 Q 500 1400 1180 1470 L 1180 2000 L -100 2000 Z" fill={SC.frost} stroke={INK} strokeWidth={5} />
          {Array.from({length: 14}).map((_, k) => <line key={k} x1={-60 + k * 90} y1={1500} x2={-20 + k * 90} y2={1900} stroke={SC.lilac} strokeWidth={6} />)}
          <g transform="translate(860 1640)"><rect x={-6} y={-200} width={12} height={200} fill={INK} /><path d={`M 6 -200 Q 60 ${-190 + 8 * Math.sin(f / 5)} 110 -200 L 110 -150 Q 60 ${-140 + 8 * Math.sin(f / 5 + 1)} 6 -150 Z`} fill={SC.parchment} stroke={INK} strokeWidth={4} /><Lab text="FINISH" x={58} y={-112} size={16} /></g>
          {[0, 1, 2].map((k) => <ellipse key={k} cx={120 + k * 260} cy={1720 + 30 * h01(k, 9)} rx={150} ry={50} fill={SC.powder} stroke={INK} strokeWidth={4} />)}</g>
      </SVG>
    </Frame>
  );
};

/** S8, 56.52 s: the paper's example day on a corkboard: one orange 52 column, an anonymous slip face-down, WHO WAS RIGHT? left standing */
const S8: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slam = ease(f, -4, 10);
  const col = ease(f, b(23) - 4, 16);
  const slip = easeIO(f, b(24) - 6, 14);
  const flag = ease(f, b(25) - 2, 12);
  const tilt = f > b(26) - 4 ? 22 * Math.exp(-(f - b(26) + 4) / 16) * Math.sin((f - b(26) + 4) / 3) : 0;
  return (
    <Frame p={p} z0={1.02} z1={1.08}
      overlay={<>
        <Plate text="PAPER'S EXAMPLE · NOVEMBER 30TH, 2023 · ALPINE" x={540} y={560} size={30} p={win(f, 4, 1e9)} />
        <Plate text="ALPINE · CONSIDERABLE 52%" x={540} y={640} p={win(f, b(23), 1e9)} tone="peach" />
        <Plate text="HUMAN'S CALL WASN'T THE MODEL'S TOP PICK · ALPINE" x={540} y={720} size={28} p={win(f, b(24), 1e9)} />
        <Plate text="WHO WAS RIGHT?" x={540} y={800} size={40} p={win(f, b(25), 1e9)} tone="dark" />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#7E8496" />
        {/* archive boxes above */}
        {Array.from({length: 3}).map((_, r) => Array.from({length: 6}).map((_, k) => (
          <g key={`${r}${k}`}><rect x={30 + k * 175} y={60 + r * 120} width={160} height={100} fill="#C8B48C" stroke={INK} strokeWidth={4} /><rect x={90 + k * 175} y={95 + r * 120} width={40} height={20} fill={SC.parchment} stroke={INK} strokeWidth={2} /></g>
        )))}
        {/* the corkboard */}
        <rect x={60} y={860} width={960} height={450} rx={10} fill="#B98A5A" stroke={INK} strokeWidth={7} />
        {Array.from({length: 40}).map((_, k) => <circle key={k} cx={80 + h01(k, 2) * 920} cy={880 + h01(k, 3) * 460} r={3} fill="#9A6E44" />)}
        {/* the archive page with the 52 column and an undivided pale remainder */}
        <HeldTravel f={f} x={140} y={880} w={480} h={420} mode="shadow" seed={25}>
        <g transform={`translate(380 ${lerp(700, 1100, slam)})`}>
          <rect x={-240} y={-210} width={480} height={420} fill={SC.parchment} stroke={INK} strokeWidth={5} />
          <text x={-220} y={-170} fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>NOVEMBER 30TH, 2023 · ALPINE</text>
          <circle cx={0} cy={-200} r={12} fill="#E2563E" stroke={INK} strokeWidth={3} />
          <line x1={-200} y1={160} x2={200} y2={160} stroke={INK} strokeWidth={4} />
          <rect x={-150} y={160 - 280 * 0.52 * col} width={110} height={280 * 0.52 * col} rx={10} fill={SC.cons} stroke={INK} strokeWidth={3.5} />
          {col > 0.95 && <text x={-95} y={160 - 280 * 0.52 - 12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>52</text>}
          <rect x={10} y={160 - 280 * 0.48 * col} width={130} height={280 * 0.48 * col} rx={10} fill={SC.lilacD} opacity={0.35} stroke={INK} strokeWidth={3} />
          <Lab text="THE REST" x={75} y={190} size={16} />
          <Lab text="CONS." x={-95} y={190} size={16} />
        </g>
        </HeldTravel>
        {/* the anonymous archive slip flips face-down, no hand on it */}
        <g transform={`translate(800 1080) rotate(4) scale(${Math.max(0.05, Math.abs(Math.cos(Math.PI * slip)))} 1)`}>
          <rect x={-120} y={-80} width={240} height={160} rx={6} fill={slip > 0.5 ? '#E9DCC0' : SC.parchment} stroke={INK} strokeWidth={4} />
          {slip <= 0.5 && <text x={0} y={-40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>ARCHIVE SLIP</text>}
          <circle cx={0} cy={-80} r={10} fill="#4E6E8E" stroke={INK} strokeWidth={3} />
        </g>
        {/* the cup and the flag on its stake */}
        <g transform="translate(600 1300)">
          <ContactShadow cx={0} cy={6} rx={60} ry={10} opacity={0.35} />
          <path d="M -44 -80 L 44 -80 L 36 0 L -36 0 Z" fill="#6E7A8E" stroke={INK} strokeWidth={5} />
          <g transform={`rotate(${tilt} 0 -40)`}>
            <rect x={-4} y={-80 - 300 * Math.max(0.35, flag)} width={8} height={300 * Math.max(0.35, flag)} fill="#8C6A50" stroke={INK} strokeWidth={3} />
            <g transform={`translate(4 ${-80 - 300 * Math.max(0.35, flag)})`}>
              <path d={`M 0 0 Q ${170 * flag} ${16 * Math.sin(f / 4)} ${340 * flag} 0 L ${340 * flag} ${130 * flag} Q ${170 * flag} ${130 * flag + 16 * Math.sin(f / 4 + 1)} 0 ${130 * flag} Z`} fill={SC.parchment} stroke={INK} strokeWidth={5} />
              {flag > 0.9 && <><text x={170} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>WHO WAS</text><text x={170} y={98} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>RIGHT?</text></>}
            </g>
          </g>
        </g>
        <g data-band="ok"><rect x={-80} y={1420} width={1240} height={600} fill="#5E6474" />
          {Array.from({length: 8}).map((_, k) => <line key={k} x1={-80} y1={1480 + k * 60} x2={1160} y2={1480 + k * 60} stroke="#6E7484" strokeWidth={3} />)}
          <g transform="translate(560 1560)"><rect x={-380} y={-60} width={760} height={120} rx={10} fill="#8C8C9A" stroke={INK} strokeWidth={5} />
            {Array.from({length: 10}).map((_, k) => <rect key={k} x={-360 + k * 72} y={-110 + 6 * h01(k, 2)} width={60} height={80} fill="#C8B48C" stroke={INK} strokeWidth={3} />)}
            {[0, 1, 2].map((k) => <circle key={k} cx={-300 + k * 300} cy={80} r={26} fill="#3A3A44" stroke={INK} strokeWidth={4} />)}</g></g>
      </SVG>
    </Frame>
  );
};

/** S9, 71.28 s: morning wall board; RE-GRADED on the face-down card's back; the humans' per-band columns rise above CORE's */
const S9: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const st = clamp01((f - 20) / 4);
  const stG = Math.sin(Math.PI * clamp01((f - 8) / 16));
  const hum = ease(f, b(28) - 8, 26);
  const sweep = ((f * 6) % 1600) - 300;
  return (
    <Frame p={p} z0={1.0} z1={1.05}
      overlay={<>
        <Plate text="SINCE 2021 · YESTERDAY'S RATING, RE-GRADED" x={540} y={560} size={32} p={win(f, 3, 1e9)} />
        <Plate text="HUMANS VS THEIR RE-GRADE · 91 TO 93% PER BAND" x={540} y={640} size={30} p={win(f, b(28) - 4, 1e9)} tone="lagoon" />
      </>}>
      <SVG>
        <OfficeRoom f={f} light="morning" seed={2} />
        <rect x={60} y={720} width={960} height={590} rx={10} fill="#E4E7EC" stroke={INK} strokeWidth={7} />
        <polygon points={`${sweep},720 ${sweep + 220},720 ${sweep + 40},1340 ${sweep - 180},1340`} fill="#FFF6D8" opacity={0.25} />
        <Chart f={f} x={420} y={760} w={570} h={430} ticks={[0, 50, 100]} cols={[
          {v: 79, color: SC.frost, label: 'ALP'}, {v: 73, color: SC.frost, label: 'TL'}, {v: 73, color: SC.frost, label: 'BTL'},
          {v: 93, color: LAGOON, label: 'ALP', k: hum}, {v: 91, color: LAGOON, label: 'TL', k: hum}, {v: 92, color: LAGOON, label: 'BTL', k: hum},
        ]} groups={['CORE', 'HUMANS']} />
        <Lab text="DIFFERENT MEASURES · PER THE AUTHORS" x={705} y={1240} size={16} />
        <HeldTravel f={f} x={90} y={860} w={310} h={220} mode="shadow" seed={13}>
          <RatingCard f={f} x={245} y={970} s={0.92} rot={-3} down={1} pencil={1} stamp={st} />
        </HeldTravel>
        <SnowCore f={f} x={250} y={1300} s={0.42} emotion={hum > 0.5 ? 'curious' : 'steady'} look={hum > 0.5 ? 1 : 0} cues={[b(28)]} />
        <Glove f={f} x={lerp(-80, 250, ease(f, 2, 14)) - 500 * ease(f, 26, 6)} y={lerp(860, 960, stG) + 300 * ease(f, 26, 6)} angle={160} s={1.0}>
          <g transform="translate(-30 -30)"><rect x={-40} y={-80} width={60} height={70} rx={8} fill="#8C6A50" stroke={INK} strokeWidth={4} /><rect x={-50} y={-14} width={80} height={24} rx={4} fill={INK} /></g>
        </Glove>
        <g data-band="ok"><rect x={-80} y={1340} width={1240} height={700} fill="#7E7A88" />{Array.from({length: 6}).map((_, k) => <rect key={k} x={60 + k * 170} y={1520} width={140} height={300} rx={8} fill="#9A96A4" stroke={INK} strokeWidth={4} />)}<g transform="translate(860 1500)"><rect x={-90} y={-60} width={180} height={120} rx={20} fill="#C0603E" stroke={INK} strokeWidth={5} /><rect x={-60} y={-90} width={120} height={40} rx={10} fill="#8C3E28" stroke={INK} strokeWidth={4} /></g></g>
      </SVG>
    </Frame>
  );
};

/** a stack of winter discs, bottom index 0 (the 2009 to 2010 winter carries the black Extreme band) */
const DiscStack: React.FC<{f: number; x: number; y: number; n?: number; lifted?: number[]; liftK?: number; glowExt?: number; split?: number}> = ({f, x, y, n = 16, lifted = [], liftK = 0, glowExt = 0, split = 1}) => {
  const dh = 18;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const isL = lifted.includes(i);
        const gap = split * 5;
        const yy = y - i * (dh + gap);
        const off = isL ? liftK : 0;
        const tx = x + 420 * off, ty = yy - 120 * Math.sin(Math.PI * Math.min(1, off)) + (isL ? (1000 - yy) * 0 : 0);
        const ext = i === 0;
        const fill = [SC.powder, SC.frost, SC.lilac][i % 3];
        return (
          <g key={i} transform={`translate(${tx - x} ${ty - yy + (isL ? (y - 60 - yy) * off * 0 : 0)})`}>
            <ellipse cx={x} cy={yy} rx={150} ry={26} fill={fill} stroke={INK} strokeWidth={4} />
            <path d={`M ${x + 60} ${yy + 22} A 150 26 0 0 0 ${x + 150} ${yy}`} stroke="#9A8FB7" strokeWidth={6} fill="none" opacity={0.7} />
            <path d={`M ${x - 150} ${yy} L ${x - 150} ${yy - dh + 8} M ${x + 150} ${yy} L ${x + 150} ${yy - dh + 8}`} stroke={INK} strokeWidth={4} />
            <ellipse cx={x} cy={yy - dh + 8} rx={150} ry={26} fill={fill} stroke={INK} strokeWidth={4} />
            {ext && (
              <g>
                {glowExt > 0 && <ellipse cx={x} cy={yy - 6} rx={190} ry={50} fill="#FFE9C8" opacity={0.5 * glowExt * (0.7 + 0.3 * Math.sin(f / 4))} />}
                <path d={`M ${x - 150} ${yy - 4} Q ${x} ${yy + 28} ${x + 150} ${yy - 4}`} stroke="#fff" strokeWidth={26} fill="none" />
                <path d={`M ${x - 150} ${yy - 4} Q ${x} ${yy + 28} ${x + 150} ${yy - 4}`} stroke={SC.ext} strokeWidth={18} fill="none" />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/** S10, 80.16 s: under a flat grey sky CORE splits into winter discs; the bench slumps; a probe lifts some test discs; the black-banded disc stays */
const S10: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const split = easeIO(f, -2, 20);
  const slump = f > b(31) - 2 ? 10 * Math.exp(-(f - b(31)) / 14) * (f > b(31) ? 1 : 0) + (f > b(31) ? 6 : 0) : 0;
  const lift = easeIO(f, b(32) - 6, 30);
  const tag = ease(f, b(33) - 6, 14);
  const lifted = [5, 9, 12];
  const probeX = lerp(980, 640, lift);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.08, easeIO(ff, 0, p.dur)), fx: 540, fy: lerp(1000, 1060, easeIO(ff, 0, p.dur))})} bg="#9C9AA6"
      overlay={<>
        <Plate text="ONE DISC PER WINTER" x={540} y={560} p={win(f, 6, b(31) + 4)} />
        <Plate text="EXTREME · ONCE IN THE 2009 TO 2025 RECORD · FEBRUARY 18TH, 2010" displayLines={['EXTREME · ONCE IN THE 2009 TO 2025 RECORD', 'FEBRUARY 18TH, 2010']} x={540} y={640} size={30} p={win(f, b(31), 1e9)} tone="dark" />
        <Plate text="NOT IN THE TEST SEASONS" x={540} y={750} p={win(f, b(32) + 4, 1e9)} />
        <Plate text="THE TEST NEVER ASKED" x={540} y={830} size={38} p={win(f, b(33), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <AlpenSky f={f} hy={980} seed={10} grey={1} />
        <Peaks f={f} y={980} seed={11} s={0.9} lit={0} dim={1} />
        <rect data-band="ok" x={-100} y={980} width={1300} height={1100} fill="#E3E1E8" />
        {Array.from({length: 24}).map((_, k) => <circle key={k} cx={(h01(k, 3) * 1300 + f * (1 + h01(k, 4))) % 1200 - 60} cy={(h01(k, 5) * 1200 + f * 2) % 1300 + 300} r={3} fill="#fff" opacity={0.7} />)}
        {/* the snow bench */}
        <g transform={`translate(0 ${slump})`}>
          <path d="M 180 1300 L 900 1300 L 960 1620 L 120 1620 Z" fill="#D4D2DC" stroke={INK} strokeWidth={5} />
          <path d="M 180 1300 L 900 1300 L 920 1340 L 160 1340 Z" fill="#ECEAF2" />
          <path d="M 520 1340 l 30 60 l -20 40 l 40 80" stroke="#9C99A8" strokeWidth={5} fill="none" />
          <path d="M 120 1620 L 960 1620 L 1040 1660 L 60 1660 Z" fill="#000" opacity={0.15} />
          <ContactShadow cx={400} cy={1300} rx={180} ry={20} opacity={0.3} />
          <HeldTravel f={f} x={240} y={880} w={330} h={440} mode="shadow" seed={31}><DiscStack f={f} x={400} y={1290} n={16} split={split} lifted={lifted} liftK={lift} glowExt={ease(f, b(31), 10)} /></HeldTravel>
          {/* the tray the test discs land on */}
          <rect x={720} y={1250} width={220} height={40} rx={8} fill="#A8ADB8" stroke={INK} strokeWidth={4} />
          <Lab text="TEST" x={830} y={1320} size={18} />
          {/* the cream question tag on the black-banded disc */}
          {tag > 0 && (
            <g transform={`translate(560 1290) rotate(${14 * Math.sin(f / 9)} 0 0)`} opacity={tag}>
              <line x1={0} y1={0} x2={30} y2={40} stroke={INK} strokeWidth={3} />
              <rect x={10} y={40} width={70} height={56} rx={8} fill={SC.parchment} stroke={INK} strokeWidth={4} />
              <text x={45} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={32} fill={INK}>?</text>
            </g>
          )}
        </g>
        {/* the probe */}
        <g transform={`translate(${probeX} ${1060 - 60 * Math.sin(Math.PI * lift)})`}>
          <rect x={0} y={-10} width={480} height={20} rx={8} fill="#B9BEC8" stroke={INK} strokeWidth={4} />
          <path d="M 0 -18 L -30 0 L 0 18 Z" fill="#9CA2AE" stroke={INK} strokeWidth={4} />
        </g>
        <SnowCore f={f} x={820} y={1180} s={0.38} emotion="steady" look={-1} cues={[b(31), b(33)]} />
        <g data-band="ok"><path d="M -100 1470 Q 500 1430 1180 1490 L 1180 2000 L -100 2000 Z" fill="#D0CED8" stroke={INK} strokeWidth={5} />
          {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M ${60 + k * 220} 1560 l 40 -30 l 40 30`} stroke="#B4B1BF" strokeWidth={6} fill="none" />)}</g>
      </SVG>
    </Frame>
  );
};

/** S11, 91.7 s: a true map of the Kenai, wands ring Turnagain Pass, the face-down card as the legend lights its TRAVEL ADVICE tab */
const S11: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const Wm = 14000;
  const [tx, ty] = akProject(PIT_TP[0], PIT_TP[1], {w: Wm});
  const ox = 540 - tx, oy = 980 - ty;
  const wands = 10;
  const reach = ease(f, b(35) - 10, 20);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.06, easeIO(ff, 0, p.dur)), fx: 540, fy: 980})} bg="#7FA0B8"
      overlay={<>
        <Plate text="TURNAGAIN PASS ONLY · NOT VALIDATED ELSEWHERE" x={540} y={560} size={30} p={win(f, 4, 1e9)} />
        <Plate text={'NO TRAVEL ADVICE · "OFTEN THE DETERMINING FACTOR"'} x={540} y={640} size={25} p={win(f, b(35), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <rect data-band="ok" x={-100} y={-100} width={1300} height={2200} fill="#8FB0C6" />
        {Array.from({length: 20}).map((_, k) => <path key={k} d={`M -100 ${200 + k * 90} q 300 ${-20 + 10 * Math.sin(f / 30 + k)} 600 0 t 700 0`} stroke="#A6C2D4" strokeWidth={3} fill="none" />)}
        <AlaskaOutline x={ox} y={oy} w={Wm} fill={SC.parchment} stroke={INK} strokeWidth={5} shadow={10} />
        {/* the place labels */}
        {[['ANCHORAGE', -149.9, 61.22], ['SEWARD', -149.44, 60.1]].map(([n, lo, la]) => {
          const [px, py] = akProject(lo as number, la as number, {x: ox, y: oy, w: Wm});
          return <g key={n as string}><circle cx={px} cy={py} r={9} fill={INK} /><Lab text={n as string} x={px} y={py - 40} size={20} /></g>;
        })}
        {/* the wands plant around Turnagain Pass */}
        {Array.from({length: wands}).map((_, k) => {
          const a = (k / wands) * Math.PI * 2;
          const t = ease(f, b(34) + k * 4, 10);
          const wx = 540 + 150 * Math.cos(a), wy = 980 + 110 * Math.sin(a);
          return (
            <g key={k} transform={`translate(${wx} ${wy - 40 * (1 - t)})`} opacity={t}>
              <rect x={-4} y={-56} width={8} height={56} fill="#E2563E" stroke={INK} strokeWidth={2.5} />
              <rect x={-4} y={-56} width={8} height={14} fill="#fff" />
            </g>
          );
        })}
        <circle cx={540} cy={980} r={12} fill={LAGOON} stroke={INK} strokeWidth={4} />
        <Lab text="TURNAGAIN PASS" x={540} y={1110} size={22} />
        {/* the legend: the face-down card pinned in the corner */}
        <g transform="translate(830 1140)">
          <rect x={-190} y={-150} width={380} height={300} rx={10} fill={SC.parchment} stroke={INK} strokeWidth={5} />
          <text x={-170} y={-118} fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>LEGEND</text>
          <HeldTravel f={f} x={-160} y={-80} w={320} h={220} mode="shadow" seed={26}><RatingCard f={f} x={0} y={30} s={0.95} down={1} pencil={1} travel={ease(f, b(35), 10)} shadow={false} /></HeldTravel>
        </g>
        {/* CORE at the map edge, reaching for the legend and stopping short */}
        <SnowCore f={f} x={lerp(-80, 200, reach)} y={1300} s={0.45} arms="reach" reachK={0.4 + 0.6 * reach} emotion="uneasy" look={1} cues={[b(35)]} />
      </SVG>
    </Frame>
  );
};

/** S12, 96.6 s: the c5 test on the paper's page: old pencil wobbles inside CORE's strata, a ghost CORE tries to flip the face-down card, a glove presses it back */
const S12: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const wob = ease(f, 0, 30);
  const ghost = easeIO(f, b(47) - 10, 30);
  const tryFlip = f > b(52) - 4 && f < b(37) + 2 ? 0.12 * Math.sin(Math.PI * clamp01((f - b(52) + 4) / 30)) : 0;
  const press = ease(f, b(37) - 8, 10);
  const breakK = clamp01((f - b(37)) / 18);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.04, fx: 540, fy: lerp(940, 1000, easeIO(ff, 0, p.dur))})} paper bg="#C9BFA6"
      overlay={<>
        <Plate text={'"REPLACES, RATHER THAN CHECKS" · THE RISK, PER THE AUTHORS'} displayLines={['"REPLACES, RATHER THAN CHECKS"', 'THE RISK, PER THE AUTHORS']} x={540} y={600} size={32} p={win(f, 4, 1e9)} tone="dark" />
        <Plate text="RATE FIRST · THEN CHECK" x={540} y={730} size={40} p={win(f, b(37), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <PaperPage f={f} title="FIG. · THE RISK, AS THE AUTHORS DESCRIBE IT" />
        {/* CORE cut open on the page, faint pencil wobbles inside every stratum */}
        <SnowCore f={f} x={300} y={1300} s={0.85} emotion="uneasy" cut={1} cues={[b(36)]} />
        {Array.from({length: 12}).map((_, k) => (
          <path key={k} d={`M ${190} ${1290 - k * 21} q 20 ${-6 * Math.sin(f / 6 + k)} 40 0 t 40 0 t 40 0 t 40 0 t 40 0`} stroke={SC.pencil} strokeWidth={2.5} fill="none" opacity={0.6 * wob} />
        ))}
        {/* the face-down card */}
        <g transform={`translate(760 1160) rotate(${-90 * tryFlip * (1 - press)} -160 110)`}>
          <HeldTravel f={f} x={-170} y={-115} w={340} h={230} mode="shadow" seed={27}><RatingCard f={f} x={0} y={0} s={1.05} down={1} pencil={1} ghostMarks={clamp01((f - b(52)) / 30) * (1 - breakK)} /></HeldTravel>
        </g>
        {/* the dashed ghost CORE drifts down over it, then breaks apart */}
        {ghost > 0 && (
          <g opacity={1 - 0.45 * breakK}>
            {breakK < 0.05 ? (
              <SnowCore f={f} x={760} y={lerp(900, 1280, ghost)} s={0.7} ghost cues={[]} />
            ) : (
              Array.from({length: 14}).map((_, k) => <line key={k} x1={660 + k * 15} y1={1100 - 60 * breakK * h01(k, 2)} x2={672 + k * 15} y2={1100 - 60 * breakK * h01(k, 2) - 10} stroke={INK} strokeWidth={5} transform={`translate(${60 * breakK * (h01(k, 4) - 0.5) * 4} ${-80 * breakK})`} />)
            )}
          </g>
        )}
        <Glove f={f} x={lerp(1150, 935, press)} y={lerp(1000, 1200, press)} angle={-10} s={1.0} />
        <rect data-band="ok" x={-80} y={1810} width={1240} height={200} fill="#6E4E3A" />
      </SVG>
    </Frame>
  );
};

/** S13, 105.26 s: on the paper's page at night CORE raises the same flag over one day that sits apart, a dashed hand takes it, the drawer of winters, the AIM inset */
const S13: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const flag = ease(f, b(38) - 4, 14);
  const fan = ease(f, b(39) - 4, 20);
  const take = easeIO(f, b(40) - 8, 16);
  const drawer = easeIO(f, b(41) - 4, 40);
  const lift = easeIO(f, b(41) + 30, 40);
  const aim = lin(f, b(42) - 4, 30);
  return (
    <Frame p={p} z0={1.0} z1={1.05} paper bg="#2E2440"
      overlay={<>
        <Plate text="CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING" displayLines={['CAN FLAG DAYS THAT DIVERGE', 'NOT THE SOURCE OF THE RATING']} x={540} y={600} size={32} p={win(f, 4, b(41))} />
        <Plate text={'"CAPTURE THE INSTITUTIONAL KNOWLEDGE" · PER THE AUTHORS'} displayLines={['"CAPTURE THE INSTITUTIONAL KNOWLEDGE"', 'PER THE AUTHORS']} x={540} y={720} size={30} p={win(f, b(41), 1e9)} tone="peach" />
        <Plate text="CAN HELP NEWER FORECASTERS · AND SEASONED ONES' BIASES · AN AIM" displayLines={['CAN HELP NEWER FORECASTERS', "AND SEASONED ONES' BIASES · AN AIM"]} x={540} y={850} size={28} p={win(f, b(42), 1e9)} />
      </>}>
      <SVG>
        <PaperPage f={f} title="FIG. · HOW IT CAN BE USED, AS DESIGNED" dusk={1} />
        <ellipse cx={540} cy={1150} rx={600} ry={420} fill="#FFE2B0" opacity={0.18} />
        {/* a fan of similar day pages, and one that sits apart */}
        <HeldTravel f={f} x={560} y={980} w={420} h={260} mode="shadow" seed={28}><g>
        {Array.from({length: 5}).map((_, k) => (
          <g key={k} transform={`rotate(${(k - 2) * 8 * fan} 640 1300)`}>
            <rect x={580} y={1020} width={120} height={160} rx={4} fill={SC.parchment} stroke={INK} strokeWidth={3} />
            <rect x={600} y={1110} width={30} height={40} fill={SC.mod} stroke={INK} strokeWidth={2} />
          </g>
        ))}
        <g transform="translate(900 1010) rotate(8)">
          <rect x={-60} y={0} width={120} height={160} rx={4} fill={SC.parchment} stroke={INK} strokeWidth={4} />
          <rect x={-40} y={90} width={30} height={40} fill={SC.cons} stroke={INK} strokeWidth={2} />
        </g>
        </g></HeldTravel>
        {/* CORE raises the flag over the day apart; a dashed blueprint hand takes it */}
        <SnowCore f={f} x={280} y={1310} s={0.7} emotion="curious" arms={take < 0.5 ? 'flag' : 'folded'} cues={[b(38), b(41)]} />
        <g transform={`translate(${lerp(340, 900, take)} ${lerp(1060 - 120 * flag, 980, take)})`} opacity={flag}>
          <rect x={-3} y={-110} width={6} height={110} fill="#8C6A50" stroke={INK} strokeWidth={2} />
          <path d={`M 3 -110 Q 50 ${-104 + 6 * Math.sin(f / 5)} 96 -110 L 96 -64 Q 50 ${-60 + 6 * Math.sin(f / 5 + 1)} 3 -64 Z`} fill={SC.parchment} stroke={INK} strokeWidth={3} />
          <text x={50} y={-80} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>CHECK</text>
        </g>
        {take > 0.05 && (
          <g opacity={take} transform={`translate(${lerp(1200, 940, take)} 1000)`}>
            <path d="M 0 0 L 260 -10 L 260 60 L 0 50 Z" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
            <path d="M 0 0 Q -40 -4 -50 20 Q -40 46 0 50" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
          </g>
        )}
        {/* the drawer of winter discs */}
        {drawer > 0 && (
          <g transform={`translate(${280 + 160 * drawer} 1200)`}>
            <rect x={-90} y={-50} width={180} height={90} rx={8} fill="#C9C1DB" stroke={INK} strokeWidth={4} />
            {[0, 1, 2].map((k) => <ellipse key={k} cx={-50 + k * 50 + (k === 2 ? 120 * lift : 0)} cy={-50 - 6 * Math.sin(f / 7 + k) - (k === 2 ? 160 * lift : 0)} rx={24} ry={9} fill={SC.powder} stroke={INK} strokeWidth={3} />)}
          </g>
        )}
        {/* the dashed AIM inset: a newer forecaster and a veteran */}
        {aim > 0 && (
          <g strokeDasharray="12 9" strokeDashoffset={-f * 1.5} opacity={Math.min(1, aim * 2)}>
            <rect x={620} y={1180} width={380} height={140} rx={12} fill="#F3E8CF" fillOpacity={0.55} stroke={INK} strokeWidth={4} />
            <circle cx={720} cy={1220} r={22} fill="none" stroke={INK} strokeWidth={4} />
            <path d="M 690 1320 L 700 1250 L 740 1250 L 760 1320" fill="none" stroke={INK} strokeWidth={4} />
            <path d="M 760 1270 L 820 1250" stroke={INK} strokeWidth={4} />
            <circle cx={900} cy={1220} r={22} fill="none" stroke={INK} strokeWidth={4} />
            <path d="M 870 1320 L 880 1250 L 920 1250 L 940 1320" fill="none" stroke={INK} strokeWidth={4} />
            <rect x={930} y={1250} width={40} height={30} fill="none" stroke={INK} strokeWidth={4} />
            <Lab text="AIM" x={666} y={1150} size={18} />
          </g>
        )}
        <rect data-band="ok" x={-80} y={1810} width={1240} height={200} fill="#3A2A22" />
      </SVG>
    </Frame>
  );
};

/** S14, 118.96 s: the card from the snow pit turns face up on the blank blueprint page, a dashed AS DESIGNED odds slip slides in beside it, dusk in the window */
const S14: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const turn = easeIO(f, b(43) - 4, 22);
  const slip = easeIO(f, b(48) - 8, 18);
  const settle = ease(f, b(49) - 4, 12);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.07, easeIO(ff, 0, p.dur + 60)), fx: 540, fy: 1020})} paper bg="#3B2F4C"
      overlay={<>
        <Plate text="NOT THE SOURCE OF THE RATING · AS DESIGNED" x={540} y={600} size={32} p={win(f, b(43) + 6, 1e9)} />
        <Plate text="RATE FIRST · THEN CHECK" x={540} y={690} size={40} p={win(f, b(48), 1e9)} tone="peach" />
      </>}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#3B2F4C" />
        {/* the window: the pass at dusk */}
        <g transform="translate(90 120)">
          <rect x={0} y={0} width={900} height={330} rx={8} fill={SC.peri} stroke={INK} strokeWidth={8} />
          <svg x={0} y={0} width={900} height={330} viewBox="0 400 1080 600" overflow="hidden">
            <AlpenSky f={f} hy={900} seed={14} />
            <Peaks f={f} y={900} seed={15} s={1.1} lit={0.6 + 0.4 * settle} />
          </svg>
        </g>
        <g transform={`rotate(${-1.5} 540 1100)`}>
          <rect data-band="ok" x={60} y={480} width={960} height={1100} fill={SC.parchment} stroke={INK} strokeWidth={6} />
          {Array.from({length: 18}).map((_, k) => <line key={k} x1={60} y1={520 + k * 60} x2={1020} y2={520 + k * 60} stroke="#E6DCC4" strokeWidth={2} />)}
        </g>
        <ellipse cx={540} cy={1180} rx={520} ry={320} fill="#FFD9A8" opacity={0.15 + 0.1 * settle} />
        {/* the dashed AS DESIGNED odds slip, beside and under */}
        <g transform={`translate(${lerp(1200, 820, slip)} ${1100}) rotate(6)`}>
          <rect x={-130} y={-90} width={260} height={180} rx={8} fill="#E9E0CC" stroke={INK} strokeWidth={4} strokeDasharray="12 9" />
          {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={-100 + k * 42} y={50 - [36, 80, 110, 52, 14][k]} width={30} height={[36, 80, 110, 52, 14][k]} rx={8} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="6 5" />)}
          <Lab text="AS DESIGNED" x={0} y={118} size={16} />
        </g>
        {/* the card turns face up, its pencilled rating showing, and drops flat */}
        <g transform={`translate(440 ${1110 + 14 * (1 - settle)})`}>
          <ContactShadow cx={0} cy={120} rx={180} ry={18} opacity={0.3 * settle} />
          <HeldTravel f={f} x={-210} y={-145} w={420} h={290} mode="shadow" seed={29}><RatingCard f={f} x={0} y={0} s={1.3} rot={-3} down={1 - turn} lit={5} circled={1} pencil={1} /></HeldTravel>
        </g>
        <rect data-band="ok" x={-80} y={1600} width={1240} height={420} fill="#5A3E30" />
        <rect data-band="ok" x={-80} y={1600} width={1240} height={22} fill="#7A5A44" />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9, 10: S10, 11: S11, 12: S12, 13: S13, 14: S14};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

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

export const ep1201Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1201Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1201: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 8.3, 14.7, 19.8, 31.12, 37.68, 45.28, 56.52, 71.28, 80.16, 91.7, 96.6, 105.26, 118.96, 127.28].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: SC.plum}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={SC.parchment} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
