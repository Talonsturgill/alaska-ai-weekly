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
import {IDS} from './Ep1228Ids';

// Override Asked. Signer Not Named., 2026-12-28. ROUGH CUT (Phase 5 step 3a): every shot present at the voice's timing,
// blocked staging from the shelf, zero polish. Worlds: A cream void (S1, S6), B inside the phone glass (S2, S4),
// C plum graphite specimen board (S3), D overhead walnut desk (S5). Vermilion is the OVERRIDE grip and word only.
// Two line grammars: Unnamed (dashed, crawling) = NOT SAID about the sign-off, Simulated hairline = ASKED ABOUT, NOT BUILT.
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

type SP = {f: number; from: number; dur: number; b: (id: number) => number; kicks: number[]; bt: (id: number) => number; acc: number; end?: number};
type SceneProps = {p: SP};

const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

// ================================================================== SHARED
/** THE PLATE, sized to its string by arithmetic. 'ink' = ink plate with cream type (on the void),
 *  'cream' = cream plate with ink type (on the dark worlds): opposite-value plates. */
const Plate: React.FC<{lines: string[]; x?: number; y: number; size?: number; p?: number; tone?: 'ink' | 'cream'}> =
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
          <rect x={-90} y={-30} width={180} height={90} rx={8} fill={K.base} stroke={INK} strokeWidth={5} />
          <rect x={-84} y={-26} width={168} height={22} rx={6} fill={K.key} opacity={0.7} />
        </g>
      )}
      <g transform={`translate(${x0} ${y0}) rotate(${ang})`}>
        <rect x={0} y={-r * 0.16} width={len} height={r * 0.32} rx={r * 0.16} fill={S.base} stroke={INK} strokeWidth={5} />
        <rect x={6} y={-r * 0.12} width={len - 12} height={r * 0.09} rx={4} fill={S.key} opacity={0.8} />
      </g>
      <g transform={`translate(${x1} ${y1})`}>
        <circle r={r} fill={V.base} stroke={INK} strokeWidth={6} />
        <circle r={r * 0.72} cx={-r * 0.12} cy={-r * 0.14} fill={V.key} opacity={0.55} />
        <circle r={r * 0.22} cx={-r * 0.34} cy={-r * 0.38} fill="#FFE9DE" opacity={0.75} />
        {glint > 0.01 && <path d={`M ${r * 0.3} ${-r * 0.7} l 8 -22 l 8 22 l 22 8 l -22 8 l -8 22 l -8 -22 l -22 -8 Z`} fill="#FFF6E8" opacity={clamp01(glint)} />}
      </g>
    </g>
  );
};

/** the open dashed SIGNER hand outline (Unnamed): palm, four fingers and a thumb in local coords about 240 x 260. */
const HAND_OPEN = 'M 60 260 L 50 150 L 20 70 Q 14 50 32 46 Q 48 44 56 66 L 80 130 L 74 30 Q 74 10 94 10 Q 112 10 114 30 L 120 120 L 132 18 Q 134 0 154 2 Q 172 6 170 26 L 162 124 L 186 46 Q 192 28 210 32 Q 226 38 222 58 L 196 160 L 236 120 Q 252 106 264 120 Q 272 134 258 150 L 190 250 Z';
const HAND_CLOSED = 'M 60 260 L 48 160 Q 40 110 70 96 Q 100 80 130 86 Q 170 80 200 96 Q 236 116 228 150 L 214 190 Q 226 210 210 232 L 190 260 Z';
const SignerHand: React.FC<{f: number; x: number; y: number; s?: number; closed?: number}> = ({f, x, y, s = 1, closed = 0}) => (
  <Unnamed d={closed > 0.5 ? HAND_CLOSED : HAND_OPEN} label="SIGNER" f={f} x={x} y={y} scale={s} color={INK} wide={270} tall={262} labelSize={24} />
);

