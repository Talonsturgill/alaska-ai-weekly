import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {VoiceProvider} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW, DrillBit} from './lib/prospect';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {HoleArrow, Gate, DP} from './lib/drillplan';
import {HeldTravel, HeldProp} from './lib/heldidle';
import {IDS} from './Ep1204Ids';

// One Went East, 2026-12-04. art_direction.json: a warm diazo whiteprint drafting world (violet ruling on warm paper), an isometric
// sandstone and burnt-sienna block, HEADING the cream east arrow, ONE highlighter magenta on the east line alone (ruled on as the c7
// plate lands, never by the records bar), ink ticks on all six lines, fair-case red only on the stamp and the gate. The records bar
// reads every page alike and leaves no mark. No box, case, parcel or calendar. DrillBit is awake behind the gate. The film opens on
// the plan from above and closes on the same plan from above with the east line ending at blank paper marked UNDRILLED.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#16172A', paper: DP.paper, tooth: DP.tooth, violet: DP.violet, violetL: DP.violetL, cream: '#FFF4DE', hi: DP.hi,
  sand: DP.sand, sandTop: DP.sandTop, sandShade: DP.sandShade, sienna: DP.umber, siennaShade: DP.umberShade, moss: DP.moss, snow: DP.snow,
  hatch: DP.hatch, red: DP.red, wash: '#DCE3EE', table: '#CFC7B2', wood: '#8A6A4E', woodL: '#A8866A', woodD: '#5E4632', folder: '#E9DDB8',
  folderD: '#CDBE95', skyTop: '#F2D9B8', skyLow: '#F6E7D2', ridge: '#B9B3C9', ridgeD: '#8F88A8',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const win = (f: number, a: number, b = 1e9) => clamp01((f - a) / 6) * clamp01((b - f) / 6);
const snapO = (f: number, a: number, d = 12) => {
  const t = clamp01((f - a) / d);
  if (t <= 0) return 0;
  return 1 - Math.pow(1 - t, 3) * Math.cos(t * 6.2);
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'hot' | 'red';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  hot: {fill: C.hi, fg: INK, edge: INK},
  red: {fill: C.red, fg: C.cream, edge: INK},
};

/** THE NAMEPLATE: a mono plate sized to its string by arithmetic, clear of the crop lines and the caption band. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; tone?: Tone; p?: number; rot?: number}> =
({text, displayLines, x = 540, y, size = 34, tone = 'plate', p = 1, rot = 0}) => {
  const ls = displayLines ?? [text ?? ''];
  const w = Math.min(1020, Math.max(...ls.map((l) => monoW(l, size))) + 56);
  const h = ls.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(ls.join(' '), yy - h / 2, yy + h / 2);
  const t = TONES[tone];
  const k = clamp01(p);
  const fr = useCurrentFrame();
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const sc = (0.88 + 0.12 * Math.min(1, k * 1.15)) * (1 + 0.01 * Math.sin(fr / 11 + x * 0.01));
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) rotate(${rot}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.28} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={t.fill} stroke={t.edge} strokeWidth={4} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={t.fg}>{l}</text>
      ))}
    </g>
  );
};

/** a small mono label on an object, sized to its string. */
const Lab: React.FC<{text: string; x: number; y: number; size?: number; fill?: string; ink?: string; rot?: number; op?: number}> =
({text, x, y, size = 24, fill = C.cream, ink = INK, rot = 0, op = 1}) => {
  const w = monoW(text, size) + 24;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={op}>
      <rect x={-w / 2} y={-size * 0.8} width={w} height={size * 1.6} rx={5} fill={fill} stroke={INK} strokeWidth={3} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={ink}>{text}</text>
    </g>
  );
};

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; grade?: {bloom?: number; vignette?: number; warmth?: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.paper, grade = {}, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const t = clamp01(p.f / Math.max(1, p.dur));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 10 * Math.sin(p.f / 110) + 6 * t, fy: 960};
  const zz = Math.max(1, c.z);
  const fx = Math.max(540 / zz, Math.min(1080 - 540 / zz, c.fx)), fy = Math.max(960 / zz, Math.min(1920 - 960 / zz, c.fy));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - fx * zz}px, ${960 - fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        {children}
      </div>
      {overlay && <SVG>{overlay}</SVG>}
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <g data-band="ok">
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={INK} stroke={C.cream} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={C.cream}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.04} vignette={grade.vignette ?? 0.16} grain={0.05} warmth={grade.warmth ?? 0.04} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
/** the warm whiteprint paper: buff tooth, a faint ruled grid, a few fibres; the paper IS the world */
const Paper: React.FC<{f: number; seed?: number; grid?: boolean}> = ({f, seed = 1, grid = true}) => (
  <g>
    <rect data-band="ok" x={-200} y={-200} width={1480} height={2400} fill={C.paper} />
    {Array.from({length: 46}).map((_, k) => (
      <path key={`t${k}`} data-band="ok" d={`M ${-200 + k * 34} -200 l 900 2400`} stroke={C.tooth} strokeWidth={2} opacity={0.5} />
    ))}
    {grid && Array.from({length: 16}).map((_, k) => (
      <path key={`g${k}`} data-band="ok" d={`M -200 ${k * 128} L 1280 ${k * 128}`} stroke={C.violetL} strokeWidth={1.4} opacity={0.22} />
    ))}
    {grid && Array.from({length: 10}).map((_, k) => (
      <path key={`v${k}`} data-band="ok" d={`M ${k * 128} -200 L ${k * 128} 2200`} stroke={C.violetL} strokeWidth={1.4} opacity={0.22} />
    ))}
    {Array.from({length: 22}).map((_, k) => (
      <path key={`fb${k}`} data-band="ok" d={`M ${h01(k, seed) * 1080} ${h01(k, seed + 2) * 1900} q 14 ${-6 + 12 * h01(k, 4)} 30 ${2 * Math.sin(f / 40 + k)}`} stroke={C.tooth} strokeWidth={2.2} fill="none" opacity={0.9} />
    ))}
  </g>
);


