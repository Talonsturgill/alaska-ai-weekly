import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SafeMark} from './lib/safemark';

// Look-dev and measuring stand for objectAct on SafeMark (machine pass 2026-12-08, engine advance).
// Two marks over the same slack water and the same cues (frames 30 and 90, the second on the left):
// the top one is the 12-08 film's hero as shipped (cue pulse only), the bottom one adds
// act={{cues, toward}}. An 8-frame strip centred on each cue is what a judge reads.
export const ACT_CUES = [30, 90];
export const SafeMarkActLook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#4E4450'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={560} width={1080} height={400} fill="#7A6E78" />
        <rect x={0} y={1460} width={1080} height={460} fill="#7A6E78" />
        <SafeMark f={f} x={540} y={760} s={1.0} lean={6} emotion="curious" look={-0.5} cues={ACT_CUES} />
        <SafeMark f={f} x={540} y={1660} s={1.0} lean={6} emotion="curious" look={-0.5} cues={ACT_CUES}
          act={{cues: ACT_CUES, toward: [1, -1]}} />
      </svg>
    </AbsoluteFill>
  );
};
