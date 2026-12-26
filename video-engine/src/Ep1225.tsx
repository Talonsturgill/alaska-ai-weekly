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
import {Hand} from './lib/hand';
import {Character} from './lib/Character';
import {Lappy, LAPPY} from './lib/lappy';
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

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number};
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

/** birch desk top from y down to the frame floor, with grain and a worn front edge */
const Desk: React.FC<{y: number; id: string; edgeY?: number}> = ({y, id, edgeY}) => {
  const ey = edgeY ?? 1560;
  return (
    <g>
      <defs><linearGradient id={`${id}dk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D8B883" /><stop offset="1" stopColor={C.birch} /></linearGradient></defs>
      <rect x={-300} y={y} width={1680} height={ey - y} fill={`url(#${id}dk)`} stroke={INK} strokeWidth={4} />
      {Array.from({length: 9}).map((_, i) => (
        <path key={i} d={`M-300,${y + 30 + i * (ey - y - 40) / 9} C200,${y + 22 + i * (ey - y - 40) / 9} 700,${y + 44 + i * (ey - y - 40) / 9} 1380,${y + 28 + i * (ey - y - 40) / 9}`} stroke={C.grain} strokeWidth={2.5} fill="none" opacity={0.7} />
      ))}
      <rect x={-300} y={ey} width={1680} height={40} fill={C.edge} stroke={INK} strokeWidth={4} />
      <rect x={-300} y={ey + 40} width={1680} height={1920 - ey} fill="#5A3A26" />
      <rect x={-300} y={ey + 40} width={1680} height={30} fill="#000" opacity={0.25} />
    </g>
  );
};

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
const Marker: React.FC<{x: number; y: number; rot?: number; s?: number; uncapped?: boolean}> = ({x, y, rot = 0, s = 1, uncapped = false}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={0} cy={26} rx={130} ry={10} fill="#000" opacity={0.22} />
    <rect x={-120} y={-18} width={210} height={36} rx={14} fill={C.graphite} stroke={INK} strokeWidth={3.5} />
    <rect x={-112} y={-14} width={196} height={8} rx={4} fill="#9CA0A6" opacity={0.7} />
    {uncapped ? <path d="M90,-12 L132,-4 L132,4 L90,12Z" fill={C.graphiteD} stroke={INK} strokeWidth={3} />
      : <rect x={86} y={-21} width={54} height={42} rx={12} fill={C.graphiteD} stroke={INK} strokeWidth={3.5} />}
    <rect x={-70} y={-30} width={84} height={16} rx={4} fill={C.nickel} stroke={INK} strokeWidth={2.5} />
    <text x={-28} y={-18} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={11} fill={INK}>FNSBSD</text>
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
    {Array.from({length: 13}).map((_, i) => (
      <g key={i}><line x1={-40 + i * 95} y1={ROW_Y[1] + ROOM_H + 600} x2={-40 + i * 95} y2={ROW_Y[1] + ROOM_H + 530} stroke={C.cedar} strokeWidth={7} /></g>
    ))}
    <line x1={-60} y1={ROW_Y[1] + ROOM_H + 550} x2={1140} y2={ROW_Y[1] + ROOM_H + 550} stroke={C.cedar} strokeWidth={6} />
    {/* footprints up the path */}
    {Array.from({length: 8}).map((_, i) => <ellipse key={i} cx={530 + (i % 2 ? 18 : -18) + i * 4} cy={ROW_Y[1] + ROOM_H + 120 + i * 60} rx={8} ry={4} fill={C.snowS} opacity={0.8} />)}
    {/* drifting flakes */}
    {Array.from({length: 22}).map((_, i) => <circle key={i} cx={(i * 97 + f * (0.6 + (i % 3) * 0.3)) % 1080} cy={ROW_Y[0] - 200 + ((i * 173 + f * (1.2 + (i % 4) * 0.4)) % 1700)} r={3 + (i % 3)} fill="#FFFFFF" opacity={0.7} />)}
  </g>
);
const House: React.FC<{f: number; lids: number[]; id: string; marker?: number; writing?: number; chairs?: number; clicker?: React.ReactNode; padBlank?: boolean; lit?: number}> =
({f, lids, id, marker = 0, writing = 0, chairs = 0, clicker, lit = 0}) => (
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
    {marker > 0.01 && <g opacity={clamp01(marker * 1.4)}>
      <ellipse cx={760 + 30 * Math.sin(f / 30)} cy={ROW_Y[0] + 4} rx={150} ry={20} fill="#000" opacity={0.18 * marker} />
      <Marker x={760 + 30 * Math.sin(f / 30)} y={ROW_Y[0] - 118 + 8 * Math.sin(f / 14) - (1 - marker) * 120} rot={-14} s={1.0} uncapped />
    </g>}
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
    <Desk y={deskY} id={`${id}desk`} edgeY={deskY + 520} />
  </g>
);

// ------------------------------------------------------------------ S1: down into one desk
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const dive = easeIO(f, b(4) - 18, 18);
  const inDesk = f >= b(4) - 1;
  const [rcx, rcy] = roomCentre(1);
  const camH: Cam = {z: lerp(0.95 + 0.04 * easeIO(f, 0, 40), 3.6, dive), fx: lerp(540, rcx, dive), fy: lerp(740, rcy + 30, dive)};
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
          <House f={f} lids={LIDS_F1} id="s1h" chairs={ease(f, 2, 30)} clicker={<Clicker x={800} y={ROW_Y[1] + ROOM_H + 370} f={f} sticker={ease(f, b(2), 10)} />} />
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
          {f > b(4) - 8 && f < b(4) + 40 && (
            <g opacity={1 - clamp01((f - b(4) - 24) / 16)}>
              <Hand f={f} x={LX + LS * 158} y={LY + LS * (lidTop(10) - 90 + cardY)} s={1.55} angle={62} grip="point" cues={[b(4)]} sleeve={C.oat} cuff={C.oatD} skin={C.skin} arm={640} knit />
            </g>
          )}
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
  const push = easeIO(f, b(9), 24);
  const LIDS = [0, 0, 95, 0, 0, 0, 0, 0, 90, 0, 0, 0, 0, 0, 0, 92, 0, 0];
  const flick = f >= b(9) && f < b(9) + 14 ? (Math.floor((f - b(9)) / 3) % 2) : 1;
  const T = [12, b(8)];
  return (
    <Frame p={p} cam={row ? {z: 1 + 0.5 * push, fx: lerp(540, 550, push), fy: lerp(900, 1000, push)} : {z: 1.06 + 0.05 * easeIO(f, 16, 160), fx: 540, fy: 1000}}
      overlay={<>
        <Plate text="SUPERINTENDENT LUKE MEINERT · AN INITIAL STEP" y={515} size={26} p={plateSeq(f, T, 0, {end: b(9) - 2})} />
        <Plate text="MEINERT · AI GENERALLY NOT ALLOWED IN MOST CLASSROOMS" y={515} size={26} p={plateSeq(f, T, 1, {end: b(9) - 2})} />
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
          <rect data-note="caption-band-ok" x={-200} y={-200} width={1480} height={2320} fill="#8E6A4C" />
          {Array.from({length: 14}).map((_, i) => <line key={i} x1={-200} y1={i * 150} x2={1480} y2={i * 150} stroke="#7A5A40" strokeWidth={6} />)}
          <path d="M-200,300 L1480,1100 L1480,1500 L-200,700Z" fill={C.apricot} opacity={0.12} />
          <g transform={`translate(${lerp(10, -170, truck)} 0)`}>
            {LIDS.map((lid, i) => {
              const c = i % 6, r = Math.floor(i / 6);
              const x = 120 + c * 300, y = 780 + r * 270;
              const open = lid > 30;
              return (
                <g key={i}>
                  <rect x={x - 140} y={y - 60} width={280} height={140} rx={6} fill={C.birch} stroke={INK} strokeWidth={3} />
                  <Lappy x={x} y={y + 40} s={0.55} lid={lid} spark={open ? (i === 8 ? flick : 1) * (0.8 + 0.2 * Math.sin(f / 5 + i)) : 0} f={f + i * 23} id={`s2l${i}`} detail={false} cues={[b(8), b(9)]}
                    snore={open ? 0 : 1} sleepy={0.6} />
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
  const lines = clamp01((f - b(10)) / 14) + clamp01((f - b(11) + 6) / 8) + clamp01((f - b(12) + 4) / 8);
  const pull = easeIO(f, b(13), 26);
  const house = f >= b(13) + 12;
  const act = objectAct(f, [b(10), b(12)], {toward: [1, 1], seed: 5});
  const T = [b(10), b(11), b(13)];
  return (
    <Frame p={p} cam={house ? {z: 1.6 - 0.65 * easeIO(f, b(13) + 12, 40), fx: lerp(roomCentre(1)[0], 540, easeIO(f, b(13) + 12, 40)), fy: lerp(roomCentre(1)[1], 740, easeIO(f, b(13) + 12, 40))} : {z: 1.05 + 0.08 * easeIO(f, 0, b(13)) - 0.5 * pull, fx: 470, fy: 860}}
      bg={house ? '#3B2A33' : C.brickD}
      overlay={<>
        <Plate text="AI ON AN ASSIGNMENT · TEACHER SETS THE RULES" y={1250} size={26} p={plateSeq(f, T, 0)} />
        <Plate text="ONE LINE · ONE NOTCH" y={1250} size={30} p={plateSeq(f, T, 1)} />
        <Plate text="TEACHER BY TEACHER" y={1250} size={34} p={plateSeq(f, T, 2)} />
      </>}>
      {house ? (
        <g>
          <rect data-note="caption-band-ok" x={-400} y={-400} width={1880} height={2720} fill="#3B2A33" />
          <House f={f} lids={LIDS_S3} id="s3h" writing={1} />
        </g>
      ) : (
        <g>
          <Classroom f={f} id="s3c" />
          <Lappy x={LX} y={LY} s={LS} lid={lid} spark={0.4 + 0.6 * clamp01(lines / 3)} f={f} id="s3lap" cues={[b(10), b(12)]} act={act} look={0.5}
            card={<RulesCard lines={lines} f={f} />} />
          {f >= b(10) - 6 && (
            <Hand f={f} x={cardPt(lid, Math.min(2, Math.floor(lines)), lines - Math.floor(lines))[0]} y={cardPt(lid, Math.min(2, Math.floor(lines)), 0)[1]} s={1.55} angle={88} grip="pinch" write={f < b(13) ? 1 : 0} sleeve={C.oat} cuff={C.oatD} skin={C.skin} arm={640} knit cues={[b(10), b(11), b(12)]}>
              <FountainPen />
            </Hand>
          )}
        </g>
      )}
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
const Pencil: React.FC<{x: number; y: number; rot: number; f: number; proud?: number}> = ({x, y, rot, f, proud = 0}) => (
  <g transform={`translate(${x} ${y - proud * 20}) rotate(${rot})`}>
    <ellipse cx={0} cy={30} rx={110} ry={9} fill="#000" opacity={0.2} />
    <rect x={-100} y={-18} width={170} height={36} rx={4} fill={C.cedar} stroke={INK} strokeWidth={3.5} />
    <rect x={-100} y={-18} width={170} height={10} fill="#D79A62" />
    <path d="M70,-18 L118,0 L70,18Z" fill="#E8C9A0" stroke={INK} strokeWidth={3} />
    <path d="M104,-5 L118,0 L104,5Z" fill="#3A3A3A" />
    <rect x={-124} y={-18} width={26} height={36} rx={6} fill="#E89AA8" stroke={INK} strokeWidth={3} />
    <rect x={-102} y={-20} width={12} height={40} fill={C.nickel} stroke={INK} strokeWidth={2} />
    <circle cx={10} cy={-2} r={6} fill={INK} /><circle cx={34} cy={-2} r={6} fill={INK} />
    <path d={`M8,-14 L18,${-16 - 3 * Math.sin(f / 9)}`} stroke={INK} strokeWidth={3} /><path d={`M32,-16 L42,-14`} stroke={INK} strokeWidth={3} />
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
  const pan = (px: number, py: number, kids: React.ReactNode) => (
    <g transform={`translate(${px} ${py})`}>
      <path d="M0,0 L-110,150 M0,0 L110,150" stroke={C.nickelD} strokeWidth={4} />
      <ellipse cx={0} cy={158} rx={130} ry={22} fill={C.nickel} stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={152} rx={118} ry={12} fill="#CDD1D5" />
      <g transform="translate(0 150)">{kids}</g>
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={10} rx={200} ry={22} fill="#000" opacity={0.28} />
      <path d="M-150,0 L150,0 L110,-40 L-110,-40Z" fill={C.nickel} stroke={INK} strokeWidth={4} />
      <rect x={-16} y={-330} width={32} height={292} fill={C.nickel} stroke={INK} strokeWidth={4} />
      <rect x={-8} y={-320} width={8} height={270} fill="#D7DBDF" />
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={INK} strokeWidth={20} strokeLinecap="round" />
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={C.nickel} strokeWidth={13} strokeLinecap="round" />
      <circle cx={0} cy={-330} r={20} fill={C.nickelD} stroke={INK} strokeWidth={4} />
      {pan(L.x, L.y, left)}
      {pan(R.x, R.y, right)}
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
      <Desk y={deskY} id="s4desk" edgeY={deskY + 520} />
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
  const act = objectAct(f, [b(14), b(18)], {toward: [-1, -1], seed: 8});
  const off = f >= b(18) ? Math.max(0, 1 - (f - b(18)) / 6) : 1;
  const T = [b(14), b(17)];
  // the left pan's surface in screen px (NickelScale geometry at scale SK about its base), where the pencil lands
  const ang = ((tilt * 14 + Math.sin(f / 13) * 0.6) * Math.PI) / 180;
  const land: [number, number] = [SX + SK * (-250 * Math.cos(ang)) + 10, SY + SK * (-330 + 250 * Math.sin(ang) + 150) - 30 * SK];
  return (
    <Frame p={p} cam={{z: 1.02 + 0.05 * easeIO(f, 0, p.dur), fx: 520, fy: 930}}
      overlay={<>
        <Plate text="MEINERT WOULD PREFER" y={515} size={34} p={plateSeq(f, T, 0)} />
        <Plate text="PAPER · PENCIL · BOOKS · PREFERRED · MEINERT" y={515} size={26} p={plateSeq(f, T, 1)} />
        <Plate text="OFFLINE" x={780} y={606} size={28} p={ease(f, b(18), 10)} />
      </>}>
      <ReadingWall f={f} deskY={940} />
      <g transform={`translate(${SX} ${SY}) scale(${SK}) translate(${-SX} ${-SY})`}>
      <NickelScale x={SX} y={SY} tilt={tilt} f={f}
        left={<g>
          {ream > 0.01 && <g transform={`translate(0 ${-200 * (1 - ream)})`}><rect x={-80} y={-46} width={160} height={46} rx={3} fill={C.paper} stroke={INK} strokeWidth={3} /><rect x={-80} y={-30} width={160} height={12} fill={C.violetL} opacity={0} /></g>}
          {books > 0.01 && <g transform={`translate(0 ${-46 - 260 * (1 - books)})`}><Books x={0} y={0} /></g>}
        </g>}
        right={<g transform={`translate(0 0)`}><Lappy x={0} y={-30} s={0.42} lid={0} f={f} id="s4small" detail={false} cues={[b(17)]} /></g>} />
      </g>
      {/* the stubborn pencil rolls in, then hops onto the left pan */}
      {pen < 0.99 ? (
        <Pencil x={lerp(lerp(-160, 160, roll), land[0], pen)} y={lerp(1240, land[1], pen) - 160 * Math.sin(pen * Math.PI)} rot={lerp(8 * Math.sin(f / 4), -10, pen)} f={f} />
      ) : (
        <Pencil x={land[0]} y={land[1]} rot={-10} f={f} proud={f >= b(18) ? Math.abs(Math.sin((f - b(18)) / 3)) * Math.exp(-(f - b(18)) / 12) : 0} />
      )}
      <IdleFigure f={f} x={900} footY={1290} h={210} seed={4} cues={[b(14), b(18)]}>
        <Lappy x={900} y={1290} s={0.62} lid={30} spark={off * 0.9} f={f} id="s4lap" act={{...act, sy: act.sy * 0.86}} look={-0.8} />
      </IdleFigure>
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
        <Plate text="THE DISTRICT'S DRAFT" y={690} size={34} p={plateSeq(f, T, 0)} />
        <Plate text="DRAFT TECHNOLOGY GUIDELINES" y={690} size={32} p={plateSeq(f, T, 1)} />
        <Plate text="DRAFT GUIDELINES · NEXT SCHOOL YEAR" y={690} size={30} p={plateSeq(f, T, 2)} />
      </>}>
      <rect x={-200} y={-200} width={1480} height={1400} fill="#8A8E94" />
      {Array.from({length: 12}).map((_, i) => <line key={i} x1={-200 + i * 140} y1={-200} x2={-200 + i * 140} y2={1200} stroke="#7C8086" strokeWidth={4} />)}
      <Window x={110} y={300} w={260} h={300} id="s5w" f={f} />
      <rect x={620} y={330} width={330} height={60} fill={C.graphiteD} stroke={INK} strokeWidth={4} />
      <text x={785} y={372} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.cream}>DISTRICT OFFICE</text>
      <Desk y={880} id="s5d" edgeY={1400} />
      <g transform="rotate(-6 330 1070)"><Notepad x={180} y={930} w={260} h={300} /></g>
      <Marker x={290} y={1110 + markerJump * -1} rot={-20 + 8 * clamp01((f - b(20)) / 10)} s={0.9} />
      {/* the long shadow sweeping ahead of the folder */}
      <ellipse cx={lerp(1400, 720, shadow)} cy={1090} rx={300 * (1.4 - 0.4 * shadow)} ry={110} fill="#000" opacity={0.3 * (f < b(20) ? shadow : 1 - clamp01((f - b(20)) / 8)) } />
      <StrikeProp f={f} at={b(20)} px={720} py={1180} lift={260} windup={8} squash={0.16}>
        <g transform="translate(0 -200)"><g opacity={f >= b(20) - 10 ? 1 : 0} transform={`translate(0 ${f < b(20) ? -500 * (1 - clamp01((f - b(20) + 10) / 10)) : 0})`}>
          <ellipse cx={730} cy={1392} rx={260} ry={22} fill="#000" opacity={0.3} />
          {/* a real card folder: back panel with its tab, papers inside, a shorter front panel, edge thickness */}
          <path d="M490,1172 L490,1384 L966,1384 L966,1172 L700,1172 L684,1140 L520,1140 L506,1172Z" fill={C.graphiteD} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <rect x={512} y={1160 - 10 * flap} width={430} height={210} fill={C.paper} stroke={INK} strokeWidth={3} transform="rotate(-2 727 1265)" />
          <rect x={522} y={1170 - 18 * flap} width={420} height={200} fill="#F6F1E6" stroke={INK} strokeWidth={3} transform="rotate(1.5 727 1270)" />
          {[0, 1, 2].map((i) => <line key={i} x1={548} y1={1192 + i * 14 - 18 * flap} x2={900 - i * 60} y2={1192 + i * 14 - 18 * flap} stroke={C.graphite} strokeWidth={4} strokeLinecap="round" opacity={0.7} />)}
          <path d={`M486,${1226 - 30 * flap} L970,${1226 - 30 * flap} L966,1388 L490,1388Z`} fill={C.graphite} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <line x1={492} y1={1380} x2={964} y2={1380} stroke="#4A4D52" strokeWidth={6} />
          <path d={`M500,${1236 - 30 * flap} L956,${1236 - 30 * flap}`} stroke="#9CA0A6" strokeWidth={4} opacity={0.7} />
          <rect x={575} y={1268} width={300} height={74} rx={6} fill="#5A5E64" stroke={INK} strokeWidth={3} />
          <text x={725} y={1322} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} letterSpacing={4} fill={C.cream}>DRAFT</text>
          {tagIn > 0.01 && <g transform={`translate(615 ${1060 - 30 * (1 - tagIn)}) rotate(${-4 + settle(f, b(21) + 6, 6, 6)})`} opacity={tagIn}>
            <line x1={0} y1={50} x2={0} y2={20} stroke={INK} strokeWidth={3} />
            <rect x={-60} y={-26} width={120} height={50} rx={8} fill={C.cream} stroke={INK} strokeWidth={4} />
            <circle cx={-40} cy={0} r={7} fill={C.graphite} /><rect x={-22} y={-10} width={66} height={20} rx={3} fill="none" stroke={C.graphite} strokeWidth={3} /><line x1={-22} y1={-2} x2={44} y2={-2} stroke={C.graphite} strokeWidth={2} />
          </g>}
        </g></g>
      </StrikeProp>
      {/* c9 lives on the district's own AI POLICY pad, a calm beat away from the c7 plate */}
      <g transform={`translate(310 ${858 - 18 * (1 - ease(f, 8, 14))}) rotate(${-6 + settle(f, 22, 3, 6)})`} opacity={ease(f, 8, 14)}>
        <rect x={-210} y={-24} width={420} height={48} rx={6} fill="#000" opacity={0.25} transform="translate(5 6)" />
        <rect x={-210} y={-24} width={420} height={48} rx={6} fill={C.cream} stroke={C.graphiteD} strokeWidth={4} />
        <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={21} letterSpacing={1} fill={C.graphiteD}>NO OUTRIGHT BAN · RIGHT NOW</text>
      </g>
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
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const light = ease(f, 6, 24);
  const page = easeIO(f, b(23) - 10, 18);
  const truck = easeIO(f, b(24) - 14, 24);
  const sparkK = ease(f, b(31) - 4, 26);
  const clip = ease(f, b(24) + 6, 14);
  const stamp = f >= b(25) ? 1 : 0;
  const table = clamp01((f - b(26) + 2) / 18);
  const T = [12, b(23)];
  const T2 = [b(24) + 4, b(26)];
  const glance = f > b(31) - 2 && f < b(31) + 30 ? Math.sin(((f - b(31) + 2) / 32) * Math.PI) : 0;
  const camA: Cam = page > 0 ? {z: lerp(1.05, 1.7, page), fx: lerp(540, 560, page), fy: lerp(980, 1060, page)} : {z: 1.05 + 0.03 * easeIO(f, 0, 120), fx: 540, fy: 980};
  // the second setup is a HARD CUT at b(24): tight on the statement clipboard, then it widens as the committee table draws
  const wide = easeIO(f, b(26) - 8, 22);
  const camB: Cam = {z: lerp(1.42 + 0.04 * easeIO(f, b(24), 60), 1.0, wide), fx: lerp(360, 560, wide) + 6 * Math.sin(f / 60), fy: lerp(930, 1060, wide)};
  const inB = f >= b(24) - 2;
  void truck;
  return (
    <Frame p={p} cam={inB ? camB : camA} bg="#3A2A22"
      overlay={<>
        <Plate text="LOGAN MULLUN · ONE PARENT" y={1250} size={32} p={plateSeq(f, T, 0, {end: b(24) - 14})} />
        <Plate text="ONE PARENT · CRITICAL THINKING" y={1250} size={30} p={plateSeq(f, T, 1, {end: b(24) - 14})} />
        <Plate text="DANETTE PETERSON · UNION PRESIDENT · IN A STATEMENT" y={515} size={24} p={plateSeq(f, T2, 0)} />
        <Plate text="TEACHERS UNION · AD HOC AI COMMITTEE" y={515} size={28} p={plateSeq(f, T2, 1)} />
        {inB ? null : <rect data-note="caption-band-ok" x={0} y={0} width={1080} height={1920} fill="#000" opacity={0} />}
      </>}>
      <g>
        {!inB ? (
          <g>
            <Brick x={-300} y={-200} w={1680} h={1220} id="s6wall" row={46} light={0.5} />
            <rect data-note="caption-band-ok" x={-300} y={1020} width={1680} height={900} fill={C.honey} />
            {Array.from({length: 10}).map((_, i) => <line key={i} x1={-300} y1={1040 + i * 60} x2={1380} y2={1040 + i * 60} stroke={C.honeyD} strokeWidth={2} opacity={0.5} />)}
            <path d="M-300,1300 Q540,1240 1380,1300" stroke={C.cream} strokeWidth={8} fill="none" />
            {/* the gym dims, one warm light finds the chair */}
            <rect data-note="caption-band-ok" x={-300} y={-200} width={1680} height={2120} fill="#120A06" opacity={0.55 * light} />
            <path d={`M420,-200 L660,-200 L${900 - 260 * glance},1500 L${180 - 260 * glance},1500Z`} fill="#FFE2B0" opacity={0.2 * light + 0.12 * glance} />
            <ellipse cx={540 - 200 * glance} cy={1420} rx={360} ry={70} fill="#FFE2B0" opacity={0.25 * light} />
            {/* the folding chair behind him */}
            <rect x={430} y={900} width={220} height={26} rx={6} fill={C.nickel} stroke={INK} strokeWidth={4} />
            <line x1={440} y1={900} x2={430} y2={1420} stroke={INK} strokeWidth={8} /><line x1={640} y1={900} x2={650} y2={1420} stroke={INK} strokeWidth={8} />
            <IdleFigure f={f} x={540} footY={1430} h={560} seed={11} cues={[b(22), b(31), b(23)]}>
              <Character frame={f} x={540} y={1430} scale={1.25} facing={1} outfit="flannel" pose="stand" emotion="worried" skin={C.skin2} hair="#2E2420" />
            </IdleFigure>
            {/* the folding table in front: he sits behind it, notebook open */}
            <ellipse cx={540} cy={1520} rx={420} ry={30} fill="#000" opacity={0.3} />
            <rect x={150} y={1180} width={780} height={30} rx={4} fill="#CFC6B6" stroke={INK} strokeWidth={4} />
            <rect x={150} y={1210} width={780} height={30} fill="#A79E8E" stroke={INK} strokeWidth={4} />
            <line x1={200} y1={1240} x2={180} y2={1520} stroke={INK} strokeWidth={8} /><line x1={880} y1={1240} x2={900} y2={1520} stroke={INK} strokeWidth={8} />
            {/* the notebook page, the gear under his own pen, the spark waiting in the margin */}
            <g transform="translate(560 1150) scale(1 0.42)">
              <rect x={-170} y={-250} width={340} height={250} fill={C.paper} stroke={INK} strokeWidth={5} />
              <line x1={-120} y1={-250} x2={-120} y2={0} stroke="#E3A5A5" strokeWidth={3} />
              {Array.from({length: 6}).map((_, i) => <line key={i} x1={-160} y1={-215 + i * 36} x2={160} y2={-215 + i * 36} stroke="#C9D4E0" strokeWidth={3} />)}
              <Gear x={30} y={-125} r={50} rot={f * 3 * (f > b(23) - 20 ? 1 : 0.3)} />
            </g>
            <g transform={`translate(${lerp(-80, 425, sparkK)} ${lerp(820, 1080, sparkK) + 8 * Math.sin(f / 7)})`} opacity={sparkK}>
              <circle r={60} fill={C.spark} opacity={0.25} />
              <path transform={`scale(1.8) rotate(${f * 4})`} d="M0,-22 Q4,-4 22,0 Q4,4 0,22 Q-4,4 -22,0 Q-4,-4 0,-22Z" fill={C.spark} stroke="#7FD9F0" strokeWidth={2} />
            </g>
            <Hand f={f} x={575 + 22 * Math.sin(f / 7)} y={1128 + 4 * Math.sin(f / 5)} s={0.42} angle={72 + 6 * glance} grip="pinch" write={1} sleeve="#A8463A" cuff="#7E3028" skin={C.skin2} arm={210} cues={[b(23)]}>
              <g><rect x={-6} y={-110} width={12} height={110} rx={4} fill="#5E6E8C" stroke={INK} strokeWidth={2} /><path d="M-6,-2 L0,10 L6,-2Z" fill={INK} /></g>
            </Hand>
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
            <ellipse cx={330} cy={1440} rx={300} ry={26} fill="#000" opacity={0.3} />
            <rect x={60} y={1000} width={540} height={26} rx={4} fill="#CFC6B6" stroke={INK} strokeWidth={4} />
            <line x1={90} y1={1026} x2={80} y2={1440} stroke={INK} strokeWidth={8} /><line x1={570} y1={1026} x2={580} y2={1440} stroke={INK} strokeWidth={8} />
            <g transform={`translate(330 840) rotate(${-4 + settle(f, b(24) + 10, 3, 6) + settle(f, b(25), 9, 7)}) translate(0 ${f >= b(25) && f < b(25) + 6 ? 14 : 0})`}>
              <rect x={-170} y={-150} width={340} height={300} rx={10} fill="#8B6A48" stroke={INK} strokeWidth={5} />
              <g transform={`translate(${lerp(420, 0, clip)} 0)`}>
                <rect x={-140} y={-120} width={280} height={250} fill={C.paper} stroke={INK} strokeWidth={3} />
                <text x={0} y={-70} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>STATEMENT</text>
                {Array.from({length: 4}).map((_, i) => <line key={i} x1={-110} y1={-30 + i * 32} x2={110 - (i === 3 ? 80 : 0)} y2={-30 + i * 32} stroke="#B9B2A4" strokeWidth={6} strokeLinecap="round" />)}
                {stamp > 0 && <g transform="translate(70 70) rotate(-12)" opacity={0.85}>
                  <circle r={52} fill="none" stroke="#3F5A8A" strokeWidth={6} />
                  <circle r={40} fill="none" stroke="#3F5A8A" strokeWidth={2} />
                  <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill="#3F5A8A">UNION</text>
                </g>}
              </g>
              <rect x={-60} y={-170} width={120} height={46} rx={8} fill={C.nickel} stroke={INK} strokeWidth={4} />
            </g>
            {/* the rubber stamp strikes the card's corner */}
            {f > b(25) - 20 && f < b(25) + 24 && (
              <StrikeProp f={f} at={b(25)} px={400} py={910} lift={280}>
                <g transform="translate(400 910) scale(1.6)" opacity={f < b(25) - 6 ? 0 : 1}>
                  <rect x={-40} y={-30} width={80} height={30} rx={4} fill="#3F5A8A" stroke={INK} strokeWidth={3} />
                  <rect x={-12} y={-120} width={24} height={90} rx={6} fill="#6B4A3A" stroke={INK} strokeWidth={3} />
                  <circle cx={0} cy={-130} r={26} fill="#6B4A3A" stroke={INK} strokeWidth={3} />
                </g>
              </StrikeProp>
            )}
            {/* the dashed committee table draws itself, still empty: bold 7 px graphite dash over a 3 px umber offset shadow */}
            {table > 0 && [{c: INK, dx: 3, dy: 4, o: 0.55}, {c: C.graphiteD, dx: 0, dy: 0, o: 1}].map((L, li) => (
              <g key={li} fill="none" stroke={L.c} strokeWidth={8} opacity={L.o} transform={`translate(${L.dx} ${L.dy})`} strokeLinecap="round">
                <ellipse cx={790 + 200 * (1 - clamp01(table * 2))} cy={1250} rx={210} ry={72} pathLength={1} strokeDasharray="0.04 0.025" strokeDashoffset={-f * 0.006} opacity={clamp01(table * 2)} />
                {Array.from({length: 6}).map((_, i) => {
                  const a = (i / 6) * Math.PI * 2 - Math.PI / 2, k = clamp01(table * 7 - i - 1);
                  const pop = 1 + settle(f, b(26) + 4 + i * 4, 0.35, 4);
                  const x = 790 + Math.cos(a) * 280, y = 1250 + Math.sin(a) * 122;
                  return <rect key={i} x={-40} y={-40} width={80} height={80} rx={8} opacity={k} strokeDasharray="20 12" strokeDashoffset={-f * 1.6}
                    transform={`translate(${x + 260 * (1 - k)} ${y}) scale(${pop})`} />;
                })}
              </g>
            ))}
            {table > 0.5 && <HeldTravel f={f} x={500} y={1100} w={580} h={300} mode="runner" seed={0.61} />}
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
  const glow = ease(f, b(29), 10);
  const rise = easeIO(f, b(30), 30);
  const out = f >= b(30) + 14;
  const act = objectAct(f, [b(27), b(29)], {toward: [1, 1], seed: 9});
  const T = [b(27) + 12, b(28)];
  return (
    <Frame p={p} cam={out ? {z: 1.5 - 0.55 * easeIO(f, b(30) + 14, 40), fx: lerp(roomCentre(1)[0], 540, easeIO(f, b(30) + 14, 40)), fy: lerp(roomCentre(1)[1], 740, easeIO(f, b(30) + 14, 40))} : {z: 1.08 - 0.3 * rise, fx: 470, fy: lerp(860, 600, rise)}}
      bg={out ? '#3B2A33' : C.brickD}
      overlay={<>
        <Plate text="THE LAST LINE" y={1250} size={32} p={plateSeq(f, T, 0, {end: b(30) + 14})} />
        <Plate text="FOR NOW · MOSTLY THE TEACHER'S CALL" y={1250} size={28} tone="violet" p={plateSeq(f, T, 1, {end: b(30) + 14})} />
        <Plate text="AI RULES, ONE DESK AT A TIME" y={500} size={40} p={out ? ease(f, b(30) + 20, 12) : 0} />
      </>}>
      {out ? (
        <g>
          <rect data-note="caption-band-ok" x={-400} y={-400} width={1880} height={2720} fill="#3B2A33" />
          <House f={f} lids={LIDS_S3} id="s7h" writing={1} marker={ease(f, b(30) + 20, 30)} lit={ease(f, b(30) + 10, 30)} />
        </g>
      ) : (
        <g>
          <Classroom f={f} id="s7c" />
          <Lappy x={LX} y={LY} s={LS} lid={35} spark={1} f={f} id="s7lap" cues={[b(27), b(29)]} act={act} look={0.4 + 0.4 * glow}
            card={<RulesCard lines={3} blank={glow} f={f} />} />
          <Hand f={f} x={cardPt(35, 3, 0.15)[0] + 6 * Math.sin(f / 9)} y={cardPt(35, 3, 0)[1] - 26 - 10 * glow + 2 * Math.sin(f / 2.5) * glow}
            s={1.55} angle={72} grip="pinch" write={0} sleeve={C.oat} cuff={C.oatD} skin={C.skin} arm={640} knit cues={[b(27), b(29)]}>
            <FountainPen capped={uncap} />
          </Hand>
          {chip > 0.01 && <g transform={`translate(${LX - LS * 150} ${LY + LS * (lidTop(35) - 20)}) rotate(${8 + settle(f, b(28) + 6, 5, 6)}) scale(${chip})`}>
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
  const voice = useVoice();
  const Comp = SHOTS[n];
  const p = {f, from, dur, b, kicks, bt, acc: voice.accentAt(from + f)};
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
              backdropDim={0.42} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void LAPPY; void W; void H;
