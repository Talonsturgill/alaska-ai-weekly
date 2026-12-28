import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, DayGrade, ContactShadow, RimLight, FormGradient, tones} from './lib/lighting';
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
import {Hand} from './lib/hand';
import {plateSeq} from './lib/plateseq';
import {HeldTravel} from './lib/heldidle';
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

/** THE UNDERWATER SET (S1, S5, S7), polish round 1: a real Stage3D camera over three planes.
 *  FAR (z 700): sunlit haze, the surface seen from below with its bright window, soft caustic shafts falling right
 *  (kept out of the count window's band), a dim distant school and the far bed ridge.
 *  MID (z 0): the gravel bed and ledge, motes and current streaks drifting right to left, and the action.
 *  NEAR (z -280): out-of-focus boulders, a weed stand that sways, rising bubbles.
 *  Every plane is authored in screen coordinates at camera rest (Layer compensates its depth scale), so the key
 *  plates sit where the art direction puts them and the camera adds true parallax on top.
 *  The key action fits the centre 1:1 square (y 420 to 1500); the 9:16 above and below is real water world. */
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
        <rect x={-128} y={-22} width={128} height={42} rx={5} fill={C.nickel} stroke={INK} strokeWidth={3} />
        <text x={-64} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={INK}>COUNT</text>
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

/** THE TILE DIAL (panel r1 ruling, replaces the arrows): the film's own needle on every tile, one size everywhere,
 *  in the grammar of Clicky's crown gauge: a nickel arc plate on the tile's top edge, a bone face, ink ticks, a cobalt
 *  zero tick at the top and a bone-edged cobalt needle. Needle toward screen-left = UNDER, screen-right = OVER.
 *  Angle = 62 deg x sqrt(|nMANE|) from Table 7 (Balanced Sampling ID, claims b10 note), the square root so a small lean
 *  stays visible with no numbers on screen: Chemainus 62 and Eel 55 UNDER, Nanaimo 21, Elwha 19, Klamath 13, Kenai-Left
 *  11, Nushagak 10, Mad 10, Kenai-Right 9 UNDER, Kenai-Channel 11 toward OVER, Dungeness straight up. */
const DIAL_R = 54;
const dialAng = (lean: number) => (Math.abs(lean) < 0.001 ? 0 : -Math.sign(lean) * 62 * Math.sqrt(Math.abs(lean)));
const dialHub = (t: {x: number; y: number}): [number, number] => [t.x, t.y - TILE / 2 - 4];
/** the dial face itself, drawn at a hub; ang in degrees, k 0..1 swings the needle up from zero */
const DialFace: React.FC<{x: number; y: number; ang: number; k?: number; f: number; r?: number; pulse?: number; seed?: number}> =
({x, y, ang, k = 1, f, r = DIAL_R, pulse = 0, seed = 0}) => {
  const a = ang * Math.min(1, k * 1.1) + (Math.abs(ang) > 0 ? 0.8 * Math.sin(f / 6 + seed) * clamp01(k) : 0);
  const half = (rr: number) => `M${-rr},0 A${rr},${rr} 0 0 1 ${rr},0 Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      {pulse > 0.01 && (
        <g>
          <path d={half(r + 22 + 6 * Math.sin(f / 4))} fill={C.lamp} opacity={0.35 * pulse} />
          <path d={half(r + 16)} fill="none" stroke={C.brassL} strokeWidth={6} opacity={pulse} />
        </g>
      )}
      <path d={half(r + 10)} fill={C.nickel} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={half(r)} fill={C.bone} stroke={INK} strokeWidth={2} />
      {[-62, -31, 31, 62].map((t) => <line key={t} x1={0} y1={-r + 2} x2={0} y2={-r + 11} stroke={INK} strokeWidth={3} transform={`rotate(${t})`} />)}
      <line x1={0} y1={-r - 9} x2={0} y2={-r + 14} stroke={C.cobaltD} strokeWidth={4} />
      {/* the lean itself as a lifted cobalt slice from the zero tick to the needle, so its side reads at phone size */}
      {Math.abs(a) > 0.5 && (() => {
        const rr = r - 4, ra = (a * Math.PI) / 180;
        return <path d={`M0,0 L0,${-rr} A${rr},${rr} 0 0 ${a > 0 ? 1 : 0} ${rr * Math.sin(ra)},${-rr * Math.cos(ra)} Z`} fill={C.cobaltL} opacity={0.42} />;
      })()}
      <g transform={`rotate(${a})`}>
        <path d={`M-9,3 L0,${-r + 2} L9,3 Z`} fill={C.bone} stroke={C.bone} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M-6.5,2 L0,${-r + 6} L6.5,2 Z`} fill={C.cobalt} stroke={C.cobaltD} strokeWidth={1.5} strokeLinejoin="round" />
      </g>
      <circle r={8} fill={C.nickel} stroke={INK} strokeWidth={3.5} />
    </g>
  );
};
const TileDial: React.FC<{t: Tile; k: number; f: number; pulse?: number}> = ({t, k, f, pulse = 0}) => {
  if (k <= 0.01) return null;
  const [hx, hy] = dialHub(t);
  return (
    <g opacity={Math.min(1, k * 2)} transform={`translate(${hx} ${hy}) scale(${0.7 + 0.3 * Math.min(1, k * 1.4)}) translate(${-hx} ${-hy})`}>
      <DialFace x={hx} y={hy} ang={dialAng(t.lean)} k={clamp01((k - 0.3) / 0.7)} f={f} pulse={pulse} seed={t.x} />
    </g>
  );
};
/** the one key on the chart: the same dial, UNDER at its left end and OVER at its right */
const DIAL_KEY = {x: 800, y: 512};
const DialKey: React.FC<{k: number; f: number}> = ({k, f}) => {
  if (k <= 0.01) return null;
  const {x, y} = DIAL_KEY;
  const w = 400, h = 104;
  return (
    <g opacity={Math.min(1, k * 1.6)} transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * k}) translate(${-x} ${-y})`}>
      <rect x={x - w / 2 + 6} y={y - h + 30} width={w} height={h} rx={8} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h + 22} width={w} height={h} rx={8} fill={INK} fillOpacity={0.92} stroke={C.bone} strokeWidth={1.5} />
      <DialFace x={x} y={y + 6} ang={0} f={f} />
      <text x={x - DIAL_R - 20} y={y - 4} textAnchor="end" fontFamily={MONO} fontWeight={900} fontSize={34} letterSpacing={1.5} fill={C.cobaltL}>UNDER</text>
      <text x={x + DIAL_R + 20} y={y - 4} textAnchor="start" fontFamily={MONO} fontWeight={900} fontSize={34} letterSpacing={1.5} fill={C.bone}>OVER</text>
    </g>
  );
};
/** where the two state labels sit: BRITISH COLUMBIA on the mainland beside its coast (54.3 N 121.6 W at its centre),
 *  CALIFORNIA set off the northern California coast beside the Eel pin, end on the pin's longitude */
const STATE_LABEL: Record<string, {x: number; y: number; lines: string[]; anchor: 'middle' | 'end'}> = {
  chemainus: {x: 945, y: 664, lines: ['BRITISH', 'COLUMBIA'], anchor: 'middle'},
  eel: {x: COAST_SITES.eel[0] - 12, y: COAST_SITES.eel[1] + 30, lines: ['CALIFORNIA'], anchor: 'end'},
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

const CoastChart: React.FC<{f: number; deal: (i: number) => number; lit?: number; markers?: number; labels?: number; pins?: (i: number) => number; stack?: [number, number]; pulse?: number}> =
({f, deal, lit = 0, markers = 0, labels = 0, pins, stack, pulse = 0}) => {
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
      {/* KENAI sits on the peninsula, south-east of the pins at Soldotna, so it never reads as the head of Cook Inlet */}
      <ChartLabel x={KP[0] + 16} y={KP[1] + 52} text="KENAI" k={kenaiK} anchor="start" />
      <ChartLabel x={30} y={COAST_SITES.nushagak[1] - 56} text="NUSHAGAK" k={nushK} anchor="start" />
      {TILES.map((t) => <TileDial key={`m${t.id}`} t={t} k={markers} f={f} pulse={t.label ? pulse : 0} />)}
      <DialKey k={markers} f={f} />
      {TILES.filter((t) => t.label).map((t) => {
        const L = STATE_LABEL[t.id];
        return L.lines.map((ln, j) => <ChartLabel key={`l${t.id}${j}`} x={L.x} y={L.y + j * 40} text={ln} k={labels} anchor={L.anchor} size={34} />);
      })}
    </g>
  );
};

/** THE OPENING WHOOSH (S1 frame 0 and the S7 opening, so the loop frame stays the same): a big out-of-focus
 *  sockeye in the NEAR plane streams through above the hook, with the run, left to right. At frame 0 it is just off
 *  screen left, so S7's last frame (whoosh long gone) still matches S1's first. */
const Whoosh: React.FC<{f: number; id: string}> = ({f, id}) => {
  const x = -720 + 75 * f;
  if (f < 0 || x > 1750) return null;
  return (
    <g opacity={0.9}>
      <defs><filter id={`${id}wh`} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation={6} /></filter></defs>
      <g filter={`url(#${id}wh)`}><Sockeye x={x} y={250} s={3.4} f={f} swim={1.6} /></g>
    </g>
  );
};
/** Clicky with a travelling light pass masked to its own brass (held_plan's rig on the held hero) */
const HeldClicky: React.FC<React.ComponentProps<typeof Clicky>> = (props) => (
  <HeldTravel f={props.f} x={props.x - 75 * (props.s ?? CLICKY_S)} y={props.y - 160 * (props.s ?? CLICKY_S)} w={150 * (props.s ?? CLICKY_S)} h={215 * (props.s ?? CLICKY_S)} mode="sweep" seed={props.x}>
    <Clicky {...props} />
  </HeldTravel>
);

