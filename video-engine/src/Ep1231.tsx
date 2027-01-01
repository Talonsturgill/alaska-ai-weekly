import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Dotty} from './lib/permit';
import {Odometer} from './lib/sonar';
import {AlaskaOutline} from './lib/akgeo';
import {ModelledFolder} from './lib/folder';
import {ContactShadow} from './lib/lighting';
import {IdleFigure} from './lib/figureidle';
import {HeldProp, HeldTravel} from './lib/heldidle';
import {IDS} from './Ep1231Ids';

// The Line on Page Four, 2026-12-31. Phase 5 step 3a, THE ROUGH CUT (breadth-first): every shot present at its real
// time from the real take, crude staging from the shelf (Odometer, Dotty, ModelledFolder, AlaskaOutline) and blocked
// shapes. Worlds: the records room wall (S1, S5), the desk with the AO 360 stack (S2, S3), page four (S4, S7), the
// PERMITTING REFORM drawer (S6). Hero: lib Dotty (permit.tsx). Keys are authoring keys (Ep1231Ids).
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  rose: '#CFA99E', roseD: '#A8837A', roseL: '#E6C9BF', tube: '#F4F1E6', night: '#2A2430',
  desk: '#A3957E', deskD: '#7F735F', cab: '#5C5048', cabD: '#433A34',
  band: '#9AA58F', brass: '#B8913A', brassD: '#86662A', brassL: '#E9C979', bond: '#F5F1E6',
  violet: '#7C4DFF', violetL: '#B9A2FF', violetD: '#4F2DB8', steel: '#8E8F93', enamel: '#8A7D72',
  ink: '#1C1A24', umber: '#3A2E3A', cream: '#F5F1E6',
};
const INK = C.ink;
const TALLY = 'Dept. of Law tally, via ADN';
const LINE4 = '"Leverage technology, such as artificial intelligence"';
const ROWS = ['DIGITIZATION', 'AUTOMATION', 'PUBLIC ACCESS', 'AI'];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** slow camera push about a focus point */
const Push: React.FC<{k: number; cx?: number; cy?: number; children: React.ReactNode}> = ({k, cx = 540, cy = 860, children}) => (
  <g transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`}>{children}</g>
);

/** THE PLATE, sized to its strings by arithmetic (every line fits 1000 px). */
const Plate: React.FC<{lines: string[]; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'; violet?: boolean; serif?: boolean}> =
({lines, x = 540, y, size = 30, p = 1, tone = 'cream', violet = false, serif = false}) => {
  // serif (the display face) sets the first row in Fraunces at 1.45x, sized at 0.66 em a glyph (wider than mono)
  const em = (i: number) => (serif && i === 0 ? 0.66 : 0.602);
  const sz = (i: number) => {
    const want = serif && i === 0 ? Math.round(size * 1.45) : i ? Math.round(size * 0.78) : size;
    return Math.min(want, Math.floor((1000 - 56) / (lines[i].length * em(i) + 0.06 * lines[i].length)));
  };
  const wOf = (l: string, i: number) => l.length * sz(i) * em(i) + 1.5 * (l.length - 1);
  const w = Math.min(1020, Math.max(...lines.map((l, i) => wOf(l, i))) + 56);
  const h = lines.reduce((a, _, i) => a + sz(i) + 16, 0) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(lines.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const bg = tone === 'cream' ? C.cream : INK, fg = tone === 'cream' ? INK : C.cream;
  let acc = -h / 2 + 7;
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${x} ${yy}) scale(${0.88 + 0.12 * Math.min(1, k * 1.15)})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill={C.umber} opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} stroke={violet ? C.violet : fg === INK ? INK : C.tube} strokeWidth={4} />
      {lines.map((l, i) => {
        const row = sz(i) + 16;
        const ty = acc + row / 2 + sz(i) * 0.36;
        acc += row;
        return <text key={i} x={0} y={ty} textAnchor="middle" fontFamily={serif && i === 0 ? SERIF : MONO} fontWeight={800} fontSize={sz(i)} letterSpacing={serif && i === 0 ? 0.5 : 1.5} fill={fg}>{l}</text>;
      })}
    </g>
  );
};

// ================================================================== the room
const RoomWall: React.FC<{f: number; deskY?: number}> = ({f, deskY = 1240}) => (
  <g>
    <rect x={0} y={0} width={W} height={H} fill={C.rose} />
    <rect x={0} y={0} width={W} height={90} fill={C.night} />
    <rect x={120} y={120} width={840} height={26} rx={10} fill={C.tube} opacity={0.92 + 0.04 * Math.sin(f / 3)} stroke={INK} strokeWidth={4} />
    {Array.from({length: 9}, (_, i) => <rect key={i} x={i * 124 - 20} y={deskY - 520} width={118} height={520} fill={i % 2 ? C.cab : C.cabD} stroke={INK} strokeWidth={4} />)}
    {Array.from({length: 9}, (_, i) => [0, 1, 2].map((r) => <rect key={`${i}${r}`} x={i * 124 + 20} y={deskY - 480 + r * 170} width={38} height={12} rx={4} fill={C.steel} stroke={INK} strokeWidth={2} />))}
    <rect x={0} y={deskY} width={W} height={H - deskY} fill={C.desk} />
    <rect x={0} y={deskY} width={W} height={14} fill={C.deskD} />
  </g>
);

const AKFrame: React.FC<{x: number; y: number; w?: number}> = ({x, y, w = 170}) => (
  <g>
    <rect x={x - 10} y={y - 10} width={w + 20} height={w * 0.8 + 20} fill={C.brassD} stroke={INK} strokeWidth={4} />
    <rect x={x} y={y} width={w} height={w * 0.8} fill={C.bond} />
    <AlaskaOutline x={x + 10} y={y + 14} w={w - 20} fill={C.band} stroke={INK} strokeWidth={3} shadow={0} />
  </g>
);

const Tray: React.FC<{x: number; y: number; w?: number}> = ({x, y, w = 480}) => (
  <g>
    <ContactShadow cx={x} cy={y + 8} rx={w * 0.55} ry={18} opacity={0.35} blur={8} />
    <rect x={x - w / 2} y={y - 120} width={w} height={120} rx={8} fill="#8A6A48" stroke={INK} strokeWidth={5} />
    <text x={x} y={y - 48} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={C.bond}>IN</text>
  </g>
);

/** one shaded sheet of bond: dog-eared corner, far-side core shade, a cast shadow and ruled lines */
const Paper: React.FC<{x: number; y: number; r?: number; s?: number; flip?: number; o?: number}> = ({x, y, r = 0, s = 1, flip = 1, o = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s * flip} ${s})`} opacity={o}>
    <rect x={-28} y={-36} width={68} height={88} rx={3} fill={C.umber} opacity={0.2} />
    <path d="M-34,-44 L34,-44 L34,28 L18,44 L-34,44 Z" fill={C.bond} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    <path d="M24,-42 L32,-42 L32,27 L24,36 Z" fill="#DDD5C1" opacity={0.85} />
    <path d="M34,28 L18,44 L21,31 Z" fill="#CFC6B0" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-24} x2={16 - (i % 2) * 14} y1={-28 + i * 14} y2={-28 + i * 14} stroke={INK} strokeWidth={2.6} opacity={0.32} />)}
  </g>
);

/** a flat-topped ream seen at three-quarter: lit top, ruled front, shaded right side, contact shadow.
 *  band lights the top bandH px of the front face brass (the overhang). */
