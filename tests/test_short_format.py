"""The under-a-minute format (owner, 2026-12-03): "do not degrade the quality".

The film is made short by the script alone. These pin the parts a later edit could quietly undo:
the band never reaches sixty seconds, the delivered film with its credits stays under sixty, the words band lands inside it, the Pace line names it, and
the sound floor keeps the same density at the shorter length instead of a flat two-minute count.
"""
import json
import pathlib
import sys
import tempfile
import unittest

import yaml

REPO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))

import flow_check  # noqa: E402
import vo_length_estimate  # noqa: E402
import vo_synth_gemini as vs  # noqa: E402


def _state():
    return yaml.safe_load((REPO / "config" / "state.yaml").read_text())


class ShortFormatTest(unittest.TestCase):
    def test_band_stays_under_a_minute(self):
        st = _state()
        lo, hi = st["dispatch_seconds_band"]
        self.assertLess(hi, 60, "the delivered film must stay under one minute")
        self.assertTrue(lo <= st["dispatch_target_seconds"] <= hi)

    def test_delivered_film_with_credits_stays_under_a_minute(self):
        """The band is the voice. The film that ships adds the tail and the credits (2026-12-04:
        the first short film read 55.4 s and shipped at 69.7 s)."""
        import build_scenes
        st = _state()
        cap = float(st["dispatch_delivered_max_seconds"])
        self.assertLess(cap, 60, "the delivered ceiling itself must be under a minute")
        self.assertEqual(build_scenes.delivered_max_seconds(), cap)
        _, hi = st["dispatch_seconds_band"]
        worst = hi + 2.5 + build_scenes.CREDITS_S   # longest tail build_scenes allows
        self.assertLessEqual(round(worst * build_scenes.FPS), cap * build_scenes.FPS,
                             f"a voice at the band top delivers {worst:.1f}s with its credits")
        self.assertGreaterEqual(build_scenes.CREDITS_MIN_S, 10.0, "the owner's credits floor may not go down")

    def test_words_band_predicts_inside_the_seconds_band(self):
        lo, hi, wlo, whi = vo_length_estimate.band()
        per_word, per_sentence, pts, _ = vo_length_estimate.model()
        dens = sorted(p[1] / p[0] for p in pts)[len(pts) // 2] if pts else 0.089
        rate = per_word + per_sentence * dens
        self.assertGreaterEqual(rate * wlo, lo)
        self.assertLessEqual(rate * whi, hi)

    def test_estimate_reads_the_pace_line_the_synth_sends(self):
        """The rate is scaled to takes read with the CURRENT Pace line (2026-12-05: the two-minute
        shape under-read the 43 s line by 4.4 s and cost five synth rounds)."""
        st = _state()
        self.assertEqual(vo_length_estimate.current_pace_seconds(), round(float(st["dispatch_target_seconds"])))
        line = vs._pace_line(120.0, 112.0)
        self.assertEqual(vo_length_estimate.pace_seconds_of(line), 115)

    def test_pace_line_names_the_short_format(self):
        st = _state()
        line = vs._pace_line(float(st["dispatch_target_seconds"]), float(st["dispatch_seconds_band"][0]))
        self.assertIn("UNDER ONE MINUTE", line)
        self.assertTrue(vs._pace_names_runtime(line, float(st["dispatch_target_seconds"])))

    def _sfx_problems(self, seconds, n_events):
        d = pathlib.Path(tempfile.mkdtemp(prefix="short_fmt_"))
        beats = [{"i": i + 1, "t": round(i * 3.5, 2), "vo": "x", "shows": "x", "sfx": "tick", "means": "x"}
                 for i in range(int(seconds // 3.5) + 1)]
        (d / "storyboard.json").write_text(json.dumps({"beats": beats, "shots": [], "total_seconds": seconds}))
        (d / "audio").mkdir()
        ev = [{"t": round(i * seconds / max(1, n_events), 2), "kind": "tick"} for i in range(n_events)]
        (d / "audio" / "sfx_events.json").write_text(json.dumps(ev))
        R = flow_check.analyze(str(d))
        return [p for p in R["problems"] if p.startswith("sfx_min_total")], R["metrics"].get("sfx_events_required")

    def test_sfx_floor_tracks_the_runtime_at_the_same_density(self):
        probs, need = self._sfx_problems(43.0, 8)
        self.assertEqual(need, 8)
        self.assertEqual(probs, [])
        probs, _ = self._sfx_problems(43.0, 7)
        self.assertTrue(probs, "a 43 s film with 7 sound events is under-sonified")
        probs, need = self._sfx_problems(120.0, 15)
        self.assertEqual(need, 16, "a two-minute board keeps its floor of 16")
        self.assertTrue(probs)


if __name__ == "__main__":
    unittest.main()
