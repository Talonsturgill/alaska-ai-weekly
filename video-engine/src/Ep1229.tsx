import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW, HangTag} from './lib/prospect';
import {ScalePans, archedGeom} from './lib/fiber';
import {CorkBoard, PushPin} from './lib/groundstop';
import {Sheet} from './lib/paper';
import {Genset} from './lib/chalkline';
import {Staircase} from './lib/canary';
import {ForecastTrace} from './lib/forecast';
import {Hand} from './lib/hand';
import {BrassWeight} from './lib/nib';
import {HeldTravel} from './lib/heldidle';
import {ContactShadow} from './lib/lighting';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1229Ids';

// Nothing To Lean On, 2026-12-29. Phase 5 step 4, scene pass 1 (breadth-first, every shot to the board and the art
// direction). Worlds: oxblood bill wall (S1), saffron chart room (S2, S3, S4, S7), terracotta chalkboard (S5, S6).
// Hero: lib ScalePans build 'arched', copper, faced. Accent: forecast magenta. Keys are authoring keys (Ep1229Ids).
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  saffron: '#F4C24F', saffronD: '#D9A436', lamp: '#FBE7A8', ochre: '#C08F4E', ochreD: '#9C6E36', copper: '#C46A35', copperD: '#8A4422',
  iron: '#3A3236', terra: '#8E3B27', terraD: '#6C2B1B', terraL: '#B5573A', chalk: '#F3EEE2', oxblood: '#4E1A22', oxbloodD: '#33101A',
  ink: '#241A17', umber: '#3B2318', mag: '#F27AAA', magD: '#D93A7E', manila: '#E8D3A2', manilaD: '#C9AE74', cream: '#FBEFD0',
  rim: '#FFF3D6', cork: '#A97C50', slate: '#5B5560', glove: '#CDAE7A', brass: '#B8963A', brassL: '#E8CC7A', brassD: '#6F5A1E',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
/** a damped spring that starts at 1 on frame a and rings down to 0 */
const ring = (f: number, a: number, tau = 12, hz = 3) => (f < a ? 0 : Math.exp(-(f - a) / tau) * Math.cos((f - a) / hz));
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE, sized to its string by arithmetic. */
const Plate: React.FC<{text: string; sub?: string; subSize?: number; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'; rot?: number}> =
({text, sub, subSize = 22, x = 540, y, size = 34, p = 1, tone = 'cream', rot = 0}) => {
  const lines = sub ? [text, sub] : [text];
  const sz = (i: number) => (i ? subSize : size);
  const w = Math.min(1020, Math.max(...lines.map((l, i) => monoW(l, sz(i)))) + 56);
  const h = lines.reduce((a, _, i) => a + sz(i) + 16, 0) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(lines.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const bg = tone === 'cream' ? C.cream : INK, fg = tone === 'cream' ? INK : C.cream;
  let acc = -h / 2 + 7;
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${x} ${yy}) rotate(${rot}) scale(${0.88 + 0.12 * Math.min(1, k * 1.15)})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill={C.umber} opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} stroke={fg === INK ? INK : C.rim} strokeWidth={2} />
      {lines.map((l, i) => {
        const row = sz(i) + 16;
        const ty = acc + row / 2 + sz(i) * 0.36;
        acc += row;
        return (
          <text key={i} x={0} y={ty} textAnchor="middle" fontFamily={MONO} fontWeight={800}
            fontSize={sz(i)} letterSpacing={1.5} fill={fg}>{l}</text>
        );
      })}
    </g>
  );
};

/** drifting window-shaft dust motes, the world's own idle (never still) */
const Motes: React.FC<{f: number; n?: number; x0?: number; y0?: number; w?: number; h?: number; color?: string; seed?: number}> =
({f, n = 26, x0 = 0, y0 = 300, w = 900, h = 900, color = C.rim, seed = 1}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const u = hash(i + seed * 50), v = hash(i * 3.1 + seed);
      const x = x0 + ((u * w + f * (0.6 + v * 0.8)) % w);
      const y = y0 + ((v * h + Math.sin(f / 40 + i) * 30 - f * 0.25 * (0.5 + u)) % h + h) % h;
      return <circle key={i} cx={x} cy={y} r={1.6 + 2.4 * hash(i + 9)} fill={color} opacity={0.25 + 0.45 * (0.5 + 0.5 * Math.sin(f / 11 + i))} />;
    })}
  </g>
);

// ================================================================== world B, the chart room
/** the window onto the Alaska Range: pale saffron haze, cream snow with umber rock, terracotta-umber spruce */
const RangeWindow: React.FC<{x: number; y: number; w: number; h: number; f: number}> = ({x, y, w, h, f}) => {
  const id = `win${x}${y}`;
  const peaks = [[0, 0.62], [0.12, 0.38], [0.22, 0.5], [0.36, 0.2], [0.5, 0.44], [0.62, 0.3], [0.76, 0.52], [0.9, 0.34], [1, 0.5]];
  const ridge = peaks.map(([u, v], i) => `${i ? 'L' : 'M'}${(u * w).toFixed(1)},${(v * h).toFixed(1)}`).join(' ') + ` L${w},${h} L0,${h} Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}><rect x={0} y={0} width={w} height={h} /></clipPath>
      <rect x={-18} y={-18} width={w + 36} height={h + 36} rx={6} fill={C.ochreD} stroke={INK} strokeWidth={6} />
      <g clipPath={`url(#${id})`}>
        <rect x={0} y={0} width={w} height={h} fill={C.lamp} />
        <ellipse cx={w * 0.8 + Math.sin(f / 90) * 8} cy={h * 0.18} rx={w * 0.22} ry={h * 0.06} fill={C.rim} opacity={0.7} />
        <path d={ridge} fill={C.rim} stroke={INK} strokeWidth={3} />
        {peaks.slice(1, -1).map(([u, v], i) => (
          <path key={i} d={`M${u * w},${v * h} l${w * 0.05},${h * 0.18} l${-w * 0.03},${h * 0.04} Z`} fill="#6C4A30" opacity={0.8} />
        ))}
        {Array.from({length: 14}).map((_, i) => {
          const sx = (i / 13) * w + (hash(i) - 0.5) * 14, sh = h * (0.18 + 0.12 * hash(i + 4));
          return <path key={i} d={`M${sx},${h - sh} l${-12},${sh} l24,0 Z`} fill={C.terraD} stroke={INK} strokeWidth={1.5} />;
        })}
      </g>
      <path d={`M${w / 2},0 V${h} M0,${h / 2} H${w}`} stroke={C.ochreD} strokeWidth={10} />
      <path d={`M${w / 2},0 V${h} M0,${h / 2} H${w}`} stroke={INK} strokeWidth={2} />
      <rect x={-30} y={h + 14} width={w + 60} height={20} rx={4} fill={C.ochre} stroke={INK} strokeWidth={5} />
    </g>
  );
};

/** saffron wall with the window, a warm shaft of light down-right, plank floor or the island, a near sill */
const ChartRoom: React.FC<{f: number; win: [number, number, number, number]; floorY?: number; island?: {cx: number; cy: number; rx: number}; sill?: boolean; motes?: boolean; pad?: number}> =
({f, win, floorY = 1150, island, sill = true, motes = true, pad = 0}) => {
  const [wx, wy, ww, wh] = win;
  return (
    <g>
      <defs>
        <linearGradient id="crWall" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={C.lamp} /><stop offset="0.35" stopColor={C.saffron} /><stop offset="1" stopColor={C.saffronD} />
        </linearGradient>
        <linearGradient id="crHaze" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={C.saffronD} /><stop offset="1" stopColor="#B98A2C" />
        </linearGradient>
      </defs>
      <rect data-band="ok" x={-pad} y={-pad} width={W + 2 * pad} height={H + 2 * pad} fill="url(#crWall)" />
      {/* wainscot rail and faint plaster seams so the wall is never one flat fill */}
      {[220, 540, 860].map((x) => <path key={x} d={`M${x},0 V${floorY}`} stroke={C.saffronD} strokeWidth={3} opacity={0.35} />)}
      <rect x={-pad} y={floorY - 150} width={W + 2 * pad} height={18} fill={C.saffronD} stroke={INK} strokeWidth={3} opacity={0.8} />
      <RangeWindow x={wx} y={wy} w={ww} h={wh} f={f} />
      {/* the window shaft, warm, falling down-right */}
      <path d={`M${wx},${wy} L${wx + ww},${wy} L${wx + ww + 700},${floorY + 300} L${wx + 300},${floorY + 300} Z`} fill={C.rim} opacity={0.13 + 0.02 * Math.sin(f / 37)} />
      {island ? (
        <g>
          <rect data-band="ok" x={-pad} y={floorY} width={W + 2 * pad} height={H - floorY + pad} fill="url(#crHaze)" />
          {[0, 1, 2].map((i) => <ellipse key={i} cx={540 + Math.sin(f / 60 + i) * 40} cy={floorY + 260 + i * 180} rx={700} ry={60} fill={C.lamp} opacity={0.12} />)}
          <path d={`M${island.cx - island.rx},${island.cy} L${island.cx - island.rx + 18},${island.cy + 80} Q${island.cx},${island.cy + 150} ${island.cx + island.rx - 14},${island.cy + 74} L${island.cx + island.rx},${island.cy} Z`}
            fill={C.ochreD} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[-0.6, -0.2, 0.25, 0.6].map((u, i) => <path key={i} d={`M${island.cx + u * island.rx},${island.cy + 30} l${8 - i * 4},${50 + i * 6}`} stroke={INK} strokeWidth={3} opacity={0.5} />)}
          <ellipse cx={island.cx} cy={island.cy} rx={island.rx} ry={island.rx * 0.2} fill={C.ochre} stroke={INK} strokeWidth={6} />
          {[-0.5, -0.15, 0.2, 0.55].map((u, i) => <path key={i} d={`M${island.cx - island.rx * 0.9},${island.cy + u * island.rx * 0.17} H${island.cx + island.rx * 0.9}`} stroke={C.ochreD} strokeWidth={3} opacity={0.7} />)}
        </g>
      ) : (
        <g>
          <rect data-band="ok" x={0} y={floorY} width={W} height={H - floorY} fill={C.ochre} />
          {Array.from({length: 9}).map((_, i) => {
            const yy = floorY + 18 + i * i * 9 + i * 14;
            return <path key={i} d={`M0,${yy} H${W}`} stroke={C.ochreD} strokeWidth={2 + i * 0.5} opacity={0.8} />;
          })}
          {Array.from({length: 8}).map((_, i) => <path key={`v${i}`} d={`M${i * 160 + (i % 2) * 60},${floorY + 30 + (i % 3) * 40} v40`} stroke={C.ochreD} strokeWidth={3} opacity={0.6} />)}
        </g>
      )}
      {sill && (
        <g>
          <rect x={-10} y={1790} width={W + 20} height={140} fill={C.umber} stroke={INK} strokeWidth={6} />
          <rect x={-10} y={1790} width={W + 20} height={16} fill="#6C4A30" />
          {[120, 420, 760].map((x, i) => <path key={i} d={`M${x},1830 q30,-6 60,0`} stroke="#6C4A30" strokeWidth={4} fill="none" />)}
        </g>
      )}
      {motes && <Motes f={f} x0={wx} y0={wy + 40} w={760} h={900} />}
    </g>
  );
};

