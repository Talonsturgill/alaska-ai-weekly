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
// PANEL r1 (flow consistency + cross-frame): the softbox hangs NEARER the lens than the sweep, so it takes the shot's camera
// (`cam`) with extra parallax and grows on a push; `sb` re-rigs it per shot. The plinth front carries aggregate, a chamfer
// highlight, the softbox's left-to-right falloff and the phone's reflected glow. `dim` (0..1) pulls the set darker and `warm`
// (0..1) turns the key amber, for the S7 to S8 tonal arc. Every new prop defaults to the old picture.
type Rig = {x: number; y: number; rot?: number; s?: number};
const Studio: React.FC<{f: number; id: string; haloX?: number; haloY?: number; plinthY?: number; plinthW?: number; cam?: Cam; sb?: Rig; dim?: number; warm?: number; glowX?: number}> =
({f, id, haloX = 540, haloY = 900, plinthY = 1290, plinthW = 860, cam, sb = {x: 70, y: 230}, dim = 0, warm = 0, glowX}) => {
  const rnd = (i: number) => { const v = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return v - Math.floor(v); };
  const wk = clamp01(warm), dk = clamp01(dim);
  const key = wk > 0 ? `rgb(${Math.round(lerp(255, 255, wk))},${Math.round(lerp(226, 196, wk))},${Math.round(lerp(176, 120, wk))})` : C.key;
  const halo = wk > 0 ? `rgb(${Math.round(lerp(74, 122, wk))},${Math.round(lerp(90, 92, wk))},${Math.round(lerp(160, 128, wk))})` : C.halo;
  const par = 0.45;
  const sx = sb.x - (cam ? (cam.fx - 540) * par : 0), sy = sb.y - (cam ? (cam.fy - 960) * par : 0);
  const ss = (sb.s ?? 1) * (cam ? 1 + (cam.z - 1) * 0.9 : 1);
  const L = 540 - plinthW / 2 - 40, R = 540 + plinthW / 2 + 40, gx = glowX ?? haloX;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}sw`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.sweep0} /><stop offset="0.8" stopColor={C.sweep1} /><stop offset="1" stopColor={C.sweep0} /></linearGradient>
        <radialGradient id={`${id}ha`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={halo} /><stop offset="1" stopColor={halo} stopOpacity={0} /></radialGradient>
        <linearGradient id={`${id}pl`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.plinth} /><stop offset="1" stopColor={C.plinthE} /></linearGradient>
        <linearGradient id={`${id}fo`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={key} stopOpacity={0.22} /><stop offset="0.45" stopColor={key} stopOpacity={0} /><stop offset="0.75" stopColor={C.night} stopOpacity={0.1} /><stop offset="1" stopColor={C.night} stopOpacity={0.34} /></linearGradient>
        <radialGradient id={`${id}gl`} cx="0.5" cy="0" r="0.5"><stop offset="0" stopColor="#FFF1C2" stopOpacity={0.4} /><stop offset="1" stopColor="#FFF1C2" stopOpacity={0} /></radialGradient>
      </defs>
      <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill={`url(#${id}sw)`} />
      <ellipse cx={haloX} cy={haloY} rx={560 + 10 * Math.sin(f / 40)} ry={600} fill={`url(#${id}ha)`} />
      {/* softbox, the key: nearer than the sweep, so it slides and scales with the camera */}
      <g transform={`translate(${sx} ${sy}) rotate(${sb.rot ?? -28}) scale(${ss})`}>
        <ellipse cx={0} cy={40} rx={300} ry={220} fill={key} opacity={0.12 + 0.02 * Math.sin(f / 13) + 0.06 * wk} />
        <line x1={0} y1={-90} x2={60} y2={-500} stroke="#0C0F26" strokeWidth={10} />
        <polygon points="-170,-90 170,-90 210,110 -210,110" fill="#14183A" stroke={INK} strokeWidth={5} />
        <polygon points="-150,-74 150,-74 186,96 -186,96" fill={key} opacity={0.9 + 0.05 * Math.sin(f / 13)} />
        <polygon points="-150,-74 150,-74 160,-30 -160,-30" fill="#FFFFFF" opacity={0.35} />
      </g>
      {/* the plinth: top face, front face, aggregate, chamfer, falloff, reflected glow, contact shade */}
      <g data-band="ok">
        <polygon points={`${540 - plinthW / 2},${plinthY} ${540 + plinthW / 2},${plinthY} ${R},${plinthY + 60} ${L},${plinthY + 60}`} fill={C.plinth} stroke={INK} strokeWidth={4} />
        <ellipse cx={gx} cy={plinthY + 4} rx={plinthW * 0.32} ry={46} fill={`url(#${id}gl)`} />
        <rect x={L} y={plinthY + 60} width={plinthW + 80} height={1920 - plinthY} fill={`url(#${id}pl)`} stroke={INK} strokeWidth={4} />
        {Array.from({length: 150}).map((_, i) => {
          const big = i % 9 === 0;
          return <circle key={i} cx={L + 20 + rnd(i) * (plinthW + 40)} cy={plinthY + 80 + rnd(i + 170) * (1900 - plinthY - 80)} r={big ? 4 + rnd(i + 30) * 4 : 1.2 + rnd(i + 30) * 2.4}
            fill={i % 3 === 0 ? '#8E8577' : i % 3 === 1 ? C.fleck : '#E4DDD0'} opacity={big ? 0.75 : 0.55} />;
        })}
        {Array.from({length: 7}).map((_, i) => (
          <path key={i} d={`M ${L + 40 + rnd(i + 400) * plinthW} ${plinthY + 120 + rnd(i + 410) * 400} q ${30 + rnd(i + 420) * 50} ${10 + rnd(i + 430) * 20} ${70 + rnd(i + 440) * 60} ${-4 + rnd(i + 450) * 16}`}
            stroke="#8E8577" strokeWidth={1.5} fill="none" opacity={0.35} />
        ))}
        <rect x={L} y={plinthY + 60} width={plinthW + 80} height={1920 - plinthY} fill={`url(#${id}fo)`} />
        <ellipse cx={gx} cy={plinthY + 66} rx={plinthW * 0.28} ry={70} fill={`url(#${id}gl)`} />
        <line x1={L + 4} y1={plinthY + 63} x2={R - 4} y2={plinthY + 63} stroke="#FFFFFF" strokeWidth={3} opacity={0.55} />
        <rect x={L} y={plinthY + 66} width={plinthW + 80} height={26} fill={C.night} opacity={0.25} />
        <path d={`M ${R} ${plinthY + 60} L ${R} 1920`} stroke={DP.rim} strokeWidth={4} opacity={0.6} />
      </g>
      {dk > 0 && <rect data-band="ok" x={-200} y={-200} width={1480} height={2320} fill="#05071A" opacity={0.55 * dk} />}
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
        <Studio f={f} id="st1" haloY={900} cam={cam(f)} sb={{x: 90, y: 250, rot: -26}} />
        <g transform={`translate(0 ${-3 * Math.abs(settle(f, b(2) + 10, 1, 6))})`}>
          <DialPhone id="dp1" cues={[0, b(2), b(20)]} x={PX} y={PY} s={S1s} f={f} tilt={T1} rise={1} turn={[0, 0, turn, 0, 0]} clickAt={[-999, -999, c1 === 0 ? 0 : c1, -999, -999]}
            preview={Riverbank(f, 'rb1', {dev: lerp(0.25, 1, dev), exp: lerp(0.7, 1, ease(f, c1, 10))})} labelFs={30} />
        </g>
        <ClickRing x={dx} y={dy} f={f} at={c1} r={70} fy={0.62} />
        <ClickRing x={dx} y={dy} f={f} at={c2} r={70} fy={0.62} />
        <Thumb id="th1" x={dx + 30 + 70 * (1 - ease(f, 0, 9))} y={dy + 8 + 110 * (1 - ease(f, 0, 9))} ang={52} press={press} lift={0.4 * (1 - press) * (f > 14 && f < c2 - 10 ? 1 : 0)} s={0.9} />
        {badge > 0.01 && (
          <g transform={`translate(900 ${lerp(400, 614, badge) - 18 * Math.abs(settle(f, b(2) + 12, 1, 5))})`} opacity={clamp01(badge * 2)}>
            <StatBurst cx={0} cy={0} scale={0.46} big="1 OF 17" lines={[' ']} fill={DP.bone} big_fs={54} fontBig={MONO} fontSub={MONO} />
            {/* PANEL r1 j1: badge inboard (rim x 822..978, was 880..1055) and its type 10 percent smaller inside the rim. Not centre
                x 820: there the burst covers the dial's FOCUS label (label x 729..815, y 647..686; label_footprint). */}
            <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={10.8} fill={INK} letterSpacing={0.5}>WINNERS</text>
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
  const fc = useCurrentFrame(); // the Shot's own clock (== f); the arrival wave plays on it
  const wave = ease(fc, b(4) + 6, 10) * (1 - easeIO(fc, b(4) + 30, 14));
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
      {/* PANEL r1 editor (medium): the KYUK/Seattle card is screen-locked, not pinned to the map, so it never rides under the
          right-hand button rail. Box x 190..770 for the whole beat; the only place c5 and its KYUK credit appear. */}
      {card > 0.01 && (
        <g transform={`translate(480 ${1088 + 4 * settle(f, b(22) + 14, 1, 5)}) scale(${0.9 + 0.1 * card})`} opacity={clamp01(card * 2)}>
          <rect x={-284} y={-40} width={580} height={96} rx={8} fill="#000" opacity={0.3} />
          <rect x={-290} y={-46} width={580} height={96} rx={8} fill={DP.bone} stroke={INK} strokeWidth={4} />
          <text x={0} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={27} fill={INK}>NOT BORING SOFTWARE</text>
          <text x={0} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={23} fill={INK}>BASED IN SEATTLE · PER KYUK</text>
        </g>
      )}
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
            {/* PANEL r1 j1: the stand-in breathes and shifts weight, and lifts a hand as the name box lands */}
            <g transform={`translate(${BETHEL[0] + 70} ${BETHEL[1]}) skewX(${2.2 * Math.sin(f / 21)}) scale(1 ${1 + 0.018 * Math.sin(f / 9)}) translate(${-BETHEL[0] - 70 + 2.5 * Math.sin(f / 21)} ${-BETHEL[1]})`}>
              <IdleFigure f={f} x={BETHEL[0] + 70} footY={BETHEL[1]} h={120} seed={3} gain={2} cues={[b(4), b(22)]}>
                <Character frame={f} pose="raise" gesture={wave} idleGain={2} emotion="neutral" outfit="parka" headgear="bare" facing={turn as 1 | -1} scale={0.26} x={BETHEL[0] + 70} y={BETHEL[1]} skin="#C99372" />
              </IdleFigure>
            </g>
            <BoxLabel x={BETHEL[0] + 70} y={BETHEL[1] - 160} text="ANDY ALLEN" w={150} h={34} fs={18} fill={DP.bone} />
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
  // PANEL r1 flow (S3 sag): framed tighter so the wall fills the frame and the concrete under the caption shrinks; the
  // ring's landing (f 12) fills the tile DIAL YELLOW and blooms onto its neighbours and the plinth face.
  const cam = (fr: number): Cam => ({z: lerp(1.1, 1.22, easeIO(fr, 0, p.dur)), fx: lerp(540, t.x, easeIO(fr, 0, p.dur)), fy: lerp(950, t.y + 40, easeIO(fr, 0, p.dur))});
  const hit = ease(f, 11, 6);
  const flash = f < 11 ? 0 : Math.exp(-(f - 11) / 7);
  const bloom = 0.55 * hit + 0.45 * flash;
  const T = [6, b(23), b(6)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={36} text="17 WINNERS" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={500} size={34} text="(NOT BORING) CAMERA" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={500} size={32} text="IPHONE APP OF THE YEAR · 2026" p={plateSeq(f, T, 2)} />
    </>}>
      <SVG><Cast f={f} seed={3}>
        <Studio f={f} id="st3" haloX={t.x} haloY={t.y} plinthY={1380} plinthW={1000} cam={cam(f)} sb={{x: 40, y: 170, rot: -22, s: 0.9}} glowX={t.x} />
        <defs><radialGradient id="s3bl" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={DP.yellow} stopOpacity={0.75} /><stop offset="0.45" stopColor={DP.yellow} stopOpacity={0.34} /><stop offset="1" stopColor={DP.yellow} stopOpacity={0} /></radialGradient></defs>
        {bloom > 0.01 && <ellipse cx={t.x} cy={t.y} rx={330 + 140 * flash} ry={300 + 120 * flash} fill="url(#s3bl)" opacity={bloom} />}
        {bloom > 0.01 && <ellipse cx={t.x} cy={1384} rx={300 + 80 * flash} ry={60} fill="url(#s3bl)" opacity={0.8 * bloom} />}
        {bloom > 0.01 && <ellipse cx={t.x} cy={1480} rx={360} ry={110} fill="url(#s3bl)" opacity={0.35 * bloom} />}
        {TILES.map((tt, i) => {
          const me = i === LIT;
          const s = me ? 1 + 0.12 * hop + 0.06 * stamp : 1;
          return (
            <g key={i} transform={`translate(${tt.x} ${tt.y}) scale(${s})`}>
              <rect x={-66} y={-86} width={140} height={180} rx={18} fill={C.night} opacity={0.4} />
              <rect x={-70} y={-90} width={140} height={180} rx={18} fill={me ? lerp(0, 1, lit) > 0.5 ? '#2F3A78' : '#262E62' : '#262E62'} stroke={me ? DP.bone : '#4A5590'} strokeWidth={me ? 4 : 2} opacity={me ? 1 : 0.7} />
              {!me && <rect x={-40} y={-56} width={80} height={80} rx={18} fill="#323C74" opacity={0.8} />}
              {me && <rect x={-70} y={-90} width={140} height={180} rx={18} fill={C.halo} opacity={0.5 * lit} />}
              {me && hit > 0.01 && <rect x={-70} y={-90} width={140} height={180} rx={18} fill={DP.yellow} stroke={INK} strokeWidth={4} opacity={hit} />}
              {me && hit > 0.01 && <rect x={-58} y={-80} width={116} height={40} rx={12} fill="#FFFFFF" opacity={0.3 * hit} />}
              {me && flash > 0.02 && <rect x={-70 - 16 * (1 - flash)} y={-90 - 16 * (1 - flash)} width={140 + 32 * (1 - flash)} height={180 + 32 * (1 - flash)} rx={22} fill="none" stroke="#FFF1C2" strokeWidth={6} opacity={flash} />}
            </g>
          );
        })}
        {bloom > 0.01 && <ellipse cx={t.x} cy={t.y} rx={300 + 120 * flash} ry={280 + 100 * flash} fill="url(#s3bl)" opacity={0.4 * bloom} />}
        {(() => {
          const fwd = easeIO(f, b(23) - 6, 22);
          const gx = lerp(t.x, 540, fwd), gy = lerp(t.y, 900, fwd), gs = lerp(1, 2.6, fwd) * (1 + 0.1 * hop);
          return (
            <g transform={`translate(${gx} ${gy}) scale(${gs})`}>
              {fwd > 0.01 && <ellipse cx={8} cy={104} rx={80} ry={10} fill={C.night} opacity={0.5 * fwd} />}
              {fwd > 0.01 && <rect x={-70} y={-90} width={140} height={180} rx={18} fill="#2F3A78" stroke={DP.bone} strokeWidth={3} />}
              {fwd > 0.01 && <rect x={-63} y={-83} width={126} height={166} rx={14} fill={C.halo} opacity={0.35} />}
              {fwd > 0.01 && <rect x={-70} y={-90} width={140} height={180} rx={18} fill={DP.yellow} stroke={DP.bone} strokeWidth={3} opacity={hit * (1 - fwd)} />}
              {rise > 0.01 && <DialPhone id="dp3" cues={[b(23), b(6)]} x={0} y={14 - 20 * rise} s={0.2} f={f} tilt={18} rise={rise} labels={false} showShutter={false} preview={Riverbank(f, 'rb3', {wb: 0.4})} />}
            </g>
          );
        })()}
        {f < 16 && <g opacity={1 - clamp01((f - 10) / 6)}><line x1={lerp(160, t.x, Math.max(0, easeIO(f, 0, 12) - 0.35))} y1={lerp(380, t.y, Math.max(0, easeIO(f, 0, 12) - 0.35))} x2={lerp(160, t.x, easeIO(f, 0, 12))} y2={lerp(380, t.y, easeIO(f, 0, 12))} stroke="#FFF1C2" strokeWidth={46} strokeLinecap="round" opacity={0.45} /><circle cx={lerp(160, t.x, easeIO(f, 0, 12))} cy={lerp(380, t.y, easeIO(f, 0, 12))} r={190} fill="#FFF1C2" opacity={0.25} /></g>}
        {f < 16 && <circle cx={lerp(160, t.x, easeIO(f, 0, 12))} cy={lerp(380, t.y, easeIO(f, 0, 12))} r={lerp(60, 100, f / 16)} fill="none" stroke="#FFF1C2" strokeWidth={8} opacity={1 - clamp01((f - 10) / 6)} />}
        {stamp > 0.01 && (
          <g transform={`translate(${540 + 150} ${900 + 210}) rotate(-10) scale(${lerp(2.2, 1.4, stamp)})`} opacity={clamp01(stamp * 2)}>
            <rect x={-132} y={-34} width={264} height={68} rx={8} fill={DP.bone} stroke={DP.graphite} strokeWidth={4} />
            <rect x={-124} y={-26} width={248} height={52} rx={5} fill="none" stroke={DP.graphite} strokeWidth={2} />
            <text x={0} y={-4} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={DP.graphite}>IPHONE APP</text>
            <text x={0} y={20} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={DP.graphite}>OF THE YEAR · 2026</text>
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
  const TL = 40, S = 1.5, PX = 540, PY = 1045;
  // the MANUAL clunk: the shutter button itself turns over AUTO -> MANUAL (the one mode state on screen; no separate toggle),
  // the recessed wells open in the glass, and the dials rise off the clunk, yellow EXP first, all five settled by about 15.3 s
  const clunk = 8;
  const flip = easeIO(f, 2, 12);
  const seams = ease(f, 2, 10);
  const rise = interpolate(f, [clunk, clunk + 44], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const kE = b(8), kS = b(9), kI = b(10), kW = b(25), kF = b(26), kU = b(11);
  const turn = [24 * ease(f, kS, 6), 30 * ease(f, kI, 6), 36 * ease(f, kE, 8) + 260 * easeIO(f, kU, 14), 40 * ease(f, kW, 10), 30 * ease(f, kF, 8)];
  const at = (i: number) => { const c = dialCentre(i, 5, TL, 1); return {x: PX + c.x * S, y: PY + c.top * S}; };
  const yc = at(2);
  const dx = yc.x, dy = yc.y;
  // the thumb travels to the dial the VO names, lifting off between dials, and clicks it on its word
  const stops: [number, number][] = [[kE, 2], [kS, 0], [kI, 1], [kW, 3], [kF, 4], [kU, 2]];
  let tp = at(2), lift = 0;
  for (let j = 1; j < stops.length; j++) {
    const [t1, i1] = stops[j];
    const t0 = Math.max(stops[j - 1][0] + 4, t1 - 10);
    if (f < t0) break;
    const u = easeIO(f, t0, Math.max(1, t1 - 1 - t0));
    const a0 = at(stops[j - 1][1]), a1 = at(i1);
    tp = {x: lerp(a0.x, a1.x, u), y: lerp(a0.y, a1.y, u)};
    lift = Math.sin(Math.PI * clamp01(u)) * 0.9;
  }
  const press = Math.max(...stops.map(([c]) => 1 - Math.abs(f - c - 2) / 6), 0);
  const thumbIn = ease(f, kE - 14, 12);
  // ISO: coarse grain blooms in the viewfinder on the click and holds 0.73 s before it eases off
  const grain = ease(f, kI, 4) * (1 - easeIO(f, kI + 22, 12));
  const btnY = PY + 440 /* DP_FACE.shutterY */ * Math.cos((TL * Math.PI) / 180) * S;
  // a slow push from 1.04 to 1.10 about the phone centre: the dial row rides up into the square crop's top band while the MANUAL button stays below the caption band
  const cam = (fr: number): Cam => ({z: lerp(1.04, 1.1, easeIO(fr, 0, p.dur)), fx: 540, fy: 960});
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
        <Studio f={f} id="st4" haloY={820} plinthY={1500} plinthW={1000} cam={cam(f)} sb={{x: 110, y: 330, rot: -32, s: 1.05}} />
      </Cast></SVG>
      {/* HIGH THREE-QUARTER (storyboard: about 40 degrees off vertical). The dials are drawn as cylinders at tilt 40, and the
          whole phone plane is laid back in real perspective so the glass's top edge recedes (keystone) instead of the
          front-on slab S1 and S8 use. Pivot at the phone's foot, so it stays planted on the plinth. */}
      <div style={{position: 'absolute', inset: 0, transform: 'perspective(1800px) rotateX(15deg)', transformOrigin: `540px ${PY + 452 * S}px`}}>
        <SVG>
          <DialPhone id="dp4" cues={[0, clunk, b(24), kE, kS, kI, kW, kF, kU]} x={PX} y={PY} s={S} f={f} tilt={TL} rise={rise} seams={seams} turn={turn}
            clickAt={[kS, kI, kE, kW, kF]} shutterFlip={flip + 2 * easeIO(f, kU + 4, 18)} labelFs={36} grain={grain}
            preview={Riverbank(f, 'rb4', {exp: lerp(0.35, 1, ease(f, kE, 12)), freezeAt: kS, grain: 0, wb: ease(f, kW, 16), focus: ease(f, kF, 10), dev: 1})} />
          {f >= 2 && f < 22 && <polygon points={`${lerp(80, 1000, (f - 2) / 20)},880 ${lerp(80, 1000, (f - 2) / 20) + 90},880 ${lerp(80, 1000, (f - 2) / 20) - 30},1300 ${lerp(80, 1000, (f - 2) / 20) - 120},1300`} fill="#FFFFFF" opacity={0.16} />}
          <ClickRing x={PX} y={btnY} f={f} at={clunk} r={96} fy={0.77} />
          <ClickRing x={dx} y={dy} f={f} at={kU} r={100} fy={0.77} />
          {thumbIn > 0.01 && <Thumb id="th4" x={tp.x + 38 + (1 - thumbIn) * 260} y={tp.y + 46 + (1 - thumbIn) * 420} ang={60} press={press} lift={lift} s={1.15} />}
        </SVG>
      </div>
    </Frame>
  );
};

// ------------------------------------------------------------------ S5: the maker's line, a full-frame listing page
const QUOTE = '"NO AI OR OVER-PROCESSED PHOTOS."';
/** a listing feature chip, in the film's mono (scene-local: kit BoxLabel is the grotesque) */
const ListingChip: React.FC<{x: number; y: number; text: string; w: number; fill: string; color: string}> = ({x, y, text, w, fill, color}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={36} rx={w * 0.45} ry={8} fill={INK} opacity={0.2} />
    <rect x={-w / 2} y={-32} width={w} height={64} rx={11} fill={fill} stroke={INK} strokeWidth={6} />
    <rect x={-w / 2 + 4} y={-28} width={w - 8} height={20} rx={8} fill="#FFFFFF" opacity={0.25} />
    <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={color} letterSpacing={1}>{text}</text>
  </g>
);
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const land = ease(f, 0, 12);
  const curl = settle(f, 8, 1, 6);
  const typed = Math.round(QUOTE.length * clamp01((f - b(27)) / 30));
  const chip = ease(f, b(27) + 34, 10);
  // PANEL r1: a slow push onto the quote and a small live swing on the claim chip (flow rhythm, S5 breather)
  const swing = 6 * settle(f, b(27) + 40, 1, 8) + 2.2 * Math.sin((f - b(27)) / 13) * chip;
  const cam = (fr: number): Cam => ({z: lerp(1.0, 1.1, easeIO(fr, 0, p.dur)), fx: lerp(560, 520, easeIO(fr, 0, p.dur)), fy: lerp(920, 890, easeIO(fr, 0, p.dur))});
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
          {/* PANEL r1 editor (medium): RAW DNG (c13) is sourced to notbor.ing, not this listing, so the second chip is the
              listing's own privacy line (s4, story_fuel_verified). j1: listing plates in JetBrains Mono, not the grotesque. */}
          <ListingChip x={300} y={630} text="SIRI · VOICE CAPTURE" w={400} fill={DP.violet} color={DP.violetInk} />
          <ListingChip x={760} y={630} text="100% PRIVATE" w={260} fill="#E6E1D6" color={INK} />
          <text x={540} y={860} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}>{QUOTE.slice(0, Math.min(typed, 15))}</text>
          <text x={540} y={930} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}>{QUOTE.slice(15, Math.max(15, typed))}</text>
          {typed > 0 && typed < QUOTE.length && f % 16 < 9 && <rect x={540 + monoW(QUOTE.slice(typed < 15 ? 0 : 15, typed), 44) / 2 + 6} y={typed < 15 ? 822 : 892} width={6} height={46} fill={INK} />}
          {chip > 0.01 && (
            <g transform={`translate(800 1050) rotate(${swing})`} opacity={clamp01(chip * 2)}>
              <line x1={-60} y1={-60} x2={-80} y2={-110} stroke={INK} strokeWidth={4} />
              <rect x={-184} y={-23} width={380} height={92} fill={INK} opacity={0.28} />
              <rect x={-190} y={-30} width={380} height={92} fill="#f2ece0" stroke={INK} strokeWidth={4} />
              <rect x={-190} y={-30} width={380} height={12} fill="#a9793c" />
              <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={27} fill={INK} letterSpacing={0.5}>THE MAKER'S CLAIM</text>
              <text x={0} y={50} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={INK} opacity={0.72} letterSpacing={2}>APP STORE LISTING</text>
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
  const rnd = (i: number) => { const v = Math.sin(i * 78.233 + 3.7) * 43758.5453; return v - Math.floor(v); };
  // the spoken words, on their VO anchors: 'Siri' (words.json 27.44 s = f22), 'open it' on b(28), 'shoot' on b(14)
  const SIRI = 22;
  const speak = easeIO(f, SIRI - 6, 8) * (1 - easeIO(f, SIRI + 14, 14));
  const rp = (f - SIRI + 2) / 26; // the ripple leaves the hood on 'Siri' and reaches the phone just before 'open it'
  const hit = clamp01((f - 40) / 6);
  const wake = ease(f, b(28), 12);
  const pf = f - b(14);
  const pop = pf === 0 ? 1 : pf === 1 ? 0.8 : pf === 2 ? 0.35 : 0; // a three-frame shutter pop, local to the phone
  const frozen = f >= b(14);
  const nod = pf >= 0 && pf < 18 ? Math.sin(Math.PI * pf / 18) : 0;
  const cam = (fr: number): Cam => ({z: lerp(1.04, 1.12, easeIO(fr, 0, p.dur)), fx: lerp(560, 600, easeIO(fr, 0, p.dur)), fy: 960});
  const T = [8, b(28), b(14)];
  const PX = 700, PY = 800; // phone top inside the square's top band (master y 420..690); legs stay planted on the bank
  // the hood's fleece rim: a cubic centreline, sampled with outward (sky-side) normals
  const bz = (t: number) => {
    const P = [[300, 800], [360, 860], [360, 1000], [320, 1090]];
    const u = 1 - t;
    const x = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
    const y = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
    const dx = 3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]);
    const dy = 3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1]);
    const l = Math.hypot(dx, dy) || 1;
    return {x, y, nx: dy / l, ny: -dx / l, tx: dx / l, ty: dy / l};
  };
  const off = (d: number, n = 24) => Array.from({length: n + 1}, (_, i) => { const q = bz(i / n); return `${i ? 'L' : 'M'} ${(q.x + q.nx * d).toFixed(1)} ${(q.y + q.ny * d).toFixed(1)}`; }).join(' ');
  const FUR = ['#EFE6D2', '#FFF6E4', '#D9CCB0', '#E8DCC2'];
  const puff = (at: number, amp: number) => [0, 1, 2].map((k) => {
    const t = clamp01((f - at - k * 3) / 26);
    if (t <= 0 || t >= 1) return null;
    return <ellipse key={`${at}-${k}`} cx={372 + 110 * t + k * 16} cy={992 - 46 * t - k * 8} rx={(14 + 46 * t) * amp} ry={(10 + 28 * t) * amp}
      fill="#EEF0FA" opacity={0.6 * amp * (1 - t) * Math.min(1, t / 0.12)} filter="url(#rb6pf)" />;
  });
  // concentric voice arcs centred on the hood's opening, opening toward the phone
  const O = {x: 352, y: 965}, A = Math.atan2(PY - O.y, PX - O.x);
  return (
    <Frame p={p} cam={cam} bg={C.sweep0} night={{x: PX, y: PY}} overlay={<>
      <Plate x={540} y={500} size={34} text="SIRI · VOICE CAPTURE" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={500} size={34} text="OPENS BY VOICE" p={plateSeq(f, T, 1)} />
      <Plate x={540} y={500} size={34} text="SHOOTS BY VOICE" p={plateSeq(f, T, 2)} />
    </>}>
      <SVG><Cast f={f} seed={6}>
        <defs>
          <filter id="rb6pf" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={5} /></filter>
          <radialGradient id="rb6pop" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.75} /><stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></radialGradient>
          <linearGradient id="rb6hd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5A2616" /><stop offset="0.55" stopColor={C.rust} /><stop offset="1" stopColor="#B25A38" /></linearGradient>
          <linearGradient id="rb6ck" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8E5A3E" /><stop offset="1" stopColor="#D79A72" /></linearGradient>
        </defs>
        <g data-band="ok">{Riverbank(f, 'rb6s', {wb: 0.55, freezeAt: -1, gull: false})(1080, 1920)}</g>
        {/* the far shore tundra stones under the caption: the floor has a job */}
        {Array.from({length: 18}).map((_, i) => { const x = (i * 157) % 1080, y = 1560 + (i * 71) % 300, r = 22 + (i * 13) % 30; return <g key={i}><ellipse cx={x} cy={y + r * 0.5} rx={r * 1.1} ry={r * 0.3} fill={C.night} opacity={0.4} /><ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill={i % 2 ? '#5D6B44' : '#7A7368'} stroke={INK} strokeWidth={3} /></g>; })}
        {/* the tripod and the phone: dark glass until 'open it', the button stays MANUAL (it flipped in S4) */}
        <g>
          <ellipse cx={PX} cy={PY + 380} rx={130} ry={18} fill={C.night} opacity={0.5} />
          {[-90, 0, 90].map((dxx) => <line key={dxx} x1={PX} y1={PY + 120} x2={PX + dxx} y2={PY + 380} stroke={INK} strokeWidth={10} strokeLinecap="round" />)}
          <DialPhone id="dp6" cues={[b(13), b(28), b(14)]} x={PX} y={PY} s={0.34} f={f} tilt={8} rise={wake} screenOn={wake} siri={hit * (1 - 0.5 * wake)} flash={pop} labels={false}
            preview={Riverbank(f, 'rb6', {wb: 0.6, freezeAt: frozen ? b(14) : -1})} showShutter shutterFlip={1} />
          {f >= 40 && f < 56 && <rect x={PX - 112} y={PY - 205} width={224} height={410} rx={30} fill="none" stroke={DP.violet} strokeWidth={7} opacity={0.85 * (1 - (f - 40) / 16)} />}
          {pop > 0 && <g>
            <circle cx={PX} cy={PY - 20} r={250} fill="url(#rb6pop)" opacity={pop} />
            <rect x={PX - 116} y={PY - 209} width={232} height={418} rx={32} fill="none" stroke="#FFFFFF" strokeWidth={12} opacity={pop} />
          </g>}
        </g>
        {/* the lavender voice ripple: four concentric arcs from the hood to the phone on 'Siri' */}
        {[0, 1, 2, 3].map((i) => {
          const k = clamp01(rp * 1.3 - i * 0.1);
          if (k <= 0 || k >= 1) return null;
          const r = 50 + 330 * k, sp = ((30 - 10 * k) * Math.PI) / 180;
          const x0 = O.x + r * Math.cos(A - sp), y0 = O.y + r * Math.sin(A - sp), x1 = O.x + r * Math.cos(A + sp), y1 = O.y + r * Math.sin(A + sp);
          const d = `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
          const op = Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.25);
          return <g key={i} opacity={op}>
            <path d={d} stroke={DP.violet} strokeWidth={24} fill="none" opacity={0.25} strokeLinecap="round" />
            <path d={d} stroke={DP.violet} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d={d} stroke="#ECE6FF" strokeWidth={3} fill="none" strokeLinecap="round" />
          </g>;
        })}
        {/* breath in the cold air on each spoken command */}
        {puff(SIRI, 1)}{puff(b(28), 0.55)}{puff(b(14), 0.7)}
        {/* the person: a rust parka hood with a fleece rim, a cheek in the opening, a mittened hand, near */}
        <g transform={`rotate(${3.2 * nod} 200 1500) translate(${5 * nod} ${10 * nod})`}>
          <path d="M -40 1920 L -40 820 C 60 720, 230 700, 330 800 C 380 860, 380 1000, 340 1100 L 300 1920 Z" fill="url(#rb6hd)" stroke={INK} strokeWidth={6} />
          {/* fold shadows: long soft drapes, and the gathers pulled back from the rim */}
          {[0, 1, 2, 3].map((i) => <g key={i}>
            <path d={`M ${30 + i * 62} ${880 + i * 34} C ${84 + i * 60} ${1000 + i * 30}, ${76 + i * 60} ${1200 + i * 20}, ${56 + i * 60} 1420`} stroke="#4A1E10" strokeWidth={20} fill="none" opacity={0.32} strokeLinecap="round" />
            <path d={`M ${42 + i * 62} ${884 + i * 34} C ${96 + i * 60} ${1004 + i * 30}, ${88 + i * 60} ${1204 + i * 20}, ${68 + i * 60} 1424`} stroke="#C0683F" strokeWidth={4} fill="none" opacity={0.5} />
          </g>)}
          {[0.12, 0.32, 0.52, 0.72, 0.9].map((t, i) => { const q = bz(t); return <path key={i} d={`M ${q.x - q.nx * 30} ${q.y - q.ny * 30} q ${-40} ${10 + i * 4} ${-78 - i * 6} ${30 + i * 6}`} stroke="#4A1E10" strokeWidth={6} fill="none" opacity={0.55} strokeLinecap="round" />; })}
          {/* dusk rim light along the hood's crown */}
          <path d="M 10 776 C 96 720, 226 708, 316 788" stroke="#FFD9A0" strokeWidth={5} fill="none" opacity={0.55} strokeLinecap="round" />
          <path d="M 20 790 C 100 738, 220 728, 304 800" stroke={DP.violet} strokeWidth={3} fill="none" opacity={0.35} strokeLinecap="round" />
          {/* the opening, and a cheek sliver in it */}
          <path d="M 250 790 C 330 840, 340 1000, 290 1110 C 250 1060, 240 900, 250 790 Z" fill="#1E110B" />
          <path d="M 266 858 C 300 880, 320 962, 306 1052 C 284 1012, 264 930, 266 858 Z" fill="url(#rb6ck)" />
          <path d="M 284 872 C 306 902, 314 976, 304 1040" stroke="#FFE2C4" strokeWidth={3} fill="none" opacity={0.2 + 0.4 * wake + 0.4 * pop} />
          <path d={off(-22)} stroke="#120905" strokeWidth={12} fill="none" opacity={0.5} />
          {/* the fleece rim: base band, inner shade, outer light, then fibre tufts both sides */}
          <path d={off(0)} stroke={C.cream} strokeWidth={40} fill="none" strokeLinecap="round" />
          <path d={off(-12)} stroke="#B9A888" strokeWidth={10} fill="none" opacity={0.65} strokeLinecap="round" />
          <path d={off(11)} stroke="#FFF7E6" strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" />
          {/* fleece scallops: fluffy clumps on both edges, not a comb of ticks */}
          {Array.from({length: 30}).map((_, i) => {
            const q = bz(clamp01((i + 0.5 * rnd(i)) / 29)), r = 9 + 5 * rnd(i + 40), o = 15 + 3 * rnd(i + 60);
            return <circle key={`o${i}`} cx={q.x + q.nx * o} cy={q.y + q.ny * o} r={r} fill={FUR[i % 4]} />;
          })}
          {Array.from({length: 26}).map((_, i) => {
            const q = bz(clamp01((i + 0.5 * rnd(i + 9)) / 25)), r = 7 + 4 * rnd(i + 90), o = 15 + 3 * rnd(i + 70);
            return <circle key={`i${i}`} cx={q.x - q.nx * o} cy={q.y - q.ny * o} r={r} fill={i % 2 ? '#CDBFA2' : '#BBAA8A'} />;
          })}
          <path d={off(-4)} stroke="#D6C8AA" strokeWidth={8} fill="none" opacity={0.5} strokeLinecap="round" />
          {Array.from({length: 34}).map((_, i) => {
            const q = bz(rnd(i + 120)), o = (rnd(i + 160) - 0.5) * 36, a = (rnd(i + 200) - 0.5) * 2.4, l = 7 + 6 * rnd(i + 240);
            const x0 = q.x + q.nx * o, y0 = q.y + q.ny * o;
            const ex = x0 + l * (Math.cos(a) * q.tx - Math.sin(a) * q.nx), ey = y0 + l * (Math.cos(a) * q.ty - Math.sin(a) * q.ny);
            return <path key={`w${i}`} d={`M ${x0} ${y0} Q ${(x0 + ex) / 2 + 3 * q.nx} ${(y0 + ey) / 2 + 3 * q.ny} ${ex} ${ey}`}
              stroke={i % 3 ? '#B7A788' : '#FFFFFF'} strokeWidth={2} fill="none" opacity={0.75} strokeLinecap="round" />;
          })}
          <path d={off(22)} stroke="#FFD9A0" strokeWidth={4} fill="none" opacity={0.55 + 0.45 * pop} strokeLinecap="round" />
        </g>
        <Mitten x={420 + 30 * speak} y={1240 - 90 * speak + 3 * Math.sin(f / 13)} rot={10 - 16 * speak} clench={Math.abs(settle(f, b(14) + 2, 1, 5))} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S7: Basic at 2x and 8x, the processing layer slides under
// PANEL r1 (j1 30.2-37.5 s, flow major "S7 is not a cutaway", j1/editor 36.4-39.9 s labels). S7 is a true profile now: the
// phone edge-on, chassis, slot, glass and five dials stacked, the viewfinder lifted off the glass as a callout so the zoom
// stays readable, and the silver APPLE PROCESSING layer sliding into the slot UNDER the glass while the thumb keeps working
// the yellow dial ON TOP of it (T3). The 8x gull is a dedicated drawing, not the 1x sprite blown up.

/** A herring gull in a glide, built to be looked at large (2x to 8x): one outline for body and head, a pale-iris eye, a hooked
 *  yellow bill with the red gonys spot, grey wings with black separated primaries and white mirrors. `span` = wingspan px. */
const ZoomGull: React.FC<{x: number; y: number; span: number; f: number; id: string}> = ({x, y, span, f, id}) => {
  const k = span / 420, sw = 3 / k, flex = 3.5 * Math.sin(f / 10);
  const wing = (side: 1 | -1) => (
    <g transform={`scale(${side === 1 ? 1 : -0.94} 1) rotate(${flex} -20 -8)`}>
      <path d="M -22 -12 C -55 -40 -88 -58 -114 -54 C -142 -50 -172 -42 -204 -33 L -196 -20 C -160 -12 -120 -2 -80 6 C -55 12 -35 14 -22 10 Z" fill={`url(#${id}wg)`} />
      <path d="M -30 -2 C -60 -14 -95 -24 -142 -22" stroke="#8790A3" strokeWidth={3} fill="none" opacity={0.7} />
      {Array.from({length: 6}).map((_, i) => <line key={i} x1={-40 - i * 18} y1={9 - i * 2.8} x2={-32 - i * 18} y2={-5 - i * 3} stroke="#7D859A" strokeWidth={2} opacity={0.7} />)}
      <path d="M -150 -46 C -170 -42 -186 -38 -204 -33 L -196 -20 C -180 -17 -165 -14 -150 -11 C -146 -22 -146 -36 -150 -46 Z" fill="#1E1F26" />
      {Array.from({length: 4}).map((_, j) => <line key={j} x1={-160} y1={-38 + j * 7} x2={-214 + j * 7} y2={-35 + j * 7.5} stroke="#1E1F26" strokeWidth={7} strokeLinecap="round" />)}
      <circle cx={-200} cy={-34} r={3.5} fill="#FFFFFF" />
      <circle cx={-195} cy={-26} r={3} fill="#FFFFFF" />
      <path d="M -150 -11 C -120 -2 -80 6 -80 6 C -55 12 -35 14 -22 10" stroke="#FFFFFF" strokeWidth={4} fill="none" />
      <path d="M -26 -13 C -58 -41 -88 -57 -114 -53 C -132 -50 -146 -47 -150 -46" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.75} />
      <path d="M -22 -12 C -55 -40 -88 -58 -114 -54 C -142 -50 -172 -42 -204 -33 L -196 -20 C -160 -12 -120 -2 -80 6 C -55 12 -35 14 -22 10 Z" fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y + 4 * Math.sin(f / 13)}) scale(${k}) rotate(${-3 + 2 * Math.sin(f / 17)})`}>
      <defs>
        <linearGradient id={`${id}wg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3E6EE" /><stop offset="1" stopColor="#9AA2B4" /></linearGradient>
        <radialGradient id={`${id}bd`} cx="0.6" cy="0.3" r="0.8"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#CDD2DD" /></radialGradient>
      </defs>
      {wing(1)}
      {wing(-1)}
      <path d="M -56 -6 L -98 -12 L -104 4 L -98 18 L -54 14 Z" fill="#F4F5F8" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M -70 -3 L -96 -6 M -70 9 L -97 12" stroke="#B9BFCC" strokeWidth={2} />
      <ellipse cx={-30} cy={24} rx={9} ry={4} fill="#E9A39C" stroke={INK} strokeWidth={sw * 0.7} />
      <ellipse cx={-18} cy={26} rx={9} ry={4} fill="#E9A39C" stroke={INK} strokeWidth={sw * 0.7} />
      <path d="M -60 -4 C -40 -20 0 -22 40 -18 C 50 -32 76 -36 88 -22 C 94 -14 92 -4 84 2 C 64 16 24 26 -16 26 C -40 26 -60 14 -60 -4 Z" fill={`url(#${id}bd)`} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M -48 14 C -20 24 30 22 66 8" stroke="#C3C9D5" strokeWidth={7} fill="none" opacity={0.7} />
      <path d="M 54 -28 C 64 -34 78 -34 86 -24" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.9} />
      <path d="M 86 -18 L 110 -14 C 116 -13 117 -8 112 -5 L 108 -7 L 104 -6 L 86 -8 Z" fill="#F2C230" stroke={INK} strokeWidth={sw * 0.8} strokeLinejoin="round" />
      <circle cx={103} cy={-7} r={2.6} fill="#D8432E" />
      <line x1={88} y1={-12} x2={108} y2={-11} stroke="#9A7414" strokeWidth={1.5} />
      <circle cx={74} cy={-21} r={5.2} fill="#F2E6A0" stroke={INK} strokeWidth={1.2} />
      <circle cx={74.5} cy={-21} r={3.2} fill={INK} />
      <circle cx={75.6} cy={-22.2} r={1.2} fill="#FFFFFF" />
    </g>
  );
};

