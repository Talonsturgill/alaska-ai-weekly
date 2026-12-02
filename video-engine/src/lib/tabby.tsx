import React from 'react';
import {ContactShadow} from './lighting';
import {MONO, monoW} from './prospect';

/**
 * TABBY family (net-new 2026-12-02, "It Came in the Box").
 *
 * Tabby is a low, wide sticky-flag tape-dispenser with a face. Its ONE act is to feed a flag out of
 * its slot mouth and hold it up for a person to take. It never stamps, signs, writes or decides, so it is
 * the shelf's human-in-the-loop AI: a tool that flags something for a lawyer, an editor or an inspector.
 * Shape language: a low wide weighted desk tape-dispenser, aubergine lacquer, a curved brass snout, a cream face plate.
 *
 * RenewalParcel is a kraft parcel with a hinged lid, string, tape slots and a cream tag; its params let a
 * film carry it through states (sealed, open, taped with the office's manila policy tape, a vendor's sticky note).
 */
export const TB = {
  ink: '#26211C',
  shell: '#8E2F6B',
  shellL: '#B04A8A',
  shellD: '#5E1C47',
  brass: '#C9A045',
  face: '#FFF4DE',
  flag: '#F2C230',
  flagD: '#C99A12',
  kraft: '#C49A6C',
  kraftL: '#D9B588',
  kraftD: '#A57C50',
  cream: '#FFF4DE',
  manila: '#C9A24A',
  manilaL: '#DDBB6A',
  blue: '#BFD9E8',
  blueD: '#8FB4C9',
  cheek: '#F7A48A',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const h01 = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** cue envelope: anticipation squash, a hop with overshoot, a settle (frames) */
export function tabbyHop(f: number, cues: number[] = []): {hop: number; sq: number} {
  let best = 1e9;
  for (const c of cues) {
    const t = f - c;
    if (t >= -6 && t < 40 && Math.abs(t) < Math.abs(best)) best = t;
  }
  if (best > 40) return {hop: 0, sq: 0};
  if (best < 0) return {hop: 0, sq: 0.1 * (1 + best / 6) * (best > -6 ? 1 : 0)};
  const u = best / 24;
  const hop = Math.exp(-4 * u) * Math.max(0, Math.sin(Math.PI * Math.min(1, best / 9)));
  const sq = -Math.exp(-4 * u) * Math.cos(10 * u) * 0.1;
  return {hop, sq};
}

export type TabbyEmotion = 'curious' | 'eager' | 'proud' | 'sheepish' | 'steady' | 'surprised' | 'shy';

export interface TabbyProps {
  f: number;
  /** base centre where it sits on a surface, parent px; the snout points right (facing 1) */
  x: number;
  y: number;
  s?: number;
  facing?: 1 | -1;
  emotion?: TabbyEmotion;
  /** 0..1 a flag feeds out of the brass snout and lifts, held up for a hand to take */
  flag?: number;
  /** 0..1 the fed flag is pulled away (by a hand) to the right and off the snout */
  taken?: number;
  flagText?: string;
  /** -1..1 look direction */
  look?: number;
  /** frames Tabby performs on (rock back, push the flag, settle) */
  cues?: number[];
  /** 0..1 the roll on top turns (flags winding out) */
  spin?: number;
  /** dashed ghost outline only */
  ghost?: boolean;
  shadow?: boolean;
  /** idle gain, 0 freezes */
  gain?: number;
}

/** Tabby: a LOW WIDE weighted desk tape-dispenser (about 2.2 : 1) in aubergine lacquer with a curved brass
 *  snout at the front. A flag feeds out over the snout's cutting edge and lifts toward a hand. A wound roll
 *  of flags sits in its cradle on top; a cream face plate on its flank carries two eyes and a small mouth. */
export const Tabby: React.FC<TabbyProps> = ({
  f, x, y, s = 1, facing = 1, emotion = 'curious', flag = 0, taken = 0, flagText, look = 0, cues = [], spin = 0,
  ghost = false, shadow = true, gain = 1,
}) => {
  const W = 300, H = 136;
  const {hop, sq} = tabbyHop(f, cues);
  const breath = 1 + 0.016 * gain * Math.sin(f / 12 + x * 0.01);
  const rock = 2.2 * gain * Math.sin(f / 27 + x * 0.004) - 7 * hop;
  const blink = (f + Math.round(x)) % 89 < 4 ? 0.12 : 1;
  const em = emotion;
  const top = -H;
  const eyeY = top + 62, mouthY = top + 98, faceX = -28;
  const brow = em === 'sheepish' || em === 'shy' ? 6 : em === 'surprised' ? -10 : em === 'proud' ? -4 : 0;
  const mouthD = em === 'eager' || em === 'proud' ? 'M -22 -3 Q 0 14 22 -3' : em === 'sheepish' ? 'M -18 5 Q 0 -3 18 5'
    : em === 'surprised' ? 'M -10 0 Q 0 -8 10 0 Q 0 12 -10 0' : 'M -20 0 Q 0 8 20 0';
  const fl = clamp01(flag);
  const tk = clamp01(taken);
  const id = `tabby${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const dash = ghost ? '14 10' : undefined;
  // the body: a rounded slab, higher at the back, sloping to the snout
  const bodyD = `M ${-W / 2 + 30} 0 L ${W / 2 - 40} 0 Q ${W / 2 - 10} 0 ${W / 2 - 14} ${-H * 0.42} L ${W / 2 - 40} ${-H * 0.78}
    Q ${W / 2 - 60} ${-H} ${W / 2 - 110} ${-H} L ${-W / 2 + 40} ${-H} Q ${-W / 2} ${-H} ${-W / 2} ${-H + 40} L ${-W / 2} -30 Q ${-W / 2} 0 ${-W / 2 + 30} 0 Z`;
  // the brass snout: a curved beak at the front edge
  const snX = W / 2 - 14, snY = -H * 0.5;
  const snoutD = `M ${snX - 30} ${snY - 22} Q ${snX + 26} ${snY - 30} ${snX + 46} ${snY - 4} L ${snX + 30} ${snY + 6} Q ${snX + 6} ${snY - 6} ${snX - 30} ${snY + 12} Z`;
  // the fed flag rises from the snout tip, then slides away right when taken
  const flagLen = 30 + 170 * fl;
  const flagW = flagText ? Math.max(110, monoW(flagText, 24) + 28) : 110;
  const fx = snX + 40 + 260 * tk, fy = snY - 6 - 40 * tk;
  const flagWob = 4 * Math.sin(f / 6) * fl * (1 - tk);
  const rollR = 44;
  // the flag's label is counter-mirrored at run time; the parent mirror is applied outside `body`
  const unmirror = facing;
  const rollCx = -34, rollCy = top - rollR + 16;
  const body = (
    <g transform={`translate(0 ${-hop * 18}) rotate(${rock} ${-W / 2} 0) scale(${1 + sq * 0.6} ${(1 - sq) * breath})`}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={TB.shellL} /><stop offset="0.45" stopColor={TB.shell} /><stop offset="1" stopColor={TB.shellD} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#F1D58A" /><stop offset="0.5" stopColor={TB.brass} /><stop offset="1" stopColor="#8E6A22" />
        </linearGradient>
      </defs>
      {/* the roll in its cradle */}
      <path d={`M ${rollCx - rollR - 14} ${top + 18} Q ${rollCx} ${top + 40} ${rollCx + rollR + 14} ${top + 18}`} stroke={TB.ink} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={dash} />
      {!ghost && <path d={`M ${rollCx - rollR - 14} ${top + 18} Q ${rollCx} ${top + 40} ${rollCx + rollR + 14} ${top + 18}`} stroke={TB.shellD} strokeWidth={12} fill="none" strokeLinecap="round" />}
      <circle cx={rollCx} cy={rollCy} r={rollR} fill={ghost ? 'none' : TB.flag} stroke={TB.ink} strokeWidth={6} strokeDasharray={dash} />
      {!ghost && [0.78, 0.56, 0.34].map((k, i) => (
        <circle key={i} cx={rollCx} cy={rollCy} r={rollR * k} fill="none" stroke={TB.flagD} strokeWidth={2.5} />
      ))}
      {!ghost && <g transform={`rotate(${spin * 360 + f * 0.4 * gain} ${rollCx} ${rollCy})`}>
        <circle cx={rollCx} cy={rollCy} r={12} fill={TB.brass} stroke={TB.ink} strokeWidth={4} />
        <line x1={rollCx - 9} y1={rollCy} x2={rollCx + 9} y2={rollCy} stroke={TB.ink} strokeWidth={3} />
      </g>}
      {/* the flag tape running from the roll to the snout */}
      {!ghost && <path d={`M ${rollCx + rollR - 4} ${rollCy + 10} Q ${snX - 60} ${top - 6} ${snX - 6} ${snY - 18}`} stroke={TB.flag} strokeWidth={12} fill="none" />}
      {!ghost && <path d={`M ${rollCx + rollR - 4} ${rollCy + 10} Q ${snX - 60} ${top - 6} ${snX - 6} ${snY - 18}`} stroke={TB.ink} strokeWidth={2} fill="none" opacity={0.6} />}
      {/* body */}
      <path d={bodyD} fill={ghost ? 'none' : `url(#${id}s)`} stroke={TB.ink} strokeWidth={7} strokeLinejoin="round" strokeDasharray={dash} />
      {!ghost && <path d={`M ${-W / 2 + 30} ${-H + 14} L ${W / 2 - 118} ${-H + 14}`} stroke="#fff" strokeWidth={9} strokeLinecap="round" opacity={0.32} />}
      {!ghost && <path d={`M ${-W / 2 + 22} -16 L ${W / 2 - 50} -16`} stroke={TB.shellD} strokeWidth={10} strokeLinecap="round" opacity={0.55} />}
      {/* weighted base plate */}
      <rect x={-W / 2 + 6} y={-12} width={W - 40} height={14} rx={7} fill={ghost ? 'none' : '#3E1530'} stroke={TB.ink} strokeWidth={5} strokeDasharray={dash} />
      {/* brass snout with a toothed cutting edge */}
      <path d={snoutD} fill={ghost ? 'none' : `url(#${id}b)`} stroke={TB.ink} strokeWidth={6} strokeLinejoin="round" strokeDasharray={dash} />
      {!ghost && Array.from({length: 6}).map((_, k) => (
        <path key={k} d={`M ${snX + 30 + k * 3} ${snY + 4 - k * 1.6} l 3 6`} stroke={TB.ink} strokeWidth={2} />
      ))}
      {/* the fed flag */}
      {fl > 0.01 && (
        <g transform={`translate(${fx} ${fy}) rotate(${-8 + flagWob - 18 * tk})`} opacity={1 - clamp01((tk - 0.8) * 5)}>
          <path d={`M 0 0 L 0 ${-flagLen} L ${flagW} ${-flagLen + 6} L ${flagW - 16} ${-flagLen + 26} L ${flagW} ${-flagLen + 46} L 16 ${-flagLen + 44} L 16 0 Z`}
            fill={ghost ? 'none' : TB.flag} stroke={TB.ink} strokeWidth={5} strokeLinejoin="round" strokeDasharray={dash} />
          {!ghost && <rect x={3} y={-flagLen + 6} width={7} height={flagLen - 10} rx={3} fill="#fff" opacity={0.35} />}
          {flagText && fl > 0.6 && (
            <g transform={`translate(${flagW / 2 + 4} ${-flagLen + 31})`}>
              <text x={0} y={0} transform={`scale(${unmirror} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={TB.ink}
                opacity={clamp01((fl - 0.6) * 3)}>{flagText}</text>
            </g>
          )}
        </g>
      )}
      {/* face plate on the flank */}
      <rect x={faceX - 62} y={top + 32} width={124} height={90} rx={26} fill={ghost ? 'none' : TB.face} stroke={TB.ink} strokeWidth={5} strokeDasharray={dash} />
      {!ghost && (
        <g transform={`translate(${faceX + look * 8} 0)`}>
          <ellipse cx={-26} cy={eyeY} rx={12} ry={15 * blink} fill="#fff" stroke={TB.ink} strokeWidth={4} />
          <ellipse cx={26} cy={eyeY} rx={12} ry={15 * blink} fill="#fff" stroke={TB.ink} strokeWidth={4} />
          {blink > 0.5 && <g><circle cx={-24 + look * 4} cy={eyeY + 2} r={6.5} fill={TB.ink} /><circle cx={28 + look * 4} cy={eyeY + 2} r={6.5} fill={TB.ink} />
            <circle cx={-22 + look * 4} cy={eyeY - 1} r={2.2} fill="#fff" /><circle cx={30 + look * 4} cy={eyeY - 1} r={2.2} fill="#fff" /></g>}
          <path d={`M -40 ${eyeY - 22 + brow} L -14 ${eyeY - 25 - brow * 0.4}`} stroke={TB.ink} strokeWidth={5} strokeLinecap="round" />
          <path d={`M 40 ${eyeY - 22 + brow} L 14 ${eyeY - 25 - brow * 0.4}`} stroke={TB.ink} strokeWidth={5} strokeLinecap="round" />
          <ellipse cx={-46} cy={mouthY - 8} rx={10} ry={6} fill={TB.cheek} opacity={0.7} />
          <ellipse cx={46} cy={mouthY - 8} rx={10} ry={6} fill={TB.cheek} opacity={0.7} />
          <path d={mouthD} transform={`translate(0 ${mouthY})`} stroke={TB.ink} strokeWidth={5} fill={em === 'surprised' ? TB.ink : 'none'} strokeLinecap="round" />
        </g>
      )}
      {/* rubber feet */}
      {[-1, 1].map((side) => (
        <rect key={side} x={side * 92 - 22} y={-2} width={44} height={12} rx={6} fill={ghost ? 'none' : '#2A1020'} stroke={TB.ink} strokeWidth={4} strokeDasharray={dash} />
      ))}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
      {shadow && !ghost && <ContactShadow cx={0} cy={8} rx={W * 0.58 * (1 - hop * 0.2)} ry={16} opacity={0.32} />}
      {body}
    </g>
  );
};

export interface RenewalParcelProps {
  f: number;
  /** base centre on the surface, parent px */
  x: number;
  y: number;
  s?: number;
  /** 0..1 lid lifted on its back hinge */
  open?: number;
  /** 0..1 manila policy tape wrapped across the front, drawn left to right */
  tape?: number;
  tapeText?: string;
  /** 0..1 a blue sticky note slapped on the lid front */
  note?: number;
  noteLines?: string[];
  /** 0..1 the cream tag on its string swings in */
  tag?: number;
  /** tag top line and the ruled line's content (empty draws the blank ruled line) */
  tagTitle?: string;
  tagLine?: string;
  /** stencil on the front */
  label?: string;
  /** frames the parcel lands or thumps on */
  cues?: number[];
  /** 0..1 a starburst sticker on the front */
  burst?: number;
  burstLines?: string[];
  shadow?: boolean;
}

export const RenewalParcel: React.FC<RenewalParcelProps> = ({
  f, x, y, s = 1, open = 0, tape = 0, tapeText = '', note = 0, noteLines = [], tag = 0, tagTitle = 'MEMBER QUESTIONS',
  tagLine = '', label = 'WESTLAW RENEWAL', cues = [], burst = 0, burstLines = [], shadow = true,
}) => {
  const W = 420, H = 250, LID = 46;
  const {hop, sq} = tabbyHop(f, cues);
  const top = -H;
  const op = clamp01(open);
  const id = `parcel${Math.round(x)}${Math.round(y)}${Math.round(s * 100)}`;
  const tp = clamp01(tape);
  const nt = clamp01(note);
  const tg = clamp01(tag);
  const bu = clamp01(burst);
  const swing = 6 * Math.sin(f / 14 + x * 0.01) * tg;
  const labelSize = Math.min(34, (W - 60) / Math.max(1, label.length * 0.602 + 0.2));
  const tagW = Math.max(250, monoW(tagTitle, 22) + 40);
  const body = (
    <g transform={`translate(0 ${-hop * 22}) scale(${1 + sq * 0.6} ${1 - sq})`}>
      <defs>
        <linearGradient id={`${id}k`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={TB.kraftL} /><stop offset="0.6" stopColor={TB.kraft} /><stop offset="1" stopColor={TB.kraftD} />
        </linearGradient>
        <clipPath id={`${id}c`}><rect x={-W / 2} y={top} width={W} height={H} rx={14} /></clipPath>
      </defs>
      {/* back inside wall shows when the lid is up */}
      {op > 0.02 && <rect x={-W / 2 + 10} y={top - 18} width={W - 20} height={30} rx={8} fill={TB.kraftD} stroke={TB.ink} strokeWidth={5} />}
      <rect x={-W / 2} y={top} width={W} height={H} rx={14} fill={`url(#${id}k)`} stroke={TB.ink} strokeWidth={7} />
      <g clipPath={`url(#${id}c)`}>
        {Array.from({length: 9}).map((_, k) => (
          <path key={k} d={`M ${-W / 2 + 20 + k * 46} ${top + 10} q ${6 * h01(k, 2)} ${H * 0.5} ${-4 + 8 * h01(k, 3)} ${H - 20}`} stroke={TB.kraftD} strokeWidth={2} opacity={0.35} fill="none" />
        ))}
        <rect x={W * 0.18} y={top} width={W * 0.32} height={H} fill={TB.kraftD} opacity={0.28} />
        {/* string */}
        <line x1={-W / 2} y1={top + H * 0.55} x2={W / 2} y2={top + H * 0.55} stroke="#EFE3C8" strokeWidth={6} />
        <line x1={-W / 2} y1={top + H * 0.55} x2={W / 2} y2={top + H * 0.55} stroke={TB.ink} strokeWidth={1.5} opacity={0.5} />
        {/* policy tape */}
        {tp > 0.01 && (
          <g>
            <rect x={-W / 2} y={top + H * 0.62} width={W * tp} height={46} fill={TB.manila} stroke={TB.ink} strokeWidth={4} />
            <rect x={-W / 2} y={top + H * 0.62 + 6} width={W * tp} height={6} fill={TB.manilaL} opacity={0.7} />
            {tapeText && tp > 0.5 && (
              <text x={0} y={top + H * 0.62 + 32} textAnchor="middle" fontFamily={MONO} fontWeight={800}
                fontSize={Math.min(22, (W - 30) / (tapeText.length * 0.602))} fill={TB.ink} opacity={clamp01((tp - 0.5) * 3)}>{tapeText}</text>
            )}
          </g>
        )}
      </g>
      {/* stencil */}
      <text x={0} y={top + H * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={labelSize} fill={TB.ink} opacity={0.82}>{label}</text>
      {/* lid, hinged at the back top edge: closed it sits on top; opening, its inside face stands up behind */}
      {op > 0.02 && (
        <path d={`M ${-W / 2 - 10} ${top + 2} L ${W / 2 + 10} ${top + 2} L ${W / 2 - 4 + 14 * op} ${top - 150 * op} L ${-W / 2 + 4 - 14 * op} ${top - 150 * op} Z`}
          fill={TB.kraftD} stroke={TB.ink} strokeWidth={6} strokeLinejoin="round" />
      )}
      {op > 0.02 && <path d={`M ${-W / 2 + 20} ${top - 20 * op} L ${W / 2 - 20} ${top - 20 * op}`} stroke={TB.kraft} strokeWidth={6} opacity={0.6} />}
      {op < 0.98 && (
        <g transform={`translate(0 ${top - 40 * op})`} opacity={1 - op}>
          <rect x={-W / 2 - 10} y={-LID} width={W + 20} height={LID} rx={10} fill={TB.kraftL} stroke={TB.ink} strokeWidth={7} />
          <rect x={-W / 2 + 4} y={-LID + 8} width={W * 0.5} height={10} rx={5} fill="#fff" opacity={0.3} />
        </g>
      )}
      {/* starburst sticker */}
      {bu > 0.01 && (
        <g transform={`translate(${W * 0.22} ${top + H * 0.36}) scale(${0.4 + 0.6 * bu + 0.08 * Math.sin(Math.min(1, bu) * 9) * (1 - bu)}) rotate(${-8 + 3 * Math.sin(f / 15)})`}>
          <path d={Array.from({length: 24}).map((_, k) => { const a = (k / 24) * Math.PI * 2; const r = k % 2 ? 118 : 146; return `${k ? 'L' : 'M'} ${Math.cos(a) * r * 1.2} ${Math.sin(a) * r * 0.78}`; }).join(' ') + ' Z'}
            fill={TB.flag} stroke={TB.ink} strokeWidth={6} />
          {burstLines.map((l, i) => (
            <text key={i} x={0} y={(i - (burstLines.length - 1) / 2) * 30 + 10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={24} fill={TB.ink}>{l}</text>
          ))}
        </g>
      )}
      {/* vendor sticky note */}
      {nt > 0.01 && (
        <g transform={`translate(${-W * 0.24} ${top + 36 - 30 * (1 - nt)}) rotate(${-6 + 4 * (1 - nt)}) scale(${0.7 + 0.3 * nt})`} opacity={Math.min(1, nt * 2)}>
          <rect x={-110} y={0} width={220} height={40 + noteLines.length * 30} fill={TB.blue} stroke={TB.ink} strokeWidth={4} />
          <rect x={-110} y={0} width={220} height={16} fill={TB.blueD} />
          {noteLines.map((l, i) => (
            <text key={i} x={0} y={44 + i * 30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={Math.min(22, 196 / Math.max(1, l.length * 0.602))} fill={TB.ink}>{l}</text>
          ))}
        </g>
      )}
    </g>
  );
  const tagEl = tg > 0.01 && (
    <g transform={`translate(${W / 2 - 30} ${top + H * 0.55}) rotate(${12 + swing})`} opacity={Math.min(1, tg * 2)}>
      <path d={`M 0 0 Q 20 30 30 70`} stroke="#EFE3C8" strokeWidth={5} fill="none" />
      <path d={`M 0 0 Q 20 30 30 70`} stroke={TB.ink} strokeWidth={1.5} fill="none" opacity={0.5} />
      <g transform="translate(30 70)">
        <path d={`M 0 0 L 28 -18 L ${tagW} -18 L ${tagW} 92 L 28 92 Z`} fill={TB.cream} stroke={TB.ink} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={22} cy={0} r={7} fill={TB.kraftD} stroke={TB.ink} strokeWidth={3} />
        <text x={(tagW + 28) / 2} y={16} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={TB.ink}>{tagTitle}</text>
        <line x1={46} y1={64} x2={tagW - 18} y2={64} stroke={TB.ink} strokeWidth={3} />
        {tagLine && <text x={(tagW + 28) / 2} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={TB.ink}>{tagLine}</text>}
      </g>
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow && <ContactShadow cx={0} cy={6} rx={W * 0.58} ry={18} opacity={0.32} />}
      {body}
      {tagEl}
      {sq > 0.04 && [0, 1, 2, 3, 4].map((k) => (
        <circle key={k} cx={(h01(k, 1) - 0.5) * W * 1.3} cy={-10 - 30 * h01(k, 4)} r={6 + 6 * h01(k, 9)} fill="#E8DCC4" stroke={TB.ink} strokeWidth={2} opacity={0.8} />
      ))}
    </g>
  );
};
