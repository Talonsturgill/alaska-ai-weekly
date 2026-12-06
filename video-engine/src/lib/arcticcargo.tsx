import React from 'react';
import {INK} from './Character';
import {tones, FormGradient, RimLight, ContactShadow} from './lighting';

// ============================================================================================
// ARCTIC CARGO FAMILY (NET-NEW 2026-12-06, "What Reaches the Soldier").
// The shelf had no tracked robot and no faced wheeled robot. Any story about field robots,
// logistics, defense trials, autonomous haulers or delivery machines in snow can now cast:
//   RoboMule  a boxy tracked robot mule (LUG) with headlamp eyes, a hitch bib and an antenna tag
//   ShowBot   a tall chrome wheeled robot (GIZMO) whose dish is its brow and lamps are its eyes
//   TallyTag  a laminated zip-tie tag whose '?' box can rewrite itself into words
//   Pulk      a hand-hauled cargo sled with harness poles
//   TestCard  a post-mounted test card with ruled rows that fill
// Every one: ink outline, form gradient, contact shadow, rim light and idle life.
// Neither robot is a villain: emotions are a neutral range so a scoring story can stay fair.
// ============================================================================================

const uid = (s: string) => 'ac' + Math.abs([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const MONO = "'JetBrains Mono', monospace";
/** the beat rig: on each cue a small anticipation dip, a pop and a settle (px of lift, deg of tilt) */
export const cueBump = (f: number, cues: number[] = []) => {
  let lift = 0, tilt = 0;
  for (const c of cues) {
    const d = f - c;
    if (d < -4 || d > 22) continue;
    if (d < 0) { lift -= 5 * (1 + d / 4); tilt -= 1.5; }
    else { const k = d / 22; lift += 16 * Math.sin(Math.PI * Math.min(1, d / 8)) * (1 - k); tilt += 3 * Math.sin(d / 3) * (1 - k); }
  }
  return {lift, tilt};
};

export type CargoEmotion = 'determined' | 'strained' | 'eager' | 'curious' | 'pleased' | 'thoughtful' | 'relieved' | 'neutral';

/** TallyTag. Origin is the zip-tie hole at the top. 110 x 80 at scale 1. text '' shows the '?' box. */
export const TallyTag: React.FC<{x: number; y: number; scale?: number; rot?: number; f: number; text?: string; reveal?: number; pulse?: number; ink?: string}> =
({x, y, scale = 1, rot = 0, f, text = '', reveal = 0, pulse = 0, ink = '#F0552B'}) => {
  const id = uid(`tag${x}${y}`);
  const t = tones('#6E7A3E');
  const r = clamp01(reveal);
  const pu = clamp01(pulse);
  const words = text.split(' ');
  const shown = Math.round(words.length * r);
  const lines: string[] = [];
  words.slice(0, Math.max(0, shown)).forEach((w) => {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + w).length <= 9) lines[lines.length - 1] = last + ' ' + w; else lines.push(w);
  });
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <defs><FormGradient id={id} t={t} softness={0.6} /></defs>
      <path d="M -6 -18 Q 0 -30 6 -18" stroke="#2A2E22" strokeWidth={4} fill="none" />
      <rect x={-55} y={-10} width={110} height={90} rx={12} fill={`url(#${id})`} stroke={INK} strokeWidth={5} />
      <circle cx={0} cy={2} r={6} fill="#2A2E22" stroke={INK} strokeWidth={2} />
      <path d="M -46 -2 H 30" stroke="#B9C48A" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      <rect x={-42} y={14} width={84} height={58} rx={6} fill="#E9E4D6" stroke={INK} strokeWidth={3.5}
        transform={`scale(${1 + 0.08 * pu * Math.sin(f / 2)})`} />
      {r < 0.05 ? (
        <text x={0} y={60} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={46} fill={INK}>?</text>
      ) : (
        lines.map((l, i) => (
          <text key={i} x={0} y={30 + i * 17 + (3 - lines.length) * 8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={14} fill={ink}>{l}</text>
        ))
      )}
    </g>
  );
};

/**
 * RoboMule (LUG). Origin (x, y) is the ground contact under the track centre. ~300 wide x 250 tall at scale 1.
 *  trackRoll  px travelled, scrolls the track lugs and spins the road wheels
 *  strain     0..1 shudder + tilt (a track slipping in a drift)
 *  hop        0..1 lifts the body off the ground (a lurch over a lip)
 *  whip       antenna followThrough driver (-1..1)
 *  bib        number on the hitch bib ('' hides it)
 *  tagText / tagReveal / tagPulse  the antenna TallyTag
 *  crate      0..1 the strapped crate on the deck (0 = empty deck)
 *  look       -1..1 eye look
 */