/** the near plane under the caption bar: the drafting table's front edge with a ruler, a pencil and eraser crumbs, laid out per act */
const TableEdge: React.FC<{f: number; v?: number}> = ({f, v = 0}) => {
  const rx = [120, 380, 60, 260][v % 4], px = [700, 160, 620, 760][v % 4], pr = [-8, 6, -14, 10][v % 4];
  const extra = v % 4;
  return (
    <g>
      <rect data-band="ok" x={-100} y={1470} width={1280} height={520} fill={C.table} />
      <rect data-band="ok" x={-100} y={1470} width={1280} height={26} fill={C.wood} stroke={INK} strokeWidth={4} />
      {Array.from({length: 9}).map((_, i) => <path key={i} data-band="ok" d={`M ${-60 + i * 140} ${1540 + 40 * h01(i, v)} q 60 -10 120 0`} stroke="#BDB49C" strokeWidth={4} fill="none" />)}
      <g data-band="ok" transform={`translate(${rx} 1600) rotate(${-3 + v})`}>
        <rect x={0} y={0} width={620} height={70} rx={6} fill="#EAD9AA" stroke={INK} strokeWidth={4} />
        {Array.from({length: 31}).map((_, i) => <line key={i} x1={10 + i * 20} y1={0} x2={10 + i * 20} y2={i % 5 ? 18 : 32} stroke={INK} strokeWidth={2.5} />)}
        <rect x={4} y={64} width={612} height={10} fill="#000" opacity={0.15} />
      </g>
      <g data-band="ok" transform={`translate(${px + 4 * Math.sin(f / 30)} 1760) rotate(${pr})`}>
        <rect x={0} y={-14} width={300} height={28} rx={4} fill="#E9B44C" stroke={INK} strokeWidth={4} />
        <rect x={260} y={-14} width={30} height={28} fill="#C9C2B0" stroke={INK} strokeWidth={3} />
        <path d="M 0 -14 L -46 0 L 0 14 Z" fill="#F3D9A8" stroke={INK} strokeWidth={4} />
        <path d="M -30 -5 L -46 0 L -30 5 Z" fill={INK} />
        <rect x={10} y={20} width={280} height={8} fill="#000" opacity={0.15} />
      </g>
      {extra === 1 && <g data-band="ok" transform="translate(760 1640) rotate(-12)"><path d="M 0 0 L 220 0 L 0 160 Z" fill="#CFE3E6" opacity={0.75} stroke={INK} strokeWidth={4} /><path d="M 40 30 L 140 30 L 40 104 Z" fill={C.table} stroke={INK} strokeWidth={3} /></g>}
      {extra === 2 && [0, 1, 2, 3, 4].map((i) => <path key={`rk${i}`} data-band="ok" d={`M ${120 + i * 70} ${1880 - 20 * h01(i, 2)} l 24 -22 l 30 8 l 6 26 l -34 12 Z`} fill={i % 2 ? C.sand : C.sienna} stroke={INK} strokeWidth={3} />)}
      {extra === 2 && <g data-band="ok" transform="translate(860 1880)"><circle cx={0} cy={0} r={38} fill="#DDE7EE" opacity={0.6} stroke={INK} strokeWidth={6} /><rect x={30} y={22} width={90} height={18} rx={8} transform="rotate(35 30 22)" fill="#3A3A3A" stroke={INK} strokeWidth={3} /></g>}
      {extra === 3 && <g data-band="ok" transform="translate(120 1860) rotate(-6)"><rect x={0} y={-30} width={200} height={60} rx={6} fill="#F0EBDD" stroke={INK} strokeWidth={4} />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={10 + i * 38} y={-20} width={30} height={40} fill={i % 2 ? INK : C.paper} stroke={INK} strokeWidth={2} />)}</g>}
      {Array.from({length: 7}).map((_, i) => <circle key={`cr${i}`} data-band="ok" cx={px - 80 + 26 * i + 10 * h01(i, v + 3)} cy={1840 + 20 * h01(i, v + 5)} r={4 + 3 * h01(i, 7)} fill="#B9AE98" stroke={INK} strokeWidth={1.5} />)}
    </g>
  );
};

/** the near snow plane at the gate: drifts, two survey stakes and a flagged lath */
const SnowNear: React.FC<{f: number}> = ({f}) => (
  <g>
    <path data-band="ok" d="M -100 1500 Q 200 1440 520 1490 T 1180 1460 L 1180 1990 L -100 1990 Z" fill="#FFFFFF" stroke={INK} strokeWidth={5} />
    {Array.from({length: 8}).map((_, i) => <path key={i} data-band="ok" d={`M ${i * 150 - 40} ${1580 + 40 * h01(i, 9)} q 50 -14 100 0`} stroke="#DCDDE6" strokeWidth={5} fill="none" />)}
    {[180, 860].map((x, i) => (
      <g key={i} data-band="ok">
        <ContactShadow cx={x} cy={1640} rx={30} ry={8} opacity={0.35} blur={4} />
        <rect x={x - 9} y={1500} width={18} height={140} fill="#C8A26E" stroke={INK} strokeWidth={4} />
        <path d={`M ${x + 9} 1510 q ${30 + 8 * Math.sin(f / 5 + i)} 8 ${56} ${4 * Math.sin(f / 4 + i)} L ${x + 9} 1540 Z`} fill="#E7643C" stroke={INK} strokeWidth={3} />
      </g>
    ))}
  </g>
);

// ---- the block: one projection from the plan seen from above (k=0) to the isometric block (k=1) ----
const BX = 540, BY = 700; // block top-face centre on screen
const S0 = 320; // half-size of the top face in plan px
const DEPTH = 430;
/** plan coords (e east, n north, z depth down) to screen for a morph k from plan (0) to isometric (1). */
const P = (e: number, n: number, zd: number, k: number, ox = BX, oy = BY): [number, number] => {
  const px = e, py = -n; // plan: north up
  const ix = 0.866 * (e + n), iy = 0.5 * (e - n) + zd; // iso: north up-right, east down-right, depth down
  return [ox + lerp(px, ix, k), oy + lerp(py, iy, k) + (1 - k) * 0];
};
const pts = (arr: [number, number][]) => arr.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// The six holes: collar positions in plan px (clustered, as the 2007 collars were), azimuth (deg from north), dip (deg below horizontal), length.
type Hole = {id: string; e: number; n: number; az: number; dip: number; len: number; east?: boolean};
const HOLES: Hole[] = [
  {id: 'K07-01', e: -70, n: 40, az: 182, dip: 45, len: 330},
  {id: 'K07-02', e: -20, n: 64, az: 148, dip: 50, len: 330},
  {id: 'K07-03', e: -96, n: -10, az: 0, dip: 90, len: 300},
  {id: 'K07-04', e: 22, n: 30, az: 172, dip: 49, len: 360},
  {id: 'K07-05', e: -40, n: -6, az: 90, dip: 48, len: 300, east: true},
  {id: 'K07-06', e: 46, n: 70, az: 156, dip: 46, len: 340},
];
const holeEnd = (h: Hole, t = 1) => {
  const l = h.len * t;
  const hz = l * Math.cos((h.dip * Math.PI) / 180), vz = l * Math.sin((h.dip * Math.PI) / 180);
  return {e: h.e + hz * Math.sin((h.az * Math.PI) / 180), n: h.n + hz * Math.cos((h.az * Math.PI) / 180), z: vz};
};

/** the block with its top-face plan, drill lines, ticks, compass and title block, at morph k. */
const Block: React.FC<{f: number; k: number; draw?: number; ticks?: number; reink?: number; east?: number; blank?: number; collars?: number;
  dim?: number; title?: number; plateHeading?: React.ReactNode; flag?: number; ox?: number; oy?: number}> =
