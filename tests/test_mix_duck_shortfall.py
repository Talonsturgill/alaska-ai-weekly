"""A music duck must fall on the music stem itself (weekly pass 2026-12-28; queue music-duck-stem-rises).

Ep1227's 32.64 to 33.64 s duck at gain 0.5 measured the mix down 8.7 dB, because the VO had stopped,
while the music stem rose 4.9 dB against the second before (the track swelled there), and j1 and the
editor heard no hush. dispatch_mix now fails a duck whose stem drop is under min(planned, 12) - 3 dB.
The end-to-end case remixes the newest run's real inputs in a throwaway tree, so nothing in out/ is
written, and skips when there is no mixed run with ducks.
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from audio_report import duck_shortfalls  # noqa: E402

SRC = ROOT / "out" / "dispatch"
NEEDED = ["storyboard.json", "vo_lines.json", "music_bed.wav", "music_credit.json", ".run_stamp.json",
          "audio/vo.wav", "audio/words.json"]
OPTIONAL = ["episode_props.json", "shots.json", "sfx_events.json"]


class DuckShortfallRule(unittest.TestCase):
    def test_1227_rows(self):
        rows = [{"t0": 32.64, "t1": 33.64, "gain": 0.5, "gain_db": -6.0, "drop_db": -4.9},
                {"t0": 40.6, "t1": 41.5, "gain": 0.5, "gain_db": -6.0, "drop_db": 8.0}]
        bad = duck_shortfalls(rows)
        self.assertEqual([(r["t0"], need) for r, need in bad], [(32.64, 3.0)])

    def test_deep_duck_needs_most_of_its_depth(self):
        self.assertEqual(len(duck_shortfalls([{"gain": 0.1, "gain_db": -20.0, "drop_db": 8.0}])), 1)
        self.assertEqual(duck_shortfalls([{"gain": 0.1, "gain_db": -20.0, "drop_db": 9.5}]), [])
        self.assertEqual(len(duck_shortfalls([{"gain": 0.0, "gain_db": None, "drop_db": 6.0}])), 1)

    def test_unmeasured_row_is_not_judged(self):
        self.assertEqual(duck_shortfalls([{"gain": 0.5, "gain_db": -6.0, "drop_db": None}]), [])


def _has_ducks():
    try:
        return bool((json.load(open(SRC / "storyboard.json")).get("audio_arc") or {}).get("music_ducks"))
    except (OSError, ValueError):
        return False


@unittest.skipUnless(all((SRC / n).exists() for n in NEEDED) and _has_ducks(), "needs a mixed run with ducks")
class DuckShortfallMix(unittest.TestCase):
    def test_mix_reports_or_refuses_each_duck(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = pathlib.Path(tmp)
            for item in ROOT.iterdir():
                if item.name not in ("out", "scripts", ".git"):
                    os.symlink(item, t / item.name)
            shutil.copytree(ROOT / "scripts", t / "scripts")
            (t / "out" / "dispatch" / "audio").mkdir(parents=True)
            for n in NEEDED + [o for o in OPTIONAL if (SRC / o).exists()]:
                shutil.copy2(SRC / n, t / "out" / "dispatch" / n)
            p = subprocess.run([sys.executable, str(t / "scripts" / "dispatch_mix.py")],
                               capture_output=True, text=True, cwd=t)
            out = p.stdout + p.stderr
            rows = json.load(open(t / "out" / "dispatch" / "audio" / "music_ducks.json"))["rows"]
            self.assertTrue(rows, out[-2000:])
            if duck_shortfalls(rows):
                self.assertNotEqual(p.returncode, 0, out[-2000:])
                self.assertIn("MUSIC DUCK SHORTFALL", out)
            else:
                self.assertEqual(p.returncode, 0, out[-3000:])


if __name__ == "__main__":
    unittest.main()