export const RoboMule: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  trackRoll?: number; strain?: number; hop?: number; whip?: number; emotion?: CargoEmotion; look?: number;
  bib?: string; tagText?: string; tagReveal?: number; tagPulse?: number; crate?: number; seed?: number; spray?: number; cues?: number[]; tag?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, trackRoll = 0, strain = 0, hop = 0, whip = 0, emotion = 'determined', look = 0,
  bib = '07', tagText = '', tagReveal = 0, tagPulse = 0, crate = 1, seed = 3, spray = 0, cues = [], tag = true}) => {
  const cb = cueBump(f, cues);
  const id = uid(`mule${x}${y}${seed}`);
  const body = tones('#B9D531');
  const steel = tones('#8A939B');
  const rubber = tones('#2A2F34');
  const st = clamp01(strain);
  const shud = st * 6 * Math.sin(f * 2.3 + seed);
  const tilt = st * -5 + 2 * Math.sin(f / 13 + seed) * (1 - st);
  const bob = Math.sin(f / 8 + seed) * 2.2 - clamp01(hop) * 60;
  const lugOff = ((trackRoll % 34) + 34) % 34;
  const wheelRot = (trackRoll / (2 * Math.PI * 22)) * 360;
  const blinkP = (f + seed * 23) % 104;
  const blink = blinkP < 5 ? Math.sin((blinkP / 5) * Math.PI) : 0;
  const brow = emotion === 'strained' ? 10 : emotion === 'determined' ? 7 : emotion === 'curious' ? -6 : emotion === 'relieved' ? -3 : 0;
  const eyeH = (emotion === 'strained' ? 16 : 24) * (1 - blink * 0.9);
  const lx = look * 7;
  const wsway = Math.sin(f / 6 + seed) * 4 + whip * 22;
  const tipX = 96 + wsway, tipY = -268 - Math.abs(whip) * 4;
  const sp = clamp01(spray);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`}>
      <defs>
        <FormGradient id={`${id}b`} t={body} softness={0.62} />
        <FormGradient id={`${id}s`} t={steel} softness={0.6} />
        <FormGradient id={`${id}r`} t={rubber} softness={0.55} />
      </defs>
      <ContactShadow cx={0} cy={4} rx={160 - clamp01(hop) * 40} ry={18} opacity={0.42 - clamp01(hop) * 0.2} blur={9} />
      {sp > 0.01 && Array.from({length: 16}).map((_, i) => {
        const a = ((f * 3 + i * 41) % 60) / 60;
        return <circle key={i} cx={-150 - a * 120 - i * 6} cy={-20 - a * 90 * (0.5 + (i % 3) * 0.3)} r={12 + i % 4 * 6} fill="#F4F6FB" stroke="#9DB0D6" strokeWidth={2} opacity={sp * (1 - a)} />;
      })}
      <g transform={`translate(${shud} ${bob - cb.lift}) rotate(${tilt + cb.tilt})`}>
        {/* track */}
        <rect x={-150} y={-64} width={300} height={60} rx={30} fill={`url(#${id}r)`} stroke={INK} strokeWidth={6} />
        <clipPath id={`${id}c`}><rect x={-150} y={-64} width={300} height={60} rx={30} /></clipPath>
        <g clipPath={`url(#${id}c)`}>
          {Array.from({length: 11}).map((_, i) => (
            <rect key={i} x={-170 + i * 34 + lugOff} y={-68} width={12} height={10} fill="#15181B" />
          ))}
          {Array.from({length: 11}).map((_, i) => (
            <rect key={`b${i}`} x={-170 + i * 34 - lugOff} y={-12} width={12} height={10} fill="#15181B" />
          ))}
        </g>
        {[-108, -36, 36, 108].map((wx) => (
          <g key={wx} transform={`translate(${wx} -34) rotate(${wheelRot})`}>
            <circle r={22} fill={`url(#${id}s)`} stroke={INK} strokeWidth={4} />
            <circle r={7} fill="#5E676E" stroke={INK} strokeWidth={2} />
            {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={14 * Math.cos((a * Math.PI) / 180)} cy={14 * Math.sin((a * Math.PI) / 180)} r={2.6} fill={INK} />)}
          </g>
        ))}
        {/* hitch + bib (rear, at -x) */}
        <rect x={-182} y={-92} width={40} height={16} rx={5} fill={`url(#${id}s)`} stroke={INK} strokeWidth={4} />
        {bib && (
          <g transform={`translate(-170 -84) rotate(${-4 + 3 * Math.sin(f / 9)})`}>
            <rect x={-40} y={0} width={80} height={50} rx={5} fill="#F2F0E8" stroke={INK} strokeWidth={4} />
            <text x={0} y={16} transform={`scale(${facing} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={10} fill={INK}>CANDIDATE</text>
            <text x={0} y={42} transform={`scale(${facing} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={INK}>{bib}</text>
          </g>
        )}
        {/* body */}
        <path d="M -138 -66 L -130 -170 Q -128 -186 -110 -188 L 112 -188 Q 134 -186 138 -164 L 146 -66 Z" fill={`url(#${id}b)`} stroke={INK} strokeWidth={6} />
        <path d="M -118 -176 H 96" stroke="#E2F28A" strokeWidth={6} strokeLinecap="round" opacity={0.75} />
        <path d="M -126 -100 H 140" stroke="#7E9A1E" strokeWidth={5} opacity={0.8} />
        {[-110, -60, 60, 110].map((rx) => <circle key={rx} cx={rx} cy={-82} r={4.5} fill="#5F7716" stroke={INK} strokeWidth={2} />)}
        <rect x={-96} y={-150} width={60} height={34} rx={6} fill="#9CB52A" stroke={INK} strokeWidth={3} opacity={0.9} />
        {[0, 1, 2].map((k) => <line key={k} x1={-90} y1={-142 + k * 9} x2={-42} y2={-142 + k * 9} stroke={INK} strokeWidth={2} />)}
        {/* face: front (at +x) headlamp eyes under a frost brow */}
        <path d={`M 38 ${-160 + brow * 0.3} Q 82 ${-176 + brow} 134 ${-162 + brow * 0.4}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M 44 ${-166 + brow * 0.3} Q 82 ${-182 + brow} 128 ${-168 + brow * 0.4}`} stroke="#F4F8FF" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.9} />
        {[62, 110].map((ex) => (
          <g key={ex}>
            <circle cx={ex} cy={-136} r={19} fill="#2A2F34" stroke={INK} strokeWidth={4} />
            <ellipse cx={ex + lx} cy={-136} rx={11} ry={Math.max(2, eyeH / 2)} fill="#FFF6D2" />
            <circle cx={ex + lx + 3} cy={-140} r={3} fill="#FFFFFF" opacity={0.9} />
          </g>
        ))}
        <path d={emotion === 'strained' ? 'M 70 -100 Q 86 -96 102 -100' : emotion === 'relieved' || emotion === 'pleased' ? 'M 68 -104 Q 86 -90 104 -104' : 'M 70 -100 Q 86 -98 102 -100'}
          stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        {/* crate on the deck, strapped */}
        {crate > 0.01 && (
          <g transform={`translate(-30 ${-188 - 6 * (1 - crate)})`} opacity={clamp01(crate * 2)}>
            <rect x={-58} y={-72} width={116} height={72} rx={4} fill="#B98A55" stroke={INK} strokeWidth={5} />
            {[-38, 0, 38].map((cx) => <line key={cx} x1={cx} y1={-72} x2={cx} y2={0} stroke="#8A6236" strokeWidth={3} />)}
            <path d="M -58 -36 H 58" stroke="#5B6340" strokeWidth={8} />
            <path d="M -54 -66 H 30" stroke="#E2C292" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          </g>
        )}
        {/* antenna + tag */}
        <path d={`M 96 -188 Q ${96 + wsway * 0.4} -228 ${tipX} ${tipY}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        <circle cx={tipX} cy={tipY} r={7} fill="#F0F2F4" stroke={INK} strokeWidth={3} />
        {tag && <g transform={`scale(${facing} 1)`}>
          <TallyTag x={(96 + wsway * 0.55) * facing} y={-226} scale={0.62} rot={(wsway * 0.8 + 6 * Math.sin(f / 5 + seed)) * facing} f={f}
            text={tagText} reveal={tagReveal} pulse={tagPulse} />
        </g>}
        <RimLight d="M -128 -176 Q -126 -188 -108 -188 L 60 -188" w={4} color="#FFE2A8" opacity={0.65} />
      </g>
    </g>
  );
};

/**
 * ShowBot (GIZMO). Origin is the ground contact between the wheels. ~200 wide x 360 tall at scale 1.
 *  roll      px travelled (spins wheels)
 *  dishTilt  -1..1 the dish brow tilts (thoughtful / curious)
 *  spin      dish spin phase driver (0 stops)
 *  dial      0..1 AUTONOMY dial needle on the chest
 */
export const ShowBot: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; roll?: number; dishTilt?: number; spin?: number;
  dial?: number; emotion?: CargoEmotion; look?: number; seed?: number; stall?: number; cues?: number[];
}> = ({x, y, scale = 1, f, facing = 1, roll = 0, dishTilt = 0, spin = 1, dial = 0.5, emotion = 'neutral', look = 0, seed = 5, stall = 0, cues = []}) => {
  const cb = cueBump(f, cues);
  const id = uid(`giz${x}${y}${seed}`);
  const chrome = tones('#C7CED6');
  const dark = tones('#3A4048');
  const wheelRot = (roll / (2 * Math.PI * 30)) * 360;
  const sway = Math.sin(f / 10 + seed) * 3 + clamp01(stall) * 4 * Math.sin(f * 2.1);
  const bob = Math.sin(f / 7 + seed) * 2;
  const blinkP = (f + seed * 17) % 96;
  const blink = blinkP < 5 ? Math.sin((blinkP / 5) * Math.PI) : 0;
  const dishW = 46 + 10 * Math.cos(f * 0.12 * spin);
  const lid = emotion === 'thoughtful' ? 0.35 : emotion === 'curious' ? -0.1 : emotion === 'pleased' ? 0.15 : 0;
  const needle = -120 + 240 * clamp01(dial);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`}>
      <defs>
        <FormGradient id={`${id}c`} t={chrome} softness={0.72} />
        <FormGradient id={`${id}d`} t={dark} softness={0.6} />
      </defs>
      <ContactShadow cx={0} cy={4} rx={110} ry={16} opacity={0.42} blur={8} />
      {[-62, 62].map((wx) => (
        <g key={wx} transform={`translate(${wx} -30) rotate(${wheelRot})`}>
          <circle r={30} fill={`url(#${id}d)`} stroke={INK} strokeWidth={5} />
          <circle r={11} fill="#AEB6BE" stroke={INK} strokeWidth={3} />
          {[0, 90].map((a) => <line key={a} x1={-24 * Math.cos((a * Math.PI) / 180)} y1={-24 * Math.sin((a * Math.PI) / 180)} x2={24 * Math.cos((a * Math.PI) / 180)} y2={24 * Math.sin((a * Math.PI) / 180)} stroke={INK} strokeWidth={3} />)}
        </g>
      ))}
      <g transform={`translate(0 ${bob - cb.lift}) rotate(${sway + cb.tilt})`}>
        <rect x={-20} y={-110} width={40} height={60} fill={`url(#${id}d)`} stroke={INK} strokeWidth={4} />
        <rect x={-74} y={-60} width={148} height={22} rx={8} fill={`url(#${id}d)`} stroke={INK} strokeWidth={4} />
        {/* torso */}
        <rect x={-70} y={-250} width={140} height={150} rx={50} fill={`url(#${id}c)`} stroke={INK} strokeWidth={6} />
        <path d="M -48 -236 Q -10 -248 30 -240" stroke="#FFFFFF" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />
        {/* chest dial */}
        <circle cx={0} cy={-160} r={34} fill="#E9E4D6" stroke={INK} strokeWidth={4} />
        {Array.from({length: 7}).map((_, i) => {
          const a = ((-120 + i * 40 - 90) * Math.PI) / 180;
          return <line key={i} x1={24 * Math.cos(a)} y1={-160 + 24 * Math.sin(a)} x2={30 * Math.cos(a)} y2={-160 + 30 * Math.sin(a)} stroke={INK} strokeWidth={2.4} />;
        })}
        <line x1={0} y1={-160} x2={26 * Math.cos(((needle - 90) * Math.PI) / 180)} y2={-160 + 26 * Math.sin(((needle - 90) * Math.PI) / 180)} stroke="#3D63E0" strokeWidth={4} strokeLinecap="round" />
        <circle cx={0} cy={-160} r={4} fill={INK} />
        <text x={0} y={-112} transform={`scale(${facing} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={13} fill={INK}>AUTONOMY</text>
        {/* head: lamps as eyes, dish as brow */}
        <rect x={-50} y={-318} width={100} height={64} rx={24} fill={`url(#${id}c)`} stroke={INK} strokeWidth={5} />
        {[-22, 22].map((ex) => (
          <g key={ex}>
            <circle cx={ex} cy={-286} r={14} fill="#1B2240" stroke={INK} strokeWidth={3.5} />
            <ellipse cx={ex + look * 5} cy={-286 + lid * 6} rx={8} ry={Math.max(1.5, 8 * (1 - blink * 0.9) * (1 - Math.max(0, lid)))} fill="#3D63E0" />
            <circle cx={ex + look * 5 + 2} cy={-289} r={2.4} fill="#CFE0FF" />
          </g>
        ))}
        <path d={emotion === 'pleased' ? 'M -14 -266 Q 0 -258 14 -266' : 'M -12 -264 H 12'} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        <g transform={`translate(0 -322) rotate(${dishTilt * 14})`}>
          <line x1={0} y1={0} x2={0} y2={-18} stroke={INK} strokeWidth={5} />
          <ellipse cx={0} cy={-26} rx={dishW} ry={14} fill={`url(#${id}c)`} stroke={INK} strokeWidth={5} />
          <ellipse cx={0} cy={-28} rx={dishW * 0.45} ry={5} fill="#FFFFFF" opacity={0.7} />
          <circle cx={0} cy={-26} r={5} fill="#3D63E0" stroke={INK} strokeWidth={2} />
        </g>
        <RimLight d="M -66 -220 Q -70 -248 -40 -250" w={4} color="#FFE2A8" opacity={0.6} />
      </g>
    </g>
  );
};

/** Pulk: a hand-hauled cargo sled, origin at the front runner tip on the ground; poles run forward to (poleX, poleY) in local space. */
export const Pulk: React.FC<{x: number; y: number; scale?: number; f: number; poleX?: number; poleY?: number; load?: boolean}> =
({x, y, scale = 1, f, poleX = 120, poleY = -110, load = true}) => {
  const id = uid(`pulk${x}${y}`);
  const t = tones('#5B6340');
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs><FormGradient id={id} t={t} softness={0.6} /></defs>
      <ContactShadow cx={-110} cy={4} rx={130} ry={12} opacity={0.38} blur={7} />
      <path d={`M 0 -30 L ${poleX} ${poleY}`} stroke="#3A3F2A" strokeWidth={7} strokeLinecap="round" />
      <path d={`M -10 -22 L ${poleX - 6} ${poleY + 10}`} stroke="#3A3F2A" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
      <path d="M -230 -10 Q -236 -48 -210 -56 L -20 -56 Q 8 -54 6 -26 L 0 -6 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5} />
      <path d="M -224 0 H -4 Q 14 0 16 -14" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
      {load && (
        <g>
          <path d="M -206 -56 Q -200 -104 -150 -110 L -60 -110 Q -22 -104 -20 -56 Z" fill="#9AA27A" stroke={INK} strokeWidth={5} />
          {[-170, -110, -60].map((sx) => <line key={sx} x1={sx} y1={-108} x2={sx + 4} y2={-58} stroke="#3A3F2A" strokeWidth={4} />)}
          <path d="M -190 -96 H -40" stroke="#C6CCA8" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
      <path d={`M -200 -2 Q -190 ${-4 + Math.sin(f / 5) * 1.5} -170 -2`} stroke="#F4F6FB" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** TestCard on a post. Origin at the post foot. rows: label + fill 0..1 (0 = blank outlined row). */
export const TestCard: React.FC<{x: number; y: number; scale?: number; f: number; rows: {label: string; fill: number}[]; title?: string}> =
({x, y, scale = 1, f, rows, title = 'TEST CARD'}) => {
  const id = uid(`card${x}${y}`);
  const post = tones('#6A5640');
  const h = 70 + rows.length * 52;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs><FormGradient id={id} t={post} softness={0.6} /></defs>
      <ContactShadow cx={0} cy={4} rx={50} ry={10} opacity={0.4} blur={6} />
      <rect x={-10} y={-300} width={20} height={300} fill={`url(#${id})`} stroke={INK} strokeWidth={4} />
      <g transform={`translate(0 ${-300 - h + 20}) rotate(${1.5 * Math.sin(f / 17)})`}>
        <rect x={-150} y={0} width={300} height={h} rx={8} fill="#E9E4D6" stroke={INK} strokeWidth={5} />
        <rect x={-150} y={0} width={300} height={40} rx={8} fill="#2B2A27" stroke={INK} strokeWidth={5} />
        <text x={0} y={27} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill="#E9E4D6">{title}</text>
        {rows.map((r, i) => (
          <g key={i} transform={`translate(-130 ${56 + i * 52})`}>
            <rect x={0} y={0} width={260} height={40} rx={4} fill="none" stroke={INK} strokeWidth={3} strokeDasharray={r.fill > 0 ? undefined : '8 6'} />
            {r.fill > 0 && <rect x={2} y={2} width={256 * clamp01(r.fill)} height={36} rx={3} fill="#C8D69A" />}
            <text x={130} y={27} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={INK}>{r.label}</text>
          </g>
        ))}
      </g>
      <circle cx={0} cy={-300 - h + 34} r={4} fill="#9AA4AB" stroke={INK} strokeWidth={2} />
    </g>
  );
};
