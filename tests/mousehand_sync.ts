// MouseHand steers the cursor (machine pass 2026-12-17, queue held-figure-motion, repeat 5). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/mousehand_sync.ts --bundle --platform=node --log-level=error --outfile=out/machine/mousehand_sync.cjs && node out/machine/mousehand_sync.cjs
// 12-17 S4: "laptop shot near frozen; hand and cursor disagree", 3.2 percent solved. This asserts the
// cursor is the mouse's own displacement through one map on every frame, that the keys land, that an
// eight-frame judge strip inside a reach really travels, that a resting hand still drifts, and that the
// button sinks on the click frame.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MouseHand, MouseCursor, mousePath, cursorAt, mouseClick, minJerk, MouseKey} from '../video-engine/src/lib/mousehand';

let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

const KEYS: MouseKey[] = [{f: 0, x: 0, y: 0}, {f: 12, x: 0, y: 0}, {f: 30, x: -60, y: -26}, {f: 50, x: -60, y: -26}, {f: 72, x: 44, y: -20}];
const map = {x0: 470, y0: 1390, gain: 2.6};

let agree = true;
for (let f = 0; f < 150; f++) {
  const m = mousePath(f, KEYS, 1, 3);
  const [cx, cy] = cursorAt(m, map);
  if (!near(cx, 470 + 2.6 * m.x) || !near(cy, 1390 + 2.6 * m.y)) agree = false;
}
check('the cursor is the mouse displacement times the gain on all 150 frames', agree);

const still = (f: number) => mousePath(f, KEYS, 0);
check('each key lands on its frame (gain 0)', KEYS.every((k) => near(still(k.f).x, k.x) && near(still(k.f).y, k.y)));
check('minimum-jerk ends at rest and passes the midpoint at half time', near(minJerk(0), 0) && near(minJerk(1), 1) && near(minJerk(0.5), 0.5));

// the judge's strip is frame 1 against frame 8 of a window centred on the beat: centre on the reach
const a = still(17), b = still(24);
const strip = Math.hypot(b.x - a.x, b.y - a.y);
check(`an eight-frame strip inside the 65 px reach travels ${strip.toFixed(1)} px of pad (>= 25)`, strip >= 25);
const ra = mousePath(40, KEYS, 1), rb = mousePath(47, KEYS, 1);
const rest = Math.hypot(rb.x - ra.x, rb.y - ra.y);
check(`a resting hand still drifts (${rest.toFixed(2)} px over the strip, 0.3 to 8)`, rest > 0.3 && rest < 8);
const sa = mousePath(40, KEYS, 0), sb = mousePath(47, KEYS, 0);
check('gain 0 is a statue at rest', near(sa.x, sb.x) && near(sa.y, sb.y));
const settle = KEYS.slice(1).every((k, i) => {
  const prev = KEYS[i];
  const over = Math.max(...Array.from({length: 10}, (_, d) => Math.hypot(still(k.f + d).x - k.x, still(k.f + d).y - k.y)));
  return over <= 0.05 * Math.hypot(k.x - prev.x, k.y - prev.y) + 1e-9;
});
check('the corrective settle stays inside 5 percent of the reach', settle);

const clipped = cursorAt({x: -500, y: 0}, {...map, clip: {x: 196, y: 1196, w: 392, h: 260}});
check('a clip rect holds the cursor on the screen', near(clipped[0], 196));

check('the button is up before the click and down on it', mouseClick(30, [40]).press === 0 && mouseClick(40, [40]).press === 1);
const html = (f: number) => renderToStaticMarkup(React.createElement('svg', null, React.createElement(MouseHand, {f, x: 800, y: 1480, keys: KEYS, clicks: [40], seed: 3})));
check('the drawn hand and mouse move between frame 17 and frame 24', html(17) !== html(24));
check('the drawn button changes on the click frame', html(36) !== html(40));
const cur = renderToStaticMarkup(React.createElement('svg', null, React.createElement(MouseCursor, {x: 10, y: 20, press: 1})));
check('the cursor draws its click ring when pressed', cur.includes('<circle'));

console.log(bad ? `mousehand_sync: FAIL (${bad})` : 'mousehand_sync: PASS');
process.exit(bad ? 1 : 0);
