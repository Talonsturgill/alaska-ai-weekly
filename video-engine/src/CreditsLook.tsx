import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {EndCredits, CreditsData} from './lib/EndCredits';
import {Dinger, Snail, TM} from './lib/timer';

// Look-development sheet for EndCredits' live backdrop (machine pass 2026-12-06, queue
// static-credits-dead-tail). 'plain' is the historical card; 'live' passes a stand-in last shot,
// offset into the credits so its own clock keeps running, under the scrim and the row band.
// Proof: stills 30 frames apart differ on the live card and match on the plain one, and
// credits_check.row_contrast reads every row on a near-black ground in both.
const DATA: CreditsData = {
  music: '"Volatile Reaction" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0',
  sources: ['SAM.GOV NOTICE IVV121, DECEMBER 1ST', 'MILITARY TIMES, DECEMBER 2ND', 'WIKIPEDIA'],
  site: 'alaskaaihq.com', srcMax: 36, musicMax: 34,
};
const LAST_DUR = 150;

const LastShot: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: TM.glacier}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={0} width={1080} height={1100} fill={TM.slate} />
        <rect x={0} y={1100} width={1080} height={820} fill={TM.snow} />
        <Dinger f={f} x={300 + f * 1.2} y={420} s={0.9} emotion="proud" />
        <Snail f={f} x={180 + f * 2.4} y={1620} s={1.1} glide={f * 2} />
      </svg>
    </AbsoluteFill>
  );
};

export const CreditsLook: React.FC<{mode: 'plain' | 'live'}> = ({mode}) => (
  <EndCredits data={DATA} durationInFrames={369}
    backdrop={mode === 'live' ? <Sequence from={-LAST_DUR}><LastShot /></Sequence> : undefined} />
);
