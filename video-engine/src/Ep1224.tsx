import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {GradeLayer, NightGrade} from './lib/lighting';
import {HeldTravel} from './lib/heldidle';
import {IdleFigure} from './lib/figureidle';
import {VoiceProvider, useVoice} from './lib/voice';
import {cameraKick, kickTransform} from './lib/camera';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {plateSeq} from './lib/plateseq';
import {DialPhone, DP, dialCentre} from './lib/dialphone';
import {Gull} from './lib/fauna';
import {AlaskaOutline, akProject, AK_TOWNS} from './lib/akgeo';
import {Character} from './lib/Character';
import {StatBurst, BoxLabel} from './lib/kit';
import {ClaimChip} from './lib/vision';
import {IDS} from './Ep1224Ids';

// Your Thumb Takes Back The Photo, 2026-12-24. art_direction.json rev 3. Apple named (Not Boring) Camera its 2026 iPhone App
// of the Year (one of 17 App Store Award winners); KYUK reports co-founder Andy Allen grew up in Bethel. Manual mode puts five
// dials under the thumb, the maker's listing promises "No AI or over-processed photos.", Siri can still open it and shoot, and a
// release note says it uses Apple's Basic processing at 2x and 8x for now. DIALPHONE is faceless: software never gets a face.
// Yellow is only the person's choice. Never 'no AI' in our voice, never that the company is in Alaska.
// ROUGH CUT (Phase 5 step 3a): every shot staged at its time, polish comes in passes after roughcut.mp4.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  sweep0: '#232A5C', sweep1: '#3A4A8C', halo: '#4A5AA0', plinth: '#CFC8BC', plinthE: '#A89F92', fleck: '#B8AFA3',
  moss: '#6E7F4E', river: '#C9D3DA', skin: '#E2A67E', skinD: '#B97B57', rust: '#9A4A2C', rustD: '#6B3020', cream: '#EFE6D2',
  night: '#10132B', paper: '#F7F3EA', key: '#FFE2B0', amber: '#F0B36A', cold: '#6F8FD6',
};
const INK = DP.ink;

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

/** THE PLATE: indigo-black at 90 percent, a 1.5 px bone border, bone type, sized to its string by arithmetic. */
const Plate: React.FC<{text?: string; displayLines?: string[]; x?: number; y: number; size?: number; p?: number; maxW?: number}> =
({text, displayLines, x = 540, y, size = 34, p = 1, maxW = 1020}) => {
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
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={C.night} fillOpacity={0.9} stroke={DP.bone} strokeWidth={1.5} />
      {ls.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={DP.bone}>{l}</text>
      ))}
    </g>
  );
};

