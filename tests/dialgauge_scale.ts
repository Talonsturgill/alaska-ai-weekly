// DialGauge printed scale (machine pass 2026-12-16, queue panel-art-flat-props). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/dialgauge_scale.ts --bundle --platform=node --log-level=error --outfile=out/machine/dialgauge_scale.cjs && node out/machine/dialgauge_scale.cjs
// 12-11's dial had no numerals and its needle "at about two thirds under 76%". This asserts the
// needle, the ticks and the numerals share one angle law, and that the numerals are really printed.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DialGauge, dialAngle, dialTicks, dialPoint, DIAL_SWEEP} from '../video-engine/src/lib/dialgauge';

let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

const a60 = dialAngle(60), a80 = dialAngle(80), a76 = dialAngle(76);
check(`76 sits four fifths of the way from the printed 60 to the printed 80 (${a76.toFixed(1)} deg)`, near((a76 - a60) / (a80 - a60), 0.8));
check('76 is not at two thirds of the sweep (the 12-11 reading)', Math.abs(a76 - (DIAL_SWEEP.from + 240 * 2 / 3)) > 20);
check('the scale ends are the sweep ends', near(dialAngle(0), DIAL_SWEEP.from) && near(dialAngle(100), DIAL_SWEEP.to));
check('a value past either end is held at the end', near(dialAngle(140), DIAL_SWEEP.to) && near(dialAngle(-9), DIAL_SWEEP.from));
const t = dialTicks(0, 30, 6, 5);
check('a 0 to 30 scale in 6 majors of 5 has 31 ticks, 7 numbered', t.length === 31 && t.filter((k) => k.major).length === 7);
check('the numbered values are 0, 5 ... 30', t.filter((k) => k.major).map((k) => k.value).join(',') === '0,5,10,15,20,25,30');
check('12 of 30 days lands on its own tick', near(dialAngle(12, 0, 30), dialAngle(t[12].value, 0, 30)) && near(t[12].value, 12));
let mono = true;
for (let i = 1; i < t.length; i++) if (dialAngle(t[i].value, 0, 30) <= dialAngle(t[i - 1].value, 0, 30)) mono = false;
check('ticks run clockwise without doubling back', mono);
const [px, py] = dialPoint(0, 100);
check('angle 0 points straight up', near(px, 0) && near(py, -100));

const texts = (html: string) => [...html.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const numbered = texts(renderToStaticMarkup(React.createElement('svg', null, React.createElement(DialGauge, {x: 0, y: 0, value: 76, unit: 'PERCENT'}))));
check(`the default dial prints 0 20 40 60 80 100 and its unit (${numbered.join(' ')})`, numbered.join(',') === '0,20,40,60,80,100,PERCENT');
const bare = texts(renderToStaticMarkup(React.createElement('svg', null, React.createElement(DialGauge, {x: 0, y: 0, value: 50, numerals: false}))));
check('numerals={false} prints no figure, for a film whose claim is an absence', bare.length === 0);
const html = renderToStaticMarkup(React.createElement('svg', null, React.createElement(DialGauge, {x: 0, y: 0, value: 76, live: 0})));
check('the drawn needle is rotated to the 76 of the scale', html.includes(`rotate(${a76})`));
console.log(bad ? 'SELF-TEST FAIL' : 'SELF-TEST PASS');
process.exit(bad ? 1 : 0);
