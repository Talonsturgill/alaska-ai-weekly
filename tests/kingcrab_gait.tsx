// KingCrab walks on its travel (machine pass 2026-12-23, queue held-figure-motion repeat 7). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/kingcrab_gait.tsx --bundle --platform=node --log-level=error --outfile=out/machine/kingcrab_gait.cjs && node out/machine/kingcrab_gait.cjs
// 12-23 S4 (j2): "the crab translates along the line, but across the 8-frame action strip its legs and claw
// hold nearly the same pose ... It reads as a sliding sprite." This asserts that without `travel` the crab's
// markup is the markup shipped before this pass (hash taken on main 47c5c36), that with `travel` every
// stance foot stays planted in world x and on the ground line, that a swing foot lifts, that an
// eight-frame strip at Ep1223's walking speed changes every leg's pose, and that standing still is still.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createHash} from 'crypto';
import {KingCrab, crabGait, CRAB_REACH, CRAB_LIFT} from '../video-engine/src/lib/fauna';

const quiet = console.error; console.error = (...a: unknown[]) => { if (!String(a[0]).includes('incorrect casing')) quiet(...a); };
let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };

let all = '';
for (const f of [0, 7, 33, 90]) all += renderToStaticMarkup(<svg><KingCrab x={300} y={1196} scale={1.15} f={f} scuttle={1} clawSnap={f % 2} /></svg>);
check('without travel the markup is byte-identical to main 47c5c36 (Ep1223 renders unchanged)',
  createHash('sha256').update(all).digest('hex') === 'aa5913a28d26f0978b2a58df5d2f8c71da9bd5f8430cffcbd728d018522159a9');

// world foot positions read back from the rendered markup (data-foot is local; map through the group transform)
const feet = (x: number, f: number, facing: 1 | -1 = 1, scale = 1.15) => {
  const html = renderToStaticMarkup(<svg><KingCrab x={x} y={1196} scale={scale} f={f} facing={facing} travel={x - 60} /></svg>);
  const m = html.match(/<g transform="translate\(([-\d.e]+),([-\d.e]+)\) scale\(([-\d.e]+),([-\d.e]+)\)"/);
  const [tx, ty, sx, sy] = m ? m.slice(1).map(Number) : [0, 0, 1, 1];
  return [...html.matchAll(/data-foot="([-\d.]+) ([-\d.]+)"/g)].map((q) => [tx + sx * Number(q[1]), ty + sy * Number(q[2])]);
};
const speed = 7; // px a frame: a stride every 10.5 frames at scale 1.15. Ep1223's ease-out roll started near 24 px a frame (60 to 770 px in 60 frames), which strobes any gait
let planted = true, grounded = true, maxLift = 0;
for (const facing of [1, -1] as const) {
  for (let f = 0; f < 60; f++) {
    const g0 = crabGait(f * speed, 1.15, facing), g1 = crabGait((f + 1) * speed, 1.15, facing);
    const a = feet(60 + f * speed, f, facing), b = feet(60 + (f + 1) * speed, f + 1, facing);
    for (let i = 0; i < 6; i++) {
      if (g0[i].stance && g1[i].stance) {
        if (Math.abs(a[i][0] - b[i][0]) > 0.05) planted = false;
        if (Math.abs(a[i][1] - b[i][1]) > 0.05) grounded = false;
      }
      maxLift = Math.max(maxLift, g0[i].lift);
    }
  }
}
check('every stance foot stays planted in world x, both facings (within 0.05 px a frame)', planted);
check('every stance foot stays on the ground line while the body bobs', grounded);
check(`a swing foot lifts ${maxLift.toFixed(1)} local units (>= ${CRAB_LIFT * 0.9})`, maxLift >= CRAB_LIFT * 0.9);
const s0 = crabGait(30 * speed, 1.15), s7 = crabGait(37 * speed, 1.15);
const minLeg = Math.min(...s0.map((g, i) => Math.hypot(s7[i].dx - g.dx, s7[i].lift - g.lift) * 1.15));
check(`an eight-frame strip at ${speed} px a frame moves every leg >= 12 px (min ${minLeg.toFixed(1)})`, minLeg >= 12);
const still = crabGait(140, 1.15), still2 = crabGait(140, 1.15);
check('a crab that stops (travel constant) holds its legs', still.every((g, i) => g.dx === still2[i].dx && g.lift === still2[i].lift));
check(`the two tripods alternate (legs 0 and 1 half a cycle apart, reach ${CRAB_REACH})`, crabGait(0)[0].stance && !crabGait(0)[1].stance && crabGait(0)[2].stance && !crabGait(0)[3].stance);

console.log(bad ? `kingcrab_gait: FAIL (${bad})` : 'kingcrab_gait: PASS');
process.exit(bad ? 1 : 0);