({f, k, draw = 1, ticks = 0, reink = 0, east = 0, blank = 0, collars = 1, dim = 0, title = 1, flag = 0, ox = BX, oy = BY}) => {
  const Q = (e: number, n: number, zd: number) => P(e, n, zd, k, ox, oy);
  const S = S0;
  const D = DEPTH * k;
  const layers: [number, string, string][] = [[0, C.sand, C.sandShade], [0.3, C.sienna, C.siennaShade], [0.55, C.sand, C.sandShade], [0.8, C.sienna, C.siennaShade]];
  const face = (a: [number, number], b: [number, number], lit: boolean) => layers.map(([from, col, sh], i) => {
    const to = i + 1 < layers.length ? layers[i + 1][0] : 1;
    return <polygon key={`${lit}${i}`} points={pts([Q(a[0], a[1], from * D), Q(b[0], b[1], from * D), Q(b[0], b[1], to * D), Q(a[0], a[1], to * D)])} fill={lit ? col : sh} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
  });
  // the blank, undrilled zone past the east tip on the east cut face and in the block, a pale hatched lozenge
  const eh = HOLES.find((h) => h.east)!;
  const tip = holeEnd(eh);
  return (
    <g>
      {k > 0.05 && <ContactShadow cx={ox + 60 * k} cy={oy + D + S * 0.9 * k} rx={S * 1.6} ry={36} opacity={0.3 * k} blur={14} />}
      {k > 0.02 && face([-S, -S], [S, -S], true)}
      {k > 0.02 && face([S, -S], [S, S], false)}
      <polygon points={pts([Q(-S, -S, 0), Q(S, -S, 0), Q(S, S, 0), Q(-S, S, 0)])} fill="#FBF9F2" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {/* the undrilled zone past the east tip: blank paper, a pale violet hatch, nothing drawn into it */}
      {blank > 0.01 && (() => {
        const a = holeEnd(eh, 1.04), b = holeEnd(eh, 1.6);
        const r = 70;
        const poly: [number, number][] = [Q(a.e, a.n - r, a.z - r * 0.6), Q(b.e, b.n - r, b.z - r * 0.4), Q(b.e, b.n + r, b.z + r * 0.4), Q(a.e, a.n + r, a.z + r * 0.6)];
        return (
          <g opacity={blank}>
            <polygon points={pts(poly)} fill={C.paper} stroke={C.violet} strokeWidth={3} strokeDasharray="10 8" />
            {Array.from({length: 9}).map((_, i) => {
              const t = i / 8;
              const p1 = Q(lerp(a.e, b.e, t) - 20, a.n - r * 0.8, lerp(a.z, b.z, t) - 40);
              const p2 = Q(lerp(a.e, b.e, t) + 20, a.n + r * 0.8, lerp(a.z, b.z, t) + 40);
              return <line key={i} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={C.hatch} strokeWidth={4} />;
            })}
          </g>
        );
      })()}
      {/* the six drill lines */}
      {HOLES.map((h, i) => {
        const isE = !!h.east;
        const d0 = clamp01(draw * 1.3 - i * 0.06);
        const e1 = holeEnd(h, d0);
        const [x0, y0] = Q(h.e, h.n, 0);
        const [x1, y1] = Q(e1.e, e1.n, e1.z * k);
        const re = clamp01(reink * 1.4 - i * 0.08);
        const col = isE ? C.violet : C.violet;
        const vis = isE ? 1 : 1 - 0.45 * dim;
        return (
          <g key={h.id} opacity={vis}>
            {d0 > 0.01 && <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={col} strokeWidth={9 + 3 * re * (isE ? 0 : 1)} strokeLinecap="round" />}
            {isE && east > 0.01 && (() => {
              const e2 = holeEnd(h, east);
              const [x2, y2] = Q(e2.e, e2.n, e2.z * k);
              return <line x1={x0} y1={y0} x2={x2} y2={y2} stroke={C.hi} strokeWidth={15} strokeLinecap="butt" opacity={0.92} />;
            })()}
            {ticks > 0.01 && d0 > 0.6 && (() => {
              const m = holeEnd(h, 0.62);
              const [mx, my] = Q(m.e, m.n, m.z * k);
              const tk = clamp01(ticks * 1.4 - i * 0.07);
              return <line x1={mx - 14 * tk} y1={my - 10 * tk} x2={mx + 14 * tk} y2={my + 10 * tk} stroke={INK} strokeWidth={6} strokeLinecap="round" />;
            })()}
            {collars > 0.01 && <circle cx={x0} cy={y0} r={11 * clamp01(collars * 1.3 - i * 0.08)} fill={isE ? (east > 0.3 ? C.hi : C.cream) : C.violet} stroke={INK} strokeWidth={3.5} />}
          </g>
        );
      })}
      {/* the top face: the 2007 drill plan itself */}
      <polygon points={pts([Q(-S, -S, 0), Q(S, -S, 0), Q(S, S, 0), Q(-S, S, 0)])} fill="#FBF9F2" opacity={0.5 * k} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {Array.from({length: 7}).map((_, i) => {
        const v = -S + ((i + 1) * 2 * S) / 8;
        return <g key={i} opacity={0.35}><polyline points={pts([Q(v, -S, 0), Q(v, S, 0)])} stroke={C.violetL} strokeWidth={1.6} fill="none" /><polyline points={pts([Q(-S, v, 0), Q(S, v, 0)])} stroke={C.violetL} strokeWidth={1.6} fill="none" /></g>;
      })}
      {/* compass rose in the plan's north-west corner */}
      {(() => {
        const [cx, cy] = Q(-S + 60, S - 64, 0);
        const [nx, ny] = Q(-S + 60, S - 14, 0);
        const sp = 4 * Math.sin(f / 30);
        return (
          <g>
            <circle cx={cx} cy={cy} r={34} fill="none" stroke={C.violet} strokeWidth={3} />
            <line x1={cx} y1={cy} x2={nx + sp * 0} y2={ny} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={5} fill={INK} />
            <text x={nx} y={ny - 10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>N</text>
          </g>
        );
      })()}
      {/* title block in the plan's south-east corner with a small Alaska inset */}
      {title * (1 - k) > 0.01 && (() => {
        const corners = [Q(S - 230, -S + 86, 0), Q(S - 14, -S + 86, 0), Q(S - 14, -S + 14, 0), Q(S - 230, -S + 14, 0)];
        const [tx, ty] = Q(S - 122, -S + 50, 0);
        const ang = k * 30; // the plan's east axis turns 30 degrees down in iso
        return (
          <g opacity={title * (1 - k)}>
            <polygon points={pts(corners)} fill="#FFFDF6" stroke={INK} strokeWidth={3.5} />
            <g transform={`translate(${tx} ${ty}) rotate(${ang}) skewX(${-k * 30}) scale(1 ${1 - 0.42 * k})`}>
              <text x={-38} y={-8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={C.violet}>KISA</text>
              <text x={-38} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>2007</text>
              <AlaskaOutline x={30} y={-26} w={70} fill={C.wash} stroke={INK} strokeWidth={1.6} shadow={0} />
            </g>
          </g>
        );
      })()}
      {HOLES.map((h, i) => { const [x0, y0] = Q(h.e, h.n, 0); return collars > 0.01 ? <circle key={`c${h.id}`} cx={x0} cy={y0} r={11 * clamp01(collars * 1.3 - i * 0.08)} fill={h.east ? (east > 0.3 ? C.hi : C.cream) : C.violet} stroke={INK} strokeWidth={3.5} /> : null; })}
      {/* one OLD RECORDS flag on a pin beside the set */}
      {flag > 0.01 && (() => {
        const [fx0, fy0] = Q(-150, 90, 0);
        const wv = 6 * Math.sin(f / 6);
        return (
          <g transform={`translate(${fx0} ${fy0 - 40 * (1 - flag)})`} opacity={flag}>
            <ContactShadow cx={0} cy={4} rx={18} ry={5} opacity={0.4} blur={3} />
            <line x1={0} y1={0} x2={0} y2={-120} stroke={INK} strokeWidth={5} />
            <path d={`M 0 -120 L 150 ${-110 + wv} L 150 ${-62 + wv} L 0 -70 Z`} fill={C.cream} stroke={INK} strokeWidth={3.5} />
            <text x={74} y={-86 + wv * 0.5} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>OLD RECORDS</text>
          </g>
        );
      })()}
    </g>
  );
};

/** where a point on the east hole sits on screen at morph k (for HEADING to stand on) */
const eastAt = (t: number, k: number, ox = BX, oy = BY) => {
  const eh = HOLES.find((h) => h.east)!;
  const e = holeEnd(eh, t);
  return P(e.e, e.n, e.z * k, k, ox, oy);
};
const eastAngle = (k: number) => {
  const [x0, y0] = eastAt(0, k), [x1, y1] = eastAt(1, k);
  return (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
};

// ------------------------------------------------------------------ the shots
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // six collars ink on, five violet arrows flick out south, southeast and down by 0.8 s; HEADING is already drafted pointing east
  const draw = clamp01(f / 24);
  const OX = 420, OY = 1020;
  const [cx, cy] = P(-40, -6, 0, 0, OX, OY);
  const wake = ease(f, b(3) - 2, 10);
  const inset = ease(f, b(2) - 4, 14);
  const MW = 1700;
  const [bx0, by0] = akProject(-161.7558, 60.7922, {x: 0, y: 0, w: MW});
  const IX = 870, IY = 830; // inset card centre
  const iox = IX - 90 - bx0, ioy = IY + 10 - by0;
  const [bx, by] = akProject(-161.7558, 60.7922, {x: iox, y: ioy, w: MW});
  const [kx, ky] = akProject(KISA[0], KISA[1], {x: iox, y: ioy, w: MW});
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="BETHEL · 6 HOLES · 1 WENT EAST" y={560} size={42} tone="dark" p={1} />
        <Plate x={540} text="ABOUT 85 MILES FROM BETHEL" y={1250} size={32} p={ease(f, b(2), 12)} />
      </>} z0={1.04} z1={1.0}>
      <SVG>
        <Paper f={f} seed={3} />
        <g transform={`translate(${OX} ${OY + 260 * (1 - snapO(f, 0, 16))}) rotate(${-12 * (1 - snapO(f, 0, 16))}) scale(1.18) translate(${-OX} ${-OY})`}>
        <HeldProp f={f} px={OX} py={OY + 290} w={580} h={580} seed={1} kind="rest" sheen={0}><Block f={f} k={0} draw={draw} collars={clamp01(f / 12)} ox={OX} oy={OY} title={0} /></HeldProp>
        {HOLES.filter((h) => !h.east).map((h, i) => {
          const e = holeEnd(h, clamp01(draw * 1.3 - i * 0.06));
          const [x, y] = P(e.e, e.n, 0, 0, OX, OY);
          const a = 90 + (180 - h.az);
          const look = f > b(3) ? Math.sin(Math.PI * clamp01((f - b(3)) / 18)) * 18 : 0;
          return h.dip === 90 ? <circle key={h.id} cx={x} cy={y} r={20 * draw} fill="none" stroke={C.violet} strokeWidth={5} /> :
            <path key={h.id} d="M -18 -14 L 10 0 L -18 14" transform={`translate(${x} ${y}) rotate(${a - look * (h.az > 160 ? 1 : 0.6)}) scale(${draw})`} stroke={C.violet} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
        })}
        <HoleArrow x={cx + 150 + 50 * Math.sin(Math.PI * clamp01((f - b(3) + 7) / 14))} y={cy} f={f} s={0.78} rot={0} len={230} eyes={lerp(0.05, 1, wake)} mood={wake > 0.5 ? 'curious' : 'sleepy'} look={0.6} lift={2 + 10 * wake + 110 * Math.sin(Math.PI * clamp01((f - b(3) + 7) / 14))} squash={-0.3 * Math.max(0, 1 - Math.abs(f - b(3) - 12) / 4)} />
        {f > b(3) && <Lab text="E" x={cx + 250} y={cy - 96} size={30} fill={C.paper} op={ease(f, b(3) + 2, 10)} />}
        </g>
        {/* the title block with its Alaska inset: Bethel, a dashed tick, the Kisa pin */}
        <g transform={`translate(${620 * (1 - snapO(f, b(2) - 6, 14))} 0) rotate(${8 * (1 - snapO(f, b(2) - 6, 14))} ${IX} ${IY})`}>
          <ContactShadow cx={IX} cy={IY + 140} rx={170} ry={14} opacity={0.25} blur={6} />
          <rect x={IX - 170} y={IY - 130} width={340} height={260} rx={4} fill="#FFFDF6" stroke={INK} strokeWidth={5} transform={`rotate(3 ${IX} ${IY})`} />
          <defs><clipPath id="s1inset"><rect x={IX - 160} y={IY - 76} width={320} height={196} /></clipPath></defs>
          <rect x={IX - 160} y={IY - 76} width={320} height={196} fill={C.wash} stroke={INK} strokeWidth={3} />
          <g clipPath="url(#s1inset)">
            <AlaskaOutline x={iox} y={ioy} w={MW} fill={C.paper} stroke={C.violet} strokeWidth={3} shadow={0} />
            <circle cx={bx} cy={by} r={9 * inset} fill={C.red} stroke={INK} strokeWidth={2.5} />
            <line x1={bx} y1={by} x2={lerp(bx, kx, inset)} y2={lerp(by, ky, inset)} stroke={INK} strokeWidth={4} strokeDasharray="10 7" />
            {inset > 0.9 && <g transform={`translate(${kx} ${ky - 40 * (1 - snapO(f, b(2) + 8, 10))})`}><line x1={0} y1={0} x2={0} y2={-28} stroke={INK} strokeWidth={3} /><circle cx={0} cy={-32} r={9} fill={C.cream} stroke={INK} strokeWidth={3} /></g>}
          </g>
          <text x={IX - 136} y={IY - 96} fontFamily={MONO} fontWeight={800} fontSize={21} fill={C.violet}>KISA · DRILL PLAN</text>
          <text x={IX + 134} y={IY - 96} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={21} fill={INK}>2007</text>
          {inset > 0.5 && <text x={bx - 10} y={by + 34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK} opacity={inset}>BETHEL</text>}
        </g>
        <TableEdge f={f} v={0} />
      </SVG>
    </Frame>
  );
};

