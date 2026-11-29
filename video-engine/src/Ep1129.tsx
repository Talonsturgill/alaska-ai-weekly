import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, ContactShadow} from './lib/lighting';
import {VoiceProvider} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure} from './lib/figureidle';
import {BushPlane} from './lib/vehicles';
import {SatelliteEye} from './lib/kit';
import {UN, Yoo, AspenLeaf, AspenTree, Spruce, ForestTile, SilverBlob, HatchBlob, PendingRing, blob} from './lib/unet';
import {IDS} from './Ep1129Ids';

// Past the Flight Line, 2026-11-29. art_direction.json: an Interior August late morning under a hard high sun from upper left,
// spruce teal, aspen jade, washed cerulean sky; YOO is cream enamel with a marigold pupil; MAGENTA is the Cub and its flight line
// alone; THE SILVER RULE: solid pearl silver = observed damage and the hand-drawn reference blotches, silver HATCHING = model output
// inside the graded test region only, hollow dashed grey RINGS = every ungraded model detection. Never a check mark.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const INK = UN.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lin = (f: number, a: number, d = 24) => clamp01((f - a) / Math.max(1, d));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const win = (f: number, a: number, b = 1e9) => clamp01((f - a) / 6) * clamp01((b - f) / 6);
const spring = (k: number) => 1 - Math.exp(-6 * k) * Math.cos(9 * k);

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'magenta' | 'yoo';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: UN.plate, fg: UN.spruceD, edge: INK},
  dark: {fill: UN.spruceD, fg: UN.plate, edge: UN.plate},
  magenta: {fill: UN.magenta, fg: '#FFFFFF', edge: INK},
  yoo: {fill: UN.enamel, fg: UN.spruceD, edge: INK},
};

/** THE NAMEPLATE: a mono plate sized to its string by arithmetic, clear of the crop lines and the caption band. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; tone?: Tone; p?: number; rot?: number}> =
({text, displayLines, x = 540, y, size = 28, tone = 'plate', p = 1, rot = 0}) => {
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

const CHIP = 'ILLUSTRATION';
type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = UN.sky, children}) => {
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
          <rect x={50} y={436} width={monoW(CHIP, 20) + 30} height={38} rx={5} fill={UN.spruceD} stroke={UN.plate} strokeWidth={2.4} opacity={0.9} />
          <text x={65} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={UN.plate}>{CHIP}</text>
        </g>
      </svg>
      <GradeLayer f={p.f} bloom={0.05} vignette={0.2} grain={0.05} warmth={0.03} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
const Sky: React.FC<{f: number; top?: string; bot?: string; seed?: number; clouds?: boolean}> = ({f, top = UN.skyHi, bot = UN.sky, seed = 1, clouds = true}) => (
  <g>
    <defs><linearGradient id={`sky${seed}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient></defs>
    <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill={`url(#sky${seed})`} />
    {/* the high sun upper left */}
    <circle cx={150} cy={200} r={70} fill="#FFF8E6" opacity={0.9} />
    <circle cx={150} cy={200} r={130} fill="#FFF8E6" opacity={0.18} />
    {clouds && [0, 1, 2, 3].map((i) => {
      const x = ((h01(seed, i) * 1300 + f * (0.25 + 0.1 * i)) % 1400) - 160;
      const y = 260 + 120 * h01(seed + 3, i) + i * 40;
      return (
        <g key={i} transform={`translate(${x} ${y})`} opacity={0.92}>
          <ellipse cx={0} cy={10} rx={130} ry={26} fill="#C9D3DB" />
          <ellipse cx={-50} cy={-6} rx={60} ry={34} fill="#FFFFFF" />
          <ellipse cx={20} cy={-16} rx={70} ry={42} fill="#FFFFFF" />
          <ellipse cx={80} cy={0} rx={50} ry={28} fill="#F4F7F8" />
        </g>
      );
    })}
  </g>
);

/** the Alaska Range far off: white-capped peaks receding into haze. */
const Range: React.FC<{y: number; seed?: number; op?: number}> = ({y, seed = 2, op = 1}) => {
  let d = `M -80 ${y + 80}`;
  for (let i = 0; i <= 12; i++) d += ` L ${-80 + i * 105} ${y - (i % 2 ? 40 + 60 * h01(seed, i) : 120 + 90 * h01(seed + 1, i))}`;
  d += ` L 1180 ${y + 80} Z`;
  return (
    <g opacity={op}>
      <path d={d} fill="#9FB3C2" stroke={INK} strokeWidth={3} />
      {Array.from({length: 6}).map((_, i) => {
        const x = -80 + (2 * i + 1) * 105 - 105;
        const yy = y - (120 + 90 * h01(seed + 1, 2 * i));
        return <path key={i} d={`M ${x - 30} ${yy + 34} L ${x} ${yy} L ${x + 30} ${yy + 34} Z`} fill="#F4F7F8" stroke={INK} strokeWidth={2} />;
      })}
    </g>
  );
};

/** rows of forest at eye level: spruce spikes and aspen crowns, back to front. */
const ForestRows: React.FC<{f: number; y: number; seed?: number; rows?: number; silver?: number; scale?: number}> = ({f, y, seed = 3, rows = 3, silver = 0.2, scale = 1}) => (
  <g>
    {Array.from({length: rows}).map((_, r) => {
      const yy = y + r * 70 * scale;
      const hh = (110 + r * 50) * scale;
      const n = 11 - r * 2;
      return (
        <g key={r}>
          <rect x={-80} y={yy - 6} width={1240} height={60 * scale + 40} fill={r === 0 ? UN.spruceL : UN.spruce} opacity={0.95} />
          {Array.from({length: n}).map((_, i) => {
            const x = -40 + (i + h01(seed + r, i) * 0.6) * (1160 / n);
            return h01(seed + r * 7, i) < 0.55
              ? <Spruce key={i} f={f} x={x} y={yy + 30 * scale} h={hh * (0.8 + 0.4 * h01(seed, i + r))} seed={seed + i + r} tint={r === 0 ? '#2B5E55' : UN.spruce} />
              : <AspenTree key={i} f={f} x={x} y={yy + 30 * scale} h={hh * (0.9 + 0.3 * h01(seed + 2, i))} silver={silver} seed={seed + i * 3 + r} />;
          })}
        </g>
      );
    })}
  </g>
);

/** foreground ridge: rocks, moss and a few spruce roots across the band under the caption card. */
const Ridge: React.FC<{f: number; y?: number; seed?: number}> = ({f, y = 1320, seed = 5}) => (
  <g>
    <path data-band="ok" d={`M -80 ${y} Q 300 ${y - 30} 560 ${y - 10} T 1160 ${y - 20} L 1160 2000 L -80 2000 Z`} fill="#4E5B3E" stroke={INK} strokeWidth={5} />
    <path data-band="ok" d={`M -80 ${y + 60} Q 400 ${y + 30} 1160 ${y + 70} L 1160 2000 L -80 2000 Z`} fill="#3E4A32" />
    {Array.from({length: 9}).map((_, i) => {
      const x = 40 + i * 125 + 30 * h01(seed, i);
      const yy = y + 120 + 260 * h01(seed + 1, i);
      const r = 30 + 40 * h01(seed + 2, i);
      return (
        <g key={i} data-band="ok">
          <ContactShadow cx={x + 8} cy={yy + r * 0.5} rx={r * 1.2} ry={r * 0.25} opacity={0.4} blur={4} />
          <path d={blob(x, yy, r * 1.2, r * 0.7, seed + i, 9, 0.2)} fill="#8A8F86" stroke={INK} strokeWidth={4} />
          <path d={blob(x - r * 0.25, yy - r * 0.2, r * 0.6, r * 0.3, seed + i + 4, 8, 0.2)} fill="#B4B8AE" />
          <path d={blob(x + r * 0.3, yy - r * 0.45, r * 0.5, r * 0.18, seed + i + 9, 8, 0.3)} fill="#6E8A45" opacity={0.9} />
        </g>
      );
    })}
    {Array.from({length: 22}).map((_, i) => {
      const x = 20 + i * 50;
      const yy = y + 20 + 40 * h01(seed + 5, i);
      const sw = 4 * Math.sin(f / 19 + i);
      return <path key={`g${i}`} data-band="ok" d={`M ${x} ${yy} q ${sw} -26 ${6 + sw} -42 M ${x + 6} ${yy} q ${sw} -20 ${-6 + sw} -34`} stroke="#8DA35A" strokeWidth={4} fill="none" strokeLinecap="round" />;
    })}
  </g>
);