/** the empty brass hook on the wall (the open loop's plant and pay) */
const BrassHook: React.FC<{x: number; y: number; s?: number; swing?: number; glint?: number}> = ({x, y, s = 1, swing = 0, glint = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-22} y={-14} width={44} height={28} rx={6} fill={C.brassD} stroke={INK} strokeWidth={4} />
    <circle cx={-11} cy={0} r={3} fill={C.brassL} /><circle cx={11} cy={0} r={3} fill={C.brassL} />
    <g transform={`rotate(${swing})`}>
      <path d="M0,8 L0,44 Q0,72 24,72 Q44,72 44,52" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d="M0,8 L0,44 Q0,72 24,72 Q44,72 44,52" fill="none" stroke={C.brass} strokeWidth={8} strokeLinecap="round" />
      <path d="M-2,14 L-2,40" stroke={C.brassL} strokeWidth={3} strokeLinecap="round" />
      {glint > 0.02 && (
        <g transform="translate(-2 30)" opacity={glint}>
          <path d="M0,-26 L4,-4 L26,0 L4,4 L0,26 L-4,4 L-26,0 L-4,-4 Z" fill={C.rim} />
        </g>
      )}
    </g>
  </g>
);

/** three plain cream houses with slate roofs (no village named); one window lights for demand */
const Houses: React.FC<{lit: number; f: number}> = ({lit, f}) => (
  <g>
    {[[-78, 0, 62, 54], [0, -12, 70, 70], [78, 0, 58, 50]].map(([x, y, w, h], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <rect x={-w / 2} y={-h} width={w} height={h} fill={C.cream} stroke={INK} strokeWidth={5} />
        <rect x={w * 0.12} y={-h} width={w * 0.38} height={h} fill="#E3D3AE" opacity={0.8} />
        <path d={`M${-w / 2 - 8},${-h} L0,${-h - w * 0.55} L${w / 2 + 8},${-h} Z`} fill={C.slate} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <rect x={-w * 0.18} y={-h * 0.66} width={w * 0.3} height={h * 0.3} fill={i === 1 ? (lit > 0.5 ? C.lamp : '#7A6E62') : '#7A6E62'} stroke={INK} strokeWidth={3} />
        {i === 1 && lit > 0.02 && <circle cx={-w * 0.03} cy={-h * 0.51} r={26 + 4 * Math.sin(f / 5)} fill={C.lamp} opacity={0.45 * lit} />}
      </g>
    ))}
  </g>
);

/** the forecast's SUGGESTION tag: cream face, 4 px magenta border, ink type; PEOPLE DECIDE on its back */
const SuggestTag: React.FC<{flip: number}> = ({flip}) => {
  const sx = Math.cos(Math.PI * clamp01(flip));
  const back = flip > 0.5;
  const txt = back ? 'PEOPLE DECIDE' : 'SUGGESTION';
  const size = 30;
  const w = monoW(txt, size) + 48, h = 64;
  return (
    <g transform={`scale(${Math.max(0.04, Math.abs(sx))} 1)`}>
      <path d="M0,-40 L0,0" stroke={C.mag} strokeWidth={4} />
      <rect x={-w / 2 + 6} y={6} width={w} height={h} rx={8} fill={C.umber} opacity={0.3} />
      <rect x={-w / 2} y={0} width={w} height={h} rx={8} fill={back ? C.rim : C.cream} stroke={C.mag} strokeWidth={4} />
      <circle cx={0} cy={12} r={5} fill={INK} />
      {Math.abs(sx) > 0.3 && <text x={0} y={h / 2 + 18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} letterSpacing={1.2} fill={INK}>{txt}</text>}
    </g>
  );
};

