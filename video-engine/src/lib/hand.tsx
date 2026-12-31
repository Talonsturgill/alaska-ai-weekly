import React from 'react';
import {tones, Tones, ContactShadow} from './lighting';

/**
 * HAND, the shelf's articulated working hand (machine pass 2026-11-28, queue lib-hand-asset, with the
 * 11-26 doctor's hand it grew out of).
 *
 * Why it exists: Motion was the lowest axis on 33 of 39 judge cards from 11-15 to 11-28, and on 11-28
 * seat 1 named the cause in one line: both CheckHands "are flat single-tone polygons that translate
 * rigidly, with no wrist or finger articulation and no anticipation, press, recoil or settle". On 11-26
 * the doctor's hand was "a sleeveless mitten with no contact shadow". Every episode drew its own hand
 * as ONE path, so a stamp, a tap or a strike could only move the whole silhouette.
 *
 * What it draws: a sleeve and cuff, a tapered forearm, a palm, four two-segment fingers jointed at the
 * knuckle and the middle joint, and a two-segment thumb, every segment inked and two-tone shaded (a
 * key face and a core-shadow side) with a crease at each joint, plus a contact shadow at the work
 * point that darkens on the press. The hand turns about its WRIST, separately from the forearm.
 *
 * Origin: the WORK POINT, the tip of the tool for grip 'tool' (children are drawn with their tip at
 * 0,0 pointing down, the hand closing around them about 60 to 170 px up) and the index fingertip for
 * grip 'point'. Place the work point and the hand follows, so a pen's tip sits on its mark.
 *
 * How it acts: `cues` are frame numbers where the work point strikes. Around each cue `handAction`
 * runs anticipation (the wrist cocks back and the hand lifts, fingers loosen), a fast strike that
 * overshoots into the surface, a press hold (fingers tighten, palm squashes), a recoil and a damped
 * settle. Between cues, holdLife keeps the wrist and a finger ripple alive, scaled by `gain`, so gain 0
 * is a true statue and a held hand is never one frozen pose across a judge's eight-frame strip.
 * `handAction` is exported so a caller can sync a stamp mark, a tick or a recoil to the same envelope.
 *
 * GRIP 'pinch' (machine pass 2026-12-22, queue panel-art-flat-props repeat 3): the writing grip. On 12-22
 * j2 and j3 read the S4 clinician's 'tool' fist round the magenta pencil as "a clenched mitten ... stacked
 * bands wrapped round the pencil, no thumb-index pinch, and the wrist stays rigid through the strike".
 * A 'tool' grip wraps all four fingers the same way round the shaft, which is right for a stamp handle and
 * wrong for a pen. 'pinch' holds the tool as a hand holds a pencil: the shaft rests in the web and leans
 * back over the hand, the thumb pad presses it from the far side, the index curls over the top with its
 * pad on the barrel, the middle finger supports it from below and behind, and the ring and pinky tuck into
 * the palm. Each digit reaches its contact on the shaft by two-bone IK (`pinchPose`), so the grip closes
 * on the pencil wherever the writing cycle carries it. `write` 0..1 runs that cycle: the fingers flex and
 * extend the pencil along its own axis while the wrist rolls, so a held pen is never a statue. The work
 * point is still the tool tip at rest, so a caller places the pen's tip on its mark.
 *
 * GRIP 'thumb' (machine pass 2026-12-24, queue held-figure-motion repeat 9): the thumb on a dial or a
 * button. Ep1224 drew its own Thumb (a capsule with no hand behind it), and in S7 all three seats saw it
 * "frozen for about 2 s while only the silver bar slides in (6.4%)": the dial it rested on had stopped,
 * so the hand had nothing to do while an overlay moved. 'thumb' draws the whole hand holding the device
 * from behind, the fingers wrapped round its far edge, and the thumb reaching the WORK POINT (the thumb
 * pad at 0,0) by two-bone IK. `detent` (clicks a second, 0 = off) runs the dial cycle: the pad drags
 * across, the detent clicks under it (press 1, the contact shadow darkens), and the thumb lifts and
 * returns for the next one, with a small wrist roll on the drag. `thumbDetent` is exported so the caller
 * turns its dial by exactly the clicks the thumb made: `angle = start + DEG * thumbDetent(f, rate).turns`.
 * A held thumb on a live dial is then never a statue, whatever slides in above it.
 *
 * Measured by scripts/hand_check.py on HandLook (src/HandLook.tsx); grip 'thumb' by tests/hand_thumb.tsx
 * and the ThumbLook stand.
 */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const rad = (d: number) => (d * Math.PI) / 180;

export interface HandAction {
  /** work-point travel along the hand's own axis in px, negative = lifted off the surface */
  lift: number;
  /** wrist turn in degrees relative to the forearm, negative = cocked back */
  wrist: number;
  /** added finger curl, -0.3 (loosened) .. +0.3 (clenched on the press) */
  curl: number;
  /** 0..1 contact, 1 for the frames the work point is pressed into the surface */
  press: number;
  /** -1 before the nearest cue's window, 0..1 phase through it, 2 after */
  phase: number;
}

/** frames of each part of the strike, at 30 fps; scaled for other rates */
export const HAND_TIMING = {anticipate: 10, strike: 2, hold: 3, recoil: 5, settle: 16};

/**
 * The strike envelope around the nearest cue. Pure arithmetic of the frame, so a caller's mark lands on
 * the same frame the hand presses: press is 1 from the cue to the end of the hold.
 */
export function handAction(f: number, cues: number[] = [], fps = 30, strength = 1): HandAction {
  const k = fps / 30;
  const T = HAND_TIMING;
  const A = T.anticipate * k, S = T.strike * k, H = T.hold * k, R = T.recoil * k, Z = T.settle * k;
  const rest: HandAction = {lift: 0, wrist: 0, curl: 0, press: 0, phase: -1};
  if (!cues.length) return rest;
  let c = cues[0];
  for (const q of cues) if (Math.abs(f - q) < Math.abs(f - c)) c = q;
  const d = f - c;
  const LIFT = -26 * strength, COCK = -14 * strength, DIG = 5 * strength, BOUNCE = -11 * strength;
  if (d < -(A + S)) return rest;
  if (d > H + R + Z) return {...rest, phase: 2};
  const span = A + S + H + R + Z;
  const phase = (d + A + S) / span;
  if (d < -S) {
    // anticipation: lift and cock the wrist back, fingers loosen
    const u = easeOut((d + A + S) / A);
    return {lift: LIFT * u, wrist: COCK * u, curl: -0.22 * u, press: 0, phase};
  }
  if (d < 0) {
    // strike: fast, overshooting into the surface
    const u = (d + S) / S;
    const v = u * u;
    return {lift: LIFT + (DIG - LIFT) * v, wrist: COCK + (6 - COCK) * v, curl: -0.22 + 0.5 * v, press: v > 0.85 ? 1 : 0, phase};
  }
  if (d < H) {
    // press hold: dug in, clenched
    const u = d / H;
    return {lift: DIG * (1 - 0.3 * u), wrist: 6 - 2 * u, curl: 0.28, press: 1, phase};
  }
  if (d < H + R) {
    // recoil: the hand comes up off the mark
    const u = easeOut((d - H) / R);
    return {lift: DIG * 0.7 + (BOUNCE - DIG * 0.7) * u, wrist: 4 - 9 * u, curl: 0.28 - 0.36 * u, press: 0, phase};
  }
  // settle: damped oscillation back to rest
  const t = (d - H - R) / Z;
  const env = Math.exp(-3.4 * t) * Math.cos(t * Math.PI * 2.4);
  return {lift: BOUNCE * env, wrist: -5 * env, curl: -0.08 * env, press: 0, phase};
}

/** the between-cue life of a held hand: wrist drift, a finger ripple, a small breath of travel */
export function handHold(f: number, seed = 0, gain = 1, fps = 30) {
  const t = f / fps;
  const s = seed * 2.399963 + 0.7;
  const wrist = gain * (4.2 * Math.sin(t * 2.1 + s) + 2.0 * Math.sin(t * 3.7 + s * 1.9));
  const lift = gain * (-5 * (0.5 + 0.5 * Math.sin(t * 1.6 + s * 0.6)));
  const ripple = (i: number) => gain * 0.14 * Math.sin(t * 3.1 - i * 0.9 + s);
  return {wrist, lift, ripple};
}

