import React from 'react';
import {INK} from './lighting';
import {objectAct} from './objectact';

// ============================================================================
// VISION — the MACHINE-VISION OVERLAY layer (CRAFT ADVANCE 2026-08-07)
//
// Why this exists: this channel keeps telling stories about machines that
// PERCEIVE (the satellite eye, the seismic ear, the plate reader, and now a
// robot that finds a fish's brain), and every one of those runs hand-rolled
// its own reticle inside its own episode file. Nothing compounded. This makes
// perception itself a first-class, parameterised library layer.
//
// The design rule that matters: a perception overlay is the ONLY EMISSIVE
// thing in a frame. It does not reflect the scene's light, it emits its own.
// So it is drawn with hairline strokes and a bloom that never washes out the
// subject underneath, and its color should appear nowhere else in the film.
//
// Anatomy, per docs/craft/DISPATCH_STANDARD.md §0: a reticle that has already
// locked is a still photograph. SearchReticle therefore never stops moving —
// it samples on an irrational period so a hold of any length still breathes.
// ============================================================================

export const CYAN = '#39d7e6';

const H = (n: number) => (Math.imul(n + 17, 2654435761) >>> 0) / 4294967295;

/** Deterministic drifting search point. Never rests, so a long hold cannot go quiet. */
export function searchDrift(f: number, seed = 0, amp = 26): {dx: number; dy: number} {
  const p = seed * 2.399963;
  return {
    dx: amp * (0.62 * Math.sin(f / 11.3 + p) + 0.38 * Math.sin(f / 4.7 + p * 1.7)),
    dy: amp * (0.55 * Math.cos(f / 13.9 + p * 1.3) + 0.31 * Math.sin(f / 6.1 + p * 2.2)),
  };
}

/**
 * The searching reticle. `lock` 0..1 drives it from hunting (wide, jittering,
 * sampling ghosts) to locked (tight, still-but-breathing, corner ticks in).
 */
export const SearchReticle: React.FC<{
  x: number; y: number; f: number; lock?: number; seed?: number;
  r?: number; color?: string; ghosts?: number; label?: string;
}> = ({x, y, f, lock = 0, seed = 0, r = 62, color = CYAN, ghosts = 5, label}) => {
  const L = Math.max(0, Math.min(1, lock));
  const d = searchDrift(f, seed, 26 * (1 - L));
  const rad = r * (1 - 0.42 * L);
  // corner ticks converge from outside; overshoot slightly at ~0.8 then settle
  const over = L < 0.8 ? L / 0.8 : 1 + (1 - (L - 0.8) / 0.2) * 0.08;
  const gap = rad * (1.85 - 1.0 * Math.min(1, over));
  const breathe = 1 + 0.018 * Math.sin(f / 9.1 + seed);
  return (
    <g transform={`translate(${x + d.dx},${y + d.dy})`} opacity={0.96}>
      {/* rejected candidates ghost out around the search — only while hunting */}
      {L < 0.92 && Array.from({length: ghosts}).map((_, i) => {
        const g = searchDrift(f + i * 37, seed + i * 3 + 1, 78 * (1 - L));
        const a = (1 - L) * 0.3 * (0.4 + 0.6 * H(i + seed));
        return <circle key={i} cx={g.dx} cy={g.dy} r={7} fill="none" stroke={color}
                       strokeWidth={2} opacity={a} />;
      })}
      {/* the bloom: soft, never washes the subject */}
      <circle r={rad * 1.5 * breathe} fill={color} opacity={0.06 + 0.10 * L} />
      {/* the ring. A PERFECT CIRCLE: the only one in this film. */}
      <circle r={rad * breathe} fill="none" stroke={color} strokeWidth={2.4}
              opacity={0.55 + 0.45 * L} strokeDasharray={L > 0.9 ? undefined : '7 9'} />
      <circle r={2.6 + 2.2 * L} fill={color} />
      {/* four converging corner ticks */}
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={`M${gap},-12 L${gap},12`} stroke={color} strokeWidth={3}
                opacity={0.35 + 0.65 * L} strokeLinecap="round" />
        </g>
      ))}
      {label && (
        <text x={0} y={rad + 34} textAnchor="middle" fontFamily="JetBrains Mono, monospace"
              fontSize={22} fill={color} opacity={0.5 + 0.5 * L} letterSpacing={2}>{label}</text>
      )}
    </g>
  );
};

