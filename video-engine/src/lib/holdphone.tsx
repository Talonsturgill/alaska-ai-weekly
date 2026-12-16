import React from 'react';
import {objectAct, ObjectAct} from './objectact';
import {MONO} from './prospect';

// =============================================================================
// HoldPhone: HOLDEN, a chunky beige state-office desk phone with a face (NET-NEW 2026-12-16, "On Hold").
//
// A reusable faced hero for any WAIT state in a civic story: a comment period, a permit in review, an appeal,
// a decision on hold. Soft bevelled office plastic, two round line-button eyes with lids and brows, a red HOLD
// lamp for a nose that is the brightest thing in any frame it sits in, a 3 x 4 dial pad above a curved mouth,
// the handset on its cradle as a flat-top hairline with a coiled cord that sways.
//
// Drawn with its BASE CENTRE at (0, 0) before `x, y, s`. Body is HP_W wide and HP_H tall; the handset sits on top.
//   light      0..1  the HOLD lamp (0 off, 1 full); `glow` adds the bloom ring and the red light pool on the ground
//   lift       0..1  the handset rises off its cradle at the cord end, pivoting at the far end (a crack at 0.25)
//   cues             objectAct beats (anticipate, lean in, eyes widen, settle); `toward` per cue
//   look      -1..1  extra eye direction; `lookUp` 0..1 rolls the pupils up and in (crossing at 1)
//   mood             'calm' | 'startled' | 'patient' | 'puzzled' | 'proud' (mouth and brows)
//   slot             draws the receipt slot on the right flank (paper is drawn by the scene)
//   blink            false holds the eyes open
// Ink #1C2433, outline 5 px at scale 1, rim light from the key side (keySide -1 left, 1 right).
// =============================================================================

export const HP = {
  ink: '#1C2433', beige: '#D9C7A3', beigeD: '#B39E78', beigeDD: '#8F7C5A', beigeL: '#F0E4C8',
  key: '#F4EEDF', keyD: '#D8CFB8', red: '#E23B2E', redD: '#A6231B', redL: '#FF8A7A', eyeW: '#FBF7EC', iris: '#2B3550',
};
export const HP_W = 420, HP_H = 250;

export type HoldMood = 'calm' | 'startled' | 'patient' | 'puzzled' | 'proud';

