import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Puffin, Gull} from './lib/fauna';

// Look-dev stand for the shelf seabirds (machine pass 2026-12-03, queue puffin-reads-penguin): the
// Puffin at full size and at the 0.6 a shot uses, and the lib Gull flying and perched over a dark sea,
// so a film casts the bird that reads as itself.
export const SeabirdLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#9FC4C8'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={760} width={1080} height={1160} fill="#1F5A63" />
        <Puffin x={300} y={700} scale={1.4} f={f} />
        <Puffin x={760} y={700} scale={0.6} f={f} />
        <Gull x={360} y={1060} scale={1.3} f={f} />
        <Gull x={800} y={1100} scale={0.6} f={f} facing={-1} flap={0.5} />
        <rect x={160} y={1480} width={300} height={40} rx={6} fill="#5b4a3a" />
        <Gull x={300} y={1480} scale={1.2} f={f} mode="perch" />
        <rect x={700} y={1480} width={200} height={30} rx={6} fill="#5b4a3a" />
        <Gull x={800} y={1480} scale={0.6} f={f} mode="perch" facing={-1} />
      </svg>
    </AbsoluteFill>
  );
};
