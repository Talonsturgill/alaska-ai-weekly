import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Brack, BRACK, CYAN} from './lib/vision';
import {TopPolarBear} from './lib/fauna';
import {SatelliteEye} from './lib/sensors';
import {Stopwatch} from './lib/groundstop';
import {MouseCursor} from './lib/mousehand';
import {TapeMeasure} from './lib/nib';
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

/** plates in sequence: each [text, from, to] fades in on its frame and out before the next */
const PlateRun: React.FC<{f: number; items: [string, number, number][]; y: number; size?: number}> = ({f, items, y, size = 30}) => (
  <g>
    {items.map(([t, a, z], i) => {
      const k = Math.min(ease(f, a, 10), 1 - easeIO(f, z - 6, 6));
      return <Plate key={i} text={t} y={y} size={size} p={k} />;
    })}
  </g>
);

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
const S1_FIELD = field(9, 2, 3, 60, 520, 960, 700).map((b, i) => (i === 4 ? {...b, bear: false} : b)).filter((_, i) => i !== 5);
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const drop = easeIO(f, 0, 24);
  const cam = 1.9 - 0.9 * drop + 0.06 * easeIO(f, 24, p.dur - 24);
  const lock = ease(f, b(2) - 6, 12);
  const sq = 0.6 * ring(f, b(2) + 4, 9, 2.2);
  const lift = easeIO(f, b(4), 14);
  return (
    <SVG>
      <g transform={`translate(540 ${S1_BEAR.y}) scale(${cam}) translate(-540 ${-S1_BEAR.y})`}>
        <CoastTile f={f} seed={2} />
        {S1_FIELD.map((bx, i) => bx.bear ? <TopPolarBear key={`b${i}`} x={bx.x} y={bx.y} f={f} scale={0.8} heading={hash(i) * 80 - 40} seed={i} /> : null)}
        <TopPolarBear x={S1_BEAR.x} y={S1_BEAR.y} f={f} scale={1.3} heading={-20} headLift={lift} />
        {S1_FIELD.map((bx, i) => {
          const at = b(3) + i * 3;
          const k = ease(f, at, 10);
          if (k <= 0.01) return null;
          const blink = !bx.bear && f > b(4) && f < b(4) + 6 + i;
          return <Brack key={i} x={bx.x} y={bx.y} w={bx.w} h={bx.h} f={f} lock={k} squash={0.5 * ring(f, at + 6, 8, 2)} emotion={blink ? 'blink' : 'proud'} seed={i} stroke={7} op={k} />;
        })}
        {f >= b(2) - 8 && <Brack x={S1_BEAR.x} y={S1_BEAR.y - 4} w={230} h={250} f={f} lock={lock} squash={sq} emotion={f > b(4) ? 'eager' : 'proud'} stroke={10} cues={[b(2) + 6, b(4)]} toward={[1, -1]} />}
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
  return (
    <SVG>
      <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.indigo} />
      {Array.from({length: 60}).map((_, i) => (
        <circle key={i} cx={hash(i) * W} cy={hash(i + 40) * 1100} r={1.2 + 2 * hash(i + 3)} fill={C.rim} opacity={0.3 + 0.5 * (0.5 + 0.5 * Math.sin(f / 13 + i))} />
      ))}
      <g transform={`translate(${truck} 0)`}>
        <circle cx={540} cy={3300} r={2200} fill={C.sea} stroke={C.limb} strokeWidth={14} />
        <path d="M-300,1260 C100,1180 400,1250 700,1170 C900,1120 1200,1180 1500,1140 L1500,1700 L-300,1700 Z" fill={C.tundra} stroke={C.sandD} strokeWidth={6} />
        <path d="M-300,1260 C100,1180 400,1250 700,1170 C900,1120 1200,1180 1500,1140" fill="none" stroke={C.sand} strokeWidth={10} />
        {/* box glints after the shutter */}
        {Array.from({length: 14}).map((_, i) => {
          const at = b(6) + 6 + i * 2;
          const k = ease(f, at, 6);
          const gx = 60 + i * 72, gy = 1200 - 30 * Math.sin(i * 0.9) + 10 * hash(i);
          return k > 0.01 ? <rect key={i} x={gx - 7} y={gy - 6} width={14} height={12} fill="none" stroke={CYAN} strokeWidth={2.5} opacity={k * (0.6 + 0.4 * Math.sin(f / 5 + i))} /> : null;
        })}
        {/* three sites, no labels */}
        {[0, 1, 2].map((i) => {
          const at = b(7) + [0, 16, 33][i];
          const k = ease(f, at, 10);
          const cx = [250, 560, 860][i], cy = [1235, 1200, 1165][i];
          return k > 0.01 ? (
            <g key={i}>
              <circle cx={cx} cy={cy} r={40 * k} fill="none" stroke={INK} strokeWidth={5.5} opacity={k} />
              <circle cx={cx} cy={cy} r={40 * k} fill="none" stroke={C.cream} strokeWidth={4} opacity={k} />
              <circle cx={cx} cy={cy} r={40 + 30 * clamp01((f - at) / 20)} fill="none" stroke={C.cream} strokeWidth={2} opacity={0.6 * (1 - clamp01((f - at) / 20))} />
            </g>
          ) : null;
        })}
      </g>
      {/* the tile the camera rose off, shrinking into the coast */}
      {rise < 0.99 && (
        <g opacity={1 - rise} transform={`translate(540 1200) scale(${1 - 0.96 * rise}) translate(-540 -960)`}>
          <CoastTile f={f} seed={2} />
        </g>
      )}
      <g transform={`translate(0 ${(1 - rise) * -500})`}>
        <SatelliteEye x={540 + 30 * Math.sin(f / 50)} y={560} scale={1.7} f={f} scanCone={cone} lensGlow={0.4 + 0.5 * cone + 0.4 * iris} lensColor={CYAN} dishColor={C.gun} coneColor={CYAN} />
      </g>
      <PlateRun f={f} y={1240} size={26} items={[
        ['TESTED · SATELLITE + DEEP LEARNING · PER USGS', 4, b(7)],
        ['THREE SITES · BEAUFORT SEA COAST · PER USGS', b(7), b(8)],
        ['MARINE MAMMAL SCIENCE · OCTOBER 8TH', b(8), p.dur + 20],
      ]} />
    </SVG>
  );
};