/** A mark that has NOT landed: dotted, unlit, and slowly rotating so it reads as waiting. */
export const PendingMark: React.FC<{
  x: number; y: number; f: number; r?: number; color?: string; label?: string; op?: number;
}> = ({x, y, f, r = 54, color = CYAN, label, op = 1}) => (
  <g transform={`translate(${x},${y})`} opacity={op}>
    <circle r={r} fill="none" stroke={color} strokeWidth={2.6} opacity={0.42}
            strokeDasharray="9 13" strokeDashoffset={-f * 0.5} />
    <circle r={r * 0.16} fill="none" stroke={color} strokeWidth={2.2} opacity={0.42} />
    {label && (
      <text x={0} y={r + 32} textAnchor="middle" fontFamily="JetBrains Mono, monospace"
            fontSize={20} fill={color} opacity={0.45} letterSpacing={2}>{label}</text>
    )}
  </g>
);

/**
 * N targets, each with its TRUE point in an independently placed spot.
 * This is the whole thesis of the 2026-08-07 dispatch as a component: the
 * target is not where a template says it is, so `offsets` are passed in per
 * target rather than derived from the shape.
 */
export const CandidateField: React.FC<{
  targets: {x: number; y: number; tx: number; ty: number}[];
  f: number; reveal?: number; color?: string;
}> = ({targets, f, reveal = 1, color = CYAN}) => (
  <g>
    {targets.map((t, i) => {
      const on = Math.max(0, Math.min(1, reveal * targets.length - i));
      if (on <= 0) return null;
      return (
        <g key={i} opacity={on}>
          {/* where a fixed template would have guessed: always the same relative spot */}
          <circle cx={t.x} cy={t.y} r={9} fill="none" stroke="#ffffff" strokeWidth={2}
                  opacity={0.22 * on} strokeDasharray="4 5" />
          {/* where the point ACTUALLY is */}
          <SearchReticle x={t.tx} y={t.ty} f={f} lock={on} seed={i * 5 + 2} r={44} color={color} />
        </g>
      );
    })}
  </g>
);

/** A soft confidence pulse. Fires once on a lock; use sparingly. */
export const ConfidenceBloom: React.FC<{x: number; y: number; t: number; color?: string}> = ({
  x, y, t, color = CYAN,
}) => {
  const k = Math.max(0, Math.min(1, t));
  if (k <= 0 || k >= 1) return null;
  return <circle cx={x} cy={y} r={40 + k * 130} fill="none" stroke={color}
                 strokeWidth={3 * (1 - k)} opacity={0.5 * (1 - k)} />;
};

/** Hairline scan grid, for a shot that is explicitly the machine's own view. */
export const VisionGrid: React.FC<{f: number; op?: number; color?: string}> = ({
  f, op = 0.14, color = CYAN,
}) => (
  <g opacity={op}>
    {Array.from({length: 13}).map((_, i) => (
      <line key={`v${i}`} x1={i * 90} y1={0} x2={i * 90} y2={1920} stroke={color} strokeWidth={1} />
    ))}
    {Array.from({length: 22}).map((_, i) => (
      <line key={`h${i}`} x1={0} y1={i * 90} x2={1080} y2={i * 90} stroke={color} strokeWidth={1} />
    ))}
    <rect x={0} y={((f * 3) % 1920)} width={1080} height={3} fill={color} opacity={0.5} />
  </g>
);

