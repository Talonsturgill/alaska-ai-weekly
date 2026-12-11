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
import {IDS} from './Ep1211Ids';
import {ClassroomDoor, Glyph} from './lib/corridor';
import {Magnifier} from './lib/groundstop';
import {plateSeq} from './lib/plateseq';
import {IdleFigure} from './lib/figureidle';

// Page Three, 2026-12-11. art_direction.json revision 3 (Gate 0D round 2 applied). AI Engaged, the University of
// Alaska's proposed AI principles, drawn as a building: a one-point university hall whose four doors are its four
// pages, the opening principles an arch over a lit niche at the far end. The faculty power is ONE cobalt door at
// PG 3; the condition is a brass tag on linen twine tied from its knob to a SYSTEM-WIDE hook on its frame. SOLID
// against DASHED is the thesis (the door stays the one solid thing when the hall turns out to be a drawing),
// TETHERED against FREE the secondary pair (the snip). The AI glyph waits on a bench and never gets a verdict.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#232838', plaster: '#EADFC2', plasterD: '#CDBF9C', plasterL: '#F4ECD6', terrazzo: '#D9D2C4', fleck: '#8E8778',
  oak: '#9A6A3E', oakD: '#6E4A2A', locker: '#2F5560', lockerD: '#1F3D46', lockerL: '#41707C', cobalt: '#2F57B8', cobaltD: '#1F3C82',
  brass: '#C9A24A', brassD: '#94742C', twine: '#D9CBB0', sun: '#FFF0B8', sky: '#CFE0EE', snow: '#E9EEF2', ridge: '#8FA3B8', lav: '#A9B4C6',
  umber: '#7A6450', coral: '#FF5C4D', coralD: '#C23B30', cream: '#F3EEDC', paper: '#F3F0E6', baize: '#2F5A45', baizeD: '#22422F',
  overcast: '#C9D3DA', folder: '#2B2F3A', table: '#6F7D72', pencil: '#D23A2A', birch: '#D8C49C', slate: '#5E6A72', tube: '#FFE9C2', chalk: '#F4F1E6',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** a damped settle after a landing at frame a: 0 before, a decaying wobble after */
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'hot' | 'cobalt';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  hot: {fill: C.sun, fg: INK, edge: INK},
  cobalt: {fill: C.cobalt, fg: C.cream, edge: INK},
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

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.04, overlay, bg = C.plaster, grade = {}, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.cream} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.cream}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.04} vignette={grade.vignette ?? 0.14} grain={0.05} warmth={grade.warmth ?? 0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the one-point hall (true CSS perspective)
// The hall is a box 1000 wide (x 60..1060), 1000 tall (y 320..1320, floor at 1320) and 3000 deep, seen from a
// camera on its axis. The eye is at (560, 820). `camZ` dollies the camera forward (world units).
const VPX = 560, VPY = 700, PERS = 900, HL = 3000, NEAR = 900;
const PG = {4: 360, 3: 1040, 2: 1500, 1: 1960} as const; // door centres along the left wall (depth)
const NICHE_X = 470; // the niche's centre on the end wall (end-wall local x, 0..1000)
const DS = 1.25; // door scale on the wall
const KNOB = {x: 68, y: -176}; // ClassroomDoor knob, door-local
const HOOK = {x: -215, y: -240}; // the SYSTEM-WIDE hook plate on the PG 3 frame, door-local

/** project a point in hall space (x lateral 60..1060, y 320..1320, depth d) to the screen for a camera at camZ */
export const proj = (x: number, y: number, d: number, camZ: number, camX = 0) => {
  const zz = d - camZ;
  const s = PERS / (PERS + zz);
  return {x: VPX + (x - camX - VPX) * s, y: VPY + (y - VPY) * s, s};
};

type HallState = {
  f: number; camZ: number; camX?: number; yaw?: number;
  /** the hero door: depth along the left wall while gliding, then 0..1 swing into the niche */
  doorD: number; doorSwing: number; doorEyes: number; doorFlash?: number;
  /** the tag: 0 on the knob, 1 slid to the hook; twine: 1 intact, 0 cut; tagDrop 0..1 */
  tagSlide: number; twine: number; tagDrop: number; tagFlip?: number;
  /** page plate ping for PG 3, wall print ripple, arch plates */
  pgPing?: number; print?: number; uaPlate?: number; proposed?: number; openPlate?: number; regentsPlate?: number;
  tabPin?: number; scissors?: number; snipOpen?: number; cues?: number[]; doorAjar?: number; hookLabel?: number; nicheChalk?: number; openSway?: number; tagSwing?: number; pgFlip?: number; printDraw?: number; scissorsIn?: number; chalk?: number; glyphLook?: number; glyphUp?: number; nicheGlow?: number; knobRattle?: number; climax?: number; retied?: number;
};

/** brass hang tag with two printed lines (lines appear by `lit`) */
const HangTag: React.FC<{x: number; y: number; rot?: number; s?: number; lit?: number[]; flat?: number}> = ({x, y, rot = 0, s = 1, lit = [0, 0], flat = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * (1 - 0.55 * flat)})`}>
    <path d="M -34 -6 L 30 -6 L 44 14 L 44 66 L -34 66 Z" fill={C.brass} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M -30 -2 L 28 -2 L 40 15 L 40 22 L -30 22 Z" fill="#E6C76E" opacity={0.6} />
    <circle cx={30} cy={8} r={6} fill={C.brassD} stroke={INK} strokeWidth={3} />
    <rect x={-26} y={28} width={58} height={7} rx={2} fill={INK} opacity={0.35 + 0.65 * clamp01(lit[0])} />
    <rect x={-26} y={44} width={50} height={7} rx={2} fill={INK} opacity={0.35 + 0.65 * clamp01(lit[1])} />
    <path d="M 40 66 L 44 66 L 44 18" stroke={C.brassD} strokeWidth={4} fill="none" />
  </g>
);

/** a hall door on the wall, frontal in wall-local coordinates (x = depth along the wall, y down, floor at 1000) */
const WallDoor: React.FC<{f: number; d: number; pg: number; phase: number; ping?: number}> = ({f, d, pg, phase, ping = 0}) => (
  <g>
    <IdleFigure f={f} x={d} footY={1000} h={550} seed={phase * 10} gain={0.4} cues={[]}>
      <ClassroomDoor x={d} y={1000} scale={DS} f={f} phase={phase} sign={false} lamp={0.4} palette={{oak: C.oak, frame: C.oakD, brass: C.brass}} />
    </IdleFigure>
    <PagePlate x={d} y={1000 - 600} pg={pg} ping={ping} />
  </g>
);

const PagePlate: React.FC<{x: number; y: number; pg: number; ping?: number; flip?: number}> = ({x, y, pg, ping = 0, flip = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${(1 - flip) * -40}) scale(${(1 + 0.25 * ping) * (0.4 + 0.6 * flip)} ${1 + 0.25 * ping})`}>
    <rect x={-66} y={-26} width={132} height={52} rx={6} fill={ping > 0.05 ? C.sun : C.cream} stroke={INK} strokeWidth={4} />
    {ping > 0.05 && <rect x={-80} y={-40} width={160} height={80} rx={10} fill={C.sun} opacity={0.35 * ping} />}
    <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>{`PG ${pg}`}</text>
  </g>
);

/** the empty PG 3 frame left behind: oak frame, a dark opening, sun-faded plaster where the door was */
const EmptyFrame: React.FC<{d: number; op: number}> = ({d, op}) => (
  <g opacity={op} transform={`translate(${d} 1000) scale(${DS})`}>
    <rect x={-108} y={-438} width={216} height={438} fill={C.oakD} stroke={INK} strokeWidth={7} />
    <rect x={-95} y={-420} width={190} height={420} fill="#2A2420" stroke={INK} strokeWidth={4} />
    <rect x={-95} y={-420} width={190} height={60} fill="#3A322C" />
  </g>
);