/** the mustard tag: the shelf LotTag with the blank SIGNED OFF BY line (sig). flip 0 = face, 0.5 = edge-on. */
const SignTag: React.FC<{f: number; x: number; y: number; s?: number; flip?: number; len?: number; swing?: number}> =
({f, x, y, s = 1.6, flip = 0, len = 90, swing = 0.6}) => (
  <LotTag f={f} x={x} y={y} s={s} rows={['SIGNED OFF BY']} sig flip={flip} len={len} swing={swing} seed={3} />
);

const Chip: React.FC<{text: string; x: number; y: number; p?: number; dark?: boolean}> = ({text, x, y, p = 1, dark = false}) => {
  const w = monoW(text, 24) + 36;
  if (p <= 0.01) return null;
  return (
    <g opacity={clamp01(p * 1.5)} transform={`translate(${x} ${y - 30 * (1 - clamp01(p))})`}>
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill={dark ? 'none' : C.cream} stroke={dark ? C.sim : INK} strokeWidth={dark ? 2.2 : 2} />
      <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={dark ? C.sim : INK}>{text}</text>
    </g>
  );
};

/** the glass world horizon: violet-grey paper-cut Chugach and spruce rows. */
const Horizon: React.FC<{dy?: number}> = ({dy = 0}) => {
  const ridge = 'M -40 640 L 120 470 L 220 540 L 360 380 L 470 500 L 600 350 L 720 480 L 860 400 L 1000 520 L 1120 450 L 1120 760 L -40 760 Z';
  const spruce = Array.from({length: 14}, (_, i) => {
    const x = -20 + i * 82, h = 120 + ((i * 37) % 60);
    return `M ${x} 780 L ${x + 30} ${780 - h} L ${x + 60} 780 Z`;
  }).join(' ');
  return (
    <g transform={`translate(0 ${dy})`}>
      <path d={ridge} fill={C.hz2} stroke="#45405A" strokeWidth={3} />
      <path d="M 300 420 L 360 380 L 410 430 M 560 380 L 600 350 L 650 395" stroke={C.snow} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={spruce} fill={C.hz1} stroke="#2E2A38" strokeWidth={2} />
      <rect x={-40} y={778} width={1160} height={1200} fill={C.glass} />
    </g>
  );
};

