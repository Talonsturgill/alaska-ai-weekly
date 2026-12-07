import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {plateSeq} from './lib/plateseq';

// Look-development sheet for lib/plateseq.ts (machine pass 2026-12-07, queue plateseq-entrance-around).
// Three plates share y 1250 on 12-frame holds, the shape of 12-07's S4 run. 'hand' is the arithmetic
// the 12-07 cut shipped before its fix (each plate starts retiring AT the next start), 'seq' is
// plateSeq. Proof: at frame 34 (two frames after the second start) 'hand' shows two strings at one y,
// 'seq' shows one; tests/test_plateseq.py checks every frame of the sequence numerically.
const STARTS = [20, 32, 44];
const TEXTS = ['PUBLIC DASHBOARD · PROMISED', 'THE MEMO · DECEMBER 1ST', 'WHERE · HOW MANY'];
const MONO = 'JetBrains Mono, ui-monospace, Menlo, monospace';
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (f: number, a: number, d = 6) =>
  interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});

const Plate: React.FC<{text: string; y: number; p: number}> = ({text, y, p}) => {
  const w = text.length * 34 * 0.602 + 40;
  return (
    <g opacity={p} transform={`translate(540 ${y + (1 - p) * 14})`}>
      <rect x={-w / 2} y={-30} width={w} height={60} rx={4} fill="#F1EFDA" stroke="#1B1A22" strokeWidth={4} />
      <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontSize={34} fontWeight={700} fill="#1B1A22">{text}</text>
    </g>
  );
};

export const PlateSeqLook: React.FC<{mode: 'seq' | 'hand'}> = ({mode}) => {
  const f = useCurrentFrame();
  const hand = (i: number) => ease(f, STARTS[i]) * (i + 1 < STARTS.length ? 1 - clamp01((f - STARTS[i + 1]) / 6) : 1);
  return (
    <AbsoluteFill style={{background: '#3B2F45'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <text x={540} y={300} textAnchor="middle" fontFamily={MONO} fontSize={40} fill="#E8E2D4">{mode === 'seq' ? 'plateSeq' : 'hand-written retire'}</text>
        <text x={540} y={360} textAnchor="middle" fontFamily={MONO} fontSize={30} fill="#9C9080">frame {f}</text>
        {TEXTS.map((t, i) => <Plate key={i} text={t} y={1250} p={mode === 'seq' ? plateSeq(f, STARTS, i) : hand(i)} />)}
      </svg>
    </AbsoluteFill>
  );
};