// ================================================================== S1 the bill on the oxblood wall
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lock = b(2);
  const cam = 1.32 + 0.08 * easeIO(f, 0, p.dur);
  const jolt = f >= lock ? 22 * Math.exp(-(f - lock) / 7) * Math.cos((f - lock) / 2.2) : 0;
  const tear = ease(f, b(3), 12);
  // the hook frame moves from frame one: the bill is still swinging from being pinned up, damping into the lock
  const swing = Math.sin(f / 15) * 1.6 + 5 * ring(f, b(3), 26, 5) + tear * 3 - 6 * Math.exp(-f / 14);
  // the headline is fully out five frames before the chip's first frame (one text device hands to the next, never three)
  const head = 1 - easeIO(f, b(3) - 10, 12);
  // the source chip enters as the headline (and its PER ANCHORAGE PRESS line) fades, hanging from one pin until b4
  const chipIn = b(3) + 7;
  const settle = ease(f, b(4), 12);
  const hang = (1 - settle) * (2.2 + 0.6 * Math.sin(f / 9)) + 0.8 * ring(f, b(4), 18, 4);
  const cord = Math.sin(f / 14 + 0.9) * 30 + 14 * ring(f, lock, 20, 6);
  const glow = 0.85 + 0.15 * Math.sin(f / 7) * Math.sin(f / 13);
  // the digit drums spin (blurred, no readable value) until the lock, then the last drum drops in
  const drum = (i: number) => {
    const stop = lock - (3 - i) * 3;
    if (f >= stop) return null;
    return (
      <g key={i} transform={`translate(${330 + i * 66} 452)`}>
        {[0, 1, 2, 3].map((k) => <rect key={k} x={2} y={-78 + ((f * 29 + k * 27 + i * 17) % 108) - 20} width={52} height={16} rx={4} fill={INK} opacity={0.55} />)}
      </g>
    );
  };
  return (
    <SVG>
      <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.oxblood} />
      <rect data-band="ok" x={0} y={1520} width={W} height={400} fill={C.oxbloodD} />
      <path d="M0,1520 H1080" stroke={INK} strokeWidth={6} />
      {/* kitchen counter edge under the board: the floor of the frame has a job */}
      <rect x={0} y={1600} width={W} height={60} fill="#6B3A2A" stroke={INK} strokeWidth={5} />
      <rect x={0} y={1600} width={W} height={10} fill="#8A5440" />
      {/* the kitchen cabinet under the counter: drawer fronts with brass pulls, so the floor of the frame reads as a thing */}
      <rect x={0} y={1660} width={W} height={260} fill="#4A1F1A" />
      {[[30, 330], [375, 330], [720, 330]].map(([x, w]) => (
        <g key={x}>
          <rect x={x} y={1686} width={w} height={150} rx={6} fill="#5A2A22" stroke={INK} strokeWidth={4} />
          <rect x={x + 10} y={1694} width={w - 20} height={10} rx={3} fill="#7A4434" opacity={0.7} />
          <rect x={x + w / 2 - 60} y={1748} width={120} height={18} rx={9} fill={C.brass} stroke={INK} strokeWidth={4} />
          <rect x={x + w / 2 - 50} y={1751} width={60} height={5} rx={2} fill={C.brassL} />
          <rect x={x} y={1852} width={w} height={90} rx={6} fill="#5A2A22" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      {/* round 2: the kitchen's upper cabinets fill the headroom over the board (the drawers' pair), their underside
          throwing a soft shadow onto the wall */}
      <rect x={0} y={0} width={W} height={300} fill="#4A1F1A" />
      {[[24, 336], [372, 336], [720, 336]].map(([x, w]) => (
        <g key={`u${x}`}>
          <rect x={x} y={-20} width={w} height={290} rx={6} fill="#5A2A22" stroke={INK} strokeWidth={4} />
          <rect x={x + 22} y={10} width={w - 44} height={230} rx={4} fill="none" stroke="#7A4434" strokeWidth={4} opacity={0.75} />
          <rect x={x + w / 2 - 50} y={236} width={100} height={16} rx={8} fill={C.brass} stroke={INK} strokeWidth={4} />
          <rect x={x + w / 2 - 42} y={239} width={50} height={4} rx={2} fill={C.brassL} />
        </g>
      ))}
      <rect x={0} y={292} width={W} height={18} fill="#6B3A2A" stroke={INK} strokeWidth={5} />
      <rect x={0} y={310} width={W} height={60} fill="#000" opacity={0.22} />
      {/* the bare bulb, low left, raking up across the board */}
      <radialGradient id="s1bulb" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFF1C9" stopOpacity={0.75} /><stop offset="1" stopColor="#FFF1C9" stopOpacity={0} /></radialGradient>
      <g transform={`translate(${120 + cord} 0)`}>
        <path d={`M0,0 Q${cord * 3},600 0,1130`} stroke={INK} strokeWidth={5} fill="none" />
        <circle cx={cord * 2} cy={1190} r={380 * glow} fill="url(#s1bulb)" />
        <rect x={-14} y={1126} width={28} height={30} rx={4} fill="#6B6157" stroke={INK} strokeWidth={4} />
        <ellipse cx={0} cy={1182} rx={30} ry={36} fill="#FFF1C9" stroke={INK} strokeWidth={4} />
        <ellipse cx={-8} cy={1172} rx={9} ry={14} fill="#FFFFFF" opacity={0.9} />
      </g>
      <g transform={`translate(540 960) scale(${cam}) translate(-540 -1040)`}>
        <HeldTravel f={f} x={160} y={680} w={760} h={600} mode="cast" period={2.6} seed={1}><CorkBoard x={120} y={640} w={840} h={680} seed={29} /></HeldTravel>
        <g transform={`translate(250 ${720 + jolt + tear * 24}) rotate(${swing})`}>
          <HeldTravel f={f} x={-30} y={-20} w={640} h={500} mode="sweep" period={2.0} seed={2}>
          <Sheet x={-30} y={-20} w={640} h={500} fill={C.manila} rot={0} curl={0.25}>
            {/* creases throwing hard little shadows under the raking bulb */}
            <path d="M0,166 L640,172" stroke={C.manilaD} strokeWidth={5} /><path d="M0,170 L640,176" stroke="#FFF6DE" strokeWidth={2} opacity={0.8} />
            <path d="M0,332 L640,328" stroke={C.manilaD} strokeWidth={5} /><path d="M0,336 L640,332" stroke="#FFF6DE" strokeWidth={2} opacity={0.8} />
            <path d="M320,0 L326,500" stroke={C.manilaD} strokeWidth={3} opacity={0.6} />
            <g data-overlap="ok"><text x={40} y={70} fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>ELECTRIC BILL</text></g>
            {/* envelope window strip, still attached */}
            <rect x={70} y={96} width={300} height={56} rx={4} fill="#F4E8C6" stroke={INK} strokeWidth={3} opacity={0.9} />
            {[112, 128].map((yy) => <rect key={yy} x={90} y={yy} width={yy === 112 ? 200 : 150} height={8} rx={3} fill={INK} opacity={0.35} />)}
            {[196, 226, 256, 286].map((yy, i) => (
              <g key={yy}>
                <rect x={40} y={yy} width={260 - i * 20} height={10} rx={3} fill={INK} opacity={0.25} />
                <rect x={470} y={yy} width={110} height={10} rx={3} fill={INK} opacity={0.25} />
              </g>
            ))}
            <rect x={30} y={350} width={580} height={120} rx={6} fill="#F1DDAE" stroke={INK} strokeWidth={4} />
            <text x={50} y={400} fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>TOTAL DUE</text>
            {f < lock - 9 && Array.from({length: 4}).map((_, i) => drum(i))}
            {/* the total is printed on the bill, not a plate: the headline over its top edge and the chip pinned at its foot are the staging */}
            <g data-overlap="ok" transform={`translate(0 ${f >= lock ? -18 * Math.exp(-(f - lock) / 4) : 0})`}>
              {f >= lock - 9 && <text x={590} y={452} textAnchor="end" fontFamily={MONO} fontWeight={900} fontSize={76} fill={C.oxblood}>$1,000+</text>}
            </g>
          </Sheet>
          </HeldTravel>
          {/* the tear notch at the pin */}
          {tear > 0.02 && <path d={`M-8,-14 l14,${10 + 14 * tear} l10,-8 l6,${12 * tear}`} fill={C.oxbloodD} stroke={INK} strokeWidth={3} />}
          <PushPin x={0} y={0} color={C.copper} />
        </g>
        {/* the source chip, pinned under the bill with a second pin */}
        {/* c-01's attribution never leaves while the figure is up: the headline carries PER ANCHORAGE PRESS until the tear,
            the chip drops in on one pin as the headline fades, and on 'Anchorage' (b4) its second pin lands and it settles flat */}
        <g transform={`translate(0 ${-24 * (1 - ease(f, chipIn, 14))})`}>
          <g transform={`rotate(${hang} 254 1256)`}>
            <Plate text="PER ANCHORAGE PRESS · DECEMBER 23RD" y={1276} size={24} rot={-1.5} p={ease(f, chipIn, 10)} />
          </g>
          <PushPin x={254} y={1256} drop={ease(f, chipIn, 12)} color={C.copper} />
          <PushPin x={838} y={1256} drop={ease(f, b(4), 12)} color={C.copper} />
        </g>
      </g>
      <Plate text="SOME RURAL BILLS TOPPED $1,000" sub="PER ANCHORAGE PRESS" subSize={24} y={500} size={40} p={head} tone="ink" />
    </SVG>
  );
};

// ================================================================== S2 the scale with nothing to lean on
const S2_SCALE = {x: 480, y: 1320, s: 1.1, arm: 380};
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const b5 = b(5), b6 = b(6), b7 = b(7);
  // opens tight on the hub face, dollies back to the whole beam by b6, then a small push on the gulp
  const back = easeIO(f, b5 + 2, Math.max(20, b6 - b5 + 6));
  // round 2: the dolly ends wider (0.95) and centred on the beam's own span, so both bowls sit inside the frame
  const zoom = 2.1 - 1.34 * back + 0.06 * easeIO(f, b7 + 6, 30);
  const hubY = S2_SCALE.y - 470 * S2_SCALE.s;
  const cx = S2_SCALE.x + (525 - S2_SCALE.x) * back, cy = hubY + (960 - hubY) * back;
  const lit = ease(f, b6, 8);
  const reachIn = easeIO(f, b6 + 4, Math.max(16, b7 - b6 - 4));
  const reach = f < b7 ? reachIn : -0.35 * ring(f, b7, 16, 3.2) + 0.25 * ring(f, b7, 30, 6);
  const shiver = lit * (1 - back * 0.5) * 0.04 * Math.sin(f * 2.3);
  // after the gulp the beam keeps hunting for level: a slow see-saw that never settles (held_plan, the 11.67 s hold)
  const hunt = ease(f, b7 + 10, 14) * 0.1 * Math.sin((f - b7) / 9);
  const tilt = -0.42 + shiver + hunt;
  // the ghost post holds through the touch and dissolves only after the contact frame has read
  const post = 1 - easeIO(f, b7 + 9, 12);
  const emotion = f < b6 ? 'strain' : f < b7 ? 'worried' : 'gulp';
  const g = archedGeom({x: S2_SCALE.x, y: S2_SCALE.y, s: S2_SCALE.s, tilt, f, reach: Math.max(0, reach), arm: S2_SCALE.arm});
  const S2P = [b5 + 8, b7];
  return (
    <SVG>
      <g transform={`translate(540 900) scale(${zoom}) translate(${-cx} ${-cy})`}>
        <ChartRoom f={f + 220} win={[110, 600, 240, 170]} floorY={1110} island={{cx: 470, cy: 1316, rx: 330}} sill={false} pad={420} />
        <BrassHook x={640} y={580} glint={Math.max(ring(f, 2, 10, 99), 0) * 0.9} swing={Math.sin(f / 19) * 1.5} />
        {/* the dashed neighbour grid post standing on nothing, deep in frame: ONE continuous silhouette (pole, crossarm,
            two insulators) with even dashes and a pale ghost fill, so it reads as a tower and never as loose glyphs */}
        <g opacity={post} transform={`translate(${940} 560)`}>
          {(() => {
            const sil = 'M-10,340 L-10,52 L-62,52 L-62,30 L-10,30 L-10,0 L10,0 L10,30 L62,30 L62,52 L10,52 L10,340 Z';
            return (
              <g>
                <path d={sil} fill={C.rim} opacity={0.28} />
                <path d={sil} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="16 10" strokeLinejoin="round" strokeDashoffset={-f * 0.6} />
                {[-50, 50].map((x) => <path key={x} d={`M${x},30 v-18 h${x < 0 ? -1 : 1}`} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="8 6" strokeLinecap="round" />)}
                <ellipse cx={0} cy={344} rx={46} ry={8} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 8" opacity={0.6} />
              </g>
            );
          })()}
          {post < 0.98 && Array.from({length: 18}).map((_, i) => (
            <rect key={i} x={(hash(i) - 0.5) * 110 + (1 - post) * (hash(i + 3) - 0.5) * 140} y={hash(i + 7) * 340 - (1 - post) * 70} width={12} height={5} rx={2} fill={INK} opacity={post}
              transform={`rotate(${hash(i + 2) * 180} ${(hash(i) - 0.5) * 110} ${hash(i + 7) * 340})`} />
          ))}
        </g>
        <HeldTravel f={f} x={S2_SCALE.x - 470} y={S2_SCALE.y - 640} w={940} h={650} mode="sweep" period={1.6} seed={3}>
        <ScalePans x={S2_SCALE.x} y={S2_SCALE.y} s={S2_SCALE.s} tilt={tilt} f={f} build="arched" metal="copper" arm={S2_SCALE.arm}
          face={{emotion, look: f < b6 ? 0 : 0.8}} reach={Math.max(0, reach)} persp={0.8} cues={[b5, b6, b7]} toward={[0, 1, 1]} seed={2}
          left={<Genset f={f} x={0} y={0} scale={0.4} puff={1} />}
          right={<Houses lit={lit} f={f} />} />
        </HeldTravel>
        {/* touch spark at the post */}
        {f >= b7 && f < b7 + 10 && <circle cx={g.right.x} cy={g.right.y} r={14 + (f - b7) * 5} fill="none" stroke={C.rim} strokeWidth={5} opacity={1 - (f - b7) / 10} />}
      </g>
      <Plate text="A REMOTE MICROGRID" y={490} p={plateSeq(f, S2P, 0)} tone="ink" />
      <Plate text="NO BIGGER GRID TO LEAN ON" y={490} p={plateSeq(f, S2P, 1)} tone="ink" />
    </SVG>
  );
};

