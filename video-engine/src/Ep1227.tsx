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
import {TallyCounter, TALLY_LENS, TALLY_GAUGE, TallyActLike} from './lib/props';
import {objectAct} from './lib/objectact';
import {Salmon} from './lib/fauna';
import {ScalePans} from './lib/fiber';
import {FishingBoat} from './lib/vehicles';
import {Hand, thumbDetent} from './lib/hand';
import {IDS} from './Ep1227Ids';
import {Stage3D, Plane, PERSPECTIVE} from './lib/stage3d';
import {COAST_BANDS, COAST_DEPTH, COAST_INTL, COAST_ADMIN, COAST_LAND, COAST_RIVERS, COAST_SITES, coastProject} from './Ep1227Coast';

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

/** THE UNDERWATER SET (S1, S5, S7), polish round 1: a real Stage3D camera over three planes.
 *  FAR (z 700): sunlit haze, the surface seen from below with its bright window, soft caustic shafts falling right
 *  (kept out of the count window's band), a dim distant school and the far bed ridge.
 *  MID (z 0): the gravel bed and ledge, motes and current streaks drifting right to left, and the action.
 *  NEAR (z -280): out-of-focus boulders, a weed stand that sways, rising bubbles.
 *  Every plane is authored in screen coordinates at camera rest (Layer compensates its depth scale), so the key
 *  plates sit where the art direction puts them and the camera adds true parallax on top.
 *  The key action fits the centre 1:1 square (y 420 to 1500); the 9:16 above and below is real water world. */
const LANE = {y0: 620, y1: 960};
/** the machine's count window, projected from Clicky's lens */
const CWIN = {x0: 700, x1: 860, y0: 615, y1: 980};
const WIN_X = (CWIN.x0 + CWIN.x1) / 2;
const BARS = [CWIN.x0 + 34, WIN_X, CWIN.x1 - 34];
/** Clicky's mark in the underwater shots: S1 frame one and the S7 last frame are the same frame */
const CK = {x: 420, y: 1130};
const CK_S = 2.6;
/** the drafting pair, where frame one finds it and where the S7 button leaves it (the loop) */
const PAIR = {leadX: 429, leadY: 700, draftX: 129, draftY: 712, s: 1.3};

const Layer: React.FC<{z: number; children: React.ReactNode}> = ({z, children}) => {
  const k = (PERSPECTIVE + z) / PERSPECTIVE;
  return (
    <Plane z={z}>
      <SVG><g transform={`translate(540 960) scale(${k}) translate(-540 -960)`}>{children}</g></SVG>
    </Plane>
  );
};

