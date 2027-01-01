// Test fixture for scripts/label_footprint_check.py --self-test. Not a film and not registered in
// Root.tsx. Shot 1 holds a sign with a character standing over its right end (must FAIL), a clean
// label, a label whose own group draws a rivet over it (must pass), a label a ball crosses for
// about 9 frames (a NOTE), a label wholly under a card (FAIL as hidden), the same marked
// data-hidden="ok" (a NOTE) and a label turned upside
// down (FAIL as turned), beside a quarter-turn spine label and a turned "0" (both pass), and a plate parked
// on another label's backing (FAIL as a touch) beside a tag on its own sign and a marked stack. Shot 2 pushes in 2x on
// a card that then runs past the right frame edge (must FAIL as cut).
// Machine pass 2026-12-02 (restage-head-height-collision): three lib Suits along the top of shot 1, one
// with a rail across its face (must FAIL as a covered head, Ep1202's round 2 toggle rail), one wholly
// behind a board (staging, passes) and one clear (passes).
// Machine pass 2026-12-12 (faced-prop-label-collision): shot 2, under the CSS push-in, holds a faced card
// drawn to Ep1212 cut 1's TimeCard geometry, its NAME line printed through the bottom strokes of its own
// eye boxes (must FAIL as struck), beside the lib TimeCard as fixed that day (its NAME line clear, passes).
// Weekly pass 2026-12-30 (caption-card-not-a-cover): shot 2, outside the camera as a film's caption is, a
// tag the lib CaptionBar card sits on (must FAIL, Ep1229 r2's S7 GOAL tag under the card) beside a tag under
// a band rect marked data-band="ok" that is not the card (decor caption_band_check owns, passes).
// Weekly pass 2027-01-01 (card-over-label-type): shot 2, outside the camera, a divider tab drawn by a
// component declared INSIDE the shot's render, so React remounts it and its <text> is a new node every
// frame (Ep1231's Divider), with a quote card parked 14 px into the tab's plate for the whole shot (must
// FAIL as a touch; before the probe kept a remounted label's id, no run ever reached 0.5 s).
import React from 'react';
import {CaptionBar} from '../lib/captions';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Suit} from '../lib/people';
import {TimeCard} from '../lib/timecard';

const MONO = 'monospace';
const T: React.FC<{x: number; y: number; children: string; size?: number}> = ({x, y, children, size = 40}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={size} fill="#111">{children}</text>
);

const ShotOne: React.FC = () => {
  const f = useCurrentFrame();
  const ballX = 300 + (f - 10) * 50;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <rect width={1080} height={1920} fill="#E8E2D0" />
      <Suit f={f} x={180} y={330} s={0.5} seed={1} />
      <rect x={120} y={186} width={130} height={26} fill="#6E4B2E" />
      <Suit f={f} x={540} y={330} s={0.5} seed={2} />
      <rect x={460} y={100} width={160} height={240} fill="#5A4E62" />
      <Suit f={f} x={900} y={330} s={0.5} seed={3} />
      <T x={540} y={400}>CLEAR LABEL</T>
      <g transform="translate(540,700)">
        <rect x={-180} y={-40} width={360} height={60} fill="#F2C14E" stroke="#111" strokeWidth={4} />
        <T x={0} y={0}>BOROUGH LAND</T>
      </g>
      {/* the character, painted after the sign and over its right end for the whole shot */}
      <circle cx={700} cy={720} r={90} fill="#3A6EA5" stroke="#111" strokeWidth={5} />
      <g transform="translate(540,850)">
        <rect x={-170} y={-38} width={340} height={56} fill="#FFFFFF" stroke="#111" strokeWidth={4} />
        <T x={0} y={0}>ON ITS PLATE</T>
        <rect x={-30} y={-26} width={24} height={24} fill="#888" />
      </g>
      <T x={540} y={1000}>BRIEF PASS</T>
      {f >= 10 && f <= 18 && <circle cx={ballX} cy={988} r={44} fill="#C8553D" />}
      <T x={540} y={1200}>UNDER THE CARD</T>
      <rect x={300} y={1150} width={480} height={80} fill="#2B2B2B" />
      <g data-hidden="ok"><T x={540} y={1320} size={30}>STACKED ON PURPOSE</T></g>
      <rect x={340} y={1280} width={400} height={60} fill="#2B2B2B" />
      {/* a timer turned over with its label (must FAIL as upside down, 11-15's "60" read "09"), a
          spine label at a quarter turn (must pass) and a lone "0" turned over (reads the same, passes) */}
      <g transform="translate(260,1440) rotate(180)"><T x={0} y={0}>60 MIN</T></g>
      <g transform="translate(900,1500) rotate(-90)"><T x={0} y={0}>SPINE</T></g>
      <g transform="translate(560,1460) rotate(180)"><T x={0} y={0}>0</T></g>
      {/* plate on plate (machine pass 2026-11-30, 11-30's re-laddered Plate on the cabinet's ATPCO Lab): a
          plate painted 12 px into a label's backing, clear of its glyph rows (must FAIL as a touch); a
          tag printed on a sign's own plate (a sign, passes); the same kiss marked data-overlap="ok" (a NOTE) */}
      <g transform="translate(300,1700)"><rect x={-90} y={-30} width={180} height={50} fill="#F2C14E" stroke="#111" strokeWidth={3} /><T x={0} y={8} size={28}>ATPCO</T></g>
      <g transform="translate(300,1656)"><rect x={-200} y={-30} width={400} height={56} fill="#FFFFFF" stroke="#111" strokeWidth={4} /><T x={0} y={8} size={28}>DAILY REPORTS</T></g>
      <g transform="translate(800,1640)">
        <rect x={-160} y={-70} width={320} height={140} fill="#FFFFFF" stroke="#111" strokeWidth={4} />
        <T x={0} y={-24} size={30}>SIGN</T>
        <g transform="translate(0,34)"><rect x={-60} y={-20} width={120} height={36} fill="#F2C14E" stroke="#111" strokeWidth={3} /><T x={0} y={8} size={22}>TAG</T></g>
      </g>
      <g data-overlap="ok">
        <g transform="translate(800,1850)"><rect x={-90} y={-30} width={180} height={50} fill="#F2C14E" stroke="#111" strokeWidth={3} /><T x={0} y={8} size={28}>STACK</T></g>
        <g transform="translate(800,1806)"><rect x={-200} y={-30} width={400} height={56} fill="#FFFFFF" stroke="#111" strokeWidth={4} /><T x={0} y={8} size={28}>ON PURPOSE</T></g>
      </g>
    </svg>
  );
};