// ================================================================== S3 the plate and its empty hook
/** the brass project plate on its ink backing board. Text rows engrave left to right behind a cutter spark, all on ONE
 *  left margin 44 px inside the bezel; the hero figure is STRUCK in, one punch a character, and the plate kicks on its
 *  four screws at every blow. `t` = [row 1, row 2, figure, source row] start frames. */
const ROW3 = '$725,000 PROJECT AWARD · PER UAF';
const PP = {W: 800, H: 380, margin: 44, fig: 84, figY: 252, step: 5};
const PP_ROWS: {s: string; z: number; y: number}[] = [
  {s: 'AURORA-AI · UAF-LED · IN AUGUST', z: 33, y: 78},
  {s: 'WITH CORDOVA ELECTRIC', z: 33, y: 134},
  {s: ROW3.slice(0, 8), z: PP.fig, y: PP.figY},
  {s: ROW3.slice(9), z: 30, y: 324},
];
const ppLeft = -PP.W / 2 + PP.margin;
/** plate-local centre x of figure character i (for the punch flash and the sparks) */
const ppFigX = (i: number) => ppLeft + i * (PP.fig * 0.602 + 1.5) + PP.fig * 0.301;
// panel round 2: a per-character strike parked on a bare '$7' (read as the $7M estimate), so '$725' lands in ONE punch
// and ', 0 0 0' follow three frames apart; the whole figure is on the plate 12 frames (0.4 s) after the first blow and
// no partial ever reads as a different amount for more than three frames
const ppStrikes = (t: number[]) => [0, 0, 0, 0, 3, 6, 9, 12].map((d) => t[2] + d);
/** the distinct blows (for the plate kick, the hook swing and the sparks): one per punch, not per character */
const ppBlows = (t: number[]) => Array.from(new Set(ppStrikes(t)));
const ProjectPlate: React.FC<{f: number; x: number; y: number; t: number[]; sweep?: number; blur?: number}> = ({f, x, y, t, sweep = -1, blur = 0}) => {
  const PW = PP.W, PH = PP.H;
  const strikes = ppStrikes(t);
  const kick = ppBlows(t).reduce((a, ti, i) => a + (i % 2 ? -1 : 1) * Math.max(0, ring(f, ti, 4, 1.3)), 0);
  return (
    <g transform={`translate(${x} ${y + 3 * Math.abs(kick)}) rotate(${0.45 * kick} 0 ${PH / 2})`} filter={blur > 0.3 ? `url(#s3blur${Math.round(blur)})` : undefined}>
      <defs>
        <filter id={`s3blur${Math.round(blur)}`}><feGaussianBlur stdDeviation={blur} /></filter>
        <linearGradient id="ppBrass" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={C.brassL} /><stop offset="0.45" stopColor={C.brass} /><stop offset="1" stopColor={C.brassD} />
        </linearGradient>
        <clipPath id="ppClip"><rect x={-PW / 2} y={0} width={PW} height={PH} rx={10} /></clipPath>
      </defs>
      <rect x={-PW / 2 - 40} y={-40} width={PW + 80} height={PH + 80} rx={12} fill={INK} stroke="#000" strokeWidth={2} />
      <rect x={-PW / 2 - 40} y={-40} width={PW + 80} height={10} rx={5} fill="#3A2C26" />
      <rect x={-PW / 2 + 8} y={10} width={PW} height={PH} rx={10} fill="#000" opacity={0.4} />
      <rect x={-PW / 2} y={0} width={PW} height={PH} rx={10} fill="url(#ppBrass)" stroke={C.brassD} strokeWidth={4} />
      <rect x={-PW / 2 + 10} y={10} width={PW - 20} height={PH - 20} rx={6} fill="none" stroke={C.brassL} strokeWidth={3} opacity={0.8} />
      {/* the top engraved rule: S2's beam lands here on the graphic match; a second rule frames the figure */}
      <path d={`M${-PW / 2 + 40},28 H${PW / 2 - 40}`} stroke={INK} strokeWidth={5} /><path d={`M${-PW / 2 + 40},31 H${PW / 2 - 40}`} stroke={C.brassL} strokeWidth={2} />
      <path d={`M${ppLeft},162 H${PW / 2 - 40}`} stroke={INK} strokeWidth={3} opacity={0.7} /><path d={`M${ppLeft},164 H${PW / 2 - 40}`} stroke={C.brassL} strokeWidth={1.5} opacity={0.7} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
        <g key={i} transform={`translate(${sx * (PW / 2 - 22)} ${sy > 0 ? PH - 22 : 22})`}>
          <circle r={9} fill={C.brassD} stroke={INK} strokeWidth={2} /><path d="M-6,0 H6" stroke={INK} strokeWidth={2} transform={`rotate(${30 + i * 40 + 6 * kick})`} />
        </g>
      ))}
      {/* the burnished light passes under the engraving, never over the ink */}
      {sweep >= 0 && sweep <= 1 && (
        <g clipPath="url(#ppClip)">
          <path data-hidden="ok" d={`M${-PW / 2 - 200 + (PW + 400) * sweep},0 l90,0 l-140,${PH} l-90,0 Z`} fill={C.rim} opacity={0.5} />
        </g>
      )}
      {PP_ROWS.map((r, i) => {
        if (i === 2) {
          // the figure: each character struck in on its own frame, popping from 1.25x and settling into the brass
          return (
            // one figure struck glyph by glyph: neighbouring glyph boxes touch by design, they are one label
            <g key={i} data-hidden="ok" data-overlap="ok">
              {r.s.split('').map((ch, k) => {
                const tk = strikes[k];
                if (f < tk) return null;
                const pop = 1 + 0.1 * Math.exp(-(f - tk) / 1.3);
                const cx = ppFigX(k);
                return (
                  <g key={k} transform={`translate(${cx} ${r.y - r.z * 0.36}) scale(${pop}) translate(${-cx} ${-(r.y - r.z * 0.36)})`}>
                    {f - tk < 4 && <circle cx={cx} cy={r.y - r.z * 0.36} r={26 + 10 * (f - tk)} fill={C.rim} opacity={0.6 * (1 - (f - tk) / 4)} />}
                    <text x={cx + 2} y={r.y + 2.5} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={r.z} fill={C.brassL}>{ch}</text>
                    <text x={cx} y={r.y} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={r.z} fill={INK}>{ch}</text>
                  </g>
                );
              })}
            </g>
          );
        }
        const ti = i === 3 ? t[3] : t[i];
        const dur = i === 3 ? 20 : 26;
        const k = clamp01((f - ti) / dur);
        if (k <= 0) return null;
        const total = monoW(r.s, r.z);
        const cut = ppLeft + total * k;
        return (
          <g key={i} data-hidden="ok">
            <clipPath id={`ppRow${i}`}><rect x={-PW / 2} y={r.y - 60} width={cut + PW / 2} height={80} /></clipPath>
            <g clipPath={`url(#ppRow${i})`}>
              <text x={ppLeft + 1.5} y={r.y + 2} fontFamily={MONO} fontWeight={800} fontSize={r.z} fill={C.brassL} xmlSpace="preserve">{r.s}</text>
              <text x={ppLeft} y={r.y} fontFamily={MONO} fontWeight={800} fontSize={r.z} fill={INK} xmlSpace="preserve">{r.s}</text>
            </g>
            {k < 1 && (
              <g transform={`translate(${cut} ${r.y - 12})`}>
                <circle r={9 + 4 * Math.sin(f * 1.7)} fill={C.rim} opacity={0.9} />
                {[0, 1, 2, 3].map((q) => <path key={q} d={`M0,0 l${Math.cos(q * 1.6 + f) * 22},${Math.sin(q * 1.6 + f) * 22}`} stroke={C.lamp} strokeWidth={3} />)}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/** hot sparks thrown off a blow: they fall, hit the sill, bounce once and die (world coords) */
const Sparks: React.FC<{f: number; at: number; x: number; y: number; sill: number; n?: number; seed: number; up?: number}> = ({f, at, x, y, sill, n = 5, seed, up = 1}) => {
  const t = f - at;
  if (t < 0 || t > 52) return null;
  const g = 0.9;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const vx = (hash(seed * 13 + i) - 0.5) * 9, vy0 = -(2.5 + 4.5 * hash(seed * 7 + i + 3)) * up;
        const t1 = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * (sill - y))) / g;
        let px: number, py: number, vxx: number, vyy: number;
        if (t < t1) {
          px = x + vx * t; py = y + vy0 * t + 0.5 * g * t * t; vxx = vx; vyy = vy0 + g * t;
        } else {
          const tt = t - t1, vb = -0.38 * (vy0 + g * t1);
          const t2 = (-2 * vb) / g;
          const u = Math.min(tt, t2);
          px = x + vx * t1 + 0.6 * vx * u; py = Math.min(sill, sill + vb * u + 0.5 * g * u * u); vxx = 0.6 * vx; vyy = vb + g * u;
        }
        const life = clamp01(1 - t / 52);
        const len = Math.min(26, Math.hypot(vxx, vyy) * 2.4);
        const ang = Math.atan2(vyy, vxx);
        return (
          <g key={i} opacity={life}>
            <path d={`M${px},${py} l${-Math.cos(ang) * len},${-Math.sin(ang) * len}`} stroke={C.lamp} strokeWidth={5} strokeLinecap="round" />
            <circle cx={px} cy={py} r={4} fill={C.rim} />
          </g>
        );
      })}
    </g>
  );
};