// ================================================================== S3, the inspection frame (a different measure)
const S3_FIELD = field(8, 3, 11, 0, 0, 560, 480);
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const truck = -140 * easeIO(f, b(10), p.dur - b(10));
  const lunge = ease(f, b(9) + 20, 10) * (1 - ease(f, b(9) + 34, 12));
  const drag = easeIO(f, b(10) + 6, 40);
  return (
    <SVG>
      <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.slate} />
      {Array.from({length: 8}).map((_, i) => <path key={i} d={`M0,${200 + i * 210} H${W}`} stroke={C.slateD} strokeWidth={3} opacity={0.5} />)}
      <g transform={`translate(${truck} 0)`}>
        {/* the steel inspection frame with the validation print */}
        <ContactShadow cx={420} cy={1110} rx={380} ry={16} opacity={0.4} />
        <rect x={110} y={440} width={620} height={640} rx={10} fill={C.gun} stroke={INK} strokeWidth={6} />
        <rect x={120} y={450} width={600} height={10} fill={C.gunL} />
        <CoastTile x={140} y={480} w={560} h={480} seed={7} f={f} shore={0.22} />
        <g transform="translate(140 480)">
          {S3_FIELD.map((bx, i) => (
            <g key={i}>
              {bx.bear && <TopPolarBear x={bx.x} y={bx.y + 80} f={f} scale={0.45} seed={i} shadow={0.6} />}
              <Brack x={bx.x} y={bx.y + 80} w={bx.w * 0.55} h={bx.h * 0.55} f={f} face={false} stroke={4} seed={i} />
            </g>
          ))}
        </g>
        <rect x={110} y={975} width={620} height={44} fill={C.gunL} stroke={INK} strokeWidth={4} />
        {/* small eager Brack on the print's corner */}
        <Brack x={650 - lunge * 60} y={530} w={70} h={60} f={f} emotion={f > b(9) + 34 ? 'innocent' : 'eager'} squash={0.6 * lunge} stroke={5} />
        {/* the new-imagery tile clipped beside it, with its own ruler */}
        <rect x={800} y={520} width={420} height={420} rx={8} fill={C.gun} stroke={INK} strokeWidth={5} />
        <CoastTile x={815} y={535} w={390} h={390} seed={13} f={f} shore={0.3} />
        <rect x={815} y={940} width={390} height={26} fill={C.oatmeal} stroke={INK} strokeWidth={3} />
        {Array.from({length: 12}).map((_, i) => <path key={i} d={`M${835 + i * 32},940 v${i % 3 ? 10 : 18}`} stroke={INK} strokeWidth={2} />)}
        {/* the 90 tape, dragged sideways toward the new tile, never lining up */}
        <TapeMeasure f={f} x={170 + drag * 300} y={1050} len={300 + drag * 260} marks={[{at: 270 + drag * 40, label: '90', color: INK}]} sweat={drag} />
      </g>
      <Plate text="90% AVERAGE PRECISION" sub="VALIDATION · PLEIADES NEO · PER USGS" y={1230} size={30} p={ease(f, b(9), 10)} />
    </SVG>
  );
};

