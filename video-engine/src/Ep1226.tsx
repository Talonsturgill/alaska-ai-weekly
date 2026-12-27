import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer} from './lib/lighting';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure, StrikeProp, strike} from './lib/figureidle';
import {plateSeq} from './lib/plateseq';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Dotty} from './lib/permit';
import {Odometer} from './lib/sonar';
import {AlaskaOutline, akProject} from './lib/akgeo';
import {WatchBox} from './lib/watchbox';
import {IDS} from './Ep1226Ids';

// Still in the Box, 2026-12-26. art_direction.json rev 3. A preliminary $245,477 Rural Health Transformation PLANNING award
// (state file row BP2F-PL-069, notified December 22nd) to OpiAID, a North Carolina tech company, to plan with Ketchikan Indian
// Community, a tribal government. No patients are enrolled (c14). The company's 2025 watch-to-dashboard claim (c15) stays in a
// sealed box behind a divider. KIC is a tribal government: no Native iconography, no characterization of the partner, the
// faced characters are the planning form (Dotty) and the product box (WatchBox) only. Company always on the RIGHT.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  rain: '#B9CDC9', rainD: '#8FA9A4', cedar: '#7A5C44', cedarL: '#9A7A5E', cedarD: '#563F2E', water: '#3E5A55', waterL: '#5D7C76',
  lichen: '#6C8A3E', lichenL: '#8FAE5A', orange: '#F7913A', orangeD: '#C8661A', aqua: '#C8F1EA', ink: '#14201E', paper: '#F6F1E4',
  paperD: '#DDD3BE', lamp: '#FFC98A', lamp2: '#FFD39A', panel: '#C9CFD1', panelD: '#A5ADB0', sage: '#9DB09A', sageD: '#73866F',
  brass: '#C9A45A', brassD: '#8F7136', grey: '#9AA3A3', breakSky: '#F3F6EC',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));
const drop = (f: number, a: number, d = 10) => 1 - ease(f, a, d);

/** a soft light or mist pool: a radial gradient with a full falloff, never a hard-edged ellipse */
const SoftPool: React.FC<{id: string; cx: number; cy: number; rx: number; ry: number; color: string; a: number}> = ({id, cx, cy, rx, ry, color, a}) => (
  <g>
    <defs><radialGradient id={id} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={color} stopOpacity={a} /><stop offset="0.5" stopColor={color} stopOpacity={a * 0.45} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient></defs>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
  </g>
);

/** the painted map's deckled paper edge lying on the cedar desk, at y, toward dir (-1 up, 1 down) */
const MapEdge: React.FC<{y: number; dir: number}> = ({y, dir}) => {
  const edgeD = Array.from({length: 23}).map((_, i) => `${-60 + i * 55},${y + dir * (6 * Math.sin(i * 1.7) + 4 * Math.sin(i * 3.1))}`).join(' L');
  const far = dir < 0 ? -400 : 2400;
  return <g>
    <path d={`M-60,${far} L${edgeD} L1150,${far} Z`} fill={C.cedar} />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-60,${y + dir * (40 + i * 52)} q600,${dir * (14 - i * 5)} 1220,0`} stroke={C.cedarD} strokeWidth={3} fill="none" opacity={0.55} />)}
    <path d={`M${edgeD}`} stroke={C.paperD} strokeWidth={10} fill="none" />
    <path d={`M${edgeD}`} stroke={INK} strokeWidth={4} fill="none" transform={`translate(0 ${dir * 6})`} opacity={0.6} />
  </g>;
};

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: cedar-black at 92 percent, a 1.5 px paper border, paper mono type, sized to its string by arithmetic. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; tone?: 'ink' | 'orange'}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020, tone = 'ink'}) => {
  const ls = displayLines ?? [text ?? ''];
  const w = Math.min(maxW, Math.max(...ls.map((l) => monoW(l, size))) + 56);
  const h = ls.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(ls.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  const fr = useCurrentFrame();
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const sc = (0.88 + 0.12 * Math.min(1, k * 1.15)) * (1 + 0.01 * Math.sin(fr / 11 + x * 0.01));
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={tone === 'orange' ? C.orangeD : INK} fillOpacity={0.92} stroke={C.paper} strokeWidth={1.5} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={C.paper}>{l}</text>
      ))}
    </g>
  );
};

type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam: Cam; overlay?: React.ReactNode; bg?: string; warm?: number; children: React.ReactNode}> = ({p, cam, overlay, bg = C.rainD, warm = 0.06, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const zz = Math.max(0.2, cam.z);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - cam.fx * zz}px, ${960 - cam.fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        <SVG>
          <HeldTravel f={p.f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={p.from}>{children}</HeldTravel>
        </SVG>
      </div>
      <GradeLayer f={p.f} bloom={0.15} vignette={0.45} grain={0.05} warmth={warm} />
      {overlay && <SVG>{overlay}</SVG>}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ shared set pieces
/** the near desk under the caption: a mug with its steam, a pencil and a paperclip, moved per shot */
const NearDesk: React.FC<{f: number; variant: number}> = ({f, variant}) => (
  <g>
      {/* the near desk under the caption: a mug with its steam, a pencil and a paperclip, moved per shot */}
      <g transform={`translate(${variant ? 820 : 180} 1640)`}>
        <ellipse cx={0} cy={96} rx={120} ry={26} fill="#000" opacity={0.3} />
        <path d="M-90,-40 L-80,90 Q0,112 80,90 L90,-40 Z" fill="#C7D3CF" stroke={INK} strokeWidth={6} />
        <ellipse cx={0} cy={-40} rx={90} ry={22} fill="#5A3B26" stroke={INK} strokeWidth={6} />
        <path d="M88,-10 q60,0 50,50 q-8,36 -56,30" fill="none" stroke={INK} strokeWidth={14} />
        {[0, 1, 2].map((i) => <path key={i} d={`M${-30 + i * 30},-70 q${16 * Math.sin(f / 14 + i)},-40 0,-80 q${-16 * Math.sin(f / 17 + i)},-40 0,-80`} stroke="#EAF3F1" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.35 + 0.15 * Math.sin(f / 11 + i)} />)}
      </g>
      <g transform={`translate(${variant ? 260 : 700} ${variant ? 1790 : 1760}) rotate(${variant ? 8 : -12})`}>
        <ellipse cx={20} cy={22} rx={190} ry={12} fill="#000" opacity={0.25} />
        <rect x={-170} y={-14} width={300} height={28} rx={6} fill={C.brass} stroke={INK} strokeWidth={5} />
        <rect x={110} y={-14} width={34} height={28} fill={C.orange} stroke={INK} strokeWidth={5} />
        <path d="M-170,-14 L-216,0 L-170,14 Z" fill={C.paperD} stroke={INK} strokeWidth={4} />
      </g>
      <path d={`M${variant ? 560 : 420},1580 l0,50 a12,12 0 0 0 24,0 l0,-42 a8,8 0 0 0 -16,0 l0,36`} stroke={C.grey} strokeWidth={5} fill="none" transform={`rotate(${variant ? -60 : 40} ${variant ? 570 : 430} 1600)`} />
  </g>
);

/** the rain-window desk: a window with streaking rain and a hemlock silhouette, a cedar table, a warm lamp pool */
const RainDesk: React.FC<{f: number; deskY?: number; lamp?: string; breakK?: number; rain?: number; variant?: number}> = ({f, deskY = 1180, lamp = C.lamp, breakK = 0, rain = 1, variant = -1}) => (
  <g>
    <defs>
      <linearGradient id="rdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.rain} /><stop offset="1" stopColor={C.rainD} /></linearGradient>
      <radialGradient id="rdLamp" cx="0.2" cy="0.1" r="0.9"><stop offset="0" stopColor={lamp} stopOpacity={0.75} /><stop offset="1" stopColor={lamp} stopOpacity={0} /></radialGradient>
      <linearGradient id="rdTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.cedarL} /><stop offset="1" stopColor={C.cedarD} /></linearGradient>
    </defs>
    <rect x={-200} y={-200} width={1480} height={deskY + 200} fill="#5F6B68" />
    <rect x={60} y={160} width={960} height={deskY - 260} rx={8} fill="url(#rdSky)" stroke={INK} strokeWidth={10} />
    {breakK > 0 && <g>
      <defs><radialGradient id="rdBreak" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={C.breakSky} stopOpacity={0.85} /><stop offset="0.55" stopColor={C.breakSky} stopOpacity={0.4} /><stop offset="1" stopColor={C.breakSky} stopOpacity={0} /></radialGradient>
        <clipPath id="rdWin"><rect x={65} y={165} width={950} height={deskY - 270} rx={6} /></clipPath></defs>
      <ellipse cx={700} cy={330} rx={520 * breakK} ry={230 * breakK} fill="url(#rdBreak)" opacity={breakK} clipPath="url(#rdWin)" />
    </g>}
    <path d="M60,880 L180,620 L260,760 L360,560 L470,780 L560,640 L700,820 L820,600 L1020,860 L1020,920 L60,920 Z" fill={C.waterL} opacity={0.55} />
    {[160, 300, 820, 940].map((tx, i) => (
      <path key={i} d={`M${tx},${deskY - 100} l-50,0 l50,-120 l-40,0 l40,-110 l-30,0 l30,-110 l30,110 l-30,0 l40,110 l-40,0 l50,120 Z`} fill="#3F5650" opacity={0.75} />
    ))}
    <line x1={540} y1={160} x2={540} y2={deskY - 100} stroke={INK} strokeWidth={10} />
    {Array.from({length: 26}).map((_, i) => {
      const x = 80 + ((i * 137) % 920), sp = 4 + (i % 5);
      const y = 170 + (((f * sp + i * 97) % (deskY - 300)));
      return <line key={i} x1={x} y1={y} x2={x - 2} y2={y + 26 + (i % 3) * 10} stroke="#EAF3F1" strokeWidth={2.5} opacity={0.45 * rain} strokeLinecap="round" />;
    })}
    <rect x={-200} y={deskY - 40} width={1480} height={1000} fill="url(#rdTable)" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-200,${deskY + 30 + i * 70} q600,${18 - i * 6} 1480,0`} stroke={C.cedarD} strokeWidth={3} fill="none" opacity={0.5} />)}
    {variant >= 0 && <NearDesk f={f} variant={variant} />}
    <rect x={-200} y={-200} width={1480} height={2400} fill="url(#rdLamp)" /> {/* caption-band-ok */}
  </g>
);