const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const PY = 560, SILL = 1110, HOOK_Y = 992;
  const t = [b(8) + 4, b(10), b(11), b(11) - 24];
  const strikes = ppStrikes(t);
  // camera: opens on the graphic match (the plate's top rule where S2's beam was), cranes to frame the plate, hook and sill,
  // then a slow push that ends centred on the struck $725,000 row
  const z0 = 1.12;
  const crane = easeIO(f, 10, 36);
  const push = easeIO(f, 46, Math.max(30, p.dur - 56));
  const z = z0 + 0.18 * push;
  const cy = (PY + 28 + 132 / z0) + (900 - (PY + 28 + 132 / z0)) * crane - 40 * push;
  const drift = interpolate(f, [0, p.dur], [14, -14]);
  const land = ease(f, 0, 12);
  const b9 = b(9);
  const rack = clamp01(ease(f, b9 - 4, 8) * (1 - easeIO(f, b9 + 34, 12)));
  const blowSwing = ppBlows(t).reduce((a, ti, i) => a + (i % 2 ? -1 : 1) * 3.5 * Math.max(0, ring(f, ti, 10, 2.5)), 0);
  // round 2: the b9 swing reads at frame scale (about 24 degrees out, overshoot, one settle) on a bigger hook
  const hookSwing = (f >= b9 ? 24 * Math.exp(-(f - b9) / 24) * Math.sin((f - b9) / 4.6) : Math.sin(f / 23) * 1.2) + blowSwing;
  const tEnd = strikes[7];
  const glint = ring(f, tEnd + 18, 8, 99);
  const sweep = interpolate(f, [tEnd + 10, tEnd + 42], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <SVG>
      <g transform={`translate(${540 + drift} 960) scale(${z}) translate(-540 ${-cy})`}>
        <ChartRoom f={f + 361} win={[160, 290, 260, 120]} floorY={2600} sill={false} />
        <HeldTravel f={f} x={140} y={PY - 40} w={800} h={PP.H + 80} mode="sweep" strength={0.32} period={1.8}>
          <g transform={`translate(0 ${-30 * (1 - land)})`} opacity={land}>
            <ContactShadow cx={540} cy={PY + PP.H + 62} rx={460} ry={22} opacity={0.3} />
            <ProjectPlate f={f} x={540} y={PY} t={t} sweep={sweep < 1 && sweep > 0 ? sweep : -1} blur={rack * 6} />
          </g>
        </HeldTravel>
        <BrassHook x={540} y={HOOK_Y} s={1.55} swing={hookSwing} glint={Math.max(0, glint) + (rack > 0.5 ? 0.25 : 0)} />
        {/* the sill under the plate: the cutter's sparks land and bounce here */}
        <rect data-note="caption-band-ok" x={-60} y={SILL} width={W + 120} height={34} fill={C.ochre} stroke={INK} strokeWidth={6} />
        <rect x={-60} y={SILL + 34} width={W + 120} height={70} fill={C.ochreD} stroke={INK} strokeWidth={4} />
        <path d={`M-60,${SILL + 6} H${W + 60}`} stroke={C.lamp} strokeWidth={4} opacity={0.6} />
        {/* raised wainscot panels below the sill, bevels catching the window light */}
        <rect x={-60} y={SILL + 104} width={W + 120} height={900} fill="#A9783E" />
        {Array.from({length: 4}).map((_, i) => (
          <g key={i}>
            <rect x={-20 + i * 290} y={SILL + 150} width={250} height={420} rx={8} fill="#B98848" stroke={INK} strokeWidth={4} />
            <path d={`M${-8 + i * 290},${SILL + 560} V${SILL + 162} H${218 + i * 290}`} fill="none" stroke={C.lamp} strokeWidth={4} opacity={0.55} />
            <path d={`M${218 + i * 290},${SILL + 162} V${SILL + 560} H${-8 + i * 290}`} fill="none" stroke={C.ochreD} strokeWidth={5} opacity={0.8} />
          </g>
        ))}
        {/* sparks: off the cutter on each text row, and a shower off every punch of the figure */}
        {[t[0], t[1], t[3]].map((ti, i) => [0, 8, 16].map((dt, j) => (
          <Sparks key={`r${i}${j}`} f={f} at={ti + dt} x={540 + ppLeft + (i === 2 ? 448 : 600) * (dt + 4) / 26} y={PY + PP_ROWS[i === 2 ? 3 : i].y - 12} sill={SILL} n={3} seed={i * 10 + j} />
        )))}
        {strikes.map((ti, k) => <Sparks key={`s${k}`} f={f} at={ti} x={540 + ppFigX(k)} y={PY + PP.figY + 26} sill={SILL} n={6} seed={40 + k} up={0.15} />)}
      </g>
    </SVG>
  );
};

// ================================================================== S4 the forecast suggests, the hand decides
const S4_SCALE = {x: 470, y: 1330, s: 1.15, arm: 350};
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const b12 = b(12), b13 = b(13), b14 = b(14);
  const push = 1 + 0.08 * easeIO(f, b14 - 10, 40);
  const trace = easeIO(f, b12, 16);
  const flip = easeIO(f, b13 + 14, 12);
  // the weight slides from x+200 toward the hub along the beam (in beam px) between flip and b14
  const slide = easeIO(f, b13 + 30, Math.max(10, b14 - b13 - 34));
  const wx = 230 - 70 * slide;
  const tilt = -0.32 + 0.18 * slide;
  const g = archedGeom({x: S4_SCALE.x, y: S4_SCALE.y, s: S4_SCALE.s, tilt, f, arm: S4_SCALE.arm});
  const weightPt = g.at(wx / S4_SCALE.arm);
  const tagRest = {x: 860, y: 640};
  // the hand: reaches in from the right to the tag, takes it, flips it, moves to the weight, then leaves with the tag
  const reachIn = easeIO(f, b13 - 6, 18);
  const toWeight = easeIO(f, b13 + 24, 10);
  const leave = easeIO(f, b14, 22);
  const hx = interpolate(reachIn, [0, 1], [1260, tagRest.x]) + (weightPt.x - tagRest.x + 10) * toWeight * (1 - leave) + 520 * leave;
  const hy = interpolate(reachIn, [0, 1], [560, tagRest.y]) + (weightPt.y - 40 - tagRest.y) * toWeight * (1 - leave) - 120 * leave;
  const held = f >= b13 + 10;
  const emotion = f < b13 ? 'look' : f < b14 ? 'relieved' : 'steady';
  // the GOAL tag hangs about a second before b14 (settled by about 23.3 s) so it reads more than 1.8 s before the
  // line-start cut to S5 (25.40 s); the hand leaving on b14 rocks it on its chain under the rattle
  // round 2: hung by about 22.6 s (settled 0.4 s later) so it reads well over 2 s before the S5 cut
  const goal = ease(f, b14 - 40, 12);
  return (
    <SVG>
      <g transform={`translate(540 860) scale(${push}) translate(-540 -860)`}>
        <ChartRoom f={f + 643} win={[60, 560, 240, 160]} floorY={1150} />
        <ContactShadow cx={S4_SCALE.x} cy={S4_SCALE.y + 6} rx={260} ry={32} opacity={0.35} />
        <ScalePans x={S4_SCALE.x} y={S4_SCALE.y} s={S4_SCALE.s} tilt={tilt} f={f} build="arched" metal="copper" arm={S4_SCALE.arm} persp={0.5}
          face={{emotion, look: f < b14 ? 1 : 0.3}} cues={[b12, b13, b14]} toward={[1, 1, -1]} seed={4}
          left={<g><Genset f={f} x={0} y={0} scale={0.4} puff={0.6} /></g>}
          right={<Houses lit={1} f={f} />}
          onBeam={<g transform={`translate(${wx} 18)`}><BrassWeight x={0} y={0} w={60} tint={C.iron} band={C.copper} /></g>} />
        {/* GOAL tag swings onto the Genset bowl's chain */}
        <g transform={`translate(${g.left.x + 70 * S4_SCALE.s} ${g.left.y + 130 * S4_SCALE.s}) rotate(${10 * ring(f, b14, 18, 4)})`}>
          <HangTag text="GOAL · LESS DIESEL · PER UAF" lines={['GOAL · LESS DIESEL', 'PER UAF']} size={30} padY={8} tone="bone" f={f} k={goal} border="dashed" borderColor={C.ink} string={INK} drop={40} atX={g.left.x + 70 * S4_SCALE.s} camScale={push} sway={1.5} />
        </g>
        {/* the forecast: an observed run in ink, then the magenta prediction and its cone, ahead of the demand bowl */}
        <ForecastTrace f={f} observed={[[600, 700], [650, 690], [700, 705], [740, 680]]} predicted={[[740, 680], [800, 650], [860, 630], [920, 600], [980, 585]]}
          spread={46} drawn={trace} observedDrawn={clamp01(trace * 2)} strokeWidth={9}
          colors={{observed: INK, observedOpacity: 0.6, line: C.mag, cone: C.magD, coneOpacity: 1}} />
        {/* the trace's tip curls round like a waiter's arm and holds out the tag */}
        {trace > 0.9 && !held && (
          <g>
            <path d={`M980,585 C1030,590 1020,${tagRest.y - 70} ${tagRest.x + 20},${tagRest.y - 60}`} fill="none" stroke={C.mag} strokeWidth={8} strokeLinecap="round" />
            <g transform={`translate(${tagRest.x} ${tagRest.y + Math.sin(f / 9) * 4}) rotate(${Math.sin(f / 13) * 4})`}><SuggestTag flip={0} /></g>
          </g>
        )}
        {f >= b13 - 8 && leave < 1 && (
          <g>
            {held && (
              <g transform={`translate(${hx + 200 * toWeight} ${hy + 30 + 10 * toWeight}) rotate(${-8 + 6 * Math.sin(f / 9)})`}><SuggestTag flip={flip} /></g>
            )}
            <Hand f={f} x={hx} y={hy} s={1.35} angle={55} grip="pinch" cues={[b13 + 8, b13 + 32]} strength={0.5} skin={C.glove} sleeve={C.ochre} cuff={C.oxblood} fold rimColor={C.rim} arm={520} seed={3} glove={C.ochreD} />
          </g>
        )}
      </g>
    </SVG>
  );
};

