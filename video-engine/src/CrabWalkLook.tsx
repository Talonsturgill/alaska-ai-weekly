import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {KingCrab} from './lib/fauna';

// =============================================================================
// CrabWalkLook: KingCrab's travel-driven gait (machine pass 2026-12-23, queue held-figure-motion repeat 7).
// Top: Ep1223 S4 as shipped, scuttle={1} while it translates (j2: "a sliding sprite"). Bottom: the same move
// with travel={x - 60}, two alternating tripods with planted stance feet. Both walk 7 px a frame.
//   scripts/probe_frames.sh CrabWalkLook 1.0,1.1,1.2,1.3
// =============================================================================

export const CrabWalkLook: React.FC = () => {
  const f = useCurrentFrame();
  const x = 140 + 7 * f;
  return (
    <AbsoluteFill style={{background: '#16323C'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <text x={540} y={300} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#F4ECC2">SCUTTLE (AS SHIPPED)</text>
        <rect x={0} y={700} width={1080} height={8} fill="#C9B26A" />
        <KingCrab x={x} y={700} scale={1.15} f={f} scuttle={1} />
        <text x={540} y={1100} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={40} fill="#F4ECC2">TRAVEL</text>
        <rect x={0} y={1500} width={1080} height={8} fill="#C9B26A" />
        <KingCrab x={x} y={1500} scale={1.15} f={f} travel={x - 140} />
      </svg>
    </AbsoluteFill>
  );
};