/** THE CUB, flying, with its magenta dashed flight line trailing behind it. dir = heading in degrees (0 = right). */
const Cub: React.FC<{f: number; x: number; y: number; s?: number; facing?: 1 | -1; fuel?: number; gauge?: boolean}> = ({f, x, y, s = 0.6, facing = 1, fuel = 0.8, gauge = false}) => (
  <g>
    <BushPlane x={x} y={y} scale={s} f={f} facing={facing} mode="fly" body={UN.magenta} tail="" />
    {gauge && (() => {
      const gx = x + 30 * s * facing, gy = y - 92 * s;
      const a = -150 + 120 * clamp01(fuel);
      return (
        <g transform={`translate(${gx} ${gy})`}>
          <circle r={30 * s + 8} fill={UN.plate} stroke={INK} strokeWidth={4} />
          <path d={`M ${-22 * s} ${4 * s} A ${24 * s} ${24 * s} 0 0 1 ${22 * s} ${4 * s}`} stroke={UN.brick} strokeWidth={4} fill="none" strokeDasharray="4 4" />
          <line x1={0} y1={0} x2={Math.cos((a * Math.PI) / 180) * 26 * s} y2={Math.sin((a * Math.PI) / 180) * 26 * s} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <circle r={5} fill={INK} />
          {/* the gauge's eye: brows over the dial */}
          <path d={`M ${-18 * s} ${-26 * s} q ${10 * s} ${-8 * s - (1 - fuel) * 6} ${20 * s} ${(1 - fuel) * 4}`} stroke={INK} strokeWidth={4} fill="none" />
          <text x={0} y={22 * s + 4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={UN.spruceD}>FUEL</text>
        </g>
      );
    })()}
  </g>
);

const DashLine: React.FC<{d: string; f: number; p?: number; w?: number; color?: string; dash?: string}> = ({d, f, p = 1, w = 7, color = UN.magenta, dash = '22 14'}) => (
  <g opacity={clamp01(p * 2)}>
    <path d={d} stroke={INK} strokeWidth={w + 4} fill="none" strokeDasharray={dash} strokeDashoffset={-f * 1.2} strokeLinecap="round" opacity={0.5} />
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeDasharray={dash} strokeDashoffset={-f * 1.2} strokeLinecap="round" />
  </g>
);

/** THE BASIN from above: green Interior with the Tanana bending through, canopy texture, silver only where `silverBand` says. */
const BASIN_LINE_X = 540;
const Basin: React.FC<{f: number; fog?: number; band?: number; rings?: number; seed?: number; cabin?: number; tag?: number; lineBend?: number; noLine?: boolean; ringPts2?: {x: number; y: number; r: number}[]}> =
({f, fog = 0, band = 1, rings = 0, seed = 7, cabin = 0, tag = 0, lineBend = 0, noLine = false, ringPts2}) => {
  const cells = [];
  for (let i = 0; i < 26; i++) for (let j = 0; j < 40; j++) {
    const x = -60 + i * 46 + (j % 2) * 23 + 14 * (h01(seed + 3, i * 40 + j) - 0.5), y = 380 + j * 42 + 12 * (h01(seed + 5, i * 40 + j) - 0.5);
    const v = h01(seed + i, j);
    cells.push(<circle key={`${i}-${j}`} cx={x} cy={y} r={14 + 16 * v} fill={v < 0.45 ? UN.spruce : v < 0.8 ? UN.leafD : UN.leaf} stroke={INK} strokeWidth={1.2} opacity={0.95} />);
  }
  const river = 'M -80 760 C 200 700 260 980 520 1040 S 900 1180 1160 1110';
  const bandStands = Array.from({length: 9}).map((_, i) => ({x: BASIN_LINE_X - 30 + 60 * h01(seed + 9, i), y: 520 + i * 120}));
  const ringPts = Array.from({length: 26}).map((_, i) => ({x: 60 + 960 * h01(seed + 20, i), y: 470 + 1000 * h01(seed + 21, i)})).filter((q) => Math.abs(q.x - BASIN_LINE_X) > 90);
  const lineD = lineBend > 0
    ? `M ${BASIN_LINE_X} 1900 L ${BASIN_LINE_X} ${lerp(380, 1100, lineBend)} Q ${BASIN_LINE_X} ${lerp(380, 900, lineBend)} ${lerp(BASIN_LINE_X, 860, lineBend)} ${lerp(380, 640, lineBend)}`
    : `M ${BASIN_LINE_X} 1900 L ${BASIN_LINE_X} 380`;
  return (
    <g>
      <rect data-band="ok" x={-80} y={360} width={1240} height={1640} fill={UN.leafD} />
      {cells}
      <path d={river} stroke={INK} strokeWidth={60} fill="none" />
      <path d={river} stroke={UN.river} strokeWidth={50} fill="none" />
      <path d={river} stroke="#A9C6D0" strokeWidth={8} fill="none" strokeDasharray="30 50" strokeDashoffset={-f * 0.8} opacity={0.7} />
      {/* observed silver only under the line */}
      {/* fog of the unknown on both sides */}
      {fog > 0.01 && [0, 1].map((sd) => (
        <g key={sd} opacity={fog * 0.82}>
          {Array.from({length: 7}).map((_, i) => {
            const cx = sd ? BASIN_LINE_X + 120 + 340 * h01(seed + 40, i) : BASIN_LINE_X - 120 - 340 * h01(seed + 41, i);
            const cy = 460 + i * 160 + 20 * Math.sin(f / 40 + i);
            return <g key={i}><ellipse cx={cx + 8 * Math.sin(f / 50 + i)} cy={cy} rx={240} ry={100} fill="#D6DCE0" opacity={0.45} /><ellipse cx={cx + 8 * Math.sin(f / 50 + i) - 40} cy={cy - 10} rx={150} ry={60} fill="#EEF1F3" opacity={0.5} /></g>;
          })}
        </g>
      ))}
      {/* the far trapper cabin on its ridge, upper right */}
      {cabin > 0.01 && (
        <g transform="translate(860 640)" opacity={clamp01(cabin * 1.5)}>
          <path d="M -120 40 Q 0 -30 120 40 Z" fill="#6E7B52" stroke={INK} strokeWidth={3} />
          <rect x={-34} y={-10} width={68} height={42} fill="#7A5A3E" stroke={INK} strokeWidth={3} />
          <path d="M -44 -8 L 0 -40 L 44 -8 Z" fill="#5A4A3A" stroke={INK} strokeWidth={3} />
          <rect x={-22} y={0} width={20} height={16} fill={tag > 0.5 ? UN.plate : '#CFC8B6'} stroke={INK} strokeWidth={2} />
        </g>
      )}
      {rings > 0.01 && (ringPts2 ?? ringPts.map((q) => ({...q, r: 22}))).map((q, i) => <PendingRing key={i} x={q.x} y={q.y} r={q.r} f={f} p={rings * lin(f, i * 2, 8)} />)}
      {!noLine && <DashLine d={lineD} f={f} w={8} />}
      {!noLine && band > 0.01 && bandStands.map((q, i) => <SilverBlob key={`b${i}`} cx={q.x} cy={q.y} rx={26} ry={18} seed={seed + i} f={f} p={band * lin(f, i * 3, 10)} />)}
    </g>
  );
};

// ------------------------------------------------------------------ S1 SILVER LEAF
const LeafWorld: React.FC<{f: number; focus: number; seed?: number; bentLine?: boolean; cubT?: number}> = ({f, focus, seed = 1, bentLine = false, cubT = 0}) => {
  const cx = lerp(-120, 1220, clamp01(cubT));
  return (
    <g>
      <Sky f={f} seed={seed} />
      {/* the Cub's line across the sky */}
      <DashLine d={bentLine ? `M -60 560 L 520 560 Q 760 560 900 700` : `M -60 560 L ${cx} 560`} f={f} w={6} />
      {!bentLine && <Cub f={f} x={cx} y={560} s={0.3} />}
      {bentLine && <Cub f={f} x={900 + 0 * f} y={700} s={0.24} />}
      {/* the aspen stand behind, out of focus until focus rises */}
      <g opacity={0.55 + 0.45 * focus}>
        {Array.from({length: 7}).map((_, i) => <AspenTree key={i} f={f} x={60 + i * 160 + 30 * h01(seed, i)} y={1330} h={520 + 120 * h01(seed + 1, i)} silver={0.35} seed={seed + i * 5} />)}
      </g>
      <Ridge f={f} y={1320} seed={seed + 3} />
    </g>
  );
};

/** two increment cores from a live trunk: wide rings then a band of thin rings. */
const Cores: React.FC<{p: number; x: number; y: number}> = ({p, x, y}) => {
  const k = clamp01(p);
  if (k <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1].map((r) => (
        <g key={r} transform={`translate(${-280 * k} ${r * 46})`}>
          <rect x={0} y={-14} width={280} height={28} rx={14} fill="#E6CFA0" stroke={INK} strokeWidth={4} />
          {Array.from({length: 14}).map((_, i) => {
            const xx = 16 + (i < 7 ? i * 26 : 182 + (i - 7) * 9);
            return <line key={i} x1={xx} y1={-12} x2={xx} y2={12} stroke="#A07A44" strokeWidth={i < 7 ? 3 : 2} />;
          })}
        </g>
      ))}
    </g>
  );
};

