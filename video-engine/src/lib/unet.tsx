import React from 'react';
import {tones, FormGradient, RimLight, ContactShadow} from './lighting';
import {figureIdle, FigurePose} from './figureidle';
import {MONO, monoW} from './prospect';

/**
 * THE U-NET FAMILY (2026-11-29, "The Map Points").
 *
 * YOO is the shelf's first picture of a U-Net: a knee-to-roof-high playground chute of rolled,
 * CREAM-ENAMELLED steel bent into a U, standing on the bottom of its bend in a little steel cradle.
 * A picture drops into the left mouth, slides DOWN the left arm (seen through three portholes),
 * squeezes through the bend (Yoo's cheeks puff, its two porthole eyes squint), and CLIMBS the right
 * arm, coming out of the right mouth as a map. `pic` 0..1 is that journey. The face lives on the
 * bend: two porthole eyes with marigold pupils, brows, a mouth. Opaque metal, never glass.
 *
 * THE SILVER RULE (art_direction.json): solid pearl SILVER is observed damage only (mined leaves,
 * stands seen under a flight line, the reference sheet's blotches): `SilverBlob`. MODEL output is
 * the same blob as silver HATCHING inside a silver outline, only inside a graded region:
 * `HatchBlob`. Every model detection outside the graded region is a HOLLOW DASHED GREY RING:
 * `PendingRing`. Never a check.
 *
 * Also here: AspenLeaf (round-toothed leaf with silver tunnels that grow with `mine`), AspenStand
 * (faceless aspen trunks with flickering crowns, `silver` 0..1 flecks the crowns), SpruceRow,
 * ForestTile (a satellite postcard square: canopy texture with silver flecks; `blocky` coarsens it,
 * `asMap` turns it into a dark map with hatched blobs), and UN (the colour table).
 */

export const UN = {
  ink: '#14201E',
  enamel: '#F2E9D6', enamelS: '#CFC2A6', enamelD: '#9C8F74', enamelL: '#FFFBF0',
  steel: '#9AA4AD', steelD: '#5E6870', steelL: '#D6DDE2',
  marigold: '#F2A23A', marigoldL: '#FFD07A', marigoldD: '#B5651D',
  silver: '#EEF0FA', silverS: '#B9C3D6', silverD: '#8D97AC',
  spruce: '#1F4A44', spruceD: '#12302B', spruceL: '#2F6A60',
  leaf: '#7FA35A', leafL: '#A9C477', leafD: '#4E6E38',
  bark: '#EDEBE2', barkD: '#B9B6AA',
  magenta: '#C43A7A', magentaD: '#8C2556', magentaL: '#E77AAA',
  pending: '#A7AEB4',
  lime: '#B8E04A', brick: '#C2452D',
  sky: '#BFD6E2', skyHi: '#8DB6CF',
  gravel: '#B9AE98', gravelD: '#8E846F', river: '#6F9AA8',
  plate: '#F4F7F8',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
let UID = 0;
const uid = (s: string) => `${s.replace(/[^a-z0-9]/gi, '')}${(UID++ % 100000).toString(36)}`;

type BeatPose = {skew: number; dip: number; tilt: number; on: boolean};
const NO_POSE: BeatPose = {skew: 0, dip: 0, tilt: 0, on: false};
function beatPose(f: number, seed: number, cues: number[] | undefined, h: number): BeatPose {
  if (!cues || !cues.length) return NO_POSE;
  const p: FigurePose = figureIdle(f, seed, 1, cues);
  const skew = (Math.atan2(p.shift * 2.2 * (h / 300), h) * 180) / Math.PI + p.lean * 0.7;
  return {skew, dip: p.dip * 1.4, tilt: p.headRot * 1.6, on: true};
}

/** a soft irregular blob path around cx,cy */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, n = 12, wob = 0.3): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + wob * (h01(seed, i) - 0.5) * 2;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  let d = `M ${(pts[0][0] + pts[n - 1][0]) / 2} ${(pts[0][1] + pts[n - 1][1]) / 2}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    d += ` Q ${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
  }
  return d + ' Z';
}

