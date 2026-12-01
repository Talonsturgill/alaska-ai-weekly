import React from 'react';
import {ContactShadow} from './lighting';
import {MONO, monoW} from './prospect';

/**
 * THE SNOW CORE KIT (NET-NEW 2026-12-01, "Goes Second").
 *
 * SnowCore: a faced, squat, opaque packed-snow core whose stacked strata are archived seasons (an avalanche
 * center's forecast record, an ice core, a sediment core). Soft round shape language on purpose: it is
 * the archive, made of the place's own material, never a robot or a crystal ball. Opaque packed snow, squat
 * like a layer cake with ledges, neutral strata (only an Extreme band is ever black), a face on the upper front,
 * snow-mitten arms. No metal, no glass. Reusable for any layered-record story.
 *
 * RatingCard: a cream five-box danger card (LOW, MODERATE, CONSIDERABLE, HIGH, EXTREME) with a pencil
 * PROBLEMS area and a TRAVEL ADVICE box. It can be blank, lit box by box, pencilled, or face-down.
 */

export const SC = {
  ink: '#241E2E',
  frost: '#EAF0F2', frostS: '#C9D3DC', frostD: '#9FAEBC', rim: '#FFFFFF',
  powder: '#F5F1EA', lilac: '#C9C1DB', lilacD: '#9A8FB7',
  peach: '#F3B79E', peri: '#8E93C4', plum: '#4B3B63', conifer: '#22463A', conL: '#356450',
  lagoon: '#3A8A8F', parchment: '#FFF6E3', pencil: '#5A5560',
  // the five public danger hues, used ONLY for ratings and odds
  low: '#5BB55A', mod: '#F4D23C', cons: '#F08A2A', high: '#D8352F', ext: '#231F20',
};
export const DANGER = [SC.low, SC.mod, SC.cons, SC.high, SC.ext];
export const DANGER_NAMES = ['LOW', 'MODERATE', 'CONSIDERABLE', 'HIGH', 'EXTREME'];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** the most recent cue's squash-hop envelope, 0 at rest */
function cueHop(f: number, cues: number[]) {
  let best = 1e9;
  for (const c of cues) if (f >= c - 6 && f - c < best) best = f - c;
  if (best > 40) return {hop: 0, sq: 0};
  const t = best;
  // packed snow doesn't hop: it rises a touch on the anticipation and SETTLES with a squash
  if (t < 0) return {hop: 0.25 * (1 + t / 6), sq: -0.03 * (1 + t / 6)};
  const u = t / 24;
  const hop = -0.35 * Math.exp(-5 * u) * Math.max(0, Math.sin(Math.PI * Math.min(1, t / 8)));
  const sq = Math.exp(-4 * u) * Math.cos(9 * u) * 0.09;
  return {hop, sq};
}

export type CoreEmotion = 'curious' | 'eager' | 'proud' | 'uneasy' | 'steady' | 'surprised' | 'wry';

export interface SnowCoreProps {
  f: number;
  /** base centre (where it meets the ground), parent px */
  x: number;
  y: number;
  s?: number;
  /** number of season strata, oldest at the bottom */
  seasons?: number;
  /** index (from the bottom, 0-based) of the season that holds the one Extreme band, -1 for none */
  extremeAt?: number;
  emotion?: CoreEmotion;
  /** 0 buried below its ground line, 1 fully up (clipped at the ground line) */
  rise?: number;
  /** -1..1 head shake */
  shake?: number;
  /** 0..1 front shell opens into a cutaway that shows the strata */
  cut?: number;
  /** 0..1 strata glow from inside, season by season */
  glow?: number;
  /** five odds 0..1, drawn as rounded snow columns growing from the top cap */
  odds?: number[];
  oddsP?: number;
  arms?: 'down' | 'folded' | 'reach' | 'flag';
  /** reach length 0..1 for arms='reach' */
  reachK?: number;
  /** dashed ghost outline only */
  ghost?: boolean;
  look?: number;
  cues?: number[];
  /** card slot in the top cap 0 shut, 1 open */
  slot?: number;
  /** band labels for the cutaway (bottom and top) */
  bottomLabel?: string;
  topLabel?: string;
  shadow?: boolean;
}