/** a dial seen edge-on: a knurled cylinder in profile; the knurl scrolls with `turn` so a turn reads from the side */
const ProfileDial: React.FC<{x: number; top: number; w: number; h: number; turn: number; yellow?: boolean; id: string}> = ({x, top, w, h, turn, yellow, id}) => {
  const col = yellow ? DP.yellow : DP.bone, side = yellow ? DP.yellowD : DP.boneD;
  const off = (((turn * 0.5) % 9) + 9) % 9;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={side} /><stop offset="0.35" stopColor={col} /><stop offset="1" stopColor={DP.shadow} stopOpacity={0.9} /></linearGradient>
      </defs>
      <rect x={x - w / 2 + 8} y={top + h} width={w - 16} height={6} fill={DP.graphite} stroke={INK} strokeWidth={2} />
      <rect x={x - w / 2} y={top + 6} width={w} height={h - 6} rx={5} fill={`url(#${id}s)`} stroke={INK} strokeWidth={4} />
      {Array.from({length: Math.ceil(w / 9) + 2}).map((_, i) => {
        const lx = x - w / 2 + off + (i - 1) * 9;
        if (lx < x - w / 2 + 4 || lx > x + w / 2 - 4) return null;
        const c = 1 - Math.abs(lx - x) / (w / 2);
        return <line key={i} x1={lx} y1={top + 14} x2={lx} y2={top + h - 4} stroke={INK} strokeWidth={2.2} opacity={0.15 + 0.4 * c} />;
      })}
      <rect x={x - w / 2 - 3} y={top} width={w + 6} height={11} rx={4} fill={col} stroke={INK} strokeWidth={3} />
      <line x1={x - w / 2 + 2} y1={top + 3} x2={x + w / 2 - 6} y2={top + 3} stroke="#FFFFFF" strokeWidth={2} opacity={0.6} />
    </g>
  );
};