type V = [number, number];

// grip 'thumb' rest geometry: the thumb pad's rest target in the hand's frame (the work point sits here),
// the two thumb bones, and the detent cycle's drag across (px), click dig (px) and lift (px).
export const THUMB = {tip: [-26, -122] as V, len: [40, 33] as V, sweep: 9, dig: 4, lift: 9, roll: 2.5};

/**
 * The dial cycle of grip 'thumb': `rate` clicks a second. Each click is a drag across (60 percent of the
 * period, the dial turning with the pad), the click itself (press 1, 12 percent), then the thumb lifts
 * and returns. `turns` counts clicks so far with the drag eased in, so a dial turned by
 * DEG * turns moves only while the pad pushes it and lands on a detent at every click.
 */
export function thumbDetent(f: number, rate = 0, fps = 30, seed = 0) {
  if (!(rate > 0)) return {turns: 0, drag: 0, press: 0, lift: 0, phase: 0};
  const P = fps / rate;
  const t = Math.max(0, f + seed * 3.1) / P;
  const n = Math.floor(t), u = t - n;
  if (u < 0.6) {
    const v = smooth(u / 0.6);
    return {turns: n + v, drag: -1 + 2 * v, press: 0, lift: 0, phase: u};
  }
  if (u < 0.72) return {turns: n + 1, drag: 1, press: 1, lift: 0, phase: u};
  const v = smooth((u - 0.72) / 0.28);
  return {turns: n + 1, drag: 1 - 2 * v, press: 0, lift: Math.sin(Math.PI * v), phase: u};
}

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const dir = (deg: number, len: number): V => [Math.cos(rad(deg)) * len, Math.sin(rad(deg)) * len];

/** a capsule from p along deg for len, width w, two-tone shaded (key face toward the light, up-left) */
/** glove mode (2026-12-29 panel round 2: the work glove read as a segmented mannequin hand): set by Hand's `glove`
 *  prop for every digit inside it, so a segment drops its nail and gains canvas seams instead */
const GloveCtx = React.createContext<string | null>(null);
const Segment: React.FC<{p: V; deg: number; len: number; w: number; t: Tones; ink: string; inkW: number; nail?: boolean; crease?: boolean}> =
({p, deg, len, w, t, ink, inkW, nail = false, crease = true}) => {
  const r = w / 2;
  const glove = React.useContext(GloveCtx);
  if (glove) {
    const sw = Math.max(1.4, inkW * 0.4);
    return (
      <g transform={`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${deg.toFixed(2)})`}>
        <rect x={-r * 0.6} y={-r} width={len + r * 1.6} height={w} rx={r} fill={t.base} stroke={ink} strokeWidth={inkW} />
        <rect x={-r * 0.2} y={r * 0.12} width={len + r * 0.8} height={r * 0.76} rx={r * 0.38} fill={t.core} opacity={0.9} />
        <rect x={r * 0.1} y={-r * 0.66} width={len * 0.8} height={r * 0.34} rx={r * 0.17} fill={t.key} opacity={0.75} />
        {/* the side seam running the digit, stitched, and the fingertip's sewn cap */}
        <path d={`M ${-r * 0.4} ${r * 0.05} L ${len + r * 0.4} ${r * 0.05}`} stroke={glove} strokeWidth={sw} strokeDasharray="4 3" opacity={0.9} />
        {nail && <path d={`M ${len + r * 0.25} ${-r * 0.85} Q ${len + r * 0.75} 0 ${len + r * 0.25} ${r * 0.85}`} stroke={t.shade} strokeWidth={sw * 1.4} fill="none" strokeLinecap="round" />}
        {/* a soft fold over the knuckle */}
        <path d={`M ${-r * 0.05} ${-r * 0.7} q ${-r * 0.3} ${r * 0.5} 0 ${r * 1.0}`} stroke={t.shade} strokeWidth={sw * 1.3} fill="none" strokeLinecap="round" opacity={0.8} />
        <path d={`M ${r * 0.3} ${-r * 0.6} q ${-r * 0.25} ${r * 0.4} 0 ${r * 0.8}`} stroke={t.shade} strokeWidth={sw} fill="none" strokeLinecap="round" opacity={0.55} />
      </g>
    );
  }
  return (
    <g transform={`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${deg.toFixed(2)})`}>
      <rect x={-r * 0.6} y={-r} width={len + r * 1.6} height={w} rx={r} fill={t.base} stroke={ink} strokeWidth={inkW} />
      {/* core-shadow side, then the key face */}
      <rect x={-r * 0.2} y={r * 0.15} width={len + r * 0.8} height={r * 0.7} rx={r * 0.35} fill={t.core} opacity={0.9} />
      <rect x={r * 0.2} y={-r * 0.62} width={len * 0.7} height={r * 0.36} rx={r * 0.18} fill={t.key} opacity={0.7} />
      {nail && <path d={`M ${len - r * 0.2} ${-r * 0.55} q ${r * 0.85} ${r * 0.1} ${r * 0.85} ${r * 0.55}`} stroke={t.shade} strokeWidth={Math.max(1.5, inkW * 0.55)} fill="none" strokeLinecap="round" />}
      {crease && <path d={`M ${-r * 0.1} ${-r * 0.55} q ${-r * 0.35} ${r * 0.55} 0 ${r * 1.1}`} stroke={t.shade} strokeWidth={Math.max(1.5, inkW * 0.6)} fill="none" strokeLinecap="round" />}
    </g>
  );
};

export interface HandProps {
  f: number;
  x: number;
  y: number;
  s?: number;
  /** whole-hand rotation in degrees; 0 = tool pointing straight down, sleeve leaving straight up */
  angle?: number;
  /** strike frames (see handAction) */
  cues?: number[];
  fps?: number;
  /** strike size, 1 = a firm stamp, 0.4 = a light tap */
  strength?: number;
  /** 'tool' closes around children drawn tip-down at 0,0; 'point' extends the index to 0,0;
   *  'pinch' holds children (a pen, drawn tip-down at 0,0) in a thumb-index writing grip */
  grip?: 'tool' | 'point' | 'pinch' | 'thumb' | 'tripod' | 'palm';
  /** grip 'pinch' only: writing cycle gain 0..1 (finger flex along the pen and a wrist roll) */
  write?: number;
  /** grip 'thumb' only: dial clicks a second (see thumbDetent), 0 = the thumb rests on its point */
  detent?: number;
  /** resting finger curl 0..1 (tool grip default 0.8, point grip default 0.9 for the folded fingers) */
  curl?: number;
  /** extra press 0..1 a caller can drive directly (added to the cue envelope) */
  press?: number;
  /** grip 'point' only (2026-12-31): 0..1 holds the index cocked up off its point, the other fingers still, 0 = off */
  raise?: number;
  /** between-cue life; 0 = a statue */
  gain?: number;
  seed?: number;
  skin?: string;
  sleeve?: string;
  cuff?: string;
  ink?: string;
  /** forearm and sleeve length in px before the frame edge, 0 hides them */
  arm?: number;
  /** +1 a right hand, -1 mirrors to a left hand */
  side?: 1 | -1;
  /** contact shadow at the work point */
  shadow?: boolean;
  /** 2026-12-25: a knit sleeve (rib lines, heather flecks, a tall ribbed cuff, a cast shadow), off by default */
  knit?: boolean;
  /** 2026-12-28 (thumb grip): two fold creases across the sleeve and a lit rim along its upper edge, off by default */
  fold?: boolean;
  /** 2026-12-29: a canvas work glove instead of a bare hand. No nails, a stitched seam down every digit, knuckle folds,
   *  a stitched seam across the back of the hand and the cuff hem, and a contact shadow where the cuff overlaps the
   *  glove. The value is the stitch colour; off by default, so shipped films render unchanged. */
  glove?: string;
  /** the rim colour the fold option paints along the sleeve's lit edge */
  rimColor?: string;
  children?: React.ReactNode;
}

