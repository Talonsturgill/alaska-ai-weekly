import React from 'react';
import {INK, tones, paleTones, ContactShadow} from './lighting';

/**
 * DialGauge, ENGINE ADVANCE, machine pass 2026-12-16 (queue panel-art-flat-props, repeat 1).
 *
 * A round instrument dial with a PRINTED SCALE, so the needle can be read and not only seen. 12-11's
 * S3 drew its own dial (a brass disc, eleven bare ticks, a needle) and the panel wrote "gauge has no
 * scale", "unshaded gauge" and "needle at about two thirds under 76%": with no numerals a viewer
 * can't tell where 76 is, so a true needle still read as wrong. The shelf's `PowerGauge`
 * (refinery.tsx) is a 0..1 dial on a post with no numerals either. What this one has:
 *   - NUMERALS at every major tick from `min` to `max`, upright, with minor ticks between, so the
 *     needle's reading is checkable against the plate under it;
 *   - ONE ANGLE LAW, `dialAngle(value, min, max)`, used by the ticks, the numerals, the zone arc, the
 *     `mark` and the needle alike, so the needle at 76 sits on the 76 of the printed scale by
 *     construction (tests/dialgauge_scale.ts asserts it);
 *   - FORM: a bezel ramped from the upper-left key to a shaded lower right with a rim light on the
 *     lit arc, an inner bevel, a face that falls off toward the shade side, a needle that casts a
 *     shadow down and right on the face, a domed hub, a glass glint and a contact shadow;
 *   - LIFE: the needle breathes around its reading (`live`, under a degree) and `kick` 0..1 adds the
 *     overshoot a scene feeds it when the value lands.
 * A reading is a claim. A film whose claim is an ABSENCE (no figure was published) must not cast a
 * numbered dial (DISPATCH_STANDARD, numbered-chart-implies-a-number): pass `numerals={false}`.
 *
 * Local frame: origin at the dial's centre, radius `r` (default 170) before `s`. Numerals are
 * 0.15 r tall, so keep r x s at 120 or more (numerals 18 px) where the scale has to be read.
 * `foot` draws a short desk stand under the dial; the contact shadow follows it.
 */
export const DIAL_SWEEP = {from: -120, to: 120};

/** The one angle law: degrees clockwise from straight up for `value` on a `min`..`max` scale. */
export const dialAngle = (value: number, min = 0, max = 100): number => {
  const k = max === min ? 0 : (value - min) / (max - min);
  return DIAL_SWEEP.from + (DIAL_SWEEP.to - DIAL_SWEEP.from) * Math.max(0, Math.min(1, k));
};

/** The printed scale: every major value (numbered) and every minor value between them. */
export const dialTicks = (min = 0, max = 100, majors = 5, minors = 4): {value: number; major: boolean}[] => {
  const out: {value: number; major: boolean}[] = [];
  const n = Math.max(1, Math.round(majors)), m = Math.max(1, Math.round(minors));
  for (let i = 0; i <= n * m; i++) out.push({value: min + (max - min) * i / (n * m), major: i % m === 0});
  return out;
};

/** A point on the dial at `deg` (the dialAngle law) and radius `rad`. */
export const dialPoint = (deg: number, rad: number): [number, number] => {
  const a = deg * Math.PI / 180;
  return [Math.sin(a) * rad, -Math.cos(a) * rad];
};

export interface DialGaugeProps {
  f?: number; x: number; y: number; s?: number; r?: number;
  value: number; min?: number; max?: number;
  majors?: number; minors?: number; numerals?: boolean;
  unit?: string;                       // printed on the face under the hub, e.g. 'PERCENT'
  zone?: [number, number];             // a coloured band on the scale, in scale values
  zoneColor?: string;
  mark?: number;                       // one printed index on the scale, e.g. a threshold
  markColor?: string;
  metal?: string; face?: string; needle?: string;
  live?: number; kick?: number;
  foot?: boolean; shadow?: boolean; id?: string;
}

const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(1));