const S7: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const z2 = ease(f, 4, 10), z8 = ease(f, b(15), 12);
  const zoomLvl = f < b(15) ? (z2 < 0.5 ? '1X' : '2X') : '8X';
  const zoomV = lerp(1, lerp(1.6, 3.2, z8), z2);
  const lift = easeIO(f, b(29) - 8, 12);              // the glass and the dials rise and open the slot
  const layer = easeIO(f, b(29) - 2, 16);             // the silver layer slides into it, UNDER the glass
  const tag = ease(f, b(29) + 10, 10);
  const scan = f > b(29) + 16 ? clamp01((f - b(29) - 16) / 40) : -1;
  const brighten = b(29) + 40;
  const press = Math.max(0, 1 - Math.abs(f - brighten - 2) / 6);
  const exp = lerp(0.62, 1, ease(f, brighten, 10));
  // the stack, edge-on (world px): chassis at the bottom, the slot, the glass, the dials on top
  const X0 = 150, X1 = 930, LEN = X1 - X0;
  const chTop = 1190, chH = 48, slot = 40;
  const glBot = chTop - slot * lift, glTop = glBot - 26;
  const dH = 60, dTop = glTop - dH;
  const DXS = [280, 410, 540, 670, 800];
  const turn = [24, 30, 36 + 30 * ease(f, brighten, 8), 40, 30];
  const lx = (1 - layer) * -(LEN + 220);
  // the viewfinder, lifted off the glass as a callout
  const V = {x: 250, y: 640, w: 580, h: 350};
  const span = lerp(lerp(150, 250, z2), 460, z8);
  const cam = (fr: number): Cam => ({z: lerp(1.02, 1.06, easeIO(fr, 0, p.dur)), fx: lerp(560, 520, easeIO(fr, 0, p.dur)), fy: 980});
  const T = [8, b(29)];
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={36} text="2X · 8X ZOOM" p={plateSeq(f, T, 0)} />
      <Plate x={540} y={520} size={28} text="APPLE PROCESSING · RELEASE NOTE · BASIC AT 2X AND 8X" displayLines={['APPLE PROCESSING · RELEASE NOTE', 'BASIC AT 2X AND 8X']} p={plateSeq(f, T, 1)} />
    </>}>
      <SVG><Cast f={f} seed={7}>
        <Studio f={f} id="st7" haloY={900} plinthY={1340} cam={cam(f)} sb={{x: -10, y: 300, rot: -20, s: 0.95}} dim={0.15 + 0.3 * easeIO(f, 0, p.dur)} />
        <defs>
          <clipPath id="s7vf"><rect x={V.x} y={V.y} width={V.w} height={V.h} rx={16} /></clipPath>
          <linearGradient id="s7ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DP.graphiteL} /><stop offset="1" stopColor={DP.graphite} /></linearGradient>
          <linearGradient id="s7ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DP.aluL} /><stop offset="0.5" stopColor={DP.silver} /><stop offset="1" stopColor={DP.alu} /></linearGradient>
          <filter id="s7sh"><feGaussianBlur stdDeviation={10} /></filter>
        </defs>
        {/* contact shadow on the plinth */}
        <ellipse cx={560} cy={1352} rx={430} ry={18} fill={DP.shadow} opacity={0.4} filter="url(#s7sh)" />
        {/* projection lines: the callout is the screen on the glass */}
        <path d={`M ${V.x + 24} ${V.y + V.h + 14} L ${X0 + 30} ${glTop} M ${V.x + V.w - 24} ${V.y + V.h + 14} L ${X1 - 30} ${glTop}`} stroke={DP.bone} strokeWidth={2.5} strokeDasharray="10 9" opacity={0.4} />
        {/* the viewfinder callout */}
        <rect x={V.x - 6} y={V.y + 4} width={V.w + 28} height={V.h + 28} rx={26} fill="#000" opacity={0.35} />
        <rect x={V.x - 14} y={V.y - 14} width={V.w + 28} height={V.h + 28} rx={26} fill={DP.graphite} stroke={INK} strokeWidth={5} />
        <g clipPath="url(#s7vf)">
          <g transform={`translate(${V.x} ${V.y})`}>
            {Riverbank(f, 'rb7', {wb: 1, focus: lerp(0.5, 1, z8), zoom: zoomV, gull: false})(V.w, V.h)}
            <ZoomGull id="zg7" x={V.w * 0.5} y={V.h * 0.38} span={span} f={f} />
            <rect width={V.w} height={V.h} fill="#000" opacity={0.62 * (1 - exp)} />
          </g>
        </g>
        <rect x={V.x} y={V.y} width={V.w} height={V.h} rx={16} fill="none" stroke={DP.rim} strokeWidth={2} opacity={0.5} />
        {[[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].map(([cx, cy, sx, sy], i) => {
          const px = V.x + 18 + cx * (V.w - 36), py = V.y + 18 + cy * (V.h - 36);
          return <path key={i} d={`M ${px} ${py + 26 * sy} L ${px} ${py} L ${px + 26 * sx} ${py}`} stroke={DP.bone} strokeWidth={3} fill="none" opacity={0.85} />;
        })}
        {(
          <g transform={`translate(${V.x + 30} ${V.y + V.h - 40})`}>
            <rect x={-8} y={-30} width={196} height={60} rx={30} fill={DP.graphite} opacity={0.85} stroke={DP.bone} strokeWidth={1.5} />
            {(['1X', '2X', '8X'] as const).map((z, i) => (
              <g key={z}>
                <circle cx={22 + i * 70} cy={0} r={24} fill={z === zoomLvl ? DP.bone : DP.graphiteL} stroke={INK} strokeWidth={3} />
                <text x={22 + i * 70} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={21} fill={z === zoomLvl ? INK : DP.bone}>{z}</text>
              </g>
            ))}
          </g>
        )}
        {/* the stack, edge-on: chassis */}
        <rect x={X0} y={chTop} width={LEN} height={chH} rx={18} fill="url(#s7ch)" stroke={INK} strokeWidth={5} />
        <line x1={X0 + 16} y1={chTop + 5} x2={X1 - 16} y2={chTop + 5} stroke={DP.rim} strokeWidth={3} opacity={0.45} />
        <rect x={760} y={chTop + chH - 2} width={120} height={14} rx={5} fill={DP.graphite} stroke={INK} strokeWidth={3} />
        {/* the slot that opens under the glass */}
        {lift > 0.01 && <rect x={X0 + 6} y={glBot} width={LEN - 12} height={chTop - glBot} fill="#0B0D22" />}
        {/* the silver APPLE PROCESSING layer slides in, under the glass */}
        {layer > 0.01 && (
          <g transform={`translate(${lx} 0)`} opacity={Math.min(1, layer * 3)}>
            <rect x={X0 + 2} y={chTop - slot + 3} width={LEN - 4} height={slot - 6} rx={6} fill="url(#s7ag)" stroke={INK} strokeWidth={3.5} />
            <text x={410} y={chTop - slot / 2 + 8.5} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} letterSpacing={1} fill={INK}>APPLE PROCESSING</text>
            {scan >= 0 && scan <= 1 && <rect x={X0 + 6 + (LEN - 26) * scan} y={chTop - slot + 5} width={14} height={slot - 10} fill="#FFFFFF" opacity={0.7} />}
          </g>
        )}
        {/* the glass, with the display glowing in its edge (it brightens with the dial) */}
        <rect x={X0} y={glTop} width={LEN} height={glBot - glTop} rx={8} fill="#1C2445" stroke={INK} strokeWidth={4} />
        <line x1={X0 + 10} y1={glTop + 5} x2={X1 - 10} y2={glTop + 5} stroke={DP.rim} strokeWidth={3} opacity={0.8} />
        <rect x={X0 + 14} y={glBot - 10} width={LEN - 28} height={5} fill={C.amber} opacity={0.35 + 0.5 * exp} />
        {/* the five dials, on top */}
        {DXS.map((x, i) => <ProfileDial key={i} id={`s7d${i}`} x={x} top={dTop} w={i === 2 ? 86 : 72} h={dH} turn={turn[i]} yellow={i === 2} />)}
        <ClickRing x={540} y={dTop + 4} f={f} at={brighten} r={56} fy={0.22} />
        {tag > 0.01 && (
          <g opacity={clamp01(tag * 2)}>
            <path d={`M ${X0 + 4} ${chTop - slot / 2} C ${X0 - 34} ${chTop - 4}, ${X0 - 34} ${1250}, ${X0 + 12} ${1274}`} stroke={DP.dash} strokeWidth={2.5} fill="none" />
            <g transform={`translate(${X0 + 92} 1274) rotate(${-4 + 6 * settle(f, b(29) + 18, 1, 6)})`}>
              <circle cx={-80} cy={0} r={8} fill={DP.dash} stroke={INK} strokeWidth={3} />
              <rect x={-70} y={-24} width={200} height={48} rx={8} fill={DP.bone} stroke={INK} strokeWidth={4} />
              <text x={30} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>RELEASE NOTE</text>
            </g>
          </g>
        )}
        <Thumb id="th7" x={572} y={dTop + 8} ang={-16} press={press} lift={0.3 * (1 - press)} s={0.85} />
      </Cast></SVG>
    </Frame>
  );
};

