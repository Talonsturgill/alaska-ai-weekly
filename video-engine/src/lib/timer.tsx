import React from 'react';
import {tones, FormGradient, RimLight, ContactShadow} from './lighting';
import {figureIdle, FigurePose} from './figureidle';
import {MONO, monoW} from './prospect';

// The timer kit, 2026-11-30 "Snail Speed". DINGER (a wind-up kitchen timer: the speed of seeing, never the culprit),
// SNAIL (the 1994 rule, no faster than the travel agents' systems), IrisBowl (a pooled punch bowl, PRIVATE in violet),
// FareTicker (a flip counter that only ever reads as a SIMULATION). Key light at the screen's upper left, like every prop.
export const TM = {
  ink: '#1E2B2A',
  chrome: '#C9CED3', chromeD: '#8F979E', chromeL: '#FFFFFF',
  orange: '#E8692A', orangeD: '#B04A18', orangeL: '#F7A06E',
  gold: '#D9A441', goldD: '#9C7224', goldL: '#F2CF83',
  snow: '#F1EEE6', snowS: '#B9C9D3',
  glacier: '#9CC3D5', slate: '#3E5A73', dusk: '#2A3D52',
  violet: '#6E5A8F', violetD: '#4A3B63', violetL: '#A893C9',
  shell: '#B8875A', shellD: '#7E5634', shellL: '#E2B98A', foot: '#9DB08E', footD: '#6C7F60',
  paper: '#F7F3EA', plate: '#F4F7F8', face: '#FBE3D2',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
let UID = 0;
const uid = (s: string) => `${s.replace(/[^a-z0-9]/gi, '')}${(UID++ % 100000).toString(36)}`;

type BeatPose = {skew: number; dip: number; tilt: number};
function beatPose(f: number, seed: number, cues: number[] | undefined, h: number): BeatPose {
  if (!cues || !cues.length) return {skew: 0, dip: 0, tilt: 0};
  const p: FigurePose = figureIdle(f, seed, 1, cues);
  const skew = (Math.atan2(p.shift * 2.2 * (h / 300), h) * 180) / Math.PI + p.lean * 0.7;
  return {skew, dip: p.dip * 1.4, tilt: p.headRot * 1.6};
}

/** ding 0..1: a ring's own envelope (squash, hop, overshoot) from a frame the bell struck. */
export function dingEnv(f: number, at: number): number {
  const k = (f - at) / 18;
  if (k < -0.2 || k > 1.6) return 0;
  if (k < 0) return -0.35 * Math.sin(((k + 0.2) / 0.2) * Math.PI); // anticipation
  return Math.exp(-3.2 * k) * Math.sin(k * 14);
}

export type DingerEmotion = 'calm' | 'eager' | 'proud' | 'shrug' | 'dizzy' | 'curious' | 'oops';

/**
 * DINGER. Origin = between his feet on the ground. At s=1 he is about 420 tall, the dial 300 across.
 * hand 0..1 the sweep hand's turn; twist -1..1 turns the ring (his belt) for the wind-up; ding = dingEnv value;
 * panel 0..1 opens his back panel to show gears and two intake slots (PUBLIC, PRIVATE); look -1..1 pupils.
 */
export const Dinger: React.FC<{
  f: number; x: number; y: number; s?: number; emotion?: DingerEmotion; hand?: number; twist?: number; ding?: number;
  panel?: number; card?: number; look?: number; cues?: number[]; seed?: number; hop?: number; facing?: 1 | -1; label?: boolean;
}> = ({f, x, y, s = 1, emotion = 'calm', hand, twist = 0, ding = 0, panel = 0, card = 0, look = 0, cues, seed = 5, hop = 0, facing = 1, label = false}) => {
  const id = uid(`din${seed}`);
  const tc = tones(TM.chrome);
  const to = tones(TM.orange);
  const bp = beatPose(f, seed, cues, 420);
  const breath = 1 + 0.012 * Math.sin(f / 14 + seed);
  const blink = ((f + seed * 31) % 89) < 4;
  // the needle rests pointing down behind the mouth line and sweeps a full turn on each ding
  const sweep = hand === undefined ? 0.5 + Math.max(0, ding) * 0.9 : hand;
  const sq = ding * 0.09;
  const lift = Math.max(0, ding) * 26 + hop;
  const R = 150, CY = -250;
  const eyeY = CY - 26, eyeX = 38;
  const pup = look * 8;
  const open = emotion === 'eager' || emotion === 'curious' || emotion === 'oops';
  const pn = clamp01(panel);
  const ticks = Array.from({length: 24}, (_, i) => i);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
      <defs>
        {/* mirror chrome: sky above a hard slate horizon band, a snow bounce below */}
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0.18" y2="1">
          <stop offset="0" stopColor="#E4EFF4" />
          <stop offset="0.38" stopColor={TM.glacier} />
          <stop offset="0.5" stopColor="#DCE6EB" />
          <stop offset="0.53" stopColor={TM.slate} />
          <stop offset="0.62" stopColor={TM.chromeD} />
          <stop offset="0.86" stopColor="#E3E8EA" />
          <stop offset="1" stopColor={TM.snow} />
        </linearGradient>
        <radialGradient id={`${id}k`} cx="0.08" cy="0.45" r="0.5">
          <stop offset="0" stopColor={TM.goldL} stopOpacity={0.85} />
          <stop offset="1" stopColor={TM.gold} stopOpacity={0} />
        </radialGradient>
        <FormGradient id={`${id}o`} t={to} />
      </defs>
      <ContactShadow cx={10} cy={4} rx={150 - lift * 1.2} ry={20} opacity={0.4 - lift * 0.004} blur={9} />
      {/* stubby legs and feet, planted; the body lifts on a ding */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <path d={`M ${sd * 62} ${-96 - lift * 0.6} L ${sd * 66} -22`} stroke={TM.ink} strokeWidth={22} strokeLinecap="round" />
          <path d={`M ${sd * 62} ${-96 - lift * 0.6} L ${sd * 66} -22`} stroke={TM.chromeD} strokeWidth={13} strokeLinecap="round" />
          <path d={`M ${sd * 66 - 34} -2 Q ${sd * 66 - 34} -32 ${sd * 66} -32 Q ${sd * 66 + 40} -32 ${sd * 66 + 42} -2 Z`} fill={TM.orange} stroke={TM.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M ${sd * 66 - 22} -24 Q ${sd * 66} -30 ${sd * 66 + 18} -26`} stroke={TM.orangeL} strokeWidth={4} fill="none" opacity={0.8} />
        </g>
      ))}
      <g transform={`translate(0 ${-lift - bp.dip * 8}) rotate(${bp.skew * 0.5 + (emotion === 'dizzy' ? 6 * Math.sin(f / 4) : 0)} 0 ${CY}) scale(${(1 + sq) / breath ** 0.3} ${(1 - sq) * breath})`}>
        {/* the wind-up knob on top, turning with the twist */}
        <g transform={`rotate(${twist * 40} 0 ${CY - R - 24})`}>
          <rect x={-16} y={CY - R - 30} width={32} height={26} rx={4} fill={TM.chromeD} stroke={TM.ink} strokeWidth={5} />
          <path d={`M -44 ${CY - R - 46} L 44 ${CY - R - 46} L 34 ${CY - R - 26} L -34 ${CY - R - 26} Z`} fill={`url(#${id}c)`} stroke={TM.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M -38 ${CY - R - 40} L 30 ${CY - R - 40}`} stroke={TM.chromeL} strokeWidth={3} opacity={0.8} />
        </g>
        {/* a single shallow dome bell cap that shivers on a ding */}
        <g transform={`rotate(${Math.max(0, ding) * 6 * Math.sin(f * 1.7)} 0 ${CY - R + 10})`}>
          <path d={`M -96 ${CY - R + 22} Q -90 ${CY - R - 34} 0 ${CY - R - 38} Q 90 ${CY - R - 34} 96 ${CY - R + 22} Z`} fill={`url(#${id}c)`} stroke={TM.ink} strokeWidth={7} strokeLinejoin="round" />
          <path d={`M -70 ${CY - R - 6} Q -40 ${CY - R - 28} 0 ${CY - R - 30}`} stroke={TM.chromeL} strokeWidth={5} fill="none" opacity={0.85} />
          {ding > 0.05 && [-1, 1].map((sd) => <path key={sd} d={`M ${sd * 110} ${CY - R - 10} l ${sd * 30} ${-24}`} stroke={TM.orange} strokeWidth={6} strokeLinecap="round" opacity={Math.min(1, ding * 2)} />)}
          {ding > 0.05 && <path d={`M 0 ${CY - R - 52} l 0 -30`} stroke={TM.orange} strokeWidth={6} strokeLinecap="round" opacity={Math.min(1, ding * 2)} />}
        </g>
        {/* the body: a chrome drum */}
        <circle cx={0} cy={CY} r={R} fill={`url(#${id}c)`} stroke={TM.ink} strokeWidth={8} />
        <path d={`M ${-R + 18} ${CY + 50} A ${R - 14} ${R - 14} 0 0 0 ${R - 30} ${CY + 70}`} stroke={TM.chromeD} strokeWidth={18} fill="none" opacity={0.55} />
        <circle cx={0} cy={CY} r={R - 4} fill={`url(#${id}k)`} />
        <RimLight d={`M ${-R + 14} ${CY + 10} A ${R - 12} ${R - 12} 0 0 1 ${-20} ${CY - R + 14}`} w={7} color={TM.goldL} opacity={0.9} />
        {/* the travelling chrome glint */}
        {(() => { const g = ((f * 2 + seed * 50) % 600) / 600; return <ellipse cx={-90 + g * 40} cy={CY - 60 + g * 120} rx={10} ry={26} fill="#FFFFFF" opacity={0.45 * Math.sin(g * Math.PI)} transform={`rotate(-30 ${-90 + g * 40} ${CY - 60 + g * 120})`} />; })()}
        {/* the twist ring (his belt): orange with grip notches that slide with the twist */}
        <circle cx={0} cy={CY} r={R - 40} fill="none" stroke={TM.ink} strokeWidth={26} />
        <circle cx={0} cy={CY} r={R - 40} fill="none" stroke={`url(#${id}o)`} strokeWidth={19} />
        {Array.from({length: 18}, (_, i) => {
          const a = (i / 18) * Math.PI * 2 + twist * 0.7;
          return <line key={i} x1={Math.cos(a) * (R - 49)} y1={CY + Math.sin(a) * (R - 49)} x2={Math.cos(a) * (R - 31)} y2={CY + Math.sin(a) * (R - 31)} stroke={TM.orangeD} strokeWidth={4} />;
        })}
        {['0', '15', '30', '45'].map((n, i) => {
          const a = twist * 0.7 + (i / 4) * Math.PI * 2 - Math.PI / 2;
          const nx = Math.cos(a) * (R - 40), ny = CY + Math.sin(a) * (R - 40);
          return <text key={n} x={nx} y={ny + 7} transform={`translate(${nx} 0) scale(${facing} 1) translate(${-nx} 0)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={20} fill={TM.ink}>{n}</text>;
        })}
        {/* the dial face: a pale orange wash, four marks in a thin outer band only */}
        <circle cx={0} cy={CY} r={R - 56} fill={TM.face} stroke={TM.ink} strokeWidth={6} />
        {ticks.filter((i) => i % 6 === 0).map((i) => {
          const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
          return <line key={i} x1={Math.cos(a) * (R - 62)} y1={CY + Math.sin(a) * (R - 62)} x2={Math.cos(a) * (R - 70)} y2={CY + Math.sin(a) * (R - 70)} stroke={TM.ink} strokeWidth={5} strokeLinecap="round" />;
        })}
        {/* the sweep hand under the face, an orange needle with a hub */}
        <g transform={`rotate(${sweep * 360} 0 ${CY})`} opacity={hand !== undefined || ding > 0.04 ? 1 : 0}>
          <path d={`M -5 ${CY + 12} L 0 ${CY - 58} L 5 ${CY + 12} Z`} fill={TM.orange} stroke={TM.ink} strokeWidth={3} strokeLinejoin="round" />
        </g>
        <circle cx={0} cy={CY} r={10} fill={TM.orangeD} stroke={TM.ink} strokeWidth={3} />
        {/* the face sits high on the dial, clear of the hub */}
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <ellipse cx={sd * eyeX} cy={eyeY} rx={21} ry={blink ? 2 : open ? 25 : 22} fill="#FFFFFF" stroke={TM.ink} strokeWidth={5} />
            {!blink && emotion !== 'dizzy' && <circle cx={sd * eyeX + pup} cy={eyeY + 4} r={11} fill={TM.ink} />}
            {!blink && emotion !== 'dizzy' && <circle cx={sd * eyeX + pup + 4} cy={eyeY - 1} r={3.5} fill="#FFFFFF" />}
            {!blink && emotion === 'dizzy' && <path d={`M ${sd * eyeX - 10} ${eyeY - 8} L ${sd * eyeX + 10} ${eyeY + 12} M ${sd * eyeX + 10} ${eyeY - 8} L ${sd * eyeX - 10} ${eyeY + 12}`} stroke={TM.ink} strokeWidth={5} strokeLinecap="round" />}
            <path d={emotion === 'shrug' || emotion === 'oops'
              ? `M ${sd * eyeX - 22} ${eyeY - 36 + (sd > 0 ? -8 : 0)} Q ${sd * eyeX} ${eyeY - 46} ${sd * eyeX + 22} ${eyeY - 36 + (sd < 0 ? -8 : 0)}`
              : `M ${sd * eyeX - 22} ${eyeY - 36 - (open ? 8 : 0)} Q ${sd * eyeX} ${eyeY - 50 - (open ? 8 : 0)} ${sd * eyeX + 22} ${eyeY - 36 - (open ? 8 : 0)}`}
              stroke={TM.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <ellipse cx={-62} cy={CY + 10} rx={14} ry={8} fill={TM.orangeL} opacity={0.6} />
        <ellipse cx={62} cy={CY + 10} rx={14} ry={8} fill={TM.orangeL} opacity={0.6} />
        <path d={emotion === 'proud' || emotion === 'calm'
          ? `M -30 ${CY + 6} Q 0 ${CY + 28} 30 ${CY + 6}`
          : emotion === 'shrug'
            ? `M -26 ${CY + 14} Q 0 ${CY + 6} 26 ${CY + 14}`
            : emotion === 'dizzy'
              ? `M -24 ${CY + 12} Q -12 ${CY + 4} 0 ${CY + 12} Q 12 ${CY + 20} 24 ${CY + 12}`
              : `M -16 ${CY + 6} Q 0 ${CY + 34} 16 ${CY + 6} Q 0 ${CY - 2} -16 ${CY + 6} Z`}
          stroke={TM.ink} strokeWidth={6} fill={open ? TM.orangeD : 'none'} strokeLinecap="round" strokeLinejoin="round" />
        {/* stubby arms */}
        {[-1, 1].map((sd) => {
          const up = emotion === 'shrug' || (sd > 0 && panel > 0.05);
          const ey = CY + (up ? -70 : 60), ex = sd * (R + (up && sd > 0 && panel > 0.05 ? 20 : 54));
          return (
            <g key={sd}>
              <path d={`M ${sd * (R - 6)} ${CY + 20} Q ${sd * (R + 40)} ${CY + (up ? -40 : 30)} ${ex} ${ey}`} stroke={TM.ink} strokeWidth={20} fill="none" strokeLinecap="round" />
              <path d={`M ${sd * (R - 6)} ${CY + 20} Q ${sd * (R + 40)} ${CY + (up ? -40 : 30)} ${ex} ${ey}`} stroke={TM.chromeD} strokeWidth={11} fill="none" strokeLinecap="round" />
              <circle cx={ex} cy={ey - 4} r={17} fill={TM.orange} stroke={TM.ink} strokeWidth={5} />
            </g>
          );
        })}
        {/* the back panel swings open as a hatch beside him, showing gears and two intake slots */}
        {pn > 0.02 && (
          <g transform={`translate(${R + 40} ${CY - 60})`} opacity={Math.min(1, pn * 2)}>
            <g transform={`scale(${pn} 1)`}>
              <rect x={0} y={0} width={230} height={250} rx={18} fill={TM.chromeD} stroke={TM.ink} strokeWidth={7} />
              <rect x={14} y={14} width={202} height={222} rx={12} fill={TM.dusk} stroke={TM.ink} strokeWidth={4} />
              {/* the two intake slots: gold PUBLIC (empty) and violet PRIVATE (broken-line), labelled */}
              <rect x={20} y={150} width={92} height={28} rx={4} fill="#11181C" stroke={TM.gold} strokeWidth={4} />
              <text x={66} y={206} transform={`translate(66 0) scale(${facing} 1) translate(-66 0)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={TM.goldL}>PUBLIC</text>
              <rect x={120} y={150} width={92} height={28} rx={4} fill="#11181C" stroke={TM.violetL} strokeWidth={4} strokeDasharray="8 5" />
              <text x={166} y={206} transform={`translate(166 0) scale(${facing} 1) translate(-166 0)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} fill={TM.violetL}>PRIVATE</text>
              {card > 0.01 && <rect x={135} y={150 - 70 * (1 - Math.min(1, card))} width={62} height={44} rx={4} fill={TM.violet} stroke={TM.ink} strokeWidth={3} opacity={card > 0.98 ? 0.6 : 1} />}
              {[[70, 80, 34, 1], [146, 96, 26, -1], [104, 128, 18, 1]].map(([gx, gy, gr, dir], i) => (
                <g key={i} transform={`rotate(${dir * f * 3} ${gx} ${gy})`}>
                  <circle cx={gx} cy={gy} r={gr} fill={TM.gold} stroke={TM.ink} strokeWidth={4} />
                  {Array.from({length: 10}, (_, k) => {
                    const a = (k / 10) * Math.PI * 2;
                    return <rect key={k} x={gx + Math.cos(a) * gr - 5} y={gy + Math.sin(a) * gr - 5} width={10} height={10} fill={TM.gold} stroke={TM.ink} strokeWidth={2} transform={`rotate(${(a * 180) / Math.PI} ${gx + Math.cos(a) * gr} ${gy + Math.sin(a) * gr})`} />;
                  })}
                  <circle cx={gx} cy={gy} r={gr * 0.3} fill={TM.goldD} stroke={TM.ink} strokeWidth={3} />
                </g>
              ))}
            </g>
          </g>
        )}
      </g>
      {label && (() => {
        const t = 'SPEED';
        const w = monoW(t, 22) + 30;
        return (
          <g transform={`translate(0 ${-lift + 30})`}>
            <rect x={-w / 2} y={-19} width={w} height={38} rx={5} fill={TM.plate} stroke={TM.ink} strokeWidth={3} />
            <text x={0} y={8} transform={`scale(${facing} 1)`} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} letterSpacing={1.5} fill={TM.ink}>{t}</text>
          </g>
        );
      })()}
    </g>
  );
};

/**
 * SNAIL. Origin = the front of its foot on the ground; it faces +x. At s=1 it is about 300 long and 230 tall.
 * glide is the distance it has travelled (drives the foot ripple and the slime sheen); bag shows its mailbag with
 * whatever children are passed (the hang tag peeks out of it); headset on by default; tangle wraps the cord round its shell.
 */
export const Snail: React.FC<{
  f: number; x: number; y: number; s?: number; glide?: number; facing?: 1 | -1; bag?: boolean; headset?: boolean; tangle?: number;
  emotion?: 'steady' | 'proud' | 'puff' | 'smile'; seed?: number; cues?: number[]; trail?: number; trailColor?: string; asleep?: boolean; children?: React.ReactNode;
}> = ({f, x, y, s = 1, glide = 0, facing = 1, bag = true, headset = true, tangle = 0, emotion = 'steady', seed = 3, cues, trail = 0, trailColor = TM.goldL, asleep = false, children}) => {
  const id = uid(`sn${seed}`);
  const ts = tones(TM.shell);
  const tf = tones(TM.foot);
  const bp = beatPose(f, seed, cues, 230);
  const ripple = (k: number) => Math.sin(glide * 0.12 - k * 1.3) * 5;
  const stalk = Math.sin(f / 13 + seed) * 6;
  const blink = ((f + seed * 23) % 103) < 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
      <defs>
        <FormGradient id={`${id}s`} t={ts} />
        <FormGradient id={`${id}f`} t={tf} />
      </defs>
      {trail > 0 && <path d={`M ${-150} -3 L ${-150 - trail} -3`} stroke={trailColor} strokeWidth={12} strokeLinecap="round" opacity={0.75} />}
      {trail > 0 && <path d={`M ${-150} -6 L ${-150 - trail} -6`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.6} />}
      <ContactShadow cx={-40} cy={2} rx={170} ry={14} opacity={0.36} blur={8} />
      {/* the foot, rippling as it glides */}
      <path d={`M -170 ${-4} Q -170 -40 -120 -44 L 10 ${-48 + ripple(1)} Q 60 -52 66 -26 Q 70 -4 40 -2 L -150 -2 Z`} fill={`url(#${id}f)`} stroke={TM.ink} strokeWidth={6} strokeLinejoin="round" />
      {[-130, -90, -50, -10].map((rx, k) => <path key={rx} d={`M ${rx} ${-8} Q ${rx + 10} ${-20 + ripple(k)} ${rx + 20} -8`} stroke={TM.footD} strokeWidth={3} fill="none" />)}
      {/* head and eyestalks */}
      <g transform={`rotate(${bp.skew * 0.6} 30 -40)`}>
        <path d="M 10 -40 Q 30 -110 70 -96 Q 96 -84 84 -40 Z" fill={`url(#${id}f)`} stroke={TM.ink} strokeWidth={6} strokeLinejoin="round" />
        {[0, 1].map((k) => {
          const sx = 52 + k * 22, tx = asleep ? 50 + k * 26 : 44 + k * 34 + stalk * (k ? 1 : -0.6), ty = asleep ? -110 : -168 + (k ? 6 : 0);
          return (
            <g key={k}>
              <path d={`M ${sx} -92 Q ${(sx + tx) / 2} ${-130} ${tx} ${ty}`} stroke={TM.ink} strokeWidth={12} fill="none" strokeLinecap="round" />
              <path d={`M ${sx} -92 Q ${(sx + tx) / 2} ${-130} ${tx} ${ty}`} stroke={TM.foot} strokeWidth={6} fill="none" strokeLinecap="round" />
              <circle cx={tx} cy={ty} r={15} fill="#FFFFFF" stroke={TM.ink} strokeWidth={4} />
              {!blink && !asleep && <circle cx={tx + 4} cy={ty + 2} r={7} fill={TM.ink} />}
              {(blink || asleep) && <path d={`M ${tx - 10} ${ty} L ${tx + 10} ${ty}`} stroke={TM.ink} strokeWidth={4} />}
            </g>
          );
        })}
        <path d={emotion === 'smile' || emotion === 'proud' ? 'M 60 -62 Q 72 -52 84 -62' : emotion === 'puff' ? 'M 64 -60 L 82 -60' : 'M 62 -58 Q 72 -54 82 -58'} stroke={TM.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        {emotion === 'puff' && <circle cx={100} cy={-70} r={6} fill="#FFFFFF" stroke={TM.ink} strokeWidth={2} opacity={0.8} />}
        {/* headset: a band over the head and a little mic */}
        {headset && (
          <g>
            <path d="M 34 -76 Q 56 -124 92 -86" stroke={TM.ink} strokeWidth={7} fill="none" />
            <circle cx={90} cy={-80} r={10} fill={TM.chromeD} stroke={TM.ink} strokeWidth={3} />
            <path d="M 90 -72 Q 92 -56 80 -50" stroke={TM.ink} strokeWidth={4} fill="none" />
            <circle cx={78} cy={-50} r={5} fill={TM.ink} />
          </g>
        )}
      </g>
      {/* the shell, a spiral */}
      <g transform={`translate(-70 -112) rotate(${Math.sin(f / 30 + seed) * 2})`}>
        <circle cx={0} cy={0} r={86} fill={`url(#${id}s)`} stroke={TM.ink} strokeWidth={7} />
        <path d="M 0 0 m -8 0 a 8 8 0 1 1 16 0 a 20 20 0 1 1 -36 4 a 36 36 0 1 1 64 -8 a 56 56 0 1 1 -96 16 a 74 74 0 1 1 124 -14" stroke={TM.shellD} strokeWidth={6} fill="none" strokeLinecap="round" />
        <RimLight d="M -74 -20 A 78 78 0 0 1 -10 -80" w={7} color={TM.shellL} opacity={0.9} />
        <path d="M 30 60 A 76 76 0 0 0 76 10" stroke={TM.shellD} strokeWidth={14} fill="none" opacity={0.45} />
        {tangle > 0 && <path d={`M -86 10 Q -40 ${-60 * tangle} 10 -86 Q 60 -40 86 20 Q 30 70 -40 70`} stroke={TM.ink} strokeWidth={5} fill="none" opacity={clamp01(tangle * 1.4)} />}
      </g>
      {/* the mailbag slung on the shell's side, with whatever peeks out */}
      {bag && (
        <g transform="translate(-130 -70)">
          <path d="M -20 -60 Q 30 -100 70 -40" stroke={TM.ink} strokeWidth={6} fill="none" />
          <path d="M -30 -20 L 50 -20 L 58 40 Q 10 54 -38 40 Z" fill={TM.gold} stroke={TM.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -30 -20 L 50 -20 L 44 4 L -24 4 Z" fill={TM.goldD} stroke={TM.ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -26 30 Q 10 40 50 30" stroke={TM.goldL} strokeWidth={4} fill="none" />
          <g transform="translate(10 -20)">{children}</g>
        </g>
      )}
    </g>
  );
};

/** IRIS BOWL: a violet punch bowl on a foot, with a liquid level and a ladle. Origin = bowl foot on the table. */
export const IrisBowl: React.FC<{f: number; x: number; y: number; s?: number; level?: number; dashed?: boolean; seed?: number}> =
({f, x, y, s = 1, level = 0.5, dashed = false, seed = 2}) => {
  const id = uid(`ib${seed}`);
  const tv = tones(TM.violet);
  const lv = clamp01(level);
  const slosh = Math.sin(f / 9 + seed) * 4;
  const da = dashed ? '18 12' : undefined;
  const op = dashed ? 0.9 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <defs><FormGradient id={`${id}v`} t={tv} /></defs>
      {!dashed && <ContactShadow cx={0} cy={4} rx={150} ry={16} opacity={0.38} />}
      <path d="M -70 0 L 70 0 L 40 -40 L -40 -40 Z" fill={dashed ? 'none' : TM.violetD} stroke={dashed ? TM.violetL : TM.ink} strokeWidth={6} strokeDasharray={da} strokeLinejoin="round" />
      <rect x={-18} y={-90} width={36} height={52} fill={dashed ? 'none' : TM.violetD} stroke={dashed ? TM.violetL : TM.ink} strokeWidth={6} strokeDasharray={da} />
      <path d="M -230 -250 Q -220 -90 0 -90 Q 220 -90 230 -250 Z" fill={dashed ? 'none' : `url(#${id}v)`} stroke={dashed ? TM.violetL : TM.ink} strokeWidth={8} strokeDasharray={da} strokeLinejoin="round" />
      {!dashed && (
        <g>
          <clipPath id={`${id}k`}><path d="M -226 -248 Q -216 -94 0 -94 Q 216 -94 226 -248 Z" /></clipPath>
          <g clipPath={`url(#${id}k)`}>
            <path d={`M -240 ${-110 - lv * 130 + slosh} Q 0 ${-120 - lv * 130 - slosh} 240 ${-110 - lv * 130 + slosh} L 240 0 L -240 0 Z`} fill={TM.violetL} opacity={0.85} />
            {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={-150 + k * 75} cy={-120 - lv * 100 + Math.sin(f / 7 + k) * 10} r={6} fill="#FFFFFF" opacity={0.5} />)}
          </g>
          <RimLight d="M -214 -230 Q -200 -120 -80 -100" w={8} color={TM.violetL} opacity={0.9} />
          <ellipse cx={0} cy={-250} rx={230} ry={26} fill="none" stroke={TM.ink} strokeWidth={7} />
          {/* the ladle, oversized, rocking */}
          <g transform={`rotate(${Math.sin(f / 17 + seed) * 6} 120 -250)`}>
            <path d="M 120 -250 L 210 -400" stroke={TM.ink} strokeWidth={14} strokeLinecap="round" />
            <path d="M 120 -250 L 210 -400" stroke={TM.chrome} strokeWidth={7} strokeLinecap="round" />
          </g>
        </g>
      )}
      {dashed && <ellipse cx={0} cy={-250} rx={230} ry={26} fill="none" stroke={TM.violetL} strokeWidth={6} strokeDasharray={da} />}
    </g>
  );
};

/** FARE TICKER: a flip counter in a frame headed SIMULATION. value is shown as a clean dollar figure (never a half glyph). */
export const FareTicker: React.FC<{f: number; x: number; y: number; s?: number; value: number; flip?: number; sweat?: number}> =
({f, x, y, s = 1, value, flip = 0, sweat = 0}) => {
  const txt = `$${Math.round(value)}`;
  const head = 'SIMULATION';
  const wHead = monoW(head, 22) + 30;
  const shiver = flip > 0 ? Math.sin(f * 2.4) * 2 * flip : 0;
  return (
    <g transform={`translate(${x + shiver} ${y}) scale(${s})`}>
      <ContactShadow cx={0} cy={110} rx={150} ry={12} opacity={0.3} />
      <rect x={-150} y={-90} width={300} height={190} rx={14} fill={TM.dusk} stroke={TM.ink} strokeWidth={7} />
      <rect x={-wHead / 2} y={-122} width={wHead} height={40} rx={6} fill={TM.violet} stroke={TM.ink} strokeWidth={4} />
      <text x={0} y={-94} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={22} letterSpacing={2} fill="#FFFFFF">{head}</text>
      <rect x={-128} y={-62} width={256} height={136} rx={8} fill="#11181C" stroke={TM.ink} strokeWidth={4} />
      <line x1={-128} y1={6} x2={128} y2={6} stroke="#000" strokeWidth={4} />
      <text x={0} y={36} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={84} fill={TM.snow}>{txt}</text>
      {sweat > 0 && <path d={`M 140 ${-70 + sweat * 30} q 10 18 0 26 q -10 -8 0 -26 Z`} fill={TM.glacier} stroke={TM.ink} strokeWidth={3} opacity={clamp01(1 - sweat)} />}
    </g>
  );
};
