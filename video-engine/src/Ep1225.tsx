import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer} from './lib/lighting';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure, StrikeProp} from './lib/figureidle';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {plateSeq} from './lib/plateseq';
import {objectAct} from './lib/objectact';
import {Lappy, LAPPY} from './lib/lappy';
import {Hand} from './lib/hand';
import {IDS} from './Ep1225Ids';

// One Desk at a Time, 2026-12-25. art_direction.json rev 3. The Fairbanks North Star Borough School District has started
// work on an AI policy (Alaska's News Source). Superintendent Luke Meinert: AI generally not recommended or allowed in most
// classrooms, a teacher who allows it on an assignment must spell out the rules, he'd prefer paper, pencil and books when a
// lesson can go offline, draft technology guidelines planned next school year. One parent, one union president, never a bloc,
// no humor at Mullun. Violet is ONLY the teacher's ink, graphite ONLY the district. No brass, no spruce, no green.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  brick: '#8C4635', grout: '#6A3328', brickD: '#5E2C22', birch: '#E4C796', grain: '#C79F68', edge: '#A9814F', cork: '#C08A55',
  sky0: '#F6B98A', sky1: '#FBE0AE', snow: '#F2D6CC', snowS: '#9FB0C2', ridge: '#8494AA', trunk: '#D9D4CC', plaster: '#EDE3D3',
  violet: '#5B36C2', violetL: '#8C6FE0', graphite: '#6F737A', graphiteD: '#4A4D52', nickel: '#A9AEB4', nickelD: '#7C8187',
  cream: '#F3EBDD', enamel: '#EFE4CC', umber: '#24140F', honey: '#D39B4E', honeyD: '#A9763A', cedar: '#B97A45', paper: '#FBF8F1',
  oat: '#CDBFA6', oatD: '#A99A80', skin: '#E2A67E', skin2: '#B57A55', apricot: '#F6B98A', spark: '#CFF4FF',
};
const INK = C.umber;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const settle = (f: number, a: number, amp = 1, k = 5) => (f < a ? 0 : amp * Math.exp(-(f - a) / k) * Math.sin((f - a) / 1.7));

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE: umber at 90 percent, a 1.5 px cream border, cream mono type, sized to its string by arithmetic. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number; tone?: 'umber' | 'violet'}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020, tone = 'umber'}) => {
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
  const bg = tone === 'violet' ? C.violet : INK;
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} fillOpacity={0.92} stroke={C.cream} strokeWidth={1.5} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={C.cream}>{l}</text>
      ))}
    </g>
  );
};

