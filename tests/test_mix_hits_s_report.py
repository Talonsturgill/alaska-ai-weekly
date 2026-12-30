"""The mix's own sfx_events.json report names every repeat strike (weekly pass 2026-12-30; queue
post-render-source-edit-breaks-provenance).

A board beat with `sfx_hits` plays its take again at each onset, and audio/sfx_events.json (the gate's
copy) has carried their times as `hits_s` since 12-29. The report the judges read, out/dispatch/
sfx_events.json, did not, so on 12-29 a runner added the label after cut 5 had rendered and ship_gate
snapshot refused the round on the changed dispatch_mix.py. The label is re-landed here, outside a
cut. The end-to-end case remixes the newest run's real inputs in a throwaway tree, so nothing in out/
is written, and skips when that board has no beat with sfx_hits.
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
SRC = ROOT / "out" / "dispatch"
NEEDED = ["storyboard.json", "vo_lines.json", "music_bed.wav", "music_credit.json", ".run_stamp.json",
          "audio/vo.wav", "audio/words.json"]
OPTIONAL = ["episode_props.json", "shots.json", "sfx_events.json"]


def _hit_beats():
    try:
        beats = json.load(open(SRC / "storyboard.json"))["beats"]
    except (OSError, ValueError, KeyError):
        return []
    return [i for i, b in enumerate(beats) if b.get("sfx_hits")]


@unittest.skipUnless(all((SRC / n).exists() for n in NEEDED) and _hit_beats(),
                     "needs a mixed run whose board has sfx_hits")
class HitsInReport(unittest.TestCase):
    def test_both_reports_carry_hits_s(self):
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
            report = json.load(open(t / "out" / "dispatch" / "sfx_events.json"))["events"]
            gate = json.load(open(t / "out" / "dispatch" / "audio" / "sfx_events.json"))["events"]
            beats = json.load(open(SRC / "storyboard.json"))["beats"]
            for i in _hit_beats():
                want = [round(report[i]["t"] + float(h), 3) for h in beats[i]["sfx_hits"]]
                self.assertEqual(report[i].get("hits_s"), want, out[-2000:])
                self.assertEqual(gate[i].get("hits_s"), want, out[-2000:])
            plain = [e for j, e in enumerate(report) if j not in _hit_beats()]
            self.assertTrue(all("hits_s" not in e for e in plain))


if __name__ == "__main__":
    unittest.main()