/** OBSERVED damage: solid pearl silver with a moving sheen. */
export const SilverBlob: React.FC<{cx: number; cy: number; rx: number; ry?: number; seed?: number; f?: number; p?: number; lit?: number}> =
({cx, cy, rx, ry, seed = 1, f = 0, p = 1, lit = 1}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const r2 = ry ?? rx * 0.7;
  const sheen = 0.35 + 0.35 * Math.sin(f / 9 + seed * 2.1);
  return (
    <g opacity={Math.min(1, k * 1.4)}>
      <path d={blob(cx, cy, rx * (0.6 + 0.4 * k), r2 * (0.6 + 0.4 * k), seed)} fill={UN.silverS} stroke={UN.ink} strokeWidth={2.5} />
      <path d={blob(cx - rx * 0.1, cy - r2 * 0.12, rx * 0.72 * k, r2 * 0.62 * k, seed + 3)} fill={UN.silver} opacity={0.9 * lit} />
      <ellipse cx={cx - rx * 0.28} cy={cy - r2 * 0.3} rx={rx * 0.22} ry={r2 * 0.12} fill="#FFFFFF" opacity={sheen * lit} />
    </g>
  );
};

/** MODEL output inside a graded region: silver hatching inside a silver outline, never a solid fill. */
export const HatchBlob: React.FC<{cx: number; cy: number; rx: number; ry?: number; seed?: number; p?: number; color?: string}> =
({cx, cy, rx, ry, seed = 1, p = 1, color = UN.silver}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const r2 = ry ?? rx * 0.7;
  const id = uid(`hb${seed}`);
  const d = blob(cx, cy, rx, r2, seed);
  const lines = [];
  for (let i = -6; i <= 6; i++) {
    const o = i * Math.max(rx, r2) * 0.22;
    lines.push(<line key={i} x1={cx + o - r2 * 1.4} y1={cy + r2 * 1.4} x2={cx + o + r2 * 1.4} y2={cy - r2 * 1.4} stroke={color} strokeWidth={2.6} />);
  }
  return (
    <g opacity={Math.min(1, k * 1.5)}>
      <clipPath id={id}><path d={d} /></clipPath>
      <g clipPath={`url(#${id})`}>{lines}</g>
      <path d={d} fill="none" stroke={color} strokeWidth={3.5} strokeDasharray={`${400 * k} 400`} />
    </g>
  );
};

/** UNGRADED model detection: a hollow dashed grey ring, no sheen, never silver, never a check. */
export const PendingRing: React.FC<{x: number; y: number; r?: number; f?: number; p?: number; w?: number}> = ({x, y, r = 20, f = 0, p = 1, w = 3.2}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const sc = 0.6 + 0.4 * (1 - Math.exp(-6 * k) * Math.cos(9 * k));
  return (
    <g transform={`translate(${x} ${y}) scale(${sc})`} opacity={Math.min(1, k * 1.6)}>
      <circle r={r} fill="none" stroke={UN.ink} strokeWidth={w + 2.4} opacity={0.35} strokeDasharray={`${r * 0.5} ${r * 0.32}`} strokeDashoffset={-f * 0.4} />
      <circle r={r} fill="none" stroke={UN.pending} strokeWidth={w} strokeDasharray={`${r * 0.5} ${r * 0.32}`} strokeDashoffset={-f * 0.4} />
    </g>
  );
};

/** An aspen leaf: round with a short point, fine round teeth, a long flat petiole. Origin = leaf centre.
 *  mine 0..1 grows the silver serpentine tunnels; turn -1..1 flips it in the breeze (shows sheen). */