const Pile: React.FC<{x: number; y: number; w: number; h: number; band?: number; bandH?: number; jog?: number}> = ({x, y, w, h, band = 0, bandH = 0, jog = 0}) => {
  const d = w * 0.16, dy = d * 0.55;
  const L = x - w / 2, R = x + w / 2, T = y - h;
  return (
    <g>
      <ContactShadow cx={x + d * 0.4} cy={y + 4} rx={w * 0.62} ry={18} opacity={0.36} blur={9} />
      <path d={`M${R},${y} L${R},${T} L${R + d},${T - dy} L${R + d},${y - dy} Z`} fill="#CFC6B1" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <rect x={L} y={T} width={w} height={h} fill={C.bond} stroke={INK} strokeWidth={4} />
      {Array.from({length: Math.max(0, Math.floor(h / 7))}, (_, i) => (
        <line key={i} x1={L + 2 + jog * Math.sin(i * 1.7) * 3} x2={R - 2 + jog * Math.sin(i * 2.3) * 3} y1={y - 4 - i * 7} y2={y - 4 - i * 7} stroke={INK} strokeWidth={1.4} opacity={0.24} />
      ))}
      <rect x={R - 16} y={T + 2} width={14} height={h - 4} fill="#E2DAC6" opacity={0.8} />
      {band > 0 && bandH > 0 && <>
        <rect x={L} y={T} width={w} height={bandH} fill={C.brassL} opacity={0.75 * band} />
        <rect x={L - 6 * band} y={T - 6 * band} width={w + 12 * band} height={bandH + 12 * band} fill="none" stroke={C.brassL} strokeWidth={5} opacity={0.6 * band} />
        <line x1={L} x2={R} y1={T + bandH} y2={T + bandH} stroke={C.brassD} strokeWidth={4} opacity={band} />
      </>}
      <path d={`M${L},${T} L${R},${T} L${R + d},${T - dy} L${L + d},${T - dy} Z`} fill={band > 0 ? (band > 0.5 ? C.brassL : '#FBF6EA') : '#FBF6EA'} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};

const SERIF = 'Fraunces, Georgia, serif';

/** THE ODOMETER, drawn locally so the close-ups hold detail: a brass bezel with a bevel, screws and a glass glint,
 *  three bond digit wheels with cylinder shading, Fraunces numerals. blur spins the wheels with no readable value
 *  (a counter never rolls through numbers no claim gives). */
const Counter: React.FC<{cx: number; y: number; w: number; value: number; f: number; id: string; blur?: number; shiver?: number; hiddenOk?: boolean}> = ({cx, y, w, value, f, id, blur = 0, shiver = 0, hiddenOk = false}) => {
  const h = w * 0.5;
  const x0 = cx - w / 2 + shiver * 5 * Math.sin(f * 1.1);
  const pad = w * 0.075, gapW = w * 0.025;
  const cw = (w - 2 * pad - 2 * gapW) / 3, ch = h - 2 * pad;
  const digits = String(Math.round(value)).padStart(3, '0').slice(-3).split('').map(Number);
  const sw = Math.max(4, w * 0.011);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={C.brassL} /><stop offset="0.42" stopColor={C.brass} /><stop offset="1" stopColor={C.brassD} />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8F8672" /><stop offset="0.24" stopColor={C.bond} /><stop offset="0.76" stopColor={C.bond} /><stop offset="1" stopColor="#8F8672" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={INK} stopOpacity={0.5} /><stop offset="0.28" stopColor={INK} stopOpacity={0} /><stop offset="0.72" stopColor={INK} stopOpacity={0} /><stop offset="1" stopColor={INK} stopOpacity={0.5} />
        </linearGradient>
        {[0, 1, 2].map((i) => <clipPath key={i} id={`${id}c${i}`}><rect x={x0 + pad + i * (cw + gapW)} y={y + pad} width={cw} height={ch} rx={cw * 0.1} /></clipPath>)}
      </defs>
      <rect x={x0 + 12} y={y + 16} width={w} height={h} rx={h * 0.16} fill={C.umber} opacity={0.42} />
      <rect x={x0} y={y} width={w} height={h} rx={h * 0.16} fill={`url(#${id}b)`} stroke={INK} strokeWidth={sw} />
      <rect x={x0 + pad * 0.42} y={y + pad * 0.42} width={w - pad * 0.84} height={h - pad * 0.84} rx={h * 0.12} fill="none" stroke={C.brassD} strokeWidth={sw * 0.8} />
      <path d={`M${x0 + h * 0.2},${y + sw} L${x0 + w - h * 0.2},${y + sw}`} stroke={C.brassL} strokeWidth={sw * 0.9} strokeLinecap="round" opacity={0.9} />
      {[0, 1, 2].map((i) => {
        const cx0 = x0 + pad + i * (cw + gapW);
        const d = digits[i];
        const fs = ch * 0.8;
        return (
          <g key={i}>
            <rect x={cx0} y={y + pad} width={cw} height={ch} rx={cw * 0.1} fill={`url(#${id}w)`} />
            <g clipPath={`url(#${id}c${i})`}>
              {blur > 0.02 ? [-2, -1, 0, 1, 2].map((k) => {
                const off = ((f * (23 + i * 7)) % (ch * 0.62));
                return <text key={k} x={cx0 + cw / 2} y={y + pad + ch * 0.5 + fs * 0.34 + k * ch * 0.62 + off} textAnchor="middle" fontFamily={SERIF} fontWeight={800} fontSize={fs} fill={INK} opacity={0.2 * blur} transform={`scale(1 1)`}>{(d + k + Math.floor(f * 1.3 + i * 3) + 20) % 10}</text>;
              }) : null}
              {blur > 0.02 && [0, 1, 2, 3, 4, 5].map((k) => <line key={`s${k}`} x1={cx0 + cw * (0.2 + 0.12 * k)} x2={cx0 + cw * (0.2 + 0.12 * k)} y1={y + pad} y2={y + pad + ch} stroke={INK} strokeWidth={3} opacity={0.12 * blur} />)}
              {blur < 0.98 && <text data-hidden={hiddenOk ? 'ok' : undefined} x={cx0 + cw / 2} y={y + pad + ch * 0.5 + fs * 0.34} textAnchor="middle" fontFamily={SERIF} fontWeight={800} fontSize={fs} fill={INK} opacity={1 - blur}>{d}</text>}
              <rect x={cx0} y={y + pad} width={cw} height={ch} fill={`url(#${id}s)`} />
            </g>
            <rect x={cx0} y={y + pad} width={cw} height={ch} rx={cw * 0.1} fill="none" stroke={INK} strokeWidth={sw * 0.75} />
          </g>
        );
      })}
      <path d={`M${x0 + pad + cw * 0.3},${y + pad} L${x0 + pad + cw * 0.9},${y + pad} L${x0 + pad + cw * 0.2},${y + h - pad} L${x0 + pad - cw * 0.4},${y + h - pad} Z`} fill="#FFFFFF" opacity={0.13} />
      {[[0.06, 0.12], [0.94, 0.12], [0.06, 0.88], [0.94, 0.88]].map(([a, bb], i) => (
        <g key={i}>
          <circle cx={x0 + w * a} cy={y + h * bb} r={w * 0.014} fill={C.brassD} stroke={INK} strokeWidth={2} />
          <line x1={x0 + w * a - w * 0.009} x2={x0 + w * a + w * 0.009} y1={y + h * bb} y2={y + h * bb} stroke={INK} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};

/** the front of a putty desk or a cabinet drawer, for the 9:16 floor under the caption: a drawer face, a pull and an
 *  empty brass label holder (the AI row's empty slot, rhymed) */
const DeskFront: React.FC<{y: number; f: number; tone?: string; holderX?: number}> = ({y, f, tone = C.deskD, holderX = 540}) => (
  <g data-band="ok">
    <rect data-band="ok" x={-60} y={y} width={W + 120} height={H - y + 40} fill={tone} />
    <rect data-band="ok" x={-60} y={y} width={W + 120} height={16} fill={C.umber} opacity={0.35} />
    <rect data-band="ok" x={70} y={y + 90} width={940} height={H - y - 60} rx={10} fill={tone} stroke={INK} strokeWidth={5} />
    <rect data-band="ok" x={80} y={y + 98} width={920} height={14} fill="#FFFFFF" opacity={0.12} />
    <g transform={`translate(${holderX} ${y + 200})`}>
      <rect x={-120} y={-40} width={240} height={80} rx={8} fill={C.brass} stroke={INK} strokeWidth={4} />
      <rect x={-96} y={-24} width={192} height={48} fill={C.umber} stroke={INK} strokeWidth={3} />
      <rect x={-96} y={-24} width={192} height={10} fill="#000" opacity={0.25} />
      <rect x={-130} y={70} width={260} height={30} rx={15} fill={C.brassD} stroke={INK} strokeWidth={4} />
      <ellipse cx={-60 + 40 * Math.sin(f / 50)} cy={78} rx={30} ry={4} fill="#FFFFFF" opacity={0.35} />
    </g>
  </g>
);

const DottyFig: React.FC<{f: number; x: number; y: number; scale: number; cues: number[]; seed?: number; mood?: React.ComponentProps<typeof Dotty>['mood']; look?: number; sq?: number; walk?: number; lean?: number; armL?: number; armR?: number; id: string; shadow?: boolean}> =
({f, x, y, scale, cues, seed = 0, id, ...rest}) => (
  <IdleFigure f={f} x={x} footY={y} h={500 * scale} seed={seed} cues={cues} act>
    <Dotty x={x} y={y} f={f} scale={scale} band={C.band} labels={ROWS} fill={0} id={id} {...rest} />
  </IdleFigure>
);

const AO360: React.FC<{x: number; y: number; s?: number; tabLift?: number; tabGlow?: number}> = ({x, y, s = 1, tabLift = 0, tabGlow = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow cx={0} cy={12} rx={240} ry={22} opacity={0.34} blur={10} />
    {[3, 2, 1, 0].map((i) => <rect key={i} x={-200 + i * 5} y={-260 + i * 6} width={400} height={260} fill={C.bond} stroke={INK} strokeWidth={4} />)}
    <text x={0} y={-200} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>AO 360</text>
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-160} x2={150 - (i % 2) * 50} y1={-150 + i * 24} y2={-150 + i * 24} stroke={INK} strokeWidth={4} opacity={0.3} />)}
    <g transform={`translate(200 ${-230 - 20 * tabLift})`}>
      <rect x={0} y={0} width={46} height={80} fill={C.band} stroke={INK} strokeWidth={4} />
    </g>
    <g transform="translate(200 -130)">
      <rect x={0} y={0} width={46} height={80} fill={tabGlow > 0 ? C.violetL : C.enamel} opacity={1} stroke={INK} strokeWidth={4} />
    </g>
  </g>
);

const NameCard: React.FC<{x: number; y: number; p: number; lines: string[]}> = ({x, y, p, lines}) => {
  const k = ease(p * 20, 0, 20);
  if (k <= 0.01) return null;
  const w = Math.max(...lines.map((l) => monoW(l, 24))) + 40;
  return (
    <g transform={`translate(${x} ${y}) scale(1 ${k})`}>
      <rect x={-w / 2} y={-46 * lines.length - 10} width={w} height={46 * lines.length + 10} fill={C.bond} stroke={INK} strokeWidth={4} />
      {lines.map((l, i) => <text key={i} x={0} y={-46 * (lines.length - i) + 24} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>{l}</text>)}
    </g>
  );
};

/** the Odometer sized so its window spans `w` px, centred on cx */
const ODO_SIZE = 200;
const odoW = (size: number) => 3 * size * 0.78 + 14;
const Odo: React.FC<{cx: number; y: number; w: number; value: number; id: string}> = ({cx, y, w, value, id}) => {
  const s = w / odoW(ODO_SIZE);
  return (
    <g>
      <rect x={cx - w / 2 - 20} y={y - 20} width={w + 40} height={(ODO_SIZE * 1.45 + 14) * s + 40} rx={16} fill={C.brassD} stroke={INK} strokeWidth={5} />
      <Odometer x={cx - w / 2} y={y} value={value} digits={3} size={ODO_SIZE} s={s} id={id} commas={false} fg={INK} bg={C.bond} />
    </g>
  );
};

// ================================================================== S1 deadline day (b1 to b3)
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const roll = interpolate(f, [0, Math.max(8, b(2))], [0, 167], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const rise = easeIO(f, b(3) - 6, 22);
  const peek = ease(f, b(2), 14);
  const tear = clamp01((f - b(2)) / 30);
  const push = 1 + 0.06 * (f / p.dur);
  const head = 1 - easeIO(f, 78 - p.from, 12);
  const tag = ease(f, b(3) + 10, 16);
  return (
    <SVG>
      <Push k={push} cy={900}>
        <RoomWall f={f} deskY={1240} />
        <AKFrame x={880} y={640} w={170} />
        <Odo cx={540} y={660} w={600} value={roll} id="s1od" />
        {/* calendar */}
        <rect x={50} y={650} width={150} height={170} fill={C.bond} stroke={INK} strokeWidth={4} />
        <text x={125} y={700} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>JAN</text>
        <g transform={`translate(${125 - 20 * tear} ${735 + 420 * tear}) rotate(${40 * tear})`} opacity={1 - clamp01(tear - 0.8) * 5}>
          <rect x={-75} y={-85} width={150} height={170} fill={C.bond} stroke={INK} strokeWidth={4} />
          <text x={0} y={-40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>DEC</text>
          <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={64} fill={INK}>31</text>
        </g>
        <Dotty x={540} y={1240 - 60 + 300 * (1 - Math.max(peek * 0.25, rise))} f={f} scale={0.72} mood={rise > 0.5 ? 'curious' : 'wary'} band={C.band} labels={ROWS} fill={0} look={rise > 0.5 ? 0.6 : 0} id="s1dt" />
        <Tray x={540} y={1250} w={500} />
        <g opacity={tag} transform={`translate(760 ${960 - 30 * (1 - tag)}) rotate(${-6 + 6 * tag})`}>
          <rect x={-90} y={-26} width={180} height={52} rx={6} fill={C.brassL} stroke={INK} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>NET GAIN</text>
        </g>
      </Push>
      <Plate lines={['AO 360 · Gov. Mike Dunleavy']} y={455} size={24} tone="ink" p={head} />
      <Plate lines={['167 more regulations,', 'AI aimed at permitting']} y={545} size={46} p={head} />
      <Plate lines={['167 · ' + TALLY]} y={1285} size={28} p={ease(f, 20, 12) * (1 - ease(f, b(2) + 30, 10))} />
      <Plate lines={['December 31st']} y={1285} size={30} p={ease(f, b(2) + 34, 10) * (1 - ease(f, b(3), 8))} />
      <Plate lines={['net gain of 167', TALLY]} y={1270} size={32} p={ease(f, b(3) + 8, 12)} />
    </SVG>
  );
};

// ================================================================== S2 the order (b4, b5)
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const drop = ease(f, b(4) - 10, 12);
  const duck = ease(f, b(4), 8) * (1 - ease(f, b(4) + 20, 14));
  const lift = ease(f, b(5), 14);
  const thread = clamp01((f - b(5) - 6) / 24);
  return (
    <SVG>
      <Push k={1 + 0.04 * f / p.dur} cy={1000}>
        <rect x={0} y={0} width={W} height={H} fill={C.roseD} />
        <rect x={0} y={860} width={W} height={H - 860} fill={C.desk} />
        <rect x={60} y={430} width={150} height={170} fill={C.bond} stroke={INK} strokeWidth={4} />
        <text x={135} y={520} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>DEC 31</text>
        <g transform={`translate(0 ${-500 * (1 - drop)})`}>
          <AO360 x={350} y={1200} s={1} tabLift={lift} />
          <NameCard x={350} y={1030} p={clamp01((f - b(4)) / 20)} lines={['AO 360', 'Gov. Mike Dunleavy']} />
        </g>
        {thread > 0 && <path d={`M573 ${960 - 20 * lift} Q 400 ${700} 210 600`} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="900" strokeDashoffset={900 * (1 - thread)} />}
        <Dotty x={810} y={1180 + 40 * duck} f={f} scale={0.55} sq={duck} mood={duck > 0.3 ? 'wobble' : 'curious'} band={C.band} labels={ROWS} fill={0} look={-0.8} id="s2dt" />
        <Tray x={810} y={1240} w={380} />
      </Push>
      <Plate lines={['REGULATORY REDUCTION · PERMITTING REFORM']} y={1285} size={28} p={ease(f, b(4) + 8, 12) * (1 - ease(f, b(5), 8))} />
      <Plate lines={['regulatory requirements · by December 31st']} y={1285} size={28} p={ease(f, b(5) + 6, 12)} />
    </SVG>
  );
};

// ================================================================== S3 the count (b6 to b8)
// Sheet arithmetic (true scale): 179 -> 116 px, 346 -> 224 px, so the brass overhang is 108 px = 167.
const H179 = 116, H346 = 224, HNET = H346 - H179;
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t7 = b(7), t8 = b(8);
  const truck = interpolate(f, [0, p.dur], [36, -36]);
  const push = 1 + 0.035 * (f / p.dur);
  const spin = f < t8 + 24 ? 1 : 1 - ease(f, t8 + 24, 8);
  const lock = ease(f, t8 + 24, 10);
  const storm = clamp01(f / 70);
  const leaveK = (k: number) => clamp01((f - t7 - 4 - k * 6) / 22);
  const leftH = H179 * clamp01((f - t7 - 10) / 70);
  const rushK = (k: number) => clamp01((f - t8 + 6 - k * 2.2) / 16);
  const landed = clamp01((f - t8 - 2) / 34);
  const rightH = 24 + (H346 - 24) * Easing.out(Easing.quad)(landed);
  const thump = f >= t8 + 14 ? Math.exp(-(f - t8 - 14) / 5) * Math.sin((f - t8 - 14) * 1.6) : 0;
  const band = ease(f, t8 + 24, 14);
  const buried = ease(f, t8 + 4, 18);
  const steam = (k: number) => {
    const t = ((f * 1.1 + k * 17) % 40) / 40;
    return {x: 540 + (k % 2 ? 1 : -1) * (170 + 60 * t), y: 470 - 90 * t, r: 18 + 30 * t, o: (1 - t) * 0.55 * (f < t7 + 30 ? 1 : 0.4)};
  };
  return (
    <SVG>
      <g transform={`translate(${truck} 0)`}>
        <Push k={push} cy={900}>
          {/* the wall: night strip, tube, rose plaster, the framed Alaska map, the cabinet row */}
          <rect x={-80} y={-60} width={W + 160} height={860} fill={C.rose} />
          <rect x={-80} y={-60} width={W + 160} height={120} fill={C.night} />
          <rect x={150} y={132} width={780} height={24} rx={10} fill={C.tube} opacity={0.93 + 0.05 * Math.sin(f / 3.1)} stroke={INK} strokeWidth={4} />
          <ellipse cx={540} cy={200} rx={520} ry={90} fill="#FFFFFF" opacity={0.08} />
          <AKFrame x={-10} y={210} w={170} />
          {Array.from({length: 10}, (_, i) => (
            <g key={i}>
              <rect x={i * 118 - 80} y={520} width={114} height={300} fill={i % 2 ? C.cab : C.cabD} stroke={INK} strokeWidth={4} />
              <rect x={i * 118 - 62} y={560} width={78} height={26} rx={4} fill={C.steel} stroke={INK} strokeWidth={2.5} />
              <rect x={i * 118 - 42} y={660} width={38} height={12} rx={5} fill={C.steel} stroke={INK} strokeWidth={2} />
            </g>
          ))}
          <HeldProp f={f} px={540} py={410} w={400} h={200} seed={3} kind="hang" sheen={0.22}>
            <Counter cx={540} y={410} w={400} value={167} f={f} id="s3ct" blur={spin} shiver={thump * 0.6 + (spin > 0.5 ? 0.15 : 0)} />
          </HeldProp>
          {[0, 1, 2, 3].map((k) => { const s = steam(k); return <circle key={k} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.o} />; })}
          {/* the desk */}
          <path d="M-80,800 L1160,800 L1160,1330 L-80,1330 Z" fill={C.desk} />
          <rect x={-80} y={800} width={W + 160} height={10} fill={C.umber} opacity={0.3} />
          {[0, 1, 2].map((i) => <line key={i} x1={-80} x2={1160} y1={900 + i * 140} y2={905 + i * 140} stroke={C.deskD} strokeWidth={3} opacity={0.35} />)}
          <g transform="translate(0 -70)">
          {/* the reviewed tower: it reaches up to the counter */}
          <HeldProp f={f} px={560} py={1170} w={280} h={440} seed={5} kind="rest" sheen={0}>
            <Pile x={560} y={1170} w={260} h={430 - 0.06 * 430 * clamp01((f - t7) / 80)} jog={1} />
          </HeldProp>
          {/* the thin stack that the 179 make */}
          {leftH > 2 && <HeldProp f={f} px={880} py={1200} w={240} h={H179} seed={7} kind="rest" sheen={0}><Pile x={880} y={1200} w={220} h={leftH} /></HeldProp>}
          {/* Dotty in her IN tray, buried by the 346 */}
          <g transform={`translate(0 ${6 * thump})`}>
            <DottyFig f={f} x={230} y={1190 - 150 * (1 - buried) + 40 * buried} scale={0.5} cues={[0, t7, t8]} seed={2} mood={f > t8 ? 'wobble' : 'curious'} look={f < t7 ? 0.8 : f < t8 ? 0.9 : 0.3} id="s3dt" shadow={false} />
            <Pile x={230} y={1214} w={250} h={rightH} band={band} bandH={HNET} />
            {landed > 0.6 && <path d="M120,1100 L96,1060 L130,1082 Z" fill="#EFDDA6" stroke={INK} strokeWidth={4} strokeLinejoin="round" opacity={clamp01((landed - 0.6) * 5)} />}
            <rect x={90} y={1200} width={280} height={60} rx={8} fill="#8A6A48" stroke={INK} strokeWidth={5} />
            <rect x={96} y={1206} width={268} height={10} fill="#FFFFFF" opacity={0.18} />
          </g>
          {/* the net line: the 179 stack's top carried across to the 346 stack */}
          {band > 0.05 && <line x1={360} x2={760} y1={1214 - H179} y2={1200 - H179} stroke={C.brassD} strokeWidth={4} strokeDasharray="14 10" opacity={band} />}
          {/* 179 leave single file to the thin stack and off the right edge */}
          {Array.from({length: 10}, (_, k) => {
            const t = leaveK(k);
            if (t <= 0 || t >= 1) return null;
            const x = 600 + 300 * t, y = 740 - 130 * Math.sin(Math.PI * t) + 440 * t;
            return <Paper key={k} x={x} y={y} r={-18 + 36 * t} s={0.9} />;
          })}
          {/* 346 stampede in from the right edge, low and fast, onto the tray */}
          {Array.from({length: 18}, (_, k) => {
            const t = rushK(k);
            if (t <= 0 || t >= 1) return null;
            const x = 1180 - 950 * t, y = 1040 + 18 * (k % 4) - 160 * Math.sin(Math.PI * t) + 40 * t;
            return <Paper key={k} x={x} y={y} r={-30 * (1 - t) + 8 * (k % 3)} s={0.95} flip={-1} />;
          })}
          </g>
        </Push>
      </g>
      {/* the storm: reviewed sheets spray out of the tower across the room, two drifting past the lens */}
      {f < t7 + 40 && Array.from({length: 22}, (_, i) => {
        const a = -Math.PI * (0.1 + 0.8 * hash(i)), sp = 0.6 + 0.8 * hash(i + 9);
        const t = clamp01(storm * sp);
        const x = 560 + Math.cos(a) * 640 * t + 40 * Math.sin(f / 9 + i);
        const y = 760 + Math.sin(a) * 420 * t + 520 * t * t;
        return <Paper key={i} x={x} y={y} r={420 * hash(i + 3) * t + 20 * Math.sin(f / 7 + i)} s={0.75 + 0.5 * hash(i + 5)} o={1 - clamp01((f - t7) / 40)} />;
      })}
      {[0, 1].map((i) => {
        const t = clamp01((f - 18 - i * 34) / 50);
        return t > 0 && t < 1 ? <Paper key={`n${i}`} x={-140 + 1360 * t} y={560 + 500 * i + 120 * Math.sin(Math.PI * t)} r={-30 + 80 * t} s={3.2} o={0.9} /> : null;
      })}
      {[0, 1, 2, 3, 4].map((i) => { const t = ((f + i * 51) % 255) / 255; return <Paper key={`d${i}`} x={120 + i * 210 + 60 * Math.sin(f / 14 + i)} y={-80 + 1300 * t} r={30 * Math.sin(f / 11 + i)} s={1.1} o={0.95} />; })}
      {band > 0.5 && <rect x={105 + ((f - t8) * 9) % 250} y={1214 - 70 - H346} width={40} height={HNET} fill="#FFFFFF" opacity={0.45} />}
      <DeskFront y={1330} f={f} tone={C.deskD} holderX={780} />
      <Plate lines={['94,444 reviewed', TALLY]} y={1240} size={32} serif p={ease(f, 6, 10) * (1 - ease(f, t7 - 8, 8))} />
      <Plate lines={['179 eliminated', TALLY]} y={1245} size={32} serif p={ease(f, t7 + 4, 10) * (1 - ease(f, t8 - 8, 8))} /> {/* plate-overlap-ok */}
      <Plate lines={['346 added · net gain of 167', TALLY]} y={1250} size={30} serif p={ease(f, t8 + 4, 10)} /> {/* plate-overlap-ok */}
    </SVG>
  );
};

