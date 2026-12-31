import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Brack, BRACK, CYAN, PendingMark} from './lib/vision';
import {TopPolarBear} from './lib/fauna';
import {SatelliteEye} from './lib/sensors';
import {MouseCursor, MouseHand, mousePath, cursorAt, mouseClick} from './lib/mousehand';
import {HeldTravel} from './lib/heldidle';
import {ContactShadow} from './lib/lighting';
import {IDS} from './Ep1230Ids';

// Every Bear in a Box, 2026-12-30. Phase 5 step 3a, THE ROUGH CUT (breadth-first): every shot present at its real
// time from the real take, crude staging. Worlds: the satellite's top-down coast tile (S1, S4, S6), orbit (S2), a
// steel inspection frame on a slate panel (S3), an analyst's monitor desk (S5). Hero: lib Brack (vision.tsx).
// Keys are authoring keys (Ep1230Ids).
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  tundra: '#A3A05E', tundraD: '#7C7A42', tundraL: '#CBC78A', sand: '#D8C7A0', sandD: '#B9A77E', sea: '#2E5E63', seaD: '#1E4246', seaL: '#4F8A8C',
  indigo: '#1E2440', indigoD: '#141830', indigoL: '#34406A', limb: '#8FC6C2', slate: '#46525C', slateD: '#333C44', gun: '#2B2E31', gunL: '#4A4F55',
  amber: '#FFB02E', oatmeal: '#D3C8B0', cream: '#FBF3DE', ink: '#14181F', ash: '#5F6369', lamp: '#FFD98A', rim: '#FFF3D6', umber: '#3B2318',
};
const INK = C.ink;
const STAT = '100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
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
({text, sub, subSize = 24, x = 540, y, size = 30, p = 1, tone = 'cream', rot = 0}) => {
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
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} stroke={fg === INK ? INK : C.rim} strokeWidth={4} />
      {lines.map((l, i) => {
        const row = sz(i) + 16;
        const ty = acc + row / 2 + sz(i) * 0.36;
        acc += row;
        return <text key={i} x={0} y={ty} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={sz(i)} letterSpacing={1.5} fill={fg}>{l}</text>;
      })}
    </g>
  );
};

// ================================================================== the coast tile (the satellite's own view)
/** a featureless summer Beaufort Sea coast: slate-teal sea at the top, a sand shore, khaki-olive tundra, seeded grain */
const CoastTile: React.FC<{x?: number; y?: number; w?: number; h?: number; seed?: number; f: number; shore?: number}> = ({x = 0, y = 0, w = W, h = H, seed = 1, f, shore = 0.26}) => {
  const id = `coast${seed}${w}`;
  const pts = Array.from({length: 13}, (_, i) => {
    const u = i / 12;
    return [u * w, h * (shore + 0.05 * Math.sin(u * 6.3 + seed) + 0.03 * Math.sin(u * 15 + seed * 2))];
  });
  const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}><rect x={0} y={0} width={w} height={h} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect data-band="ok" x={0} y={0} width={w} height={h} fill={C.tundra} />
        {Array.from({length: 70}).map((_, i) => (
          <ellipse key={i} cx={hash(i + seed * 31) * w} cy={hash(i * 2.3 + seed) * h} rx={14 + 40 * hash(i + 7)} ry={8 + 20 * hash(i + 3)}
            fill={i % 3 ? C.tundraD : C.tundraL} opacity={0.18 + 0.14 * hash(i + 11)} />
        ))}
        {[0.45, 0.62, 0.8].map((v, i) => (
          <path key={i} d={`M0,${h * v} C${w * 0.3},${h * (v - 0.04)} ${w * 0.6},${h * (v + 0.05)} ${w},${h * (v - 0.02)}`} fill="none" stroke={C.tundraD} strokeWidth={3} opacity={0.35} />
        ))}
        <path d={`${line} L${w},0 L0,0 Z`} transform={`translate(0 ${h * 0.03})`} fill={C.sand} />
        <path d={`${line} L${w},0 L0,0 Z`} fill={C.sea} stroke={C.sandD} strokeWidth={3} />
        {Array.from({length: 6}).map((_, i) => (
          <path key={i} d={`M${(hash(i + seed) * w + f * 0.4) % w},${h * (0.06 + i * 0.035)} q30,-6 60,0`} stroke={C.seaL} strokeWidth={3} fill="none" opacity={0.5} />
        ))}
      </g>
      <rect x={0} y={0} width={w} height={h} fill="none" stroke={INK} strokeWidth={w < W ? 6 : 0} />
    </g>
  );
};

/** the box layout: every bear in a box, about two in three boxes on plain coast */
type Bx = {x: number; y: number; w: number; h: number; bear: boolean; seed: number};
const field = (n: number, bears: number, seed: number, x0 = 80, y0 = 560, w = 920, h = 680): Bx[] =>
  Array.from({length: n}).map((_, i) => {
    const gx = i % 4, gy = Math.floor(i / 4), rows = Math.ceil(n / 4);
    return {
      x: x0 + (gx + 0.5) * (w / 4) + (hash(i + seed) - 0.5) * 70,
      y: y0 + (gy + 0.5) * (h / rows) + (hash(i * 3 + seed) - 0.5) * 50,
      w: 120 + 30 * hash(i + 5), h: 100 + 24 * hash(i + 9), bear: i % 3 === 1 && Math.floor(i / 3) < bears, seed: i,
    };
  });

// ================================================================== S1, the cold open: every bear in a box
const S1_BEAR = {x: 540, y: 820};
// seven popcorn boxes, two around a bear, plus the hero box: 3 in 8 lit around a bear, the board's about 1 in 3. Every box
// sits inside the camera's end framing (cam 1.67 about y820) and clear of the hero box and the plate (screen y < 1150).
const S1_FIELD: Bx[] = ([[300, 590, false], [480, 600, true], [680, 580, false], [790, 760, false], [295, 770, false], [330, 950, true], [760, 940, false]] as [number, number, boolean][])
  .map(([x, y, bear], i) => ({x, y, w: 132 + 14 * hash(i + 5), h: 108 + 10 * hash(i + 9), bear, seed: i}));
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const drop = easeIO(f, 0, 24);
  const cam = 0.95 + 0.6 * drop + 0.12 * easeIO(f, 24, p.dur - 24);
  const lock = ease(f, b(2) - 6, 12);
  const sq = 0.6 * ring(f, b(2) + 4, 9, 2.2);
  // the head-roll: up to a full-face stare, a 4 frame hold, then one slow blink (the head dips a hair as the eyes close)
  const blinkS = f > b(4) + 20 && f < b(4) + 29 ? Math.sin(((f - b(4) - 20) / 9) * Math.PI) : 0;
  const lift = easeIO(f, b(4), 12) * (1 - 0.75 * blinkS) + 0.12 * ring(f, b(4) + 12, 5, 1.4);
  return (
    <SVG>
      <g transform={`translate(540 ${S1_BEAR.y}) scale(${cam}) translate(-540 ${-S1_BEAR.y})`}>
        <HeldTravel f={f} x={0} y={0} w={W} h={H} mode="shadow" seed={1}><CoastTile f={f} seed={2} /></HeldTravel>
        {S1_FIELD.map((bx, i) => bx.bear ? <TopPolarBear key={`b${i}`} x={bx.x} y={bx.y} f={f} scale={0.5} heading={hash(i) * 80 - 40} seed={i} /> : null)}
        <TopPolarBear x={S1_BEAR.x} y={S1_BEAR.y} f={f} scale={1.3} heading={-20 + 20 * easeIO(f, b(4), 12)} headLift={lift} />
        {S1_FIELD.map((bx, i) => {
          const at = b(3) + i * 3;
          const k = ease(f, at, 10);
          if (k <= 0.01) return null;
          const blink = !bx.bear && f > b(4) && f < b(4) + 6 + i;
          return <Brack key={i} x={bx.x} y={bx.y} w={bx.w * 0.62} h={bx.h * 0.62} f={f} lock={k} squash={0.5 * ring(f, at + 6, 8, 2)} emotion={blink ? 'blink' : 'proud'} seed={i} stroke={5} op={k} cues={[at + 6, b(4)]} toward={[0, 1]} />;
        })}
        {f >= b(2) - 8 && <Brack x={S1_BEAR.x} y={S1_BEAR.y - 4} w={190} h={210} f={f} lock={lock} squash={sq} emotion={f > b(4) ? 'eager' : 'proud'} stroke={10} cues={[b(2) + 6, b(4)]} toward={[1, -1]} />}
      </g>
      {/* the scanline the camera drops through */}
      {f < 26 && <rect x={0} y={-40 + f * 80} width={W} height={6} fill={CYAN} opacity={0.8 * (1 - f / 26)} />}
      <Plate text={STAT} y={1240} size={27} p={1} />
    </SVG>
  );
};