// ================================================================== S1 the one that slipped by
// Clicky grins smugly on its ledge, its lens throwing a count window across the lane. Each sockeye swimming into the
// window lights it with a +1; the drafter tucked in the leader's slipstream coasts through at 1.2 s with no light and
// no +1. Clicky's eyes flicker after it, late, then it beams at a tidy total, needle one notch toward UNDER.
// Frame one is the S7 last frame (the loop): the pair at PAIR, camera at rest.
const S1_V = 18;
/** T0: on the ding the needle drops one clear notch toward UNDER and holds it through the flip into S2 and S4 */
const NOTCH = -0.36;
/** ONE story count across the film: S1's four clicks run 0420 to 0424, S2 and S4 hold 0424, S5 starts on it (its first
 *  fish was clicked on the cut) and runs to 0437, S6's hand adds three to 0440, S7 holds 0440. The loop seam is a small
 *  jump back to 0420, never a faked count. */
const COUNT_S1 = 420;
const COUNT_HOLD = '0424';
/** S1's camera at its last frame, so the S2 card face starts as exactly that frame */
const S1_END_CAM = {x: 36, y: 24, z: 120};
const S1_END_K = PERSPECTIVE / (PERSPECTIVE - S1_END_CAM.z);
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
  const cam = {x: S1_END_CAM.x * m, y: S1_END_CAM.y * m, z: S1_END_CAM.z * m};
  return (
    <UnderFrame p={p} cam={cam} far={<FarWater f={f} id="w1" />} near={<g><NearWater f={f} id="n1" /><Whoosh f={f} id="n1" /></g>} overlay={
      <g>
        <text x={540} y={500} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={11} paintOrder="stroke">ONE FISH SLIPS</text>
        <text x={540} y={574} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={C.bone} stroke={INK} strokeWidth={11} paintOrder="stroke">PAST THE CLICK</text>
      </g>}>
      <MidWater f={f} />
      <CountWindow f={f} lens={lensAt(CK.x, CK.y, CK_S)} flash={flash} glow={0.9 + 0.1 * flash} />
      {S1_FISH.map((x, i) => <Sockeye key={i} x={swimX(f, x.t, S1_V)} y={x.y} s={x.s ?? PAIR.s} f={f + i * 7} swim={x.swim ?? 1} wake={x.click}
        tag={tagAt(f, x.click ? Math.round(x.t - (NOSE - 40) / S1_V) : null)} />)}
      <PlusOnes f={f} clicks={clicks} />
      <HeldClicky f={f} x={CK.x} y={CK.y} s={CK_S} cues={[48, b(3)]} toward={[1, 1]} mood={beam ? 'beam' : late ? 'flicker' : 'grin'}
        count={String(COUNT_S1 + n).padStart(4, '0')} needle={beam ? NOTCH - 0.07 * settle(f, b(3), 1, 4) : -0.08 + 0.03 * Math.sin(f / 9)} eyeDir={late ? 1 : 0.45}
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
    y: lerp(0, 655 - 960 - (600 - 960) / sc, push) + 20 * (1 - easeIO(f, 0, 60)),
    z: 220 * push - 60 * easeIO(f, 0, 40),
    rotX: -5 * easeIO(f, 2, 22) * (1 - easeIO(f, 50, 50)),
  };
  // Clicky hops off the flipping cutaway onto the chart: anticipation squash, an arc, a landing squash
  const hop = easeIO(f, 8, 16);
  const ck0 = {x: 540 + (CK.x - S1_END_CAM.x - 540) * S1_END_K, y: 960 + (CK.y - S1_END_CAM.y - 960) * S1_END_K, s: CK_S * S1_END_K};
  const ck = {x: lerp(ck0.x, S2_CK.x, hop), y: lerp(ck0.y, S2_CK.y, hop) - 150 * Math.sin(Math.PI * hop), s: lerp(ck0.s, S2_CK.s, hop)};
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
                    {/* the same river window every dealt tile carries, so the stack reads as the deck they come off */}
                    <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={4} fill={INK} />
                    <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.5} rx={4} fill={C.silt} />
                    <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE * 0.16} rx={4} fill={C.haze} />
                    <path d={`M${-TILE / 2 + 8},-4 q${TILE / 4},-6 ${TILE / 2 - 8},0 q${TILE / 4},6 ${TILE / 2 - 8},0`} stroke={C.caustic} strokeWidth={3} fill="none" opacity={0.6} />
                    <path d={`M${-TILE / 2},${TILE / 2 - 14} q${TILE / 3},-10 ${TILE},-4 L${TILE / 2},${TILE / 2} L${-TILE / 2},${TILE / 2} Z`} fill={C.gravel} />
                  </g>
                );
              })}
            </svg>
          </Plane>
          {/* the cutaway as a real card: it lifts, flips face down over its long edge and lands in the corner */}
          <Plane z={-6}>
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d',
              transform: `translate(${cardX}px, ${cardY}px) translateZ(${40 * lift}px) scale(${cardS}) rotateY(${-180 * flip}deg)`, transformOrigin: '50% 50%'}}>
              {face(<g><g transform={`translate(540 960) scale(${S1_END_K}) translate(${-540 - S1_END_CAM.x} ${-960 - S1_END_CAM.y})`}>
                <FarWater f={f} id="w2" /><MidWater f={f} /><CountWindow f={f} lens={lensAt(CK.x, CK.y, CK_S)} glow={0.9 * (1 - flip)} /></g>
                <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill="none" stroke={C.bone} strokeWidth={lerp(0, 60, flip)} /></g>, false)}
              {face(<g>
                <rect data-band="ok" x={0} y={0} width={1080} height={1920} rx={40} fill={C.boneD} stroke={INK} strokeWidth={40} />
                <rect data-band="ok" x={90} y={90} width={900} height={1740} rx={20} fill="none" stroke={C.brass} strokeWidth={24} />
                {Array.from({length: 9}).map((_, i) => <path key={i} d={`M${120 + i * 100},140 L${120 + i * 100 - 300},1780`} stroke={C.grid} strokeWidth={16} opacity={0.7} />)}
              </g>, true)}
            </div>
          </Plane>
          <Plane z={-70}>
            <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <ContactShadow cx={S2_CK.x} cy={S2_CK.y + 100 * S2_CK.s * 0.62} rx={110 * hop} ry={14} opacity={0.35 * hop} blur={5} />
              <g transform={`translate(${ck.x} ${ck.y}) scale(${1 / squash} ${squash}) translate(${-ck.x} ${-ck.y})`}>
                <HeldClicky f={f} x={ck.x} y={ck.y} s={ck.s} cues={[b(5) + 6, b(6)]} toward={[1, -1]} mood={lit > 0.5 ? 'beam' : 'look'}
                  count={COUNT_HOLD} needle={NOTCH + 0.02 * Math.sin(f / 8)} eyeDir={lit > 0.3 ? -0.8 : 0.5} brow={lit > 0.5 ? 0.3 : -0.3} />
              </g>
            </svg>
          </Plane>
        </Stage3D>
      </div>
      <SVG><DayGrade f={f} {...d} amount={d.amount * 0.35} /></SVG>
      <GradeLayer f={f} bloom={g.bloom * 0.6} vignette={g.vignette} grain={g.grain} warmth={g.warmth * 0.6} />
      <SVG>
        <Plate text="4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK" displayLines={['4 OF 11 SITES', 'IN ALASKA', 'KENAI · NUSHAGAK']} x={290} y={872} size={40} p={ease(f, b(6), 8)} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S3 what the count is for (the stake, played straight)
