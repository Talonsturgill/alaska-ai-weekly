import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW, HangTag} from './lib/prospect';
import {ScalePans} from './lib/fiber';
import {BrassPlate} from './lib/bench';
import {CorkBoard, PushPin} from './lib/groundstop';
import {Sheet} from './lib/paper';
import {Genset} from './lib/chalkline';
import {Staircase} from './lib/canary';
import {IDS} from './Ep1229Ids';

// Nothing To Lean On, 2026-12-29. Phase 5 step 3a ROUGH CUT: every shot blocked from the shelf at the board's real
// beat times (105 w take 3, 42.6 s), zero polish. Worlds: oxblood bill wall (S1), saffron chart room (S2, S3, S4, S7),
// terracotta chalkboard (S5, S6). The bespoke faced copper scale, the ForecastTrace and the Hand come in step 4.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  saffron: '#F4C24F', lamp: '#FBE7A8', ochre: '#C08F4E', copper: '#C46A35', iron: '#3A3236', terra: '#8E3B27',
  chalk: '#F3EEE2', oxblood: '#4E1A22', ink: '#241A17', mag: '#F27AAA', magD: '#D93A7E', manila: '#E8D3A2', cream: '#F6EEDC',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** THE PLATE, sized to its string by arithmetic. */
const Plate: React.FC<{lines: string[]; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'}> =
({lines, x = 540, y, size = 34, p = 1, tone = 'cream'}) => {
  const w = Math.min(1020, Math.max(...lines.map((l) => monoW(l, size))) + 56);
  const h = lines.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(lines.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const bg = tone === 'cream' ? C.cream : INK, fg = tone === 'cream' ? INK : C.cream;
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${x} ${yy}) scale(${0.88 + 0.12 * Math.min(1, k * 1.15)})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} stroke={fg} strokeWidth={1.5} />
      {lines.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={fg}>{l}</text>
      ))}
    </g>
  );
};

const Wall: React.FC<{fill: string; floor?: string; floorY?: number}> = ({fill, floor, floorY = 1180}) => (
  <g>
    <rect data-band="ok" x={0} y={0} width={W} height={H} fill={fill} />
    {floor && <rect data-band="ok" x={0} y={floorY} width={W} height={H - floorY} fill={floor} />}
  </g>
);

// ================================================================== S1 the bill on the oxblood wall
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const cam = 1 + 0.08 * easeIO(f, 0, p.dur);
  const lock = b(2);
  const total = Math.round(interpolate(f, [0, lock], [212, 1000], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}));
  const jolt = f >= lock ? 18 * Math.exp(-(f - lock) / 6) * Math.cos((f - lock) / 2) : 0;
  const tear = ease(f, b(3), 14);
  const swing = Math.sin(f / 14) * 2.5 + tear * 4;
  const head = 1 - easeIO(f, b(3), 20);
  return (
    <SVG>
      <Wall fill={C.oxblood} />
      <g transform={`translate(540 860) scale(${cam}) translate(-540 -860)`}>
        <CorkBoard x={140} y={420} w={800} h={820} seed={29} />
        <g transform={`translate(540 ${520 + jolt + tear * 26}) rotate(${swing})`}>
          <Sheet x={-250} y={0} w={500} h={640} fill={C.manila} rot={0} curl={0.2}>
            <text x={250} y={70} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>ELECTRIC BILL</text>
            {[150, 200, 250, 300].map((yy) => <rect key={yy} x={50} y={yy} width={400} height={10} rx={3} fill={INK} opacity={0.18} />)}
            <text x={60} y={440} fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>TOTAL DUE</text>
            <text x={440} y={540} textAnchor="end" fontFamily={MONO} fontWeight={900} fontSize={84} fill={f >= lock ? C.oxblood : INK}>
              {`$${total.toLocaleString('en-US')}${f >= lock ? '+' : ''}`}</text>
          </Sheet>
          <PushPin x={-210} y={20} color={C.copper} />
        </g>
        <PushPin x={720} y={1170} drop={ease(f, b(4), 12)} color={C.copper} />
      </g>
      <Plate lines={['SOME RURAL BILLS TOPPED $1,000']} y={470} size={38} p={head} tone="ink" />
      <Plate lines={['PER ANCHORAGE PRESS · DECEMBER 23RD']} y={1250} size={26} p={ease(f, b(4))} />
    </SVG>
  );
};

