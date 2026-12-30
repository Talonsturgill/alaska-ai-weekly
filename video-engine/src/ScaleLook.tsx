import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ScalePans, ScaleEmotion} from './lib/fiber';
import {Genset} from './lib/chalkline';
import {BrassWeight} from './lib/nib';
import {Hand} from './lib/hand';
import {ForecastTrace} from './lib/forecast';
import {Staircase} from './lib/canary';
import {HangTag} from './lib/prospect';

// ScaleLook: ScalePans build 'arched' (2026-12-29, "Nothing To Lean On"), copper, faced, reaching.
// Each 0.3 s shows the next emotion; the small scale at s 0.45 must keep a 90 px hub and 22 px eyes.
//   scripts/probe_frames.sh ScaleLook 0.1,0.4,0.7,1.0,1.3,1.6,1.9,2.2
const EMO: ScaleEmotion[] = ['steady', 'strain', 'worried', 'gulp', 'relieved', 'awe', 'cautious', 'grateful', 'curious', 'earnest'];
export const ScaleLook: React.FC = () => {
  const f = useCurrentFrame();
  const emotion = EMO[Math.floor(f / 9) % EMO.length];
  const reach = f > 40 && f < 60 ? Math.sin(((f - 40) / 20) * Math.PI) : 0;
  return (
    <AbsoluteFill style={{background: '#F4C24F'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={1180} width={1080} height={740} fill="#C08F4E" />
        <ScalePans x={540} y={1240} s={1.3} tilt={-0.3} f={f} build="arched" metal="copper" face={{emotion}} reach={reach}
          left={<Genset f={f} x={0} y={0} scale={0.42} puff={0.6} />}
          right={<g><rect x={-70} y={-70} width={60} height={60} fill="#FFF3D6" stroke="#241A17" strokeWidth={5} /><rect x={10} y={-90} width={60} height={80} fill="#FFF3D6" stroke="#241A17" strokeWidth={5} /></g>}
          onBeam={<g transform="translate(150 6)"><BrassWeight x={0} y={0} w={54} tint="#3A3236" /></g>} />
        <Hand f={f} x={760} y={760} s={1.3} grip="palm" cues={[30]} skin="#CDAE7A" sleeve="#C08F4E" cuff="#4E1A22" fold rimColor="#FFF3D6" arm={420} />
        <ForecastTrace f={f} x={0} y={0} observed={[[560, 400], [640, 380], [720, 410]]} predicted={[[720, 410], [800, 360], [880, 330], [960, 300]]} spread={60}
          colors={{observed: '#241A17', observedOpacity: 0.6, line: '#F27AAA', cone: '#D93A7E'}} strokeWidth={8} />
        <g transform="translate(200 300)"><HangTag text="GOAL · LESS DIESEL · PER UAF" size={22} tone="bone" f={f} border="dashed" borderColor="#F27AAA" /></g>
        <rect x={0} y={1500} width={1080} height={420} fill="#8E3B27" />
        <Staircase f={f} x={520} y={1880} x2={1040} y2={1600} stepStyle={['solid', 'dashed', 'dashed']} wobble={1.5} color="#F3EEE2" fillSolid="#F4C24F" />
        <ScalePans x={300} y={1880} s={0.45} tilt={0.1} f={f} build="arched" face={{emotion, knit: 10}} halo="#F3EEE2" />
      </svg>
    </AbsoluteFill>
  );
};