type Cam = {z: number; fx: number; fy: number};
const Frame: React.FC<{p: SP; cam?: (f: number) => Cam; z0?: number; z1?: number; overlay?: React.ReactNode; bg?: string; night?: {x: number; y: number}; children: React.ReactNode}> =
({p, cam, z0 = 1.0, z1 = 1.05, overlay, bg = C.sweep0, night, children}) => {
  const jl = kickTransform(p.f, cameraKick(p.f, p.from, p.dur, p.kicks));
  const c: Cam = cam ? cam(p.f) : {z: lerp(z0, z1, easeIO(p.f, 0, Math.max(1, p.dur))), fx: 540 + 6 * Math.sin(p.f / 110), fy: 960};
  const zz = Math.max(1, c.z);
  const fx = Math.max(540 / zz, Math.min(1080 - 540 / zz, c.fx)), fy = Math.max(960 / zz, Math.min(1920 - 960 / zz, c.fy));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, background: bg}} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${jl.x + 2 * Math.sin(p.f / 23)}px, ${jl.y + 3 * Math.sin(p.f / 17 + 1)}px) translate(${540 - fx * zz}px, ${960 - fy * zz}px) scale(${zz})`, transformOrigin: '0 0'}}>
        {children}
      </div>
      {night
        ? <NightGrade f={p.f} color={C.sweep0} amount={0.7} floor={0.45} horizon={0.3} sources={[{x: night.x, y: night.y, r: 260, color: '#FFF1C2', intensity: 0.5}]} />
        : <GradeLayer f={p.f} bloom={0.35} vignette={0.5} grain={0.05} warmth={-0.15} />}
      {overlay && <SVG>{overlay}</SVG>}
    </AbsoluteFill>
  );
};

const Cast: React.FC<{f: number; seed: number; children: React.ReactNode}> = ({f, seed, children}) => (
  <HeldTravel f={f} x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3} seed={seed}>{children}</HeldTravel>
);

// ------------------------------------------------------------------ the studio: indigo sweep, softbox halo, concrete plinth
const Studio: React.FC<{f: number; id: string; haloX?: number; haloY?: number; plinthY?: number; plinthW?: number}> = ({f, id, haloX = 540, haloY = 900, plinthY = 1290, plinthW = 860}) => {
  const rnd = (i: number) => { const v = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return v - Math.floor(v); };
  return (
    <g>
      <defs>
        <linearGradient id={`${id}sw`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.sweep0} /><stop offset="0.8" stopColor={C.sweep1} /><stop offset="1" stopColor={C.sweep0} /></linearGradient>
        <radialGradient id={`${id}ha`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={C.halo} /><stop offset="1" stopColor={C.halo} stopOpacity={0} /></radialGradient>
        <linearGradient id={`${id}pl`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.plinth} /><stop offset="1" stopColor={C.plinthE} /></linearGradient>
      </defs>
      <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill={`url(#${id}sw)`} />
      <ellipse cx={haloX} cy={haloY} rx={560 + 10 * Math.sin(f / 40)} ry={600} fill={`url(#${id}ha)`} />
      {/* softbox at top left, the key */}
      <g transform="translate(70 230) rotate(-28)">
        <ellipse cx={0} cy={40} rx={300} ry={220} fill={C.key} opacity={0.12 + 0.02 * Math.sin(f / 13)} />
        <line x1={0} y1={-90} x2={60} y2={-500} stroke="#0C0F26" strokeWidth={10} />
        <polygon points="-170,-90 170,-90 210,110 -210,110" fill="#14183A" stroke={INK} strokeWidth={5} />
        <polygon points="-150,-74 150,-74 186,96 -186,96" fill={C.key} opacity={0.9 + 0.05 * Math.sin(f / 13)} />
        <polygon points="-150,-74 150,-74 160,-30 -160,-30" fill="#FFFFFF" opacity={0.35} />
      </g>
      {/* the plinth: top face, front face, aggregate fleck, contact shade */}
      <g data-band="ok">
        <polygon points={`${540 - plinthW / 2},${plinthY} ${540 + plinthW / 2},${plinthY} ${540 + plinthW / 2 + 40},${plinthY + 60} ${540 - plinthW / 2 - 40},${plinthY + 60}`} fill={C.plinth} stroke={INK} strokeWidth={4} />
        <rect x={540 - plinthW / 2 - 40} y={plinthY + 60} width={plinthW + 80} height={1920 - plinthY} fill={`url(#${id}pl)`} stroke={INK} strokeWidth={4} />
        {Array.from({length: 60}).map((_, i) => (
          <circle key={i} cx={540 - plinthW / 2 - 20 + rnd(i) * (plinthW + 40)} cy={plinthY + 80 + rnd(i + 70) * (1900 - plinthY - 80)} r={2 + rnd(i + 30) * 4} fill={C.fleck} opacity={0.8} />
        ))}
        <rect x={540 - plinthW / 2 - 40} y={plinthY + 60} width={plinthW + 80} height={26} fill={C.night} opacity={0.25} />
        <path d={`M ${540 + plinthW / 2 + 40} ${plinthY + 60} L ${540 + plinthW / 2 + 40} 1920`} stroke={DP.rim} strokeWidth={4} opacity={0.6} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ the riverbank viewfinder (scene-local)
type VF = {exp?: number; dev?: number; freezeAt?: number; grain?: number; wb?: number; focus?: number; zoom?: number; scanX?: number; gull?: boolean};
const Riverbank = (f: number, id: string, o: VF) => (w: number, h: number) => {
  const {exp = 1, dev = 1, freezeAt = -1, grain = 0, wb = 0, focus = 0, zoom = 1, gull = true} = o;
  const frozen = freezeAt >= 0 && f >= freezeAt;
  const ff = frozen ? freezeAt : f;
  const gx = w * 0.16 + ((ff * 3.2) % (w * 0.5));
  const gy = h * 0.3 + 10 * Math.sin(ff / 14);
  const zx = frozen ? gx : w * 0.5, zy = frozen ? gy : h * 0.42;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24326E" /><stop offset="0.6" stopColor={C.cold} /><stop offset="1" stopColor="#B9C6EA" /></linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A3E7A" /><stop offset="0.6" stopColor={C.amber} /><stop offset="1" stopColor="#FFD9A0" /></linearGradient>
        <filter id={`${id}b`}><feGaussianBlur stdDeviation={9 * focus} /></filter>
        <filter id={`${id}n`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(f / 2)} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0" /></filter>
      </defs>
      <g transform={`translate(${zx} ${zy}) scale(${zoom}) translate(${-zx} ${-zy})`}>
        <rect width={w} height={h} fill={`url(#${id}c)`} />
        <rect width={w} height={h} fill={`url(#${id}w)`} opacity={clamp01(wb)} />
        <g filter={focus > 0.02 ? `url(#${id}b)` : undefined}>
          <path d={`M 0 ${h * 0.52} Q ${w * 0.2} ${h * 0.44} ${w * 0.4} ${h * 0.5} T ${w} ${h * 0.47} L ${w} ${h * 0.6} L 0 ${h * 0.6} Z`} fill="#2B2A4A" />
          {Array.from({length: 14}).map((_, i) => {
            const x = 12 + i * (w / 13), hh = 34 + (i * 37) % 30;
            return <polygon key={i} points={`${x},${h * 0.5 - hh} ${x - 13},${h * 0.56} ${x + 13},${h * 0.56}`} fill="#1E1D38" />;
          })}
          <circle cx={w * 0.78} cy={h * 0.38} r={22} fill="#FFE7B8" opacity={0.5 + 0.4 * wb} />
        </g>
        <rect x={0} y={h * 0.58} width={w} height={h * 0.24} fill={C.river} opacity={0.85} />
        {Array.from({length: 6}).map((_, i) => (
          <path key={i} d={`M ${((i * 97 + ff * 1.5) % (w + 80)) - 80} ${h * 0.62 + i * 14} q 20 -6 40 0`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.6} />
        ))}
        <path d={`M 0 ${h * 0.8} Q ${w * 0.3} ${h * 0.76} ${w * 0.6} ${h * 0.82} T ${w} ${h * 0.8} L ${w} ${h} L 0 ${h} Z`} fill={C.moss} />
        <path d={`M 0 ${h * 0.8} Q ${w * 0.3} ${h * 0.76} ${w * 0.6} ${h * 0.82} T ${w} ${h * 0.8}`} stroke={INK} strokeWidth={3} fill="none" />
        {gull && <Gull x={gx} y={gy} scale={1.15} f={ff} mode="fly" flap={1} />}
        {frozen && f - freezeAt < 10 && <circle cx={gx} cy={gy} r={40 + 8 * (f - freezeAt)} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={1 - (f - freezeAt) / 10} />}
      </g>
      <rect width={w} height={h} fill="#000" opacity={0.62 * (1 - clamp01(exp))} />
      <rect width={w} height={h} fill="#6B6F7A" opacity={0.85 * (1 - clamp01(dev))} />
      {grain > 0.01 && <rect width={w} height={h} filter={`url(#${id}n)`} opacity={0.32 * grain} />}
    </g>
  );
};

/** THE THUMB (scene-local per art_direction: no lib grip has a thumb-forward pose). The pad is the work point at (x, y); the
 *  thumb runs back along `ang` (degrees, 0 = toward +x) into the palm's edge and a rust parka cuff with cream trim.
 *  `press` 0..1 digs the pad in and flattens it, `lift` raises it off the dial. */