type UCam = {x: number; y: number; z: number};
/** the underwater stage and its grade, a full 1080x1920 layer (S5 shrinks it into the BC tile) */
const UnderStage: React.FC<{p: SP; cam: UCam; sun?: number; dim?: number; far?: React.ReactNode; near?: React.ReactNode; children: React.ReactNode}> =
({p, cam, sun, dim = 0, far, near, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const d = DG.underwater, g = GL.underwater;
  return (
    <AbsoluteFill style={{background: C.silt, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) scale(${1 + 0.012 * cameraKick(p.f, p.from, p.dur, p.kicks)})`}}>
        <Stage3D camera={{x: cam.x, y: cam.y, z: cam.z}} background={C.silt}>
          <Layer z={700}>{far}</Layer>
          <Layer z={0}>{children}</Layer>
          {near && <Layer z={-280}>{near}</Layer>}
        </Stage3D>
      </div>
      <SVG><DayGrade f={p.f} {...d} sunIntensity={sun ?? d.sunIntensity} amount={d.amount * 0.5} /></SVG>
      <GradeLayer f={p.f} bloom={g.bloom} vignette={g.vignette} grain={g.grain} warmth={g.warmth} />
      {dim > 0.01 && <div style={{position: 'absolute', inset: 0, background: INK, opacity: 0.2 * dim}} />}
    </AbsoluteFill>
  );
};
const UnderFrame: React.FC<{p: SP; cam: UCam; sun?: number; dim?: number; far?: React.ReactNode; near?: React.ReactNode; overlay?: React.ReactNode; children: React.ReactNode}> =
({overlay, ...rest}) => (
  <AbsoluteFill>
    <UnderStage {...rest} />
    {overlay && <SVG>{overlay}</SVG>}
  </AbsoluteFill>
);

/** a far, dim fish silhouette for the distant school */
const farFish = (x: number, y: number, s: number, f: number, i: number) => {
  const w = 3 * Math.sin(f / 4 + i);
  return <path key={`ff${i}`} d={`M${x + 34 * s},${y} Q${x + 10 * s},${y - 9 * s} ${x - 20 * s},${y - 2 * s} L${x - 34 * s},${y - 9 * s + w} L${x - 30 * s},${y} L${x - 34 * s},${y + 9 * s + w} L${x - 20 * s},${y + 2 * s} Q${x + 10 * s},${y + 9 * s} ${x + 34 * s},${y} Z`}
    fill="#4C6C7C" opacity={0.55} />;
};

/** FAR plane: haze, the surface from below, shafts, a distant school, the far ridge. dim 0..1 flattens the caustics */
const FarWater: React.FC<{f: number; id: string; dim?: number}> = ({f, id, dim = 0}) => (
  <g>
    <defs>
      <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#B4CCD4" />
        <stop offset="0.16" stopColor="#8FAAB5" />
        <stop offset="0.34" stopColor={C.haze} />
        <stop offset="0.6" stopColor={C.silt} />
        <stop offset="0.82" stopColor="#2A4352" />
        <stop offset="1" stopColor={INK} />
      </linearGradient>
      <linearGradient id={`${id}shaft`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DCEBF0" stopOpacity={0.42 * (1 - 0.65 * dim)} />
        <stop offset="1" stopColor={C.caustic} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={`${id}snell`} cx="0.3" cy="0.0" r="0.75">
        <stop offset="0" stopColor="#F4FAFB" stopOpacity={0.95 * (1 - 0.4 * dim)} />
        <stop offset="0.5" stopColor="#CFE2E8" stopOpacity={0.5} />
        <stop offset="1" stopColor="#CFE2E8" stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect x={-500} y={-600} width={2080} height={3100} fill={`url(#${id}w)`} /> {/* caption-band-ok */}
    {/* the bright window of sky through the surface, upper left (the key) */}
    <ellipse cx={260} cy={40} rx={720} ry={360} fill={`url(#${id}snell)`} />
    {/* the rippling underside of the surface, two bands of light net */}
    <path d={`M-500,330 ${Array.from({length: 26}).map((_, i) => `Q${-460 + i * 80},${316 + 14 * Math.sin(f / 8 + i * 0.9)} ${-420 + i * 80},330`).join(' ')} L1580,-600 L-500,-600 Z`} fill="#CFE0E6" opacity={0.5} />
    {Array.from({length: 22}).map((_, i) => (
      <path key={`n${i}`} d={`M${-300 + i * 80 + 12 * Math.sin(f / 13 + i)},${230 + (i % 3) * 22} q20,-14 40,0 q20,14 40,0`} fill="none" stroke="#F2F8FA" strokeWidth={3}
        opacity={(0.45 + 0.3 * Math.sin(f / 7 + i * 1.3)) * (1 - 0.6 * dim)} />
    ))}
    {/* soft diagonal caustic shafts falling right, none inside the count window band */}
    {[-120, 60, 240, 420, 930, 1080].map((x0, i) => (
      <path key={i} d={`M${x0 - 46},320 L${x0 + 46},320 L${x0 + 190 + 24 * Math.sin(f / 30 + i)},1350 L${x0 + 60 + 24 * Math.sin(f / 30 + i)},1350 Z`}
        fill={`url(#${id}shaft)`} opacity={0.7 + 0.3 * Math.sin(f / 21 + i * 1.7)} />
    ))}
    {/* a distant school drifting, small and dim, for depth */}
    {Array.from({length: 12}).map((_, i) => farFish(((i * 157 + f * (0.9 + (i % 3) * 0.2)) % 1500) - 200, 470 + (i % 4) * 34 + 8 * Math.sin(f / 25 + i), 0.9 + (i % 3) * 0.25, f, i))}
    {Array.from({length: 7}).map((_, i) => farFish(((i * 233 + 600 + f * 0.7) % 1500) - 200, 1030 + (i % 3) * 30, 0.8, f, i + 20))}
    {/* the far ridge of the bed, two tones */}
    <path d="M-500,1170 Q-100,1100 300,1140 Q640,1176 900,1120 Q1200,1080 1580,1130 L1580,2500 L-500,2500 Z" fill="#2B4656" opacity={0.9} />
    <path d="M-500,1220 Q100,1180 460,1210 Q820,1238 1580,1196 L1580,2500 L-500,2500 Z" fill="#22394A" />
  </g>
);

/** MID plane ground: motes and streaks drifting right to left, the gravel bed and the near ledge, back weed tufts */
const MidWater: React.FC<{f: number}> = ({f}) => (
  <g>
    {Array.from({length: 40}).map((_, i) => {
      const x = ((1600 - ((f * (1.4 + (i % 4) * 0.5) + i * 173) % 1900)) - 260);
      const y = 380 + ((i * 251) % 1000);
      return <circle key={i} cx={x} cy={y + 6 * Math.sin(f / 19 + i)} r={1.6 + (i % 3) * 1.2} fill="#E4EEF1" opacity={0.4} />;
    })}
    {Array.from({length: 10}).map((_, i) => {
      const x = 1400 - ((f * 7 + i * 250) % 1900);
      const y = 400 + i * 96;
      return <path key={`s${i}`} d={`M${x},${y} l-120,0`} stroke="#DCE8EC" strokeWidth={2.5} opacity={0.22} strokeLinecap="round" />;
    })}
    {/* back weed tufts on the ledge, swaying with the current */}
    {[560, 610, 660, 980, 1030].map((x, i) => (
      <path key={`t${i}`} d={`M${x},1300 Q${x - 10 + 14 * Math.sin(f / 14 + i)},${1220} ${x - 26 + 22 * Math.sin(f / 14 + i)},${1150 + (i % 2) * 30}`} stroke={C.kelpD} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.9} />
    ))}
    {/* the gravel bed and the ledge */}
    <path d="M-500,1290 Q200,1250 600,1276 Q900,1296 1580,1266 L1580,2500 L-500,2500 Z" fill={C.gravel} stroke={INK} strokeWidth={4} />
    <path d="M-500,1292 Q200,1252 600,1278 Q900,1298 1580,1268" fill="none" stroke="#8FA4AC" strokeWidth={3} opacity={0.5} />
    {Array.from({length: 30}).map((_, i) => (
      <g key={i}>
        <ellipse cx={-120 + i * 46 + 10 * Math.sin(i * 3.1)} cy={1302 + (i % 3) * 18} rx={20 + (i % 4) * 7} ry={10 + (i % 3) * 3} fill={C.stone} stroke={INK} strokeWidth={2.5} />
        <ellipse cx={-126 + i * 46 + 10 * Math.sin(i * 3.1)} cy={1297 + (i % 3) * 18} rx={8 + (i % 4) * 2} ry={3} fill="#8A928A" opacity={0.6} />
      </g>
    ))}
    {Array.from({length: 40}).map((_, i) => (
      <ellipse key={`g${i}`} cx={-80 + ((i * 97) % 1240)} cy={1370 + ((i * 53) % 520)} rx={14 + (i % 5) * 6} ry={7 + (i % 3) * 3} fill={i % 2 ? '#4A504B' : C.stone} stroke={INK} strokeWidth={2} opacity={0.85} />
    ))}
    <rect x={-500} y={1420} width={2080} height={1100} fill={INK} opacity={0.35} /> {/* caption-band-ok */}
  </g>
);

/** NEAR plane: soft boulders in the corners, a swaying weed stand on one side, rising bubbles */
const NearWater: React.FC<{f: number; id: string; weed?: 'left' | 'right' | 'none'}> = ({f, id, weed = 'right'}) => {
  const wx = weed === 'right' ? 1010 : 40;
  return (
    <g>
      <defs>
        <filter id={`${id}nb`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={4} /></filter>
        <linearGradient id={`${id}rock`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3E4C52" />
          <stop offset="1" stopColor="#0C1822" />
        </linearGradient>
      </defs>
      <g filter={`url(#${id}nb)`}>
        <path d="M-200,1600 Q-40,1470 150,1500 Q300,1520 340,1640 Q380,1780 300,2100 L-200,2100 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={6} />
        <path d="M-60,1540 Q60,1500 160,1520" fill="none" stroke="#9DB9C4" strokeWidth={5} opacity={0.45} />
        <path d="M760,1700 Q880,1590 1040,1610 Q1200,1640 1300,1760 L1300,2100 L720,2100 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={6} />
        <path d="M820,1660 Q920,1610 1020,1622" fill="none" stroke="#9DB9C4" strokeWidth={5} opacity={0.4} />
        {/* the weed stand */}
        {weed !== 'none' && [0, 1, 2, 3, 4].map((i) => {
          const x = wx + (i - 2) * 34;
          const sw = 30 * Math.sin(f / 18 + i * 0.8);
          const top = 980 + (i % 3) * 90;
          return (
            <path key={`wd${i}`} d={`M${x},2000 C${x + 10},1700 ${x - 30 + sw * 0.5},1400 ${x - 20 + sw},${top}`}
              stroke={i % 2 ? '#3F4A28' : '#4C5A30'} strokeWidth={22 - i * 2} fill="none" strokeLinecap="round" />
          );
        })}
        {weed !== 'none' && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const sw = 30 * Math.sin(f / 18 + (i % 5) * 0.8);
          const x = wx + ((i % 5) - 2) * 34 - 20 + sw * 0.8;
          const y = 1100 + i * 90;
          return <ellipse key={`lf${i}`} cx={x + (i % 2 ? 26 : -26)} cy={y} rx={34} ry={10} fill="#56663A" transform={`rotate(${i % 2 ? -30 : 30} ${x} ${y})`} />;
        })}
      </g>
      {/* bubbles rising */}
      {Array.from({length: 9}).map((_, i) => {
        const per = 140 + i * 17;
        const t = ((f + i * 41) % per) / per;
        const x = (i % 2 ? 980 : 90) + 30 * Math.sin(t * 9 + i) + (i % 3) * 20;
        return <circle key={`b${i}`} cx={x} cy={1700 - t * 1500} r={5 + (i % 3) * 3} fill="none" stroke="#E8F3F6" strokeWidth={2.5} opacity={0.55 * Math.sin(t * Math.PI)} />;
      })}
    </g>
  );
};

/** Clicky's count window: a nickel-bracketed frame across the fish lane with three hard bars and a scan line,
 *  thrown from the lens by a projection wedge and two edge rays, so the window is plainly the machine's.
 *  flash 0..1 is a click (bars and brackets light), glow scales the whole projection. */
const CountWindow: React.FC<{f: number; lens: [number, number]; flash?: number; glow?: number; tag?: boolean}> = ({f, lens, flash = 0, glow = 1, tag = true}) => {
  const [lx, ly] = lens;
  const scan = CWIN.y0 + ((f * 14) % (CWIN.y1 - CWIN.y0));
  const br = 34;
  const corner = (x: number, y: number, sx: number, sy: number, k: number) => (
    <path key={`${x}${y}`} d={`M${x + sx * br},${y} L${x},${y} L${x},${y + sy * br}`} fill="none" stroke={flash > 0.1 ? C.bone : C.nickel} strokeWidth={11 + 3 * flash} strokeLinecap="square"
      opacity={k} style={{filter: 'drop-shadow(0 0 2px #10202E)'}} />
  );
  return (
    <g>
      {/* the projection wedge from the lens to the window, and its edge rays */}
      <path d={`M${lx},${ly} L${CWIN.x0},${CWIN.y0} L${CWIN.x1},${CWIN.y0} L${CWIN.x1},${CWIN.y1} Z`} fill={C.caustic} opacity={(0.2 + 0.1 * flash) * glow} />
      {[[CWIN.x0, CWIN.y0], [CWIN.x1, CWIN.y1]].map(([x, y], i) => (
        <line key={`r${i}`} x1={lx} y1={ly} x2={x} y2={y} stroke="#EAF6FA" strokeWidth={4} strokeDasharray="16 10" strokeDashoffset={-f * 3} opacity={0.75 * glow} />
      ))}
      {[0, 1, 2].map((i) => {
        const t = ((f / 18 + i / 3) % 1);
        return <circle key={`pd${i}`} cx={lerp(lx, WIN_X, t)} cy={lerp(ly, (CWIN.y0 + CWIN.y1) / 2, t)} r={5 + 3 * t} fill="#EAF6FA" opacity={0.6 * glow * (1 - t)} />;
      })}
      {/* the window glass */}
      <rect x={CWIN.x0} y={CWIN.y0} width={CWIN.x1 - CWIN.x0} height={CWIN.y1 - CWIN.y0} fill={C.caustic} opacity={(0.16 + 0.3 * flash) * glow} />
      {BARS.map((x, i) => (
        <g key={i}>
          <rect x={x - 8} y={CWIN.y0 + 10} width={16} height={CWIN.y1 - CWIN.y0 - 20} fill={flash > 0.1 ? '#EAF6FA' : C.caustic}
            opacity={(0.45 + 0.04 * Math.sin(f / 5 + i)) * glow + 0.4 * flash} stroke={C.nickel} strokeWidth={1.5} />
          <rect x={x - 12} y={CWIN.y0 - 2} width={24} height={9} fill={C.nickel} stroke={INK} strokeWidth={2} />
          <rect x={x - 12} y={CWIN.y1 - 7} width={24} height={9} fill={C.nickel} stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <line x1={CWIN.x0 + 4} y1={scan} x2={CWIN.x1 - 4} y2={scan} stroke="#F2FAFC" strokeWidth={3} opacity={0.55 * glow} />
      {corner(CWIN.x0, CWIN.y0, 1, 1, glow)}{corner(CWIN.x1, CWIN.y0, -1, 1, glow)}{corner(CWIN.x0, CWIN.y1, 1, -1, glow)}{corner(CWIN.x1, CWIN.y1, -1, -1, glow)}
      {/* the window's own tag: this is the machine's count window */}
      {tag && <g transform={`translate(${CWIN.x1 - 4} ${CWIN.y1 + 26})`} opacity={glow}>
        <rect x={-112} y={-22} width={112} height={42} rx={5} fill={C.nickel} stroke={INK} strokeWidth={3} />
        <text x={-56} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>COUNT</text>
      </g>}
      {/* side ticks: the gate's ruler */}
      {Array.from({length: 9}).map((_, i) => <line key={`k${i}`} x1={CWIN.x1 + 4} x2={CWIN.x1 + (i % 2 ? 12 : 20)} y1={CWIN.y0 + 30 + i * 40} y2={CWIN.y0 + 30 + i * 40} stroke={C.nickel} strokeWidth={3} opacity={0.8 * glow} />)}
    </g>
  );
};

/** the +1 that rises off the window on each click */
const PlusOnes: React.FC<{f: number; clicks: number[]}> = ({f, clicks}) => (
  <g>
    {clicks.map((t, i) => {
      const d = f - t;
      if (d < 0 || d > 20) return null;
      const k = d / 20;
      return <text key={i} x={WIN_X + 10 * Math.sin(i * 2.3)} y={CWIN.y0 - 18 - 70 * Easing.out(Easing.cubic)(k)} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={46}
        fill={C.bone} stroke={INK} strokeWidth={8} paintOrder="stroke" opacity={1 - k * k}>+1</text>;
    })}
  </g>
);
/** flash level of the window at frame f for a list of click frames */
const flashAt = (f: number, clicks: number[]) => clicks.reduce((m, t) => Math.max(m, f >= t && f < t + 7 ? 1 - (f - t) / 7 : 0), 0);
/** the tick tag level for a fish clicked at frame t: pops in, holds, fades */
const tagAt = (f: number, t: number | null, hold = 30) => (t === null || f < t ? 0 : f < t + hold ? Math.min(1, (f - t) / 5) : clamp01(1 - (f - t - hold) / 8));
const pressAt = (f: number, clicks: number[], d = 6) => clicks.reduce((m, t) => Math.max(m, f >= t && f < t + d ? 1 - (f - t) / d : 0), 0);

/** one sockeye look for every fish: Salmon v3 ocean phase with a crimson flank wash; wake adds tail bubbles,
 *  and a working fish bobs with its tail beat (real swim effort) */
const Sockeye: React.FC<{x: number; y: number; s?: number; f: number; facing?: 1 | -1; swim?: number; wake?: boolean; tag?: number}> = ({x, y, s = 0.8, f, facing = 1, swim = 1, wake = false, tag = 0}) => {
  const yy = y + 5 * s * swim * Math.sin(f / 3.2);
  return (
    <g>
      <ContactShadow cx={x} cy={yy + 70 * s} rx={110 * s} ry={9 * s} opacity={0.18} blur={8} />
      <Salmon x={x} y={yy} scale={s} f={f} facing={facing} spawning={false} swim={swim} caustics />
      <ellipse cx={x - facing * 10 * s} cy={yy + 8 * s} rx={92 * s} ry={14 * s} fill={C.sockeye} opacity={0.35} />
      {/* counted: a bone tick tag pops over the back for a moment after its click */}
      {tag > 0.01 && (
        <g transform={`translate(${x + facing * 10 * s} ${yy - 62 * s}) scale(${0.6 + 0.4 * Math.min(1, tag * 1.5)})`} opacity={Math.min(1, tag * 2)}>
          <circle r={22} fill={C.bone} stroke={INK} strokeWidth={4} />
          <path d="M-10,0 L-3,8 L11,-8" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {wake && [0, 1, 2, 3].map((i) => {
        const t = ((f / 10 + i / 4) % 1);
        return <circle key={i} cx={x - facing * (110 + 70 * t) * s} cy={yy - 6 * s - 30 * t * s + 6 * Math.sin(i * 2)} r={(3 + 3 * t) * s} fill="none" stroke="#E8F3F6" strokeWidth={2} opacity={0.6 * (1 - t)} />;
      })}
    </g>
  );
};

/** a fish swimming the lane: x at frame f for a fish whose centre crosses x=cross at frame t, speed px a frame */
const swimX = (f: number, t: number, v: number, cross = WIN_X) => cross + v * (f - t);
/** a fish crossing the window at frame t is clicked at the frame its nose enters the window */
const NOSE = 166;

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

/** THE COAST CHART (polish r1, runner b): the real Pacific coast from the Nushagak to northern California, one
 *  continuous land, projected once from public-domain Natural Earth coast and borders and AWS terrain relief by
 *  scripts/coast_1227.py into Ep1227Coast.ts (Albers conic 48/60 N, 2.62 km a px). A handsome paper chart: pale
 *  printed water with shelf and deep-water tints and water-lining, warm paper land with Tanaka-lit relief bands, a
 *  conic graticule, dashed borders, the big rivers in silt. Pins sit at their true lon/lat; tiles fan out over open
 *  water on ink leader lines so none overlap. Only KENAI, NUSHAGAK, BRITISH COLUMBIA and CALIFORNIA are ever named. */
type Tile = {id: string; x: number; y: number; lean: number; label?: string; ak?: boolean; pin: [number, number]; deal: number};
// lean: Table 7 nMANE (Balanced Sampling ID), sign + = UNDER. Drawn illustratively, never numbered (marker_basis).
const NMANE: Record<string, number> = {
  nushagak: 0.028, kenaiL: 0.033, kenaiC: -0.030, kenaiR: 0.021, chemainus: 1.0, nanaimo: 0.113, elwha: 0.094,
  dungeness: 0, klamath: 0.046, mad: 0.027, eel: 0.8,
};
const KP = COAST_SITES.kenai;
const KPIN: Record<string, [number, number]> = {kenaiL: [KP[0] - 6, KP[1] + 3], kenaiC: [KP[0], KP[1] - 5], kenaiR: [KP[0] + 6, KP[1] + 3]};
const pinOf = (id: string): [number, number] => KPIN[id] ?? COAST_SITES[id];
// tile centres over open water (Gulf of Alaska and the Pacific shelf), dealt south to north so Alaska lands last
const TILE_AT: [string, number, number, number, string?][] = [
  ['nushagak', 130, 690, 7],
  ['kenaiL', 275, 650, 8],
  ['kenaiC', 395, 650, 9],
  ['kenaiR', 515, 650, 10],
  ['chemainus', 800, 770, 5, 'BRITISH COLUMBIA'],
  ['nanaimo', 660, 905, 6],
  ['elwha', 790, 1000, 4],
  ['dungeness', 935, 828, 3],
  ['klamath', 890, 1120, 2],
  ['eel', 615, 1262, 0, 'CALIFORNIA'],
  ['mad', 770, 1200, 1],
];
const TILES: Tile[] = TILE_AT.map(([id, x, y, deal, label]) => ({id, x, y, deal, label, lean: NMANE[id], ak: id === 'nushagak' || id.startsWith('kenai'), pin: pinOf(id)}));
const TILE = 104;
const BC = TILES[4];

const CH = {
  water: '#C9D9DC', shelf: '#B4CBD1', deep: '#97B3BD', wline: '#E3ECEC', paper: '#EDE4D0',
  land: ['#E2D7BC', '#D3C7A3', '#C2B48C', '#AE9F78', '#978A68', '#F1ECE0'], coast: '#2B3A44', river: '#6E8E9C', grat: '#6F8C99',
};
const graticule = (() => {
  const ls: string[] = [];
  for (let lat = 30; lat <= 75; lat += 5) {
    const pts = Array.from({length: 61}, (_, i) => coastProject(-190 + i * 1.5, lat));
    ls.push('M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L'));
  }
  for (let lon = -190; lon <= -100; lon += 10) {
    const pts = Array.from({length: 31}, (_, i) => coastProject(lon, 25 + i * 1.7));
    ls.push('M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L'));
  }
  return ls.join(' ');
})();

/** the chart paper itself, drawn once per frame; static apart from a faint grain shimmer */
const ChartPaper: React.FC<{id: string}> = ({id}) => (
  <g>
    <defs>
      <clipPath id={`${id}land`}><path d={COAST_LAND} /></clipPath>
      <filter id={`${id}grain`} x="0" y="0" width="1" height="1">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} />
        <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0.09 0" />
      </filter>
      <radialGradient id={`${id}vig`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.6" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#3A2E1E" stopOpacity={0.22} />
      </radialGradient>
    </defs>
    <rect x={-420} y={-560} width={1920} height={3040} fill={CH.water} /> {/* caption-band-ok */}
    <path d={COAST_DEPTH[0]} fill={CH.shelf} fillRule="evenodd" />
    <path d={COAST_DEPTH[1]} fill={CH.deep} fillRule="evenodd" />
    {/* water-lining, the engraved chart's ripple off every shore */}
    {[34, 22, 12].map((w, i) => <path key={i} d={COAST_LAND} fill="none" stroke={i % 2 ? CH.water : CH.wline} strokeWidth={w} strokeLinejoin="round" opacity={0.9} />)}
    <path d={graticule} fill="none" stroke={CH.grat} strokeWidth={1.4} opacity={0.38} strokeDasharray="2 5" />
    {/* land with Tanaka-lit relief: each band casts a soft shadow south-east and catches light north-west */}
    <path d={COAST_LAND} fill={CH.land[0]} />
    <g clipPath={`url(#${id}land)`}>
      {COAST_BANDS.map((d, i) => (
        <g key={i}>
          <path d={d} fill="#4B3A22" opacity={0.2} transform="translate(1.6 2.2)" fillRule="evenodd" />
          <path d={d} fill="#FFFDF4" opacity={0.45} transform="translate(-1 -1.4)" fillRule="evenodd" />
          <path d={d} fill={CH.land[i + 1]} fillRule="evenodd" />
        </g>
      ))}
      <path d={COAST_RIVERS} fill="none" stroke={CH.river} strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
    </g>
    <path d={COAST_ADMIN} fill="none" stroke={INK} strokeWidth={1.4} strokeDasharray="6 5" opacity={0.35} />
    <path d={COAST_INTL} fill="none" stroke={INK} strokeWidth={2.6} strokeDasharray="12 5 3 5" opacity={0.6} />
    <path d={COAST_LAND} fill="none" stroke={CH.coast} strokeWidth={1.7} strokeLinejoin="round" />
    <rect x={-420} y={-560} width={1920} height={3040} filter={`url(#${id}grain)`} /> {/* caption-band-ok */}
    <rect x={-420} y={-560} width={1920} height={3040} fill={`url(#${id}vig)`} /> {/* caption-band-ok */}
  </g>
);

/** the near tile corner point a leader line runs to from the pin */
const leaderEnd = (t: Tile): [number, number] => {
  const dx = t.pin[0] - t.x, dy = t.pin[1] - t.y;
  const k = (TILE / 2 + 6) / Math.max(Math.abs(dx), Math.abs(dy), 1);
  return [t.x + dx * Math.min(1, k), t.y + dy * Math.min(1, k)];
};

const RiverTile: React.FC<{t: Tile; f: number; k: number; lit?: number; from?: [number, number]}> = ({t, f, k, lit = 0, from}) => {
  if (k <= 0.01) return null;
  // dealt with weight: lifted off the stack (or dropped from above the paper), it flies high and big with its shadow
  // far and soft, lands, squashes and settles
  const air = 1 - clamp01(k);
  const sc = 1 + 0.55 * Math.sin(Math.PI * clamp01(k)) * (from ? 1 : 0) + (from ? 0 : 0.55 * air * air) - 0.7 * Math.max(0, k - 1);
  const ox = from ? (from[0] - t.x) * air : -90 * air;
  const oy = from ? (from[1] - t.y) * air - 160 * Math.sin(Math.PI * clamp01(k)) : -260 * air * air;
  const sh = 6 + 40 * air;
  return (
    <g>
      <ellipse cx={t.x + 8 + 30 * air} cy={t.y + TILE / 2 + 8 + 20 * air} rx={TILE * 0.55 * (1 + air)} ry={10 + 12 * air} fill="#2A2116" opacity={0.3 * (1 - 0.6 * air)} style={{filter: `blur(${sh / 6}px)`}} />
      <g transform={`translate(${t.x + ox} ${t.y + oy}) rotate(${-14 * air}) scale(${sc})`} opacity={Math.min(1, k * 3)}>
        <rect x={-TILE / 2 - 7} y={-TILE / 2 - 7} width={TILE + 14} height={TILE + 14} rx={8} fill={C.bone} stroke={INK} strokeWidth={4} />
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={4} fill={INK} />
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.5} rx={4} fill={C.silt} />
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.16} rx={4} fill={C.haze} />
        {[0, 1].map((i) => <path key={i} d={`M${-TILE / 2 + 8},${-4 + i * 24 + 3 * Math.sin(f / 9 + i + t.x)} q${TILE / 4},-6 ${TILE / 2 - 8},0 q${TILE / 4},6 ${TILE / 2 - 8},0`} stroke={C.caustic} strokeWidth={3} fill="none" opacity={0.6} />)}
        <path d={`M${-TILE / 2},${TILE / 2 - 14} q${TILE / 3},-10 ${TILE},-4 L${TILE / 2},${TILE / 2} L${-TILE / 2},${TILE / 2} Z`} fill={C.gravel} />
        {lit > 0.01 && (
          <g opacity={lit}>
            <rect x={-TILE / 2 - 13} y={-TILE / 2 - 13} width={TILE + 26} height={TILE + 26} rx={11} fill="none" stroke={C.brassL} strokeWidth={7} />
            <rect x={-TILE / 2 - 18} y={-TILE / 2 - 18} width={TILE + 36} height={TILE + 36} rx={14} fill="none" stroke={C.lamp} strokeWidth={6} opacity={0.35 + 0.15 * Math.sin(f / 6 + t.x)} />
            <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.5} rx={4} fill={C.caustic} opacity={0.35} />
          </g>
        )}
      </g>
    </g>
  );
};

/** a tilt marker on a tile: a cobalt post leaning toward UNDER (screen-left) or OVER (right) from the tile's top,
 *  height and tilt both rising with |nMANE|, small but never flat unless the value is exactly zero (a level dash). */
const markerShape = (t: Tile) => {
  const mag = Math.abs(t.lean);
  const h = 0.06 + 0.94 * Math.pow(mag, 0.6);
  return {len: 34 + 176 * h, ang: Math.sign(t.lean) * -(7 + 26 * h)};
};
const markerTop = (t: Tile): [number, number] => {
  const {len, ang} = markerShape(t);
  const a = (ang * Math.PI) / 180;
  return [t.x + Math.sin(a) * (len + 18), t.y - TILE / 2 - 8 - Math.cos(a) * (len + 18)];
};
const TiltMarker: React.FC<{t: Tile; k: number; f: number}> = ({t, k, f}) => {
  if (k <= 0.01) return null;
  const top: [number, number] = [t.x, t.y - TILE / 2 - 8];
  if (Math.abs(t.lean) < 0.001) {
    return <g opacity={k}><rect x={top[0] - 30} y={top[1] - 14} width={60} height={10} rx={5} fill={C.cobalt} stroke={C.bone} strokeWidth={2.5} /></g>;
  }
  const {len: L, ang: A} = markerShape(t);
  const len = L * k;
  const ang = A * Math.min(1, k * 1.1) + 1.0 * Math.sin(f / 7 + t.x);
  return (
    <g transform={`translate(${top[0]} ${top[1]}) rotate(${ang})`}>
      <ellipse cx={0} cy={2} rx={16} ry={6} fill={C.cobaltD} stroke={C.bone} strokeWidth={2} />
      <rect x={-7} y={-len} width={14} height={len} rx={6} fill={C.cobalt} stroke={C.bone} strokeWidth={2.5} />
      <rect x={-3} y={-len + 6} width={4} height={Math.max(0, len - 12)} rx={2} fill={C.cobaltL} opacity={0.7} />
      <path d={`M-16,${-len + 5} L0,${-len - 20} L16,${-len + 5} Z`} fill={C.cobalt} stroke={C.bone} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
};

const PinHead: React.FC<{x: number; y: number; k: number; r?: number}> = ({x, y, k, r = 13}) => {
  if (k <= 0.01) return null;
  const drop = 1 - clamp01(k);
  return (
    <g transform={`translate(${x} ${y - 70 * drop * drop}) scale(${1 + 0.25 * Math.sin(clamp01(k) * Math.PI)})`} opacity={Math.min(1, k * 2.5)}>
      <path d={`M0,0 L0,${-r * 1.9}`} stroke={INK} strokeWidth={3} />
      <circle cy={-r * 1.9} r={r} fill={C.brass} stroke={INK} strokeWidth={3.5} />
      <circle cx={-r * 0.3} cy={-r * 2.2} r={r * 0.3} fill="#fff" opacity={0.7} />
    </g>
  );
};

const ChartLabel: React.FC<{x: number; y: number; text: string; k: number; anchor?: 'start' | 'middle' | 'end'; size?: number}> = ({x, y, text, k, anchor = 'middle', size = 36}) =>
  k <= 0.01 ? null : (
    <text x={x} y={y} textAnchor={anchor} fontFamily={MONO} fontWeight={900} fontSize={size} letterSpacing={1.5} fill={INK}
      stroke={C.bone} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round" opacity={Math.min(1, k * 1.5)}>{text}</text>
  );

const CoastChart: React.FC<{f: number; deal: (i: number) => number; lit?: number; markers?: number; labels?: number; pins?: (i: number) => number; stack?: [number, number]}> =
({f, deal, lit = 0, markers = 0, labels = 0, pins, stack}) => {
  const ak = TILES.filter((t) => t.ak);
  const kenaiK = pins ? pins(1) : 0, nushK = pins ? pins(0) : 0;
  return (
    <g>
      <ChartPaper id="cc" />
      {/* every site's true spot: a small ink ring, with an ink leader to its tile once the tile is down */}
      {TILES.map((t, i) => {
        const k = clamp01(deal(i) * 1.6 - 0.6);
        if (k <= 0.01) return null;
        const [ex, ey] = leaderEnd(t);
        const lx = lerp(t.pin[0], ex, k), ly = lerp(t.pin[1], ey, k);
        return (
          <g key={`ld${t.id}`}>
            <path d={`M${t.pin[0]},${t.pin[1]} L${lx},${ly}`} stroke={C.bone} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
            <path d={`M${t.pin[0]},${t.pin[1]} L${lx},${ly}`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={t.pin[0]} cy={t.pin[1]} r={5.5} fill={C.bone} stroke={INK} strokeWidth={2.6} />
          </g>
        );
      })}
      {TILES.map((t, i) => <RiverTile key={t.id} t={t} f={f} k={deal(i)} lit={t.ak ? lit : 0} from={stack} />)}
      {/* the Alaska pins: one brass pin on Nushagak, three set close on the Kenai, one KENAI label for the three */}
      {pins && ak.map((t, i) => <PinHead key={`p${t.id}`} x={t.pin[0]} y={t.pin[1]} k={pins(i)} r={t.id === 'nushagak' ? 13 : 10} />)}
      <ChartLabel x={KP[0] + 22} y={KP[1] - 46} text="KENAI" k={kenaiK} anchor="start" />
      <ChartLabel x={30} y={COAST_SITES.nushagak[1] - 56} text="NUSHAGAK" k={nushK} anchor="start" />
      {TILES.map((t) => <TiltMarker key={`m${t.id}`} t={t} k={markers} f={f} />)}
      {TILES.filter((t) => t.label).map((t) => {
        const [mx, my] = markerTop(t);
        return <ChartLabel key={`l${t.id}`} x={Math.max(200, Math.min(880, mx))} y={my - 18} text={t.label!} k={labels} />;
      })}
    </g>
  );
};

// ================================================================== S1 the one that slipped by
// Clicky grins smugly on its ledge, its lens throwing a count window across the lane. Each sockeye swimming into the
// window lights it with a +1; the drafter tucked in the leader's slipstream coasts through at 1.2 s with no light and
// no +1. Clicky's eyes flicker after it, late, then it beams at a tidy total, needle one notch toward UNDER.
// Frame one is the S7 last frame (the loop): the pair at PAIR, camera at rest.
const S1_V = 18;
const S1_FISH: {t: number; y: number; click: boolean; s?: number; swim?: number}[] = [
  {t: (WIN_X - PAIR.leadX) / S1_V, y: PAIR.leadY, click: true},              // the leader of the drafting pair
  {t: (WIN_X - PAIR.draftX) / S1_V, y: PAIR.draftY, click: false, swim: 0.18}, // the drafter, tucked in its slipstream
  {t: 70, y: 880, click: true},
  {t: 100, y: 690, click: true},
  {t: 132, y: 860, click: true},
];
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const clicks = S1_FISH.filter((x) => x.click).map((x) => Math.round(x.t - (NOSE - 40) / S1_V));
  const n = clicks.filter((t) => f >= t).length;
  const flash = flashAt(f, clicks);
  const late = f >= 46 && f < 66;
  const beam = f >= b(3);
  const m = easeIO(f, 0, 148);
  const cam = {x: 36 * m, y: 24 * m, z: 120 * m};
  return (
    <UnderFrame p={p} cam={cam} far={<FarWater f={f} id="w1" />} near={<NearWater f={f} id="n1" />} overlay={
      <g>
        <text x={540} y={466} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={11} paintOrder="stroke">ONE FISH SLIPS</text>
        <text x={540} y={540} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={11} paintOrder="stroke">PAST THE CLICK</text>
      </g>}>
      <MidWater f={f} />
      <CountWindow f={f} lens={lensAt(CK.x, CK.y, CK_S)} flash={flash} glow={0.9 + 0.1 * flash} />
      {S1_FISH.map((x, i) => <Sockeye key={i} x={swimX(f, x.t, S1_V)} y={x.y} s={x.s ?? PAIR.s} f={f + i * 7} swim={x.swim ?? 1} wake={x.click}
        tag={tagAt(f, x.click ? Math.round(x.t - (NOSE - 40) / S1_V) : null)} />)}
      <PlusOnes f={f} clicks={clicks} />
      <Clicky f={f} x={CK.x} y={CK.y} s={CK_S} cues={[48, b(3)]} toward={[1, 1]} mood={beam ? 'beam' : late ? 'flicker' : 'grin'}
        count={String(412 + n).padStart(4, '0')} needle={beam ? -0.24 + 0.03 * Math.sin(f / 9) : -0.08 + 0.03 * Math.sin(f / 9)} eyeDir={late ? 1 : 0.45}
        needleLen={0.6} brow={late ? 0.8 : beam ? -0.3 : -0.5} press={pressAt(f, clicks)} glow={0.6 + 0.4 * flash} />
    </UnderFrame>
  );
};

// ================================================================== S2 eleven windows
// One continuous Stage3D move. The cutaway Clicky stands in front of lifts off the chart, flips face down over its long
// edge and lands as a small card in the corner; Clicky hops down onto the chart's southern water. Eleven river tiles
// deal off a separate stack one after another, south to north, each landing with weight on a leader to its true site;
// the four in Alaska light on "four" with the plate, the brass pins drop on "Alaska's", and the camera pushes toward
// Alaska. No fish, no miss and no test plate in this world.
const S2_CARD = {x: 72, y: 1180, s: 0.1};
const S2_STACK: [number, number] = [478, 1238];
const S2_CK = {x: 245, y: 1240, s: 1.7};
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // shrink and lift first, then turn over on the long edge, then travel down into the corner and land
  const shrink = easeIO(f, 1, 12);
  const flip = easeIO(f, 7, 16);
  const go = easeIO(f, 9, 18);
  const lift = Math.sin(Math.PI * flip);
  const order = TILES.map((t) => t.deal);
  const deal = (i: number) => ease(f, b(5) - 4 + order[i] * 4, 12);
  const lit = ease(f, b(6), 10);
  const pins = (i: number) => ease(f, b(23) + i * 5, 10);
  const push = easeIO(f, b(23) + 10, Math.max(30, p.dur - b(23) - 10));
  const sc = 1400 / (1400 - 220 * push);
  const cam = {
    x: lerp(0, 330 - 540 - (400 - 540) / sc, push),
    y: lerp(0, 620 - 960 - (600 - 960) / sc, push) + 20 * (1 - easeIO(f, 0, 60)),
    z: 220 * push - 60 * easeIO(f, 0, 40),
    rotX: -5 * easeIO(f, 2, 22) * (1 - easeIO(f, 50, 50)),
  };
  // Clicky hops off the flipping cutaway onto the chart: anticipation squash, an arc, a landing squash
  const hop = easeIO(f, 8, 16);
  const ck = {x: lerp(CK.x, S2_CK.x, hop), y: lerp(CK.y, S2_CK.y, hop) - 150 * Math.sin(Math.PI * hop), s: lerp(CLICKY_S, S2_CK.s, hop)};
  const squash = 1 - 0.12 * clamp01(1 - Math.abs(f - 7) / 3) - 0.14 * clamp01(1 - Math.abs(f - 25) / 4);
  const jl = kickTransform(f, cameraKick(f, p.from, p.dur, p.kicks));
  const d = DG.bench_lamp, g = GL.bench_lamp;
  const cardX = lerp(0, S2_CARD.x - 540, go), cardY = lerp(0, S2_CARD.y - 960, go) - 60 * lift, cardS = lerp(1, 0.34, shrink) * lerp(1, S2_CARD.s / 0.34, go);
  const face = (child: React.ReactNode, back: boolean) => (
    <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: back ? 'rotateY(180deg)' : undefined}}>
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{child}</svg>
    </div>
  );
  return (
    <AbsoluteFill style={{background: CH.paper}}>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x}px, ${jl.y}px)`}}>
        <Stage3D camera={cam} background={CH.paper}>
          <Plane z={0}>
            <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <CoastChart f={f} deal={deal} lit={lit} pins={pins} stack={S2_STACK} />
              {/* the separate stack the tiles deal from, thinning as it deals */}
              {[0, 1, 2, 3].map((i) => {
                const left = TILES.filter((_, j) => deal(j) < 0.05).length;
                if (i >= Math.ceil(left / 3) + (left > 0 ? 1 : 0)) return null;
                return (
                  <g key={i} transform={`translate(${S2_STACK[0] + i * 2} ${S2_STACK[1] - i * 7})`}>
                    {i === 0 && <ellipse cx={8} cy={TILE / 2 + 8} rx={TILE * 0.6} ry={10} fill="#2A2116" opacity={0.3} />}
                    <rect x={-TILE / 2 - 7} y={-TILE / 2 - 7} width={TILE + 14} height={TILE + 14} rx={8} fill={C.bone} stroke={INK} strokeWidth={4} />
                    <path d={`M${-TILE / 2 + 10},${-TILE / 2 + 10} L${TILE / 2 - 10},${TILE / 2 - 10} M${TILE / 2 - 10},${-TILE / 2 + 10} L${-TILE / 2 + 10},${TILE / 2 - 10}`} stroke={C.grid} strokeWidth={3} />
                  </g>
                );
              })}
            </svg>
          </Plane>
          {/* the cutaway as a real card: it lifts, flips face down over its long edge and lands in the corner */}
          <Plane z={-6}>
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d',
              transform: `translate(${cardX}px, ${cardY}px) translateZ(${40 * lift}px) scale(${cardS}) rotateY(${-180 * flip}deg)`, transformOrigin: '50% 50%'}}>
              {face(<g><WaterSet f={f} id="w2" /><ScanBars f={f} lens={lensAt(CK.x, CK.y)} glow={1 - flip} />
                <rect x={0} y={0} width={1080} height={1920} fill="none" stroke={C.bone} strokeWidth={lerp(0, 60, flip)} /></g>, false)}
              {face(<g>
                <rect x={0} y={0} width={1080} height={1920} rx={40} fill={C.boneD} stroke={INK} strokeWidth={40} />
                <rect x={90} y={90} width={900} height={1740} rx={20} fill="none" stroke={C.brass} strokeWidth={24} />
                {Array.from({length: 9}).map((_, i) => <path key={i} d={`M${120 + i * 100},140 L${120 + i * 100 - 300},1780`} stroke={C.grid} strokeWidth={16} opacity={0.7} />)}
              </g>, true)}
            </div>
          </Plane>
          <Plane z={-70}>
            <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <ContactShadow cx={S2_CK.x} cy={S2_CK.y + 100 * S2_CK.s * 0.62} rx={110 * hop} ry={14} opacity={0.35 * hop} blur={5} />
              <g transform={`translate(${ck.x} ${ck.y}) scale(${1 / squash} ${squash}) translate(${-ck.x} ${-ck.y})`}>
                <Clicky f={f} x={ck.x} y={ck.y} s={ck.s} cues={[b(5) + 6, b(6)]} toward={[1, -1]} mood={lit > 0.5 ? 'beam' : 'look'}
                  count="0416" needle={-0.2 + 0.05 * Math.sin(f / 8)} eyeDir={lit > 0.3 ? -0.8 : 0.5} brow={lit > 0.5 ? 0.3 : -0.3} />
              </g>
            </svg>
          </Plane>
        </Stage3D>
      </div>
      <SVG><DayGrade f={f} {...d} amount={d.amount * 0.35} /></SVG>
      <GradeLayer f={f} bloom={g.bloom * 0.6} vignette={g.vignette} grain={g.grain} warmth={g.warmth * 0.6} />
      <SVG>
        <Plate text="4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK" displayLines={['4 OF 11 SITES', 'IN ALASKA', 'KENAI · NUSHAGAK']} x={262} y={872} size={40} p={ease(f, b(6), 8)} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S3 what the count is for (the stake, played straight)
// A daylight overcast Kenai bank, a bone work boat at its line, a faceless sonar housing, the ADF&G plate, then the float
// line pays out and stops hard at a bone marker buoy. No Clicky, no tile, no test plate in this world.
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pay = easeIO(f, b(22), 22);
  const taut = settle(f, b(22) + 22, 6, 6);
  const buoyX = 330, buoyY = 1030;
  const boat = {x: 760, y: 990};
  return (
    <Frame p={p} cam={{z: lerp(1.0, 1.07, easeIO(f, 0, 130)), fx: 560, fy: 960}} grade="kenai_overcast" sun={0.25} bg={C.sky} overlay={
      <Plate text="ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS" displayLines={['ADF&G', 'KENAI RM 19 SONAR', 'RUN SIZE · FISHING LIMITS']} y={1240} size={38} p={ease(f, b(8), 8)} />}>
      <rect x={-400} y={-400} width={1880} height={1200} fill={C.sky} />
      {/* far mountains */}
      <path d="M-100,700 L120,470 L260,610 L420,420 L600,620 L760,480 L940,640 L1180,500 L1180,760 L-100,760 Z" fill="#B7C2C6" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M120,470 L170,520 L140,530 Z M420,420 L470,470 L440,480 Z M760,480 L800,520 L770,530 Z" fill="#F4F6F6" />
      {/* spruce bank */}
      <rect x={-200} y={720} width={1480} height={70} fill={C.kelpD} />
      {Array.from({length: 22}).map((_, i) => {
        const x = -60 + i * 56, h = 110 + (i * 37) % 70;
        return <path key={i} d={`M${x},760 l-28,0 l28,${-h * 0.45} l-20,0 l20,${-h * 0.35} l-12,0 l12,${-h * 0.2} l12,${h * 0.2} l-12,0 l20,${h * 0.35} l-20,0 l28,${h * 0.45} Z`} fill={i % 3 ? C.kelp : C.kelpD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
      })}
      {/* the river, milky silt blue, the current running right to left */}
      <rect x={-200} y={780} width={1480} height={460} fill={C.silt} />
      <rect x={-200} y={780} width={1480} height={120} fill={C.haze} opacity={0.6} />
      {Array.from({length: 12}).map((_, i) => {
        const x = 1200 - ((f * 3 + i * 170) % 1500);
        return <path key={i} d={`M${x},${820 + (i % 6) * 66} l-70,0`} stroke={C.sky} strokeWidth={3} opacity={0.45} strokeLinecap="round" />;
      })}
      {/* float line off the stern to the buoy */}
      <path d={`M${boat.x - 150},${boat.y - 20} Q${lerp(boat.x - 150, buoyX, 0.5)},${boat.y + 20 - taut} ${lerp(boat.x - 150, buoyX, pay)},${buoyY - 10}`} stroke={C.bone} strokeWidth={4} fill="none" />
      {Array.from({length: 7}).map((_, i) => {
        const u = (i + 1) / 8;
        if (u > pay) return null;
        return <ellipse key={i} cx={lerp(boat.x - 150, buoyX, u)} cy={lerp(boat.y - 10, buoyY - 10, u) + 8} rx={9} ry={6} fill={C.bone} stroke={INK} strokeWidth={2.5} />;
      })}
      <g transform={`translate(${buoyX} ${buoyY + 5 * Math.sin(f / 9) - taut})`}>
        <ellipse cx={0} cy={36} rx={44} ry={8} fill={INK} opacity={0.3} />
        <path d="M-30,30 Q-34,-40 0,-56 Q34,-40 30,30 Z" fill={C.bone} stroke={INK} strokeWidth={5} />
        <rect x={-32} y={-10} width={64} height={16} fill={INK} />
        <ellipse cx={0} cy={-56} rx={14} ry={6} fill={C.nickel} stroke={INK} strokeWidth={3} />
      </g>
      <FishingBoat x={boat.x} y={boat.y} scale={1.1} f={f} facing={1} heave={0.6} hull={C.bone} />
      {/* near bank: gravel and the faceless sonar housing */}
      <path d="M-200,1120 Q300,1080 620,1130 Q900,1170 1280,1120 L1280,1700 L-200,1700 Z" fill={C.stone} stroke={INK} strokeWidth={4} />
      {Array.from({length: 18}).map((_, i) => <ellipse key={i} cx={-40 + i * 66} cy={1170 + (i % 3) * 18} rx={22} ry={9} fill={C.gravel} opacity={0.8} />)}
      <g transform="translate(250 1110)">
        <ContactShadow cx={0} cy={70} rx={110} ry={12} opacity={0.4} />
        <path d="M-70,70 L-40,-10 M70,70 L40,-10 M0,70 L0,-10" stroke={INK} strokeWidth={8} />
        <rect x={-90} y={-80} width={180} height={80} rx={10} fill="#8C979C" stroke={INK} strokeWidth={6} />
        <rect x={-78} y={-70} width={156} height={14} rx={4} fill="#B4BEC2" opacity={0.8} />
        <rect x={90} y={-64} width={40} height={48} rx={6} fill="#6E787C" stroke={INK} strokeWidth={5} />
        <path d="M-60,-80 l0,-40 l20,0" stroke={INK} strokeWidth={5} fill="none" />
      </g>
    </Frame>
  );
};

// ================================================================== S4 the fold
// A steel tape case slams onto the bench's zero, the tape pays out UNDER left and OVER right, folds so both land on one
// mark under two stacked grade tags (NMAE), snaps open into a cobalt minus-to-plus line, a two-pan scale rolls in,
// HOW FAR OFF flips to WHICH WAY and Clicky's needle twitches further toward UNDER.
const TAPE = {x: 540, y: 980, reach: 380};
const GradeTag: React.FC<{x: number; y: number; text: string; rot?: number}> = ({x, y, text, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <ContactShadow cx={0} cy={36} rx={70} ry={8} opacity={0.4} blur={4} />
    <path d="M-70,-30 L50,-30 L74,0 L50,30 L-70,30 Z" fill={C.nickel} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <circle cx={46} cy={0} r={7} fill={C.bone} stroke={INK} strokeWidth={3} />
    <text x={-14} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>{text}</text>
  </g>
);
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slam = ease(f, 0, 8);
  const out = easeIO(f, b(10), 16);
  const fold = easeIO(f, b(11), 10);
  const open = ease(f, b(12), 10);
  const reach = TAPE.reach * (open > 0 ? open : out * (1 - fold));
  const tag1 = ease(f, b(11) + 10, 8), tag2 = ease(f, b(11) + 24, 8);
  const scaleIn = ease(f, b(12) + 6, 22);
  const flipT = clamp01((f - b(13)) / 10);
  const token = flipT < 0.5 ? 'HOW FAR OFF' : 'WHICH WAY';
  const twitch = f >= b(13) ? -0.45 + settle(f, b(13), 0.12, 4) : -0.2;
  const tabsAt = (sd: number) => TAPE.x + sd * reach;
  return (
    <Frame p={p} cam={{z: 1.02, fx: lerp(520, 600, easeIO(f, 0, 250)), fy: 960}} grade="bench_lamp" bg={C.bone} overlay={
      <g>
        <Plate text="NMAE · OVER AND UNDER COUNTED THE SAME" displayLines={['NMAE', 'OVER AND UNDER COUNTED THE SAME']} y={560} size={40} p={ease(f, b(11) + 6, 8) * (1 - ease(f, b(12), 6))} />
        <Plate text="NEW METRICS · NMNE · NMANE" y={540} size={44} p={ease(f, b(12) + 4, 8) * (1 - ease(f, b(13), 6))} />
        <Plate text="HOW FAR OFF · WHICH WAY" displayLines={['HOW FAR OFF', 'WHICH WAY']} y={540} size={44} tone="dir" p={ease(f, b(13) + 4, 8)} />
      </g>}>
      {/* the bone bench, ruled grid, warm lamp pool from upper right */}
      <rect x={-400} y={-400} width={1880} height={2720} fill={C.bone} /> {/* caption-band-ok */}
      {Array.from({length: 30}).map((_, i) => <line key={i} x1={-400} y1={i * 80} x2={1480} y2={i * 80} stroke={C.grid} strokeWidth={2} opacity={0.5} />)}
      {Array.from({length: 22}).map((_, i) => <line key={`v${i}`} x1={i * 80 - 300} y1={-400} x2={i * 80 - 300} y2={2400} stroke={C.grid} strokeWidth={2} opacity={0.35} />)}
      <ellipse cx={820} cy={700} rx={700} ry={520} fill={C.lamp} opacity={0.35} />
      {/* zero mark */}
      <line x1={TAPE.x} y1={TAPE.y - 70} x2={TAPE.x} y2={TAPE.y + 70} stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
      {/* the open tape: cobalt minus-to-plus line once it snaps open */}
      {open > 0.01 && <g>
        <rect x={TAPE.x - reach} y={TAPE.y - 9} width={reach * 2} height={18} fill={C.cobalt} stroke={C.cobaltD} strokeWidth={3} />
        <text x={TAPE.x - reach - 30} y={TAPE.y + 16} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={52} fill={C.cobaltD}>-</text>
        <text x={TAPE.x + reach + 30} y={TAPE.y + 18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={52} fill={C.cobaltD}>+</text>
      </g>}
      {open <= 0.01 && reach > 4 && <g>
        <ContactShadow cx={TAPE.x} cy={TAPE.y + 24} rx={reach} ry={6} opacity={0.3} blur={4} />
        <rect x={TAPE.x - reach} y={TAPE.y - 12} width={reach * 2} height={24} fill="#C9CDBF" stroke={INK} strokeWidth={3} />
        {Array.from({length: Math.floor(reach / 16)}).map((_, i) => [-1, 1].map((sd) => <line key={`${i}${sd}`} x1={TAPE.x + sd * i * 16} y1={TAPE.y - 12} x2={TAPE.x + sd * i * 16} y2={TAPE.y - 12 + (i % 5 === 4 ? 14 : 8)} stroke={INK} strokeWidth={2} />))}
      </g>}
      {/* UNDER and OVER tabs ride the blade ends; on the fold both land on the one mark */}
      {out > 0.05 && open <= 0.01 && [-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${tabsAt(sd)} ${TAPE.y - 54})`}>
          <rect x={-62} y={-24} width={124} height={44} rx={6} fill={C.bone} stroke={INK} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>{sd < 0 ? 'UNDER' : 'OVER'}</text>
        </g>
      ))}
      {/* the nickel tape case at zero */}
      <g transform={`translate(${TAPE.x} ${TAPE.y - 200 * (1 - slam)}) scale(${1 + 0.12 * settle(f, 8, 1, 3)} ${1 - 0.12 * settle(f, 8, 1, 3)})`}>
        <ContactShadow cx={0} cy={70} rx={80} ry={10} opacity={0.45} blur={4} />
        <rect x={-70} y={-64} width={140} height={128} rx={26} fill={C.nickel} stroke={INK} strokeWidth={6} />
        <circle r={34} fill="#C3CAD0" stroke={INK} strokeWidth={4} />
        <circle r={10} fill={INK} />
        <RimLight d="M-60,-40 a30,30 0 0 1 30,-20" w={4} />
      </g>
      {tag1 > 0.01 && <GradeTag x={TAPE.x} y={TAPE.y - 140 - 120 * (1 - tag1)} text="NMAE" rot={-4} />}
      {tag2 > 0.01 && <GradeTag x={TAPE.x} y={TAPE.y - 146 - 120 * (1 - tag2)} text="NMAE" rot={-4 + 2 * settle(f, b(11) + 32, 1, 4)} />}
      {/* the two-pan scale rolls in, UNDER left, OVER right */}
      {scaleIn > 0.01 && <ScalePans x={lerp(1300, 800, scaleIn)} y={1290} s={0.62} tilt={0.1 * Math.sin(f / 13)} f={f} labels={['UNDER', 'OVER']} />}
      {/* the token flips edge-on over the scale */}
      {f >= b(13) - 2 && <g transform={`translate(800 ${800}) scale(${Math.abs(Math.cos(flipT * Math.PI))} 1)`}>
        <rect x={-150} y={-40} width={300} height={80} rx={40} fill={C.bone} stroke={INK} strokeWidth={5} />
        <text x={0} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={flipT < 0.5 ? INK : C.cobaltD}>{token}</text>
      </g>}
      <Clicky f={f} x={240} y={1170} s={1.9} cues={[b(9) + 4, b(10), b(12), b(13)]} toward={[1, 1, 1, 1]}
        mood={f >= b(12) ? 'sweat' : 'grin'} count="0416" needle={twitch} eyeDir={0.6} />
    </Frame>
  );
};