// Rest geometry, local frame, origin at the work point, tool pointing down (+y), sleeve up (-y).
const WRIST: V = [26, -196];
const KNUCKLES: V[] = [[30, -160], [34, -136], [34, -113], [30, -92]];
const L1 = [40, 44, 41, 33];
const L2 = [30, 32, 30, 25];
const FW = [21, 21, 20, 17];
/** the extended index of grip 'point': its knuckle angle and its length against a curled finger */
const POINT_DEG = 132, POINT_LEN = 1.25;

// grip 'pinch' rest geometry: the thumb-index contact on the shaft, the shaft's lean (degrees the tool's
// up axis turns toward the wrist, so the pen rests in the web), the tip's distance below the contact,
// the thumb's longer reach, and the writing cycle's rate (Hz), flex (px along the pen) and roll (deg).
export const PINCH = {contact: [6, -103] as V, lean: -15, tipBelow: 75, thumbLen: [40, 33], hz: 2.1, flex: 5, roll: 4};

/** two-bone IK: from base `b` with segment lengths l1, l2 toward target `t`; `bend` +1 or -1 picks the
 *  elbow side. Returns the proximal and distal angles in degrees (same convention as `dir`). */
export function ik2(b: V, l1: number, l2: number, t: V, bend = 1): [number, number] {
  const dx = t[0] - b[0], dy = t[1] - b[1];
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy)));
  const th = Math.atan2(dy, dx);
  const al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a1 = th + bend * al;
  const j: V = [b[0] + Math.cos(a1) * l1, b[1] + Math.sin(a1) * l1];
  const a2 = Math.atan2(t[1] - j[1], t[0] - j[0]);
  return [(a1 * 180) / Math.PI, (a2 * 180) / Math.PI];
}

/** where grip 'pinch' puts the pen and each digit's contact at frame f, in the hand's rest frame */
export function pinchPose(f: number, write = 0, seed = 0, fps = 30) {
  const t = f / fps;
  const ph = t * Math.PI * 2 * PINCH.hz + seed * 1.7;
  const flex = write * PINCH.flex * Math.sin(ph);
  const roll = write * PINCH.roll * Math.sin(ph + 0.9);
  const tilt = write * 2.5 * Math.sin(ph - 0.6);
  const lean = PINCH.lean + tilt;
  const u: V = [-Math.sin(rad(lean)), Math.cos(rad(lean))];      // down the shaft, toward the tip
  const n: V = [-u[1], u[0]];                                      // across the shaft, toward the far side
  const c: V = [PINCH.contact[0] + u[0] * flex, PINCH.contact[1] + u[1] * flex];
  const at = (along: number, across: number): V => [c[0] + u[0] * along + n[0] * across, c[1] + u[1] * along + n[1] * across];
  return {
    lean, roll, flex,
    tip: at(PINCH.tipBelow, 0),
    index: at(-2, -6),           // pad on the top of the barrel
    thumb: at(-12, 9),           // pad on the far side, a little above the index
    middle: at(17, -9),          // supports from below and behind
  };
}

const INKH = '#24140F';
/** a tapered capsule from p1 (radius r1) to p2 (radius r2), outer tangents joined by arcs */
const capsule = (x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) => {
  const dx = x2 - x1, dy = y2 - y1, L = Math.max(0.01, Math.hypot(dx, dy));
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const s = Math.max(-0.95, Math.min(0.95, (r1 - r2) / L)), c = Math.sqrt(1 - s * s);
  const a1 = [x1 + r1 * (nx * c + ux * s), y1 + r1 * (ny * c + uy * s)], a2 = [x2 + r2 * (nx * c + ux * s), y2 + r2 * (ny * c + uy * s)];
  const b1 = [x1 + r1 * (-nx * c + ux * s), y1 + r1 * (-ny * c + uy * s)], b2 = [x2 + r2 * (-nx * c + ux * s), y2 + r2 * (-ny * c + uy * s)];
  return `M${a1[0]},${a1[1]} L${a2[0]},${a2[1]} A${r2},${r2} 0 0 0 ${b2[0]},${b2[1]} L${b1[0]},${b1[1]} A${r1},${r1} 0 1 0 ${a1[0]},${a1[1]}Z`;
};
/** chain of joints from a base point: lengths, absolute angles (deg), radii at each joint (n + 1) */
const chain = (x: number, y: number, lens: number[], angs: number[]): [number, number][] => {
  const pts: [number, number][] = [[x, y]];
  lens.forEach((l, i) => { const [px, py] = pts[i]; const a = (angs[i] * Math.PI) / 180; pts.push([px + l * Math.cos(a), py + l * Math.sin(a)]); });
  return pts;
};
const Digit: React.FC<{pts: [number, number][]; r: number[]; skin: string; shade: string; hi: string; nail?: boolean}> = ({pts, r, skin, shade, hi, nail = true}) => (
  <g>
    {pts.slice(0, -1).map((p, i) => <path key={`f${i}`} d={capsule(p[0], p[1], r[i], pts[i + 1][0], pts[i + 1][1], r[i + 1])} fill={skin} stroke={INKH} strokeWidth={2.6} strokeLinejoin="round" />)}
    {/* knuckle creases and shading at each inner joint */}
    {pts.slice(1, -1).map((p, i) => {
      const a = Math.atan2(pts[i + 2][1] - pts[i][1], pts[i + 2][0] - pts[i][0]) + Math.PI / 2;
      const rr = r[i + 1] * 0.62;
      return <g key={`k${i}`}>
        <path d={`M${p[0] - rr * Math.cos(a)},${p[1] - rr * Math.sin(a)} Q${p[0] + 3},${p[1] + 1} ${p[0] + rr * Math.cos(a)},${p[1] + rr * Math.sin(a)}`} stroke={INKH} strokeWidth={1.4} fill="none" opacity={0.55} />
      </g>;
    })}
    {/* rim light along the upper edge */}
    {pts.slice(0, -1).map((p, i) => <path key={`h${i}`} d={`M${p[0]},${p[1] - r[i] * 0.55} L${pts[i + 1][0]},${pts[i + 1][1] - r[i + 1] * 0.55}`} stroke={hi} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />)}
    {nail && (() => {
      const n = pts.length - 1, p = pts[n], q = pts[n - 1];
      const a = (Math.atan2(p[1] - q[1], p[0] - q[0]) * 180) / Math.PI;
      return <ellipse cx={p[0] - (p[0] - q[0]) * 0.18} cy={p[1] - (p[1] - q[1]) * 0.18 - r[n] * 0.2} rx={r[n] * 0.62} ry={r[n] * 0.42} fill="#F4D3BE" stroke={INKH} strokeWidth={1.4} transform={`rotate(${a} ${p[0]} ${p[1]})`} />;
    })()}
  </g>
);
/**
 * GRIP 'tripod' (2026-12-25 round 2, Ep1225 panel: the pinch hand read as a fist of sausage fingers at close range). THE TEACHER'S HAND: a right hand in a tripod writing grip, origin at the pen TIP. Tapered digits built
 * from capsules with joint creases, knuckle shading and a rim light; the index rides the pen, the thumb opposes it behind,
 * middle finger under, ring and little finger curled into the palm. A tapered oatmeal knit forearm with a ribbed cuff runs
 * off frame. `angle` turns the whole hand about the tip (default puts the hand to the right of and below the tip, so a card's
 * lines stay clear); `write` 0..1 flexes index and thumb and rolls the wrist. Children are the pen, drawn tip-down at 0,0 as for 'pinch'.
 */
