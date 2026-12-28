import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, DayGrade, ContactShadow, RimLight} from './lib/lighting';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {TallyCounter, TALLY_LENS, TallyActLike} from './lib/props';
import {objectAct} from './lib/objectact';
import {Salmon} from './lib/fauna';
import {ScalePans} from './lib/fiber';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {FishingBoat} from './lib/vehicles';
import {Hand, thumbDetent} from './lib/hand';
import {IDS} from './Ep1227Ids';

// Which Way It Leans, 2026-12-27. art_direction.json rev 3, storyboard.json conformed to the voice (46.0 s story).
// CFC26 (NeurIPS poster December 11th): eleven sonar sites, four in Alaska (three Kenai, one Nushagak). The old score
// nMAE treats overs and unders alike (b26), two new scores track which way a count drifts (b11), the models tended to
// undercount fish moving in the main direction of the run, worst at sites in British Columbia and California (b10, b9).
// Kenai most stable on nMAE and nMANE (b8), still needing human correction (b14). The b20 stake (S3) never shares a frame
// with Clicky, a tile or a test plate. Alaska's sites are NEVER drawn free of the lean (Kenai markers small, never zero).
// Hero CLICKY = TallyCounter clicker + the net-new `face` option (lib/props.tsx). Cobalt means the sign of the error only.
//
// Layout of this file, one section per shot, so each shot can be polished on its own: SHARED (palette, plate, frame,
// water set, scan bars, sockeye, Clicky, coast chart, tilt markers), then S1 .. S7, then the episode.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#10202E', silt: '#4A6878', haze: '#6F8C99', caustic: '#9DB9C4', sockeye: '#C23B3B', sockeyeD: '#8E2626',
  brass: '#A8742F', brassD: '#7A5220', brassL: '#D9A75A', bone: '#EFE7D8', boneD: '#D7CBB4', grid: '#C9BDA6', nickel: '#A9B2B8',
  kelp: '#5E6B3A', kelpD: '#3F4A28', cobalt: '#2E5FD0', cobaltD: '#1F3F92', cobaltL: '#5A86F0', gravel: '#3A3F3B', stone: '#565C55',
  umber: '#5A4A36', lamp: '#FFE3B5', shelfLamp: '#FFD28A', sky: '#E4E9EA', sleeve: '#26303A', rim: '#C9D2D6',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

// ================================================================== SHARED
/** THE PLATE: river ink at 92 percent, a 1.5 px bone border, bone mono type, sized to its string by arithmetic.
 *  tone 'dir' sets the type in lifted cobalt, for a direction word only. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; tone?: 'ink' | 'dir'}> =
({text, displayLines, x = 540, y, size = 40, p = 1, maxW = 1020, tone = 'ink'}) => {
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
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={INK} fillOpacity={0.92} stroke={C.bone} strokeWidth={1.5} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={tone === 'dir' ? C.cobaltL : C.bone}>{l}</text>
      ))}
    </g>
  );
};

type Grade = 'underwater' | 'kenai_overcast' | 'bench_lamp' | 'shelf_lamp';
// art_direction.json light.executors, read straight across
const DG: Record<Grade, {sky: string; bounce: string; amount: number; floor: number; haze: number; sunX: number; sunY: number; sunIntensity: number}> = {
  underwater: {sky: '#9DB9C4', bounce: '#4A6878', amount: 0.8, floor: 0.55, haze: 0.45, sunX: 220, sunY: 260, sunIntensity: 0.6},
  kenai_overcast: {sky: '#E4E9EA', bounce: '#B8B2A0', amount: 0.7, floor: 0.6, haze: 0.4, sunX: 540, sunY: 300, sunIntensity: 0.25},
  bench_lamp: {sky: '#F4E6CC', bounce: '#FFE3B5', amount: 0.75, floor: 0.5, haze: 0.15, sunX: 860, sunY: 380, sunIntensity: 0.85},
  shelf_lamp: {sky: '#10202E', bounce: '#FFD28A', amount: 0.8, floor: 0.35, haze: 0.1, sunX: 120, sunY: 980, sunIntensity: 0.7},
};
const GL: Record<Grade, {warmth: number; vignette: number; bloom: number; grain: number}> = {
  underwater: {warmth: 0.05, vignette: 0.22, bloom: 0.18, grain: 0.05},
  kenai_overcast: {warmth: 0.0, vignette: 0.18, bloom: 0.08, grain: 0.05},
  bench_lamp: {warmth: 0.22, vignette: 0.26, bloom: 0.14, grain: 0.05},
  shelf_lamp: {warmth: 0.28, vignette: 0.42, bloom: 0.2, grain: 0.05},
};

type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam: Cam; grade: Grade; sun?: number; overlay?: React.ReactNode; bg?: string; children: React.ReactNode}> =
({p, cam, grade, sun, overlay, bg = C.silt, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const zz = Math.max(0.2, cam.z);
  const d = DG[grade], g = GL[grade];
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - cam.fx * zz}px, ${960 - cam.fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        <SVG>{children}</SVG>
      </div>
      <SVG><DayGrade f={p.f} {...d} sunIntensity={sun ?? d.sunIntensity} amount={d.amount * 0.5} /></SVG>
      <GradeLayer f={p.f} bloom={g.bloom} vignette={g.vignette} grain={g.grain} warmth={g.warmth} />
      {overlay && <SVG>{overlay}</SVG>}
    </AbsoluteFill>
  );
};

/** the side-on underwater set: sunlit haze far plane, soft diagonal caustic shafts kept out of x520 to 680, motes and
 *  current streaks drifting right to left, river ink only near the bed, a gravel bed and the near ledge Clicky sits on */
const LANE = {y0: 700, y1: 1060};
const BARS = [566, 600, 634];
const WaterSet: React.FC<{f: number; id: string; dim?: number}> = ({f, id, dim = 0}) => (
  <g>
    <defs>
      <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8FAAB5" />
        <stop offset="0.22" stopColor={C.haze} />
        <stop offset="0.55" stopColor={C.silt} />
        <stop offset="0.8" stopColor="#2A4352" />
        <stop offset="1" stopColor={INK} />
      </linearGradient>
      <linearGradient id={`${id}shaft`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.caustic} stopOpacity={0.3 * (1 - 0.6 * dim)} />
        <stop offset="1" stopColor={C.caustic} stopOpacity={0} />
      </linearGradient>
    </defs>
    <rect x={-400} y={-400} width={1880} height={2720} fill={`url(#${id}w)`} /> {/* caption-band-ok */}
    {/* the sunlit surface seen from below, rippling */}
    <path d={`M-400,300 ${Array.from({length: 24}).map((_, i) => `Q${-360 + i * 80},${290 + 10 * Math.sin(f / 9 + i)} ${-320 + i * 80},300`).join(' ')} L1480,-400 L-400,-400 Z`} fill="#B9CFD7" opacity={0.55} />
    {/* soft diagonal caustic shafts falling right, none in the bar band x520 to 680 */}
    {[60, 250, 410, 760, 920].map((x0, i) => (
      <path key={i} d={`M${x0 - 40},300 L${x0 + 40},300 L${x0 + 150 + 20 * Math.sin(f / 30 + i)},1250 L${x0 + 40 + 20 * Math.sin(f / 30 + i)},1250 Z`}
        fill={`url(#${id}shaft)`} opacity={0.7 + 0.3 * Math.sin(f / 21 + i * 1.7)} />
    ))}
    {/* far ridge of the river bed */}
    <path d="M-400,1180 Q100,1120 400,1160 Q760,1200 1480,1130 L1480,2400 L-400,2400 Z" fill="#22394A" opacity={0.85} />
    {/* motes and current streaks drift right to left */}
    {Array.from({length: 34}).map((_, i) => {
      const x = ((1500 - ((f * (1.4 + (i % 4) * 0.5) + i * 173) % 1700)) - 200);
      const y = 360 + ((i * 251) % 900);
      return <circle key={i} cx={x} cy={y + 6 * Math.sin(f / 19 + i)} r={1.5 + (i % 3)} fill="#E4EEF1" opacity={0.35} />;
    })}
    {Array.from({length: 9}).map((_, i) => {
      const x = 1300 - ((f * 6 + i * 260) % 1700);
      const y = 420 + i * 95;
      return <path key={`s${i}`} d={`M${x},${y} l-90,0`} stroke="#DCE8EC" strokeWidth={2} opacity={0.22} strokeLinecap="round" />;
    })}
    {/* gravel bed and the near ledge */}
    <path d="M-400,1250 Q200,1210 600,1236 Q900,1256 1480,1226 L1480,2400 L-400,2400 Z" fill={C.gravel} />
    {Array.from({length: 26}).map((_, i) => (
      <ellipse key={i} cx={-60 + i * 48 + 10 * Math.sin(i * 3.1)} cy={1262 + (i % 3) * 16} rx={20 + (i % 4) * 6} ry={9 + (i % 3) * 3} fill={C.stone} stroke={INK} strokeWidth={2.5} />
    ))}
    <rect x={-400} y={1300} width={1880} height={1100} fill={INK} opacity={0.55} /> {/* caption-band-ok */}
  </g>
);

/** Clicky's scan bars: hard-edged pale caustic verticals at 45 percent with a nickel edge and nickel tick caps,
 *  joined to the lens by a faint 15 percent projection wedge. flick 0..1 brightens the middle bar (the b2 / b21 flicker). */
const ScanBars: React.FC<{f: number; lens: [number, number]; flick?: number; glow?: number}> = ({f, lens, flick = 0, glow = 1}) => (
  <g>
    <path d={`M${lens[0]},${lens[1]} L${BARS[0] - 8},${LANE.y1} L${BARS[BARS.length - 1] + 8},${LANE.y1} Z`} fill={C.caustic} opacity={0.15 * glow} />
    {BARS.map((x, i) => (
      <g key={i}>
        <rect x={x - 6} y={LANE.y0} width={12} height={LANE.y1 - LANE.y0} fill={C.caustic}
          opacity={(0.45 + 0.04 * Math.sin(f / 5 + i)) * glow + (i === 1 ? 0.45 * flick : 0)} stroke={C.nickel} strokeWidth={1} />
        <rect x={x - 11} y={LANE.y0 - 8} width={22} height={8} fill={C.nickel} stroke={INK} strokeWidth={2} />
        <rect x={x - 11} y={LANE.y1} width={22} height={8} fill={C.nickel} stroke={INK} strokeWidth={2} />
      </g>
    ))}
  </g>
);

/** one sockeye look for every fish: Salmon v3 ocean phase with a crimson flank wash */
const Sockeye: React.FC<{x: number; y: number; s?: number; f: number; facing?: 1 | -1; swim?: number}> = ({x, y, s = 0.8, f, facing = 1, swim = 1}) => (
  <g>
    <Salmon x={x} y={y} scale={s} f={f} facing={facing} spawning={false} swim={swim} caustics />
    <ellipse cx={x - facing * 10 * s} cy={y + 8 * s} rx={92 * s} ry={14 * s} fill={C.sockeye} opacity={0.35} />
  </g>
);

/** a fish swimming the lane: x at frame f for a fish that crosses x=cross at frame t, speed px a frame (sign = direction) */
const swimX = (f: number, t: number, v: number, cross = 600) => cross + v * (f - t);

