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
const Plate: React.FC<{lines: string[]; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'; violet?: boolean}> =
({lines, x = 540, y, size = 30, p = 1, tone = 'cream', violet = false}) => {
  const sz = (i: number) => {
    const want = i ? Math.round(size * 0.78) : size;
    return Math.min(want, Math.floor((1000 - 56) / (monoW(lines[i], 1, 0) + 0.06 * lines[i].length)));
  };
  const w = Math.min(1020, Math.max(...lines.map((l, i) => monoW(l, sz(i)))) + 56);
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
        return <text key={i} x={0} y={ty} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={sz(i)} letterSpacing={1.5} fill={fg}>{l}</text>;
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

const Sheet: React.FC<{x: number; y: number; r?: number; s?: number; tint?: string}> = ({x, y, r = 0, s = 1, tint = C.bond}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-34} y={-44} width={68} height={88} fill={tint} stroke={INK} strokeWidth={3} />
    {[0, 1, 2, 3].map((i) => <line key={i} x1={-22} x2={18 - (i % 2) * 14} y1={-26 + i * 16} y2={-26 + i * 16} stroke={INK} strokeWidth={3} opacity={0.35} />)}
  </g>
);

const Stack: React.FC<{x: number; y: number; h: number; w?: number; band?: number}> = ({x, y, h, w = 300, band = 0}) => (
  <g>
    <ContactShadow cx={x} cy={y + 6} rx={w * 0.6} ry={16} opacity={0.3} blur={8} />
    <rect x={x - w / 2} y={y - h} width={w} height={h} fill={C.bond} stroke={INK} strokeWidth={5} />
    {Array.from({length: Math.floor(h / 14)}, (_, i) => <line key={i} x1={x - w / 2} x2={x + w / 2} y1={y - i * 14} y2={y - i * 14} stroke={INK} strokeWidth={1.5} opacity={0.3} />)}
    {band > 0 && <rect x={x - w / 2} y={y - h} width={w} height={Math.min(h, 90)} fill={C.brassL} opacity={0.45 * band} />}
  </g>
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
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const whir = f < b(7) ? 94444 * clamp01(f / Math.max(1, b(7))) : 167;
  const storm = clamp01((f - b(6)) / 50);
  const leave = clamp01((f - b(7)) / 60);
  const flood = clamp01((f - b(8)) / 24);
  return (
    <SVG>
      <rect x={0} y={0} width={W} height={H} fill={C.rose} />
      <rect x={0} y={700} width={W} height={H - 700} fill={C.desk} />
      <Odo cx={540} y={470} w={360} value={whir % 1000} id="s3od" />
      {f < b(7) && Array.from({length: 24}, (_, i) => {
        const a = hash(i) * Math.PI * 2, r = 80 + 520 * storm * (0.5 + hash(i + 9));
        return <Sheet key={i} x={540 + Math.cos(a) * r} y={560 + Math.sin(a) * r * 0.8} r={360 * hash(i + 3) * storm} s={0.8} />;
      })}
      <Stack x={250} y={1180} h={360 - 140 * leave} />
      {Array.from({length: 6}, (_, i) => {
        const t = clamp01(leave * 6 - i);
        return t > 0 && t < 1 ? <Sheet key={i} x={250 - 300 * t} y={820 + 30 * i} r={-10} /> : null;
      })}
      <Stack x={790} y={1180} h={120 + 300 * flood} band={ease(f, b(8) + 24, 14)} />
      {flood > 0 && flood < 1 && Array.from({length: 10}, (_, i) => <Sheet key={i} x={1100 - 340 * clamp01(flood * 1.4 - i * 0.05)} y={880 + 20 * (i % 4)} r={15 * (i % 3)} />)}
      <Plate lines={['94,444 reviewed', TALLY]} y={1270} size={32} p={ease(f, b(6) + 6, 12) * (1 - ease(f, b(7), 8))} />
      <Plate lines={['179 eliminated', TALLY]} y={1270} size={32} p={ease(f, b(7) + 6, 12) * (1 - ease(f, b(8), 8))} />
      <Plate lines={['346 added · net gain of 167', TALLY]} y={1270} size={32} p={ease(f, b(8) + 6, 12)} />
    </SVG>
  );
};

// ================================================================== S4 page four (b9, b10)
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const flip = easeIO(f, b(9) - 4, 24);
  const glow = ease(f, b(9) + 24, 14);
  const arrow = clamp01((f - b(10)) / 24);
  const burst = ease(f, b(10) + 10, 14);
  return (
    <SVG>
      <rect x={0} y={0} width={W} height={H} fill={C.desk} />
      <g transform={`translate(540 900) scale(${Math.max(0.02, Math.abs(1 - 2 * flip))} 1) translate(-540 -900)`}>
        <rect x={100} y={480} width={880} height={840} fill={C.bond} stroke={INK} strokeWidth={6} />
        {flip > 0.5 && <>
          <text x={150} y={560} fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>PAGE 4</text>
          <text x={150} y={820} fontFamily={MONO} fontWeight={800} fontSize={34} fill={INK}>PERMITTING REFORM</text>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => i !== 3 && <line key={i} x1={150} x2={900 - (i % 3) * 90} y1={650 + i * 40 + (i > 3 ? 150 : 0)} y2={650 + i * 40 + (i > 3 ? 150 : 0)} stroke={INK} strokeWidth={5} opacity={0.3} />)}
          <rect x={140} y={872} width={800} height={50} fill={C.violet} opacity={0.35 * glow} />
          <text x={150} y={906} fontFamily={MONO} fontWeight={800} fontSize={26} fill={glow > 0.5 ? C.violetD : INK}>{LINE4}</text>
        </>}
      </g>
      {arrow > 0 && <path d="M160 880 L470 700 L910 1070" fill="none" stroke={C.violet} strokeWidth={8} strokeLinecap="round" strokeDasharray="1100" strokeDashoffset={1100 * (1 - arrow)} />}
      {f >= b(10) && <g transform="translate(250 1260)"><Dotty x={0} y={0 + 60 * (1 - burst)} f={f} scale={0.6} mood="proud" band={C.band} labels={ROWS} fill={0} look={0.8} id="s4dt" /></g>}
      <Plate lines={[LINE4, 'AO 360, page 4 · PERMITTING REFORM']} y={1240} size={26} p={ease(f, b(9) + 30, 12) * (1 - ease(f, b(10), 8))} />
      <Plate lines={['AI line covers permitting info only']} x={700} y={1240} size={26} p={ease(f, b(10) + 14, 12)} violet />
    </SVG>
  );
};