export const AspenLeaf: React.FC<{f: number; x: number; y: number; s?: number; mine?: number; turn?: number; seed?: number; rot?: number; larva?: boolean}> =
({f, x, y, s = 1, mine = 0, turn = 0, seed = 1, rot = 0, larva = true}) => {
  const id = uid(`lf${seed}`);
  const tl = tones(UN.leaf);
  const flutter = 3 * Math.sin(f / 13 + seed) + 1.5 * Math.sin(f / 5.3 + seed * 2);
  const sx = Math.cos(turn * Math.PI * 0.45);
  const m = clamp01(mine);
  // outline with fine teeth
  const pts: string[] = [];
  const N = 44;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    const tip = Math.max(0, -Math.sin(a)) ** 6 * 0.22;
    const tooth = i % 2 === 0 ? 1 : 0.965;
    const r = 100 * (1 + tip) * tooth * (a > 0 && a < Math.PI ? 0.96 : 1);
    pts.push(`${(Math.cos(a) * r * 0.92).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  const LEAF = `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
  const tunnel = (sd: number) => {
    let d = `M ${-50 + 20 * h01(sd, 1)} ${40 - 30 * h01(sd, 2)}`;
    let px = -50, py = 40;
    for (let i = 0; i < 7; i++) {
      const nx = px + 18 + 14 * h01(sd, i + 3);
      const ny = py + (i % 2 ? 26 : -30) * (0.7 + 0.5 * h01(sd, i + 9));
      d += ` Q ${(px + nx) / 2 + 10} ${ny + (i % 2 ? 14 : -14)} ${nx} ${ny}`;
      px = nx; py = ny;
    }
    return d;
  };
  const sheen = clamp01(0.4 + 0.6 * Math.abs(turn)) * (0.55 + 0.35 * Math.sin(f / 7 + seed));
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot + flutter}) scale(${s * sx} ${s})`}>
      <defs><FormGradient id={id} t={tl} /><clipPath id={`${id}lc`}><path d={LEAF} /></clipPath></defs>
      {/* petiole */}
      <path d="M 0 96 Q 6 150 -4 210" stroke={UN.leafD} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M 0 96 Q 6 150 -4 210" stroke={UN.ink} strokeWidth={2} fill="none" opacity={0.6} />
      <path d={LEAF} fill={`url(#${id})`} stroke={UN.ink} strokeWidth={5} strokeLinejoin="round" />
      {/* veins */}
      <path d="M 0 96 L 0 -108" stroke={UN.leafD} strokeWidth={4} />
      {[-1, 1].map((sd) => [0, 1, 2, 3].map((i) => (
        <path key={`${sd}${i}`} d={`M 0 ${60 - i * 42} Q ${sd * 40} ${40 - i * 42} ${sd * (78 - i * 8)} ${10 - i * 46}`} stroke={UN.leafD} strokeWidth={2.5} fill="none" opacity={0.75} />
      )))}
      <RimLight d="M -86 -30 Q -70 -88 -6 -112" w={5} color={UN.leafL} opacity={0.8} />
      {/* the mines: silver serpentine tunnels, grown by mine, clipped to the leaf */}
      <g clipPath={`url(#${id}lc)`}>
      {m > 0.01 && [seed, seed + 7].map((sd, i) => (
        <g key={i} transform={i ? 'translate(18 -46) scale(0.8)' : ''}>
          <path d={tunnel(sd)} stroke={UN.silverS} strokeWidth={15} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={`${m} 1`} />
          <path d={tunnel(sd)} stroke={UN.silver} strokeWidth={10} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={`${m} 1`} opacity={0.6 + 0.4 * sheen} />
          <path d={tunnel(sd)} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={`${m * 0.9} 1`} opacity={sheen * 0.8} />
        </g>
      ))}
      {larva && m > 0.05 && m < 0.98 && (() => {
        // a tiny yellow larva dot at the tunnel's head (no face)
        const t = m;
        const lx = -50 + 140 * t, ly = 40 - 40 * Math.sin(t * 9);
        return <ellipse cx={lx} cy={ly} rx={6} ry={3.5} fill="#F3D45A" stroke={UN.ink} strokeWidth={1.2} opacity={0.9} />;
      })()}
      </g>
    </g>
  );
};

