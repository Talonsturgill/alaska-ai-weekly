// Rulebook title fit (machine pass 2026-12-16, queue rulebook-title-size). Run with
//   NODE_PATH=video-engine/node_modules video-engine/node_modules/.bin/esbuild tests/rulebook_title.ts --bundle --platform=node --log-level=error --outfile=out/machine/rulebook_title.cjs && node out/machine/rulebook_title.cjs
// The sizes here are the ones scripts/plate_scale_check.py --self-test asserts from its own copy of
// the arithmetic, so the gate and the lib can't drift apart unnoticed.
import {rulebookTitle, RULEBOOK_TITLE_MIN} from '../video-engine/src/lib/polecam';
let bad = 0;
const check = (name: string, ok: boolean) => { console.log(`  [${ok ? 'x' : ' '}] ${name}`); if (!ok) bad++; };
const one = rulebookTitle('11 AAC 02', 150, 210), two = rulebookTitle('11 AAC 02', 150, 210, 'wrap');
check(`12-16: '11 AAC 02' on one line at w 150 is ${one.size.toFixed(1)} px, under the floor`, Math.abs(one.size - 6.2) < 0.05 && one.size < RULEBOOK_TITLE_MIN);
check(`wrapped it is ${two.size.toFixed(1)} px on ${two.lines.join(' / ')}`, Math.abs(two.size - 25.3) < 0.05 && two.lines.join('|') === '11 AAC|02');
check('the wrapped plate stays inside the cover and under the ribbon', two.x >= -75 && two.x + two.pw <= 75 && two.y >= -210 + 56 && two.y + two.ph < 0);
check("Ep1010's one-line titles are untouched (18.4 px at w 240)", Math.abs(rulebookTitle('AO 2026-108', 240, 220).size - 18.45) < 0.05);
check('a title with no space wraps to one wider line', rulebookTitle('CHAPTER', 150, 210, 'wrap').lines.length === 1 && rulebookTitle('CHAPTER', 150, 210, 'wrap').size > 20);
console.log(bad ? 'SELF-TEST FAIL' : 'SELF-TEST PASS');
process.exit(bad ? 1 : 0);
