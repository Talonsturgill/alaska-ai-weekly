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
import {HeldTravel, HeldProp} from './lib/heldidle';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {KingCrab, BaldEagle} from './lib/fauna';
import {RingedSeal} from './lib/iceseal';
import {Voyager, CTDProbe, VY} from './lib/voyager';
import {IdleFigure} from './lib/figureidle';
import {IDS} from './Ep1203Ids';

// The Boat That Stayed, 2026-12-03. art_direction.json: breaking-cloud Bering daylight (an arc by set: low cloud at the
// departure, sun gaps at sea, the ice edge the one full-sun frame, a darker deck with wind and spray for the gust, a
// seafoam-to-petrol cutaway, a bright spray deck, a full moon at the button). Voyager is the film's only orange. No person,
// hand, cord, beam or joystick anywhere; the gust has no ice in frame; the case stays unopened; the boat never appears at
// the end; the moon glade runs north and dissolves without coming back.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  ink: '#1B2430', cloud: '#A9B4B6', cloudL: '#C7CFCF', cloudD: '#8A9698', gap: '#F4EBD2', horizon: '#CFD8D3',
  sea: '#2E5A5C', seaL: '#5F8A86', seaD: '#1F4446', foam: '#F2F7F2', glass: '#2E8C86', petrol: '#0E3A48',
  piling: '#2A2622', plank: '#8A6A4E', plankL: '#A8866A', slope: '#6E9A5E', slopeD: '#4E7A48', snow: '#EEF2EE',
  ice: '#E8F4F2', iceShade: '#A9C3C8', chart: '#EDE6D3', chartD: '#D9CFB5', land: '#B9C29E', landD: '#97A27C', chartSea: '#A7C9C5',
  case: '#33475A', caseL: '#4E6478', cream: '#FFF4DE', tape: '#F2C230', night: '#16283A', nightL: '#2A4257', moon: '#F6F1DE',
  lamp: '#F2C27A', kelp: '#6E8A3A', kelpD: '#4E6A28',
};
const INK = C.ink;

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

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