export const SnowCore: React.FC<SnowCoreProps> = ({
  f, x, y, s = 1, seasons = 16, extremeAt = 0, emotion = 'curious', rise = 1, shake = 0, cut = 0, glow = 0,
  odds, oddsP = 0, arms = 'down', reachK = 1, ghost = false, look = 0, cues = [], slot = 0,
  bottomLabel, topLabel, shadow = true,
}) => {
  // squat packed-snow layer cake, about 1:1: opaque, crumbly, strata ledges stick out a little
  const W = 300, H = 300, R = W / 2, ER = 34;
  const {hop, sq} = cueHop(f, cues);
  const breath = 1 + 0.014 * Math.sin(f / 13 + x * 0.01);
  const sway = 2.2 * Math.sin(f / 31 + x * 0.003);
  const lift = (1 - clamp01(rise)) * (H + 80);
  const blink = (f + Math.round(x)) % 97 < 4 ? 0.15 : 1;
  const bodyTop = -H;
  const bandH = (H - 20) / seasons;
  const NEUTRAL = [SC.powder, SC.frost, SC.lilac];
  const ghostDash = ghost ? '14 10' : undefined;
  const eyeY = bodyTop + 92, mouthY = bodyTop + 142;
  const em = emotion;
  const brow = em === 'uneasy' ? 8 : em === 'surprised' ? -10 : em === 'proud' ? -4 : 0;
  const mouth = em === 'eager' || em === 'proud' ? 'M -26 0 Q 0 24 26 0' : em === 'uneasy' ? 'M -22 8 Q 0 -6 22 8' : em === 'surprised' ? 'M -10 2 a 10 12 0 1 0 20 0 a 10 12 0 1 0 -20 0' : em === 'wry' ? 'M -24 4 Q 4 14 26 -4' : 'M -20 4 Q 0 12 20 4';
  const armSwing = 6 * Math.sin(f / 9 + x);
  const arm = (side: 1 | -1) => {
    const sx = side * (R - 8), sy = bodyTop + 190;
    let d = `M ${sx} ${sy} Q ${sx + side * 34} ${sy + 36 + armSwing} ${sx + side * 30} ${sy + 74}`;
    let ex = sx + side * 30, ey = sy + 74;
    if (arms === 'folded') { d = `M ${sx} ${sy} Q ${side * 50} ${sy + 40} ${-side * 36} ${sy + 26}`; ex = -side * 36; ey = sy + 26; }
    if (arms === 'reach' && side === 1) { const L = 80 + 140 * reachK; d = `M ${sx} ${sy} Q ${sx + L * 0.5} ${sy - 34} ${sx + L} ${sy - 14}`; ex = sx + L; ey = sy - 14; }
    if (arms === 'flag' && side === 1) { d = `M ${sx} ${sy} Q ${sx + 46} ${sy - 56} ${sx + 56} ${sy - 120}`; ex = sx + 56; ey = sy - 120; }
    return (
      <g key={side}>
        <path d={d} stroke={SC.ink} strokeWidth={34} fill="none" strokeLinecap="round" />
        <path d={d} stroke={SC.frost} strokeWidth={23} fill="none" strokeLinecap="round" />
        <circle cx={ex} cy={ey} r={20} fill={SC.powder} stroke={SC.ink} strokeWidth={5} />
        <path d={`M ${ex - 10} ${ey + 6} q 10 8 20 0`} stroke={SC.lilacD} strokeWidth={4} fill="none" />
      </g>
    );
  };
  // a crumbly edge: the silhouette's sides wobble a little per ledge
  const edge = (side: 1 | -1) => Array.from({length: seasons + 1}).map((_, i) => {
    const yy = -i * bandH;
    const out = (i % 2 === 0 ? 7 : 0) + 4 * h01(i, side > 0 ? 3 : 8);
    return `${side * (R + out)} ${yy}`;
  });
  const leftPts = edge(-1), rightPts = edge(1);
  const silhouette = `M ${leftPts[0]} ${leftPts.slice(1).map((p) => `L ${p}`).join(' ')} L ${rightPts[rightPts.length - 1]} ${rightPts.slice(0, -1).reverse().map((p) => `L ${p}`).join(' ')} Z`;
  const co = clamp01(cut);
  const op = clamp01(oddsP);
  const id = `sc${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const body = (
    <g transform={`translate(0 ${-hop * 36}) scale(${1 + sq * 0.6} ${(1 - sq) * breath}) rotate(${shake * 7 + sway * 0.3})`}>
      {odds && op > 0 && (
        <g>
          <rect x={-128} y={bodyTop - ER - 300 * op - 24} width={256} height={300 * op + 24} rx={14} fill={SC.parchment} stroke={SC.ink} strokeWidth={4} />
          {odds.map((o, i) => {
            const ch = 270 * clamp01(o) * op;
            const cx = -96 + i * 48;
            const wob = 2.5 * Math.sin(f / 7 + i) * op;
            const base = bodyTop - ER + 4;
            return (
              <g key={i}>
                <rect x={cx - 19} y={base - ch + wob} width={38} height={Math.max(6, ch)} rx={14} fill={DANGER[i]} stroke={SC.ink} strokeWidth={3.5} />
                {i === 1 && <rect x={cx + 6} y={base - ch + wob + 4} width={12} height={Math.max(0, ch - 8)} rx={6} fill="#C9A51F" />}
                {i === 4 && <rect x={cx - 15} y={base - ch + wob + 4} width={30} height={Math.max(0, ch - 8)} rx={11} fill="none" stroke="#fff" strokeWidth={3} />}
                <rect x={cx - 13} y={base - ch + wob + 6} width={8} height={Math.max(0, ch - 14)} rx={4} fill="#fff" opacity={i === 4 ? 0.18 : 0.38} />
              </g>
            );
          })}
        </g>
      )}
      <defs>
        <linearGradient id={`${id}b`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#FFFFFF" /><stop offset="0.25" stopColor={SC.powder} /><stop offset="0.75" stopColor={SC.lilac} /><stop offset="1" stopColor={SC.lilacD} />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={silhouette} /></clipPath>
      </defs>
      {!ghost && <path d={silhouette} fill={`url(#${id}b)`} />}
      {!ghost && (
        <g clipPath={`url(#${id}c)`}>
          {Array.from({length: seasons}).map((_, i) => {
            const yb = -i * bandH;
            const isExt = i === extremeAt;
            const g = clamp01(glow * seasons - i);
            return (
              <g key={i}>
                <rect x={-R - 20} y={yb - bandH} width={W + 40} height={bandH} fill={NEUTRAL[i % 3]} opacity={0.55} />
                <line x1={-R - 20} y1={yb} x2={R + 20} y2={yb} stroke={SC.ink} strokeWidth={1.6} opacity={0.55} />
                
                {g > 0 && <rect x={-R - 20} y={yb - bandH} width={W + 40} height={bandH} fill="#FFF1C2" opacity={0.55 * g} />}
              </g>
            );
          })}
          {extremeAt >= 0 && extremeAt < seasons && (() => {
            const eh = Math.max(18, 20 / s);
            const yb = -extremeAt * bandH;
            const ey0 = Math.min(yb - bandH * 0.5, -(eh / 2 + 12));
            return (
              <g>
                <rect x={-R - 20} y={ey0 - eh / 2 - 5} width={W + 40} height={eh + 10} fill="#fff" />
                <rect x={-R - 20} y={ey0 - eh / 2} width={W + 40} height={eh} fill={SC.ext} />
                <line x1={-R - 20} y1={ey0 - eh / 2 + 4} x2={R + 20} y2={ey0 - eh / 2 + 4} stroke={SC.powder} strokeWidth={1.5} opacity={0.85} />
              </g>
            );
          })()}
          {/* lit key side and a shade side, granular speckle */}
          <rect x={R * 0.45} y={bodyTop} width={R} height={H} fill={SC.lilacD} opacity={0.22} />
          {Array.from({length: 26}).map((_, k) => (
            <circle key={k} cx={-R + h01(k, 2) * W} cy={bodyTop + h01(k, 5) * H} r={1.8 + 1.6 * h01(k, 7)} fill={h01(k, 1) > 0.5 ? '#fff' : SC.lilacD} opacity={0.7} />
          ))}
        </g>
      )}
      {co > 0.02 && !ghost && (
        <g>
          {bottomLabel && <Tag text={bottomLabel} x={R + 26 + 70 * co} y={-14} op={co} />}
          {topLabel && <Tag text={topLabel} x={R + 26 + 70 * co} y={bodyTop + 24} op={co} />}
          {bottomLabel && <line x1={R + 6} y1={-10} x2={R + 26 + 70 * co} y2={-14} stroke={SC.ink} strokeWidth={3} opacity={co} />}
          {topLabel && <line x1={R + 6} y1={bodyTop + 20} x2={R + 26 + 70 * co} y2={bodyTop + 24} stroke={SC.ink} strokeWidth={3} opacity={co} />}
        </g>
      )}
      <path d={silhouette} fill="none" stroke={SC.ink} strokeWidth={7} strokeDasharray={ghostDash} strokeLinejoin="round" />
      {/* the top: a packed snow surface with a scooped slot */}
      <ellipse cx={0} cy={bodyTop} rx={R + 4} ry={ER} fill={ghost ? 'none' : SC.powder} stroke={SC.ink} strokeWidth={6} strokeDasharray={ghostDash} />
      {!ghost && <ellipse cx={-30} cy={bodyTop - 6} rx={R * 0.6} ry={ER * 0.45} fill="#fff" opacity={0.7} />}
      {!ghost && <rect x={-70} y={bodyTop - 7 - 4 * slot} width={140} height={14 + 6 * slot} rx={7} fill={SC.lilacD} stroke={SC.ink} strokeWidth={3} />}
      {!ghost && (
        <g transform={`translate(${look * 8} 0)`}>
          <ellipse cx={-42} cy={eyeY} rx={18} ry={23 * blink} fill="#fff" stroke={SC.ink} strokeWidth={4.5} />
          <ellipse cx={42} cy={eyeY} rx={18} ry={23 * blink} fill="#fff" stroke={SC.ink} strokeWidth={4.5} />
          {blink > 0.5 && <g><circle cx={-40 + look * 6} cy={eyeY + 3} r={9} fill={SC.ink} /><circle cx={44 + look * 6} cy={eyeY + 3} r={9} fill={SC.ink} />
            <circle cx={-37 + look * 6} cy={eyeY} r={3} fill="#fff" /><circle cx={47 + look * 6} cy={eyeY} r={3} fill="#fff" /></g>}
          <path d={`M -62 ${eyeY - 32 + brow} L -24 ${eyeY - 36 - brow * 0.4}`} stroke={SC.ink} strokeWidth={6.5} strokeLinecap="round" />
          <path d={`M 62 ${eyeY - 32 + brow} L 24 ${eyeY - 36 - brow * 0.4}`} stroke={SC.ink} strokeWidth={6.5} strokeLinecap="round" />
          <ellipse cx={-70} cy={mouthY - 10} rx={15} ry={8} fill={SC.peach} opacity={0.6} />
          <ellipse cx={70} cy={mouthY - 10} rx={15} ry={8} fill={SC.peach} opacity={0.6} />
          <path d={mouth} transform={`translate(0 ${mouthY})`} stroke={SC.ink} strokeWidth={6.5} fill={em === 'surprised' ? SC.ink : 'none'} strokeLinecap="round" />
        </g>
      )}
      {!ghost && <>{arm(-1)}{arm(1)}</>}
      {!ghost && sq > 0.02 && [0, 1, 2, 3, 4].map((k) => <circle key={`cr${k}`} cx={(h01(k, 11) - 0.5) * W} cy={-H * 0.3 + 140 * (1 - sq * 8) * h01(k, 12)} r={4 + 3 * h01(k, 13)} fill={SC.powder} stroke={SC.ink} strokeWidth={2} />)}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow && !ghost && rise > 0.6 && <ContactShadow cx={0} cy={8} rx={R + 30} ry={20} opacity={0.3} />}
      <defs><clipPath id={`${id}g`}><rect x={-700} y={-1500} width={1400} height={1500 + 22} /></clipPath></defs>
      <g clipPath={rise < 1 ? `url(#${id}g)` : undefined}>
        <g transform={`translate(0 ${lift})`}>{body}</g>
      </g>
      {rise > 0.02 && rise < 1 && [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <circle key={k} cx={(h01(k, 1) - 0.5) * 380} cy={-20 - 160 * rise * h01(k, 4)} r={7 + 7 * h01(k, 9)} fill={SC.powder} stroke={SC.ink} strokeWidth={2.5} opacity={1 - rise * 0.5} />
      ))}
    </g>
  );
};