// ================================================================== S5 which way it leans (signature)
// A crowd streams left to right through Clicky's count window; most light it with a +1, but every fish that slips
// through dark drops a brass weight into the UNDER pan of the big scale on the ledge. Two drift right to left and are
// clicked cleanly. On "undercount" the run's weight slams the UNDER pan to the ledge with the one camera kick, the
// light drops, the folded nMAE tape lies still and the needle pins at UNDER while Clicky sweats and clicks faster.
// The crowd keeps streaming as one continuous pull-out shrinks the cutaway into the British Columbia tile of the
// coast chart, where most tiles lean UNDER and BRITISH COLUMBIA and CALIFORNIA rise tallest.
const S5_V = 17;
// the crowd: [cross frame, y, scale, clicked]. Misses before the slam each add a weight; the crowd runs to the end.
const S5_CROWD: [number, number, number, boolean][] = [
  [-6, 760, 1.15, true], [8, 900, 1.05, true], [22, 680, 1.2, false], [34, 840, 1.0, true], [46, 940, 1.1, true],
  [56, 720, 1.15, false], [68, 880, 1.05, true], [80, 660, 1.0, true], [90, 800, 1.2, false], [104, 920, 1.1, false],
  [112, 700, 1.0, true], [122, 860, 1.15, false], [130, 760, 1.05, false], [140, 930, 1.0, true], [149, 680, 1.2, false],
  [158, 830, 1.05, false], [166, 740, 1.1, true], [175, 900, 1.0, false], [184, 660, 1.15, false], [192, 800, 1.05, true],
  [200, 940, 1.1, false], [208, 720, 1.0, false], [216, 870, 1.15, true], [224, 690, 1.05, false], [232, 820, 1.1, false],
  [240, 920, 1.0, false], [248, 740, 1.15, true], [256, 860, 1.05, false], [264, 680, 1.1, false], [272, 900, 1.0, false],
  [280, 770, 1.15, false], [288, 840, 1.05, false],
];
const S5_DRIFT: [number, number][] = [[30, 640], [150, 950]];
const SCALE = {x: 800, y: 1045, half: 150, chain: 135, pan: 150, base: 1305};
/** Clicky's mark in S5 sits left of the S1 mark so the big scale can take the right half of the ledge */
const CK5 = {x: 330, y: 1130};