const TripodHand: React.FC<{f: number; x: number; y: number; s: number; rot: number; write: number; armLen: number; skin: string; sleeve: string; cuff: string; children?: React.ReactNode; seed: number}> =
({f, x, y, s, rot, write, armLen, skin: skinIn, sleeve, cuff, children, seed}) => {
  const ph = (f / 30) * Math.PI * 2 * 2.1;
  const fl = write * 5 * Math.sin(ph), th = write * 4 * Math.sin(ph + 0.9), roll = write * 1.6 * Math.sin(ph - 0.5);
  const tk = tones(skinIn);
  const skin = tk.base, shade = tk.shade, hi = tk.key;
  const idle = 1.2 * Math.sin(f / 23 + seed), bob = 1.5 * Math.sin(f / 31 + seed);
  const index = chain(116, -104, [40, 30, 24], [160 + fl * 0.4, 132 + fl, 112 + fl * 1.2]);
  const thumb = chain(152, -34, [44, 34, 26], [172 - th * 0.3, 200 - th, 224 - th * 1.2]);
  const middle = chain(114, -78, [34, 28, 22], [150 + fl * 0.3, 118 + fl * 0.6, 92 + fl * 0.6]);
  const ring = chain(116, -54, [28, 22, 16], [128, 96, 64]);
  const pinky = chain(120, -32, [22, 17, 12], [112, 82, 52]);
  const wx = 204, wy = -62, aa = (-6 * Math.PI) / 180;
  const ax = Math.cos(aa), ay = Math.sin(aa), nx = -ay, ny = ax;
  const P = (t: number, w: number) => `${wx + ax * t + nx * w},${wy + ay * t + ny * w}`;
  return (
    <g transform={`translate(${x} ${y + bob}) rotate(${rot + roll + idle * (1 - write)}) scale(${s})`}>
      {/* contact shadow of hand and arm on the card/wall */}
      <path d={`M60,-60 L${wx + armLen},${wy - 40} L${wx + armLen},${wy + 120} L120,40Z`} fill="#000" opacity={0.12} transform="translate(14 18)" />
      {/* the forearm: tapered knit sleeve, wrist to off frame */}
      <path d={`M${P(40, -40)} L${P(armLen, -62)} L${P(armLen, 70)} L${P(40, 44)}Z`} fill={sleeve} stroke={INKH} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${P(40, 22)} L${P(armLen, 48)} L${P(armLen, 70)} L${P(40, 44)}Z`} fill={cuff} opacity={0.6} />
      {Array.from({length: 7}).map((_, i) => <path key={i} d={`M${P(110 + i * 90, -48 - i * 2)} q12,${40 + i} 2,${92 + i * 4}`} stroke={cuff} strokeWidth={2.2} fill="none" opacity={0.8} />)}
      {Array.from({length: 3}).map((_, i) => <path key={`c${i}`} d={`M${P(140 + i * 200, -20)} c30,-8 60,8 90,0`} stroke="#E6DCC9" strokeWidth={3} fill="none" opacity={0.7} />)}
      {/* ribbed cuff */}
      <path d={`M${P(0, -44)} L${P(48, -46)} L${P(48, 50)} L${P(0, 48)}Z`} fill={cuff} stroke={INKH} strokeWidth={3.5} strokeLinejoin="round" />
      {Array.from({length: 7}).map((_, i) => <line key={`r${i}`} x1={wx + ax * (6 + i * 6.5) + nx * -42} y1={wy + ay * (6 + i * 6.5) + ny * -42} x2={wx + ax * (6 + i * 6.5) + nx * 46} y2={wy + ay * (6 + i * 6.5) + ny * 46} stroke="#8A7C64" strokeWidth={1.8} />)}
      {/* curled little and ring fingers, then the back of the hand */}
      <Digit pts={pinky} r={[11.5, 10.5, 9.5, 8.5]} skin={skin} shade={shade} hi={hi} nail={false} />
      <Digit pts={ring} r={[13, 12, 11, 10]} skin={skin} shade={shade} hi={hi} nail={false} />
      <path d={`M108,-118 C140,-122 178,-114 206,-102 L212,-24 C186,-14 150,-12 120,-18 C108,-40 102,-90 108,-118Z`} fill={skin} stroke={INKH} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M122,-20 C150,-14 184,-16 210,-26 L209,-46 C182,-36 150,-34 124,-38Z`} fill={shade} opacity={0.45} />
      <path d={`M114,-112 C146,-116 176,-110 200,-98`} stroke={hi} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.85} />
      {[[-104], [-78], [-54]].map(([ky], i) => <path key={`tn${i}`} d={`M${126},${ky + 2} Q160,${ky + 4 + i * 6} ${196},${-90 + i * 18}`} stroke={shade} strokeWidth={2} fill="none" opacity={0.45} />)}
      <Digit pts={middle} r={[14, 13, 12, 11]} skin={skin} shade={shade} hi={hi} />
      {/* the thumb opposes the pen from behind */}
      <Digit pts={thumb} r={[19, 15.5, 13.5, 12]} skin={skin} shade={shade} hi={hi} />
      {/* the pen, tip at the origin, resting in the web */}
      <g transform={`rotate(${40 + fl * 0.15})`}>{children}</g>
      {/* the index rides on top of the pen */}
      <Digit pts={index} r={[14.5, 13.5, 12.5, 11.5]} skin={skin} shade={shade} hi={hi} />
    </g>
  );
};


export const Hand: React.FC<HandProps> = (props) => (
  <GloveCtx.Provider value={props.glove ?? null}><HandBody {...props} /></GloveCtx.Provider>
);

/** the stitched seam across the back of a gloved hand and its hem at the wrist (main and pinch grips) */
const GloveBack: React.FC<{c: string; tb: V}> = ({c, tb}) => (
  <g fill="none" strokeLinecap="round">
    <path d={`M ${WRIST[0] + 18} ${WRIST[1] + 32} C ${WRIST[0] + 26} -150 ${KNUCKLES[2][0] - 2} -132 ${KNUCKLES[2][0] + 2} ${KNUCKLES[2][1] - 8}`} stroke={c} strokeWidth={1.8} strokeDasharray="5 4" opacity={0.9} />
    <path d={`M ${tb[0] + 2} ${tb[1] + 6} Q ${WRIST[0] + 10} ${WRIST[1] + 14} ${WRIST[0] + 40} ${WRIST[1] + 22}`} stroke={c} strokeWidth={1.8} strokeDasharray="5 4" opacity={0.9} />
    {KNUCKLES.slice(0, 3).map((k, i) => <path key={i} d={`M ${k[0] - 2} ${k[1] - 6} q 6 ${8 + i} 0 ${14 + i}`} stroke="#000" strokeWidth={2.2} opacity={0.22} />)}
  </g>
);