// ================================================================== world C, the terracotta chalkboard
const Board: React.FC<{f: number; lift?: number}> = ({f, lift = 0}) => (
  <g>
    <rect data-band="ok" x={0} y={-1400} width={W} height={H + 1400} fill={C.terra} />
    {Array.from({length: 18}).map((_, i) => (
      <path key={i} d={`M${hash(i) * 1080},${-1400 + hash(i + 2) * 2800} q${80 + 60 * hash(i + 5)},${-10 + 20 * hash(i + 6)} ${180 + 120 * hash(i + 7)},0`} stroke={C.terraL} strokeWidth={14 + 20 * hash(i + 8)} opacity={0.18} fill="none" strokeLinecap="round" />
    ))}
    {Array.from({length: 7}).map((_, i) => <path key={`g${i}`} d={`M0,${-1300 + i * 400} H1080`} stroke={C.terraD} strokeWidth={2} opacity={0.4} />)}
    <Motes f={f} n={18} x0={0} y0={400 - lift} w={1080} h={1000} color={C.chalk} seed={3} />
    {/* chalk ledge, chalk sticks and an eraser: the floor under the caption */}
    <g transform={`translate(0 ${lift})`}>
      <rect x={-10} y={1500} width={W + 20} height={46} fill={C.ochre} stroke={INK} strokeWidth={6} />
      <rect x={-10} y={1546} width={W + 20} height={380} fill="#5A2418" />
      <path d="M-10,1546 H1090" stroke={INK} strokeWidth={4} />
      {[[180, 0], [250, 8], [700, -4]].map(([x, r], i) => <rect key={i} x={x} y={1484} width={70} height={16} rx={6} fill={C.chalk} stroke={INK} strokeWidth={3} transform={`rotate(${r} ${x} 1492)`} />)}
      <rect data-note="caption-band-ok" x={820} y={1462} width={150} height={40} rx={6} fill={C.umber} stroke={INK} strokeWidth={4} />
      <rect x={820} y={1490} width={150} height={12} fill="#E9E2D2" opacity={0.6} />
    </g>
  </g>
);

/** a chalk rect outline with a hand wobble; dashed or solid */
const chalkRect = (x: number, y: number, w: number, h: number, seed: number, wob = 1.5) => {
  const j = (i: number) => (hash(seed + i) - 0.5) * 2 * wob;
  return `M${x + j(1)},${y + h} L${x + j(2)},${y + j(3)} L${x + w + j(4)},${y + j(5)} L${x + w + j(6)},${y + h}`;
};

// ================================================================== S5 solid funded, dashed estimate
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const b15 = b(15), b16 = b(16), b17 = b(17);
  const solid = easeIO(f, 0, 22);
  const landPuff = clamp01((f - 20) / 18);
  const climb = interpolate(f, [b16, p.dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const BASE = 1280, TOP = 520;
  const dashTop = BASE - 2600 * climb;
  const tiltUp = 260 * easeIO(f, b17 - 4, 40);
  const key = ease(f, b15 + 4) * (1 - easeIO(f, b16 + 20, 14));
  const boil = Math.floor(f / 4);
  // the small scale leans toward the bar on 'estimated', rears back to look up on the climb, awe on '$7 million'
  const lean = easeIO(f, b15 - 6, 14) * 4 - ease(f, b16, 16) * 7 + ring(f, b17, 10, 3) * 5
    - interpolate(f, [b17 + 20, p.dur], [0, 3], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const emotion = f < b16 ? 'steady' : f < b17 ? 'curious' : 'awe';
  const est = ease(f, b17, 14);
  // LIFT raises the whole chalk stage so the bar head and the scale's face sit in the square's top band
  const LIFT = 70;
  const estY = Math.max(dashTop + tiltUp - LIFT + 80, 560);
  const march = -f * 2.2;
  // round 2: 40 px further in and a smaller rear-back, so the left pan stays inside the frame through the lean
  const sx = 240;
  return (
    <SVG>
      <g transform={`translate(0 ${tiltUp - LIFT})`}>
        <HeldTravel f={f} x={-60} y={-300 - tiltUp + LIFT} w={1200} h={1800} mode="cast" period={3.0} seed={5} color={C.chalk} strength={0.3}><Board f={f} lift={LIFT} /></HeldTravel>
        <path d={`M40,${BASE} H1040`} stroke={C.chalk} strokeWidth={6} strokeLinecap="round" />
        {/* the funded bar: solid saffron, ink outline, $725,000 chalked on its face; a shadow travels down it */}
        <g transform={`translate(0 ${(1 - solid) * (BASE - TOP)})`}>
          <HeldTravel f={f} x={390} y={TOP} w={240} h={BASE - TOP} mode="sweep" period={2.4} seed={5}>
            <rect x={400} y={TOP} width={220} height={BASE - TOP} fill={C.saffron} stroke={INK} strokeWidth={7} />
            <rect x={400} y={TOP} width={56} height={BASE - TOP} fill={C.lamp} opacity={0.5} />
            <rect x={570} y={TOP} width={50} height={BASE - TOP} fill={C.saffronD} opacity={0.7} />
          </HeldTravel>
          {/* c-08's figure never stands without its source: PER UAF is chalked on the bar under the figure. Painted
              AFTER the bar's travelling light (round 2: the sweep washed '$725,' to low contrast) */}
          <text x={506} y={900} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={50} fill={INK} transform="rotate(-90 506 900)">$725,000</text>
          <text x={552} y={900} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK} transform="rotate(-90 552 900)">PER UAF</text>
        </g>
        <ContactShadow cx={510} cy={BASE + 6} rx={130} ry={10} opacity={0.35} />
        {landPuff > 0 && landPuff < 1 && [0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} cx={510 + (i - 2.5) * 50 * (0.6 + landPuff)} cy={BASE - 14 - 40 * landPuff * hash(i + 3)} r={10 + 18 * landPuff} fill={C.chalk} opacity={0.4 * (1 - landPuff)} />
        ))}
        {/* the dashed estimate climbs dash by dash, the dashes march, chalk dust falls from its head */}
        {climb > 0 && (
          <g>
            <path d={chalkRect(740, dashTop, 230, BASE - dashTop, boil)} fill="none" stroke={C.chalk} strokeWidth={7} strokeDasharray="24 16" strokeDashoffset={march} strokeLinecap="round" />
            {Array.from({length: 14}).map((_, i) => {
              const u = ((f * 0.04 + hash(i + 11)) % 1);
              return <circle key={i} cx={(i % 2 ? 970 : 740) + (hash(i) - 0.5) * 40} cy={dashTop + u * 520} r={6 + 6 * hash(i + 2)} fill={C.chalk} opacity={0.55 * (1 - u)} />;
            })}
            <circle cx={740} cy={dashTop} r={16 + 6 * Math.sin(f)} fill={C.chalk} opacity={0.35} />
            <circle cx={970} cy={dashTop} r={12 + 6 * Math.cos(f)} fill={C.chalk} opacity={0.35} />
          </g>
        )}
        {/* the small faced scale at the bar's foot, a cream rim and a chalk-dust halo, the mini GOAL tag blank */}
        <ContactShadow cx={sx} cy={BASE + 6} rx={120} ry={12} opacity={0.35} />
        <g transform={`rotate(${lean} ${sx} ${BASE})`}>
          <HeldTravel f={f} x={sx - 190} y={BASE - 600} w={380} h={610} mode="sweep" period={2.2} seed={8}>
          <ScalePans x={sx} y={BASE} s={1.0} tilt={-0.2 + 0.1 * Math.sin(f / 30) - 0.12 * ease(f, b16, 20)} f={f} build="arched" metal="copper" arm={120} bowlW={130} chain={200}
            face={{emotion, look: f < b16 ? 0.6 : 1, knit: 12}} cues={[b15, b16, b17]} toward={[1, 1, 1]} seed={6}
            left={<g transform="translate(0 -10)"><rect x={-26} y={-30} width={52} height={30} rx={4} fill={C.cream} stroke={INK} strokeWidth={4} strokeDasharray="6 4" /></g>} />
          </HeldTravel>
        </g>
      </g>
      <Plate text="SOLID = FUNDED · DASHED = ESTIMATE" y={1250} size={24} p={key} />
      <Plate text="ABOUT $7M ESTIMATE" sub="PER ALASKA'S NEWS SOURCE" size={28} x={822} y={estY} p={est} tone="ink" />
    </SVG>
  );
};

