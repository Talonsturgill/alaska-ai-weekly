import React from 'react';
import {objectAct, ObjectAct} from './objectact';
import {tones, FormGradient, RimLight} from './lighting';

// =============================================================================
// PennyTag: PENNY, a two-sided kraft price tag with a face (NET-NEW 2026-12-17, "Two Jobs").
//
// A reusable faced hero for any story where ONE tool does TWO jobs, or where a price meets a person:
// a pricing rule, a sale, a fee, a schedule card. Hand-cut kraft card with clipped top corners, a brass
// eyelet, a twine loop, and a face on BOTH sides, so a flip through edge-on is a change of job, not of
// character.
//   side A ('schedule'): a ferry schedule card, navy printed band with a small ferry glyph, two ink-dot
//          eyes with lids, a stamped smile, and an ON TIME stamp box whose fill is `onTime` 0..1.
//   side B ('price'):    a price field with a big '$' and up-chevrons (`priceUp` 0..1 stacks 0 to 3; a
//          number on a prop is a claim, so it never prints digits), a brass jeweler's LOUPE for the left
//          eye (`loupe` 0..1 opens it, 0 closes it like an eyelid with a lash line), an ink-dot right eye,
//          `wiggle` 0..1 jitters the '$' and chevrons (the cursor beat), and `note` 0..1 slaps a yellow
//          sticky note over the loupe carrying `noteText` (one or two lines).
// Drawn with its HANG POINT (the twine's top) at (0, 0) before `x, y, s`. The card is PT_W wide and PT_H
// tall below a twine of `stringLen`.
//   flip 0..1      0 = side A facing, 1 = side B, edge-on at 0.5 (scaleX = cos)
//   cues/toward    objectAct beats (anticipate, lean, eyes widen, settle)
//   mood           'calm' | 'proud' | 'curious' | 'eager' | 'guilty' | 'blind'
//   whatIf 0..1    the '$' and chevrons go from ink to violet (violet means only the hypothetical); dashed draws the '$' as a dashed outline
//   rim 0..1 / rimColor  the far-edge rim (teal window rim by default; 0 off the window)
//   look -1..1     extra eye direction
// Ink #2A211B, outline 6 px at scale 1, rim light on the key side (keySide -1 left, 1 right).
// =============================================================================

export const PT = {
  ink: '#2A211B', kraft: '#C89B62', kraftD: '#A47A45', kraftL: '#E2BE88', paper: '#F4ECDA', navy: '#2E7F86', navyD: '#1F5A63',
  brass: '#C9A247', brassD: '#8E6E25', lens: '#DCEBEE', lensD: '#9FC1C8', note: '#F2E35B', noteD: '#C9B93A', violet: '#7A5BC2', twine: '#D8C49A',
};
export const PT_W = 300, PT_H = 400;
export type PennyMood = 'calm' | 'proud' | 'curious' | 'eager' | 'guilty' | 'blind';

