import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Hand, HandPencil} from './lib/hand';

// =============================================================================
// GripLook: the writing grip (machine pass 2026-12-22, queue panel-art-flat-props repeat 3).
// Top: Ep1222 S4's clinician hand as shipped, lib Hand grip 'tool' round the magenta pencil at s 1.1
// with a strike cue, which j2 and j3 called "a clenched mitten ... no thumb-index pinch, and the wrist
// stays rigid through the strike". Bottom: the same hand, skin, sleeve and pencil in grip 'pinch' with
// the writing cycle on (write 1) and the same strike cue: thumb pad on the far side of the barrel, the
// index curled over the top, the middle finger under it, ring and pinky tucked, the pen in the web.
//   scripts/probe_frames.sh GripLook 0.5,1.0,1.17,1.5,2.0
// =============================================================================

const INK = '#15161D';
const C = {maple: '#E2C08F', magenta: '#D6336C', skin2: '#8E5E3E', scrubs: '#5C6AA8'};
export const GRIP_LOOK_CUE = 35;

export const GripLook: React.FC = () => {
  const f = useCurrentFrame();
  const cue = GRIP_LOOK_CUE;
  return (
    <AbsoluteFill style={{background: C.maple}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={C.maple} />
        <rect x={0} y={950} width={1080} height={8} fill="#B79E74" />
        <text x={40} y={80} fontFamily="monospace" fontWeight={800} fontSize={36} fill={INK}>EP1222 S4 AS SHIPPED, GRIP TOOL</text>
        <text x={40} y={1030} fontFamily="monospace" fontWeight={800} fontSize={36} fill={INK}>LIB HAND, GRIP PINCH, WRITE 1</text>
        <rect x={40} y={760} width={1000} height={160} rx={10} fill="#FFF8E6" stroke={INK} strokeWidth={4} />
        <rect x={40} y={1720} width={1000} height={160} rx={10} fill="#FFF8E6" stroke={INK} strokeWidth={4} />
        {/* film scale (s 1.1, as Ep1222 S4 draws it) on the left, a close-up (s 2.6, short arm) on the right */}
        <Hand f={f} x={200} y={820} s={1.1} angle={-12} cues={[cue]} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={420}>
          <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
        </Hand>
        <Hand f={f} x={640} y={840} s={2.6} angle={-12} cues={[cue]} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={150}>
          <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
        </Hand>
        <Hand f={f} x={200} y={1780} s={1.1} angle={-12} cues={[cue]} grip="pinch" write={1} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={420}>
          <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
        </Hand>
        <Hand f={f} x={640} y={1800} s={2.6} angle={-12} cues={[cue]} grip="pinch" write={1} sleeve={C.scrubs} cuff="#465390" skin={C.skin2} arm={150}>
          <HandPencil color={C.magenta} colorL="#F07AA0" ink={INK} />
        </Hand>
      </svg>
    </AbsoluteFill>
  );
};