// ================================================================== S2 the scale with nothing to lean on
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pull = 1.5 - 0.5 * easeIO(f, 0, 40);
  const reach = easeIO(f, b(6), 30);
  const spring = f >= b(7) ? 0.5 * Math.exp(-(f - b(7)) / 14) * Math.cos((f - b(7)) / 3) : 0;
  const tilt = -0.25 - 0.35 * reach * (f < b(7) ? 1 : 0) + spring;
  const post = 1 - ease(f, b(7), 10);
  return (
    <SVG>
      <Wall fill={C.saffron} floor={C.ochre} floorY={1120} />
      <g transform={`translate(540 900) scale(${pull}) translate(-540 -900)`}>
        <rect x={300} y={1100} width={480} height={60} rx={8} fill={C.ochre} stroke={INK} strokeWidth={6} />
        <ScalePans x={540} y={1100} s={1.35} tilt={tilt} f={f}
          left={<Genset f={f} x={0} y={-40} scale={0.32} puff={0.6} />}
          right={<rect x={-60} y={-80} width={120} height={70} rx={6} fill={C.lamp} stroke={INK} strokeWidth={5} opacity={0.4 + 0.6 * reach} />} />
        <g opacity={post}><line x1={980} y1={520} x2={980} y2={1100} stroke={INK} strokeWidth={8} strokeDasharray="22 16" /></g>
        <circle cx={860} cy={420} r={10} fill={C.copper} stroke={INK} strokeWidth={4} />
      </g>
      <Plate lines={['A REMOTE MICROGRID']} y={500} p={ease(f, b(5) + 6)} tone="ink" />
      <Plate lines={['NO BIGGER GRID TO LEAN ON']} y={1240} p={ease(f, b(7))} />
    </SVG>
  );
};

// ================================================================== S3 the plate and its empty hook
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const drift = interpolate(f, [0, p.dur], [30, -30]);
  const rows = ['AURORA-AI · UAF-LED · IN AUGUST', 'WITH CORDOVA ELECTRIC', '$725,000 PROJECT TOTAL · PER UAF'];
  const shown = [b(8), b(10), b(11)].filter((t) => f >= t).length;
  const hookSwing = f >= b(9) ? 10 * Math.exp(-(f - b(9)) / 20) * Math.sin((f - b(9)) / 4) : 0;
  return (
    <SVG>
      <Wall fill={C.saffron} />
      <g transform={`translate(${drift} 0)`}>
        <rect x={120} y={560} width={840} height={420} rx={10} fill={INK} />
        <BrassPlate x={540} y={760} lines={rows.slice(0, Math.max(1, shown))} set={ease(f, 0, 14)} w={760} size={30} />
        <g transform={`translate(540 1010) rotate(${hookSwing})`}>
          <path d="M0,0 L0,40 Q0,70 24,70 Q44,70 44,50" fill="none" stroke={C.copper} strokeWidth={9} strokeLinecap="round" />
        </g>
      </g>
    </SVG>
  );
};

// ================================================================== S4 the forecast suggests, the hand decides
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const push = 1 + 0.1 * easeIO(f, b(13), 40);
  const trace = easeIO(f, 0, 20);
  const flip = easeIO(f, b(13), 12);
  const tilt = -0.2 * (1 - easeIO(f, b(13) + 10, 30));
  const pts = Array.from({length: 24}, (_, i) => `${i ? 'L' : 'M'}${120 + i * 36},${560 - 60 * Math.sin(i / 3) - i * 4}`).slice(0, Math.max(2, Math.round(24 * trace))).join(' ');
  return (
    <SVG>
      <Wall fill={C.saffron} floor={C.ochre} floorY={1160} />
      <g transform={`translate(540 900) scale(${push}) translate(-540 -900)`}>
        <ScalePans x={540} y={1160} s={1.2} tilt={tilt} f={f}
          left={<Genset f={f} x={0} y={-40} scale={0.3} puff={0.5} />}
          right={<g transform="translate(0 -70)"><HangTag text="GOAL · LESS DIESEL · PER UAF" size={20} tone="bone" f={f} k={ease(f, b(14))} /></g>} />
        <path d={pts} fill="none" stroke={C.mag} strokeWidth={8} strokeLinecap="round" />
      </g>
      <Plate lines={[flip < 0.5 ? 'SUGGESTION' : 'PEOPLE DECIDE']} y={500} p={ease(f, b(12), 10)} tone={flip < 0.5 ? 'cream' : 'ink'} />
    </SVG>
  );
};