/** A faceless aspen: white bark with dark lenticels, a rounded flickering crown. silver 0..1 flecks it.
 *  Origin = trunk foot. h = total height. */
export const AspenTree: React.FC<{f: number; x: number; y: number; h?: number; silver?: number; seed?: number; shade?: number}> =
({f, x, y, h = 300, silver = 0, seed = 1, shade = 0}) => {
  const sway = 2.2 * Math.sin(f / 31 + seed * 1.7);
  const tw = h * 0.045;
  const cr = h * 0.26;
  const crowns = [0, 1, 2, 3, 4].map((i) => ({cx: (h01(seed, i) - 0.5) * cr * 0.9, cy: -h * 0.72 - (h01(seed, i + 5) - 0.3) * cr * 0.8, r: cr * (0.55 + 0.3 * h01(seed, i + 9))}));
  const fleck = clamp01(silver);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={h * 0.03} cy={2} rx={tw * 3.2} ry={tw * 0.8} opacity={0.32} blur={4} />
      <path d={`M ${-tw} 0 L ${-tw * 0.6} ${-h * 0.62} L ${tw * 0.6} ${-h * 0.62} L ${tw} 0 Z`} fill={UN.bark} stroke={UN.ink} strokeWidth={3.5} />
      <path d={`M ${tw * 0.2} 0 L ${tw * 0.25} ${-h * 0.62} L ${tw * 0.6} ${-h * 0.62} L ${tw} 0 Z`} fill={UN.barkD} opacity={0.7} />
      {[0.12, 0.25, 0.37, 0.5].map((k, i) => <path key={i} d={`M ${-tw * 0.7} ${-h * k} q ${tw * 0.6} ${-tw * 0.4} ${tw * 1.2} 0`} stroke={UN.ink} strokeWidth={2.4} fill="none" opacity={0.75} />)}
      <g transform={`rotate(${sway} 0 ${-h * 0.6})`}>
        {crowns.map((c, i) => (
          <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={i % 2 ? UN.leaf : UN.leafD} stroke={UN.ink} strokeWidth={3.5} />
        ))}
        {crowns.map((c, i) => <circle key={`h${i}`} cx={c.cx - c.r * 0.3} cy={c.cy - c.r * 0.3} r={c.r * 0.45} fill={UN.leafL} opacity={0.55} />)}
        {/* flickering leaves */}
        {Array.from({length: 14}).map((_, i) => {
          const a = h01(seed, i + 20) * Math.PI * 2;
          const rr = cr * 0.9 * Math.sqrt(h01(seed, i + 40));
          const lx = Math.cos(a) * rr, ly = -h * 0.74 + Math.sin(a) * rr * 0.8;
          const flip = Math.sin(f / (4 + 3 * h01(seed, i)) + i);
          const isSilver = h01(seed, i + 60) < fleck;
          return <ellipse key={`l${i}`} cx={lx} cy={ly} rx={cr * 0.09 * Math.abs(flip) + 1.5} ry={cr * 0.09} fill={isSilver ? (flip > 0 ? '#FFFFFF' : UN.silver) : (flip > 0 ? UN.leafL : UN.leafD)} stroke={UN.ink} strokeWidth={1.2} />;
        })}
        {fleck > 0.01 && crowns.map((c, i) => (h01(seed, i + 80) < fleck ? <circle key={`s${i}`} cx={c.cx + c.r * 0.15} cy={c.cy + c.r * 0.1} r={c.r * 0.5} fill={UN.silver} opacity={0.75} stroke={UN.silverD} strokeWidth={1.5} /> : null))}
      </g>
      {shade > 0 && <rect x={-cr * 1.6} y={-h * 1.1} width={cr * 3.2} height={h * 1.1} fill={UN.spruceD} opacity={shade} />}
    </g>
  );
};