// ================================================================== S2, orbit
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const rise = easeIO(f, 0, 22);
  const truck = -60 * easeIO(f, 22, p.dur - 22);
  const cone = ease(f, b(6), 8) * (1 - 0.4 * easeIO(f, b(8), 20));
  const iris = easeIO(f, b(8), 20);
  // THE GRAPHIC MATCH (round 1): the camera pushes into the lens through b8, a square cyan aperture locks around it, then
  // over the last 22 frames the aperture opens onto S3's validation print, edges landing on the print's frame-0 rectangle
  const lens = {x: 540 + 30 * Math.sin(f / 50), y: 679};
  const zoom = 1 + 1.3 * easeIO(f, b(8) + 6, p.dur - b(8) - 30);
  const sqOn = ease(f, b(8) + 24, 10);
  const op = easeIO(f, p.dur - 23, 22);
  const T = {x0: 85, y0: 649, x1: 531, y1: 1140};
  const half = 24 + 6 * Math.sin(f / 4) * (1 - op);
  const ax0 = lens.x - half + (T.x0 - lens.x + half) * op, ax1 = lens.x + half + (T.x1 - lens.x - half) * op;
  const ay0 = lens.y - half + (T.y0 - lens.y + half) * op, ay1 = lens.y + half + (T.y1 - lens.y - half) * op;
  return (
    <SVG>
      <g transform={`translate(${lens.x} ${lens.y}) scale(${zoom}) translate(${-lens.x} ${-lens.y})`}>
      <rect data-band="ok" x={-200} y={-200} width={W + 400} height={H + 400} fill={C.indigo} />
      {Array.from({length: 60}).map((_, i) => (
        <circle key={i} cx={hash(i) * W} cy={hash(i + 40) * 700} r={2 + 3 * hash(i + 3)} fill={C.rim} opacity={0.15 + 0.85 * (0.5 + 0.5 * Math.sin(f / 5 + i * 1.7))} />
      ))}
      <g transform={`translate(${truck} 0)`}>
        {/* the Earth: a limb arc at y720, Beaufort Sea down to a coast at about y1000, the tundra running out of the frame */}
        <defs>
          <clipPath id="s2earth"><circle cx={540} cy={720 + 1700} r={1700} /></clipPath>
          <filter id="s2atm" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={18} /></filter>
          <linearGradient id="s2term" x1="0" y1="0" x2="1" y2="0"><stop offset="0.55" stopColor={C.indigoD} stopOpacity={0} /><stop offset="1" stopColor={C.indigoD} stopOpacity={0.4} /></linearGradient>
          <linearGradient id="s2sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.seaL} /><stop offset="0.4" stopColor={C.sea} /><stop offset="1" stopColor={C.seaD} /></linearGradient>
        </defs>
        <circle cx={540} cy={720 + 1700} r={1720} fill="none" stroke={C.limb} strokeWidth={46} opacity={0.55} filter="url(#s2atm)" />
        <HeldTravel f={f} x={-400} y={680} w={1900} h={1300} mode="sweep" seed={7}>
        <g clipPath="url(#s2earth)">
          <rect data-band="ok" x={-400} y={680} width={1900} height={1300} fill="url(#s2sea)" /> {/* caption-band-ok */}
          {Array.from({length: 8}).map((_, i) => (
            <path key={i} d={`M${-300 + ((i * 260 + f * 0.6) % 1800)},${760 + i * 26} q60,-8 120,0`} stroke={C.limb} strokeWidth={3} fill="none" opacity={0.45} />
          ))}
          <path d="M-400,1040 C-100,1000 120,1060 360,1010 C560,970 760,1030 980,985 C1160,950 1340,1000 1500,975 L1500,2000 L-400,2000 Z" transform="translate(0 16)" fill={C.sand} />
          <path data-band="ok" d="M-400,1040 C-100,1000 120,1060 360,1010 C560,970 760,1030 980,985 C1160,950 1340,1000 1500,975 L1500,2000 L-400,2000 Z" fill={C.tundra} stroke={C.sandD} strokeWidth={5} />
          {Array.from({length: 40}).map((_, i) => (
            <ellipse key={i} cx={-300 + hash(i + 5) * 1800} cy={1090 + hash(i * 1.7) * 820} rx={20 + 50 * hash(i + 2)} ry={8 + 18 * hash(i + 9)} fill={i % 3 ? C.tundraD : C.tundraL} opacity={0.22} />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M-400,${1250 + i * 190} C200,${1210 + i * 190} 600,${1300 + i * 190} 1500,${1230 + i * 190}`} stroke={C.tundraD} strokeWidth={4} fill="none" opacity={0.35} />
          ))}
          {/* the coastal plain's thaw lakes and one braided river running to the sea */}
          {Array.from({length: 22}).map((_, i) => {
            const lx = -250 + hash(i * 3.1 + 2) * 1700, ly = 1120 + hash(i * 5.3 + 1) * 760, r = 14 + 34 * hash(i + 21);
            return <ellipse key={`l${i}`} cx={lx} cy={ly} rx={r * 1.5} ry={r} transform={`rotate(${-20 + 40 * hash(i)} ${lx} ${ly})`} fill={C.sea} stroke={C.tundraL} strokeWidth={3} opacity={0.85} />;
          })}
          <path d="M420,1960 C470,1760 360,1620 450,1460 C520,1330 430,1200 500,1030" fill="none" stroke={C.tundraL} strokeWidth={16} opacity={0.7} />
          <path d="M420,1960 C470,1760 360,1620 450,1460 C520,1330 430,1200 500,1030" fill="none" stroke={C.seaL} strokeWidth={8} />
          {/* cloud wisps drifting across the coast under the satellite */}
          {Array.from({length: 4}).map((_, i) => (
            <ellipse key={i} cx={((i * 420 + f * (4 + 1.2 * i)) % 1900) - 400} cy={860 + i * 150} rx={260} ry={40} fill={C.rim} opacity={0.55} filter="url(#s2atm)" />
          ))}
          {/* the terminator: night falling off the right of the frame */}
          <rect data-band="ok" x={-400} y={680} width={1900} height={1300} fill="url(#s2term)" />
        </g>
        </HeldTravel>
        <circle cx={540} cy={720 + 1700} r={1700} fill="none" stroke={C.limb} strokeWidth={8} />
        {/* box glints after the shutter */}
        {Array.from({length: 14}).map((_, i) => {
          const at = b(6) + 6 + i * 2;
          const k = ease(f, at, 6);
          const gx = 60 + i * 72, gy = 1040 + 25 * Math.sin(i * 0.9) + 30 * hash(i);
          return k > 0.01 ? <rect key={i} x={gx - 7} y={gy - 6} width={14} height={12} fill="none" stroke={CYAN} strokeWidth={2.5} opacity={k * (0.6 + 0.4 * Math.sin(f / 5 + i))} /> : null;
        })}
        {/* three sites, no labels */}
        {[0, 1, 2].map((i) => {
          const at = b(7) + [0, 16, 33][i];
          const k = ease(f, at, 10);
          const cx = [300, 540, 780][i], cy = [1070, 1040, 1060][i];
          return k > 0.01 ? (
            <g key={i}>
              <circle cx={cx} cy={cy} r={44 * k} fill="none" stroke={INK} strokeWidth={7} opacity={k} />
              <circle cx={cx} cy={cy} r={44 * k} fill="none" stroke={C.cream} strokeWidth={4} opacity={k} />
              <circle cx={cx} cy={cy} r={44 + 20 * clamp01((f - at - 6) / 16)} fill="none" stroke={C.cream} strokeWidth={4} opacity={f > at + 6 ? 0.75 * (1 - clamp01((f - at - 6) / 16)) : 0} />
            </g>
          ) : null;
        })}
      </g>
      {/* the tile the camera rose off, shrinking into the coast */}
      {rise < 0.99 && (
        <g opacity={clamp01(1 - 1.6 * rise)} transform={`translate(540 1040) scale(${1 - 0.96 * rise}) translate(-540 -960)`}>
          <CoastTile f={f} seed={2} />
        </g>
      )}
      {/* a cloud wisp crossing the handoff, so the shrinking tile reads as terrain receding, not a card */}
      {rise > 0.05 && rise < 0.98 && <ellipse cx={540 - 300 + 600 * rise} cy={1040} rx={520} ry={150} fill={C.rim} opacity={0.6 * Math.sin(Math.PI * rise)} filter="url(#s2atm)" />}
      <g transform={`translate(0 ${(1 - rise) * -500})`}>
        <SatelliteEye x={lens.x} y={560} scale={1.7} f={f} scanCone={cone} lensGlow={0.4 + 0.5 * cone + 0.4 * iris} lensColor={CYAN} dishColor={C.gun} coneColor={CYAN} />
      </g>
      </g>
      {/* the square aperture: slate closes in around it, the print's coast fills it, its cream border lands on S3's print */}
      {sqOn > 0.01 && (
        <g>
          {op > 0.01 && <path d={`M-10,-10 H1090 V1930 H-10 Z M${ax0},${ay0} V${ay1} H${ax1} V${ay0} Z`} fill={C.slate} fillRule="evenodd" opacity={Math.min(1, op * 1.6)} />}
          {/* S3's steel frame and its dark window resolve around the aperture, at their frame-0 screen rectangles */}
          {op > 0.4 && (
            <path d={`M25,566 H1057 V1350 H25 Z M${ax0},${ay0} V${ay1} H${ax1} V${ay0} Z`} fill="#9AA0A6" stroke={INK} strokeWidth={6} fillRule="evenodd" opacity={clamp01((op - 0.4) / 0.5)} />
          )}
          {op > 0.4 && (
            <path d={`M61,622 H1019 V1160 H61 Z M${ax0 - 6},${ay0 - 6} V${ay1 + 6} H${ax1 + 6} V${ay0 - 6} Z`} fill="#3B4249" fillRule="evenodd" opacity={clamp01((op - 0.4) / 0.5)} />
          )}
          {op > 0.2 && (
            <g opacity={clamp01((op - 0.2) / 0.5)}>
              <svg x={ax0} y={ay0} width={Math.max(1, ax1 - ax0)} height={Math.max(1, ay1 - ay0)} viewBox="0 0 446 491" preserveAspectRatio="none">
                <rect x={0} y={0} width={446} height={491} fill="#F2EEE4" />
                <CoastTile x={6} y={6} w={434} h={448} seed={7} f={f} shore={0.2} />
              </svg>
            </g>
          )}
          <rect x={ax0} y={ay0} width={ax1 - ax0} height={ay1 - ay0} fill="none" stroke={INK} strokeWidth={4 + 3 * (1 - op)} />
          {[[ax0, ay0, 0], [ax1, ay0, 90], [ax1, ay1, 180], [ax0, ay1, 270]].map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} opacity={sqOn * (1 - op)}>
              <path d="M0,22 L0,0 L22,0" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
              <path d="M0,22 L0,0 L22,0" fill="none" stroke={CYAN} strokeWidth={6} strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
      <Plate text="TESTED · SATELLITE + DEEP LEARNING" sub="POLAR BEARS ON LAND · USGS STUDY" y={1225} size={28} subSize={24} p={Math.min(ease(f, 4, 10), 1 - easeIO(f, b(7) - 6, 6))} /> {/* plate-overlap-ok: sequenced, retires before the next lands */}
      <Plate text="THREE SITES · BEAUFORT SEA COAST · PER USGS" y={1240} size={26} p={Math.min(ease(f, b(7), 10), 1 - easeIO(f, b(8) - 6, 6))} /> {/* plate-overlap-ok: sequenced */}
      <Plate text="MARINE MAMMAL SCIENCE · OCTOBER 8TH" y={1240} size={26} p={ease(f, b(8), 10)} />
    </SVG>
  );
};

// ================================================================== S3, the inspection frame (a different measure)
// Board: nickel-steel frame x80 to 1000 y600 to 1180 (its bottom rail carries the plate), the validation print x140 to 520
// y680 to 1100 with Brack small on its corner, the tape case at x560, the new-imagery tile x620 to 980 y680 to 1100 with its
// own ruler. The tape's 16 px ticks never meet the ruler's 23 px ticks. Snap back on 'measure'.
const NK = {steel: '#9AA0A6', steelD: '#6E747A', steelL: '#C4C9CE', blade: '#D7DAD3'};
const S3_FIELD = field(6, 2, 11, 0, 0, 380, 420);
const NickelTape: React.FC<{f: number; x: number; y: number; len: number; jolt?: number}> = ({f, x, y, len, jolt = 0}) => {
  const L = Math.max(24, len);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={L / 2} cy={34} rx={L / 2 + 40} ry={8} opacity={0.35} />
      <rect x={0} y={-12} width={L} height={24} fill={NK.blade} stroke={INK} strokeWidth={3.5} />
      <rect x={0} y={-12} width={L} height={5} fill="#FFFFFF" opacity={0.5} />
      {Array.from({length: Math.floor(L / 16)}, (_, i) => <path key={i} d={`M ${i * 16 + 8} -12 l 0 ${i % 5 === 4 ? 14 : 8}`} stroke={INK} strokeWidth={2} />)}
      {L > 120 && <g><path d="M120,-18 L120,18" stroke={INK} strokeWidth={6} /><text x={120} y={-26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>90</text></g>}
      {/* the pull tab, graphite, hooked down over the blade end */}
      <path d={`M ${L - 4} -22 L ${L + 10} -22 L ${L + 10} 22 L ${L - 4} 22`} fill={C.gun} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {/* the case, nickel, a belt clip and a centre screw */}
      <g transform={`translate(-46 0) rotate(${-14 * jolt})`}>
        <rect x={-46} y={-46} width={92} height={92} rx={22} fill={NK.steel} stroke={INK} strokeWidth={5} />
        <path d="M-36,-30 Q-30,-40 -16,-40" stroke={NK.steelL} strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M30,40 Q42,34 42,18" stroke={NK.steelD} strokeWidth={7} fill="none" strokeLinecap="round" />
        <circle r={20} fill={NK.steelD} stroke={INK} strokeWidth={4} />
        <path d={`M 0 0 L ${14 * Math.cos(f / 8 + jolt * 9)} ${14 * Math.sin(f / 8 + jolt * 9)}`} stroke={INK} strokeWidth={3} />
        <rect x={40} y={-16} width={10} height={32} rx={3} fill={C.gun} stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const snapAt = b(10) + 46;
  // the camera: frame 0 holds the S2 aperture's rectangle (1.12 about the frame centre), trucks in on the print and tape,
  // then pushes onto the tape and the new tile's ruler so the mismatched ticks fill the frame, and backs off after the snap
  const k1 = easeIO(f, 8, 60), k2 = easeIO(f, b(10) - 24, 32), k3 = easeIO(f, snapAt + 6, 26);
  const push = 1.12 + 0.16 * k1 + 0.6 * k2 - 0.62 * k3;
  const camX = 540 + 20 * k1 + 220 * k2 - 230 * k3, camY = 880 + 20 * k1 + 150 * k2 - 150 * k3;
  const lunge = ease(f, b(9) + 22, 9) * (1 - ease(f, b(9) + 36, 14));
  const toTab = easeIO(f, b(10) - 22, 20);
  const drag = easeIO(f, b(10) + 2, 24);
  const snap = f < snapAt ? 0 : clamp01((f - snapAt) / 5);
  const len = 30 + 340 * drag * (1 - snap);
  const jolt = ring(f, snapAt + 4, 6, 1.6);
  const tabX = 560 + len;
  // Brack: on the print's corner, then at the pull tab, then flung back to the print by the snap
  const home = {x: 455, y: 975};
  const bx0 = home.x + (tabX - 52 - home.x) * toTab;
  const by0 = home.y + (1040 - home.y) * toTab;
  const fling = snap > 0 ? easeIO(f, snapAt, 10) : 0;
  const bx = bx0 + (home.x - bx0) * fling - 30 * lunge, by = by0 + (home.y - by0) * fling + 36 * lunge - 60 * Math.sin(Math.PI * fling);
  const emo = f > snapAt ? 'sweat' : f > b(10) - 22 ? 'eager' : f > b(9) + 36 ? 'innocent' : 'eager';
  return (
    <SVG>
      <defs>
        <linearGradient id="s3rake" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF4DC" stopOpacity={0.32} /><stop offset="0.55" stopColor="#FFF4DC" stopOpacity={0} /><stop offset="1" stopColor={INK} stopOpacity={0.25} /></linearGradient>
        <linearGradient id="s3steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={NK.steelL} /><stop offset="0.5" stopColor={NK.steel} /><stop offset="1" stopColor={NK.steelD} /></linearGradient>
      </defs>
      <HeldTravel f={f} x={0} y={0} w={W} h={H} mode="sweep" seed={2}><rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.slate} /></HeldTravel>
      <g transform={`translate(540 880) scale(${push}) translate(${-camX} ${-camY})`}>
        {/* the slate panel: seams and bolts */}
        {[-200, 380, 1420].map((y, i) => <path key={i} d={`M-200,${y} H1400`} stroke={C.slateD} strokeWidth={5} />)}
        {[-120, 1300].map((x, i) => <path key={i} d={`M${x},-200 V2200`} stroke={C.slateD} strokeWidth={5} />)}
        {Array.from({length: 8}).map((_, i) => <circle key={i} cx={[-80, 1260][i % 2]} cy={160 + Math.floor(i / 2) * 460} r={9} fill={C.slateD} stroke={INK} strokeWidth={3} />)}
        <ellipse cx={300} cy={560} rx={900} ry={700} fill="#FFF4DC" opacity={0.07} />
        {/* the raking key's own lamp: a nickel arm off the panel, its head aimed down-right at the print */}
        <g>
          <path d={`M${130 + 900 * 0},${520} L360,330`} stroke="#FFF4DC" strokeWidth={0} />
          <path d="M150,660 L300,600 L560,1000 L120,1000 Z" fill="#FFF4DC" opacity={0.05 + 0.015 * Math.sin(f / 11)} />
          <rect x={-40} y={300} width={70} height={46} rx={8} fill="url(#s3steel)" stroke={INK} strokeWidth={5} />
          <path d="M20,322 L170,420" stroke={INK} strokeWidth={16} strokeLinecap="round" />
          <path d="M20,322 L170,420" stroke={NK.steel} strokeWidth={9} strokeLinecap="round" />
          <circle cx={170} cy={420} r={14} fill={NK.steelD} stroke={INK} strokeWidth={4} />
          <g transform={`rotate(${32 + 1.5 * Math.sin(f / 23)} 170 420)`}>
            <path d="M160,404 L270,404 L300,480 L130,480 Z" fill={C.gun} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M172,412 L262,412" stroke={C.gunL} strokeWidth={5} strokeLinecap="round" />
            <ellipse cx={215} cy={480} rx={85} ry={14} fill="#FFF4DC" stroke={INK} strokeWidth={4} />
          </g>
        </g>
        {/* the steel inspection frame, its bottom rail wide enough to carry the plate */}
        <ContactShadow cx={548} cy={1318} rx={500} ry={18} opacity={0.45} />
        <rect x={90} y={612} width={920} height={700} rx={12} fill={INK} opacity={0.3} />
        <rect x={80} y={600} width={920} height={700} rx={12} fill="url(#s3steel)" stroke={INK} strokeWidth={6} />
        <rect x={112} y={650} width={856} height={480} rx={4} fill="#3B4249" stroke={INK} strokeWidth={4} />
        {[[100, 620], [980, 620], [100, 1280], [980, 1280]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill={NK.steelD} stroke={INK} strokeWidth={2.5} />)}
        <path d="M92,612 H988" stroke="#FFF8E8" strokeWidth={4} opacity={0.8} />
        {/* the validation print, clipped by two steel clips */}
        <rect x={146} y={686} width={380} height={420} fill={INK} opacity={0.35} />
        <rect x={134} y={674} width={398} height={438} fill="#F2EEE4" stroke={INK} strokeWidth={4} />
        <HeldTravel f={f} x={140} y={680} w={386} h={400} mode="shadow" seed={3}><CoastTile x={140} y={680} w={386} h={400} seed={7} f={f} shore={0.2} /></HeldTravel>
        <g transform="translate(143 690)">
          {S3_FIELD.map((q, i) => (
            <g key={i}>
              {q.bear && <TopPolarBear x={q.x} y={q.y + 40} f={f} scale={0.42} seed={i} shadow={0.6} />}
              <Brack x={q.x} y={q.y + 40} w={q.w * 0.55} h={q.h * 0.55} f={f} face={false} stroke={4} seed={i} cues={[b(9) + 22 + i * 3]} toward={[1]} />
            </g>
          ))}
        </g>
        {/* the new-imagery tile, its own ruler under it */}
        <rect x={632} y={686} width={360} height={420} fill={INK} opacity={0.35} />
        <rect x={614} y={674} width={372} height={438} fill="#F2EEE4" stroke={INK} strokeWidth={4} />
        <HeldTravel f={f} x={620} y={680} w={360} h={340} mode="shadow" seed={8} from="right"><CoastTile x={620} y={680} w={360} h={340} seed={13} f={f} shore={0.28} /></HeldTravel>
        <rect x={620} y={1020} width={360} height={86} fill={C.oatmeal} stroke={INK} strokeWidth={3} />
        {Array.from({length: 16}).map((_, i) => <path key={i} d={`M${632 + i * 23},1106 v${i % 4 ? -12 : -24}`} stroke={INK} strokeWidth={2.5} />)}
        {[[350, 674], [810, 674]].map(([x, y], i) => (
          <g key={i}><rect x={x - 26} y={y - 22} width={52} height={34} rx={5} fill="url(#s3steel)" stroke={INK} strokeWidth={4} /><circle cx={x} cy={y - 5} r={5} fill={NK.steelD} /></g>
        ))}
        {/* the raking key over the whole frame */}
        <rect x={80} y={600} width={920} height={700} rx={12} fill="url(#s3rake)" />
        <rect x={150} y={1084} width={86} height={22} rx={3} fill={INK} />
        <text x={193} y={1101} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={C.cream}>USGS</text>
        {/* a steel ledge under the frame: a loupe and a stack of prints waiting */}
        <rect x={60} y={1640} width={960} height={36} rx={6} fill="url(#s3steel)" stroke={INK} strokeWidth={5} />
        <ContactShadow cx={540} cy={1690} rx={480} ry={14} opacity={0.4} />
        {[0, 1, 2].map((i) => <rect key={i} x={140 + i * 8} y={1560 - i * 14} width={300} height={80} fill={['#E4DED0', '#ECE6D8', '#F2EEE4'][i]} stroke={INK} strokeWidth={4} transform={`rotate(${-2 + i * 2} 290 1600)`} />)}
        <g transform="translate(760 1580)">
          <ContactShadow cx={0} cy={58} rx={90} ry={10} opacity={0.45} />
          <path d="M-60,56 L-40,-30 L40,-30 L60,56 Z" fill={C.gun} stroke={INK} strokeWidth={5} />
          <ellipse cx={0} cy={-30} rx={44} ry={14} fill="#BFE6EE" stroke={INK} strokeWidth={5} opacity={0.9} />
          <path d="M-40,40 L-26,-20" stroke={C.gunL} strokeWidth={6} strokeLinecap="round" />
        </g>
        {/* the tape, and Brack nearly boxing the chip, then pinching the tab */}
        <NickelTape f={f} x={606} y={1040} len={len} jolt={jolt} />
        <g transform={`rotate(${f > snapAt ? -20 * Math.sin(Math.PI * fling) : 0} ${bx} ${by})`}>
          <Brack x={bx} y={by} w={104} h={84} f={f} emotion={emo as 'eager'} squash={0.6 * lunge + (toTab > 0.95 && f < snapAt ? 0.35 + 0.1 * Math.sin(f / 3) : 0) + 0.5 * jolt}
            stroke={6} cues={[b(9) + 22, snapAt]} toward={[-1, -1]} />
        </g>
      </g>
      <Plate text="90% AVERAGE PRECISION" sub="VALIDATION · PLEIADES NEO · PER USGS" y={1240} size={30} p={ease(f, 0, 10)} />
    </SVG>
  );
};

// ================================================================== S4, the new tile fills and greys
// three bears each in a lit box (board centred), seven empty boxes on tundra and sand, never on the sea: 3 of 10 stay lit
const S4_BOXES: {x: number; y: number; w: number; h: number; bear: boolean}[] = [
  {x: 560, y: 1040, w: 200, h: 170, bear: true}, {x: 260, y: 800, w: 170, h: 150, bear: true}, {x: 820, y: 760, w: 170, h: 150, bear: true},
  {x: 150, y: 1000, w: 150, h: 120, bear: false}, {x: 420, y: 640, w: 150, h: 120, bear: false}, {x: 640, y: 830, w: 140, h: 120, bear: false},
  {x: 955, y: 925, w: 140, h: 130, bear: false}, {x: 800, y: 1050, w: 150, h: 110, bear: false}, {x: 320, y: 1040, w: 140, h: 110, bear: false},
  {x: 900, y: 600, w: 130, h: 110, bear: false},
];
const STAT_ADV = 27 * 0.602 + 1.5;
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // the slam: a slide shoved into a projector gate, hard from the right with one overshoot
  // lands on frame 5 (frame 751 of the cut), so from frame 752 on nothing of the S3 inspection frame shows
  const slide = f < 5 ? 1100 * (1 - Easing.in(Easing.quad)(f / 5)) : -26 * ring(f, 5, 4, 1.4);
  // the camera pull-out at the end re-lights the field: the wilt was the preview, the person still has to check every box
  const relight = easeIO(f, p.dur - 14, 12);
  const cam = 1 - 0.07 * easeIO(f, b(13), p.dur - b(13));
  const hero = S4_BOXES[0];
  const chipX = 540 - (STAT.length * STAT_ADV) / 2 + '100% RECALL · '.length * STAT_ADV;
  const chipW = 13 * STAT_ADV;
  const pulse = ring(f, b(13) + 48, 6, 2.2);
  return (
    <SVG>
      {/* behind the slide for its first frames: the S3 steel frame on the slate panel, 90 plate already gone */}
      {f < 5 && (
        <g>
          <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.slate} />
          <rect x={80} y={600} width={920} height={580} rx={10} fill="#9AA0A6" stroke={INK} strokeWidth={6} />
          <rect x={110} y={630} width={860} height={520} fill="#6E747A" />
        </g>
      )}
      <g transform={`translate(${slide} 0)`}>
        <g transform={`translate(540 900) scale(${cam}) translate(-540 -900)`}>
          <HeldTravel f={f} x={-160} y={-160} w={W + 320} h={H + 320} mode="shadow" seed={4}><CoastTile x={-160} y={-160} w={W + 320} h={H + 320} f={f} seed={5} shore={0.2} /></HeldTravel>
          {/* cloud shadows drifting over the coast, so the held field breathes */}
          {[0, 1].map((i) => (
            <ellipse key={i} cx={-300 + ((f * (3 + i) + i * 700) % 1700)} cy={720 + i * 420} rx={300} ry={130} fill={INK} opacity={0.08} />
          ))}
          {S4_BOXES.map((bx, i) => bx.bear ? <TopPolarBear key={`b${i}`} x={bx.x} y={bx.y} f={f} scale={i ? 0.8 : 0.95} heading={[-20, 30, -45][i]} seed={i} /> : null)}
          {S4_BOXES.map((bx, i) => {
            // siblings fly off Brack's corners on b12, two of them bonking corners and springing apart
            const at = i === 0 ? 2 : b(12) + (i - 1) * 2;
            const k = i === 0 ? 1 : easeIO(f, at, 10);
            if (f < at && i) return null;
            const bonk = i === 4 || i === 5 ? (i === 4 ? -1 : 1) * 22 * ring(f, at + 10, 5, 1.6) : 0;
            const x = hero.x + (bx.x - hero.x) * k + bonk, y = hero.y + (bx.y - hero.y) * k;
            const ga = b(13) + Math.floor(hash(i * 7 + 3) * 34);
            const g = bx.bear ? 0 : easeIO(f, ga, 12) * (1 - relight);
            const sag = 14 * g;
            return <Brack key={i} x={x} y={y + sag} w={bx.w * (0.5 + 0.5 * k)} h={bx.h * (0.5 + 0.5 * k)} f={f} lock={i === 0 ? ease(f, 0, 8) : k} grey={g}
              emotion={g > 0.5 ? 'sheepish' : bx.bear && f > b(13) + 20 ? 'proud' : 'eager'} squash={0.5 * ring(f, at + 10, 6, 2) + (bx.bear ? 0.2 * pulse : 0)} seed={i} stroke={i === 0 ? 9 : 7}
              cues={i === 0 ? [b(12), b(13) + 30] : undefined} toward={i === 0 ? [1, -1] : undefined} />;
          })}
        </g>
        {/* speed streaks off the slide's trailing edge on the slam */}
        {f < 10 && Array.from({length: 7}).map((_, i) => (
          <rect key={i} x={W - 40 + 1100 * (1 - clamp01(f / 5))} y={300 + i * 210} width={260 * (1 - clamp01((f - 4) / 4))} height={6} fill={C.cream} opacity={0.6} />
        ))}
      </g>
      {/* one plate line: 100% RECALL · NEW IMAGERY on 'images', then the canonical stat plate on 'two', in the same slot */}
      <Plate text="100% RECALL · NEW IMAGERY" y={1240} size={27} p={Math.min(ease(f, b(12) + 4, 8), 1 - easeIO(f, b(13) - 5, 5))} /> {/* plate-overlap-ok: sequenced, retires before the next lands */}
      <Plate text={STAT} y={1240} size={27} p={ease(f, b(13), 8)} />
      {f > b(13) + 44 && (
        <g transform={`translate(${chipX + chipW / 2} 1240) scale(${1 + 0.06 * Math.abs(pulse)})`} opacity={clamp01(1 - (f - b(13) - 44) / 30)}>
          <rect x={-chipW / 2 - 10} y={-24} width={chipW + 20} height={48} rx={6} fill="none" stroke={INK} strokeWidth={4} />
        </g>
      )}
    </SVG>
  );
};

// ================================================================== S5, the analyst's desk (the human check, the fair case)
// Wide frame (art direction 0D round 2): screen x140 to 940, y560 to 1100 in a graphite bezel 24 px outside it, the dim
// olive-grey wall at x0 to 116, x964 to 1080 and y420 to 536, plates on the wall band, the oatmeal-sleeved hand and mouse at
// x700 to 1000 y1150 to 1325 under the desk lamp. Then the crane to the desk macro (b18) and the rack to Brack (b19).
const SCR = {x: 140, y: 560, w: 800, h: 540};
const S5_BRACK = {x: 400, y: 300, w: 210, h: 160};
/** screen-local boxes: [x, y, bear]. Visit order 0..4, then 5 and 6 wait in line. */
const S5_BOXES: [number, number, boolean][] = [[690, 112, false], [690, 296, false], [690, 466, true], [400, 478, false], [110, 466, false], [110, 296, false], [110, 112, true]];
const S5_STEP = 32;
const CUR = {x0: 820, y0: 860, gain: 5};
const HAND = {x: 900, y: 1215, s: 1.5};
const toPad = (gx: number, gy: number) => ({x: (gx - CUR.x0) / CUR.gain, y: (gy - CUR.y0) / CUR.gain});
const DESK = {lam: '#8A8478', lamD: '#6B665C', lamL: '#A39D90', wall: '#6F7465', wallD: '#4D5146', bezel: '#2B2E31', bezelL: '#45494E'};

/** a blank graphite stopwatch: no numerals, no ticks, its hand parked at twelve inside a dotted pending ring */
const GraphiteWatch: React.FC<{f: number; x: number; y: number; r: number; sq?: number}> = ({f, x, y, r, sq = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${1 + 0.08 * sq} ${1 - 0.08 * sq})`}>
    <ContactShadow cx={10} cy={r + 14} rx={r * 0.95} ry={14} opacity={0.5} />
    <rect x={-r * 0.16} y={-r - 44} width={r * 0.32} height={30} rx={6} fill={DESK.bezelL} stroke={INK} strokeWidth={5} />
    <rect x={-r * 0.24} y={-r - 62} width={r * 0.48} height={22} rx={8} fill={DESK.bezel} stroke={INK} strokeWidth={5} />
    <g transform={`rotate(38)`}><rect x={-12} y={-r - 34} width={24} height={26} rx={5} fill={DESK.bezel} stroke={INK} strokeWidth={4} /></g>
    <circle r={r + 14} fill={DESK.bezel} stroke={INK} strokeWidth={7} />
    <path d={`M ${-r - 6} -18 A ${r + 8} ${r + 8} 0 0 1 -18 ${-r - 6}`} stroke={DESK.bezelL} strokeWidth={7} fill="none" strokeLinecap="round" />
    <path d={`M ${r * 0.5} ${r * 0.95} A ${r + 8} ${r + 8} 0 0 0 ${r * 0.95} ${r * 0.5}`} stroke="#1A1C1F" strokeWidth={8} fill="none" strokeLinecap="round" />
    <defs><radialGradient id="gwface" cx="0.38" cy="0.34" r="0.75"><stop offset="0" stopColor="#6A7076" /><stop offset="0.6" stopColor="#474C52" /><stop offset="1" stopColor="#2E3236" /></radialGradient></defs>
    <circle r={r} fill="url(#gwface)" stroke={INK} strokeWidth={4} />
    <circle r={r * 0.86} fill="none" stroke="#5C6268" strokeWidth={3} />
    <path d={`M ${-r * 0.8} ${-r * 0.2} A ${r * 0.85} ${r * 0.85} 0 0 1 ${-r * 0.2} ${-r * 0.8}`} stroke="#AEB4BA" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.55} />
    <ellipse cx={-r * 0.3} cy={-r * 0.42} rx={r * 0.26} ry={r * 0.1} transform={`rotate(-35 ${-r * 0.3} ${-r * 0.42})`} fill="#FFF3D6" opacity={0.35} />
    <PendingMark x={0} y={0} f={f} r={r * 0.62} color={C.cream} />
    <path d={`M 0 6 L 0 ${-r * 0.7}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
    <path d={`M 0 6 L 0 ${-r * 0.7}`} stroke={C.amber} strokeWidth={3} strokeLinecap="round" />
    <circle r={9} fill={INK} />
    <circle r={4} fill={C.amber} />
  </g>
);

const Keyboard: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    <ContactShadow cx={280} cy={104} rx={300} ry={12} opacity={0.4} />
    <rect x={0} y={0} width={560} height={100} rx={12} fill="#3A3D41" stroke={INK} strokeWidth={5} />
    <rect x={6} y={4} width={548} height={8} rx={4} fill="#55595E" />
    {Array.from({length: 4}).map((_, r) => Array.from({length: 13}).map((__, c) => (
      <g key={`${r}-${c}`}>
        <rect x={14 + c * 41 + (r % 2) * 10} y={16 + r * 20} width={34} height={16} rx={3} fill="#4C5056" stroke={INK} strokeWidth={2} />
        <rect x={16 + c * 41 + (r % 2) * 10} y={17 + r * 20} width={30} height={4} rx={2} fill="#6A6F75" />
      </g>
    )))}
  </g>
);

const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pull = easeIO(f, 0, 26);
  const crane = easeIO(f, b(18) - 24, 30);
  const camS = 2.1 - 1.1 * pull;
  // mouse keys: slide in on b14, hold dead from b15, then a box every S5_STEP frames from b16
  const g = (i: number) => ({x: SCR.x + S5_BOXES[i][0], y: SCR.y + S5_BOXES[i][1]});
  const keys = [{f: 0, ...toPad(1040, 760)}, {f: 26, ...toPad(820, 760)}, {f: b(16) - 16, ...toPad(820, 760)}];
  const clicks: number[] = [];
  for (let i = 0; i < 5; i++) {
    const at = b(16) + S5_STEP * i;
    const q = g(i);
    keys.push({f: at - 3, ...toPad(q.x, q.y)});
    keys.push({f: at + 10, ...toPad(q.x, q.y)});
    clicks.push(at);
  }
  const m = mousePath(f, keys, 0.6, 5);
  const [ccx, ccy] = cursorAt(m, {x0: CUR.x0, y0: CUR.y0, gain: CUR.gain});
  const press = mouseClick(f, clicks).press;
  const checkedAt = (i: number) => (i < 5 ? b(16) + S5_STEP * i + 2 : Infinity);
  // the index finger cocks up off the button on 'needs' and hangs there until the first press
  const raiseI = easeIO(f, b(15), 6) * (1 - easeIO(f, b(16) - 9, 5));
  const turnT = interpolate(f, [b(15) - 2, b(15) + 3, b(15) + 7], [0, 1.15, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // the rack: monitor soft once the crane lands, sharp from b19; the stopwatch the reverse
  const rack = easeIO(f, b(19), 14);
  const blurM = 10 * crane * (1 - rack);
  const blurW = 2 * rack;
  const drop = f < b(18) - 3 ? -1 : clamp01((f - (b(18) - 3)) / 8);
  const land = ring(f, b(18) + 5, 6, 1.6);
  const tap = f > b(19) + 8 ? Math.max(0, Math.sin((f - b(19) - 8) / 3.4)) ** 2 : 0;
  const front = easeIO(f, b(19) - 4, 16);
  const mon = `translate(0 ${-190 * crane}) translate(540 830) scale(${1 - 0.19 * crane}) translate(-540 -830)`;
  return (
    <SVG>
      <defs>
        <radialGradient id="s5lamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFD27A" stopOpacity={0.62} /><stop offset="1" stopColor="#FFD27A" stopOpacity={0} /></radialGradient>
        <radialGradient id="s5glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#BFEFF2" stopOpacity={0.22} /><stop offset="1" stopColor="#BFEFF2" stopOpacity={0} /></radialGradient>
        <linearGradient id="s5wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DESK.wallD} /><stop offset="1" stopColor={DESK.wall} /></linearGradient>
        <linearGradient id="s5desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DESK.lamD} /><stop offset="0.35" stopColor={DESK.lam} /><stop offset="1" stopColor={DESK.lamD} /></linearGradient>
        {blurM > 0.3 && <filter id="s5bm" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blurM} /></filter>}
        {blurW > 0.3 && <filter id="s5bw" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={blurW} /></filter>}
        <clipPath id="s5scr"><rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} rx={4} /></clipPath>
      </defs>
      <g transform={`translate(540 830) scale(${camS}) translate(-540 -830)`}>
        {/* the dim wall, the screen's own spill on it */}
        <HeldTravel f={f} x={-600} y={-400} w={2280} h={2000} mode="sweep" seed={9} period={2.2}><rect data-band="ok" x={-600} y={-400} width={2280} height={2000} fill="url(#s5wall)" /></HeldTravel>
        {Array.from({length: 14}).map((_, i) => <path key={i} d={`M${-40 + i * 84},-200 V1600`} stroke={DESK.wallD} strokeWidth={2} opacity={0.25} />)}
        <ellipse cx={540} cy={830 - 190 * crane} rx={720} ry={520} fill="url(#s5glow)" opacity={0.9 + 0.1 * Math.sin(f / 17)} />
        {/* the desk plane rises toward the lens on the crane */}
        <g transform={`translate(0 ${-250 * crane})`}>
          <HeldTravel f={f} x={-600} y={1150} w={2280} h={1300} mode="sweep" seed={11} period={2.6} from="right"><rect data-band="ok" x={-600} y={1150} width={2280} height={1300} fill="url(#s5desk)" /></HeldTravel>
          <path d="M-600,1150 H1680" stroke={INK} strokeWidth={6} />
          <path d="M-600,1156 H1680" stroke={DESK.lamL} strokeWidth={3} opacity={0.6} />
          {Array.from({length: 9}).map((_, i) => <path key={i} d={`M-600,${1220 + i * 70 + i * i * 6} H1680`} stroke={DESK.lamD} strokeWidth={2} opacity={0.35} />)}
          <ellipse cx={840 - 260 * crane} cy={1230 + 60 * crane} rx={520 - 60 * crane} ry={300 - 40 * crane} fill="url(#s5lamp)" />
          {/* the floor of the frame under the caption: a ruled notepad, a pen, a mug */}
          <g transform="translate(150 1560) rotate(-6)">
            <ContactShadow cx={150} cy={190} rx={170} ry={12} opacity={0.4} />
            <rect x={0} y={0} width={300} height={190} rx={6} fill="#EDE6D2" stroke={INK} strokeWidth={5} />
            {Array.from({length: 6}).map((_, i) => <path key={i} d={`M18,${36 + i * 26} H282`} stroke="#9FB3C2" strokeWidth={2.5} />)}
            <path d="M48,0 V190" stroke="#C9877A" strokeWidth={2.5} />
            {Array.from({length: 7}).map((_, i) => <circle key={i} cx={30 + i * 40} cy={-4} r={6} fill="none" stroke={INK} strokeWidth={3} />)}
          </g>
          <g transform="translate(520 1700) rotate(18)">
            <rect x={0} y={-9} width={190} height={18} rx={9} fill="#2F4A5C" stroke={INK} strokeWidth={4} />
            <path d="M190,-9 L222,0 L190,9 Z" fill="#E4D6B6" stroke={INK} strokeWidth={4} />
          </g>
          <g transform="translate(900 1600)">
            <ContactShadow cx={0} cy={96} rx={92} ry={14} opacity={0.5} />
            <path d="M70,10 C130,10 130,70 70,70" fill="none" stroke={INK} strokeWidth={16} />
            <path d="M70,10 C122,10 122,70 70,70" fill="none" stroke="#4C5B6B" strokeWidth={9} />
            <path d="M-70,-10 L-70,86 Q0,104 70,86 L70,-10 Z" fill="#4C5B6B" stroke={INK} strokeWidth={6} />
            <path d="M-56,0 L-56,80" stroke="#6E8093" strokeWidth={10} strokeLinecap="round" opacity={0.7} />
            <path d="M40,0 L40,86" stroke="#36414D" strokeWidth={18} opacity={0.6} />
            <ellipse cx={0} cy={-10} rx={70} ry={16} fill="#3B2A20" stroke={INK} strokeWidth={6} />
            <ellipse cx={-14} cy={-14} rx={30} ry={5} fill="#6B4A35" opacity={0.7} />
          </g>
        </g>
        {/* the near desk props ride the crane less, so after it the lower half is desk top, not an empty plane */}
        <g transform={`translate(0 ${-250 * crane}) translate(0 ${130 * crane})`}>
          <g transform="translate(120 1700) rotate(4)">
            <ContactShadow cx={170} cy={92} rx={190} ry={12} opacity={0.4} />
            {[0, 1, 2].map((i) => <rect key={i} x={i * 6} y={-i * 10} width={330} height={90} fill={['#E4DED0', '#ECE6D8', '#F2EEE4'][i]} stroke={INK} strokeWidth={4} />)}
            {Array.from({length: 3}).map((_, i) => <path key={i} d={`M30,${-4 + i * 22} H${250 - i * 40}`} stroke="#9AA0A6" strokeWidth={4} />)}
          </g>
          <g transform="translate(760 1800) rotate(-8)">
            <ContactShadow cx={60} cy={58} rx={80} ry={10} opacity={0.4} />
            <rect x={0} y={0} width={120} height={110} fill="#F0D77A" stroke={INK} strokeWidth={4} />
            <path d="M18,34 H96 M18,58 H80" stroke="#8A7A3A" strokeWidth={4} />
          </g>
        </g>
        {/* the monitor: bezel, screen, stand. Soft behind the stopwatch after the crane, sharp again on the rack */}
        <g transform={mon} filter={blurM > 0.3 ? 'url(#s5bm)' : undefined}>
          <ContactShadow cx={540} cy={1184} rx={180} ry={16} opacity={0.55} />
          <path d="M500,1120 L488,1172 L592,1172 L580,1120 Z" fill={DESK.bezelL} stroke={INK} strokeWidth={5} />
          <ellipse cx={540} cy={1176} rx={130} ry={16} fill={DESK.bezel} stroke={INK} strokeWidth={5} />
          <rect x={SCR.x - 24 + 8} y={SCR.y - 24 + 12} width={SCR.w + 48} height={SCR.h + 48} rx={18} fill={INK} opacity={0.35} />
          <rect x={SCR.x - 24} y={SCR.y - 24} width={SCR.w + 48} height={SCR.h + 48} rx={18} fill={DESK.bezel} stroke={INK} strokeWidth={6} />
          <path d={`M${SCR.x - 12},${SCR.y - 18} H${SCR.x + SCR.w + 12}`} stroke={DESK.bezelL} strokeWidth={4} strokeLinecap="round" />
          <circle cx={540} cy={SCR.y - 12} r={4} fill="#111" />
          <circle cx={SCR.x + SCR.w + 6} cy={SCR.y + SCR.h + 12} r={4} fill={C.amber} opacity={0.6 + 0.4 * Math.sin(f / 20)} />
          <g clipPath="url(#s5scr)">
            <HeldTravel f={f} x={SCR.x} y={SCR.y} w={SCR.w} h={SCR.h} mode="shadow" seed={5}><CoastTile x={SCR.x} y={SCR.y} w={SCR.w} h={SCR.h} seed={17} f={f} shore={0.1} /></HeldTravel>
            <g transform={`translate(${SCR.x} ${SCR.y})`}>
              {S5_BOXES.map(([bx, by, bear], i) => {
                const ca = checkedAt(i);
                const done = f >= ca;
                const warm = bear && done ? ease(f, ca, 8) : 0;
                const wilt = !bear && done ? easeIO(f, ca, 10) : 0;
                const wait = i >= 5 ? 0.55 * easeIO(f, b(18) - 20, 20) : 0;
                const sag = i >= 5 ? 0.6 * crane * Math.sin(f / 9 + i) : 0;
                const dx = ccx - SCR.x - bx, dy = ccy - SCR.y - by;
                const look = Math.max(-1, Math.min(1, dx / 220));
                const pop = done ? 0.7 * ring(f, ca, 7, 1.8) : 0;
                return (
                  <g key={i}>
                    {bear && <TopPolarBear x={bx} y={by} f={f} scale={0.5} seed={i} heading={i * 30 - 20} shadow={0.5} />}
                    <Brack x={bx} y={by - 4} w={140} h={100} f={f} stroke={6} warm={warm} grey={Math.max(wilt, wait)} squash={pop + sag} cues={[b(15), Math.min(ca, 9999)]} toward={[1, 0]}
                      turn={turnT * look} emotion={wilt > 0.5 ? 'sheepish' : f > b(15) && !done ? 'eager' : 'proud'} seed={i} />
                  </g>
                );
              })}
              {/* Brack: the bear it boxed, sweating at the centre while the finger hangs, then pressed to the glass, tapping toward the stopwatch */}
              <g transform={`translate(${S5_BRACK.x - 70 * front} ${S5_BRACK.y + 60 * front}) scale(${1 + 0.22 * front}) translate(${-S5_BRACK.x} ${-S5_BRACK.y})`}>
                <TopPolarBear x={S5_BRACK.x} y={S5_BRACK.y} f={f} scale={0.72} heading={-25} seed={9} shadow={0.5} />
                <g transform={`rotate(${-9 * tap * front} ${S5_BRACK.x - S5_BRACK.w / 2} ${S5_BRACK.y + S5_BRACK.h / 2})`}>
                  <Brack x={S5_BRACK.x} y={S5_BRACK.y} w={S5_BRACK.w} h={S5_BRACK.h} f={f} stroke={9} squash={0.5 * tap * front}
                    turn={front > 0.5 ? -0.8 : turnT * Math.max(-1, Math.min(1, (ccx - SCR.x - S5_BRACK.x) / 220))}
                    emotion={front > 0.5 ? 'eager' : f > b(15) ? 'sweat' : 'proud'} cues={[b(15), b(19) + 8]} toward={[1, -1]} />
                </g>
              </g>
              {/* the glass Brack taps from inside */}
              {front > 0.5 && tap > 0.4 && <circle cx={S5_BRACK.x - 70 - S5_BRACK.w * 0.6} cy={S5_BRACK.y + 60 + S5_BRACK.h * 0.6} r={10 + 26 * tap} fill="none" stroke={C.cream} strokeWidth={3} opacity={0.7 * tap} />}
            </g>
            <MouseCursor x={ccx} y={ccy} s={1.6} fill={C.amber} ink={INK} ring={C.amber} press={press} />
            {/* the glass: a slow reflection drift and a scan line */}
            <path d={`M${SCR.x + 120 + 40 * Math.sin(f / 40)},${SCR.y} l220,0 l-300,${SCR.h} l-220,0 Z`} fill="#FFFFFF" opacity={0.05} />
            <rect x={SCR.x} y={SCR.y + ((f * 6) % SCR.h)} width={SCR.w} height={3} fill="#FFFFFF" opacity={0.08} />
          </g>
          {f >= b(16) - 4 && f < b(18) - 24 && (
            <Plate text="PER THE AUTHORS" x={Math.max(SCR.x + 160, Math.min(SCR.x + SCR.w - 160, ccx - 150))} y={ccy + 119 > SCR.y + SCR.h - 8 ? ccy - 62 : ccy + 92} size={24} tone="ink"
              p={Math.min(ease(f, b(16) - 4, 8), 1 - easeIO(f, b(18) - 32, 8))} />
          )}
        </g>
        {/* the person's hand on the mouse, lamp-lit, the near plane */}
        <g transform={`translate(${-40 * crane} ${-90 * crane})`} opacity={1}>
          <MouseHand f={f} x={HAND.x} y={HAND.y} s={HAND.s} keys={keys} clicks={clicks} gain={0.6} seed={5} strength={0.8} raise={raiseI}
            shell="#E4E7EA" skin="#C98E6A" sleeve={C.oatmeal} cuff="#A99E86" ink={INK} cord={-1} side={1} arm={420} />
        </g>
        <g transform={`translate(${-60 * crane} ${220 * crane})`} opacity={1 - crane}>
          <Keyboard x={90} y={1198} />
        </g>
      </g>
      {/* the desk macro: the blank stopwatch drops into the lamp pool, sharp, then soft on the rack */}
      {drop >= 0 && (
        <g filter={blurW > 0.3 ? 'url(#s5bw)' : undefined} transform={`translate(0 ${-520 * (1 - drop) * (1 - drop)})`}>
          <HeldTravel f={f} x={350} y={940} w={250} h={290} mode="sweep" seed={3}>
            <GraphiteWatch f={f} x={470} y={1080} r={100} sq={land} />
          </HeldTravel>
        </g>
      )}
      <Plate text="A PERSON CHECKS" y={495} size={27} p={Math.min(ease(f, 2, 10), 1 - easeIO(f, b(17) - 6, 6))} /> {/* plate-overlap-ok: sequenced */}
      <Plate text="FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS" y={495} size={27} p={Math.min(ease(f, b(17), 10), 1 - easeIO(f, b(18) - 14, 6))} />
      <Plate text="THE ABSTRACT DOESN'T SAY" x={300} y={1240} size={27} p={ease(f, b(18), 10)} />
    </SVG>
  );
};

// ================================================================== S6, the button two-up
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const end = p.end ?? p.dur;
  // the push biases toward the cyan box and stops at 1.25, so the grey box's brackets and face tab stay in frame
  const push = easeIO(f, b(22), Math.max(10, end - b(22)));
  const cam = 1 + 0.15 * push;
  const L = {x: 300, y: 960}, R = {x: 790, y: 960};
  const CC = {x: 480, y: 960};
  // b21: the bear leans out, its head about 100 px into the grey box, holds 6 frames, shrugs with both shoulders
  // (ears dropping), then settles back and yawns on b22
  const reach = easeIO(f, b(21), 10) * (1 - easeIO(f, b(21) + 34, 12));
  const shrug = Math.sin(clamp01((f - b(21) - 16) / 16) * Math.PI);
  const yawn = Math.sin(clamp01((f - b(22) - 10) / 40) * Math.PI);
  const squeeze = ring(f, b(22) + 48, 7, 1.8);
  // b20 idle: a breath, a chin settle with overshoot on the land, a slow sag-breath in the grey box, Brack's blink and brow
  const chin = 0.35 * ring(f, 3, 7, 1.6);
  const greySag = 0.22 * Math.sin(f / 13) + 0.35 * shrug;
  const emoL = f >= 22 && f < 26 ? 'blink' : f >= 30 && f < 48 ? 'innocent' : 'proud';
  return (
    <SVG>
      <g transform={`translate(${CC.x} ${CC.y}) scale(${cam}) translate(${-CC.x} ${-CC.y})`}>
        <HeldTravel f={f} x={0} y={0} w={W} h={H} mode="shadow" seed={6}><CoastTile f={f} seed={9} shore={0.24} /></HeldTravel>
        <g transform={`translate(${L.x + 290 * reach} ${L.y}) scale(${1 + 0.06 * shrug} ${1 - 0.05 * shrug}) translate(${-(L.x + 290 * reach)} ${-L.y})`}>
          <TopPolarBear x={L.x + 290 * reach} y={L.y} f={f} scale={1.6} heading={-10 + 98 * reach - 25 * yawn} breathe={2.6} shrug={4 * shrug}
            earDrop={shrug} headLift={0.25 + chin + 0.3 * shrug + 0.8 * yawn} />
        </g>
        <Brack x={L.x} y={L.y - 6} w={360} h={360} f={f} lock={1} squash={0.3 * ring(f, b(22), 8, 2) + 0.6 * squeeze} emotion={emoL} stroke={10} cues={[b(21), b(22)]} toward={[1, 0]} />
        <Brack x={R.x} y={R.y} w={340} h={340} f={f} lock={1} grey={1} squash={greySag} emotion="sheepish" stroke={10} seed={4} cues={[b(21) + 10]} toward={[-1]} />
        <MouseCursor x={545} y={1190} s={1.4} fill={C.amber} ink={INK} ring={C.amber} press={0.35 + 0.25 * Math.sin(f / 9)} />
      </g>
      <Plate text={STAT} y={510} size={27} p={1 - easeIO(f, end - 4, 4)} />
    </SVG>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6];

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

export const ep1230Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1230Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1230: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 9.44, 17.86, 24.88, 29.06, 40.64, 46.2].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.tundra}}>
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
              backdropDim={0.5} bloom={false} markFill={CYAN} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H; void BRACK;