// ================================================================== S5 solid funded, dashed estimate
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const solid = easeIO(f, 0, 20);
  const dash = easeIO(f, b(16), 50);
  const tiltUp = 120 * easeIO(f, b(17), 40);
  return (
    <SVG>
      <Wall fill={C.terra} />
      <g transform={`translate(0 ${tiltUp})`}>
        <rect x={240} y={1150 - 160 * solid} width={200} height={160 * solid} fill={C.saffron} stroke={INK} strokeWidth={6} />
        <rect x={620} y={1150 - 1100 * dash} width={200} height={1100 * dash} fill="none" stroke={C.chalk} strokeWidth={6} strokeDasharray="20 14" />
        <line x1={160} y1={1150} x2={920} y2={1150} stroke={C.chalk} strokeWidth={6} />
      </g>
      <Plate lines={['$725,000 · SOLID = FUNDED · DASHED = ESTIMATE']} y={1250} size={26} p={ease(f, b(15) + 4)} />
      <Plate lines={['ABOUT $7M ESTIMATE · PER ALASKA\'S NEWS SOURCE']} y={520} size={26} p={ease(f, b(17))} tone="ink" />
    </SVG>
  );
};

// ================================================================== S6 the bar topples into step one
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const topple = easeIO(f, 0, 18);
  const crouch = easeIO(f, b(22), 10) * (1 - easeIO(f, b(22) + 30, 16));
  return (
    <SVG>
      <Wall fill={C.terra} />
      <Staircase f={f} x={180} y={1150} x2={900} y2={500} reveal={0.25 + 0.15 * topple} steps={4} color={C.chalk} />
      <Staircase f={f} x={540} y={830} x2={900} y2={500} reveal={topple} steps={2} dashed color={C.chalk} />
      <g transform={`translate(330 1080) rotate(${-90 + 90 * topple})`}>
        <rect x={-100} y={-40} width={200} height={80} fill={C.saffron} stroke={INK} strokeWidth={6} />
      </g>
      <g transform={`translate(360 ${1000 + 30 * crouch})`}>
        <ScalePans x={0} y={0} s={0.35} tilt={-0.1 + 0.2 * crouch} f={f} />
      </g>
      <Plate lines={['PHASE ONE · MOSTLY RESEARCH', 'PER ALASKA\'S NEWS SOURCE']} y={480} size={28} p={ease(f, b(19))} />
    </SVG>
  );
};

// ================================================================== S7 steadied, not level, the hook holds step one
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const end = p.end ?? p.dur;
  const crane = easeIO(f, b(24) - 20, 40);
  const page = ease(f, b(24), 16);
  const ring = f >= b(25) ? Math.exp(-(f - b(25)) / 12) : 0;
  const tilt = -0.08 + 0.04 * Math.sin(f / 20);
  void end;
  return (
    <SVG>
      <Wall fill={C.saffron} floor={C.ochre} floorY={1200} />
      <g transform={`translate(0 ${-700 * crane})`}>
        <ScalePans x={540} y={1180} s={1.2} tilt={tilt} f={f} />
      </g>
      <g transform={`translate(0 ${1100 - 1100 * crane})`}>
        <rect x={120} y={-140} width={840} height={420} rx={10} fill={INK} />
        <BrassPlate x={540} y={40} lines={['AURORA-AI · UAF-LED · IN AUGUST', 'WITH CORDOVA ELECTRIC', '$725,000 PROJECT TOTAL · PER UAF']} w={760} size={30} />
        <g transform={`translate(540 ${300}) scale(${1 + 0.06 * ring})`} opacity={page}>
          <circle cx={0} cy={0} r={12} fill="none" stroke={C.copper} strokeWidth={6} />
        </g>
      </g>
      <Plate lines={['STEP ONE · MOSTLY RESEARCH']} y={1180} size={30} p={page} />
    </SVG>
  );
};

// ================================================================== EPISODE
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

export const ep1229Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1229Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1229: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 7.33, 12.03, 21.43, 25.4, 32.77, 36.47, 44.57].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.saffron}}>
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
              backdropDim={0.42} bloom={false} backdrop={<Sequence from={-last.dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={last.from} dur={last.dur + credits.frames} end={last.dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
void W; void H;
