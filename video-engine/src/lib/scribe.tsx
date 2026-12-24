import React from 'react';
import {ContactShadow} from './lighting';
import {MONO, monoW} from './prospect';
import {useFigureAct} from './figureidle';

// =============================================================================
// SCRIBE — the AMBIENT AI SCRIBE kit (NET-NEW 2026-12-22, "The Bar for These Ears").
// For any story about software that listens to a room and drafts something a person then
// checks: a clinic scribe, a meeting note taker, a dictation tool.
//
//   Hark          the hero: a squat cream enamel listening puck with two copper ear-trumpet
//                 cups on telescoping swivel stalks, a plum-grey mesh eye band with dot eyes,
//                 a paper-slot mouth that NoteRibbon feeds from and one jointed pencil arm.
//   NoteRibbon    the printed draft: ruled lines typing in, a DRAFT watermark, one word slot
//                 that can glow amber, take a magenta strike and a handwritten replacement.
//   CloudCabinet  the RECORD SYSTEM, faceless on purpose (the AI lives in the scribe, not the
//                 system): a white-lilac modern cabinet with cloud vents, or variant 'legacy',
//                 a dented olive-grey steel cabinet with a jammed drawer and a cobweb.
//   HopFile       a manila file that hops between cabinets on a springy arc.
//   KneeBrace     a hinged knee brace with two straps and a squeak flex.
//
// Colour meanings are the 12-22 film's and travel with the kit: AMBER only for the AI's draft
// asking for attention, MAGENTA only for the clinician's hand. Hark is never magenta.
// Local coords: every grounded piece has its origin at its contact point on the floor line.
// =============================================================================

export const SCRIBE = {
  cream: '#F3E9D2', creamS: '#D9C9A8', creamHi: '#FFF8E8', creamCore: '#E6D8B8',
  copper: '#C8743A', copperD: '#8E4A22', copperHi: '#EBA86E', flush: '#E8906A',
  mesh: '#5A4A5E', meshD: '#3F3344', eye: '#1E1A2B', slot: '#2A2230',
  ink: '#1C1022', amber: '#FFB000', magenta: '#D6336C',
  lilac: '#F4F2FA', lilacS: '#D8D3E8', lilacD: '#B9B2D0',
  olive: '#8C8A6E', oliveS: '#6E6C54', oliveHi: '#A8A68A',
  paper: '#FBF8F1', rule: '#B9C2DA', manila: '#E3C27A', manilaD: '#B8954E',
  brace: '#3D4352', braceHi: '#6B7386', strap: '#2B2F3A', steel: '#C9CED8',
};
const INK = SCRIBE.ink;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type HarkMood = 'idle' | 'curious' | 'squint' | 'gulp' | 'beam' | 'hide' | 'wide' | 'hum';

