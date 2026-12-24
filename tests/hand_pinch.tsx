// lib Hand grip 'pinch', the writing grip (machine pass 2026-12-22, queue panel-art-flat-props repeat 3). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/hand_pinch.tsx --bundle --platform=node --log-level=error --outfile=out/machine/hand_pinch.cjs && node out/machine/hand_pinch.cjs
// 12-22 S4 (j2, j3): the 'tool' fist round the magenta pencil was "a clenched mitten ... no thumb-index pinch,
// and the wrist stays rigid through the strike". This asserts grips 'tool' and 'point' render byte-identical to
// main 5dfbe63 (every shipped film unchanged), that in 'pinch' the thumb and index pads reach their contacts on
// the barrel by IK at every frame of a writing cycle, that the pads sit on opposite sides of the pen axis, that
// write 1 moves the pen tip and rolls the wrist across an eight-frame strip, and that write 0 holds the pen still.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createHash} from 'crypto';
import {Hand, HandPencil, pinchPose, ik2, PINCH} from '../video-engine/src/lib/hand';

const quiet = console.error; console.error = (...a: unknown[]) => { if (!String(a[0]).includes('incorrect casing')) quiet(...a); };
let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };

let all = '';
for (const f of [0, 13, 50, 58, 60, 63, 70, 120]) {
  all += renderToStaticMarkup(<svg><Hand f={f} x={520} y={1300} s={1.6} angle={-10} cues={[60]} seed={3}><HandPencil /></Hand></svg>);
  all += renderToStaticMarkup(<svg><Hand f={f} x={520} y={1300} s={1.6} angle={-20} grip="point" cues={[60]} strength={0.5} seed={5} /></svg>);
  all += renderToStaticMarkup(<svg><Hand f={f} x={300} y={900} s={1.1} angle={-12} cues={[60]} arm={420} side={-1} gain={0.4} /></svg>);
}
check("grips 'tool' and 'point' are byte-identical to main 5dfbe63 (shipped films render unchanged)",
  createHash('sha256').update(all).digest('hex') === '6353c894c062d80124a337f9a885836e96d1bc384f39c3d3f18baa628119a2c4');

type V = [number, number];
const end = (b: V, l1: number, l2: number, a: [number, number]): V => {
  const r = (d: number) => (d * Math.PI) / 180;
  const j: V = [b[0] + Math.cos(r(a[0])) * l1, b[1] + Math.sin(r(a[0])) * l1];
  return [j[0] + Math.cos(r(a[1])) * l2, j[1] + Math.sin(r(a[1])) * l2];
};
let reach = true, opposite = true;
for (let f = 0; f < 60; f++) {
  const p = pinchPose(f, 1, 0);
  const ti = end([30, -160], 40, 30, ik2([30, -160], 40, 30, p.index, -1));
  const tt = end([12, -176], PINCH.thumbLen[0], PINCH.thumbLen[1], ik2([12, -176], PINCH.thumbLen[0], PINCH.thumbLen[1], p.thumb, 1));
  if (Math.hypot(ti[0] - p.index[0], ti[1] - p.index[1]) > 0.5 || Math.hypot(tt[0] - p.thumb[0], tt[1] - p.thumb[1]) > 0.5) reach = false;
  // side of the pen axis: cross product of the axis (tip -> up) with each pad
  const ax: V = [Math.sin((p.lean * Math.PI) / 180), -Math.cos((p.lean * Math.PI) / 180)];
  const side = (q: V) => Math.sign(ax[0] * (q[1] - p.tip[1]) - ax[1] * (q[0] - p.tip[0]));
  if (side(p.index) === side(p.thumb)) opposite = false;
}
check('index and thumb pads reach their contacts on the barrel by IK at every frame of a writing cycle', reach);
check('the thumb and index pads press from opposite sides of the pen axis', opposite);

const tipAt = (f: number, write: number) => {
  const html = renderToStaticMarkup(<svg><Hand f={f} x={200} y={1780} s={1.1} angle={-12} grip="pinch" write={write} gain={0}><HandPencil /></Hand></svg>);
  const m = html.match(/data-pen-tip="([-\d.]+) ([-\d.]+)"/);
  const w = html.match(/rotate\(([-\d.]+) 26 -196\)/);
  return {tip: m ? [Number(m[1]), Number(m[2])] : [NaN, NaN], wrist: w ? Number(w[1]) : NaN, grip: html.includes('data-grip="pinch"')};
};
let maxTravel = 0, maxRoll = 0, still = true;
for (let f = 10; f < 18; f++) {
  const a = tipAt(10, 1), b = tipAt(f, 1);
  maxTravel = Math.max(maxTravel, Math.hypot(a.tip[0] - b.tip[0], a.tip[1] - b.tip[1]));
  maxRoll = Math.max(maxRoll, Math.abs(a.wrist - b.wrist));
  const c = tipAt(10, 0), d = tipAt(f, 0);
  if (Math.hypot(c.tip[0] - d.tip[0], c.tip[1] - d.tip[1]) > 0.01 || Math.abs(c.wrist - d.wrist) > 0.01) still = false;
}
check(`grip 'pinch' renders its pen in the grip (data-grip, data-pen-tip)`, tipAt(0, 1).grip && !Number.isNaN(tipAt(0, 1).tip[0]));
check(`write 1 moves the pen along its axis across an eight-frame strip (${maxTravel.toFixed(1)} px, at least 4)`, maxTravel >= 4);
check(`write 1 rolls the wrist across the strip (${maxRoll.toFixed(1)} deg, at least 3)`, maxRoll >= 3);
check('write 0 at gain 0 holds the pen and the wrist still', still);
console.log(bad ? `FAIL ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);
