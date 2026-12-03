import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Voyager, CTDProbe} from './lib/voyager';

// Look-dev stand for the Voyager family (2026-12-03): sailing, heeled in a gust, holding station with the winch out, a ghost.
export const VoyagerLook: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.min(1, f / 45);
  return (
    <AbsoluteFill style={{background: '#9FC4C8'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={720} width={1080} height={1200} fill="#1F5A63" />
        <Voyager f={f} x={540} y={720} s={1.1} emotion="determined" cues={[30]} hullText="NO ONE ABOARD" />
        <rect x={0} y={1320} width={1080} height={600} fill="#174650" />
        <Voyager f={f} x={420} y={1320} s={0.8} emotion="strain" heel={-14} />
        <Voyager f={f} x={820} y={1320} s={0.5} hold={1} winch={k} depth={300} emotion="calm" />
        <CTDProbe x={140} y={1500} s={1.2} f={f} glow={k} label="CTD" />
      </svg>
    </AbsoluteFill>
  );
};
