import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {z} from 'zod';
import {tones} from './lib/lighting';
import {VoiceProvider, useVoice} from './lib/voice';
import {EndCredits} from './lib/EndCredits';
import {assertCropSafe} from './lib/cropsafe';
import {CaptionBar} from './lib/captions';
import {MONO, monoW} from './lib/prospect';
import {Tote} from './lib/recordslot';
import {LotTag} from './lib/auction';
import {ReviewPen} from './lib/props';
import {Unnamed} from './lib/absence';
import {Simulated} from './lib/simulation';
import {Hand} from './lib/hand';
import {HeldProp, HeldTravel} from './lib/heldidle';
import {IdleFigure} from './lib/figureidle';
import {plateSeq} from './lib/plateseq';
import {IDS} from './Ep1228Ids';

// Override Asked. Signer Not Named., 2026-12-28. Phase 5 step 4 first pass: every shot authored from beats[].draw
// (plum Tote via the 12-28 shelf extension, glass sky and floor, specimen board, walnut desk, name-line rise). Worlds: A cream void (S1, S6), B inside the phone glass (S2, S4),
// C plum graphite specimen board (S3), D overhead walnut desk (S5). Vermilion is the OVERRIDE grip and word only.
// Two line grammars: Unnamed (dashed, crawling) = NOT SAID about the sign-off, Simulated hairline = ASKED ABOUT, NO AWARD LISTED.
// Layout: SHARED, then S1 .. S6, then the episode.
const W = 1080, H = 1920;
const CAPTION_TOP = 1336;
const CAP_GUARD = CAPTION_TOP - 36;
const C = {
  void: '#FAF7F0', glass: '#18161D', hz1: '#24212B', hz2: '#332E3D', fern: '#7DB35A', plum: '#6B3F7A', graphite: '#3A2F3F',
  walnut: '#4A3428', kraft: '#C9A57A', mustard: '#D9A43A', ink: '#1E1B22', verm: '#E0482B', cream: '#F3ECDD', sim: '#6C7CE8',
  cork: '#B98E5E', snow: '#E9E6EE',
};
const INK = C.ink;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EZ = Easing.bezier(0.2, 1.16, 0.3, 1);
const ease = (f: number, a: number, d = 18) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});
const easeIO = (f: number, a: number, d = 24) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** a monotonic spin angle (radians) as the LotTag's 0..1 flip: 0 face, 0.5 edge-on, 1 back. */
const spinFlip = (th: number) => Math.acos(Math.cos(th)) / Math.PI;

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

// ================================================================== SHARED
/** THE PLATE, sized to its string by arithmetic. 'ink' = ink plate with cream type (on the void),
 *  'cream' = cream plate with ink type (on the dark worlds): opposite-value plates. */