/** Clicky: the TallyCounter clicker with its sonar-lens face. cues drive objectAct. */
const CLICKY_S = 2.1;
const Clicky: React.FC<{f: number; x: number; y: number; s?: number; cues?: number[]; toward?: number[]; mood?: 'grin' | 'beam' | 'flicker' | 'sweat' | 'wince' | 'look';
  count: string; needle: number; needleLen?: number; eyeDir?: number; sweat?: number; glow?: number; press?: number; brow?: number}> =
({f, x, y, s = CLICKY_S, cues = [], toward, mood = 'grin', count, needle, needleLen = 0.45, eyeDir = 0, sweat = 0, glow = 0.6, press = 0, brow = 0}) => {
  const act = objectAct(f, cues, {toward, seed: Math.round(x)}) as TallyActLike;
  return (
    <TallyCounter x={x} y={y} s={s} f={f} face mood={mood} count={count} needle={needle} needleLen={needleLen} eyeDir={eyeDir}
      sweatBead={sweat} lensGlow={glow} press={press} brow={brow} act={act} />
  );
};
const lensAt = (x: number, y: number, s = CLICKY_S): [number, number] => [x + TALLY_LENS.x * s, y + TALLY_LENS.y * s];

/** the bone coast chart, California to Alaska: silt blue Pacific on the left, kelp olive land, Alaska from akgeo */
const AKFIT = {x: 40, y: 470, w: 600};
const KENAI_P = akProject(-151.06, 60.49, AKFIT);
const NUSH_P = akProject(-157.8, 59.15, AKFIT);
type Tile = {id: string; x: number; y: number; lean: number; label?: string; ak?: boolean};
// heights: Table 7 nMANE (Balanced Sampling ID), illustrative, no numbers (art_direction.json marker_basis)
const TILES: Tile[] = [
  {id: 'nushagak', x: 150, y: 640, lean: 0.12, ak: true},
  {id: 'kenaiL', x: 300, y: 600, lean: 0.1, ak: true},
  {id: 'kenaiC', x: 420, y: 600, lean: -0.08, ak: true},
  {id: 'kenaiR', x: 540, y: 600, lean: 0.1, ak: true},
  {id: 'chemainus', x: 780, y: 900, lean: 1.0, label: 'BRITISH COLUMBIA'},
  {id: 'nanaimo', x: 910, y: 860, lean: 0.45},
  {id: 'elwha', x: 790, y: 1050, lean: 0.35},
  {id: 'dungeness', x: 920, y: 1030, lean: 0},
  {id: 'klamath', x: 780, y: 1190, lean: 0.25},
  {id: 'eel', x: 900, y: 1230, lean: 0.95, label: 'CALIFORNIA'},
  {id: 'mad', x: 1000, y: 1170, lean: 0.25},
];
const TILE = 104;
const BC = TILES[4];

const RiverTile: React.FC<{t: Tile; f: number; k: number; lit?: number}> = ({t, f, k, lit = 0}) => {
  if (k <= 0.01) return null;
  const drop = 1 - k;
  return (
    <g transform={`translate(${t.x} ${t.y - 120 * drop}) rotate(${-6 * drop})`} opacity={Math.min(1, k * 2)}>
      <ContactShadow cx={0} cy={TILE / 2 + 6} rx={TILE * 0.55} ry={8} opacity={0.35} blur={3} />
      <rect x={-TILE / 2 - 6} y={-TILE / 2 - 6} width={TILE + 12} height={TILE + 12} rx={8} fill={C.bone} stroke={INK} strokeWidth={4} />
      <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={4} fill={INK} />
      <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.45} rx={4} fill={C.silt} opacity={0.75} />
      {[0, 1].map((i) => <path key={i} d={`M${-TILE / 2 + 8},${-6 + i * 22 + 3 * Math.sin(f / 9 + i + t.x)} q${TILE / 4},-6 ${TILE / 2 - 8},0 q${TILE / 4},6 ${TILE / 2 - 8},0`} stroke={C.caustic} strokeWidth={2.5} fill="none" opacity={0.5} />)}
      {lit > 0.01 && <rect x={-TILE / 2 - 10} y={-TILE / 2 - 10} width={TILE + 20} height={TILE + 20} rx={10} fill="none" stroke={C.brassL} strokeWidth={6} opacity={lit} />}
    </g>
  );
};

/** a tilt marker on a tile: a cobalt post leaning toward UNDER (screen-left) by its lean, height by its size; a level dash at 0 */
const TiltMarker: React.FC<{t: Tile; k: number; f: number}> = ({t, k, f}) => {
  if (k <= 0.01) return null;
  const mag = Math.abs(t.lean);
  const top: [number, number] = [t.x, t.y - TILE / 2 - 8];
  if (mag < 0.01) {
    return <g opacity={k}><rect x={top[0] - 26} y={top[1] - 14} width={52} height={8} rx={4} fill={C.cobalt} stroke={C.bone} strokeWidth={2} /></g>;
  }
  const len = (24 + 150 * mag) * k;
  const ang = Math.sign(t.lean) * -(14 + 22 * Math.min(1, mag)) + 1.2 * Math.sin(f / 7 + t.x);
  return (
    <g transform={`translate(${top[0]} ${top[1]}) rotate(${ang})`}>
      <rect x={-6} y={-len} width={12} height={len} rx={5} fill={C.cobalt} stroke={C.bone} strokeWidth={2} />
      <path d={`M-14,${-len + 4} L0,${-len - 18} L14,${-len + 4} Z`} fill={C.cobalt} stroke={C.bone} strokeWidth={2} />
    </g>
  );
};

const CoastChart: React.FC<{f: number; deal: (i: number) => number; lit?: number; markers?: number; labels?: number; pins?: (i: number) => number}> =
({f, deal, lit = 0, markers = 0, labels = 0, pins}) => (
  <g>
    <rect x={-400} y={-400} width={1880} height={2720} fill={C.boneD} /> {/* caption-band-ok */}
    <rect x={40} y={440} width={1000} height={900} rx={10} fill={C.bone} stroke={INK} strokeWidth={5} />
    {/* Pacific */}
    <path d="M44,444 L700,444 L690,780 Q640,860 690,940 Q650,1010 700,1080 Q660,1150 700,1220 Q680,1290 720,1336 L44,1336 Z" fill={C.silt} opacity={0.85} />
    {Array.from({length: 7}).map((_, i) => <path key={i} d={`M70,${860 + i * 66} q120,${-8 + 4 * Math.sin(f / 20 + i)} 240,0 t240,0`} stroke={C.caustic} strokeWidth={2} fill="none" opacity={0.35} />)}
    {/* the lower coast, land east of the shore */}
    <path d="M700,760 L1036,760 L1036,1336 L720,1336 Q680,1290 700,1220 Q660,1150 700,1080 Q650,1010 690,940 Q640,860 690,780 Z" fill={C.kelp} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <AlaskaOutline x={AKFIT.x} y={AKFIT.y} w={AKFIT.w} fill={C.kelp} stroke={INK} strokeWidth={3} shadow={4} shadowColor={C.kelpD} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <line key={i} x1={44 + i * 125} y1={444} x2={44 + i * 125} y2={1336} stroke={C.grid} strokeWidth={1.5} opacity={0.35} />)}
    {TILES.map((t, i) => <RiverTile key={t.id} t={t} f={f} k={deal(i)} lit={t.ak ? lit : 0} />)}
    {pins && TILES.filter((t) => t.ak).map((t, i) => {
      const k = pins(i);
      if (k <= 0.01) return null;
      const lab = t.id === 'nushagak' ? 'NUSHAGAK' : 'KENAI';
      return (
        <g key={t.id} transform={`translate(${t.x} ${t.y - TILE / 2 - 30 - 80 * (1 - k)}) scale(${1 + 0.2 * Math.sin(k * Math.PI)})`} opacity={Math.min(1, k * 2)}>
          <circle r={14} fill={C.brass} stroke={INK} strokeWidth={4} />
          <circle r={4} cx={-4} cy={-4} fill="#fff" opacity={0.7} />
          <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={INK} stroke={C.bone} strokeWidth={6} paintOrder="stroke">{lab}</text>
        </g>
      );
    })}
    {TILES.map((t) => <TiltMarker key={`m${t.id}`} t={t} k={markers} f={f} />)}
    {labels > 0.01 && TILES.filter((t) => t.label).map((t) => (
      <text key={`l${t.id}`} x={t.x - 70} y={t.y + TILE / 2 + 44} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={INK}
        stroke={C.bone} strokeWidth={7} paintOrder="stroke" opacity={labels}>{t.label}</text>
    ))}
  </g>
);

// ================================================================== S1 the one that slipped by
// Clicky grins on its ledge and clicks each sockeye through the bars; one drafts in another's slipstream and coasts
// past unclicked (lands by 1.2 s), Clicky's eyes flicker after it late, then it beams at a tidy total, needle one notch UNDER.
const CK = {x: 270, y: 1170};
const S1_FISH: {t: number; y: number; click: boolean; s?: number}[] = [
  {t: 4, y: 800, click: true},
  {t: 26, y: 890, click: true},     // the leader of the drafting pair
  {t: 33, y: 905, click: false, s: 0.72}, // the drafter, tucked in its slipstream
  {t: 70, y: 960, click: true},
  {t: 108, y: 820, click: true},
];
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const v = 15;
  const clicks = S1_FISH.filter((x) => x.click).map((x) => x.t);
  const n = clicks.filter((t) => f >= t).length;
  const press = clicks.reduce((m, t) => Math.max(m, f >= t && f < t + 6 ? 1 - (f - t) / 6 : 0), 0);
  const flick = clamp01(1 - Math.abs(f - 33) / 5);
  const miss = f > 36 && f < 60;
  const beam = f >= b(3);
  return (
    <Frame p={p} cam={{z: lerp(1.0, 1.05, easeIO(f, 0, 140)), fx: 540, fy: 960}} grade="underwater" bg={C.silt} overlay={
      <g>
        <text x={540} y={505} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={10} paintOrder="stroke">ONE FISH SLIPS</text>
        <text x={540} y={585} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={10} paintOrder="stroke">PAST THE CLICK</text>
      </g>}>
      <WaterSet f={f} id="w1" />
      <ScanBars f={f} lens={lensAt(CK.x, CK.y)} flick={flick} />
      {S1_FISH.map((x, i) => <Sockeye key={i} x={swimX(f, x.t, v)} y={x.y} s={x.s ?? 0.8} f={f + i * 7} swim={x.click ? 1 : 0.25} />)}
      <Clicky f={f} x={CK.x} y={CK.y} cues={[b(2) + 8, b(3)]} toward={[1, 1]} mood={beam ? 'beam' : miss ? 'flicker' : 'grin'}
        count={String(412 + n).padStart(4, '0')} needle={-0.2 + 0.04 * Math.sin(f / 9)} eyeDir={miss ? 1 : 0.4} press={press} />
    </Frame>
  );
};