/** the c4 award card, the state's file row (c4's approved string, split into its two printed rows). `blank` shows the device
 *  line, empty, `glow` lifts the figure, `muted` dims the dashed blank once the question stamp sits on it */
const C4_ROW = '$245,477 · OPIAID · PRELIMINARY';
const [C4_FIG, C4_SUB] = [C4_ROW.split(' · ')[0], C4_ROW.split(' · ').slice(1).join(' · ')];
const AwardCard: React.FC<{x: number; y: number; s?: number; rot?: number; glow?: number; blank?: number; muted?: number}> = ({x, y, s = 1, rot = 0, glow = 0, blank = 0, muted = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-194} y={-110} width={400} height={260} rx={10} fill="#000" opacity={0.3} />
    <rect x={-200} y={-120} width={400} height={260} rx={10} fill={C.paper} stroke={INK} strokeWidth={5} />
    <rect x={-188} y={-108} width={376} height={236} rx={6} fill="none" stroke={C.water} strokeWidth={2.5} />
    <rect x={-188} y={-108} width={376} height={34} fill={C.lichen} opacity={0.9} />
    <text x={0} y={-83} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={C.paper} letterSpacing={2}>RHTP YEAR 2</text>
    {glow > 0 && <SoftPool id="acGlow" cx={0} cy={-8} rx={210} ry={50} color={C.lamp2} a={0.75 * glow} />}
    <text x={0} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={62} fill={INK}>{C4_FIG}</text>
    <text x={0} y={44} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={C.water} letterSpacing={1.5}>{C4_SUB}</text>
    {blank > 0 && <g opacity={blank}>
      <text x={-170} y={112} fontFamily={MONO} fontWeight={800} fontSize={20} fill={C.water}>DEVICE</text>
      <line x1={-80} y1={114} x2={170} y2={114} stroke={INK} strokeWidth={3} strokeDasharray="10 8" opacity={1 - 0.5 * muted} />
    </g>}
  </g>
);

/** the grey panel the box lives in, right of the ink divider */
const BoxPanel: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <g>
    <rect x={x + 8} y={y + 10} width={w} height={h} rx={14} fill="#000" opacity={0.25} />
    <rect x={x} y={y} width={w} height={h} rx={14} fill={C.panel} stroke={INK} strokeWidth={5} />
    <rect x={x + 14} y={y + 14} width={w - 28} height={h - 28} rx={10} fill="none" stroke={C.panelD} strokeWidth={3} />
  </g>
);

const Divider: React.FC<{x: number; y0: number; y1: number; shiver?: number}> = ({x, y0, y1, shiver = 0}) => (
  <g transform={`translate(${shiver} 0)`}>
    <rect x={x - 14} y={y0} width={28} height={y1 - y0} rx={6} fill={INK} />
    <rect x={x - 8} y={y0 + 10} width={5} height={y1 - y0 - 20} fill="#fff" opacity={0.12} />
  </g>
);

const QStamp: React.FC<{x: number; y: number; k: number; f: number; a: number; r?: number}> = ({x, y, k, f, a, r = 58}) => k <= 0.01 ? null : (
  <g transform={`translate(${x} ${y - 160 * (1 - k)}) scale(${1 + 0.25 * (1 - k)}) rotate(${-8 + settle(f, a + 8, 4, 6)})`} opacity={Math.min(1, k * 2)} data-overlap="ok">
    <circle r={r} fill={C.paper} fillOpacity={0.55} stroke={INK} strokeWidth={7} opacity={0.95} />
    <text x={0} y={r * 0.52} textAnchor="middle" fontFamily="Fraunces" fontWeight={900} fontSize={r * 1.5} fill={INK}>?</text>
  </g>
);