// ------------------------------------------------------------------ S8: who decides, the exploded stack and the bookend
// PANEL r1 (flow polish + j1 craft "the explode has no depth", j1/editor 36.4-39.9 s labels). The explode is a scene-local
// three-layer stack seen from a camera that climbs (`cr`): each layer an oblique slab with a top face, front and side walls,
// silver APPLE PROCESSING plate under, glass with the frozen picture in the middle, the dial deck on top, a contact shadow cast
// down onto each layer below, Siri orbiting beside on a dashed ring. Every layer carries its own tab, left of the thumb lane.
// On YOUR DIALS the stack collapses, the camera comes back down and the shot dissolves into the front-on DialPhone for the
// bookend click (the brightest point of the film), with the Studio plinth exactly where it was.
type Slab8 = {cx: number; cy: number; w: number; d: number; t: number};
const SH8 = 0.24;
const SlabG: React.FC<{s: Slab8; sy: number; top: string; front: string; side: string; id: string; shadow?: {w: number; d: number; op: number}; children?: React.ReactNode}> =
({s, sy, top, front, side, id, shadow, children}) => {
  const hw = s.w / 2, hd = s.d / 2, tt = s.t;
  const fl = [s.cx - hw + SH8 * hd, s.cy + sy * hd], fr = [s.cx + hw + SH8 * hd, s.cy + sy * hd], br = [s.cx + hw - SH8 * hd, s.cy - sy * hd];
  const pts = (a: number[][]) => a.map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <g>
      <defs>
        <clipPath id={`${id}c`}><rect x={-hw} y={-hd} width={s.w} height={s.d} rx={14} /></clipPath>
        <filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={12} /></filter>
      </defs>
      <polygon points={pts([fr, br, [br[0], br[1] + tt], [fr[0], fr[1] + tt]])} fill={side} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <polygon points={pts([fl, fr, [fr[0], fr[1] + tt], [fl[0], fl[1] + tt]])} fill={front} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <line x1={fl[0] + 8} y1={fl[1] + 3} x2={fr[0] - 8} y2={fr[1] + 3} stroke="#FFFFFF" strokeWidth={2.5} opacity={0.35} />
      <g transform={`matrix(1 0 ${SH8} ${sy} ${s.cx} ${s.cy})`}>
        <rect x={-hw} y={-hd} width={s.w} height={s.d} rx={14} fill={top} />
        <g clipPath={`url(#${id}c)`}>
          {children}
          {shadow && shadow.op > 0.01 && <rect x={-shadow.w / 2 + 34} y={-shadow.d / 2 + 6} width={shadow.w} height={shadow.d} rx={14} fill={DP.shadow} opacity={shadow.op} filter={`url(#${id}b)`} />}
        </g>
        <rect x={-hw} y={-hd} width={s.w} height={s.d} rx={14} fill="none" stroke={INK} strokeWidth={4} vectorEffect="non-scaling-stroke" />
      </g>
    </g>
  );
};

