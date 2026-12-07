"""lib/plateseq.ts: plates in one sequence never share a frame (machine pass 2026-12-07).

Queue plateseq-entrance-around (12-06, repeat at 12-07): seat 1 flagged type on type at 33.08 s on
Ep1207, where a retiring plate's fade overlapped the next plate's entrance at the same y. This runs
the engine's own plateSeq in node (esbuild, as caption_render_check runs captionrows.ts) over every
frame of many sequences, and shows the hand arithmetic 12-07 shipped before its fix does overlap.
"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
ENGINE = ROOT / "video-engine"
ESBUILD = ENGINE / "node_modules" / ".bin" / "esbuild"
sys.path.insert(0, str(ROOT / "scripts"))

PROG = r"""
const m = require(process.argv[1]);
const {interpolate, Easing} = require('remotion');
const cases = [[20, 32, 44], [10, 14, 30, 31.5, 60], [0, 6], [5, 40, 41, 90]];
const out = {};
for (const around of [false, true]) {
  for (const starts of cases) {
    const rows = [];
    for (let f = -10; f <= 130; f += 0.5) rows.push(starts.map((_, i) => m.plateSeq(f, starts, i, {around, end: 120})));
    out[`${around}:${starts}`] = rows;
  }
}
// the 12-07 hand arithmetic, before its fix: retire starts AT the next start
const ease = (f, a, d = 6) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const S = [20, 32, 44], hand = [];
for (let f = 0; f <= 72; f++) hand.push(S.map((t, i) => ease(f, t) * (i + 1 < S.length ? 1 - Math.max(0, Math.min(1, (f - S[i + 1]) / 6)) : 1)));
out.hand = hand;
out.around = [m.entranceAround(30, 30, 6), m.entranceAround(27, 30, 6), m.entranceAround(33, 30, 6)];
let threw = false; try { m.plateSeqWindows([10, 5]); } catch (e) { threw = true; }
out.threw = threw;
out.full = [20, 32, 44].map((t, i) => Math.max(...Array.from({length: 200}, (_, k) => m.plateSeq(k * 0.5, [20, 32, 44], i, {end: 70}))));
process.stdout.write(JSON.stringify(out));
"""


@unittest.skipUnless(ESBUILD.exists(), "needs the video engine")
class PlateSeqTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            js = os.path.join(tmp, "plateseq.cjs")
            subprocess.run([str(ESBUILD), str(ENGINE / "src" / "lib" / "plateseq.ts"), "--bundle", "--format=cjs",
                            "--platform=node", "--external:remotion", f"--outfile={js}", "--log-level=error"], check=True)
            env = dict(os.environ, NODE_PATH=str(ENGINE / "node_modules"))
            cls.out = json.loads(subprocess.run(["node", "-e", PROG, js], capture_output=True, text=True,
                                                check=True, env=env).stdout)

    def test_no_frame_carries_two_plates_of_one_sequence(self):
        for key, rows in self.out.items():
            if ":" not in key:
                continue
            for k, row in enumerate(rows):
                shown = [v for v in row if v > 0.001]
                self.assertLessEqual(len(shown), 1, f"{key} at frame {-10 + k * 0.5}: {row}")

    def test_the_hand_arithmetic_12_07_shipped_overlaps(self):
        both = [f for f, row in enumerate(self.out["hand"]) if sum(v > 0.001 for v in row) > 1]
        self.assertTrue(both, "the pre-fix 12-07 arithmetic should show two plates at once")
        self.assertIn(34, both)

    def test_each_plate_lands_fully_and_entrances_centre_on_the_beat(self):
        self.assertEqual(self.out["full"], [1, 1, 1])
        mid, before, after = self.out["around"]
        self.assertAlmostEqual(mid, 0.5, places=3)
        self.assertEqual((before, after), (0, 1))
        self.assertTrue(self.out["threw"], "starts out of order must throw")


if __name__ == "__main__":
    unittest.main()