const ClaimCard: React.FC<{x: number; y: number; k: number; lines: string[]; tag?: string; arrow?: number; s?: number}> = ({x, y, k, lines, tag, arrow = 0, s = 1}) => {
  if (k <= 0.01) return null;
  const size = 30;
  const w = Math.max(...lines.map((l) => monoW(l, size))) + 48;
  const h = lines.length * (size + 14) + 22;
  return (
    <g transform={`translate(${x} ${y - 90 * (1 - k)}) scale(${s * (0.8 + 0.2 * k)})`} opacity={Math.min(1, k * 1.6)}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={8} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={C.paper} stroke={INK} strokeWidth={4} />
      {lines.map((l, i) => <text key={i} x={0} y={-h / 2 + 11 + (size + 14) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={INK}>{l}</text>)}
      {tag && <g transform={`translate(${w / 2 - 40} ${-h / 2 - 18})`}><rect x={-38} y={-18} width={76} height={36} rx={6} fill={C.water} stroke={INK} strokeWidth={3} />
        <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={C.paper}>{tag}</text></g>}
      {arrow > 0.01 && <path d={`M${-w / 2},${h / 2 - 10} q-60,40 ${-120 * arrow},${90 * arrow}`} stroke={INK} strokeWidth={6} fill="none" markerEnd="" strokeLinecap="round" />}
    </g>
  );
};

/** the southern panhandle map, drawn from the akgeo coastline at a scale that frames Revillagigedo Island */
const MAPW = 9000;
const KET = akProject(-131.6461, 55.3422, {w: MAPW});
const PanhandleMap: React.FC<{f: number; cx: number; cy: number; pin?: number; ring?: number; label?: number; pinSq?: number}> = ({f, cx, cy, pin = 0, ring = 0, label = 1, pinSq = 0}) => {
  const ox = cx - KET[0], oy = cy - KET[1];
  return (
    <g>
      <rect x={-600} y={-600} width={2400} height={3200} fill={C.water} /> {/* caption-band-ok */}
      {Array.from({length: 14}).map((_, i) => <path key={i} d={`M-600,${-200 + i * 180 + 6 * Math.sin(f / 30 + i)} q900,30 2400,0`} stroke={C.waterL} strokeWidth={3} fill="none" opacity={0.45} />)}
      <AlaskaOutline x={ox} y={oy} w={MAPW} fill={C.lichen} stroke={INK} strokeWidth={5} shadow={8} shadowColor="#1F302C" />
      {ring > 0 && ring < 1 && [0, 1].map((i) => <circle key={i} cx={cx} cy={cy} r={(30 + 240 * ring) * (1 - 0.4 * i)} fill="none" stroke={C.aqua} strokeWidth={10 - 4 * i} opacity={1 - ring} />)}
      <circle cx={cx} cy={cy} r={9} fill={INK} />
      <text x={cx + 26} y={cy + 52} fontFamily="Fraunces" fontWeight={700} fontStyle="italic" fontSize={34} fill={C.paper} opacity={label}>Ketchikan</text>
      {pin > 0.01 && <g transform={`translate(${cx} ${cy - 360 * (1 - pin)}) scale(${2 * (1 + 0.22 * pinSq)} ${2 * (1 - 0.28 * pinSq)})`}>
        <ellipse cx={4} cy={2} rx={16} ry={6} fill="#000" opacity={0.35 * pin} />
        <line x1={0} y1={0} x2={0} y2={-70} stroke={INK} strokeWidth={6} />
        <circle cx={0} cy={-78} r={20} fill={C.paper} stroke={INK} strokeWidth={5} />
      </g>}
    </g>
  );
};

const DOTTY_LABELS = ['READINESS', 'LISTENING', 'CONNECTIVITY'];

// ------------------------------------------------------------------ S1 the card and the box
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const card = ease(f, b(1), 10);
  const boxIn = ease(f, b(2), 14);
  // the box leans hard at the divider on 'preliminary', bumps it on 'Carolina', then presses its face flat to it on the question
  const lean = easeIO(f, b(4), 14) * (1 - easeIO(f, b(30) + 26, 10));
  const bump = Math.max(0, Math.sin(clamp01((f - b(28)) / 10) * Math.PI));
  const press = easeIO(f, b(30), 7) * (1 - easeIO(f, b(30) + 20, 8));
  const bow = -26 * press + settle(f, b(30) + 26, 14, 4) - 12 * bump;
  const awake = ease(f, b(5), 10);
  const exitK = easeIO(f, b(6), 16);
  // one reframe: a cut-in on the box and the divider at the bump, back out for the stamp
  const cutIn = f >= b(28) && f < b(30) + 30 ? 1 - easeIO(f, b(30) + 22, 8) : 0;
  const cam = {z: lerp(lerp(1, 1.12, easeIO(f, b(4), 90)), 1.26, cutIn), fx: lerp(540, 565, cutIn), fy: lerp(lerp(940, 900, easeIO(f, 0, 120)), 960, cutIn)};
  const dart = press > 0.2 ? (Math.sin((f - b(30)) / 2.2) > 0 ? -1 : -0.2) : -1;
  const stampOut = easeIO(f, b(5) + 10, 14);
  const stampDip = Math.sin(clamp01((f - b(5) - 6) / 4) * Math.PI) * 14 * (1 - stampOut);
  return (
    <Frame p={p} cam={cam} overlay={<>
      <text x={540} y={600} textAnchor="middle" fontFamily="Fraunces" fontWeight={900} fontSize={92} fill={C.paper} stroke={INK} strokeWidth={6} paintOrder="stroke"
        letterSpacing={3} style={{wordSpacing: '0.38em'}} opacity={ease(f, 0, 8)}>STILL IN THE BOX</text>
      <Plate text="PLANNING AWARD" y={670} x={300} p={ease(f, b(5), 6)} tone="orange" />
    </>}>
      <RainDesk f={f} variant={0} />
      <BoxPanel x={620} y={700} w={360} h={480} />
      <g transform={`translate(${settle(f, b(28) + 4, 6, 5)} 0)`}>
        <path d={`M600,640 Q${600 + bow * 2},950 600,1260`} stroke={INK} strokeWidth={28} fill="none" strokeLinecap="round" />
        <path d={`M594,652 Q${594 + bow * 2},950 594,1248`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.12} />
      </g>
      <g opacity={card}><AwardCard x={300} y={820 - 60 * (1 - card)} s={lerp(1.0, 0.85, card)} rot={-3 + settle(f, b(1) + 8, 3) + 2 * press} glow={Math.max(lean, press)} /></g>
      {exitK < 1 && boxIn > 0.01 && <g clipPath="url(#s1panel)">
        <defs><clipPath id="s1panel"><rect x={588 + bow} y={640} width={400} height={540} /></clipPath></defs>
        <WatchBox x={800 + 260 * exitK - 46 * lean - 14 * bump - 40 * press} y={1150 + 200 * (1 - boxIn)} f={f} scale={0.95}
          mood={exitK > 0 ? 'sheepish' : press > 0.2 ? 'curious' : lean > 0.3 ? 'curious' : 'eager'}
          look={dart} lidStrain={6 * (1 - lean)} bump={-bump - 1.6 * lean - 1.2 * press} tiptoe={0.35 * press} sq={settle(f, b(2) + 12, 0.6, 4) - 0.5 * press} />
      </g>}
      {/* Dotty lies asleep on the desk beside the card (rows bare: the box is in frame); the stamp strikes her and she sits up */}
      <g opacity={ease(f, b(5) - 16, 8)}>
        <IdleFigure f={f} x={300} footY={1172} h={240} seed={11} cues={[b(5), b(6)]} act>
          <g transform={`rotate(${lerp(82, 0, ease(f, b(5) + 2, 12))} 300 1172)`}>
            <Dotty x={300} y={1172} f={f} scale={0.5} mood={awake > 0.5 ? 'wobble' : 'flat'} band={C.lichen} labels={['', '', '']} sq={settle(f, b(5), 0.6, 4)} look={1} id="dt1" />
          </g>
        </IdleFigure>
      </g>
      {/* the stamp strikes, dips, then lifts out of frame up and to the right on an eased arc (never a fade) */}
      {f > b(5) - 16 && stampOut < 1 && <g transform={`translate(${380 * stampOut} ${stampDip - 1500 * stampOut + 160 * Math.sin(stampOut * Math.PI)}) rotate(${24 * stampOut} 520 1150)`}>
        <StrikeProp f={f} at={b(5)} px={520} py={1150} lift={120} windup={10} squash={0.2}>
          <g transform="translate(520 1150) scale(1.3)">
            <rect x={-50} y={-74} width={100} height={70} rx={10} fill={C.orange} stroke={INK} strokeWidth={5} />
            <rect x={-56} y={-10} width={112} height={12} rx={3} fill={C.orangeD} stroke={INK} strokeWidth={4} />
            <rect x={-15} y={-140} width={30} height={68} rx={8} fill={C.cedar} stroke={INK} strokeWidth={4} />
            <circle cx={0} cy={-146} r={24} fill={C.cedarL} stroke={INK} strokeWidth={4} />
          </g>
        </StrikeProp>
      </g>}
      {f >= b(5) && f < b(5) + 10 && <circle cx={520} cy={1152} r={30 + 120 * ease(f, b(5), 10)} fill="none" stroke={INK} strokeWidth={4} opacity={1 - ease(f, b(5), 10)} />}
    </Frame>
  );
};

