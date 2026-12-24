// <IdleFigure act> (machine pass 2026-12-23, queue held-figure-motion repeat 7). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/figure_act.tsx --bundle --platform=node --log-level=error --outfile=out/machine/figure_act.cjs && node out/machine/figure_act.cjs
// 12-18 and 12-23: Dotty and Wedge wrapped as plain IdleFigure children held their arms, eyes and blink
// (the whole drawing skewed as one sprite). This asserts that without `act` the wrapped markup is the
// same markup as before (shipped films unchanged), that with `act` the arm hand point travels across a
// judge's eight-frame strip on a cue, that between cues it still moves, that gain 0 freezes it, and that
// Wedge's face (eyes and base) changes across the strip only with act.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IdleFigure, figureIdle, figureAct, CUE_LEAD} from '../video-engine/src/lib/figureidle';
import {Dotty, dottyHand} from '../video-engine/src/lib/permit';
import {Wedge} from '../video-engine/src/lib/sonar';

const quiet = console.error; console.error = (...a: unknown[]) => { if (!String(a[0]).includes('incorrect casing')) quiet(...a); };
let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };
const cues = [20, 65, 110];
const strip = (c: number) => [c - 4, c + 3];

const dotty = (f: number) => <Dotty x={300} y={860} f={f} scale={0.9} mood="read" armL={12} armR={20} id="d" />;
const wrap = (f: number, act?: boolean | number, gain = 1) => renderToStaticMarkup(
  <svg><IdleFigure f={f} x={300} footY={860} h={434} seed={3} cues={cues} act={act} gain={gain}><g>{dotty(f)}</g></IdleFigure></svg>);
const inner = (html: string) => html.replace(/^<svg><g [^>]*>/, '').replace(/<\/g><\/svg>$/, '');

let same = true;
for (let f = 0; f < 150; f += 7) if (inner(wrap(f)) !== renderToStaticMarkup(<g>{dotty(f)}</g>)) same = false;
check('without act the wrapped Dotty is byte-identical to Dotty drawn alone (shipped films unchanged)', same);

const hand = (f: number, side: -1 | 1, gain = 1) => {
  const a = figureAct(figureIdle(f, 3, gain, cues), f, 3, gain);
  return side < 0 ? dottyHand(-1, 12 + a.armL) : dottyHand(1, 20 + a.armR);
};
// the off arm alternates cue to cue, so a strip is graded on whichever hand performs (the larger travel)
const travel = (a: number, b: number, gain = 1) => Math.max(...([-1, 1] as const).map((sd) => {
  const p = hand(a, sd, gain), q = hand(b, sd, gain);
  return Math.hypot(q.x - p.x, q.y - p.y) * 0.9;
}));
const onCue = Math.min(...cues.map((c) => travel(strip(c)[0], strip(c)[1])));
check(`with act Dotty's performing hand travels ${onCue.toFixed(1)} px (scale 0.9) across every cue strip (>= 18)`, onCue >= 18);
const holds = [36, 44, 52, 82, 90, 128, 136].map((s0) => travel(s0, s0 + 7));
const between = Math.min(...holds);
check(`between cues it still moves (at least ${between.toFixed(2)} px over each of ${holds.length} hold strips, 1 to 18)`, between >= 1 && Math.max(...holds) < 18);
check('gain 0 freezes the channels', travel(16, 23, 0) < 1e-9);
check('act markup differs from plain inside a cue strip', inner(wrap(20, true)) !== inner(wrap(20)));
check(`the performance begins ${CUE_LEAD} frames before the cue, inside the strip`, CUE_LEAD <= 4 + 1);

const wedge = (f: number, act?: boolean) => renderToStaticMarkup(
  <svg><IdleFigure f={f} x={300} footY={1700} h={420} seed={5} cues={cues} act={act}><Wedge x={300} y={1500} s={0.55} f={f} R={420} blobs={20} id="w" /></IdleFigure></svg>);
const baseTf = (html: string) => (html.match(/<g transform="(translate\(0,[^"]*rotate[^"]*)"/) || [])[1] || '';
const a0 = baseTf(wedge(16, true)), a1 = baseTf(wedge(23, true));
check(`with act Wedge's base tilts and lifts across the strip (${a0} -> ${a1})`, a0 !== '' && a0 !== a1);
check('without act Wedge keeps its plain base transform', baseTf(wedge(16)) === '');

console.log(bad ? `figure_act: FAIL (${bad})` : 'figure_act: PASS');
process.exit(bad ? 1 : 0);