type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam: Cam; overlay?: React.ReactNode; bg?: string; children: React.ReactNode}> = ({p, cam, overlay, bg = C.brickD, children}) => {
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
      <GradeLayer f={p.f} bloom={0.15} vignette={0.45} grain={0.05} warmth={0.06} />
      {overlay && <SVG>{overlay}</SVG>}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ shared set pieces
const Brick: React.FC<{x: number; y: number; w: number; h: number; id: string; row?: number; light?: number}> = ({x, y, w, h, id, row = 34, light = 0.5}) => {
  const rows = Math.ceil(h / row);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}bk`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.brick} /><stop offset={light} stopColor={C.brick} /><stop offset="1" stopColor={C.brickD} />
        </linearGradient>
        <clipPath id={`${id}bc`}><rect x={x} y={y} width={w} height={h} /></clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}bk)`} />
      <g clipPath={`url(#${id}bc)`} opacity={0.55}>
        {Array.from({length: rows}).map((_, r) => (
          <g key={r}>
            <line x1={x} y1={y + r * row} x2={x + w} y2={y + r * row} stroke={C.grout} strokeWidth={3} />
            {Array.from({length: Math.ceil(w / (row * 2.2)) + 1}).map((__, c) => (
              <line key={c} x1={x + c * row * 2.2 + (r % 2) * row * 1.1} y1={y + r * row} x2={x + c * row * 2.2 + (r % 2) * row * 1.1} y2={y + (r + 1) * row} stroke={C.grout} strokeWidth={3} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
};

/** the frosted classroom window: low December sun, cool ridge, bare birch, snow */
const Window: React.FC<{x: number; y: number; w: number; h: number; id: string; f: number}> = ({x, y, w, h, id, f}) => (
  <g>
    <defs>
      <linearGradient id={`${id}sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.sky0} /><stop offset="1" stopColor={C.sky1} /></linearGradient>
      <clipPath id={`${id}wc`}><rect x={x} y={y} width={w} height={h} /></clipPath>
    </defs>
    <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={4} fill={C.edge} stroke={INK} strokeWidth={4} />
    <g clipPath={`url(#${id}wc)`}>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}sk)`} />
      <circle cx={x + w * 0.72} cy={y + h * 0.62} r={w * 0.12} fill="#FFF1D6" opacity={0.95} />
      <path d={`M${x},${y + h * 0.7} L${x + w * 0.2},${y + h * 0.55} L${x + w * 0.42},${y + h * 0.66} L${x + w * 0.65},${y + h * 0.5} L${x + w},${y + h * 0.64} L${x + w},${y + h} L${x},${y + h}Z`} fill={C.ridge} />
      <path d={`M${x},${y + h * 0.82} Q${x + w * 0.5},${y + h * 0.76} ${x + w},${y + h * 0.84} L${x + w},${y + h} L${x},${y + h}Z`} fill={C.snow} />
      {[0.14, 0.3, 0.86].map((t, i) => (
        <g key={i}>
          <line x1={x + w * t} y1={y + h} x2={x + w * t + 4} y2={y + h * 0.3} stroke={C.trunk} strokeWidth={8} />
          <line x1={x + w * t + 2} y1={y + h * 0.5} x2={x + w * t + 30} y2={y + h * 0.36} stroke={C.trunk} strokeWidth={3} />
          {[0.6, 0.75, 0.9].map((u) => <line key={u} x1={x + w * t - 3} y1={y + h * u} x2={x + w * t + 3} y2={y + h * u} stroke="#5C5650" strokeWidth={2} />)}
        </g>
      ))}
      <rect x={x} y={y} width={w} height={h} fill="#FFFFFF" opacity={0.16 + 0.02 * Math.sin(f / 30)} />
    </g>
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={C.edge} strokeWidth={10} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={C.edge} strokeWidth={10} />
  </g>
);

/** birch desk top from y to its worn front edge, then a real desk front below it (round 2: the lower quarter was a flat
 *  brown band): a dark knee well with the student's chair back in it, a pencil drawer, a two-drawer pedestal with nickel
 *  pulls and label slots, a cream tag hanging off the drawer pull, vertical grain and the edge's cast shadow. `chair` false
 *  drops the chair (the district office). */
const Desk: React.FC<{y: number; id: string; edgeY?: number; f?: number; chair?: boolean; tone?: 'birch' | 'grey'; front?: 'desk' | 'library' | 'office'}> = ({y, id, edgeY, f = 0, chair = true, tone = 'birch', front = 'desk'}) => {
  const ey = edgeY ?? 1560;
  const fy = ey + 40;
  const face = tone === 'grey' ? '#7E8186' : '#B98E5C', faceD = tone === 'grey' ? '#63666B' : '#946B40', faceL = tone === 'grey' ? '#9A9DA2' : '#CFA673';
  const sway = Math.sin(f / 26) * 4;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}dk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D8B883" /><stop offset="1" stopColor={C.birch} /></linearGradient>
        <linearGradient id={`${id}fc`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={faceD} /><stop offset="0.12" stopColor={face} /><stop offset="1" stopColor={faceD} /></linearGradient>
        <linearGradient id={`${id}kw`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1E130C" /><stop offset="1" stopColor="#3A2618" /></linearGradient>
      </defs>
      <rect x={-300} y={y} width={1680} height={ey - y} fill={`url(#${id}dk)`} stroke={INK} strokeWidth={4} />
      {Array.from({length: 9}).map((_, i) => (
        <path key={i} d={`M-300,${y + 30 + i * (ey - y - 40) / 9} C200,${y + 22 + i * (ey - y - 40) / 9} 700,${y + 44 + i * (ey - y - 40) / 9} 1380,${y + 28 + i * (ey - y - 40) / 9}`} stroke={C.grain} strokeWidth={2.5} fill="none" opacity={0.7} />
      ))}
      <rect x={-300} y={ey} width={1680} height={40} fill={C.edge} stroke={INK} strokeWidth={4} />
      <rect x={-300} y={ey + 6} width={1680} height={6} fill={faceL} opacity={0.6} />
      {front === 'library' && <LibraryApron fy={fy} f={f} id={id} />}
      {front === 'office' && <OfficeFront fy={fy} f={f} id={id} />}
      {front === 'desk' && <g>
      {/* the desk front */}
      <rect data-band="ok" x={-300} y={fy} width={1680} height={2300 - fy} fill={`url(#${id}fc)`} stroke={INK} strokeWidth={4} />
      {Array.from({length: 26}).map((_, i) => <path key={`g${i}`} d={`M${-280 + i * 66},${fy + 10} q${(i % 3) * 6 - 6},${300} ${(i % 2) * 8 - 4},${700}`} stroke={faceD} strokeWidth={2} fill="none" opacity={0.45} />)}
      {/* the knee well, left, with the chair back standing in it */}
      <rect data-band="ok" x={40} y={fy + 22} width={470} height={2300 - fy} rx={8} fill={`url(#${id}kw)`} stroke={INK} strokeWidth={4} />
      {chair && <g transform={`translate(${sway} 0)`}>
        <rect x={96} y={fy + 150} width={20} height={600} fill={C.nickelD} stroke={INK} strokeWidth={3} />
        <rect x={434} y={fy + 150} width={20} height={600} fill={C.nickelD} stroke={INK} strokeWidth={3} />
        <path data-band="ok" d={`M78,${fy + 112} Q275,${fy + 88} 472,${fy + 112} L466,${fy + 268} Q275,${fy + 248} 84,${fy + 268}Z`} fill={C.cedar} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M92,${fy + 124} Q275,${fy + 102} 458,${fy + 124}`} stroke="#D9A672" strokeWidth={5} fill="none" opacity={0.85} strokeLinecap="round" />
        {[0, 1, 2].map((i) => <path key={i} d={`M110,${fy + 160 + i * 30} Q275,${fy + 142 + i * 30} 440,${fy + 160 + i * 30}`} stroke="#9A6436" strokeWidth={2} fill="none" opacity={0.6} />)}
        <ellipse cx={275} cy={fy + 196} rx={40} ry={14} fill="#1E130C" opacity={0.6} />
      </g>}
      {/* the pencil drawer across the middle */}
      <rect x={540} y={fy + 22} width={330} height={96} rx={6} fill={face} stroke={INK} strokeWidth={4} />
      <rect x={548} y={fy + 28} width={314} height={8} rx={3} fill={faceL} opacity={0.7} />
      <rect x={655} y={fy + 60} width={100} height={20} rx={10} fill={C.nickel} stroke={INK} strokeWidth={3} />
      <rect x={662} y={fy + 63} width={86} height={5} rx={2} fill="#E2E5E8" />
      {/* the pedestal, right: two drawers with pulls and label slots */}
      {[0, 1].map((i) => (
        <g key={`d${i}`}>
          <rect data-band="ok" x={900} y={fy + 22 + i * 190} width={420} height={176} rx={6} fill={face} stroke={INK} strokeWidth={4} />
          <rect x={908} y={fy + 28 + i * 190} width={404} height={8} rx={3} fill={faceL} opacity={0.7} />
          <rect x={950} y={fy + 70 + i * 190} width={90} height={44} rx={3} fill={C.nickel} stroke={INK} strokeWidth={3} />
          <rect x={958} y={fy + 78 + i * 190} width={74} height={28} fill={C.paper} />
          <rect x={1060} y={fy + 82 + i * 190} width={110} height={22} rx={11} fill={C.nickel} stroke={INK} strokeWidth={3} />
          <rect x={900} y={fy + 190 + i * 190} width={420} height={10} fill="#000" opacity={0.22} />
        </g>
      ))}
      {/* a cream tag swinging on a string from the pencil-drawer pull */}
      <g transform={`translate(705 ${fy + 80}) rotate(${6 * Math.sin(f / 18)})`}>
        <path d="M0,0 L0,46" stroke={INK} strokeWidth={2} />
        <rect x={-30} y={46} width={60} height={84} rx={6} fill={C.cream} stroke={INK} strokeWidth={3} />
        <circle cx={0} cy={58} r={5} fill={faceD} stroke={INK} strokeWidth={1.5} />
        <path d="M-14,92 L-4,102 L16,80" stroke={C.violet} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
      </g>}
      {/* the desk edge's cast shadow on the front */}
      <rect data-band="ok" x={-300} y={fy} width={1680} height={34} fill="#000" opacity={0.3} />
    </g>
  );
};
/** round 3, S4's own foreground: the reading corner's oak library table, a bullnose edge, an apron rail with two carved
    panels, turned legs and a book cart in the dark below, so S4 doesn't repeat the classroom desk front */
const LibraryApron: React.FC<{fy: number; f: number; id: string}> = ({fy, f, id}) => {
  const spines = ['#5E6E8C', '#8C4635', '#C9A25E', '#6B4A3A', '#B97A45', '#E4C796', '#5E6E8C', '#8C4635'];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}lb`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A1A10" /><stop offset="1" stopColor="#3E2818" /></linearGradient>
        <linearGradient id={`${id}ap`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A4E2C" /><stop offset="0.2" stopColor="#A36D40" /><stop offset="1" stopColor="#6E4526" /></linearGradient>
      </defs>
      <rect data-band="ok" x={-300} y={fy} width={1680} height={2300 - fy} fill={`url(#${id}lb)`} stroke={INK} strokeWidth={4} />
      {/* the apron rail with its two carved panels */}
      <rect x={-300} y={fy} width={1680} height={170} fill={`url(#${id}ap)`} stroke={INK} strokeWidth={4} />
      {[[60, 440], [580, 440]].map(([x, w], i) => (
        <g key={i}>
          <rect x={x} y={fy + 34} width={w} height={104} rx={10} fill="#8A5A33" stroke={INK} strokeWidth={4} />
          <rect x={x + 14} y={fy + 48} width={w - 28} height={76} rx={6} fill="#6E4526" stroke="#4A2E18" strokeWidth={3} />
          <path d={`M${x + 16},${fy + 50} L${x + w - 16},${fy + 50}`} stroke="#C99260" strokeWidth={3} opacity={0.7} />
        </g>
      ))}
      <rect x={-300} y={fy + 170} width={1680} height={14} fill="#000" opacity={0.35} />
      {/* turned legs */}
      {[20, 1020].map((x) => (
        <g key={x}>
          <rect x={x - 34} y={fy + 170} width={68} height={700} fill="#8A5A33" stroke={INK} strokeWidth={4} />
          {[60, 150, 250].map((dy) => <ellipse key={dy} cx={x} cy={fy + 170 + dy} rx={46} ry={14} fill="#A36D40" stroke={INK} strokeWidth={3} />)}
          <rect x={x - 22} y={fy + 172} width={10} height={690} fill="#C99260" opacity={0.4} />
        </g>
      ))}
      {/* the returns cart in the dark under the table, books leaning */}
      <g transform={`translate(${520 + 3 * Math.sin(f / 50)} ${fy + 260})`}>
        <rect x={-300} y={0} width={600} height={24} rx={4} fill={C.graphiteD} stroke={INK} strokeWidth={4} />
        {spines.map((c, i) => <rect key={i} x={-280 + i * 68} y={-150 + (i % 3) * 14} width={56} height={150 - (i % 3) * 14} fill={c} stroke={INK} strokeWidth={3} transform={i === 5 ? `rotate(-14 ${-280 + i * 68} 0)` : undefined} />)}
        {spines.map((_, i) => <rect key={`h${i}`} x={-272 + i * 68} y={-130 + (i % 3) * 14} width={40} height={8} fill={C.paper} opacity={0.7} />)}
        <rect x={-300} y={150} width={600} height={20} rx={4} fill={C.graphiteD} stroke={INK} strokeWidth={4} />
        {[-260, 260].map((x) => <rect key={x} x={x - 8} y={0} width={16} height={260} fill={C.nickelD} stroke={INK} strokeWidth={3} />)}
      </g>
      <rect data-band="ok" x={-300} y={fy + 184} width={1680} height={600} fill="#000" opacity={0.25} />
    </g>
  );
};
/** round 3, S5's own foreground: the district office's steel desk, a modesty panel with a seam, a hanging-file drawer on the
    left with its label slot, a wire tray and a steel wastebasket in the knee space, raking light from the right */
const OfficeFront: React.FC<{fy: number; f: number; id: string}> = ({fy, f, id}) => (
  <g>
    <defs>
      <linearGradient id={`${id}of`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5A5D62" /><stop offset="0.6" stopColor="#7E8186" /><stop offset="1" stopColor="#9EA1A6" /></linearGradient>
    </defs>
    <rect data-band="ok" x={-300} y={fy} width={1680} height={2300 - fy} fill={`url(#${id}of)`} stroke={INK} strokeWidth={4} />
    {/* the hanging-file drawer, left */}
    {[0, 1].map((i) => (
      <g key={i}>
        <rect data-band="ok" x={30} y={fy + 30 + i * 230} width={400} height={214} rx={6} fill="#6E7176" stroke={INK} strokeWidth={4} />
        <rect x={38} y={fy + 36 + i * 230} width={384} height={8} rx={3} fill="#A3A7AD" opacity={0.75} />
        <rect x={150} y={fy + 70 + i * 230} width={160} height={50} rx={4} fill={C.nickel} stroke={INK} strokeWidth={3} />
        <rect x={160} y={fy + 78 + i * 230} width={140} height={34} fill={C.paper} />
        <rect x={160} y={fy + 140 + i * 230} width={140} height={26} rx={13} fill={C.nickel} stroke={INK} strokeWidth={3} />
        <rect x={30} y={fy + 236 + i * 230} width={400} height={10} fill="#000" opacity={0.25} />
      </g>
    ))}
    {/* the modesty panel and its knee space */}
    <rect data-band="ok" x={470} y={fy + 30} width={640} height={2300 - fy} fill="#2E3034" stroke={INK} strokeWidth={4} />
    <rect x={470} y={fy + 30} width={640} height={60} fill="#000" opacity={0.35} />
    {/* the steel wastebasket in the knee space, catching the light on its right side */}
    <g transform={`translate(780 ${fy + 300})`}>
      <ellipse cx={10} cy={230} rx={150} ry={18} fill="#000" opacity={0.4} />
      <path d="M-120,0 L120,0 L100,230 L-100,230Z" fill="#6E7176" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {Array.from({length: 7}).map((_, i) => <line key={i} x1={-96 + i * 32} y1={8} x2={-82 + i * 27} y2={222} stroke="#4A4D52" strokeWidth={3} />)}
      <path d="M60,6 L112,6 L94,224 L50,224Z" fill="#D9DCE0" opacity={0.28} />
      <ellipse cx={0} cy={0} rx={120} ry={16} fill="#3A3D42" stroke={INK} strokeWidth={4} />
      <path d="M-40,-6 q20,-30 50,-10 q10,-24 34,-4" fill={C.paper} stroke={INK} strokeWidth={3} />
    </g>
    {/* the raking light from the right across the front */}
    <path data-band="ok" d={`M1380,${fy} L1380,${fy + 900} L300,${fy + 260} L560,${fy}Z`} fill="#FFF1D6" opacity={0.08 + 0.01 * Math.sin(f / 40)} />
    <rect x={-300} y={fy} width={1680} height={8} fill="#C4C7CB" opacity={0.6} />
  </g>
);

/** the teacher's violet fountain pen, tip at 0,0 pointing down (a Hand pinch child) */
const FountainPen: React.FC<{capped?: number}> = ({capped = 0}) => (
  <g>
    <path d="M0,0 L-7,-22 L7,-22Z" fill={C.nickel} stroke={INK} strokeWidth={2} />
    <line x1={0} y1={-4} x2={0} y2={-18} stroke={INK} strokeWidth={1.5} />
    <rect x={-9} y={-34} width={18} height={14} rx={3} fill={C.nickelD} stroke={INK} strokeWidth={2} />
    <rect x={-11} y={-150} width={22} height={118} rx={8} fill={C.violet} stroke={INK} strokeWidth={3} />
    <rect x={-6} y={-146} width={5} height={108} rx={2} fill={C.violetL} opacity={0.7} />
    {capped > 0.02 && <g transform={`translate(0 ${-(1 - capped) * 90})`} opacity={capped}><rect x={-13} y={-50} width={26} height={56} rx={8} fill={C.violet} stroke={INK} strokeWidth={3} /><rect x={8} y={-46} width={5} height={36} rx={2} fill={C.nickel} stroke={INK} strokeWidth={1.5} /></g>}
  </g>
);

/** the TEACHER'S RULES card, upright from its bottom-centre clip point; `lines` 0..4 violet scribble lines written */
const RulesCard: React.FC<{lines: number; w?: number; h?: number; blank?: number; f: number; small?: boolean}> = ({lines, w = 300, h = 220, blank = 0, f, small = false}) => (
  <g>
    <rect x={-w / 2 + 6} y={-h + 6} width={w} height={h} rx={6} fill="#000" opacity={0.22} />
    <rect x={-w / 2} y={-h} width={w} height={h} rx={6} fill={C.paper} stroke={C.violet} strokeWidth={small ? 5 : 7} />
    {!small && <text x={0} y={-h + 38} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} letterSpacing={1.5} fill={C.violet}>TEACHER'S RULES</text>}
    {[0, 1, 2, 3].map((i) => {
      const y0 = -h + (small ? 30 : 74) + i * (small ? (h - 40) / 4 : 36);
      const k = clamp01(lines - i);
      const L = w - (small ? 30 : 60);
      return (
        <g key={i}>
          <line x1={-L / 2} y1={y0 + 8} x2={L / 2} y2={y0 + 8} stroke="#C9C2E6" strokeWidth={small ? 2 : 2.5} />
          {k > 0 && <path d={Array.from({length: 14}).map((_, j) => `${j === 0 ? 'M' : 'L'}${-L / 2 + (L * j) / 13},${y0 + 2 + Math.sin(j * 2.1 + i) * (small ? 3 : 7)}`).join(' ')}
            stroke={C.violet} strokeWidth={small ? 3 : 4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} />}
          {i === 3 && blank > 0.02 && <line x1={-L / 2} y1={y0 + 8} x2={L / 2} y2={y0 + 8} stroke={C.violetL} strokeWidth={5} strokeDasharray="12 9" strokeDashoffset={-f * 0.8} opacity={blank} />}
        </g>
      );
    })}
    {/* the lid clip */}
    <rect x={-34} y={-14} width={68} height={26} rx={5} fill={C.nickel} stroke={INK} strokeWidth={3} />
    <rect x={-26} y={-10} width={52} height={6} rx={3} fill="#D8DCE0" />
  </g>
);

/** the district's fat graphite-grey marker with an FNSBSD clip (never a pencil), cap end at +x */
const Marker: React.FC<{x: number; y: number; rot?: number; s?: number; uncapped?: boolean; label?: boolean; shadow?: boolean}> = ({x, y, rot = 0, s = 1, uncapped = false, label = true, shadow = true}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {shadow && <ellipse cx={0} cy={26} rx={130} ry={10} fill="#000" opacity={0.22} />}
    <rect x={-120} y={-18} width={210} height={36} rx={14} fill={C.graphite} stroke={INK} strokeWidth={3.5} />
    <rect x={-112} y={-14} width={196} height={8} rx={4} fill="#9CA0A6" opacity={0.7} />
    {uncapped ? <path d="M90,-12 L132,-4 L132,4 L90,12Z" fill={C.graphiteD} stroke={INK} strokeWidth={3} />
      : <rect x={86} y={-21} width={54} height={42} rx={12} fill={C.graphiteD} stroke={INK} strokeWidth={3.5} />}
    <rect x={-70} y={-30} width={84} height={16} rx={4} fill={C.nickel} stroke={INK} strokeWidth={2.5} />
    {label && <text x={-28} y={-18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={11} fill={INK}>FNSBSD</text>}
  </g>
);

/** the blank AI POLICY notepad, top-left origin */
const Notepad: React.FC<{x: number; y: number; w?: number; h?: number; box?: number; rot?: number}> = ({x, y, w = 260, h = 320, box = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={8} y={10} width={w} height={h} rx={4} fill="#000" opacity={0.2} />
    <rect x={0} y={0} width={w} height={h} rx={4} fill={C.paper} stroke={INK} strokeWidth={3.5} />
    <rect x={0} y={0} width={w} height={34} fill={C.graphite} stroke={INK} strokeWidth={3.5} />
    {Array.from({length: 7}).map((_, i) => <circle key={i} cx={22 + i * ((w - 44) / 6)} cy={17} r={5} fill={C.paper} stroke={INK} strokeWidth={2} />)}
    <text x={w / 2} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} letterSpacing={2} fill={C.graphiteD}>AI POLICY</text>
    {box > 0.01 && <rect x={w / 2 - 110} y={50} width={220} height={44} fill="none" stroke={C.graphite} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(box)} />}
    {Array.from({length: 6}).map((_, i) => <line key={i} x1={24} y1={130 + i * 30} x2={w - 24} y2={130 + i * 30} stroke="#D7D2C6" strokeWidth={2} />)}
  </g>
);

// ------------------------------------------------------------------ THE DOLLHOUSE SCHOOL
const HX = 90, HW = 900, ROOM_W = 250, OFFICE_X = HX + 3 * ROOM_W + 10, ROW_Y = [470, 760], ROOM_H = 280;
export const roomCentre = (i: number): [number, number] => [HX + 10 + (i % 3) * ROOM_W + ROOM_W / 2, ROW_Y[Math.floor(i / 3)] + ROOM_H / 2];
const LIDS_F1 = [0, 10, 5, 10, 0, 75];
const LIDS_S3 = [0, 35, 5, 10, 0, 75];
/** the snowy schoolyard the dollhouse stands on, world coords, from the front step down past the frame floor */
const Schoolyard: React.FC<{f: number; id: string}> = ({f, id}) => (
  <g>
    <defs>
      <linearGradient id={`${id}yd`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9EDF2" /><stop offset="0.5" stopColor="#DCE3EC" /><stop offset="1" stopColor="#C9D3E0" /></linearGradient>
    </defs>
    <rect data-note="caption-band-ok" x={-400} y={ROW_Y[1] + ROOM_H + 30} width={1880} height={1600} fill={`url(#${id}yd)`} />
    {/* the warm spill of the school's windows on the snow */}
    <ellipse cx={540} cy={ROW_Y[1] + ROOM_H + 90} rx={560} ry={70} fill={C.apricot} opacity={0.28} />
    {/* the shovelled path from the front step to the frame floor */}
    <path data-note="caption-band-ok" d={`M470,${ROW_Y[1] + ROOM_H + 52} L610,${ROW_Y[1] + ROOM_H + 52} L780,2300 L300,2300Z`} fill="#BDB2A4" stroke={INK} strokeWidth={4} />
    {Array.from({length: 7}).map((_, i) => <line key={i} x1={470 - i * 26} y1={ROW_Y[1] + ROOM_H + 90 + i * 150} x2={610 + i * 26} y2={ROW_Y[1] + ROOM_H + 90 + i * 150} stroke="#A99E90" strokeWidth={3} opacity={0.7} />)}
    {/* snow banks with blue shadow either side of the path */}
    {[-1, 1].map((sd) => (
      <path key={sd} d={`M${540 + sd * 70},${ROW_Y[1] + ROOM_H + 56} L${540 + sd * 250},2300 L${540 + sd * 330},2300 Q${540 + sd * 170},${ROW_Y[1] + ROOM_H + 300} ${540 + sd * 120},${ROW_Y[1] + ROOM_H + 56}Z`} fill={C.snowS} opacity={0.22} />
    ))}
    {/* bare birches and a low fence at the yard's edges */}
    {[[40, 1.1], [1010, 1.25], [160, 0.85]].map(([x, k], i) => (
      <g key={i} transform={`translate(${x} ${ROW_Y[1] + ROOM_H + 260 + i * 40}) scale(${k})`}>
        <ellipse cx={0} cy={6} rx={46} ry={10} fill={C.snowS} opacity={0.6} />
        <line x1={0} y1={0} x2={4} y2={-330} stroke={C.trunk} strokeWidth={14} />
        <line x1={0} y1={0} x2={4} y2={-330} stroke={INK} strokeWidth={2} opacity={0.4} />
        {[-80, -150, -220, -280].map((yy, j) => <line key={j} x1={2} y1={yy} x2={2 + (j % 2 ? -1 : 1) * (50 - j * 6)} y2={yy - 40} stroke={C.trunk} strokeWidth={5} />)}
        {[-40, -120, -200].map((yy) => <line key={yy} x1={-5} y1={yy} x2={6} y2={yy} stroke="#5C5650" strokeWidth={3} />)}
      </g>
    ))}
    {/* round 5: the low fence stops at two gate posts either side of the path, so it never crosses the footpath */}
    {(() => {
      const top = ROW_Y[1] + ROOM_H + 52, gy = ROW_Y[1] + ROOM_H + 550, t = (gy - top) / (2300 - top);
      const gl = 470 + (300 - 470) * t - 22, gr = 610 + (780 - 610) * t + 22;
      return <g>
        {Array.from({length: 13}).map((_, i) => -40 + i * 95).filter((x) => x < gl - 20 || x > gr + 20).map((x) => (
          <line key={x} x1={x} y1={ROW_Y[1] + ROOM_H + 600} x2={x} y2={ROW_Y[1] + ROOM_H + 530} stroke={C.cedar} strokeWidth={7} />
        ))}
        <line x1={-60} y1={gy} x2={gl} y2={gy} stroke={C.cedar} strokeWidth={6} />
        <line x1={gr} y1={gy} x2={1140} y2={gy} stroke={C.cedar} strokeWidth={6} />
        {[gl, gr].map((x) => <g key={`g${x}`}>
          <rect x={x - 7} y={ROW_Y[1] + ROOM_H + 516} width={14} height={90} rx={3} fill={C.cedar} stroke={INK} strokeWidth={2.5} />
          <ellipse cx={x} cy={ROW_Y[1] + ROOM_H + 516} rx={10} ry={5} fill="#FFFFFF" opacity={0.85} />
        </g>)}
      </g>;
    })()}
    {/* footprints up the path */}
    {Array.from({length: 8}).map((_, i) => <ellipse key={i} cx={530 + (i % 2 ? 18 : -18) + i * 4} cy={ROW_Y[1] + ROOM_H + 120 + i * 60} rx={8} ry={4} fill={C.snowS} opacity={0.8} />)}
    {/* drifting flakes */}
    {Array.from({length: 22}).map((_, i) => <circle key={i} cx={(i * 97 + f * (0.6 + (i % 3) * 0.3)) % 1080} cy={ROW_Y[0] - 200 + ((i * 173 + f * (1.2 + (i % 4) * 0.4)) % 1700)} r={3 + (i % 3)} fill="#FFFFFF" opacity={0.7} />)}
  </g>
);
const House: React.FC<{f: number; lids: number[]; id: string; marker?: number; writing?: number; chairs?: number; clicker?: React.ReactNode; padBlank?: boolean; lit?: number; inset?: React.ReactNode}> =
({f, lids, id, marker = 0, writing = 0, chairs = 0, clicker, lit = 0, inset}) => (
  <g>
    <Schoolyard f={f} id={`${id}y`} />
    {/* roof */}
    <path d={`M${HX - 30},${ROW_Y[0]} L540,${ROW_Y[0] - 170} L${HX + HW + 30},${ROW_Y[0]}Z`} fill="#6B4A3A" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d={`M${HX - 10},${ROW_Y[0] - 8} L540,${ROW_Y[0] - 162} L${HX + HW + 10},${ROW_Y[0] - 8}`} fill="none" stroke={C.snow} strokeWidth={12} strokeLinecap="round" />
    <rect x={500} y={ROW_Y[0] - 118} width={80} height={56} rx={4} fill={C.plaster} stroke={INK} strokeWidth={3} />
    <circle cx={540} cy={ROW_Y[0] - 90} r={18} fill={C.paper} stroke={INK} strokeWidth={3} />
    <line x1={540} y1={ROW_Y[0] - 90} x2={540} y2={ROW_Y[0] - 102} stroke={INK} strokeWidth={3} />
    <line x1={540} y1={ROW_Y[0] - 90} x2={550} y2={ROW_Y[0] - 86} stroke={INK} strokeWidth={3} />
    {/* the section: outer brick, floors of plaster */}
    <rect x={HX} y={ROW_Y[0]} width={HW} height={ROOM_H * 2 + 20} fill={C.brickD} stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const rx = HX + 10 + (i % 3) * ROOM_W, ry = ROW_Y[Math.floor(i / 3)] + 8;
      const lid = lids[i] ?? 0;
      const open = lid > 30;
      return (
        <g key={i}>
          <Brick x={rx + 4} y={ry} w={ROOM_W - 8} h={ROOM_H - 16} id={`${id}r${i}`} row={18} light={0.7} />
          <Window x={rx + 26} y={ry + 26} w={70} h={80} id={`${id}w${i}`} f={f} />
          {i === 1 && lit > 0.01 && <g opacity={lit}>
            <rect x={rx + 4} y={ry} width={ROOM_W - 8} height={ROOM_H - 16} fill="#FFC77A" opacity={0.32} />
            <rect x={rx + 26} y={ry + 26} width={70} height={80} fill="#FFE2A8" opacity={0.85} />
            <circle cx={rx + 61} cy={ry + 66} r={70} fill="#FFD28A" opacity={0.3} />
          </g>}
          {open && <g>
            <circle cx={rx + 125} cy={ry + ROOM_H - 150} r={46} fill={C.spark} opacity={0.28 + 0.08 * Math.sin(f / 6 + i)} />
            <path transform={`translate(${rx + 125} ${ry + ROOM_H - 196}) scale(${0.9 + 0.1 * Math.sin(f / 5 + i)}) rotate(${f * 3})`} d="M0,-18 Q3,-3 18,0 Q3,3 0,18 Q-3,3 -18,0 Q-3,-3 0,-18Z" fill={C.spark} stroke="#7FD9F0" strokeWidth={2} />
          </g>}
          <rect x={rx + 150} y={ry + 34} width={70} height={50} fill={C.cork} stroke={INK} strokeWidth={2.5} />
          <rect x={rx + 4} y={ry + ROOM_H - 70} width={ROOM_W - 8} height={54} fill="#B08A5E" />
          <rect x={rx + 4} y={ry + ROOM_H - 70} width={ROOM_W - 8} height={6} fill="#000" opacity={0.2} />
          {/* the desk and its Lappy */}
          <rect x={rx + 50} y={ry + ROOM_H - 96} width={150} height={14} fill={C.birch} stroke={INK} strokeWidth={2.5} />
          <line x1={rx + 62} y1={ry + ROOM_H - 82} x2={rx + 62} y2={ry + ROOM_H - 28} stroke={INK} strokeWidth={4} />
          <line x1={rx + 188} y1={ry + ROOM_H - 82} x2={rx + 188} y2={ry + ROOM_H - 28} stroke={INK} strokeWidth={4} />
          <Lappy x={rx + 125} y={ry + ROOM_H - 106} s={0.27} lid={lid} spark={open ? 0.8 + 0.2 * Math.sin(f / 6 + i) : 0} f={f + i * 17} id={`${id}l${i}`} detail={false} cues={[12 + i * 9]}
            snore={lid < 2.5 ? 1 : 0} sleepy={lid < 12 ? 0.5 : 0}
            card={<g transform="translate(0 -6)"><RulesCard lines={open ? 3 : lid > 20 ? 2 : 0.6} w={150} h={96} f={f} small /></g>} />
          {/* the teacher's violet pen in the open ground-right room keeps writing */}
          {i === 5 && <g transform={`translate(${rx + 140 + 14 * Math.sin(f / 5)} ${ry + ROOM_H - 196 + 3 * Math.sin(f / 3)}) rotate(-20) scale(0.4)`} opacity={writing}><FountainPen /></g>}
          {/* the desk view the camera pulls back out of, drawn inside room 1 (the S3 through-the-wall move) */}
          {i === 1 && inset && <g>
            <defs><clipPath id={`${id}ic`}><rect x={rx + 4} y={ry} width={ROOM_W - 8} height={ROOM_H - 16} /></clipPath></defs>
            <g clipPath={`url(#${id}ic)`}>{inset}</g>
          </g>}
        </g>
      );
    })}
    {/* the top-floor stair column above the office */}
    <rect x={OFFICE_X} y={ROW_Y[0] + 8} width={HX + HW - OFFICE_X - 10} height={ROOM_H - 16} fill={C.plaster} stroke={INK} strokeWidth={3} />
    {Array.from({length: 6}).map((_, i) => <rect key={i} x={OFFICE_X + 10 + i * 20} y={ROW_Y[0] + ROOM_H - 30 - i * 36} width={HX + HW - OFFICE_X - 30 - i * 20} height={10} fill="#B08A5E" stroke={INK} strokeWidth={2} />)}
    {/* the district office cell, graphite */}
    <g>
      <rect x={OFFICE_X} y={ROW_Y[1] + 8} width={HX + HW - OFFICE_X - 10} height={ROOM_H - 16} fill="#8A8E94" stroke={INK} strokeWidth={3} />
      <rect x={OFFICE_X + 10} y={ROW_Y[1] + 28} width={HX + HW - OFFICE_X - 30} height={22} fill={C.graphiteD} />
      <text x={(OFFICE_X + HX + HW - 10) / 2} y={ROW_Y[1] + 45} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={C.cream}>DISTRICT</text>
      <rect x={OFFICE_X + 12} y={ROW_Y[1] + ROOM_H - 96} width={HX + HW - OFFICE_X - 34} height={12} fill={C.birch} stroke={INK} strokeWidth={2} />
      <g transform={`translate(${OFFICE_X + 22} ${ROW_Y[1] + ROOM_H - 150}) scale(0.18)`}><Notepad x={0} y={0} /></g>
      {marker < 0.01 && <Marker x={OFFICE_X + 76} y={ROW_Y[1] + ROOM_H - 104} s={0.3} rot={-8} />}
    </g>
    {/* front step, chair ring and the clicker */}
    <rect x={HX - 40} y={ROW_Y[1] + ROOM_H + 12} width={HW + 80} height={40} fill="#9A8F84" stroke={INK} strokeWidth={4} />
    {chairs > 0 && Array.from({length: 9}).map((_, i) => i).sort((a, c) => Math.sin((a / 9) * Math.PI * 2) - Math.sin((c / 9) * Math.PI * 2)).map((i) => {
      const a = (i / 9) * Math.PI * 2, k = clamp01(chairs * 9 - i);
      const cx = 290 + Math.cos(a) * 170, cy = ROW_Y[1] + ROOM_H + 380 + Math.sin(a) * 46;
      const sc = (1.55 + 0.25 * Math.sin(a)) * (0.6 + 0.4 * k);
      const face = Math.cos(a) > 0 ? -1 : 1;
      return k > 0 ? (
        <g key={i} transform={`translate(${cx} ${cy}) scale(${sc * face} ${sc})`} opacity={k}>
          <ellipse cx={0} cy={23} rx={22} ry={6} fill="#000" opacity={0.25} />
          <line x1={-11} y1={-32} x2={-13} y2={22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <line x1={9} y1={-32} x2={11} y2={22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <rect x={-15} y={-38} width={28} height={13} rx={3} fill={C.nickel} stroke={INK} strokeWidth={2.5} />
          <path d="M-14,-6 L16,-6 L22,4 L-8,4Z" fill={C.nickel} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <line x1={-6} y1={4} x2={20} y2={22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={4} x2={-6} y2={22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      ) : null;
    })}
    {clicker}
    {/* the district's graphite marker hovering over the whole building (button) */}
    {/* the district's marker, half size, settles onto the right roof slope with a contact shadow, uncapped, nothing written */}
    {marker > 0.01 && (() => {
      // round 3: the district's marker HOVERS uncapped over the right roof slope at a readable size, bobbing, its soft shadow
      // on the snow of the roof, in the sky the final rise leaves above the building
      const slope = 170 / (HX + HW + 30 - 540), ang = (Math.atan(slope) * 180) / Math.PI;
      const mx = 790, roofY = ROW_Y[0] - 170 + (mx - 540) * slope;
      const k = clamp01(marker * 1.3);
      // round 5: smaller (about a fifth of the roof), capped with its FNSBSD clip so it reads as a marker, and it is SET DOWN
      // on the right slope with a small bounce and a contact shadow, never left floating
      const hover = 15 + (1 - k) * 150;
      return <g opacity={clamp01(marker * 1.6)}>
        <ellipse cx={mx - 6} cy={roofY - 3} rx={92 * (0.6 + 0.4 * k)} ry={9} fill="#1A1014" opacity={0.34 * k} transform={`rotate(${ang} ${mx} ${roofY})`} />
        <Marker x={mx} y={roofY - hover} rot={ang} s={0.75} label={false} shadow={false} />
      </g>;
    })()}
  </g>
);

/** the nickel clicker on the front step: its digits roll as a blur (no number a claim doesn't give) under the ABOUT sticker */
const Clicker: React.FC<{x: number; y: number; f: number; sticker: number}> = ({x, y, f, sticker}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={66} rx={70} ry={12} fill="#000" opacity={0.25} />
    <rect x={-64} y={-52} width={128} height={110} rx={30} fill={C.nickel} stroke={INK} strokeWidth={4} />
    <rect x={-56} y={-44} width={112} height={18} rx={9} fill="#D4D8DC" opacity={0.8} />
    <rect x={-44} y={-18} width={88} height={40} rx={4} fill="#1E2226" stroke={INK} strokeWidth={3} />
    {sticker < 0.5 && [0, 1].map((d) => <rect key={d} x={-34 + d * 38} y={-12 + ((f * 7 + d * 13) % 26) * 0.4} width={30} height={22} rx={3} fill="#E8EDF0" opacity={0.45} />)}
    <rect x={-14} y={-80} width={28} height={30} rx={6} fill={C.nickelD} stroke={INK} strokeWidth={3} transform={`translate(0 ${Math.abs(Math.sin(f / 3)) * 6 * (1 - sticker)})`} />
    {sticker > 0.01 && (
      <g transform={`translate(0 2) rotate(${-6 + settle(sticker * 20, 0, 4)}) scale(${0.6 + 0.4 * clamp01(sticker)})`} opacity={clamp01(sticker * 2)}>
        <rect x={-105} y={-30} width={210} height={60} rx={10} fill={C.cream} stroke={INK} strokeWidth={4} />
        <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={32} fill={INK}>ABOUT 24</text>
      </g>
    )}
  </g>
);

/** the classroom set behind the hero desk */
const Classroom: React.FC<{f: number; id: string; deskY?: number; winX?: number}> = ({f, id, deskY = 900, winX = 70}) => (
  <g>
    <Brick x={-300} y={-200} w={1680} h={deskY + 220} id={`${id}wall`} row={46} light={0.45} />
    <Window x={winX} y={300} w={330} h={380} id={`${id}win`} f={f} />
    <rect x={720} y={360} width={300} height={220} fill={C.cork} stroke={INK} strokeWidth={4} />
    {[[750, 390, '#F3EBDD'], [860, 410, '#E8D9B5'], [790, 480, '#F3EBDD']].map(([x, y, c], i) => (
      <g key={i}><rect x={x as number} y={y as number} width={90} height={64} fill={c as string} stroke={INK} strokeWidth={2} transform={`rotate(${i * 3 - 3} ${x} ${y})`} /><circle cx={(x as number) + 45} cy={(y as number) + 6} r={5} fill={C.violet} /></g>
    ))}
    {/* low sun raking across the wall */}
    <path d={`M${winX + 330},300 L1380,${deskY - 120} L1380,${deskY + 40} L${winX + 330},680Z`} fill={C.apricot} opacity={0.14 + 0.02 * Math.sin(f / 40)} />
    <Desk y={deskY} id={`${id}desk`} edgeY={deskY + 520} f={f} />
  </g>
);

// ------------------------------------------------------------------ S1: down into one desk
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const dive = easeIO(f, b(4) - 18, 18);
  const inDesk = f >= b(4) - 1;
  const [rcx, rcy] = roomCentre(1);
  const camH: Cam = {z: lerp(1.02 + 0.05 * easeIO(f, 0, 60), 3.6, dive), fx: lerp(540, rcx, dive), fy: lerp(716, rcy + 30, dive)};
  const settleZ = 1.12 - 0.12 * ease(f, b(4) - 1, 20) + 0.03 * easeIO(f, b(4) + 20, 180);
  const camD: Cam = {z: settleZ, fx: 540 + 20 * Math.sin(f / 70), fy: 900};
  const snap = clamp01((f - (b(4) - 6)) / 6);
  const cardY = lerp(-420, 0, snap);
  const act = objectAct(f, [b(4), b(6)], {toward: [1, 1], seed: 3});
  const padIn = ease(f, b(5) - 4, 20);
  const tagIn = ease(f, b(6), 14);
  const lean = 6 * easeIO(f, b(6), 20);
  const T = [b(2), b(4) + 8, b(5), b(6)];
  return (
    <Frame p={p} cam={inDesk ? camD : camH} bg={inDesk ? C.brickD : '#3B2A33'}
      overlay={<>
        <Plate text="AI RULES, ONE DESK AT A TIME" y={500} size={40} p={inDesk ? 0 : 1 - clamp01((f - (b(4) - 14)) / 8)} />
        <Plate text="ABOUT 24 PARENTS · IN THE ROOM" y={1250} size={30} p={plateSeq(f, T, 0)} />
        <Plate text="STEP ONE · A COMMUNITY CONVERSATION" y={1250} size={28} p={plateSeq(f, T, 1)} />
        <Plate text="FAIRBANKS SCHOOLS · AI POLICY · WORK BEGINS" y={1250} size={28} p={plateSeq(f, T, 2)} />
        <Plate text="PER ALASKA'S NEWS SOURCE" y={1250} size={28} p={plateSeq(f, T, 3)} />
      </>}>
      {!inDesk ? (
        <g>
          <rect data-note="caption-band-ok" x={-400} y={-400} width={1880} height={2720} fill="#3B2A33" />
          <House f={f} lids={LIDS_F1} id="s1h" chairs={ease(f, 2, 30)} clicker={<g transform={`translate(790 ${ROW_Y[1] + ROOM_H + 330}) scale(1.5)`}><Clicker x={0} y={0} f={f} sticker={ease(f, b(2), 10)} /></g>} />
        </g>
      ) : (
        <g>
          <Classroom f={f} id="s1c" />
          <g transform={`translate(${lerp(1200, 0, padIn)} 0)`}>
            <g transform={`rotate(${-8 + 3 * settle(f, b(5) + 16, 1, 8)} 850 1080)`}><Notepad x={775} y={925} w={240} h={190} box={ease(f, b(5) + 10, 20)} /></g>
            <Marker x={860} y={1150} rot={-24 + 10 * clamp01((f - b(5) - 16) / 12)} s={0.9} />
            {tagIn > 0.01 && <g transform={`translate(880 ${868 - 30 * (1 - tagIn)}) rotate(${settle(f, b(6) + 8, 8, 7)})`} opacity={tagIn}>
              <rect x={-125} y={-26} width={250} height={40} rx={6} fill={C.cream} stroke={INK} strokeWidth={3} />
              <text x={0} y={2} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>ALASKA'S NEWS SOURCE</text>
            </g>}
          </g>
          <Lappy x={LX} y={LY} s={LS} lid={10 + 1.5 * Math.sin(Math.max(0, f - b(4)) / 1.2) * Math.exp(-Math.max(0, f - b(4)) / 10)} spark={0.3} f={f} id="s1lap" cues={[b(4), b(6)]}
            act={{...act, lean: act.lean + lean}} look={0.6 * padIn}
            card={<g transform={`translate(0 ${cardY}) rotate(${settle(f, b(4), 3, 6)})`}><RulesCard lines={0} f={f} /></g>} />
          {/* round 3: the hand LEAVES, never fades. A wrist lift first, then an eased pull-back off the right edge */}
          {f > b(4) - 8 && f < b(4) + 60 && (() => {
            const lift = easeIO(f, b(4) + 26, 8), pull = interpolate(f, [b(4) + 30, b(4) + 56], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
            return <Hand f={f} x={LX + LS * 152 + 980 * pull} y={LY + LS * (lidTop(10) - 96 + cardY) - 70 * lift - 60 * pull} s={1.08} angle={22 - 16 * lift + 6 * pull} grip="tripod" skin={C.skin} sleeve={C.oat} cuff={C.oatD} arm={760} knit cues={[b(4)]}><FountainPen capped={1} /></Hand>;
          })()}
          {f >= b(4) && f < b(4) + 10 && <g transform={`translate(${LX} ${LY + LS * (lidTop(10) - 110)})`} opacity={1 - (f - b(4)) / 10}>
            {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={Math.cos(i) * 200} y1={Math.sin(i) * 60 - 200} x2={Math.cos(i) * 260} y2={Math.sin(i) * 80 - 220} stroke={C.cream} strokeWidth={6} strokeLinecap="round" />)}
          </g>}
        </g>
      )}
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: most lids shut
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const row = f >= b(8) - 8;
  const plateIn = ease(f, 4, 16);
  const truck = easeIO(f, b(8) - 8, b(9) - b(8) + 8);
  const GRID_LIDS = [0, 0, 92, 0, 95, 0, 0, 0, 0];
  const push = easeIO(f, b(9), 24);
  const flick = f >= b(9) && f < b(9) + 14 ? (Math.floor((f - b(9)) / 3) % 2) : 1;
  const T = [12, b(8)];
  return (
    <Frame p={p} cam={row ? {z: 1 + 0.04 * truck + 0.06 * push, fx: 540, fy: lerp(900, 880, push)} : {z: 1.06 + 0.05 * easeIO(f, 16, 160), fx: 540, fy: 1000}}
      overlay={<>
        {/* round 5: plates sit in the gap under the cubby shelf, clear of the top row's open laptop */}
        <Plate text="SUPERINTENDENT LUKE MEINERT · AN INITIAL STEP" y={490} size={26} p={plateSeq(f, T, 0, {end: b(9) - 2})} />
        <Plate text="MEINERT · AI GENERALLY NOT ALLOWED IN MOST CLASSROOMS" y={490} size={26} p={plateSeq(f, T, 1, {end: b(9) - 2})} />
      </>}>
      {!row ? (
        <g>
          <Classroom f={f} id="s2c" deskY={1000} winX={600} />
          <Lappy x={915} y={1140} s={0.74} lid={11} f={f} id="s2lap" detail={false} look={-0.8} sleepy={0.3} cues={[16]} />
          <g transform={`translate(440 ${lerp(1500, 1110, plateIn)}) rotate(${-3 + settle(f, 16, 2, 6)}) scale(1.15)`}>
            <ellipse cx={8} cy={92} rx={330} ry={18} fill="#000" opacity={0.3} />
            <path d="M-320,90 L-290,-90 L290,-90 L320,90Z" fill={C.edge} stroke={INK} strokeWidth={5} />
            <rect x={-280} y={-80} width={560} height={150} rx={10} fill={C.enamel} stroke={INK} strokeWidth={5} />
            <rect x={-268} y={-68} width={536} height={126} rx={6} fill="none" stroke={C.nickelD} strokeWidth={3} />
            <text x={0} y={22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={64} letterSpacing={6} fill={INK}>MEINERT</text>
            <rect x={-260 + ((f * 14) % 700)} y={-80} width={40} height={150} fill="#FFFFFF" opacity={0.35} transform="skewX(-20)" />
          </g>
          <Marker x={760} y={1262} rot={-8} s={0.9} />
        </g>
      ) : (
        <g>
          {/* overhead: the classroom floor, raking window light, a cubby wall along the top, then a 3 x 3 grid of desks held
              inside x 80 to 1000 and above the caption (round 2: the grid ran off both edges and under the caption) */}
          <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill="#8E6A4C" />
          {Array.from({length: 16}).map((_, i) => <line key={i} x1={-200} y1={i * 130} x2={1480} y2={i * 130} stroke="#7A5A40" strokeWidth={5} />)}
          {Array.from({length: 16}).map((_, i) => <line key={`v${i}`} x1={-200 + ((i * 260) % 1680)} y1={Math.floor(i / 2) * 130 + (i % 2) * 130} x2={-200 + ((i * 260) % 1680)} y2={Math.floor(i / 2) * 130 + (i % 2) * 130 + 130} stroke="#7A5A40" strokeWidth={3} opacity={0.6} />)}
          {/* the cubby wall along the top: coat hooks, backpacks, mittens. Round 3: each cubby has an inner shadow on its left
              wall and top, and the window's side light washing its right wall */}
          <defs>
            <linearGradient id="s2cubL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#120A06" stopOpacity={0.75} /><stop offset="0.45" stopColor="#120A06" stopOpacity={0} /><stop offset="0.75" stopColor="#FFD9A0" stopOpacity={0} /><stop offset="1" stopColor="#FFD9A0" stopOpacity={0.42} /></linearGradient>
            <linearGradient id="s2cubT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120A06" stopOpacity={0.7} /><stop offset="1" stopColor="#120A06" stopOpacity={0} /></linearGradient>
          </defs>
          <rect x={-200} y={-200} width={1480} height={600} fill="#6B4A3A" stroke={INK} strokeWidth={5} />
          <rect x={-200} y={-200} width={1480} height={600} fill="#FFD9A0" opacity={0.08} />
          {Array.from({length: 8}).map((_, i) => (
            <g key={`c${i}`}>
              <rect x={-120 + i * 170} y={130} width={150} height={240} fill="#4E3428" stroke={INK} strokeWidth={4} />
              <rect x={-120 + i * 170} y={130} width={150} height={240} fill="url(#s2cubL)" />
              <rect x={-120 + i * 170} y={130} width={150} height={44} fill="url(#s2cubT)" />
              <circle cx={-45 + i * 170} cy={160} r={8} fill={C.nickel} stroke={INK} strokeWidth={2} />
              {i % 3 !== 1 && <g transform={`rotate(${2 * Math.sin(f / 30 + i)} ${-45 + i * 170} 160)`}>
                <path d={`M${-90 + i * 170},${176} q45,-14 90,0 l8,160 q-53,16 -106,0Z`} fill={['#5E6E8C', '#B97A45', '#8C4635', '#C9A25E'][i % 4]} stroke={INK} strokeWidth={3} />
                <path d={`M${-90 + i * 170},${176} q20,-6 40,-4 l-6,170 q-20,-2 -42,-6Z`} fill="#000" opacity={0.22} />
                <path d={`M${-6 + i * 170},${180} l6,150`} stroke="#FFE2B0" strokeWidth={5} opacity={0.45} strokeLinecap="round" />
              </g>}
              {/* round 5: a readable lunchbox (handle, lid seam, latch) and a pair of mittens on the hook, never bare white blobs */}
              {i % 3 === 1 && <g>
                <path d={`M${-68 + i * 170},${262} q27,-30 54,0`} stroke={C.nickelD} strokeWidth={6} fill="none" strokeLinecap="round" />
                <path d={`M${-68 + i * 170},${262} q27,-30 54,0`} stroke={INK} strokeWidth={2} fill="none" />
                <rect x={-92 + i * 170} y={262} width={102} height={84} rx={10} fill="#5E6E8C" stroke={INK} strokeWidth={3} />
                <rect x={-92 + i * 170} y={262} width={102} height={26} rx={8} fill="#7387A8" stroke={INK} strokeWidth={3} />
                <rect x={-48 + i * 170} y={282} width={14} height={16} rx={3} fill={C.nickel} stroke={INK} strokeWidth={2} />
                <rect x={-92 + i * 170} y={262} width={22} height={84} rx={8} fill="#000" opacity={0.18} />
                <g transform={`rotate(${3 * Math.sin(f / 26 + i)} ${-45 + i * 170} 166)`}>
                  <path d={`M${-62 + i * 170},${170} l-6,44 q-2,18 14,20 l14,0 q12,-2 10,-18 l-4,-46Z`} fill="#8C4635" stroke={INK} strokeWidth={2.5} />
                  <path d={`M${-36 + i * 170},${170} l2,46 q2,18 16,18 l12,-2 q12,-4 8,-20 l-10,-42Z`} fill="#A0553F" stroke={INK} strokeWidth={2.5} />
                  <path d={`M${-66 + i * 170},${222} l30,0 M${-34 + i * 170},${222} l30,-2`} stroke={C.cream} strokeWidth={4} />
                </g>
              </g>}
              <rect x={-124 + i * 170} y={368} width={158} height={12} fill="#8A6450" stroke={INK} strokeWidth={2} />
            </g>
          ))}
          <rect x={-200} y={380} width={1480} height={24} fill="#000" opacity={0.32} />
          {/* raking window light with the mullion shadows cutting through it, across the floor and the desks */}
          {[0, 1, 2].map((i) => {
            const x0 = -260 + i * 520;
            return <g key={`w${i}`} opacity={0.9 + 0.1 * Math.sin(f / 30 + i)}>
              <path d={`M${x0},404 L${x0 + 330},404 L${x0 + 790},1560 L${x0 + 460},1560Z`} fill="#FFD9A0" opacity={0.17} />
              <path d={`M${x0 + 155},404 L${x0 + 175},404 L${x0 + 635},1560 L${x0 + 615},1560Z`} fill="#2A1A10" opacity={0.28} />
              {[0, 1, 2].map((k) => { const t = (k + 1) / 4, ya = 404 + t * 1156, xa = x0 + t * 460; return <path key={k} d={`M${xa},${ya} L${xa + 330},${ya} L${xa + 336},${ya + 16} L${xa + 6},${ya + 16}Z`} fill="#2A1A10" opacity={0.26} />; })}
            </g>;
          })}
          <g transform={`translate(${6 * Math.sin(f / 40)} 0)`}>
            {GRID_LIDS.map((lid, i) => {
              const c = i % 3, r = Math.floor(i / 3);
              // round 3: a larger grid that fills down to the caption band, each Lappy upright and wholly inside its own desk card
              const x = 200 + c * 340, y = 620 + r * 268;
              const open = lid > 30;
              return (
                <g key={i}>
                  {/* the desk's long raking shadow, down and right, away from the windows */}
                  <path d={`M${x - 150},${y + 112} L${x + 160},${y + 112} L${x + 230},${y + 150} L${x - 80},${y + 150}Z`} fill="#1A0F08" opacity={0.3} />
                  <path d={`M${x + 160},${y - 136} L${x + 196},${y - 110} L${x + 230},${y + 150} L${x + 160},${y + 112}Z`} fill="#1A0F08" opacity={0.22} />
                  <rect x={x - 156} y={y - 140} width={312} height={252} rx={8} fill={C.birch} stroke={INK} strokeWidth={3.5} />
                  <rect x={x - 148} y={y - 132} width={296} height={10} rx={3} fill="#F1DDB4" opacity={0.85} />
                  <rect x={x - 156} y={y + 100} width={312} height={12} rx={4} fill={C.edge} stroke={INK} strokeWidth={2.5} />
                  <Lappy x={x} y={y + 66} s={0.54} lid={lid} spark={open ? (i === 4 ? flick : 1) * (0.8 + 0.2 * Math.sin(f / 5 + i)) : 0} f={f + i * 23} id={`s2l${i}`} detail={false} cues={[b(8), b(9)]}
                    snore={open ? 0 : 1} sleepy={0.6} />
                  {/* snore bubbles drift up from the shut lids */}
                  {!open && [0, 1].map((k) => {
                    const ph = ((f + i * 19 + k * 40) % 80) / 80;
                    return <circle key={k} cx={x + 60 + 20 * Math.sin(ph * 6 + i)} cy={y - 10 - ph * 110} r={6 + ph * 10} fill="none" stroke={C.cream} strokeWidth={2.5} opacity={0.6 * (1 - ph)} />;
                  })}
                </g>
              );
            })}
          </g>
        </g>
      )}
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: teacher by teacher (the signature)
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const notch = (at: number) => clamp01((f - at) / 4) + settle(f, at + 4, 0.08, 4);
  const lid = 10 + 8 * notch(b(10) + 10) + 8 * notch(b(11)) + 9 * notch(b(12));
  // the hand enters AFTER the matched-spark cut, on 'teacher' (about 13.84 s), slides in from the right, then writes
  const handIn = easeIO(f, b(10), 9);
  const lines = clamp01((f - b(10) - 7) / 12) + clamp01((f - b(11) + 6) / 8) + clamp01((f - b(12) + 4) / 8);
  const act = objectAct(f, [b(10), b(12)], {toward: [1, 1], seed: 5});
  const T = [b(10), b(11), b(13)];
  // THE SIGNATURE PULLBACK, one continuous move (round 2: it read as a hard cut). The desk camera eases back for 8 frames,
  // then hands off to the dollhouse camera framed so room 1's interior exactly fills the frame, with the desk view drawn
  // INSIDE that room at the same screen size. The zoom then runs out through the wall (log scale, fast start), the desk
  // view shrinks into the top-middle room and dissolves into the room's own Lappy by about the tenth frame.
  const P0 = b(13), HAND = P0 + 8, ZD = 30;
  // round 3: the hand leaves by a wrist lift and an eased pull-back off the right edge as the pullback starts (never a fade)
  const handLift = easeIO(f, P0 - 4, 6);
  const handOut = interpolate(f, [P0 - 1, P0 + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const deskZ = 1.05 + 0.08 * easeIO(f, 0, P0) - 0.22 * easeIO(f, P0, 8);
  const zHand = 1.05 + 0.08 - 0.22;
  const house = f >= HAND;
  const [rcx] = roomCentre(1);
  const RIX = HX + 10 + ROOM_W + 4, RIY = ROW_Y[0] + 8, RIW = ROOM_W - 8, RIH = ROOM_H - 16;
  const Z0 = 1920 / RIH, ZF = 0.95;
  const u = interpolate(f, [HAND, HAND + ZD], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const zh = Math.exp(Math.log(Z0) + u * (Math.log(ZF) - Math.log(Z0)));
  const cw = clamp01((Z0 - zh) / (Z0 - ZF));
  const camHouse: Cam = {z: zh, fx: lerp(RIX + RIW / 2, 540, cw), fy: lerp(RIY + RIH / 2, 742, cw)};
  const insetK = RIH / 1920;
  const insetO = 1 - clamp01((f - HAND - 3) / 7);
  const deskWorld = (id: string) => (
    <g>
      <Classroom f={f} id={id} />
      <Lappy x={LX} y={LY} s={LS} lid={lid} spark={0.4 + 0.6 * clamp01(lines / 3)} f={f} id={`${id}lap`} cues={[b(10), b(12)]} act={act} look={0.5}
        card={<RulesCard lines={lines} f={f} />} />
      {f >= b(10) && (
        <Hand f={f} x={cardPt(lid, Math.min(2, Math.floor(lines)), lines - Math.floor(lines))[0] + 760 * (1 - handIn) + 980 * handOut} y={cardPt(lid, Math.min(2, Math.floor(lines)), 0)[1] + 120 * (1 - handIn) - 70 * handLift - 50 * handOut}
          s={1.08} angle={26 - 16 * handLift + 6 * handOut} grip="tripod" write={f < b(13) && handIn > 0.9 ? 1 : 0} skin={C.skin} sleeve={C.oat} cuff={C.oatD} arm={760} knit cues={[b(10), b(11), b(12)]}><FountainPen /></Hand>
      )}
    </g>
  );
  const pencilRoll = clamp01((f - (p.dur - 26)) / 26);
  return (
    <Frame p={p} cam={house ? camHouse : {z: deskZ, fx: 470, fy: 860}}
      bg={house ? '#3B2A33' : C.brickD}
      overlay={<>
        <Plate text="AI ON AN ASSIGNMENT · TEACHER SETS THE RULES" y={1250} size={26} p={plateSeq(f, T, 0)} />
        <Plate text="ONE LINE · ONE NOTCH" y={1250} size={30} p={plateSeq(f, T, 1)} />
        <Plate text="WHERE ALLOWED · TEACHER BY TEACHER" y={500} size={34} p={f >= HAND + 12 ? ease(f, HAND + 12, 10) : 0} />
      </>}>
      {house ? (
        <g>
          <rect data-band="ok" x={-400} y={-400} width={1880} height={2720} fill="#3B2A33" />
          <House f={f} lids={LIDS_S3} id="s3h" writing={1}
            inset={insetO > 0.01 ? (
              <g opacity={insetO}>
                <g transform={`translate(${RIX + RIW / 2 - 540 * insetK} ${RIY}) scale(${insetK}) translate(${540 - 470 * zHand} ${960 - 860 * zHand}) scale(${zHand})`}>{deskWorld('s3i')}</g>
              </g>
            ) : undefined} />
          {/* the stubborn pencil rolls along the front step and out of frame right, into the next shot */}
          {pencilRoll > 0 && <g transform={`translate(${lerp(-200, 1300, pencilRoll)} ${ROW_Y[1] - 6}) scale(0.5)`}><Pencil x={0} y={-12 * Math.abs(Math.sin(f / 2.2))} rot={5 * Math.sin(f / 2.2)} f={f} /></g>}
        </g>
      ) : deskWorld('s3c')}
    </Frame>
  );
};
const LX = 470, LY = 1120, LS = 1.35;
/** a point on card line i (0..3) at fraction u across, in screen px, for Lappy at LX, LY, LS */
const cardPt = (lid: number, i: number, u: number): [number, number] => [LX + LS * (-120 + 240 * u), LY + LS * (lidTop(lid) - 220 + 74 + i * 36 + 4)];
const lidTop = (lid: number) => {
  const a = (lid * Math.PI) / 180;
  return -74 - 300 * Math.sin(a) + 300 * Math.cos(a) * 0.25;
};

// ------------------------------------------------------------------ S4: the pencil's case
const Pencil: React.FC<{x: number; y: number; rot: number; f: number; proud?: number; plain?: boolean}> = ({x, y, rot, f, proud = 0, plain = false}) => (
  <g transform={`translate(${x} ${y - proud * 20}) rotate(${rot})`}>
    <ellipse cx={0} cy={30} rx={110} ry={9} fill="#000" opacity={0.2} />
    <rect x={-100} y={-18} width={170} height={36} rx={4} fill={C.cedar} stroke={INK} strokeWidth={3.5} />
    <rect x={-100} y={-18} width={170} height={10} fill="#D79A62" />
    <path d="M70,-18 L118,0 L70,18Z" fill="#E8C9A0" stroke={INK} strokeWidth={3} />
    <path d="M104,-5 L118,0 L104,5Z" fill="#3A3A3A" />
    <rect x={-124} y={-18} width={26} height={36} rx={6} fill="#E89AA8" stroke={INK} strokeWidth={3} />
    <rect x={-102} y={-20} width={12} height={40} fill={C.nickel} stroke={INK} strokeWidth={2} />
    {!plain && <circle cx={10} cy={-2} r={6} fill={INK} />}{!plain && <circle cx={34} cy={-2} r={6} fill={INK} />}
    {!plain && <path d={`M8,-14 L18,${-16 - 3 * Math.sin(f / 9)}`} stroke={INK} strokeWidth={3} />}{!plain && <path d={`M32,-16 L42,-14`} stroke={INK} strokeWidth={3} />}
    {plain && <rect x={-60} y={4} width={110} height={4} rx={2} fill="#8A5A30" opacity={0.6} />}
  </g>
);
const Books: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    {[['#5E6E8C', 0, 0], ['#8C4635', -8, -40], ['#C9A25E', 6, -78]].map(([c, dx, dy], i) => (
      <g key={i} transform={`translate(${dx} ${dy})`}>
        <rect x={-90} y={-38} width={180} height={38} rx={4} fill={c as string} stroke={INK} strokeWidth={3.5} />
        <rect x={-84} y={-32} width={168} height={8} fill={C.paper} opacity={0.85} />
      </g>
    ))}
  </g>
);
const NickelScale: React.FC<{x: number; y: number; tilt: number; f: number; left: React.ReactNode; right: React.ReactNode}> = ({x, y, tilt, f, left, right}) => {
  const ang = tilt * 14 + Math.sin(f / 13) * 0.6;
  const r = (ang * Math.PI) / 180, half = 250;
  const L = {x: -half * Math.cos(r), y: -330 + half * Math.sin(r)}, R = {x: half * Math.cos(r), y: -330 - half * Math.sin(r)};
  const glint = ((f * 9) % 900) - 450;
  // round 2: modelled nickel (a cylinder gradient on the column, a specular streak on the beam, dished pans with a rim
  // highlight) and a long raking cast shadow on the birch, so the largest object in S4 isn't a flat line drawing
  const pan = (px: number, py: number, kids: React.ReactNode, k: string) => (
    <g transform={`translate(${px} ${py})`}>
      <path d="M0,0 L-110,150 M0,0 L110,150" stroke={INK} strokeWidth={6} />
      <path d="M0,0 L-110,150 M0,0 L110,150" stroke="#C9CDD2" strokeWidth={3} />
      <circle r={9} fill="url(#nkCyl)" stroke={INK} strokeWidth={3} />
      <ellipse cx={4} cy={176} rx={120} ry={16} fill="#000" opacity={0.18} />
      <path d="M-132,156 Q0,206 132,156 Z" fill="url(#nkPan)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx={0} cy={156} rx={132} ry={20} fill="url(#nkDish)" stroke={INK} strokeWidth={4} />
      <path d="M-112,150 Q-40,140 40,142" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.75} strokeLinecap="round" />
      <path d={`M-90,176 Q-30,188 20,186`} stroke="#E7EAED" strokeWidth={3} fill="none" opacity={0.7} strokeLinecap="round" />
      <g transform="translate(0 150)" key={k}>{kids}</g>
      {/* round 5: the left pan's front hanger wires drawn over its load, so the tall book stack never hides how the pan hangs */}
      {k === 'l' && <g>
        <path d="M0,0 L-118,154 M0,0 L118,154" stroke={INK} strokeWidth={5} />
        <path d="M0,0 L-118,154 M0,0 L118,154" stroke="#D5D9DD" strokeWidth={2.5} />
        <circle r={10} fill="url(#nkCyl)" stroke={INK} strokeWidth={3} />
      </g>}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id="nkCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6E7379" /><stop offset="0.3" stopColor="#E9ECEF" /><stop offset="0.55" stopColor={C.nickel} /><stop offset="1" stopColor="#5E6368" /></linearGradient>
        <linearGradient id="nkBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F1F3F5" /><stop offset="0.45" stopColor={C.nickel} /><stop offset="1" stopColor="#62676C" /></linearGradient>
        <linearGradient id="nkPan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.nickel} /><stop offset="1" stopColor="#5E6368" /></linearGradient>
        <radialGradient id="nkDish" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stopColor="#F4F6F8" /><stop offset="0.6" stopColor="#BFC4C9" /><stop offset="1" stopColor="#8A8F95" /></radialGradient>
      </defs>
      {/* the long raking cast shadow on the desk, away from the window light */}
      <path d={`M-150,6 L150,6 L520,60 L230,74Z`} fill="#000" opacity={0.18} />
      <path d={`M-14,0 L14,0 L${360 + ang * 2},44 L${330 + ang * 2},50Z`} fill="#000" opacity={0.16} />
      <ellipse cx={0} cy={10} rx={200} ry={22} fill="#000" opacity={0.3} />
      <path d="M-150,0 L150,0 L110,-40 L-110,-40Z" fill="url(#nkCyl)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-104,-34 L104,-34" stroke="#FFFFFF" strokeWidth={3} opacity={0.6} />
      <rect x={-16} y={-330} width={32} height={292} fill="url(#nkCyl)" stroke={INK} strokeWidth={4} />
      <rect x={-9} y={-322} width={5} height={276} rx={2} fill="#FFFFFF" opacity={0.75} />
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={INK} strokeWidth={22} strokeLinecap="round" />
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke="url(#nkBeam)" strokeWidth={15} strokeLinecap="round" />
      <g transform={`rotate(${-ang} 0 -330)`}>
        <rect x={-half + 10} y={-336} width={2 * half - 20} height={3} fill="#FFFFFF" opacity={0.85} />
        <rect x={glint - 30} y={-337} width={60} height={5} rx={2} fill="#FFFFFF" opacity={0.9 * (Math.abs(glint) < half ? 1 : 0)} />
      </g>
      <circle cx={0} cy={-330} r={22} fill="url(#nkCyl)" stroke={INK} strokeWidth={4} />
      <circle cx={-6} cy={-336} r={6} fill="#FFFFFF" opacity={0.8} />
      {pan(L.x, L.y, left, 'l')}
      {pan(R.x, R.y, right, 'r')}
    </g>
  );
};
/** S4's own set: the reading corner wall (plaster, a slate board, a cedar bookshelf), so the classroom wall isn't repeated */
const ReadingWall: React.FC<{f: number; deskY: number}> = ({f, deskY}) => {
  const spines = ['#5E6E8C', '#8C4635', '#C9A25E', '#6B4A3A', '#A9AEB4', '#B97A45', '#5E6E8C', '#C08A55', '#8C4635', '#E4C796'];
  return (
    <g>
      <rect x={-300} y={-200} width={1680} height={deskY + 220} fill={C.plaster} />
      <rect x={-300} y={deskY - 150} width={1680} height={150} fill="#D9CDB8" />
      <line x1={-300} y1={deskY - 150} x2={1380} y2={deskY - 150} stroke={C.edge} strokeWidth={10} />
      {/* the slate board, upper left, a few chalk strokes (no words) */}
      <rect x={40} y={250} width={470} height={330} rx={6} fill={C.cedar} stroke={INK} strokeWidth={5} />
      <rect x={60} y={270} width={430} height={290} fill="#34373D" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${100},${320 + i * 70} q60,-18 120,0 t120,0 t100,-6`} stroke="#E8E4DA" strokeWidth={5} fill="none" opacity={0.75} strokeLinecap="round" />)}
      <rect x={60} y={560} width={430} height={18} fill={C.edge} stroke={INK} strokeWidth={3} />
      {/* the cedar bookshelf, right */}
      <rect x={640} y={220} width={440} height={deskY - 230} fill="#8A5B36" stroke={INK} strokeWidth={5} />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={656} y={240 + r * 200} width={408} height={180} fill="#5A3A26" />
          {spines.map((c, i) => {
            const h = 120 + ((i * 37 + r * 11) % 50), w = 30 + ((i * 13 + r) % 14);
            const x = 664 + i * 39;
            return x + w < 1060 ? <rect key={i} x={x} y={420 + r * 200 - h} width={w} height={h} fill={c} stroke={INK} strokeWidth={2.5} transform={i === 7 && r === 1 ? `rotate(-12 ${x} ${420 + r * 200})` : undefined} /> : null;
          })}
          <rect x={640} y={420 + r * 200} width={440} height={20} fill="#A9763A" stroke={INK} strokeWidth={3} />
        </g>
      ))}
      {/* low sun raking across the wall */}
      <path d={`M-300,200 L1380,${deskY - 200} L1380,${deskY} L-300,560Z`} fill={C.apricot} opacity={0.12 + 0.02 * Math.sin(f / 40)} />
      <Desk y={deskY} id="s4desk" edgeY={deskY + 520} f={f} front="library" />
    </g>
  );
};
const SX = 470, SY = 1170, SK = 1.25;
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const ream = ease(f, b(15) - 6, 10), pen = ease(f, b(16) - 10, 10), books = clamp01((f - b(17) + 6) / 6);
  // positive tilt sinks the LEFT (paper) pan. The lone laptop starts the right pan low; the ream and the pencil bring it
  // level, the books slam the paper side down hard with an overshoot of about 7 degrees and a settle (c10, paper preferred).
  const tilt = -0.42 + 0.22 * ream + 0.14 * pen + 0.98 * books + settle(f, b(17), 0.75, 7) + settle(f, b(15) + 4, 0.1, 5) + settle(f, b(16) + 2, 0.08, 5);
  const roll = clamp01(f / 26);
  const off = f >= b(18) ? Math.max(0, 1 - (f - b(18)) / 6) : 1;
  // one plate at a time: the preference, the paper plate from the pencil, then c9 on 'offline' (moved here from S5, round 2)
  // round 3: the paper plate lands on 'paper' plus a beat so it holds about 2.2 s (it had 1.5); c9 still alone after it
  const T = [b(14), b(15) + 6, b(18) - 8];
  // the left pan's surface in screen px (NickelScale geometry at scale SK about its base), where the pencil lands
  const ang = ((tilt * 14 + Math.sin(f / 13) * 0.6) * Math.PI) / 180;
  const land: [number, number] = [SX + SK * (-250 * Math.cos(ang)) + 10, SY + SK * (-330 + 250 * Math.sin(ang) + 150) - 30 * SK];
  return (
    <Frame p={p} cam={{z: 1.02 + 0.05 * easeIO(f, 0, p.dur), fx: 520, fy: 930}}
      overlay={<>
        <Plate text="MEINERT WOULD PREFER" y={515} size={34} p={plateSeq(f, T, 0)} />
        <Plate text="PAPER · PENCIL · BOOKS · PREFERRED · MEINERT" y={515} size={26} p={plateSeq(f, T, 1)} />
        <Plate text="NO OUTRIGHT BAN · RIGHT NOW" y={515} size={30} p={plateSeq(f, T, 2)} />
      </>}>
      <ReadingWall f={f} deskY={940} />
      <g transform={`translate(${SX} ${SY}) scale(${SK}) translate(${-SX} ${-SY})`}>
      <NickelScale x={SX} y={SY} tilt={tilt} f={f}
        left={<g>
          {ream > 0.01 && <g transform={`translate(0 ${-200 * (1 - ream)})`}><rect x={-80} y={-46} width={160} height={46} rx={3} fill={C.paper} stroke={INK} strokeWidth={3} /><rect x={-80} y={-30} width={160} height={12} fill={C.violetL} opacity={0} /></g>}
          {books > 0.01 && <g transform={`translate(0 ${-46 - 260 * (1 - books)})`}><Books x={0} y={0} /></g>}
        </g>}
        right={<g transform={`translate(0 0)`}><Lappy x={0} y={-6} s={0.5} lid={38 - 36 * easeIO(f, b(18), 9)} spark={0.7 * off} f={f} id="s4small" detail={false} cues={[b(17), b(18)]} look={-0.6}
          snore={ease(f, b(18) + 8, 10)} sleepy={0.6 * ease(f, b(18), 8)} /></g>} />
      </g>
      {/* the stubborn pencil rolls in, then hops onto the left pan */}
      {pen < 0.99 ? (
        <Pencil x={lerp(lerp(-160, 160, roll), land[0], pen)} y={lerp(1240, land[1], pen) - 160 * Math.sin(pen * Math.PI)} rot={lerp(8 * Math.sin(f / 4), -10, pen)} f={f} />
      ) : (
        <Pencil x={land[0]} y={land[1]} rot={-10} f={f} proud={f >= b(18) ? Math.abs(Math.sin((f - b(18)) / 3)) * Math.exp(-(f - b(18)) / 12) : 0} />
      )}
      {/* round 3: the cropped hero laptop at lower right is gone. One laptop in S4, on the scale's pan, and on 'offline' it
          sheepishly shuts its own lid and snores (c9 holds the top band alone) */}
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the draft lands (the rehook, the district's office cell)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const shadow = easeIO(f, 0, b(20) - 4);
  const tagIn = ease(f, b(21) - 6, 12);
  const flap = f > b(21) ? Math.max(0, Math.sin((f - b(21)) / 4)) * Math.exp(-(f - b(21)) / 14) : 0;
  const markerJump = settle(f, b(20), 18, 5);
  const T = [b(19) + 12, b(20), b(21)];
  return (
    <Frame p={p} cam={{z: 1.04 + 0.1 * easeIO(f, 0, p.dur), fx: 540, fy: 960}} bg="#6E7176"
      overlay={<>
        {/* round 5: right of the filing cabinet, on the clear wall under DISTRICT OFFICE, never over a drawer label */}
        <Plate text="THE DISTRICT'S DRAFT" x={728} y={600} size={34} p={plateSeq(f, T, 0)} />
        <Plate text="DRAFT TECHNOLOGY GUIDELINES" x={728} y={600} size={30} p={plateSeq(f, T, 1)} />
      </>}>
      <rect x={-200} y={-200} width={1480} height={1400} fill="#8A8E94" />
      {Array.from({length: 12}).map((_, i) => <line key={i} x1={-200 + i * 140} y1={-200} x2={-200 + i * 140} y2={1200} stroke="#7C8086" strokeWidth={4} />)}
      {/* round 3: low winter sun raking in from the right, across the wall and down the desk, with two mullion shadows */}
      <g opacity={0.95 + 0.05 * Math.sin(f / 40)}>
        <path d="M1280,120 L1280,560 L240,1300 L-40,1300Z" fill="#FFE3B4" opacity={0.16} />
        <path d="M1280,300 L1280,330 L80,1300 L40,1300Z" fill="#2A2C30" opacity={0.22} />
        <path d="M1280,430 L1280,452 L190,1300 L160,1300Z" fill="#2A2C30" opacity={0.18} />
      </g>
      {/* a graphite filing cabinet on the left wall instead of the window repeated from S1/S3/S7 (round 2) */}
      <g>
        <ellipse cx={250} cy={884} rx={190} ry={16} fill="#000" opacity={0.3} />
        <rect x={80} y={300} width={340} height={584} rx={8} fill={C.graphite} stroke={INK} strokeWidth={5} />
        <rect x={92} y={306} width={14} height={572} fill="#8E9298" opacity={0.7} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={100} y={320 + i * 186} width={300} height={170} rx={6} fill="#7A7E85" stroke={INK} strokeWidth={4} transform={i === 1 ? `translate(0 0)` : undefined} />
            <rect x={106} y={326 + i * 186} width={288} height={8} rx={3} fill="#A3A7AD" opacity={0.8} />
            <rect x={200} y={360 + i * 186} width={100} height={40} rx={3} fill={C.nickel} stroke={INK} strokeWidth={3} />
            <rect x={207} y={366 + i * 186} width={86} height={28} fill={C.paper} />
            <rect x={205} y={420 + i * 186} width={90} height={22} rx={11} fill={C.nickel} stroke={INK} strokeWidth={3} />
            <rect x={212} y={423 + i * 186} width={76} height={5} rx={2} fill="#E2E5E8" />
          </g>
        ))}
        <circle cx={250} cy={300} r={0} />
        <rect x={110} y={270} width={110} height={34} rx={4} fill={C.cream} stroke={INK} strokeWidth={3} transform="rotate(-4 165 287)" />
        <rect x={240} y={276} width={150} height={28} rx={4} fill="#5A5E64" stroke={INK} strokeWidth={3} />
      </g>
      <rect x={620} y={330} width={330} height={60} fill={C.graphiteD} stroke={INK} strokeWidth={4} />
      <text x={785} y={372} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.cream}>DISTRICT OFFICE</text>
      <Desk y={880} id="s5d" edgeY={1400} f={f} chair={false} tone="grey" front="office" />
      {/* round 3: a graphite desk blotter with leather corners under the folder's landing spot */}
      <g>
        <path d="M430,924 L1040,916 L1056,1262 L418,1270Z" fill="#000" opacity={0.2} transform="translate(8 10)" />
        <path d="M430,924 L1040,916 L1056,1262 L418,1270Z" fill="#555960" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M440,934 L1030,926" stroke="#8A8E94" strokeWidth={3} opacity={0.7} />
        {[[430, 924, 1], [1040, 916, -1]].map(([x, y, d], i) => <path key={i} d={`M${x},${y} l${90 * d},-1 l${-88 * d},${86}Z`} fill={C.cedar} stroke={INK} strokeWidth={3} strokeLinejoin="round" />)}
        {[[418, 1270, 1], [1056, 1262, -1]].map(([x, y, d], i) => <path key={`b${i}`} d={`M${x},${y} l${92 * d},-1 l${-94 * d},${-86}Z`} fill={C.cedar} stroke={INK} strokeWidth={3} strokeLinejoin="round" />)}
      </g>
      <g transform="rotate(-6 330 1070)"><Notepad x={180} y={930} w={260} h={300} /></g>
      <Marker x={290} y={1110 + markerJump * -1} rot={-20 + 8 * clamp01((f - b(20)) / 10)} s={0.9} />
      {/* the long shadow sweeping ahead of the folder */}
      <ellipse cx={lerp(1400, 720, shadow)} cy={1090} rx={300 * (1.4 - 0.4 * shadow)} ry={110} fill="#000" opacity={0.3 * (f < b(20) ? shadow : 1 - clamp01((f - b(20)) / 8)) } />
      <StrikeProp f={f} at={b(20)} px={720} py={1180} lift={260} windup={8} squash={0.16}>
        <g transform="translate(0 -200)"><g opacity={f >= b(20) - 10 ? 1 : 0} transform={`translate(0 ${f < b(20) ? -500 * (1 - clamp01((f - b(20) + 10) / 10)) : 0})`}>
          <ellipse cx={730} cy={1394} rx={262} ry={22} fill="#000" opacity={0.32} />
          {/* a CLOSED card folder (round 2: no pages showing): back panel with its tab, a front cover with edge thickness, a
              fold-over flap with a string tie that lifts and pats shut on 'planned' */}
          <path d="M492,1176 L492,1386 L966,1386 L966,1176 L716,1176 L700,1140 L528,1140 L512,1176Z" fill={C.graphiteD} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <rect x={540} y={1150} width={140} height={6} rx={3} fill="#8E9298" opacity={0.7} />
          <path d="M486,1188 L972,1188 L968,1392 L490,1392Z" fill={C.graphite} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M490,1384 L968,1384 L968,1394 L490,1394Z" fill="#3E4146" />
          {/* round 3: the folder's edge thickness, a right side and an underside with the paper stack showing */}
          <path d="M968,1188 L986,1202 L982,1408 L968,1392Z" fill="#3A3D42" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M490,1392 L968,1392 L982,1408 L506,1408Z" fill="#2E3034" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <path key={`pe${i}`} d={`M${971 + i * 4},${1206 + i * 3} L${971 + i * 4},${1390 + i * 4}`} stroke={C.paper} strokeWidth={2} opacity={0.8} />)}
          <path d="M500,1200 L960,1200" stroke="#A3A7AD" strokeWidth={4} opacity={0.6} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={510} y1={1240 + i * 36} x2={950} y2={1236 + i * 36} stroke="#62666C" strokeWidth={2} opacity={0.35} />)}
          <rect x={590} y={1280} width={270} height={70} rx={6} fill="#5A5E64" stroke={INK} strokeWidth={3} />
          <text x={725} y={1331} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} letterSpacing={4} fill={C.cream}>DRAFT</text>
          {/* the flap folds over the top edge and lifts on the tag's landing */}
          <g transform={`rotate(${-14 * flap} 728 1188)`}>
            <path d="M486,1188 L972,1188 L940,1250 L518,1250Z" fill="#7E838A" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M500,1196 L958,1196" stroke="#B5B9BE" strokeWidth={3} opacity={0.7} />
            <circle cx={728} cy={1236} r={12} fill={C.nickel} stroke={INK} strokeWidth={3} />
          </g>
          <circle cx={728} cy={1276} r={10} fill={C.nickel} stroke={INK} strokeWidth={3} />
          <path d={`M728,1236 C${760 + 10 * flap},1250 ${700 - 6 * flap},1262 728,1276`} stroke={C.cream} strokeWidth={3} fill="none" />
          {/* the NEXT SCHOOL YEAR · PLANNED tag tied to the folder's tab */}
          {tagIn > 0.01 && <g transform={`translate(614 ${1132 - 40 * (1 - tagIn)}) rotate(${-5 + settle(f, b(21) + 6, 6, 6)})`} opacity={tagIn}>
            <path d="M0,10 L-2,-34" stroke={INK} strokeWidth={3} />
            <rect x={-212} y={-84} width={424} height={52} rx={8} fill="#000" opacity={0.25} transform="translate(5 6)" />
            <rect x={-212} y={-84} width={424} height={52} rx={8} fill={C.cream} stroke={INK} strokeWidth={4} />
            <circle cx={-194} cy={-58} r={6} fill={C.graphite} stroke={INK} strokeWidth={1.5} />
            <text x={0} y={-50} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} letterSpacing={1} fill={C.graphiteD}>NEXT SCHOOL YEAR · PLANNED</text>
          </g>}
        </g></g>
      </StrikeProp>
      {f >= b(20) && f < b(20) + 24 && [0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={720 + (i - 2) * 110 + (f - b(20)) * (i - 2) * 3} cy={1180 - (f - b(20)) * 1.5} r={14 + (f - b(20)) * 1.2} fill="#D7D2C6" opacity={0.5 * (1 - (f - b(20)) / 24)} />
      ))}
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: one parent, one statement (the gym)
const Gear: React.FC<{x: number; y: number; r: number; rot: number}> = ({x, y, r, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {Array.from({length: 10}).map((_, i) => <rect key={i} x={-7} y={-r - 12} width={14} height={18} fill={C.nickel} stroke={INK} strokeWidth={2.5} transform={`rotate(${i * 36})`} />)}
    <circle r={r} fill={C.nickel} stroke={INK} strokeWidth={3} />
    <circle r={r * 0.35} fill={C.paper} stroke={INK} strokeWidth={3} />
  </g>
);
/** round 3: a generic, faceless school laptop for the parent's beat (no eyes, no tag): the hero Lappy stays in the classroom.
    Charcoal shell, slim silver deck, the screen carries only the AI spark. Origin: the base's front edge, centred. */
const PlainLaptop: React.FC<{x: number; y: number; s?: number; spark?: number; f: number; id: string}> = ({x, y, s = 1, spark = 0, f, id}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <defs><linearGradient id={`${id}sc`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F3A44" /><stop offset="1" stopColor="#151A1F" /></linearGradient></defs>
    <ellipse cx={8} cy={20} rx={230} ry={18} fill="#000" opacity={0.3} />
    <path d="M-200,0 L200,0 L176,-60 L-176,-60Z" fill="#C9CCD0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    {[0, 1, 2].map((r) => <path key={r} d={`M${-150 + r * 6},${-14 - r * 14} L${150 - r * 6},${-14 - r * 14}`} stroke="#5A5F66" strokeWidth={8} strokeLinecap="round" opacity={0.75} />)}
    <path d="M-200,0 L200,0 L196,14 L-196,14Z" fill="#8E9298" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-176,-60 L176,-60 L196,-300 L-196,-300Z" fill="#3A3F45" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-156,-76 L156,-76 L172,-282 L-172,-282Z" fill={`url(#${id}sc)`} />
    <path d="M-150,-270 L-40,-270 L-120,-90Z" fill="#FFFFFF" opacity={0.06} />
    <circle cy={-180} r={80 * (0.6 + 0.4 * spark)} fill={C.spark} opacity={0.16 * spark} />
    <path transform={`translate(0 -180) scale(${1.6 + 0.6 * spark}) rotate(${f * 2})`} d="M0,-22 Q4,-4 22,0 Q4,4 0,22 Q-4,4 -22,0 Q-4,-4 0,-22Z" fill={C.spark} stroke="#7FD9F0" strokeWidth={2} opacity={0.3 + 0.7 * spark} />
  </g>
);
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const light = ease(f, 6, 24);
  const page = easeIO(f, b(23) - 10, 18);
  const truck = easeIO(f, b(24) - 14, 24);
  const sparkK = easeIO(f, b(31) + 4, 24);
  const clip = ease(f, b(24) + 6, 14);
  const stamp = f >= b(25) ? 1 : 0;
  const table = clamp01((f - b(26) + 2) / 18);
  const T = [12, b(23)];
  const T2 = [b(24) + 4, b(26)];
  // one sequence for the whole gym, so the top-band plates never stack across the hard cut
  const T6 = [12, b(23), b(24) + 4, b(26)];
  void T; void T2;
  const glance = f > b(31) - 2 && f < b(31) + 30 ? Math.sin(((f - b(31) + 2) / 32) * Math.PI) : 0;
  const drive = ease(f, b(23) - 12, 14);
  const gearRot = f * 0.4 + 9 * Math.max(0, f - (b(23) - 12)) * drive;
  // round 3: push in from the table to a macro on the notebook on 'AI can do' (b31), the gear filling the frame. The page
  // starts in light falloff, then the light comes up as the pencil rolls to the spine and settles.
  const push = easeIO(f, b(31) - 6, 26);
  const lightUp = ease(f, b(31) + 14, 24);
  const rollK = easeIO(f, b(31) + 14, 22);
  const camA: Cam = {z: lerp(1.04 + 0.06 * easeIO(f, 0, b(31) - 6), 2.3 + 0.05 * easeIO(f, b(31) + 20, 80), push), fx: lerp(540, 584, push), fy: lerp(lerp(1000, 1060, easeIO(f, 0, b(31) - 6)), 1124, push)};
  void page;
  // the second setup is a HARD CUT at b(24): tight on the statement clipboard, then it widens as the committee table draws
  const wide = easeIO(f, b(26) - 8, 22);
  const camB: Cam = {z: lerp(1.42 + 0.04 * easeIO(f, b(24), 60), 1.0, wide), fx: lerp(300, 560, wide) + 6 * Math.sin(f / 60), fy: lerp(930, 1060, wide)};
  const inB = f >= b(24) - 2;
  void truck;
  return (
    <Frame p={p} cam={inB ? camB : camA} bg="#3A2A22"
      overlay={<>
        <Plate text="LOGAN MULLUN · ONE PARENT" y={515} size={32} p={plateSeq(f, T6, 0)} />
        <Plate text="ONE PARENT · CRITICAL THINKING" y={515} size={30} p={plateSeq(f, T6, 1)} />
        <Plate text="DANETTE PETERSON · UNION PRESIDENT · IN A STATEMENT" y={515} size={24} p={plateSeq(f, T6, 2)} />
        <Plate text="TEACHERS UNION · AD HOC AI COMMITTEE" y={515} size={28} p={plateSeq(f, T6, 3)} />
        {inB ? null : <rect data-note="caption-band-ok" x={0} y={0} width={1080} height={1920} fill="#000" opacity={0} />}
      </>}>
      <g>
        {!inB ? (
          <g>
            {/* round 2: no figure. A named private person is never drawn with an invented face or body, so his worry is told
                with objects: a student's notebook big in the gym spotlight, the thinking gear sketched on it, the pencil lying
                idle while Lappy turns the gear itself, and an empty folding chair behind the table. */}
            <Brick x={-300} y={-200} w={1680} h={1220} id="s6wall" row={46} light={0.5} />
            <rect data-band="ok" x={-300} y={1020} width={1680} height={1100} fill={C.honey} />
            {Array.from({length: 18}).map((_, i) => <line key={i} x1={-300} y1={1040 + i * 56} x2={1380} y2={1040 + i * 56} stroke={C.honeyD} strokeWidth={2.5} opacity={0.5} />)}
            {Array.from({length: 22}).map((_, i) => <line key={`v${i}`} x1={-300 + i * 90 + (i % 2) * 30} y1={1040 + (i % 4) * 56} x2={-300 + i * 90 + (i % 2) * 30} y2={1096 + (i % 4) * 56} stroke={C.honeyD} strokeWidth={2} opacity={0.4} />)}
            <path d="M-300,1330 Q540,1270 1380,1330" stroke={C.cream} strokeWidth={8} fill="none" />
            <path data-band="ok" d="M-300,1760 Q540,1690 1380,1760" stroke={C.cream} strokeWidth={8} fill="none" opacity={0.8} />
            <path data-band="ok" d="M120,2100 Q540,1560 960,2100" stroke="#8C4635" strokeWidth={9} fill="none" opacity={0.6} />
            {/* the gym dims, one warm light finds the table */}
            <rect data-band="ok" x={-300} y={-200} width={1680} height={2320} fill="#120A06" opacity={0.55 * light} />
            <path d={`M400,-200 L680,-200 L${960 - 200 * glance},1560 L${120 - 200 * glance},1560Z`} fill="#FFE2B0" opacity={0.18 * light + 0.1 * glance + 0.02 * Math.sin(f / 9)} />
            <ellipse cx={540 - 160 * glance} cy={1480} rx={480} ry={90} fill="#FFE2B0" opacity={0.22 * light} />
            {Array.from({length: 16}).map((_, i) => {
              const ph = ((f * (0.6 + (i % 4) * 0.2) + i * 53) % 900) / 900;
              return <circle key={`m${i}`} cx={300 + ((i * 131) % 480) + 30 * Math.sin(f / 40 + i)} cy={100 + ph * 1300} r={2 + (i % 3)} fill="#FFF2D6" opacity={0.5 * light * Math.sin(ph * Math.PI)} />;
            })}
            {/* the EMPTY folding chair behind the table, pushed back a little */}
            <g transform={`rotate(${3 + 0.6 * Math.sin(f / 50)} 640 1180)`}>
              <ellipse cx={650} cy={1206} rx={150} ry={16} fill="#000" opacity={0.3} />
              <line x1={560} y1={860} x2={546} y2={1200} stroke={INK} strokeWidth={10} strokeLinecap="round" />
              <line x1={740} y1={860} x2={756} y2={1200} stroke={INK} strokeWidth={10} strokeLinecap="round" />
              <line x1={560} y1={860} x2={546} y2={1200} stroke={C.nickelD} strokeWidth={5} strokeLinecap="round" />
              <line x1={740} y1={860} x2={756} y2={1200} stroke={C.nickelD} strokeWidth={5} strokeLinecap="round" />
              <rect x={544} y={830} width={212} height={86} rx={12} fill={C.nickel} stroke={INK} strokeWidth={5} />
              <rect x={556} y={838} width={188} height={12} rx={5} fill="#E2E5E8" opacity={0.8} />
              <rect x={548} y={990} width={206} height={20} rx={6} fill={C.nickelD} stroke={INK} strokeWidth={4} />
            </g>
            {/* the folding table, seen from a little above so its top carries the notebook */}
            <ellipse cx={540} cy={1620} rx={500} ry={36} fill="#000" opacity={0.32} />
            {[[150, 1290, 130, 1620], [930, 1290, 950, 1620], [240, 1290, 230, 1560], [840, 1290, 850, 1560]].map(([x1, y1, x2, y2], i) => (
              <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={i < 2 ? 10 : 7} strokeLinecap="round" />
            ))}
            <line x1={140} y1={1470} x2={940} y2={1470} stroke={INK} strokeWidth={5} opacity={0.8} />
            <path d="M200,1010 L880,1010 L980,1260 L100,1260Z" fill="#D8D0C0" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M210,1018 L870,1018" stroke="#F1ECE2" strokeWidth={4} opacity={0.8} />
            <path d="M100,1260 L980,1260 L980,1292 L100,1292Z" fill="#A79E8E" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            {/* the student's notebook, open, big in the light */}
            <g transform={`translate(0 ${-2 * page})`}>
              <path d="M178,1042 L470,1036 L466,1238 L132,1246Z" fill="#000" opacity={0.18} transform="translate(8 10)" />
              <path d="M178,1042 L470,1036 L466,1238 L132,1246Z" fill={C.paper} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M470,1036 L760,1042 L806,1246 L466,1238Z" fill="#FFFDF7" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <line x1={468} y1={1036} x2={466} y2={1238} stroke="#C9C2B4" strokeWidth={5} />
              {Array.from({length: 7}).map((_, i) => {
                const yy = 1066 + i * 26;
                return <g key={`ln${i}`}>
                  <line x1={174 - i * 6} y1={yy} x2={462} y2={yy - 1} stroke="#C9D4E0" strokeWidth={2.5} />
                  <line x1={474} y1={yy - 1} x2={764 + i * 6} y2={yy} stroke="#C9D4E0" strokeWidth={2.5} />
                </g>;
              })}
              <line x1={214} y1={1044} x2={176} y2={1244} stroke="#E3A5A5" strokeWidth={2.5} />
              {/* the student's own lines in graphite, the last one stopping short */}
              {[0, 1, 2].map((i) => <path key={`w${i}`} d={Array.from({length: 10}).map((_, j) => `${j ? 'L' : 'M'}${226 - i * 6 + j * (i === 2 ? 11 : 23)},${1060 + i * 26 + Math.sin(j * 2.3 + i) * 4}`).join(' ')} stroke="#5A5E64" strokeWidth={3} fill="none" strokeLinecap="round" />)}
              {/* the thinking gear sketched on the right page, turning */}
              <g transform="translate(616 1140) scale(1.3 0.82)">
                <circle r={74} fill="none" stroke="#5A5E64" strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
                <g transform={`rotate(${gearRot})`}>
                  {Array.from({length: 10}).map((_, i) => <rect key={i} x={-9} y={-70} width={18} height={20} rx={2} fill="none" stroke="#5A5E64" strokeWidth={3.5} transform={`rotate(${i * 36})`} />)}
                  <circle r={52} fill="none" stroke="#5A5E64" strokeWidth={4} />
                  {/* round 5: a plain axle dot and five spokes (an odd count never lines up as a slash through the hub) */}
                  {Array.from({length: 5}).map((_, i) => <line key={`sp${i}`} x1={0} y1={-12} x2={0} y2={-50} stroke="#5A5E64" strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${i * 72})`} />)}
                  <circle r={9} fill="#5A5E64" />
                </g>
                {drive > 0.02 && <circle r={58} fill={C.spark} opacity={0.18 * drive} />}
              </g>
              {/* the corner lifts in the draught */}
              <path d={`M806,1246 L${776 - 10 * Math.sin(f / 13)},${1246 - 4 - 6 * (0.5 + 0.5 * Math.sin(f / 13))} L766,1240Z`} fill="#EFE8DA" stroke={INK} strokeWidth={2.5} />
            </g>
            {/* the parent's plain pencil (round 5: no mascot eyes) lies idle on the left page */}
            <g transform={`translate(${lerp(250, 446, rollK)} ${1198 - 7 * Math.abs(Math.sin(rollK * Math.PI * 3)) + 2 * Math.sin(f / 22)}) rotate(${-8 + 5 * Math.sin(rollK * Math.PI * 3) + settle(f, b(31) + 36, 5, 6)}) scale(0.78)`}><Pencil x={0} y={0} rot={0} f={f} plain /></g>
            {/* Lappy, open, turns the gear itself: a spark tether from its screen to the gear's hub */}
            <PlainLaptop x={880} y={1214} s={0.6} spark={0.3 + 0.7 * drive} f={f} id="s6lap" />
            {drive > 0.02 && <g opacity={drive}>
              <path d={`M880,${1106} Q${740},${1030 + 14 * Math.sin(f / 4)} 618,1138`} stroke={C.spark} strokeWidth={6} fill="none" strokeDasharray="10 10" strokeDashoffset={-f * 3} strokeLinecap="round" />
              <path d={`M880,${1106} Q${740},${1030 + 14 * Math.sin(f / 4)} 618,1138`} stroke="#7FD9F0" strokeWidth={2} fill="none" opacity={0.8} />
              <circle cx={618} cy={1138} r={10 + 3 * Math.sin(f / 3)} fill={C.spark} stroke="#7FD9F0" strokeWidth={2} />
            </g>}
            {/* the spark flies in on 'AI can do' and lands in Lappy's screen */}
            <g transform={`translate(${lerp(1000, 616, sparkK)} ${lerp(820, 1140, sparkK) + 8 * Math.sin(f / 7) * (1 - sparkK)})`} opacity={sparkK * (1 - clamp01((f - (b(23) - 8)) / 10)) + 0.0001}>
              <circle r={60} fill={C.spark} opacity={0.25} />
              <path transform={`scale(1.6) rotate(${f * 4})`} d="M0,-22 Q4,-4 22,0 Q4,4 0,22 Q-4,4 -22,0 Q-4,-4 0,-22Z" fill={C.spark} stroke="#7FD9F0" strokeWidth={2} />
            </g>
            {/* a ball left by the wall, in the dark at the floor's edge */}
            <g transform="translate(110 1690)">
              <ellipse cx={8} cy={52} rx={60} ry={12} fill="#000" opacity={0.35} />
              <circle r={52} fill="#B5652E" stroke={INK} strokeWidth={4} />
              <path d="M-52,0 Q0,-18 52,0 M0,-52 Q-18,0 0,52 M-36,-36 Q0,-8 36,-36 M-36,36 Q0,8 36,36" stroke={INK} strokeWidth={3} fill="none" />
            </g>
            {/* the macro's light falloff on the page: dark at the edges, then the light comes up on the gear */}
            {push > 0.01 && <g>
              <defs><radialGradient id="s6fall" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#120A06" stopOpacity={0} /><stop offset={0.2 + 0.25 * lightUp} stopColor="#120A06" stopOpacity={0} /><stop offset="0.72" stopColor="#120A06" stopOpacity={1} /><stop offset="1" stopColor="#120A06" stopOpacity={1} /></radialGradient></defs>
              <ellipse data-band="ok" cx={600} cy={1140} rx={600} ry={660} fill="url(#s6fall)" opacity={push * (0.85 - 0.35 * lightUp)} />
              <ellipse cx={600} cy={1140} rx={260} ry={120} fill="#FFE8BE" opacity={0.16 * lightUp + 0.03 * Math.sin(f / 9) * lightUp} />
            </g>}
          </g>
        ) : (
          <g>
            <Brick x={-300} y={-200} w={1680} h={1120} id="s6wallB" row={46} light={0.5} />
            {/* a folded bleacher against the wall */}
            <rect x={-300} y={700} width={1680} height={220} fill="#7A5236" stroke={INK} strokeWidth={4} />
            {[0, 1, 2, 3].map((i) => <rect key={i} x={-300} y={712 + i * 52} width={1680} height={14} fill="#9A6A44" stroke={INK} strokeWidth={2} />)}
            <rect data-note="caption-band-ok" x={-300} y={920} width={1680} height={1300} fill={C.honey} />
            {Array.from({length: 22}).map((_, i) => <line key={i} x1={-300} y1={940 + i * 46} x2={1380} y2={940 + i * 46} stroke={C.honeyD} strokeWidth={2.5} opacity={0.55} />)}
            {Array.from({length: 18}).map((_, i) => <line key={`v${i}`} x1={-300 + i * 110 + (i % 2) * 40} y1={940 + (i % 3) * 46} x2={-300 + i * 110 + (i % 2) * 40} y2={986 + (i % 3) * 46} stroke={C.honeyD} strokeWidth={2} opacity={0.4} />)}
            {/* court paint: the centre circle and a lane line */}
            <ellipse cx={780} cy={1300} rx={460} ry={150} fill="none" stroke={C.cream} strokeWidth={9} opacity={0.85} />
            <path d="M-300,1560 Q540,1500 1380,1560" stroke={C.cream} strokeWidth={9} fill="none" opacity={0.85} />
            <line x1={-300} y1={1060} x2={1380} y2={1060} stroke="#8C4635" strokeWidth={8} opacity={0.7} />
            <rect data-note="caption-band-ok" x={-300} y={-200} width={1680} height={2420} fill="#120A06" opacity={0.3} />
            {/* the gym light carried over from the first setup, now on the committee's spot */}
            <path d={`M640,-200 L900,-200 L1180,1460 L380,1460Z`} fill="#FFE2B0" opacity={0.14 + 0.1 * wide} />
            <ellipse cx={790} cy={1290} rx={380} ry={120} fill="#FFE2B0" opacity={0.22 + 0.12 * wide} />
            {/* the folding table and clipboard */}
            <ellipse cx={270} cy={1440} rx={270} ry={26} fill="#000" opacity={0.3} />
            <rect x={30} y={1000} width={480} height={26} rx={4} fill="#CFC6B6" stroke={INK} strokeWidth={4} />
            <line x1={60} y1={1026} x2={50} y2={1440} stroke={INK} strokeWidth={8} /><line x1={470} y1={1026} x2={476} y2={1440} stroke={INK} strokeWidth={8} />
            <g transform={`translate(270 840) rotate(${-4 + settle(f, b(24) + 10, 3, 6) + settle(f, b(25), 9, 7)}) translate(0 ${f >= b(25) && f < b(25) + 6 ? 14 : 0})`}>
              <rect x={-170} y={-150} width={340} height={300} rx={10} fill="#8B6A48" stroke={INK} strokeWidth={5} />
              <g transform={`translate(${lerp(420, 0, clip)} 0)`}>
                <rect x={-140} y={-120} width={280} height={250} fill={C.paper} stroke={INK} strokeWidth={3} />
                {/* round 5: a slow light drift across the card while it waits for the stamp, plus a lifting corner */}
                <defs><clipPath id="s6card"><rect x={-140} y={-120} width={280} height={250} /></clipPath></defs>
                <g clipPath="url(#s6card)">
                  <ellipse cx={-150 + 300 * clamp01((f - b(24) - 10) / 110)} cy={-10 + 18 * Math.sin(f / 23)} rx={95} ry={170} fill="#FFFFFF" opacity={0.2 * clip} transform="rotate(-18)" />
                </g>
                <path d={`M140,130 L${118 - 4 * Math.sin(f / 11)},${130 - 2 - 5 * (0.5 + 0.5 * Math.sin(f / 11))} L112,128Z`} fill="#EFE8DA" stroke={INK} strokeWidth={2} />
                <text x={0} y={-70} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>STATEMENT</text>
                {Array.from({length: 4}).map((_, i) => <line key={i} x1={-110} y1={-30 + i * 32} x2={110 - (i === 3 ? 80 : 0)} y2={-30 + i * 32} stroke="#B9B2A4" strokeWidth={6} strokeLinecap="round" />)}
                {stamp > 0 && <g transform="translate(70 70) rotate(-12)" opacity={0.85}>
                  <circle r={52} fill="none" stroke="#3F5A8A" strokeWidth={6} />
                  <circle r={40} fill="none" stroke="#3F5A8A" strokeWidth={2} />
                  <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill="#3F5A8A">UNION</text>
                </g>}
              </g>
              {/* round 5: the clamp lifts as the card slides under it, then snaps down with an overshoot and settles */}
              <g transform={`translate(0 ${-14 * clip * (f < b(24) + 20 ? 1 : 0) + 7 * settle(f, b(24) + 20, 1, 5)}) rotate(${(f < b(24) + 20 ? -6 * clip : 0) + 4 * settle(f, b(24) + 20, 1, 6)} -60 -147)`}>
                <rect x={-60} y={-170} width={120} height={46} rx={8} fill={C.nickel} stroke={INK} strokeWidth={4} />
                <rect x={-52} y={-164} width={104} height={8} rx={4} fill="#E2E5E8" opacity={0.75} />
              </g>
            </g>
            {/* the rubber stamp strikes the card's corner */}
            {f > b(25) - 20 && f < b(25) + 24 && (
              <StrikeProp f={f} at={b(25)} px={340} py={910} lift={280}>
                <g transform="translate(340 910) scale(1.6)" opacity={f < b(25) - 6 ? 0 : 1}>
                  <rect x={-40} y={-30} width={80} height={30} rx={4} fill="#3F5A8A" stroke={INK} strokeWidth={3} />
                  <rect x={-12} y={-120} width={24} height={90} rx={6} fill="#6B4A3A" stroke={INK} strokeWidth={3} />
                  <circle cx={0} cy={-130} r={26} fill="#6B4A3A" stroke={INK} strokeWidth={3} />
                </g>
              </StrikeProp>
            )}
            {/* the dashed committee table draws itself, still empty: bold 7 px graphite dash over a 3 px umber offset shadow */}
            {table > 0 && [{c: INK, dx: 3, dy: 4, o: 0.55}, {c: C.graphiteD, dx: 0, dy: 0, o: 1}].map((L, li) => (
              <g key={li} fill="none" stroke={L.c} strokeWidth={8} opacity={L.o} transform={`translate(${L.dx} ${L.dy})`} strokeLinecap="round">
                <ellipse cx={790 + 200 * (1 - clamp01(table * 2))} cy={1230} rx={170} ry={60} pathLength={1} strokeDasharray="0.04 0.025" strokeDashoffset={-f * 0.006} opacity={clamp01(table * 2)} />
                {Array.from({length: 6}).map((_, i) => {
                  const a = (i / 6) * Math.PI * 2 - Math.PI / 2, k = clamp01(table * 7 - i - 1);
                  const pop = 1 + settle(f, b(26) + 4 + i * 4, 0.35, 4);
                  const x = 790 + Math.cos(a) * 225, y = 1230 + Math.sin(a) * 104;
                  return <rect key={i} x={-40} y={-40} width={80} height={80} rx={8} opacity={k} strokeDasharray="20 12" strokeDashoffset={-f * 1.6}
                    transform={`translate(${x + 200 * (1 - k)} ${y}) scale(${pop * 0.9})`} />;
                })}
              </g>
            ))}
            {table > 0.5 && <HeldTravel f={f} x={500} y={1100} w={580} h={300} mode="runner" seed={0.61} />}
            {/* the floor below: a cart of folded chairs waiting and a ball by the bleacher (round 2: fill the floor) */}
            <g transform="translate(760 1640)">
              <ellipse cx={120} cy={250} rx={300} ry={24} fill="#000" opacity={0.3} />
              {[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${i * 34} ${-i * 4}) rotate(-8)`}>
                <rect x={-20} y={-60} width={150} height={290} rx={10} fill={C.nickel} stroke={INK} strokeWidth={4} />
                <rect x={-8} y={-48} width={126} height={16} rx={5} fill="#E2E5E8" opacity={0.7} />
              </g>)}
              <rect x={-60} y={228} width={360} height={22} rx={6} fill={C.graphiteD} stroke={INK} strokeWidth={4} />
              {[-30, 270].map((x) => <circle key={x} cx={x} cy={262} r={16} fill={INK} />)}
            </g>
            <g transform="translate(180 1760)">
              <ellipse cx={8} cy={52} rx={60} ry={12} fill="#000" opacity={0.35} />
              <circle r={52} fill="#B5652E" stroke={INK} strokeWidth={4} />
              <path d="M-52,0 Q0,-18 52,0 M0,-52 Q-18,0 0,52 M-36,-36 Q0,-8 36,-36 M-36,36 Q0,8 36,36" stroke={INK} strokeWidth={3} fill="none" />
            </g>
          </g>
        )}
      </g>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7: who writes next (the button)
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const uncap = 1 - clamp01((f - b(27) - 2) / 10);
  const chip = ease(f, b(28), 12);
  // the uncapped pen travels in to the empty last line on the violet chip beat (a monotonic travel, not a hover)
  const reach = easeIO(f, b(28) - 2, 12);
  const glow = ease(f, b(29), 10);
  const rise = easeIO(f, b(30), 30);
  const out = f >= b(30) + 14;
  const act = objectAct(f, [b(27), b(29)], {toward: [1, 1], seed: 9});
  const T = [b(27) + 12, b(28)];
  // round 5: the strain reaches for a fourth notch, holds a beat, then falls back past 35 and settles (it never takes the notch)
  const strainUp = easeIO(f, b(28) + 4, 9), strainDown = easeIO(f, b(28) + 17, 10);
  const strain = strainUp * (1 - strainDown) - 0.25 * settle(f, b(28) + 27, 1, 5);
  // round 5: a readable full blink, the lids close over three frames, hold two, open over three
  const BLINK = [0.35, 0.75, 1, 1, 1, 0.7, 0.35];
  const blinkK = Math.max(0, ...[b(27) + 14, b(28) + 32, b(29) + 6].map((t) => (f >= t && f < t + BLINK.length ? BLINK[f - t] : 0)));
  const blinkNow = false;
  const breathOn = 1 - clamp01((f - b(30)) / 8);
  const RZ0 = 1.25, RZ1 = 0.72, RFY1 = 744;
  const rk = easeIO(f, b(30) + 14, 44);
  return (
    <Frame p={p} cam={out ? {z: lerp(RZ0, RZ1, rk), fx: lerp(roomCentre(1)[0], 540, rk), fy: lerp(roomCentre(1)[1] + 60, RFY1, rk)} : {z: 1.08 - 0.3 * rise, fx: 470, fy: lerp(860, 600, rise)}}
      bg={out ? '#3B2A33' : C.brickD}
      overlay={<>
        <Plate text="THE LAST LINE" y={1250} size={32} p={plateSeq(f, T, 0, {end: b(30) + 14})} />
        <Plate text="IF ALLOWED · TEACHER SPELLS OUT THE RULES" y={1250} size={28} tone="violet" p={plateSeq(f, T, 1, {end: b(30) + 14})} />
        {/* round 5: the title plate fades out as the credits arrive, so it never sits half under the credits band */}
        <Plate text="AI RULES, ONE DESK AT A TIME" y={500} size={40} p={out ? ease(f, b(30) + 20, 12) * (1 - clamp01((f - (p.end ?? p.dur) + 4) / 10)) : 0} />
      </>}>
      {out ? (
        <g>
          <rect data-note="caption-band-ok" x={-400} y={-400} width={1880} height={2720} fill="#3B2A33" />
          <House f={f} lids={LIDS_S3} id="s7h" writing={1} marker={ease(f, b(30) + 20, 30)} lit={ease(f, b(30) + 10, 30)} />
        </g>
      ) : (
        <g>
          <Classroom f={f} id="s7c" />
          {/* lid LOCKED at notch three for the whole shot (round 2): the act keeps eyes and blink, never squash or lean */}
          {/* round 3: alive but locked. A blink on each cue, a small lid breath, one tiny strain toward the next notch on the
              chip beat, then it stops dead at 35 for the rise (the lid still reads as the same angle overall) */}
          <Lappy x={LX} y={LY} s={LS} lid={35 + 1.8 * Math.sin(f / 9) * breathOn + 6 * strain} spark={1} f={f} id="s7lap" cues={[b(27), b(29)]}
            act={{...act, lean: 0, lift: 0, sx: 1, sy: 1, blink: blinkNow}} look={0.4 + 0.4 * glow} sleepy={blinkK}
            card={<RulesCard lines={3} blank={glow} f={f} />} />
          {/* the pen hovers just past the end of the dashed last line, hand to the right and below, so every line stays clear */}
          {/* round 5: the hand breathes (2 to 3 px) and the pen tip hovers in a small loop over the blank line, never touching it */}
          <Hand f={f} x={cardPt(35, 3, 1.04)[0] - 150 + 4 * Math.sin(f / 9) + 7 * Math.sin(f / 6.5) * reach * breathOn + 150 * (1 - reach)}
            y={cardPt(35, 3, 0)[1] - 4 - 8 * glow + 3 * Math.sin(f / 14) + 5 * Math.cos(f / 6.5) * reach * breathOn + 110 * (1 - reach)}
            s={1.08} angle={30 + 2.2 * Math.sin(f / 16) * breathOn} grip="tripod" write={0} skin={C.skin} sleeve={C.oat} cuff={C.oatD} arm={760} knit cues={[b(27), b(29)]}><FountainPen capped={uncap} /></Hand>
          {chip > 0.01 && <g transform={`translate(${LX - LS * 150 - 220 * (1 - chip)} ${LY + LS * (lidTop(35) - 20) + 90 * (1 - chip)}) rotate(${8 - 200 * (1 - chip) + settle(f, b(28) + 6, 5, 6)}) scale(${0.5 + 0.5 * chip})`}>
            <circle r={34} fill={C.violet} stroke={INK} strokeWidth={4} />
            <path d="M-14,0 L-4,10 L16,-12" stroke={C.cream} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>}
        </g>
      )}
    </Frame>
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

export const ep1225Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1225Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1225: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 7.57, 13.73, 18.07, 22.17, 26.23, 37.33, 41.87].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.brickD}}>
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
              backdropDim={0.42} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void LAPPY; void W; void H;
