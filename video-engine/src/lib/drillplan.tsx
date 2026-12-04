import React from 'react';
import {ContactShadow, INK, RimLight} from './lighting';

// THE DRILL PLAN KIT, 2026-12-04 ("One Went East"). HEADING (`HoleArrow`) is the direction arrow from a drill plan, the mark a geologist
// draws from a hole's collar to show which way the hole was pointed. It is a fat cream paper arrow with a drafted violet edge, and its face
// is its own anatomy: the two barbs of the head are its brows, two survey tick marks on the shaft just behind the head open into eyes, and
// the collar dot at the tail is its heel. No mouth, no plate, no blush. A highlighter stroke along the shaft (hi 0..1) is the mark a records
// screen leaves on paper. It never paints a result, a glow or a value. Also here: `IsoBlock` (an isometric layered rock block whose top face
// is a plan with a compass rose and whose front cut face shows drill lines at real azimuth and dip) and `Gate` (a striped swing gate).
export const DP = {
  paper: '#F3F1EA', tooth: '#E6E1D3', violet: '#4B4DA8', violetL: '#8E90D0', ink: '#16172A', cream: '#FFF8E8', creamShade: '#E3D8BF',
  hi: '#FF3D8B', hiDeep: '#C01F63', sand: '#C9A27A', sandTop: '#E2C49C', sandShade: '#9E7A55', umber: '#7A5A3E', umberShade: '#5A412C',
  moss: '#8A9A5A', snow: '#F7F6F1', hatch: '#D9DAEE', red: '#C7303A', redDeep: '#8E1C24',
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export type HeadingMood = 'calm' | 'curious' | 'proud' | 'wide' | 'wary' | 'sleepy' | 'level';

/**
 * Heading, the east arrow. Drawn pointing along +x at rot 0 (east on a plan), origin at the shaft's middle. len is the shaft length.
 * eyes 0..1 opens the tick-mark eyes, look -1..1 slides the pupils along the shaft, mood sets the barb brows, hi 0..1 draws the
 * highlighter stroke tail to head, squash is a -1..1 squash/stretch along the shaft, flat 0..1 lays it flat on paper (no shadow lift).
 */
export const HoleArrow: React.FC<{
  x: number; y: number; f: number; s?: number; rot?: number; len?: number; eyes?: number; look?: number; mood?: HeadingMood; hi?: number;
  squash?: number; lift?: number; shadow?: boolean; id?: string; breathe?: number; edge?: string;
}> = ({x, y, f, s = 1, rot = 0, len = 260, eyes = 1, look = 0, mood = 'calm', hi = 0, squash = 0, lift = 0, shadow = true, id = 'ha', breathe = 1, edge = DP.violet}) => {
  const br = 1 + breathe * 0.02 * Math.sin(f / 18 + x * 0.01);
  const blink = Math.sin(f / 51 + x * 0.017) > 0.982 ? 0.08 : 1;
  const ey = clamp01(eyes) * blink;
  const T = 30 * br, HL = 120, HW = 86; // shaft half-thickness, head length, head half-width
  const L = len;
  const sx = 1 + squash * 0.12, sy = 1 - squash * 0.1;
  const browUp = mood === 'wide' ? 14 : mood === 'curious' ? 8 : mood === 'proud' ? 6 : mood === 'wary' ? -6 : mood === 'sleepy' ? -10 : mood === 'level' ? -2 : 0;
  const hx = L / 2; // where the head starts
  const pts = `${-L / 2},${-T} ${hx},${-T} ${hx},${-HW - browUp * 0.4} ${hx + HL},0 ${hx},${HW + browUp * 0.4} ${hx},${T} ${-L / 2},${T}`;
  const hiLen = clamp01(hi) * (L + HL * 0.5);
  const lk = Math.max(-1, Math.min(1, look));
  return (
    <g transform={`translate(${x},${y - lift}) scale(${s})`}>
      {shadow && <ContactShadow cx={0} cy={lift / s + 70} rx={(L + HL) * 0.5} ry={16} opacity={0.3 * (lift > 2 ? 0.7 : 1)} blur={10} />}
      <g transform={`rotate(${rot}) scale(${sx},${sy})`}>
        {/* drop shadow on paper */}
        <polygon points={pts} fill={DP.ink} opacity={0.18} transform="translate(8,12)" />
        <polygon points={pts} fill={DP.cream} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {/* core shade on the lower half of the shaft and head */}
        <path d={`M${-L / 2 + 6},${T * 0.25} L${hx},${T * 0.25} L${hx},${HW * 0.55} L${hx + HL * 0.62},${T * 0.25}`} fill="none" stroke={DP.creamShade} strokeWidth={T * 0.9} strokeLinejoin="round" opacity={0.75} />
        {/* the drafted violet inner edge */}
        <polygon points={pts} fill="none" stroke={edge} strokeWidth={3} strokeDasharray="0" transform="scale(0.93,0.86)" opacity={0.85} />
        {/* drafted scale ticks along the top edge and a few paper fibres, so the hero is the most finished object on the sheet */}
        {Array.from({length: Math.max(2, Math.floor(L / 26))}).map((_, i) => (
          <line key={`tk${i}`} x1={-L / 2 + 22 + i * 26} y1={-T + 3} x2={-L / 2 + 22 + i * 26} y2={-T + (i % 4 === 0 ? 14 : 8)} stroke={edge} strokeWidth={2.4} />
        ))}
        {[0.18, 0.42, 0.66].map((u, i) => <path key={`fb${i}`} d={`M ${-L / 2 + L * u} ${T * 0.1} q 10 ${-4 + i * 3} 22 ${2}`} stroke={DP.creamShade} strokeWidth={2} fill="none" />)}
        {/* the highlighter stroke, a translucent band drawn tail to head */}
        {hiLen > 2 && <path d={`M${-L / 2 + 8},0 L${-L / 2 + 8 + hiLen},0`} stroke={DP.hi} strokeWidth={T * 1.25} strokeLinecap="butt" opacity={0.72} style={{mixBlendMode: 'multiply'}} />}
        {/* the collar dot at the tail, its heel */}
        <circle cx={-L / 2} cy={0} r={T * 1.15} fill={DP.cream} stroke={INK} strokeWidth={6} />
        <circle cx={-L / 2} cy={0} r={T * 0.45} fill={edge} />
        {/* the tick-mark eyes, just behind the head */}
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`translate(${hx - 52},${sd * 0.001})`}>
            <g transform={`translate(${sd * 0},0)`}>
              {ey < 0.2 ? (
                <path d={`M${-14 + sd * 22},-2 L${14 + sd * 22},-2`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
              ) : (
                <g transform={`translate(${sd * 22},0)`}>
                  <ellipse cx={0} cy={0} rx={15} ry={Math.max(2, 21 * ey)} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
                  <circle cx={lk * 6} cy={2} r={7.5} fill={INK} />
                  <circle cx={lk * 6 + 2.5} cy={-1.5} r={2.4} fill="#FFFFFF" />
                </g>
              )}
            </g>
          </g>
        ))}
        {/* the barbs as brows: a heavy line along each barb's inner edge that lifts with mood */}
        {[-1, 1].map((sd) => (
          <path key={sd} d={`M${hx + 8},${sd * (HW - 14 + browUp * 0.4)} L${hx + HL * 0.62},${sd * (T * 0.6)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={0.9} />
        ))}
        <RimLight d={`M${-L / 2 + 30},${-T + 4} L${hx - 6},${-T + 4}`} w={3.4} color="#FFFFFF" opacity={0.8} />
      </g>
    </g>
  );
};

/** iso projection used by IsoBlock: plan (east e, north n, depth z down) -> screen offset. 30-degree isometric, unit px. */
export const iso = (e: number, n: number, z: number) => ({x: (e - n) * 0.866, y: (e + n) * 0.5 + z});

/** a drill line in iso space from a collar (e,n) along azimuth (deg from north, clockwise) and dip (deg below horizontal), length l. */
export const drillTo = (e: number, n: number, az: number, dip: number, l: number) => {
  const h = l * Math.cos((dip * Math.PI) / 180);
  const v = l * Math.sin((dip * Math.PI) / 180);
  return {e: e + h * Math.sin((az * Math.PI) / 180), n: n + h * Math.cos((az * Math.PI) / 180), z: v};
};

/**
 * IsoBlock: a layered rock block in isometric view. Origin is the top face's centre. size is the half-width of the square top face in plan,
 * depth the block's height. layers is a list of [fromFraction, color, shade]. It paints faces only; the caller draws plan marks and lines.
 */
export const IsoBlock: React.FC<{x: number; y: number; size?: number; depth?: number; layers?: [number, string, string][]; top?: string; edge?: string}> =
({x, y, size = 300, depth = 520, layers = [[0, DP.sand, DP.sandShade], [0.34, DP.umber, DP.umberShade], [0.62, DP.sand, DP.sandShade], [0.82, DP.umber, DP.umberShade]], top = DP.paper, edge = INK}) => {
  const P = (e: number, n: number, z: number) => { const p = iso(e, n, z); return `${x + p.x},${y + p.y}`; };
  const S = size;
  const face = (a: [number, number], b: [number, number], light: boolean) => layers.map(([from, col, sh], i) => {
    const to = i + 1 < layers.length ? layers[i + 1][0] : 1;
    return <polygon key={`${light}${i}`} points={`${P(a[0], a[1], from * depth)} ${P(b[0], b[1], from * depth)} ${P(b[0], b[1], to * depth)} ${P(a[0], a[1], to * depth)}`} fill={light ? col : sh} stroke={edge} strokeWidth={3} strokeLinejoin="round" />;
  });
  return (
    <g>
      <ContactShadow cx={x} cy={y + depth + S * 0.95} rx={S * 1.5} ry={34} opacity={0.3} blur={14} />
      {/* front-left cut face (south face, n=-S) lit, front-right cut face (east face, e=+S) in shade */}
      {face([-S, -S], [S, -S], true)}
      {face([S, -S], [S, S], false)}
      <polygon points={`${P(-S, -S, 0)} ${P(S, -S, 0)} ${P(S, S, 0)} ${P(-S, S, 0)}`} fill={top} stroke={edge} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${P(-S, -S, 0)} ${P(S, -S, 0)} ${P(S, -S, depth)} ${P(-S, -S, depth)}`} fill="none" stroke={edge} strokeWidth={6} strokeLinejoin="round" />
      <polygon points={`${P(S, -S, 0)} ${P(S, S, 0)} ${P(S, S, depth)} ${P(S, -S, depth)}`} fill="none" stroke={edge} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};

/** a striped swing gate on two posts, origin at the hinge post's foot. open 0 shut .. 1 open (swings toward the viewer). */
export const Gate: React.FC<{x: number; y: number; w?: number; f: number; open?: number; s?: number}> = ({x, y, w = 420, f, open = 0, s = 1}) => {
  const sw = Math.cos(clamp01(open) * 1.3);
  const wob = 1.5 * Math.sin(f / 13);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ContactShadow cx={w / 2} cy={6} rx={w * 0.62} ry={16} opacity={0.32} blur={9} />
      {[0, w].map((px, i) => (
        <g key={i}>
          <rect x={px - 16} y={-230} width={32} height={232} rx={6} fill={i ? '#6E6A62' : '#5A564F'} stroke={INK} strokeWidth={5} />
          <rect x={px - 22} y={-244} width={44} height={20} rx={6} fill="#4A463F" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      <g transform={`translate(16,${-150 + wob}) scale(${sw},1)`}>
        {Array.from({length: 8}).map((_, i) => (
          <rect key={i} x={i * ((w - 32) / 8)} y={-26} width={(w - 32) / 8} height={52} fill={i % 2 ? '#FFF4DE' : DP.red} stroke={INK} strokeWidth={4} />
        ))}
        <rect x={0} y={-26} width={w - 32} height={52} fill="none" stroke={INK} strokeWidth={6} />
        <rect x={0} y={34} width={w - 32} height={12} rx={4} fill="#6E6A62" stroke={INK} strokeWidth={3.5} />
      </g>
    </g>
  );
};