/** a small mono label on a lead line, sized to its string */
export const Tag: React.FC<{text: string; x: number; y: number; size?: number; op?: number}> = ({text, x, y, size = 22, op = 1}) => {
  const w = monoW(text, size) + 22;
  return (
    <g opacity={op}>
      <rect x={x} y={y - size * 0.8} width={w} height={size * 1.6} rx={5} fill={SC.parchment} stroke={SC.ink} strokeWidth={3} />
      <text x={x + w / 2} y={y + size * 0.34} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill={SC.ink}>{text}</text>
    </g>
  );
};

export interface RatingCardProps {
  f: number;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  /** 0..5 boxes lit on the FRONT (fractional fades the next) */
  lit?: number;
  /** 0..1 pencil marks: the PROBLEMS lines on the back, the circle on the front */
  pencil?: number;
  /** front box index circled in pencil, -1 none */
  circled?: number;
  /** 0 face up (FRONT: the rating), 1 face down (BACK: PROBLEMS and TRAVEL ADVICE); a flip passes edge-on */
  down?: number;
  /** 0..1 the TRAVEL ADVICE tab on the back glows (peach, never a danger hue) */
  travel?: number;
  /** a RE-GRADED stamp on the back, 0..1, in ink */
  stamp?: number;
  /** dashed blueprint marks a ghost presses onto the back, 0..1 */
  ghostMarks?: number;
  shadow?: boolean;
}