// ================================================================== S6 the bar topples into step one
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const b19 = b(19), b20 = b(22);
  const topple = easeIO(f, 0, 16);
  const thud = ring(f, 16, 6, 2);
  const fold = easeIO(f, 6, 22);
  const est = 1 - ease(f, b19 - 2, 6);
  const chip = ease(f, b19 + 2, 12);
  // the hop onto step one, the crouch on 'one', reach and tap on 'mostly', abort on 'research'
  const hop = easeIO(f, b19 - 10, 14);
  const hopArc = Math.sin(Math.PI * hop) * 90;
  // the scale waits LEFT of the standing bar, so the bar falls away from it (pivot on the bar's base right corner)
  const sx = interpolate(hop, [0, 1], [240, 480]);
  const sy = interpolate(hop, [0, 1], [1280, 1110]) - hopArc;
  const label = 1 - easeIO(f, 16, 10);
  const crouch = easeIO(f, b20, 9) * (1 - easeIO(f, b20 + 40, 14));
  const reachUp = easeIO(f, b20 + 14, 12) * (1 - easeIO(f, b20 + 34, 12));
  const tapFlick = f > b20 + 24 && f < b20 + 36 ? 0.4 + 0.6 * ((f % 4) / 3) : 1;
  const emotion = f < b19 ? 'earnest' : f < b20 ? 'earnest' : 'cautious';
  const step2Top = interpolate(fold, [0, 1], [-400, 520]);
  const BarLabel = () => (
    <g opacity={label}>
      <text x={640} y={1200} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={50} fill={INK}>$725,000</text>
      <text x={640} y={1246} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>PER UAF</text>
    </g>
  );
  const march = -f * 2.2;
  const bob = Math.sin(f / 9) * 6 * (1 - crouch);
  // round 2: a tighter frame on step one (1.15x about the small beam's own point, so the match cut to S7's beam keeps
  // its screen height and hub), the scale bigger in frame and the torn page edges readable
  const Z6 = 1.15, ZX = 480, ZY = 850;
  return (
    <SVG>
      <g transform={`translate(${ZX} ${ZY}) scale(${Z6}) translate(${-ZX} ${-ZY})`}>
      <HeldTravel f={f} x={-60} y={-300} w={1200} h={1800} mode="cast" period={3.0} seed={6} color={C.chalk} strength={0.3}><Board f={f} /></HeldTravel>
      <path d="M40,1280 H1040" stroke={C.chalk} strokeWidth={6} strokeLinecap="round" />
      {/* step one: the funded bar toppling about its bottom-right corner, then lying as the step */}
      <g transform={`rotate(${90 * topple - 90} 420 1280) translate(0 ${thud * -6})`} opacity={topple > 0.98 ? 0.0 : 1}>
        <rect x={420} y={1110} width={440} height={170} fill={C.saffron} stroke={INK} strokeWidth={7} />
        <rect x={420} y={1110} width={440} height={36} fill={C.lamp} opacity={0.5} />
        <BarLabel />
      </g>
      {topple > 0.98 && (
        <g>
          <HeldTravel f={f} x={420} y={1110} w={440} h={170} mode="sweep" period={1.8} seed={4}>
            <rect x={420} y={1110} width={440} height={170} fill={C.saffron} stroke={INK} strokeWidth={7} />
            <rect x={420} y={1110} width={440} height={36} fill={C.lamp} opacity={0.5} />
          </HeldTravel>
          <BarLabel />
          {/* nine torn pages stacked inside step one (about nine months, c-20) */}
          {Array.from({length: 9}).map((_, i) => {
            const land = easeIO(f, 18 + i * 2.2, 8);
            const yy = 1180 - i * 7.5;
            return (
              <g key={i} opacity={land} transform={`translate(${(hash(i) - 0.5) * 30 * (1 - land)} ${-200 * (1 - land)}) rotate(${(hash(i + 4) - 0.5) * 3 * land + 20 * (1 - land)} 640 ${yy})`}>
                <path d={`M${440 + (i % 3) * 6},${yy} L${840 - (i % 2) * 8},${yy} L836,${yy - 9} ${Array.from({length: 20}).map((_, k) => `L${836 - k * 20},${yy - 9 - ((k + i) % 2) * 6}`).join(' ')} L444,${yy - 9} Z`} fill={i % 2 ? C.cream : '#F1E2BC'} stroke={INK} strokeWidth={2} />
                <rect x={440} y={yy - 4} width={400} height={3} fill={C.oxblood} opacity={0.5} />
              </g>
            );
          })}
          <Staircase f={f} x={420} y={1280} x2={860} y2={1110} stepStyle={['solid']} wobble={1.2} color={C.chalk} ink={INK} />
        </g>
      )}
      {/* the dashed estimate folds down out of the sky into one dashed step two, a faint edge of step three */}
      <path d={chalkRect(860, step2Top, 200, 1110 - step2Top, Math.floor(f / 4))} fill="none" stroke={C.chalk} strokeWidth={7}
        strokeDasharray="22 15" strokeDashoffset={march} strokeLinecap="round" opacity={0.95 * tapFlick} />
      {/* chalk dust sifting off step two's dashes */}
      {fold > 0.9 && [0, 1, 2, 3, 4, 5].map((i) => {
        const u = ((f * 0.035 + hash(i + 21)) % 1);
        return <circle key={i} cx={870 + hash(i + 4) * 180} cy={540 + u * 540} r={3 + 4 * hash(i + 7)} fill={C.chalk} opacity={0.5 * (1 - u)} />;
      })}
      {/* the small scale hops onto step one, crouches, reaches, aborts */}
      <g transform={`translate(0 ${-bob}) translate(${sx} ${sy}) scale(1 ${1 - 0.2 * crouch}) translate(${-sx} ${-sy})`}>
        <HeldTravel f={f} x={sx - 160} y={sy - 440} w={320} h={450} mode="sweep" period={2.0} seed={9}>
        <ScalePans x={sx} y={sy} s={0.72} tilt={-0.15 + 0.12 * crouch} f={f} build="arched" metal="copper" arm={140} bowlW={160} chain={200}
          face={{emotion, look: reachUp > 0.2 ? 1 : 0.5, knit: 12}} reach={reachUp} cues={[b19, b20, b20 + 18, b20 + 38]} toward={[1, 1, 1, -1]} seed={6}
          left={<g transform="translate(0 -10)"><rect x={-26} y={-30} width={52} height={30} rx={4} fill={C.cream} stroke={INK} strokeWidth={4} strokeDasharray="6 4" /></g>} />
        </HeldTravel>
      </g>
      {/* chalk dust squeezes out from under its foot as it crouches */}
      {f >= b20 && f < b20 + 16 && Array.from({length: 12}).map((_, i) => {
        const u = Math.sqrt((f - b20) / 16);
        const dir = i < 6 ? -1 : 1;
        return <circle key={`pf${i}`} cx={sx + dir * (40 + 170 * u * (0.5 + hash(i + 31)))} cy={sy - 10 - 70 * u * hash(i + 37)} r={16 + 30 * u} fill={C.chalk} opacity={0.7 * (1 - u * u)} />;
      })}
      </g>
      {/* the phase chip on step one's riser */}
      <g transform={`translate(0 ${-18 * (1 - chip)})`}>
        <Plate text="PHASE ONE · MOSTLY RESEARCH" sub="PER ALASKA'S NEWS SOURCE" subSize={20} size={26} x={664} y={1250} p={chip} />
      </g>
      <Plate text="ABOUT $7M ESTIMATE" sub="PER ALASKA'S NEWS SOURCE" size={34} x={800} y={Math.max(560, step2Top - 80)} p={est} tone="ink" />
    </SVG>
  );
};