// ================================================================== S2 eleven windows
// The cutaway flips face down into a card in the bench corner and stays there; eleven river tiles deal off a separate
// stack onto the coast chart; four light on the Alaska outline; the plate lands on "four"; pins drop on "Alaska's".
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const flip = easeIO(f, 0, 14);
  const deal = (i: number) => ease(f, b(5) + i * 3, 10);
  const lit = ease(f, b(6), 10);
  const pins = (i: number) => ease(f, b(23) + i * 6, 10);
  return (
    <Frame p={p} cam={{z: lerp(1.08, 1.0, easeIO(f, 0, 60)), fx: 540, fy: 900}} grade="bench_lamp" bg={C.boneD} overlay={
      <Plate text="4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK" displayLines={['4 OF 11 SITES IN ALASKA', 'KENAI · NUSHAGAK']} y={985} x={360} size={38} p={ease(f, b(6), 8)} />}>
      <CoastChart f={f} deal={deal} lit={lit} pins={pins} />
      {/* the flipped cutaway: a face-down card in the bench corner */}
      <g transform={`translate(${lerp(540, 130, flip)} ${lerp(960, 1290, flip)}) scale(${lerp(1, 0.13, flip)} ${lerp(1, 0.13, flip) * Math.abs(Math.cos(flip * Math.PI))})`}>
        <rect x={-540} y={-500} width={1080} height={1000} rx={30} fill={flip > 0.5 ? C.boneD : C.silt} stroke={INK} strokeWidth={30} />
        {flip > 0.5 && <path d="M-400,-360 L400,360 M400,-360 L-400,360" stroke={C.grid} strokeWidth={30} opacity={0.6} />}
      </g>
      {/* the separate tile stack the tiles deal from */}
      <g transform="translate(960 1290)">
        {[0, 1, 2].map((i) => <rect key={i} x={-56} y={-56 - i * 7} width={112} height={112} rx={8} fill={C.bone} stroke={INK} strokeWidth={4} opacity={deal(10) < 1 || i === 0 ? 1 : 0.3} />)}
      </g>
      <Clicky f={f} x={560} y={1235} s={1.25} cues={[b(4) + 4, b(6)]} toward={[-1, -1]} mood={lit > 0.5 ? 'beam' : 'look'}
        count="0416" needle={-0.2} eyeDir={-0.4} brow={-0.4} />
    </Frame>
  );
};

// ================================================================== S3 what the count is for (the stake, played straight)
// A daylight overcast Kenai bank in real depth: sky, snow peaks, a spruce bank, moving milky silt blue water, a bone work
// boat with a nickel waterline stripe at its line, a faceless sonar station on a bank mount (submerged head on a pipe rail,
// cable up the bank to a weatherproof box with a solar panel), the ADF&G plate, then the float line pays out and stops
// hard at a bone marker buoy on "limits". One push in. No Clicky, no tile, no test plate in this world.

import {FormGradient, tones} from "./lib/lighting";

/** runner c local depth stage (S3, S4, S6): ONE camera over planes at real z, authored in screen coordinates.
 *  Each plane is pre-scaled by (P + z) / P so at camera rest it draws exactly where it was authored, and the camera
 *  (dolly z, boom y, truck x, tilt rotX) then moves every plane by its own depth: parallax is arithmetic, not tuning. */