type Tone = 'plate' | 'dark' | 'orange';
const TONES: Record<Tone, {fill: string; fg: string; edge: string}> = {
  plate: {fill: C.cream, fg: INK, edge: INK},
  dark: {fill: INK, fg: C.cream, edge: C.cream},
  orange: {fill: VY.wing, fg: INK, edge: INK},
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
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.horizon, grade = {}, children}) => {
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
      <GradeLayer f={p.f} bloom={grade.bloom ?? 0.05} vignette={grade.vignette ?? 0.2} grain={0.05} warmth={grade.warmth ?? 0.03} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ world pieces
/** breaking-cloud sky: a gradient from y -60, cloud bands drifting on two speeds, butter sun gaps, gulls */
const Sky: React.FC<{f: number; seed?: number; dark?: number; gaps?: number; horizonY?: number}> = ({f, seed = 1, dark = 0, gaps = 1, horizonY = 900}) => {
  const id = `sky${seed}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={dark > 0.5 ? '#6F7C80' : C.cloudD} />
          <stop offset="0.55" stopColor={dark > 0.5 ? '#8E9A9C' : C.cloud} />
          <stop offset="1" stopColor={C.horizon} />
        </linearGradient>
      </defs>
      <rect data-band="ok" x={-120} y={-60} width={1320} height={horizonY + 80} fill={`url(#${id})`} />
      {gaps > 0 && Array.from({length: 3}).map((_, k) => {
        const gx = ((h01(k, seed) * 1300 + f * (0.6 + 0.3 * k)) % 1500) - 200;
        return <ellipse key={`g${k}`} cx={gx} cy={180 + k * 150 + 40 * h01(k, seed + 3)} rx={230 - k * 30} ry={60 - k * 8} fill={C.gap} opacity={0.55 * gaps} />;
      })}
      {Array.from({length: 7}).map((_, k) => {
        const sp = k < 3 ? 0.35 : 0.8;
        const cx = ((h01(k, seed + 7) * 1400 + f * sp) % 1600) - 260;
        const cy = 90 + k * 95 + 30 * h01(k, seed + 9);
        const w = 260 + 180 * h01(k, seed + 11);
        return (
          <g key={k} opacity={0.85}>
            <path d={`M ${cx} ${cy} q ${w * 0.2} -46 ${w * 0.42} -10 q ${w * 0.18} -40 ${w * 0.38} 4 q ${w * 0.2} 6 ${w * 0.2} 26 Z`}
              fill={dark > 0.5 ? '#7E8B8E' : C.cloudL} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d={`M ${cx + 10} ${cy - 4} L ${cx + w - 20} ${cy - 4}`} stroke={C.cloudD} strokeWidth={6} opacity={0.6} />
          </g>
        );
      })}
      {Array.from({length: 4}).map((_, k) => {
        const gx = ((h01(k, seed + 21) * 1100 + f * (1.4 + 0.5 * k)) % 1300) - 110;
        const gy = 260 + 170 * h01(k, seed + 23) + 8 * Math.sin(f / 9 + k);
        const flap = Math.sin(f / 4 + k * 2);
        return <path key={`b${k}`} d={`M ${gx - 16} ${gy - 6 * flap} Q ${gx - 7} ${gy - 8} ${gx} ${gy} Q ${gx + 7} ${gy - 8} ${gx + 16} ${gy - 6 * flap}`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />;
      })}
    </g>
  );
};

/** the sea from y down to the bottom edge: bottle swell bands that drift, crest lines and foam flecks */
const Sea: React.FC<{f: number; y: number; seed?: number; dark?: number; flat?: number}> = ({f, y, seed = 1, dark = 0, flat = 0}) => {
  const amp = 1 - 0.7 * flat;
  const rows = 12;
  return (
    <g>
      <rect data-band="ok" x={-120} y={y} width={1320} height={2000 - y} fill={dark > 0.5 ? C.seaD : C.sea} />
      <rect data-band="ok" x={-120} y={y} width={1320} height={10} fill={C.horizon} opacity={0.5} />
      {Array.from({length: rows}).map((_, r) => {
        const yy = y + 14 + Math.pow(r / rows, 1.6) * (2000 - y);
        const sc = 0.4 + 1.6 * (r / rows);
        const drift = (f * (0.8 + r * 0.25) + h01(r, seed) * 300) % (220 * sc);
        const segs = Math.ceil(1500 / (220 * sc)) + 2;
        let d = `M ${-200 - drift} ${yy}`;
        for (let k = 0; k < segs; k++) {
          const x0 = -200 - drift + k * 220 * sc;
          d += ` q ${55 * sc} ${-12 * sc * amp} ${110 * sc} 0 q ${55 * sc} ${10 * sc * amp} ${110 * sc} 0`;
          void x0;
        }
        return (
          <g key={r} data-band="ok">
            <path d={d} stroke={C.seaL} strokeWidth={2 + 3 * sc} fill="none" opacity={0.55 + 0.25 * (r / rows)} />
            {r % 2 === 0 && <path d={d} transform={`translate(${30 * sc} ${-6 * sc})`} stroke={C.foam} strokeWidth={1.5 + 1.5 * sc} fill="none" opacity={0.35} strokeDasharray={`${20 * sc} ${60 * sc}`} />}
          </g>
        );
      })}
    </g>
  );
};

/** the near swell crest that crosses the lower third of every sea shot (y 1470 to 1920) */
const NearSwell: React.FC<{f: number; seed?: number; tone?: string}> = ({f, seed = 1, tone = C.seaD}) => {
  const ph = f * 2.4 + seed * 90;
  let d = `M -200 ${1560 + 20 * Math.sin(ph / 40)}`;
  for (let k = 0; k < 9; k++) {
    const x = -200 + k * 180;
    d += ` Q ${x + 90} ${1500 + 30 * Math.sin(ph / 30 + k)} ${x + 180} ${1560 + 22 * Math.sin(ph / 40 + k + 1)}`;
  }
  d += ' L 1300 2000 L -200 2000 Z';
  return (
    <g data-band="ok" transform={`translate(${-((f * 1.6) % 180)} 0)`}>
      <path d={d} fill={tone} stroke={INK} strokeWidth={5} />
      <path d={d} fill="none" stroke={C.foam} strokeWidth={4} strokeDasharray="40 70" opacity={0.7} transform="translate(0 6)" />
      {Array.from({length: 16}).map((_, k) => (
        <ellipse key={k} cx={h01(k, seed) * 1400 - 100} cy={1620 + h01(k, seed + 2) * 260} rx={18 + 20 * h01(k, 4)} ry={4} fill={C.foam} opacity={0.4} />
      ))}
    </g>
  );
};

/** Unalaska's green treeless slopes with snow patches, a far ridge and a near ridge */
const Slopes: React.FC<{f: number; y: number; night?: number}> = ({f, y, night = 0}) => {
  const far = night ? '#2F4656' : '#8DAE7E', near = night ? '#24384A' : C.slope;
  return (
    <g>
      <path d={`M -120 ${y} L 80 ${y - 260} L 230 ${y - 190} L 420 ${y - 380} L 600 ${y - 240} L 800 ${y - 330} L 1000 ${y - 170} L 1200 ${y - 220} L 1200 ${y + 10} L -120 ${y + 10} Z`}
        fill={far} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {[[420, 380], [800, 330], [80, 260]].map(([x, hh], i) => (
        <path key={i} d={`M ${x - 40} ${y - hh + 50} L ${x} ${y - hh} L ${x + 46} ${y - hh + 56} L ${x + 16} ${y - hh + 40} Z`} fill={night ? '#BFC8D2' : C.snow} stroke={INK} strokeWidth={2.5} />
      ))}
      <path d={`M -120 ${y + 10} Q 140 ${y - 150} 360 ${y - 60} Q 560 ${y - 160} 760 ${y - 50} Q 960 ${y - 130} 1200 ${y - 30} L 1200 ${y + 20} L -120 ${y + 20} Z`}
        fill={near} stroke={INK} strokeWidth={4} />
      {Array.from({length: 14}).map((_, k) => (
        <path key={k} d={`M ${-60 + k * 90} ${y - 30 - 40 * h01(k, 3)} q 18 -10 36 0`} stroke={night ? '#1A2A38' : C.slopeD} strokeWidth={3} fill="none" opacity={0.7} transform={`translate(${3 * Math.sin(f / 30 + k)} 0)`} />
      ))}
    </g>
  );
};

/** a piling with the crab's tally marks scratched into it; tallies 0..3 (fractional draws the stroke in progress) */
const Piling: React.FC<{x: number; y: number; h: number; tallies?: number; night?: number}> = ({x, y, h, tallies = 0, night = 0}) => (
  <g>
    <rect x={x - 46} y={y - h} width={92} height={h + 40} rx={10} fill={night ? '#1E1C1A' : C.piling} stroke={INK} strokeWidth={5} />
    <rect x={x - 34} y={y - h + 10} width={16} height={h} fill="#4A443E" opacity={0.6} />
    {Array.from({length: 6}).map((_, k) => <path key={k} d={`M ${x - 40} ${y - h + 40 + k * 46} q 40 8 80 0`} stroke="#45403A" strokeWidth={3} fill="none" />)}
    <ellipse cx={x} cy={y - h} rx={46} ry={14} fill="#5A524A" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((k) => {
      const t = clamp01(tallies - k);
      if (t <= 0) return null;
      const x0 = x - 22 + k * 20, y0 = y - h + 70;
      return <path key={k} d={`M ${x0} ${y0} L ${x0 + 6} ${y0 + 130 * t}`} stroke="#E9DCC0" strokeWidth={10} strokeLinecap="round" />;
    })}
    <ellipse cx={x} cy={y + 30} rx={70} ry={14} fill={C.foam} opacity={0.5} />
  </g>
);

const Moon: React.FC<{x: number; y: number; r?: number; phase: number; f: number}> = ({x, y, r = 52, phase, f}) => {
  // phase 0 thin crescent .. 1 full; the shadow disc slides off
  const off = lerp(r * 1.55, r * 2.4, phase);
  const id = `moon${Math.round(x)}`;
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2.2} fill={C.moon} opacity={0.08 + 0.12 * phase + 0.02 * Math.sin(f / 20)} />
      <defs><mask id={id}><rect x={x - r - 4} y={y - r - 4} width={2 * r + 8} height={2 * r + 8} fill="#fff" />
        {phase < 0.98 && <circle cx={x - off * 0.62} cy={y - 4} r={r * 1.02} fill="#000" />}</mask></defs>
      <circle cx={x} cy={y} r={r} fill={C.moon} stroke={INK} strokeWidth={4} mask={`url(#${id})`} />
      <circle cx={x + r * 0.3} cy={y - r * 0.2} r={r * 0.16} fill="#DCD6BE" mask={`url(#${id})`} />
      <circle cx={x - r * 0.2} cy={y + r * 0.35} r={r * 0.11} fill="#DCD6BE" mask={`url(#${id})`} />
    </g>
  );
};

// ------------------------------------------------------------------ S1 Out of Dutch Harbor (b1 splash + first tally, b2 tally done, b3 tape, b4 eagle)
const Dock: React.FC<{f: number; night?: number}> = ({f, night = 0}) => (
  <g>
    <rect data-band="ok" x={-120} y={1250} width={1320} height={60} fill={night ? '#3A2E24' : C.plank} stroke={INK} strokeWidth={5} />
    {Array.from({length: 12}).map((_, k) => <line key={k} x1={-120 + k * 110} y1={1250} x2={-120 + k * 110} y2={1310} stroke={INK} strokeWidth={3} />)}
    <rect data-band="ok" x={-120} y={1250} width={1320} height={10} fill={night ? '#5A4A38' : C.plankL} />
    {[60, 300, 760, 1000].map((x) => <rect key={x} data-band="ok" x={x - 20} y={1300} width={40} height={300} fill={night ? '#151311' : C.piling} stroke={INK} strokeWidth={4} />)}
    <ContactShadow cx={540} cy={1312} rx={600} ry={12} opacity={0.3} />
  </g>
);

