import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {LegalPad} from './lib/legalpad';

// Look-dev stand for lib/legalpad.tsx (machine pass 2026-12-09, queue legalpad-flap-ghost).
// On "The Pen" j1 round 2 read the lifted top sheet as a double exposure over the face (it was drawn
// at 0.92 opacity, fixed in run). This stand shows every paper act on one sheet so the next film that
// casts the pad starts from a read look, not a judge's note:
//   row 1: peek rising 0 to 1 over frames 0 to 60 (the flap must stay opaque and cover the eyes it
//          crosses, never ghost them), and flutter on a nervous pad
//   row 2: thin 1 (pulled, worried) and sag 1 (strained under weight)
//   row 3: lying flat for a straight-down overhead, and a cued pad (act on frames 30 and 90)
// Read on this stand (probe 0.5, 1.0, 2.0 s): the flap hangs from the binding foreshortened by
// cos(70 * peek degrees), so below about peek 0.45 it covers both eyes whole (the face is gone) and
// around 0.5 to 0.8 its edge cuts the eyes to two slivers (f1.0, frame 30, peek 0.5). At peek 1 it sits
// above the eyes as a lifted forelock and reads. Hold peek at 1; pass through lower values only inside
// a quick pulse (Ep1209 used a 26 frame sine), never hold a partial peek on a strip.
export const PAD_LOOK_CUES = [30, 90];
export const LegalPadLook: React.FC = () => {
  const f = useCurrentFrame();
  const peek = Math.max(0, Math.min(1, f / 60));
  return (
    <AbsoluteFill style={{background: '#3A3F4E'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={560} width={1080} height={60} fill="#4A5062" />
        <rect x={0} y={1180} width={1080} height={60} fill="#4A5062" />
        <LegalPad f={f} x={280} y={580} s={0.8} emotion="curious" peek={peek} />
        <LegalPad f={f} x={800} y={580} s={0.8} emotion="worried" flutter={1} />
        <LegalPad f={f} x={280} y={1200} s={0.8} emotion="worried" thin={1} />
        <LegalPad f={f} x={800} y={1200} s={0.8} emotion="strained" sag={1} />
        <LegalPad f={f} x={280} y={1860} s={0.7} emotion="curious" lying shadow={false} />
        <LegalPad f={f} x={800} y={1820} s={0.8} emotion="eager" cues={PAD_LOOK_CUES} toward={[1, -1]} />
      </svg>
    </AbsoluteFill>
  );
};
