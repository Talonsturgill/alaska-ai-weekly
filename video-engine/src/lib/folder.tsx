import React from 'react';
import {INK, LIGHT, tones, paleTones} from './lighting';

/**
 * ModelledFolder, ENGINE ADVANCE, machine pass 2026-12-11 (queue panel-art-flat-props).
 *
 * A file folder lying on a desk that reads as an object at feed size. 12-11's S3 drew its folder as
 * one dark trapezoid with a lighter trapezoid inside it, and all three judges and the flow critic
 * read it as "a dark tray" for four rounds. The shelf's only other folder (polecam `Folder`, 10-10) is
 * one flat kraft fill. What makes a folder read is the things a tray doesn't have:
 *   - a TAB standing up off the back edge of the cover, with a label strip on it;
 *   - SHEET EDGES between the covers, a stack of pale lines along the front and the right edge that
 *     are not quite square to each other;
 *   - the cover's own FORM: a key-to-shade ramp from the upper left (lighting.tsx LIGHT), a rim light
 *     on its lit edges and a scored crease line beside the spine;
 *   - a soft CONTACT SHADOW cast down and right, away from the key, so it sits on the desk.
 * It acts by opening: `open` 0..1 swings the front cover over on its spine (the left edge), rising
 * as it turns, showing its inside face past half way, and the top sheet's ruled page underneath;
 * `riffle` 0..1 fans the sheet edges out on the right, for a beat where the pages are counted.
 *
 * Local frame: origin at the folder's centre on the desk; at s=1 it is `w` x `h` (default 380 x
 * 270) before `tilt` (0 straight down, 1 a low three-quarter look) shortens the depth and thickens
 * the front edge. The cover `color` is any mid value (ink navy, manila, red); paper is pale.
 * No text is drawn unless `label` is given, and the label rides the cover, so it is hidden once the
 * cover has turned past about open 0.3 (where a squeezed label would read as a smear).
 */
export interface ModelledFolderProps {
  f?: number; x: number; y: number; s?: number;
  w?: number; h?: number;
  color?: string; paper?: string;
  open?: number; riffle?: number; tilt?: number;
  sheets?: number; label?: string; tabAt?: number;
  seed?: number; shadow?: boolean; id?: string;
}

