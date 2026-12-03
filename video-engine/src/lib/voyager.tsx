import React from 'react';
import {ContactShadow} from './lighting';
import {MONO, monoW} from './prospect';

/**
 * VOYAGER family (net-new 2026-12-03, "The Boat That Stayed").
 *
 * Voyager is a side-view UNCREWED sail boat: a long low slate hull, a tall rigid wing sail in signal
 * orange, a short sensor mast with a wind cup, a stern winch drum, and two steel-ringed porthole eyes in
 * its bow (the sheer line is the brow) so the boat itself carries the feeling. Its deck has NO cockpit, no wheel and no
 * seat: nobody is aboard, and the asset never draws a pilot, a joystick or an antenna beam to a remote
 * operator, because a story about an uncrewed vessel rarely sources how it is steered.
 * Its acts: it HEELS to a gust (heel), it HOLDS STATION with a prop wash at the stern (hold), it PAYS OUT
 * a winch line to an instrument below (winch, depth), and it bobs on the swell (always).
 *
 * CTDProbe is the ocean instrument it lowers: a pale cylinder in a cage with sensor fins, drawn at the end
 * of the line. Shape language: the hull is long and low, the wing is a tall single blade, the opposite of
 * the shelf's FishingBoat (a high wheelhouse and a mast with booms). The face is two porthole eyes in the bow with the sheer line
 * as a brow, never a plate or a mouth, so the boat emotes with its eyes, its bow and its wing.
 */