/** one copper ear-trumpet cup, local origin at the stalk tip, bell opening toward -y */
const EarCup: React.FC<{flush: number; id: string; glow?: number}> = ({flush, id, glow = 0}) => (
  <g>
    <defs>
      <linearGradient id={`${id}cu`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={SCRIBE.copperHi} />
        <stop offset="0.45" stopColor={SCRIBE.copper} />
        <stop offset="1" stopColor={SCRIBE.copperD} />
      </linearGradient>
    </defs>
    {glow > 0.01 && <ellipse cx={0} cy={-56} rx={44} ry={20} fill={SCRIBE.copperHi} opacity={0.35 * glow} />}
    {/* the horn: a flared cone from the stalk joint to the bell */}
    <path d="M -7 2 C -9 -18 -18 -36 -34 -54 L 34 -54 C 18 -36 9 -18 7 2 Z" fill={`url(#${id}cu)`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
    <path d="M -3 -6 C -6 -22 -12 -36 -24 -50" stroke={SCRIBE.copperHi} strokeWidth={3} fill="none" opacity={0.8} />
    {/* the bell rim and its dark throat */}
    <ellipse cx={0} cy={-54} rx={35} ry={12} fill={SCRIBE.copper} stroke={INK} strokeWidth={3.5} />
    <ellipse cx={0} cy={-53} rx={26} ry={7.5} fill={SCRIBE.copperD} />
    {flush > 0.01 && <ellipse cx={0} cy={-53} rx={26} ry={7.5} fill={SCRIBE.flush} opacity={0.7 * clamp01(flush)} />}
    {flush > 0.01 && <ellipse cx={0} cy={-54} rx={40} ry={16} fill={SCRIBE.flush} opacity={0.18 * clamp01(flush)} />}
    <path d="M -26 -60 A 30 9 0 0 1 14 -64" stroke={SCRIBE.copperHi} strokeWidth={2.5} fill="none" />
    {/* the swivel collar */}
    <rect x={-9} y={-4} width={18} height={10} rx={3} fill={SCRIBE.copperD} stroke={INK} strokeWidth={2.5} />
  </g>
);

/**
 * HARK, the ambient AI scribe. Origin at the centre of his base on the counter. Body 180 x 112 at s = 1.
 * earYawL / earYawR swivel each cup (degrees, + turns the bell toward screen right), perk 0..1 springs the
 * cups up and out, droop 0..1 flattens them sideways, stalk adds px of telescoping stalk (the periscope pop),
 * flush 0..1 glows the inner bells copper-rose (never pink), sticker 0..1 the amber AI sticker on his band,
 * slot 0..1 opens the paper-slot mouth, arm 'tuck' | 'hide' | 'offer' with armK 0..1 the blend from the tuck,
 * listen 0..1 the mesh LED pulse, look -1..1 the dot eyes, body false hides the puck (cups only).
 * Act-aware: inside <IdleFigure act> he takes the pose's blink, tilt and lift.
 */
export const Hark: React.FC<{
  f: number; x: number; y: number; s?: number;
  earYawL?: number; earYawR?: number; perk?: number; droop?: number; stalk?: number; flush?: number;
  mood?: HarkMood; look?: number; lookY?: number; sticker?: number; slot?: number;
  arm?: 'tuck' | 'hide' | 'offer'; armK?: number; listen?: number; squash?: number;
  id?: string; shadow?: boolean; rim?: number;
}> = ({
  f, x, y, s = 1, earYawL = 0, earYawR = 0, perk = 0.5, droop = 0, stalk = 0, flush = 0, mood = 'idle', look = 0, lookY = 0,
  sticker = 0, slot = 0, arm = 'tuck', armK = 0, listen = 0, squash = 0, id = 'hark', shadow = true, rim = 1,
}) => {
  const act = useFigureAct();
  const breathe = 1 + 0.015 * (0.5 + 0.5 * Math.sin(f / 19));
  const blinkCycle = (f + 37) % 133 > 128;
  const blink = act ? act.blink || blinkCycle : blinkCycle;
  const lift = act ? act.lift * 2 : 0;
  const tilt = act ? act.tilt * 1.2 : 0;
  const lx = (look + (act ? act.look * 0.5 : 0)) * 9;
  const ly = lookY * 6;
  const sq = clamp01(Math.abs(squash)) * Math.sign(squash);
  const sx = breathe * (1 + 0.12 * sq), sy = breathe * (1 - 0.14 * sq);
  // the cups micro-swivel toward any sound while he listens
  const micro = 4 * Math.sin(f / 13) * (0.4 + 0.6 * clamp01(listen));
  const pk = clamp01(perk), dr = clamp01(droop);
  const stalkLen = 26 + 22 * pk - 14 * dr + Math.max(0, stalk);
  const spread = 26 + 14 * pk + 58 * dr;
  const cupL = -spread + earYawL + micro, cupR = spread + earYawR - micro;
  const eyeSquint = mood === 'squint' ? 0.6 : mood === 'hum' ? 0.55 : 0;
  const eyeR = mood === 'gulp' || mood === 'wide' ? 10.5 : mood === 'curious' ? 9 : 8;
  const pulse = clamp01(listen) * (0.55 + 0.45 * Math.sin(f / 4));
  const aK = clamp01(armK);
  // the pencil arm: shoulder at (90, -58), keypoints per pose blended from the tuck (hand resting by the base)
  const P = {tuck: {e: [104, -26], h: [110, -6]}, hide: {e: [100, -122], h: [14, -76]}, offer: {e: [134, -74], h: [176, -112]}};
  const tgt = P[arm];
  const ex = lerp(P.tuck.e[0], tgt.e[0], aK), ey = lerp(P.tuck.e[1], tgt.e[1], aK);
  const hx = lerp(P.tuck.h[0], tgt.h[0], aK), hy = lerp(P.tuck.h[1], tgt.h[1], aK) + 2 * Math.sin(f / 15);
  const showBody = true;
  return (
    <g transform={`translate(${x} ${y - lift}) scale(${s}) rotate(${tilt})`} data-figure="hark">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SCRIBE.creamHi} />
          <stop offset="0.35" stopColor={SCRIBE.cream} />
          <stop offset="0.78" stopColor={SCRIBE.creamCore} />
          <stop offset="1" stopColor={SCRIBE.creamS} />
        </linearGradient>
        <pattern id={`${id}m`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.4" fill={SCRIBE.meshD} />
        </pattern>
      </defs>
      {shadow && <ContactShadow cx={0} cy={2} rx={104} ry={14} opacity={0.4} blur={8} />}
      <g transform={`scale(${sx} ${sy})`}>
        {/* the ear cups ride behind the top edge, on stalks from the top corners */}
        {[{sx: -58, a: cupL, k: 'L'}, {sx: 58, a: cupR, k: 'R'}].map((c) => (
          <g key={c.k} transform={`translate(${c.sx} -104)`}>
            <g transform={`rotate(${c.a * 0.35})`}>
              <rect x={-5} y={-stalkLen} width={10} height={stalkLen + 6} rx={4} fill={SCRIBE.copperD} stroke={INK} strokeWidth={2.5} />
              <line x1={-1.5} y1={-stalkLen + 4} x2={-1.5} y2={2} stroke={SCRIBE.copperHi} strokeWidth={2} opacity={0.7} />
              <g transform={`translate(0 ${-stalkLen}) rotate(${c.a * 0.65})`}>
                <EarCup flush={flush} id={`${id}${c.k}`} glow={pulse * 0.5} />
              </g>
            </g>
          </g>
        ))}
        {showBody && (
          <g>
            {/* the puck: a flat top, softly rounded shoulders, a darker base band */}
            <path d="M -90 -8 L -90 -80 Q -90 -112 -58 -112 L 58 -112 Q 90 -112 90 -80 L 90 -8 Q 90 0 82 0 L -82 0 Q -90 0 -90 -8 Z"
              fill={`url(#${id}b)`} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            <ellipse cx={0} cy={-108} rx={70} ry={6} fill={SCRIBE.creamHi} opacity={0.85} />
            <path d="M -90 -20 L 90 -20 L 90 -8 Q 90 0 82 0 L -82 0 Q -90 0 -90 -8 Z" fill={SCRIBE.creamS} stroke={INK} strokeWidth={3} />
            {rim > 0 && <path d="M -86 -82 Q -86 -106 -60 -108" stroke="#FFD9C0" strokeWidth={4} fill="none" opacity={0.75 * rim} />}
            <ellipse cx={-56} cy={-88} rx={14} ry={6} fill={SCRIBE.creamHi} opacity={0.9} />
            {/* the mesh eye band */}
            <rect x={-68} y={-88} width={136} height={42} rx={21} fill={SCRIBE.mesh} stroke={INK} strokeWidth={3.5} />
            <rect x={-64} y={-84} width={128} height={34} rx={17} fill={`url(#${id}m)`} opacity={0.8} />
            {pulse > 0.02 && <circle cx={0} cy={-56} r={3.5} fill="#B7E3FF" opacity={0.3 + 0.7 * pulse} />}
            {/* eyes */}
            {mood === 'hide' && aK > 0.6 ? null : mood === 'beam' ? (
              <g stroke="#FFF8E8" strokeWidth={4.5} fill="none" strokeLinecap="round">
                <path d={`M ${-32 + lx} -64 q 8 -10 16 0`} />
                <path d={`M ${16 + lx} -64 q 8 -10 16 0`} />
              </g>
            ) : blink ? (
              <g stroke="#FFF8E8" strokeWidth={4} strokeLinecap="round">
                <line x1={-32 + lx} y1={-67} x2={-16 + lx} y2={-67} />
                <line x1={16 + lx} y1={-67} x2={32 + lx} y2={-67} />
              </g>
            ) : (
              <g>
                {[-24, 24].map((ex2, i) => (
                  <g key={i}>
                    <circle cx={ex2 + lx} cy={-67 + ly} r={eyeR + 3} fill="#FFF8E8" opacity={0.95} />
                    <circle cx={ex2 + lx * 1.2} cy={-67 + ly} r={eyeR * 0.62} fill={SCRIBE.eye} />
                    <circle cx={ex2 + lx * 1.2 - 2.5} cy={-70 + ly} r={2.2} fill="#FFFFFF" />
                    {eyeSquint > 0 && <rect x={ex2 + lx - eyeR - 4} y={-67 + ly - eyeR - 4} width={2 * eyeR + 8} height={(2 * eyeR + 8) * eyeSquint} fill={SCRIBE.mesh} />}
                  </g>
                ))}
              </g>
            )}
            {/* the amber AI sticker, slapped on the band's right end */}
            {sticker > 0.01 && (
              <g transform={`translate(52 -82) rotate(${-14 + 8 * (1 - clamp01(sticker))}) scale(${0.6 + 0.4 * clamp01(sticker)})`} opacity={Math.min(1, sticker * 2)}>
                <rect x={-24} y={-15} width={48} height={30} rx={5} fill={SCRIBE.amber} stroke={INK} strokeWidth={3} />
                <rect x={-27} y={-18} width={54} height={36} rx={7} fill={SCRIBE.amber} opacity={0.25} />
                <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={INK}>AI</text>
              </g>
            )}
            {/* the paper-slot mouth */}
            <rect x={-36} y={-36 - 5 * clamp01(slot)} width={72} height={9 + 10 * clamp01(slot)} rx={4} fill={SCRIBE.slot} stroke={INK} strokeWidth={2.5} />
            {mood === 'gulp' && <ellipse cx={0} cy={-30} rx={6} ry={4} fill={SCRIBE.slot} />}
            {/* the pencil arm */}
            <g>
              <path d={`M 90 -58 L ${ex} ${ey} L ${hx} ${hy}`} stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M 90 -58 L ${ex} ${ey} L ${hx} ${hy}`} stroke={SCRIBE.creamS} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={90} cy={-58} r={8} fill={SCRIBE.copper} stroke={INK} strokeWidth={2.5} />
              <circle cx={ex} cy={ey} r={6} fill={SCRIBE.copper} stroke={INK} strokeWidth={2} />
              <g transform={`translate(${hx} ${hy}) rotate(${arm === 'hide' ? -90 * aK : arm === 'offer' ? -30 * aK : 0})`}>
                {/* a graphite pencil, plum-grey, never magenta */}
                <rect x={-5} y={-30} width={10} height={44} rx={2} fill="#7D7088" stroke={INK} strokeWidth={2.5} />
                <path d="M -5 14 L 0 26 L 5 14 Z" fill={SCRIBE.cream} stroke={INK} strokeWidth={2} />
                <circle cx={0} cy={0} r={10} fill={SCRIBE.cream} stroke={INK} strokeWidth={3} />
              </g>
            </g>
          </g>
        )}
      </g>
    </g>
  );
};

/**
 * NOTE RIBBON, the printed draft. Origin at its feed end (left edge, vertical centre); it runs right along +x.
 * progress 0..1 is how much has printed (length and the ruled lines typing in), w the full length at s = 1,
 * word the one legible word slot (at wordAt 0..1 along the ribbon), glow 0..1 lights it as plum-black type on an
 * amber highlighter block, strike 0..1 draws the magenta pencil line through it, replaceText + write 0..1 writes the
 * handwritten correction above it in magenta. wordSize is the slot's font size (cap height about 0.72 of it).
 */
export const NoteRibbon: React.FC<{
  f: number; x: number; y: number; s?: number; w?: number; h?: number; progress?: number; rot?: number;
  word?: string; wordAt?: number; wordSize?: number; glow?: number; strike?: number; replaceText?: string; write?: number;
  watermark?: boolean; curl?: number; id?: string;
  /** where the DRAFT watermark sits (fraction of w) and its opacity; move it off the word slot so a strike never reads as 'D HE T' */
  watermarkAt?: number; watermarkOpacity?: number;
}> = ({f, x, y, s = 1, w = 520, h = 150, progress = 1, rot = 0, word, wordAt = 0.55, wordSize = 90, glow = 0, strike = 0, replaceText, write = 0, watermark = true, curl = 0.6, id = 'nr',
  watermarkAt = 0.5, watermarkOpacity = 0.35}) => {
  const p = clamp01(progress);
  const L = Math.max(6, w * p);
  const lines = 3;
  const wx = w * wordAt;
  const showWord = word && L > wx + 10;
  const ww = word ? monoW(word, wordSize, 2) + 26 : 0;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <defs>
        <clipPath id={`${id}c`}><rect x={0} y={-h / 2} width={L} height={h} /></clipPath>
      </defs>
      <rect x={6} y={-h / 2 + 10} width={L} height={h} fill={INK} opacity={0.22} rx={3} />
      <g clipPath={`url(#${id}c)`}>
        <rect x={0} y={-h / 2} width={w} height={h} fill={SCRIBE.paper} stroke={INK} strokeWidth={3} />
        {/* tractor edge holes: the printed-ribbon tell */}
        {Array.from({length: Math.ceil(w / 34)}).map((_, i) => (
          <g key={i}>
            <circle cx={14 + i * 34} cy={-h / 2 + 10} r={3.2} fill="#D9D2C2" />
            <circle cx={14 + i * 34} cy={h / 2 - 10} r={3.2} fill="#D9D2C2" />
          </g>
        ))}
        {watermark && watermarkOpacity > 0.01 && (
          <text x={w * watermarkAt} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={h * 0.5} letterSpacing={8}
            fill={SCRIBE.rule} opacity={watermarkOpacity} transform={`rotate(-12 ${w * watermarkAt} 0)`}>DRAFT</text>
        )}
        {Array.from({length: lines}).map((_, i) => {
          const ly = -h / 2 + 30 + i * ((h - 52) / (lines - 1));
          // ruled lines type in left to right, a little behind the print head
          const typed = Math.max(0, L - 30 - i * 18);
          const segs: React.ReactNode[] = [];
          let cx = 20;
          let k = 0;
          while (cx < typed && cx < w - 20) {
            const sw = 24 + ((i * 31 + k * 17) % 46);
            if (word && Math.abs(cx + sw / 2 - wx) < ww / 2 + 14 && i === 1) { cx += sw + 10; k++; continue; }
            segs.push(<line key={k} x1={cx} y1={ly} x2={Math.min(cx + sw, typed)} y2={ly} stroke="#5D5A6E" strokeWidth={5} strokeLinecap="round" opacity={0.75} />);
            cx += sw + 10;
            k++;
          }
          return <g key={i}>{segs}<line x1={14} y1={ly + 9} x2={w - 14} y2={ly + 9} stroke={SCRIBE.rule} strokeWidth={1.5} opacity={0.6} /></g>;
        })}
        {showWord && (
          <g transform={`translate(${wx} 0)`}>
            {glow > 0.01 && <rect x={-ww / 2 - 10} y={-wordSize * 0.62 - 10} width={ww + 20} height={wordSize * 1.0 + 20} rx={10} fill={SCRIBE.amber} opacity={0.35 * glow} />}
            <rect x={-ww / 2} y={-wordSize * 0.62} width={ww} height={wordSize * 1.0} rx={6} fill={glow > 0.01 ? SCRIBE.amber : SCRIBE.paper}
              opacity={glow > 0.01 ? Math.min(1, 0.4 + glow) : 1} stroke={glow > 0.01 ? INK : 'none'} strokeWidth={2} />
            <text x={0} y={wordSize * 0.33} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={wordSize} letterSpacing={2} fill={INK}>{word}</text>
            {strike > 0.01 && (
              <path d={`M ${-ww / 2 - 8} ${-wordSize * 0.08 + 6} L ${-ww / 2 - 8 + (ww + 16) * clamp01(strike)} ${-wordSize * 0.18}`} stroke={SCRIBE.magenta} strokeWidth={11} strokeLinecap="round" />
            )}
          </g>
        )}
      </g>
      {/* the curl at the printed end */}
      {p > 0.05 && curl > 0 && (
        <g transform={`translate(${L} 0)`}>
          <path d={`M 0 ${-h / 2} q ${18 * curl} ${h * 0.1} ${18 * curl} ${h / 2} q 0 ${h * 0.4} ${-18 * curl} ${h / 2}`} fill="#EDE6D6" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {/* the handwritten correction above the struck word, in the clinician's magenta */}
      {replaceText && write > 0.01 && showWord && (
        <g transform={`translate(${wx + 10} ${-h / 2 - wordSize * 0.98}) rotate(-4)`}>
          <defs><clipPath id={`${id}w`}><rect x={-monoW(replaceText, wordSize, 2) / 2 - 20} y={-wordSize} width={(monoW(replaceText, wordSize, 2) + 40) * clamp01(write)} height={wordSize * 2} /></clipPath></defs>
          <text x={0} y={wordSize * 0.33} textAnchor="middle" fontFamily="Fraunces, serif" fontStyle="italic" fontWeight={800} fontSize={wordSize * 1.02}
            fill={SCRIBE.magenta} stroke={INK} strokeWidth={1.6} paintOrder="stroke" clipPath={`url(#${id}w)`}>{replaceText}</text>
        </g>
      )}
      {/* the print head's tiny shiver while it types */}
      {p > 0 && p < 1 && <rect x={L - 3} y={-h / 2 - 4 + Math.sin(f * 1.7) * 1.5} width={6} height={h + 8} fill={SCRIBE.slot} opacity={0.25} />}
    </g>
  );
};

/**
 * CLOUD CABINET, the record system, FACELESS. Origin at its base centre; 230 x 340 at s = 1.
 * variant 'cloud' is white-lilac with rounded cloud vents; 'legacy' is dented olive-grey steel. drawer 0..1 pulls the
 * middle drawer, jam 0..1 rattles it stuck, cobweb 0..1 coughs the corner cobweb off (legacy), sticker 0..1 the amber AI
 * sticker on its face, label the stencil on its top drawer, wheeze 0..1 a dust puff from the jammed drawer.
 */
export const CloudCabinet: React.FC<{
  f: number; x: number; y: number; s?: number; variant?: 'cloud' | 'legacy'; drawer?: number; jam?: number;
  cobweb?: number; sticker?: number; label?: string; wheeze?: number; id?: string; lean?: number;
}> = ({f, x, y, s = 1, variant = 'cloud', drawer = 0, jam = 0, cobweb = 0, sticker = 0, label, wheeze = 0, id = 'cc', lean = 0}) => {
  const W = 230, H = 340;
  const legacy = variant === 'legacy';
  const base = legacy ? SCRIBE.olive : SCRIBE.lilac;
  const shade = legacy ? SCRIBE.oliveS : SCRIBE.lilacS;
  const hi = legacy ? SCRIBE.oliveHi : '#FFFFFF';
  const shake = jam > 0 ? jam * 3 * Math.sin(f * 2.3) : 0;
  const dO = clamp01(drawer) * 46;
  const cw = clamp01(cobweb);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.4" stopColor={base} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
      </defs>
      <ContactShadow cx={0} cy={2} rx={W * 0.62} ry={16} opacity={0.42} blur={10} />
      {/* the side face in shallow perspective */}
      <path d={`M ${W / 2} ${-H} L ${W / 2 + 34} ${-H + 18} L ${W / 2 + 34} ${-6} L ${W / 2} 0 Z`} fill={shade} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <rect x={-W / 2} y={-H} width={W} height={H} rx={legacy ? 4 : 14} fill={`url(#${id}g)`} stroke={INK} strokeWidth={4.5} />
      {!legacy && (
        <g>
          {/* rounded cloud vents on the top */}
          <path d={`M ${-W / 2 + 20} ${-H} q 0 -34 34 -34 q 12 -26 44 -18 q 18 -22 48 -4 q 32 -6 34 26 q 18 4 16 30 Z`} fill={SCRIBE.lilac} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <rect key={i} x={-W / 2 + 64 + i * 34} y={-H - 22} width={22} height={5} rx={2.5} fill={SCRIBE.lilacD} />)}
          <path d={`M ${-W / 2 + 34} ${-H - 30} q 10 -10 26 -6`} stroke="#FFFFFF" strokeWidth={4} fill="none" />
        </g>
      )}
      {[0, 1, 2].map((i) => {
        const dy = -H + 22 + i * 104;
        const open = i === 1 ? dO : 0;
        return (
          <g key={i} transform={`translate(${i === 1 ? shake : 0} ${i === 1 ? open * 0.25 : 0})`}>
            {i === 1 && open > 0 && <rect x={-W / 2 + 18} y={dy + 6} width={W - 36} height={90} fill={SCRIBE.slot} opacity={0.8} />}
            <g transform={`translate(0 ${-open * 0.12}) scale(${1 + open * 0.004})`}>
              <rect x={-W / 2 + 14} y={dy} width={W - 28} height={92} rx={legacy ? 3 : 12} fill={legacy ? SCRIBE.oliveHi : SCRIBE.lilac}
                stroke={INK} strokeWidth={legacy ? 3.5 : 2.2} opacity={legacy ? 1 : 0.95} />
              {legacy ? (
                <g>
                  <rect x={-28} y={dy + 18} width={56} height={22} fill="#F1EBD8" stroke={INK} strokeWidth={2.5} />
                  <rect x={-34} y={dy + 52} width={68} height={14} rx={4} fill={SCRIBE.steel} stroke={INK} strokeWidth={2.5} />
                </g>
              ) : (
                <rect x={-30} y={dy + 40} width={60} height={12} rx={6} fill={SCRIBE.lilacD} stroke={INK} strokeWidth={2} />
              )}
            </g>
          </g>
        );
      })}
      {legacy && (
        <g>
          {/* dents and a rust stain */}
          <ellipse cx={-60} cy={-120} rx={22} ry={12} fill={SCRIBE.oliveS} opacity={0.6} />
          <path d="M -72 -128 q 12 -6 24 2" stroke={SCRIBE.oliveHi} strokeWidth={2.5} fill="none" />
          <ellipse cx={58} cy={-262} rx={14} ry={9} fill={SCRIBE.oliveS} opacity={0.6} />
          <path d="M 80 -60 q 3 16 -2 30" stroke="#8A5A32" strokeWidth={4} opacity={0.5} fill="none" />
          {/* the corner cobweb, coughed loose by cobweb > 0 */}
          <g transform={`translate(${-W / 2 + 2 - 90 * cw} ${-H + 2 - 120 * cw}) rotate(${-40 * cw})`} opacity={1 - cw}>
            <path d="M 0 0 L 52 0 M 0 0 L 0 52 M 0 0 L 40 40 M 14 0 Q 10 10 0 14 M 30 0 Q 22 22 0 30 M 46 0 Q 34 34 0 46" stroke="#F4F2FA" strokeWidth={2} fill="none" opacity={0.85} />
          </g>
        </g>
      )}
      {label && (
        <g>
          <rect x={-W / 2 + 10} y={-H + 26} width={W - 20} height={34} rx={4} fill={legacy ? '#2E3026' : '#FFFFFF'} opacity={0.9} stroke={INK} strokeWidth={2} />
          <text x={0} y={-H + 50} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(20, (W - 34) / (label.length * 0.65))}
            fill={legacy ? '#E9E3C9' : INK} letterSpacing={1}>{label}</text>
        </g>
      )}
      {sticker > 0.01 && (
        <g transform={`translate(30 ${-H + 170}) rotate(${-10}) scale(${0.5 + 0.5 * clamp01(sticker)})`} opacity={Math.min(1, sticker * 2)}>
          <rect x={-40} y={-24} width={80} height={48} rx={7} fill={SCRIBE.amber} stroke={INK} strokeWidth={3.5} />
          <text x={0} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={38} fill={INK}>AI</text>
        </g>
      )}
      {wheeze > 0.01 && [0, 1, 2, 3].map((i) => (
        <circle key={i} cx={W / 2 + 20 + i * 18 * wheeze} cy={-H + 170 - i * 10 * wheeze} r={8 + i * 5 * wheeze} fill="#D8D2BC" opacity={0.6 * (1 - wheeze) + 0.1} />
      ))}
    </g>
  );
};

/** a manila file hopping on a springy arc from (x0, y0) to (x1, y1); p 0..1, squash on take-off and landing */
export const HopFile: React.FC<{x0: number; y0: number; x1: number; y1: number; p: number; h?: number; s?: number; tint?: string}> = ({x0, y0, x1, y1, p, h = 160, s = 1, tint = SCRIBE.manila}) => {
  const t = clamp01(p);
  const x = lerp(x0, x1, t), y = lerp(y0, y1, t) - h * 4 * t * (1 - t);
  const land = t >= 1 ? 0 : 0;
  const sq = t < 0.08 ? 1 - t / 0.08 : t > 0.92 ? (t - 0.92) / 0.08 : 0;
  const sx = 1 + 0.18 * sq + land, sy = 1 - 0.2 * sq;
  const rot = lerp(-18, 18, t) * (x1 > x0 ? 1 : -1);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * sx} ${s * sy})`}>
      <rect x={-34} y={-46} width={68} height={50} rx={4} fill={SCRIBE.manilaD} stroke={INK} strokeWidth={3} />
      <rect x={-30} y={-54} width={26} height={12} rx={3} fill={SCRIBE.manilaD} stroke={INK} strokeWidth={2.5} />
      <rect x={-26} y={-52} width={52} height={40} fill={SCRIBE.paper} stroke={INK} strokeWidth={2} />
      <rect x={-34} y={-40} width={68} height={44} rx={4} fill={tint} stroke={INK} strokeWidth={3} />
      <line x1={-24} y1={-26} x2={18} y2={-26} stroke={SCRIBE.manilaD} strokeWidth={3} />
    </g>
  );
};

/** a hinged knee brace drawn over a knee at (x, y): two cuffs, a round hinge, two straps; flex 0..1 the squeak bend */
export const KneeBrace: React.FC<{x: number; y: number; s?: number; flex?: number; rot?: number}> = ({x, y, s = 1, flex = 0, rot = 0}) => {
  const b = 10 * clamp01(flex);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <g transform={`rotate(${-b})`}>
        <rect x={-30} y={-62} width={60} height={46} rx={10} fill={SCRIBE.brace} stroke={INK} strokeWidth={3} />
        <rect x={-32} y={-52} width={64} height={12} rx={4} fill={SCRIBE.strap} />
        <rect x={-30} y={-62} width={18} height={46} rx={6} fill={SCRIBE.braceHi} opacity={0.5} />
      </g>
      <g transform={`rotate(${b})`}>
        <rect x={-28} y={16} width={56} height={46} rx={10} fill={SCRIBE.brace} stroke={INK} strokeWidth={3} />
        <rect x={-30} y={34} width={60} height={12} rx={4} fill={SCRIBE.strap} />
      </g>
      {[-34, 34].map((hx, i) => (
        <g key={i}>
          <rect x={hx - 5} y={-34} width={10} height={68} rx={4} fill={SCRIBE.steel} stroke={INK} strokeWidth={2.5} />
          <circle cx={hx} cy={0} r={13} fill={SCRIBE.steel} stroke={INK} strokeWidth={3} />
          <circle cx={hx} cy={0} r={4} fill={INK} />
        </g>
      ))}
    </g>
  );
};