const HandBody: React.FC<HandProps> = ({
  f, x, y, s = 1, angle = 0, cues = [], fps = 30, strength = 1, grip = 'tool', curl, press = 0,
  gain = 1, seed = 0, skin = '#C98E6A', sleeve = '#5E6E7A', cuff, ink = '#15161D', arm = 300,
  side = 1, shadow = true, children, write = 0, detent = 0, knit = false, fold = false, rimColor = '#C9D2D6', raise = 0,
}) => {
  const glove = React.useContext(GloveCtx);
  if (grip === 'tripod') {
    return <TripodHand f={f} x={x} y={y} s={s} rot={angle} write={write} armLen={arm} skin={skin} sleeve={sleeve} cuff={cuff || sleeve} seed={seed}>{children}</TripodHand>;
  }
  if (grip === 'palm') {
    return <PalmHand {...{f, x, y, s, angle, cues, fps, strength, curl, press, gain, seed, skin, sleeve, cuff, ink, arm, side, shadow, fold, rimColor}} />;
  }
  if (grip === 'thumb') {
    return <ThumbHand {...{f, x, y, s, angle, cues, fps, strength, curl, press, gain, seed, skin, sleeve, cuff, ink, arm, side, shadow, detent, fold, rimColor}}>{children}</ThumbHand>;
  }
  const act = handAction(f, cues, fps, strength);
  const hold = handHold(f, seed, act.phase >= 0 && act.phase <= 1 ? gain * 0.3 : gain, fps);
  const pr = clamp01(act.press + press);
  const tk = tones(skin);
  const tSleeve = tones(sleeve);
  const tCuff = tones(cuff || tSleeve.key);
  const back: Tones = {key: tk.base, base: tk.core, core: tk.shade, shade: tk.shade};
  const point = grip === 'point';
  const baseCurl = curl ?? (point ? 1 : 0.8);
  const inkW = 4;

  // finger kinematics: proximal turns at the knuckle, distal at the middle joint
  const fingers = KNUCKLES.map((k, i) => {
    const extended = point && i === 0;
    const c = extended ? clamp01(0.05 + act.curl * 0.3 + hold.ripple(i) * 0.3) : clamp01(baseCurl + act.curl + hold.ripple(i));
    const rz = extended ? Math.max(0, Math.min(1, raise)) : 0;
    const a1 = extended ? POINT_DEG - 16 * rz : 186 - 34 * c;
    const a2 = a1 - (extended ? 10 + 25 * c - 14 * rz : 30 + 95 * c);
    const l1 = extended ? L1[i] * POINT_LEN : L1[i], l2 = extended ? L2[i] * POINT_LEN : L2[i];
    const j = add(k, dir(a1, l1));
    const tip = add(j, dir(a2, l2));
    return {k, a1, a2, j, tip, i, l1, l2};
  });

  // grip 'point' puts the index fingertip on the work point
  // taken from the REST pose, so the wrist and the strike move the fingertip rather than being cancelled
  const restTip = add(add(KNUCKLES[0], dir(POINT_DEG, L1[0] * POINT_LEN)), dir(POINT_DEG - 10 - 25 * 0.05, L2[0] * POINT_LEN));
  const pinch = grip === 'pinch';
  const pin = pinch ? pinchPose(f, write, seed, fps) : null;
  const pinRest = pinch ? pinchPose(0, 0) : null;
  const shift: V = point ? [-restTip[0], -restTip[1]] : pinRest ? [-pinRest.tip[0], -pinRest.tip[1]] : [0, 0];
  const thumbC = clamp01(baseCurl * 0.8 + act.curl * 0.8);
  const tb: V = [12, -176];
  const ta1 = 168 - 24 * thumbC;
  const tj = add(tb, dir(ta1, 30));
  const ta2 = ta1 - 20 - 40 * thumbC;

  const wristDeg = act.wrist + hold.wrist + (pin ? pin.roll : 0);
  const lift = act.lift + hold.lift;
  const sq = pr * 0.05;

  const palm = `M ${tb[0] - 4} ${tb[1] - 6} C ${tb[0] + 6} ${WRIST[1] - 6} ${WRIST[0] + 34} ${WRIST[1] - 2} ${WRIST[0] + 40} ${WRIST[1] + 26}
    C ${WRIST[0] + 50} -140 ${WRIST[0] + 46} -100 ${KNUCKLES[3][0] + 14} -78 C ${KNUCKLES[3][0] + 4} -70 ${KNUCKLES[3][0] - 10} -74 ${KNUCKLES[3][0] - 8} -86
    L ${KNUCKLES[0][0] - 10} -156 C ${KNUCKLES[0][0] - 14} -166 ${tb[0] - 2} -168 ${tb[0] - 4} ${tb[1] - 6} Z`;

  return (
    <g transform={`translate(${x} ${y}) scale(${s * side} ${s}) rotate(${angle})`}>
      {shadow && <ContactShadow cx={4} cy={4} rx={20 + 10 * pr} ry={5 + 2 * pr} opacity={0.18 + 0.22 * pr - Math.min(0.12, Math.max(0, -lift) * 0.004)} />}
      <g transform={`translate(${shift[0].toFixed(2)} ${(shift[1] + lift).toFixed(2)})`}>
        {/* forearm and sleeve: they ride the lift but not the wrist turn */}
        {arm > 0 && (() => {
          // the forearm leaves up and to the right of the grip, 28 degrees off the tool, so a held
          // tool clears it; widths are taken square to the arm
          const ax = Math.sin(rad(28)), ay = -Math.cos(rad(28));
          const nx = -ay, ny = ax;
          const W0: V = [WRIST[0] + 4, WRIST[1] + 4];
          const C0: V = [W0[0] + ax * 14, W0[1] + ay * 14];
          const E: V = [W0[0] + ax * arm, W0[1] + ay * arm];
          const q = (p: V, w: number): string => `${(p[0] + nx * w).toFixed(1)} ${(p[1] + ny * w).toFixed(1)}`;
          const cuffLen = knit ? 38 : 20;
          const at = (d: number): V => [C0[0] + ax * d, C0[1] + ay * d];
          return (
            <g>
              {knit && <path d={`M ${q(C0, -38)} L ${q(E, -50)} L ${q(E, 50)} L ${q(C0, 38)} Z`} fill="#000" opacity={0.2} transform="translate(18 22)" />}
              <path d={`M ${q(W0, -30)} L ${q(E, -40)} L ${q(E, 40)} L ${q(W0, 30)} Z`} fill={tk.core} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
              <path d={`M ${q(C0, -38)} L ${q(E, -50)} L ${q(E, 50)} L ${q(C0, 38)} Z`} fill={tSleeve.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
              <path d={`M ${q([C0[0] + ax * 12, C0[1] + ay * 12], -26)} L ${q(E, -34)}`} stroke={tSleeve.key} strokeWidth={10} opacity={0.7} />
              <path d={`M ${q([C0[0] + ax * 12, C0[1] + ay * 12], 26)} L ${q(E, 36)}`} stroke={tSleeve.shade} strokeWidth={12} opacity={0.8} />
            {fold && (
              <g>
                {/* the lit rim along the sleeve's upper edge, then two soft fold creases across it */}
                <path d={`M ${q([C0[0] + ax * 10, C0[1] + ay * 10], -39)} L ${q(E, -49)}`} stroke={rimColor} strokeWidth={4} opacity={0.85} strokeLinecap="round" />
                {[0.22, 0.4].map((u, i) => {
                  const m: V = [C0[0] + ax * arm * u, C0[1] + ay * arm * u];
                  const m2: V = [m[0] + ax * 26, m[1] + ay * 26];
                  return (
                    <g key={i}>
                      <path d={`M ${q(m, -40)} Q ${q(m2, 0)} ${q(m, 42)}`} stroke={tSleeve.shade} strokeWidth={9} fill="none" opacity={0.75} strokeLinecap="round" />
                      <path d={`M ${q([m[0] - ax * 6, m[1] - ay * 6], -36)} Q ${q([m2[0] - ax * 6, m2[1] - ay * 6], 0)} ${q([m[0] - ax * 6, m[1] - ay * 6], 20)}`} stroke={tSleeve.key} strokeWidth={4} fill="none" opacity={0.6} strokeLinecap="round" />
                    </g>
                  );
                })}
              </g>
            )}
              {[70, 140].map((dd) => {
                const m: V = [W0[0] + ax * dd, W0[1] + ay * dd];
                return <path key={dd} d={`M ${q(m, -18)} Q ${q([m[0] - ax * 8, m[1] - ay * 8], 0)} ${q(m, 22)}`} stroke={tSleeve.shade} strokeWidth={3} fill="none" />;
              })}
              {knit && [-30, -20, -10, 0, 10, 20, 30].map((w) => (
                <path key={`r${w}`} d={`M ${q(at(cuffLen + 4), w)} L ${q(E, w * 1.3)}`} stroke={tSleeve.shade} strokeWidth={2.2} opacity={0.42} />
              ))}
              {knit && Array.from({length: 46}).map((_, i) => {
                const d = cuffLen + 10 + ((i * 53) % Math.max(40, arm - cuffLen - 20));
                const w = (((i * 37) % 70) - 35) * (1 + d / Math.max(1, arm) * 0.3);
                const pt = q(at(d), w).split(' ');
                return <circle key={`h${i}`} cx={pt[0]} cy={pt[1]} r={2.2} fill={i % 3 ? tSleeve.key : tSleeve.shade} opacity={0.55} />;
              })}
              <path d={`M ${q(C0, -42)} L ${q(C0, 42)} L ${q(at(cuffLen), 44)} L ${q(at(cuffLen), -44)} Z`}
                fill={tCuff.base} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
              {knit && [-32, -24, -16, -8, 0, 8, 16, 24, 32].map((w) => (
                <path key={`c${w}`} d={`M ${q(at(3), w)} L ${q(at(cuffLen - 3), w)}`} stroke={tCuff.shade} strokeWidth={2.6} opacity={0.7} />
              ))}
              <path d={`M ${q([C0[0] + ax * 6, C0[1] + ay * 6], -34)} L ${q([C0[0] + ax * 6, C0[1] + ay * 6], 34)}`} stroke={tCuff.key} strokeWidth={5} opacity={0.8} />
              {glove && <path d={`M ${q([W0[0] - ax * 6, W0[1] - ay * 6], -28)} L ${q([W0[0] - ax * 6, W0[1] - ay * 6], 28)}`} stroke="#000" strokeWidth={12} opacity={0.2} strokeLinecap="round" />}
            </g>
          );
        })()}
        {/* everything below turns about the wrist */}
        <g transform={`rotate(${wristDeg.toFixed(2)} ${WRIST[0]} ${WRIST[1]})`}>
          {pin ? (() => {
            // GRIP 'pinch': tucked ring and pinky, the supporting middle finger, the palm, the pen in the
            // web, then the thumb and the index over the barrel. Each reaching digit closes on its
            // contact by IK, so the grip follows the pen through the writing cycle and the strike.
            const tight = clamp01(0.5 + act.curl);
            const tuck = (i: number) => {
              const c = clamp01(0.95 + act.curl * 0.3 + hold.ripple(i) * 0.5);
              const a1 = 186 - 34 * c, a2 = a1 - (30 + 95 * c);
              const j = add(KNUCKLES[i], dir(a1, L1[i]));
              return {i, k: KNUCKLES[i], a1, a2, j, l1: L1[i], l2: L2[i]};
            };
            const reach = (i: number, target: V) => {
              const [a1, a2] = ik2(KNUCKLES[i], L1[i], L2[i], target, -1);
              return {i, k: KNUCKLES[i], a1, a2, j: add(KNUCKLES[i], dir(a1, L1[i])), l1: L1[i], l2: L2[i]};
            };
            const squeeze = (p: V, toward: V, by: number): V => [p[0] + (toward[0] - p[0]) * by, p[1] + (toward[1] - p[1]) * by];
            const idx = reach(0, squeeze(pin.index, pin.thumb, 0.08 * tight));
            const mid = reach(1, pin.middle);
            const [t1, t2] = ik2(tb, PINCH.thumbLen[0], PINCH.thumbLen[1], squeeze(pin.thumb, pin.index, 0.08 * tight), 1);
            const tJ = add(tb, dir(t1, PINCH.thumbLen[0]));
            const digit = (g: {i: number; k: V; a1: number; a2: number; j: V; l1: number; l2: number}) => (
              <g key={`p${g.i}`}>
                <Segment p={g.k} deg={g.a1} len={g.l1} w={FW[g.i]} t={tk} ink={ink} inkW={inkW} crease={false} />
                <Segment p={g.j} deg={g.a2} len={g.l2} w={FW[g.i] - 2} t={tk} ink={ink} inkW={inkW} nail />
                <circle cx={g.k[0]} cy={g.k[1]} r={FW[g.i] * 0.32} fill={tk.key} opacity={0.75} />
              </g>
            );
            return (
              <g data-grip="pinch">
                {[3, 2, 1].map((i) => (
                  <g key={`b${i}`} opacity={0.95}>
                    <Segment p={add(KNUCKLES[i], [4, 3])} deg={tuck(i).a1} len={L1[i] * 0.6} w={FW[i]} t={back} ink={ink} inkW={inkW - 1} crease={false} />
                  </g>
                ))}
                <g transform={`translate(${WRIST[0]} ${WRIST[1]}) scale(${1 + sq} ${1 - sq}) translate(${-WRIST[0]} ${-WRIST[1]})`}>
                  <path d={palm} fill={tk.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
                  <path d={`M ${WRIST[0] + 30} ${WRIST[1] + 28} C ${WRIST[0] + 38} -140 ${WRIST[0] + 34} -104 ${KNUCKLES[3][0] + 8} -84`} stroke={tk.core} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.85} />
                  <path d={`M ${tb[0] + 6} ${tb[1] - 4} C ${WRIST[0] + 4} ${WRIST[1] + 4} ${WRIST[0] + 22} ${WRIST[1] + 8} ${WRIST[0] + 28} ${WRIST[1] + 30}`} stroke={tk.key} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.9} />
                  {KNUCKLES.map((k, i) => <path key={`t${i}`} d={`M ${WRIST[0] + 10 + i * 4} ${WRIST[1] + 18 + i * 2} L ${k[0] + 4} ${k[1] - 4}`} stroke={tk.core} strokeWidth={2.5} opacity={0.55} fill="none" />)}
                  {glove && <GloveBack c={glove} tb={tb} />}
                </g>
                {digit(tuck(3))}
                {digit(tuck(2))}
                {digit(mid)}
                <g data-pen-tip={`${pin.tip[0].toFixed(2)} ${(pin.tip[1] + pr * 2).toFixed(2)}`}
                  transform={`translate(${pin.tip[0].toFixed(2)} ${(pin.tip[1] + pr * 2).toFixed(2)}) rotate(${pin.lean.toFixed(2)})`}>{children}</g>
                {/* the thumb pad presses the barrel from the far side, with its pad shade where it meets the pen */}
                <Segment p={tb} deg={t1} len={PINCH.thumbLen[0]} w={24} t={tk} ink={ink} inkW={inkW} crease={false} />
                <Segment p={tJ} deg={t2} len={PINCH.thumbLen[1]} w={21} t={tk} ink={ink} inkW={inkW} nail />
                {digit(idx)}
              </g>
            );
          })() : (
          <g>
            {!point && <g transform={`translate(0 ${(pr * 2).toFixed(2)})`}>{children}</g>}
            {/* the far fingers' backs, seen past the palm */}
            {fingers.slice(1).reverse().map((g) => (
              <g key={`b${g.i}`} opacity={0.95}>
                <Segment p={add(g.k, [4, 3])} deg={g.a1} len={L1[g.i] * 0.6} w={FW[g.i]} t={back} ink={ink} inkW={inkW - 1} crease={false} />
              </g>
            ))}
            {/* palm, squashing on the press */}
            <g transform={`translate(${WRIST[0]} ${WRIST[1]}) scale(${1 + sq} ${1 - sq}) translate(${-WRIST[0]} ${-WRIST[1]})`}>
              <path d={palm} fill={tk.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
              <path d={`M ${WRIST[0] + 30} ${WRIST[1] + 28} C ${WRIST[0] + 38} -140 ${WRIST[0] + 34} -104 ${KNUCKLES[3][0] + 8} -84`} stroke={tk.core} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.85} />
              <path d={`M ${tb[0] + 6} ${tb[1] - 4} C ${WRIST[0] + 4} ${WRIST[1] + 4} ${WRIST[0] + 22} ${WRIST[1] + 8} ${WRIST[0] + 28} ${WRIST[1] + 30}`} stroke={tk.key} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.9} />
              {/* tendons and the knuckle ridge */}
              {KNUCKLES.map((k, i) => <path key={`t${i}`} d={`M ${WRIST[0] + 10 + i * 4} ${WRIST[1] + 18 + i * 2} L ${k[0] + 4} ${k[1] - 4}`} stroke={tk.core} strokeWidth={2.5} opacity={0.55} fill="none" />)}
                  {glove && <GloveBack c={glove} tb={tb} />}
            </g>
            {/* thumb, two segments over the grip */}
            <Segment p={tb} deg={ta1} len={30} w={24} t={tk} ink={ink} inkW={inkW} crease={false} />
            <Segment p={tj} deg={ta2} len={24} w={21} t={tk} ink={ink} inkW={inkW} nail />
            {/* the fingers, pinky first so the index sits on top */}
            {fingers.slice().reverse().map((g) => (
              <g key={`f${g.i}`}>
                <Segment p={g.k} deg={g.a1} len={g.l1} w={FW[g.i]} t={tk} ink={ink} inkW={inkW} crease={false} />
                <Segment p={g.j} deg={g.a2} len={g.l2} w={FW[g.i] - 2} t={tk} ink={ink} inkW={inkW} nail />
                <circle cx={g.k[0]} cy={g.k[1]} r={FW[g.i] * 0.32} fill={tk.key} opacity={0.75} />
              </g>
            ))}
          </g>
          )}
        </g>
      </g>
    </g>
  );
};


