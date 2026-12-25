// lib Hand grip 'thumb' and thumbDetent (machine pass 2026-12-24, queue held-figure-motion repeat 9). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/hand_thumb.tsx --bundle --platform=node --log-level=error --outfile=out/machine/hand_thumb.cjs && node out/machine/hand_thumb.cjs
// Ep1224 S7 (all three seats): the scene-local Thumb "frozen for about 2 s while only the silver bar slides in".
// This asserts grips 'tool', 'point' and 'pinch' render byte-identical to main e73dd5e (every shipped film
// unchanged), that the thumb pad reaches its target by IK at every frame of a detent cycle, that the dial
// turns only while the pad drags and lands on a whole click at every press, that detent 2.5 moves the pad
// and clicks inside an eight-frame strip at gain 0, and that detent 0 at gain 0 is a still thumb.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createHash} from 'crypto';
import {Hand, HandPencil, thumbDetent, ik2, THUMB} from '../video-engine/src/lib/hand';

const quiet = console.error; console.error = (...a: unknown[]) => { if (!String(a[0]).includes('incorrect casing')) quiet(...a); };
let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };

let all = '';
for (const f of [0, 13, 35, 50, 58, 60, 63, 70, 120]) for (const grip of ['tool', 'point', 'pinch'] as const)
  all += renderToStaticMarkup(<svg><Hand f={f} x={520} y={1300} s={1.6} angle={-10} grip={grip} write={grip === 'pinch' ? 1 : 0} cues={[60]} seed={3}><HandPencil /></Hand></svg>);
check("grips 'tool', 'point' and 'pinch' are byte-identical to main e73dd5e (shipped films render unchanged)",
  createHash('sha256').update(all).digest('hex') === '7555ae573e2200ebd6076e25386579ffb830d8310578a24536a06899999381cf');

type V = [number, number];
const end = (b: V, l1: number, l2: number, a: [number, number]): V => {
  const r = (d: number) => (d * Math.PI) / 180;
  const j: V = [b[0] + Math.cos(r(a[0])) * l1, b[1] + Math.sin(r(a[0])) * l1];
  return [j[0] + Math.cos(r(a[1])) * l2, j[1] + Math.sin(r(a[1])) * l2];
};
const tipAt = (f: number, detent: number) => {
  const html = renderToStaticMarkup(<svg><Hand f={f} x={600} y={1352} s={1.5} angle={-30} grip="thumb" detent={detent} gain={0} /></svg>);
  const m = html.match(/data-thumb-tip="([-\d.]+) ([-\d.]+)"/);
  return {tip: m ? [Number(m[1]), Number(m[2])] as V : [NaN, NaN] as V, grip: html.includes('data-grip="thumb"')};
};

let reach = true;
for (let f = 0; f < 36; f++) {
  const d = thumbDetent(f, 2.5);
  const target: V = [THUMB.tip[0] + THUMB.sweep * d.drag, THUMB.tip[1] - THUMB.lift * d.lift + THUMB.dig * d.press];
  const ik = end([12, -176], THUMB.len[0], THUMB.len[1], ik2([12, -176], THUMB.len[0], THUMB.len[1], target, 1));
  const got = tipAt(f, 2.5).tip;
  if (Math.hypot(ik[0] - target[0], ik[1] - target[1]) > 0.5 || Math.hypot(got[0] - target[0], got[1] - target[1]) > 0.05) reach = false;
}
check('the thumb pad reaches its target by IK at every frame of a detent cycle (and renders there)', reach);

let mono = true, whole = true, stillOffDrag = true;
let prev = -1;
for (let f = 0; f < 120; f++) {
  const d = thumbDetent(f, 2.5);
  if (d.turns < prev - 1e-9) mono = false;
  if (d.press === 1 && Math.abs(d.turns - Math.round(d.turns)) > 1e-9) whole = false;
  if (d.phase >= 0.6 && Math.abs(d.turns - thumbDetent(f - 1, 2.5).turns) > 1e-9 && thumbDetent(f - 1, 2.5).phase >= 0.6) stillOffDrag = false;
  prev = d.turns;
}
check('turns never runs backwards', mono);
check('every click frame sits on a whole detent', whole);
check('the dial does not turn while the thumb clicks, lifts or returns', stillOffDrag);
check('2.5 clicks a second makes 10 clicks in 4 s', Math.floor(thumbDetent(120, 2.5).turns) === 10);
check('detent 0 is no cycle', thumbDetent(50, 0).turns === 0 && thumbDetent(50, 0).drag === 0);

let travel = 0, clicked = false, still = true;
for (let f = 30; f < 38; f++) {
  const a = tipAt(30, 2.5).tip, b = tipAt(f, 2.5).tip;
  travel = Math.max(travel, Math.hypot(a[0] - b[0], a[1] - b[1]));
  if (thumbDetent(f, 2.5).press === 1) clicked = true;
  const c = tipAt(30, 0).tip, e = tipAt(f, 0).tip;
  if (Math.hypot(c[0] - e[0], c[1] - e[1]) > 0.01) still = false;
}
check(`grip 'thumb' renders its thumb (data-grip, data-thumb-tip)`, tipAt(0, 2.5).grip && !Number.isNaN(tipAt(0, 2.5).tip[0]));
check(`detent 2.5 moves the pad across an eight-frame strip at gain 0 (${travel.toFixed(1)} px, at least 8)`, travel >= 8);
check('and clicks inside that strip', clicked);
check('detent 0 at gain 0 holds the thumb still', still);
console.log(bad ? `FAIL ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);