/** fern form-field pills along the path; ticks are pencil-dashed proposed steps that never go solid. */
const FIELD_X = [150, 330, 510, 690, 870];
const Fields: React.FC<{y: number; p?: number; ticks?: number}> = ({y, p = 1, ticks = 0}) => {
  const F = tones(C.fern);
  return (
    <g>
      {FIELD_X.map((x, i) => {
        const k = clamp01(p * 5 - i);
        return (
          <g key={i} opacity={k} transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * k})`}>
            <rect x={-74} y={-26} width={148} height={52} rx={26} fill={F.base} stroke={C.cream} strokeWidth={3} />
            <rect x={-64} y={-20} width={128} height={14} rx={7} fill={F.key} opacity={0.6} />
            {ticks > 0.01 && <path d="M -18 0 L -4 14 L 22 -14" stroke={C.cream} strokeWidth={4} strokeDasharray="6 6" fill="none" opacity={clamp01(ticks * 5 - i)} />}
          </g>
        );
      })}
    </g>
  );
};

const GlassEdge: React.FC = () => (
  <rect x={14} y={14} width={1052} height={1892} rx={48} fill="none" stroke="#3A3546" strokeWidth={6} opacity={0.8} />
);

// ================================================================== S1 the empty grip
const S1: React.FC<SceneProps> = ({p}) => {
  const {f} = p;
  const cam = 1 + 0.04 * easeIO(f, 0, p.dur);
  const spin = interpolate(f, [0, 30], [0.5, 0], {extrapolateRight: 'clamp'});
  const pen = p.b(2);
  const penY = interpolate(f, [pen, pen + 12, pen + 22, pen + 40], [600, 990, 985, 760], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{backgroundColor: C.void}}>
      <SVG>
        <g transform={`translate(540 960) scale(${cam}) translate(-540 -960)`}>
          <Lever x0={380} y0={1560} x1={560} y1={760} r={80} pedestal={false} />
          <SignTag f={f} x={560} y={830} flip={spin} />
          <g opacity={0.6 + 0.4 * Math.abs(Math.sin(f / 4))}><SignerHand f={f} x={160} y={620} s={0.9} /></g>
          {f >= pen && <ReviewPen x={720} y={penY} f={f} angle={28} uncap={1} />}
        </g>
        <text x={540} y={500} textAnchor="middle" fontFamily="Fraunces" fontWeight={800} fontSize={72} fill={INK}>OVERRIDE ASKED.</text>
        <text x={540} y={590} textAnchor="middle" fontFamily="Fraunces" fontWeight={800} fontSize={72} fill={C.verm}>SIGNER NOT NAMED</text>
        <Chip text="STATE RFI 02-107-26" x={540} y={1250} p={ease(f, 6)} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S2 inside the app the state asked about
const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const fieldsY = 1080;
  const toteIn = ease(f, b(6), 14);
  const roll = easeIO(f, b(8) + 6, 120);
  const toteX = lerp(170, 820, roll);
  const leverUp = ease(f, b(9), 22);
  const bow = Math.sin(clamp01((f - b(12)) / 18) * Math.PI) * 14;
  const consentDown = interpolate(f, [b(8), b(8) + 4, b(8) + 12], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ring = clamp01((f - b(8)) / 24);
  const plate = f >= b(12) ? ['HUMAN OVERSIGHT, OVERRIDE, CORRECTION'] : f >= b(11) ? ['HUMAN OVERSIGHT, OVERRIDE'] : ['HUMAN OVERSIGHT'];
  return (
    <AbsoluteFill style={{backgroundColor: C.glass}}>
      <SVG>
        <Horizon dy={-40 * easeIO(f, 0, p.dur)} />
        <Fields y={fieldsY} p={ease(f, 0, 30)} ticks={ease(f, b(7), 30)} />
        <g transform={`translate(860 340) scale(${1 - 0.12 * consentDown})`}>
          <circle r={70} fill={tones(C.fern).base} stroke={C.cream} strokeWidth={4} />
          <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>CONSENT</text>
          {ring > 0 && ring < 1 && <circle r={70 + ring * 160} fill="none" stroke={C.fern} strokeWidth={4} opacity={1 - ring} />}
        </g>
        {f >= b(8) - 10 && f < b(8) + 20 && (
          <g transform={`translate(${1000 - 60 * ease(f, b(8) - 10, 10)} ${180 + 100 * ease(f, b(8) - 10, 10)}) rotate(-35)`}>
            <rect x={-34} y={-200} width={68} height={240} rx={34} fill="#D9B79A" stroke={INK} strokeWidth={5} />
          </g>
        )}
        {f >= b(9) && <Lever x0={300} y0={1300 + 400 * (1 - leverUp)} x1={300} y1={760 + 400 * (1 - leverUp)} r={56} glint={ease(f, b(11), 10) * (1 - ease(f, b(11) + 20, 10))} />}
        {toteIn > 0.01 && (
          <g opacity={toteIn}>
            <Tote x={toteX} y={fieldsY - 40 + 60 * (1 - toteIn)} scale={1.1} f={f} lean={bow} roll={roll * 40} emotion="eager" satchelSwing={0.5} />
          </g>
        )}
        <Chip text="ASKED ABOUT, NOT BUILT" x={300} y={250} p={ease(f, b(4))} dark />
        <Plate lines={['STATE RFI 02-107-26 · NOVEMBER 25TH, 2025']} y={470} size={32} p={ease(f, b(3) + 6)} />
        {f >= b(5) && f < b(7) && <Plate lines={['THE MYALASKA APP']} y={560} size={40} p={ease(f, b(5))} />}
        {f >= b(7) && f < b(10) && <Plate lines={['MULTI-STEP TRANSACTIONS', 'ON YOUR BEHALF · STATE RFI']} y={1220} size={34} p={ease(f, b(7))} />}
        {f >= b(10) && <Plate lines={plate} y={1220} size={32} p={ease(f, b(10))} />}
        <GlassEdge />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S3 lever and name
const S3: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const knock = ease(f, 0, 10);
  const pull = interpolate(f, [b(13) + 20, b(13) + 28, b(13) + 44], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const turn = interpolate(f, [b(14), b(14) + 8, b(14) + 20], [0.5, 0.42, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: C.graphite}}>
      <SVG>
        {[[60, 'A LEVER', b(13) + 10], [560, 'A NAME', b(14)]].map(([x, lab, at], i) => (
          <g key={i} transform={`translate(${x as number} ${420 - 30 * (1 - knock)})`} opacity={knock}>
            <rect x={8} y={12} width={460} height={900} rx={10} fill="#000" opacity={0.3} />
            <rect width={460} height={900} rx={10} fill={C.cream} stroke={INK} strokeWidth={4} />
            <text x={230} y={850} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={44} fill={INK}
              opacity={ease(f, at as number, 10)}>{lab as string}</text>
          </g>
        ))}
        <Lever x0={290} y0={1160 - 60} x1={290 - 30 * pull} y1={560 + 40 * pull} r={60} />
        <SignTag f={f} x={790} y={420} flip={turn} len={180} swing={0.2} />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S4 the glance (signature)
const S4: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const rise = easeIO(f, b(16) - 39, 39);
  const camY = lerp(0, 260, rise), camX = lerp(0, 120, rise);
  const flip = interpolate(f, [b(16), b(16) + 10], [0.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pen = b(17);
  const penY = interpolate(f, [pen, pen + 10, pen + 18, pen + 34], [700, 1140, 1130, 900], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const brk = ease(f, b(18), 24);
  return (
    <AbsoluteFill style={{backgroundColor: C.glass}}>
      <SVG>
        <g transform={`translate(${camX} ${camY})`}>
          <Horizon dy={-60} />
          <Fields y={1200} ticks={1} />
          <Lever x0={620} y0={1560} x1={360} y1={720} r={70} />
          <SignTag f={f} x={360} y={790} flip={flip} len={80} />
          {f >= pen && <ReviewPen x={420} y={penY} f={f} angle={24} uncap={1} />}
          <g transform="translate(0 0)"><Tote x={820} y={1160} scale={1.1} f={f} facing={-1} emotion="puzzled" /></g>
          {brk > 0 && <Unnamed d={`M 60 0 L ${60 + 900 * brk} 0 L ${60 + 900 * brk} 90 L 60 90 Z`} label="WHICH TRANSACTIONS" f={f} x={20} y={1150} color={C.cream} wide={960} tall={90} />}
        </g>
        {f >= b(16) && <Plate lines={['WHO SIGNS OFF? NOT SAID', 'PER THE STATE RFI']} y={500} size={38} p={ease(f, b(16))} />}
        {f >= b(18) && <Plate lines={['WHICH TRANSACTIONS? NOT SAID']} y={640} size={38} p={ease(f, b(18))} />}
        <GlassEdge />
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S5 it's a model on a request
const S5: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const pull = 1.25 - 0.25 * easeIO(f, 4, 18);
  const tagFlip = interpolate(f, [b(20), b(20) + 16], [0.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const amend = ease(f, b(21), 12);
  return (
    <AbsoluteFill style={{backgroundColor: C.walnut}}>
      <SVG>
        <g transform={`translate(540 860) scale(${pull}) translate(-540 -860)`}>
          <rect x={92} y={534} width={560} height={600} fill="#000" opacity={0.3} />
          <rect x={80} y={520} width={560} height={600} fill={C.cream} stroke={INK} strokeWidth={3} />
          <text x={110} y={570} fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>RFI 02-107-26</text>
          <Simulated d="M 140 760 L 230 680 L 300 720 L 380 650 L 460 710 L 560 660 L 600 760 M 160 900 L 580 900 M 230 900 L 230 760 M 470 880 Q 470 840 500 840 Q 530 840 530 880 Z"
            fidelity={0.7} f={f} color={C.sim} />
          <path d="M 170 1060 L 570 1060" stroke={INK} strokeWidth={4} />
          <text x={170} y={1046} fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>SIGNED OFF BY</text>
          <rect x={690} y={520} width={350} height={720} rx={8} fill={C.cork} stroke={INK} strokeWidth={4} />
          <rect x={720} y={570} width={290} height={200} fill={C.cream} stroke={INK} strokeWidth={3} />
          <text x={865} y={680} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>RFI</text>
          <g opacity={amend} transform={`translate(${300 * (1 - amend)} 0)`}>
            <rect x={720} y={790} width={290} height={200} fill={C.cream} stroke={INK} strokeWidth={3} />
            <text x={865} y={900} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>AMENDMENT 1</text>
          </g>
        </g>
        {f >= b(20) - 10 && <LotTag f={f} x={360} y={1130} s={1.2} rows={['NO OBLIGATION', 'TO BUY']} flip={tagFlip} len={50} swing={0.4} seed={5} />}
        {f >= b(21) && <Plate lines={['NOTICE PAGE LISTS NO BID OR AWARD', 'PER STATE PUBLIC NOTICES']} y={490} size={32} p={ease(f, b(21))} />}
      </SVG>
    </AbsoluteFill>
  );
};

// ================================================================== S6 the name line (button)
const S6: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const rise = easeIO(f, b(25), 66);
  const camY = lerp(0, 380, rise), sc = lerp(1, 0.7, rise);
  const card = ease(f, b(22), 12);
  const handIn = ease(f, b(24), 24);
  const reach = Math.sin(clamp01((f - b(26)) / 30) * Math.PI) * 40;
  const close = f >= b(27) ? 1 : 0;
  const notch = interpolate(f, [b(26), b(26) + 4, b(26) + 14], [0, 12, 8], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const handX = lerp(150, 390, rise) + reach, handY = lerp(760, 200 + 380 * 0, rise);
  return (
    <AbsoluteFill style={{backgroundColor: C.void}}>
      <SVG>
        <g transform={`translate(540 960) scale(${sc}) translate(-540 ${-960 + camY})`}>
          <Lever x0={380} y0={1560 - 380} x1={560} y1={360 + notch} r={80} pedestal={false} />
          <SignTag f={f} x={560} y={430 + notch} len={220} s={2} />
          <g opacity={card} transform={`translate(0 ${-40 * (1 - card)})`}>
            <rect x={760} y={700} width={300} height={300} rx={6} fill={C.cream} stroke={INK} strokeWidth={4} />
            <rect x={760} y={700} width={300} height={14} fill={C.mustard} />
            <text x={910} y={760} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={INK}>OPINION</text>
            {f >= b(23) && ['"A NAMED', 'HUMAN BEING', 'WHO APPROVED IT"'].map((l, i) => (
              <text key={i} x={910} y={830 + i * 48} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={INK} opacity={ease(f, b(23) + i * 6, 8)}>{l}</text>
            ))}
          </g>
        </g>
        {handIn > 0.01 && <g opacity={handIn}><SignerHand f={f} x={handX} y={handY - 200 * (1 - handIn)} s={0.8} closed={close} /></g>}
        {f >= b(23) && rise < 0.3 && <Plate lines={['GLEB TSIPURSKY, OPINION', 'ALASKA WATCHMAN · DECEMBER 28TH']} y={1230} size={30} tone="ink" p={ease(f, b(23))} />}
        {f >= b(27) && <Plate lines={['NOT SAID · PER THE STATE RFI']} y={1230} size={38} tone="ink" p={ease(f, b(27))} />}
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