/** the big brass beam scale on the ledge, UNDER pan left and OVER pan right, weights stacked in the UNDER pan */
const LedgeScale: React.FC<{f: number; tilt: number; weights: {t: number; big?: boolean}[]; slamAt: number}> = ({f, tilt, weights, slamAt}) => {
  const th = -tilt * 17 * Math.PI / 180;
  const S = SCALE;
  const ends = [-1, 1].map((sd) => [S.x + sd * S.half * Math.cos(th), S.y + sd * S.half * Math.sin(th)]);
  const panY = ends.map(([, y]) => y + S.chain);
  const puff = f >= slamAt ? clamp01((f - slamAt) / 24) : 0;
  return (
    <g>
      <ContactShadow cx={S.x} cy={S.base + 6} rx={150} ry={12} opacity={0.6} blur={6} />
      {/* silt puff where the UNDER pan bottoms out */}
      {puff > 0 && puff < 1 && [0, 1, 2, 3, 4].map((i) => (
        <circle key={`pf${i}`} cx={ends[0][0] + (i - 2) * 40 * (0.5 + puff)} cy={panY[0] + 50 - 30 * puff * (i % 2)} r={18 + 40 * puff} fill="#B8C7CC" opacity={0.4 * (1 - puff)} />
      ))}
      {/* base, post, pivot */}
      <rect x={S.x - 70} y={S.base - 22} width={140} height={26} rx={6} fill={C.brassD} stroke={INK} strokeWidth={5} />
      <rect x={S.x - 12} y={S.y} width={24} height={S.base - S.y - 20} fill={C.brass} stroke={INK} strokeWidth={5} />
      <rect x={S.x - 5} y={S.y + 10} width={6} height={S.base - S.y - 40} fill={C.brassL} opacity={0.6} />
      {/* the beam */}
      <g transform={`rotate(${th * 180 / Math.PI} ${S.x} ${S.y})`}>
        <rect x={S.x - S.half - 10} y={S.y - 9} width={2 * S.half + 20} height={18} rx={9} fill={C.brass} stroke={INK} strokeWidth={5} />
        <path d={`M${S.x - S.half},${S.y - 3} L${S.x + S.half},${S.y - 3}`} stroke={C.brassL} strokeWidth={3} opacity={0.7} />
        <path d={`M${S.x},${S.y - 8} L${S.x},${S.y - 56}`} stroke={INK} strokeWidth={7} />
        <path d={`M${S.x},${S.y - 8} L${S.x},${S.y - 56}`} stroke={C.cobaltL} strokeWidth={4} />
      </g>
      <circle cx={S.x} cy={S.y} r={14} fill={C.nickel} stroke={INK} strokeWidth={5} />
      {ends.map(([ex, ey], i) => {
        const py = panY[i];
        const isUnder = i === 0;
        const stack = isUnder ? weights.filter((w) => f >= w.t) : [];
        let top = py - 4;
        return (
          <g key={i}>
            <path d={`M${ex},${ey} L${ex - S.pan / 2 + 8},${py} M${ex},${ey} L${ex + S.pan / 2 - 8},${py}`} stroke={C.nickel} strokeWidth={3.5} />
            <circle cx={ex} cy={ey} r={7} fill={C.nickel} stroke={INK} strokeWidth={3} />
            {stack.map((w, k) => {
              const h = w.big ? 60 : 30, wd = w.big ? 112 : 80;
              const d = f - w.t;
              const drop = d < 8 ? (1 - Easing.in(Easing.quad)(d / 8)) * 180 : 0;
              const bounce = d >= 8 && d < 18 ? -6 * Math.exp(-(d - 8) / 3) * Math.abs(Math.sin((d - 8) / 1.4)) : 0;
              top -= h;
              const yy = top - drop + bounce;
              return (
                <g key={k} transform={`translate(${ex} ${yy})`}>
                  <rect x={-wd / 2} y={0} width={wd} height={h} rx={5} fill={w.big ? C.brassD : C.brass} stroke={INK} strokeWidth={4} />
                  <rect x={-wd / 2 + 6} y={4} width={wd * 0.3} height={h - 8} rx={3} fill={C.brassL} opacity={0.55} />
                  <rect x={-8} y={-10} width={16} height={12} rx={3} fill={C.brassD} stroke={INK} strokeWidth={3} />
                </g>
              );
            })}
            {/* the pan dish and its label band */}
            <path d={`M${ex - S.pan / 2},${py - 4} L${ex + S.pan / 2},${py - 4} Q${ex + S.pan / 2 - 4},${py + 50} ${ex},${py + 54} Q${ex - S.pan / 2 + 4},${py + 50} ${ex - S.pan / 2},${py - 4} Z`}
              fill={C.brass} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <rect x={ex - 66} y={py + 2} width={132} height={44} rx={6} fill={INK} fillOpacity={0.92} stroke={C.bone} strokeWidth={2} />
            <text x={ex} y={py + 37} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={isUnder ? C.cobaltL : C.bone}>{isUnder ? 'UNDER' : 'OVER'}</text>
          </g>
        );
      })}
    </g>
  );
};