const Thumb: React.FC<{x: number; y: number; ang?: number; press?: number; lift?: number; s?: number; id: string}> = ({x, y, ang = 35, press = 0, lift = 0, s = 1, id}) => {
  const pr = clamp01(press);
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s}) translate(${-8 * pr + 26 * lift} ${-18 * lift})`}>
      <defs>
        <linearGradient id={`${id}sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3C29C" /><stop offset="0.45" stopColor={C.skin} /><stop offset="1" stopColor={C.skinD} /></linearGradient>
        <linearGradient id={`${id}cf`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B85E3C" /><stop offset="0.5" stopColor={C.rust} /><stop offset="1" stopColor={C.rustD} /></linearGradient>
      </defs>
      <ellipse cx={170} cy={60} rx={230} ry={40} fill={C.night} opacity={0.35} />
      {/* the palm's edge and the curled fingers behind the thumb */}
      <path d="M 150 -50 C 210 -90, 330 -96, 420 -70 L 440 90 C 360 120, 230 120, 170 70 Z" fill={`url(#${id}sk)`} stroke={INK} strokeWidth={5} />
      {[0, 1, 2].map((i) => <path key={i} d={`M ${250 + i * 50} ${-82 + i * 4} q 14 60 -6 120`} stroke={C.skinD} strokeWidth={4} fill="none" opacity={0.7} />)}
      {/* proximal segment */}
      <path d="M 96 -44 C 140 -50, 200 -52, 236 -40 L 236 46 C 200 58, 140 56, 96 44 Z" fill={`url(#${id}sk)`} stroke={INK} strokeWidth={5} />
      <path d="M 108 -30 C 150 -38, 200 -38, 226 -30" stroke="#FFFFFF" strokeWidth={5} fill="none" opacity={0.35} />
      {/* distal segment and the round pad */}
      <path d={`M 0 ${-4 + 4 * pr} C 0 -38, 30 -46, 100 -42 L 104 40 C 30 44, 0 ${34 - 6 * pr}, 0 ${-4 + 4 * pr} Z`} fill={`url(#${id}sk)`} stroke={INK} strokeWidth={5} />
      <path d="M 96 -42 q 10 42 0 82" stroke={C.skinD} strokeWidth={4} fill="none" />
      <ellipse cx={40} cy={-22} rx={34} ry={14} fill="#F6D2C0" stroke={INK} strokeWidth={3} />
      <ellipse cx={30} cy={-27} rx={14} ry={4} fill="#FFFFFF" opacity={0.75} />
      {/* rust parka cuff with cream fleece trim */}
      <path d="M 400 -100 L 470 -112 L 520 120 L 446 132 Z" fill={C.cream} stroke={INK} strokeWidth={5} />
      <path d="M 466 -112 L 760 -150 L 800 150 L 516 120 Z" fill={`url(#${id}cf)`} stroke={INK} strokeWidth={5} />
      {Array.from({length: 6}).map((_, i) => <circle key={i} cx={420 + (i % 2) * 24} cy={-80 + i * 36} r={7} fill="#FFFFFF" opacity={0.5} />)}
      <path d="M 500 -100 L 780 -136" stroke="#D98060" strokeWidth={5} opacity={0.6} />
    </g>
  );
};

/** the yellow click ring: flashes round a point and expands */
const ClickRing: React.FC<{x: number; y: number; f: number; at: number; r?: number; fy?: number}> = ({x, y, f, at, r = 80, fy = 1}) => {
  const k = clamp01((f - at) / 14);
  if (f < at || k >= 1) return null;
  return <ellipse cx={x} cy={y} rx={r + 60 * k} ry={(r + 60 * k) * fy} fill="none" stroke={DP.yellow} strokeWidth={14 * (1 - k) + 3} opacity={1 - k} />;
};

// ------------------------------------------------------------------ S1: thumb on the dial
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const T1 = 52, S1s = 0.95, PX = 540, PY = 960;
  const yc = dialCentre(2, 5, T1, 1);
  const dx = PX + yc.x * S1s, dy = PY + yc.top * S1s;
  const c1 = 0, c2 = b(20);
  const turn = 18 * ease(f, c1, 8) + 18 * ease(f, c2, 8);
  const press = Math.max(1 - Math.abs(f - c1 - 2) / 6, 1 - Math.abs(f - c2 - 2) / 6, 0);
  const badge = ease(f, b(2), 14);
  const dev = easeIO(f, c2, 30);
  const cam = (fr: number): Cam => ({z: lerp(1.12, 1.0, easeIO(fr, 0, 90)), fx: 540, fy: lerp(840, 960, easeIO(fr, 0, 90))});
  const T = [12, b(20)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={36} text="YOUR THUMB TAKES BACK THE PHOTO" p={1} />
      <Plate x={540} y={1100} size={30} text="DUSK · KUSKOKWIM" p={plateSeq(f, T, 1)} />
    </>}>
      <SVG><Cast f={f} seed={1}>
        <Studio f={f} id="st1" haloY={900} />
        <g transform={`translate(0 ${-3 * Math.abs(settle(f, b(2) + 10, 1, 6))})`}>
          <DialPhone id="dp1" cues={[0, b(2), b(20)]} x={PX} y={PY} s={S1s} f={f} tilt={T1} rise={1} turn={[0, 0, turn, 0, 0]} clickAt={[-999, -999, c1 === 0 ? 0 : c1, -999, -999]}
            preview={Riverbank(f, 'rb1', {dev: lerp(0.25, 1, dev), exp: lerp(0.7, 1, ease(f, c1, 10))})} labelFs={30} />
        </g>
        <ClickRing x={dx} y={dy} f={f} at={c1} r={70} fy={0.62} />
        <ClickRing x={dx} y={dy} f={f} at={c2} r={70} fy={0.62} />
        <Thumb id="th1" x={dx + 30 + 70 * (1 - ease(f, 0, 9))} y={dy + 8 + 110 * (1 - ease(f, 0, 9))} ang={52} press={press} lift={0.4 * (1 - press) * (f > 14 && f < c2 - 10 ? 1 : 0)} s={0.9} />
        {badge > 0.01 && (
          <g transform={`translate(960 ${lerp(400, 620, badge) - 18 * Math.abs(settle(f, b(2) + 12, 1, 5))})`} opacity={clamp01(badge * 2)}>
            <StatBurst cx={0} cy={0} scale={0.5} big="1 OF 17" lines={['WINNERS']} fill={DP.bone} big_fs={60} fontBig={MONO} fontSub={MONO} />
          </g>
        )}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S2: raised in Bethel, a night diorama