const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // the boat drops off the lift onto the water and slides out to the right
  const drop = f < 4 ? -150 : f < 12 ? -150 * (1 - ((f - 4) / 8) ** 2) : -18 * Math.exp(-(f - 12) / 6) * Math.abs(Math.sin((f - 12) / 2.4));
  const slide = easeIO(f, 6, 230);
  const bx = lerp(470, 600, slide);
  const splash = clamp01((f - 11) / 4) * clamp01((38 - f) / 18);
  const tapeT = ease(f, b(3) - 2, 12);
  const eagleIn = easeIO(f, b(4) - 26, 24);
  const eagleWalk = lin(f, b(4) - 2, 60);
  const ex = lerp(1240, 520, eagleIn) + 160 * eagleWalk;
  const ey = lerp(560, 1020, eagleIn);
  const claw = f > 20 && f < 60 ? Math.max(0, Math.sin((f - 20) / 3)) : (f > b(2) - 4 && f < b(2) + 30 ? Math.max(0, Math.sin((f - b(2) + 4) / 2.6)) : 0);
  return (
    <Frame p={p} z0={1.0} z1={1.06}
      overlay={<>
        <Plate text="3 MONTHS OUT OF DUTCH HARBOR" x={540} y={565} size={38} p={win(f, 2, b(2) + 20)} />
        <Plate text="SAILDRONE · FOR NOAA" x={540} y={640} p={win(f, b(2) + 2, b(3) - 2)} />
        <Plate text="10 METERS · VOYAGER" x={540} y={715} tone="orange" p={win(f, b(3) + 6, b(4) - 4)} />
        <Plate text="NO ONE ABOARD" x={540} y={790} size={40} p={win(f, b(4) + 2, 1e9)} />
      </>}>
      <SVG>
        <Sky f={f} seed={1} gaps={0.4} horizonY={900} />
        <Slopes f={f} y={930} />
        <Sea f={f} y={930} seed={1} />
        {/* the dock lift frame at the left */}
        <g>
          <rect x={250} y={760} width={22} height={420} fill={C.piling} stroke={INK} strokeWidth={4} />
          <rect x={250} y={760} width={300} height={22} fill={C.piling} stroke={INK} strokeWidth={4} />
          <line x1={520} y1={782} x2={520} y2={lerp(1010, 880, clamp01(f / 12))} stroke={INK} strokeWidth={4} />
        </g>
        <g transform={`translate(0 ${drop})`}>
          <Voyager f={f} x={bx} y={1080} s={1.12} emotion={f < b(4) ? 'determined' : 'surprised'} hullText="VOYAGER" cues={[10, b(3)]} look={f > b(4) ? 0.6 : 0} />
        </g>
        {splash > 0 && Array.from({length: 9}).map((_, k) => (
          <ellipse key={k} cx={bx - 300 + k * 75} cy={1080 - 60 * splash * (0.5 + h01(k, 2)) } rx={14} ry={22} fill={C.foam} stroke={INK} strokeWidth={2.5} opacity={splash} />
        ))}
        {/* the tape measure snaps along the hull */}
        {tapeT > 0.01 && (
          <g opacity={win(f, b(3) - 2, b(4) + 4)}>
            <rect x={bx * 1 - 330} y={1094} width={680 * tapeT} height={22} fill={C.tape} stroke={INK} strokeWidth={3} />
            {Array.from({length: 11}).map((_, k) => k / 10 <= tapeT ? <line key={k} x1={bx - 330 + k * 66} y1={1094} x2={bx - 330 + k * 66} y2={1106} stroke={INK} strokeWidth={2.5} /> : null)}
            <rect x={bx - 370} y={1086} width={46} height={38} rx={6} fill="#D9A92A" stroke={INK} strokeWidth={4} />
          </g>
        )}
        {/* the bald eagle lands on the empty deck and walks it looking for a captain */}
        <Dock f={f} />
        <HeldTravel f={f} x={104} y={830} w={92} h={460} mode="shadow" seed={1}><Piling x={150} y={1250} h={420} tallies={0} /></HeldTravel>
        <g transform={`translate(${230} ${1010}) rotate(-90)`}>
          <KingCrab f={f} x={0} y={0} scale={0.6} clawSnap={claw} />
        </g>
        {f > b(4) - 26 && <BaldEagle f={f} x={ex} y={ey} scale={0.9} facing={-1} />}
        <Moon x={880} y={250} r={44} phase={0.05} f={f} />
        <NearSwell f={f} seed={1} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2 How far (b5 ribbon, b6 strait, b7 circle)
const FIT = {x: 170, y: 640, w: 1040};
const P = (lon: number, lat: number) => akProject(lon, lat, FIT);
const ROUTE: [number, number][] = [
  [-166.53, 53.92], [-167.6, 56.2], [-168.3, 59.0], [-168.9, 62.0], [-169.0, 64.4], [-168.85, 65.75], [-168.4, 67.0],
  [-167.6, 67.9], [-166.4, 68.3], [-165.9, 67.6], [-166.9, 66.9], [-168.3, 66.0], [-168.45, 65.4], [-167.4, 63.6], [-166.8, 61.0],
];
const CHUKOTKA: [number, number][] = [[-169.65, 66.08], [-170.3, 66.3], [-172, 67.0], [-175, 67.6], [-178, 68.4], [-179.95, 68.9], [-179.95, 64.9], [-177.4, 64.7], [-176, 65.2], [-174.5, 64.6], [-173.2, 64.35], [-172.4, 64.45], [-171.2, 65.1], [-171.0, 65.6], [-170.2, 65.75]];
const pathOf = (pts: [number, number][]) => pts.map(([lo, la], i) => { const [x, y] = P(lo, la); return `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ');
const routeLen = (() => { let L = 0; for (let i = 1; i < ROUTE.length; i++) { const [a, bq] = P(...ROUTE[i - 1]); const [c, d] = P(...ROUTE[i]); L += Math.hypot(c - a, d - bq); } return L; })();

const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const draw = lerp(0, 0.42, easeIO(f, b(5) - 4, 34)) + lerp(0, 0.18, easeIO(f, b(6), 40)) + lerp(0, 0.40, easeIO(f, b(7) - 6, 60));
  const [dhx, dhy] = P(-166.53, 53.88);
  const circleY = (lon: number) => P(lon, 66.56);
  const [px, py] = P(-168.4, 66.56);
  const pen = ease(f, b(7), 14);
  const tally = Math.round(3600 * easeIO(f, b(5), 70));
  const tear = clamp01((f - b(7)) / 10);
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.0, 1.05, easeIO(ff, 0, p.dur)), fx: lerp(548, 532, easeIO(ff, 0, p.dur)), fy: 960})} bg={C.chart}
      overlay={<>
        <Plate text="ABOUT 3,600 NAUTICAL MILES" displayLines={['ABOUT 3,600', 'NAUTICAL MILES']} x={300} y={1010} size={34} p={win(f, b(5) + 4, b(6) + 4)} />
        <Plate text="BERING STRAIT · TWICE" displayLines={['BERING STRAIT', 'TWICE']} x={300} y={1150} size={34} p={win(f, b(6) + 2, b(7) - 2)} />
        <Plate text="FIRST VOYAGER ACROSS THE ARCTIC CIRCLE" displayLines={['FIRST VOYAGER ACROSS', 'THE ARCTIC CIRCLE']} x={540} y={560} tone="orange" p={win(f, b(7) + 4, 1e9)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-100} y={-100} width={1280} height={2120} fill={C.chart} />
        <rect data-band="ok" x={40} y={130} width={1000} height={1340} fill={C.chartSea} stroke={INK} strokeWidth={6} />
        {Array.from({length: 9}).map((_, k) => <line key={k} data-band="ok" x1={40} y1={320 + k * 128} x2={1040} y2={320 + k * 128} stroke={C.chartD} strokeWidth={2} opacity={0.7} />)}
        {Array.from({length: 8}).map((_, k) => <line key={`v${k}`} data-band="ok" x1={40 + k * 143} y1={320} x2={40 + k * 143} y2={1470} stroke={C.chartD} strokeWidth={2} opacity={0.7} />)}
        <path d={pathOf(CHUKOTKA) + ' Z'} fill={C.land} stroke={INK} strokeWidth={4} />
        <AlaskaOutline x={FIT.x} y={FIT.y} w={FIT.w} fill={C.land} stroke={INK} strokeWidth={4} shadow={6} shadowColor={C.landD} />
        {/* the Arctic Circle, a dashed line on the water, torn where the ribbon breaks it */}
        <path d={`M ${circleY(-180)[0]} ${circleY(-180)[1]} ${Array.from({length: 22}).map((_, k) => { const [x, y] = circleY(-180 + k * 2); return `L ${x} ${y}`; }).join(' ')}`}
          stroke={INK} strokeWidth={5} strokeDasharray="22 14" fill="none" />
        {tear > 0 && <g>{[-1, 1].map((s) => <path key={s} d={`M ${px + s * 10} ${py} q ${s * 20} ${-24 * tear} ${s * 40} ${-6 * tear}`} stroke={INK} strokeWidth={5} fill="none" />)}</g>}
        <Lab text="ARCTIC CIRCLE" x={circleY(-151)[0]} y={circleY(-151)[1] + 30} size={22} />
        <Lab text="CHUKCHI SEA" x={P(-166, 70.2)[0]} y={P(-166, 70.2)[1]} size={24} fill={C.chartSea} />
        <Lab text="BERING SEA" x={P(-175, 61.8)[0]} y={P(-175, 61.8)[1]} size={24} fill={C.chartSea} />
        <Lab text="ROUTE ILLUSTRATIVE" x={190} y={680} size={20} />
        <HeldTravel f={f} x={800} y={460} w={200} h={200} mode="sweep" seed={2}><g transform={`translate(900 560) rotate(${4 * Math.sin(f / 40)})`}>
          <circle r={78} fill={C.chart} stroke={INK} strokeWidth={5} />
          <path d="M 0 -70 L 16 0 L 0 70 L -16 0 Z" fill={VY.wing} stroke={INK} strokeWidth={4} />
          <path d="M -70 0 L 0 16 L 70 0 L 0 -16 Z" fill={C.chartD} stroke={INK} strokeWidth={4} />
          <text x={0} y={-90} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>N</text>
        </g></HeldTravel>
        {/* the route ribbon */}
        <path d={pathOf(ROUTE)} stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${routeLen * draw} ${routeLen}`} />
        <path d={pathOf(ROUTE)} stroke={VY.wing} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${routeLen * draw} ${routeLen}`} />
        {(() => { const u = clamp01(draw) * routeLen; let acc = 0; for (let i = 1; i < ROUTE.length; i++) { const [a0, a1] = P(...ROUTE[i - 1]); const [c0, c1] = P(...ROUTE[i]); const L = Math.hypot(c0 - a0, c1 - a1); if (acc + L >= u) { const t = (u - acc) / Math.max(1, L); return draw > 0.01 && draw < 0.999 ? <g><circle cx={lerp(a0, c0, t)} cy={lerp(a1, c1, t)} r={26} fill={VY.wing} opacity={0.3} /><circle cx={lerp(a0, c0, t)} cy={lerp(a1, c1, t)} r={13} fill={C.cream} stroke={INK} strokeWidth={4} /></g> : null; } acc += L; } return null; })()}
        {/* the Dutch Harbor pin */}
        <g>
          <circle cx={dhx} cy={dhy} r={16 + 8 * Math.abs(Math.sin(f / 8))} fill={VY.wing} opacity={0.3} />
          {[0, 8, 16].map((d) => { const t = clamp01((f - b(5) + 2 - d) / 22); return t > 0 && t < 1 ? <circle key={d} cx={dhx} cy={dhy} r={20 + 190 * t} fill="none" stroke={VY.wing} strokeWidth={8 * (1 - t)} /> : null; })}
          <circle cx={dhx} cy={dhy} r={12} fill={VY.wing} stroke={INK} strokeWidth={4} />
          <Lab text="DUTCH HARBOR, ALASKA" x={dhx + 40} y={dhy + 50} size={22} />
        </g>
        {/* the strait's two capes pulse */}
        {[[-168.1, 65.6], [-169.7, 66.05]].map(([lo, la], i) => {
          const [x, y] = P(lo, la);
          return <circle key={i} cx={x} cy={y} r={10 + 10 * win(f, b(6) - 4 + i * 6, b(6) + 16 + i * 6)} fill="none" stroke={INK} strokeWidth={3} />;
        })}
        {/* the pennant pops on the line */}
        {pen > 0 && (
          <g transform={`translate(${px} ${py}) scale(${pen})`}>
            <line x1={0} y1={0} x2={0} y2={-90} stroke={INK} strokeWidth={5} />
            <path d={`M 0 -90 L ${70 + 6 * Math.sin(f / 4)} -74 L 0 -56 Z`} fill={VY.wing} stroke={INK} strokeWidth={4} />
          </g>
        )}
        <rect data-band="ok" x={-100} y={1480} width={1280} height={460} fill={C.chartD} />
        {/* the chart table's near edge: a scale bar, brass dividers walking the route, a pencil */}
        <g data-band="ok">
          <rect x={80} y={1520} width={420} height={26} fill={C.chart} stroke={INK} strokeWidth={4} />
          {Array.from({length: 6}).map((_, k) => <rect key={k} x={80 + k * 70} y={1520} width={35} height={26} fill={k % 2 ? C.chart : INK} />)}
          <g transform={`translate(760 1600) rotate(${-20 + 14 * Math.sin(f / 22)})`}>
            <line x1={0} y1={0} x2={-60} y2={220} stroke="#B88A2E" strokeWidth={10} strokeLinecap="round" />
            <line x1={0} y1={0} x2={60} y2={220} stroke="#B88A2E" strokeWidth={10} strokeLinecap="round" />
            <circle r={18} fill="#D9A93E" stroke={INK} strokeWidth={4} />
          </g>
          <g transform="translate(300 1740) rotate(-12)">
            <rect x={-260} y={-14} width={480} height={28} rx={6} fill={C.tape} stroke={INK} strokeWidth={4} />
            <path d="M 220 -14 L 270 0 L 220 14 Z" fill={C.chart} stroke={INK} strokeWidth={4} />
          </g>
        </g>
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3 Port is far (b8 buoy, b9 arrow)
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const swing = ease(f, b(8) - 4, 18);
  const ext = easeIO(f, b(9) - 4, 40);
  const ext2 = easeIO(f, b(9) + 40, 50);
  const panX = lerp(560, 430, easeIO(f, b(9) + 20, 80));
  const rock = 9 * Math.sin(f / 12) + 6 * win(f, b(8) - 4, b(8) + 30) * Math.sin(f / 3);
  const bell = Math.sin(f / 3) * win(f, b(9), b(9) + 30) * 18;
  const len = 260 + 900 * ext + 700 * ext2;
  return (
    <Frame p={p} cam={(ff) => ({z: 1.06, fx: panX, fy: 960})}
      overlay={<>
        <Plate text="RETURN TO PORT" x={540} y={575} size={36} p={win(f, b(8) + 2, b(9) - 4)} />
        <Plate text="FROM THE CHUKCHI · PER SAILDRONE" displayLines={['FROM THE CHUKCHI', 'PER SAILDRONE']} x={540} y={680} p={win(f, b(9) + 4, 1e9)} />
      </>}>
      <SVG>
        <Sky f={f} seed={3} gaps={1} horizonY={880} />
        <Sea f={f} y={880} seed={3} />
        <Voyager f={f} x={860} y={1000} s={0.55} emotion="steady" cues={[b(9) + 10]} />
        {/* the buoy, cream and ink */}
        <HeldTravel f={f} x={380} y={820} w={360} h={440} mode="sweep" seed={3}><g transform={`translate(560 1160) rotate(${rock})`}>
          <path d="M -70 0 Q -80 70 0 80 Q 80 70 70 0 Z" fill={C.cream} stroke={INK} strokeWidth={6} />
          <rect x={-12} y={-300} width={24} height={300} fill={INK} />
          <g transform={`translate(0 -300) rotate(${bell})`}>
            <path d="M -26 0 Q -28 -40 0 -46 Q 28 -40 26 0 Z" fill="#C9A045" stroke={INK} strokeWidth={4} />
          </g>
          {/* the sign swings round on its post */}
          <g transform={`translate(0 -220) scale(${lerp(-1, 1, swing)} 1)`}>
            <rect x={-160} y={-44} width={320} height={88} rx={8} fill={C.cream} stroke={INK} strokeWidth={6} />
            <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK} opacity={swing > 0.4 ? 1 : 0}>RETURN TO PORT</text>
          </g>
        </g></HeldTravel>
        {/* the arrow telescopes off the left edge and keeps going */}
        <g transform={`translate(${560 - 160} ${1120})`}>
          {Array.from({length: 8}).map((_, k) => {
            const seg = clamp01((len - k * 230) / 230);
            return seg > 0 ? <rect key={k} x={-k * 230 - 230 * seg} y={-22} width={230 * seg} height={44} fill={k % 2 ? C.cream : '#E8DCC0'} stroke={INK} strokeWidth={5} /> : null;
          })}
          <path d={`M ${-len - 10} 0 l 60 -56 l 0 112 Z`} fill={C.cream} stroke={INK} strokeWidth={6} />
        </g>
        <NearSwell f={f} seed={3} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4 Long enough (b11 tag, b12 quote, b10 dusk sweep)
const QUOTE = ['"SUSTAINING A PRESENCE', 'LONG ENOUGH TO', 'UNDERSTAND', 'WHAT\'S HAPPENING"'];
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tag = ease(f, b(11), 16);
  const typed = lin(f, b(12) - 2, Math.max(20, p.dur - b(12) - 24));
  const dusk = Math.sin(Math.PI * clamp01((f - b(10) + 8) / 46));
  const trim = 0.5 + 0.5 * Math.sin(f / 26);
  const shadowX = ((f * 3.2) % 1600) - 400;
  const chars = QUOTE.join('').length;
  let left = Math.round(chars * typed);
  const rows = QUOTE.map((r) => { const t = r.slice(0, Math.max(0, left)); left -= r.length; return t; });
  return (
    <Frame p={p} cam={(ff) => ({z: lerp(1.18, 1.04, easeIO(ff, 0, p.dur)), fx: 540, fy: lerp(900, 980, easeIO(ff, 0, p.dur))})}
      overlay={<>
        <Plate text="MATT WOMBLE · SAILDRONE" x={540} y={1250} tone="dark" p={win(f, b(11) + 2, 1e9)} />
      </>}>
      <SVG>
        {/* high vantage: the sea fills the frame, a thin sky band at the top */}
        <Sky f={f} seed={4} gaps={1} horizonY={300} />
        <Sea f={f} y={300} seed={4} />
        {/* cloud shadows and sun gaps sweep over the sea */}
        <ellipse cx={shadowX} cy={900} rx={420} ry={180} fill={INK} opacity={0.1} style={{filter: 'blur(24px)'}} />
        <ellipse cx={shadowX - 700} cy={1250} rx={360} ry={150} fill={C.gap} opacity={0.22} style={{filter: 'blur(24px)'}} />
        <Voyager f={f} x={540} y={980} s={0.9} trim={trim} emotion="steady" swell={1.2} cues={[b(11), b(10)]} />
        {/* the log card types the quote */}
        <HeldProp f={f} px={540} py={1490} w={860} h={250} kind="hang" seed={4} sheen={0.14}>
          <g transform="translate(540 1490)">
            <rect x={-430} y={-12} width={860} height={250} rx={12} fill="#F3EBD6" stroke={INK} strokeWidth={6} data-band="ok" />
            {QUOTE.map((_, i) => <line key={i} x1={-400} y1={40 + i * 52} x2={400} y2={40 + i * 52} stroke="#D9CDB0" strokeWidth={2} data-band="ok" />)}
            {rows.map((r, i) => <text key={i} x={-400} y={32 + i * 52} fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>{r}</text>)}
          </g>
        </HeldProp>
        {/* the sky dims to dusk and lifts again */}
        <rect data-band="ok" x={-120} y={-60} width={1320} height={2000} fill="#2A2850" opacity={0.42 * dusk} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5 The ice edge (b13), the one full-sun frame
const Floe: React.FC<{x: number; y: number; w: number; f: number; seed: number; drift?: number}> = ({x, y, w, f, seed, drift = 0}) => {
  const pts = Array.from({length: 7}).map((_, k) => {
    const a = (k / 7) * Math.PI * 2;
    const r = w * (0.7 + 0.3 * h01(k, seed));
    return [x + drift + Math.cos(a) * r, y + Math.sin(a) * r * 0.28];
  });
  const d = 'M ' + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L ') + ' Z';
  return (
    <g>
      <path d={d} transform="translate(0 16)" fill={C.iceShade} stroke={INK} strokeWidth={4} />
      <path d={d} fill={C.ice} stroke={INK} strokeWidth={4} />
      <path d={`M ${pts[0][0]} ${pts[0][1]} L ${x + drift} ${y} L ${pts[2][0]} ${pts[2][1]} Z`} fill={C.iceShade} opacity={0.55} />
      <path d={`M ${pts[4][0]} ${pts[4][1]} L ${x + drift} ${y} L ${pts[5][0]} ${pts[5][1]} Z`} fill="#FFFFFF" opacity={0.7} />
      <path d={`M ${x + drift - w * 0.5} ${y - 4} L ${x + drift + w * 0.3} ${y - 10}`} stroke="#fff" strokeWidth={5} opacity={0.8} />
      <ellipse cx={x + drift + w * 0.2} cy={y + 30} rx={w * 0.6} ry={10} fill={INK} opacity={0.2} />
    </g>
  );
};
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const part = easeIO(f, b(13) - 2, 30);
  const lift = ease(f, b(13) + 14, 16);
  return (
    <Frame p={p} z0={1.02} z1={1.1} grade={{bloom: 0.1, warmth: 0.08}}
      overlay={<Plate text="AT THE ICE EDGE" x={540} y={600} size={40} p={win(f, b(13) + 2, 1e9)} />}>
      <SVG>
        <Sky f={f} seed={5} gaps={1.6} horizonY={860} />
        <circle cx={860} cy={240} r={70} fill="#FFF6D8" opacity={0.9} />
        <Sea f={f} y={860} seed={5} flat={0.8} />
        <Floe x={200} y={900} w={260} f={f} seed={1} />
        <Floe x={900} y={920} w={300} f={f} seed={2} />
        <HeldTravel f={f} x={-200} y={1120} w={700} h={160} mode="sweep" seed={5}><Floe x={160} y={1180} w={300} f={f} seed={3} drift={-170 * part} /></HeldTravel>
        <Floe x={880} y={1220} w={280} f={f} seed={4} drift={170 * part} />
        <IdleFigure f={f} x={600} footY={1290} h={160} seed={5} cues={[b(13) + 14]}>
          <g transform={`translate(0 ${90 * (1 - lift)})`}><RingedSeal f={f} x={600} y={1260} scale={0.7} lift={lift} emotion="curious" look={-0.5} /></g>
        </IdleFigure>
        <Voyager f={f} x={500} y={1080} s={0.82} emotion="curious" swell={0.35} cues={[b(13)]} look={0.4} />
        <Floe x={540} y={1520} w={420} f={f} seed={5} drift={-20 * part} />
      </SVG>
    </Frame>
  );
};

/** a glaucous-winged gull side-on, wings in a flapping M, white head and body, grey mantle, yellow bill with a red spot */
const Gull: React.FC<{f: number; s?: number}> = ({f, s = 1}) => {
  const flap = Math.sin(f / 2.2);
  return (
    <g transform={`scale(${s})`}>
      <path d={`M -10 -6 Q -50 ${-40 - 30 * flap} -96 ${-20 - 40 * flap} Q -60 ${-14 - 10 * flap} -20 4 Z`} fill="#B9C3C8" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M -88 ${-22 - 38 * flap} L -96 ${-20 - 40 * flap} L -84 ${-14 - 34 * flap}`} fill="none" stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={0} rx={38} ry={16} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
      <path d="M -34 6 Q 0 18 34 6 Q 10 12 -34 6 Z" fill="#C9D2D6" />
      <path d="M -30 -6 Q 0 -12 28 -8" stroke="#8E9AA0" strokeWidth={6} fill="none" opacity={0.8} />
      <path d="M -36 2 L -58 -8 L -54 10 Z" fill="#E6EAEC" stroke={INK} strokeWidth={3} />
      <circle cx={32} cy={-12} r={13} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
      <circle cx={36} cy={-15} r={2.6} fill={INK} />
      <path d="M 43 -12 L 62 -9 L 44 -5 Z" fill="#F2C230" stroke={INK} strokeWidth={2.5} />
      <circle cx={55} cy={-8} r={2} fill="#C8243B" />
      <path d={`M 4 4 Q 40 ${-30 - 34 * flap} 70 ${-40 - 44 * flap} Q 44 ${-12 - 14 * flap} 14 10 Z`} fill="#A7B2B8" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
    </g>
  );
};