const P3 = 1400;
type Cam3 = {x?: number; y?: number; z?: number; rotX?: number};
type Layer = {z: number; node: React.ReactNode};
const Frame3D: React.FC<{p: SP; cam: Cam3; grade: Grade; sun?: number; overlay?: React.ReactNode; bg?: string; layers: Layer[]}> =
({p, cam, grade, sun, overlay, bg = C.silt, layers}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const d = DG[grade], g = GL[grade];
  const {x = 0, y = 0, z = 0, rotX = 0} = cam;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', perspective: `${P3}px`, perspectiveOrigin: '50% 50%',
        transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px)`}}>
        <div style={{position: 'absolute', inset: 0, width: W, height: H, transformStyle: 'preserve-3d',
          transform: `translateZ(${z}px) rotateX(${-rotX}deg) translateX(${-x}px) translateY(${-y}px)`}}>
          {layers.map((l, i) => (
            <div key={i} style={{position: 'absolute', inset: 0, width: W, height: H, transformStyle: 'preserve-3d',
              transform: `translateZ(${-l.z}px) scale(${(P3 + l.z) / P3})`, transformOrigin: '50% 50%'}}>
              <SVG>{l.node}</SVG>
            </div>
          ))}
        </div>
      </div>
      <SVG><DayGrade f={p.f} {...d} sunIntensity={sun ?? d.sunIntensity} amount={d.amount * 0.5} /></SVG>
      <GradeLayer f={p.f} bloom={g.bloom} vignette={g.vignette} grain={g.grain} warmth={g.warmth} />
      {overlay && <SVG>{overlay}</SVG>}
    </AbsoluteFill>
  );
};

/** the Kenai work boat, drawn here so it carries no crimson: bone hull, nickel waterline stripe, bone wheelhouse,
 *  nickel rails, a grey net reel aft, a stern cleat the float line leaves from. Stern is local x -170. */
const KenaiBoat: React.FC<{x: number; y: number; s?: number; f: number; tug?: number}> = ({x, y, s = 1, f, tug = 0}) => {
  const t = tones(C.bone);
  const rock = 1.8 * Math.sin(f / 16) - 2.5 * tug;
  const lift = 3 * Math.sin(f / 13);
  return (
    <g transform={`translate(${x} ${y + lift}) scale(${s}) rotate(${rock})`}>
      <FormGradient id="s3hull" t={t} />
      {/* reflection and wake on the water */}
      <ellipse cx={0} cy={22} rx={200} ry={14} fill={INK} opacity={0.22} />
      <path d={`M190,${10} q30,4 60,0 M210,${20} q40,5 80,-2`} stroke="#DCE6E9" strokeWidth={3} fill="none" opacity={0.6} strokeLinecap="round" />
      {/* hull */}
      <path d="M-175,-46 L170,-56 Q205,-54 214,-30 L190,8 Q60,20 -150,14 Q-176,6 -175,-46 Z" fill="url(#s3hull)" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-170,-6 Q30,4 196,-4" stroke={C.nickel} strokeWidth={9} fill="none" />
      <path d="M-170,-6 Q30,4 196,-4" stroke={INK} strokeWidth={1.5} fill="none" opacity={0.5} transform="translate(0 5)" />
      <path d="M-168,-40 L172,-50" stroke="#FFFFFF" strokeWidth={3} opacity={0.6} />
      <path d="M150,-54 Q200,-52 210,-30 L188,4 Q170,6 150,8 Q172,-20 150,-54 Z" fill={t.shade} opacity={0.45} />
      {/* rub rail and stanchions */}
      <path d="M-172,-50 L172,-60" stroke={INK} strokeWidth={5} />
      {Array.from({length: 7}).map((_, i) => <line key={i} x1={-150 + i * 48} y1={-50 - i * 1.4} x2={-150 + i * 48} y2={-84 - i * 1.4} stroke={C.nickel} strokeWidth={4} />)}
      <path d="M-152,-84 L140,-92" stroke={C.nickel} strokeWidth={4} />
      {/* wheelhouse */}
      <path d="M20,-58 L24,-150 Q26,-162 40,-162 L128,-164 Q142,-164 144,-150 L150,-60 Z" fill={C.bone} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
      <path d="M132,-160 L144,-150 L150,-60 L136,-60 Z" fill={C.boneD} />
      <rect x={14} y={-176} width={140} height={16} rx={4} fill={C.nickel} stroke={INK} strokeWidth={4} />
      {[40, 78, 112].map((wx, i) => <rect key={i} x={wx} y={-142} width={26} height={30} rx={3} fill="#9FB4BD" stroke={INK} strokeWidth={3.5} />)}
      {[40, 78, 112].map((wx, i) => <path key={`g${i}`} d={`M${wx + 4},${-138} l10,0 l-10,14 Z`} fill="#fff" opacity={0.5} />)}
      {/* mast, antenna, boom */}
      <line x1={84} y1={-176} x2={84} y2={-250} stroke={INK} strokeWidth={6} />
      <line x1={64} y1={-232} x2={104} y2={-232} stroke={INK} strokeWidth={4} />
      <line x1={-60} y1={-56} x2={-60} y2={-170} stroke={INK} strokeWidth={7} />
      <line x1={-60} y1={-160} x2={-160} y2={-90} stroke={INK} strokeWidth={5} />
      <line x1={-60} y1={-170} x2={84} y2={-236} stroke={C.nickel} strokeWidth={2.5} />
      {/* net reel aft, grey and nickel */}
      <g transform="translate(-112,-82)">
        <circle r={28} fill="#7E878C" stroke={INK} strokeWidth={5} />
        <circle r={18} fill="#5D666B" stroke={INK} strokeWidth={4} />
        <g transform={`rotate(${f * 2})`}>{[0, 60, 120].map((a) => <line key={a} x1={0} y1={-16} x2={0} y2={16} stroke={C.nickel} strokeWidth={3} transform={`rotate(${a})`} />)}</g>
      </g>
      {/* stern cleat */}
      <rect x={-178} y={-60} width={16} height={10} rx={3} fill={C.nickel} stroke={INK} strokeWidth={3} />
      {/* skipper's silhouette in the wheelhouse, no face */}
      <path d="M92,-112 q0,-20 14,-20 q14,0 14,20 Z" fill={C.sleeve} opacity={0.85} />
    </g>
  );
};

/** the faceless sonar station: a grey sonar head with a flat dark window on a steel pipe rail at the waterline,
 *  its cable climbing the bank to a weatherproof box on a post with a small solar panel. */
const SonarStation: React.FC<{f: number}> = ({f}) => (
  <g>
    {/* the bank mount: two steel pipe rails driven into the gravel, running down into the water */}
    <path d="M70,1150 L330,1078" stroke={INK} strokeWidth={14} strokeLinecap="round" />
    <path d="M70,1150 L330,1078" stroke="#8E989D" strokeWidth={8} strokeLinecap="round" />
    <path d="M110,1176 L360,1100" stroke={INK} strokeWidth={14} strokeLinecap="round" />
    <path d="M110,1176 L360,1100" stroke="#A4AEB2" strokeWidth={8} strokeLinecap="round" />
    {[[120, 1136, 150, 1162], [220, 1108, 252, 1134]].map(([a, b2, c, d], i) => <line key={i} x1={a} y1={b2} x2={c} y2={d} stroke={INK} strokeWidth={6} />)}
    {/* the sonar head at the end of the rail, half under the surface */}
    <g transform={`translate(352 1086) rotate(${-14 + 0.6 * Math.sin(f / 11)})`}>
      <rect x={-34} y={-26} width={86} height={52} rx={10} fill="#7F898E" stroke={INK} strokeWidth={5} />
      <rect x={44} y={-22} width={16} height={44} rx={3} fill="#2B3A44" stroke={INK} strokeWidth={4} />
      <rect x={-26} y={-20} width={60} height={8} rx={3} fill="#B4BEC2" opacity={0.8} />
      <rect x={-48} y={-14} width={16} height={28} rx={4} fill="#5E676C" stroke={INK} strokeWidth={4} />
    </g>
    {/* the surface laps over the submerged half of the head */}
    <path d={`M300,${1094 + 3 * Math.sin(f / 7)} q30,-6 60,0 t60,0 L430,1140 L300,1140 Z`} fill={C.silt} opacity={0.72} />
    <path d={`M300,${1094 + 3 * Math.sin(f / 7)} q30,-6 60,0 t60,0`} stroke="#DCE6E9" strokeWidth={3} fill="none" opacity={0.8} />
    {/* cable up the bank to the box */}
    <path d="M300,1092 C250,1110 200,1120 170,1080 S150,980 150,960" stroke={INK} strokeWidth={6} fill="none" />
    {/* the post, the weatherproof box and the solar panel */}
    <rect x={142} y={880} width={16} height={290} fill="#6E787C" stroke={INK} strokeWidth={4} />
    <ContactShadow cx={150} cy={1172} rx={60} ry={9} opacity={0.4} />
    <g transform="translate(150 930)">
      <rect x={-62} y={-50} width={124} height={100} rx={8} fill="#9AA4A9" stroke={INK} strokeWidth={6} />
      <rect x={-54} y={-42} width={108} height={14} rx={3} fill="#C4CCD0" opacity={0.85} />
      <line x1={-62} y1={10} x2={62} y2={10} stroke={INK} strokeWidth={2.5} opacity={0.6} />
      <rect x={42} y={-12} width={12} height={22} rx={3} fill="#6E787C" stroke={INK} strokeWidth={3} />
      <circle cx={-40} cy={32} r={5} fill="#6E787C" stroke={INK} strokeWidth={2} />
      <circle cx={40} cy={32} r={5} fill="#6E787C" stroke={INK} strokeWidth={2} />
    </g>
    <g transform="translate(150 852) rotate(-18)">
      <rect x={-70} y={-12} width={140} height={22} fill="#2B3A44" stroke={INK} strokeWidth={5} />
      {[-35, 0, 35].map((xx) => <line key={xx} x1={xx} y1={-12} x2={xx} y2={10} stroke={C.nickel} strokeWidth={2} opacity={0.7} />)}
      <path d="M-66,-8 L-20,-8" stroke="#E4E9EA" strokeWidth={3} opacity={0.6} />
    </g>
    <line x1={150} y1={862} x2={150} y2={882} stroke={INK} strokeWidth={6} />
  </g>
);

const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // the line pays out accelerating and stops hard on "limits" (13.94 s), then the buoy dunks and the line rings
  const tLim = Math.round((13.94 - 10.74) * 30);
  const t0 = tLim - 26;
  const u = clamp01((f - t0) / (tLim - t0));
  const pay = f < t0 ? 0 : u * u * (1.6 - 0.6 * u);
  const hit = f >= tLim ? Math.exp(-(f - tLim) / 7) : 0;
  const ring = f >= tLim ? 7 * Math.exp(-(f - tLim) / 9) * Math.sin((f - tLim) / 1.6) : 0;
  const buoy = {x: 310, y: 958};
  const boat = {x: 790, y: 1000, s: 1.15};
  const stern: [number, number] = [boat.x - 170 * boat.s, boat.y - 56 * boat.s];
  const endX = lerp(stern[0], buoy.x + 28, pay), endY = lerp(stern[1], buoy.y - 8, pay);
  const sag = 26 * (1 - pay) + 10 - 8 * hit + ring;
  const push = easeIO(f, 0, p.dur);
  // water streak field: perspective, faster and bigger toward the near bank
  const streaks = Array.from({length: 34}).map((_, i) => {
    const row = i % 10, depth = row / 9;
    const y = 790 + depth * 400 + ((i * 37) % 18);
    const v = 1.2 + depth * 3.4;
    const len = 30 + depth * 90;
    const x = 1300 - ((f * v + i * 211) % 1700);
    return {x, y, len, w: 1.5 + depth * 2.5, o: 0.28 + 0.3 * depth};
  });
  return (
    <Frame3D p={p} cam={{z: 170 * push, y: -10 * push}} grade="kenai_overcast" sun={0.25} bg={C.sky} overlay={
      <Plate text="ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS" displayLines={['ADF&G', 'KENAI RM 19 SONAR', 'RUN SIZE · FISHING LIMITS']} x={540} y={560} size={40} p={ease(f, b(8), 8)} />}
      layers={[
        {z: 2600, node: (
          <g>
            <defs>
              <linearGradient id="s3sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#CDD5D8" /><stop offset="0.6" stopColor={C.sky} /><stop offset="1" stopColor="#EEF1F1" />
              </linearGradient>
            </defs>
            <rect x={-1400} y={-1400} width={3900} height={2600} fill="url(#s3sky)" />
            {/* overcast cloud banks drifting */}
            {[[-200, 160, 520], [380, 250, 620], [900, 120, 560], [-500, 330, 700], [600, 380, 520]].map(([cx, cy, rw], i) => (
              <ellipse key={i} cx={cx - (f * 0.25 * (1 + i * 0.2)) % 200} cy={cy} rx={rw} ry={46 + i * 6} fill="#F4F6F6" opacity={0.55} />
            ))}
          </g>)},
        {z: 1500, node: (
          <g>
            <path transform="translate(0 70)" d="M-700,640 L-420,420 L-260,520 L-60,300 L120,470 L260,380 L420,250 L600,430 L760,320 L940,470 L1120,340 L1320,480 L1700,400 L1700,700 L-700,700 Z" fill="#AEB9BE" stroke="#5B6A72" strokeWidth={3} strokeLinejoin="round" />
            <path transform="translate(0 70)" d="M-60,300 L-10,350 L-40,346 L-70,360 Z M420,250 L478,310 L446,304 L410,322 L392,286 Z M760,320 L806,366 L770,362 Z M1120,340 L1168,388 L1130,384 Z" fill="#F7F9F9" />
            <path transform="translate(0 70)" d="M-700,600 Q-300,560 0,610 Q400,660 800,600 Q1200,560 1700,620 L1700,700 L-700,700 Z" fill="#9BA8AD" opacity={0.8} />
          </g>)},
        {z: 700, node: (
          <g>
            <rect x={-900} y={730} width={2900} height={60} fill={C.kelpD} />
            {Array.from({length: 46}).map((_, i) => {
              const x = -640 + i * 52 + ((i * 29) % 17), h = 130 + ((i * 37) % 90), sway = 1.5 * Math.sin(f / 24 + i);
              return <path key={i} d={`M${x},760 l-26,0 l${26 + sway},${-h * 0.45} l-18,0 l${18 + sway},${-h * 0.35} l-11,0 l${11 + sway},${-h * 0.2} l${11 - sway},${h * 0.2} l-11,0 l${18 - sway},${h * 0.35} l-18,0 l${26 - sway},${h * 0.45} Z`}
                fill={i % 3 ? C.kelp : C.kelpD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;
            })}
          </g>)},
        {z: 320, node: (
          <g>
            <defs>
              <linearGradient id="s3water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.haze} /><stop offset="0.35" stopColor="#5D7B8A" /><stop offset="1" stopColor={C.silt} />
              </linearGradient>
            </defs>
            <rect x={-900} y={756} width={2900} height={1100} fill="url(#s3water)" />
            {/* the spruce bank's reflection, broken by the current */}
            {Array.from({length: 7}).map((_, i) => (
              <rect key={i} x={-900} y={760 + i * 9} width={2900} height={5} fill={C.kelpD} opacity={0.32 - i * 0.04}
                transform={`translate(${6 * Math.sin(f / 9 + i)} 0)`} />
            ))}
            {streaks.map((s, i) => <path key={i} d={`M${s.x},${s.y} q${-s.len / 2},${-3} ${-s.len},0`} stroke="#E4EEF0" strokeWidth={s.w} opacity={s.o} fill="none" strokeLinecap="round" />)}
            {/* glints */}
            {Array.from({length: 14}).map((_, i) => {
              const x = 1200 - ((f * 2.2 + i * 157) % 1500), y = 800 + ((i * 83) % 360);
              return <ellipse key={`g${i}`} cx={x} cy={y} rx={6 + (i % 3) * 3} ry={1.8} fill="#FFFFFF" opacity={0.35 + 0.3 * Math.sin(f / 4 + i)} />;
            })}
          </g>)},
        {z: 220, node: (
          <g>
            {/* the float line off the stern, its floats appearing as it pays out */}
            {pay > 0.01 && <path d={`M${stern[0]},${stern[1]} Q${(stern[0] + endX) / 2},${(stern[1] + endY) / 2 + sag} ${endX},${endY}`} stroke={C.bone} strokeWidth={4} fill="none" />}
            {Array.from({length: 8}).map((_, i) => {
              const uu = (i + 1) / 9;
              if (uu > pay) return null;
              const k = uu / Math.max(0.01, pay);
              const px = lerp(stern[0], endX, k), py = lerp(stern[1], endY, k) + sag * 4 * k * (1 - k) * 0.5 + 10;
              return <ellipse key={i} cx={px} cy={py + 2 * Math.sin(f / 6 + i)} rx={10} ry={6} fill={C.bone} stroke={INK} strokeWidth={2.5} />;
            })}
            {/* the bone marker buoy: one river ink band, a nickel top ring; it dunks and bobs as the line goes taut */}
            <g transform={`translate(${buoy.x + 6 * hit} ${buoy.y + 4 * Math.sin(f / 9) + 14 * hit}) rotate(${10 * hit + 3 * Math.sin(f / 13)})`}>
              <ellipse cx={0} cy={34} rx={56 + 20 * hit} ry={9} fill="none" stroke="#E4EEF0" strokeWidth={3} opacity={0.4 + 0.5 * hit} />
              <ellipse cx={0} cy={32} rx={44} ry={8} fill={INK} opacity={0.3} />
              <path d="M-32,30 Q-36,-44 0,-60 Q36,-44 32,30 Z" fill={C.bone} stroke={INK} strokeWidth={5} />
              <path d="M18,-40 Q30,-10 26,26 L32,30 Q36,-44 0,-60 Z" fill={C.boneD} />
              <rect x={-34} y={-12} width={68} height={18} fill={INK} />
              <ellipse cx={0} cy={-60} rx={15} ry={6} fill={C.nickel} stroke={INK} strokeWidth={3} />
              <path d="M-20,-40 Q-24,-10 -22,16" stroke="#fff" strokeWidth={4} opacity={0.5} fill="none" />
            </g>
            <KenaiBoat x={boat.x} y={boat.y} s={boat.s} f={f} tug={hit} />
          </g>)},
        {z: 0, node: (
          <g transform="translate(0 70)">
            {/* the near bank: gravel down to well below the frame bottom, so nothing pale shows at any push */}
            <path d="M-900,1130 Q-200,1096 200,1128 Q620,1160 900,1120 Q1300,1090 2000,1124 L2000,2900 L-900,2900 Z" fill={C.stone} stroke={INK} strokeWidth={4} />
            <path d="M-900,1180 Q300,1160 1000,1186 Q1500,1196 2000,1176 L2000,2900 L-900,2900 Z" fill="#4E544E" />
            {Array.from({length: 40}).map((_, i) => (
              <ellipse key={i} cx={-120 + i * 36 + ((i * 53) % 25)} cy={1150 + ((i * 41) % 200)} rx={10 + (i % 4) * 6} ry={5 + (i % 3) * 3} fill={i % 2 ? C.gravel : '#6A7069'} stroke={INK} strokeWidth={2} />
            ))}
            {/* the waterline lapping the near bank */}
            <path d={`M-900,${1128 + 3 * Math.sin(f / 8)} Q-200,${1092 + 3 * Math.sin(f / 8 + 1)} 200,${1124} Q620,${1156 + 3 * Math.sin(f / 7)} 900,1118 Q1300,1088 2000,1122`} stroke="#DCE6E9" strokeWidth={4} fill="none" opacity={0.75} />
            <g transform="translate(100 1110) scale(1.25) translate(-70 -1180)"><SonarStation f={f} /></g>
          </g>)},
        {z: -260, node: (
          <g>
            {/* foreground: a dark boulder and sedge, out of focus, framing the bottom of the 9:16 */}
            <path d="M-120,1980 Q-60,1560 220,1520 Q420,1510 470,1700 L520,2200 L-120,2200 Z" fill="#3E443F" stroke={INK} strokeWidth={6} />
            <path d="M40,1580 Q200,1540 330,1600" stroke="#6A7069" strokeWidth={10} fill="none" opacity={0.6} strokeLinecap="round" />
            <path d="M760,2100 Q820,1640 1020,1600 Q1200,1590 1240,1800 L1240,2200 Z" fill="#363C37" stroke={INK} strokeWidth={6} />
            {Array.from({length: 16}).map((_, i) => {
              const bx = (i < 8 ? -40 + i * 34 : 860 + (i - 8) * 34), h = 260 + ((i * 47) % 160), sw = 10 * Math.sin(f / 20 + i);
              return <path key={i} d={`M${bx},1720 q${8 + sw / 2},${-h / 2} ${18 + sw},${-h}`} stroke={i % 2 ? C.kelp : C.kelpD} strokeWidth={9} fill="none" strokeLinecap="round" />;
            })}
          </g>)},
      ]} />
  );
};

// ================================================================== S4 the fold
// The film's mechanism, filling the frame. A double steel tape case slams onto the bench's zero, the blades pay out
// UNDER left and OVER right across the whole bench, then the UNDER blade swings up and over and lands flat on the OVER
// blade so UNDER 3 and OVER 3 sit on one mark, two NMAE grade tags drop onto that mark and it holds. On "So they added"
// it snaps open into a cobalt minus-to-plus line, a big two-pan scale rolls in, NMNE and NMANE land on "two scores",
// HOW FAR OFF flips to WHICH WAY and Clicky's needle twitches further toward UNDER. Lamp-lit bench with real objects.
const TAPE = {x: 540, y: 820, reach: 490, hw: 90, h: 80, mark: 390};
const GradeTag: React.FC<{x: number; y: number; text: string; rot?: number; s?: number}> = ({x, y, text, rot = 0, s = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ContactShadow cx={0} cy={36} rx={70} ry={8} opacity={0.4} blur={4} />
    <path d="M-74,-30 L50,-30 L76,0 L50,30 L-74,30 Z" fill={C.nickel} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-68,-24 L46,-24" stroke="#E4E9EB" strokeWidth={3} opacity={0.8} />
    <circle cx={48} cy={0} r={7} fill={C.bone} stroke={INK} strokeWidth={3} />
    <text x={-14} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>{text}</text>
  </g>
);
/** a point on a blade at distance d from the case centre. side -1 is the folding UNDER blade, th its fold angle 0..PI. */
const bladePt = (d: number, side: number, th: number, lift: number): [number, number] => {
  if (side > 0) return [TAPE.x + d, TAPE.y];
  return [TAPE.x - d * Math.cos(th), TAPE.y - d * Math.sin(th) * 0.42 - lift];
};
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slam = ease(f, 0, 8);
  const out = easeIO(f, b(10), 16);
  const foldK = easeIO(f, b(11), 12);
  const fold = Math.min(1, foldK + 0.04 * settle(f, b(11) + 12, 1, 3));
  const open = f >= b(12) ? Math.min(1.08, ease(f, b(12), 9)) : 0;
  const th = Math.PI * (open > 0 ? Math.max(0, 1 - open) : fold);
  const lift = 20 * (open > 0 ? Math.max(0, 1 - open) : foldK);
  const reach = TAPE.hw + (TAPE.reach - TAPE.hw) * out;
  const cob = clamp01(open * 1.2);
  const tag1 = ease(f, b(11) + 14, 8), tag2 = ease(f, b(11) + 26, 8);
  const tagsOff = ease(f, b(12), 8);
  const scaleIn = ease(f, b(12) + 6, 24);
  const tTwo = Math.round((20.44 - 15.18) * 30);
  const flipT = clamp01((f - b(13)) / 10);
  const token = flipT < 0.5 ? 'HOW FAR OFF' : 'WHICH WAY';
  const twitch = f >= b(13) ? -0.45 + settle(f, b(13), 0.14, 4) : f >= b(12) ? -0.25 - 0.05 * settle(f, b(12), 1, 4) : -0.12;
  const tabsK = out * (1 - clamp01(open * 3));
  const steel = (k: number) => (k > 0 ? C.cobalt : '#CDD2C6');
  const truck = easeIO(f, 0, p.dur);
  const ticks = Array.from({length: Math.floor((TAPE.reach - TAPE.hw) / 24) + 1}).map((_, i) => TAPE.hw + 12 + i * 24);
  const Blade: React.FC<{side: number}> = ({side}) => {
    const th2 = side < 0 ? th : 0, lf = side < 0 ? lift : 0;
    const a = bladePt(TAPE.hw - 6, side, th2, lf), e = bladePt(reach, side, th2, lf);
    const hh = TAPE.h / 2;
    const face = cob > 0.01 ? C.cobalt : '#D9DDD2';
    return (
      <g>
        {side > 0 || th2 < 0.2 ? <ContactShadow cx={(a[0] + e[0]) / 2} cy={TAPE.y + hh + 6} rx={Math.abs(e[0] - a[0]) / 2} ry={7} opacity={0.35} blur={4} /> : null}
        <path d={`M${a[0]},${a[1] - hh} L${e[0]},${e[1] - hh} L${e[0]},${e[1] + hh} L${a[0]},${a[1] + hh} Z`} fill={face} stroke={cob > 0.01 ? C.cobaltD : INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M${a[0]},${a[1] - hh + 6} L${e[0]},${e[1] - hh + 6}`} stroke="#FFFFFF" strokeWidth={3} opacity={0.6} />
        {cob < 0.5 && ticks.filter((d) => d < reach - 4).map((d) => {
          const q = bladePt(d, side, th2, lf);
          const n = Math.round((d - TAPE.hw) / 24);
          const major = n % 5 === 0 && n > 0;
          return <line key={d} x1={q[0]} y1={q[1] - hh} x2={q[0]} y2={q[1] - hh + (major ? 26 : 14)} stroke={INK} strokeWidth={major ? 3.5 : 2} />;
        })}
        {cob < 0.5 && [1, 2, 3].map((k) => {
          const d = TAPE.hw + k * 100;
          if (d > reach - 20) return null;
          const q = bladePt(d, side, th2, lf);
          return <text key={k} x={q[0]} y={q[1] + 30} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={INK}>{k}</text>;
        })}
        {/* the end hook */}
        <rect x={e[0] - (side > 0 ? 0 : 12) * (th2 > Math.PI / 2 ? -1 : 1)} y={e[1] - hh - 8} width={12} height={TAPE.h + 16} rx={3} fill={face === C.cobalt ? C.cobaltD : C.brass} stroke={INK} strokeWidth={3} />
      </g>
    );
  };
  // the tab on each blade at its mark: UNDER above the folding blade, OVER below the fixed one
  const tabD = Math.min(TAPE.mark, reach - 20);
  const underAt = bladePt(tabD, -1, th, lift), overAt = bladePt(tabD, 1, 0, 0);
  const folded = fold > 0.98 && open <= 0;
  return (
    <Frame3D p={p} cam={{x: lerp(-18, 18, truck), z: 70 * truck}} grade="bench_lamp" bg={C.bone} overlay={
      <g>
        <Plate text="NMAE · OVER AND UNDER COUNTED THE SAME" displayLines={['NMAE', 'OVER AND UNDER COUNTED THE SAME']} y={500} size={40} p={ease(f, b(11) + 12, 8) * (1 - ease(f, b(12), 6))} />
        <Plate text="NEW METRICS · NMNE · NMANE" displayLines={['NEW METRICS', 'NMNE · NMANE']} y={500} size={46} p={ease(f, tTwo, 8) * (1 - ease(f, b(13), 6))} />
        <Plate text="HOW FAR OFF · WHICH WAY" displayLines={['HOW FAR OFF', 'WHICH WAY']} y={500} size={46} tone="dir" p={ease(f, b(13) + 4, 8)} />
      </g>}
      layers={[
        {z: 60, node: (
          <g>
            <defs>
              <radialGradient id="s4pool" cx="0.66" cy="0.42" r="0.62">
                <stop offset="0" stopColor="#FFF1D6" /><stop offset="0.45" stopColor={C.bone} /><stop offset="1" stopColor="#BFB29A" />
              </radialGradient>
            </defs>
            <rect x={-700} y={-700} width={2480} height={3320} fill="url(#s4pool)" />
            {Array.from({length: 40}).map((_, i) => <line key={i} x1={-700} y1={-400 + i * 80} x2={1780} y2={-400 + i * 80} stroke={C.grid} strokeWidth={2} opacity={0.45} />)}
            {Array.from({length: 32}).map((_, i) => <line key={`v${i}`} x1={-700 + i * 80} y1={-700} x2={-700 + i * 80} y2={2620} stroke={C.grid} strokeWidth={2} opacity={0.3} />)}
            {/* the bench's own wear: a coffee ring, an old pencil line */}
            <circle cx={880} cy={1520} r={70} fill="none" stroke="#B9A988" strokeWidth={6} opacity={0.35} />
            <path d="M80,1420 L420,1460" stroke="#8C8272" strokeWidth={2} opacity={0.4} />
          </g>)},
        {z: 0, node: (
          <g>
            {/* zero mark under the case and the mark where the fold lands */}
            <line x1={TAPE.x} y1={TAPE.y - 120} x2={TAPE.x} y2={TAPE.y + 120} stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
            {folded && <line x1={overAt[0]} y1={TAPE.y - 150} x2={overAt[0]} y2={TAPE.y + 110} stroke={C.brassD} strokeWidth={5} strokeDasharray="12 6" opacity={ease(f, b(11) + 12, 6)} />}
            {/* the field ledger, pencil and loupe on the bench (top), screws and a sockeye scale card (bottom) */}
            <g transform="translate(150 300) rotate(-8)">
              <ContactShadow cx={10} cy={130} rx={170} ry={14} opacity={0.35} blur={8} />
              <rect x={-160} y={-110} width={320} height={230} rx={8} fill="#6F7F5A" stroke={INK} strokeWidth={5} />
              <rect x={-150} y={-100} width={300} height={210} rx={6} fill={C.kelp} stroke={INK} strokeWidth={2} />
              <rect x={-60} y={-40} width={140} height={60} rx={4} fill={C.bone} stroke={INK} strokeWidth={3} />
              <line x1={-40} y1={-20} x2={60} y2={-20} stroke={INK} strokeWidth={3} opacity={0.5} />
              <line x1={-40} y1={0} x2={40} y2={0} stroke={INK} strokeWidth={3} opacity={0.5} />
              <rect x={-160} y={-110} width={22} height={230} fill="#55613F" stroke={INK} strokeWidth={3} />
            </g>
            <g transform="translate(560 250) rotate(14)">
              <rect x={-160} y={-11} width={300} height={22} rx={4} fill={C.brassL} stroke={INK} strokeWidth={4} />
              <path d="M140,-11 L182,0 L140,11 Z" fill={C.boneD} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M170,-3 L182,0 L170,3 Z" fill={INK} />
              <rect x={-176} y={-11} width={20} height={22} rx={3} fill={C.nickel} stroke={INK} strokeWidth={3} />
            </g>
            <g transform="translate(940 1510)">
              <ContactShadow cx={0} cy={64} rx={80} ry={10} opacity={0.35} />
              <circle r={58} fill="#C9D6DA" stroke={C.brassD} strokeWidth={12} opacity={0.9} />
              <circle r={58} fill="none" stroke={INK} strokeWidth={4} />
              <path d="M-30,-30 a42,42 0 0 1 30,-14" stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} />
              <rect x={40} y={36} width={26} height={80} rx={8} fill={C.brassD} stroke={INK} strokeWidth={4} transform="rotate(-40)" />
            </g>
            {[[180, 1520], [240, 1560], [300, 1500]].map(([sx, sy], i) => (
              <g key={i} transform={`translate(${sx} ${sy}) rotate(${i * 50})`}>
                <circle r={13} fill={C.nickel} stroke={INK} strokeWidth={3} />
                <line x1={-8} y1={0} x2={8} y2={0} stroke={INK} strokeWidth={3} />
              </g>
            ))}
            {/* the fixed OVER blade, then the case, then the folding UNDER blade over everything once it rises */}
            {reach > TAPE.hw + 2 && <Blade side={1} />}
            {tabsK > 0.05 && (
              <g transform={`translate(${overAt[0] - 8} ${overAt[1] + TAPE.h / 2 + 34})`} opacity={Math.min(1, tabsK * 2)}>
                <rect x={-84} y={-30} width={168} height={58} rx={6} fill={C.bone} stroke={INK} strokeWidth={4} />
                <path d="M0,-30 L0,-44" stroke={INK} strokeWidth={4} />
                <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill={INK}>OVER</text>
              </g>
            )}
            <g transform={`translate(${TAPE.x} ${TAPE.y - 260 * (1 - slam)}) scale(${1 + 0.1 * settle(f, 8, 1, 3)} ${1 - 0.1 * settle(f, 8, 1, 3)})`}>
              <ContactShadow cx={0} cy={96} rx={120} ry={14} opacity={0.5} blur={6} />
              <rect x={-112} y={-92} width={224} height={184} rx={40} fill={cob > 0.5 ? '#8E9BB8' : C.nickel} stroke={INK} strokeWidth={7} />
              <rect x={-98} y={-80} width={196} height={20} rx={8} fill="#D6DCE0" opacity={0.7} />
              <circle r={52} fill="#C3CAD0" stroke={INK} strokeWidth={5} />
              <circle r={52} fill="none" stroke="#E8EDEF" strokeWidth={3} opacity={0.7} transform="scale(0.85)" />
              <circle r={14} fill={INK} />
              <text x={0} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>0</text>
              <RimLight d="M-96,-60 a50,50 0 0 1 50,-28" w={5} />
            </g>
            {reach > TAPE.hw + 2 && <Blade side={-1} />}
            {tabsK > 0.05 && (
              <g transform={`translate(${underAt[0]} ${underAt[1] - TAPE.h / 2 - 34})`} opacity={Math.min(1, tabsK * 2)}>
                <rect x={-96} y={-30} width={192} height={58} rx={6} fill={C.bone} stroke={INK} strokeWidth={4} />
                <path d="M0,28 L0,40" stroke={INK} strokeWidth={4} />
                <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill={INK}>UNDER</text>
              </g>
            )}
            {/* once open: the minus-to-plus line reads in cobalt */}
            {cob > 0.05 && (
              <g opacity={clamp01(cob)}>
                <text x={TAPE.x - TAPE.reach + 40} y={TAPE.y + 20} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone}>-</text>
                <text x={TAPE.x + TAPE.reach - 40} y={TAPE.y + 22} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone}>+</text>
                {[-3, -2, -1, 1, 2, 3].map((k) => (
                  <g key={k}>
                    <line x1={TAPE.x + k * 120} y1={TAPE.y - 32} x2={TAPE.x + k * 120} y2={TAPE.y - 8} stroke={C.bone} strokeWidth={4} />
                    <text x={TAPE.x + k * 120} y={TAPE.y + 24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={C.bone}>{k > 0 ? `+${k}` : `${k}`}</text>
                  </g>
                ))}
                <text x={TAPE.x - 300} y={TAPE.y + 84} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={C.cobaltD}>UNDER</text>
                <text x={TAPE.x + 300} y={TAPE.y + 84} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={C.cobaltD}>OVER</text>
              </g>
            )}
            {/* two identical NMAE tags drop onto the one mark, held long enough to read */}
            {tag1 > 0.01 && tagsOff < 0.99 && <GradeTag x={overAt[0] - 14} y={652 - 160 * (1 - tag1) - 300 * tagsOff} s={1.35} text="NMAE" rot={-4} />}
            {tag2 > 0.01 && tagsOff < 0.99 && <GradeTag x={overAt[0] - 11} y={642 - 160 * (1 - tag2) - 300 * tagsOff} s={1.35} text="NMAE" rot={-3 + 2 * settle(f, b(11) + 34, 1, 4)} />}
            {/* the big two-pan scale rolls in, UNDER left and OVER right, its tags sized to read */}
            {scaleIn > 0.01 && (() => {
              const sx = lerp(1500, 690, scaleIn), sy = 1290, ss = 0.78;
              const tilt = 0.12 * Math.sin(f / 13) - 0.1 * settle(f, b(12) + 30, 1, 6);
              const ang = (tilt * 16 * Math.PI) / 180;
              const L = {x: sx - 270 * Math.cos(ang) * ss, y: sy + (-330 + 270 * Math.sin(ang)) * ss};
              const R = {x: sx + 270 * Math.cos(ang) * ss, y: sy + (-330 - 270 * Math.sin(ang)) * ss};
              return (
                <g>
                  <ScalePans x={sx} y={sy} s={ss} tilt={tilt} f={f} />
                  {[[L, 'UNDER'], [R, 'OVER']].map(([q, lab], i) => {
                    const pt = q as {x: number; y: number};
                    return (
                      <g key={i} transform={`translate(${pt.x} ${pt.y + 214})`}>
                        <rect x={-92} y={-26} width={184} height={52} rx={6} fill={C.bone} stroke={INK} strokeWidth={4} />
                        <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={INK}>{lab as string}</text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}
            {/* the token flips edge-on over the scale */}
            {f >= b(13) - 2 && (
              <g transform={`translate(690 ${975 - 30 * Math.sin(flipT * Math.PI)}) scale(${Math.max(0.04, Math.abs(Math.cos(flipT * Math.PI)))} 1)`}>
                <ContactShadow cx={0} cy={56} rx={180} ry={10} opacity={0.3} />
                <rect x={-210} y={-44} width={420} height={88} rx={44} fill={C.bone} stroke={flipT < 0.5 ? INK : C.cobaltD} strokeWidth={6} />
                <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46} fill={flipT < 0.5 ? INK : C.cobaltD}>{token}</text>
              </g>
            )}
            <Clicky f={f} x={160} y={1160} s={1.7} cues={[b(9) + 4, b(10), b(11) + 12, b(12), b(13)]} toward={[1, 1, 1, 1, 1]}
              mood={f >= b(12) ? 'sweat' : f >= b(11) + 12 ? 'beam' : 'grin'} count="0416" needle={twitch} eyeDir={f >= b(11) && f < b(12) ? 0.9 : 0.6} />
          </g>)},
        {z: -180, node: (
          <g>
            {/* the work lamp: brass arm from the top right, shade low over the bench */}
            <path d="M1180,-200 L980,120 L860,250" stroke={INK} strokeWidth={22} fill="none" strokeLinejoin="round" />
            <path d="M1180,-200 L980,120 L860,250" stroke={C.brass} strokeWidth={12} fill="none" strokeLinejoin="round" />
            <circle cx={980} cy={120} r={16} fill={C.brassD} stroke={INK} strokeWidth={4} />
            <g transform="translate(850 262) rotate(28)">
              <path d="M-90,40 L-50,-40 L50,-40 L90,40 Z" fill={C.brass} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
              <path d="M-40,-34 L40,-34" stroke={C.brassL} strokeWidth={6} />
              <ellipse cx={0} cy={42} rx={88} ry={14} fill="#FFF4D8" stroke={INK} strokeWidth={4} />
            </g>
          </g>)},
        {z: -380, node: (
          <g>
            {/* a near steel rule, soft and out of focus, across the bottom corner */}
            <defs><filter id="s4soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5" /></filter></defs>
            <g filter="url(#s4soft)" transform="translate(-60 1760) rotate(-9)">
              <rect x={0} y={0} width={900} height={70} fill="#B9C0C4" stroke={INK} strokeWidth={5} />
              {Array.from({length: 36}).map((_, i) => <line key={i} x1={20 + i * 24} y1={0} x2={20 + i * 24} y2={i % 5 === 0 ? 30 : 16} stroke={INK} strokeWidth={3} />)}
            </g>
          </g>)},
      ]} />
  );
};

// ================================================================== S5 which way it leans (signature)
// A crowd streams left to right past Clicky; two drift right to left and are clicked cleanly; on the slam the scale bottoms
// at UNDER while the folded nMAE tape lies still and the needle pins UNDER, the light dips; then one continuous pull-out
// shrinks the cutaway into the British Columbia tile of the coast chart where most tiles lean UNDER.
const S5_CROWD = [0, 9, 16, 25, 31, 40, 52, 58, 67, 75, 84, 92, 101, 108, 118, 126, 134, 145];
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tSlam = b(15), tPull = b(16);
  const pull = easeIO(f, tPull - 6, 50);
  const slam = ease(f, tSlam, 8);
  const dimK = clamp01(slam) * (1 - pull);
  const v = 16;
  const crowd = S5_CROWD.map((t, i) => ({t: t + 6, y: 740 + ((i * 97) % 300), click: i % 3 === 0}));
  const drift = [{t: 30, y: 760}, {t: 96, y: 1000}];
  const clicks = [...crowd.filter((c) => c.click).map((c) => c.t), ...drift.map((d) => d.t)];
  const n = clicks.filter((t) => f >= t).length;
  const press = clicks.reduce((m, t) => Math.max(m, f >= t && f < t + 5 ? 1 - (f - t) / 5 : 0), 0);
  const needle = f < tSlam ? -0.45 - 0.3 * easeIO(f, 0, tSlam) : -1;
  const tilt = f < tSlam ? 0.15 + 0.2 * easeIO(f, 0, tSlam) : 1 - 0.06 * settle(f, tSlam, 1, 5);
  // the pull-out: the whole cutaway shrinks into the BC tile
  const sc = lerp(1, TILE / 1080, pull);
  const clipY = lerp(0, 420, pull), clipH = lerp(1920, 1080, pull);
  const tx = lerp(0, BC.x - TILE / 2, pull), ty = lerp(0, BC.y - TILE / 2 - 420 * sc, pull);
  return (
    <Frame p={p} cam={{z: 1, fx: 540, fy: 960}} grade={pull > 0.6 ? 'bench_lamp' : 'underwater'} sun={lerp(0.6, 0.45, dimK)} bg={C.boneD} overlay={
      <g>
        <Plate text="HIDDEN BIAS · UPSTREAM VS DOWNSTREAM" displayLines={['HIDDEN BIAS', 'UPSTREAM VS DOWNSTREAM']} y={530} size={42} p={ease(f, 4, 8) * (1 - ease(f, tSlam - 6, 6))} />
        <Plate text="UNDERCOUNTS THE MAIN RUN" y={520} size={44} p={ease(f, tSlam + 2, 6) * (1 - ease(f, tPull + 10, 6))} />
        <Plate text="WORST · BRITISH COLUMBIA · CALIFORNIA" displayLines={['WORST', 'BRITISH COLUMBIA · CALIFORNIA']} y={492} size={38} p={ease(f, tPull + 40, 8)} />
      </g>}>
      {pull > 0.01 && <CoastChart f={f} deal={() => 1} markers={ease(f, tPull + 30, 20)} labels={ease(f, tPull + 40, 10)} />}
      <g transform={`translate(${tx} ${ty}) scale(${sc})`}>
        <defs><clipPath id="s5clip"><rect x={0} y={clipY} width={1080} height={clipH} /></clipPath></defs>
        <g clipPath="url(#s5clip)">
          <WaterSet f={f} id="w5" dim={dimK} />
          <ScanBars f={f} lens={lensAt(CK.x, CK.y)} flick={0} glow={1 - 0.3 * dimK} />
          {crowd.map((c, i) => <Sockeye key={i} x={swimX(f, c.t, v)} y={c.y} s={0.66} f={f + i * 5} />)}
          {drift.map((d, i) => <Sockeye key={`d${i}`} x={swimX(f, d.t, -6)} y={d.y} s={0.6} f={f + i * 9} facing={-1} swim={0.3} />)}
          <g transform={`translate(0 ${0})`}>
            {/* the folded nMAE tape lies still on the ledge */}
            <g transform="translate(620 1270)">
              <ContactShadow cx={0} cy={22} rx={70} ry={7} opacity={0.6} blur={6} />
              <rect x={-50} y={-30} width={100} height={52} rx={14} fill={C.nickel} stroke={INK} strokeWidth={4} />
              <rect x={-14} y={-62} width={28} height={36} fill="#C9CDBF" stroke={INK} strokeWidth={3} />
              <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={INK}>NMAE</text>
            </g>
            <ScalePans x={850} y={1300} s={0.5} tilt={tilt} f={f} labels={['UNDER', 'OVER']} />
          </g>
          <Clicky f={f} x={CK.x} y={CK.y} cues={[tSlam]} toward={[1]} mood={f >= tSlam ? 'sweat' : 'flicker'} count={String(431 + n).padStart(4, '0')}
            needle={needle} eyeDir={0.7} sweat={f >= tSlam ? clamp01((f - tSlam) / 20) : 0.2} press={press} />
        </g>
        {pull > 0.05 && <rect x={0} y={clipY} width={1080} height={clipH} fill="none" stroke={C.bone} strokeWidth={lerp(2, 50, pull)} />}
      </g>
    </Frame>
  );
};

// ================================================================== S6 stable, still checked
// A dark river ink shelf at night under one low brass lamp raking from screen-left (a different world from S4's bright
// bench). The three Kenai tiles stand as tall glass river windows, each with a brass-capped bubble level on top. The
// bubbles slide in and settle near centre and never go perfectly still; the middle one drifts and re-settles on "and a
// new one". Then a human hand in a plain charcoal-navy sleeve comes in along the plunger axis, and its thumb presses
// Clicky's plunger itself on contact (grip 'thumb', thumbDetent timing): each click drives the plunger in, Clicky
// squashes and the count digits roll FORWARD. Clicky's needle quivers toward UNDER at about 39.5 to 40 s.
const WIN = [{x: 56, w: 300}, {x: 390, w: 300}, {x: 724, w: 300}];
const WIN_Y0 = 614, WIN_Y1 = 1050, VIAL_Y = 552;
const S6_CK = {x: 450, y: 1096, s: 2.2};
const S6_RATE = 2.2;
/** the count window, odometer style: digits roll upward (forward) by the fractional part of v */
const RollCount: React.FC<{v: number; uid: string}> = ({v, uid}) => {
  const n = Math.floor(v), fr = v - n;
  const digits = 4;
  return (
    <g>
      <defs><clipPath id={uid}><rect x={-28} y={40} width={56} height={16} rx={3} /></clipPath></defs>
      <rect x={-30} y={38} width={60} height={20} rx={4} fill={C.bone} stroke={INK} strokeWidth={4} />
      <g clipPath={`url(#${uid})`}>
        {Array.from({length: digits}).map((_, i) => {
          const k = digits - 1 - i, pw = Math.pow(10, k);
          const d = Math.floor(n / pw) % 10;
          const rolls = k === 0 || (n % pw) === pw - 1;
          const off = rolls ? fr : 0;
          const cx = -19.5 + i * 13;
          return (
            <g key={i} transform={`translate(0 ${-off * 16})`}>
              <text x={cx} y={53} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={15} fill={INK}>{d}</text>
              <text x={cx} y={69} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={15} fill={INK}>{(d + 1) % 10}</text>
            </g>
          );
        })}
      </g>
      <rect x={-28} y={40} width={56} height={5} fill="#000" opacity={0.12} />
    </g>
  );
};
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const rise = (i: number) => ease(f, i * 3, 14);
  const slide = (i: number) => easeIO(f, 4 + i * 4, 20);
  const settleK = easeIO(f, b(18), 20);
  // "and a new one": the middle bubble drifts off centre and re-settles with a soft tap
  const tNew = Math.round((36.06 - 33.64) * 30);
  const driftU = clamp01((f - tNew) / 30);
  const midDrift = Math.sin(driftU * Math.PI) * 0.42 * (driftU < 1 ? 1 : 0) + (f >= tNew + 30 ? 0.05 * settle(f, tNew + 30, 1, 4) : 0);
  // the hand: in along the plunger axis, contact, then three thumb clicks on detents
  const tIn = b(19) - 4;
  const tContact = b(19) + 10;
  const P = 30 / S6_RATE;
  const clicking = f >= tContact && f < tContact + 3 * P - 1;
  const fd = Math.max(0, f - tContact + 0.6 * P);
  const dt = thumbDetent(fd, S6_RATE);
  const cyc = fd / P;
  const u = cyc - Math.floor(cyc);
  // plunger travel: a smooth push peaking inside the detent window, only while clicking
  const bump = clicking ? Math.max(0, 1 - Math.abs(u - 0.66) / 0.16) : 0;
  const travel = 15 * Math.min(1, bump * 1.4);
  // each press starts a digit roll on contact: the count reads 437, then rolls forward 438, 439, 440
  const countV = 437 + [0, 1, 2].reduce((m, k) => m + clamp01((f - (tContact + k * P)) / 6), 0);
  // the needle quivers once toward UNDER at about 39.5 to 40 s
  const tQ0 = Math.round((39.5 - 33.64) * 30), tQ1 = Math.round((40.05 - 33.64) * 30);
  const qEnv = f >= tQ0 && f <= tQ1 + 8 ? Math.sin(clamp01((f - tQ0) / (tQ1 + 8 - tQ0)) * Math.PI) : 0;
  const needle = -0.25 - qEnv * (0.16 + 0.1 * Math.sin((f - tQ0) * 1.4));
  // Clicky's act, computed here so the plunger, the mask and the thumb share its transform
  const ck = S6_CK;
  const act = objectAct(f, [b(18), tNew + 4, tContact], {toward: [-1, 1, 1], seed: Math.round(ck.x), gain: f >= tContact - 6 ? 0.35 : 1}) as TallyActLike;
  const sq = 0.5 * bump;
  const T = `translate(${ck.x},${ck.y + act.lift * ck.s}) scale(${ck.s}) translate(0 62) rotate(${act.lean}) scale(${act.sx} ${act.sy}) translate(0 -62) scale(${1 + 0.08 * sq} ${1 - 0.1 * sq})`;
  const toWorld = (lx: number, ly: number): [number, number] => {
    let x = lx * (1 + 0.08 * sq), y = ly * (1 - 0.1 * sq);
    x *= act.sx; y = (y - 62) * act.sy;
    const r = (act.lean * Math.PI) / 180;
    const xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r);
    return [ck.x + xr * ck.s, ck.y + act.lift * ck.s + (yr + 62) * ck.s];
  };
  const pa = (84 * Math.PI) / 180;
  const tipL = (88 - travel);
  const tip = toWorld(Math.sin(pa) * tipL, -Math.cos(pa) * tipL);
  const handK = easeIO(f, tIn, tContact - tIn);
  const away = 340 * (1 - handK);
  const mood = f >= tContact ? 'wince' : driftU > 0 && driftU < 1 ? 'look' : settleK > 0.5 ? 'grin' : 'look';
  const crane = easeIO(f, 0, p.dur);
  return (
    <Frame3D p={p} cam={{y: lerp(-60, 10, crane), rotX: lerp(-4, 0, crane)}} grade="shelf_lamp" bg={INK} overlay={
      <g>
        <Plate text="KENAI · MOST STABLE SITES" y={486} size={44} p={ease(f, b(18) + 4, 8) * (1 - ease(f, b(19), 6))} />
        <Plate text="HUMAN IN THE LOOP" y={486} size={48} p={ease(f, b(19) + 10, 8)} />
      </g>}
      layers={[
        {z: 520, node: (
          <g>
            {/* the back wall: dark river ink boards, an upper shelf of ledgers caught at the edge of the lamp */}
            <rect x={-900} y={-900} width={2880} height={3800} fill={INK} />
            {Array.from({length: 22}).map((_, i) => <line key={i} x1={-700 + i * 120} y1={-900} x2={-700 + i * 120} y2={2900} stroke="#0A1620" strokeWidth={5} />)}
            <rect x={-900} y={318} width={2880} height={26} fill={C.brassD} stroke="#081018" strokeWidth={3} />
            {Array.from({length: 18}).map((_, i) => {
              const bx = -300 + i * 70 + ((i * 37) % 20), hh = 150 + ((i * 53) % 70);
              return <rect key={i} x={bx} y={318 - hh} width={52 + (i % 3) * 8} height={hh} rx={3} fill={i % 3 ? '#1B3140' : '#26303A'} stroke="#081018" strokeWidth={3} />;
            })}
            <filter id="s6wblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="60" /></filter>
            <ellipse cx={60} cy={860} rx={760} ry={560} fill={C.shelfLamp} opacity={0.14} filter="url(#s6wblur)" />
          </g>)},
        {z: 120, node: (
          <g>
            <defs>
              <linearGradient id="s6rake" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={C.shelfLamp} stopOpacity={0.26} /><stop offset="0.55" stopColor={C.shelfLamp} stopOpacity={0.05} /><stop offset="1" stopColor={C.shelfLamp} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="s6river" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.haze} /><stop offset="0.3" stopColor={C.silt} /><stop offset="0.7" stopColor="#2F4C5C" /><stop offset="1" stopColor="#1A2E3B" />
              </linearGradient>
            </defs>
            {WIN.map((w, i) => {
              const k = rise(i);
              const tremble = 0.05 * Math.sin(f / 3.1 + i * 2) + 0.035 * Math.sin(f / 1.7 + i * 1.3) + 0.02 * Math.sin(f / 0.9 + i);
              const rest = i === 1 ? -0.07 : i === 0 ? 0.08 : 0.06;
              const from = i === 0 ? -1 : 1;
              const off = lerp(from, rest, settleK > 0 ? Math.max(slide(i) * 0.7, settleK) : slide(i) * 0.7) + (i === 1 ? midDrift : 0);
              const bubX = w.x + w.w / 2 + Math.max(-1, Math.min(1, off + tremble * slide(i))) * (w.w / 2 - 62);
              const dy = 80 * (1 - k);
              return (
                <g key={i} transform={`translate(0 ${dy})`} opacity={Math.min(1, k * 1.5)}>
                  <ContactShadow cx={w.x + w.w / 2 + 50} cy={WIN_Y1 + 6} rx={w.w * 0.62} ry={12} opacity={0.7} />
                  {/* the glass river window */}
                  <rect x={w.x} y={WIN_Y0} width={w.w} height={WIN_Y1 - WIN_Y0} rx={8} fill="url(#s6river)" stroke={INK} strokeWidth={6} />
                  {[0, 1, 2, 3].map((j) => <path key={j} d={`M${w.x + 10},${WIN_Y0 + 110 + j * 58 + 5 * Math.sin(f / 10 + j + i)} q${w.w / 4},-9 ${w.w / 2 - 10},0 t${w.w / 2 - 10},0`} stroke={C.caustic} strokeWidth={3} fill="none" opacity={0.5} />)}
                  {Array.from({length: 7}).map((_, j) => {
                    const mx = w.x + w.w - ((f * (1.2 + (j % 3) * 0.5) + j * 61 + i * 40) % w.w);
                    return <circle key={`m${j}`} cx={mx} cy={WIN_Y0 + 60 + ((j * 71 + i * 29) % 260)} r={2 + (j % 2)} fill="#E4EEF1" opacity={0.45} />;
                  })}
                  <path d={`M${w.x + 6},${WIN_Y1 - 50} Q${w.x + w.w / 2},${WIN_Y1 - 70} ${w.x + w.w - 6},${WIN_Y1 - 46} L${w.x + w.w - 6},${WIN_Y1 - 6} L${w.x + 6},${WIN_Y1 - 6} Z`} fill={C.gravel} />
                  {Array.from({length: 8}).map((_, j) => <ellipse key={`g${j}`} cx={w.x + 24 + j * 36} cy={WIN_Y1 - 30 + (j % 2) * 8} rx={13} ry={6} fill={C.stone} stroke={INK} strokeWidth={2} />)}
                  {/* glass: a diagonal reflection and the lamp's rake from the left, a lit left edge */}
                  <path d={`M${w.x + 30},${WIN_Y0 + 6} L${w.x + 90},${WIN_Y0 + 6} L${w.x + 20},${WIN_Y0 + 200} L${w.x + 6},${WIN_Y0 + 200} Z`} fill="#FFFFFF" opacity={0.14} />
                  <rect x={w.x} y={WIN_Y0} width={w.w} height={WIN_Y1 - WIN_Y0} fill="url(#s6rake)" />
                  <path d={`M${w.x + 4},${WIN_Y0 + 8} L${w.x + 4},${WIN_Y1 - 8}`} stroke={C.shelfLamp} strokeWidth={5} opacity={0.8} />
                  <rect x={w.x - 6} y={WIN_Y1 - 4} width={w.w + 12} height={16} rx={4} fill={C.brass} stroke={INK} strokeWidth={4} />
                  {/* the bubble level on the top edge: big enough to read the bubble against the two cobalt ticks */}
                  <rect x={w.x + 14} y={VIAL_Y - 4} width={w.w - 28} height={62} rx={10} fill={C.brassD} stroke={INK} strokeWidth={4} />
                  <rect x={w.x + 34} y={VIAL_Y + 6} width={w.w - 68} height={42} rx={21} fill={C.caustic} stroke={INK} strokeWidth={4} />
                  <rect x={w.x + 44} y={VIAL_Y + 10} width={w.w - 88} height={8} rx={4} fill="#E8F3F6" opacity={0.7} />
                  {[-1, 1].map((sd) => <line key={sd} x1={w.x + w.w / 2 + sd * 40} y1={VIAL_Y + 8} x2={w.x + w.w / 2 + sd * 40} y2={VIAL_Y + 46} stroke={C.cobalt} strokeWidth={6} />)}
                  {slide(i) > 0.01 && (
                    <g>
                      <ellipse cx={bubX} cy={VIAL_Y + 27} rx={30} ry={14} fill="#F6FBFC" stroke={INK} strokeWidth={3} />
                      <ellipse cx={bubX - 9} cy={VIAL_Y + 22} rx={10} ry={4} fill="#FFFFFF" />
                    </g>
                  )}
                  <rect x={w.x + 14} y={VIAL_Y - 4} width={22} height={62} rx={5} fill={C.brass} stroke={INK} strokeWidth={3} />
                  <rect x={w.x + w.w - 36} y={VIAL_Y - 4} width={22} height={62} rx={5} fill={C.brass} stroke={INK} strokeWidth={3} />
                  <path d={`M${w.x + 18},${VIAL_Y} L${w.x + 18},${VIAL_Y + 54}`} stroke={C.shelfLamp} strokeWidth={3} opacity={0.8} />
                </g>
              );
            })}
          </g>)},
        {z: 0, node: (
          <g>
            {/* the brass-edged shelf and the dark cabinet under it, down past the frame */}
            <rect x={-700} y={1060} width={2480} height={40} fill={C.brass} stroke={INK} strokeWidth={4} />
            <rect x={-700} y={1064} width={2480} height={8} fill={C.shelfLamp} opacity={0.5} />
            <rect x={-700} y={1100} width={2480} height={1500} fill="#0B1620" />
            <rect x={-700} y={1100} width={2480} height={60} fill="#000" opacity={0.35} />
            {[[180, 1560], [900, 1560]].map(([kx, ky], i) => (
              <g key={i}><rect x={kx - 160} y={ky - 120} width={320} height={240} rx={8} fill="none" stroke="#1B3140" strokeWidth={5} />
                <circle cx={kx} cy={ky - 60} r={14} fill={C.brassD} stroke={INK} strokeWidth={4} /><circle cx={kx - 4} cy={ky - 64} r={4} fill={C.shelfLamp} opacity={0.7} /></g>
            ))}
            {/* Clicky: the lib counter, with its own plunger masked so the one drawn here can travel in under the thumb */}
            <defs>
              <mask id="s6plmask" maskUnits="userSpaceOnUse" x={-500} y={-500} width={2080} height={2920}>
                <rect x={-500} y={-500} width={2080} height={2920} fill="#fff" />
                <g transform={T}><g transform="rotate(84)"><rect x={-17} y={-97} width={34} height={31} fill="#000" /></g></g>
              </mask>
            </defs>
            <g mask="url(#s6plmask)">
              <TallyCounter x={ck.x} y={ck.y} s={ck.s} f={f} face mood={mood} count={String(Math.floor(countV)).padStart(4, '0')} needle={needle} needleLen={0.45}
                eyeDir={driftU > 0 && driftU < 1 ? 0.15 : settleK > 0.5 ? -0.2 : -0.5} sweatBead={0} lensGlow={0.5} press={sq} brow={f >= tContact ? -0.3 : 0} act={act} />
            </g>
            <g transform={T}>
              <g transform="rotate(84)">
                <rect x={-10} y={-88 + travel} width={20} height={26 - travel + 4} rx={8} fill={C.brassD} stroke={INK} strokeWidth={5} />
                <rect x={-6} y={-84 + travel} width={5} height={Math.max(4, 16 - travel)} rx={2} fill={C.brassL} opacity={0.7} />
              </g>
              <RollCount v={countV} uid="s6roll" />
            </g>
            {/* the hand: thumb pad on the plunger tip, riding it in on every click */}
            {handK > 0.01 && (
              <g transform={`translate(${away} ${-away * 0.1})`}>
                <Hand f={fd} x={tip[0] + 2} y={tip[1]} s={1.2} angle={92} grip="thumb" detent={clicking ? S6_RATE : 0}
                  press={clicking ? bump : 0.15} sleeve={C.sleeve} cuff={C.sleeve} skin="#D9A988" arm={640} shadow />
              </g>
            )}
          </g>)},
        {z: -140, node: (
          <g>
            {/* the low brass lamp at the left edge, its shade raking light across the shelf */}
            <defs><linearGradient id="s6beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={C.shelfLamp} stopOpacity={0.3} /><stop offset="1" stopColor={C.shelfLamp} stopOpacity={0} />
            </linearGradient></defs>
            <filter id="s6bblur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="40" /></filter>
            <path d="M60,780 L1000,520 L1000,1140 L60,900 Z" fill="url(#s6beam)" filter="url(#s6bblur)" opacity={0.8} />
            <path d="M-120,1200 L20,1080 L16,880" stroke={INK} strokeWidth={20} fill="none" strokeLinejoin="round" />
            <path d="M-120,1200 L20,1080 L16,880" stroke={C.brass} strokeWidth={11} fill="none" strokeLinejoin="round" />
            <g transform="translate(36 830) rotate(-100)">
              <path d="M-80,40 L-46,-46 L46,-46 L80,40 Z" fill={C.brass} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
              <path d="M-40,-38 L40,-38" stroke={C.brassL} strokeWidth={6} />
              <ellipse cx={0} cy={42} rx={78} ry={13} fill="#FFF0C8" stroke={INK} strokeWidth={4} />
            </g>
          </g>)},
      ]} />
  );
};

