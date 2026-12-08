import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {NunBuoy} from './lib/nunbuoy';

// Look-dev stand for NunBuoy (net-new 2026-12-08, "Slack Water"): the four emotions at full size and at
// the 0.55 a wide shot uses, leaning with a current and upright, over Wrangell Narrows teal.
export const NunBuoyLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#3D4A66'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={700} width={1080} height={1220} fill="#1F4A4C" />
        <NunBuoy f={f} x={300} y={760} s={1.2} emotion="calm" lean={0} num="4" />
        <NunBuoy f={f} x={780} y={760} s={1.2} emotion="uneasy" lean={14} num="4" />
        <NunBuoy f={f} x={300} y={1300} s={1.2} emotion="curious" look={0.8} turn={(f % 90) / 90} num="4" />
        <NunBuoy f={f} x={780} y={1300} s={1.2} emotion="steady" cues={[20, 60]} num="4" />
        <NunBuoy f={f} x={300} y={1700} s={0.55} emotion="calm" lean={-8} num="4" />
        <NunBuoy f={f} x={780} y={1700} s={0.55} emotion="curious" num="4" />
      </svg>
    </AbsoluteFill>
  );
};