const MAP = {x: 40, y: 560, w: 1000};
const BETHEL = akProject(AK_TOWNS['Bethel'][0], AK_TOWNS['Bethel'][1], MAP);
const KUSKO: [number, number][] = [[-162.4, 60.0], [-161.76, 60.79], [-160.9, 61.2], [-159.53, 61.58], [-157.2, 61.9], [-155.59, 62.95]].map(([lo, la]) => akProject(lo, la, MAP));
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const land = 10;
  const pinK = easeIO(f, 0, land + 4);
  const cool = clamp01((f - land) / 12);
  const fig = ease(f, b(4), 18);
  const turn = f > b(4) + 22 ? -1 : 1;
  const card = ease(f, b(22), 14);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.7, easeIO(fr, 0, 50)), fx: lerp(540, BETHEL[0] + 60 - 120 * easeIO(fr, 50, p.dur - 50), easeIO(fr, 0, 50)), fy: lerp(900, BETHEL[1] + 40, easeIO(fr, 0, 50))});
  const T = [6, b(4), b(22)];
  const river = 'M ' + KUSKO.map(([x, y]) => `${x} ${y}`).join(' L ');
  const ringR = lerp(140, 24, pinK);
  const rx = lerp(980, BETHEL[0], pinK), ry = lerp(260, BETHEL[1], pinK);
  return (
    <Frame p={p} cam={cam} bg={C.sweep0} night={{x: 540, y: 900}} overlay={<>
      <Plate x={540} y={520} size={36} text="BETHEL · ALASKA" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={520} size={28} text="ANDY ALLEN · CO-FOUNDER · RAISED IN BETHEL" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={520} size={30} text="PER KYUK · ALASKA PUBLIC MEDIA" p={plateSeq(f, T, 2)} />
      <g data-band="ok"><rect x={40} y={436} width={monoW('ILLUSTRATION', 20) + 30} height={38} rx={5} fill={C.night} stroke={DP.bone} strokeWidth={2} opacity={0.9} />
        <text x={55} y={462} fontFamily={MONO} fontWeight={800} fontSize={20} letterSpacing={1.5} fill={DP.bone}>ILLUSTRATION</text></g>
    </>}>
      <SVG><Cast f={f} seed={2}>
        <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill={C.sweep0} />
        {Array.from({length: 50}).map((_, i) => <circle key={i} cx={(i * 211) % 1080} cy={(i * 137) % 520 + 40} r={1.5 + (i % 3)} fill="#FFFFFF" opacity={0.3 + 0.3 * Math.sin(f / 9 + i)} />)}
        <AlaskaOutline x={MAP.x} y={MAP.y} w={MAP.w} fill={C.moss} stroke={INK} strokeWidth={4} shadow={10} shadowColor={C.night} towns={['Bethel']} townR={6} townColor="#FFF1C2" />
        <path d={river} stroke={C.river} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${1400 * ease(f, 4, 40)} 1600`} />
        <path d={river} stroke={INK} strokeWidth={2} fill="none" opacity={0.4} />
        {pinK < 1 && <g opacity={1 - clamp01((f - land) / 8)}><line x1={lerp(980, BETHEL[0], Math.max(0, pinK - 0.35))} y1={lerp(260, BETHEL[1], Math.max(0, pinK - 0.35))} x2={rx} y2={ry} stroke={DP.yellow} strokeWidth={80} strokeLinecap="round" opacity={0.5} /><circle cx={rx} cy={ry} r={280} fill={DP.yellow} opacity={0.3} /><circle cx={rx} cy={ry} r={90} fill="#FFF1C2" opacity={0.35} /></g>}
        <circle cx={rx} cy={ry} r={ringR} fill="none" stroke={cool < 1 ? DP.yellow : '#FFF1C2'} strokeWidth={8} opacity={0.95} />
        <circle cx={rx} cy={ry} r={ringR} fill="none" stroke="#FFF1C2" strokeWidth={8} opacity={cool} />
        {f > land && [0, 1].map((i) => { const k = clamp01((f - land - i * 12) / 18); return k > 0 && k < 1 ? <circle key={i} cx={BETHEL[0]} cy={BETHEL[1]} r={24 + 40 * k} fill="none" stroke="#FFF1C2" strokeWidth={4} opacity={1 - k} /> : null; })}
        <text x={BETHEL[0] - 30} y={BETHEL[1] + 44} textAnchor="end" fontFamily={MONO} fontWeight={800} fontSize={22} fill="#FFF1C2" stroke={C.night} strokeWidth={5} paintOrder="stroke">BETHEL</text>
        {fig > 0.01 && (
          <g opacity={clamp01(fig * 2)} transform={`translate(0 ${(1 - fig) * 40})`}>
            <ellipse cx={BETHEL[0] + 70} cy={BETHEL[1] + 4} rx={30} ry={7} fill={C.night} opacity={0.6} />
            <IdleFigure f={f} x={BETHEL[0] + 70} footY={BETHEL[1]} h={120} seed={3} cues={[b(4), b(22)]}>
              <Character frame={f} pose="stand" emotion="neutral" outfit="parka" headgear="bare" facing={turn as 1 | -1} scale={0.26} x={BETHEL[0] + 70} y={BETHEL[1]} skin="#C99372" />
            </IdleFigure>
            <BoxLabel x={BETHEL[0] + 70} y={BETHEL[1] - 160} text="ANDY ALLEN" w={150} h={34} fs={18} fill={DP.bone} />
          </g>
        )}
        {card > 0.01 && (
          <g transform={`translate(${BETHEL[0] + 120} ${BETHEL[1] + 92 + 4 * settle(f, b(22) + 14, 1, 5)})`} opacity={clamp01(card * 2)}>
            <rect x={-200} y={-22} width={400} height={66} rx={6} fill={DP.bone} stroke={INK} strokeWidth={3} />
            <text x={0} y={2} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>NOT BORING SOFTWARE</text>
            <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill={INK}>BASED IN SEATTLE · PER KYUK</text>
          </g>
        )}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S3: App of the Year, a wall of 17 tiles
const TILES = Array.from({length: 17}).map((_, i) => {
  const row = Math.floor(i / 6), col = i % 6;
  const n = row === 2 ? 5 : 6;
  return {x: 540 + (col - (n - 1) / 2) * 160, y: 720 + row * 210};
});
const LIT = 8;
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lit = ease(f, 4, 12);
  const rise = ease(f, b(23), 20);
  const stamp = ease(f, b(6), 8);
  const hop = settle(f, b(6) + 2, 1, 6);
  const t = TILES[LIT];
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.18, easeIO(fr, 0, p.dur)), fx: lerp(540, t.x, easeIO(fr, 0, p.dur)), fy: lerp(930, t.y + 40, easeIO(fr, 0, p.dur))});
  const T = [6, b(23), b(6)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={36} text="17 WINNERS" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={500} size={34} text="(NOT BORING) CAMERA" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={500} size={32} text="IPHONE APP OF THE YEAR · 2026" p={plateSeq(f, T, 2)} />
    </>}>
      <SVG><Cast f={f} seed={3}>
        <Studio f={f} id="st3" haloX={t.x} haloY={t.y} plinthY={1300} plinthW={1000} />
        {TILES.map((tt, i) => {
          const me = i === LIT;
          const s = me ? 1 + 0.12 * hop + 0.06 * stamp : 1;
          return (
            <g key={i} transform={`translate(${tt.x} ${tt.y}) scale(${s})`}>
              <rect x={-66} y={-86} width={140} height={180} rx={18} fill={C.night} opacity={0.4} />
              <rect x={-70} y={-90} width={140} height={180} rx={18} fill={me ? lerp(0, 1, lit) > 0.5 ? '#2F3A78' : '#262E62' : '#262E62'} stroke={me ? DP.bone : '#4A5590'} strokeWidth={me ? 4 : 2} opacity={me ? 1 : 0.7} />
              {!me && <rect x={-40} y={-56} width={80} height={80} rx={18} fill="#323C74" opacity={0.8} />}
              {me && <rect x={-70} y={-90} width={140} height={180} rx={18} fill={C.halo} opacity={0.5 * lit} />}
            </g>
          );
        })}
        {(() => {
          const fwd = easeIO(f, b(23) - 6, 22);
          const gx = lerp(t.x, 540, fwd), gy = lerp(t.y, 900, fwd), gs = lerp(1, 2.6, fwd) * (1 + 0.1 * hop);
          return (
            <g transform={`translate(${gx} ${gy}) scale(${gs})`}>
              {fwd > 0.01 && <ellipse cx={8} cy={104} rx={80} ry={10} fill={C.night} opacity={0.5 * fwd} />}
              {fwd > 0.01 && <rect x={-70} y={-90} width={140} height={180} rx={18} fill="#2F3A78" stroke={DP.bone} strokeWidth={3} />}
              {fwd > 0.01 && <rect x={-63} y={-83} width={126} height={166} rx={14} fill={C.halo} opacity={0.35} />}
              {rise > 0.01 && <DialPhone id="dp3" cues={[b(23), b(6)]} x={0} y={14 - 20 * rise} s={0.2} f={f} tilt={18} rise={rise} labels={false} showShutter={false} preview={Riverbank(f, 'rb3', {wb: 0.4})} />}
            </g>
          );
        })()}
        {f < 16 && <g opacity={1 - clamp01((f - 10) / 6)}><line x1={lerp(160, t.x, Math.max(0, easeIO(f, 0, 12) - 0.35))} y1={lerp(380, t.y, Math.max(0, easeIO(f, 0, 12) - 0.35))} x2={lerp(160, t.x, easeIO(f, 0, 12))} y2={lerp(380, t.y, easeIO(f, 0, 12))} stroke="#FFF1C2" strokeWidth={46} strokeLinecap="round" opacity={0.45} /><circle cx={lerp(160, t.x, easeIO(f, 0, 12))} cy={lerp(380, t.y, easeIO(f, 0, 12))} r={190} fill="#FFF1C2" opacity={0.25} /></g>}
        {f < 16 && <circle cx={lerp(160, t.x, easeIO(f, 0, 12))} cy={lerp(380, t.y, easeIO(f, 0, 12))} r={lerp(60, 100, f / 16)} fill="none" stroke="#FFF1C2" strokeWidth={8} opacity={1 - clamp01((f - 10) / 6)} />}
        {stamp > 0.01 && (
          <g transform={`translate(${540 + 150} ${900 + 210}) rotate(-10) scale(${lerp(2.2, 1.4, stamp)})`} opacity={clamp01(stamp * 2)}>
            <rect x={-120} y={-34} width={240} height={68} rx={8} fill={DP.bone} stroke={DP.graphite} strokeWidth={4} />
            <rect x={-112} y={-26} width={224} height={52} rx={5} fill="none" stroke={DP.graphite} strokeWidth={2} />
            <text x={0} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={DP.graphite}>APP OF THE YEAR</text>
            <text x={0} y={20} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={DP.graphite}>IPHONE · 2026</text>
          </g>
        )}
        {f > b(6) + 2 && f < b(6) + 22 && Array.from({length: 8}).map((_, i) => { const u = (f - b(6) - 2) / 20; return <circle key={i} cx={540 + Math.cos(i) * (200 + 90 * u)} cy={900 + 240 + Math.sin(i) * 30 * u} r={10 + 10 * u} fill={C.plinth} opacity={0.6 * (1 - u)} />; })}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S4: the dials rise (the signature)
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const TL = 40, S = 1.3, PX = 540, PY = 1160;
  const toggle = easeIO(f, 2, 10);
  const seams = ease(f, 2, 26);
  const rise = easeIO(f, b(24) - 2, 26);
  const kE = b(8), kS = b(9), kI = b(10), kW = b(25), kF = b(26), kU = b(11);
  const turn = [24 * ease(f, kS, 6), 30 * ease(f, kI, 6), 36 * ease(f, kE, 8) + 260 * easeIO(f, kU, 14), 40 * ease(f, kW, 10), 30 * ease(f, kF, 8)];
  const yc = dialCentre(2, 5, TL, 1);
  const dx = PX + yc.x * S, dy = PY + yc.top * S;
  const press = Math.max(...[kE, kU].map((c) => 1 - Math.abs(f - c - 2) / 6), 0);
  const thumbIn = ease(f, kE - 14, 12);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.08, easeIO(fr, 0, p.dur)), fx: 540, fy: lerp(980, 940, easeIO(fr, 0, p.dur))});
  const T = [8, kE, kS, kI, kW, kF, kU];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={38} text="MANUAL" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={500} size={38} text="EXPOSURE" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={500} size={38} text="SHUTTER" p={plateSeq(f, T, 2)} />
      <Plate x={540} y={500} size={38} text="ISO" p={plateSeq(f, T, 3)} />
      <Plate x={540} y={500} size={38} text="WHITE BALANCE" p={plateSeq(f, T, 4)} />
      <Plate x={540} y={500} size={38} text="FOCUS" p={plateSeq(f, T, 5)} />
      <Plate x={540} y={500} size={32} text="EACH ONE UNDER YOUR THUMB" p={plateSeq(f, T, 6)} />
    </>}>
      <SVG><Cast f={f} seed={4}>
        <Studio f={f} id="st4" haloY={820} plinthY={1500} plinthW={1000} />
        <DialPhone id="dp4" cues={[0, b(24), kE, kS, kI, kW, kF, kU]} x={PX} y={PY} s={S} f={f} tilt={TL} rise={rise} seams={seams * (1 - rise)} manualToggle={toggle} turn={turn}
          clickAt={[kS, kI, kE, kW, kF]} shutterFlip={easeIO(f, kU + 4, 14)} labelFs={36}
          preview={Riverbank(f, 'rb4', {exp: lerp(0.35, 1, ease(f, kE, 12)), freezeAt: kS, grain: ease(f, kI, 8) * (1 - 0.6 * ease(f, kI + 20, 20)), wb: ease(f, kW, 16), focus: ease(f, kF, 10), dev: 1})} />
        {f >= 2 && f < 22 && <polygon points={`${lerp(80, 1000, (f - 2) / 20)},880 ${lerp(80, 1000, (f - 2) / 20) + 90},880 ${lerp(80, 1000, (f - 2) / 20) - 30},1300 ${lerp(80, 1000, (f - 2) / 20) - 120},1300`} fill="#FFFFFF" opacity={0.16} />}
        <ClickRing x={dx} y={dy} f={f} at={kU} r={100} fy={0.77} />
        {thumbIn > 0.01 && <Thumb id="th4" x={dx + 34 + (1 - thumbIn) * 260} y={dy + 40 + (1 - thumbIn) * 420} ang={60} press={press} s={1.05} />}
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the maker's line, a full-frame listing page
const QUOTE = '"NO AI OR OVER-PROCESSED PHOTOS."';
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const land = ease(f, 0, 12);
  const curl = settle(f, 8, 1, 6);
  const typed = Math.round(QUOTE.length * clamp01((f - b(27)) / 30));
  const chip = ease(f, b(27) + 34, 10);
  const swing = 6 * settle(f, b(27) + 40, 1, 8);
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.06, easeIO(fr, 0, p.dur)), fx: lerp(560, 520, easeIO(fr, 0, p.dur)), fy: 920});
  return (
    <Frame p={p} cam={cam} bg={C.paper} overlay={<></>}>
      <SVG><Cast f={f} seed={5}>
        <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill={C.sweep0} />
        <g transform={`translate(0 ${(1 - land) * 600})`}>
          <rect data-band="ok" x={30} y={300} width={1020} height={1640} rx={30} fill={C.paper} stroke={INK} strokeWidth={5} />
          <path data-band="ok" d={`M 30 1900 Q 540 ${1900 - 30 * curl} 1050 1900`} stroke={INK} strokeWidth={4} fill="none" />
          <g transform="translate(130 430)">
            <rect x={-70} y={-70} width={140} height={140} rx={32} fill={DP.graphite} stroke={INK} strokeWidth={4} />
            <circle cx={0} cy={0} r={34} fill={DP.yellow} stroke={INK} strokeWidth={4} />
            <line x1={0} y1={0} x2={0} y2={-26} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          </g>
          <text x={230} y={420} fontFamily={MONO} fontWeight={800} fontSize={40} fill={INK}>(NOT BORING) CAMERA</text>
          <text x={230} y={500} fontFamily={MONO} fontWeight={700} fontSize={26} fill="#5A5F6B">APP STORE LISTING</text>
          <line x1={80} x2={1000} y1={560} y2={560} stroke="#D8D2C4" strokeWidth={4} />
          <BoxLabel x={300} y={630} text="SIRI · VOICE CAPTURE" w={400} h={64} fs={28} fill={DP.violet} color={DP.violetInk} />
          <BoxLabel x={760} y={630} text="RAW DNG" w={240} h={64} fs={28} fill="#E6E1D6" />
          <text x={540} y={860} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}>{QUOTE.slice(0, Math.min(typed, 15))}</text>
          <text x={540} y={930} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}>{QUOTE.slice(15, Math.max(15, typed))}</text>
          {typed > 0 && typed < QUOTE.length && f % 16 < 9 && <rect x={540 + monoW(QUOTE.slice(typed < 15 ? 0 : 15, typed), 44) / 2 + 6} y={typed < 15 ? 822 : 892} width={6} height={46} fill={INK} />}
          {chip > 0.01 && (
            <g transform={`translate(800 1050) rotate(${swing})`} opacity={clamp01(chip * 2)}>
              <line x1={-60} y1={-60} x2={-80} y2={-110} stroke={INK} strokeWidth={4} />
              <ClaimChip x={0} y={0} text="THE MAKER'S CLAIM" sub="APP STORE LISTING" w={380} />
            </g>
          )}
          {Array.from({length: 6}).map((_, i) => <rect key={i} x={90} y={1140 + i * 50} width={i % 2 ? 640 : 820} height={18} rx={9} fill="#E4DED2" />)}
        </g>
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S6: Siri shoots, from the person's side on the riverbank
const Mitten: React.FC<{x: number; y: number; rot?: number; clench?: number}> = ({x, y, rot = 0, clench = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${1 - 0.06 * clench} ${1 + 0.04 * clench})`}>
    <path d="M -60 40 C -80 -40, -40 -110, 20 -104 C 80 -98, 90 -20, 70 40 Z" fill={C.rust} stroke={INK} strokeWidth={5} />
    <path d="M -60 -10 C -100 -30, -110 -70, -80 -86 C -60 -96, -44 -70, -40 -40" fill={C.rust} stroke={INK} strokeWidth={5} />
    <path d="M -30 -80 C 0 -96, 40 -90, 56 -60" stroke="#C06A48" strokeWidth={6} fill="none" opacity={0.7} />
    <rect x={-72} y={30} width={150} height={44} rx={14} fill={C.cream} stroke={INK} strokeWidth={4} />
    <path d="M -60 74 L -70 240 L 90 240 L 76 74 Z" fill={C.rustD} stroke={INK} strokeWidth={5} />
  </g>
);
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const lift = easeIO(f, 2, 18);
  const ripple = clamp01((f - 6) / 44);
  const wake = ease(f, b(28), 12);
  const flash = f >= b(14) ? Math.max(0, 1 - (f - b(14)) / 8) : 0;
  const frozen = f >= b(14);
  const nod = settle(f, b(14) + 2, 1, 7);
  const cam = (fr: number): Cam => ({z: lerp(1.04, 1.12, easeIO(fr, 0, p.dur)), fx: lerp(560, 600, easeIO(fr, 0, p.dur)), fy: 960});
  const T = [8, b(28), b(14)];
  const PX = 700, PY = 880;
  return (
    <Frame p={p} cam={cam} bg={C.sweep0} night={{x: PX, y: PY}} overlay={<>
      <Plate x={540} y={500} size={34} text="SIRI · VOICE CAPTURE" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={500} size={34} text="OPENS BY VOICE" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={500} size={34} text="SHOOTS BY VOICE" p={plateSeq(f, T, 2)} />
      {flash > 0.01 && <rect data-band="ok" x={0} y={0} width={1080} height={1920} fill="#FFFFFF" opacity={0.35 * flash} />}
    </>}>
      <SVG><Cast f={f} seed={6}>
        <g data-band="ok">{Riverbank(f, 'rb6s', {wb: 0.55, freezeAt: -1, gull: false})(1080, 1920)}</g>
        {/* the far shore tundra stones under the caption: the floor has a job */}
        {Array.from({length: 18}).map((_, i) => { const x = (i * 157) % 1080, y = 1560 + (i * 71) % 300, r = 22 + (i * 13) % 30; return <g key={i}><ellipse cx={x} cy={y + r * 0.5} rx={r * 1.1} ry={r * 0.3} fill={C.night} opacity={0.4} /><ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill={i % 2 ? '#5D6B44' : '#7A7368'} stroke={INK} strokeWidth={3} /></g>; })}
        {/* the tripod and the phone */}
        <g>
          <ellipse cx={PX} cy={PY + 300} rx={130} ry={18} fill={C.night} opacity={0.5} />
          {[-90, 0, 90].map((dxx) => <line key={dxx} x1={PX} y1={PY + 120} x2={PX + dxx} y2={PY + 300} stroke={INK} strokeWidth={10} strokeLinecap="round" />)}
          <DialPhone id="dp6" cues={[b(13), b(28), b(14)]} x={PX} y={PY} s={0.34} f={f} tilt={8} rise={lerp(0.6, 1, wake)} screenOn={lerp(0.15, 1, wake)} siri={clamp01(ripple * 2) * (1 - 0.5 * wake)} flash={flash} labels={false}
            preview={Riverbank(f, 'rb6', {wb: 0.6, freezeAt: frozen ? b(14) : -1})} showShutter />
          {ripple > 0 && ripple < 1 && wake < 0.5 && <rect x={PX - 112} y={PY - 205} width={224} height={410} rx={30} fill="none" stroke={DP.violet} strokeWidth={6} opacity={0.6 * ripple} />}
        </g>
        {/* the violet voice ripple from the hood to the phone */}
        {[0, 1, 2].map((i) => { const k = clamp01(ripple * 1.4 - i * 0.2); return k > 0 && k < 1 ? <path key={i} d={`M ${300 + 360 * k} ${980 - 120 * k} a ${40 + 30 * k} ${70 + 40 * k} 0 0 1 0 ${140 + 80 * k}`} stroke={DP.violet} strokeWidth={8} fill="none" opacity={0.9 * (1 - k)} /> : null; })}
        {/* the person: a rust parka hood edge and a mittened hand, near, no face */}
        <g transform={`translate(0 ${4 * nod})`}>
          <path d="M -40 1920 L -40 820 C 60 720, 230 700, 330 800 C 380 860, 380 1000, 340 1100 L 300 1920 Z" fill={C.rust} stroke={INK} strokeWidth={6} />
          <path d="M 250 790 C 330 840, 340 1000, 290 1110 C 250 1060, 240 900, 250 790 Z" fill="#2A1810" />
          {[0, 1, 2].map((i) => <path key={i} d={`M ${40 + i * 60} ${900 + i * 40} C ${90 + i * 60} ${1000 + i * 30}, ${80 + i * 60} ${1200 + i * 20}, ${60 + i * 60} 1400`} stroke={C.rustD} strokeWidth={6} fill="none" opacity={0.7} />)}
          <path d="M 300 800 C 360 860, 360 1000, 320 1090" stroke={C.cream} strokeWidth={34} fill="none" strokeLinecap="round" />
          <path d="M 300 800 C 360 860, 360 1000, 320 1090" stroke={INK} strokeWidth={4} fill="none" />
          <path d="M 330 800 C 380 860, 384 1000, 344 1100" stroke="#FFD9A0" strokeWidth={4} fill="none" opacity={0.6 + 0.4 * flash} />
        </g>
        <Mitten x={lerp(520, 420, lift)} y={lerp(1000, 1240, lift)} rot={lerp(-20, 10, lift)} clench={Math.abs(settle(f, b(14) + 6, 1, 5))} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7: Basic at 2x and 8x, the processing layer slides under
const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const TL = 58, S = 1.05, PX = 540, PY = 1020;
  const z2 = ease(f, 4, 10), z8 = ease(f, b(15), 12);
  const zoomLvl = f < b(15) ? '2X' : '8X';
  const zoomV = lerp(1, lerp(1.6, 3.2, z8), z2);
  const layer = easeIO(f, b(29) - 2, 16);
  const tag = ease(f, b(29) + 10, 10);
  const scan = f > b(29) + 16 ? clamp01((f - b(29) - 16) / 40) : -1;
  const brighten = b(29) + 40;
  const yc = dialCentre(2, 5, TL, 1);
  const dx = PX + yc.x * S, dy = PY + yc.top * S;
  const press = Math.max(0, 1 - Math.abs(f - brighten - 2) / 6);
  const cam = (fr: number): Cam => ({z: lerp(1.02, 1.1, easeIO(fr, 0, p.dur)), fx: lerp(600, 520, easeIO(fr, 0, p.dur)), fy: 980});
  const T = [8, b(29)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={36} text="2X · 8X ZOOM" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={520} size={28} text="APPLE PROCESSING · RELEASE NOTE · BASIC AT 2X AND 8X" displayLines={['APPLE PROCESSING · RELEASE NOTE', 'BASIC AT 2X AND 8X']} p={plateSeq(f, T, 1)} />
    </>}>
      <SVG><Cast f={f} seed={7}>
        <Studio f={f} id="st7" haloY={900} plinthY={1340} />
        <DialPhone id="dp7" cues={[b(15), b(29)]} x={PX} y={PY} s={S} f={f} tilt={TL} rise={1} zoom={zoomLvl} zoomP={z2} layer={layer} scan={scan} turn={[24, 30, 36 + 30 * ease(f, brighten, 8), 40, 30]}
          clickAt={[-999, -999, brighten, -999, -999]} labelFs={32} shutterFlip={1}
          preview={Riverbank(f, 'rb7', {wb: 1, focus: 1, freezeAt: 0, zoom: zoomV, exp: lerp(0.8, 1, ease(f, brighten, 10))})} />
        {tag > 0.01 && (
          <g transform={`translate(${PX - 300} ${PY - 40}) rotate(${-8 + 6 * settle(f, b(29) + 18, 1, 6)})`} opacity={clamp01(tag * 2)}>
            <circle cx={-80} cy={0} r={8} fill={DP.dash} stroke={INK} strokeWidth={3} />
            <rect x={-70} y={-30} width={200} height={60} rx={8} fill={DP.bone} stroke={INK} strokeWidth={4} />
            <text x={30} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>RELEASE NOTE</text>
          </g>
        )}
        <Thumb id="th7" x={dx + 30} y={dy + 34} ang={62} press={press} lift={0.4 * (1 - press)} s={0.85} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S8: who decides, the exploded stack and the bookend
const S8: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const inCredits = f >= p.dur;
  const ex = easeIO(f, 0, 18) * (1 - easeIO(f, b(30), 40));
  const ring = ease(f, b(19), 10);
  const fold = easeIO(f, b(30), 40);
  const clickF = b(18);
  const TL = lerp(58, 52, fold);
  const S = lerp(0.92, 0.95, fold);
  const PX = 540, PY = lerp(1010, 960, fold);
  const yc = dialCentre(2, 5, TL, 1);
  const dx = PX + yc.x * S, dy = PY + (yc.top - 160 * ex) * S;
  const press = Math.max(0, 1 - Math.abs(f - clickF - 2) / 6);
  const cam = (fr: number): Cam => ({z: lerp(1.35, 1.0, easeIO(fr, 0, 30)), fx: 540, fy: lerp(1000, 960, easeIO(fr, 0, 30))});
  const T = [6, b(19), b(30), clickF];
  const hide = inCredits ? 0 : 1;
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={32} text="APPLE PROCESSING · SIRI · YOUR DIALS" p={plateSeq(f, T, 0) * hide} />
      <Plate x={540} y={500} size={40} text="WHO DECIDES" p={plateSeq(f, T, 1) * hide} />
      <Plate x={540} y={500} size={38} text="YOUR DIALS" p={plateSeq(f, T, 2) * hide} />
      <Plate x={540} y={500} size={38} text="YOUR THUMB TAKES BACK THE PHOTO" p={plateSeq(f, T, 3) * hide} />
    </>}>
      <SVG><Cast f={f} seed={8}>
        <Studio f={f} id="st8" haloY={900} plinthY={lerp(1330, 1290, fold)} />
        {ring > 0.01 && <ellipse cx={dx} cy={dy} rx={110 + 6 * Math.sin(f / 6)} ry={(110 + 6 * Math.sin(f / 6)) * Math.cos((TL * Math.PI) / 180)} fill="none" stroke={DP.yellow} strokeWidth={10} opacity={ring * (1 - fold)} />}
        <DialPhone id="dp8" cues={[0, b(19), b(30), b(18)]} x={PX} y={PY} s={S} f={f} tilt={TL} rise={1} explode={ex} layer={1 - fold} siri={1 - fold} labelFs={30} shutterFlip={1}
          turn={[24, 30, 36 + 18 * ease(f, clickF, 8), 40, 30]} clickAt={[-999, -999, clickF, -999, -999]} glowDial={[0, 0, ring * (1 - fold * 0.5), 0, 0]}
          preview={Riverbank(f, 'rb8', {wb: 1, focus: 1, freezeAt: 0, grain: 0.2})} />
        <ClickRing x={dx} y={dy} f={f} at={clickF} r={70} fy={0.62} />
        <Thumb id="th8" x={dx + 26} y={dy + 10 - 60 * (1 - ease(f, b(19) + 6, 20)) * (1 - fold)} ang={62} press={press} lift={0.3 * (1 - press)} s={0.85} />
      </Cast></SVG>
    </Frame>
  );
};

const SHOTS: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8};
const SHOT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8];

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

export const ep1224Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1224Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1224: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 5.26, 9.6, 13.56, 22.94, 26.7, 30.45, 36.877, 44.1].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.sweep0}}>
        <FontStyles />
        {slots.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} name={`S${i + 1}`}>
            <Shot n={SHOT_ORDER[i]} from={s.from} dur={s.dur} beats={bs} kicks={kicks} />
          </Sequence>
        ))}
        <Sequence from={0} durationInFrames={end}><CaptionBar cues={cues} bar={C.night} ink={DP.bone} /></Sequence>
        {credits && (
          <Sequence name="CREDITS" from={end} durationInFrames={credits.frames}>
            <EndCredits data={credits} durationInFrames={credits.frames}
              backdropDim={0.42} backdrop={<Sequence from={-slots[slots.length - 1].dur}><Shot n={SHOT_ORDER[slots.length - 1]} from={slots[slots.length - 1].from} dur={slots[slots.length - 1].dur} beats={bs} kicks={kicks} /></Sequence>} />
          </Sequence>
        )}
      </AbsoluteFill>
    </VoiceProvider>
  );
};