const Plate: React.FC<{lines: string[]; text?: string; claim?: string; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'}> =
({lines, x = 540, y, size = 36, p = 1, tone = 'cream'}) => {
  const w = Math.min(1020, Math.max(...lines.map((l) => monoW(l, size))) + 56);
  const h = lines.length * (size + 16) + 14;
  const yy = Math.min(y, CAP_GUARD - h / 2);
  assertCropSafe(lines.join(' '), yy - h / 2, yy + h / 2);
  const k = clamp01(p);
  if (k <= 0.01) return null;
  const xx = Math.max(w / 2 + 12, Math.min(1080 - w / 2 - 12, x));
  const bg = tone === 'cream' ? C.cream : INK, fg = tone === 'cream' ? INK : C.cream;
  return (
    <g opacity={Math.min(1, k * 1.7)} transform={`translate(${xx} ${yy}) scale(${0.88 + 0.12 * Math.min(1, k * 1.15)})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} stroke={fg} strokeWidth={1.5} />
      {lines.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + 7 + (size + 16) * (i + 0.5) + size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800}
          fontSize={size} letterSpacing={1.5} fill={fg}>{l}</text>
      ))}
    </g>
  );
};

/** paper tooth and a soft radial vignette for the cream void (never a dashed frame, 12-07). */
const VoidGround: React.FC<{f: number; warm?: number}> = ({f, warm = 0}) => (
  <g>
    <defs>
      <radialGradient id="ep1228void" cx="0.5" cy="0.42" r="0.75">
        <stop offset="0" stopColor="#FFFDF7" />
        <stop offset="0.7" stopColor={C.void} />
        <stop offset="1" stopColor="#E9E1D0" />
      </radialGradient>
      <radialGradient id="ep1228warm" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFD9A0" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFD9A0" stopOpacity={0} />
      </radialGradient>
      <pattern id="ep1228tooth" width="46" height="46" patternUnits="userSpaceOnUse">
        <circle cx="7" cy="9" r="1.6" fill="#CBBFA6" opacity="0.35" />
        <circle cx="31" cy="22" r="1.2" fill="#CBBFA6" opacity="0.3" />
        <circle cx="18" cy="38" r="1.4" fill="#CBBFA6" opacity="0.28" />
      </pattern>
    </defs>
    <rect width={W} height={H} fill="url(#ep1228void)" />
    <rect width={W} height={H} fill="url(#ep1228tooth)" />
    <ellipse cx={540 + 60 * Math.sin(f / 70)} cy={760} rx={620} ry={520} fill="url(#ep1228warm)" opacity={0.5 + 0.5 * warm} />
  </g>
);

/** THE OVERRIDE LEVER: a long straight shaft from (x0,y0) to the grip at (x1,y1), vermilion grip, kraft pedestal at the base. */
const Lever: React.FC<{x0: number; y0: number; x1: number; y1: number; r?: number; glint?: number; pedestal?: boolean}> =
({x0, y0, x1, y1, r = 70, glint = 0, pedestal = true}) => {
  const V = tones(C.verm), K = tones(C.kraft), S = tones('#8C8794');
  const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  const len = Math.hypot(x1 - x0, y1 - y0);
  return (
    <g>
      {pedestal && (
        <g transform={`translate(${x0} ${y0})`}>
          <ellipse cx={8} cy={64} rx={110} ry={16} fill="#000" opacity={0.28} />
          <rect x={-90} y={-30} width={180} height={90} rx={8} fill={K.base} stroke={INK} strokeWidth={5} />
          <rect x={-84} y={-26} width={168} height={22} rx={6} fill={K.key} opacity={0.7} />
          <rect x={-84} y={30} width={168} height={24} rx={4} fill={K.shade} opacity={0.6} />
          {[-62, 62].map((bx) => <circle key={bx} cx={bx} cy={14} r={6} fill={K.shade} stroke={INK} strokeWidth={2.5} />)}
          <rect x={-24} y={-40} width={48} height={16} rx={4} fill={S.shade} stroke={INK} strokeWidth={4} />
        </g>
      )}
      <g transform={`translate(${x0} ${y0}) rotate(${ang})`}>
        <rect x={0} y={-r * 0.16} width={len} height={r * 0.32} rx={r * 0.16} fill={S.base} stroke={INK} strokeWidth={5} />
        <rect x={6} y={-r * 0.12} width={len - 12} height={r * 0.09} rx={4} fill={S.key} opacity={0.8} />
        <rect x={6} y={r * 0.04} width={len - 12} height={r * 0.07} rx={3} fill={S.shade} opacity={0.7} />
      </g>
      <g transform={`translate(${x1} ${y1})`}>
        <circle r={r} fill={V.base} stroke={INK} strokeWidth={6} />
        <circle r={r * 0.78} cx={r * 0.1} cy={r * 0.12} fill={V.shade} opacity={0.55} />
        <circle r={r * 0.66} cx={-r * 0.14} cy={-r * 0.16} fill={V.key} opacity={0.6} />
        <circle r={r * 0.22} cx={-r * 0.34} cy={-r * 0.38} fill="#FFE9DE" opacity={0.8} />
        {glint > 0.01 && <path d={`M ${r * 0.3} ${-r * 0.7} l 8 -22 l 8 22 l 22 8 l -22 8 l -8 22 l -8 -22 l -22 -8 Z`} fill="#FFF6E8" opacity={clamp01(glint)} />}
      </g>
    </g>
  );
};

/** the open dashed SIGNER hand outline (Unnamed): palm, four fingers and a thumb in local coords about 240 x 260.
 *  hand-rig: not a human hand (the absence grammar, a dashed outline of the signer nobody named) */
const HAND_OPEN = 'M 60 260 L 50 150 L 20 70 Q 14 50 32 46 Q 48 44 56 66 L 80 130 L 74 30 Q 74 10 94 10 Q 112 10 114 30 L 120 120 L 132 18 Q 134 0 154 2 Q 172 6 170 26 L 162 124 L 186 46 Q 192 28 210 32 Q 226 38 222 58 L 196 160 L 236 120 Q 252 106 264 120 Q 272 134 258 150 L 190 250 Z';
// panel r1: the closed state was a mitten. A real fist: knuckle row of four bumps, three finger seams, the curled fingertip row, a thumb across the front.
const HAND_FIST = 'M 70 260 L 58 180 Q 50 120 68 98 Q 80 80 102 86 Q 118 68 140 82 Q 158 66 178 82 Q 198 70 214 92 Q 234 112 226 152 L 216 200 Q 208 236 190 260 Z';
const HAND_CLOSED = 'M 70 260 L 58 180 Q 50 120 68 98 Q 80 80 102 86 Q 118 68 140 82 Q 158 66 178 82 Q 198 70 214 92 Q 234 112 226 152 L 216 200 Q 208 236 190 260 Z '
  + 'M 102 86 Q 98 128 104 166 M 140 82 Q 137 126 142 164 M 178 82 Q 177 124 182 160 '
  + 'M 64 166 Q 130 182 220 158 '
  + 'M 60 188 Q 92 170 134 180 Q 166 188 176 204 Q 156 220 112 214 Q 82 208 62 216';
const SignerOutline: React.FC<{f: number; x: number; y: number; s?: number; closed?: number}> = ({f, x, y, s = 1, closed = 0}) => (
  // hand-rig: not a human hand
  <Unnamed d={closed > 0.5 ? HAND_CLOSED : HAND_OPEN} label="SIGNER" f={f} x={x} y={y} scale={s} color={INK} wide={270} tall={262} labelSize={24} strokeWidth={4} />
);

/** the mustard tag: the shelf LotTag with the blank SIGNED OFF BY line (sig). flip 0 = face, 0.5 = edge-on. */
const SignTag: React.FC<{f: number; x: number; y: number; s?: number; flip?: number; len?: number; swing?: number; seed?: number}> =
({f, x, y, s = 1.6, flip = 0, len = 90, swing = 0.6, seed = 3}) => (
  <LotTag f={f} x={x} y={y} s={s} rows={['SIGNED OFF BY']} sig flip={flip} len={len} swing={swing} seed={seed} />
);

const Chip: React.FC<{text: string; x: number; y: number; p?: number; dark?: boolean}> = ({text, x, y, p = 1, dark = false}) => {
  const w = monoW(text, 24) + 36;
  if (p <= 0.01) return null;
  return (
    <g opacity={clamp01(p * 1.5)} transform={`translate(${x} ${y - 30 * (1 - clamp01(p))})`}>
      {!dark && <rect x={-w / 2 + 4} y={-18} width={w} height={44} rx={22} fill="#000" opacity={0.22} />}
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill={dark ? '#1F1C27' : C.cream} stroke={dark ? C.sim : INK} strokeWidth={dark ? 2.4 : 2} />
      <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={dark ? C.sim : INK}>{text}</text>
    </g>
  );
};

/** the glass world sky: faint stars and a slow aurora curtain over the Chugach (motion through every hold). */
const GlassSky: React.FC<{f: number; dx?: number}> = ({f, dx = 0}) => {
  const stars = Array.from({length: 34}, (_, i) => ({x: (i * 151) % 1080, y: 60 + ((i * 97) % 330), r: 1.5 + (i % 3)}));
  const wave = (ph: number, y0: number, amp: number) => {
    const pts = Array.from({length: 13}, (_, i) => {
      const x = -60 + i * 100;
      return `${x} ${y0 + amp * Math.sin(i * 0.8 + f / 13 + ph)}`;
    });
    return `M ${pts.join(' L ')} L 1140 ${y0 + 150} L -60 ${y0 + 150} Z`;
  };
  return (
    <g transform={`translate(${dx * 0.3} 0)`}>
      <defs>
        <linearGradient id="ep1228aur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8E88B4" stopOpacity={0} />
          {/* panel r2: fern only on the fields and CONSENT, so the aurora is violet-grey */}
          <stop offset="0.45" stopColor="#8E88B4" stopOpacity={0.42} />
          <stop offset="1" stopColor="#6C5A9A" stopOpacity={0} />
        </linearGradient>
      </defs>
      {stars.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#E9E6EE" opacity={0.25 + 0.35 * Math.abs(Math.sin(f / 17 + i))} />)}
      <path d={wave(0, 150, 70)} fill="url(#ep1228aur)" />
      <path d={wave(2.1, 220, 55)} fill="url(#ep1228aur)" opacity={0.75} />
    </g>
  );
};

/** the glass world horizon: violet-grey paper-cut Chugach and spruce rows, parallax by dx. */
const Horizon: React.FC<{dy?: number; dx?: number; ry?: number; sy?: number}> = ({dy = 0, dx = 0, ry = 0, sy = 0}) => {
  const ridge = 'M -140 640 L 120 470 L 220 540 L 360 380 L 470 500 L 600 350 L 720 480 L 860 400 L 1000 520 L 1220 450 L 1220 760 L -140 760 Z';
  const spruce = Array.from({length: 18}, (_, i) => {
    const x = -160 + i * 82, h = 120 + ((i * 37) % 60);
    return `M ${x} 780 L ${x + 14} ${780 - h * 0.55} L ${x + 6} ${780 - h * 0.55} L ${x + 30} ${780 - h} L ${x + 54} ${780 - h * 0.55} L ${x + 46} ${780 - h * 0.55} L ${x + 60} 780 Z`;
  }).join(' ');
  return (
    <g transform={`translate(0 ${dy})`}>
      <g transform={`translate(${dx * 0.5} ${ry})`}>
        <path d={ridge} fill={C.hz2} stroke="#45405A" strokeWidth={3} />
        <path d="M 300 420 L 360 380 L 410 430 M 560 380 L 600 350 L 650 395 M 820 430 L 860 400 L 900 436" stroke={C.snow} strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d="M 360 380 L 400 560 M 600 350 L 640 560" stroke="#2A2633" strokeWidth={3} opacity={0.6} />
      </g>
      <g transform={`translate(${dx} ${sy})`}>
        <path d={spruce} fill={C.hz1} stroke="#2E2A38" strokeWidth={2} />
      </g>
      <rect x={-40} y={778} width={1160} height={1200} fill={C.glass} />{/* caption-band-ok: the glass ground */}
    </g>
  );
};

/** the reflective glass floor under the caption band, so the 9:16 floor has a job. The plates run 240 px past both
 *  frame edges so a camera rise or truck never shows a floor edge (panel r1), and the reflection is masked to fade out
 *  within 100 px of the ground line, so no ghost row of art reads through or under the caption card (panel r1). */
const GlassFloor: React.FC<{y?: number; children?: React.ReactNode}> = ({y = 1250, children}) => (
  <g>
    <defs>
      <linearGradient id="ep1228floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A2632" />
        <stop offset="1" stopColor={C.glass} />
      </linearGradient>
      <linearGradient id={`ep1228rfade${y}`} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y + 100}>
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </linearGradient>
      <mask id={`ep1228rmask${y}`} maskUnits="userSpaceOnUse" x={-240} y={y} width={W + 480} height={110}>
        <rect x={-240} y={y} width={W + 480} height={110} fill={`url(#ep1228rfade${y})`} />
      </mask>
    </defs>
    <rect x={-240} y={y} width={W + 480} height={H - y + 240} fill="url(#ep1228floor)" />
    <path d={`M -240 ${y} H 1320`} stroke="#4A4458" strokeWidth={3} />
    {Array.from({length: 9}, (_, i) => <path key={i} d={`M ${-420 + i * 220} ${H + 200} L ${-40 + i * 160} ${y}`} stroke="#3A3546" strokeWidth={2} opacity={0.5} />)}
    {children && <g mask={`url(#ep1228rmask${y})`}><g transform={`translate(0 ${2 * y}) scale(1 -1)`} opacity={0.22}>{children}</g></g>}
  </g>
);

/** fern form-field pills along the path; ticks are pencil-dashed proposed steps that never go solid. */
const FIELD_X = [150, 330, 510, 690, 870];
const Fields: React.FC<{y: number; p?: number; ticks?: number; f?: number; flag?: number}> = ({y, p = 1, ticks = 0, f = 0, flag = 0}) => {
  const F = tones(C.fern);
  return (
    <g>
      <path d={`M 90 ${y + 60} H 990`} stroke="#4A4458" strokeWidth={4} strokeDasharray="14 12" opacity={clamp01(p)} />
      {FIELD_X.map((x, i) => {
        const k = clamp01(p * 5 - i);
        const glow = 0.5 + 0.5 * Math.sin(f / 14 + i * 0.9);
        return (
          <g key={i} opacity={k} transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * k})`}>
            <rect x={-74} y={-22} width={152} height={54} rx={27} fill="#000" opacity={0.35} />
            <rect x={-76} y={-27} width={152} height={54} rx={27} fill={F.base} stroke={C.cream} strokeWidth={3} />
            <rect x={-66} y={-21} width={132} height={14} rx={7} fill={F.key} opacity={0.4 + 0.3 * glow} />
            <rect x={-52} y={6} width={70} height={7} rx={3.5} fill={F.shade} opacity={0.8} />
            {ticks > 0.01 && <path d="M 28 0 L 40 12 L 62 -12" stroke={C.cream} strokeWidth={4} strokeDasharray="6 6" strokeDashoffset={-f * 0.6} fill="none" opacity={clamp01(ticks * 5 - i)} />}
          </g>
        );
      })}
      {flag > 0.01 && (
        <g transform={`translate(950 ${y - 10}) scale(${flag})`}>
          <line x1={0} y1={0} x2={0} y2={-120} stroke={INK} strokeWidth={5} />
          <path d={`M 0 -120 Q 30 ${-112 + 6 * Math.sin(f / 6)} 60 -104 Q 30 ${-96 + 6 * Math.sin(f / 6 + 1)} 0 -88 Z`} fill={C.cream} stroke={INK} strokeWidth={3} />
        </g>
      )}
    </g>
  );
};

const GlassEdge: React.FC = () => (
  <g>
    <rect x={14} y={14} width={1052} height={1892} rx={48} fill="none" stroke="#3A3546" strokeWidth={6} opacity={0.8} />{/* caption-band-ok: the glass edge */}
    <rect x={22} y={22} width={1036} height={1876} rx={42} fill="none" stroke="#5A5470" strokeWidth={2} opacity={0.35} />{/* caption-band-ok: the glass edge */}
  </g>
);

/** typewriter reveal: the first n characters of s at progress k. */
const typed = (s: string, k: number) => s.slice(0, Math.round(s.length * clamp01(k)));

// ================================================================== S1 the empty grip
const S1: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const cam = 1 + 0.12 * easeIO(f, 0, p.dur);
  const rock = f > 18 ? 2.6 * Math.sin((f - 18) / 9) : 0;
  // hook interrupt: the lever slams up into frame and settles inside the first half second
  const slam = interpolate(f, [0, 9, 13, 18], [-640, 18, -6, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const pen = b(2);
  // the tag never stops turning in the hook: it winds toward camera, stalls face-on under the nib, then the nib's
  // near-miss flicks it into a long decaying spin that is still turning at the cut (monotonic angle, never a bob)
  const th1 = interpolate(f, [0, pen - 14, pen - 6], [0, Math.PI * 3.5, Math.PI * 4], {extrapolateRight: 'clamp'});
  const th2 = f > pen + 6 ? 14 * (1 - Math.exp(-(f - pen - 6) / 70)) : 0;
  const spin = spinFlip(th1 + th2);
  // in from the top right, the nib a hair above the right end of the blank dashed line and the body clear of the BY (panel r1), then away up and out the right edge, clear of the headline
  const exitT = interpolate(f, [pen + 14, pen + 50], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const penY = f < pen + 14 ? interpolate(f, [pen - 30, pen + 6, pen + 14], [-300, 1213, 1205], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}) : lerp(1205, 360, exitT);
  const penX = f < pen + 14 ? interpolate(f, [pen - 30, pen + 6], [1040, 780], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)}) : lerp(780, 1240, exitT);
  const handDrift = easeIO(f, 0, p.dur);
  const sway = Math.sin(f / 13) * 14 + (f >= pen ? Math.sin((f - pen) / 4) * 10 * Math.exp(-(f - pen) / 20) : 0);
  const flick = 0.55 + 0.45 * Math.abs(Math.sin(f / 5));
  return (
    <AbsoluteFill style={{backgroundColor: C.void}}>
      <SVG>
        <VoidGround f={f} />
        <g transform={`translate(540 960) scale(${cam}) translate(-540 -960)`}>
          <ellipse cx={600 + sway * 2} cy={1330} rx={190} ry={26} fill="#5A4A30" opacity={0.16} />
          <g transform={`translate(16 ${-slam + 16}) rotate(${rock} 360 1760)`}>
            {/* the tag's cast shadow (panel r1: it sat 200 px off as a grey slab): registered to the tag at a 16 px offset,
                the same chamfered card, foreshortened by the same spin and swinging with it */}
            <g transform={`rotate(${Math.sin(f / 17 + 3) * 5.4} 560 890) translate(560 ${890 + 60 * 2.4}) scale(${2.4 * Math.max(0.08, Math.abs(Math.cos(spin * Math.PI)))} 2.4)`}>
              <path d="M -100 0 L 122 0 L 122 98 L -122 98 L -122 22 Z" fill="#4A3A22" opacity={0.3} />
            </g>
          </g>
          {/* after the slam the lever keeps rocking on its base, so the tag and its shadow never sit still in the hook */}
          <g transform={`translate(0 ${-slam}) rotate(${rock} 360 1760)`}>
            <Lever x0={360} y0={1760} x1={560} y1={820} r={88} pedestal={false} glint={ease(f, 8, 6) * (1 - ease(f, 20, 10))} />
            <HeldProp f={f} px={560} py={890} w={300} h={260} kind="hang" seed={1} sheen={0}>
              <SignTag f={f} x={560} y={890} s={2.4} len={60} flip={spin} swing={0.9} />
            </HeldProp>
          </g>
          <g opacity={flick} transform={`translate(${lerp(-90, 70, handDrift)} ${lerp(-60, 30, handDrift)})`}><SignerOutline f={f} x={150} y={700} s={1.05} /></g>
          {f >= pen - 30 && <ReviewPen x={penX} y={penY} f={f} scale={1.5} angle={40 + 20 * clamp01((f - pen - 14) / 38)} uncap={1} />}
        </g>
        <text x={540} y={536} textAnchor="middle" fontFamily="Fraunces" fontWeight={800} fontSize={74} fill={INK}
          opacity={ease(f, 2, 8)}>OVERRIDE ASKED.</text>
        <text x={540} y={628} textAnchor="middle" fontFamily="Fraunces" fontWeight={800} fontSize={74} fill={C.verm}
          opacity={ease(f, 10, 8)}>SIGNER NOT NAMED</text>
        <Chip text="STATE RFI 02-107-26" x={810} y={700} p={ease(f, 14)} />
        <ellipse cx={420 + 40 * Math.sin(f / 13)} cy={1720} rx={420} ry={60} fill="#5A4A30" opacity={0.12} />
        <path d={`M 120 1700 Q 540 ${1650 + 20 * Math.sin(f / 15)} 980 1700`} stroke="#D8CDB6" strokeWidth={4} fill="none" />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S2 inside the app the state asked about
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const fieldsY = 1080, groundY = 1225;
  const truck = -90 * easeIO(f, 0, p.dur);
  const toteIn = ease(f, b(6), 14);
  const squash = interpolate(f, [b(6), b(6) + 6, b(6) + 12, b(6) + 18], [0.7, 1.12, 0.96, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // panel r1: the lever grew up out of Tote. Two rolls now: Tote crosses from the first pill to x660 BEFORE the lever rises
  // at x250 (95 px clear of its pedestal), then rolls on to FINISH under 'oversight' and bows to the lever on 'correction'.
  const roll1 = easeIO(f, b(8) + 6, Math.max(20, b(9) - b(8) - 8));
  const roll2 = easeIO(f, b(10), Math.max(20, b(12) - b(10) - 4));
  const toteX = lerp(200, 660, roll1) + 160 * roll2;
  const roll = (toteX - 200) / 640;
  const LX = 250;
  const leverUp = ease(f, b(9), 22);
  // a legible bow (about 10 degrees forward and back on its wheels, a small hop and the satchel swinging) and a second,
  // smaller nod before the cut, so the tail of the shot is never a frozen plate
  const bow = Math.sin(clamp01((f - b(12)) / 24) * Math.PI) + 0.45 * Math.sin(clamp01((f - b(12) - 30) / 16) * Math.PI);
  // panel r2: the bow read at 4.5 percent change, so it leans twice as far with a higher hop
  const hopY = -28 * Math.sin(clamp01((f - b(12)) / 12) * Math.PI);
  // the grip's glint runs down the shaft on 'override'
  const run = clamp01((f - b(11)) / 22);
  const nod = Math.sin(clamp01((f - b(8)) / 10) * Math.PI);
  const lookUp = easeIO(f, b(7) + 4, 10) * (1 - easeIO(f, b(8) + 4, 10));
  const press = interpolate(f, [b(8), b(8) + 4, b(8) + 12], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ring = clamp01((f - b(8)) / 24);
  const handK = interpolate(f, [b(8) - 12, b(8), b(8) + 16, b(8) + 30], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const burst = clamp01((f - b(9) - 12) / 20);
  // panel r1: the chip rode on Tote and slid over CONSENT. It now holds one fixed slot in the glass's upper left for the shot.
  const chipX = 282, chipY = 626;
  // editor r1: the proof plate swaps in at the lever's rise (13.68 s) with ma-08's full wording and its source, held to the cut
  const T = [b(3) + 6, b(5), b(7), b(9)];
  const carry = ease(f, 0, 16);
  const tote = (
    <IdleFigure f={f} x={toteX} footY={groundY} h={350} seed={4} cues={[b(6), b(7), b(8), b(12)]} gain={1.4}>
      <Tote x={toteX} y={groundY + hopY} scale={1.5} f={f} body={C.plum} emotion="eager" satchelSwing={0.3 + 0.7 * roll + 1.6 * bow}
        lean={-0.45 * lookUp + 0.4 * nod + 2.4 * bow + 0.15 * p.acc + 0.12 * Math.sin(f / 11)} roll={roll * 640} flap={ease(f, b(6) + 4, 10)}
        armAngle={-30 + 38 * Math.sin(f / 8) - 40 * lookUp} grip={0.5 + 0.5 * Math.sin(f / 5)} />
    </IdleFigure>
  );
  return (
    <AbsoluteFill style={{backgroundColor: C.glass}}>
      <SVG>
        {/* from the lever's rise to the cut the world pushes in 6 percent (plates and chip stay put), so the shot's tail is never a frozen plate (panel r1) */}
        <g transform={`translate(540 1000) scale(${1 + 0.06 * easeIO(f, b(9), Math.max(30, p.dur - b(9)))}) translate(-540 -1000)`}>
        <GlassSky f={f} dx={truck} />
        <Horizon dy={-30 * easeIO(f, 0, p.dur)} dx={truck} ry={440 * (1 - easeIO(f, 20, 50))} sy={300 * (1 - easeIO(f, 6, 42))} />
        <GlassFloor y={groundY}><Fields y={fieldsY} p={ease(f, 0, 30)} f={f} /></GlassFloor>
        <Fields y={fieldsY} p={ease(f, 0, 30)} ticks={ease(f, b(7), 30)} f={f} />
        <HeldTravel f={f} x={70} y={fieldsY - 40} w={940} h={110} mode="runner" period={1.4} seed={3}
          path={[[90, fieldsY + 60], [990, fieldsY + 60]]} color="#BDF09A">
          <rect x={70} y={fieldsY - 40} width={940} height={110} fill="none" />
        </HeldTravel>
        {carry < 1 && <circle cx={lerp(540, 540, carry)} cy={lerp(1400, 820, carry)} r={lerp(260, 100, carry)} fill={C.verm} stroke={INK} strokeWidth={6} opacity={1 - carry} />}
        {[0, 1].map((k) => {
          const ph = ((f + k * 30) % 60) / 60;
          return f < b(8) ? <circle key={k} cx={540} cy={820} r={100 + ph * 220} fill="none" stroke={C.fern} strokeWidth={6} opacity={0.75 * (1 - ph)} /> : null;
        })}
        <g transform={`translate(540 ${820 + Math.sin(f / 9)}) scale(${(1 - 0.1 * press) * lerp(1.6, 1, carry)})`} opacity={carry}>
          <circle r={104} fill="#000" opacity={0.35} cy={10} />
          <circle r={100} fill={tones(C.fern).base} stroke={C.cream} strokeWidth={5} />
          <circle r={80} cx={-12} cy={-14} fill={tones(C.fern).key} opacity={0.35} />
          <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK}>CONSENT</text>
          {ring > 0 && ring < 1 && <circle r={100 + ring * 260} fill="none" stroke={C.fern} strokeWidth={5} opacity={1 - ring} />}
          <circle r={100 + 8 * Math.sin(f / 10)} fill="none" stroke={C.fern} strokeWidth={2} opacity={0.35} />
        </g>
        {f >= b(9) && (
          <g>
            <Lever x0={LX} y0={1180 + 420 * (1 - leverUp)} x1={LX} y1={720 + 420 * (1 - leverUp)} r={60}
              glint={ease(f, b(11), 10) * (1 - ease(f, b(11) + 20, 10))} />
            {run > 0 && run < 1 && (
              <g opacity={Math.sin(run * Math.PI)}>
                <rect x={LX - 7} y={lerp(770, 1110, run) - 34} width={14} height={68} rx={7} fill="#FFF6E8" opacity={0.85} />
                <path d={`M ${LX + 14} ${lerp(770, 1110, run) - 12} l 5 -14 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 Z`} fill="#FFF6E8" />
              </g>
            )}
            {burst > 0 && burst < 1 && Array.from({length: 9}, (_, i) => {
              const a = -Math.PI * (0.1 + 0.8 * (i / 8));
              return <path key={i} d="M 0 -8 L 7 6 L -7 6 Z" fill={C.kraft} stroke={INK} strokeWidth={2}
                transform={`translate(${LX + Math.cos(a) * 150 * burst} ${1150 + Math.sin(a) * 120 * burst + 80 * burst * burst}) rotate(${i * 40 + f * 8})`} opacity={1 - burst} />;
            })}
          </g>
        )}
        {toteIn > 0.01 && (
          <g opacity={toteIn} transform={`translate(${toteX} ${groundY}) scale(1 ${squash}) translate(${-toteX} ${-groundY})`}>
            <g mask={`url(#ep1228rmask${groundY})`}><g transform={`translate(0 ${2 * groundY}) scale(1 -1)`} opacity={0.16}>{tote}</g></g>
            {tote}
          </g>
        )}
        {handK > 0.01 && (
          <g transform={`translate(${220 * (1 - handK)} ${-220 * (1 - handK)})`}>
            {/* panel r1: the finger dropped in on a long sleeve from top centre across the plate. It now enters from the top right,
                forearm about 50 degrees off vertical, cuff cropped by the frame edge, clear of the plate */}
            {/* panel r2: the long slate sleeve read as an arm standing in the scene. A short light cuff now leaves by the right edge */}
            <Hand f={f} x={600} y={878} s={1.4} grip="point" angle={42} cues={[b(8)]} strength={0.5} skin="#C98E6A" sleeve="#CFC6B2" arm={420} />
          </g>
        )}
        </g>
        <Chip text="ASKED ABOUT, NO AWARD LISTED" x={chipX} y={chipY} p={ease(f, b(4))} dark />
        <Plate text="STATE RFI 02-107-26 · NOVEMBER 25TH, 2025" lines={['STATE RFI 02-107-26 · NOVEMBER 25TH, 2025']} y={500} size={32} p={plateSeq(f, T, 0)} />
        <Plate text="THE MYALASKA APP" lines={['THE MYALASKA APP']} y={500} size={40} p={plateSeq(f, T, 1)} />
        <Plate text="MULTI-STEP TRANSACTIONS ON YOUR BEHALF · STATE RFI" lines={['MULTI-STEP TRANSACTIONS', 'ON YOUR BEHALF · STATE RFI']} y={500} size={34} p={plateSeq(f, T, 2)} />
        <Plate text="HUMAN OVERSIGHT, OVERRIDE, CORRECTION · STATE RFI" lines={['HUMAN OVERSIGHT, OVERRIDE,', 'CORRECTION · STATE RFI']} y={500} size={34} p={plateSeq(f, T, 3)} />
        <GlassEdge />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S3 lever and name
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const knock = interpolate(f, [0, 5, 9, 14], [1.08, 0.97, 1.01, 1], {extrapolateRight: 'clamp'});
  const pull = interpolate(f, [b(13) + 18, b(13) + 26, b(13) + 34, b(13) + 48], [0, 1, -0.25, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // Gate 0B / editor r1: the tag shows only a narrow back, turns on 'name' and STOPS EDGE-ON, its face never shown before S4
  const turn = interpolate(f, [0, b(14), b(14) + 9, b(14) + 22], [0.66, 0.63, 0.56, 0.53], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const G = tones(C.graphite);
  const card = (x: number) => (
    <g>
      <rect x={x + 10} y={494} width={440} height={820} rx={10} fill="#000" opacity={0.35} />
      <rect x={x} y={480} width={440} height={820} rx={10} fill={C.cream} stroke={INK} strokeWidth={4} />
      <path d={`M ${x + 30} 1180 H ${x + 410}`} stroke="#CDBFA4" strokeWidth={3} />
      {[[x + 26, 506], [x + 414, 506]].map(([cx, cy], i) => (
        <g key={i}><circle cx={cx + 2} cy={cy + 3} r={9} fill="#000" opacity={0.3} /><circle cx={cx} cy={cy} r={9} fill={C.mustard} stroke={INK} strokeWidth={3} /></g>
      ))}
    </g>
  );
  const labA = 'A LEVER', labB = 'A NAME';
  return (
    <AbsoluteFill style={{backgroundColor: C.graphite}}>
      <SVG>
        <defs>
          <pattern id="ep1228grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 H 0 V 60" fill="none" stroke={G.key} strokeWidth={1} opacity={0.18} />
          </pattern>
        </defs>
        <HeldTravel f={f} x={0} y={0} w={W} h={1560} mode="sweep" period={2.6} seed={2}>
          <rect width={W} height={1560} fill={C.graphite} />
          <rect width={W} height={1560} fill="url(#ep1228grid)" />
        </HeldTravel>
        <g transform={`translate(540 890) scale(${knock}) translate(-540 -890)`}>
          {card(70)}
          {card(570)}
          <HeldProp f={f} px={290} py={1190} w={300} h={640} kind="rest" seed={3} sheen={0}>
            <g transform={`rotate(${-14 * pull} 290 1100)`}>
              <Lever x0={290} y0={1100} x1={290} y1={610} r={76} glint={ease(f, b(13) + 34, 6) * (1 - ease(f, b(13) + 44, 8))} />
            </g>
          </HeldProp>
          <path d="M 790 480 L 790 0" stroke={INK} strokeWidth={4} opacity={0.8} />
          <HeldProp f={f} px={790} py={560} w={400} h={360} kind="hang" seed={6} sheen={0}>
            <SignTag f={f} x={790} y={480} s={2.6} flip={turn} len={110} swing={0.25} />
          </HeldProp>
          <text x={290} y={1250} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={46} fill={INK}>{typed(labA, ease(f, b(13) + 6, 14))}</text>
          <text x={790} y={1250} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={46} fill={INK}>{typed(labB, ease(f, b(14), 12))}</text>
        </g>
        <rect x={0} y={1560} width={W} height={60} fill={tones(C.walnut).base} stroke={INK} strokeWidth={4} />
        <rect x={0} y={1560} width={W} height={12} fill={tones(C.walnut).key} opacity={0.5} />
        <rect x={0} y={1620} width={W} height={300} fill="#1F1922" />
        <rect x={60} y={1660} width={960} height={220} rx={10} fill={tones(C.walnut).shade} stroke={INK} strokeWidth={4} />
        <rect x={80} y={1676} width={920} height={20} rx={6} fill={tones(C.walnut).key} opacity={0.35} />
        <rect x={470} y={1750} width={140} height={34} rx={17} fill={C.mustard} stroke={INK} strokeWidth={4} />
        <g transform={`translate(${200 + 6 * Math.sin(f / 7)} 1548)`}>
          <ellipse cx={150} cy={14} rx={170} ry={8} fill="#000" opacity={0.35} />
          <rect x={0} y={-14} width={300} height={24} rx={12} fill={C.mustard} stroke={INK} strokeWidth={4} />
          <path d="M 300 -14 L 346 -2 L 300 10 Z" fill="#E7C9A0" stroke={INK} strokeWidth={3} />
        </g>
        <g transform="translate(760 1530)">
          <ellipse cx={60} cy={30} rx={80} ry={8} fill="#000" opacity={0.35} />
          <rect x={0} y={0} width={120} height={30} rx={4} fill={C.snow} stroke={INK} strokeWidth={4} />
          <rect x={0} y={0} width={40} height={30} rx={4} fill={C.sim} stroke={INK} strokeWidth={4} />
        </g>
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S4 the glance (signature)
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const groundY = 1225;
  const rise = easeIO(f, b(16) - 39, 39);
  // panel r1: a 90 px truck pushed Tote off the right edge. The rise keeps its 150 px lift and trucks only 30.
  // after the rise lands the camera keeps settling up the shaft (40 px), so the hold before the pen is never still
  const settle = clamp01((f - b(16)) / Math.max(30, p.dur - b(16)));
  const camY = lerp(0, 150, rise) + 40 * settle, camX = lerp(0, 30, rise);
  // panel r1: the tag no longer hangs edge-on as a squashed sliver. It turns its blank back slowly through the rise and passes edge-on
  // only at the flip, so the squashed face never holds
  const flip = interpolate(f, [0, b(16) - 2, b(16) + 10], [0.82, 0.52, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pen = b(17);
  const penY = interpolate(f, [pen - 6, pen + 6, pen + 14, pen + 22, pen + 34], [560, 984, 976, 988, 760], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shrug = Math.sin(clamp01((f - pen - 14) / 10) * Math.PI) * 14;
  const brk = ease(f, b(18), 24);
  const glance = easeIO(f, 2, 10);
  return (
    <AbsoluteFill style={{backgroundColor: C.glass}}>
      <SVG>
        {/* panel r2: the pedestal and Tote's wheels sat behind the caption band. The world sits 120 px higher so they clear y1320 */}
        <g transform={`translate(${camX} ${camY - 120})`}>
          <GlassSky f={f} />
          <Horizon dy={-60} />
          {/* the fern row sits 70 px left so Tote parks at FINISH inside the safe area */}
          <GlassFloor y={groundY}><g transform="translate(-70 0)"><Fields y={1080} f={f} flag={1} /></g></GlassFloor>
          <g transform="translate(-70 0)"><Fields y={1080} ticks={1} f={f} flag={1} /></g>
          <Lever x0={560} y0={1180} x1={380} y1={680} r={70} glint={ease(f, b(16), 6) * (1 - ease(f, b(16) + 16, 8))} />
          {/* the tag's string in a light rim, so the tag never floats on the dark glass (flow r1) */}
          <path d="M 380 744 Q 386 800 380 856" stroke="#CFC6DA" strokeWidth={4} fill="none" opacity={0.85} />
          <HeldProp f={f} px={380} py={750} w={300} h={240} kind="hang" seed={8} sheen={0}>
            <SignTag f={f} x={380} y={750} flip={flip} len={60} s={1.7} />
          </HeldProp>
          {f >= pen - 6 && <g transform={`rotate(${shrug} 552 ${penY})`}><ReviewPen x={552} y={penY} f={f} angle={40} uncap={1} post={1} />{/* cap posted on its back, never a second floating pen (flow r1) */}</g>}
          <IdleFigure f={f} x={795} footY={groundY} h={350} seed={9} cues={[b(15), b(16), b(18)]} gain={1.4}>
            <Tote x={795} y={groundY} scale={1.5} f={f} body={C.plum} emotion="puzzled" look={1.5 * glance} lean={-0.3 * glance + 0.1 * p.acc}
              antennaDroop={0.7 * glance} armAngle={-10} grip={0.2} />
          </IdleFigure>
          {/* panel r1 hard blocker: its own label was printed across the first pill and the bracket ran through Tote. No label (the
              stacked cream plate carries the words), and it stops at the fourth pill, short of Tote */}
          {brk > 0 && <Unnamed d={`M 0 0 L ${650 * brk} 0 L ${650 * brk} 120 L 0 120 Z`} label="" f={f} x={14} y={1020} color={C.cream} wide={650} tall={120} />}
        </g>
        <Plate text="WHO SIGNS OFF? NOT SAID · PER THE STATE RFI" lines={['WHO SIGNS OFF? NOT SAID', 'PER THE STATE RFI']} y={500} size={38} p={f >= b(16) ? ease(f, b(16)) : 0} />
        <Plate text="WHICH TRANSACTIONS? NOT SAID" lines={['WHICH TRANSACTIONS? NOT SAID']} y={640} size={38} p={f >= b(17) - 4 ? ease(f, b(17) - 4, 10) : 0} />{/* complete about 1.3 s before the cut (flow r1) */}
        <GlassEdge />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S5 it's a model on a request
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  // the 0.6 s pull lands, then a slow 6 percent push-in keeps the overhead alive through 'Fair point' (panel r1)
  const pull = 1.3 - 0.3 * easeIO(f, 3, 18) + 0.06 * clamp01((f - 21) / Math.max(30, p.dur - 21));
  const tagFlip0 = interpolate(f, [b(20) - 4, b(20) + 20], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  // the AMENDMENT 1 sheet slides up off the desk's near edge onto the cork in one steady travel and snaps in as the line ends,
  // knocking the RFI sheet above it and setting the kraft tag below turning
  const slideEnd = Math.min(p.dur - 10, b(21) + 44);
  const slide = interpolate(f, [b(21) - 8, slideEnd], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const snap = interpolate(f, [slideEnd, slideEnd + 3, slideEnd + 6, slideEnd + 9], [1, 1.07, 0.97, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const knock = f > slideEnd ? Math.sin((f - slideEnd) / 3) * 8 * Math.exp(-(f - slideEnd) / 14) : 0;
  const amend = f >= b(21) - 8 ? snap : 0;
  const glint = ease(f, p.dur - 12, 6);
  const tagFlip = f > slideEnd ? spinFlip(Math.PI * 2 * (1 - Math.exp(-(f - slideEnd) / 10))) : tagFlip0;
  const Wd = tones(C.walnut);
  const hx = lerp(150, 560, clamp01(f / Math.max(1, p.dur - 20)));
  return (
    <AbsoluteFill style={{backgroundColor: C.walnut}}>
      <SVG>
        <g transform={`translate(360 880) scale(${pull}) translate(-360 -880)`}>
          <HeldTravel f={f} x={-40} y={0} w={1160} h={1920} mode="shadow" period={3.2} seed={7}>
          <g>
          {Array.from({length: 26}, (_, i) => (
            <path key={i} d={`M -40 ${i * 78 + 10} C 300 ${i * 78 + 30 * Math.sin(i)} 700 ${i * 78 - 24 * Math.cos(i)} 1120 ${i * 78 + 14}`}
              stroke={i % 3 ? Wd.shade : Wd.key} strokeWidth={i % 4 ? 3 : 6} fill="none" opacity={0.45} />
          ))}
          </g>
          </HeldTravel>
          <ellipse cx={360 + 260 * Math.sin(f / 22)} cy={860 + 120 * Math.cos(f / 27)} rx={460} ry={380} fill="#FFD9A0" opacity={0.22} />
          <HeldProp f={f} px={350} py={1160} w={560} h={580} kind="rest" seed={11} sheen={0}>
            <g>
              <rect x={84} y={596} width={560} height={580} fill="#000" opacity={0.35} />
              <rect x={70} y={580} width={560} height={580} fill={C.cream} stroke={INK} strokeWidth={3} />
              {/* editor r1: an RFI-numbered sheet carrying a SIGNED OFF BY field read as the RFI having a sign-off line (it has none,
                  ma-09). The sheet is an unlabelled sketch of what was asked about: no header, no field label, one bare rule */}
              <path d="M 100 628 H 330 M 100 646 H 260" stroke="#CDBFA4" strokeWidth={4} />
              <Simulated d="M 100 820 L 180 740 L 250 790 L 330 700 L 410 770 L 490 710 L 600 820 M 110 830 L 130 790 L 150 830 M 160 830 L 180 780 L 200 830 M 520 830 L 540 790 L 560 830 M 130 930 H 590 M 150 900 h 60 v 30 h -60 Z M 250 900 h 60 v 30 h -60 Z M 350 900 h 60 v 30 h -60 Z M 450 900 h 60 v 30 h -60 Z M 220 990 L 270 880 M 258 880 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0"
                fidelity={0.7} f={f} color={C.sim} strokeWidth={2.6} />
              <Simulated d={`M ${hx - 28} 990 h 56 v -40 h -56 Z M ${hx - 24} 994 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 M ${hx + 8} 994 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0`}
                fidelity={0.7} f={f} color={C.sim} strokeWidth={2.6} />
              <path d="M 170 1060 L 570 1060" stroke={INK} strokeWidth={5} />
              <path d="M 170 1060 L 570 1060" stroke="#FFF6E8" strokeWidth={3} opacity={glint * (0.5 + 0.5 * Math.sin(f / 2))} />
            </g>
          </HeldProp>
          <rect x={676} y={590} width={360} height={620} rx={8} fill="#000" opacity={0.35} />
          <rect x={666} y={580} width={360} height={620} rx={8} fill={tones(C.cork).base} stroke={INK} strokeWidth={4} />
          {Array.from({length: 40}, (_, i) => <circle key={i} cx={680 + ((i * 89) % 330)} cy={600 + ((i * 53) % 580)} r={2.5} fill={tones(C.cork).shade} opacity={0.7} />)}
          <g transform={`rotate(${knock} 846 624)`}>
          <rect x={700} y={612} width={292} height={190} fill={C.cream} stroke={INK} strokeWidth={3} />
          <text x={846} y={700} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} fill={INK}>RFI</text>
          <path d="M 730 730 H 962 M 730 756 H 930" stroke="#CDBFA4" strokeWidth={4} />
          </g>
          <circle cx={846} cy={624} r={8} fill={C.verm} stroke={INK} strokeWidth={2.5} />
          {f >= b(21) - 8 && (
            <g transform={`translate(${-580 * (1 - slide)} ${150 * (1 - slide)}) rotate(${-14 * (1 - slide)} 846 920) translate(846 920) scale(${amend}) translate(-846 -920)`}>
              <rect x={706} y={834} width={292} height={190} fill="#000" opacity={0.3} />
              <rect x={700} y={826} width={292} height={190} fill={C.cream} stroke={INK} strokeWidth={3} />
              <text x={846} y={914} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>AMENDMENT 1</text>
              <path d="M 730 944 H 962 M 730 970 H 900" stroke="#CDBFA4" strokeWidth={4} />
              <circle cx={846} cy={838} r={8} fill={C.verm} stroke={INK} strokeWidth={2.5} />
            </g>
          )}
          {/* Gate 0D / panel r1: the kraft tag hangs from the sheet's lower edge (x200 to 520, y1140 to 1320), not off the cork,
              and settles with a decaying pendulum after it swings round */}
          <circle cx={360} cy={1150} r={7} fill={C.mustard} stroke={INK} strokeWidth={2.5} />
          {f >= b(20) - 10 && (
            <HeldProp f={f} px={360} py={1150} w={330} h={170} kind="hang" seed={12} sheen={0}>
              <g transform={`rotate(${f >= b(20) ? 5 * Math.sin((f - b(20)) / 6) * Math.exp(-(f - b(20)) / 70) : 0} 360 1150)`}>
                <LotTag f={f} x={360} y={1150} s={1.3} rows={['NO OBLIGATION', 'TO BUY']} flip={tagFlip} len={16} swing={0.7} seed={5} />
              </g>
            </HeldProp>
          )}
          <g transform="rotate(-8 520 1660)">
            <ellipse cx={530} cy={1676} rx={300} ry={18} fill="#000" opacity={0.3} />
            <rect x={240} y={1640} width={560} height={28} rx={14} fill={C.mustard} stroke={INK} strokeWidth={4} />
            <path d="M 800 1640 L 860 1654 L 800 1668 Z" fill="#E7C9A0" stroke={INK} strokeWidth={3} />
            <rect x={240} y={1646} width={560} height={6} fill="#F2CF7A" opacity={0.7} />
          </g>
          <g transform="translate(860 1700)">
            <ellipse cx={14} cy={18} rx={120} ry={112} fill="#000" opacity={0.3} />
            <rect x={80} y={-26} width={70} height={52} rx={22} fill="none" stroke={INK} strokeWidth={16} />
            <rect x={80} y={-26} width={70} height={52} rx={22} fill="none" stroke={C.cream} strokeWidth={9} />
            <circle r={104} fill={C.cream} stroke={INK} strokeWidth={5} />
            <circle r={84} fill="#5B3A22" stroke={INK} strokeWidth={3} />
            <ellipse cx={-24 + 10 * Math.sin(f / 20)} cy={-26} rx={30} ry={12} fill="#8A5E3C" opacity={0.6} />
            {[0, 1, 2].map((k) => <path key={k} d={`M ${-30 + k * 30} ${-110 - ((f * 1.6 + k * 30) % 90)} q 14 -20 0 -40`} stroke="#FFFFFF" strokeWidth={5} fill="none" opacity={0.35 * (1 - ((f * 1.6 + k * 30) % 90) / 90)} />)}
          </g>
        </g>
        <Plate text="NOTICE PAGE LISTS NO BID OR AWARD · PER STATE PUBLIC NOTICES" lines={['NOTICE PAGE LISTS NO BID OR AWARD', 'PER STATE PUBLIC NOTICES']} y={500} size={32} p={f >= b(21) ? ease(f, b(21)) : 0} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S6 the name line (button)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const end = p.end ?? p.dur;
  const rise = easeIO(f, b(27), 60);
  // panel r1: the grip sat cut off by the top edge through the open. It now opens fully in frame (centre y170), and the string
  // starts 65 px shorter so the tag and the card hold the same screen place as before
  const camY = lerp(-160, 340, rise);
  // the string reels up with the rise, so the blank tag and the column's card hold their place on screen while the grip comes down into frame:
  // the end frame is frame one (the grip with its short tag) with the card beside it and the dashed hand closing
  const tagLen = lerp(320, 80, rise);
  // the card drops in from above the frame on its own string and lands with one bounce (a travel, not a pop)
  const card = f >= b(22) + 2 ? 1 : 0;
  const drop = interpolate(f, [b(22) + 2, b(22) + 20, b(22) + 25, b(22) + 30], [-1300, 14, -5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const clip = ease(f, b(26), 10);
  const handIn = f >= b(23) - 8 ? 1 : 0;
  const close = f >= b(25) ? 1 : 0;
  const notch = interpolate(f, [b(24), b(24) + 4, b(24) + 10, b(24) + 18], [0, 26, 15, 18], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const gx = 440, gy = 330 + notch;
  // authoring keys (Ep1228Ids): 26 clip, 23 hand drifts in, 27 rise, 24 detent notch, 25 hand closes
  // the dashed hand descends the whole of line 6 from above the frame to beside the card (one long monotonic travel),
  // leads the rise up the string, lunges at the grip on the notch and stops short, eases back, then closes on it
  const desc = interpolate(f, [b(23) - 8, b(27) - 1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lead = interpolate(f, [b(27), b(24) - 2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const lunge = interpolate(f, [b(24) - 2, b(24) + 8, b(24) + 14, b(25) - 14, b(25)], [0, 1, 1, 0.2, 1.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  // it comes down the right side, clear of the grip it must not touch until 'didn't'
  // panel r2: it was cut by the top right edge, so it enters fully in frame and searches from there
  const dx0 = lerp(690, 620, desc), dy0 = lerp(250, 640, desc) + 2 * Math.sin(f / 7);
  // the descending hand rocks as it searches (a held figure, never a slide)
  const hRot = f < b(27) ? lerp(-14, 0, desc) + 9 * Math.sin(f / 8) * (1 - desc * 0.3) : 0;
  const HS = 1.35, hx1 = gx - 170 + 150, hy1 = gy - 220 + 90;
  const hxW = lerp(dx0, hx1, lead) - (f >= b(25) ? 150 : 94 * lunge);
  const hyW = lerp(dy0, hy1, lead) - (f >= b(25) ? 90 : 56 * lunge);
  const kick = f >= b(24) ? 6 * Math.sin((f - b(24)) / 6) * Math.exp(-(f - b(24)) / 40) : 0;
  const tail = Math.max(0, f - end);
  const TS6 = [b(26), b(25)];
  return (
    <AbsoluteFill style={{backgroundColor: C.void}}>
      <SVG>
        <VoidGround f={f} warm={rise} />
        {/* while the hand searches the camera drifts 36 px and gives it back on the rise, so line 6 is never a held card */}
        <g transform={`translate(${-36 * desc * (1 - rise)} ${camY + tail * 0.4})`}>
          {f >= b(25) && [0, 1, 2].map((k) => {
            // the bell on the close: soft rings travel out from the grip and keep the held close alive to the last frame.
            // Drawn FIRST, behind the lever, the tag, the card and the SIGNER label, so they never cross type (panel r1)
            const ph = ((f - b(25) + k * 18) % 54) / 54;
            return <circle key={k} cx={gx} cy={gy} r={96 + ph * 420} fill="none" stroke={C.verm} strokeWidth={16} opacity={0.7 * (1 - ph)} />;
          })}
          <Lever x0={280} y0={1830} x1={gx} y1={gy} r={84} pedestal glint={ease(f, b(24), 6) * (1 - ease(f, b(24) + 18, 10))} />
          <HeldProp f={f} px={gx} py={gy + 60} w={480} h={760} kind="hang" seed={13} sheen={0}>
            <g transform={`rotate(${kick + (f >= b(25) ? 9 * Math.sin((f - b(25)) / 6) * Math.exp(-(f - b(25)) / 120) : 0)} ${gx} ${gy + 60})`}>
              <SignTag f={f} x={gx} y={gy + 60} len={tagLen} s={2.1} swing={1.0} seed={2.14} />
            </g>
          </HeldProp>
          {card > 0.01 && (
            <HeldProp f={f} px={860} py={1150} w={300} h={300} kind="hang" seed={14} sheen={0}>
              <g transform={`translate(40 ${390 + drop + (tagLen - 385) * 2.1}) rotate(${f >= b(23) ? 6 * Math.sin((f - b(23)) / 14) * Math.exp(-(f - b(23)) / 260) : 0} 860 640)`}>
                <path d={`M 860 ${760 - 1200 + 1080 * clip} L 860 760`} stroke={INK} strokeWidth={3} />
                <rect x={724} y={782} width={300} height={300} rx={6} fill="#000" opacity={0.28} />
                <rect x={710} y={760} width={300} height={300} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
                <rect x={712} y={762} width={296} height={26} rx={4} fill={C.mustard} />
                <rect x={846} y={746} width={28} height={30} rx={4} fill="#9AA0A8" stroke={INK} strokeWidth={3} opacity={clip} />
                <text x={860} y={824} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>OPINION</text>
                {['"A NAMED', 'HUMAN BEING', 'WHO APPROVED IT"'].map((l, i) => (
                  <text key={i} x={860} y={890 + i * 52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={27} fill={INK}>{typed(l, ease(f, b(26) + 4 + i * 9, 10))}</text>
                ))}
              </g>
            </HeldProp>
          )}
          <HeldTravel f={f} x={gx - 100} y={gy - 100} w={200} h={200} mode="sweep" period={1.6} seed={15}>
            <circle cx={gx} cy={gy} r={84} fill={C.verm} opacity={0.01} />
          </HeldTravel>
          <HeldTravel f={f} x={gx - 30} y={gy + 40} w={260} h={860} mode="runner" period={1.1} seed={16} color="#FFF3D6"
            path={[[gx, gy + 60], [gx + 120, gy + 60 + tagLen * 2.1 * 0.98]]}>
            <rect x={gx - 30} y={gy + 40} width={260} height={860} fill="none" />
          </HeldTravel>
          {handIn > 0.01 && (
            <g transform={`rotate(${hRot} ${hxW + 180} ${hyW + 175})`}>
              {/* the signer's cast shadow on the void: an absent hand that still throws a shape */}
              {/* registered to the outline at a short 14/16 px offset (panel r1: offset 40/70 read as a second hand) */}
              <path d={close ? HAND_FIST : HAND_OPEN} transform={`translate(${hxW + 14} ${hyW + 16}) scale(${HS})`} fill={INK} opacity={0.12} />
              <SignerOutline f={f} x={hxW} y={hyW} s={HS} closed={close} />
            </g>
          )}
        </g>
        <Plate claim="ma-19" lines={['GLEB TSIPURSKY, OPINION', 'ALASKA WATCHMAN · DECEMBER 28TH']} y={1240} size={30} tone="ink" p={plateSeq(f, TS6, 0)} />
        <Plate text="NOT SAID · PER THE STATE RFI" lines={['NOT SAID · PER THE STATE RFI']} y={1240} size={38} tone="ink" p={plateSeq(f, TS6, 1)} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== EPISODE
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

export const ep1228Schema = z.object({
  captions: captions.default([]),
  scenes: z.array(z.object({from: z.number(), dur: z.number()})).optional(),
  total: z.number().optional(),
  beats: z.array(z.object({id: z.number(), at: z.number(), label: z.string()})).optional(),
  kicks: z.array(z.number()).optional(),
  mouth: z.array(z.number()).optional(),
  accents: z.array(z.object({frame: z.number(), word: z.string(), energy: z.number().optional(), lineIdx: z.number().optional()})).optional(),
  credits: z.object({music: z.string(), sources: z.array(z.string()), site: z.string(), seconds: z.number(), frames: z.number()}).optional(),
});
type Props = z.infer<typeof ep1228Schema>;

const FontStyles = () => (
  <style>{`@font-face{font-family:Fraunces;src:url('${staticFile('fonts/Fraunces-Var.ttf')}') format('truetype');font-weight:100 900;font-display:block;}@font-face{font-family:'JetBrains Mono';src:url('${staticFile('fonts/JetBrainsMono-Bold.ttf')}') format('truetype');font-weight:700 800;font-display:block;}`}</style>
);

export const Ep1228: React.FC<Props> = ({captions: cues = [], scenes, beats, kicks = [], credits, mouth = [], accents = []}) => {
  const starts = [0, 5.17, 20.37, 24.13, 28.33, 35.77, 48.4].map((x) => Math.round(x * 30));
  const slots = scenes ?? starts.slice(0, -1).map((from, i) => ({from, dur: starts[i + 1] - from}));
  const end = slots[slots.length - 1].from + slots[slots.length - 1].dur;
  const bs = beats ?? [];
  const last = slots[slots.length - 1];
  return (
    <VoiceProvider data={{fps: 30, mouth, accents}}>
      <AbsoluteFill style={{backgroundColor: C.void}}>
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