const KISA: [number, number] = [-159.37, 60.32];
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const MW = 4600;
  const [bx0, by0] = akProject(-161.7558, 60.7922, {x: 0, y: 0, w: MW});
  const ox = 260 - bx0, oy = 760 - by0;
  const [bx, by] = akProject(-161.7558, 60.7922, {x: ox, y: oy, w: MW});
  const [kx, ky] = akProject(KISA[0], KISA[1], {x: ox, y: oy, w: MW});
  const pull = easeIO(f, 0, 30);
  const line = ease(f, 8, 30);
  const ridges = ease(f, b(5) - 4, 20);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="2007 · 6 HOLES" y={1250} size={38} tone="plate" p={ease(f, 6, 10) * (1 - ease(f, b(5) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="KILBUCK MOUNTAINS" y={1250} size={38} tone="plate" p={ease(f, b(5) - 2, 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>} cam={(ff) => ({z: lerp(1.6, 1.0, easeIO(ff, 0, 34)), fx: lerp(kx, 540, easeIO(ff, 0, 34)), fy: lerp(ky, 900, easeIO(ff, 0, 34))})}>
      <SVG>
        <rect data-band="ok" x={-200} y={-200} width={1480} height={2400} fill={C.wash} />
        {Array.from({length: 30}).map((_, k) => <path key={k} data-band="ok" d={`M -200 ${k * 70 + ((f * 0.4) % 70)} q 300 -10 640 0 t 640 0 t 640 0`} stroke="#C7D0E2" strokeWidth={2} fill="none" />)}
        <AlaskaOutline x={ox} y={oy} w={MW} fill={C.paper} stroke={C.violet} strokeWidth={4} shadow={8} />
        {/* the Kuskokwim, a violet thread through Bethel */}
        <path d={`M ${bx - 160} ${by - 220} C ${bx - 60} ${by - 120} ${bx - 40} ${by - 40} ${bx} ${by} S ${bx - 90} ${by + 140} ${bx - 200} ${by + 260}`} stroke={C.violetL} strokeWidth={6} fill="none" />
        <HeldProp f={f} px={kx + 200} py={ky + 120} w={520} h={300} seed={2} kind="rest" sheen={0}>
        {/* the Kilbuck ridges rising out of the paper around Kisa */}
        {Array.from({length: 9}).map((_, i) => {
          const rx = kx + 40 + (i % 5) * 80 + (i > 4 ? 40 : 0), ry = ky + 20 + (i > 4 ? 80 : 0) - 40 * h01(i, 3);
          const hgt = (110 + 60 * h01(i, 5)) * snapO(f, b(5) - 6 + i * 3, 14);
          return (
            <g key={i} opacity={ridges}>
              <path d={`M ${rx - 60} ${ry} L ${rx} ${ry - hgt} L ${rx + 60} ${ry} Z`} fill={C.ridge} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d={`M ${rx} ${ry - hgt} L ${rx + 60} ${ry} L ${rx + 10} ${ry} Z`} fill={C.ridgeD} />
              <path d={`M ${rx - 14} ${ry - hgt * 0.76} L ${rx} ${ry - hgt} L ${rx + 16} ${ry - hgt * 0.72}`} fill={C.snow} stroke={INK} strokeWidth={2.5} />
              {[0.3, 0.55, 0.8].map((t) => <line key={t} x1={rx - 60 * t + 6} y1={ry - hgt * (1 - t)} x2={rx - 60 * t + 22} y2={ry - hgt * (1 - t) + 14} stroke={INK} strokeWidth={2} opacity={0.5} />)}
            </g>
          );
        })}
        </HeldProp>
        {/* the dashed line from Bethel to Kisa */}
        <line x1={bx} y1={by} x2={lerp(bx, kx, line)} y2={lerp(by, ky, line)} stroke={INK} strokeWidth={6} strokeDasharray="18 12" strokeDashoffset={-f * 1.5} />
        <g>
          <ContactShadow cx={bx} cy={by + 4} rx={16} ry={5} opacity={0.4} blur={3} />
          <line x1={bx} y1={by} x2={bx} y2={by - 50} stroke={INK} strokeWidth={4} />
          <circle cx={bx} cy={by - 58} r={16} fill={C.red} stroke={INK} strokeWidth={3.5} />
          <Lab text="BETHEL" x={bx} y={by + 44} size={26} />
        </g>
        {/* the plan arrives as the Kisa pin: a little drill-plan sheet folded on a pin */}
        <g transform={`translate(${kx} ${ky - 70 * (1 - pull)}) scale(${lerp(2.4, 1, pull)})`}>
          <ContactShadow cx={0} cy={4} rx={20} ry={6} opacity={0.4} blur={3} />
          <line x1={0} y1={0} x2={0} y2={-60} stroke={INK} strokeWidth={4} />
          <rect x={-34} y={-118} width={68} height={56} rx={4} fill="#FBF9F2" stroke={INK} strokeWidth={3.5} transform={`rotate(${4 * Math.sin(f / 14)} 0 -60)`} />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={-18 + (i % 3) * 18} cy={-100 + Math.floor(i / 3) * 18} r={4} fill={i === 4 ? C.cream : C.violet} stroke={INK} strokeWidth={1.4} />)}
        </g>
        <Lab text="KISA" x={kx + 78} y={ky - 100} size={24} op={pull} />
        <TableEdge f={f} v={1} />
      </SVG>
    </Frame>
  );
};

