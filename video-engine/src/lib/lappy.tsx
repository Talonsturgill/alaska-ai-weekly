import React from 'react';
import {objectAct, type ObjectAct} from './objectact';

// LAPPY (NET-NEW 2026-12-25, "One Desk at a Time"). A chunky district-issue student laptop: dove grey shell, charcoal rubber
// bumper, a white FNSBSD asset tag, and two round eyes in the webcam bezel. The LID ANGLE is its main expression (degrees,
// 0 shut, 90 upright). Below about 14 degrees the camera sees the outer shell, and the eyes peek out of the dark gap under the
// lid's front edge; above it the screen faces the lens and the eyes sit in the top bezel. `spark` 0..1 lights a small
// white-cyan AI spark on the screen. `card` is drawn clipped to the lid's top edge, upright, so the card a teacher writes on
// stays readable at every angle. `act` takes objectAct's lean, lift, squash, look and blink. Origin: the base's front edge,
// centred, on the desk surface. Look-dev: the episode's S1 and S7 desk shots.
export const LAPPY = {
  shell: '#B9B4AC', shellD: '#8E8982', shellL: '#D3CFC8', bumper: '#3C3836', keys: '#2E2A28', screen: '#1E2226',
  spark: '#CFF4FF', ink: '#24140F', tag: '#F7F3EA',
};
const L_W = 400, L_DEPTH = 74, L_LEN = 300, K = 0.25, THICK = 28;

export const lidGeometry = (lid: number) => {
  const a = (Math.max(0, Math.min(115, lid)) * Math.PI) / 180;
  const hingeY = -L_DEPTH;
  const topY = hingeY - L_LEN * Math.sin(a) + L_LEN * Math.cos(a) * K;
  const wTop = (L_W / 2) * (1 + 0.06 * Math.cos(a));
  return {a, hingeY, topY, wTop, screenUp: lid > 14.5};
};

/** the clip point on the lid's top edge, in Lappy's local px (before s), for a card or tag */
export const lappyClip = (lid: number): [number, number] => [0, lidGeometry(lid).topY];

const Spark: React.FC<{x: number; y: number; r: number; k: number; f: number}> = ({x, y, r, k, f}) => {
  if (k <= 0.02) return null;
  const tw = 1 + 0.12 * Math.sin(f / 4);
  const R = r * tw * (0.6 + 0.4 * k);
  const star = `M0,${-R} Q${R * 0.18},${-R * 0.18} ${R},0 Q${R * 0.18},${R * 0.18} 0,${R} Q${-R * 0.18},${R * 0.18} ${-R},0 Q${-R * 0.18},${-R * 0.18} 0,${-R}Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${(f * 1.5) % 360 * 0.1})`} opacity={Math.min(1, k * 1.4)}>
      <circle r={R * 1.9} fill={LAPPY.spark} opacity={0.18 * k} />
      <path d={star} fill={LAPPY.spark} stroke="#7FD9F0" strokeWidth={2} />
      <circle r={R * 0.22} fill="#FFFFFF" />
    </g>
  );
};