const S1: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const turn = Math.sin(lin(f, 4, 26) * Math.PI) * 0.95 + (f > p.b(2) ? 0.35 * Math.sin((f - p.b(2)) / 12) * clamp01((p.b(2) + 40 - f) / 40) : 0);
  const mine = easeIO(f, p.b(3), 120);
  const focus = easeIO(f, p.b(5), 30);
  const leafS = lerp(2.5, 1.5, focus);
  const leafX = lerp(540, 300, focus), leafY = lerp(820, 760, focus);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.08, 1.0, easeIO(ff, p.b(5), 30)) + 0.02 * lin(ff, 0, p.dur), fx: 540, fy: 900})}>
      <SVG>
        <LeafWorld f={f} focus={focus} cubT={lin(f, 0, 150)} />
        <HeldTravel f={f} x={leafX - 100 * leafS} y={leafY - 110 * leafS} w={200 * leafS} h={320 * leafS} mode="sweep">
          <AspenLeaf f={f} x={leafX} y={leafY} s={leafS} mine={mine} turn={turn} seed={4} rot={-8} />
        </HeldTravel>
        {/* the increment cores from a live trunk */}
        <g opacity={focus}>
          <g data-band="ok"><rect x={960} y={300} width={160} height={1060} fill={UN.bark} stroke={INK} strokeWidth={5} />{[420, 640, 900, 1180].map((ly) => <path key={ly} d={`M 975 ${ly} q 30 -14 60 0`} stroke={INK} strokeWidth={4} fill="none" />)}</g>
          <Cores p={easeIO(f, p.b(5) + 18, 30)} x={960} y={1060} />
        </g>
        <Plate text="INTERIOR ALASKA" y={1240} p={ease(f, 2, 14) * win(f, 0, p.b(2))} tone="dark" />
        <Plate text="ASPENS TURN SILVER · LATE SUMMER" y={1170} p={ease(f, p.b(2), 12) * win(f, p.b(2), p.b(3))} />
        <Plate text="ASPEN LEAFMINER · LARVAE TUNNEL INSIDE THE LEAF" y={1100} size={24} p={ease(f, p.b(3), 12) * win(f, p.b(3), p.b(5))} />
        <Plate text="MOSTLY SURVIVE · GROW SLOWER · PER ALASKA SCIENCE FORUM" displayLines={['MOSTLY SURVIVE · GROW SLOWER', 'PER ALASKA SCIENCE FORUM']} x={660} y={560} size={24}
          p={ease(f, p.b(5) + 10, 12)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2 WHERE THE PLANES FLY (signature rise)
const S2: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const rise = easeIO(f, p.b(7) - 20, 70);
  const z = lerp(3.0, 1.0, rise);
  const fog = easeIO(f, p.b(8), 40);
  const space = easeIO(f, p.b(10) - 10, 40);
  const cubY = lerp(1500, 700, lin(f, 0, p.b(7) + 10));
  return (
    <Frame p={p} bg={UN.skyHi} cam={() => ({z, fx: BASIN_LINE_X, fy: lerp(1150, 960, rise)})} overlay={<>
        {rise < 0.6 && <Cub f={f} x={540 + 30 * Math.sin(f / 30)} y={cubY} s={lerp(1.1, 0.2, rise)} facing={1} />}
        {f > p.b(8) && f < p.b(10) && <circle cx={612} cy={1060} r={22} fill="none" stroke={UN.brick} strokeWidth={3} opacity={win(f, p.b(8), p.b(8) + 30)} />}
        {space > 0.02 && (
          <g opacity={space}>
            <IdleFigure f={f} x={300} footY={520} h={160} seed={21} cues={[p.b(10), p.b(11)]}>
              <SatelliteEye lensColor="#FFC94A" frame={f} x={300} y={440} scale={0.5} emotion="searching" scanCone={0.6 * space} />
            </IdleFigure>
            <IdleFigure f={f} x={780} footY={520} h={160} seed={22} cues={[p.b(10), p.b(11)]}>
              <SatelliteEye lensColor="#37e0d8" coneColor="#37e0d8" frame={f} x={780} y={440} scale={0.5} facing={-1} emotion="searching" scanCone={0.6 * space} />
            </IdleFigure>
            {/* the neural-network lattice blinking between the beams */}
            {Array.from({length: 7}).map((_, i) => {
              const x1 = 360 + i * 60, y1 = 560 + 30 * Math.sin(i), x2 = 390 + i * 60, y2 = 640 + 30 * Math.cos(i);
              return <g key={i} opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 6 + i))}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#BFE3F2" strokeWidth={2} /><circle cx={x1} cy={y1} r={6} fill="#BFE3F2" stroke={INK} strokeWidth={1.5} /></g>;
            })}
          </g>
        )}
        <Plate text="ANNUAL AERIAL DETECTION SURVEYS" y={1240} p={ease(f, 4, 12) * win(f, 0, p.b(8))} tone="magenta" />
        <Plate text="COSTLY · HOLES IN SPACE AND TIME · PER THE PAPER" y={1170} size={24} p={ease(f, p.b(8), 12) * win(f, p.b(8), p.b(10))} />
        <Plate text="FAR PAST THE LINE" x={820} y={760} size={22} p={ease(f, p.b(9), 10) * win(f, p.b(9), p.b(10))} />
        <Plate text="SATELLITE · NEURAL NETWORK" y={690} p={ease(f, p.b(10) + 6, 12) * win(f, p.b(10), p.b(11))} tone="dark" />
        <Plate text="WHERE THE PLANES DON'T FLY?" y={1100} p={ease(f, p.b(11), 10)} tone="dark" />
      </>}>
      <SVG>
        <HeldTravel f={f} x={0} y={380} w={1080} h={1500} mode="shadow"><Basin f={f} fog={fog} band={1} cabin={easeIO(f, p.b(9) - 6, 14)} /></HeldTravel>
        {/* the horizon curve and space above it, arriving as the view rises */}
        <g opacity={space}>
          <rect x={-80} y={-80} width={1240} height={520} fill="#0E1E22" />
          {Array.from({length: 30}).map((_, i) => <circle key={i} cx={h01(3, i) * 1080} cy={h01(4, i) * 380} r={1.5 + h01(5, i) * 1.5} fill="#FFFFFF" opacity={0.6} />)}
          <path d="M -80 470 Q 540 340 1160 470 L 1160 360 L -80 360 Z" fill="#0E1E22" />
          <path d="M -80 470 Q 540 340 1160 470" stroke="#BFE3F2" strokeWidth={8} fill="none" opacity={0.7} />
        </g>
      </SVG>
    </Frame>
  );
};

const RidgeWorld: React.FC<{f: number; seed?: number; cub?: boolean; cubT?: number}> = ({f, seed = 11, cub = true, cubT = 0}) => (
  <g>
    <Sky f={f} seed={seed} />
    <Range y={760} seed={seed} />
    {/* the Tanana far below in its valley */}
    <path d="M -80 900 Q 300 860 560 900 T 1160 880 L 1160 940 L -80 940 Z" fill={UN.river} stroke={INK} strokeWidth={3} />
    <path d="M -80 914 Q 300 878 560 914 T 1160 896" stroke="#A9C6D0" strokeWidth={4} fill="none" strokeDasharray="30 40" strokeDashoffset={-f} />
    <ForestRows f={f} y={930} seed={seed} rows={3} silver={0.25} />
    {cub && (
      <g>
        <DashLine d={`M -60 600 L ${lerp(-60, 1180, cubT)} 600`} f={f} w={5} />
        <Cub f={f} x={lerp(-60, 1180, cubT)} y={600} s={0.22} />
      </g>
    )}
    <Ridge f={f} y={1300} seed={seed + 2} />
  </g>
);