const Hall3D: React.FC<{s: HallState; ink?: number}> = ({s, ink = 0}) => {
  const {f, camZ} = s;
  const camX = s.camX ?? 0;
  const face = (extra: React.CSSProperties): React.CSSProperties => ({position: 'absolute', transformStyle: 'preserve-3d', ...extra});
  // the hero door's world transform: along the left wall, then swinging into the niche on the end wall
  const sw = clamp01(s.doorSwing);
  const dW = 270 * DS, dH = 500 * DS;
  const alongZ = -(s.doorD - dW / 2);
  const nicheZ = -(HL - 4);
  const tz = lerp(alongZ, nicheZ, Easing.inOut(Easing.cubic)(sw));
  const tx = lerp(0, NICHE_X - dW / 2, Easing.inOut(Easing.cubic)(sw));
  const ry = lerp(90, 0, Easing.inOut(Easing.cubic)(sw));
  const doorPos = s.doorD - 0; // wall-local x of the door centre while on the wall
  // knob and hook in wall-local coordinates (both on the left wall plane while the door is on the wall)
  const knob = {x: doorPos + KNOB.x * DS, y: 1000 + KNOB.y * DS};
  const hook = {x: PG[3] + HOOK.x * DS, y: 1000 + HOOK.y * DS};
  const ts = clamp01(s.tagSlide);
  const tagX = lerp(knob.x, hook.x, ts), tagY = lerp(knob.y, hook.y + 70, ts);
  const drop = clamp01(s.tagDrop);
  const tagFinal = {x: hook.x - 20, y: 1000 - 12};
  const tagPos = drop > 0 ? {x: lerp(hook.x, tagFinal.x, drop), y: lerp(hook.y, tagFinal.y, Easing.in(Easing.quad)(drop)) - (drop >= 1 ? 0 : 0)} : {x: tagX, y: tagY};
  const onWall = sw < 0.01;
  const fill = 1 - clamp01(ink);
  const plasterFill = fill > 0.01 ? C.plaster : 'none';
  return (
    <div style={{position: 'absolute', inset: 0, perspective: `${PERS}px`, perspectiveOrigin: `${VPX}px ${VPY}px`, overflow: 'hidden'}}>
      <div style={face({inset: 0, transformOrigin: `${VPX}px ${VPY}px`, transform: `rotateY(${s.yaw ?? 0}deg) translateX(${-camX}px) translateZ(${camZ}px)`})}>
        {/* the ceiling: acoustic tile with three warm tube fixtures */}
        <div style={face({left: 60, top: 320, width: 1000, height: HL + NEAR, transformOrigin: '50% 0%', transform: `translateZ(${NEAR}px) rotateX(-90deg)`})}>
          <svg width={1000} height={HL + NEAR} viewBox={`0 ${-NEAR} 1000 ${HL + NEAR}`}>
            <rect y={-NEAR} width={1000} height={HL + NEAR} fill={fill > 0.01 ? '#EFE6CF' : C.paper} opacity={1} />
            {Array.from({length: 30}, (_, i) => <line key={i} x1={0} y1={i * 100} x2={1000} y2={i * 100} stroke={INK} strokeWidth={3} opacity={0.25} />)}
            {[250, 500, 750].map((x) => <line key={x} x1={x} y1={0} x2={x} y2={HL} stroke={INK} strokeWidth={3} opacity={0.25} />)}
            {[400, 1000, 1600, 2200].map((y) => <g key={y}><rect x={420} y={y} width={160} height={60} rx={8} fill={fill > 0.01 ? C.tube : 'none'} stroke={INK} strokeWidth={5} /><rect x={430} y={y + 10} width={140} height={14} fill="#FFFFFF" opacity={0.6 * fill} /></g>)}
          </svg>
        </div>
        {/* the floor: terrazzo, chalk page stripes under each door, sun patches from the right-wall clerestories */}
        <div style={face({left: 60, top: 1320 - HL - NEAR, width: 1000, height: HL + NEAR, transformOrigin: '50% 100%', transform: `translateZ(${NEAR}px) rotateX(90deg)`})}>
          <svg width={1000} height={HL + NEAR} viewBox={`0 0 1000 ${HL + NEAR}`}>
            <rect width={1000} height={HL + NEAR} fill={fill > 0.01 ? C.terrazzo : C.paper} />
            {fill > 0.01 && Array.from({length: 420}, (_, i) => <circle key={i} cx={h01(i, 1) * 1000} cy={h01(i, 2) * HL} r={2 + h01(i, 3) * 4} fill={i % 3 ? C.fleck : C.oak} opacity={0.45 * fill} />)}
            {Array.from({length: 15}, (_, i) => <line key={i} x1={0} y1={i * 200} x2={1000} y2={i * 200} stroke={INK} strokeWidth={3} opacity={0.22} />)}
            {/* sun patches on the floor, raked toward the left wall */}
            {fill > 0.01 && [PG[3], PG[2], PG[1]].map((d) => { const y = HL - d; return <path key={d} d={`M 1000 ${y - 120} L 1000 ${y + 40} L 0 ${y + 200} L 0 ${y + 40} Z`} fill={C.sun} opacity={0.38 * fill} />; })}
            {(s.climax ?? 0) > 0.01 && <path d={`M ${NICHE_X - 170} 0 L ${NICHE_X + 170} 0 L ${NICHE_X + 420} 700 L ${NICHE_X - 420} 700 Z`} fill="#FFE9A0" opacity={0.55 * clamp01(s.climax ?? 0)} />}
            {/* chalk stripes under each door (left edge), the PG 3 stripe flashes on its ping */}
            {[4, 3, 2, 1].map((pg) => { const d = PG[pg as 4 | 3 | 2 | 1]; const y = HL - d; const hot = pg === 3 ? clamp01(s.pgPing ?? 0) : 0; return <rect key={pg} x={0} y={y - 120} width={170} height={240} fill={hot > 0.05 ? C.sun : C.chalk} stroke={INK} strokeWidth={4} opacity={0.6 + 0.4 * hot} />; })}
          </svg>
        </div>
        {/* the left wall: plaster over oak wainscot, the page doors (the hero is drawn separately), sun patches */}
        <div style={face({left: 60, top: 320, width: HL + NEAR, height: 1000, transformOrigin: '0% 50%', transform: `translateZ(${NEAR}px) rotateY(90deg)`})}>
          <svg width={HL + NEAR} height={1000} viewBox={`${-NEAR} 0 ${HL + NEAR} 1000`}>
            <rect x={-NEAR} width={HL + NEAR} height={1000} fill={plasterFill === 'none' ? C.paper : C.plaster} />
            <rect x={-NEAR} y={720} width={HL + NEAR} height={280} fill={fill > 0.01 ? C.oak : C.paper} stroke={INK} strokeWidth={5} />
            <rect x={-NEAR} y={720} width={HL + NEAR} height={22} fill={fill > 0.01 ? C.oakD : 'none'} stroke={INK} strokeWidth={4} />
            {Array.from({length: 39}, (_, i) => <line key={i} x1={i * 100 + 50 - NEAR} y1={742} x2={i * 100 + 50} y2={1000} stroke={INK} strokeWidth={3} opacity={0.35} />)}
            {/* the wall reads as a printed page on 'paper' */}
            {(s.print ?? 0) > 0.01 && Array.from({length: 14}, (_, r) => (
              <g key={r} opacity={0.55 * clamp01(s.print ?? 0)}>{Array.from({length: 6}, (_, c) => <rect key={c} x={820 + c * 90 + (r % 2) * 20} y={190 + r * 36} width={(70 - h01(r, c) * 30) * clamp01((s.printDraw ?? 1) * 6 - c)} height={10} rx={3} fill={INK} opacity={0.6} />)}</g>
            ))}
            {fill > 0.01 && [PG[3], PG[2], PG[1]].map((d) => <path key={d} d={`M ${d - 220} 1000 L ${d - 60} 1000 L ${d + 120} 380 L ${d - 40} 380 Z`} fill={C.sun} opacity={0.34 * fill} />)}
            {[4, 2, 1].map((pg, i) => <WallDoor key={pg} f={f} d={PG[pg as 4 | 2 | 1]} pg={pg} phase={i * 0.4} />)}
            {/* PG 3: its plate, the SYSTEM-WIDE hook plate on its frame, and the empty frame once the door has gone */}
            <EmptyFrame d={PG[3]} op={onWall && s.doorD < PG[3] + 30 ? 0 : 1} />
            <PagePlate x={PG[3]} y={1000 - 600} pg={3} ping={s.pgPing ?? 0} flip={s.pgFlip ?? 1} />
          </svg>
        </div>
        {/* the front layer of the left wall, 14 px into the hall so it draws over the hero door: hook, twine, tag, tab, chalk */}
        <div style={face({left: 60, top: 320, width: HL + NEAR, height: 1000, transformOrigin: '0% 50%', transform: `translateZ(${NEAR}px) rotateY(90deg) translateZ(14px)`})}>
          <svg width={HL + NEAR} height={1000} viewBox={`${-NEAR} 0 ${HL + NEAR} 1000`} style={{overflow: 'visible'}}>
            <g transform={`translate(${hook.x} ${hook.y})`}>
              <rect x={-48} y={-24} width={96} height={48} rx={5} fill={C.cream} stroke={INK} strokeWidth={4} />
              <g opacity={s.hookLabel ?? 1}>
                <text x={0} y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={INK}>SYSTEM-</text>
                <text x={0} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={INK}>WIDE</text>
              </g>
              <path d="M 0 22 q 0 14 10 14" stroke={C.brassD} strokeWidth={5} fill="none" />
            </g>
            {/* the chalk outline of the door, drawn on the sun-faded plaster in the button */}
            {(s.chalk ?? 0) > 0.01 && (
              <g transform={`translate(${PG[3]} 1000) scale(${DS})`} opacity={0.9}>
                <path d="M -95 0 L -95 -420 L 95 -420 L 95 0" fill="none" stroke={C.chalk} strokeWidth={9} strokeDasharray={`${1200 * clamp01(s.chalk ?? 0)} 2000`} strokeLinecap="round" />
                <path d="M -95 0 L -95 -420 L 95 -420 L 95 0" fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.6} strokeDasharray={`${1200 * clamp01(s.chalk ?? 0)} 2000`} />
              </g>
            )}
            {/* the twine from the knob (or the hook end) and the tag */}
            {s.twine > 0.01 && onWall && (
              <path d={`M ${knob.x} ${knob.y} Q ${(knob.x + hook.x) / 2} ${Math.max(knob.y, hook.y) + 30 * (1 - Math.min(1, Math.abs(knob.x - hook.x) / 300))} ${hook.x} ${hook.y + 30}`} stroke={(s.retied ?? 0) > 0.01 ? C.chalk : C.twine} strokeWidth={8} strokeDasharray={(s.retied ?? 0) > 0.01 ? '16 10' : undefined} fill="none" />
            )}
            {(s.retied ?? 0) > 0.01 && onWall && s.twine > 0.01 && (() => { const cx = (knob.x + hook.x) / 2, cy = Math.max(knob.y, hook.y) + 30 * (1 - Math.min(1, Math.abs(knob.x - hook.x) / 300)); const mx = 0.25 * knob.x + 0.5 * cx + 0.25 * hook.x, my = 0.25 * knob.y + 0.5 * cy + 0.25 * (hook.y + 30); return <g transform={`translate(${mx} ${my})`} opacity={clamp01(s.retied ?? 0)}><circle r={11} fill={C.twine} stroke={INK} strokeWidth={3} /><path d="M 4 8 q 6 16 -4 26 M -4 8 q -10 14 -2 24" stroke={C.twine} strokeWidth={5} fill="none" /></g>; })()}
            {s.twine <= 0.01 && drop < 1 && <path d={`M ${hook.x} ${hook.y + 30} q -8 30 -24 36`} stroke={C.twine} strokeWidth={5} fill="none" />}
            {(onWall || drop > 0) && <HangTag x={tagPos.x} y={tagPos.y + 4} rot={(6 * Math.sin(f / 9) + (s.tagSwing ?? 0)) * (drop >= 1 ? 0 : 1) + (s.tagFlip ?? 0) * 20} s={1.5} flat={drop >= 1 ? 1 : 0} lit={[0, 0]} />}
            {drop >= 1 && <path d={`M ${tagFinal.x + 30} ${tagFinal.y + 10} q 30 -6 44 6 q 8 8 -2 14`} stroke={C.twine} strokeWidth={5} fill="none" />}
            {(s.scissors ?? 0) > 0.01 && (
              <g transform={`translate(${hook.x + 70 + 160 * (1 - clamp01(s.scissorsIn ?? 1))} ${hook.y + 70 - 120 * (1 - clamp01(s.scissorsIn ?? 1))}) rotate(${205 - 90 * (1 - clamp01(s.scissorsIn ?? 1))}) scale(2.4)`} opacity={clamp01((s.scissors ?? 0) * 3)}>
                <path d={`M 0 0 L 110 ${-18 + 16 * clamp01(s.snipOpen ?? 0)} L 110 ${18 - 16 * clamp01(s.snipOpen ?? 0)} Z`} fill="#D6DCE2" stroke={INK} strokeWidth={4} />
                <circle cx={-28} cy={-22} r={18} fill="none" stroke={C.coral} strokeWidth={9} /><circle cx={-28} cy={22} r={18} fill="none" stroke={C.coral} strokeWidth={9} />
                <circle cx={0} cy={0} r={6} fill={INK} />
              </g>
            )}
            {/* tab 2 pinned on the PG 3 frame, opening into coral scissors */}
            {(s.tabPin ?? 0) > 0.01 && (
              <g transform={`translate(${PG[3] - 215} ${1000 - 470})`} opacity={clamp01(s.tabPin ?? 0)}>
                <rect x={-34} y={-46} width={68} height={92} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
                <path d="M 0 -28 L 22 2 L 8 2 L 8 30 L -8 30 L -8 2 L -22 2 Z" fill={C.cobalt} stroke={INK} strokeWidth={3} />
                <circle cx={0} cy={-36} r={7} fill={C.brass} stroke={INK} strokeWidth={3} />
              </g>
            )}
          </svg>
        </div>
        {/* the right wall: teal-ink lockers, three clerestory windows, the bench with the waiting AI glyph */}
        <div style={face({left: 1060 - HL - NEAR, top: 320, width: HL + NEAR, height: 1000, transformOrigin: '100% 50%', transform: `translateZ(${NEAR}px) rotateY(-90deg)`})}>
          <svg width={HL + NEAR} height={1000} viewBox={`0 0 ${HL + NEAR} 1000`}>
            <rect width={HL + NEAR} height={1000} fill={fill > 0.01 ? C.plasterD : C.paper} />
            {[PG[3], PG[2], PG[1]].map((d) => { const x = HL - d; return <g key={d}><rect x={x - 140} y={40} width={280} height={150} fill={fill > 0.01 ? C.sun : C.paper} stroke={INK} strokeWidth={6} /><line x1={x} y1={40} x2={x} y2={190} stroke={INK} strokeWidth={5} /><rect x={x - 140} y={40} width={280} height={30} fill="#FFFFFF" opacity={0.5 * fill} /></g>; })}
            {Array.from({length: 26}, (_, i) => { const x = HL - 300 - i * 104; return (
              <g key={i}><rect x={x} y={300} width={98} height={600} fill={fill > 0.01 ? (i % 2 ? C.locker : C.lockerL) : C.paper} stroke={INK} strokeWidth={5} />
                <rect x={x + 18} y={330} width={62} height={10} fill={INK} opacity={0.4} /><rect x={x + 18} y={350} width={62} height={10} fill={INK} opacity={0.4} /><rect x={x + 76} y={560} width={8} height={40} rx={3} fill={C.brass} stroke={INK} strokeWidth={2} /></g>); })}
            {/* the bench and the glyph, near the camera */}
            <g transform={`translate(${HL - 420} 900)`}>
              <ContactShadow cx={0} cy={96} rx={240} ry={18} opacity={0.35} blur={8} />
              <rect x={-220} y={20} width={440} height={34} rx={6} fill={fill > 0.01 ? C.oak : C.paper} stroke={INK} strokeWidth={6} />
              {[-190, 170].map((lx) => <rect key={lx} x={lx} y={54} width={22} height={42} fill={C.brassD} stroke={INK} strokeWidth={4} />)}
              <g transform={`translate(${-40} ${-40 - 40 * clamp01(s.glyphUp ?? 0)}) rotate(${(s.glyphLook ?? 0) * 18}) scale(-1 1)`}><Glyph kind="ask" s={1.15} f={f} /></g>
            </g>
          </svg>
        </div>
        {/* the end wall: the arch over the lit niche and the tall window onto the Chugach */}
        <div style={face({left: 60, top: 320, width: 1000, height: 1000, transform: `translateZ(${-HL}px)`})}>
          <svg width={1000} height={1000} viewBox="0 0 1000 1000">
            <rect width={1000} height={1000} fill={fill > 0.01 ? C.plasterD : C.paper} />
            <rect y={720} width={1000} height={280} fill={fill > 0.01 ? C.oak : C.paper} stroke={INK} strokeWidth={5} />
            {/* the tall end window */}
            <rect x={760} y={160} width={190} height={560} fill={fill > 0.01 ? C.sky : C.paper} stroke={INK} strokeWidth={8} />
            <path d="M 760 560 L 810 470 L 846 520 L 892 430 L 950 520 L 950 720 L 760 720 Z" fill={fill > 0.01 ? C.snow : C.paper} stroke={INK} strokeWidth={4} />
            <path d="M 810 470 L 826 560 L 846 520 L 870 600 L 892 430 L 910 560" fill="none" stroke={C.ridge} strokeWidth={4} />
            <line x1={855} y1={160} x2={855} y2={720} stroke={INK} strokeWidth={6} /><line x1={760} y1={440} x2={950} y2={440} stroke={INK} strokeWidth={6} />
            {/* the niche */}
            <rect x={NICHE_X - 150} y={360} width={300} height={640} fill={fill > 0.01 ? '#FFE7B0' : C.paper} stroke={INK} strokeWidth={7} />
            <rect x={NICHE_X - 150} y={360} width={300} height={640} fill="#FFF6D8" opacity={0.6 * clamp01(s.nicheGlow ?? 0) * fill} />
            <ellipse cx={NICHE_X} cy={720} rx={320} ry={380} fill="#FFF3C0" opacity={0.35 * clamp01(s.nicheGlow ?? 0) * fill} />
            {(s.climax ?? 0) > 0.01 && <><ellipse cx={NICHE_X} cy={640} rx={460} ry={520} fill="url(#climaxg)" opacity={clamp01(s.climax ?? 0)} /><defs><radialGradient id="climaxg"><stop offset={0} stopColor="#FFFBE6" stopOpacity={1} /><stop offset={0.45} stopColor="#FFE9A0" stopOpacity={0.7} /><stop offset={1} stopColor="#FFE9A0" stopOpacity={0} /></radialGradient></defs></>}
            {(s.nicheChalk ?? 0) > 0.01 && <g transform={`translate(${NICHE_X} 1000) scale(1.25)`}><path d="M -95 0 L -95 -420 L 95 -420 L 95 0 M -95 -362 L 95 -362" fill="none" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${1500 * clamp01(s.nicheChalk ?? 0)} 2000`} opacity={0.95} /><circle cx={-34} cy={-392} r={16} fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={clamp01((s.nicheChalk ?? 0) * 2 - 1)} /><circle cx={34} cy={-392} r={16} fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={clamp01((s.nicheChalk ?? 0) * 2 - 1)} /></g>}
            {/* the arch */}
            <path d={`M ${NICHE_X - 220} 380 L ${NICHE_X - 220} 260 Q ${NICHE_X} 120 ${NICHE_X + 220} 260 L ${NICHE_X + 220} 380 L ${NICHE_X + 170} 380 L ${NICHE_X + 170} 280 Q ${NICHE_X} 180 ${NICHE_X - 170} 280 L ${NICHE_X - 170} 380 Z`} fill={fill > 0.01 ? C.oak : C.paper} stroke={INK} strokeWidth={7} />
            <ArchPlate y={92} text="UNIVERSITY OF ALASKA" sub="AI PRINCIPLES" p={s.uaPlate ?? 0} f={f} proposed={s.proposed ?? 0} />
            <ArchPlate y={232} text="OPENING PRINCIPLES" sub="STATEMENT OF INTENT" p={s.openPlate ?? 0} f={f} hot sway={s.openSway ?? 0} />
            <ArchPlate y={92} text="REGENTS VOTE" sub="FEBRUARY" p={s.regentsPlate ?? 0} f={f} />
          </svg>
        </div>
        {/* the hero door: one cobalt door, on the wall at PG 3, gliding, then swinging into the niche */}
        <div style={face({left: 60, top: 1320 - dH + 40 * DS, width: dW, height: dH, transformOrigin: '0% 50%', transform: `translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg)`})}>
          <svg width={dW} height={dH} viewBox="-135 -500 270 500" style={{overflow: 'visible'}}>
            <g transform={`translate(${(s.knobRattle ?? 0) * 2 * Math.sin(f * 2.2)} 0)`}>
              <IdleFigure f={f} x={0} footY={-40} h={460} seed={3} cues={s.cues ?? []}>
                <ClassroomDoor x={0} y={-40} scale={1} f={f} sign={false} swing={s.doorAjar ?? 0} eyes={s.doorEyes} lamp={0.6 + 0.4 * clamp01(s.doorFlash ?? 0)} phase={0.2}
                  palette={{oak: C.cobalt, frame: C.oakD, brass: C.brass}} />
              </IdleFigure>
              {(s.doorFlash ?? 0) > 0.02 && <rect x={-95} y={-460} width={190} height={58} fill="#FFFBE6" opacity={0.85 * clamp01(s.doorFlash ?? 0)} />}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

const ArchPlate: React.FC<{y: number; text: string; sub: string; p: number; f: number; hot?: boolean; proposed?: number; sway?: number}> = ({y, text, sub, p, f, hot = false, proposed = 0, sway: swayAmp = 0}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const drop = (1 - Easing.out(Easing.back(1.6))(k)) * -320;
  const sway = (3 + 9 * (1 - k)) * Math.sin(f / 5 + y) * (1 - k * 0.6) + swayAmp * 7 * Math.sin(f / 9);
  const w = Math.max(monoW(text, 34), monoW(sub, 24)) + 60;
  return (
    <g transform={`translate(${NICHE_X} ${y + drop}) rotate(${sway})`}>
      <line x1={-w / 2 + 30} y1={-60} x2={-w / 2 + 30} y2={-30} stroke={INK} strokeWidth={4} />
      <line x1={w / 2 - 30} y1={-60} x2={w / 2 - 30} y2={-30} stroke={INK} strokeWidth={4} />
      <rect x={-w / 2} y={-34} width={w} height={96} rx={8} fill={hot ? C.sun : C.cream} stroke={INK} strokeWidth={6} />
      {hot && <rect x={-w / 2 - 12} y={-46} width={w + 24} height={120} rx={14} fill={C.sun} opacity={0.3} />}
      <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill={INK}>{text}</text>
      <text x={0} y={44} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>{sub}</text>
      {proposed > 0.01 && (
        <g transform={`translate(${-w / 2 - 96} 20) rotate(-10) scale(${1 + 0.4 * (1 - clamp01(proposed))})`} opacity={clamp01(proposed * 2)}>
          <rect x={-78} y={-20} width={156} height={40} rx={4} fill="none" stroke={C.cobaltD} strokeWidth={5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={C.cobaltD}>PROPOSED</text>
        </g>
      )}
    </g>
  );
};

/** the hall bench at frame right with the AI glyph waiting on it, ask mark always (it never gets a verdict) */
const BenchGlyph: React.FC<{f: number; look?: number; up?: number; slide?: number}> = ({f, look = 0, up = 0, slide = 0}) => (
  <g transform="translate(948 1214)">
    <ContactShadow cx={0} cy={66} rx={150} ry={14} opacity={0.4} blur={8} />
    <rect x={-150} y={10} width={300} height={28} rx={6} fill={C.oak} stroke={INK} strokeWidth={6} />
    <rect x={-150} y={10} width={300} height={8} rx={4} fill="#B98454" />
    {[-130, 110].map((lx) => <rect key={lx} x={lx} y={38} width={20} height={30} fill={C.brassD} stroke={INK} strokeWidth={4} />)}
    <g transform={`translate(${-10 + 8 * look - 110 * clamp01(slide)} ${-36 - 26 * clamp01(up) + 2 * Math.sin(f / 14)}) rotate(${look * 16})`}><Glyph kind="ask" s={0.95} f={f} /></g>
  </g>
);

// ------------------------------------------------------------------ S1: page three of four (0 to 9.46 s)
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t25 = b(25), t2 = b(2), t3 = b(3), t4 = b(4);
  const dolly = easeIO(f, t3 - 2, 46);
  const camZ = lerp(560, 2180, dolly) + 40 * easeIO(f, 0, t3);
  const s: HallState = {
    f, camZ, camX: lerp(-150, 20, dolly), yaw: lerp(-18, 0, dolly), doorD: PG[3], doorSwing: 0, doorEyes: ease(f, 6, 14), tagSlide: 0, twine: 1, tagDrop: 0,
    knobRattle: 0, doorAjar: 0.38 * easeIO(f, 0, 9) * (1 - easeIO(f, 40, 30)), tagSwing: lerp(-60, 30, easeIO(f, 0, 9)), pgFlip: easeIO(f, t2 - 4, 9), printDraw: easeIO(f, t25 - 4, 9), hookLabel: 1 - clamp01((f - t3 + 8) / 6), pgPing: f >= t2 - 3 ? Math.max(0, 1 - (f - t2) / 30) * ease(f, t2 - 3, 6) : 0,
    cues: [0, t2, t25], print: ease(f, t25 - 3, 14) * (1 - easeIO(f, t3 + 10, 20)), uaPlate: ease(f, t4 - 5, 10), proposed: ease(f, t4 + 2, 6), glyphUp: ease(f, 10, 12) * (1 - easeIO(f, t3, 20)),
    glyphLook: 0.6 * Math.sin(f / 20),
  };
  const T = [0, t2, t3, t4], O = {end: p.dur};
  return (
    <Frame p={p} cam={() => ({z: 1, fx: 540, fy: 960})} bg={C.terrazzo} grade={{warmth: 0.06}} overlay={<>
      <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={11} />
      <BenchGlyph f={f} look={lerp(0.6, -0.8, easeIO(f, 4, 20))} up={ease(f, 8, 12)} />
      <Plate x={540} y={560} size={46} tone="hot" text="WHERE THE RIGHT TO SAY NO SITS" p={f < t25 + 10 ? 1 - clamp01((f - t25 - 4) / 6) : 0} />
      <Plate x={540} y={1250} size={34} tone="cobalt" text="FACULTY POWER TO EXCLUDE AI" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={34} tone="plate" text="PAGE 3 OF 4" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={34} tone="plate" text="AI ENGAGED" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={1250} size={30} tone="dark" text="UNIVERSITY OF ALASKA · PROPOSED AI PRINCIPLES" p={plateSeq(f, T, 3, O)} />
    </>}>
      <Hall3D s={s} />
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: inside the classroom (9.46 to 18.52 s)
const VERBS = ['REQUIRING', 'ENCOURAGING', 'LIMITING', 'EXCLUDING'];
const SplitFlapBoard: React.FC<{f: number; x: number; y: number; word: number; flapAt: number}> = ({f, x, y, word, flapAt}) => {
  const k = clamp01((f - flapAt + 4) / 8);
  const w = VERBS[Math.max(0, Math.min(3, word))] ?? '';
  const prev = VERBS[Math.max(0, word - 1)] ?? '';
  const shake = settle(f, flapAt + 6, 4, 4);
  return (
    <g transform={`translate(${x} ${y + shake})`}>
      <rect x={-330} y={-110} width={660} height={220} rx={12} fill={C.folder} stroke={INK} strokeWidth={7} />
      <rect x={-312} y={-92} width={624} height={184} rx={8} fill="#1A1E28" stroke={INK} strokeWidth={4} />
      <text x={0} y={-60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={3} fill={C.brass}>THIS COURSE · AI USE</text>
      <rect x={-290} y={-36} width={580} height={110} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
      <line x1={-290} y1={19} x2={290} y2={19} stroke={INK} strokeWidth={3} />
      {word >= 0 && <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={60} fill={INK} transform={`scale(1 ${k < 1 ? Math.max(0.05, k) : 1})`} style={{transformOrigin: '0px 19px'}}>{w}</text>}
      {k < 1 && word > 0 && <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={60} fill={INK} opacity={1 - k}>{prev}</text>}
      {[-250, 250].map((sx) => <circle key={sx} cx={sx} cy={-74} r={8} fill={C.brass} stroke={INK} strokeWidth={3} />)}
    </g>
  );
};
const Desk: React.FC<{x: number; y: number; s?: number; seed: number}> = ({x, y, s = 1, seed}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${(h01(seed) - 0.5) * 6})`}>
    <ContactShadow cx={6} cy={58} rx={88} ry={10} opacity={0.3} />
    <rect x={-80} y={-50} width={160} height={100} rx={8} fill={C.birch} stroke={INK} strokeWidth={5} />
    <rect x={-80} y={-50} width={160} height={16} rx={6} fill="#EAD9B4" />
    <rect x={-40} y={58} width={80} height={52} rx={18} fill={C.slate} stroke={INK} strokeWidth={4} />
    {h01(seed, 3) > 0.5 && <rect x={-50} y={-20} width={60} height={44} fill={C.cream} stroke={INK} strokeWidth={3} transform="rotate(-8)" />}
  </g>
);
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t5 = b(5), t6 = b(6), t7 = b(7), t8 = b(8), t9 = b(9);
  // the flips: REQUIRING on 'require', ENCOURAGING and LIMITING on their words (measured offsets from the board's require beat), EXCLUDING on t7
  const fEnc = t6 + Math.round(0.5 * 30), fLim = t6 + Math.round(1.05 * 30);
  const word = f < t6 ? -1 : f < fEnc ? 0 : f < fLim ? 1 : f < t7 ? 2 : 3;
  const flapAt = word === 0 ? t6 : word === 1 ? fEnc : word === 2 ? fLim : t7;
  const drop = Easing.out(Easing.cubic)(clamp01(f / 16));
  const magK = easeIO(f, t8 - 6, 12);
  const taut = easeIO(f, t9 - 4, 9);
  const pencil = clamp01((f - fLim) / 14);
  const cam = (fr: number): Cam => ({z: 1.02 + 0.05 * easeIO(fr, 0, p.dur) + 0.15 * (1 - drop), fx: 540, fy: lerp(980, 1010, easeIO(fr, t8 - 10, 30))});
  const T = [t5, t6, fEnc, fLim, t7, t8, t9], O = {end: p.dur};
  return (
    <Frame p={p} cam={cam} bg={C.slate} grade={{warmth: 0.05}} overlay={<>
      <Plate x={540} y={1250} size={32} tone="plate" text="INSIDE PAGE 3 · THE CLASSROOM" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={27} tone="plate" text="REQUIRING" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={27} tone="plate" text="REQUIRING · ENCOURAGING" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={1250} size={27} tone="plate" text="REQUIRING · ENCOURAGING · LIMITING" p={plateSeq(f, T, 3, O)} />
      <Plate x={540} y={1250} size={40} tone="cobalt" text="EXCLUDING" p={plateSeq(f, T, 4, O)} />
      <Plate x={540} y={1250} size={30} tone="dark" text="WITHIN EACH UNIVERSITY'S AI POLICIES" p={plateSeq(f, T, 5, O)} />
      <Plate x={540} y={1250} size={28} tone="dark" text="CONSISTENT WITH SYSTEM-WIDE PRINCIPLES" p={plateSeq(f, T, 6, O)} />
    </>}>
      <SVG>
        {/* the classroom plan from straight above, front wall folded up: lemon window light from the right */}
        <rect x={0} y={0} width={1080} height={1920} fill={C.slate} data-band="ok" />
        <rect x={0} y={40} width={1080} height={280} fill="#59646C" data-band="ok" />
        {Array.from({length: 9}, (_, i) => <line key={`ct${i}`} x1={i * 135} y1={40} x2={i * 135} y2={320} stroke={INK} strokeWidth={2} opacity={0.3} />)}
        <rect x={60} y={300} width={960} height={22} fill={C.oakD} stroke={INK} strokeWidth={4} />
        {[0, 1, 2].map((i) => <rect key={`ch${i}`} x={200 + i * 260} y={292} width={70 - i * 14} height={10} rx={4} fill={C.chalk} stroke={INK} strokeWidth={2} />)}
        {[300, 780].map((x, i) => <g key={`pl${i}`} transform={`rotate(${4 * Math.sin(f / 22 + i * 2)} ${x} 40)`}><line x1={x} y1={40} x2={x} y2={170} stroke={INK} strokeWidth={4} /><path d={`M ${x - 70} 220 L ${x - 40} 170 L ${x + 40} 170 L ${x + 70} 220 Z`} fill={C.cream} stroke={INK} strokeWidth={5} /><ellipse cx={x} cy={224} rx={54} ry={10} fill={C.sun} opacity={0.9} /></g>)}
        <rect x={60} y={380} width={960} height={600} fill="#6E7A82" stroke={INK} strokeWidth={8} />
        {Array.from({length: 22}, (_, i) => <line key={`pk${i}`} x1={60 + i * 44} y1={380} x2={60 + i * 44} y2={980} stroke="#5E6A72" strokeWidth={3} />)}
        {Array.from({length: 7}, (_, i) => <line key={i} x1={60} y1={380 + i * 92} x2={1020} y2={380 + i * 92} stroke={INK} strokeWidth={2} opacity={0.2} />)}
        {[0, 1].map((i) => <path key={i} d={`M 1020 ${600 + i * 200} L 1020 ${720 + i * 200} L 420 ${840 + i * 120} L 420 ${720 + i * 120} Z`} fill={C.sun} opacity={0.22} />)}
        {[0, 1].map((r) => [0, 1, 2].map((c) => <Desk key={`${r}${c}`} x={260 + c * 280} y={700 + r * 170 + (c % 2) * 12} s={0.8} seed={r * 3 + c} />))}
        <g transform={`translate(${lerp(560, 650, pencil)} ${lerp(672, 740, pencil * pencil)}) rotate(${pencil * 260})`}>
          <rect x={-40} y={-6} width={80} height={12} rx={3} fill="#E8B84A" stroke={INK} strokeWidth={3} /><path d="M 40 -6 L 54 0 L 40 6 Z" fill={INK} />
        </g>
        <g transform="translate(140 336)"><circle r={30} fill={C.cream} stroke={INK} strokeWidth={5} /><line x1={0} y1={0} x2={0} y2={-20} stroke={INK} strokeWidth={4} transform={`rotate(${f * 6})`} /><line x1={0} y1={0} x2={14} y2={0} stroke={INK} strokeWidth={4} /></g>
        <g transform="translate(560 520) scale(0.86) translate(-540 -500)"><SplitFlapBoard f={f} x={540} y={500} word={word} flapAt={flapAt} /></g>
        {/* the back wall folded down and stood upright: the door's hall face, its tag and the SYSTEM-WIDE hook on its frame */}
        <rect x={60} y={990} width={960} height={300} fill={C.plaster} stroke={INK} strokeWidth={6} />
        <rect x={60} y={1190} width={960} height={100} fill={C.oak} stroke={INK} strokeWidth={5} />
        <text x={980} y={1030} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK} opacity={0.7}>THE HALL SIDE</text>
        <g transform="translate(300 1290) scale(0.66)">
          <IdleFigure f={f} x={0} footY={0} h={460} seed={4} cues={[t7, t8, t9]}>
            <ClassroomDoor x={0} y={0} scale={1} f={f} sign={false} eyes={0.9} lamp={0.5} palette={{oak: C.cobalt, frame: C.oakD, brass: C.brass}} />
          </IdleFigure>
        </g>
        <g>
          <path d={`M 345 1174 Q ${lerp(420, 440, taut)} ${lerp(1250, 1186, taut)} 520 1170`} stroke={C.twine} strokeWidth={6} fill="none" />
          <g transform="translate(520 1150)">
            <rect x={-60} y={-34} width={120} height={64} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
            <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>SYSTEM-</text>
            <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>WIDE</text>
          </g>
          <HangTag x={lerp(352, 400, taut)} y={1186 - 14 * taut} rot={8 * Math.sin(f / 10) * (1 - taut) - 8 * taut} s={1.3} lit={[ease(f, t8 - 2, 8), ease(f, t9 - 2, 8)]} />
        </g>
        {/* below the caption: the hall floor outside the door, terrazzo with the PG 3 stripe */}
        <rect x={0} y={1480} width={1080} height={440} fill={C.terrazzo} data-band="ok" />
        {Array.from({length: 60}, (_, i) => <circle key={i} cx={h01(i, 7) * 1080} cy={1490 + h01(i, 8) * 420} r={3 + h01(i, 9) * 4} fill={i % 3 ? C.fleck : C.oak} opacity={0.5} />)}
        <path d={`M 250 1490 L 380 1490 L 396 1920 L 230 1920 Z`} fill={C.chalk} stroke={INK} strokeWidth={5} opacity={0.9} />
        <text x={314} y={1700} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={64} fill={INK} opacity={0.35}>3</text>
        <path d={`M 700 1490 L 1020 1490 L 1080 1920 L 640 1920 Z`} fill={C.sun} opacity={0.35} />
        <g transform="translate(780 1700)">
          <ContactShadow cx={0} cy={70} rx={220} ry={18} opacity={0.4} />
          <rect x={-210} y={0} width={420} height={40} rx={8} fill={C.oak} stroke={INK} strokeWidth={6} />
          {[-180, 150].map((lx) => <rect key={lx} x={lx} y={40} width={26} height={40} fill={C.brassD} stroke={INK} strokeWidth={4} />)}
          <g transform={`translate(-20 ${-56 + 3 * Math.sin(f / 13) - (word >= 0 && f >= flapAt ? 22 * Math.max(0, 1 - (f - flapAt) / 9) * Math.sin(Math.min(1, (f - flapAt) / 9) * Math.PI) : 0)}) rotate(${word >= 3 ? -14 : 6 * Math.sin(f / 20)}) scale(${1 + 0.04 * Math.sin(f / 7)} ${1 - 0.04 * Math.sin(f / 7)})`}><Glyph kind="ask" s={1.3} f={f} /></g>
        </g>
        <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.14} seed={12} />
        {/* the magnifier comes down through the transom over the threshold */}
        {magK > 0.01 && <g opacity={magK}><Magnifier f={f} x={lerp(820, 420, magK)} y={lerp(760, 1180, magK)} scale={0.62} hover={0.4} /></g>}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: the vote (18.52 to 24.84 s)