/**
 * grip 'palm' (2026-12-29, "Nothing To Lean On"): a FLAT HAND RESTING ON A SURFACE, seen from the side, the
 * steadying hand on a beam or a rail. Origin = the middle of the palm's contact on the surface (y 0 is the
 * surface); the fingers lie out toward -x with their tips curling down onto it, the thumb in front, the
 * forearm leaving up and to +x at 25 degrees. Between cues `handHold` breathes it (the heel lifts, the fingers
 * ripple); a cue runs the lib strike envelope as ONE soft lift-and-press (the catch), `press` 0..1 squashes the
 * palm onto the surface. `side={-1}` mirrors it (fingers toward +x). Fold creases and a rim with `fold`.
 */
const PalmHand: React.FC<Omit<HandProps, 'grip' | 'write' | 'detent' | 'children'>> = ({
  f, x, y, s = 1, angle = 0, cues = [], fps = 30, strength = 1, curl, press = 0, gain = 1, seed = 0,
  skin = '#C98E6A', sleeve = '#5E6E7A', cuff, ink = '#15161D', arm = 300, side = 1, shadow = true, fold = false, rimColor = '#C9D2D6',
}) => {
  const glove = React.useContext(GloveCtx);
  const act = handAction(f, cues, fps, strength * 0.6);
  const hold = handHold(f, seed, act.phase >= 0 && act.phase <= 1 ? gain * 0.3 : gain, fps);
  const pr = clamp01(act.press + press);
  const tk = tones(skin), tS = tones(sleeve), tC = tones(cuff || tS.key);
  const inkW = 4;
  const lift = Math.min(0, act.lift) * 1.1 + hold.lift * 0.35;   // negative = up
  const heel = -Math.abs(hold.wrist) * 0.6 - pr * -2;
  const c0 = curl ?? 0.25;
  const sq = pr * 0.06;
  // knuckles stacked in depth: far finger highest and shortest, near finger lowest
  const KN: V[] = [[-46, -60], [-50, -46], [-50, -31], [-44, -17]];
  const LA = [44, 52, 50, 40], LB = [36, 40, 38, 30], FWp = [19, 21, 21, 18];
  const W0: V = [74, -44];
  const ax = Math.cos(rad(-25)), ay = Math.sin(rad(-25));
  const nx = -ay, ny = ax;
  const C0: V = [W0[0] + ax * 16, W0[1] + ay * 16];
  const E: V = [W0[0] + ax * arm, W0[1] + ay * arm];
  const q = (p: V, w: number): string => `${(p[0] + nx * w).toFixed(1)} ${(p[1] + ny * w).toFixed(1)}`;
  const palmD = `M -52 -70 C -20 -80 50 -78 80 -66 C 98 -56 100 -26 88 -8 C 60 2 -10 2 -46 -4 C -60 -18 -62 -52 -52 -70 Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * side} ${s}) rotate(${angle})`} data-grip="palm">
      {shadow && <ContactShadow cx={0} cy={4} rx={90 + 10 * pr} ry={9} opacity={0.18 + 0.2 * pr + Math.max(-0.12, lift * 0.006)} />}
      <g transform={`translate(0 ${lift.toFixed(2)})`}>
        {arm > 0 && (
          <g>
            <path d={`M ${q(W0, -26)} L ${q(E, -38)} L ${q(E, 38)} L ${q(W0, 26)} Z`} fill={tk.core} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
            <path d={`M ${q(C0, -36)} L ${q(E, -48)} L ${q(E, 48)} L ${q(C0, 36)} Z`} fill={tS.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
            <path d={`M ${q([C0[0] + ax * 14, C0[1] + ay * 14], -24)} L ${q(E, -34)}`} stroke={tS.key} strokeWidth={10} opacity={0.7} />
            <path d={`M ${q([C0[0] + ax * 14, C0[1] + ay * 14], 24)} L ${q(E, 36)}`} stroke={tS.shade} strokeWidth={12} opacity={0.8} />
            {fold && [70, 130].map((t) => {
              const P: V = [C0[0] + ax * t, C0[1] + ay * t];
              return <path key={t} d={`M ${q(P, -36)} Q ${q([P[0] + ax * 12, P[1] + ay * 12], 0)} ${q(P, 36)}`} fill="none" stroke={tS.shade} strokeWidth={4} opacity={0.85} />;
            })}
            {fold && <path d={`M ${q([C0[0] + ax * 24, C0[1] + ay * 24], -40)} L ${q(E, -50)}`} stroke={rimColor} strokeWidth={4} opacity={0.9} />}
            <path d={`M ${q(C0, -40)} L ${q(C0, 40)} L ${q([C0[0] + ax * 22, C0[1] + ay * 22], 42)} L ${q([C0[0] + ax * 22, C0[1] + ay * 22], -42)} Z`}
              fill={tC.base} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
          </g>
        )}
        <g transform={`rotate(${heel.toFixed(2)} -40 0) translate(0 ${(-sq * 40).toFixed(2)}) scale(${1 + sq} ${1 - sq})`}>
          {/* the far fingers behind the palm, then the palm, then the near fingers and the thumb */}
          {KN.map((k, i) => {
            const c = clamp01(c0 + hold.ripple(i) * 1.2 - pr * 0.15 + (act.phase >= 0 && act.phase < 1 ? 0.15 : 0));
            const a1 = 176 - 6 * i - 10 * c, a2 = a1 - 24 - 40 * c;
            const j = add(k, dir(a1, LA[i]));
            const t = i < 2 ? {key: tk.base, base: tk.core, core: tk.shade, shade: tk.shade} : tk;
            return (
              <g key={i}>
                <Segment p={k} deg={a1} len={LA[i]} w={FWp[i]} t={t} ink={ink} inkW={inkW - 1} />
                <Segment p={j} deg={a2} len={LB[i]} w={FWp[i] - 3} t={t} ink={ink} inkW={inkW - 1} nail={i >= 2} />
              </g>
            );
          })}
          <path d={palmD} fill={tk.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
          <path d="M -40 -66 C 0 -74 50 -72 78 -62" stroke={tk.key} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.85} />
          <path d="M -40 -12 C 0 -6 50 -6 84 -14" stroke={tk.core} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.8} />
          {glove && (
            <g fill="none" strokeLinecap="round">
              <path d="M -34 -42 C 4 -50 46 -48 78 -40" stroke={glove} strokeWidth={1.8} strokeDasharray="5 4" opacity={0.9} />
              <path d="M 70 -66 C 76 -50 78 -30 76 -14" stroke={glove} strokeWidth={1.8} strokeDasharray="5 4" opacity={0.9} />
              <path d="M 84 -70 C 92 -48 94 -28 90 -8" stroke="#000" strokeWidth={10} opacity={0.18} />
            </g>
          )}
          {[-34, -18, -2].map((yy, i) => <path key={i} d={`M -44 ${yy - 30} q 8 4 16 0`} stroke={tk.shade} strokeWidth={2.5} fill="none" opacity={0.7} />)}
          <g>
            <Segment p={[4, -12]} deg={168} len={40} w={24} t={tk} ink={ink} inkW={inkW} crease={false} />
            <Segment p={[-36, -4]} deg={176} len={30} w={21} t={tk} ink={ink} inkW={inkW} nail />
          </g>
        </g>
      </g>
    </g>
  );
};