const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const open = ease(f, 0, 22);
  const sweep = clamp01((f - b(7) + 6) / Math.max(24, p.dur - (b(7) - 6) - 18));
  const barY = lerp(640, 1240, sweep);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="GEOMORPHIC AI" y={560} size={40} tone="dark" p={ease(f, 4, 10) * (1 - ease(f, b(7) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="SCREENS OLD RECORDS" y={560} size={40} tone="dark" p={ease(f, b(7) - 2, 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>} z0={1.0} z1={1.06} bg="#EDE7D8">
      <SVG>
        <rect data-band="ok" x={-200} y={-200} width={1480} height={2400} fill="#EDE7D8" />
        {/* a daylight window shape thrown on the back wall */}
        <polygon data-band="ok" points="620,120 1040,120 1100,620 700,620" fill="#FFF8E8" opacity={0.7} />
        {[0, 1].map((i) => <line key={i} data-band="ok" x1={830 + i * 0} y1={120} x2={900} y2={620} stroke="#E2D9C2" strokeWidth={10} />)}
        {/* the cabinet and the open drawer, seen from above at a slant */}
        <rect data-band="ok" x={80} y={1340} width={920} height={700} fill={C.woodD} stroke={INK} strokeWidth={6} />
        {[0, 1, 2].map((i) => (
          <g key={i} data-band="ok">
            <rect x={110} y={1372 + i * 170} width={860} height={150} rx={6} fill={i % 2 ? C.wood : C.woodL} stroke={INK} strokeWidth={5} />
            <rect x={110} y={1372 + i * 170} width={860} height={20} fill="#FFFFFF" opacity={0.12} />
            <rect x={470} y={1420 + i * 170} width={140} height={44} rx={6} fill="#D8D2C2" stroke={INK} strokeWidth={4} />
            <rect x={480} y={1430 + i * 170} width={120} height={24} fill={C.cream} stroke={INK} strokeWidth={2} />
            <path d={`M 470 ${1484 + i * 170} q 70 26 140 0`} stroke="#5A564F" strokeWidth={8} fill="none" strokeLinecap="round" />
            {[0, 1, 2, 3].map((j) => <path key={j} d={`M 140 ${1400 + i * 170 + j * 28} q 200 ${-6 + j * 3} 400 0 t 400 0`} stroke={C.woodD} strokeWidth={2} fill="none" opacity={0.35} />)}
          </g>
        ))}
        <g transform={`translate(0 ${lerp(80, 0, open)})`}>
          <polygon points="120,620 960,620 1010,1300 70,1300" fill={C.woodL} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <polygon points="150,650 930,650 970,1270 110,1270" fill="#6E5440" stroke={INK} strokeWidth={4} />
          {/* standing folders with tabs */}
          {Array.from({length: 9}).map((_, i) => {
            const y = 700 + i * 60;
            const wob = 2 * Math.sin(f / 15 + i) - 10 * Math.max(0, 1 - Math.abs(barY - y) / 50);
            return (
              <g key={i}>
                <polygon points={`${140 + i * 4},${y + wob} ${940 - i * 4},${y + wob} ${950 - i * 4},${y + 46} ${130 + i * 4},${y + 46}`} fill={i % 2 ? C.folder : C.folderD} stroke={INK} strokeWidth={3} />
                <rect x={180 + ((i * 97) % 600)} y={y - 18 + wob} width={90} height={22} rx={4} fill={i % 2 ? C.folderD : C.folder} stroke={INK} strokeWidth={2.5} />
              </g>
            );
          })}
          {/* the 2007 drill plan on top of the stack, with HEADING asleep on its sheet */}
          <g transform={`translate(540 ${880 - 10 * Math.max(0, 1 - Math.abs(barY - 880) / 70)}) rotate(-3) scale(1.25)`}>
            <ContactShadow cx={0} cy={150} rx={300} ry={20} opacity={0.35} blur={8} />
            <rect x={-290} y={-150} width={580} height={300} rx={4} fill="#FBF9F2" stroke={INK} strokeWidth={5} />
            {Array.from({length: 6}).map((_, i) => <line key={i} x1={-270} y1={-120 + i * 50} x2={270} y2={-120 + i * 50} stroke={C.violetL} strokeWidth={1.4} opacity={0.4} />)}
            {HOLES.map((h, i) => {
              const e = holeEnd(h, 0.55);
              return (
                <g key={h.id} transform="translate(-60 -10) scale(0.5)">
                  {h.dip !== 90 && !h.east && <line x1={h.e} y1={-h.n} x2={e.e} y2={-e.n} stroke={C.violet} strokeWidth={8} />}
                  <circle cx={h.e} cy={-h.n} r={12} fill={h.east ? C.cream : C.violet} stroke={INK} strokeWidth={4} />
                </g>
              );
            })}
            <HoleArrow x={70} y={-12} f={f} s={0.42} rot={0} len={230} eyes={1} mood="curious" look={0.5} shadow={false} lift={14 * Math.max(0, 1 - Math.abs(barY - 870) / 60)} />
            <rect x={130} y={84} width={150} height={56} fill="#FFFDF6" stroke={INK} strokeWidth={3} />
            <text x={205} y={108} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={C.violet}>KISA</text>
            <text x={205} y={130} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill={INK}>2007</text>
          </g>
        </g>
        {/* the records bar: a plain violet ruled bar, no face, no glow; it reads every page alike and leaves no mark */}
        {f > b(7) - 6 && (
          <g transform={`translate(540 ${barY})`} opacity={ease(f, b(7) - 6, 8)}>
            <rect x={-470} y={-20} width={940} height={40} rx={10} fill={C.violet} stroke={INK} strokeWidth={5} />
            {Array.from({length: 24}).map((_, i) => <line key={i} x1={-450 + i * 39} y1={-12} x2={-450 + i * 39} y2={i % 4 ? -2 : 8} stroke={C.cream} strokeWidth={3} />)}
            <rect x={-470} y={22} width={940} height={10} fill={INK} opacity={0.18} />
          </g>
        )}
      </SVG>
    </Frame>
  );
};

const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lift = easeIO(f, 0, 12);
  const k = easeIO(f, 6, 30);
  const ticks = ease(f, b(9), 22);
  const reink = ease(f, b(10), 40);
  const east = easeIO(f, b(11) - 2, 12);
  const pencil = ease(f, b(22), 20);
  const flag = ease(f, b(9) + 6, 14);
  const [ex, ey] = eastAt(0, k);
  const ang = eastAngle(k);
  const plant = Math.max(0, 1 - Math.abs(f - b(11) - 2) / 7);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="PER GEOMORPHIC AI" y={560} size={30} p={ease(f, 8, 12) * (1 - ease(f, b(9) - 6, 8))} />
        <Plate x={540} text="GOLD IN ALL 6 HOLES · OLD RECORDS" y={1250} size={32} tone="plate" p={ease(f, b(9), 10) * (1 - ease(f, b(10) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="5 SOUTH, SOUTHEAST OR DOWN" y={1250} size={32} tone="plate" p={ease(f, b(10) - 2, 10) * (1 - ease(f, b(22) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="THE BEST ONE · OLD RECORDS" y={1250} size={32} tone="plate" p={ease(f, b(22) - 2, 10) * (1 - ease(f, b(11) + 6, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="THE ONLY HOLE DRILLED EAST" y={1250} size={32} tone="hot" p={ease(f, b(11) + 8, 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>} cam={(ff) => ({z: lerp(1.0, 1.08, easeIO(ff, 0, p.dur)), fx: 540, fy: lerp(900, 940, easeIO(ff, 0, p.dur))})}>
      <SVG>
        <Paper f={f} seed={5} />
        <g transform={`translate(0 ${80 * (1 - lift)})`} opacity={0.4 + 0.6 * lift}>
          <HeldProp f={f} px={BX} py={BY + 760} w={1100} h={1060} seed={4} kind="rest" sheen={0}><Block f={f} k={k} draw={1} ticks={ticks} reink={reink} east={east} dim={clamp01((f - b(22)) / 10) * 0.6} flag={flag} /></HeldProp>
          {pencil > 0.01 && east < 0.05 && (() => {
            const [x1, y1] = eastAt(0.35 * pencil, k);
            return <line x1={ex} y1={ey} x2={x1} y2={y1} stroke={C.violetL} strokeWidth={4} strokeDasharray="8 8" />;
          })()}
          {/* HEADING rides the tilt at the east collar, always pointing along its drafted line; it plants its heel as the magenta rules on */}
          <HoleArrow x={ex + 70 * Math.cos((ang * Math.PI) / 180)} y={ey - 50 + 70 * Math.sin((ang * Math.PI) / 180)} f={f} s={0.5} rot={ang} len={200} eyes={1}
            mood={east > 0.5 ? 'proud' : 'curious'} look={0.8} lift={10 - 8 * plant} squash={0.4 * plant} />
        </g>
        <TableEdge f={f} v={2} />
      </SVG>
    </Frame>
  );
};

// S5: a separate drafting sheet, an elevation section looking north, at eye height
const SX = 150, SY = 860; // collar of the east hole on the section
const DIPR = (48 * Math.PI) / 180;
const SLEN = 470;
const secAt = (t: number): [number, number] => [SX + SLEN * t * Math.cos(DIPR), SY + SLEN * t * Math.sin(DIPR)];
const BOUND = 560; // the vertical boundary just east of the trace; blank paper past it
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const ride = easeIO(f, 6, Math.max(20, b(14) + 30 - 6));
  const toEdge = easeIO(f, b(14) + 30, 36);
  const lean = ease(f, b(15), 14);
  const [hx, hy] = secAt(lerp(0.06, 0.94, Math.min(1, ride * 0.75 + toEdge * 0.25)));
  const dust = ease(f, b(13) - 6, 40);
  const [tx, ty] = secAt(1);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="MARK SUMNER · CEO, GEOMORPHIC AI" y={1250} size={30} tone="dark" p={ease(f, 2, 10) * (1 - ease(f, b(13) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="THAT HOLE · NO FOLLOW-UP SINCE 2007" y={1250} size={30} tone="dark" p={ease(f, b(13) - 2, 10) * (1 - ease(f, b(14) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="HOW FAR? · UNKNOWN" y={1250} size={30} tone="dark" p={ease(f, b(15), 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text={'"WE STILL DON\'T KNOW HOW FAR THE KISA BRECCIA EXTENDS"'} displayLines={['"WE STILL DON\'T KNOW HOW FAR', 'THE KISA BRECCIA EXTENDS"']} y={555} size={32} p={ease(f, b(14), 12) * (1 - ease(f, b(15) + 20, 8))} />
      </>} cam={(ff) => ({z: 1.0, fx: 540, fy: 960})} grade={{vignette: 0.4, warmth: -0.03}}>
      <SVG>
        <Paper f={f} seed={11} grid={false} />
        <rect data-band="ok" x={60} y={690} width={960} height={700} fill="#EEE8D8" stroke={INK} strokeWidth={6} />
        <text x={90} y={760} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.violet}>SECTION · LOOKING NORTH</text>
        <text x={980} y={760} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>W  &lt;  &gt;  E</text>
        {/* drawn strata, stopping at the vertical boundary */}
        {[[SY, 950, C.sand], [950, 1050, C.sienna], [1050, 1190, C.sand], [1190, 1370, C.sienna]].map(([y0, y1, col], i) => (
          <g key={i}>
            <rect x={60} y={y0 as number} width={BOUND - 60} height={(y1 as number) - (y0 as number)} fill={col as string} stroke={INK} strokeWidth={3} />
            {Array.from({length: 6}).map((_, j) => <path key={j} d={`M ${80 + j * 80} ${(y0 as number) + 20 + (j % 2) * 18} q 20 -6 40 0`} stroke={INK} strokeWidth={2} fill="none" opacity={0.35} />)}
          </g>
        ))}
        <path d={`M 60 ${SY} Q 200 ${SY - 26} 360 ${SY - 8} T ${BOUND} ${SY - 14}`} stroke={C.moss} strokeWidth={14} fill="none" />
        <path d={`M 60 ${SY - 8} Q 200 ${SY - 34} 360 ${SY - 16} T ${BOUND} ${SY - 22}`} stroke={C.snow} strokeWidth={8} fill="none" />
        {/* the blank, undrilled paper east of the boundary */}
        <rect x={BOUND} y={SY - 40} width={440} height={550} fill="#F6F3EA" />
        {Array.from({length: 14}).map((_, i) => <line key={i} x1={BOUND + 10 + i * 34} y1={SY - 30} x2={BOUND - 60 + i * 34} y2={SY + 500} stroke={C.hatch} strokeWidth={4} opacity={0.9} />)}
        {[950, 1050, 1190].map((yy) => <line key={yy} x1={BOUND} y1={yy} x2={BOUND + 300} y2={yy + 6} stroke={C.violetL} strokeWidth={3} strokeDasharray="6 14" opacity={0.7} />)}
        <line x1={BOUND} y1={SY - 60} x2={BOUND} y2={1370} stroke={C.violet} strokeWidth={5} strokeDasharray="16 10" />
        <text x={BOUND + 24} y={SY + 30} fontFamily={MONO} fontWeight={800} fontSize={22} fill={C.violet}>UNDRILLED</text>
        <text x={BOUND + 24} y={SY + 58} fontFamily={MONO} fontWeight={800} fontSize={18} fill={C.violet}>EXTENT UNKNOWN</text>
        <HeldProp f={f} px={SX + 160} py={SY + 400} w={460} h={420} seed={5} kind="rest" sheen={0}>
        {/* the east trace in magenta, under settling grey dust */}
        <line x1={SX} y1={SY} x2={tx} y2={ty} stroke={C.violet} strokeWidth={11} strokeLinecap="round" />
        <line x1={SX} y1={SY} x2={tx} y2={ty} stroke={C.hi} strokeWidth={15} opacity={0.9} />
        <circle cx={SX} cy={SY} r={14} fill={C.hi} stroke={INK} strokeWidth={4} />
        {dust > 0 && <line x1={SX + 10} y1={SY - 8} x2={tx - 4} y2={ty - 10} stroke="#9E9A90" strokeWidth={5 * dust} opacity={0.7} strokeDasharray="3 5" />}
        {Array.from({length: 18}).map((_, i) => {
          const ph = ((f * 0.8 + i * 11) % 70) / 70;
          const [dx, dy] = secAt(0.05 + (i / 18) * 0.9);
          return dust > 0.02 && <circle key={i} cx={dx + 8 * Math.sin(i * 3)} cy={dy - 150 + 140 * ph} r={3 + 2 * h01(i, 2)} fill="#9E9A90" opacity={0.6 * (1 - ph) * dust} />;
        })}
        <HoleArrow x={hx} y={hy - 46} f={f} s={0.48} rot={48 - 40 * lean} len={190} eyes={1} mood={f > b(13) && f < b(14) ? 'wary' : 'curious'} look={0.9}
          lift={6 + 40 * lean + 10 * Math.sin(f / 5) * ride * (1 - toEdge)} squash={-0.3 * lean} />
        </HeldProp>
        {/* the quote card on its pin at the collar */}
        <g transform={`translate(${SX + 300} ${SY - 150 - 80 * (1 - snapO(f, 2, 14))}) rotate(${9 * Math.sin(f / 9)})`} opacity={ease(f, 0, 6)}>
          <ContactShadow cx={0} cy={140} rx={20} ry={5} opacity={0.4} blur={3} />
          <line x1={0} y1={-10} x2={0} y2={140} stroke={INK} strokeWidth={4} />
          <circle cx={0} cy={-14} r={8} fill={C.red} stroke={INK} strokeWidth={3} />
          <rect x={-96} y={-96} width={192} height={80} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
          <text x={-64} y={-50} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={C.violet}>"</text>
          <text x={14} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>SUMNER</text>
        </g>
        <TableEdge f={f} v={3} />
      </SVG>
    </Frame>
  );
};

const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const arrive = snapO(f, 0, 16);
  const stamp = snapO(f, b(17) - 4, 10);
  const dash = snapO(f, b(18) - 3, 8);
  const hit = Math.max(0, 1 - Math.abs(f - b(17)) / 6);
  const ring = (a: number) => (f < a ? 0 : Math.exp(-(f - a) / 14) * Math.sin((f - a) / 2.2));
  const swing = 10 * ring(b(17) - 3) + 14 * ring(b(18) - 4) + 6 * ring(b(19) - 3);
  const hop = (a: number) => 70 * Math.sin(Math.PI * clamp01((f - a) / 14));
  const gust = Math.sin(f / 6) * (0.3 + 0.7 * ease(f, b(19) - 6, 10)) * 12 * Math.exp(-Math.max(0, f - b(19) - 20) / 40);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="OLD RECORDS · PER GEOMORPHIC AI" y={580} size={30} tone="plate" p={ease(f, 4, 10) * (1 - ease(f, b(17) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="RESULTS · HISTORICAL · NOT YET VERIFIED" y={580} size={30} tone="red" p={ease(f, b(17) - 2, 10) * (1 - ease(f, b(18) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="NO RESOURCE CLAIMED" y={580} size={30} tone="dark" p={ease(f, b(18) - 2, 10) * (1 - ease(f, b(19) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="ALASKA PERMIT FIRST" y={580} size={30} tone="plate" p={ease(f, b(19) - 2, 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>} z0={1.0} z1={1.07} bg={C.skyLow}>
      <SVG>
        <defs>
          <linearGradient id="s6sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={C.skyTop} />
            <stop offset="1" stopColor={C.skyLow} />
          </linearGradient>
        </defs>
        <rect data-band="ok" x={-200} y={-200} width={1480} height={1300} fill="url(#s6sky)" />
        <circle cx={160} cy={360} r={70} fill="#FFE7B8" opacity={0.9} />
        <g transform="translate(540 1180) scale(1.14) translate(-540 -1180)">
        <path data-band="ok" d="M -200 860 L 80 640 L 260 780 L 470 560 L 700 790 L 880 650 L 1280 860 L 1280 1100 L -200 1100 Z" fill={C.ridge} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path data-band="ok" d="M 470 560 L 520 610 L 490 640 L 450 600 Z M 80 640 L 120 676 L 60 690 Z M 880 650 L 930 690 L 860 700 Z" fill={C.snow} stroke={INK} strokeWidth={3} />
        <path data-band="ok" d="M -200 1040 Q 300 930 640 990 T 1280 960 L 1280 2200 L -200 2200 Z" fill={C.snow} stroke={INK} strokeWidth={5} />
        {Array.from({length: 18}).map((_, i) => <path key={i} data-band="ok" d={`M ${i * 70 - 60} ${1120 + 30 * h01(i, 3)} q 30 -8 60 0`} stroke="#DCDDE6" strokeWidth={4} fill="none" />)}
        <path data-band="ok" d="M 0 1240 Q 400 1180 720 1150 T 1280 1090" stroke="#E6E3DA" strokeWidth={60} fill="none" />
        {Array.from({length: 10}).map((_, i) => { const ph = ((f * 1.6 + i * 23) % 100) / 100; return <circle key={`sn${i}`} cx={-40 + ph * 1200} cy={700 + 60 * h01(i, 4) + 30 * Math.sin(ph * 6)} r={4} fill="#FFFFFF" opacity={0.8 * Math.sin(Math.PI * ph)} />; })}
        {/* DrillBit, awake and upright behind the shut gate, looking from the empty holder to the trail and waiting */}
        <DrillBit x={905} y={1110} f={f} scale={0.66} facing={-1} tilt={0.12 * Math.sin(Math.PI * clamp01((f - b(19)) / 30))} tarp={0} eyes={1} brow={f > b(19) ? 6 : 0} twitch={ease(f, b(19), 10) * 0.6} />
        <HeldProp f={f} px={590} py={1150} w={440} h={260} seed={6} kind="rest" sheen={0}><Gate x={380} y={1150} w={420} f={f} open={0} s={1} /></HeldProp>
        {/* the empty permit tag holder: a small metal sleeve hung from the latch on a ring, a damped swing in the gust */}
        <g transform={`translate(800 1010) rotate(${gust})`}>
          <circle cx={0} cy={0} r={7} fill="none" stroke={INK} strokeWidth={4} />
          <rect x={-34} y={8} width={68} height={56} rx={5} fill="#9AA3AC" stroke={INK} strokeWidth={4} />
          <rect x={-26} y={16} width={52} height={40} rx={3} fill={C.cream} stroke={INK} strokeWidth={2.5} />
          <path d="M -30 12 L 30 12" stroke="#D9E0E6" strokeWidth={3} />
          <ellipse cx={4} cy={74} rx={30} ry={6} fill="#000" opacity={0.18} />
        </g>
        {/* the SECTION · LOOKING NORTH sheet, carried in from S5 and tacked to the gate's hinge post */}
        <g transform={`translate(380 ${760 + 4 * hit - 520 * (1 - arrive)}) rotate(${-4 * (1 - arrive) + 1.5 * Math.sin(f / 17) + swing})`}>
          <ContactShadow cx={8} cy={258} rx={150} ry={10} opacity={0.25} blur={6} />
          <rect x={-170} y={-60} width={340} height={300} rx={4} fill="#FBF9F2" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-46} r={8} fill={C.red} stroke={INK} strokeWidth={2.5} />
          <text x={-150} y={-22} fontFamily={MONO} fontWeight={800} fontSize={16} fill={C.violet}>SECTION · LOOKING NORTH</text>
          {[[0, C.sand], [1, C.sienna], [2, C.sand]].map(([i, col]) => <rect key={i as number} x={-156} y={-8 + (i as number) * 22} width={180} height={22} fill={col as string} stroke={INK} strokeWidth={2} />)}
          <rect x={24} y={-8} width={132} height={66} fill="#F6F3EA" stroke={C.violet} strokeWidth={2} strokeDasharray="6 4" />
          <line x1={-140} y1={-8} x2={-60} y2={58} stroke={C.hi} strokeWidth={7} />
          <text x={40} y={46} fontFamily={MONO} fontWeight={800} fontSize={13} fill={C.violet}>KISA · 2007</text>
          {['HOLES', 'RESULTS', 'RESOURCE'].map((r, i) => (
            <g key={r}>
              <line x1={-160} y1={94 + i * 44} x2={160} y2={94 + i * 44} stroke={INK} strokeWidth={2.5} />
              <text x={-150} y={124 + i * 44} fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>{r}</text>
            </g>
          ))}
          <text x={70} y={124} fontFamily={MONO} fontWeight={800} fontSize={20} fill={INK}>6</text>
          {f > b(18) - 4 && <g transform={`translate(90 ${206 - 420 * (1 - dash)}) rotate(${-30 * (1 - dash)})`}><line x1={-34} y1={0} x2={34} y2={0} stroke={INK} strokeWidth={7} strokeLinecap="round" /></g>}
          {f > b(17) - 6 && (
            <g transform={`translate(80 ${160 - 520 * (1 - stamp)}) rotate(${-6 - 20 * (1 - stamp)}) scale(${1 + 0.12 * hit})`}>
              <rect x={-74} y={-20} width={148} height={40} rx={6} fill="none" stroke={C.red} strokeWidth={5} />
              <text x={0} y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={C.red}>NOT YET</text>
              <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={C.red}>VERIFIED</text>
            </g>
          )}
        </g>
                {/* HEADING, facing east at the shut gate */}
        <HoleArrow x={250} y={1290} f={f} s={0.55} rot={0} len={220} eyes={1} mood={f > b(17) ? 'level' : 'curious'} look={f > b(17) && f < b(18) ? -0.5 : f > b(19) ? 1 : 0.6} lift={8 + 4 * Math.sin(f / 11) + hop(b(17) - 6) + hop(b(18) - 7) + hop(b(19) - 6)} squash={0.15 * Math.sin(f / 11)} />
        </g>
        <SnowNear f={f} />
      </SVG>
    </Frame>
  );
};

const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // the bar sweeps the plan on the block and on over the blank paper east of it, exits, a held beat, then the camera rises to the
  // overhead plan (the hook's whiteprint) and pulls back until the drawing is a small patch beside a wide blank sheet
  const sweep = clamp01((f - 4) / 36);
  const k = 1 - easeIO(f, 50, 26);
  const pull = easeIO(f, b(21) - 6, 34);
  const sc = lerp(1, 0.42, pull);
  const OX = lerp(540, 250, pull), OY = lerp(800, 900, pull);
  const [ex, ey] = eastAt(0, k, OX, OY);
  const ang = eastAngle(k);
  const edgeX = OX + (S0 + 30) * sc;
  const tap = Math.max(0, 1 - Math.abs(f - b(21)) / 8);
  const hopT = 210 * Math.sin(Math.PI * clamp01((f - b(21) + 7) / 14));
  const headX = lerp(ex + 90 * Math.cos((ang * Math.PI) / 180), edgeX - 120, pull);
  const headY = lerp(ey - 50 + 90 * Math.sin((ang * Math.PI) / 180), OY, pull);
  return (
    <Frame p={p} overlay={<>
        <Plate x={540} text="AI CAN SCREEN OLD RECORDS" y={1250} size={34} tone="plate" p={ease(f, 2, 10) * (1 - ease(f, b(21) - 4, 6))} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
        <Plate x={540} text="UNDRILLED · EXTENT UNKNOWN" y={1250} size={34} tone="dark" p={ease(f, b(21) - 2, 10)} /> {/* plate-overlap-ok: sequenced, each retires before the next lands */}
      </>} z0={1.04} z1={1.0}>
      <SVG>
        <Paper f={f} seed={9} />
        {pull > 0.02 && (
          <g opacity={pull}>
            <rect x={edgeX} y={560} width={1080 - edgeX + 40} height={720} fill="#F6F3EA" />
            {Array.from({length: 16}).map((_, i) => { const dk = clamp01((f - b(21) + 5 - i * 0.4) / 8); return <line key={i} x1={edgeX + 20 + i * 44} y1={580} x2={edgeX + 20 + i * 44 - 60 * dk} y2={580 + 680 * dk} stroke={C.hatch} strokeWidth={9} />; })}
            <line x1={edgeX} y1={560} x2={edgeX} y2={1280} stroke={C.violet} strokeWidth={5} strokeDasharray="16 10" />
            <text x={edgeX + 30} y={620} fontFamily={MONO} fontWeight={800} fontSize={24} fill={C.violet}>UNDRILLED</text>
          </g>
        )}
        <g transform={`translate(${OX} ${OY}) scale(${sc}) translate(${-OX} ${-OY})`}>
          <HeldProp f={f} px={OX} py={OY + 760} w={1100} h={1060} seed={7} kind="rest" sheen={0}><Block f={f} k={k} draw={1} ticks={1} reink={1} east={1} dim={0.6} flag={0} ox={OX} oy={OY} /></HeldProp>
        </g>
        <HoleArrow x={headX - 180 * (1 - easeIO(f, b(21) - 5, 10))} y={headY - hopT * 0.3} f={f} s={0.5 + 0.15 * pull} rot={ang} len={200} eyes={1} mood="curious" look={0.9} lift={8 * k} squash={-0.3 * tap} />
        {pull > 0.5 && <circle cx={edgeX} cy={headY} r={20 + 90 * tap} fill="none" stroke={C.hi} strokeWidth={4} opacity={tap} />}
        {sweep > 0 && sweep < 1 && (
          <g transform={`translate(540 ${lerp(480, 1320, sweep)})`}>
            <rect x={-500} y={-34} width={1000} height={68} rx={14} fill={C.violet} stroke={INK} strokeWidth={6} />
            {Array.from({length: 26}).map((_, i) => <line key={i} x1={-480 + i * 38} y1={-10} x2={-480 + i * 38} y2={i % 4 ? 0 : 8} stroke={C.cream} strokeWidth={3} />)}
          </g>
        )}
        <TableEdge f={f} v={0} />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7];

type Beat = {id: number; at: number; label: string};
const Shot: React.FC<{n: number; from: number; dur: number; beats: Beat[]; kicks: number[]}> = ({n, from, dur, beats, kicks}) => {
  const f = useCurrentFrame();
  const b = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) - from : 0;
  };
  const bt = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) : 0;
  };
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1204Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1204Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1204: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 6.16, 11.26, 17.0, 29.92, 39.66, 49.52, 56.48].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.paper}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.cream} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