// ================================================================== S4 page four (b9, b10)
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t10 = b(10);
  const flip = easeIO(f, 0, 22);
  const k = Math.cos(Math.PI * flip);
  const glow = ease(f, 24, 14);
  const shimmer = 0.85 + 0.15 * Math.sin(f / 5);
  const pull = easeIO(f, t10 - 6, 22);
  const pushA = 1 + 0.05 * clamp01(f / Math.max(1, t10));
  // the overhead page maps onto the top face of the stack in the three-quarter room
  const sx = 1 - 0.54 * pull, sy = 1 - 0.68 * pull, skew = -12 * pull;
  const cx = 540 + 150 * pull, cy = 885 + 110 * pull;
  const arrow = clamp01((f - t10 - 10) / 26);
  const hit = ease(f, t10 + 36, 8);
  const burst = ease(f, t10, 10);
  const tabJump = hit > 0 ? Math.exp(-(f - t10 - 36) / 6) * Math.sin((f - t10 - 36) * 1.3) : 0;
  const room = pull;
  // arrow: off the glowing line, a straight dart past the counter's right side, one hard turn, a dive into the tab
  const P = [[880, 1004], [1000, 470], [797, 822]];
  const l1 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), l2 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
  const dash = (l1 + l2) * (1 - arrow);
  const head = arrow >= 1 ? 1 : 0;
  return (
    <SVG>
      {/* the room the camera pulls back into */}
      <g opacity={room} transform={`translate(690 1000) scale(${1.5 - 0.5 * room}) translate(-690 -1000)`}>
        <HeldTravel f={f} x={0} y={0} w={W} h={740} mode="shadow" seed={14} period={2.2}>
          <rect x={-80} y={-60} width={W + 160} height={800} fill={C.rose} />
          {Array.from({length: 10}, (_, i) => <rect key={i} x={i * 118 - 80} y={560} width={114} height={180} fill={i % 2 ? C.cab : C.cabD} stroke={INK} strokeWidth={4} />)}
        </HeldTravel>
        <rect x={-80} y={-60} width={W + 160} height={110} fill={C.night} />
        <rect x={150} y={108} width={780} height={24} rx={10} fill={C.tube} stroke={INK} strokeWidth={4} opacity={0.94 + 0.04 * Math.sin(f / 3)} />
        <AKFrame x={40} y={190} w={160} />
        {Array.from({length: 10}, (_, i) => <rect key={i} x={i * 118 - 80} y={560} width={114} height={180} fill={i % 2 ? C.cab : C.cabD} stroke={INK} strokeWidth={4} />)}
        <Counter cx={540} y={452} w={380} value={167} f={f} id="s4ct" />
        <rect data-band="ok" x={-80} y={740} width={W + 160} height={800} fill={C.desk} />
        <rect x={-80} y={740} width={W + 160} height={10} fill={C.umber} opacity={0.3} />
        {/* the AO 360 stack's body under the page */}
        <path d="M455,1128 L869,1128 L869,1180 L455,1180 Z" fill={C.bond} stroke={INK} strokeWidth={4} />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={457} x2={867} y1={1136 + i * 8} y2={1140 + i * 8} stroke={INK} strokeWidth={1.4} opacity={0.28} />)}
        <ContactShadow cx={700} cy={1190} rx={260} ry={20} opacity={0.36} blur={9} />
        <DeskFront y={1500} f={f} tone={C.deskD} holderX={700} />
      </g>
      {/* overhead desk (fades as the room arrives) */}
      <g opacity={1 - room}>
        <rect x={0} y={0} width={W} height={H} fill={C.desk} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M0 ${200 + i * 260} Q540 ${170 + i * 260 + 30 * Math.sin(i)} 1080 ${210 + i * 260}`} stroke={C.deskD} strokeWidth={3} fill="none" opacity={0.3} />)}
        <g transform={`translate(540 250) scale(${pushA}) translate(-540 -250)`}>
          <rect x={120} y={70} width={840} height={360} fill="#EDE7D8" stroke={INK} strokeWidth={5} />
          <rect x={136} y={86} width={808} height={30} fill="#FFFFFF" opacity={0.3} />
          <rect x={470} y={410} width={140} height={18} rx={4} fill={C.steel} stroke={INK} strokeWidth={3} />
        </g>
        <g transform={`translate(${160 + 5 * Math.min(f, t10)} 1640) rotate(-14)`}>
          <rect x={-260} y={-16} width={520} height={32} rx={6} fill="#C9A23A" stroke={INK} strokeWidth={4} />
          <path d="M260,-16 L320,0 L260,16 Z" fill="#E8D3A8" stroke={INK} strokeWidth={4} />
          <rect x={-300} y={-16} width={46} height={32} rx={6} fill="#D88A8A" stroke={INK} strokeWidth={4} />
        </g>
        <ContactShadow cx={330} cy={1672} rx={260} ry={14} opacity={0.3} blur={8} />
        <DottyFig f={f} x={930 - 2.4 * Math.min(f, t10)} y={1990 - 60 * ease(f, 24, 14) - 1.2 * Math.min(f, t10)} scale={0.78} cues={[0, 24, t10 - 20]} seed={11} mood={glow > 0.5 ? 'beam' : 'curious'} look={-0.6} armL={40 * glow} id="s4top" shadow={false} />
      </g>
      {/* page four, then the same page as the top of the stack */}
      <g transform={`translate(${cx} ${cy}) skewX(${skew}) scale(${sx * pushA} ${sy * pushA}) translate(-540 -885)`}>
        <rect x={104} y={492} width={900} height={830} fill={C.umber} opacity={0.3} />
        <rect x={90} y={470} width={900} height={830} fill={C.bond} stroke={INK} strokeWidth={6} />
        <rect x={94} y={474} width={892} height={16} fill="#FFFFFF" opacity={0.4} />
        {glow > 0 && <rect x={84} y={464} width={912} height={842} fill="none" stroke={C.violetL} strokeWidth={10} opacity={0.5 * glow * shimmer} />}
        <text x={140} y={548} fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK} opacity={0.7}>4</text>
        <text x={140} y={640} fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>PERMITTING REFORM</text>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const yy = 710 + i * 48 + (i > 3 ? 110 : 0);
          const wave = 0.5 + 0.5 * Math.cos(Math.PI * 2 * ((f / 40) - i / 8));
          return <rect key={i} x={140} y={yy} width={780 - (i % 3) * 110 - (i === 3 ? 260 : 0)} height={14} rx={7} fill={INK} opacity={(0.12 + 0.3 * wave) * (1 - 0.5 * room)} />;
        })}
        <rect x={126} y={890} width={830} height={62} rx={8} fill={C.violet} opacity={glow * (0.22 + 0.2 * (0.5 + 0.5 * Math.sin(f / 4)))} />
        {glow > 0 && <rect x={126 + 700 * (((f - 24) % 36) / 36)} y={886} width={130} height={70} rx={10} fill={C.violetL} opacity={0.45 * glow} />}
        <text x={140} y={932} fontFamily={MONO} fontWeight={800} fontSize={25.5} fill={glow > 0.5 ? C.violetD : INK}>{LINE4.replace(/"/g, '')}</text>
        {/* page three turning over page four on its long edge */}
        {flip < 1 && (
          <g transform={`translate(90 0) scale(${k} 1) translate(-90 0)`}>
            <rect x={90} y={470} width={900} height={830} fill={k > 0 ? C.bond : '#E6DFCE'} stroke={INK} strokeWidth={6} />
            {k > 0 && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={i} x={140} y={560 + i * 64} width={760 - (i % 4) * 90} height={14} rx={7} fill={INK} opacity={0.16} />)}
            <rect x={90} y={470} width={900} height={830} fill={INK} opacity={0.25 * (1 - Math.abs(k))} />
          </g>
        )}
      </g>
      {/* the tabs on the stack's far edge, the hit halo behind them */}
      {hit > 0 && <ellipse cx={801} cy={846} rx={130 + 40 * Math.sin((f - t10) / 3)} ry={46 + 16 * Math.sin((f - t10) / 3)} fill="none" stroke={C.violetL} strokeWidth={8} opacity={0.6 * hit} />}
      <g opacity={room}>
        <g transform="translate(452 826)">
          <rect x={0} y={0} width={244} height={40} rx={6} fill={C.band} stroke={INK} strokeWidth={4} />
          <text x={122} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>REGULATORY REDUCTION</text>
        </g>
        <g transform={`translate(704 ${826 - 14 * tabJump}) rotate(${-4 * tabJump} 97 20)`}>
          <rect x={0} y={0} width={194} height={40} rx={6} fill={hit > 0.5 ? C.violetL : C.enamel} stroke={hit > 0.5 ? C.violetD : INK} strokeWidth={4} />
          <text x={97} y={26} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={hit > 0.5 ? C.violetD : C.bond}>PERMITTING REFORM</text>
        </g>
      </g>
      {/* Dotty bursts up out of the pile as the arrow lands */}
      <g opacity={room}><Pile x={250} y={1250} w={290} h={H346} /></g>
      {f >= t10 - 2 && (
        <g>
          <defs><clipPath id="s4above"><rect x={0} y={0} width={W} height={1250 - H346 + 4} /></clipPath></defs>
          <g clipPath="url(#s4above)">
            <DottyFig f={f} x={250 + 3 * Math.max(0, f - t10 - 18)} y={1250 - H346 + 250 * (1 - burst)} scale={0.5} cues={[t10, t10 + 36]} seed={4} mood="beam" look={0.9} armL={burst * (50 + 35 * Math.sin(f / 3.5))} armR={burst * (50 + 35 * Math.sin(f / 3.5 + 2))} lean={burst * 6 * Math.sin(f / 7)} id="s4dt" shadow={false} />
          </g>
          {burst < 1.01 && Array.from({length: 7}, (_, i) => {
            const t = clamp01((f - t10 - i * 2) / 52);
            if (t <= 0 || t >= 1) return null;
            return <Paper key={i} x={250 + (i - 3) * 110 * t + 20 * (i - 3)} y={1030 - 420 * t + 520 * t * t} r={(i - 3) * 90 * t} s={0.85} />;
          })}
        </g>
      )}
      {arrow > 0 && (
        <g>
          <path d={`M${P[0][0]} ${P[0][1]} L${P[1][0]} ${P[1][1]} L${P[2][0]} ${P[2][1]}`} fill="none" stroke={C.violetL} strokeWidth={16} strokeLinejoin="miter" strokeLinecap="round" opacity={0.35} strokeDasharray={`${l1 + l2}`} strokeDashoffset={dash} />
          <path d={`M${P[0][0]} ${P[0][1]} L${P[1][0]} ${P[1][1]} L${P[2][0]} ${P[2][1]}`} fill="none" stroke={C.violet} strokeWidth={8} strokeLinejoin="miter" strokeLinecap="round" strokeDasharray={`${l1 + l2}`} strokeDashoffset={dash} />
          {head > 0 && [0, 1].map((j) => { const u = ((f - t10 - 36 + j * 14) % 28) / 28; const L = (l1 + l2) * u; const q = L < l1 ? [P[0][0] + (P[1][0] - P[0][0]) * L / l1, P[0][1] + (P[1][1] - P[0][1]) * L / l1] : [P[1][0] + (P[2][0] - P[1][0]) * (L - l1) / l2, P[1][1] + (P[2][1] - P[1][1]) * (L - l1) / l2]; return <circle key={j} cx={q[0]} cy={q[1]} r={15} fill={C.violetL} stroke={C.violet} strokeWidth={4} />; })}
          {head > 0 && <path d={`M${P[2][0] - 18} ${P[2][1] - 30} L${P[2][0]} ${P[2][1] + 4} L${P[2][0] + 20} ${P[2][1] - 28}`} fill="none" stroke={C.violet} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      )}
      <Plate lines={['AO 360, page 4']} y={1250} size={30} p={ease(f, 30, 10) * (1 - ease(f, t10 - 10, 8))} />
      <Plate lines={['AI line covers permitting info only']} x={700} y={1235} size={26} p={ease(f, t10 + 14, 10)} violet /> {/* plate-overlap-ok */}
    </SVG>
  );
};

// ================================================================== S5 too wide for the window (b11)
// Locked camera on the digit window. Dotty (scale 2, 964 px long on her side) is three times the window's width.
const S5: React.FC<SceneProps> = ({p}) => {
  const {f} = p;
  const arrive = interpolate(f, [0, 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const sq = f < 8 ? 0 : Math.max(0.35, 1 - (f - 8) / 20);
  const slip = f < 8 ? 0 : 24 * clamp01((f - 8) / 28);
  const wob = f >= 8 && f < 36 ? 2.2 * Math.sin((f - 8) * 0.55) * Math.exp(-(f - 8) / 14) : 0;
  const peel = clamp01((f - 34) / 26);
  const pe = peel * peel;
  const shiver = f >= 8 ? Math.exp(-(f - 8) / 7) : 0;
  const fx = 1022 + 1150 * (1 - arrive);
  const ang = -90 + wob + 64 * Easing.in(Easing.quad)(peel);
  const fy = 720 + slip + 1250 * pe;
  const speed = f < 8 ? arrive : 0;
  return (
    <SVG>
      {/* rose wall, the tube, the map frame's corner */}
      <rect x={0} y={0} width={W} height={440} fill={C.rose} />
      <rect x={0} y={0} width={W} height={70} fill={C.night} />
      <rect x={60} y={150} width={960} height={34} rx={14} fill={C.tube} stroke={INK} strokeWidth={5} opacity={0.93 + 0.05 * Math.sin(f / 2.7)} />
      <ellipse cx={540} cy={250} rx={560} ry={110} fill="#FFFFFF" opacity={0.08} />
      <AKFrame x={860} y={250} w={230} />
      {/* the cabinet face the counter is bolted to */}
      <rect x={0} y={420} width={W} height={H - 420} fill={C.cab} data-band="ok" />
      {[0, 1].map((i) => (
        <g key={i} data-band="ok">
          <rect x={40 + i * 510} y={1090} width={490} height={860} rx={10} fill={i ? C.cabD : C.cab} stroke={INK} strokeWidth={6} data-band="ok" />
          <rect x={48 + i * 510} y={1098} width={474} height={16} fill="#FFFFFF" opacity={0.1} />
          <rect x={185 + i * 510} y={1560} width={200} height={70} rx={8} fill={C.brass} stroke={INK} strokeWidth={4} />
          <rect x={203 + i * 510} y={1574} width={164} height={42} fill={C.umber} stroke={INK} strokeWidth={3} />
          <rect x={175 + i * 510} y={1680} width={220} height={28} rx={14} fill={C.steel} stroke={INK} strokeWidth={4} />
        </g>
      ))}
      <rect x={0} y={420} width={W} height={20} fill={C.umber} opacity={0.4} />
      <Counter cx={540} y={600} w={420} value={167} f={f} id="s5ct" shiver={shiver} hiddenOk />
      {/* speed streaks behind her on the way in */}
      {speed > 0.05 && [0, 1, 2, 3, 4].map((i) => <line key={i} x1={fx + 40} x2={fx + 40 + 380 * speed} y1={520 + i * 90} y2={520 + i * 90} stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={0.35 * speed} />)}
      {/* her pressed shadow on the bezel */}
      {f >= 8 && peel < 0.6 && <ellipse cx={540} cy={760 + slip} rx={500} ry={300} fill={C.umber} opacity={0.22 * (1 - peel * 1.6)} />}
      <g data-overlap="ok" data-hidden="ok" transform={`translate(${fx} ${fy}) rotate(${ang}) scale(${1 - 0.1 * peel})`}>
        <DottyFig f={f} x={0} y={0} scale={2} cues={[0, 8, 34]} seed={6} mood={f < 8 ? 'beam' : peel > 0.2 ? 'wobble' : 'cross'} sq={sq} look={-0.7} id="s5dt" shadow={false} />
      </g>
      {/* the squeak */}
      {f >= 8 && f < 22 && [0, 1, 2].map((i) => <path key={i} d={`M${120 - i * 14} ${640 + i * 60} q -40 ${-10 - i * 6} -60 ${20}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={1 - (f - 8) / 14} />)}
      <Plate lines={['counts regulations', TALLY]} y={1270} size={32} p={ease(f, 6, 8)} />
    </SVG>
  );
};