/** a standing dial for the oblique stack (top ellipse, knurled wall, pointer) */
const Knob8: React.FC<{x: number; y: number; r: number; sy: number; wall: number; turn: number; yellow?: boolean; glow?: number; id: string}> = ({x, y, r, sy, wall, turn, yellow, glow = 0, id}) => {
  const ry = Math.max(4, r * sy), top = y - wall;
  const col = yellow ? DP.yellow : DP.bone, side = yellow ? DP.yellowD : DP.boneD;
  const ta = ((turn - 90) * Math.PI) / 180;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={side} /><stop offset="0.35" stopColor={col} /><stop offset="1" stopColor={DP.shadow} stopOpacity={0.9} /></linearGradient>
        <radialGradient id={`${id}t`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} /><stop offset="0.5" stopColor={col} /><stop offset="1" stopColor={side} /></radialGradient>
      </defs>
      <ellipse cx={x + 10} cy={y + 5} rx={r * 1.1} ry={ry * 1.15} fill={DP.shadow} opacity={0.55} />
      {glow > 0.01 && <ellipse cx={x} cy={top} rx={r * 1.7} ry={ry * 1.7} fill={DP.yellow} opacity={0.28 * glow} />}
      <path d={`M ${x - r} ${top} L ${x - r} ${y} A ${r} ${ry} 0 0 0 ${x + r} ${y} L ${x + r} ${top} Z`} fill={`url(#${id}s)`} stroke={INK} strokeWidth={4} />
      {Array.from({length: 28}).map((_, k) => {
        const a = ((turn + k * (360 / 28)) * Math.PI) / 180;
        if (Math.sin(a) <= 0.05) return null;
        const lx = x + r * Math.cos(a);
        return <line key={k} x1={lx} y1={top + ry * Math.sin(a)} x2={lx} y2={y + ry * Math.sin(a)} stroke={INK} strokeWidth={2.2} opacity={0.45 * Math.sin(a)} />;
      })}
      <ellipse cx={x} cy={top} rx={r} ry={ry} fill={`url(#${id}t)`} stroke={INK} strokeWidth={4} />
      <ellipse cx={x} cy={top} rx={r * 0.62} ry={ry * 0.62} fill="none" stroke={INK} strokeWidth={2} opacity={0.35} />
      <line x1={x} y1={top} x2={x + 0.8 * r * Math.cos(ta)} y2={top + 0.8 * ry * Math.sin(ta)} stroke={INK} strokeWidth={yellow ? 7 : 5} strokeLinecap="round" />
    </g>
  );
};

