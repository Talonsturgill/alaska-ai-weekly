import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Hand, thumbDetent} from './lib/hand';

// =============================================================================
// ThumbLook: lib Hand grip 'thumb' and its detent cycle (machine pass 2026-12-24, queue held-figure-motion
// repeat 9). Ep1224 drew a scene-local Thumb ("no lib grip has a thumb-forward pose") and in S7 every seat
// saw it frozen for about 2 s while only the APPLE PROCESSING layer slid in: one click on 'brighten', then
// a held pose on a dial that had stopped.
// Top: grip 'thumb', one click cue and nothing after, the S7 timing. Bottom: the same hand at detent 2.5,
// the dial turned by exactly the clicks the thumb made (DEG * thumbDetent(f, 2.5).turns), so the thumb
// drags, clicks, lifts and returns under anything that slides in above it.
//   scripts/probe_frames.sh ThumbLook 0.2,0.4,0.6,0.8,1.0,1.2,1.4,1.6
// =============================================================================

const INK = '#15161D';
const C = {indigo: '#232A55', bone: '#E9E2D2', boneD: '#B9B09C', yellow: '#F2C230', yellowD: '#B88E12',
  graphite: '#3A3F4B', skin: '#D9A27E', rust: '#A9472A', cream: '#EFE3C8'};
export const THUMB_LOOK_CUE = 12;
export const THUMB_LOOK_RATE = 2.5;
const DEG = 9;   // px of knurl travel per click

const Wheel: React.FC<{x: number; top: number; w: number; h: number; travel: number}> = ({x, top, w, h, travel}) => {
  const off = ((travel % 9) + 9) % 9;
  return (
    <g>
      <rect x={x - w / 2 - 40} y={top + h} width={w + 80} height={90} rx={14} fill={C.graphite} stroke={INK} strokeWidth={5} />
      <rect x={x - w / 2} y={top + 6} width={w} height={h - 6} rx={6} fill={C.yellow} stroke={INK} strokeWidth={4} />
      {Array.from({length: Math.ceil(w / 9) + 2}).map((_, i) => {
        const lx = x - w / 2 + off + (i - 1) * 9;
        if (lx < x - w / 2 + 4 || lx > x + w / 2 - 4) return null;
        const c = 1 - Math.abs(lx - x) / (w / 2);
        return <line key={i} x1={lx} y1={top + 14} x2={lx} y2={top + h - 4} stroke={INK} strokeWidth={2.4} opacity={0.15 + 0.5 * c} />;
      })}
      <rect x={x - w / 2 - 3} y={top} width={w + 6} height={12} rx={4} fill={C.yellow} stroke={INK} strokeWidth={3} />
    </g>
  );
};

export const ThumbLook: React.FC = () => {
  const f = useCurrentFrame();
  const live = thumbDetent(f, THUMB_LOOK_RATE);
  return (
    <AbsoluteFill style={{background: C.indigo}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={C.indigo} />
        <text x={40} y={90} fontFamily="monospace" fontWeight={800} fontSize={34} fill={C.bone}>GRIP THUMB, ONE CLICK THEN HELD</text>
        <text x={40} y={1010} fontFamily="monospace" fontWeight={800} fontSize={34} fill={C.bone}>GRIP THUMB, DETENT 2.5 A SECOND</text>
        <Wheel x={540} top={420} w={300} h={70} travel={f >= THUMB_LOOK_CUE ? DEG : 0} />
        <Hand f={f} x={600} y={432} s={1.5} angle={-30} grip="thumb" cues={[THUMB_LOOK_CUE]} skin={C.skin} sleeve={C.rust} cuff={C.cream} arm={260} />
        <Wheel x={540} top={1340} w={300} h={70} travel={DEG * live.turns} />
        <Hand f={f} x={600} y={1352} s={1.5} angle={-30} grip="thumb" detent={THUMB_LOOK_RATE} skin={C.skin} sleeve={C.rust} cuff={C.cream} arm={260} />
      </svg>
    </AbsoluteFill>
  );
};