// ================================================================== S7 steadied, not level, the hook holds step one
// The crane is short (370 px): it stops with the plate's $725,000 and PER UAF rows at the top edge, the hook and the hung
// STEP ONE page under them, the dashed STEP TWO ghost page drawing itself beside it on 'two', and the never-level beam and
// the scale's face still in frame below both, so the last line has its own picture and the hero its reaction.
const S7_SCALE = {x: 480, y: 1226, s: 0.95, arm: 420};
// panel round 2: the crane settles 30 px lower (400) and a beat earlier, so the $725,000 row clears the top edge from its
// first settled frame, and the room plane (floor, scale, glove, GOAL tag) travels 230 px less than the plate wall, so
// both bowls and the GOAL · LESS DIESEL / PER UAF tag finish above the caption band instead of behind it
const S7_CRANE = 400;
const S7_ROOM = 245;
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const b21 = b(23), b22 = b(24), b23 = b(25), bTwo = b(26);
  const crane = easeIO(f, b22 - 36, 36);
  const lift = S7_CRANE * crane;
  const roomUp = -S7_ROOM * crane;
  const drift = Math.sin(f / 26) * 0.08;
  const caught = easeIO(f, b21 + 2, 10);
  const idle = easeIO(f, bTwo, 20);
  const tilt = -0.12 + drift * (1 - 0.6 * caught) + 0.06 * ring(f, b21 + 8, 12, 4) + idle * 0.03 * Math.sin(f / 17);
  const breath = 1 + idle * 0.006 * Math.sin(f / 13);
  const cost = b23 + 15;
  const blinkNow = f >= cost && f < cost + 5;
  const g = archedGeom({x: S7_SCALE.x, y: S7_SCALE.y, s: S7_SCALE.s, tilt, f, arm: S7_SCALE.arm});
  const palm = g.at(300 / (S7_SCALE.arm * S7_SCALE.s));
  const handIn = easeIO(f, -6, 14) * (1 - easeIO(f, b22 - 30, 22));
  const pageIn = easeIO(f, b22 - 14, 16);
  const pageSwing = f >= b22 ? 10 * Math.exp(-(f - b22) / 40) * Math.sin((f - b22) / 7) + 4 * Math.sin(f / 15) + 7 * ring(f, b23, 26, 5) : 0;
  const settle = easeIO(f, b23 + 6, 40);
  const tick = ring(f, b23, 10, 2.4);
  // step two: the dashed outline draws itself round the ghost page on 'two', then its words write in
  const two = easeIO(f, bTwo - 4, 16);
  const twoText = ease(f, bTwo + 8, 10);
  const march = -f * 1.6;
  // the page copy fades as the credits come up, so nothing on the pages shows through the card
  const copy = 1 - easeIO(f, (p.end ?? p.dur) - 4, 14);
  const look = f < b22 ? 0.7 : f < bTwo ? 0.2 : 1;
  const PG = 1.15, HX = 290, HY = 300;
  const twoPath = 'M-210,0 L210,0 L210,360 L-210,360 Z';
  return (
    <SVG>
      <g transform={`translate(0 ${lift})`}>
        {/* the window sits off frame left; its shaft still falls across the wall */}
        <g transform={`translate(0 ${roomUp})`}>
          <rect x={-60} y={-700} width={W + 120} height={720} fill={C.lamp} />
          <ChartRoom f={f + 1094} win={[-560, 200, 260, 180]} floorY={1150} />
        </g>
        <g transform={`translate(0 ${-S7_CRANE})`}>
          {/* the wall above the room, where the S3 plate hangs (only its bottom rows come into frame) */}
          <HeldTravel f={f} x={-60} y={-260} w={1200} h={640} mode="cast" period={3.0} seed={7} strength={0.25}>
            <rect x={-60} y={-260} width={W + 120} height={640} fill={C.saffron} />
            <rect x={-60} y={-260} width={W + 120} height={640} fill={C.lamp} opacity={0.25} />
          </HeldTravel>
          {[220, 540, 860].map((x) => <path key={x} d={`M${x},-260 V380`} stroke={C.saffronD} strokeWidth={3} opacity={0.35} />)}
          {/* a picture rail where the plate wall meets the room's wall plane, so the two planes read as one wall */}
          <rect x={-60} y={372} width={W + 120} height={16} fill={C.saffronD} stroke={INK} strokeWidth={3} opacity={0.85} />
          <rect x={-60} y={388} width={W + 120} height={22} fill={C.umber} opacity={0.12} />
          <Motes f={f} x0={0} y0={0} w={1080} h={1100} seed={7} />
          <HeldTravel f={f} x={140} y={-170} w={800} h={PP.H} mode="sweep" period={1.8} seed={7}>
            <ProjectPlate f={9999} x={540} y={-154} t={[0, 0, 0, 0]} sweep={interpolate(f, [b23 - 4, b23 + 26], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
          </HeldTravel>
          {/* a short brass chain from the plate's backing down to the hook */}
          <g transform={`rotate(${pageSwing * 0.25} ${HX} 250)`}>
            {[0, 1].map((k) => <ellipse key={k} cx={HX} cy={256 + k * 22} rx={k % 2 ? 5 : 10} ry={14} fill="none" stroke={INK} strokeWidth={8} />)}
            {[0, 1].map((k) => <ellipse key={`c${k}`} cx={HX} cy={256 + k * 22} rx={k % 2 ? 5 : 10} ry={14} fill="none" stroke={C.brass} strokeWidth={3.5} />)}
            <BrassHook x={HX} y={HY} s={1.2} swing={pageSwing * 0.6 + tick * 4} glint={Math.max(0, tick)} />
          </g>
          {/* step two: a dashed ghost page on the wall, not hung, not there yet */}
          {two > 0.01 && (
            <g transform={`translate(790 ${HY + 40}) scale(${PG * (0.94 + 0.06 * two)})`} opacity={Math.min(1, two * 1.6)}>
              <path d={twoPath} fill={C.cream} opacity={0.22 * two} />
              <path d={twoPath} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="18 12" strokeDashoffset={march} pathLength={1560}
                strokeLinejoin="round" style={{strokeDasharray: `${18 * two} ${12 + 18 * (1 - two)}`}} />
              <g opacity={twoText * copy}>
                <text x={0} y={124} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}>STEP TWO</text>
                <text x={0} y={198} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={58} fill={C.oxblood}>ABOUT $7M</text>
                <text x={0} y={248} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={36} fill={INK}>ESTIMATE</text>
                <path d="M-196,282 H196" stroke={INK} strokeWidth={3} strokeDasharray="10 8" opacity={0.7} />
                <text x={0} y={326} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={21} fill={INK}>PER ALASKA'S NEWS SOURCE</text>
              </g>
            </g>
          )}
          {/* the torn page with a brass grommet drifts in and catches on the hook */}
          <g transform={`translate(${interpolate(pageIn, [0, 1], [760, HX + 34])} ${interpolate(pageIn, [0, 1], [-160, HY + 60])}) rotate(${(1 - pageIn) * 28 + pageSwing * (1 - 0.35 * settle)}) scale(${PG})`} opacity={pageIn > 0.01 ? 1 : 0}>
            <path d="M-210,0 L210,0 L210,360 L-210,360 Z" fill={C.cream} stroke={INK} strokeWidth={4} />
            <path d={`M-210,0 ${Array.from({length: 14}).map((_, k) => `L${-210 + k * 30 + 15},${(k % 2) * 8 + 2}`).join(' ')} L210,0`} fill="none" stroke={INK} strokeWidth={3} />
            <path d="M-210,280 H210 V360 H-210 Z" fill={C.manila} opacity={0.75} />
            <circle cx={0} cy={26} r={15} fill={C.brass} stroke={INK} strokeWidth={4} /><circle cx={0} cy={26} r={6} fill={C.saffronD} stroke={INK} strokeWidth={2} />
            <g opacity={copy}>
              <text x={0} y={140} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={50} fill={INK}>STEP ONE</text>
              <text x={0} y={210} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={36} fill={INK}>MOSTLY RESEARCH</text>
              <text x={0} y={328} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={19} fill={INK}>PER ALASKA'S NEWS SOURCE · AUGUST</text>
            </g>
          </g>
        </g>
        <g transform={`translate(0 ${roomUp})`}>
        <ContactShadow cx={S7_SCALE.x} cy={S7_SCALE.y + 6} rx={240} ry={30} opacity={0.35} />
        <g transform={`translate(${S7_SCALE.x} ${S7_SCALE.y}) scale(${breath}) translate(${-S7_SCALE.x} ${-S7_SCALE.y})`}>
        <ScalePans x={S7_SCALE.x} y={S7_SCALE.y} s={S7_SCALE.s} tilt={tilt} f={f} build="arched" metal="copper" arm={S7_SCALE.arm} persp={0.4}
          face={{emotion: f < b21 + 4 ? 'worried' : f < bTwo ? 'grateful' : 'curious', look, blink: blinkNow}} cues={[b21 + 4, b22 - 20, bTwo]} toward={[1, 0, 1]} seed={8}
          left={<Genset f={f} x={0} y={0} scale={0.4} puff={0.6} />}
          right={<Houses lit={1} f={f} />}
          onBeam={<g transform="translate(150 18)"><BrassWeight x={0} y={0} w={56} tint={C.iron} band={C.copper} /></g>} />
        </g>
        <g transform={`translate(${g.left.x + 70 * S7_SCALE.s} ${g.left.y + 130 * S7_SCALE.s})`}>
          <HangTag text="GOAL · LESS DIESEL · PER UAF" lines={['GOAL · LESS DIESEL', 'PER UAF']} size={30} padY={8} tone="bone" f={f} border="dashed" borderColor={C.ink} string={INK} drop={40} atX={g.left.x + 70 * S7_SCALE.s} sway={1.5} />
        </g>
        <g transform={`translate(${(1 - handIn) * 720} ${(1 - handIn) * 260})`}>
          <Hand f={f} x={palm.x} y={palm.y - 14} s={1.25} grip="palm" cues={[b21 + 4]} skin={C.glove} sleeve={C.ochre} cuff={C.oxblood} fold rimColor={C.rim} arm={560} seed={5} glove={C.ochreD} />
        </g>
        </g>
      </g>
    </SVG>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7];

type Beat = {id: number; at: number; label: string};
const Shot: React.FC<{n: number; from: number; dur: number; beats: Beat[]; kicks: number[]; end?: number}> = ({n, from, dur, beats, kicks, end}) => {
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
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f), end: end ?? dur};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1229Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1229Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1229: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 7.33, 12.03, 21.43, 25.4, 32.77, 36.47, 44.57].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.saffron}}>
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
              backdropDim={0.5} bloom={false} markFill={C.brassL} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H;