// ================================================================== S5 too wide for the window (b11)
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const press = ease(f, b(11), 10) * (1 - ease(f, p.dur - 14, 12));
  return (
    <SVG>
      <rect x={0} y={0} width={W} height={H} fill={C.cab} />
      <Odo cx={540} y={580} w={600} value={167} id="s5od" />
      <g transform={`translate(${540 + 500 * (1 - press)} 900) rotate(-90)`}>
        <Dotty x={0} y={200} f={f} scale={0.9} sq={press} mood="cross" band={C.band} labels={ROWS} fill={0} id="s5dt" />
      </g>
      <Plate lines={['counts regulations', TALLY]} y={1270} size={32} p={ease(f, b(11) + 6, 10)} />
    </SVG>
  );
};

// ================================================================== S6 inside the drawer (b12 to b14)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const card = ease(f, b(12), 12);
  const walk = easeIO(f, b(13), 60);
  const holder = ease(f, b(14), 16);
  const under = clamp01((f - b(13) - 30) / 30);
  return (
    <SVG>
      <rect x={0} y={0} width={W} height={H} fill={C.cabD} />
      <path d="M60 420 L1020 420 L900 1320 L180 1320 Z" fill={C.enamel} stroke={INK} strokeWidth={6} />
      {['PUBLIC ACCESS', 'AUTOMATION', 'DIGITIZATION'].map((l, i) => (
        <g key={l} transform={`translate(540 ${560 + i * 170}) scale(${0.7 + i * 0.15})`}>
          <rect x={-300} y={-60} width={600} height={90} fill={C.steel} stroke={INK} strokeWidth={4} />
          <text x={0} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>{l}</text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((i) => <ModelledFolder key={i} x={230 + i * 150} y={1000} s={0.32} color={C.bond} paper={C.tube} f={f} id={`s6f${i}`} />)}
      <Dotty x={420} y={1120 - 80 * walk} f={f} scale={0.55 + 0.1 * walk} walk={walk > 0 && walk < 1 ? f / 4 : 0} mood={f > b(14) ? 'wary' : 'read'} band={C.band} labels={ROWS} fill={0} look={f > b(14) ? (Math.sin(f / 14) > 0 ? 0.8 : -0.4) : 0.8} id="s6dt" />
      <g opacity={card} transform={`translate(810 ${800 - 200 * (1 - card)})`}>
        <rect x={-180} y={-90} width={360} height={180} fill={C.bond} stroke={INK} strokeWidth={4} />
        {['efforts to streamline', 'permitting and use', 'artificial intelligence'].map((l, i) => <text key={i} x={0} y={-36 + i * 40} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{l}</text>)}
        <line x1={-140} x2={140 * (2 * under - 1)} y1={60} y2={60} stroke={C.violet} strokeWidth={5} opacity={under > 0 ? 1 : 0} />
      </g>
      <g transform={`translate(540 ${1230 + 200 * (1 - holder)})`} opacity={holder}>
        <rect x={-240} y={-60} width={480} height={120} rx={10} fill={C.steel} stroke={INK} strokeWidth={5} />
        <rect x={-200} y={-36} width={400} height={72} fill={C.cabD} stroke={INK} strokeWidth={3} />
        <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={C.bond}>no tool named</text>
      </g>
      <Plate lines={['"efforts to streamline permitting and use artificial intelligence"', 'Dept. of Law spokesperson Sam Curtis, via ADN']} y={470} size={24} p={ease(f, b(12) + 10, 12) * (1 - ease(f, b(13), 8))} />
      <Plate lines={['DIGITIZATION · AUTOMATION · PUBLIC ACCESS']} y={470} size={28} p={ease(f, b(13) + 6, 12) * (1 - ease(f, b(14), 8))} />
    </SVG>
  );
};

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
