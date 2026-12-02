import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Tabby, RenewalParcel} from './lib/tabby';

// Look-dev stand for the Tabby family (2026-12-02): Tabby feeding a flag, a ghost Tabby, and the parcel in its states.
export const TabbyLook: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.min(1, f / 40);
  return (
    <AbsoluteFill style={{background: '#C9D3B8'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={1180} width={1080} height={740} fill="#C8955A" />
        <Tabby f={f} x={330} y={700} s={1.3} flag={k} flagText="OMISSION?" cues={[30]} emotion="eager" />
        <Tabby f={f} x={800} y={700} s={0.8} ghost />
        <RenewalParcel f={f} x={300} y={1180} s={0.9} open={k} burst={k} burstLines={['INCLUDES', 'AI TOOLS']} />
        <RenewalParcel f={f} x={780} y={1180} s={0.9} tape={k} tapeText="OFFICE POLICY" note={k} noteLines={['INPUTS NOT', 'USED FOR', 'TRAINING']} />
        <RenewalParcel f={f} x={540} y={1700} s={0.9} cues={[20]} />
      </svg>
    </AbsoluteFill>
  );
};