// ------------------------------------------------------------------ S6 The gust (b14 heel + rehook, b15 puffin)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const hit = f - b(14);
  const heel = hit < 0 ? 0 : -24 * Math.exp(-hit / 14) * Math.cos(hit / 5.2);
  const puffT = lin(f, b(15) - 30, 70);
  return (
    <Frame p={p} z0={1.04} z1={1.1} grade={{vignette: 0.32}}
      overlay={<>
        <Plate text="GUSTS OF 30 KNOTS" x={540} y={590} size={42} p={win(f, b(14) + 2, 1e9)} />
        <Plate text="OPEN WATER" x={820} y={680} size={26} tone="dark" p={win(f, b(15) + 2, 1e9)} />
      </>}>
      <SVG>
        <Sky f={f * 2.2} seed={6} dark={1} gaps={0} horizonY={880} />
        <Sea f={f * 1.6} y={880} seed={6} dark={1} />
        {Array.from({length: 22}).map((_, k) => {
          const x = ((h01(k, 6) * 1400 - f * (34 + 10 * h01(k, 2))) % 1400 + 1400) % 1400 - 160;
          const y = 300 + h01(k, 8) * 1100;
          return <line key={k} x1={x} y1={y} x2={x + 150 + 80 * h01(k, 3)} y2={y - 14} stroke={C.foam} strokeWidth={3} opacity={0.6} strokeLinecap="round" />;
        })}
        <Voyager f={f} x={560} y={1060} s={0.95} cues={[b(15)]} heel={heel} emotion={hit > 0 && hit < 30 ? 'strain' : 'determined'} swell={1.6} />
        {Array.from({length: 10}).map((_, k) => {
          const t = clamp01((hit - k) / 18);
          return t > 0 && t < 1 ? <circle key={k} cx={820 - 260 * t + 20 * k} cy={1040 - 120 * Math.sin(Math.PI * t) - 6 * k} r={8 + 4 * h01(k, 1)} fill={C.foam} stroke={INK} strokeWidth={2} /> : null;
        })}
        <g transform={`translate(${lerp(1180, -160, puffT)} ${505 + 18 * Math.sin(puffT * 6)}) rotate(${-15 + 25 * Math.sin(puffT * 5)})`}>
          <Gull f={f} s={1.3} />
        </g>
        <NearSwell f={f * 1.6} seed={6} tone="#183A3C" />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7 Holding station, the waterline cutaway (b16 winch, b17 prop)
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const WL = 640;
  const pay = easeIO(f, b(16), 70);
  const crane = easeIO(f, b(16) + 6, 90);
  const depth = 110 + 290 * pay;
  const settle = pay >= 1 ? 4 * Math.exp(-(f - b(16) - 70) / 10) * Math.sin((f - b(16) - 70) / 3) : 0;
  const kelpX = 1200 - ((f * 3.4) % 1500);
  const wash = clamp01((f - b(17) + 10) / 12);
  return (
    <Frame p={p} cam={(ff) => ({z: 1.12, fx: 540, fy: lerp(860, 960, crane)})} bg={C.petrol}
      overlay={<>
        <Plate text="OCEAN SENSOR · POWERED WINCH" displayLines={['OCEAN SENSOR', 'POWERED WINCH']} x={540} y={600} p={win(f, b(16) + 4, b(17) - 2)} />
        <Plate text="HOLDS STATION" x={540} y={730} size={40} tone="orange" p={win(f, b(17) + 2, 1e9)} />
      </>}>
      <SVG>
        <Sky f={f} seed={7} gaps={0.8} horizonY={WL - 20} />
        <defs>
          <linearGradient id="col7" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={C.glass} /><stop offset="1" stopColor={C.petrol} />
          </linearGradient>
        </defs>
        <rect data-band="ok" x={-120} y={WL} width={1320} height={1400} fill="url(#col7)" />
        {Array.from({length: 40}).map((_, k) => (
          <circle key={k} data-band="ok" cx={h01(k, 7) * 1080} cy={WL + 40 + ((h01(k, 9) * 1300 - f * (0.6 + h01(k, 3))) % 1300 + 1300) % 1300} r={2 + 3 * h01(k, 5)} fill={C.foam} opacity={0.35} />
        ))}
        {/* the kelp frond drifts past on the current while the sensor stays registered */}
        <g transform={`translate(${kelpX} ${WL + 520})`}>
          <path d="M 0 0 q 30 -60 0 -120 q -30 -60 10 -140" stroke={C.kelpD} strokeWidth={10} fill="none" />
          {Array.from({length: 5}).map((_, k) => <path key={k} d={`M ${(k % 2 ? 6 : -6)} ${-30 - k * 50} q ${k % 2 ? 40 : -40} -10 ${k % 2 ? 60 : -60} 14 q ${k % 2 ? -30 : 30} 10 ${k % 2 ? -60 : 60} -14 Z`} fill={C.kelp} stroke={INK} strokeWidth={3} />)}
        </g>
        {/* the boat at the surface, its hull cut by the waterline */}
        <Voyager f={f} x={600} y={WL - 6} s={1.0} cues={[b(16), b(17)]} hold={wash} winch={1} depth={depth + settle} probe={false} emotion="calm" swell={0.3} />
        <line x1={600 - 230 - 44} y1={WL - 60} x2={600 - 230 - 44} y2={WL + 30 + depth + settle} stroke={INK} strokeWidth={4} />
        <HeldTravel f={f} x={250} y={WL + 30 + depth} w={150} h={210} mode="sweep" seed={7}><CTDProbe x={600 - 274} y={WL + 30 + depth + settle} s={1.1} f={f * 0.2} glow={pay} label="CTD" /></HeldTravel>
        {/* the surface line across the frame */}
        <path data-band="ok" d={`M -120 ${WL} ${Array.from({length: 14}).map((_, k) => `Q ${-60 + k * 100} ${WL - 10 * Math.sin(f / 9 + k)} ${-20 + k * 100} ${WL}`).join(' ')}`} stroke={C.foam} strokeWidth={6} fill="none" />
        {wash > 0 && Array.from({length: 5}).map((_, k) => {
          const ph = ((f * 1.4 + k * 18) % 90) / 90;
          return <ellipse key={k} cx={240 - 40 * ph} cy={WL} rx={30 + 160 * ph} ry={6 + 20 * ph} fill="none" stroke={C.foam} strokeWidth={4} opacity={(1 - ph) * wash} />;
        })}
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S8 Not yet reported (b18 case, b19 tag)
const S8: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const rise = easeIO(f, 0, 26);
  const tagT = f - b(19);
  const tagY = tagT < 0 ? -200 : -200 * Math.exp(-tagT / 5) * Math.cos(tagT / 3);
  const swing = tagT < 0 ? 0 : 14 * Math.exp(-tagT / 22) * Math.sin(tagT / 6);
  return (
    <Frame p={p} z0={1.02} z1={1.08} grade={{bloom: 0.08, warmth: 0.05}}
      overlay={<>
        <Plate text="PER SAILDRONE" x={540} y={590} p={win(f, b(18) + 2, 1e9)} />
        <Plate text="NO RESULTS PUBLISHED YET" x={540} y={680} size={38} p={win(f, b(19) + 6, 1e9)} />
      </>}>
      <SVG>
        <Sky f={f} seed={8} gaps={1.4} horizonY={780} />
        <Sea f={f} y={780} seed={8} />
        {/* the deck in close-up: blue-steel planking with hatches and the wing's foot */}
        <g transform={`translate(0 ${lerp(500, 0, rise)})`}>
          <path data-band="ok" d="M -120 1010 L 1200 950 L 1200 2000 L -120 2000 Z" fill={VY.hull} stroke={INK} strokeWidth={6} />
          <path data-band="ok" d="M -120 1010 L 1200 950 L 1200 980 L -120 1040 Z" fill={VY.deck} stroke={INK} strokeWidth={4} />
          {Array.from({length: 8}).map((_, k) => <line key={k} data-band="ok" x1={-120 + k * 180} y1={1040 - k * 8} x2={-200 + k * 200} y2={2000} stroke={VY.hullD} strokeWidth={4} />)}
          {Array.from({length: 24}).map((_, k) => <path key={`gr${k}`} data-band="ok" d={`M ${-80 + (k % 8) * 180 + 30} ${1180 + Math.floor(k / 8) * 230} q 20 30 10 70`} stroke={VY.hullL} strokeWidth={3} fill="none" opacity={0.5} />)}
          <ellipse data-band="ok" cx={470} cy={1340} rx={360} ry={60} fill="#9FB3C0" opacity={0.25 + 0.1 * Math.sin(f / 9)} />
          <defs><linearGradient id="foot8" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={VY.wingD} /><stop offset="0.3" stopColor={VY.wing} /><stop offset="0.6" stopColor={VY.wingL} /><stop offset="1" stopColor={VY.wingD} /></linearGradient></defs>
          <path d="M 640 960 L 1180 900 L 1180 1060 L 560 1080 Z" fill={INK} opacity={0.22} />
          <path d="M 870 200 Q 845 600 862 930 L 1048 920 Q 1070 600 1010 200 Q 940 170 870 200 Z" fill="url(#foot8)" stroke={INK} strokeWidth={7} />
          {[380, 560, 740].map((y) => <path key={y} d={`M ${858 - (y - 380) * 0.01} ${y} Q 950 ${y + 14} ${1036 + (y - 380) * 0.02} ${y}`} stroke={VY.wingD} strokeWidth={4} fill="none" />)}
          <rect x={840} y={918} width={230} height={52} rx={10} fill={VY.steel} stroke={INK} strokeWidth={6} />
          {[870, 920, 990, 1040].map((x) => <circle key={x} cx={x} cy={944} r={7} fill={VY.steelD} stroke={INK} strokeWidth={2.5} />)}
          {/* the case, bolted into a hatch, clasp shut */}
          <HeldProp f={f} px={470} py={1240} w={420} h={260} seed={8} kind="rest" sheen={0.16}>
            <g>
              <rect x={240} y={1220} width={460} height={40} rx={6} fill={VY.hullD} stroke={INK} strokeWidth={5} />
              <rect x={260} y={980} width={420} height={250} rx={18} fill={C.case} stroke={INK} strokeWidth={7} />
              <rect x={276} y={994} width={388} height={40} rx={12} fill={C.caseL} />
              <path d="M 260 1040 L 680 1040" stroke={INK} strokeWidth={5} />
              {[290, 650].map((x) => <circle key={x} cx={x} cy={1240} r={10} fill={VY.steel} stroke={INK} strokeWidth={3} />)}
              <rect x={440} y={1020} width={60} height={46} rx={6} fill={VY.steel} stroke={INK} strokeWidth={5} />
              <rect x={458} y={1036} width={24} height={14} rx={3} fill={INK} />
              {Array.from({length: 6}).map((_, k) => { const cx = 300 + h01(k, 8) * 360, cy = 1050 + ((h01(k, 9) * 150 + f * 0.9 * (1 + h01(k, 2))) % 170); return <g key={k}><path d={`M ${cx} ${cy - 9} Q ${cx + 6} ${cy} ${cx} ${cy + 5} Q ${cx - 6} ${cy} ${cx} ${cy - 9} Z`} fill="#CFE3EA" opacity={0.75} /><circle cx={cx - 1.5} cy={cy - 1} r={1.6} fill="#fff" /></g>; })}
            </g>
          </HeldProp>
          <ContactShadow cx={470} cy={1262} rx={250} ry={14} opacity={0.35} />
          {/* the cream tag drops on its string from the clasp and swings */}
          <g transform={`translate(470 1066) rotate(${swing})`}>
            <line x1={0} y1={0} x2={0} y2={60 + Math.max(0, -tagY * 0)} stroke={INK} strokeWidth={3} />
            <g transform={`translate(0 ${60 + Math.min(0, tagY)})`} opacity={tagT < 0 ? 0 : 1}>
              <rect x={-120} y={0} width={240} height={70} rx={8} fill={C.cream} stroke={INK} strokeWidth={4} />
              <circle cx={-96} cy={35} r={7} fill="none" stroke={INK} strokeWidth={3} />
              <text x={10} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>NO RESULTS</text>
              <text x={10} y={54} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>PUBLISHED YET</text>
            </g>
          </g>
          <g transform="translate(150 1060)">
            <circle r={22} fill={VY.steel} stroke={INK} strokeWidth={4.5} />
            <circle r={15} fill="#F6F3EA" stroke={INK} strokeWidth={2.5} />
            <ellipse cx={4} cy={2} rx={7.5} ry={(f % 97) < 4 ? 1 : 8.5} fill={INK} />
          </g>
        </g>
        {/* a wave slaps up over the deck edge on the case beat */}
        {(() => { const t = clamp01((f - b(18) + 2) / 26); return t > 0 && t < 1 ? (
          <path d={`M -120 ${1040 - 260 * Math.sin(Math.PI * t)} Q 200 ${960 - 320 * Math.sin(Math.PI * t)} 520 ${1020 - 200 * Math.sin(Math.PI * t)} Q 760 ${1060 - 120 * Math.sin(Math.PI * t)} 1200 ${1000} L 1200 1080 L -120 1100 Z`}
            fill={C.foam} stroke={INK} strokeWidth={4} opacity={0.85 * Math.sin(Math.PI * t)} />) : null; })()}
        {/* the water surface slides down past the lens as the camera rises out of it */}
        <rect data-band="ok" x={-120} y={lerp(-60, 2000, rise)} width={1320} height={2000} fill={C.glass} opacity={1 - rise} />
      </SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S9 Three months (b20 the boat at work under a full moon, b21 the moon glade)
// A scene from the three months, never a claim about where the boat is now: no dock, no waiting figure, no tally.
const S9: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const HZ = 860;
  const glade = easeIO(f, b(21) - 4, 18);
  const fade = clamp01((f - b(21) - 40) / 50);
  const cloudOff = easeIO(f, b(20) - 6, 26);
  // the chart ribbon's polyline, laid flat on the swell in perspective behind the boat
  const raw = ROUTE.slice(0, 10).map(([lo, la]) => P(lo, la));
  const minY = Math.min(...raw.map((q) => q[1])), maxY = Math.max(...raw.map((q) => q[1]));
  const pts = raw.map(([x, y]) => {
    const t = (maxY - y) / Math.max(1, maxY - minY); // 0 near, 1 far
    const yy = lerp(1290, HZ + 20, Math.pow(t, 0.8));
    const sc = lerp(1.6, 0.35, t);
    return [760 + (x - raw[0][0]) * sc * 1.3, yy] as [number, number];
  });
  const segs = pts.slice(1).map((q, i) => [pts[i], q] as [[number, number], [number, number]]);
  const kink = [720 + (pts[6][0] - 720) * 3.2, pts[6][1]] as [number, number];
  return (
    <Frame p={p} z0={1.0} z1={1.07} bg={C.night} grade={{vignette: 0.26, warmth: 0.0, bloom: 0.08}}
      overlay={<>
        <Plate text="3 MONTHS OUT OF DUTCH HARBOR" x={540} y={565} size={38} p={win(f, b(20) + 4, 1e9)} />
        <Plate text="NO ONE ABOARD" x={540} y={650} size={36} p={win(f, b(21) + 2, 1e9)} />
      </>}>
      <SVG>
        <rect data-band="ok" x={-120} y={-60} width={1320} height={HZ + 80} fill={C.night} />
        {Array.from({length: 46}).map((_, k) => <circle key={k} cx={h01(k, 9) * 1080} cy={30 + h01(k, 11) * 760} r={1.5 + 1.6 * h01(k, 4)} fill={C.moon} opacity={0.3 + 0.3 * Math.sin(f / 10 + k)} />)}
        <circle cx={880} cy={470} r={80 + 200 * win(f, b(21) - 4, b(21) + 40)} fill={C.moon} opacity={0.14 * win(f, b(21) - 4, b(21) + 40)} />
        <Moon x={880} y={470} r={74} phase={1} f={f} />
        <path d={`M ${640 + 620 * cloudOff} 540 q 90 -120 250 -50 q 110 -100 250 0 q 90 20 80 80 L ${640 + 620 * cloudOff} 580 Z`} fill="#33485C" stroke={INK} strokeWidth={4} />
        <rect data-band="ok" x={-120} y={HZ} width={1320} height={1200} fill={C.nightL} />
        {Array.from({length: 12}).map((_, k) => {
          const yy = HZ + 14 + Math.pow(k / 12, 1.6) * 1100;
          return <path key={k} data-band="ok" d={`M -160 ${yy} q 160 ${-6 - k} 320 0 t 320 0 t 320 0 t 320 0 t 320 0`} stroke="#3E5A70" strokeWidth={2 + k * 0.4} fill="none" transform={`translate(${-((f * (0.6 + k * 0.12)) % 320)} 0)`} />;
        })}
        {Array.from({length: 22}).map((_, k) => { const ph = ((f * 1.3 + k * 17) % 60) / 60; return <rect key={`lg${k}`} x={h01(k, 21) * 1080} y={1500 + h01(k, 23) * 380} width={30 + 40 * h01(k, 5)} height={5} rx={2.5} fill={C.moon} opacity={0.35 * Math.sin(Math.PI * ph)} data-band="ok" />; })}
        {/* the moon's own column on the water under it */}
        {Array.from({length: 10}).map((_, k) => <rect key={`mc${k}`} x={730 + 20 * Math.sin(f / 7 + k)} y={HZ + 20 + k * 40} width={60 - k * 3} height={6} rx={3} fill={C.moon} opacity={0.35} />)}
        {/* the glade: broken cream-silver dashes laid along the route, a kink where the pennant broke the Circle, dissolving into the swell */}
        {(() => {
          const gp = pts.map(([x, y]) => [720 + (x - 720) * 3.2, y] as [number, number]);
          const d = 'M ' + gp.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
          let L = 0; for (let i = 1; i < gp.length; i++) L += Math.hypot(gp[i][0] - gp[i - 1][0], gp[i][1] - gp[i - 1][1]);
          return (
            <g opacity={1 - fade}>
              <path d={d} stroke={C.moon} strokeWidth={46} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.35} strokeDasharray={`${L * glade} ${L}`} />
              <path d={d} stroke={C.moon} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${Math.max(1, L * glade)} ${L}`} />
              <path d={d} stroke={C.night} strokeWidth={12} fill="none" strokeDasharray={`10 34`} strokeDashoffset={-f * 2} opacity={0.8 * Math.min(1, glade * 3)} />
            </g>
          );
        })()}
        {glade > 0.6 && <circle cx={kink[0]} cy={kink[1]} r={8 + 20 * win(f, b(21) + 10, b(21) + 50)} fill="none" stroke={C.moon} strokeWidth={4} opacity={0.8 * (1 - fade)} />}
        {/* the boat at work under the full moon, winch line down, prop wash churning */}
        <HeldProp f={f} px={330} py={1180} w={460} h={480} kind="float" seed={9} sheen={0}><Voyager f={f} x={330} y={1180} s={0.82} hold={1} emotion="calm" cues={[b(20), b(21)]} swell={0.8} trim={0.7 * Math.sin(Math.PI * clamp01((f - b(20) + 2) / 26))} heel={-10 * Math.sin(Math.PI * clamp01((f - b(20) + 2) / 26))} /></HeldProp>
        {(() => { const t = clamp01((f - b(20) + 4) / 36); return t > 0 && t < 1 ? <path d={`M ${-400 + 1700 * t} 1320 q 180 -190 400 -40 q 120 60 300 50 L ${-400 + 1700 * t + 700} 1380 L ${-400 + 1700 * t} 1380 Z`} fill="#4A6680" stroke={INK} strokeWidth={5} opacity={Math.sin(Math.PI * t)} /> : null; })()}
        <NearSwell f={f} seed={9} tone="#1C3044" />
      </SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9];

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

export const ep1203Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1203Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1203: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 9.87, 19.27, 24.43, 32.67, 35.13, 38.63, 44.03, 50.83, 57.36].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.horizon}}>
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