// ================================================================== S6 inside the drawer (b12 to b14)
// Drawer perspective, depth d 0 (back) to 1 (front lip), camera settling from overhead to about 55 degrees.
const yF = (d: number) => 470 + 800 * d;
const hwF = (d: number) => 210 + 300 * d;
const scF = (d: number) => 0.42 + 0.58 * d;
const Q13 = 'efforts to streamline permitting and use artificial intelligence';
const Q13_ROWS = ['efforts to streamline', 'permitting and use', 'artificial intelligence'];
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const t13 = b(13), t14 = b(14);
  const crane = easeIO(f, 0, 40);
  const card = ease(f, 0, 12);
  const walk = easeIO(f, t13, 112);
  const dD = 0.2 + 0.66 * walk;
  const dScale = 1.04 * scF(dD);
  const dx = 385 - 40 * walk;
  const holder = ease(f, t14, 16);
  const track = -20 * walk;
  // typing runs with the spoken quote (cue 29.66 to 33.74 s)
  const q0 = Math.round((29.66 - 27.4) * 30), q1 = Math.round((33.5 - 27.4) * 30);
  const typed = Math.round(Q13.length * clamp01((f - q0) / (q1 - q0)));
  const under = clamp01((f - q1 - 4) / 16);
  const lookT = f - t14;
  const look = f < t13 ? 0.9 : f < t14 ? 0.15 : lookT < 20 ? 0.9 : lookT < 48 ? 0 : 0.9;
  const mood = f < t13 ? 'read' : f < t14 ? 'curious' : lookT >= 20 && lookT < 48 ? 'read' : 'wary';
  const dividers: {d: number; l: string}[] = [{d: 0.46, l: 'DIGITIZATION'}, {d: 0.63, l: 'AUTOMATION'}, {d: 0.8, l: 'PUBLIC ACCESS'}];
  const folders = (d0: number, d1: number, seed: number) => [0.25, 0.5, 0.75].map((u, i) => {
    const d = d0 + (d1 - d0) * u, s = scF(d);
    const settle = f >= t14 ? 9 * Math.exp(-(f - t14 - i * 3) / 14) * Math.sin((f - t14 - i * 3) / 3) * (f - t14 - i * 3 > 0 ? 1 : 0) : 0;
    const lean = 5 * Math.sin(f / 19 + seed * 1.7 + i * 1.3) + settle;
    const x0 = 540 - hwF(d) * 0.05, w = hwF(d) * 0.98;
    return (
      <g key={`${seed}${i}`} transform={`rotate(${lean} ${x0 + w / 2} ${yF(d)})`}>
        <rect x={x0} y={yF(d) - 150 * s} width={w} height={150 * s} fill={C.bond} stroke={INK} strokeWidth={3.5} />
        <rect x={x0 + w * (0.15 + 0.25 * ((i + seed) % 3))} y={yF(d) - 172 * s} width={w * 0.2} height={24 * s} rx={5} fill={C.bond} stroke={INK} strokeWidth={3} />
        <rect x={x0} y={yF(d) - 150 * s} width={w} height={10 * s} fill="#FFFFFF" opacity={0.5} />
        <rect x={x0 + w - 18 * s} y={yF(d) - 150 * s} width={18 * s} height={150 * s} fill="#D9D1BD" opacity={0.8} />
      </g>
    );
  });
  const Divider: React.FC<{d: number; l: string}> = ({d, l}) => {
    const s = scF(d), x0 = 540 - hwF(d) * 0.1, w = hwF(d) * 1.02, top = yF(d) - 200 * s;
    const fs = Math.round(46 * s);
    const tw = l.length * fs * 0.602 + 24 * s;
    return (
      <g>
        <rect x={x0 + 8} y={top + 10} width={w} height={200 * s} fill={C.umber} opacity={0.28} />
        <rect x={x0} y={top} width={w} height={200 * s} fill={C.enamel} stroke={INK} strokeWidth={4} />
        <rect x={x0} y={top} width={w} height={12 * s} fill="#B3A597" opacity={0.8} />
        <rect x={x0 + w - tw - 20 * s} y={top - 50 * s} width={tw} height={54 * s} rx={6} fill="#B3A597" stroke={INK} strokeWidth={3.5} />
        <text x={x0 + w - tw / 2 - 20 * s} y={top - 50 * s + 27 * s + fs * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={fs} fill={INK}>{l}</text>
      </g>
    );
  };
  return (
    <SVG>
      <g transform={`translate(0 ${track + 80 * (1 - crane)}) translate(540 900) scale(1 ${0.8 + 0.2 * crane}) translate(-540 -900)`}>
        {/* the cabinet around the drawer */}
        <rect x={-80} y={-200} width={W + 160} height={2400} fill={C.cabD} data-band="ok" />
        <rect x={-80} y={-200} width={W + 160} height={520} fill={C.umber} />
        <rect x={0} y={300} width={60} height={1000} fill={C.steel} stroke={INK} strokeWidth={4} />
        <rect x={1020} y={300} width={60} height={1000} fill={C.steel} stroke={INK} strokeWidth={4} />
        <HeldTravel f={f} x={0} y={300} w={W} h={1000} mode="shadow" seed={12}>
        {/* back wall, floor, side walls */}
        <rect x={540 - hwF(0)} y={yF(0) - 110} width={hwF(0) * 2} height={110} fill="#5C5048" stroke={INK} strokeWidth={5} />
        <path d={`M${540 - hwF(0)},${yF(0)} L${540 + hwF(0)},${yF(0)} L${540 + hwF(1)},${yF(1)} L${540 - hwF(1)},${yF(1)} Z`} fill="#7A6E63" stroke={INK} strokeWidth={5} />
        <path d={`M${540 - hwF(0)},${yF(0)} L${540 - hwF(0) - 50},${yF(0) - 110} L${540 - hwF(1) - 120},${yF(1) - 260} L${540 - hwF(1)},${yF(1)} Z`} fill={C.enamel} stroke={INK} strokeWidth={5} />
        <path d={`M${540 + hwF(0)},${yF(0)} L${540 + hwF(0) + 50},${yF(0) - 110} L${540 + hwF(1) + 120},${yF(1) - 260} L${540 + hwF(1)},${yF(1)} Z`} fill="#6F6358" stroke={INK} strokeWidth={5} />
        </HeldTravel>
        {[0.15, 0.35, 0.55, 0.75, 0.95].map((d) => <g key={d}>
          <line x1={540 - hwF(d)} y1={yF(d)} x2={540 - hwF(d) - 50 - 70 * d} y2={yF(d) - 110 - 150 * d} stroke={INK} strokeWidth={3} opacity={0.35} />
          <line x1={540 + hwF(d)} y1={yF(d)} x2={540 + hwF(d) + 50 + 70 * d} y2={yF(d) - 110 - 150 * d} stroke={INK} strokeWidth={3} opacity={0.35} />
          <circle cx={540 - hwF(d) - 30 - 40 * d} cy={yF(d) - 70 - 90 * d} r={5 + 4 * d} fill="#B3A597" stroke={INK} strokeWidth={2} />
        </g>)}
        <path d={`M${540 - hwF(0)},${yF(0)} L${540 - hwF(1)},${yF(1)}`} stroke="#B3A597" strokeWidth={6} opacity={0.6} />
        <ellipse cx={540} cy={560} rx={420} ry={260} fill="#E8F0FF" opacity={0.12} />
        <ellipse cx={400 + 60 * Math.sin(f / 60)} cy={900} rx={160} ry={420} fill="#FFFFFF" opacity={0.05} />
        {/* the file: folders and the order's own dividers, far to near, Dotty in the aisle at her depth */}
        {folders(0.02, 0.44, 1)}
        {dD < 0.46 && <DottyFig f={f} x={dx} y={yF(dD)} scale={dScale} cues={[0, t13, t14, t14 + 20, t14 + 48]} seed={8} mood={mood} look={look} walk={walk > 0.01 && walk < 0.99 ? f / 4 : 0} lean={f < t13 ? 9 * ease(f, 14, 20) : 0} id="s6dt0" />}
                {dividers.map((dv, i) => {
          const nextD = i < 2 ? dividers[i + 1].d : 0.96;
          const dottyHere = dD >= dv.d && dD < nextD;
          return (
            <g key={dv.l}>
              <Divider d={dv.d} l={dv.l} />
              {folders(dv.d + 0.01, nextD - 0.02, i + 2)}
              {dottyHere && <g data-overlap="ok"><DottyFig f={f} x={dx} y={yF(dD)} scale={dScale} cues={[0, t13, t14, t14 + 20, t14 + 48]} seed={8} mood={mood} look={look} walk={walk > 0.01 && walk < 0.99 ? f / 4 : 0} lean={f < t14 ? 0 : 8 * ease(f, t14 + 4, 14) - 16 * easeIO(f, t14 + 20, 44) + 10 * easeIO(f, t14 + 66, 20)} armR={f < t14 ? 12 : 12 + 50 * easeIO(f, t14 + 20, 44)} id="s6dt" /></g>}
            </g>
          );
        })}
        {/* the spokesperson's words, a card snapped onto the back divider beside Dotty */}
        <g opacity={card} transform={`translate(745 ${548 - 240 * (1 - card)}) rotate(${-3 * (1 - card) + 7 * Math.exp(-f / 40) * Math.sin(f / 4) + 1.6 * Math.sin(f / 23)}, 0, -120)`}>
          <HeldProp f={f} px={10} py={120} w={560} h={240} seed={9} kind="rest" sheen={0}>
            <rect x={-264} y={-112} width={560} height={244} rx={8} fill={C.umber} opacity={0.3} />
            <rect x={-270} y={-120} width={560} height={244} rx={8} fill={C.bond} stroke={INK} strokeWidth={5} />
            <text x={-262} y={-58} fontFamily={SERIF} fontWeight={900} fontSize={64} fill={INK} opacity={0.35}>&#8220;</text>
            {Q13_ROWS.map((row, i) => {
              const before = Q13_ROWS.slice(0, i).reduce((a, r) => a + r.length + 1, 0);
              const shown = row.slice(0, Math.max(0, Math.min(row.length, typed - before)));
              return <text key={i} x={-228} y={-46 + i * 56} fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>{shown}</text>;
            })}
            <line x1={-228 + 15 * 34 * 0.602} x2={-228 + (15 * 34 * 0.602) + (18 * 34 * 0.602 - 15 * 34 * 0.602 + 8) * under} y1={28} y2={28} stroke={C.violet} strokeWidth={6} strokeLinecap="round" opacity={under > 0 ? 1 : 0} />
            <line x1={-228} x2={-228 + 23 * 34 * 0.602 * under} y1={84} y2={84} stroke={C.violet} strokeWidth={6} strokeLinecap="round" opacity={under > 0 ? 1 : 0} />
          </HeldProp>
        </g>
        {/* the front lip and the AI row's label holder, its slot empty */}
        <rect x={540 - hwF(1) - 30} y={yF(1) - 14} width={hwF(1) * 2 + 60} height={40} rx={8} fill="#B3A597" stroke={INK} strokeWidth={5} />
        <g transform={`translate(700 ${yF(1) - 80 + 160 * (1 - holder)})`} opacity={holder}>
          <ContactShadow cx={0} cy={66} rx={230} ry={14} opacity={0.35} blur={8} />
          <rect x={-220} y={-64} width={440} height={128} rx={10} fill={C.enamel} stroke={INK} strokeWidth={5} />
          <rect x={-212} y={-58} width={424} height={12} fill="#B3A597" />
          <rect x={-180} y={-44} width={360} height={48} fill={C.umber} stroke={INK} strokeWidth={4} />
          <rect x={-180} y={-44} width={360} height={12} fill="#000" opacity={0.3} />
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.bond}>no tool named</text>
        </g>
        {/* the drawer's front face, seen over the lip on the 9:16 floor */}
        <g data-band="ok">
          <rect data-band="ok" x={-80} y={yF(1) + 26} width={W + 160} height={800} fill={C.enamel} />
          <rect data-band="ok" x={-80} y={yF(1) + 26} width={W + 160} height={24} fill="#000" opacity={0.22} />
          <g transform={`translate(540 ${yF(1) + 330})`}>
            <rect x={-230} y={-50} width={460} height={100} rx={10} fill={C.brass} stroke={INK} strokeWidth={5} />
            <rect x={-206} y={-32} width={412} height={64} fill={C.bond} stroke={INK} strokeWidth={3} />
            <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>PERMITTING REFORM</text>
            <rect x={-170} y={100} width={340} height={36} rx={18} fill={C.steel} stroke={INK} strokeWidth={5} />
          </g>
        </g>
      </g>
      <Plate lines={['Dept. of Law spokesperson Sam Curtis, via ADN']} y={1260} size={26} p={ease(f, q0 - 10, 10) * (1 - ease(f, t14 - 10, 8))} />
    </SVG>
  );
};
void Q13;