export const DialGauge: React.FC<DialGaugeProps> = ({
  f = 0, x, y, s = 1, r = 170, value, min = 0, max = 100, majors = 5, minors = 4, numerals = true,
  unit, zone, zoneColor = '#2F6FB3', mark, markColor = '#B5483C',
  metal = '#C39A4A', face = '#F3ECDA', needle = INK, live = 1, kick = 0, foot = false, shadow = true, id,
}) => {
  const uid = id ?? `dg-${Math.round(x)}-${Math.round(y)}`;
  const mt = tones(metal);
  const ft = paleTones(face);
  const R = r, rFace = R * 0.87, rTick = R * 0.81, rNum = R * 0.56;
  const ticks = dialTicks(min, max, majors, minors);
  // the needle: its reading, a breath under a degree, and a decaying overshoot the scene can feed
  const breath = live * (0.55 * Math.sin(f / 7.3) + 0.3 * Math.sin(f / 3.1 + 1.7));
  const ang = dialAngle(value, min, max) + breath + 9 * kick * Math.cos(f / 1.9);
  const arc = (v0: number, v1: number, rad: number) => {
    const a0 = dialAngle(v0, min, max), a1 = dialAngle(v1, min, max);
    const [x0, y0] = dialPoint(a0, rad), [x1, y1] = dialPoint(a1, rad);
    return `M ${x0} ${y0} A ${rad} ${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const numSize = R * 0.15;
  const needleD = `M ${-R * 0.045} 0 L ${-R * 0.012} ${-rTick + R * 0.02} L ${R * 0.012} ${-rTick + R * 0.02} L ${R * 0.045} 0 ` +
    `L ${R * 0.03} ${R * 0.2} L ${-R * 0.03} ${R * 0.2} Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <linearGradient id={`${uid}-bz`} x1={0.15} y1={0.05} x2={0.85} y2={0.95}>
          <stop offset={0} stopColor={mt.key} />
          <stop offset={0.35} stopColor={mt.base} />
          <stop offset={0.75} stopColor={mt.core} />
          <stop offset={1} stopColor={mt.shade} />
        </linearGradient>
        <linearGradient id={`${uid}-bv`} x1={0.15} y1={0.05} x2={0.85} y2={0.95}>
          <stop offset={0} stopColor={mt.shade} />
          <stop offset={1} stopColor={mt.key} />
        </linearGradient>
        <radialGradient id={`${uid}-fc`} cx={0.38} cy={0.32} r={0.8}>
          <stop offset={0} stopColor={ft.key} />
          <stop offset={0.55} stopColor={ft.base} />
          <stop offset={1} stopColor={ft.core} />
        </radialGradient>
        <radialGradient id={`${uid}-hb`} cx={0.35} cy={0.3} r={0.8}>
          <stop offset={0} stopColor={mt.key} />
          <stop offset={1} stopColor={mt.shade} />
        </radialGradient>
        <clipPath id={`${uid}-cl`}><circle cx={0} cy={0} r={rFace - 2} /></clipPath>
      </defs>
      {shadow && <ContactShadow cx={0} cy={foot ? R * 1.3 : R * 0.96} rx={R * (foot ? 0.95 : 1.1)} ry={R * 0.13} opacity={0.38} />}
      {foot && (
        <g>
          <path d={`M ${-R * 0.2} ${R * 0.9} L ${R * 0.2} ${R * 0.9} L ${R * 0.26} ${R * 1.2} L ${-R * 0.26} ${R * 1.2} Z`} fill={mt.core} stroke={INK} strokeWidth={5} />
          <path d={`M ${R * 0.04} ${R * 0.9} L ${R * 0.2} ${R * 0.9} L ${R * 0.26} ${R * 1.2} L ${R * 0.08} ${R * 1.2} Z`} fill={mt.shade} opacity={0.7} />
          <rect x={-R * 0.62} y={R * 1.18} width={R * 1.24} height={R * 0.14} rx={R * 0.05} fill={mt.base} stroke={INK} strokeWidth={5} />
          <rect x={-R * 0.58} y={R * 1.2} width={R * 1.16} height={R * 0.035} rx={R * 0.017} fill={mt.key} opacity={0.8} />
        </g>
      )}
      {/* the bezel: ramped ring, an inner bevel lit from below right so the face sits recessed */}
      <circle cx={0} cy={0} r={R} fill={`url(#${uid}-bz)`} stroke={INK} strokeWidth={7} />
      <circle cx={0} cy={0} r={rFace + R * 0.035} fill={`url(#${uid}-bv)`} />
      <circle cx={0} cy={0} r={rFace} fill={`url(#${uid}-fc)`} stroke={INK} strokeWidth={4.5} />
      <path d={arc(min + (max - min) * 0.04, min + (max - min) * 0.4, R * 0.945)} stroke="#FFF4DE" strokeWidth={R * 0.03} strokeLinecap="round" fill="none" opacity={0.75} />
      <g clipPath={`url(#${uid}-cl)`}>
        {/* the recess: the bezel's own shadow falls on the face along its upper-left lip */}
        <circle cx={R * 0.05} cy={R * 0.06} r={rFace} fill="none" stroke={INK} strokeWidth={R * 0.07} opacity={0.14} />
        {zone && <path d={arc(zone[0], zone[1], R * 0.7)} stroke={zoneColor} strokeWidth={R * 0.07} fill="none" opacity={0.9} />}
        <path d={arc(min, max, rTick)} stroke={INK} strokeWidth={2.4} fill="none" opacity={0.7} />
        {ticks.map((t, i) => {
          const a = dialAngle(t.value, min, max);
          const [x0, y0] = dialPoint(a, rTick), [x1, y1] = dialPoint(a, rTick - R * (t.major ? 0.13 : 0.065));
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK} strokeWidth={t.major ? R * 0.034 : R * 0.016} strokeLinecap="butt" />;
        })}
        {numerals && ticks.filter((t) => t.major).map((t, i) => {
          const [nx, ny] = dialPoint(dialAngle(t.value, min, max), rNum);
          return <text key={i} x={nx} y={ny + numSize * 0.36} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={numSize} fill={INK} data-overlap="ok">{fmt(t.value)}</text>;
        })}
        {mark !== undefined && (() => {
          const a = dialAngle(mark, min, max);
          const [x0, y0] = dialPoint(a, rTick + R * 0.02), [x1, y1] = dialPoint(a, rTick - R * 0.17);
          return <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={markColor} strokeWidth={R * 0.04} />;
        })()}
        {unit && <text x={0} y={R * 0.5} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={R * 0.1} letterSpacing={R * 0.012} fill={INK} opacity={0.75}>{unit}</text>}
        {/* the needle and the shadow it casts on the face, away from the key */}
        <g transform={`translate(${R * 0.035} ${R * 0.05}) rotate(${ang})`} opacity={0.22}><path d={needleD} fill={INK} /></g>
        <g transform={`rotate(${ang})`}>
          <path d={needleD} fill={needle} />
          <path d={`M ${-R * 0.012} ${-rTick + R * 0.02} L ${-R * 0.045} 0 L ${-R * 0.03} ${R * 0.2} L ${-R * 0.008} ${R * 0.2} L ${-R * 0.004} ${-rTick + R * 0.02} Z`} fill="#FFFFFF" opacity={0.28} />
        </g>
      </g>
      <circle cx={0} cy={0} r={R * 0.1} fill={`url(#${uid}-hb)`} stroke={INK} strokeWidth={4} />
      <circle cx={-R * 0.03} cy={-R * 0.035} r={R * 0.03} fill="#FFFFFF" opacity={0.7} />
      {/* the glass: one glint on the lit shoulder, a faint one opposite */}
      <path d={`M ${-R * 0.66} ${-R * 0.34} Q ${-R * 0.46} ${-R * 0.7} ${-R * 0.06} ${-R * 0.76}`} stroke="#FFFFFF" strokeWidth={R * 0.04} strokeLinecap="round" fill="none" opacity={0.42} />
      <path d={`M ${R * 0.5} ${R * 0.56} Q ${R * 0.64} ${R * 0.42} ${R * 0.7} ${R * 0.24}`} stroke="#FFFFFF" strokeWidth={R * 0.022} strokeLinecap="round" fill="none" opacity={0.22} />
    </g>
  );
};