export const Eyes: React.FC<{x: number; y: number; r: number; look: number; wide: number; blink: boolean; sleepy?: number}> =
({x, y, r, look, wide, blink, sleepy = 0}) => {
  const rr = r * (1 + 0.25 * wide);
  const lid = Math.max(0, Math.min(1, sleepy));
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * r * 1.55} 0)`}>
          <circle r={rr} fill="#FDFBF6" stroke={LAPPY.ink} strokeWidth={Math.max(1.5, r * 0.16)} />
          {blink ? (
            <path d={`M${-rr},0 Q0,${rr * 0.5} ${rr},0`} stroke={LAPPY.ink} strokeWidth={Math.max(1.5, r * 0.2)} fill="none" strokeLinecap="round" />
          ) : (
            <>
              <circle cx={look * rr * 0.42} cy={rr * 0.08} r={rr * 0.5} fill={LAPPY.ink} />
              <circle cx={look * rr * 0.42 - rr * 0.18} cy={-rr * 0.12} r={rr * 0.16} fill="#FFFFFF" />
              {lid > 0.02 && <path d={`M${-rr - 1},${-rr - 1} L${rr + 1},${-rr - 1} L${rr + 1},${-rr + 2 * rr * lid} Q0,${-rr + 2 * rr * lid + rr * 0.25} ${-rr - 1},${-rr + 2 * rr * lid}Z`} fill={LAPPY.shellD} stroke={LAPPY.ink} strokeWidth={Math.max(1, r * 0.12)} />}
            </>
          )}
        </g>
      ))}
    </g>
  );
};

export const Lappy: React.FC<{
  x: number; y: number; s?: number; lid: number; spark?: number; f: number; id: string;
  act?: ObjectAct; cues?: number[]; gain?: number; look?: number; sleepy?: number; card?: React.ReactNode; snore?: number; detail?: boolean;
}> = ({x, y, s = 1, lid, spark = 0, f, id, act: actIn, cues, gain = 1, look = 0, sleepy = 0, card, snore = 0, detail = true}) => {
  const act = actIn ?? (cues ? objectAct(f, cues, {seed: Math.round(x), gain}) : undefined);
  const g = lidGeometry(lid + 0.7 * Math.sin(f / 19 + x * 0.01));
  const lean = act ? act.lean : 0, lift = act ? act.lift : 0, sx = act ? act.sx : 1, sy = act ? act.sy : 1;
  const lk = act ? act.lookDir * act.lookMix + act.saccade + look : look;
  const wide = act ? act.wide : 0, blink = act ? act.blink : false;
  const hw = L_W / 2, bw = hw * 0.93;
  const hy = g.hingeY, ty = g.topY;
  const ink = LAPPY.ink, iw = detail ? 4 : 3;
  const lidQuad = `M${-bw},${hy} L${bw},${hy} L${g.wTop},${ty} L${-g.wTop},${ty}Z`;
  const eyeR = detail ? 15 : 12;
  return (
    <g transform={`translate(${x} ${y + lift * s}) rotate(${lean}) scale(${s * sx} ${s * sy})`}>
      {/* contact shadow */}
      <ellipse cx={6} cy={THICK + 6} rx={hw * 1.08} ry={20} fill="#000" opacity={0.28} />
      {/* base: top deck (keyboard), front face, rubber bumper */}
      <path d={`M${-hw},0 L${hw},0 L${bw},${hy} L${-bw},${hy}Z`} fill={LAPPY.shell} stroke={ink} strokeWidth={iw} strokeLinejoin="round" />
      {detail && Array.from({length: 4}).map((_, r) => {
        const t0 = (r + 0.6) / 5, t1 = (r + 1.3) / 5;
        const y0 = hy * (1 - t0), y1 = hy * (1 - t1);
        const w0 = hw - (hw - bw) * t0 - 26, w1 = hw - (hw - bw) * t1 - 26;
        return <path key={r} d={`M${-w0},${y0} L${w0},${y0} L${w1},${y1} L${-w1},${y1}Z`} fill={LAPPY.keys} opacity={0.82} />;
      })}
      {detail && <rect x={-46} y={hy * 0.16 - 9} width={92} height={10} rx={4} fill={LAPPY.shellD} stroke={ink} strokeWidth={2} />}
      <path d={`M${-hw},0 L${hw},0 L${hw - 6},${THICK} L${-hw + 6},${THICK}Z`} fill={LAPPY.shellD} stroke={ink} strokeWidth={iw} strokeLinejoin="round" />
      <path d={`M${-hw + 4},${THICK - 7} L${hw - 4},${THICK - 7}`} stroke={LAPPY.bumper} strokeWidth={10} strokeLinecap="round" />
      <rect x={-hw - 8} y={-8} width={22} height={THICK + 12} rx={8} fill={LAPPY.bumper} stroke={ink} strokeWidth={3} />
      <rect x={hw - 14} y={-8} width={22} height={THICK + 12} rx={8} fill={LAPPY.bumper} stroke={ink} strokeWidth={3} />
      {/* rubber feet */}
      <rect x={-hw + 30} y={THICK - 2} width={40} height={9} rx={4} fill={LAPPY.bumper} />
      <rect x={hw - 70} y={THICK - 2} width={40} height={9} rx={4} fill={LAPPY.bumper} />
      {/* the lid */}
      {g.screenUp ? (
        <g>
          <path d={lidQuad} fill={LAPPY.bumper} stroke={ink} strokeWidth={iw} strokeLinejoin="round" />
          {(() => {
            const inset = 22, ti = (inset + 18) / Math.max(30, hy - ty);
            const sy0 = hy - 10, sy1 = ty + (hy - ty) * Math.min(0.45, ti);
            const w0 = bw - inset, w1 = g.wTop - inset - 4;
            return (
              <g>
                <defs>
                  <linearGradient id={`${id}scr`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#2C333A" /><stop offset="1" stopColor={LAPPY.screen} />
                  </linearGradient>
                </defs>
                <path d={`M${-w0},${sy0} L${w0},${sy0} L${w1},${sy1} L${-w1},${sy1}Z`} fill={`url(#${id}scr)`} stroke="#111" strokeWidth={2} />
                <path d={`M${-w1 + 12},${sy1 + 8} L${-w1 * 0.2},${sy1 + 8} L${-w0 * 0.6},${sy0 - 10}Z`} fill="#FFFFFF" opacity={0.06} />
                <Spark x={0} y={(sy0 + sy1) / 2} r={Math.min(48, (sy0 - sy1) * 0.3)} k={spark} f={f} />
                {detail && <circle cx={0} cy={ty + (sy1 - ty) * 0.35} r={3} fill="#5A6066" />}
              </g>
            );
          })()}
          <Eyes x={0} y={ty + 26 + Math.min(16, (hy - ty) * 0.06)} r={eyeR} look={lk} wide={wide} blink={blink} sleepy={sleepy} />
        </g>
      ) : (
        <g>
          {/* dark gap under the raised front edge, the eyes peeking out of it */}
          {ty < -4 && (
            <g>
              <path d={`M${-hw * 0.9},-2 L${hw * 0.9},-2 L${g.wTop * 0.96},${ty + 4} L${-g.wTop * 0.96},${ty + 4}Z`} fill="#141618" />
              <ellipse cx={0} cy={(ty - 2) / 2} rx={hw * 0.6} ry={Math.max(2, -ty * 0.3)} fill={LAPPY.spark} opacity={0.12 * spark + 0.04} />
              {-ty > 18 && <Eyes x={0} y={ty / 2 + 2} r={Math.min(eyeR, -ty * 0.32)} look={lk} wide={wide} blink={blink} sleepy={sleepy} />}
            </g>
          )}
          <path d={`M${-bw},${hy} L${bw},${hy} L${g.wTop},${ty} L${-g.wTop},${ty}Z`} fill={LAPPY.shell} stroke={ink} strokeWidth={iw} strokeLinejoin="round" />
          <path d={`M${-g.wTop},${ty} L${g.wTop},${ty} L${g.wTop - 4},${ty + 10} L${-g.wTop + 4},${ty + 10}Z`} fill={LAPPY.bumper} />
          <path d={`M${-bw * 0.8},${hy + 6} L${bw * 0.8},${hy + 6}`} stroke={LAPPY.shellL} strokeWidth={5} opacity={0.8} />
          {detail && !card && <g transform={`translate(${g.wTop * 0.5} ${(hy + ty) / 2}) scale(1 ${Math.max(0.3, (ty - hy) / 90)})`}>
            <rect x={-38} y={-12} width={76} height={24} rx={3} fill={LAPPY.tag} stroke={ink} strokeWidth={2} />
            <text x={0} y={6} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={15} fill={ink}>FNSBSD</text>
          </g>}
          {lid < 2.5 && snore > 0.02 && (
            <g opacity={snore}>
              {[0, 1, 2].map((i) => {
                const ph = ((f / 40 + i / 3) % 1);
                return <circle key={i} cx={hw * 0.55 + ph * 60} cy={hy - 20 - ph * 90} r={6 + ph * 16} fill="#EAF4FB" stroke={ink} strokeWidth={2.5} opacity={1 - ph} />;
              })}
            </g>
          )}
        </g>
      )}
      {/* hinge barrel */}
      <rect x={-bw * 0.7} y={hy - 7} width={bw * 1.4} height={14} rx={7} fill={LAPPY.bumper} stroke={ink} strokeWidth={2.5} />
      {card && <g transform={`translate(0 ${ty})`}>{card}</g>}
    </g>
  );
};