/** the coiled cord as a sine coil along a quadratic path from (x0,y0) to (x1,y1) */
export const CoilCord: React.FC<{x0: number; y0: number; x1: number; y1: number; sag?: number; f: number; coils?: number; amp?: number; stroke?: string}> =
({x0, y0, x1, y1, sag = 60, f, coils = 18, amp = 9, stroke = HP.beigeD}) => {
  const n = coils * 8;
  const cx = (x0 + x1) / 2 + 10 * Math.sin(f / 37), cy = Math.max(y0, y1) + sag + 6 * Math.sin(f / 29);
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
    const L = Math.hypot(dx, dy) || 1;
    const k = amp * Math.sin(t * coils * Math.PI * 2);
    pts.push(`${(bx - (dy / L) * k).toFixed(1)},${(by + (dx / L) * k).toFixed(1)}`);
  }
  const d = `M${pts.join(' L')}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={HP.ink} strokeWidth={8} />
      <path d={d} stroke={stroke} strokeWidth={4.5} />
      <path d={d} stroke={HP.beigeL} strokeWidth={1.4} opacity={0.7} transform="translate(-1 -1.5)" />
    </g>
  );
};

export const HoldPhone: React.FC<{
  f: number; x: number; y: number; s?: number;
  light?: number; glow?: number; lift?: number;
  cues?: number[]; toward?: number; seed?: number; look?: number; lookUp?: number;
  mood?: HoldMood; slot?: boolean; blink?: boolean; keySide?: number; shadow?: boolean;
}> = ({f, x, y, s = 1, light = 1, glow = 1, lift = 0, cues = [], toward = 1, seed = 0, look = 0, lookUp = 0, mood = 'calm', slot = false, blink = true, keySide = -1, shadow = true}) => {
  const a: ObjectAct = objectAct(f, cues, {toward: cues.map(() => toward), seed});
  const ink = HP.ink;
  const W = HP_W, H = HP_H;
  const lookX = Math.max(-1, Math.min(1, look + a.lookMix * a.lookDir + a.saccade * 0.3));
  const breathe = 1 + 0.012 * Math.sin(f / 19 + seed);
  const lamp = Math.max(0, Math.min(1, light)) * (0.82 + 0.18 * (0.5 + 0.5 * Math.sin(f / 9)));
  const wide = Math.max(a.wide, mood === 'startled' ? 0.9 : 0);
  const browLift = (mood === 'startled' ? -10 : mood === 'puzzled' ? -4 : mood === 'proud' ? -3 : 0) + a.brow;
  // body silhouette: a bevelled wedge, front face lower than the back
  const top = -H, front = -H * 0.42;
  const bodyPath = `M${-W / 2} 0 L${-W / 2 + 18} ${front} Q${-W / 2 + 26} ${top + 34} ${-W / 2 + 70} ${top + 20} L${W / 2 - 70} ${top + 20} Q${W / 2 - 26} ${top + 34} ${W / 2 - 18} ${front} L${W / 2} 0 Z`;
  const facePath = `M${-W / 2 + 26} -6 L${-W / 2 + 40} ${front + 6} L${W / 2 - 40} ${front + 6} L${W / 2 - 26} -6 Z`;
  const eye = (cx: number, side: number) => {
    const r = 34 + wide * 5;
    const closed = blink && a.blink && f > 20 && mood !== 'startled';
    const half = mood === 'patient' ? 0.38 : mood === 'calm' ? 0.18 : 0;
    const px = lookX * 11 + side * lookUp * 7, py = -lookUp * 12 - wide * 2;
    return (
      <g>
        <circle cx={cx} cy={-H * 0.66} r={r + 7} fill={HP.beigeD} stroke={ink} strokeWidth={4.5} />
        <circle cx={cx} cy={-H * 0.66} r={r} fill={HP.eyeW} stroke={ink} strokeWidth={4} />
        {closed ? (
          <path d={`M${cx - r + 6} ${-H * 0.66} Q${cx} ${-H * 0.66 + 14} ${cx + r - 6} ${-H * 0.66}`} stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        ) : (
          <g>
            <circle cx={cx + px} cy={-H * 0.66 + py} r={15 - wide * 2} fill={HP.iris} />
            <circle cx={cx + px - 5} cy={-H * 0.66 + py - 6} r={5} fill="#FFFFFF" />
            {half > 0 && <path d={`M${cx - r} ${-H * 0.66} A${r} ${r} 0 0 1 ${cx + r} ${-H * 0.66} L${cx + r} ${-H * 0.66 - r * (1 - half * 2) } Z`} fill={HP.beigeD} opacity={0} />}
            {half > 0 && <rect x={cx - r} y={-H * 0.66 - r} width={r * 2} height={r * half * 2} fill={HP.beigeD} stroke={ink} strokeWidth={3.5} clipPath={`circle(${r}px at ${r}px ${r}px)`} rx={r * 0.2} />}
          </g>
        )}
        {/* brow: a short bevel bar that lifts and tilts */}
        <path d={`M${cx - 30} ${-H * 0.66 - r - 16} Q${cx} ${-H * 0.66 - r - 24} ${cx + 30} ${-H * 0.66 - r - 16}`} stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round"
          transform={`translate(0 ${browLift}) rotate(${(mood === 'puzzled' ? 10 : 0) * side} ${cx} ${-H * 0.66 - r - 18})`} />
      </g>
    );
  };
  // the mouth: a curved rule under the dial pad
  const mouthCurve = mood === 'startled' ? 0 : mood === 'puzzled' ? -4 : mood === 'proud' ? 12 : mood === 'patient' ? 3 : 7;
  const mouthOpen = mood === 'startled' ? 16 : 0;
  // handset: pivots at its far (right) end; lift raises the left (cord) end
  const hsAng = -lift * 24;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow && <ellipse cx={18} cy={4} rx={W * 0.58} ry={22} fill="#1A2140" opacity={0.3} />}
      {glow > 0 && lamp > 0.05 && <ellipse cx={0} cy={6} rx={W * 0.5} ry={30} fill={HP.red} opacity={0.16 * lamp * glow} />}
      <g transform={`rotate(${a.lean * 0.5}) translate(0 ${-a.lift * 0.5}) scale(${a.sx * breathe} ${a.sy / breathe})`}>
        {/* the back bevel and thickness */}
        <path d={bodyPath} fill={HP.beigeDD} stroke={ink} strokeWidth={5} strokeLinejoin="round" transform="translate(8 6)" />
        <path d={bodyPath} fill={HP.beige} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
        {/* core shade on the far side, rim on the key side */}
        <path d={bodyPath} fill={HP.beigeD} opacity={0.45} clipPath="inset(0 0 0 55%)" transform={keySide > 0 ? 'scale(-1 1)' : undefined} />
        <path d={`M${keySide * (W / 2 - 24)} ${front} Q${keySide * (W / 2 - 34)} ${top + 40} ${keySide * (W / 2 - 74)} ${top + 26}`} stroke={HP.beigeL} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.9} />
        <path d={facePath} fill={HP.beigeD} stroke={ink} strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
        {/* the cradle prongs */}
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <rect x={sd * 120 - 26} y={top + 2} width={52} height={26} rx={9} fill={HP.beigeD} stroke={ink} strokeWidth={4} />
            <rect x={sd * 120 - 16} y={top + 8} width={32} height={8} rx={4} fill={HP.beigeDD} />
          </g>
        ))}
        {eye(-92, -1)}
        {eye(92, 1)}
        {/* the HOLD lamp as the nose */}
        <g>
          {glow > 0 && lamp > 0.05 && (
            <g opacity={lamp * glow}>
              <circle cx={0} cy={-H * 0.6} r={78} fill={HP.red} opacity={0.12} />
              <circle cx={0} cy={-H * 0.6} r={54} fill={HP.red} opacity={0.2} />
            </g>
          )}
          <circle cx={0} cy={-H * 0.6} r={33} fill={HP.beigeDD} stroke={ink} strokeWidth={4.5} />
          <circle cx={0} cy={-H * 0.6} r={25} fill={lamp > 0.05 ? HP.red : HP.redD} stroke={ink} strokeWidth={3.5} />
          <circle cx={0} cy={-H * 0.6} r={25} fill={HP.redL} opacity={0.55 * lamp} />
          <ellipse cx={-8} cy={-H * 0.6 - 9} rx={8} ry={5} fill="#FFFFFF" opacity={0.55 + 0.35 * lamp} />
          <text x={0} y={-H * 0.6 + 52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} letterSpacing={2} fill={ink}>HOLD</text>
        </g>
        {/* the dial pad, 3 x 4 keys */}
        {Array.from({length: 12}, (_, i) => {
          const c = i % 3, r = Math.floor(i / 3);
          const kx = -54 + c * 54, ky = -H * 0.36 + r * 0;
          return r === 0 ? (
            <g key={i}>
              {[0, 1, 2].map(() => null)}
            </g>
          ) : null;
        })}
        {Array.from({length: 9}, (_, i) => {
          const c = i % 3, r = Math.floor(i / 3);
          const kx = -60 + c * 60, ky = -H * 0.36 + r * 30;
          const press = a.perform > 0 && (Math.floor(f / 4) + i) % 7 === 0 ? 2 : 0;
          return (
            <g key={`k${i}`}>
              <rect x={kx - 22} y={ky - 11 + press} width={44} height={24} rx={6} fill={HP.keyD} stroke={ink} strokeWidth={3} transform="translate(2 3)" />
              <rect x={kx - 22} y={ky - 13 + press} width={44} height={24} rx={6} fill={HP.key} stroke={ink} strokeWidth={3} />
              <text x={kx} y={ky + 4 + press} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={ink} opacity={0.75}>{i + 1}</text>
            </g>
          );
        })}
        {/* the mouth under the pad */}
        <path d={`M-82 -22 Q0 ${-22 + mouthCurve + mouthOpen} 82 -22`} stroke={ink} strokeWidth={6} fill={mouthOpen ? HP.iris : 'none'} strokeLinecap="round" />
        {mouthOpen > 0 && <path d={`M-82 -22 Q0 ${-22 - 6} 82 -22`} stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />}
        {slot && (
          <g>
            <rect x={W / 2 - 44} y={-H * 0.3} width={14} height={70} rx={4} fill={HP.ink} />
            <rect x={W / 2 - 42} y={-H * 0.3 + 4} width={5} height={62} rx={2} fill={HP.beigeDD} />
          </g>
        )}
        {/* the handset on its cradle, pivoting at its right end */}
        <g transform={`rotate(${hsAng} ${150} ${top - 6})`}>
          <path d={`M-178 ${top - 4} Q-186 ${top - 52} -140 ${top - 58} L140 ${top - 58} Q186 ${top - 52} 178 ${top - 4} Q170 ${top + 14} 130 ${top + 8} L-130 ${top + 8} Q-170 ${top + 14} -178 ${top - 4} Z`}
            fill={HP.beige} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M-150 ${top - 46} L150 ${top - 46}`} stroke={HP.beigeL} strokeWidth={7} strokeLinecap="round" opacity={0.85} />
          <path d={`M-170 ${top - 2} Q-120 ${top + 4} -90 ${top - 6}`} stroke={HP.beigeDD} strokeWidth={5} fill="none" opacity={0.7} />
          {[-150, 150].map((ex) => (
            <g key={ex}>
              <ellipse cx={ex} cy={top + 2} rx={36} ry={12} fill={HP.beigeD} stroke={ink} strokeWidth={4} />
              {[-14, 0, 14].map((hx) => <circle key={hx} cx={ex + hx} cy={top + 2} r={2.6} fill={ink} opacity={0.7} />)}
            </g>
          ))}
        </g>
      </g>
    </g>
  );
};

/** where the cord leaves the handset's left end (for a scene drawing a CoilCord), in the phone's local frame before x, y, s */
export const hpCordAnchor = (lift = 0) => {
  const ang = (-lift * 24 * Math.PI) / 180;
  const px = 150, py = -HP_H - 6;
  const dx = -178 - px, dy = -HP_H + 2 - py;
  return {x: px + dx * Math.cos(ang) - dy * Math.sin(ang), y: py + dx * Math.sin(ang) + dy * Math.cos(ang)};
};