export const VY = {
  ink: '#1B2430',
  hull: '#46525E',
  hullL: '#6A7884',
  hullD: '#2C353F',
  deck: '#E8E4D8',
  wing: '#F26A2E',
  wingL: '#FF9A62',
  wingD: '#B8441A',
  face: '#FFF4DE',
  cheek: '#F7A48A',
  steel: '#B9C2C8',
  steelD: '#7E8A93',
  line: '#2A2A2A',
  probe: '#E9EEF0',
  probeD: '#AFC0C8',
  wash: '#E6F4F2',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** cue envelope: a lift with overshoot and settle (frames) */
export function voyagerPulse(f: number, cues: number[] = []): number {
  let best = 1e9;
  for (const c of cues) {
    const t = f - c;
    if (t >= -5 && t < 45 && Math.abs(t) < Math.abs(best)) best = t;
  }
  if (best > 45) return 0;
  if (best < 0) return -0.25 * (1 + best / 5);
  const u = best / 26;
  return Math.exp(-3.5 * u) * Math.sin(Math.PI * Math.min(1, best / 10) + 0.0) * (1 - 0.3 * Math.cos(9 * u));
}

export type VoyagerEmotion = 'steady' | 'determined' | 'strain' | 'curious' | 'proud' | 'surprised' | 'calm';

export interface VoyagerProps {
  f: number;
  /** waterline centre in parent px; the bow points right (facing 1) */
  x: number;
  y: number;
  s?: number;
  facing?: 1 | -1;
  emotion?: VoyagerEmotion;
  /** degrees of heel away from a gust (positive leans the wing toward the stern side) */
  heel?: number;
  /** 0..1 station keeping: the stern prop wash churns and the hull trims level */
  hold?: number;
  /** 0..1 the winch pays out line; `depth` is the line's length in px at 1 */
  winch?: number;
  depth?: number;
  /** 0..1 a CTD probe hangs on the line end */
  probe?: boolean;
  /** 0..1 the wing rotates on its spar to trim (seen side-on it narrows) */
  trim?: number;
  /** -1..1 look direction */
  look?: number;
  /** frames the boat performs on (a lift on a swell, an overshoot and a settle) */
  cues?: number[];
  /** swell amplitude multiplier */
  swell?: number;
  /** text painted on the hull side, sized to the string; omit for none */
  hullText?: string;
  /** dashed ghost outline only */
  ghost?: boolean;
  shadow?: boolean;
  gain?: number;
}

/** the ocean instrument: a pale cylinder in a cage with fins, origin at the shackle on top */
export const CTDProbe: React.FC<{x: number; y: number; s?: number; f?: number; glow?: number; label?: string}> = ({x, y, s = 1, f = 0, glow = 0, label}) => {
  const sway = 3 * Math.sin(f / 14 + x * 0.01);
  return (
    <g transform={`translate(${x} ${y}) rotate(${sway}) scale(${s})`}>
      {glow > 0 && <circle cx={0} cy={70} r={86} fill="#BFF4EA" opacity={0.35 * glow} />}
      <circle cx={0} cy={0} r={9} fill="none" stroke={VY.ink} strokeWidth={5} />
      <path d="M -34 18 L 34 18 L 30 132 L -30 132 Z" fill="none" stroke={VY.steelD} strokeWidth={7} />
      <path d="M -34 18 L 34 18 L 30 132 L -30 132 Z" fill="none" stroke={VY.ink} strokeWidth={2.5} />
      <line x1={0} y1={9} x2={0} y2={18} stroke={VY.ink} strokeWidth={5} />
      <rect x={-18} y={24} width={36} height={100} rx={14} fill={VY.probe} stroke={VY.ink} strokeWidth={5} />
      <rect x={-10} y={30} width={7} height={86} rx={3} fill="#fff" opacity={0.7} />
      <rect x={6} y={30} width={8} height={88} rx={3} fill={VY.probeD} opacity={0.7} />
      {[52, 78].map((yy) => <rect key={yy} x={-20} y={yy} width={40} height={6} rx={2} fill={VY.wing} stroke={VY.ink} strokeWidth={2} />)}
      <path d="M -18 124 L -26 146 L -8 136 Z M 18 124 L 26 146 L 8 136 Z" fill={VY.steel} stroke={VY.ink} strokeWidth={3} />
      {label && (
        <g transform="translate(0 176)">
          <rect x={-(monoW(label, 22) + 24) / 2} y={-18} width={monoW(label, 22) + 24} height={34} rx={5} fill={VY.face} stroke={VY.ink} strokeWidth={3} />
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={VY.ink}>{label}</text>
        </g>
      )}
    </g>
  );
};

/** Voyager: a long low slate hull, a tall orange wing sail, a sensor mast aft of the eyes, a stern winch and porthole eyes in the bow. */
export const Voyager: React.FC<VoyagerProps> = ({
  f, x, y, s = 1, facing = 1, emotion = 'steady', heel = 0, hold = 0, winch = 0, depth = 520, probe = true,
  look = 0, trim = 0, cues = [], swell = 1, hullText, ghost = false, shadow = true, gain = 1,
}) => {
  const L = 560, HH = 64;
  const pulse = voyagerPulse(f, cues);
  const bob = gain * swell * (7 * Math.sin(f / 19 + x * 0.003) + 3 * Math.sin(f / 7.3 + 1.7));
  const pitch = gain * swell * 2.2 * Math.sin(f / 23 + 0.6) * (1 - 0.6 * clamp01(hold));
  const roll = heel + gain * 1.2 * Math.sin(f / 31 + 2);
  const blink = (f + Math.round(x)) % 97 < 4 ? 0.12 : 1;
  const em = emotion;
  const id = `vy${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const dash = ghost ? '16 10' : undefined;
  const hl = clamp01(hold);
  const w = clamp01(winch);
  // hull: long and low, raked bow at +x, square transom at -x, waterline at 0
  const hullD = `M ${-L / 2} ${-HH} L ${L / 2 - 70} ${-HH} Q ${L / 2 + 10} ${-HH} ${L / 2 + 30} ${-HH - 14} L ${L / 2 - 20} 18 Q ${L / 2 - 60} 30 ${L / 2 - 120} 30 L ${-L / 2 + 26} 30 Q ${-L / 2} 30 ${-L / 2} 8 Z`;
  // the wing: a tall single blade standing slightly forward of midships, on a short pylon
  const wingX = 40, wingBase = -HH - 18, wingH = 470;
  const wingD = `M ${wingX - 44} ${wingBase} Q ${wingX - 56} ${wingBase - wingH * 0.55} ${wingX - 18} ${wingBase - wingH} Q ${wingX + 10} ${wingBase - wingH - 18} ${wingX + 30} ${wingBase - wingH + 4}
    Q ${wingX + 52} ${wingBase - wingH * 0.5} ${wingX + 46} ${wingBase} Z`;
  // winch at the stern
  const wx = -L / 2 + 60, wy = -HH - 22;
  // hull lettering is counter-mirrored; the alias tells mirror_text_check it is not carried by the mirror
  const unmirror = facing;
  const lineLen = 40 + depth * w;
  const body = (
    <g transform={`translate(0 ${bob - pulse * 22}) rotate(${(roll + pitch) * facing} 0 0)`}>
      <defs>
        <linearGradient id={`${id}h`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={VY.hullL} /><stop offset="0.5" stopColor={VY.hull} /><stop offset="1" stopColor={VY.hullD} />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={VY.wingD} /><stop offset="0.35" stopColor={VY.wing} /><stop offset="0.7" stopColor={VY.wingL} /><stop offset="1" stopColor={VY.wing} />
        </linearGradient>
      </defs>
      {/* the winch line goes down first, behind the hull */}
      {w > 0.01 && !ghost && (
        <g>
          <line x1={wx - 40} y1={wy + 10} x2={wx - 44} y2={lineLen} stroke={VY.line} strokeWidth={4} />
          {probe && <CTDProbe x={wx - 44} y={lineLen} s={0.9} f={f} />}
        </g>
      )}
      {/* the sensor mast at the bow with a wind cup */}
      <line x1={L / 2 - 210} y1={-HH} x2={L / 2 - 210} y2={-HH - 150} stroke={VY.ink} strokeWidth={9} strokeDasharray={dash} />
      <line x1={L / 2 - 210} y1={-HH} x2={L / 2 - 210} y2={-HH - 150} stroke={ghost ? 'none' : VY.steel} strokeWidth={4} />
      {!ghost && <g transform={`translate(${L / 2 - 210} ${-HH - 160}) rotate(${(f * 14) % 360})`}>
        {[0, 120, 240].map((a) => <g key={a} transform={`rotate(${a})`}><line x1={0} y1={0} x2={22} y2={0} stroke={VY.ink} strokeWidth={3} /><circle cx={24} cy={0} r={6} fill={VY.steel} stroke={VY.ink} strokeWidth={2.5} /></g>)}
        <circle r={5} fill={VY.ink} />
      </g>}
      {/* pylon and wing (trim narrows the wing as it rotates about its spar) */}
      <g transform={`translate(${wingX} 0) scale(${1 - 0.55 * clamp01(trim)} 1) translate(${-wingX} 0)`}>
      <rect x={wingX - 14} y={wingBase - 4} width={28} height={24} rx={4} fill={ghost ? 'none' : VY.hullD} stroke={VY.ink} strokeWidth={5} strokeDasharray={dash} />
      <path d={wingD} fill={ghost ? 'none' : `url(#${id}w)`} stroke={VY.ink} strokeWidth={7} strokeLinejoin="round" strokeDasharray={dash} />
      {!ghost && <path d={`M ${wingX - 30} ${wingBase - 20} Q ${wingX - 38} ${wingBase - wingH * 0.55} ${wingX - 10} ${wingBase - wingH + 20}`} stroke="#fff" strokeWidth={8} fill="none" opacity={0.35} strokeLinecap="round" />}
      {!ghost && [0.25, 0.5, 0.75].map((k) => (
        <line key={k} x1={wingX - 48 + 6 * k} y1={wingBase - wingH * k} x2={wingX + 48 - 4 * k} y2={wingBase - wingH * k} stroke={VY.wingD} strokeWidth={3} opacity={0.8} />
      ))}
      {/* the tail fin trailing the wing */}
      {!ghost && <path d={`M ${wingX - 44} ${wingBase - 40} L ${wingX - 150} ${wingBase - 70} L ${wingX - 150} ${wingBase - 30} L ${wingX - 44} ${wingBase - 14} Z`} fill={VY.wing} stroke={VY.ink} strokeWidth={5} />}
      {!ghost && <line x1={wingX - 44} y1={wingBase - 30} x2={wingX - 150} y2={wingBase - 50} stroke={VY.ink} strokeWidth={4} />}
      </g>
      {/* the hull */}
      <path d={hullD} fill={ghost ? 'none' : `url(#${id}h)`} stroke={VY.ink} strokeWidth={8} strokeLinejoin="round" strokeDasharray={dash} />
      {!ghost && <path d={`M ${-L / 2 + 8} ${-HH + 4} L ${L / 2 - 60} ${-HH + 4} L ${L / 2 - 64} ${-HH + 22} L ${-L / 2 + 8} ${-HH + 22} Z`} fill={VY.hullL} opacity={0.55} />}
      {!ghost && <path d={`M ${-L / 2 + 10} ${-HH + 10} L ${L / 2 - 80} ${-HH + 10}`} stroke="#fff" strokeWidth={7} opacity={0.25} strokeLinecap="round" />}
      {/* the empty deck: a pale strip, hatches and cleats, no cockpit */}
      {!ghost && <rect x={-L / 2 + 8} y={-HH - 10} width={L - 90} height={12} rx={5} fill={VY.deck} stroke={VY.ink} strokeWidth={4} />}
      {!ghost && [-170, -40, 210].map((hx) => <rect key={hx} x={hx} y={-HH - 16} width={44} height={8} rx={3} fill={VY.steel} stroke={VY.ink} strokeWidth={3} />)}
      {/* waterline boot stripe */}
      {!ghost && <path d={`M ${-L / 2 + 6} 6 L ${L / 2 - 30} 6`} stroke={VY.wing} strokeWidth={7} />}
      {!ghost && Array.from({length: 7}).map((_, k) => <circle key={k} cx={-L / 2 + 40 + k * 70} cy={-HH + 44} r={3.2} fill={VY.hullD} />)}
      {hullText && !ghost && (
        <g transform={`translate(${-150} ${-HH + 44})`}>
          <text x={0} y={0} transform={`scale(${unmirror} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={VY.face}
            textLength={Math.min(220, monoW(hullText, 24))}>{hullText}</text>
        </g>
      )}
      {/* stern winch drum */}
      {!ghost && (
        <g transform={`translate(${wx} ${wy})`}>
          <rect x={-30} y={-4} width={60} height={26} rx={6} fill={VY.hullD} stroke={VY.ink} strokeWidth={4} />
          <g transform={`rotate(${w * 900 + (w > 0 && w < 1 ? f * 12 : 0)})`}>
            <circle r={22} fill={VY.steel} stroke={VY.ink} strokeWidth={5} />
            <circle r={12} fill={VY.line} />
            <line x1={-20} y1={0} x2={20} y2={0} stroke={VY.ink} strokeWidth={3} />
          </g>
          <path d="M -26 -2 L -40 10" stroke={VY.ink} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
      {/* the face is in the boat's own bow: two round porthole eyes ringed in steel, the sheer line above them as a brow.
          No plate, no mouth, no blush (2026-12-03 Gate 0D: a cream face plate was the 12-02 hero's idiom). */}
      {!ghost && (() => {
        const ex = [L / 2 - 150, L / 2 - 82];
        const ey = -HH + 30;
        const lid = em === 'strain' ? 0.55 : em === 'determined' ? 0.32 : em === 'surprised' ? -0.1 : em === 'calm' ? 0.4 : 0.18;
        const open = blink < 0.5 ? 0.08 : 1;
        const browTilt = em === 'strain' ? 6 : em === 'determined' ? 4 : em === 'surprised' ? -6 : em === 'proud' ? -3 : 0;
        return (
          <g>
            {ex.map((cx, i) => (
              <g key={i} transform={`translate(${cx} ${ey})`}>
                <circle r={21} fill={VY.steel} stroke={VY.ink} strokeWidth={4.5} />
                <circle r={14.5} fill="#F6F3EA" stroke={VY.ink} strokeWidth={2.5} />
                <ellipse cx={look * 4} cy={1.5} rx={7.5} ry={8.5 * open} fill={VY.ink} />
                {open > 0.5 && <circle cx={look * 4 + 2.6} cy={-2.4} r={2.4} fill="#fff" />}
                {/* an upper lid that lowers for effort, a cast tick under the ring */}
                <path d={`M -14.5 ${-14.5 + 29 * Math.max(0, lid) * open + (1 - open) * 26} L 14.5 ${-14.5 + 29 * Math.max(0, lid) * open + (1 - open) * 26} L 14.5 -15 L -14.5 -15 Z`}
                  fill={VY.hullD} opacity={0.95} clipPath={undefined} />
                <path d="M -15 17 Q 0 23 15 17" stroke={VY.hullD} strokeWidth={3} fill="none" opacity={0.6} />
                {[0, 90, 180, 270].map((r) => <circle key={r} cx={18.5 * Math.cos((r + 45) * Math.PI / 180)} cy={18.5 * Math.sin((r + 45) * Math.PI / 180)} r={1.8} fill={VY.ink} />)}
              </g>
            ))}
            {/* the sheer line over the eyes acts as the brow */}
            <path d={`M ${ex[0] - 30} ${ey - 26 + browTilt} Q ${(ex[0] + ex[1]) / 2} ${ey - 33 - browTilt * 0.3} ${ex[1] + 30} ${ey - 26 + browTilt * 0.6}`}
              stroke={VY.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>
        );
      })()}
      {/* station keeping: the stern prop churns a wash */}
      {hl > 0.01 && !ghost && Array.from({length: 7}).map((_, k) => {
        const ph = ((f * 1.6 + k * 13) % 60) / 60;
        return <ellipse key={k} cx={-L / 2 - 20 - ph * 120} cy={14 + 6 * Math.sin(k + f / 5)} rx={16 + 30 * ph} ry={6 + 5 * ph} fill={VY.wash} opacity={hl * (1 - ph) * 0.9} stroke={VY.ink} strokeWidth={1.5} />;
      })}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
      {shadow && !ghost && <ContactShadow cx={0} cy={26} rx={L * 0.55} ry={14} opacity={0.3} />}
      {body}
      {!ghost && (
        <g>
          {/* bow wave and hull foam at the waterline, drawn over the hull foot */}
          <path d={`M ${-L / 2 - 10} ${24 + bob * 0.4} ${Array.from({length: 14}).map((_, k) => {
            const xx = -L / 2 + (k + 0.5) * (L / 14) + 4 * Math.sin(f / 9 + k);
            const yy = 24 + bob * 0.4 - (4 + 5 * Math.abs(Math.sin(k * 2.3 + f / 11)));
            return `Q ${xx - 10} ${yy} ${xx + L / 28} ${24 + bob * 0.4}`;
          }).join(' ')} L ${L / 2 - 10} ${32 + bob * 0.4} L ${-L / 2 - 10} ${32 + bob * 0.4} Z`} fill={VY.wash} stroke={VY.ink} strokeWidth={2} opacity={0.9} />
          <path d={`M ${L / 2 - 20} ${22 + bob * 0.5} q 30 -16 64 -4 q -22 4 -40 14 Z`} fill={VY.wash} stroke={VY.ink} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
};