const S3: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const wake = ease(f, p.b(12), 20);
  const sink = lerp(260, 0, spring(lin(f, p.b(12), 22)));
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.25, 1.02, easeIO(ff, 0, 40)) + 0.03 * lin(ff, 40, p.dur), fx: 540, fy: lerp(700, 960, easeIO(ff, 0, 40))})}>
      <SVG>
        <RidgeWorld f={f} cubT={lin(f, 0, p.dur)} />
        <g transform={`translate(0 ${sink})`}>
          <HeldTravel f={f} x={340} y={620} w={400} h={680} mode="sweep"><Yoo f={f} x={540} y={1290} s={0.95} emotion={wake > 0.5 ? 'wonder' : 'calm'} cues={[p.b(12), p.b(13), p.b(14)]} label={f > p.b(14)} /></HeldTravel>
        </g>
        {/* spruce in front, half hiding Yoo before it heaves up */}
        {[200, 330, 760, 900].map((x, i) => <Spruce key={i} f={f} x={x} y={1330} h={300 + 40 * i % 80} seed={30 + i} />)}
        {/* the journal cover in the upper left porthole */}
        {f > p.b(13) && (
          <g transform={`translate(${540 - 170 * 0.95} ${1290 - 520 * 0.95})`} opacity={ease(f, p.b(13), 8)}>
            <rect x={-26} y={-30} width={52} height={60} fill={UN.plate} stroke={INK} strokeWidth={3} />
            <rect x={-20} y={-22} width={40} height={8} fill={UN.spruce} />
            <rect x={-20} y={-6} width={30} height={4} fill={UN.spruceD} />
          </g>
        )}
        <Plate text="UAF-LED TEAM · WITH THE U.S. FOREST SERVICE" y={530} size={24} p={ease(f, p.b(12) + 8, 12) * win(f, p.b(12), p.b(13))} />
        <Plate text="REMOTE SENSING · NOVEMBER 23RD" y={600} p={ease(f, p.b(13), 12) * win(f, p.b(13), p.b(14))} />
        <Plate text="DEEP LEARNING · U-NET" y={670} p={ease(f, p.b(14), 10)} tone="yoo" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4 THE SQUEEZE