/** origin is the card's centre. FRONT is the human's rating; BACK carries the inputs (PROBLEMS, TRAVEL ADVICE). */
export const RatingCard: React.FC<RatingCardProps> = ({f, x, y, s = 1, rot = 0, lit = 0, pencil = 0, circled = -1, down = 0, travel = 0, stamp = 0, ghostMarks = 0, shadow = true}) => {
  const w = 320, h = 220;
  const flip = Math.cos(Math.PI * clamp01(down));
  const showBack = down > 0.5;
  const wob = 1.2 * Math.sin(f / 17 + x * 0.01);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot + wob}) scale(${s * Math.max(0.04, Math.abs(flip))} ${s})`}>
      {shadow && <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} rx={10} fill="#000" opacity={0.25} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={showBack ? '#F1E6CC' : SC.parchment} stroke={SC.ink} strokeWidth={5} />
      {showBack ? (
        <g>
          <text x={-w / 2 + 16} y={-h / 2 + 32} fontFamily={MONO} fontWeight={800} fontSize={18} fill={SC.ink}>PROBLEMS</text>
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <line x1={-w / 2 + 16} y1={-h / 2 + 64 + k * 30} x2={w / 2 - 16} y2={-h / 2 + 64 + k * 30} stroke="#CDBB98" strokeWidth={2} />
              <path d={`M ${-w / 2 + 20} ${-h / 2 + 58 + k * 30} q 14 -8 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0`} stroke={SC.pencil} strokeWidth={3} fill="none" strokeDasharray={`${280 * clamp01(pencil * 3 - k)} 600`} />
              {ghostMarks > 0 && <path d={`M ${-w / 2 + 30} ${-h / 2 + 70 + k * 30} l ${240 * clamp01(ghostMarks * 3 - k)} -4`} stroke={SC.ink} strokeWidth={3} strokeDasharray="8 7" opacity={0.6} />}
            </g>
          ))}
          <rect x={-w / 2 + 16} y={h / 2 - 54} width={w - 32} height={40} rx={6} fill={travel > 0 ? '#FBD9C8' : '#E9DCC0'} stroke={SC.ink} strokeWidth={3} />
          {travel > 0 && <rect x={-w / 2 + 10} y={h / 2 - 60} width={w - 20} height={52} rx={9} fill="none" stroke={SC.peach} strokeWidth={7} opacity={travel * (0.6 + 0.4 * Math.sin(f / 4))} />}
          <text x={0} y={h / 2 - 27} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={SC.ink}>TRAVEL ADVICE</text>
          {stamp > 0 && (
            <g transform={`translate(70 -20) rotate(-12) scale(${1 + 0.3 * (1 - stamp)})`} opacity={stamp}>
              <rect x={-86} y={-24} width={172} height={48} rx={6} fill={SC.parchment} stroke={SC.ink} strokeWidth={5} />
              <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={SC.ink}>RE-GRADED</text>
            </g>
          )}
        </g>
      ) : (
        <g>
          <text x={-w / 2 + 16} y={-h / 2 + 30} fontFamily={MONO} fontWeight={800} fontSize={18} fill={SC.ink}>DANGER RATING</text>
          {DANGER.map((c, i) => {
            const k = clamp01(lit - i);
            const bx = -w / 2 + 16 + i * 59, by = -h / 2 + 60;
            return (
              <g key={i}>
                <rect x={bx} y={by} width={50} height={56} rx={6} fill={k > 0 ? c : '#F2EBDA'} opacity={k > 0 ? 0.35 + 0.65 * k : 1} stroke={SC.ink} strokeWidth={3} />
                {i === 1 && k > 0 && <rect x={bx + 36} y={by + 4} width={10} height={48} rx={4} fill="#C9A51F" opacity={k} />}
                {i === 4 && k > 0 && <rect x={bx + 4} y={by + 4} width={42} height={48} rx={4} fill="none" stroke="#fff" strokeWidth={3} opacity={k} />}
                <text x={bx + 25} y={by + 36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={i >= 3 && k > 0.5 ? '#fff' : SC.ink}>{i + 1}</text>
                {circled === i && <ellipse cx={bx + 25} cy={by + 28} rx={34} ry={36} fill="none" stroke={SC.pencil} strokeWidth={5} strokeDasharray={`${240 * clamp01(pencil)} 400`} />}
              </g>
            );
          })}
          <text x={0} y={h / 2 - 22} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={16} fill="#8C7F66">RATED BY THE FORECASTER</text>
        </g>
      )}
    </g>
  );
};