/** a layer tab: graphite, bone mono, hung off a slab's front wall by a short stem */
const Tab8: React.FC<{x: number; y: number; text: string; edge: string; op: number; stemUp?: number}> = ({x, y, text, edge, op, stemUp = 18}) => {
  if (op <= 0.01) return null;
  const fs = 24, w = monoW(text, fs) + 26, h = 40;
  return (
    <g opacity={clamp01(op)}>
      <line x1={x} y1={y - stemUp} x2={x} y2={y} stroke={edge} strokeWidth={3} />
      <rect x={x - w / 2 + 4} y={y + 5} width={w} height={h} rx={7} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={7} fill={DP.graphite} stroke={edge} strokeWidth={2.5} />
      <text x={x} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={fs} letterSpacing={1} fill={DP.bone}>{text}</text>
    </g>
  );
};

/** S8's processing plate breathes: a slow glint band crossing the silver top face (it is working, not menacing) */
const scanBand = (f: number, w: number, d: number) => {
  const t = ((f % 90) / 90);
  const x = -w / 2 - 80 + t * (w + 160);
  return <polygon points={`${x},${-d / 2} ${x + 40},${-d / 2} ${x + 10},${d / 2} ${x - 30},${d / 2}`} fill="#FFFFFF" opacity={0.22} />;
};