const S4: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const pic = interpolate(f, [p.b(15), p.b(16) + 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const out = ease(f, p.b(16) + 30, 20);
  return (
    <Frame p={p} z0={1.0} z1={1.06}>
      <SVG>
        <RidgeWorld f={f} cub={false} seed={13} />
        <Yoo f={f} x={540} y={1300} s={1.55} emotion={pic > 0.38 && pic < 0.62 ? 'strain' : 'curious'} pic={f >= p.b(15) && pic < 1 ? pic : -1} look={pic < 0.5 ? -0.6 : 0.6} lookY={pic < 0.5 ? -0.5 + pic : 0} cues={[p.b(15), p.b(16)]} label={false} />
        {/* the map out of the right mouth: grey rings, not yet graded */}
        {out > 0.01 && (
          <g transform={`translate(${lerp(803, 860, out)} ${lerp(330, 300, out)}) rotate(${-8 * out}) scale(${0.4 + 0.6 * out})`}>
            <rect x={-110} y={-90} width={220} height={180} fill={UN.spruceD} stroke={INK} strokeWidth={5} />
            {[0, 1, 2, 3, 4].map((i) => <PendingRing key={i} x={-70 + (i % 3) * 70} y={-40 + Math.floor(i / 3) * 70} r={18} f={f} p={ease(f, p.b(16) + 36 + i * 3, 8)} />)}
          </g>
        )}
        <Plate text="IN · A PICTURE" x={330} y={540} p={ease(f, p.b(15), 10) * win(f, p.b(15), p.b(16))} />
        <Plate text="IN · A PICTURE · OUT · A MAP" y={610} p={ease(f, p.b(16), 10)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5 TWO EYES
const Canopy: React.FC<{f: number; x: number; y: number; w: number; h: number; seed?: number}> = ({f, x, y, w, h, seed = 9}) => {
  const els = [];
  for (let i = 0; i < Math.ceil(w / 40); i++) for (let j = 0; j < Math.ceil(h / 40); j++) {
    const v = h01(seed + i, j);
    els.push(<circle key={`${i}-${j}`} cx={x + i * 40 + (j % 2) * 20} cy={y + j * 36} r={18 + 5 * v} fill={v < 0.4 ? UN.spruce : v < 0.8 ? UN.leafD : UN.leaf} stroke={INK} strokeWidth={1.2} />);
  }
  return <g>{els}{[0, 1, 2].map((i) => <SilverBlob key={i} cx={x + w * (0.25 + 0.25 * i)} cy={y + h * (0.3 + 0.2 * (i % 2))} rx={34} ry={22} seed={seed + i} f={f} />)}</g>;
};

const S5: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const small = 36;
  const nGrid = Math.floor(lin(f, p.b(17), 70) * 54);
  const bigIn = spring(lin(f, p.b(18), 20));
  const big = small * 3.33;
  return (
    <Frame p={p} bg="#0E1E22" z0={1.0} z1={1.05}>
      <SVG>
        <rect data-band="ok" x={-80} y={-80} width={1240} height={2080} fill="#0E1E22" />
        {Array.from({length: 40}).map((_, i) => <circle key={i} cx={h01(7, i) * 1080} cy={h01(8, i) * 760} r={1.5 + h01(9, i) * 1.4} fill="#FFFFFF" opacity={0.55 + 0.3 * Math.sin(f / 9 + i)} />)}
        <path d="M -80 860 Q 540 760 1160 860 L 1160 2000 L -80 2000 Z" fill={UN.leafD} stroke="#BFE3F2" strokeWidth={6} />
        <HeldTravel f={f} x={0} y={880} w={1080} h={1000} mode="shadow"><Canopy f={f} x={-20} y={880} w={1140} h={1100} /></HeldTravel>
        {/* Sharp Eye's crisp grid, left */}
        {Array.from({length: nGrid}).map((_, i) => {
          const gx = 120 + (i % 9) * small, gy = 960 + Math.floor(i / 9) * small;
          return <rect key={i} x={gx} y={gy} width={small} height={small} fill="none" stroke={UN.plate} strokeWidth={2.5} opacity={0.9} />;
        })}
        {/* Free Eye's fat square, right, about 3.3 small squares wide */}
        {bigIn > 0.01 && (
          <g transform={`translate(${720 + big / 2} ${1000 + big / 2}) scale(${bigIn}) translate(${-big / 2} ${-big / 2})`}>
            {Array.from({length: 16}).map((_, i) => <rect key={i} x={-small * 0.33 + (i % 4) * small} y={-small * 0.33 + Math.floor(i / 4) * small} width={small} height={small} fill="none" stroke={UN.plate} strokeWidth={1.5} opacity={0.35} />)}
            <rect x={0} y={0} width={big} height={big} fill="#FFFFFF" opacity={0.12} stroke={UN.plate} strokeWidth={6} />
          </g>
        )}
        {/* the two eyes, with the ghost U glyph doubling, one per eye */}
        <IdleFigure f={f} x={300} footY={700} h={220} seed={31} cues={[p.b(17)]}>
          <SatelliteEye lensColor="#FFC94A" frame={f} x={300} y={600} scale={0.75} emotion={f > p.b(17) ? 'found' : 'searching'} eyeLock={ease(f, p.b(17), 20)} scanCone={0.7} />
        </IdleFigure>
        <IdleFigure f={f} x={780} footY={700} h={220} seed={32} cues={[p.b(18), p.b(42)]}>
          <SatelliteEye lensColor="#37e0d8" coneColor="#37e0d8" frame={f} x={780} y={600} scale={0.75} facing={-1} emotion={f > p.b(18) ? 'found' : 'searching'} eyeLock={ease(f, p.b(18), 20)} scanCone={0.9} />
        </IdleFigure>
        {/* price tag and FREE card */}
        <g transform={`translate(360 650) rotate(${12 * Math.sin(f / 9)})`}><line x1={0} y1={0} x2={0} y2={40} stroke={INK} strokeWidth={3} /><rect x={-26} y={40} width={52} height={30} rx={4} fill="#F2D06A" stroke={INK} strokeWidth={3} /><circle cx={-16} cy={48} r={3} fill={INK} /></g>
        <g transform={`translate(720 650) rotate(${8 * Math.sin(f / 11 + 1)})`}><line x1={0} y1={0} x2={0} y2={36} stroke={INK} strokeWidth={3} /><rect x={-42} y={36} width={84} height={34} rx={4} fill={UN.plate} stroke={INK} strokeWidth={3} /><text x={0} y={60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={UN.spruceD}>FREE</text></g>
        {[300, 780].map((x, i) => {
          const g = ease(f, p.b(17) + 6 * i, 14);
          return <text key={i} x={x} y={520} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={36} fill={UN.enamel} opacity={g * 0.85} stroke={INK} strokeWidth={1.5}>U</text>;
        })}
        <Plate text="PLANETSCOPE · 3 M · COMMERCIAL" x={330} y={790} size={20} p={ease(f, p.b(17) + 46, 12)} />
        <Plate text="SENTINEL-2 · 10 M · FREE" x={770} y={860} size={20} p={ease(f, p.b(18) + 6, 12)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ THE REFERENCE SHEET (S6, S7, S11)
const BLOTCH = Array.from({length: 25}).map((_, i) => ({x: 40 + (i % 5) * 64 + 14 * h01(3, i), y: 80 + Math.floor(i / 5) * 58 + 10 * h01(4, i)}));
const FALSE_SHARP = [{x: 60, y: 362}, {x: 300, y: 70}, {x: 340, y: 210}];
const FALSE_FREE = [{x: 60, y: 362}, {x: 300, y: 70}, {x: 340, y: 210}, {x: 20, y: 150}, {x: 170, y: 368}, {x: 250, y: 330}];
/** the sheet: a satellite photo under a tracing of 25 silver blotches. hits K hatched, falses tagged with brick buzzers.
 *  lift 0..1 lifts the lower-right corner; peel 0..1 peels the tracing back to show unblotched silvering stands; maybe turns
 *  buzzers that sit on those stands into grey rings. */
const RefSheet: React.FC<{f: number; x: number; y: number; s?: number; hits?: number; hitN?: number; falses?: {x: number; y: number}[]; fp?: number;
  lift?: number; peel?: number; maybe?: number; title?: string; probably?: number; seed?: number}> =
({f, x, y, s = 1, hits = 0, hitN = 20, falses = [], fp = 0, lift = 0, peel = 0, maybe = 0, title, probably = 0, seed = 1}) => {
  const Wd = 400, Ht = 440;
  const shown = Math.floor(clamp01(hits) * hitN + 0.001);
  const unblotched = [{x: 340, y: 210}, {x: 250, y: 330}, {x: 360, y: 380}];
  const pl = clamp01(peel);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow cx={Wd / 2} cy={Ht + 30} rx={220} ry={16} opacity={0.4} />
      <rect x={-12} y={-30} width={Wd + 24} height={Ht + 44} rx={8} fill="#8A6A44" stroke={INK} strokeWidth={5} />
      <rect x={Wd / 2 - 50} y={-44} width={100} height={30} rx={6} fill={UN.steel} stroke={INK} strokeWidth={4} />
      {/* the satellite photo underneath */}
      <rect x={0} y={0} width={Wd} height={Ht} fill={UN.leafD} stroke={INK} strokeWidth={3} />
      {Array.from({length: 90}).map((_, i) => <circle key={i} cx={10 + (i % 10) * 40 + 10 * h01(seed, i)} cy={14 + Math.floor(i / 10) * 48} r={14} fill={h01(seed + 1, i) < 0.5 ? UN.spruce : UN.leaf} opacity={0.7} />)}
      {unblotched.map((q, i) => <path key={`u${i}`} d={blob(q.x, q.y, 20, 14, seed + 30 + i)} fill="#A9B894" opacity={0.85} stroke={INK} strokeWidth={1.5} />)}
      {/* the tracing overlay */}
      <g transform={`translate(${-Wd * 0.9 * pl} ${-30 * pl}) rotate(${-14 * pl})`} opacity={1 - 0.3 * pl}>
        <path d={`M 0 0 L ${Wd} 0 L ${Wd} ${Ht - 70 * lift} L ${Wd - 70 * lift} ${Ht} L 0 ${Ht} Z`} fill={UN.plate} opacity={0.88} stroke={INK} strokeWidth={3} />
        {lift > 0.01 && <path d={`M ${Wd} ${Ht - 70 * lift} L ${Wd - 70 * lift} ${Ht} L ${Wd - 60 * lift} ${Ht - 60 * lift} Z`} fill="#E3E8EA" stroke={INK} strokeWidth={3} />}
        {lift > 0.01 && <path d={`M ${Wd - 120} ${Ht - 20} q 40 -10 ${80 - 30 * lift} ${-30 + 10 * lift}`} stroke="#6E6E6E" strokeWidth={2.5} fill="none" strokeDasharray="6 4" />}
        {BLOTCH.map((q, i) => <SilverBlob key={i} cx={q.x} cy={q.y} rx={20} ry={14} seed={seed + i} f={f} />)}
      </g>
      {/* model hatching on the blotches (only while the tracing is down) */}
      {BLOTCH.slice(0, shown).map((q, i) => <HatchBlob key={`h${i}`} cx={q.x} cy={q.y} rx={24} ry={17} seed={seed + i + 50} p={1 - pl} />)}
      {/* false alarms on blank tracing, each with a brick buzzer, some turning into grey rings when the tracing peels */}
      {falses.map((q, i) => {
        const k = clamp01(fp * falses.length - i);
        const onStand = unblotched.some((u) => Math.abs(u.x - q.x) < 20 && Math.abs(u.y - q.y) < 20);
        const toRing = onStand ? clamp01(maybe) : 0;
        return (
          <g key={`fa${i}`} opacity={k}>
            {toRing < 0.5 && <HatchBlob cx={q.x} cy={q.y} rx={20} ry={14} seed={seed + 70 + i} />}
            {toRing < 0.5 && <g transform={`translate(${q.x + 18} ${q.y - 18})`}><circle r={10} fill={UN.brick} stroke={INK} strokeWidth={2} /><path d="M -4 -4 L 4 4 M 4 -4 L -4 4" stroke="#FFFFFF" strokeWidth={2.5} /></g>}
            {toRing > 0.01 && <PendingRing x={q.x} y={q.y} r={22} f={f} p={toRing} />}
          </g>
        );
      })}
      {probably > 0.01 && (
        <text x={Wd - 10} y={Ht - 14} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={28} fill="none" stroke="#3A3A3A" strokeWidth={2} strokeDasharray="5 3"
          opacity={probably}>{'PROBABLY'.slice(0, Math.ceil(8 * probably))}</text>
      )}
      {title && <text x={Wd / 2} y={-22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={UN.plate}>{title}</text>}
    </g>
  );
};

/** the driftwood seesaw and the F1 dial. needles 0..1 drive the arrival, dashed turns them dashed. */
const Seesaw: React.FC<{f: number; x: number; y: number; load?: number; n1?: number; n2?: number; v1?: number; v2?: number; dashed?: number; maybe?: number}> =
({f, x, y, load = 0, n1 = 0, n2 = 0, v1 = 0.53, v2 = 0.36, dashed = 0, maybe = 0}) => {
  const tilt = 1.5 * Math.sin(f / 14) * load;
  const ang = (v: number) => Math.PI + v * Math.PI;
  // each needle rests at 0 and springs to its own value; it never visits a value it doesn't hold
  const a1 = v1 * spring(clamp01(n1)), a2 = v2 * spring(clamp01(n2));
  return (
    <g transform={`translate(${x} ${y})`}>
      <ContactShadow cx={0} cy={60} rx={260} ry={16} opacity={0.4} />
      <path d="M -40 58 L 0 0 L 40 58 Z" fill="#6E5A44" stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${tilt})`}>
        <rect x={-280} y={-18} width={560} height={22} rx={10} fill="#8C7656" stroke={INK} strokeWidth={5} />
        {[0, 1, 2, 3].map((i) => <path key={`g${i}`} d={`M ${-260 + i * 140} -10 q 40 -4 90 0`} stroke="#5E4A34" strokeWidth={2} fill="none" />)}
        {/* misses (empty grey sockets) on the left, false-alarm buzzers on the right: schematic, equal piles */}
        {Array.from({length: 4}).map((_, i) => <rect key={i} x={-258 + i * 38} y={-58 - (i % 2) * 18} width={28} height={28} rx={4} fill="#5E6870" stroke={INK} strokeWidth={3} opacity={clamp01(load * 4 - i)} />)}
        {Array.from({length: 4}).map((_, i) => {
          const m = i === 0 ? clamp01(maybe) : 0;
          return (
            <g key={i} transform={`translate(${130 + i * 36} ${-40 - (i % 2) * 18})`} opacity={clamp01(load * 4 - i)}>
              {m < 0.5 ? <><circle r={14} fill={UN.brick} stroke={INK} strokeWidth={3} /><path d="M -5 -5 L 5 5 M 5 -5 L -5 5" stroke="#FFFFFF" strokeWidth={3} /></>
                : <circle r={14} fill="none" stroke={UN.pending} strokeWidth={4} strokeDasharray="5 4" />}
            </g>
          );
        })}
      </g>
      <text x={-200} y={40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={UN.plate}>MISSES</text>
      <text x={190} y={40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={UN.plate}>FALSE ALARMS</text>
      {/* the dial above the pivot */}
      <g transform="translate(0 -110)">
        <path d="M -120 0 A 120 120 0 0 1 120 0 Z" fill={UN.plate} stroke={INK} strokeWidth={5} />
        {[0, 0.25, 0.5, 0.75, 1].map((tk) => <line key={tk} x1={Math.cos(ang(tk)) * 100} y1={Math.sin(ang(tk)) * 100} x2={Math.cos(ang(tk)) * 116} y2={Math.sin(ang(tk)) * 116} stroke={INK} strokeWidth={3} />)}
        <text x={-96} y={-8} fontFamily={MONO} fontWeight={800} fontSize={16} fill={UN.spruceD}>0</text>
        <text x={86} y={-8} fontFamily={MONO} fontWeight={800} fontSize={16} fill={UN.spruceD}>1</text>
        {dashed > 0.5 && (
          <g transform="translate(0 -146)">
            <rect x={-60} y={-16} width={120} height={28} rx={4} fill={UN.plate} stroke="#3A3A3A" strokeWidth={2} strokeDasharray="5 3" />
            <text x={0} y={5} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill="#3A3A3A">PROBABLY</text>
          </g>
        )}
        {load > 0 && <line x1={0} y1={0} x2={Math.cos(ang(a1)) * 96} y2={Math.sin(ang(a1)) * 96} stroke={UN.spruce} strokeWidth={7} strokeLinecap="round" />}
        {load > 0 && <line x1={0} y1={0} x2={Math.cos(ang(a2)) * 96} y2={Math.sin(ang(a2)) * 96} stroke="#3E8E9A" strokeWidth={7} strokeLinecap="round" />}
        <circle r={10} fill={INK} />
        {n1 >= 1 && <rect x={8} y={10} width={88} height={28} rx={4} fill={UN.plate} stroke={INK} strokeWidth={2} />}
        {n1 >= 1 && <text x={52} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={UN.spruceD} stroke={UN.plate} strokeWidth={4} paintOrder="stroke">0.53</text>}
        {n2 >= 1 && <rect x={-96} y={10} width={88} height={28} rx={4} fill={UN.plate} stroke={INK} strokeWidth={2} />}
        {n2 >= 1 && <text x={-52} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill="#2A6670" stroke={UN.plate} strokeWidth={4} paintOrder="stroke">0.36</text>}
      </g>
    </g>
  );
};

const S6: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const open = spring(lin(f, 0, 16));
  return (
    <Frame p={p} z0={1.0} z1={1.04}>
      <SVG>
        <RidgeWorld f={f} cub={false} seed={17} />
        {/* the Cub's line at the horizon, running past the test region */}
        <DashLine d="M -60 596 L 1140 590" f={f} w={5} />
        <Yoo f={f} x={130} y={1290} s={0.62} emotion="curious" look={0.8} cues={[p.b(20), p.b(21), p.b(40)]} point={0.4} label={false} />
        <HeldTravel f={f} x={160} y={620} w={820} h={420} mode="shadow">
          <g transform={`translate(0 ${(1 - open) * -60})`} opacity={open}>
            <RefSheet f={f} x={210} y={660} s={0.82} hits={lin(f, p.b(20), 60)} hitN={20} falses={FALSE_SHARP} fp={lin(f, p.b(20) + 30, 40)} lift={1} title="PLANETSCOPE" seed={1} />
            <RefSheet f={f} x={590} y={660} s={0.82} hits={lin(f, p.b(21), 40)} hitN={16} falses={FALSE_FREE} fp={lin(f, p.b(21) + 20, 30)} lift={0} title="SENTINEL-2" seed={1} />
          </g>
        </HeldTravel>
        <Plate text="80% OF REFERENCE DAMAGE" x={330} y={996} size={20} p={ease(f, p.b(20), 10)} />
        <Plate text="64% OF REFERENCE DAMAGE" x={760} y={996} size={20} p={ease(f, p.b(21), 10)} />
        <Seesaw f={f} x={600} y={1270} load={lin(f, p.b(22), 30)} n1={lin(f, p.b(40), 16)} n2={lin(f, p.b(40) + 36, 16)} />
        <Plate text="INDEPENDENT TEST REGION" y={530} p={ease(f, 4, 12)} />
        <Plate text="F1 · MISSES VS FALSE ALARMS" x={300} y={600} size={22} p={ease(f, p.b(22), 10) * win(f, p.b(22), p.b(40))} />
        <Plate text="TEST REGION · F1 0.53 VS 0.36" x={760} y={600} size={22} p={ease(f, p.b(40), 10)} tone="dark" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7 THROUGH YOO'S PORTHOLE
const S7: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const push = easeIO(f, p.b(24) - 10, 50);
  return (
    <Frame p={p} bg={UN.steel} cam={() => ({z: lerp(1.0, 1.35, push), fx: lerp(540, 680, push), fy: lerp(960, 1100, push)})}>
      <SVG>
        <RidgeWorld f={f} cub={false} seed={19} />
        <HeldTravel f={f} x={190} y={560} w={600} h={680} mode="shadow"><RefSheet f={f} x={200} y={620} s={1.4} hits={1} hitN={20} falses={FALSE_SHARP} fp={1} lift={1.9 + 0.25 * Math.sin(f / 5)} title="PLANETSCOPE" seed={1} /></HeldTravel>
        <IdleFigure f={f} x={260} footY={600} h={160} seed={41} cues={[p.b(23)]}>
          <g transform={`rotate(${-18 * ease(f, p.b(23), 14) * (1 - ease(f, p.b(23) + 30, 14))} 260 520)`}>
            <SatelliteEye lensColor="#FFC94A" frame={f} x={260} y={520} scale={0.45} emotion="found" eyeLock={1} />
          </g>
        </IdleFigure>
        {f > p.b(23) + 8 && (
          <g transform={`translate(660 ${lerp(380, 560, spring(lin(f, p.b(23) + 8, 18)))})`}>
            <path d="M -14 0 L -24 46 L -6 36 L 0 50 L 6 36 L 24 46 L 14 0 Z" fill="#D9A520" stroke={INK} strokeWidth={3} />
            <circle r={20} fill="#F2D06A" stroke={INK} strokeWidth={4} />
          </g>
        )}
      </SVG>
      {/* the porthole ring we look through */}
      <SVG>
        <defs><linearGradient id="enam7" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor={UN.enamelL} /><stop offset="0.5" stopColor={UN.enamel} /><stop offset="1" stopColor={UN.enamelS} /></linearGradient></defs>
        <path data-band="ok" d="M -80 -80 L 1160 -80 L 1160 2000 L -80 2000 Z M 540 380 a 480 480 0 1 0 0.1 0 Z" fill="url(#enam7)" fillRule="evenodd" />
        {[180, 260, 1460, 1540].map((ry) => <g key={ry} data-band="ok">{Array.from({length: 14}).map((_, i) => <circle key={i} cx={40 + i * 76} cy={ry} r={7} fill={UN.steelL} stroke={INK} strokeWidth={2.5} />)}<line x1={0} y1={ry + 22} x2={1080} y2={ry + 22} stroke={UN.enamelD} strokeWidth={4} /></g>)}
        {Array.from({length: 18}).map((_, i) => <circle key={`c${i}`} data-band="ok" cx={h01(71, i) * 1080} cy={i % 2 ? 60 + h01(72, i) * 280 : 1400 + h01(73, i) * 480} r={3 + 4 * h01(74, i)} fill={UN.enamelD} opacity={0.5} />)}
        <path data-band="ok" d={`M 0 ${300 + 30 * Math.sin(f / 20)} Q 540 ${250} 1080 ${300 + 30 * Math.cos(f / 20)}`} stroke="#FFFFFF" strokeWidth={14} fill="none" opacity={0.35} />
        <circle cx={540} cy={860} r={480} fill="none" stroke={UN.steel} strokeWidth={40} />
        <circle cx={540} cy={860} r={500} fill="none" stroke={INK} strokeWidth={6} />
        {Array.from({length: 12}).map((_, i) => <circle key={i} cx={540 + Math.cos(i * 0.5236) * 480} cy={860 + Math.sin(i * 0.5236) * 480} r={9} fill={UN.steelL} stroke={INK} strokeWidth={3} />)}
        <path d="M 260 560 Q 330 470 430 430" stroke="#FFFFFF" strokeWidth={10} fill="none" opacity={0.4} />
        <Plate text="TEST REGION · F1 0.53 VS 0.36" y={1240} p={ease(f, 2, 10) * win(f, 0, p.b(24))} tone="dark" />
        <Plate text="DRAWN BY HAND" y={1170} p={ease(f, p.b(24), 10)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S8 FAR FROM HOME
const FarValleys: React.FC<{f: number; seed?: number}> = ({f, seed = 23}) => (
  <g>
    <Sky f={f} seed={seed} />
    {[0, 1, 2, 3].map((r) => {
      const y = 640 + r * 190;
      let d = `M -80 ${y + 60}`;
      for (let i = 0; i <= 10; i++) d += ` Q ${-80 + i * 126 + 63} ${y - 40 - 50 * h01(seed + r, i)} ${-80 + (i + 1) * 126} ${y + 10 * h01(seed, i)}`;
      d += ' L 1180 2000 L -80 2000 Z';
      const col = ['#8CA39A', '#5E8270', '#3F6A55', '#2D5546'][r];
      return <g key={r}><path d={d} fill={col} stroke={INK} strokeWidth={3} />
        {Array.from({length: 12}).map((_, i) => <Spruce key={i} f={f} x={-40 + i * 100 + 40 * h01(seed + r, i + 3)} y={y + 40 + 20 * h01(seed, i)} h={30 + r * 30} seed={r * 20 + i} tint={col === '#8CA39A' ? '#6F8C82' : UN.spruce} />)}
      </g>;
    })}
    {/* cloud shadows sliding over the valleys */}
    {[0, 1].map((i) => <ellipse key={i} cx={((f * 1.5 + i * 600) % 1500) - 200} cy={1000 + i * 260} rx={260} ry={60} fill="#000" opacity={0.12} />)}
  </g>
);

const RINGS_FREE = Array.from({length: 16}).map((_, i) => ({x: 80 + 920 * h01(51, i), y: 760 + 520 * h01(52, i)}));
const RINGS_SHARP = Array.from({length: 5}).map((_, i) => ({x: 200 + 400 * h01(53, i), y: 820 + 380 * h01(54, i)}));
const S8: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const pop = lin(f, p.b(26) - 20, 50);
  const pts = [...RINGS_FREE.map((q) => ({x: q.x, y: q.y + 80, r: 30})), ...RINGS_SHARP.map((q) => ({x: q.x + 40, y: q.y + 120, r: 22}))];
  return (
    <Frame p={p} bg={UN.leafD} cam={(ff) => ({z: 1.12 - 0.08 * lin(ff, 0, p.dur), fx: 520 + 60 * lin(ff, 0, p.dur), fy: 1000})} overlay={<>
        <IdleFigure f={f} x={300} footY={560} h={140} seed={51} cues={[p.b(26)]}><SatelliteEye lensColor="#FFC94A" frame={f} x={300} y={500} scale={0.4} emotion="found" eyeLock={1} scanCone={0.4} /></IdleFigure>
        <IdleFigure f={f} x={780} footY={560} h={140} seed={52} cues={[p.b(26)]}><SatelliteEye lensColor="#37e0d8" coneColor="#37e0d8" frame={f} x={780} y={500} scale={0.4} facing={-1} emotion="found" eyeLock={1} scanCone={0.9} /></IdleFigure>
        <Plate text="FAR FROM WHERE THEY TRAINED" y={660} p={ease(f, 4, 12) * win(f, 0, p.b(26))} />
        <Plate text="DISTANT SITES · SENTINEL-2 MAPPED MORE" y={1240} p={ease(f, p.b(26), 10)} tone="dark" />
      </>}>
      <SVG>
        <HeldTravel f={f} x={0} y={380} w={1080} h={1500} mode="shadow"><Basin f={f} seed={19} noLine band={0} rings={pop} ringPts2={pts} /></HeldTravel>
        {[0, 1].map((i) => <ellipse key={i} cx={((f * 2 + i * 600) % 1500) - 200} cy={900 + i * 360} rx={300} ry={90} fill="#000" opacity={0.12} />)}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S9 NO SCORE OUT HERE
const S9: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const swingIn = ease(f, 4, 18);
  const yank = easeIO(f, p.b(27) + 34, 18);
  const board = ease(f, p.b(28), 18);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.04 + 0.04 * lin(ff, 0, p.dur), fx: 540, fy: 980})}>
      <SVG>
        <HeldTravel f={f} x={0} y={600} w={1080} h={1300} mode="shadow"><FarValleys f={f} seed={29} /></HeldTravel>
        {RINGS_FREE.slice(0, 8).map((q, i) => <PendingRing key={i} x={q.x} y={q.y + 120} r={28} f={f} />)}
        {/* the MORE = RIGHT? stamp swinging in, already on the hook */}
        <g transform={`translate(${lerp(420, -500, yank)} ${lerp(-200, 740, swingIn) - 300 * yank}) rotate(${-20 + 20 * swingIn + 30 * yank})`}>
          <path d="M 0 -420 L 0 -120" stroke="#7A5A3E" strokeWidth={14} />
          <path d="M -240 -480 Q -120 -560 0 -440" stroke={INK} strokeWidth={12} fill="none" />
          <path d="M -240 -480 Q -120 -560 0 -440" stroke="#A88A5E" strokeWidth={7} fill="none" />
          <rect x={-40} y={-140} width={80} height={60} rx={10} fill="#7A5A3E" stroke={INK} strokeWidth={5} />
          <rect x={-150} y={-80} width={300} height={90} rx={10} fill="#3A3A3A" stroke={INK} strokeWidth={5} />
          <rect x={-140} y={-6} width={280} height={60} rx={6} fill={UN.spruceD} stroke={INK} strokeWidth={4} />
          <rect x={-130} y={2} width={260} height={8} fill="#FFFFFF" opacity={0.18} />
          {[0, 1, 2].map((i) => <path key={i} d={`M ${-110 + i * 60} -60 q 20 -6 40 0`} stroke="#5E4A34" strokeWidth={2} fill="none" />)}
          <text x={0} y={36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={27} fill="#FFFFFF">MORE = RIGHT?</text>
        </g>
        {/* the blank scoreboard on its post swinging round */}
        <g transform="translate(820 1180)">
          <ContactShadow cx={0} cy={4} rx={60} ry={10} opacity={0.4} />
          <rect x={-8} y={-300} width={16} height={300} fill="#7A5A3E" stroke={INK} strokeWidth={4} />
          <g transform={`translate(0 -330) scale(${lerp(0.35, 1, board)} 1)`}>
            <rect x={-130} y={-80} width={260} height={160} rx={8} fill={board > 0.5 ? UN.plate : '#7A5A3E'} stroke={INK} strokeWidth={6} />
            {board <= 0.5 && [0, 1, 2, 3].map((i) => <line key={i} x1={-120} y1={-50 + i * 34} x2={120} y2={-50 + i * 34} stroke="#5E4A34" strokeWidth={3} />)}
            {board > 0.5 && <><line x1={-100} y1={-20} x2={100} y2={-20} stroke="#C9D3DB" strokeWidth={4} /><line x1={-100} y1={30} x2={100} y2={30} stroke="#C9D3DB" strokeWidth={4} /></>}
          </g>
        </g>
        {f > p.b(28) && <Cub f={f} x={lerp(980, 700, lin(f, p.b(28), 90))} y={lerp(620, 660, lin(f, p.b(28), 90))} s={0.14} facing={-1} />}
        {/* near foreground: spruce silhouettes and moss across the lower third */}
        <g data-band="ok">{Array.from({length: 8}).map((_, i) => <Spruce key={i} f={f} x={-20 + i * 150} y={1700 + 60 * h01(81, i)} h={420 + 120 * h01(82, i)} seed={80 + i} tint={UN.spruceD} />)}<rect x={-80} y={1680} width={1240} height={400} fill="#2E3A26" /></g>
        <Plate text="MAPPED MORE ISN'T PROVEN RIGHT" x={600} y={570} p={ease(f, p.b(27), 10) * win(f, p.b(27), p.b(28))} tone="dark" />
        <Plate text="NO SCORE OUT HERE" x={700} y={620} p={ease(f, p.b(28) + 14, 10)} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S10 CHASING SILVER
const S10: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const fuel = lerp(0.8, 0.12, lin(f, 0, p.dur));
  const zig = 160 * Math.sin(f / 9);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.06, fx: 540 + 20 * Math.sin(ff / 13), fy: 960})}>
      <SVG>
        <Sky f={f} seed={31} />
        <g transform={`translate(${-f * 5} 0)`}>
          {[0, 1].map((k) => (
            <g key={k} transform={`translate(${k * 1240} 0)`}>
              <Range y={820} seed={33} />
              <rect data-band="ok" x={-80} y={880} width={1260} height={1200} fill={UN.spruce} />
              <ForestRows f={f} y={900} seed={35} rows={3} silver={0} />
            </g>
          ))}
        </g>
        {/* many rings ahead on the canopy, unresolved */}
        {Array.from({length: 9}).map((_, i) => {
          const x = ((i * 170 - f * 9) % 1400 + 1400) % 1400 - 160;
          return <PendingRing key={i} x={x} y={1000 + 100 * h01(61, i)} r={30} f={f} />;
        })}
        <g transform={`rotate(${8 * Math.cos(f / 9)} 540 ${760 + zig * 0.3})`}>
          <Cub f={f} x={540} y={760 + zig * 0.3} s={0.95} fuel={fuel} gauge />
        </g>
        <Plate text="A LOOSER MAP · OUR READ" y={540} p={ease(f, 4, 10) * win(f, 0, p.b(30))} />
        <Plate text="COULD CHASE SILVER THAT ISN'T THERE" y={1240} p={ease(f, p.b(30), 10)} tone="dark" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S11 THE ANSWER KEY
const S11: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const peel = easeIO(f, 4, 30);
  const maybe = ease(f, p.b(41), 20);
  const prob = lin(f, p.b(32), 30);
  const dashed = f > p.b(33) ? 1 : 0;
  return (
    <Frame p={p} cam={(ff) => ({z: 1.02 + 0.03 * lin(ff, 0, p.dur) + 0.3 * easeIO(ff, p.b(33), 24), fx: lerp(540, 420, easeIO(ff, p.b(33), 24)), fy: lerp(950, 1080, easeIO(ff, p.b(33), 24))})}>
      <SVG>
        <RidgeWorld f={f} cub={false} seed={37} />
        <Yoo f={f} x={980} y={1300} s={0.7} emotion="curious" look={-0.9} lookY={-0.3} cues={[p.b(41), p.b(32)]} label={false} />
        <HeldTravel f={f} x={200} y={560} w={600} h={640} mode="shadow">
          <RefSheet f={f} x={210} y={600} s={1.35} hits={1} hitN={20} falses={FALSE_SHARP} fp={1} lift={1} peel={peel} maybe={maybe} probably={0 * prob} seed={1} />
        </HeldTravel>
        <g transform="translate(0 0) scale(1)">
          <Seesaw f={f} x={330} y={1290} load={1} n1={1} n2={1} dashed={dashed} maybe={ease(f, p.b(33), 16)} />
        </g>
        <Plate text="THE ANSWER KEY" x={280} y={530} p={ease(f, 4, 10) * win(f, 0, p.b(41))} tone="dark" />
        <Plate text="BOTH MAPPED MORE THAN THE HAND-DRAWN REFERENCE" displayLines={['BOTH MAPPED MORE THAN', 'THE HAND-DRAWN REFERENCE']} x={780} y={560} size={22} p={ease(f, p.b(41), 10) * win(f, p.b(41), p.b(32))} />
        <Plate text="PROBABLY MISSES SOME STANDS · PER THE AUTHORS" displayLines={['PROBABLY MISSES SOME STANDS', 'PER THE AUTHORS']} x={300} y={650} size={22} p={ease(f, p.b(32), 10) * win(f, p.b(32), p.b(33))} />
        <Plate text="SCORES GRADE AGAINST A LIKELY PARTIAL MAP" displayLines={['SCORES GRADE AGAINST', 'A LIKELY PARTIAL MAP']} x={560} y={900} size={22} p={ease(f, p.b(33), 10)} tone="dark" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S12 BEYOND THE LINES
const S12: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const pull = easeIO(f, 0, 70);
  const tag = ease(f, p.b(35), 12);
  return (
    <Frame p={p} bg={UN.skyHi} cam={() => ({z: lerp(3.0, 1.0, pull) + 0.25 * tag, fx: lerp(300, BASIN_LINE_X, pull) + 300 * tag, fy: lerp(800, 960, pull) - 300 * tag})} overlay={<>
        <Plate text="DAMAGE BEYOND THE FLIGHT LINES" y={1240} p={ease(f, 8, 12) * win(f, 0, p.b(35))} />
        <Plate text="A SITE NOT SURVEYED SINCE 2020" y={1100} p={ease(f, p.b(35) + 6, 10)} tone="dark" />
      </>}>
      <SVG>
        <HeldTravel f={f} x={0} y={380} w={1080} h={1500} mode="shadow"><Basin f={f} fog={lerp(0.8, 0.35, pull)} band={1} rings={lin(f, 0, 60)} cabin={1} tag={tag} /></HeldTravel>
        {tag > 0.01 && <PendingRing x={860} y={640} r={60} f={f} p={tag} w={5} />}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S13 THE MAP POINTS
const S13: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  const point = ease(f, p.b(37), 18);
  const plan = lin(f, p.b(38), 18);
  const fly = easeIO(f, p.b(38) + 16, 70);
  const cubX = lerp(-40, 860, fly), cubY = lerp(560, 700, fly * fly);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.03 + 0.04 * lin(ff, 0, p.dur), fx: 560, fy: 960})}>
      <SVG>
        <RidgeWorld f={f} cub={false} seed={41} />
        {/* the far cabin on its ridge with one grey ring */}
        <g transform="translate(860 760)">
          <rect x={-30} y={-20} width={60} height={36} fill="#7A5A3E" stroke={INK} strokeWidth={3} />
          <path d="M -38 -18 L 0 -46 L 38 -18 Z" fill="#5A4A3A" stroke={INK} strokeWidth={3} />
          <PendingRing x={0} y={-6} r={56} f={f} w={5} />
        </g>
        <HeldTravel f={f} x={200} y={760} w={440} h={540} mode="sweep"><Yoo f={f} x={420} y={1290} s={0.8} emotion={point > 0.5 ? 'proud' : 'calm'} point={point} look={point} cues={[p.b(36), p.b(37), p.b(38)]} label={false} /></HeldTravel>
        <IdleFigure f={f} x={240} footY={660} h={150} seed={61} cues={[p.b(36)]}><SatelliteEye lensColor="#FFC94A" frame={f} x={240} y={580} scale={0.4} emotion="found" eyeLock={1} /></IdleFigure>
        <IdleFigure f={f} x={940} footY={540} h={150} seed={62} cues={[p.b(36)]}><SatelliteEye lensColor="#37e0d8" coneColor="#37e0d8" frame={f} x={940} y={460} scale={0.4} facing={-1} emotion="found" eyeLock={1} /></IdleFigure>
        {[0, 1, 2, 3].map((i) => <PendingRing key={i} x={940 - i * 22} y={540 + i * 60} r={12 + i * 2} f={f} w={2.4} />)}
        {[0, 1, 2, 3].map((i) => <PendingRing key={`s${i}`} x={300 + i * 150} y={640 + i * 34} r={12 + i * 2} f={f} w={2.4} />)}
        {/* the Cub: dashed plan first, then one calm bend */}
        <DashLine d={`M -40 560 L 300 560 Q 640 560 860 700`} f={0} p={plan} w={4} dash="8 10" color={UN.magentaL} />
        {fly > 0 && <DashLine d={`M -40 560 L ${Math.min(cubX, 300)} 560 ${cubX > 300 ? `Q ${lerp(300, 640, clamp01((cubX - 300) / 560))} 560 ${cubX} ${cubY}` : ''}`} f={f} w={6} />}
        <Cub f={f} x={fly > 0 ? cubX : -40 + 60 * lin(f, 0, p.b(38))} y={fly > 0 ? cubY : 560} s={0.32} fuel={0.7} />
        <Plate text="A TRADE-OFF · PER THE AUTHORS" y={540} p={ease(f, 6, 12) * win(f, 0, p.b(37))} tone="dark" />
        <Plate text={'"CAN COMPLEMENT AERIAL SURVEYS" · PER THE PAPER'} y={610} size={22} p={ease(f, p.b(37), 10) * win(f, p.b(37), p.b(38))} />
        <Plate text="THE MAP POINTS · THE PLANE CHECKS · OUR READ" y={680} size={22} p={ease(f, p.b(38), 10)} tone="magenta" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S14 WHERE FIRST
const S14: React.FC<SceneProps> = ({p}) => {
  const f = p.f;
  return (
    <Frame p={p} z0={1.04} z1={1.08}>
      <SVG>
        <LeafWorld f={f} focus={0.3} seed={1} bentLine />
        <AspenLeaf f={f} x={540} y={820} s={2.3} mine={1} turn={Math.sin(lin(f, 10, 30) * Math.PI) * 0.9} seed={4} rot={-8} />
        <Plate text="NEXT SUMMER · WHERE FIRST?" y={1240} p={ease(f, 4, 12)} tone="dark" />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9, 10: S10, 11: S11, 12: S12, 13: S13, 14: S14};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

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

export const ep1129Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1129Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1129: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 14.46, 27.93, 37.26, 42.8, 51.97, 67.72, 72.08, 77.56, 85.96, 90.22, 102.36, 108.26, 117.2, 119.7].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: UN.sky}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={UN.spruceD} ink={UN.plate} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
