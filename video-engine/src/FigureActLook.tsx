import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {IdleFigure} from './lib/figureidle';
import {Dotty} from './lib/permit';
import {Wedge} from './lib/sonar';

// =============================================================================
// FigureActLook: the look-dev stand for <IdleFigure act> (machine pass 2026-12-23, queue
// held-figure-motion repeat 7). Left column: the plain child as Ep1218 shipped Dotty and Ep1223 shipped
// Wedge, the whole drawing skewed as one sprite. Right column: the same figures with `act`, so the
// pose reaches the arms, the eyes, the base tilt and the blink. Cues every 45 frames from frame 20.
//   scripts/probe_frames.sh FigureActLook 0.6,0.7,0.8,0.9,1.0,1.1
// =============================================================================

export const FIGURE_ACT_CUES = [20, 65, 110];
const INK = '#15161D';

export const FigureActLook: React.FC = () => {
  const f = useCurrentFrame();
  const cues = FIGURE_ACT_CUES;
  return (
    <AbsoluteFill style={{background: '#2E3440'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={960} width={1080} height={4} fill="#4C566A" />
        <line x1={540} y1={0} x2={540} y2={1920} stroke="#4C566A" strokeWidth={4} />
        <text x={270} y={90} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#ECEFF4">PLAIN CHILD</text>
        <text x={810} y={90} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#ECEFF4">ACT</text>
        {[0, 1].map((k) => {
          const x = k ? 810 : 270;
          return (
            <g key={k}>
              <IdleFigure f={f} x={x} footY={860} h={482 * 0.9} seed={3} cues={cues} act={k === 1}>
                <g data-overlap="ok">
                  <Dotty x={x} y={860} f={f} scale={0.9} mood="read" armL={12} armR={20} id={`d${k}`} />
                </g>
              </IdleFigure>
              <IdleFigure f={f} x={x} footY={1700} h={420} seed={5} cues={cues} act={k === 1}>
                <Wedge x={x} y={1500} s={0.55} f={f} mood="reading" R={420} blobs={20} id={`w${k}`} />
              </IdleFigure>
            </g>
          );
        })}
        <rect x={0} y={1880} width={1080} height={40} fill={INK} />
      </svg>
    </AbsoluteFill>
  );
};