// ================================================================== S7 which way (the button)
// Back in the frame-one cutaway the same drafting sockeye returns on Clicky's UNDER side; Clicky stops grinning, looks,
// and its needle extends from a stub into a full line swung to UNDER, pointing at the fish, under the WHICH WAY token.
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const fishX = lerp(-200, 170, easeIO(f, 0, b(21) + 4));
  const ext = easeIO(f, b(21), 14);
  const look = f >= b(21) - 6;
  return (
    <Frame p={p} cam={{z: lerp(1.05, 1.0, easeIO(f, 0, 120)), fx: 540, fy: 960}} grade="underwater" sun={0.6 + 0.15 * ext} bg={C.silt} overlay={
      <g>
        <Plate text="WHICH WAY" y={640} size={56} tone="dir" p={ease(f, b(21) + 4, 8)} />
      </g>}>
      <WaterSet f={f} id="w7" />
      <ScanBars f={f} lens={lensAt(CK.x, CK.y)} flick={clamp01(1 - Math.abs(f - b(21)) / 6)} />
      {/* a brighter sunlit shaft on the drafting fish */}
      <path d={`M${fishX - 60},300 L${fishX + 40},300 L${fishX + 120},1000 L${fishX - 60},1000 Z`} fill={C.caustic} opacity={0.25 * ext} />
      <Sockeye x={fishX} y={880} s={0.72} f={f} swim={0.3} />
      <Clicky f={f} x={CK.x} y={CK.y} cues={[b(21)]} toward={[-1]} mood={look ? 'look' : 'grin'} count="0416"
        needle={lerp(-0.2, -0.85, ext)} needleLen={lerp(0.45, 2.4, ext)} eyeDir={look ? -1 : 0.3} brow={look ? -0.6 : 0} />
    </Frame>
  );
};

// ================================================================== EPISODE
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

export const ep1227Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1227Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1227: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 4.92, 10.74, 15.18, 23.78, 33.64, 41.5, 46.0].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.silt}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.bone} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames}
              backdropDim={0.42} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H; void RimLight;