const S8: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const inCredits = f >= p.dur;
  const ex = easeIO(f, 0, 18) * (1 - easeIO(f, b(30), 20));
  const ring = ease(f, b(19), 10);
  const fold = easeIO(f, b(30), 40);
  const swap = easeIO(f, b(30) + 16, 12);            // the stack dissolves into the front-on phone
  const cr = easeIO(f, 0, 60) * (1 - fold);          // the camera climbs, then comes back down for the bookend
  const ws = lerp(1, 0.87, easeIO(f, 0, 30) * (1 - fold));  // the pull-back lands about 15 percent wider than z 1.0
  const clickF = b(18);
  const TL = lerp(58, 52, fold);
  const S = lerp(0.92, 0.95, fold);
  const PX = 540, PY = lerp(1010, 960, fold);
  const yc = dialCentre(2, 5, TL, 1);
  // the exploded stack, from the climbing camera
  const sy = lerp(0.42, 0.66, cr);
  const wallK = Math.sqrt(1 - sy * sy);
  const silver: Slab8 = {cx: 540, cy: 1110, w: 680, d: 330, t: 26};
  const glass: Slab8 = {cx: 540, cy: silver.cy - 24 - 178 * ex, w: 620, d: 300, t: 20};
  const deck: Slab8 = {cx: 540, cy: glass.cy - 18 - 182 * ex, w: 560, d: 220, t: 18};
  const kv = -0.04 * deck.d;
  const knob = (i: number) => ({x: deck.cx + (i - 2) * 108 + SH8 * kv, y: deck.cy + sy * kv});
  const kWall = 58 * wallK, kR = (i: number) => (i === 2 ? 46 : 38);
  const yk = knob(2);
  const sdx = yk.x, sdy = yk.y - kWall;
  // the bookend phone's yellow dial, and the thumb's handoff between the two
  const pdx = PX + yc.x * S, pdy = PY + yc.top * S;
  const dx = lerp(sdx, pdx, swap), dy = lerp(sdy, pdy, swap);
  const press = Math.max(0, 1 - Math.abs(f - clickF - 2) / 6);
  const cam = (fr: number): Cam => ({z: lerp(1.35, 1.0, easeIO(fr, 0, 30)), fx: 540, fy: lerp(1000, 960, easeIO(fr, 0, 30))});
  const T = [6, b(19), b(30), clickF];
  const hide = inCredits ? 0 : 1;
  // the raised-camera plinth: its top face deepens as the camera climbs, and equals the Studio plinth when cr = 0
  const base = lerp(1330, 1290, fold);
  const pBack = base - 130 * cr, pFront = base + 60 + 300 * cr;
  const pw = 430, pwF = 430 + 40 * ((pFront - pBack) / 60) ** 0.6;
  const dim8 = 0.45 - 0.2 * easeIO(f, 0, 40) - 0.25 * easeIO(f, clickF - 30, 30); // mirrors the Studio `dim` prop of this shot
  const rnd = (i: number) => { const v = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return v - Math.floor(v); };
  const stackOp = 1 - swap;
  const orbit = {cx: 540, cy: glass.cy + 10, rx: 330, ry: 330 * sy * 0.42};
  const th = Math.PI - 0.35 + 0.25 * Math.sin(f / 26);
  const siriX = orbit.cx + orbit.rx * Math.cos(th), siriY = orbit.cy + orbit.ry * Math.sin(th);
  const tabs = clamp01(ex * 1.4) * (1 - swap);
  return (
    <Frame p={p} cam={cam} overlay={<>
      <Plate x={540} y={500} size={32} text="APPLE PROCESSING · SIRI · YOUR DIALS" p={plateSeq(f, T, 0) * hide} />
      <Plate x={540} y={500} size={40} text="WHO DECIDES" p={plateSeq(f, T, 1) * hide} />
      <Plate x={540} y={500} size={38} text="YOUR DIALS" p={plateSeq(f, T, 2) * hide} />
      <Plate x={540} y={500} size={38} text="YOUR THUMB TAKES BACK THE PHOTO" p={plateSeq(f, T, 3) * hide} />
    </>}>
      <SVG><Cast f={f} seed={8}>
       <g transform={`translate(540 1000) scale(${ws}) translate(-540 -1000)`}>
        <Studio f={f} id="st8" haloY={900} plinthY={lerp(1330, 1290, fold)} cam={cam(f)} sb={{x: 90, y: 310, rot: -30}} dim={dim8} warm={easeIO(f, 0, 60)} />
        {cr > 0.005 && fold < 0.999 && (
          <g data-band="ok" opacity={clamp01((1 - fold) * 5)}>
            <defs>
              <linearGradient id="s8pt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9B2A6" /><stop offset="1" stopColor={C.plinth} /></linearGradient>
              <linearGradient id="s8pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.plinth} /><stop offset="1" stopColor={C.plinthE} /></linearGradient>
              <radialGradient id="s8pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFF1C2" stopOpacity={0.22} /><stop offset="1" stopColor="#FFF1C2" stopOpacity={0} /></radialGradient>
              <filter id="s8sh" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation={16} /></filter>
            </defs>
            <polygon points={`${540 - pw},${pBack} ${540 + pw},${pBack} ${540 + pwF},${pFront} ${540 - pwF},${pFront}`} fill="url(#s8pt)" stroke={INK} strokeWidth={4} />
            {Array.from({length: 90}).map((_, i) => {
              const v = rnd(i + 70), hw = lerp(pw, pwF, v) - 12;
              return <circle key={i} cx={540 + (rnd(i) * 2 - 1) * hw} cy={pBack + 8 + v * (pFront - pBack - 16)} r={(1.2 + rnd(i + 30) * 3) * (0.6 + 0.5 * v)} fill={i % 3 === 0 ? '#8E8577' : C.fleck} opacity={0.6} />;
            })}
            <ellipse cx={560} cy={lerp(pBack, pFront, 0.42)} rx={460} ry={(pFront - pBack) * 0.42} fill="url(#s8pool)" />
            <rect x={540 - pwF} y={pFront} width={pwF * 2} height={2000 - pFront} fill="url(#s8pf)" stroke={INK} strokeWidth={4} />
            <line x1={540 - pwF + 4} y1={pFront + 3} x2={540 + pwF - 4} y2={pFront + 3} stroke="#FFFFFF" strokeWidth={3} opacity={0.55} />
            <rect x={540 - pwF - 10} y={pBack - 4} width={pwF * 2 + 20} height={2010 - pBack} fill="#05071A" opacity={0.55 * clamp01(dim8)} />
          </g>
        )}
        {stackOp > 0.01 && (
          <g opacity={stackOp}>
            {/* the silver layer's shadow on the plinth, the stack floats */}
            <ellipse cx={574} cy={silver.cy + sy * silver.d / 2 + silver.t + 40 + 30 * cr} rx={380} ry={30 + 30 * sy} fill={DP.shadow} opacity={0.32 + 0.15 * cr} filter="url(#s8sh)" />
            {/* Siri's orbit, back half */}
            <path d={`M ${orbit.cx - orbit.rx} ${orbit.cy} A ${orbit.rx} ${orbit.ry} 0 0 1 ${orbit.cx + orbit.rx} ${orbit.cy}`} stroke={DP.violet} strokeWidth={3} strokeDasharray="12 10" fill="none" opacity={0.45 * ex} />
            <SlabG id="s8ag" s={silver} sy={sy} top={DP.silver} front={DP.alu} side="#767B86" shadow={{w: glass.w, d: glass.d, op: 0.55 * ex}}>
              {Array.from({length: 14}).map((_, i) => <line key={i} x1={-silver.w / 2} y1={-silver.d / 2 + 12 + i * 22} x2={silver.w / 2} y2={-silver.d / 2 + 12 + i * 22} stroke="#FFFFFF" strokeWidth={2} opacity={0.18} />)}
              {scanBand(f, silver.w, silver.d)}
            </SlabG>
            <SlabG id="s8gl" s={glass} sy={sy} top="#141A30" front="#2B3560" side="#1E2647" shadow={{w: deck.w, d: deck.d, op: 0.6 * ex}}>
              <g transform={`translate(${-glass.w / 2 + 26} ${-glass.d / 2 + 22})`}>{Riverbank(f, 'rb8', {wb: 1, focus: 1, freezeAt: 0, grain: 0.2})(glass.w - 52, glass.d - 44)}</g>
              <polygon points={`${-glass.w / 2},${glass.d / 2} ${-glass.w / 2 + 140},${-glass.d / 2} ${-glass.w / 2 + 230},${-glass.d / 2} ${-glass.w / 2 + 90},${glass.d / 2}`} fill="#FFFFFF" opacity={0.1} />
            </SlabG>
            <SlabG id="s8dk" s={deck} sy={sy} top={DP.graphite} front="#1E2026" side="#25272D">
              {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={(i - 2) * 108} cy={kv} rx={kR(i) + 10} ry={kR(i) + 10} fill="#16171C" />)}
            </SlabG>
            {ring > 0.01 && <ellipse cx={sdx} cy={sdy} rx={110 + 6 * Math.sin(f / 6)} ry={(110 + 6 * Math.sin(f / 6)) * sy} fill="none" stroke={DP.yellow} strokeWidth={10} opacity={ring * (1 - fold)} />}
            {[0, 1, 3, 4, 2].map((i) => {
              const k = knob(i);
              return <Knob8 key={i} id={`s8k${i}`} x={k.x} y={k.y} r={kR(i)} sy={sy} wall={kWall} turn={[24, 30, 36, 40, 30][i]} yellow={i === 2} glow={i === 2 ? ring : 0} />;
            })}
            {/* Siri, orbiting beside, front half of its ring */}
            <path d={`M ${orbit.cx - orbit.rx} ${orbit.cy} A ${orbit.rx} ${orbit.ry} 0 0 0 ${orbit.cx + orbit.rx} ${orbit.cy}`} stroke={DP.violet} strokeWidth={3} strokeDasharray="12 10" fill="none" opacity={0.6 * ex} />
            {ex > 0.01 && (
              <g transform={`translate(${siriX} ${siriY})`} opacity={clamp01(ex * 1.4)}>
                <circle r={74} fill={DP.violet} opacity={0.18 + 0.06 * Math.sin(f / 7)} />
                <circle r={50} fill="#2A2550" stroke={DP.violet} strokeWidth={5} />
                <path d="M -30 0 C -24 -24 -12 -24 -6 0 S 8 22 14 0 S 26 -16 30 0" stroke={DP.violet} strokeWidth={5} fill="none" strokeLinecap="round" />
              </g>
            )}
            <Tab8 x={siriX} y={siriY + 58} text="SIRI" edge={DP.violet} op={tabs} stemUp={8} />
            <Tab8 x={358} y={deck.cy + sy * deck.d / 2 + deck.t + 16} text="YOUR DIALS" edge={DP.yellow} op={tabs} />
            <Tab8 x={410} y={silver.cy + sy * silver.d / 2 + silver.t + 14} text="APPLE PROCESSING" edge={DP.silver} op={tabs} />
          </g>
        )}
        {swap > 0.01 && (
          <g opacity={swap}>
            <DialPhone id="dp8" cues={[0, b(19), b(30), b(18)]} x={PX} y={PY} s={S} f={f} tilt={TL} rise={1} labelFs={30} shutterFlip={1}
              turn={[24, 30, 36 + 18 * ease(f, clickF, 8), 40, 30]} clickAt={[-999, -999, clickF, -999, -999]} glowDial={[0, 0, ring * (1 - fold * 0.5), 0, 0]}
              preview={Riverbank(f, 'rb8b', {wb: 1, focus: 1, freezeAt: 0, grain: 0.2})} />
          </g>
        )}
        <ClickRing x={dx} y={dy} f={f} at={clickF} r={70} fy={0.62} />
        <Thumb id="th8" x={dx + 26} y={dy + 10 - 60 * (1 - ease(f, b(19) + 6, 20)) * (1 - fold)} ang={62} press={press} lift={0.3 * (1 - press)} s={0.85} />
       </g>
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