/** Ink-outlined chip used to LABEL a claim as the company's, never as fact. */
export const ClaimChip: React.FC<{
  x: number; y: number; text: string; sub?: string; op?: number; w?: number;
}> = ({x, y, text, sub, op = 1, w}) => {
  const width = w ?? Math.max(220, text.length * 21 + 64);
  const titleSize = Math.max(18, Math.min(30, (width - 36) / Math.max(1, text.length * 0.62)));
  const subSize = sub ? Math.max(14, Math.min(19, (width - 36) / Math.max(1, sub.length * 0.62))) : 19;
  return (
    <g transform={`translate(${x},${y})`} opacity={op}>
      <rect x={-width / 2 + 6} y={-30 + 7} width={width} height={sub ? 92 : 60} fill={INK} opacity={0.28} />
      <rect x={-width / 2} y={-30} width={width} height={sub ? 92 : 60} fill="#f2ece0"
            stroke={INK} strokeWidth={4} />
      <rect x={-width / 2} y={-30} width={width} height={12} fill="#a9793c" />
      <text x={0} y={16} textAnchor="middle" fontFamily="Archivo, Arial Black, sans-serif"
            fontWeight={900} fontSize={titleSize} fill={INK} letterSpacing={0.5}>{text}</text>
      {sub && (
        <text x={0} y={50} textAnchor="middle" fontFamily="JetBrains Mono, monospace"
              fontSize={subSize} fill={INK} opacity={0.72} letterSpacing={2}>{sub}</text>
      )}
    </g>
  );
};

// ============================================================================
// BRACK, NET-NEW 2026-12-30, HERO of "Every Bear in a Box". An object
// detector's own output as a character: a cyan bounding box with thick bracket
// corners (SearchReticle's four-bracket lock geometry, squared) and a face tab
// on its top edge with dot eyes and brow bars. The box is the emissive layer,
// so its cyan appears nowhere else in a frame.
// ============================================================================
export type BrackEmotion = 'proud' | 'eager' | 'sheepish' | 'sweat' | 'innocent' | 'unimpressed' | 'blink' | 'calm';
export const BRACK = {cyan: CYAN, cyanD: '#1E9AAB', grey: '#5F6369', greyD: '#3E4146', amber: '#FFC861', ink: '#14181F', tab: '#0F2A33'};
const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b), k = Math.max(0, Math.min(1, t));
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/**
 * Brack. Origin is the box centre. `w`, `h` the box size. `lock` 0..1 closes the corners from a loose
 * hunt (wide, dashed) to a snapped box with an overshoot ring. `grey` 0..1 cools cyan to dark ash and
 * droops the brackets up to 18 degrees. `warm` 0..1 closes the brackets into one rounded amber frame with
 * a check tick on the tab (a person found a bear inside). `turn` -1..1 swivels the face tab toward a
 * point. `squash` is a one-off landing squash (+ wide, - tall). `face={false}` for tiny scatter boxes.
 */