// ================================================================== S7 the line on its own (b15 to b18)
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const end = p.end ?? p.dur;
  const card = clamp01((f - b(15)) / 20);
  const flag = ease(f, b(15) + 14, 10);
  const br = clamp01((f - b(16)) / 20);
  const hop = clamp01((f - b(17)) / 14);
  const loop = easeIO(f, b(18), Math.max(10, end - b(18) - 4));
  return (
    <SVG>
      <Push k={1 + 1.2 * loop} cx={540} cy={530}>
        <rect x={0} y={0} width={W} height={H} fill={C.desk} />
        <rect x={0} y={0} width={W} height={440} fill={C.rose} />
        <Odo cx={540} y={440} w={360} value={167} id="s7od" />
        <rect x={80} y={660} width={920} height={660} fill={C.bond} stroke={INK} strokeWidth={6} />
        <rect x={140} y={822} width={800} height={50} fill={C.violet} opacity={0.35} />
        <text x={150} y={856} fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.violetD}>{LINE4}</text>
        <g transform="translate(700 660)">
          <rect x={0} y={-140} width={300} height={140} fill={C.bond} stroke={INK} strokeWidth={4} />
          <rect x={260} y={-170} width={28} height={70 * flag} fill={INK} />
        </g>
        <NameCard x={850} y={650} p={card} lines={['Gov. Jonathan', 'Kreiss-Tomkins']} />
        {br > 0 && <path d={`M120 800 L100 800 L100 ${800 + 110 * br} L120 ${800 + 110 * br}`} fill="none" stroke={C.violet} strokeWidth={7} />}
        <Dotty x={300} y={1290 - 120 * Math.sin(Math.PI * hop) * (hop < 1 ? 1 : 0)} f={f} scale={0.55} mood="proud" band={C.band} labels={ROWS} fill={0} look={0.6} id="s7dt" />
      </Push>
      <Plate lines={['Gov. Jonathan Kreiss-Tomkins · plans to amend']} y={1270} size={28} p={ease(f, b(15) + 10, 12) * (1 - ease(f, b(18), 8))} />
    </SVG>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7];

type Beat = {id: number; at: number; label: string};
const Shot: React.FC<{n: number; from: number; dur: number; beats: Beat[]; kicks: number[]; end?: number}> = ({n, from, dur, beats, kicks, end}) => {
  const f = useCurrentFrame();
  const b = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) - from : 0;
  };
  const bt = (id: number) => {
    const x = beats.find((y) => y.id === (IDS[id] ?? id));
    return x ? Math.round(x.at * 30) : 0;
  };
  const voice = useVoice();
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f), end: end ?? dur};
  return Comp ? <Comp p={p} /> : null;
};

const captions = z.array(z.object({t: z.number(), d: z.number(), text: z.string()}));

export const ep1231Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1231Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1231: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 6.57, 11.4, 19.9, 25.34, 27.4, 38.04, 45.28].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.rose}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.cream} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames}
              backdropDim={0.5} bloom={false} markFill={C.violet} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H;