// ------------------------------------------------------------------ S2 the partner on the map
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const crane = easeIO(f, 0, 40);
  const pin = ease(f, b(8) - 4, 9);
  const pinHit = f >= b(8) + 5 ? Math.exp(-(f - b(8) - 5) / 3) * Math.cos((f - b(8) - 5) / 1.4) : 0;
  const ring = clamp01((f - b(8) - 2) / 26);
  // Dotty is already in the air at the cut and lands on the channel water a beat after it, with a splash
  const jump = ease(f, -10, 12);
  const MY = 100;
  const cam = {z: lerp(1.3, 1.02, crane), fx: 540, fy: lerp(1080, 1010, crane)};
  const step8 = easeIO(f, b(8) - 4, 8), step9 = easeIO(f, b(9) - 4, 8);
  const shift = 7 * Math.sin(f / 14);
  const dx = lerp(260, 360, jump) - 110 * step8 - 10 * step9 + shift, dy = MY + lerp(700, 1060, jump) - 120 * Math.sin(jump * Math.PI) - 40 * Math.sin(step8 * Math.PI) + 80 * step9 - 30 * Math.sin(step9 * Math.PI);
  const splash = clamp01((f - 2) / 24);
  const seat = ease(f, b(9), 10);
  const plateRot = settle(f, b(9) + 8, 3.5, 5);
  const plateDrop = -30 * (1 - seat) + 6 * settle(f, b(9) + 8, 1, 4);
  return (
    <Frame p={p} cam={cam} bg={C.water} overlay={<g transform={`translate(0 ${plateDrop}) rotate(${plateRot} 540 1170)`}>
      <Plate text="PARTNER · KETCHIKAN INDIAN COMMUNITY" displayLines={['PARTNER · KETCHIKAN', 'INDIAN COMMUNITY']} y={1170} x={540} p={seat} /></g>}>
      <PanhandleMap f={f} cx={600} cy={900 + MY} pin={pin} ring={ring} pinSq={pinHit} />
      <MapEdge y={1610} dir={1} />
      <NearDesk f={f} variant={1} />
      {splash > 0 && splash < 1 && <g>
        {[0, 1, 2].map((i) => <ellipse key={i} cx={360} cy={1066 + MY} rx={(40 + 170 * splash) * (1 - i * 0.3)} ry={(14 + 50 * splash) * (1 - i * 0.3)} fill="none" stroke={C.aqua} strokeWidth={9 - 2 * i} opacity={1 - splash} />)}
        {[-1, -0.4, 0.4, 1].map((d, i) => <circle key={i} cx={360 + d * 90 * splash} cy={1066 + MY - 90 * Math.sin(splash * Math.PI) * (1 - Math.abs(d) * 0.3)} r={9 - 4 * splash} fill={C.aqua} stroke={INK} strokeWidth={2} opacity={1 - splash} />)}
      </g>}
      <IdleFigure f={f} x={dx} footY={dy} h={240} seed={21} cues={[b(8), b(9)]} act gain={1.6}>
        <Dotty x={dx} y={dy} f={f} scale={0.5} mood={f > b(9) ? 'proud' : 'curious'} band={C.lichen} lean={4 * Math.sin(f / 21) + 6 * ease(f, b(8) - 6, 8) * (1 - step9)}
          labels={DOTTY_LABELS} armR={lerp(12, 70, ease(f, b(9) + 8, 12))} look={0.6 + 0.4 * ease(f, b(8) - 8, 6)} sq={settle(f, 2, 0.8, 4) + 0.12 * Math.sin(f / 9)} id="dt2" />
      </IdleFigure>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3 three ticks, then the line
// Top down on Dotty's own page (her eyes in the header band, her pencil-stub arm striking each row from the left margin),
// each tick leaving its margin object, then the camera pulls back to show the page lying at the Ketchikan pin while the dashed
// signal line draws out of the third tick across open water past two hollow rings, its pulse never arriving.
const PG = {x0: 330, x1: 750, y0: 640, y1: 1120, cy: 880};
const PG_ROWS = [780, 880, 980];
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const T = [b(10), b(11), b(13)];
  const ticks = T.map((a) => ease(f, a + 2, 8));
  const pull = easeIO(f, b(14), 44);
  const line = clamp01((f - b(14) - 16) / 60);
  const cam = {z: lerp(1.5, 1.1, pull), fx: lerp(540, 600, pull), fy: lerp(880, 1010, pull)};
  const ps = lerp(1, 0.48, pull), pcx = lerp(540, 430, pull), pcy = lerp(880, 1040, pull);
  const toW = (x: number, y: number) => [pcx + (x - 540) * ps, pcy + (y - PG.cy) * ps];
  const cur = f >= T[2] ? 2 : f >= T[1] ? 1 : 0;
  const st = strike(f, T, 80, 9, 0.14);
  const tipY = PG_ROWS[cur] + st.dy;
  const lookRow = (cur - 1) * 0.8;
  const t3 = toW(392, PG_ROWS[2] - 6);
  const L = (u: number) => { const c = [500, 1460], e = [930, 1290], v = 1 - u; return [v * v * t3[0] + 2 * v * u * c[0] + u * u * e[0], v * v * t3[1] + 2 * v * u * c[1] + u * u * e[1]]; };
  const lineD = Array.from({length: 31}).map((_, i) => L((i / 30) * line)).map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
  const pu = line * (0.55 + 0.05 * Math.sin(f / 5));
  const pq = L(pu);
  const rings = [L(0.48), L(0.74)];
  const PO = {around: true};
  return (
    <Frame p={p} cam={cam} bg={C.water} overlay={<>
      <Plate text="READINESS ASSESSMENT" y={525} x={540} p={plateSeq(f, T, 0, PO)} size={32} /> {/* plate-overlap-ok */}
      <Plate text="LISTENING SESSIONS" y={525} x={540} p={plateSeq(f, T, 1, PO)} size={32} /> {/* plate-overlap-ok */}
      <Plate text="CONNECTIVITY TESTS · KETCHIKAN + 2" y={525} x={540} p={plateSeq(f, T, 2, PO)} size={32} /> {/* plate-overlap-ok */}
    </>}>
      <PanhandleMap f={f} cx={540} cy={1160} pin={1} label={clamp01(pull * 1.4 - 0.4)} />
      {/* the line and its two hollow rings on open water, drawn under the page so it leaves from under the tick */}
      {line > 0 && <g>
        {rings.map((q, i) => line > [0.48, 0.74][i] && <circle key={i} cx={q[0]} cy={q[1] - 50} r={28} fill="none" stroke={C.aqua} strokeWidth={6} opacity={0.9} />)}
        <path d={lineD} stroke={INK} strokeWidth={5} fill="none" strokeDasharray="16 12" />
        <circle cx={pq[0]} cy={pq[1]} r={11} fill={C.aqua} stroke={INK} strokeWidth={2} opacity={0.6 + 0.4 * Math.sin(f / 3)} />
        {line >= 1 && <circle cx={L(1)[0]} cy={L(1)[1]} r={14} fill={C.water} stroke={INK} strokeWidth={5} />}
      </g>}
      <g transform={`translate(${pcx} ${pcy}) scale(${ps}) translate(-540 ${-PG.cy})`}>
        <rect x={PG.x0 + 14} y={PG.y0 + 18} width={420} height={480} rx={10} fill="#000" opacity={0.3} />
        <rect x={PG.x0} y={PG.y0} width={420} height={480} rx={10} fill={C.paper} stroke={INK} strokeWidth={6} />
        <path d={`M${PG.x1 - 60},${PG.y1} L${PG.x1},${PG.y1 - 60} L${PG.x1},${PG.y1} Z`} fill={C.paperD} stroke={INK} strokeWidth={4} />
        <rect x={PG.x0} y={PG.y0} width={420} height={70} fill={C.lichen} stroke={INK} strokeWidth={6} />
        {/* her face in the header band: two dot eyes that follow the row being ticked, a paperclip bobbing at the top edge */}
        {[-1, 1].map((sd) => <g key={sd}>
          <ellipse cx={540 + sd * 44} cy={PG.y0 + 35} rx={20} ry={Math.sin(f / 47) > 0.975 ? 3 : 22} fill={C.paper} stroke={INK} strokeWidth={4} />
          <circle cx={540 + sd * 44 - 6} cy={PG.y0 + 35 + 8 * lookRow + 6} r={8} fill={INK} />
        </g>)}
        <path d={`M640,${PG.y0 - 30 + 4 * Math.sin(f / 7)} l0,62 a12,12 0 0 0 24,0 l0,-52 a8,8 0 0 0 -16,0 l0,44`} stroke={C.grey} strokeWidth={5} fill="none" />
        {PG_ROWS.map((ry, i) => (
          <g key={i}>
            {/* the row's box lights up as its task is named (a lit box, never a check: nothing here is done yet) */}
            <rect x={360} y={ry - 26} width={52} height={52} rx={6} fill={C.paper} stroke={INK} strokeWidth={4} />
            {ticks[i] > 0 && <rect x={366} y={ry - 20} width={40} height={40} rx={4} fill={C.orange} opacity={0.35 + 0.5 * ticks[i] + 0.08 * Math.sin(f / 6 + i)} />}
            {ticks[i] > 0 && ticks[i] < 1 && <rect x={360 - 14 * ticks[i]} y={ry - 26 - 14 * ticks[i]} width={52 + 28 * ticks[i]} height={52 + 28 * ticks[i]} rx={8} fill="none" stroke={C.orange} strokeWidth={4} opacity={1 - ticks[i]} />}
            <text x={430} y={ry + 12} fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>{DOTTY_LABELS[i]}</text>
          </g>
        ))}
        {/* margin objects: the readiness grid, two blank speech bubbles, two hollow aqua rings */}
        {Array.from({length: 6}).map((_, i) => <rect key={i} x={672 + (i % 3) * 20} y={760 + Math.floor(i / 3) * 20} width={16} height={16} fill={clamp01((f - T[0]) / 4 - i) > 0 ? C.orange : C.paper} stroke={INK} strokeWidth={2} />)}
        {f > b(25) && [0, 1].map((i) => { const k = ease(f, b(25) + i * 4, 10); return <g key={i} transform={`translate(${688 + i * 38} ${872 + 6 * Math.sin(f / 13 + i)}) scale(${k}) scale(${i ? -1 : 1} 1)`}>
          <ellipse cx={0} cy={0} rx={18} ry={13} fill={C.paper} stroke={INK} strokeWidth={3} /><path d="M-8,10 l-8,10 l14,-6" fill={C.paper} stroke={INK} strokeWidth={3} /></g>; })}
        {f > T[2] && [0, 1].map((i) => <circle key={i} cx={690 + i * 36} cy={980 - 40 * drop(f, T[2] + 4 + i * 5, 10)} r={12} fill="none" stroke={C.aqua} strokeWidth={5} />)}
        {/* her pencil-stub arm, in from the left margin, its tip striking the row's box on each tick */}
        <g opacity={1 - pull}>
          <path d={`M${PG.x0 + 2},${PG.y0 + 110} C${PG.x0 - 40},${PG.y0 + 180} ${300},${tipY - 40} ${372},${tipY - 6}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
          <g transform={`translate(${384} ${tipY}) rotate(${-35 + st.rot})`}>
            <rect x={-60} y={-10} width={52} height={20} rx={4} fill={C.brass} stroke={INK} strokeWidth={4} />
            <path d="M-8,-10 L14,0 L-8,10 Z" fill={C.paperD} stroke={INK} strokeWidth={3} />
            <circle cx={12} cy={0} r={3} fill={INK} />
          </g>
          {st.hit > 0 && <circle cx={392} cy={PG_ROWS[cur] - 4} r={8 + 30 * (1 - st.hit)} fill="none" stroke={C.orange} strokeWidth={3} opacity={st.hit} />}
        </g>
      </g>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4 zero, then the box
// Laid out from CENTER[4]: a wide brass counter on a sage clinician console, then the divider slides to x 540 and the
// counter moves to the left half (digits at 93 px), the c4 card slides in under it with its blank device line, the box rises
// on the right under the three-row claim card, the claim's arrow bounces off the divider, and the ? stamp lands on the blank.
const ODO = {S: 150, w: 600, h: 300};
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const boot = ease(f, b(15) + 4, 10);
  const locked = f >= b(16);
  const jolt = settle(f, b(16), 12, 4);
  const div = easeIO(f, b(17), 18);
  const boxUp = ease(f, b(17) + 12, 16);
  const deflate = easeIO(f, b(17) + 40, 18);
  const claim = ease(f, b(18), 12);
  const toe = ease(f, b(18) - 6, 12);
  const award = ease(f, b(26) - 12, 14);
  // the claim's arrow shoots out of the card toward the blank device line, strikes the divider at x 554 and recoils, never crossing
  const AO = [640, 652], AD = [-310 / 625, 543 / 625], AHIT = (640 - 556) / (310 / 625);
  const hit = b(26) + 4;
  const aLen = f < b(26) - 2 ? 0 : f < hit ? AHIT * Easing.in(Easing.quad)(clamp01((f - b(26) + 2) / 6)) : AHIT - 26 + 26 * Math.exp(-(f - hit) / 5) * Math.cos((f - hit) / 1.6);
  const stamp = ease(f, b(19) - 6, 8);
  const odoX = lerp(540, 290, div), odoY = lerp(860, 800, div), odoS = lerp(1, 0.62, div);
  // the wheel only ever shows its 0: it shudders in its window before the lock (no roll, no other digit ever on the wheel)
  const shud = !locked && f >= b(15) + 14 ? 7 * Math.sin(f * 2.1) * (0.5 + 0.5 * Math.sin(f / 3)) : 0;
  const cam = {z: lerp(1, 1.04, easeIO(f, 0, 320)), fx: 540, fy: 940};
  const boxY = 1100 + 260 * (1 - boxUp) - 54 * toe;
  const mood = f > b(20) ? 'quiet' : f > b(26) ? 'sheepish' : f > b(18) ? 'curious' : deflate > 0.5 ? 'deflated' : 'curious';
  return (
    <Frame p={p} cam={cam} bg={C.sage} overlay={<>
      <g transform={`translate(${-250 * div} ${-128 * div})`}><Plate text="NO PATIENTS ENROLLED" y={1080} x={540} p={ease(f, b(16), 6)} size={28} /></g>
    </>}>
      <rect x={-200} y={-200} width={1480} height={2400} fill={C.sage} /> {/* caption-band-ok */}
      {/* the console's back wall: a vent grille and a drooping cable bundle fill the top band */}
      {Array.from({length: 7}).map((_, i) => <rect key={i} x={160 + i * 110} y={250} width={70} height={14} rx={7} fill={C.sageD} stroke={INK} strokeWidth={3} />)}
      {[0, 1, 2].map((i) => <path key={i} d={`M-40,${120 + i * 24} C300,${300 + i * 30 + 6 * Math.sin(f / 30 + i)} 700,${300 + i * 26} 1120,${140 + i * 20}`} stroke={[C.cedarD, INK, C.water][i]} strokeWidth={10} fill="none" strokeLinecap="round" />)}
      <rect x={60} y={430} width={960} height={870} rx={26} fill={C.sageD} stroke={INK} strokeWidth={6} />
      <rect x={84} y={454} width={912} height={822} rx={18} fill="none" stroke={C.sage} strokeWidth={3} opacity={0.7} />
      {/* the console's control rail: sliders that drift and toggle caps, no words */}
      <rect x={110} y={474} width={860} height={104} rx={16} fill="#5F7360" stroke={INK} strokeWidth={4} />
      {Array.from({length: 6}).map((_, i) => { const ky = 526 + 22 * Math.sin(f / (23 + i * 4) + i * 1.3);
        return <g key={i}><line x1={160 + i * 66} y1={492} x2={160 + i * 66} y2={560} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <rect x={146 + i * 66} y={ky - 10} width={28} height={20} rx={5} fill={C.panel} stroke={INK} strokeWidth={3} /></g>; })}
      {Array.from({length: 4}).map((_, i) => <g key={i}><circle cx={640 + i * 82} cy={526} r={26} fill={C.panelD} stroke={INK} strokeWidth={4} />
        <circle cx={640 + i * 82} cy={526} r={11} fill={i === 1 ? C.orange : '#2B3033'} opacity={i === 1 ? 0.6 + 0.4 * Math.sin(f / 9) : 1} /></g>)}
      {/* the console front under the caption: vent slots and feet */}
      <rect x={40} y={1300} width={1000} height={700} fill="#5F7360" stroke={INK} strokeWidth={6} /> {/* caption-band-ok */}
      {Array.from({length: 12}).map((_, i) => <rect key={i} x={120 + (i % 6) * 140} y={1560 + Math.floor(i / 6) * 70} width={100} height={16} rx={8} fill="#3F4F41" />)}
      {/* a slow amber status sweep runs along the console's vent slots, the console idling */}
      {(() => { const sx = 60 + ((f * 9) % 1100); return <rect x={sx - 90} y={1548} width={180} height={98} rx={20} fill={C.lamp2} opacity={0.22 + 0.06 * Math.sin(f / 5)} />; })()}
      {Array.from({length: 6}).map((_, i) => <circle key={i} cx={170 + i * 148} cy={1700} r={9} fill={Math.floor(f / 8) % 6 === i ? C.orange : '#2B3033'} stroke={INK} strokeWidth={2} />)}
      {/* the counter: a wide brass instrument, the window at its centre */}
      <g transform={`translate(${odoX + jolt} ${odoY}) scale(${odoS})`} opacity={boot} data-overlap="ok">
        <ellipse cx={0} cy={ODO.h / 2 + 14} rx={ODO.w * 0.46} ry={16} fill="#000" opacity={0.25} />
        <rect x={-ODO.w / 2} y={-ODO.h / 2} width={ODO.w} height={ODO.h} rx={30} fill={C.brass} stroke={INK} strokeWidth={7} />
        <rect x={-ODO.w / 2 + 16} y={-ODO.h / 2 + 14} width={ODO.w - 32} height={22} rx={11} fill={C.lamp2} opacity={0.35} />
        <rect x={-ODO.w / 2 + 12} y={ODO.h / 2 - 34} width={ODO.w - 24} height={20} rx={10} fill={C.brassD} opacity={0.5} />
        {[-1, 1].map((sd) => <g key={sd}>
          <circle cx={sd * (ODO.w / 2 - 70)} cy={0} r={46} fill={C.brassD} stroke={INK} strokeWidth={5} />
          <circle cx={sd * (ODO.w / 2 - 70)} cy={0} r={30} fill={C.brass} stroke={INK} strokeWidth={3} />
          <line x1={sd * (ODO.w / 2 - 70)} y1={0} x2={sd * (ODO.w / 2 - 70) + 22 * Math.cos(f / (14 + sd * 3))} y2={22 * Math.sin(f / (14 + sd * 3))} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </g>)}
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => <circle key={i} cx={sx * (ODO.w / 2 - 22)} cy={sy * (ODO.h / 2 - 22)} r={7} fill={C.brassD} stroke={INK} strokeWidth={2} />)}
        <g transform={`translate(0 ${shud})`}>
          <Odometer x={0} y={-(ODO.S * 1.45 + 14) / 2} value={0} digits={1} size={ODO.S} id="s4od" commas={false} fg={C.paper} bg={INK} />
        </g>
      </g>
      {div > 0.01 && <BoxPanel x={lerp(1220, 560, div)} y={620} w={460} h={500} />}
      {boxUp > 0.01 && <g clipPath="url(#s4p)"><defs><clipPath id="s4p"><rect x={574} y={560} width={432} height={546} /></clipPath></defs>
        <WatchBox x={790} y={boxY} f={f} scale={0.9} tiptoe={toe * (1 - deflate * 0.2)} mood={mood} deflate={deflate * (1 - toe)} look={f > b(18) && f < b(26) ? 0.2 : -1}
          sq={settle(f, b(17) + 28, 0.5, 4) + 0.7 * deflate * (1 - toe) * (1 - ease(f, b(17) + 58, 10) * 0.5)} bump={settle(f, hit, 0.6, 5)}
          eyes={(f >= b(18) + 12 && f < b(18) + 16) || (f >= b(20) && f < b(20) + 4) ? 0.1 : 1} />
      </g>}
      {div > 0.01 && <Divider x={lerp(1200, 540, div)} y0={600} y1={1260} shiver={settle(f, hit, 9, 5)} />}
      {/* the c15 claim card, three rows at 34 px, pinned to the panel top, its 2025 tag at the top-right corner */}
      {claim > 0.01 && <g transform={`translate(790 ${585 - 120 * (1 - claim)}) rotate(${settle(f, b(18) + 10, 3, 6)}) scale(0.85)`} opacity={Math.min(1, claim * 1.6)}>
        <rect x={-204} y={-75} width={416} height={166} rx={8} fill="#000" opacity={0.3} />
        <rect x={-208} y={-83} width={416} height={166} rx={8} fill={C.paper} stroke={INK} strokeWidth={4} />
        {['COMPANY SAYS', 'WATCH TO CLINICIAN', 'DASHBOARD'].map((l, i) => <text key={i} x={0} y={-83 + 11 + 48 * (i + 0.5) + 12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>{l}</text>)}
        <circle cx={0} cy={-90} r={9} fill={C.orangeD} stroke={INK} strokeWidth={3} />
        <g transform="translate(156 -120)"><rect x={-52} y={-20} width={104} height={40} rx={6} fill={C.water} stroke={INK} strokeWidth={3} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={C.paper}>2025</text></g>
      </g>}
      {/* the claim's arrow aims across at the blank device line and bounces off the divider */}
      {aLen > 1 && <g>
        <line x1={AO[0]} y1={AO[1]} x2={AO[0] + AD[0] * (aLen - 12)} y2={AO[1] + AD[1] * (aLen - 12)} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <path d="M0,0 L-26,-14 L-26,14 Z" fill={INK} transform={`translate(${AO[0] + AD[0] * aLen} ${AO[1] + AD[1] * aLen}) rotate(${Math.atan2(AD[1], AD[0]) * 180 / Math.PI})`} />
      </g>}
      {f >= hit && f < hit + 8 && <g transform={`translate(${AO[0] + AD[0] * AHIT} ${AO[1] + AD[1] * AHIT})`} opacity={1 - (f - hit) / 8}>
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={0} y1={0} x2={(20 + 4 * (f - hit)) * Math.cos(i * 1.05 + 0.3)} y2={(20 + 4 * (f - hit)) * Math.sin(i * 1.05 + 0.3)} stroke={INK} strokeWidth={5} strokeLinecap="round" />)}
      </g>}
      <g opacity={award}><AwardCard x={290} y={lerp(1300, 1090, award)} s={0.9} blank={award} muted={stamp} /></g>
      <QStamp x={300} y={1193} k={stamp} f={f} a={b(19)} r={42} />
    </Frame>
  );
};

// ------------------------------------------------------------------ S5 the long ribbon
// Whipped back out of the console port along the dashed line onto the map water. The line lands flat as a ruled ribbon from
// visit dot 1 at the Ketchikan pin to visit dot 2 (the next appointment), running diagonally away across the open water. Dotty
// (the planning form, so the proposal's own words) stands on the first dot reading the stretch; the aqua pulse keeps leaving
// dot 1 and dies before the first hollow tick.
const RA = [250, 760], RB = [860, 1250];
const RLEN = Math.hypot(RB[0] - RA[0], RB[1] - RA[1]);
const RN = [-(RB[1] - RA[1]) / RLEN, (RB[0] - RA[0]) / RLEN];
const RIB_TICKS = [0.2, 0.34, 0.48, 0.62, 0.76];
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const whip = easeIO(f, 0, 14);
  const lay = easeIO(f, 2, 22);
  const t27 = b(27), t29 = b(29);
  const dot2 = ease(f, t29 - 4, 9);
  const ring2 = clamp01((f - t29) / 14);
  const step = easeIO(f, t27 - 4, 9);
  const kick = f >= t29 + 2 ? Math.exp(-(f - t29 - 2) / 16) : 0;
  const cam = {z: lerp(1.6, 1.0, whip) * lerp(1, 1.05, easeIO(f, 14, 150)), fx: lerp(330, 550, whip), fy: lerp(800, 960, whip)};
  // a point on the ribbon at t (0 dot 1, 1 dot 2), offset o px along its normal, rippling on the water
  const pt = (t: number, o = 0) => {
    const w = 6 * Math.sin(t * 9 - f / 9) + 22 * kick * Math.sin(t * 14 + (f - t29) / 2.2);
    return [RA[0] + (RB[0] - RA[0]) * t + RN[0] * (o + w), RA[1] + (RB[1] - RA[1]) * t + RN[1] * (o + w)];
  };
  const P = (q: number[]) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`;
  const N = 24;
  const edge = (o: number, t0: number, t1: number) => Array.from({length: N + 1}).map((_, i) => P(pt(lerp(t0, t1, i / N), o)));
  const strip = `M${edge(-40, 0, lay).join(' L')} L${edge(40, lay, 0).join(' L')} Z`;
  const cyc = f >= t27 - 4 ? ((f - t27 + 4) % 40) / 40 : -1;
  const pulseT = cyc >= 0 ? Math.min(1, cyc * 1.6) * (RIB_TICKS[0] - 0.06) : 0;
  const pulseA = cyc >= 0 ? Math.max(0, 1 - cyc * 1.7) : 0;
  const lookFar = easeIO(f, t29 - 4, 9);
  const mist = (i: number) => ((f * (1.6 + i * 0.5) + i * 420) % 1700) - 350;
  const d1 = pt(0), d2 = pt(1), pq = pt(pulseT);
  return (
    <Frame p={p} cam={cam} bg={C.water} overlay={
      <Plate text="PROPOSAL SAYS · FAR FROM CARE · LITTLE INFO TILL NEXT VISIT" displayLines={['PROPOSAL SAYS ·', 'FAR FROM CARE ·', 'LITTLE INFO TILL NEXT VISIT']} y={560} x={730} p={ease(f, b(22) + 8, 6)} size={30} />}>
      <PanhandleMap f={f} cx={RA[0] - 40} cy={RA[1] - 10} pin={1} label={0} />
      {/* the painted map lies on the cedar desk: its deckled paper edge and the table beyond, top and bottom */}
      <MapEdge y={250} dir={-1} />
      <MapEdge y={1690} dir={1} />
      <SoftPool id="s5lamp" cx={880} cy={140} rx={520} ry={260} color={C.lamp} a={0.3 + 0.04 * Math.sin(f / 13)} />
      {/* the ribbon's shadow on the water, then the ruled paper strip, drawn on from dot 1 to the far end */}
      <path d={strip} fill="#000" opacity={0.25} transform="translate(10 14)" />
      <path d={strip} fill={C.paper} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M${edge(30, 0, lay).join(' L')}`} stroke={C.paperD} strokeWidth={9} fill="none" />
      <path d={`M${edge(0, 0.04, Math.max(0.04, lay - 0.04)).join(' L')}`} stroke={INK} strokeWidth={4} fill="none" strokeDasharray="14 10" />
      {RIB_TICKS.map((tt, i) => lay > tt + 0.02 && (() => { const c = pt(tt); const ang = Math.atan2(RB[1] - RA[1], RB[0] - RA[0]) * 180 / Math.PI;
        return <rect key={i} x={-8} y={-26} width={16} height={52} rx={8} fill={C.paper} stroke={C.grey} strokeWidth={5} transform={`translate(${c[0]} ${c[1]}) rotate(${ang})`} />; })())}
      {/* visit dot 1, the pulse leaving it */}
      <circle cx={d1[0]} cy={d1[1]} r={36} fill={C.paper} stroke={INK} strokeWidth={7} />
      <circle cx={d1[0]} cy={d1[1]} r={15} fill={C.orange} stroke={INK} strokeWidth={3} />
      {pulseA > 0.01 && <g opacity={pulseA}>
        <circle cx={pq[0]} cy={pq[1]} r={17} fill={C.aqua} stroke={INK} strokeWidth={3} />
        <circle cx={pq[0]} cy={pq[1]} r={32 + 110 * cyc} fill="none" stroke={C.aqua} strokeWidth={9} opacity={0.75} />
      </g>}
      {/* visit dot 2, the next appointment, drops in at the far end, its ink ring closing */}
      {dot2 > 0.01 && <g transform={`translate(${d2[0]} ${d2[1] - 200 * (1 - dot2)})`}>
        <ellipse cx={6} cy={200 * (1 - dot2) + 30} rx={30 * dot2} ry={8} fill="#000" opacity={0.25 * dot2} />
        <circle r={36} fill={C.paper} stroke={INK} strokeWidth={7} strokeDasharray={230} strokeDashoffset={230 * (1 - ring2)} />
        <circle r={15} fill={C.orange} stroke={INK} strokeWidth={3} />
        {ring2 > 0 && ring2 < 1 && <circle r={40 + 150 * ring2} fill="none" stroke={C.paper} strokeWidth={4} opacity={1 - ring2} />}
      </g>}
      {[0, 1, 2, 3].map((i) => <SoftPool key={i} id={`s5m${i}`} cx={mist(i)} cy={760 + i * 240} rx={320} ry={70} color={C.rain} a={0.16} />)}
      {/* Dotty on dot 1, reading down the stretch; her eyes and arm travel to the far dot when it lands */}
      <IdleFigure f={f} x={d1[0] - 4 + 120 * step} footY={d1[1] - 26 + 96 * step - 40 * Math.sin(step * Math.PI)} h={330} seed={51} cues={[t27, t29]} act>
        <Dotty x={d1[0] - 4 + 120 * step} y={d1[1] - 26 + 96 * step - 40 * Math.sin(step * Math.PI)} f={f} scale={0.68} mood={f >= t29 ? 'wary' : 'read'} band={C.lichen} labels={DOTTY_LABELS} fill={0}
          look={0.4 + 0.6 * lookFar} armR={lerp(12, 34, lookFar)} lean={6 * lookFar} id="dt5" />
      </IdleFigure>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6 folded, sealed
// The frame-one desk again. Dotty (rows bare, the box is in frame) folds shut on "asking": she narrows to an edge and her
// cover opens out, the orange PLANNING AWARD stamp impression large across it and the c4 card face clipped beneath, her eyes
// now closed and content in the band. Across the divider the box smooths its tape and salutes on "watch"; the rain thins,
// the window break opens and the lamp warms through the tail.
const COVER = {x0: 120, x1: 560, y0: 760, y1: 1180};
const DottyCover: React.FC<{f: number}> = ({f}) => {
  const cx = (COVER.x0 + COVER.x1) / 2, w = COVER.x1 - COVER.x0;
  return (
    <g>
      <rect x={COVER.x0 + 12} y={COVER.y0 + 16} width={w} height={COVER.y1 - COVER.y0} rx={14} fill="#000" opacity={0.28} />
      <rect x={COVER.x0} y={COVER.y0} width={w} height={COVER.y1 - COVER.y0} rx={14} fill={C.paper} stroke={INK} strokeWidth={6} />
      <rect x={COVER.x0 + 10} y={COVER.y0 + 60} width={w - 20} height={COVER.y1 - COVER.y0 - 72} rx={8} fill="none" stroke={C.paperD} strokeWidth={4} />
      <path d={`M${COVER.x0},${COVER.y0 + 14} a14,14 0 0 1 14,-14 L${COVER.x1 - 14},${COVER.y0} a14,14 0 0 1 14,14 L${COVER.x1},${COVER.y0 + 50} L${COVER.x0},${COVER.y0 + 50} Z`} fill={C.lichen} stroke={INK} strokeWidth={6} />
      {[-1, 1].map((sd) => <path key={sd} d={`M${cx + sd * 46 - 16},${COVER.y0 + 26} q16,14 32,0`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />)}
      <path d={`M${COVER.x1 - 90},${COVER.y0 - 30} l0,62 a12,12 0 0 0 24,0 l0,-52 a8,8 0 0 0 -16,0 l0,44`} stroke={C.grey} strokeWidth={5} fill="none" />
      <g transform={`rotate(-4 ${cx} 840)`}>
        <rect x={cx - 214} y={800} width={428} height={80} rx={10} fill="none" stroke={C.orange} strokeWidth={6} />
        <text x={cx} y={856} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={46} fill={C.orange} opacity={0.92 + 0.05 * Math.sin(f / 17)}>PLANNING AWARD</text>
      </g>
      <AwardCard x={340} y={998} s={0.68} />
    </g>
  );
};

const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const tF = b(23) - 4;
  const u = clamp01((f - tF) / 14);
  // the salute: a wind-up dip, the arm overshooting past the lid edge, then a settle; the tape smoothing lands with a squash
  const salute = f < b(24) ? 0 : clamp01((f - b(24)) / 7) * (1 + 0.22 * Math.exp(-(f - b(24) - 7) / 5) * Math.cos(Math.max(0, f - b(24) - 7) / 1.8));
  const windup = Math.sin(clamp01((f - b(24) + 7) / 7) * Math.PI) * (f < b(24) ? 1 : 0);
  const smooth = easeIO(f, b(24) - 20, 10);
  const smoothHit = settle(f, b(24) - 10, 0.5, 4);
  const brk = easeIO(f, b(24), 60);
  const lamp = brk > 0.5 ? C.lamp2 : C.lamp;
  const cx = (COVER.x0 + COVER.x1) / 2;
  return (
    <Frame p={p} cam={{z: lerp(1.04, 1.08, easeIO(f, 0, 200)), fx: 540, fy: 920}} warm={0.06 + 0.05 * brk}>
      <RainDesk f={f} lamp={lamp} breakK={brk} rain={1 - 0.6 * brk} variant={1} />
      <BoxPanel x={620} y={700} w={360} h={480} />
      <Divider x={600} y0={640} y1={1260} />
      <IdleFigure f={f} x={cx} footY={COVER.y1} h={420} seed={61} cues={[b(23), b(24)]} act>
        {u < 0.5 ? (
          <g transform={`translate(${cx} 0) scale(${1 - 2 * u} 1) translate(${-cx} 0)`}>
            <Dotty x={cx} y={COVER.y1} f={f} scale={0.8} mood="proud" band={C.lichen} labels={['', '', '']} fill={0} look={0.6} id="dt6" />
          </g>
        ) : (
          <g transform={`translate(${cx} 0) scale(${2 * u - 1} 1) translate(${-cx} 0)`}><DottyCover f={f} /></g>
        )}
      </IdleFigure>
      <WatchBox x={800} y={1150} f={f} scale={0.95} mood={salute > 0.5 ? 'proud' : 'quiet'} salute={salute} look={-1} lidStrain={2 * (1 - smooth)}
        sq={0.55 * windup + smoothHit + settle(f, b(24) + 7, 0.35, 5)} tiptoe={0.3 * Math.sin(clamp01((f - b(24)) / 10) * Math.PI)} />
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6];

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

export const ep1226Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1226Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1226: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 9.87, 15.07, 24.43, 35.37, 40.43, 46.03].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.rainD}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={INK} ink={C.paper} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames}
              backdropDim={0.42} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H;