export const Brack: React.FC<{
  x: number; y: number; w?: number; h?: number; f: number; lock?: number; grey?: number; warm?: number;
  emotion?: BrackEmotion; turn?: number; squash?: number; face?: boolean; seed?: number; stroke?: number; op?: number;
  /** acting beats (lib/objectact.ts): frames to perform on, and the side each cue is on (-1..1) */
  cues?: number[]; toward?: number[];
}> = ({x, y, w = 160, h = 130, f, lock = 1, grey = 0, warm = 0, emotion = 'proud', turn: turn0 = 0, squash = 0, face = true, seed = 0, stroke = 9, op = 1, cues = [], toward}) => {
  const A = cues.length ? objectAct(f, cues, {toward, seed}) : null;
  const turn = A ? turn0 + (A.lookDir * A.lookMix + A.saccade) * 0.6 : turn0;
  const L = Math.max(0, Math.min(1, lock));
  const G = Math.max(0, Math.min(1, grey));
  const Wm = Math.max(0, Math.min(1, warm));
  const breathe = 1 + 0.015 * Math.sin(f / 9.3 + seed * 1.7);
  const sx = (1 + 0.12 * squash) * breathe * (A ? A.sx : 1), sy = (1 - 0.12 * squash) * breathe * (A ? A.sy : 1);
  const hunt = (1 - L);
  const gw = w / 2 + 40 * hunt, gh = h / 2 + 34 * hunt;
  const arm = Math.min(w, h) * (0.3 + 0.2 * Wm);
  const col = Wm > 0.02 ? mixHex(CYAN, BRACK.amber, Wm) : mixHex(CYAN, BRACK.grey, G);
  const droop = 18 * G * (1 - Wm);
  const corners: [number, number, number][] = [[-1, -1, 0], [1, -1, 90], [1, 1, 180], [-1, 1, 270]];
  const blinkOn = emotion === 'blink' || (A ? A.blink : Math.sin(f / 23 + seed * 3) > 0.985);
  return (
    <g transform={`translate(${x} ${y + (A ? A.lift * 0.5 : 0)}) rotate(${A ? A.lean * 0.4 : 0}) scale(${sx} ${sy})`} opacity={op}>
      {/* soft emissive bloom inside, never washing the subject */}
      <rect x={-gw} y={-gh} width={gw * 2} height={gh * 2} rx={8} fill={col} opacity={(0.05 + 0.06 * L) * (1 - 0.7 * G)} />
      {Wm > 0.02 && (
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill="none" stroke={BRACK.amber} strokeWidth={6} opacity={Wm} />
      )}
      {corners.map(([cx, cy, rot], i) => {
        const dr = (i % 2 ? -1 : 1) * droop;
        return (
          <g key={i} transform={`translate(${cx * gw} ${cy * gh}) rotate(${rot + dr})`}>
            <path d={`M0,${arm} L0,0 L${arm},0`} fill="none" stroke={BRACK.ink} strokeWidth={stroke + 5} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
            <path d={`M0,${arm} L0,0 L${arm},0`} fill="none" stroke={col} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={L < 0.6 ? '10 8' : undefined} />
            <path d={`M${stroke * 0.25},${arm * 0.8} L${stroke * 0.25},${stroke * 0.25} L${arm * 0.8},${stroke * 0.25}`} fill="none" stroke="#E9FDFF" strokeWidth={2} opacity={0.5 * (1 - G)} />
          </g>
        );
      })}
      {face && (
        <g transform={`translate(${turn * w * 0.18} ${-gh - 6}) rotate(${turn * 8}) scale(${1 - 0.25 * G * (1 - Wm)} ${1 - 0.55 * G * (1 - Wm)})`}>
          <rect x={-34} y={-46} width={68} height={46} rx={10} fill={BRACK.ink} />
          <rect x={-31} y={-43} width={62} height={40} rx={8} fill={Wm > 0.5 ? '#3A2A10' : BRACK.tab} stroke={col} strokeWidth={3} />
          {Wm > 0.5 ? (
            <path d="M-12,-23 l8,8 l16,-16" fill="none" stroke={BRACK.amber} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <g>
              {[-12, 12].map((ex, k) => {
                const look = turn * 4;
                const lid = emotion === 'unimpressed' ? 0.45 : emotion === 'sheepish' ? 0.3 : 0;
                return blinkOn ? (
                  <path key={k} d={`M${ex - 5 + look},-22 h10`} stroke={col} strokeWidth={3} strokeLinecap="round" />
                ) : (
                  <g key={k}>
                    <ellipse cx={ex + look} cy={-22 + lid * 2} rx={4.5} ry={5.5 * (1 - lid)} fill="#E9FDFF" />
                  </g>
                );
              })}
              {[-12, 12].map((ex, k) => {
                const side = k ? 1 : -1;
                const tilt = emotion === 'proud' ? -side * 10 : emotion === 'sheepish' || emotion === 'sweat' ? side * 14 : emotion === 'eager' ? -side * 6 : emotion === 'unimpressed' ? 0 : -side * 4;
                const lift = (emotion === 'proud' || emotion === 'eager' ? -4 : emotion === 'innocent' ? -6 : 0) + (A ? A.brow * 0.3 : 0);
                return <path key={k} d={`M${ex - 7},${-33 + lift} h14`} stroke={col} strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${tilt} ${ex} ${-33 + lift})`} />;
              })}
              {emotion === 'sweat' && <path d="M26,-40 q4,7 0,10 q-4,-3 0,-10 Z" fill="#BFF3FA" opacity={0.9} />}
            </g>
          )}
        </g>
      )}
    </g>
  );
};