const ShotTwo: React.FC = () => {
  const f = useCurrentFrame();
  const z = 1 + Math.min(1, f / 6);
  // Declared inside the render on purpose: a new component type every frame, so a remount every frame.
  const Tab: React.FC<{l: string}> = ({l}) => (
    <g transform="translate(760,1200)"><rect x={-140} y={-34} width={280} height={54} rx={6} fill="#B3A597" stroke="#111" strokeWidth={3} /><T x={0} y={8} size={30}>{l}</T></g>
  );
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `translate(540px, 960px) scale(${z}) translate(-540px, -960px)`, transformOrigin: '0 0'}}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
          <rect width={1080} height={1920} fill="#D9E4EC" />
          <T x={800} y={960}>CARD PAST THE EDGE</T>
          {/* Ep1212 cut 1's TimeCard face: eye boxes y 92 to 144, the NAME line's baseline at 150 */}
          <g transform="translate(300,500) scale(0.8)">
            <rect x={0} y={0} width={300} height={440} fill="#E8CF95" />
            <rect x={59} y={92} width={74} height={52} rx={6} fill="#FBF3DA" stroke="#1C2530" strokeWidth={3.5} />
            <rect x={167} y={92} width={74} height={52} rx={6} fill="#FBF3DA" stroke="#1C2530" strokeWidth={3.5} />
            <text x={168} y={150} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={15} fill="#1C2530">JUNEAU 17,800</text>
          </g>
          <TimeCard f={f} x={300} y={900} s={0.8} label="CLEAR NAME" shadow={false} />
        </svg>
      </div>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <Tab l="REMOUNT TAB" />
        <g transform="translate(760,1100)"><rect x={-200} y={-80} width={400} height={160} rx={8} fill="#F5F1E6" stroke="#111" strokeWidth={5} /><T x={0} y={-10} size={30}>CARD ON THE TAB</T></g>
        <T x={220} y={1440} size={30}>GOAL TAG</T>
        <T x={540} y={1620} size={30}>BAND DECOR</T>
        <rect x={380} y={1590} width={320} height={44} fill="#2B2B2B" data-band="ok" />
      </svg>
      <CaptionBar cues={[{t: 0, d: 2, text: 'THE CAPTION'}]} />
    </AbsoluteFill>
  );
};

export const EpLabelFixture: React.FC<{scenes?: Array<{from: number; dur: number}>}> = ({scenes = [{from: 0, dur: 45}, {from: 45, dur: 45}]}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <Sequence from={scenes[0].from} durationInFrames={scenes[0].dur}><ShotOne /></Sequence>
    <Sequence from={scenes[1].from} durationInFrames={scenes[1].dur}><ShotTwo /></Sequence>
  </AbsoluteFill>
);
