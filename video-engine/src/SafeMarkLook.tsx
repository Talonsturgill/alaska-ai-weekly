import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SafeMark} from './lib/safemark';

// Look-dev stand for SafeMark (net-new 2026-12-08, "Slack Water"): the four emotions at full size,
// leaning, turning and cued, and two at the 0.55 a wide shot uses, over pewter-mauve slack water.
export const SafeMarkLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#4E4450'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={700} width={1080} height={1220} fill="#7A6E78" />
        <SafeMark f={f} x={300} y={800} s={1.2} emotion="calm" />
        <SafeMark f={f} x={780} y={800} s={1.2} emotion="uneasy" lean={14} look={-0.8} />
        <SafeMark f={f} x={300} y={1340} s={1.2} emotion="curious" look={0.8} turn={(f % 90) / 90} />
        <SafeMark f={f} x={780} y={1340} s={1.2} emotion="steady" cues={[20, 60]} />
        <SafeMark f={f} x={300} y={1760} s={0.55} emotion="calm" lean={-8} />
        <SafeMark f={f} x={780} y={1760} s={0.55} emotion="curious" />
      </svg>
    </AbsoluteFill>
  );
};