// A daylight overcast Kenai bank in real depth: sky, snow peaks, a spruce bank, moving milky silt blue water, a bone work
// boat with a nickel waterline stripe at its line, a faceless sonar station on a bank mount (submerged head on a pipe rail,
// cable up the bank to a weatherproof box with a solar panel), the ADF&G plate, then the float line pays out and stops
// hard at a bone marker buoy on "limits". One push in. No Clicky, no tile, no test plate in this world.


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

/** the range's ridge points, and each peak with its two valleys, for the lit and shaded faces */
const S3_RIDGE: [number, number][] = [[-700, 640], [-420, 420], [-260, 520], [-60, 300], [120, 470], [260, 380], [420, 250], [600, 430], [760, 320], [940, 470], [1120, 340], [1320, 480], [1700, 400]];
const S3_PEAKS = S3_RIDGE.slice(1, -1).flatMap((q, i) => {
  const l = S3_RIDGE[i], r = S3_RIDGE[i + 2];
  return q[1] < l[1] && q[1] < r[1] ? [[l[0], l[1], q[0], q[1], r[0], r[1]]] : [];
});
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
            {/* the overcast key from the upper left: each peak's left face catches it, its right face falls off */}
            <g transform="translate(0 70)">
              {S3_PEAKS.map(([lx, ly, px, py, rx, ry], i) => {
                const mx = px + 24, my = (py + 700) / 2 + 70;
                return (
                  <g key={i}>
                    <path d={`M${px},${py} L${lx},${ly} L${mx},${my} Z`} fill="#D6DEE1" opacity={0.6} />
                    <path d={`M${px},${py} L${rx},${ry} L${mx},${my} Z`} fill="#7F8F96" opacity={0.32} />
                    <path d={`M${lx},${ly} L${px},${py}`} stroke="#F2F5F5" strokeWidth={3} opacity={0.8} />
                  </g>
                );
              })}
            </g>
            <path transform="translate(0 70)" d="M-700,600 Q-300,560 0,610 Q400,660 800,600 Q1200,560 1700,620 L1700,700 L-700,700 Z" fill="#9BA8AD" opacity={0.8} />
          </g>)},
        {z: 700, node: (
          <g>
            <rect x={-900} y={730} width={2900} height={60} fill={C.kelpD} />
            {Array.from({length: 46}).map((_, i) => {
              const x = -640 + i * 52 + ((i * 29) % 17), h = 130 + ((i * 37) % 90), sway = 1.5 * Math.sin(f / 24 + i);
              return (
                <g key={i}>
                  <path d={`M${x},760 l-26,0 l${26 + sway},${-h * 0.45} l-18,0 l${18 + sway},${-h * 0.35} l-11,0 l${11 + sway},${-h * 0.2} l${11 - sway},${h * 0.2} l-11,0 l${18 - sway},${h * 0.35} l-18,0 l${26 - sway},${h * 0.45} Z`}
                    fill={i % 3 ? C.kelp : C.kelpD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
                  {/* the lit left half of each spruce, under the same key as the peaks */}
                  <path d={`M${x},760 L${x - 24},758 L${x + sway},${760 - h * 0.45} L${x - 16 + sway},${760 - h * 0.45} L${x + 2 * sway},${760 - h * 0.8} L${x - 9 + 2 * sway},${760 - h * 0.8} L${x + 3 * sway},${760 - h} Z`}
                    fill="#94A26A" opacity={0.5} />
                </g>
              );
            })}
          </g>)},
        {z: 320, node: (
          <g>
            <defs>
              <linearGradient id="s3water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.haze} /><stop offset="0.35" stopColor="#5D7B8A" /><stop offset="1" stopColor={C.silt} />
              </linearGradient>
            </defs>
            <rect data-band="ok" x={-900} y={756} width={2900} height={1100} fill="url(#s3water)" />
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
            <HeldTravel f={f} x={boat.x - 260 * boat.s} y={boat.y - 200 * boat.s} w={520 * boat.s} h={280 * boat.s} mode="shadow" seed={3}>
              <KenaiBoat x={boat.x} y={boat.y} s={boat.s} f={f} tug={hit} />
            </HeldTravel>
          </g>)},
        {z: 0, node: (
          <g transform="translate(0 70)">
            {/* the near bank: gravel down to well below the frame bottom, so nothing pale shows at any push */}
            <path d="M-900,1130 Q-200,1096 200,1128 Q620,1160 900,1120 Q1300,1090 2000,1124 L2000,2900 L-900,2900 Z" fill="#7C8176" stroke={INK} strokeWidth={4} />
            <path d="M-900,1180 Q300,1160 1000,1186 Q1500,1196 2000,1176 L2000,2900 L-900,2900 Z" fill="#6C7166" />
            {Array.from({length: 40}).map((_, i) => (
              <ellipse key={i} cx={-120 + i * 36 + ((i * 53) % 25)} cy={1150 + ((i * 41) % 200)} rx={10 + (i % 4) * 6} ry={5 + (i % 3) * 3} fill={i % 2 ? C.gravel : '#6A7069'} stroke={INK} strokeWidth={2} />
            ))}
            {/* the bank as real picture: a wet dark band at the water, lit cobbles with contact shadows, a weathered
                driftwood log and sedge tufts that move in the wind, so the lower frame is the Kenai bank, not leftover set */}
            <path d="M-900,1130 Q-200,1096 200,1128 Q620,1160 900,1120 Q1300,1090 2000,1124 L2000,1170 Q1300,1140 900,1168 Q620,1206 200,1176 Q-200,1146 -900,1180 Z" fill="#363C37" opacity={0.75} />
            {Array.from({length: 30}).map((_, i) => {
              const cx = -60 + i * 44 + ((i * 71) % 30), cy = 1190 + ((i * 59) % 260), rx = 18 + ((i * 13) % 26), ry = rx * 0.55;
              return (
                <g key={`cb${i}`}>
                  <ellipse cx={cx + 4} cy={cy + ry * 0.7} rx={rx * 1.05} ry={ry * 0.45} fill="#1E2420" opacity={0.45} />
                  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={['#8E9389', '#7A7F75', '#9CA095', '#858A7F'][i % 4]} stroke={INK} strokeWidth={2.5} />
                  <ellipse cx={cx - rx * 0.3} cy={cy - ry * 0.35} rx={rx * 0.45} ry={ry * 0.3} fill="#A9AFA6" opacity={0.6} />
                </g>
              );
            })}
            <g transform="translate(660 1214) rotate(-6)">
              <ellipse cx={10} cy={26} rx={250} ry={12} fill="#1E2420" opacity={0.5} />
              <path d="M-240,-14 Q0,-26 240,-12 L246,14 Q0,24 -236,16 Z" fill="#A79E8A" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M-220,-8 Q0,-18 230,-6" stroke="#D6CFBE" strokeWidth={4} fill="none" opacity={0.8} />
              {[-160, -60, 50, 150].map((gx) => <path key={gx} d={`M${gx},-4 q30,4 60,0`} stroke="#6E6656" strokeWidth={2.5} fill="none" />)}
              <ellipse cx={244} cy={1} rx={8} ry={13} fill="#8C8370" stroke={INK} strokeWidth={3} />
            </g>
            {Array.from({length: 14}).map((_, i) => {
              const gx = -40 + i * 82 + ((i * 37) % 30), gy = 1250 + ((i * 53) % 190), sw = 6 * Math.sin(f / 16 + i * 1.3);
              return (
                <g key={`sd${i}`}>
                  {[-14, -5, 4, 13].map((dx, j) => (
                    <path key={j} d={`M${gx + dx},${gy} q${dx * 0.6 + sw / 2},${-30 - j * 6} ${dx * 1.4 + sw},${-62 - ((i + j) % 3) * 12}`} stroke={[C.kelp, '#8C8A55', C.kelpD, '#9C9463'][(i + j) % 4]} strokeWidth={5} fill="none" strokeLinecap="round" />
                  ))}
                </g>
              );
            })}
            {/* the waterline lapping the near bank */}
            <path d={`M-900,${1128 + 3 * Math.sin(f / 8)} Q-200,${1092 + 3 * Math.sin(f / 8 + 1)} 200,${1124} Q620,${1156 + 3 * Math.sin(f / 7)} 900,1118 Q1300,1088 2000,1122`} stroke="#DCE6E9" strokeWidth={4} fill="none" opacity={0.75} />
            <g transform="translate(100 1110) scale(1.25) translate(-70 -1180)"><SonarStation f={f} /></g>
          </g>)},
        {z: -260, node: (
          <g>
            {/* foreground: a dark boulder and sedge, out of focus, framing the bottom of the 9:16 */}
            <g transform="translate(0 110)">
            <path d="M-120,1980 Q-60,1560 220,1520 Q420,1510 470,1700 L520,2200 L-120,2200 Z" fill="#3E443F" stroke={INK} strokeWidth={6} />
            <path d="M40,1580 Q200,1540 330,1600" stroke="#6A7069" strokeWidth={10} fill="none" opacity={0.6} strokeLinecap="round" />
            <path d="M760,2100 Q820,1640 1020,1600 Q1200,1590 1240,1800 L1240,2200 Z" fill="#363C37" stroke={INK} strokeWidth={6} />
            {Array.from({length: 16}).map((_, i) => {
              const bx = (i < 8 ? -40 + i * 34 : 860 + (i - 8) * 34), h = 260 + ((i * 47) % 160), sw = 10 * Math.sin(f / 20 + i);
              return <path key={i} d={`M${bx},1720 q${8 + sw / 2},${-h / 2} ${18 + sw},${-h}`} stroke={i % 2 ? C.kelp : C.kelpD} strokeWidth={9} fill="none" strokeLinecap="round" />;
            })}
            </g>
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
const GradeTag: React.FC<{x: number; y: number; text: string; rot?: number; s?: number; stacked?: boolean}> = ({x, y, text, rot = 0, s = 1, stacked = false}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} data-overlap={stacked ? 'ok' : undefined} data-hidden={stacked ? 'ok' : undefined}>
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
  // the case drops in from above the frame under gravity, lands on frame 9 with a squash, and the bench jumps
  const T_LAND = 9;
  const fall = clamp01(f / T_LAND);
  const caseDy = -(TAPE.y + 240) * (1 - fall * fall);
  const landed = f >= T_LAND;
  const squashK = landed ? Math.exp(-(f - T_LAND) / 3.2) * Math.cos((f - T_LAND) / 1.6) : 0;
  const jump = (k: number) => (landed && f < T_LAND + 14 ? -k * Math.exp(-(f - T_LAND) / 3) * Math.abs(Math.sin((f - T_LAND) / 2.2)) : 0);
  // the payout starts 0.3 s sooner than its beat
  const out = easeIO(f, b(10) - 9, 16);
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
  // the bench plates share one band, so each retires before the next lands. NEW METRICS clears as the token starts to
  // turn, so the flip alone says HOW FAR OFF to WHICH WAY (panel r1: no second plate saying the same thing)
  const S4_PL = [b(11) + 12, tTwo];
  const flipT = clamp01((f - b(13)) / 10);
  const token = flipT < 0.5 ? 'HOW FAR OFF' : 'WHICH WAY';
  const twitch = f >= b(13) ? -0.58 + settle(f, b(13), 0.14, 4) : f >= b(12) ? -0.46 - 0.05 * settle(f, b(12), 1, 4) : NOTCH;
  const tabsK = out * (1 - clamp01(open * 3));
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
        <Plate text="NMAE · OVER AND UNDER COUNTED THE SAME" displayLines={['NMAE', 'OVER AND UNDER COUNTED THE SAME']} y={500} size={40} p={plateSeq(f, S4_PL, 0, {inDur: 8, end: b(13) - 2})} />
        <Plate text="NEW METRICS · NMNE · NMANE" displayLines={['NEW METRICS', 'NMNE · NMANE']} y={500} size={46} p={plateSeq(f, S4_PL, 1, {inDur: 8, end: b(13) - 2})} />
      </g>}
      layers={[
        {z: 60, node: (
          <g>
            <defs>
              <radialGradient id="s4pool" cx="0.66" cy="0.42" r="0.62">
                <stop offset="0" stopColor="#FFF1D6" /><stop offset="0.45" stopColor={C.bone} /><stop offset="1" stopColor="#BFB29A" />
              </radialGradient>
            </defs>
            <rect data-band="ok" x={-700} y={-700} width={2480} height={3320} fill="url(#s4pool)" />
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
            <g transform={`translate(150 ${300 + jump(16)}) rotate(${-8 + 3 * jump(1) / 16})`}>
              <ContactShadow cx={10} cy={130} rx={170} ry={14} opacity={0.35} blur={8} />
              <rect x={-160} y={-110} width={320} height={230} rx={8} fill="#6F7F5A" stroke={INK} strokeWidth={5} />
              <rect x={-150} y={-100} width={300} height={210} rx={6} fill={C.kelp} stroke={INK} strokeWidth={2} />
              <rect x={-60} y={-40} width={140} height={60} rx={4} fill={C.bone} stroke={INK} strokeWidth={3} />
              <line x1={-40} y1={-20} x2={60} y2={-20} stroke={INK} strokeWidth={3} opacity={0.5} />
              <line x1={-40} y1={0} x2={40} y2={0} stroke={INK} strokeWidth={3} opacity={0.5} />
              <rect x={-160} y={-110} width={22} height={230} fill="#55613F" stroke={INK} strokeWidth={3} />
            </g>
            <g transform={`translate(560 ${250 + jump(34)}) rotate(${14 - 0.4 * jump(20)})`}>
              <rect x={-160} y={-11} width={300} height={22} rx={4} fill={C.brassL} stroke={INK} strokeWidth={4} />
              <path d="M140,-11 L182,0 L140,11 Z" fill={C.boneD} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M170,-3 L182,0 L170,3 Z" fill={INK} />
              <rect x={-176} y={-11} width={20} height={22} rx={3} fill={C.nickel} stroke={INK} strokeWidth={3} />
            </g>
            <g transform={`translate(940 ${1510 + jump(22)})`}>
              <ContactShadow cx={0} cy={64} rx={80} ry={10} opacity={0.35} />
              <circle r={58} fill="#C9D6DA" stroke={C.brassD} strokeWidth={12} opacity={0.9} />
              <circle r={58} fill="none" stroke={INK} strokeWidth={4} />
              <path d="M-30,-30 a42,42 0 0 1 30,-14" stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} />
              <rect x={40} y={36} width={26} height={80} rx={8} fill={C.brassD} stroke={INK} strokeWidth={4} transform="rotate(-40)" />
            </g>
            {[[180, 1520], [240, 1560], [300, 1500]].map(([sx, sy], i) => (
              <g key={i} transform={`translate(${sx} ${sy + jump(26 + i * 8)}) rotate(${i * 50 + 3 * jump(4 + i)})`}>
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
            <ContactShadow cx={TAPE.x} cy={TAPE.y + 96} rx={120 * (0.45 + 0.55 * fall)} ry={14 * (0.5 + 0.5 * fall)} opacity={0.5 * (0.25 + 0.75 * fall * fall)} blur={6} />
            <g transform={`translate(${TAPE.x} ${TAPE.y + caseDy + 92}) scale(${1 + 0.16 * squashK} ${1 - 0.2 * squashK}) translate(0 -92)`}>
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
            {tag1 > 0.01 && tagsOff < 0.99 && <GradeTag x={overAt[0] - 14} y={652 - 160 * (1 - tag1) - 300 * tagsOff} s={1.35} text="NMAE" rot={-4} stacked />}
            {tag2 > 0.01 && tagsOff < 0.99 && <GradeTag x={overAt[0] - 11} y={642 - 160 * (1 - tag2) - 300 * tagsOff} s={1.35} text="NMAE" rot={-3 + 2 * settle(f, b(11) + 34, 1, 4)} stacked />}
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
            <HeldClicky f={f} x={215} y={1160} s={1.7} cues={[b(9) + 4, b(10), b(11) + 12, b(12), b(13)]} toward={[1, 1, 1, 1, 1]}
              mood={f >= b(12) ? 'sweat' : f >= b(11) + 12 ? 'beam' : 'grin'} count={COUNT_HOLD} needle={twitch} eyeDir={f >= b(11) && f < b(12) ? 0.9 : 0.6} />
          </g>)},
        {z: -180, node: (
          <g>
            {/* the work lamp: brass arm from the top right, shade low over the bench */}
            <path d="M1180,-200 L980,120 L860,250" stroke={INK} strokeWidth={22} fill="none" strokeLinejoin="round" />
            <path d="M1180,-200 L980,120 L860,250" stroke={C.brass} strokeWidth={12} fill="none" strokeLinejoin="round" />
            <circle cx={980} cy={120} r={16} fill={C.brassD} stroke={INK} strokeWidth={4} />
            <g transform={`translate(850 ${262 + 0.4 * jump(14)}) rotate(${28 + 0.5 * jump(12)})`}>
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
/** the S5 scale is S4's two-pan bench scale (lib ScalePans), scaled down onto the ledge: same post, beam and hanging
 *  dishes, the same bone UNDER and OVER tags. tilt 0 is level, 1 puts the UNDER pan on its stop on the ledge. */
const SCALE = {x: 790, y: 1300, s: 0.7, deg: 20};
/** Clicky's mark in S5 sits left of the S1 mark so the big scale can take the right half of the ledge */
const CK5 = {x: 330, y: 1130};

const scaleEnds = (tilt: number) => {
  const r = (tilt * SCALE.deg * Math.PI) / 180, k = SCALE.s;
  return {L: {x: SCALE.x - 270 * Math.cos(r) * k, y: SCALE.y + (-330 + 270 * Math.sin(r)) * k}, R: {x: SCALE.x + 270 * Math.cos(r) * k, y: SCALE.y + (-330 - 270 * Math.sin(r)) * k}};
};
const LedgeScale: React.FC<{f: number; tilt: number; weights: {t: number; big?: boolean}[]; slamAt: number}> = ({f, tilt, weights, slamAt}) => {
  const S = SCALE, k = S.s;
  const {L, R} = scaleEnds(tilt);
  const stopX = scaleEnds(1).L.x, stopTop = scaleEnds(1).L.y + 190 * k;
  const puff = f >= slamAt ? clamp01((f - slamAt) / 24) : 0;
  // the brass weights stack in the UNDER dish, each dropped in from above with a small bounce (pan-local units)
  // a low pile in the dish, three to a row, the run's big weight on top, never a column
  const small = weights.filter((w) => !w.big).length;
  const stack = weights.filter((w) => f >= w.t).map((w, i) => {
    const h = (w.big ? 46 : 22) / k, wd = (w.big ? 100 : 44) / k;
    const row = w.big ? Math.ceil(small / 3) : Math.floor(i / 3), col = w.big ? 1 : i % 3;
    const ox = (col - 1) * 50 / k, top = -(row + 1) * 22 / k - (w.big ? (46 - 22) / k : 0);
    const d = f - w.t;
    const drop = d < 8 ? (1 - Easing.in(Easing.quad)(d / 8)) * 300 : 0;
    const bounce = d >= 8 && d < 18 ? -10 * Math.exp(-(d - 8) / 3) * Math.abs(Math.sin((d - 8) / 1.4)) : 0;
    return (
      <g key={i} transform={`translate(${ox} ${top - drop + bounce + 30})`}>
        <rect x={-wd / 2} y={0} width={wd} height={h} rx={8} fill={w.big ? C.brassD : C.brass} stroke={INK} strokeWidth={6} />
        <rect x={-wd / 2 + 10} y={6} width={wd * 0.3} height={h - 12} rx={4} fill={C.brassL} opacity={0.55} />
        <rect x={-13} y={-16} width={26} height={19} rx={5} fill={C.brassD} stroke={INK} strokeWidth={5} />
      </g>
    );
  });
  return (
    <g>
      <ContactShadow cx={S.x} cy={S.y + 14} rx={150} ry={12} opacity={0.6} blur={6} />
      {/* the stop the UNDER pan bottoms out on */}
      <ContactShadow cx={stopX} cy={S.y + 8} rx={60} ry={8} opacity={0.5} blur={4} />
      <rect x={stopX - 42} y={stopTop} width={84} height={S.y + 6 - stopTop} rx={6} fill={C.nickel} stroke={INK} strokeWidth={4} />
      <rect x={stopX - 36} y={stopTop + 4} width={72} height={6} rx={3} fill="#E4E9EB" opacity={0.7} />
      {puff > 0 && puff < 1 && [0, 1, 2, 3, 4].map((i) => (
        <circle key={`pf${i}`} cx={stopX + (i - 2) * 40 * (0.5 + puff)} cy={stopTop + 10 - 30 * puff * (i % 2)} r={18 + 40 * puff} fill="#B8C7CC" opacity={0.4 * (1 - puff)} />
      ))}
      <ScalePans x={S.x} y={S.y} s={k} tilt={tilt * S.deg / 16} f={f} left={<g>{stack}</g>} />
      {[[L, 'UNDER'], [R, 'OVER']].map(([q, lab], i) => {
        const pt = q as {x: number; y: number};
        return (
          <g key={i} transform={`translate(${pt.x} ${pt.y + 172 * k * 1.25})`}>
            <rect x={-74} y={-21} width={148} height={42} rx={6} fill={C.bone} stroke={INK} strokeWidth={4} />
            <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={INK}>{lab as string}</text>
          </g>
        );
      })}
    </g>
  );
};
/** a run-direction fish the count missed: a dashed ghost outline and an empty tag ride it through the window */
const GhostMiss: React.FC<{x: number; y: number; s: number; f: number; k: number}> = ({x, y, s, f, k}) => {
  if (k <= 0.01) return null;
  return (
    <g opacity={k}>
      <ellipse cx={x} cy={y + 4 * s} rx={124 * s} ry={42 * s} fill="none" stroke={C.bone} strokeWidth={4} strokeDasharray="14 10" strokeDashoffset={-f * 2} />
      <g transform={`translate(${x + 10 * s} ${y - 62 * s})`}>
        <circle r={22} fill={INK} fillOpacity={0.35} stroke={C.bone} strokeWidth={4} strokeDasharray="7 6" />
      </g>
    </g>
  );
};

const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tSlam = b(15);
  const tPull = Math.max(b(16) - 18, tSlam + 60);
  const S5_PL = [4, tSlam + 2];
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
  // each miss tips the UNDER pan a little; on "undercount" the run's weight drops it onto its stop, it bounces off twice
  // and settles there while the OVER pan rides up
  const tilt = f < tSlam ? Math.min(0.6, 0.11 * wn) + 0.02 * Math.sin(f / 6)
    : 1 - 0.16 * Math.exp(-(f - tSlam) / 4.5) * Math.abs(Math.sin((f - tSlam) / 2.1));
  const needle = f < tSlam ? Math.max(-0.9, -0.58 - 0.08 * wn) + 0.03 * Math.sin(f / 5) : -1;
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
          <SVG><CoastChart f={f} deal={() => 1} markers={ease(f, tPull + 40, 20)} labels={ease(f, tPull + 50, 10)}
            pulse={ease(f, tPull + 56, 8) * (0.55 + 0.45 * Math.sin((f - tPull) / 4.5))} /></SVG>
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
            const yy = 640 + (y - 640) * 0.8;
            const ghost = ck ? 0 : clamp01((f - (t - 10)) / 4) * clamp01((t + 20 - f) / 6);
            return x > -300 && x < 1400 ? (
              <g key={i}>
                <Sockeye x={x} y={yy} s={s} f={f + i * 5} wake={i % 2 === 0} tag={tagAt(f, ck ? clickAt(t) : null, 22)} />
                <GhostMiss x={x} y={yy + 5 * s * Math.sin((f + i * 5) / 3.2)} s={s} f={f} k={ghost} />
              </g>
            ) : null;
          })}
          {S5_DRIFT.map(([t, y], i) => <Sockeye key={`d${i}`} x={swimX(f, t, -6)} y={640 + (y - 640) * 0.8} s={0.95} f={f + i * 9} facing={-1} swim={0.3} />)}
          <PlusOnes f={f} clicks={clicks} />
          {/* the folded nMAE tape lies still on the ledge */}
          <g transform="translate(165 1262)">
            <ContactShadow cx={0} cy={36} rx={96} ry={9} opacity={0.6} blur={6} />
            <rect x={-74} y={-40} width={148} height={76} rx={18} fill={C.nickel} stroke={INK} strokeWidth={5} />
            <rect x={-66} y={-34} width={40} height={64} rx={10} fill="#C9D2D6" opacity={0.6} />
            <rect x={-18} y={-80} width={36} height={44} fill="#C9CDBF" stroke={INK} strokeWidth={4} />
            <path d="M-18,-58 L18,-58" stroke={INK} strokeWidth={3} />
            <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={INK}>NMAE</text>
          </g>
          <LedgeScale f={f} tilt={tilt} weights={weights} slamAt={tSlam} />
          <Clicky f={f} x={CK5.x} y={CK5.y} s={CK_S} cues={[tSlam]} toward={[1]} mood={f >= tSlam ? 'sweat' : wn >= 2 ? 'flicker' : 'grin'} count={String(437 - clicks.length + n).padStart(4, '0')}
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
        <Plate text="HIDDEN BIAS · UPSTREAM VS DOWNSTREAM" displayLines={['HIDDEN BIAS', 'UPSTREAM VS DOWNSTREAM']} y={500} size={44} p={plateSeq(f, S5_PL, 0, {inDur: 8, gap: 7, end: tPull + 12})} />
        <Plate text="UNDERCOUNTS THE MAIN RUN" y={500} size={46} p={plateSeq(f, S5_PL, 1, {inDur: 8, gap: 7, end: tPull + 12})} />
        <Plate text="WORST · BRITISH COLUMBIA · CALIFORNIA" displayLines={['WORST', 'BRITISH COLUMBIA', 'CALIFORNIA']} x={290} y={1150} size={40} p={ease(f, tPull + 30, 8)} />
      </SVG>
    </AbsoluteFill>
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
  // out in one move (monotonic through the beat's strip), a short hold, then back near centre with a soft tap
  const driftU = clamp01((f - tNew) / 60);
  const midDrift = 0.48 * easeIO(f, tNew, 36) * (1 - easeIO(f, tNew + 42, 22)) + (f >= tNew + 64 ? 0.05 * settle(f, tNew + 64, 1, 4) : 0);
  // the hand: in along the plunger axis, contact, then three thumb clicks on detents
  // panel r1: the plate clears on "but" (37.40 s), HUMAN IN THE LOOP lands on "human" (39.74 s). The hand reaches in on
  // "methods", draws back a touch (the anticipation), presses three clicks through "human correction", and withdraws out
  // of the lamp light in the 40.6 s gap before the cut
  const tBut = Math.round((37.40 - 33.64) * 30), tHuman = Math.round((39.74 - 33.64) * 30);
  const tIn = Math.round((38.10 - 33.64) * 30);
  const tContact = Math.round((39.08 - 33.64) * 30);
  const tOut = Math.round((40.62 - 33.64) * 30);
  const P = 30 / S6_RATE;
  const clicking = f >= tContact && f < tContact + 3 * P - 1;
  const fd = Math.max(0, f - tContact + 0.6 * P);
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
  const handK = easeIO(f, tIn, tContact - 8 - tIn);
  const anticip = f < tContact ? 30 * Math.sin(Math.PI * clamp01((f - (tContact - 9)) / 9)) : 0;
  const withdraw = easeIO(f, tOut, 22);
  const away = 340 * (1 - handK) + anticip + 420 * withdraw;
  const mood = f >= tContact ? 'wince' : driftU > 0 && driftU < 1 ? 'look' : settleK > 0.5 ? 'grin' : 'look';
  const crane = easeIO(f, 0, p.dur);
  const S6_PL = [b(18) + 4, tHuman];
  const S6_GAP = tHuman - tBut;
  return (
    <Frame3D p={p} cam={{y: lerp(-60, 10, crane), rotX: lerp(-4, 0, crane)}} grade="shelf_lamp" bg={INK} overlay={
      <g>
        <Plate text="KENAI · MOST STABLE SITES" y={502} size={44} p={plateSeq(f, S6_PL, 0, {inDur: 8, gap: S6_GAP})} />
        <Plate text="HUMAN IN THE LOOP" y={502} size={48} p={plateSeq(f, S6_PL, 1, {inDur: 8, gap: S6_GAP})} />
      </g>}
      layers={[
        {z: 520, node: (
          <g>
            {/* the back wall: dark river ink boards, an upper shelf of ledgers caught at the edge of the lamp */}
            <rect data-band="ok" x={-900} y={-900} width={2880} height={3800} fill={INK} />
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
              const bubX = w.x + w.w / 2 + Math.max(-1, Math.min(1, off + tremble * slide(i))) * (w.w / 2 - 74);
              const dy = 80 * (1 - k);
              return (
                <g key={i} transform={`translate(0 ${dy})`} opacity={Math.min(1, k * 1.5)}>
                  <ContactShadow cx={w.x + w.w / 2 + 50} cy={WIN_Y1 + 6} rx={w.w * 0.62} ry={12} opacity={0.7} />
                  {/* the glass river window */}
                  {/* a slow light pass travels across the glass, masked to it, so the windows are never a still */}
                  <HeldTravel f={f} x={w.x} y={WIN_Y0} w={w.w} h={WIN_Y1 - WIN_Y0} rx={8} mode="sweep" seed={i + 1}>
                    <rect x={w.x} y={WIN_Y0} width={w.w} height={WIN_Y1 - WIN_Y0} rx={8} fill="url(#s6river)" stroke={INK} strokeWidth={6} />
                  </HeldTravel>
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
                      <ellipse cx={bubX} cy={VIAL_Y + 27} rx={42} ry={18} fill="#F6FBFC" stroke={INK} strokeWidth={3.5} />
                      <ellipse cx={bubX - 13} cy={VIAL_Y + 21} rx={14} ry={5} fill="#FFFFFF" />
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
            <rect data-band="ok" x={-700} y={1100} width={2480} height={1500} fill="#0B1620" />
            <rect x={-700} y={1100} width={2480} height={60} fill="#000" opacity={0.35} />
            {[[180, 1560], [900, 1560]].map(([kx, ky], i) => (
              <g key={i}><rect x={kx - 160} y={ky - 120} width={320} height={240} rx={8} fill="none" stroke="#1B3140" strokeWidth={5} />
                <circle cx={kx} cy={ky - 60} r={14} fill={C.brassD} stroke={INK} strokeWidth={4} /><circle cx={kx - 4} cy={ky - 64} r={4} fill={C.shelfLamp} opacity={0.7} /></g>
            ))}
            {/* Clicky: the lib counter, with its own plunger masked so the one drawn here can travel in under the thumb */}
            <defs>
              <mask id="s6plmask" maskUnits="userSpaceOnUse" x={-500} y={-500} width={2080} height={2920}>
                <rect data-band="ok" x={-500} y={-500} width={2080} height={2920} fill="#fff" />
                <g transform={T}><g transform="rotate(84)"><rect x={-17} y={-97} width={34} height={31} fill="#000" /></g></g>
              </mask>
            </defs>
            {/* the lib count window stays blank: RollCount below is this shot's count, rolling 0437 to 0440 on the clicks */}
            <g mask="url(#s6plmask)">
              <TallyCounter x={ck.x} y={ck.y} s={ck.s} f={f} face mood={mood} count="" needle={needle} needleLen={0.45}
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
              <g transform={`translate(${away} ${-away * 0.1 + 40 * withdraw})`}>
                <Hand f={fd} x={tip[0] + 2} y={tip[1]} s={1.2} angle={92 + 8 * withdraw - 3 * anticip / 30} grip="thumb" detent={clicking ? S6_RATE : 0}
                  press={clicking ? bump : 0.15 * (1 - withdraw)} sleeve={C.sleeve} cuff={C.sleeve} skin="#D9A988" arm={640} shadow fold rimColor={C.rim} />
              </g>
            )}
          </g>)},
        {z: -140, node: (
          <g>
            {/* the low brass lamp at the left edge, its shade raking light across the shelf */}
            <defs><linearGradient id="s6beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={C.shelfLamp} stopOpacity={1} /><stop offset="1" stopColor={C.shelfLamp} stopOpacity={0} />
            </linearGradient></defs>
            <filter id="s6bblur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="40" /></filter>
            <path d="M60,780 L1000,520 L1000,1140 L60,900 Z" fill="url(#s6beam)" filter="url(#s6bblur)" opacity={0.24} />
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
// Back in the frame-one cutaway the drafting pair swims in and holds against the current; Clicky stops grinning,
// looks at the drafter on its UNDER side, and its needle grows from a stub into a long cobalt line swung to UNDER,
// pointing straight at the big uncounted fish, under WHICH WAY. The camera pushes in to rest: the last frame is
// frame one (the pair at PAIR, camera at rest), so the film loops.
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const arrive = Easing.out(Easing.cubic)(clamp01(f / 70));
  const leadX = lerp(PAIR.leadX - 460, PAIR.leadX, arrive);
  const draftX = lerp(PAIR.draftX - 400, PAIR.draftX, arrive);
  const ext = easeIO(f, b(21), 16);
  const grow = ease(f, b(21), 16);
  const look = f >= b(21) - 8;
  // the needle aims at the drafter's body from the crown hub
  const hub = [CK.x + TALLY_GAUGE.x * CK_S, CK.y + TALLY_GAUGE.y * CK_S];
  const aim = Math.atan2(draftX - hub[0], -(PAIR.draftY - hub[1])) * 180 / Math.PI / 62;
  const m = easeIO(f, 0, 135);
  const cam = {x: 0, y: 0, z: lerp(-120, 0, m)};
  // the loop: in the story's last 0.4 s the needle eases back to S1's opening stub and WHICH WAY clears before the
  // credits card lands, so the held backdrop under the card is frame one again
  const back = easeIO(f, (p.end ?? p.dur) - 12, 12);
  return (
    <UnderFrame p={p} cam={cam} sun={0.6 + 0.15 * ext} far={<FarWater f={f} id="w7" />} near={<g><NearWater f={f} id="n7" /><Whoosh f={f} id="n7" /></g>} overlay={
      <g>
        <Plate text="WHICH WAY" y={510} size={62} tone="dir" p={ease(f, b(21) + 4, 8) * (1 - back)} />
      </g>}>
      <MidWater f={f} />
      <CountWindow f={f} lens={lensAt(CK.x, CK.y, CK_S)} flash={0} glow={0.9} />
      {/* one brighter sunlit shaft finds the drafter */}
      <path d={`M${draftX - 90},300 L${draftX + 30},300 L${draftX + 150},1000 L${draftX - 40},1000 Z`} fill="#E4F1F5" opacity={0.28 * ext} />
      <Sockeye x={leadX} y={PAIR.leadY} s={PAIR.s} f={f} swim={0.75} wake />
      <Sockeye x={draftX} y={PAIR.draftY} s={PAIR.s} f={f + 7} swim={0.3} />
      {/* the drafter, ringed in cobalt as the needle finds it */}
      {grow > 0.02 && back < 0.99 && <ellipse cx={draftX + 10} cy={PAIR.draftY + 4} rx={200 * (0.8 + 0.2 * grow)} ry={70 * (0.8 + 0.2 * grow)} fill="none" stroke={C.cobaltL}
        strokeWidth={6} strokeDasharray="22 14" strokeDashoffset={-f * 2} opacity={0.85 * grow * (1 - back)} />}
      <HeldClicky f={f} x={CK.x} y={CK.y} s={CK_S} cues={[b(21)]} toward={[-1]} mood={look && back < 0.5 ? 'look' : 'grin'} count="0440"
        needle={lerp(lerp(-0.08, aim, ext), -0.08 + 0.03 * Math.sin(f / 9), back)} needleLen={lerp(lerp(0.6, 2.3, grow), 0.6, back)}
        eyeDir={lerp(look ? -1 : 0.3, 0.45, back)} brow={lerp(look ? 0.7 : -0.5, -0.5, back)} glow={0.6} />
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
              backdropDim={0.42} bloom={false} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H; void RimLight;
