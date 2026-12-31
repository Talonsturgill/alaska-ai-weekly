// MouseHand steers the cursor (machine pass 2026-12-17, queue held-figure-motion, repeat 5). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/mousehand_sync.ts --bundle --platform=node --log-level=error --outfile=out/machine/mousehand_sync.cjs && node out/machine/mousehand_sync.cjs
// 12-17 S4: "laptop shot near frozen; hand and cursor disagree", 3.2 percent solved. This asserts the
// cursor is the mouse's own displacement through one map on every frame, that the keys land, that an
// eight-frame judge strip inside a reach really travels, that a resting hand still drifts, and that the
// button sinks on the click frame.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MouseHand, MouseCursor, mousePath, cursorAt, mouseClick, minJerk, mouseRestLife, MouseKey} from '../video-engine/src/lib/mousehand';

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

// REST LIFE (machine pass 2026-12-31): 12-30 S5 read "pixel-frozen across the whole 2.3 s desk macro" once
// the clicks ended at gain 0.6. Every 69-frame rest window must carry a wrist breath and an index twitch,
// the life must stand down for a reach and a click, and gain 0 stays a statue. The life is the Hand's
// only (mousePath is untouched), so the cursor law above still holds.
const RK: MouseKey[] = [{f: 0, x: 0, y: 0}, {f: 20, x: -40, y: 0}, {f: 30, x: -40, y: 0}];
const RC = [40];
let everyWindow = true, worst = 99;
for (let w0 = 60; w0 < 400; w0 += 7) {
  const xs = Array.from({length: 69}, (_, d) => mouseRestLife(w0 + d, RK, RC, 30, 0.6, 5));
  const rocks = xs.map((x) => x.rock), tw = Math.max(...xs.map((x) => x.twitch));
  const swing = ((Math.max(...rocks) - Math.min(...rocks)) * Math.PI / 180) * 160 * 1.17;
  worst = Math.min(worst, swing);
  if (swing < 2.5 || tw < 0.5) everyWindow = false;
}
check(`a 2.3 s rest at gain 0.6 swings the palm >= 2.5 px and twitches the index in every window (worst ${worst.toFixed(1)} px)`, everyWindow);
check('rest life stands down mid-reach and inside the click window', mouseRestLife(10, RK, RC, 30, 1, 5).rest < 0.05 && mouseRestLife(40, RK, RC, 30, 1, 5).rest === 0);
check('gain 0 has no rest life', Array.from({length: 120}, (_, d) => mouseRestLife(100 + d, RK, RC, 30, 0, 5)).every((x) => x.rock === 0 && x.twitch === 0));
const restHtml = (f: number) => renderToStaticMarkup(React.createElement('svg', null, React.createElement(MouseHand, {f, x: 900, y: 1215, s: 1.5, keys: RK, clicks: RC, gain: 0.6, seed: 5})));
const restFrames = Array.from({length: 8}, (_, i) => restHtml(120 + i * 9));
check('eight frames across a 2.3 s rest draw eight different hands', new Set(restFrames).size === 8);

console.log(bad ? `mousehand_sync: FAIL (${bad})` : 'mousehand_sync: PASS');
process.exit(bad ? 1 : 0);