// ================================================================== S4, the new tile fills and greys
const S4_FIELD = field(15, 5, 21, 40, 470, 1000, 760);
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const wipe = easeIO(f, 0, 9);
  const cam = 1 - 0.05 * easeIO(f, 10, p.dur - 10);
  return (
    <SVG>
      <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.gun} />
      <clipPath id="s4wipe"><rect x={0} y={0} width={W * wipe} height={H} /></clipPath>
      <g clipPath="url(#s4wipe)" transform={`translate(540 850) scale(${cam}) translate(-540 -850)`}>
        <CoastTile f={f} seed={5} shore={0.2} />
        {S4_FIELD.map((bx, i) => bx.bear ? <TopPolarBear key={`b${i}`} x={bx.x} y={bx.y} f={f} scale={0.7} heading={hash(i + 2) * 90 - 45} seed={i} /> : null)}
        {S4_FIELD.map((bx, i) => {
          const at = b(12) + Math.floor(hash(i + 1) * 18);
          const k = ease(f, at, 8);
          if (k <= 0.01) return null;
          const g = bx.bear ? 0 : easeIO(f, b(13) + Math.floor(hash(i + 4) * 40), 12);
          return <Brack key={i} x={bx.x} y={bx.y} w={bx.w} h={bx.h} f={f} lock={k} grey={g} emotion={g > 0.5 ? 'sheepish' : 'eager'} squash={0.5 * ring(f, at + 5, 8, 2)} seed={i} stroke={7} op={k} />;
        })}
      </g>
      <Plate text={STAT} y={1240} size={27} p={ease(f, b(11), 8)} />
    </SVG>
  );
};

