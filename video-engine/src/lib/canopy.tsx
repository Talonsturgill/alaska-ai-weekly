import React, {useMemo} from 'react';
import {tones} from './lighting';

/**
 * TopCanopy: a forest seen from above, for any aerial, satellite or map-like shot of boreal or coastal
 * forest (engine advance, machine pass 2026-11-29; queue basin-canopy-texture, and the 11-28
 * one-outdoor-vocabulary item it shares a root with).
 *
 * WHY. Ep1129 drew its overhead forest as a lattice of inked circles, one per cell, three colours picked by
 * a hash. The flow critic labelled it a texture artifact ("bubble wrap at thumb scale") on five frames and
 * two seats wrote "flat canopy circles" and "flat canopy texture". A lattice reads as a pattern rather than
 * trees for three reasons, and each is a rule here:
 *   1. Every cell was the same shape at the same spacing. Here crowns are jittered on a blue-noise-ish grid,
 *      sized by stand and by a per-tree hash, and broadleaf crowns are CLUSTERS of three to five lobes
 *      while spruce crowns are ragged stars (a conifer seen from above).
 *   2. Every circle carried its own full ink line, so the ink was the texture. Here each crown is inked
 *      once around its lobe union (ink first, fills over it) and drawn in y order, so a stand reads as a
 *      mass with crowns inside it.
 *   3. There was no light. Here every crown has a shade body, a mid tone shifted toward the key (upper
 *      left by default) and a key highlight, and casts a shadow down-right onto the understory, so the
 *      forest has relief at feed size.
 * Species come in STANDS, not salt-and-pepper: a low-frequency field picks spruce, broadleaf or open
 * muskeg per area, so the forest has boundaries a judge can read as real ground.
 *
 * MOTION. `wind` 0..1 drives a gust band that travels across the box (`gustDir` degrees, default left to
 * right) lifting the key highlights it passes and nudging crowns, with broadleaf (aspen) crowns
 * quaking harder than spruce. At the default 0.6 a held aerial keeps a travelling element of its own.
 *
 * Coordinates: parent px. The canopy fills the box (x, y, w, h); clip it yourself if it must stop at a
 * river or coastline. Geometry is memoised on the static props, so only the light and sway are per frame.
 */
export interface CanopyColors {
  spruce: string;      // dark conifer body
  broadleaf: string;   // aspen / birch body
  ground: string;      // understory showing between crowns
  muskeg: string;      // open bog where the field says no forest
  ink: string;
  shadow: string;      // cast shadow on the understory
  silver?: string;     // optional highlight tint for flagged crowns (leafminer silver and the like)
}

export const CANOPY_DEFAULT: CanopyColors = {
  spruce: '#2A5A4E', broadleaf: '#86A85A', ground: '#26392B', muskeg: '#8C8E5A',
  ink: '#14201E', shadow: '#0F1B16',
};

export interface CanopyCrown {
  x: number; y: number; r: number;
  kind: 'spruce' | 'broadleaf';
  lobes: {dx: number; dy: number; r: number}[];   // broadleaf only
  star: number[];                                  // spruce only: radius multipliers per point
  rot: number;
  v: number;                                       // per-tree value jitter 0..1
  ph: number;                                      // sway phase
}

const h01 = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