const MONO = "'JetBrains Mono', monospace";
const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const PennyTag: React.FC<{
  f: number; x: number; y: number; s?: number; flip?: number; sway?: number; stringLen?: number;
  cues?: number[]; toward?: number; seed?: number; look?: number; mood?: PennyMood;
  onTime?: number; priceUp?: number; loupe?: number; wiggle?: number; note?: number; noteText?: string[]; whatIf?: number; dashed?: boolean;
  keySide?: number; blink?: boolean; shadow?: boolean; rim?: number; rimColor?: string;
}> = ({f, x, y, s = 1, flip = 0, sway = 0, stringLen = 70, cues = [], toward = 1, seed = 0, look = 0, mood = 'calm',
  onTime = 1, priceUp = 0, loupe = 1, wiggle = 0, note = 0, noteText = [], whatIf = 0, dashed = false, keySide = -1, blink = true, shadow = true, rim = 1, rimColor = '#6FB3B8'}) => {
  const a: ObjectAct = objectAct(f, cues, {toward: cues.map(() => toward), seed});
  const ink = PT.ink;
  const W = PT_W, H = PT_H;
  const ang = clamp01(flip) * Math.PI;
  const sx = Math.cos(ang);
  const sideB = sx < 0;
  const swing = Math.sin(f / 23 + seed) * 3.2 + Math.sin(f / 9.7 + seed * 2) * 0.8 + sway + a.lean * 0.6;
  const breathe = 1 + 0.01 * Math.sin(f / 17 + seed);
  const lookX = Math.max(-1, Math.min(1, look + a.lookMix * a.lookDir + a.saccade * 0.3));
  const wide = Math.max(a.wide, mood === 'eager' ? 0.7 : 0);
  const T = tones(PT.kraft);
  const gid = `pt-${Math.round(x)}-${Math.round(y)}-${seed}`;
  const top = stringLen;
  // soft hand-cut card: rounded clipped corners and a slightly bowed bottom edge
  const body = `M ${-W / 2 + 58} ${top} L ${W / 2 - 58} ${top} Q ${W / 2 - 30} ${top} ${W / 2 - 14} ${top + 22} L ${W / 2 - 4} ${top + 46} Q ${W / 2} ${top + 60} ${W / 2} ${top + 80} L ${W / 2} ${top + H - 22} Q ${W / 2} ${top + H} ${W / 2 - 22} ${top + H + 2} Q 0 ${top + H + 12} ${-W / 2 + 22} ${top + H + 2} Q ${-W / 2} ${top + H} ${-W / 2} ${top + H - 22} L ${-W / 2} ${top + 80} Q ${-W / 2} ${top + 60} ${-W / 2 + 4} ${top + 46} L ${-W / 2 + 14} ${top + 22} Q ${-W / 2 + 30} ${top} ${-W / 2 + 58} ${top} Z`;
  const priceInk = mixHex(ink, PT.violet, clamp01(whatIf));
  const eyeY = top + 150;
  const closed = blink && a.blink && f > 20 && mood !== 'eager';

  const inkEye = (cx: number, r = 22) => (
    <g>
      <circle cx={cx} cy={eyeY} r={r + 5} fill={PT.paper} stroke={ink} strokeWidth={4.5} />
      {closed ? (
        <g>
          <path d={`M${cx - r} ${eyeY} Q${cx} ${eyeY + 10} ${cx + r} ${eyeY}`} stroke={ink} strokeWidth={5} fill={PT.kraftD} strokeLinecap="round" />
          {[-12, 0, 12].map((lx) => <path key={lx} d={`M${cx + lx} ${eyeY + 6} l${lx * 0.2} 7`} stroke={ink} strokeWidth={3} strokeLinecap="round" />)}
        </g>
      ) : (
        <g>
          <circle cx={cx + lookX * 8} cy={eyeY - wide * 2} r={11 - wide} fill={ink} />
          <circle cx={cx + lookX * 8 - 4} cy={eyeY - 5 - wide * 2} r={3.6} fill="#FFFFFF" />
          {mood === 'guilty' && <path d={`M${cx - r - 4} ${eyeY - r * 0.4} L${cx + r + 4} ${eyeY - r * 0.2} L${cx + r + 4} ${eyeY - r - 6} L${cx - r - 4} ${eyeY - r - 6} Z`} fill={PT.kraftD} stroke={ink} strokeWidth={3.5} />}
        </g>
      )}
    </g>
  );
  const brow = (cx: number, side: number) => {
    const lift = (mood === 'proud' ? -6 : mood === 'curious' ? -9 : mood === 'eager' ? -12 : mood === 'guilty' ? 4 : 0) + a.brow;
    const tilt = (mood === 'curious' ? 8 : mood === 'guilty' ? -10 : 0) * side;
    return <path d={`M${cx - 26} ${eyeY - 44} Q${cx} ${eyeY - 54} ${cx + 26} ${eyeY - 44}`} stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round"
      transform={`translate(0 ${lift}) rotate(${tilt} ${cx} ${eyeY - 48})`} />;
  };

  const sideAFace = (
    <g>
      {/* printed navy band with a ferry glyph */}
      <rect x={-W / 2 + 20} y={top + 62} width={W - 40} height={44} rx={6} fill={PT.navy} stroke={ink} strokeWidth={4} />
      <g transform={`translate(${-W / 2 + 62} ${top + 92})`}>
        <path d="M-26 0 L26 0 L18 10 L-20 10 Z" fill="#F2EFE6" stroke={ink} strokeWidth={2.5} />
        <rect x={-12} y={-12} width={22} height={12} rx={2} fill="#F2EFE6" stroke={ink} strokeWidth={2.5} />
        <rect x={-6} y={-19} width={5} height={8} fill="#2E7F86" stroke={ink} strokeWidth={1.8} />
      </g>
      {[0, 1, 2].map((i) => <rect key={i} x={-W / 2 + 106 + i * 54} y={top + 78} width={40} height={10} rx={3} fill={PT.navyD} />)}
      {inkEye(-62)}
      {inkEye(62)}
      {brow(-62, -1)}
      {brow(62, 1)}
      {/* stamped smile */}
      <path d={`M-58 ${top + 222} Q0 ${top + 222 + (mood === 'proud' ? 34 : mood === 'guilty' ? 4 : 24)} 58 ${top + 222}`} stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* the ON TIME stamp box */}
      <g transform={`translate(0 ${top + 310}) rotate(-4)`}>
        <rect x={-104} y={-32} width={208} height={64} rx={8} fill={PT.paper} stroke={PT.navy} strokeWidth={6} />
        <rect x={-96} y={-24} width={192 * clamp01(onTime)} height={48} rx={4} fill={PT.navy} opacity={0.14} />
        <text x={0} y={13} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} letterSpacing={2} fill={PT.navy} opacity={clamp01(onTime * 1.4)}>ON TIME</text>
      </g>
    </g>
  );

  const up = clamp01(priceUp) * 3;
  const jit = wiggle > 0 ? Math.sin(f * 1.9 + seed) * 7 * wiggle : 0;
  const jitY = wiggle > 0 ? Math.cos(f * 2.3 + seed) * 4 * wiggle : 0;
  const lo = clamp01(loupe);
  const sideBFace = (
    <g>
      {/* the price field */}
      <rect x={-W / 2 + 24} y={top + 232} width={W - 48} height={140} rx={10} fill={PT.paper} stroke={ink} strokeWidth={5} />
      <g transform={`translate(${-40 + jit} ${top + 330 + jitY}) scale(${1 + 0.12 * clamp01(priceUp)})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={96} fill={dashed ? 'none' : priceInk} stroke={dashed ? PT.violet : ink} strokeWidth={dashed ? 4 : 2} strokeDasharray={dashed ? '8 6' : undefined}>$</text>
      </g>
      {[0, 1, 2].map((i) => {
        const k = clamp01(up - i);
        if (k <= 0.01) return null;
        return (
          <path key={i} d={`M${60 + jit * 0.6} ${top + 340 - i * 30 + (1 - k) * 18 + jitY} l24 -20 l24 20`} stroke={priceInk} strokeWidth={9} fill="none"
            strokeLinecap="round" strokeLinejoin="round" opacity={k} />
        );
      })}
      {/* right eye: an ink dot */}
      {inkEye(70, 20)}
      {brow(70, 1)}
      {/* left eye: the brass loupe on a short arm */}
      <g transform={`translate(-58 ${eyeY - 4})`}>
        <path d="M30 -30 L56 -58" stroke={PT.brassD} strokeWidth={8} strokeLinecap="round" />
        <circle r={56} fill={PT.brassD} stroke={ink} strokeWidth={5} />
        <circle r={47} fill={PT.brass} stroke={ink} strokeWidth={3} />
        <circle r={38} fill={PT.lens} stroke={ink} strokeWidth={3.5} />
        {lo > 0.02 && (
          <g>
            <circle cx={lookX * 10} cy={-wide * 2} r={(15 + wide * 5) * lo} fill={ink} />
            <circle cx={lookX * 10 - 5} cy={-6} r={4.5 * lo} fill="#FFFFFF" />
          </g>
        )}
        {/* the lid: kraft closes down over the lens as loupe -> 0 */}
        {lo < 0.98 && (
          <g>
            <clipPath id={`${gid}-lens`}><circle r={38} /></clipPath>
            <rect x={-40} y={-40} width={80} height={80 * (1 - lo)} fill={PT.kraftD} clipPath={`url(#${gid}-lens)`} />
            <path d={`M-38 ${-40 + 80 * (1 - lo)} L38 ${-40 + 80 * (1 - lo)}`} stroke={ink} strokeWidth={4.5} clipPath={`url(#${gid}-lens)`} />
            {lo < 0.15 && [-20, -6, 8, 22].map((lx) => <path key={lx} d={`M${lx} 38 l${lx * 0.15} 8`} stroke={ink} strokeWidth={3} strokeLinecap="round" />)}
          </g>
        )}
        <ellipse cx={-14} cy={-18} rx={12} ry={7} fill="#FFFFFF" opacity={0.5} />
        <path d={`M-58 ${-62 + (mood === 'eager' ? -8 : mood === 'curious' ? -5 : 0) + a.brow} Q-10 -76 40 -66`} stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
      {/* mouth: a thin stamped line, a grin when eager, a wobble when guilty */}
      <path d={mood === 'guilty' ? `M-8 ${top + 214} q15 -8 30 0 q15 8 30 0` : `M-14 ${top + 214} Q22 ${top + 214 + (mood === 'eager' ? 14 : mood === 'blind' ? 2 : 8)} 62 ${top + 210}`}
        stroke={ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      {/* the sticky note over the loupe */}
      {note > 0.01 && (() => {
        const k = clamp01(note);
        const sq = k < 1 ? 1 + 0.18 * Math.sin(k * Math.PI) : 1;
        const lines = noteText.length ? noteText : [''];
        return (
          <g transform={`translate(${-58 - (1 - k) * 220} ${eyeY - 4 - (1 - k) * 160}) rotate(${-8 + (1 - k) * 30}) scale(${sq} ${1 / sq})`} opacity={Math.min(1, k * 3)}>
            <rect x={-82} y={-86} width={170} height={140} fill="#000" opacity={0.25} transform="translate(6 8)" />
            <rect x={-82} y={-86} width={170} height={140} fill={PT.note} stroke={ink} strokeWidth={4} />
            <rect x={-82} y={-86} width={170} height={26} fill={PT.noteD} opacity={0.6} />
            {lines.map((l, i) => (
              <text key={i} x={3} y={-12 + i * 34 - (lines.length - 1) * 10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} letterSpacing={1} fill={ink}>{l}</text>
            ))}
          </g>
        );
      })()}
    </g>
  );

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`rotate(${swing}) translate(0 ${-a.lift * 0.4})`}>
        {/* twine */}
        <path d={`M0 0 Q${4 * Math.sin(f / 31)} ${top * 0.5} 0 ${top + 22}`} stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d={`M0 0 Q${4 * Math.sin(f / 31)} ${top * 0.5} 0 ${top + 22}`} stroke={PT.twine} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <circle cx={0} cy={0} r={7} fill={ink} />
        <g transform={`translate(0 ${top}) scale(${Math.max(0.03, Math.abs(sx)) * breathe * a.sx} ${a.sy / breathe}) translate(0 ${-top})`}>
          <defs><FormGradient id={gid} t={T} /></defs>
          {shadow && <path d={body} transform="translate(10 12)" fill="#000" opacity={0.24} />}
          <path d={body} fill={`url(#${gid})`} stroke={ink} strokeWidth={6} strokeLinejoin="round" />
          {/* paper tooth and a core shade on the far side */}
          {Array.from({length: 14}, (_, i) => (
            <circle key={i} cx={-W / 2 + 26 + ((i * 97) % (W - 52))} cy={top + 60 + ((i * 53) % (H - 80))} r={1.6} fill={PT.kraftD} opacity={0.6} />
          ))}
          <path d={`M${-keySide * (W / 2 - 4)} ${top + 50} L${-keySide * (W / 2 - 4)} ${top + H - 4} L${-keySide * (W / 2 - 40)} ${top + H - 4} L${-keySide * (W / 2 - 40)} ${top + 64} Z`} fill={PT.kraftD} opacity={0.35} />
          <RimLight d={`M ${-keySide * (W / 2 - 5)} ${top + 82} L ${-keySide * (W / 2 - 5)} ${top + H - 24}`} w={6} color={rimColor} opacity={0.75 * rim} />
          <RimLight d={`M ${-W / 2 + 60} ${top + 4} L ${W / 2 - 60} ${top + 4}`} w={4} opacity={0.45 * rim} />
          {/* eyelet */}
          <circle cx={0} cy={top + 24} r={13} fill={PT.brass} stroke={ink} strokeWidth={4} />
          <circle cx={0} cy={top + 24} r={6} fill={ink} />
          {sideB ? <g transform="scale(-1 1)"><g transform="scale(-1 1)">{sideBFace}</g></g> : sideAFace}
        </g>
      </g>
    </g>
  );
};

/** the card's bottom-centre in the tag's local frame (before x, y, s), for a hand-over or a twine drop */
export const ptFoot = (stringLen = 70) => ({x: 0, y: stringLen + PT_H});