const DialGauge: React.FC<{f: number; x: number; y: number; v: number; s?: number; readout?: number}> = ({f, x, y, v, s = 1, readout = 1}) => {
  const ang = -120 + 240 * clamp01(v / 100);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={150} rx={200} ry={22} opacity={0.4} />
      <circle cx={0} cy={0} r={170} fill={C.brass} stroke={INK} strokeWidth={8} />
      <circle cx={0} cy={0} r={148} fill={C.cream} stroke={INK} strokeWidth={5} />
      {Array.from({length: 11}, (_, i) => { const a = (-120 + 24 * i) * Math.PI / 180; return <line key={i} x1={Math.sin(a) * 118} y1={-Math.cos(a) * 118} x2={Math.sin(a) * 140} y2={-Math.cos(a) * 140} stroke={INK} strokeWidth={i % 5 === 0 ? 7 : 4} />; })}
      <path d={`M ${Math.sin(-120 * Math.PI / 180) * 100} ${-Math.cos(-120 * Math.PI / 180) * 100} A 100 100 0 ${ang > 60 ? 1 : 0} 1 ${Math.sin(ang * Math.PI / 180) * 100} ${-Math.cos(ang * Math.PI / 180) * 100}`} stroke={C.cobalt} strokeWidth={22} fill="none" />
      <g transform={`rotate(${ang + settle(f, f, 0)})`}><path d="M -10 10 L 0 -128 L 10 10 Z" fill={INK} /></g>
      <circle cx={0} cy={0} r={18} fill={C.brassD} stroke={INK} strokeWidth={4} />
      {readout > 0.01 && <text x={0} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={54} fill={INK} opacity={readout}>76%</text>}
      <path d="M -120 -80 Q -60 -140 20 -136" stroke="#FFFFFF" strokeWidth={8} fill="none" opacity={0.5} />
    </g>
  );
};
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t10 = b(10), t29 = b(29), t11 = b(11), t12 = b(12);
  const sheet = Easing.out(Easing.cubic)(clamp01(f / 18));
  const stamp = clamp01((f - t29 + 6) / 6), lift = easeIO(f, t29 + 2, 10);
  const open = easeIO(f, t11 - 4, 10);
  const sweepStart = t12 - 20; // starts on 'seventy-six', locks on 'percent'
  const v = 76 * Easing.out(Easing.cubic)(clamp01((f - sweepStart) / 24));
  const locked = clamp01((f - sweepStart - 22) / 4);
  const cam = (fr: number): Cam => ({z: 1.0 + 0.07 * easeIO(fr, 0, p.dur), fx: lerp(540, 600, easeIO(fr, t11, 60)), fy: lerp(960, 1040, easeIO(fr, t11, 60))});
  const T = [t10, t29, t11, t12 - 22], O = {end: p.dur};
  return (
    <Frame p={p} cam={cam} bg={C.overcast} grade={{warmth: -0.02}} overlay={<>
      <Plate x={540} y={1250} size={36} tone="plate" text="DECEMBER 4TH" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={36} tone="dark" text="UAA FACULTY SENATE" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={36} tone="plate" text="5 REVISIONS" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={1250} size={36} tone="cobalt" text="76% APPROVE · 33 VOTES" p={plateSeq(f, T, 3, O)} />
    </>}>
      <SVG>
        {/* the window wall behind, overcast */}
        <rect x={0} y={0} width={1080} height={560} fill="#AEB9C2" data-band="ok" />
        {[90, 420, 750].map((x, wi) => <g key={x} transform={wi === 1 ? `translate(${2 * x + 240} 0) scale(-1 1)` : undefined}><rect x={x - 14} y={150} width={268} height={364} fill="#7E8A94" stroke={INK} strokeWidth={6} /><rect x={x} y={164} width={240} height={340} fill="#E3EAEF" stroke={INK} strokeWidth={5} /><rect x={x} y={164} width={240} height={340} fill="url(#glassg)" /><line x1={x + 120} y1={164} x2={x + 120} y2={504} stroke={INK} strokeWidth={6} /><path d={`M ${x} 456 L ${x + 28} 420 L ${x + 52} 436 L ${x + 84} 384 L ${x + 104} 404 L ${x + 132} 352 L ${x + 160} 396 L ${x + 186} 372 L ${x + 214} 414 L ${x + 240} 398 L ${x + 240} 504 L ${x} 504 Z`} fill={C.ridge} stroke={INK} strokeWidth={3} /><path d={`M ${x + 70} 404 L ${x + 84} 384 L ${x + 104} 404 L ${x + 132} 352 L ${x + 160} 396 L ${x + 186} 372 L ${x + 204} 398 L ${x + 186} 392 L ${x + 160} 412 L ${x + 132} 380 L ${x + 110} 418 L ${x + 90} 404 Z`} fill={C.snow} /><path d={`M ${x} 476 L ${x + 240} 470 L ${x + 240} 504 L ${x} 504 Z`} fill="#5E7286" opacity={0.6} /><rect x={x - 20} y={510} width={280} height={16} fill="#7E8A94" stroke={INK} strokeWidth={4} /></g>)}
        <defs><linearGradient id="glassg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFFFFF" stopOpacity={0.55} /><stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} /></linearGradient></defs>
        {/* the baize table in low eye-level perspective, filling the frame */}
        <path d="M -60 560 L 1140 560 L 1500 1920 L -420 1920 Z" fill={C.baize} stroke={INK} strokeWidth={8} />
        <path d="M -60 560 L 1140 560 L 1160 600 L -80 600 Z" fill={C.baizeD} />
        {Array.from({length: 9}, (_, i) => <path key={i} d={`M ${i * 150 - 60} 560 L ${(i * 150 - 60 - 540) * 1.9 + 540} 1920`} stroke={C.baizeD} strokeWidth={3} opacity={0.5} />)}
        {Array.from({length: 90}, (_, i) => <line key={i} x1={h01(i, 41) * 1080} y1={620 + h01(i, 42) * 1280} x2={h01(i, 41) * 1080 + 10} y2={620 + h01(i, 42) * 1280 + 4} stroke={C.baizeD} strokeWidth={3} opacity={0.55} />)}
        {/* the agenda sheet sliding toward the lens; its punched brass eyelet corner (the graphic match from the tag) */}
        <HeldProp f={f} px={420} py={1060} w={420} h={300} kind="rest" sheen={0} seed={2}>
          <g transform={`translate(${lerp(560, 360, sheet)} ${lerp(820, 940, sheet)}) scale(${lerp(0.6, 1, sheet)}) rotate(-6)`}>
            <path d="M -200 -130 L 200 -130 L 230 140 L -230 140 Z" fill={C.paper} stroke={INK} strokeWidth={5} />
            <circle cx={-170} cy={-100} r={14} fill={C.brass} stroke={INK} strokeWidth={4} /><circle cx={-170} cy={-100} r={5} fill={INK} />
            <rect x={-140} y={-118} width={300} height={44} rx={4} fill={C.paper} /><text x={10} y={-86} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={INK}>DECEMBER 4TH</text>
            {stamp > 0 && <g opacity={stamp}><rect x={-170} y={-36} width={360} height={42} rx={4} fill={C.paper} /><text x={10} y={-6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={C.cobaltD}>UAA FACULTY SENATE</text></g>}
            {[30, 60, 90].map((y) => <rect key={y} x={-170} y={y} width={330 - (y % 3) * 40} height={10} rx={3} fill={INK} opacity={0.3} />)}
          </g>
        </HeldProp>
        {/* the stamp that inks the header */}
        {f > t29 - 14 && f < t29 + 22 && (
          <g transform={`translate(410 ${lerp(820, 890, clamp01((f - t29 + 10) / 8)) - 120 * lift})`}>
            <rect x={-60} y={-130} width={120} height={70} rx={10} fill={C.oak} stroke={INK} strokeWidth={5} />
            <rect x={-20} y={-180} width={40} height={60} rx={8} fill={C.oakD} stroke={INK} strokeWidth={5} />
            <rect x={-80} y={-60} width={160} height={30} rx={4} fill={INK} />
          </g>
        )}
        {/* the folder fanning five numbered tabs up toward the lens */}
        <g transform="translate(790 1120)">
          <ContactShadow cx={0} cy={110} rx={240} ry={24} opacity={0.4} />
          <path d="M -220 100 L 220 100 L 200 -20 L -200 -20 Z" fill={C.folder} stroke={INK} strokeWidth={6} />
          <path d="M -196 -16 L 196 -16 L 214 94 L -214 94 Z" fill="#3B4150" />
          <path d="M -200 -20 L 200 -20 L 186 -44 L -186 -44 Z" fill="#454C5C" stroke={INK} strokeWidth={5} />
          <rect x={-206} y={-6} width={412} height={10} fill="#1C2029" opacity={0.6} />
          <path d="M -196 -16 L 196 -16 L 200 6 L -200 6 Z" fill="#6A7590" opacity={0.7} />
          {[0, 1, 2].map((k) => <path key={k} d={`M ${-190 + k * 6} ${-22 - k * 5} L ${190 - k * 6} ${-22 - k * 5} L ${186 - k * 6} ${-10 - k * 5} L ${-186 + k * 6} ${-10 - k * 5} Z`} fill={C.paper} stroke={INK} strokeWidth={2} />)}
          <rect x={-226} y={-20} width={14} height={124} rx={4} fill="#2A2F3A" stroke={INK} strokeWidth={4} />
          <path d="M -200 -20 L 200 -20" stroke="#FFFFFF" strokeWidth={4} opacity={0.45} />
          <path d="M -214 94 L 214 94" stroke="#11141B" strokeWidth={8} opacity={0.5} />
          <path d="M 120 -12 L 150 90" stroke="#FFFFFF" strokeWidth={3} opacity={0.18} />
          {[0, 1, 2, 3, 4].map((i) => {
            const k = Easing.out(Easing.back(1.8))(clamp01((f - t11 - i * 4) / 10)) * open;
            const tx = -160 + i * 80;
            const lift = i === 1 ? 110 * easeIO(f, t12 - 3, 12) : 0;
            return (
              <g key={i} transform={`translate(${tx + (i === 1 ? 26 * easeIO(f, t12 - 3, 12) : 0)} ${-20 - 130 * k - lift}) rotate(${(i - 2) * 6 * k + (i === 1 ? 10 * easeIO(f, t12 - 3, 12) : 0)})`}>
                <rect x={-34} y={-50} width={68} height={100} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
                {i === 1 ? <path d="M 0 -28 L 22 2 L 8 2 L 8 30 L -8 30 L -8 2 L -22 2 Z" fill={C.cobalt} stroke={INK} strokeWidth={3} /> : [0, 1, 2].map((r) => <rect key={r} x={-20} y={-24 + r * 18} width={40 - r * 8} height={7} rx={2} fill={INK} opacity={0.4} />)}
              </g>
            );
          })}
          <path d="M -220 100 L 220 100 L 240 150 L -240 150 Z" fill="#3A3F4C" stroke={INK} strokeWidth={6} />
        </g>
        {/* below the caption: the near edge of the table, a mug and two pencils */}
        <rect x={0} y={1560} width={1080} height={360} fill={C.oakD} stroke={INK} strokeWidth={6} data-band="ok" />
        <rect x={0} y={1560} width={1080} height={26} fill={C.oak} />
        {Array.from({length: 9}, (_, i) => <path key={i} d={`M 0 ${1610 + i * 34} C 300 ${1600 + i * 34 + 14 * h01(i, 2)}, 700 ${1622 + i * 34 - 12 * h01(i, 3)}, 1080 ${1606 + i * 34}`} stroke="#4A2E1A" strokeWidth={3} fill="none" opacity={0.45} />)}
        <path d="M 0 1586 L 1080 1586" stroke="#FFFFFF" strokeWidth={4} opacity={0.3} />
        <g transform="translate(960 760) scale(0.7)"><ContactShadow cx={0} cy={70} rx={90} ry={14} opacity={0.4} /><rect x={-60} y={-60} width={120} height={130} rx={14} fill={C.cream} stroke={INK} strokeWidth={6} /><path d="M 60 -30 q 50 0 50 40 q 0 40 -50 40" fill="none" stroke={INK} strokeWidth={10} /><ellipse cx={0} cy={-60} rx={60} ry={14} fill="#5A3A22" stroke={INK} strokeWidth={5} /></g>
        {[0, 1].map((i) => <g key={i} transform={`translate(${360 + i * 90} ${1640 + i * 40}) rotate(${-12 + i * 20})`}><rect x={-120} y={-9} width={240} height={18} rx={4} fill={i ? C.cobalt : '#E8B84A'} stroke={INK} strokeWidth={4} /><path d="M 120 -9 L 146 0 L 120 9 Z" fill={INK} /></g>)}
        <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.14} seed={13} />
        {/* the dial gauge in the foreground */}
        <DialGauge f={f} x={250} y={1110} v={v} s={0.8} readout={locked} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: move it up (24.84 to 30.96 s), camera locked at PG 3
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t13 = b(13), t14 = b(14), t15 = b(15), t16 = b(16), t17 = b(17);
  const camIn = easeIO(f, 0, 18);
  const glide = interpolate(f, [t14 - 4, t17 - 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const rock = f < t14 + 6 ? Math.sin(clamp01((f - t14 + 6) / 8) * Math.PI) * -40 : 0;
  const doorD = lerp(PG[3], HL - 260, glide) + rock;
  const swing = easeIO(f, t17 - 10, 16);
  const s: HallState = {
    f, camZ: lerp(700, 860, camIn) + 170 * easeIO(f, t16 - 16, 14) * (1 - easeIO(f, t17 + 6, 14)), camX: lerp(-120, -150, camIn) - 40 * easeIO(f, t16 - 16, 14) * (1 - easeIO(f, t17 + 6, 14)), yaw: lerp(-8, -22, camIn), doorD, doorSwing: swing, doorEyes: 1, doorFlash: f >= t17 + 4 ? Math.max(0, 1 - (f - t17 - 4) / 10) : 0,
    cues: [t13, t14, t17], scissors: f >= t16 - 10 && f < t16 + 16 ? 1 : 0, scissorsIn: easeIO(f, t16 - 6, 8), snipOpen: clamp01((f - t16 + 1) / 4),
    tagSlide: easeIO(f, t14, 20), twine: f < t16 ? 1 : 0, tagDrop: clamp01((f - t17 + 4) / 8), tabPin: ease(f, t13 + 18, 8),
    openPlate: ease(f, t15 - 5, 10), uaPlate: 1, proposed: 1, nicheGlow: easeIO(f, t15, 20), climax: f < t17 - 2 ? 0 : f < t17 + 3 ? clamp01((f - t17 + 2) / 5) : Math.max(0.25, 1 - (f - t17 - 3) / 14), glyphLook: f > t14 ? -1 : 0.4,
  };
  // the tab's flight from below frame to the PG 3 frame (screen space), then pinned in the hall
  const tf = clamp01((f - t13) / 18);
  const tabP = proj(60, 1320 - 470, PG[3] - 215, s.camZ, s.camX ?? 0);
  const T = [t13, t14, t15, t16, t17], O = {end: p.dur};
  return (
    <Frame p={p} cam={() => ({z: 1, fx: 540, fy: 960})} bg={C.terrazzo} grade={{warmth: 0.06}} overlay={<>
      {tf > 0 && tf < 1 && (
        <g transform={`translate(${lerp(560, tabP.x, tf)} ${lerp(2000, tabP.y, tf) - 260 * Math.sin(Math.PI * tf)}) rotate(${(1 - tf) * 220}) scale(${lerp(1.3, tabP.s * DS, tf)})`}>
          <rect x={-34} y={-46} width={68} height={92} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
          <path d="M 0 -28 L 22 2 L 8 2 L 8 30 L -8 30 L -8 2 L -22 2 Z" fill={C.cobalt} stroke={INK} strokeWidth={3} />
        </g>
      )}
      <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={14} />
      {f >= t17 - 2 && <rect x={0} y={0} width={1080} height={1920} fill="#FFE7A0" data-note="caption-band-ok" style={{mixBlendMode: 'screen'}} opacity={0.34 * (f < t17 + 3 ? clamp01((f - t17 + 2) / 5) : Math.max(0.2, 1 - (f - t17 - 3) / 14))} />}
      <BenchGlyph f={f} look={f < t14 ? -0.6 : lerp(-0.6, 1, easeIO(f, t14, 30))} up={f > t17 ? 0.5 : 0.2} slide={easeIO(f, t15 - 2, 9)} />
      <Plate x={540} y={1250} size={36} tone="plate" text="ONE OF 5 REVISIONS" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={34} tone="cobalt" text="THE ASK · MOVE IT UP" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={30} tone="hot" text="OPENING PRINCIPLES · STATEMENT OF INTENT" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={1250} size={36} tone="dark" text="DROP THE CONDITION" p={plateSeq(f, T, 3, O)} />
      <Plate x={540} y={1250} size={32} tone="plate" text="MOVE IT UP · DROP THE CONDITION" p={plateSeq(f, T, 4, O)} />
    </>}>
      <Hall3D s={s} />
    </Frame>
  );
};

// ------------------------------------------------------------------ the hall as an ink drawing (S5, S6), registered to the S4 end frame
const InkHall: React.FC<{camZ: number; fill: number; f: number; chalk?: number; doorAt: 'niche' | 'pg3'}> = ({camZ, fill, f, chalk = 0, doorAt}) => {
  const P = (x: number, y: number, d: number) => proj(x, y, d, camZ);
  const line = (a: {x: number; y: number}, b2: {x: number; y: number}, k: string, w = 4) => <line key={k} x1={a.x} y1={a.y} x2={b2.x} y2={b2.y} stroke={INK} strokeWidth={w} />;
  const corners = [[60, 320], [1060, 320], [1060, 1320], [60, 1320]];
  const far = corners.map(([x, y]) => P(x, y, HL));
  const near = corners.map(([x, y]) => P(x, y, camZ - 300));
  const quad = (pts: {x: number; y: number}[]) => `M ${pts.map((q) => `${q.x} ${q.y}`).join(' L ')} Z`;
  const doorQuad = (d: number) => [P(60, 1320, d - 120), P(60, 1320, d + 120), P(60, 1320 - 530, d + 120), P(60, 1320 - 530, d - 120)];
  const nicheTL = P(60 + NICHE_X - 150, 320 + 360, HL), nicheBR = P(60 + NICHE_X + 150, 1320, HL);
  return (
    <g>
      {fill > 0.01 && (
        <g opacity={fill}>
          <path d={quad([near[0], near[1], far[1], far[0]])} fill="#EFE6CF" />
          <path d={quad([near[3], near[2], far[2], far[3]])} fill={C.terrazzo} />
          <path d={quad([near[0], far[0], far[3], near[3]])} fill={C.plaster} />
          <path d={quad([near[1], far[1], far[2], near[2]])} fill={C.plasterD} />
          <path d={quad(far)} fill={C.plasterD} />
        </g>
      )}
      {[0, 1, 2, 3].map((i) => line(near[i], far[i], `e${i}`, 5))}
      <path d={quad(far)} fill="none" stroke={INK} strokeWidth={5} />
      {Array.from({length: 12}, (_, i) => { const d = 300 + i * 230; return <g key={i}>{line(P(60, 1320, d), P(1060, 1320, d), `fl${i}`, 2)}</g>; })}
      {[4, 2, 1, 3].map((pg) => { const d = PG[pg as 4 | 3 | 2 | 1]; return <path key={pg} d={quad(doorQuad(d))} fill={fill > 0.01 ? C.oak : 'none'} fillOpacity={fill} stroke={INK} strokeWidth={4} strokeDasharray={pg === 3 && doorAt === 'niche' ? '10 8' : undefined} />; })}
      <rect x={nicheTL.x} y={nicheTL.y} width={nicheBR.x - nicheTL.x} height={nicheBR.y - nicheTL.y} fill={fill > 0.01 ? '#FFE7B0' : 'none'} fillOpacity={fill} stroke={INK} strokeWidth={4} />
      {Array.from({length: 7}, (_, i) => { const x = 1060, d = 500 + i * 330; return line(P(x, 620, d), P(x, 1220, d), `lk${i}`, 3); })}
      {chalk > 0 && <path d={quad(doorQuad(PG[3]))} fill="none" stroke={C.chalk} strokeWidth={8} opacity={chalk} />}
      {/* ink detail: locker doors on the right wall, hatching on the left wall and ceiling, the arch and end window on the far wall */}
      {Array.from({length: 6}, (_, i) => { const d0 = 500 + i * 330, d1 = d0 + 330; return <path key={`ld${i}`} d={quad([P(1060, 1220, d0 + 20), P(1060, 1220, d1 - 20), P(1060, 640, d1 - 20), P(1060, 640, d0 + 20)])} fill={fill > 0.01 ? (i % 2 ? C.locker : C.lockerL) : 'none'} fillOpacity={fill} stroke={INK} strokeWidth={3} />; })}
      {Array.from({length: 22}, (_, i) => { const d = 260 + i * 130; return <g key={`h${i}`} opacity={0.5}>{line(P(60, 360, d), P(60, 760, d + 90), `hw${i}`, 2)}{line(P(160 + (i % 5) * 180, 320, d), P(240 + (i % 5) * 180, 320, d + 60), `hc${i}`, 2)}</g>; })}
      {(() => { const a = P(60 + NICHE_X - 220, 320 + 380, HL), b2 = P(60 + NICHE_X + 220, 320 + 380, HL), top = P(60 + NICHE_X, 320 + 120, HL), l = P(60 + NICHE_X - 220, 320 + 260, HL), r = P(60 + NICHE_X + 220, 320 + 260, HL); return <path d={`M ${a.x} ${a.y} L ${l.x} ${l.y} Q ${top.x} ${top.y} ${r.x} ${r.y} L ${b2.x} ${b2.y}`} fill="none" stroke={INK} strokeWidth={5} />; })()}
      {(() => { const w0 = P(60 + 760, 320 + 160, HL), w1 = P(60 + 950, 320 + 720, HL); return <g><rect x={w0.x} y={w0.y} width={w1.x - w0.x} height={w1.y - w0.y} fill={fill > 0.01 ? C.sky : 'none'} fillOpacity={fill} stroke={INK} strokeWidth={4} /><line x1={(w0.x + w1.x) / 2} y1={w0.y} x2={(w0.x + w1.x) / 2} y2={w1.y} stroke={INK} strokeWidth={3} /></g>; })()}
      {[3, 2, 1].map((pg) => { const q = P(60, 1320 - 600, PG[pg as 4 | 3 | 2 | 1]); return <text key={`pt${pg}`} x={q.x + 6} y={q.y} fontFamily={MONO} fontWeight={800} fontSize={Math.max(10, 30 * q.s)} fill={INK}>PG {pg}</text>; })}
    </g>
  );
};

// ------------------------------------------------------------------ S5: still a drawing (30.96 to 38.52 s)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t18 = b(18), t19 = b(19), t20 = b(20);
  const rise = easeIO(f, t18, 36);
  const drain = easeIO(f, t18 + 2, 16);
  const sc = lerp(1, 0.52, rise);
  const tilt = lerp(0, 1, rise);
  const camZ = 860;
  const np = proj(60 + NICHE_X, 1320, HL - 4, camZ);
  const doorH = 500 * DS * np.s;
  const titleTop = clamp01((f - t19 + 40) / 30), titleBot = clamp01((f - t19) / 12);
  const circle = clamp01((f - t20 + 4) / 16);
  const pencilIn = easeIO(f, t20 - 10, 8);
  const T = [Math.max(t18, 12), t19, t20], O = {end: p.dur};
  const sheetW = 1080, sheetH = 1920;
  return (
    <Frame p={p} cam={(fr) => ({z: 1.0 + 0.09 * easeIO(fr, 20, p.dur - 20), fx: lerp(540, 590, easeIO(fr, 30, p.dur - 30)), fy: lerp(960, 1010, easeIO(fr, 30, p.dur - 30))})} bg={C.table} grade={{warmth: 0.02, vignette: 0.18}} overlay={<>
      <Plate x={540} y={1250} size={36} tone="plate" text="STILL A DRAWING" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={25} tone="dark" text={'"THIS STATEMENT IS NOT A POLICY" · AI ENGAGED'} p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={30} tone="plate" text="MAY SHIFT EMPHASIS" p={plateSeq(f, T, 2, O)} />
    </>}>
      <SVG>
        {/* the drafting table under the drafting room's warm tube lights */}
        <rect x={0} y={0} width={1080} height={1920} fill={C.table} data-band="ok" />
        {Array.from({length: 14}, (_, i) => <line key={i} x1={0} y1={i * 150} x2={1080} y2={i * 150 + 40} stroke="#5D6A60" strokeWidth={3} opacity={0.5} />)}
        {/* drafting props in the raking light: a scale ruler, an eraser and its crumbs, a triangle */}
        <g opacity={rise}>
          <g transform="translate(150 1560) rotate(-8)"><rect x={-130} y={-22} width={460} height={44} fill="#E9E2C8" stroke={INK} strokeWidth={5} />{Array.from({length: 23}, (_, i) => <line key={i} x1={-120 + i * 20} y1={-22} x2={-120 + i * 20} y2={i % 5 ? -8 : 4} stroke={INK} strokeWidth={3} />)}</g>
          <g transform="translate(880 330) rotate(18)"><rect x={-60} y={-26} width={120} height={52} rx={8} fill="#E88A8A" stroke={INK} strokeWidth={5} /><rect x={-60} y={-26} width={44} height={52} rx={8} fill="#5B7BB8" stroke={INK} strokeWidth={5} /></g>
          {Array.from({length: 9}, (_, i) => <circle key={i} cx={800 + h01(i, 4) * 120} cy={400 + h01(i, 5) * 60} r={4 + h01(i, 6) * 4} fill="#E88A8A" stroke={INK} strokeWidth={2} />)}
          <g transform="translate(140 260) rotate(-14)"><path d="M 0 0 L 220 0 L 0 180 Z" fill="#BFD8C8" fillOpacity={0.55} stroke={INK} strokeWidth={5} /><path d="M 40 30 L 130 30 L 40 104 Z" fill={C.table} stroke={INK} strokeWidth={3} /></g>
        </g>
        {(() => { const roll = easeIO(f, t19 - 4, 11); return rise > 0.3 && <g transform={`translate(${lerp(1200, 820, roll)} ${1790 + 6 * Math.sin(roll * 20)}) rotate(${-4 + 3 * Math.sin(roll * 14)})`}><ContactShadow cx={0} cy={18} rx={150} ry={8} opacity={0.35} /><rect x={-150} y={-10} width={300} height={20} rx={4} fill={C.pencil} stroke={INK} strokeWidth={4} />{[0, 1, 2].map((k) => <line key={k} x1={-150} y1={-10 + ((k * 7 + roll * 140) % 20)} x2={150} y2={-10 + ((k * 7 + roll * 140) % 20)} stroke="#FFFFFF" strokeWidth={2} opacity={0.35} />)}<path d="M 150 -10 L 182 0 L 150 10 Z" fill="#E8C49A" stroke={INK} strokeWidth={3} /></g>; })()}
        <HeldProp f={f} px={540} py={1600} w={560} h={1000} kind="rest" sheen={0} seed={7}>
        <g transform={`translate(540 ${lerp(960, 900, tilt)}) scale(${sc}) translate(-540 -960)`}>
          {/* the sheet, its shadow, pushpins */}
          <rect x={10} y={22} width={sheetW} height={sheetH} fill="#000" opacity={0.3 * rise} />
          <rect x={0} y={0} width={sheetW} height={sheetH} fill={C.paper} stroke={INK} strokeWidth={6 / sc} />
          {Array.from({length: 160}, (_, i) => <circle key={i} cx={h01(i, 31) * sheetW} cy={h01(i, 32) * sheetH} r={2 + h01(i, 33) * 2} fill="#B9AE92" opacity={0.35} />)}
          <clipPath id="sheetclip"><rect x={0} y={0} width={sheetW} height={sheetH} /></clipPath>
          <g clipPath="url(#sheetclip)"><InkHall camZ={camZ} fill={1 - drain} f={f} doorAt="niche" /></g>
          {/* the title block, lower right */}
          <g transform={`translate(${470 - 60 * easeIO(f, t19 - 3, 8)} ${1060 - 40 * easeIO(f, t19 - 3, 8)}) scale(${1.25 + 0.2 * easeIO(f, t19 - 3, 8)})`} opacity={clamp01((rise - 0.55) / 0.2)}>
            <rect x={0} y={0} width={480} height={300} fill={C.paper} stroke={INK} strokeWidth={5} />
            <line x1={0} y1={80} x2={480} y2={80} stroke={INK} strokeWidth={4} />
            <text x={20} y={52} fontFamily={MONO} fontWeight={900} fontSize={34} fill={INK}>AI ENGAGED</text>
            <clipPath id="ttt"><rect x={10} y={100} width={460 * titleTop} height={50} /></clipPath><text x={20} y={140} fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK} clipPath="url(#ttt)">THIS STATEMENT IS</text>
            <clipPath id="ttl"><rect x={10} y={150} width={460 * titleBot} height={60} /></clipPath><text x={20} y={190} fontFamily={MONO} fontWeight={900} fontSize={42} fill={C.cobaltD} clipPath="url(#ttl)">NOT A POLICY</text>
            <path d="M 20 204 L 340 204" stroke={C.pencil} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${330 * clamp01((f - t19) / 8)} 400`} />
            <text x={20} y={260} fontFamily={MONO} fontWeight={700} fontSize={22} fill={INK} opacity={0.7}>SHEET 1 OF 4 · DRAFT</text>
          </g>
          {[[40, 40], [1040, 40], [40, 1880], [1040, 1880]].map(([x, y], i) => <g key={i}><circle cx={x + 4} cy={y + 6} r={16} fill="#000" opacity={0.3} /><circle cx={x} cy={y} r={16} fill="#B9C2CA" stroke={INK} strokeWidth={4} /><circle cx={x - 5} cy={y - 5} r={5} fill="#FFFFFF" /></g>)}
          {/* the one solid thing on the sheet: the cobalt door in the niche, casting the one hard shadow */}
          <g transform={`translate(${np.x} ${np.y})`}>
            <path d={`M ${-doorH * 0.24} 0 L ${doorH * 0.24 + (60 + 30 * Math.sin(f / 16)) * rise} ${-10 * rise} L ${doorH * 0.24 + 40 * rise} ${-doorH * 0.9} L ${-doorH * 0.24} ${-doorH * 0.9} Z`} fill="#000" opacity={0.25 + 0.2 * rise} />
            <g transform={`scale(${np.s})`}><IdleFigure f={f} x={0} footY={0} h={460} seed={5} cues={[t19, t20]}><ClassroomDoor x={0} y={0} scale={1} f={f} sign={false} eyes={1} lamp={0.6} palette={{oak: C.cobalt, frame: C.oakD, brass: C.brass}} /></IdleFigure></g>
          </g>
          {/* the vermilion pencil circling the door */}
          {pencilIn > 0 && circle <= 0 && <g transform={`translate(${lerp(1100, np.x + doorH * 0.5, pencilIn)} ${lerp(1700, np.y - doorH * 0.45, pencilIn)}) rotate(35) scale(${1.8 / sc})`}><rect x={-8} y={-160} width={16} height={150} rx={4} fill={C.pencil} stroke={INK} strokeWidth={3} /><path d="M -8 -10 L 0 10 L 8 -10 Z" fill="#E8C49A" stroke={INK} strokeWidth={3} /></g>}
          {circle > 0 && (
            <g>
              <ellipse cx={np.x} cy={np.y - doorH * 0.45} rx={doorH * 0.5} ry={doorH * 0.68} fill="none" stroke={C.pencil} strokeWidth={8 / sc} strokeDasharray={`${circle * 2400} 3000`} strokeLinecap="round" />
              {circle < 1 && (() => { const a = circle * Math.PI * 2 - Math.PI / 2; const px = np.x + Math.cos(a) * doorH * 0.5, py = np.y - doorH * 0.45 + Math.sin(a) * doorH * 0.68; return <g transform={`translate(${px} ${py}) rotate(35) scale(${1.8 / sc})`}><rect x={-8} y={-160} width={16} height={150} rx={4} fill={C.pencil} stroke={INK} strokeWidth={3} /><path d="M -8 -10 L 0 10 L 8 -10 Z" fill="#E8C49A" stroke={INK} strokeWidth={3} /></g>; })()}
            </g>
          )}
        </g>
        </HeldProp>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: page three, or the front (38.52 to end)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t21 = b(21), t22 = b(22), t23 = b(23), t24 = b(24);
  const back = easeIO(f, t21, 20); // the drawing fills back in and folds up into the solid hall
  const crane = easeIO(f, t21 + 16, 50);
  const s: HallState = {
    f, camZ: lerp(980, 820, crane) + 70 * easeIO(f, t22 + 10, 40), camX: lerp(40, -150, crane), yaw: lerp(0, -22, crane), doorD: PG[3], doorSwing: 0, doorEyes: 1,
    tagSlide: 0, twine: 1, tagDrop: 0, retied: 1, openPlate: 1, openSway: 1, uaPlate: 1 - ease(f, t22 - 9, 5), proposed: 1, regentsPlate: ease(f, t22 - 4, 10), nicheGlow: 0.7,
    cues: [t22, t23, t24], pgPing: f >= t23 - 3 ? Math.max(0, 1 - (f - t23) / 30) * ease(f, t23 - 3, 6) : 0, pgFlip: 1,
    tagSwing: 28 * Math.sin(clamp01((f - t23 + 4) / 16) * Math.PI), nicheChalk: easeIO(f, t24 - 4, 14),
    glyphLook: f < t23 ? 0 : f < t24 ? -1 : 1, glyphUp: 0.3,
  };
  const T = [t21, t22, t23, t24], O = {end: p.dur};
  return (
    <Frame p={p} cam={() => ({z: 1, fx: 540, fy: 960})} bg={C.terrazzo} grade={{warmth: 0.12}} overlay={<>
      <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={15} />
      <BenchGlyph f={f} look={f < t23 ? 0 : f < t24 ? -1 : 1} up={0.3} />
      <Plate x={540} y={1250} size={34} tone="plate" text="THE BOARD OF REGENTS" p={plateSeq(f, T, 0, O)} />
      <Plate x={540} y={1250} size={36} tone="dark" text="REGENTS VOTE · FEBRUARY" p={plateSeq(f, T, 1, O)} />
      <Plate x={540} y={1250} size={36} tone="plate" text="PAGE 3" p={plateSeq(f, T, 2, O)} />
      <Plate x={540} y={1250} size={36} tone="cobalt" text="OR THE FRONT" p={plateSeq(f, T, 3, O)} />
    </>}>
      <Hall3D s={s} />
      {back < 1 && (
        <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
          <g opacity={1 - back}>
            <rect width={1080} height={1920} fill={C.paper} />
            <InkHall camZ={s.camZ} fill={back} f={f} doorAt="pg3" />
          </g>
        </svg>
      )}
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
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1211Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1211Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1211: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 9.46, 18.52, 24.84, 30.96, 38.52, 45.52].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.plaster}}>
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
              backdropDim={0.42} backdrop={<Sequence from={-slots[slots.length - 1].dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={slots[slots.length - 1].from} dur={slots[slots.length - 1].dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