/** value noise on a coarse lattice, smoothly interpolated, 0..1 */
function field(seed: number, x: number, y: number, cell: number): number {
  const gx = x / cell, gy = y / cell;
  const i = Math.floor(gx), j = Math.floor(gy);
  const fx = smooth(gx - i), fy = smooth(gy - j);
  const a = h01(seed + i * 17.3, j * 3.1), b = h01(seed + (i + 1) * 17.3, j * 3.1);
  const c = h01(seed + i * 17.3, (j + 1) * 3.1), d = h01(seed + (i + 1) * 17.3, (j + 1) * 3.1);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

/** The crowns TopCanopy draws, exported so a scene can pin a ring, a tag or a silver flag ON a real crown. */
export function canopyCrowns(w: number, h: number, opts: {seed?: number; crown?: number; spruceShare?: number; open?: number} = {}): CanopyCrown[] {
  const {seed = 7, crown = 22, spruceShare = 0.5, open = 0.15} = opts;
  const cell = crown * 1.55;
  const standCell = Math.max(160, crown * 11);
  const out: CanopyCrown[] = [];
  const nx = Math.ceil(w / cell) + 2, ny = Math.ceil(h / cell) + 2;
  for (let j = -1; j < ny; j++) {
    for (let i = -1; i < nx; i++) {
      const k = (j + 7) * 1009 + i;
      const x = (i + 0.5 + (j % 2 ? 0.5 : 0) + 0.8 * (h01(seed + 1, k) - 0.5)) * cell;
      const y = (j + 0.5 + 0.8 * (h01(seed + 2, k) - 0.5)) * cell;
      const opn = field(seed + 50, x, y, standCell * 0.8);
      if (opn < open * 0.9 && h01(seed + 3, k) > 0.18) continue;            // muskeg opening, a few stragglers
      const sp = field(seed + 90, x, y, standCell);
      const spruce = sp < spruceShare ? h01(seed + 4, k) > 0.08 : h01(seed + 4, k) < 0.1;
      const edge = clamp01(opn / Math.max(0.01, open * 1.6));               // smaller trees toward an opening
      const r = crown * (spruce ? 0.92 : 1.08) * (0.62 + 0.55 * h01(seed + 5, k)) * (0.65 + 0.35 * edge);
      const lobes = spruce ? [] : Array.from({length: 3 + Math.floor(h01(seed + 6, k) * 3)}).map((_, n, arr) => {
        const a = (n / arr.length) * Math.PI * 2 + h01(seed + 7, k) * 6.28;
        const d = r * (0.32 + 0.18 * h01(seed + 8, k * 7 + n));
        return {dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: r * (0.52 + 0.2 * h01(seed + 9, k * 7 + n))};
      });
      const pts = 9 + Math.floor(h01(seed + 10, k) * 4);
      const star = spruce ? Array.from({length: pts * 2}).map((_, n) => (n % 2 ? 0.6 + 0.12 * h01(seed + 11, k * 13 + n) : 0.88 + 0.22 * h01(seed + 12, k * 13 + n))) : [];
      out.push({x, y, r, kind: spruce ? 'spruce' : 'broadleaf', lobes, star, rot: h01(seed + 13, k) * 6.28,
        v: h01(seed + 14, k), ph: h01(seed + 15, k) * 6.28});
      // spruce stands are closed: an infill spire in the hollow between grid crowns, most of the time
      if (spruce && h01(seed + 16, k) < 0.7 * edge) {
        const r2 = r * (0.6 + 0.2 * h01(seed + 17, k));
        const star2 = Array.from({length: pts * 2}).map((_, n) => (n % 2 ? 0.62 : 0.9 + 0.2 * h01(seed + 18, k * 13 + n)));
        out.push({x: x + cell * 0.5, y: y + cell * 0.45, r: r2, kind: 'spruce', lobes: [], star: star2,
          rot: h01(seed + 19, k) * 6.28, v: h01(seed + 20, k), ph: h01(seed + 21, k) * 6.28});
      }
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

const circ = (cx: number, cy: number, r: number) =>
  `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

/** the crown silhouette, offset (ox, oy) and scaled by k about its own centre */
function crownPath(c: CanopyCrown, ox = 0, oy = 0, k = 1): string {
  const cx = c.x + ox, cy = c.y + oy;
  if (c.kind === 'broadleaf') {
    return circ(cx, cy, c.r * 0.62 * k) + ' ' + c.lobes.map((l) => circ(cx + l.dx * k, cy + l.dy * k, l.r * k)).join(' ');
  }
  const n = c.star.length;
  return c.star.map((m, i) => {
    const a = c.rot + (i / n) * Math.PI * 2;
    return `${i ? 'L' : 'M'} ${(cx + Math.cos(a) * c.r * m * k).toFixed(1)} ${(cy + Math.sin(a) * c.r * m * k).toFixed(1)}`;
  }).join(' ') + ' Z';
}

export const TopCanopy: React.FC<{
  f: number;
  x: number; y: number; w: number; h: number;
  seed?: number;
  crown?: number;          // typical crown radius in px (22 reads as trees at feed size in a 1080 frame)
  spruceShare?: number;    // 0..1 share of the area in spruce stands (Interior lowland about 0.5)
  open?: number;           // 0..1 share of open muskeg
  wind?: number;           // 0..1 gust strength, 0 = still
  gustDir?: number;        // degrees, 0 = the gust travels left to right
  keyAngle?: number;       // degrees the key light comes FROM, default 225 (upper left)
  colors?: Partial<CanopyColors>;
  silver?: (c: CanopyCrown, i: number) => number;   // 0..1 per crown, tints its key toward colors.silver
  ink?: number;            // ink line width, 0 for none
  id?: string;
}> = ({f, x, y, w, h, seed = 7, crown = 22, spruceShare = 0.5, open = 0.15, wind = 0.6, gustDir = 0,
  keyAngle = 225, colors, silver, ink = 1.6, id = 'tc'}) => {
  const C = {...CANOPY_DEFAULT, ...colors};
  const crowns = useMemo(() => canopyCrowns(w, h, {seed, crown, spruceShare, open}), [w, h, seed, crown, spruceShare, open]);
  const ts = useMemo(() => ({spruce: tones(C.spruce), broad: tones(C.broadleaf)}), [C.spruce, C.broadleaf]);
  const ka = (keyAngle * Math.PI) / 180;
  const kx = Math.cos(ka), ky = Math.sin(ka);            // toward the key
  const ga = (gustDir * Math.PI) / 180;
  const gx = Math.cos(ga), gy = Math.sin(ga);
  const span = Math.abs(w * gx) + Math.abs(h * gy) + 600;
  const front = ((f * 9) % span) - 300;                  // the gust band's position along gustDir
  const gust = (c: CanopyCrown) => {
    const along = c.x * gx + c.y * gy;
    const d = (along - front) / 170;
    return wind * Math.exp(-d * d);
  };
  const clip = `${id}-clip`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={clip}><rect x={0} y={0} width={w} height={h} /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect x={0} y={0} width={w} height={h} fill={C.ground} />
        {/* open muskeg patches show through where the stand field says no forest */}
        <path d={crowns.length ? openings(w, h, seed, crown, open) : ''} fill={C.muskeg} opacity={0.9} />
        {/* cast shadows, down and away from the key, all under every crown */}
        <path d={crowns.map((c) => crownPath(c, -kx * c.r * 0.55, -ky * c.r * 0.55, 1.02)).join(' ')} fill={C.shadow} opacity={0.55} />
        {crowns.map((c, i) => {
          const t = c.kind === 'spruce' ? ts.spruce : ts.broad;
          const g = gust(c);
          const quake = c.kind === 'broadleaf' ? 1 : 0.35;
          const sw = (1.2 + 3.2 * g) * quake;
          const sx = sw * Math.sin(f / 7 + c.ph) * (0.4 + g) * gx, sy = sw * Math.sin(f / 7 + c.ph) * (0.4 + g) * gy;
          const hk = c.r * (0.28 + 0.06 * Math.sin(f / 9 + c.ph) * quake);
          const s = silver ? clamp01(silver(c, i)) : 0;
          const key = s > 0.01 && C.silver ? C.silver : t.key;
          return (
            <g key={i} transform={sx || sy ? `translate(${sx.toFixed(2)} ${sy.toFixed(2)})` : undefined}>
              {ink > 0 && <path d={crownPath(c, 0, 0, 1)} fill="none" stroke={C.ink} strokeWidth={ink * 2} strokeLinejoin="round" />}
              <path d={crownPath(c)} fill={c.v < 0.3 ? t.shade : t.core} />
              <path d={crownPath(c, kx * c.r * 0.14, ky * c.r * 0.14, 0.8)} fill={t.base} />
              <path d={crownPath(c, kx * hk, ky * hk, c.kind === 'spruce' ? 0.42 : 0.46)} fill={key}
                opacity={clamp01(0.55 + 0.25 * c.v + 0.45 * g + 0.4 * s)} />
            </g>
          );
        })}
      </g>
    </g>
  );
};

/** soft blob outlines of the open muskeg, from the same field canopyCrowns thins on */
function openings(w: number, h: number, seed: number, crown: number, open: number): string {
  if (open <= 0.01) return '';
  const standCell = Math.max(160, crown * 11) * 0.8;
  const step = crown * 1.2;
  const parts: string[] = [];
  for (let yy = 0; yy < h + step; yy += step) {
    for (let xx = 0; xx < w + step; xx += step) {
      const v = field(seed + 50, xx, yy, standCell);
      if (v < open * 0.9) parts.push(circ(xx, yy, step * (0.75 + 0.5 * (open * 0.9 - v) / Math.max(0.01, open))));
    }
  }
  return parts.join(' ');
}