/** A dark spruce spike. Origin = foot. */
export const Spruce: React.FC<{f: number; x: number; y: number; h?: number; seed?: number; tint?: string}> = ({f, x, y, h = 260, seed = 1, tint = UN.spruce}) => {
  const sway = 1.5 * Math.sin(f / 37 + seed);
  const w = h * 0.2;
  let d = `M 0 ${-h}`;
  const tiers = 7;
  for (let i = 1; i <= tiers; i++) {
    const yy = -h + (h * 0.92 * i) / tiers;
    const ww = (w * i) / tiers + 4;
    d += ` L ${ww} ${yy} L ${ww * 0.45} ${yy - 4}`;
  }
  for (let i = tiers; i >= 1; i--) {
    const yy = -h + (h * 0.92 * i) / tiers;
    const ww = (w * i) / tiers + 4;
    d += ` L ${-ww * 0.45} ${yy - 4} L ${-ww} ${yy}`;
  }
  d += ' Z';
  return (
    <g transform={`translate(${x} ${y}) rotate(${sway} 0 0)`}>
      <rect x={-3} y={-h * 0.1} width={6} height={h * 0.1} fill="#3A2A20" />
      <path d={d} fill={tint} stroke={UN.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M 0 ${-h} L ${-w * 0.15} ${-h * 0.2}`} stroke={UN.spruceL} strokeWidth={3} opacity={0.6} />
    </g>
  );
};

/** A satellite postcard square of forest. blocky 0..1 coarsens it (the squeeze); asMap shows the output map:
 *  a dark spruce sheet with hatched silver blobs where the damage is. */
export const ForestTile: React.FC<{f: number; x: number; y: number; size: number; seed?: number; blocky?: number; asMap?: number}> =
({f, x, y, size, seed = 3, blocky = 0, asMap = 0}) => {
  const n = Math.max(3, Math.round(10 - 7 * clamp01(blocky)));
  const c = size / n;
  const cells = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = h01(seed + i * 7, j * 3);
    const dmg = h01(seed + i, j + 11) < 0.22;
    const col = dmg ? UN.silver : v < 0.4 ? UN.spruce : v < 0.75 ? UN.leafD : UN.leaf;
    cells.push(<rect key={`${i}-${j}`} x={-size / 2 + i * c} y={-size / 2 + j * c} width={c + 0.5} height={c + 0.5} fill={col} />);
  }
  const m = clamp01(asMap);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g opacity={1 - m}>{cells}</g>
      {m > 0.01 && (
        <g opacity={m}>
          <rect x={-size / 2} y={-size / 2} width={size} height={size} fill={UN.spruceD} />
          {[0, 1, 2].map((i) => <HatchBlob key={i} cx={-size * 0.22 + i * size * 0.22} cy={-size * 0.15 + (i % 2) * size * 0.3} rx={size * 0.14} ry={size * 0.1} seed={seed + i} />)}
          {Array.from({length: 4}).map((_, i) => <line key={i} x1={-size / 2} y1={-size / 2 + (i + 1) * size / 5} x2={size / 2} y2={-size / 2 + (i + 1) * size / 5} stroke={UN.spruceL} strokeWidth={1} opacity={0.6} />)}
        </g>
      )}
      <rect x={-size / 2} y={-size / 2} width={size} height={size} fill="none" stroke={UN.ink} strokeWidth={Math.max(2, size * 0.04)} />
    </g>
  );
};

export type YooEmotion = 'calm' | 'curious' | 'proud' | 'strain' | 'worried' | 'wonder' | 'sheepish';

/**
 * YOO. Origin = the bottom of the bend (ground contact). At s=1 Yoo is 640 tall and 470 wide.
 * pic 0..1 the picture's journey (left mouth 0, bend 0.5, right mouth 1); look -1..1 pupils;
 * point 0..1 bends the right mouth's flare toward +x like a beckoning finger; cues = IdleFigure beats.
 */
export const Yoo: React.FC<{
  f: number; x: number; y: number; s?: number; emotion?: YooEmotion; pic?: number; look?: number; lookY?: number;
  point?: number; cues?: number[]; seed?: number; label?: boolean; picSeed?: number; squeeze?: number;
}> = ({f, x, y, s = 1, emotion = 'calm', pic = -1, look = 0, lookY = 0, point = 0, cues, seed = 11, label = true, picSeed = 3, squeeze = 0}) => {
  const id = uid(`yoo${seed}`);
  const te = tones(UN.enamel);
  const bp = beatPose(f, seed, cues, 640);
  const breath = 1 + 0.01 * Math.sin(f / 15 + seed);
  const blink = ((f + seed * 37) % 97) < 4;
  // the picture's position along the centreline: left arm down, bend, right arm up
  const AX = 170, TOP = -600, BEND_C = -230, R = 170;
  const P = clamp01(pic);
  const showPic = pic >= 0 && pic <= 1;
  const L1 = TOP - BEND_C; // left arm straight length (negative distance), use abs
  const straight = Math.abs(L1), arc = Math.PI * R, total = straight * 2 + arc;
  const dist = P * total;
  let px = 0, py = 0;
  if (dist < straight) { px = -AX; py = TOP + dist; }
  else if (dist < straight + arc) { const a = Math.PI - (dist - straight) / R; px = Math.cos(a) * R; py = BEND_C + Math.sin(a) * R * -1 * -1; py = BEND_C - Math.sin(a) * -R; }
  else { px = AX; py = BEND_C - (dist - straight - arc); }
  const nearBend = Math.max(0, 1 - Math.abs(P - 0.5) / 0.16);
  const sq = clamp01(Math.max(squeeze, emotion === 'strain' ? 0.6 : 0, showPic ? nearBend : 0));
  const tileSize = 70 - 34 * nearBend;
  const outer = R + 62, inner = R - 62;
  // the tube outline (a thick U): outer path then inner path
  const U = `M ${-AX - 62} ${TOP} L ${-AX - 62} ${BEND_C} A ${outer} ${outer} 0 0 0 ${AX + 62} ${BEND_C} L ${AX + 62} ${TOP} L ${AX - 62} ${TOP} L ${AX - 62} ${BEND_C} A ${inner} ${inner} 0 0 1 ${-AX + 62} ${BEND_C} L ${-AX + 62} ${TOP} Z`;
  const ports = [-520, -420, -320];
  const eyeY = -58, eyeX = 46;
  const pup = look * 7, pupY = lookY * 5;
  const open = emotion === 'wonder' || emotion === 'curious';
  const glint = ((f * 3 + seed * 40) % 900) / 900; // a sun glint travelling up the left arm
  const pt = clamp01(point);
  const clipId = `${id}c`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s} ${s})`}>
      <defs>
        <FormGradient id={`${id}e`} t={te} />
        <clipPath id={clipId}>
          {ports.map((py0) => <circle key={`l${py0}`} cx={-AX} cy={py0} r={34} />)}
          {ports.map((py0) => <circle key={`r${py0}`} cx={AX} cy={py0} r={34} />)}
          <rect x={-AX - 60} y={TOP - 140} width={120} height={150} />
          <rect x={AX - 60} y={TOP - 140} width={120} height={150} />
        </clipPath>
      </defs>
      <ContactShadow cx={14} cy={6} rx={200} ry={22} opacity={0.42} blur={10} />
      {/* the steel cradle */}
      <path d="M -150 4 L -110 -46 L 110 -46 L 150 4 Z" fill={UN.steel} stroke={UN.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -150 4 L 150 4" stroke={UN.steelD} strokeWidth={8} />
      {[-120, -40, 40, 120].map((bx) => <circle key={bx} cx={bx} cy={-14} r={5} fill={UN.steelL} stroke={UN.ink} strokeWidth={2} />)}
      <g transform={`translate(0 ${-bp.dip * 8}) rotate(${bp.skew * 0.4} 0 0) scale(${(1 + sq * 0.06) / breath ** 0.3} ${breath * (1 - sq * 0.03)})`}>
        {/* the enamel tube */}
        <path d={U} fill={`url(#${id}e)`} stroke={UN.ink} strokeWidth={8} strokeLinejoin="round" />
        {/* shade down the inner faces of the arms and the bend's belly */}
        <path d={`M ${-AX + 62} ${TOP + 10} L ${-AX + 62} ${BEND_C} A ${inner} ${inner} 0 0 0 ${AX - 62} ${BEND_C} L ${AX - 62} ${TOP + 10}`} stroke={UN.enamelS} strokeWidth={22} fill="none" opacity={0.8} />
        <path d={`M ${AX + 50} ${TOP + 10} L ${AX + 50} ${BEND_C} A ${outer - 12} ${outer - 12} 0 0 1 ${0} ${BEND_C + outer - 12}`} stroke={UN.enamelD} strokeWidth={18} fill="none" opacity={0.45} />
        <RimLight d={`M ${-AX - 50} ${TOP + 12} L ${-AX - 50} ${BEND_C} A ${outer - 12} ${outer - 12} 0 0 0 ${-60} ${BEND_C + outer - 20}`} w={8} color={UN.enamelL} opacity={0.9} />
        {/* seams and rivets (detail density) */}
        {[-480, -370, -270].map((sy) => (
          <g key={sy}>
            <line x1={-AX - 62} y1={sy + 50} x2={-AX + 62} y2={sy + 50} stroke={UN.enamelD} strokeWidth={4} />
            <line x1={AX - 62} y1={sy + 50} x2={AX + 62} y2={sy + 50} stroke={UN.enamelD} strokeWidth={4} />
            {[-48, -16, 16, 48].map((rx) => <circle key={rx} cx={-AX + rx} cy={sy + 58} r={3.5} fill={UN.steelL} stroke={UN.ink} strokeWidth={1.5} />)}
            {[-48, -16, 16, 48].map((rx) => <circle key={`r${rx}`} cx={AX + rx} cy={sy + 58} r={3.5} fill={UN.steelL} stroke={UN.ink} strokeWidth={1.5} />)}
          </g>
        ))}
        {/* the travelling sun glint */}
        <rect x={-AX - 52} y={TOP + 40 + glint * 360} width={20} height={44} rx={8} fill="#FFFFFF" opacity={0.5 * Math.sin(glint * Math.PI)} />
        {/* mouths: a flared intake on the left, a flared spout on the right that can point */}
        <path d={`M ${-AX - 84} ${TOP - 34} L ${-AX - 62} ${TOP + 6} L ${-AX + 62} ${TOP + 6} L ${-AX + 84} ${TOP - 34} Z`} fill={UN.enamel} stroke={UN.ink} strokeWidth={7} strokeLinejoin="round" />
        <ellipse cx={-AX} cy={TOP - 34} rx={84} ry={16} fill={UN.enamelD} stroke={UN.ink} strokeWidth={6} />
        <g transform={`rotate(${pt * 34} ${AX} ${TOP + 6})`}>
          <path d={`M ${AX - 84} ${TOP - 34} L ${AX - 62} ${TOP + 6} L ${AX + 62} ${TOP + 6} L ${AX + 84} ${TOP - 34} Z`} fill={UN.enamel} stroke={UN.ink} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={AX} cy={TOP - 34} rx={84} ry={16} fill={UN.enamelD} stroke={UN.ink} strokeWidth={6} />
        </g>
        {/* portholes */}
        {[-AX, AX].map((ax) => ports.map((py0) => (
          <g key={`${ax}${py0}`}>
            <circle cx={ax} cy={py0} r={40} fill={UN.steel} stroke={UN.ink} strokeWidth={5} />
            <circle cx={ax} cy={py0} r={33} fill={UN.spruceD} stroke={UN.ink} strokeWidth={3} />
            {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={ax + Math.cos(k) * 37} cy={py0 + Math.sin(k) * 37} r={2.5} fill={UN.steelL} />)}
          </g>
        )))}
        {/* the travelling picture, seen through the portholes and above the mouths */}
        {showPic && (
          <g clipPath={`url(#${clipId})`}>
            <circle cx={px} cy={py} r={tileSize * 0.9} fill={UN.marigold} opacity={0.35} />
            <ForestTile f={f} x={px} y={py} size={tileSize} seed={picSeed} blocky={P < 0.5 ? P * 2 : (1 - P) * 2} asMap={P > 0.55 ? clamp01((P - 0.55) / 0.2) : 0} />
          </g>
        )}
        {/* porthole glass glare */}
        {[-AX, AX].map((ax) => ports.map((py0) => <path key={`g${ax}${py0}`} d={`M ${ax - 22} ${py0 - 12} Q ${ax - 14} ${py0 - 24} ${ax} ${py0 - 26}`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.55} />))}
        {/* the face on the bend: two porthole eyes, brows, a mouth; cheeks puff on a squeeze */}
        {sq > 0.05 && [-1, 1].map((sd) => <ellipse key={sd} cx={sd * 104} cy={-40} rx={22 + 12 * sq} ry={16 + 8 * sq} fill="#F2B49A" opacity={0.55 * sq} />)}
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <circle cx={sd * eyeX} cy={eyeY} r={31} fill={UN.steel} stroke={UN.ink} strokeWidth={5} />
            <circle cx={sd * eyeX} cy={eyeY} r={blink ? 0 : (open ? 25 : 23) * (1 - sq * 0.45)} fill="#FFFFFF" />
            {blink && <path d={`M ${sd * eyeX - 22} ${eyeY} Q ${sd * eyeX} ${eyeY + 8} ${sd * eyeX + 22} ${eyeY}`} stroke={UN.ink} strokeWidth={4} fill="none" />}
            {!blink && <circle cx={sd * eyeX + pup} cy={eyeY + pupY} r={11 * (1 - sq * 0.35)} fill={UN.marigold} stroke={UN.marigoldD} strokeWidth={2} />}
            {!blink && <circle cx={sd * eyeX + pup} cy={eyeY + pupY} r={5} fill={UN.ink} />}
            {!blink && <circle cx={sd * eyeX + pup + 3} cy={eyeY + pupY - 4} r={2.6} fill="#FFFFFF" />}
            <path d={emotion === 'worried' || emotion === 'sheepish'
              ? `M ${sd * eyeX - 24} ${eyeY - 38 + (sd > 0 ? -6 : 0)} Q ${sd * eyeX} ${eyeY - 48} ${sd * eyeX + 24} ${eyeY - 38 + (sd < 0 ? -6 : 0)}`
              : emotion === 'strain'
                ? `M ${sd * eyeX - 24} ${eyeY - 44} L ${sd * eyeX + 24} ${eyeY - 34 + sd * 0}`
                : `M ${sd * eyeX - 24} ${eyeY - 40 - (open ? 8 : 0)} Q ${sd * eyeX} ${eyeY - 54 - (open ? 8 : 0)} ${sd * eyeX + 24} ${eyeY - 40 - (open ? 8 : 0)}`}
              stroke={UN.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <path d={emotion === 'proud' || emotion === 'calm'
          ? 'M -26 -18 Q 0 -2 26 -18'
          : emotion === 'worried' || emotion === 'sheepish'
            ? 'M -22 -10 Q 0 -20 22 -10'
            : emotion === 'strain'
              ? `M -24 -14 L 24 -14`
              : 'M -12 -16 Q 0 0 12 -16 Q 0 -26 -12 -16 Z'}
          stroke={UN.ink} strokeWidth={6} fill={emotion === 'wonder' || emotion === 'curious' ? UN.marigoldD : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {label && (() => {
        const t = 'U-NET';
        const w = monoW(t, 20) + 28;
        return (
          <g transform={`translate(0 ${-bp.dip * 8 - 680})`}>
            <rect x={-w / 2} y={-18} width={w} height={36} rx={5} fill={UN.plate} stroke={UN.ink} strokeWidth={3} />
            <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={UN.spruceD}>{t}</text>
          </g>
        );
      })()}
    </g>
  );
};