/** grip 'thumb': the hand holds the device from behind and the thumb pad works the point at 0,0 */
const ThumbHand: React.FC<Omit<HandProps, 'grip' | 'write'>> = ({
  f, x, y, s = 1, angle = 0, cues = [], fps = 30, strength = 1, curl, press = 0, gain = 1, seed = 0,
  skin = '#C98E6A', sleeve = '#5E6E7A', cuff, ink = '#15161D', arm = 300, side = 1, shadow = true, detent = 0, children,
  fold = false, rimColor = '#C9D2D6',
}) => {
  const act = handAction(f, cues, fps, strength * 0.5);
  const hold = handHold(f, seed, act.phase >= 0 && act.phase <= 1 ? gain * 0.3 : gain, fps);
  const dt = thumbDetent(f, detent, fps, seed);
  const pr = clamp01(act.press + press + dt.press);
  const tk = tones(skin);
  const tSleeve = tones(sleeve);
  const tCuff = tones(cuff || tSleeve.key);
  const back: Tones = {key: tk.base, base: tk.core, core: tk.shade, shade: tk.shade};
  const inkW = 4;
  const baseCurl = curl ?? 0.95;
  const tb: V = [12, -176];
  // the thumb pad's target: the rest tip, dragged across, lifted off and dug in by the click and the cue
  const target: V = [THUMB.tip[0] + THUMB.sweep * dt.drag,
    THUMB.tip[1] - THUMB.lift * dt.lift + THUMB.dig * pr + Math.min(0, act.lift) * 0.4];
  const [t1, t2] = ik2(tb, THUMB.len[0], THUMB.len[1], target, 1);
  const tJ = add(tb, dir(t1, THUMB.len[0]));
  const tip = add(tJ, dir(t2, THUMB.len[1]));
  const wristDeg = act.wrist * 0.5 + hold.wrist * 0.6 + THUMB.roll * dt.drag;
  const lift = hold.lift * 0.5;
  const sq = pr * 0.03;
  const W0: V = [WRIST[0] + 4, WRIST[1] + 4];
  const ax = Math.sin(rad(28)), ay = -Math.cos(rad(28));
  const nx = -ay, ny = ax;
  const C0: V = [W0[0] + ax * 14, W0[1] + ay * 14];
  const E: V = [W0[0] + ax * arm, W0[1] + ay * arm];
  const q = (p: V, w: number): string => `${(p[0] + nx * w).toFixed(1)} ${(p[1] + ny * w).toFixed(1)}`;
  const palm = `M ${tb[0] - 4} ${tb[1] - 6} C ${tb[0] + 6} ${WRIST[1] - 6} ${WRIST[0] + 34} ${WRIST[1] - 2} ${WRIST[0] + 40} ${WRIST[1] + 26}
    C ${WRIST[0] + 50} -140 ${WRIST[0] + 46} -100 ${KNUCKLES[3][0] + 14} -78 C ${KNUCKLES[3][0] + 4} -70 ${KNUCKLES[3][0] - 10} -74 ${KNUCKLES[3][0] - 8} -86
    L ${KNUCKLES[0][0] - 10} -156 C ${KNUCKLES[0][0] - 14} -166 ${tb[0] - 2} -168 ${tb[0] - 4} ${tb[1] - 6} Z`;
  // the fingers wrap the device's far edge: tightly curled, their backs seen past the palm, rippling
  const fingers = KNUCKLES.map((k, i) => {
    const c = clamp01(baseCurl + act.curl * 0.5 + hold.ripple(i) * 1.4 + 0.06 * pr);
    const a1 = 186 - 34 * c, a2 = a1 - (30 + 95 * c);
    const j = add(k, dir(a1, L1[i]));
    return {k, a1, a2, j, i};
  });
  return (
    <g transform={`translate(${x} ${y}) scale(${s * side} ${s}) rotate(${angle})`} data-grip="thumb">
      {children}
      {shadow && <ContactShadow cx={0} cy={3} rx={14 + 8 * pr} ry={4 + 2 * pr} opacity={0.14 + 0.26 * pr - 0.1 * dt.lift} />}
      <g transform={`translate(${(-THUMB.tip[0]).toFixed(2)} ${(-THUMB.tip[1] + lift).toFixed(2)})`}>
        {arm > 0 && (
          <g>
            <path d={`M ${q(W0, -30)} L ${q(E, -40)} L ${q(E, 40)} L ${q(W0, 30)} Z`} fill={tk.core} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
            <path d={`M ${q(C0, -38)} L ${q(E, -50)} L ${q(E, 50)} L ${q(C0, 38)} Z`} fill={tSleeve.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
            <path d={`M ${q([C0[0] + ax * 12, C0[1] + ay * 12], -26)} L ${q(E, -34)}`} stroke={tSleeve.key} strokeWidth={10} opacity={0.7} />
            <path d={`M ${q([C0[0] + ax * 12, C0[1] + ay * 12], 26)} L ${q(E, 36)}`} stroke={tSleeve.shade} strokeWidth={12} opacity={0.8} />
            <path d={`M ${q(C0, -42)} L ${q(C0, 42)} L ${q([C0[0] + ax * 20, C0[1] + ay * 20], 44)} L ${q([C0[0] + ax * 20, C0[1] + ay * 20], -44)} Z`}
              fill={tCuff.base} stroke={ink} strokeWidth={inkW} strokeLinejoin="round" />
          </g>
        )}
        <g transform={`rotate(${wristDeg.toFixed(2)} ${WRIST[0]} ${WRIST[1]})`}>
          {fingers.slice().reverse().map((g) => (
            <g key={`b${g.i}`}>
              <Segment p={add(g.k, [4, 3])} deg={g.a1} len={L1[g.i] * 0.7} w={FW[g.i]} t={back} ink={ink} inkW={inkW - 1} crease={false} />
              <Segment p={g.j} deg={g.a2} len={L2[g.i] * 0.8} w={FW[g.i] - 3} t={back} ink={ink} inkW={inkW - 1} />
            </g>
          ))}
          <g transform={`translate(${WRIST[0]} ${WRIST[1]}) scale(${1 + sq} ${1 - sq}) translate(${-WRIST[0]} ${-WRIST[1]})`}>
            <path d={palm} fill={tk.base} stroke={ink} strokeWidth={inkW + 1} strokeLinejoin="round" />
            <path d={`M ${WRIST[0] + 30} ${WRIST[1] + 28} C ${WRIST[0] + 38} -140 ${WRIST[0] + 34} -104 ${KNUCKLES[3][0] + 8} -84`} stroke={tk.core} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.85} />
            <path d={`M ${tb[0] + 6} ${tb[1] - 4} C ${WRIST[0] + 4} ${WRIST[1] + 4} ${WRIST[0] + 22} ${WRIST[1] + 8} ${WRIST[0] + 28} ${WRIST[1] + 30}`} stroke={tk.key} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.9} />
            {/* the thenar pad swells as the thumb pushes */}
            <ellipse cx={tb[0] + 10} cy={tb[1] + 10} rx={16 + 3 * pr} ry={12} fill={tk.core} opacity={0.55} />
          </g>
          <g data-thumb-tip={`${tip[0].toFixed(2)} ${tip[1].toFixed(2)}`}>
            <Segment p={tb} deg={t1} len={THUMB.len[0]} w={25} t={tk} ink={ink} inkW={inkW} crease={false} />
            <Segment p={tJ} deg={t2} len={THUMB.len[1]} w={22} t={tk} ink={ink} inkW={inkW} nail />
            <circle cx={tJ[0]} cy={tJ[1]} r={6} fill={tk.key} opacity={0.7} />
          </g>
        </g>
      </g>
    </g>
  );
};

/** a plain pencil drawn tip-down at the origin, the default tool for a Hand that writes or ticks */
export const HandPencil: React.FC<{color?: string; colorL?: string; ink?: string}> = ({color = '#E0662A', colorL = '#F59060', ink = '#15161D'}) => (
  <g>
    <path d="M 0 0 L -9 -34 L 9 -34 Z" fill="#E7C9A0" stroke={ink} strokeWidth={3} strokeLinejoin="round" />
    <path d="M 0 0 L -3 -11 L 3 -11 Z" fill={color} />
    <rect x={-10} y={-210} width={20} height={178} fill={color} stroke={ink} strokeWidth={4} />
    <path d="M -3 -200 L -3 -40" stroke={colorL} strokeWidth={3} />
  </g>
);