// ================================================================== S5, the analyst's desk (the human check, the fair case)
const S5_FIELD = field(9, 3, 31, 0, 0, 640, 420);
const SCR = {x: 220, y: 470, w: 640, h: 420};
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pull = easeIO(f, 0, 24);
  const crane = easeIO(f, b(18) - 24, 30);
  const camS = 1.9 - 0.9 * pull + 0.35 * crane;
  const camY = 680 + 420 * crane;
  // the cursor visits each box at an even pace from b16
  const step = Math.max(12, Math.floor((b(18) - b(16)) / S5_FIELD.length));
  const vis = clamp01((f - b(16)) / step);
  const idx = Math.min(S5_FIELD.length - 1, Math.max(0, Math.floor((f - b(16)) / step)));
  const tgt = S5_FIELD[idx];
  const prev = S5_FIELD[Math.max(0, idx - 1)];
  const u = f < b(16) ? 0 : clamp01(((f - b(16)) % step) / (step * 0.6));
  const cx = f < b(16) ? SCR.w * 0.5 : prev.x + (tgt.x - prev.x) * Easing.inOut(Easing.cubic)(u);
  const cy = f < b(16) ? SCR.h * 0.85 : prev.y + (tgt.y - prev.y) * Easing.inOut(Easing.cubic)(u);
  const turnT = ease(f, b(15), 6);
  return (
    <SVG>
      <rect data-band="ok" x={0} y={0} width={W} height={H} fill={C.gun} />
      <g transform={`translate(540 ${camY}) scale(${camS}) translate(-540 -680)`}>
        {/* the lamp pool and the desk */}
        <ellipse cx={760} cy={1150} rx={520} ry={260} fill={C.lamp} opacity={0.16} />
        <rect data-band="ok" x={-400} y={1000} width={1880} height={900} fill="#3A3A38" />
        <path d="M-400,1000 H1480" stroke={INK} strokeWidth={6} />
        {/* the monitor */}
        <ContactShadow cx={540} cy={1010} rx={260} ry={14} opacity={0.45} />
        <rect x={500} y={900} width={80} height={110} fill={C.gunL} stroke={INK} strokeWidth={5} />
        <rect x={SCR.x - 30} y={SCR.y - 30} width={SCR.w + 60} height={SCR.h + 60} rx={14} fill={C.gunL} stroke={INK} strokeWidth={6} />
        <CoastTile x={SCR.x} y={SCR.y} w={SCR.w} h={SCR.h} seed={17} f={f} shore={0.2} />
        <g transform={`translate(${SCR.x} ${SCR.y + 40})`}>
          {S5_FIELD.map((bx, i) => {
            const checked = f >= b(16) + i * step + step * 0.6;
            const warm = bx.bear && checked ? ease(f, b(16) + i * step + step * 0.6, 8) : 0;
            const grey = !bx.bear && checked ? easeIO(f, b(16) + i * step + step * 0.6, 10) : 0;
            const dx = cx - bx.x;
            return (
              <g key={i}>
                {bx.bear && <TopPolarBear x={bx.x} y={bx.y} f={f} scale={0.45} seed={i} shadow={0.5} />}
                <Brack x={bx.x} y={bx.y} w={bx.w * 0.6} h={bx.h * 0.6} f={f} stroke={5} warm={warm} grey={grey}
                  turn={turnT * Math.max(-1, Math.min(1, dx / 200))} emotion={i === 4 ? 'sweat' : grey > 0.5 ? 'sheepish' : 'eager'} seed={i} />
              </g>
            );
          })}
          {f >= b(14) && <MouseCursor x={cx} y={cy} s={1.3} fill={C.amber} ink={INK} ring={C.amber} press={f >= b(16) && ((f - b(16)) % step) > step * 0.6 && ((f - b(16)) % step) < step * 0.8 ? 1 : 0} />}
        </g>
        {/* the blank stopwatch on the desk (the fair case) */}
        <g opacity={ease(f, b(18) - 6, 8)} transform={`translate(0 ${-30 * (1 - ease(f, b(18) - 6, 8))})`}>
          <Stopwatch f={f} x={830} y={1080} r={70} sweep={0} marks={0} accent={C.amber} />
        </g>
      </g>
      {vis > 0 && <Plate text="PER THE AUTHORS" y={1150} size={22} tone="ink" p={Math.min(ease(f, b(16), 8), 1 - easeIO(f, b(18) - 6, 6))} />}
      <PlateRun f={f} y={1240} size={27} items={[
        ['A PERSON CHECKS', 2, b(17)],
        ['FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS', b(17), b(18)],
        ["THE ABSTRACT DOESN'T SAY", b(18), p.dur + 20],
      ]} />
    </SVG>
  );
};

// ================================================================== S6, the button two-up
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const end = p.end ?? p.dur;
  const push = easeIO(f, b(22), Math.max(10, end - b(22)));
  const cam = 1 + 1.6 * push;
  const peek = Math.sin(clamp01((f - b(21)) / 30) * Math.PI);
  const shrug = Math.sin(clamp01((f - b(21) - 24) / 18) * Math.PI);
  const L = {x: 330, y: 820}, R = {x: 750, y: 820};
  return (
    <SVG>
      <g transform={`translate(${L.x} ${L.y}) scale(${cam}) translate(${-L.x} ${-L.y})`}>
        <CoastTile f={f} seed={9} shore={0.24} />
        <TopPolarBear x={L.x} y={L.y} f={f} scale={1.15} heading={-10} peek={peek} shrug={shrug} headLift={0.3 * shrug} />
        <Brack x={L.x} y={L.y - 6} w={260} h={280} f={f} lock={ease(f, 0, 8)} squash={0.3 * ring(f, b(22), 8, 2)} emotion="proud" stroke={10} cues={[b(21), b(22)]} toward={[1, 0]} />
        <Brack x={R.x} y={R.y} w={240} h={260} f={f} lock={ease(f, 3, 8)} grey={1} emotion="sheepish" stroke={10} seed={4} />
        <MouseCursor x={540} y={1060} s={1.4} fill={C.amber} ink={INK} ring={C.amber} />
      </g>
      <Plate text={STAT} y={1240} size={27} p={1 - easeIO(f, end - 4, 4)} />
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
