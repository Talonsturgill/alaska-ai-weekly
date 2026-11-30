import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Dinger, Snail, IrisBowl, FareTicker, TM, dingEnv} from './lib/timer';

// Look-development sheet for the timer kit (2026-11-30): Dinger at rest, mid-ding and panel open; the Snail; the bowl; the ticker.
export const TimerLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: TM.glacier}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={0} width={1080} height={1100} fill={TM.slate} />
        <rect x={0} y={1100} width={1080} height={820} fill={TM.snow} />
        <Dinger f={f} x={260} y={700} s={0.9} emotion="eager" />
        <Dinger f={f} x={760} y={700} s={0.9} emotion="proud" ding={dingEnv(f, 10)} />
        <Dinger f={f} x={300} y={1300} s={0.8} emotion="curious" panel={1} card={1} />
        <Snail f={f} x={820} y={1300} s={1} glide={f * 2} />
        <IrisBowl f={f} x={300} y={1820} s={0.7} level={0.6} />
        <FareTicker f={f} x={800} y={1700} s={1} value={350} />
      </svg>
    </AbsoluteFill>
  );
};