const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tSlam = b(15);
  const tPull = Math.max(b(16) - 18, tSlam + 60);
  const pull = easeIO(f, tPull, 56);
  const slam = ease(f, tSlam, 8);
  const dimK = clamp01(slam) * (1 - easeIO(f, tPull, 24));
  const clickAt = (t: number) => Math.round(t - (NOSE - 40) / S5_V);
  const clicks = [
    ...S5_CROWD.filter((c) => c[3]).map((c) => clickAt(c[0])),
    ...S5_DRIFT.map(([t]) => t),
  ];
  const n = clicks.filter((t) => f >= t).length;
  // every miss before the slam drops a weight in the UNDER pan; the slam is the run's big weight
  const misses = S5_CROWD.filter((c) => !c[3] && c[0] < tSlam - 4).map((c) => ({t: clickAt(c[0]) + 6}));
  const weights = [...misses, {t: tSlam - 8, big: true}];
  const wn = misses.filter((w) => f >= w.t + 8).length;
  const tilt = f < tSlam ? 0.12 * wn + 0.02 * Math.sin(f / 6) : 1 - 0.07 * settle(f, tSlam, 1, 5);
  const needle = f < tSlam ? -0.2 - 0.16 * wn + 0.03 * Math.sin(f / 5) : -1;
  // the camera: a slow push toward Clicky and the scale after the slam, then the pull-out pulls the dolly back
  const push = easeIO(f, tSlam, tPull - tSlam);
  const cam = {x: 40 * push * (1 - pull), y: 30 * push * (1 - pull), z: 100 * push - 260 * pull};
  // the pull-out: the whole cutaway, clipped to the centre square, shrinks into the BC tile
  const sc = lerp(1, TILE / 1080, pull);
  const clipY = lerp(0, 420, pull), clipH = lerp(1920, 1080, pull);
  const tx = lerp(0, BC.x - TILE / 2, pull), ty = lerp(0, BC.y - TILE / 2 - 420 * sc, pull);
  return (
    <AbsoluteFill style={{background: C.boneD}}>
      {pull > 0.01 && (
        <AbsoluteFill>
          <SVG><CoastChart f={f} deal={() => 1} markers={ease(f, tPull + 40, 20)} labels={ease(f, tPull + 50, 10)} /></SVG>
          <SVG><DayGrade f={f} {...DG.bench_lamp} amount={DG.bench_lamp.amount * 0.5} /></SVG>
          <GradeLayer f={f} {...GL.bench_lamp} />
        </AbsoluteFill>
      )}
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${sc})`,
        clipPath: `inset(${clipY}px 0px ${H - clipY - clipH}px 0px)`}}>
        <UnderStage p={p} cam={cam} sun={lerp(0.6, 0.45, dimK)} dim={dimK} far={<FarWater f={f} id="w5" dim={dimK} />} near={<NearWater f={f} id="n5" weed="none" />}>
          <MidWater f={f} />
          <CountWindow f={f} lens={lensAt(CK5.x, CK5.y, CK_S)} flash={flashAt(f, clicks)} glow={1 - 0.3 * dimK} tag={false} />
          {S5_CROWD.map(([t, y, s, ck], i) => {
            const x = swimX(f, t, S5_V);
            return x > -300 && x < 1400 ? <Sockeye key={i} x={x} y={640 + (y - 640) * 0.8} s={s} f={f + i * 5} wake={i % 2 === 0} tag={tagAt(f, ck ? clickAt(t) : null, 22)} /> : null;
          })}
          {S5_DRIFT.map(([t, y], i) => <Sockeye key={`d${i}`} x={swimX(f, t, -6)} y={640 + (y - 640) * 0.8} s={0.95} f={f + i * 9} facing={-1} swim={0.3} />)}
          <PlusOnes f={f} clicks={clicks} />
          {/* the folded nMAE tape lies still on the ledge */}
          <g transform="translate(110 1262)">
            <ContactShadow cx={0} cy={36} rx={96} ry={9} opacity={0.6} blur={6} />
            <rect x={-74} y={-40} width={148} height={76} rx={18} fill={C.nickel} stroke={INK} strokeWidth={5} />
            <rect x={-66} y={-34} width={40} height={64} rx={10} fill="#C9D2D6" opacity={0.6} />
            <rect x={-18} y={-80} width={36} height={44} fill="#C9CDBF" stroke={INK} strokeWidth={4} />
            <path d="M-18,-58 L18,-58" stroke={INK} strokeWidth={3} />
            <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={INK}>NMAE</text>
          </g>
          <LedgeScale f={f} tilt={tilt} weights={weights} slamAt={tSlam} />
          <Clicky f={f} x={CK5.x} y={CK5.y} s={CK_S} cues={[tSlam]} toward={[1]} mood={f >= tSlam ? 'sweat' : wn >= 2 ? 'flicker' : 'grin'} count={String(431 + n).padStart(4, '0')}
            needle={needle} needleLen={f < tSlam ? 0.6 + 0.2 * clamp01(wn / 3) : 1.15} eyeDir={0.7} sweat={f >= tSlam ? clamp01((f - tSlam) / 16) : 0} press={pressAt(f, clicks, 5)} glow={0.6 + 0.4 * flashAt(f, clicks)} />
        </UnderStage>
      </div>
      {pull > 0.03 && (
        <SVG>
          <rect x={tx} y={ty + clipY * sc} width={W * sc} height={clipH * sc} fill="none" stroke={INK} strokeWidth={lerp(3, 10, pull)} />
          <rect x={tx} y={ty + clipY * sc} width={W * sc} height={clipH * sc} fill="none" stroke={C.bone} strokeWidth={lerp(2, 6, pull)} />
        </SVG>
      )}
      <SVG>
        <Plate text="HIDDEN BIAS · UPSTREAM VS DOWNSTREAM" displayLines={['HIDDEN BIAS', 'UPSTREAM VS DOWNSTREAM']} y={500} size={44} p={ease(f, 4, 8) * (1 - ease(f, tSlam - 6, 6))} />
        <Plate text="UNDERCOUNTS THE MAIN RUN" y={500} size={46} p={ease(f, tSlam + 2, 6) * (1 - ease(f, tPull + 6, 6))} />
        <Plate text="WORST · BRITISH COLUMBIA · CALIFORNIA" displayLines={['WORST', 'BRITISH COLUMBIA', 'CALIFORNIA']} x={262} y={1150} size={40} p={ease(f, tPull + 30, 8)} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S6 stable, still checked
// A dark river ink shelf raked by one low brass lamp from screen-left; the three Kenai tiles stand as tall glass river
// windows, their bubble levels slide in and settle near center, trembling; the middle one drifts and re-settles; then a
// human hand in a plain charcoal-navy sleeve comes down and clicks Clicky's count forward on real detents.
const WIN = [{x: 70, w: 300}, {x: 390, w: 300}, {x: 710, w: 300}];
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const slide = (i: number) => easeIO(f, b(17) + i * 4, 18);
  const settleK = easeIO(f, b(18), 20);
  const midDrift = Math.sin(clamp01((f - b(24)) / 24) * Math.PI) * 0.35;
  const handIn = easeIO(f, b(19) - 6, 18);
  const tClick = b(19) + 14;
  const dt = f >= tClick ? thumbDetent(f - tClick, 2.2) : {turns: 0, press: 0, drag: 0, lift: 0, phase: 0};
  const turns = Math.min(4, Math.floor(dt.turns));
  const press = f >= tClick && turns < 4 ? dt.press : 0;
  const ck = {x: 540, y: 1180, s: 1.6};
  // plunger tip in frame coords (the plunger sits rotated 48 degrees on the right shoulder)
  const plA = (84 - 90) * Math.PI / 180;
  const plunger: [number, number] = [ck.x + Math.cos(plA) * 88 * ck.s, ck.y + Math.sin(plA) * 88 * ck.s];
  return (
    <Frame p={p} cam={{z: lerp(1.04, 1.0, easeIO(f, 0, 80)), fx: 540, fy: 940}} grade="shelf_lamp" bg={INK} overlay={
      <g>
        <Plate text="KENAI · MOST STABLE SITES" y={530} size={42} p={ease(f, b(18) + 4, 8) * (1 - ease(f, b(19), 6))} />
        <Plate text="HUMAN IN THE LOOP" y={540} size={44} p={ease(f, b(19) + 10, 8)} />
      </g>}>
      <rect x={-400} y={-400} width={1880} height={2720} fill={INK} /> {/* caption-band-ok */}
      <ellipse cx={80} cy={980} rx={900} ry={520} fill={C.shelfLamp} opacity={0.16} />
      {/* the brass-edged shelf */}
      <rect x={-200} y={1020} width={1480} height={34} fill={C.brass} stroke={INK} strokeWidth={4} />
      <rect x={-200} y={1054} width={1480} height={600} fill="#0B1620" />
      {WIN.map((w, i) => {
        const tremble = 0.06 * Math.sin(f / 3.3 + i * 2) + 0.03 * Math.sin(f / 1.9 + i);
        const off = (i === 1 ? midDrift : 0) + lerp(i === 0 ? -1 : 1, (i === 1 ? -0.08 : 0.07), settleK) * (1 - slide(i) * 0) ;
        const bub = slide(i) * (off + tremble);
        const vx = w.x + w.w / 2 + bub * (w.w / 2 - 40);
        return (
          <g key={i}>
            <ContactShadow cx={w.x + w.w / 2 + 40} cy={1024} rx={w.w * 0.6} ry={10} opacity={0.6} />
            <rect x={w.x} y={640} width={w.w} height={370} rx={10} fill="#16303F" stroke={C.nickel} strokeWidth={4} opacity={0.92} />
            <rect x={w.x + 8} y={760} width={w.w - 16} height={240} fill={C.silt} opacity={0.75} />
            {[0, 1, 2].map((j) => <path key={j} d={`M${w.x + 14},${800 + j * 60 + 4 * Math.sin(f / 10 + j + i)} q${w.w / 4},-8 ${w.w / 2 - 14},0 t${w.w / 2 - 14},0`} stroke={C.caustic} strokeWidth={2.5} fill="none" opacity={0.45} />)}
            <path d={`M${w.x + 4},650 L${w.x + 4},1000`} stroke={C.shelfLamp} strokeWidth={4} opacity={0.7} />
            {/* the bubble level on the top edge */}
            <rect x={w.x + 20} y={606} width={w.w - 40} height={34} rx={17} fill={C.caustic} stroke={INK} strokeWidth={4} />
            <rect x={w.x + 12} y={602} width={16} height={42} rx={4} fill={C.brass} stroke={INK} strokeWidth={3} />
            <rect x={w.x + w.w - 28} y={602} width={16} height={42} rx={4} fill={C.brass} stroke={INK} strokeWidth={3} />
            {[-22, 22].map((d) => <line key={d} x1={w.x + w.w / 2 + d} y1={608} x2={w.x + w.w / 2 + d} y2={638} stroke={C.cobalt} strokeWidth={3} />)}
            {slide(i) > 0.01 && <ellipse cx={vx} cy={623} rx={18} ry={10} fill="#F2F8FA" stroke={INK} strokeWidth={2} opacity={0.95} />}
          </g>
        );
      })}
      <Clicky f={f} x={ck.x} y={ck.y} s={ck.s} cues={[b(18), b(24), b(19) + 14]} toward={[-1, 1, 1]}
        mood={f >= tClick ? 'wince' : settleK > 0.5 ? 'grin' : 'look'} count={String(437 + turns).padStart(4, '0')} needle={-0.25} eyeDir={midDrift > 0.05 ? 0.2 : -0.3} press={press} />
      {handIn > 0.01 && (
        <g transform={`translate(0 ${-500 * (1 - handIn)})`}>
          <Hand f={f} x={plunger[0]} y={plunger[1]} s={1.15} angle={70} grip="thumb" detent={f >= tClick && turns < 4 ? 2.2 : 0}
            sleeve={C.sleeve} cuff={C.sleeve} skin="#D9A988" arm={600} shadow />
        </g>
      )}
    </Frame>
  );
};

// ================================================================== S7 which way (the button)
// Back in the frame-one cutaway the drafting pair swims in and holds against the current; Clicky stops grinning,
// looks at the drafter on its UNDER side, and its needle grows from a stub into a long cobalt line swung to UNDER,
// pointing straight at the big uncounted fish, under WHICH WAY. The camera pushes in to rest: the last frame is
// frame one (the pair at PAIR, camera at rest), so the film loops.
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const arrive = Easing.out(Easing.cubic)(clamp01(f / 70));
  const leadX = lerp(PAIR.leadX - 640, PAIR.leadX, arrive);
  const draftX = lerp(PAIR.draftX - 560, PAIR.draftX, arrive);
  const ext = easeIO(f, b(21), 16);
  const grow = ease(f, b(21), 16);
  const look = f >= b(21) - 8;
  // the needle aims at the drafter's body from the crown hub
  const hub = [CK.x + TALLY_GAUGE.x * CK_S, CK.y + TALLY_GAUGE.y * CK_S];
  const aim = Math.atan2(draftX - hub[0], -(PAIR.draftY - hub[1])) * 180 / Math.PI / 62;
  const m = easeIO(f, 0, 135);
  const cam = {x: 0, y: 0, z: lerp(-120, 0, m)};
  return (
    <UnderFrame p={p} cam={cam} sun={0.6 + 0.15 * ext} far={<FarWater f={f} id="w7" />} near={<NearWater f={f} id="n7" />} overlay={
      <g>
        <Plate text="WHICH WAY" y={505} size={62} tone="dir" p={ease(f, b(21) + 4, 8)} />
      </g>}>
      <MidWater f={f} />
      <CountWindow f={f} lens={lensAt(CK.x, CK.y, CK_S)} flash={0} glow={0.9} />
      {/* one brighter sunlit shaft finds the drafter */}
      <path d={`M${draftX - 90},300 L${draftX + 30},300 L${draftX + 150},1000 L${draftX - 40},1000 Z`} fill="#E4F1F5" opacity={0.28 * ext} />
      <Sockeye x={leadX} y={PAIR.leadY} s={PAIR.s} f={f} swim={0.75} wake />
      <Sockeye x={draftX} y={PAIR.draftY} s={PAIR.s} f={f + 7} swim={0.3} />
      {/* the drafter, ringed in cobalt as the needle finds it */}
      {grow > 0.02 && <ellipse cx={draftX + 10} cy={PAIR.draftY + 4} rx={200 * (0.8 + 0.2 * grow)} ry={70 * (0.8 + 0.2 * grow)} fill="none" stroke={C.cobaltL}
        strokeWidth={6} strokeDasharray="22 14" strokeDashoffset={-f * 2} opacity={0.85 * grow} />}
      <Clicky f={f} x={CK.x} y={CK.y} s={CK_S} cues={[b(21)]} toward={[-1]} mood={look ? 'look' : 'grin'} count="0416"
        needle={lerp(-0.08, aim, ext)} needleLen={lerp(0.6, 2.3, grow)} eyeDir={look ? -1 : 0.3} brow={look ? 0.7 : -0.5} glow={0.6} />
    </UnderFrame>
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