const h01 = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const ModelledFolder: React.FC<ModelledFolderProps> = ({
  x, y, s = 1, w = 380, h = 270, color = '#D9B45A', paper = '#F4EEDF',
  open = 0, riffle = 0, tilt = 0.45, sheets = 5, label, tabAt = 0.62, seed = 0, shadow = true, id,
}) => {
  const uid = id ?? `mf-${Math.round(x)}-${Math.round(y)}-${seed}`;
  const t = tones(color);
  const pt = paleTones(paper);
  const W = w;
  const H = h * (1 - 0.42 * clamp01(tilt));         // depth shortens as the view lowers
  const n = Math.max(2, Math.min(9, Math.round(sheets)));
  const T = 6 + n * 2.4 + 10 * clamp01(tilt);         // the front edge: covers plus the stack
  const a = Math.PI * clamp01(open);
  const c = Math.cos(a);
  const rise = Math.sin(a) * (34 + 30 * clamp01(tilt)); // the free edge lifts as it turns
  const k = Math.atan2(-rise, W) * 180 / Math.PI;      // skewY in degrees about the spine
  const fan = 1 + 3 * clamp01(riffle);
  const tabW = W * 0.3, tabH = 30;
  const tabX = -W / 2 + (W - tabW) * clamp01(tabAt);
  const coverD = `M ${-W / 2} ${-H / 2} L ${tabX} ${-H / 2} L ${tabX + 12} ${-H / 2 - tabH} L ${tabX + tabW - 12} ${-H / 2 - tabH} ` +
    `L ${tabX + tabW} ${-H / 2} L ${W / 2} ${-H / 2} L ${W / 2} ${H / 2} L ${-W / 2} ${H / 2} Z`;
  const coverOpen = `translate(0 ${-T}) translate(${-W / 2} 0) scale(${c} 1) skewY(${k}) translate(${W / 2} 0)`;
  const words = (label ?? '').trim();
  const fs = words ? Math.min(24, (tabW - 26) / Math.max(1, words.length * 0.62)) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        {/* card stock, not plastic: key to base to core, no shade stop and no hot corner, because
            the full FormGradient ramp read as a gloss streak on the navy and an olive smudge on manila */}
        <linearGradient id={`${uid}-cv`} x1={0.15} y1={0} x2={0.85} y2={1}>
          <stop offset={0} stopColor={t.key} stopOpacity={1} />
          <stop offset={0.12} stopColor={t.base} />
          <stop offset={0.7} stopColor={t.base} />
          <stop offset={1} stopColor={t.core} />
        </linearGradient>
        <linearGradient id={`${uid}-bk`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={t.core} />
          <stop offset={1} stopColor={t.shade} />
        </linearGradient>
        <linearGradient id={`${uid}-in`} x1={0} y1={0} x2={1} y2={1}>
          <stop offset={0} stopColor={t.key} />
          <stop offset={1} stopColor={t.base} />
        </linearGradient>
        <linearGradient id={`${uid}-hinge`} x1={0} y1={0} x2={1} y2={0}>
          <stop offset={0} stopColor={INK} stopOpacity={0.45} />
          <stop offset={0.5} stopColor={INK} stopOpacity={0.12} />
          <stop offset={1} stopColor={INK} stopOpacity={0} />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={12} />
        </filter>
      </defs>

      {shadow && (
        <rect x={-W / 2 + 10 - LIGHT.dir.x * 18} y={-H / 2 + 4 - LIGHT.dir.y * 10} width={W + 8} height={H + 8} rx={14}
          fill={INK} opacity={0.32} filter={`url(#${uid}-blur)`} />
      )}

      {/* the back cover, lying flat, its front edge a darker band */}
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={6} fill={`url(#${uid}-bk)`} stroke={INK} strokeWidth={5} />
      <rect x={-W / 2 + 3} y={H / 2 - 8} width={W - 6} height={6} fill={t.shade} opacity={0.9} />

      {/* the stack, bottom sheet first: each a little off square, edges showing front and right */}
      {Array.from({length: n}, (_, i) => {
        const up = T * (i + 1) / (n + 1);
        const dx = (h01(i + seed * 7, 1) * 7 - 2) * fan;
        const dy = h01(i + seed * 7, 2) * 4;
        const rot = (h01(i + seed * 7, 3) - 0.5) * 0.9 * fan;
        const top = i === n - 1;
        return (
          <g key={i} transform={`rotate(${rot} 0 ${-up})`}>
            <rect x={-W / 2 + 8 + dx * 0.4} y={-H / 2 + 6 - up} width={W - 14 + dx} height={H - 4 + dy}
              rx={2} fill={i % 2 ? pt.base : pt.core} stroke={INK} strokeWidth={top ? 2.6 : 1.8} />
            {top && Array.from({length: 7}, (_, r) => (
              <line key={r} x1={-W / 2 + 34} x2={W / 2 - 26} y1={-H / 2 + 30 - up + r * (H - 40) / 7}
                y2={-H / 2 + 30 - up + r * (H - 40) / 7} stroke="#9DB3C8" strokeWidth={2} opacity={0.55} />
            ))}
            {top && <line x1={-W / 2 + 54} x2={-W / 2 + 54} y1={-H / 2 + 10 - up} y2={H / 2 - 4 - up}
              stroke="#C0574A" strokeWidth={2} opacity={0.5} />}
          </g>
        );
      })}

      {/* the hinge shade the turning cover casts on the page */}
      {open > 0 && (
        <rect x={-W / 2 + 6} y={-H / 2 + 6 - T} width={W * 0.55 * Math.sin(a) + 1} height={H - 4}
          fill={`url(#${uid}-hinge)`} opacity={Math.sin(a)} />
      )}

      {/* the front cover: its outside while it faces up, its inside once it has turned past half */}
      <g transform={coverOpen}>
        {c >= 0 ? (
          <>
            <path d={coverD} fill={`url(#${uid}-cv)`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            <path d={`M ${-W / 2 + 20} ${-H / 2 + 4} L ${-W / 2 + 20} ${H / 2 - 4}`} stroke={t.shade} strokeWidth={3} />
            <path d={`M ${-W / 2 + 23} ${-H / 2 + 4} L ${-W / 2 + 23} ${H / 2 - 4}`} stroke={t.key} strokeWidth={2} opacity={0.8} />
            <path d={`M ${-W / 2 + 4} ${H / 2 - 4} L ${-W / 2 + 4} ${-H / 2 + 3} L ${tabX} ${-H / 2 + 3} L ${tabX + 12} ${-H / 2 - tabH + 3} L ${tabX + tabW - 14} ${-H / 2 - tabH + 3}`}
              fill="none" stroke={LIGHT.rim} strokeWidth={3} opacity={0.55} strokeLinejoin="round" />
            <path d={`M ${W / 2 - 3} ${-H / 2 + 6} L ${W / 2 - 3} ${H / 2 - 3} L ${-W / 2 + 6} ${H / 2 - 3}`}
              fill="none" stroke={t.shade} strokeWidth={4} opacity={0.8} />
            {words && c > 0.6 && (
              <g>
                <rect x={tabX + 10} y={-H / 2 - tabH + 6} width={tabW - 20} height={tabH - 4} rx={3}
                  fill={pt.base} stroke={INK} strokeWidth={2.5} />
                <text x={tabX + tabW / 2} y={-H / 2 - tabH + 6 + (tabH - 4) / 2 + fs * 0.36} textAnchor="middle"
                  fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={fs} fill={INK}>{words}</text>
              </g>
            )}
          </>
        ) : (
          <>
            <path d={coverD} fill={`url(#${uid}-in)`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            <path d={`M ${-W / 2 + 20} ${-H / 2 + 4} L ${-W / 2 + 20} ${H / 2 - 4}`} stroke={t.core} strokeWidth={3} />
          </>
        )}
      </g>

    </g>
  );
};
