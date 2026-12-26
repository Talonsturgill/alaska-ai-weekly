"""The round cap: by round five the best graded cut ships (owner rule, 2026-12-09)."""
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import ship_gate as sg  # noqa: E402


class RoundCapTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.out = root / "out" / "dispatch"
        self.review = root / "out" / "evidence"
        self.out.mkdir(parents=True)
        self.review.mkdir(parents=True)
        self.rubric = root / "rubric.yaml"
        self.rubric.write_text("rubric:\n  ship_threshold: 7.0\n  max_revision_cycles: 5\n")
        self.cards = root / "out" / "panel" / "cards.json"
        self.cards.parent.mkdir(parents=True)
        self.cards.write_text(json.dumps({"cards": {}}))
        (self.out / "sfx_events.json").write_text(json.dumps({"events": [{}] * 8}))
        self.patches = [
            patch.object(sg, "OUT", self.out), patch.object(sg, "RENDER", self.out),
            patch.object(sg, "REVIEW", self.review),
            patch.object(sg, "VERDICT", self.out / "panel_verdict.json"),
            patch.object(sg, "ATTEMPTS", self.out / "gate_attempts.json"),
            patch.object(sg, "RUBRIC", self.rubric), patch.object(sg, "ROUNDS", self.out / "rounds"),
            patch.object(sg, "PANEL_CARDS", self.cards),
            patch.object(sg, "RUNS", root / "runs"),
            patch.object(sg, "run_date", lambda: "2026-12-10"),
            patch.object(sg, "RELEASE", root / "no_release.json"),
            patch.object(sg, "check_render_is_current", lambda: None),
            patch.object(sg, "check_delivered_length", lambda: None),
            patch.object(sg, "check_not_blank", lambda: None),
            patch.object(sg, "check_beats_delivered", lambda: None),
        ]
        for p in self.patches:
            p.start()

    def tearDown(self):
        for p in self.patches:
            p.stop()
        self.tmp.cleanup()

    def grade(self, rnd, totals):
        """Render a distinct cut, build its evidence, record its cards, snapshot it."""
        for n in sg.DELIVERABLES:
            (self.out / n).write_bytes(f"cut {rnd} {n}".encode())
        (self.out / "poster.png").write_bytes(f"poster {rnd}".encode())
        (self.review / "contact.jpg").write_bytes(f"sheet {rnd}".encode())
        d = json.loads(self.cards.read_text())
        for j, t in enumerate(totals, 1):
            d["cards"][f"r{rnd}j{j}"] = {"_round": rnd, "_judge": j, "weighted_total": t}
        self.cards.write_text(json.dumps(d))
        with redirect_stdout(io.StringIO()):
            sg.cmd_snapshot(SimpleNamespace(round=rnd))

    def check(self):
        buf = io.StringIO()
        with redirect_stdout(buf):
            try:
                sg.cmd_check(SimpleNamespace())
            except SystemExit as e:
                return e.code, buf.getvalue()
        return 0, buf.getvalue()

    def test_rubric_cap_is_five(self):
        real = Path(__file__).resolve().parents[1] / "config" / "dispatch_rubric.yaml"
        with patch.object(sg, "RUBRIC", real):
            self.assertEqual(sg.max_cycles(), 5)

    def test_release_refused_before_the_cap(self):
        for r in range(1, 5):
            self.grade(r, [6.8])
        with redirect_stdout(io.StringIO()), self.assertRaises(SystemExit):
            sg.cmd_release_at_cap(SimpleNamespace())

    def test_best_median_cut_ships_at_the_cap(self):
        medians = {1: [6.7], 2: [6.9, 7.1, 6.95], 3: [6.8], 4: [6.85], 5: [6.9]}
        for r, t in medians.items():
            self.grade(r, t)
        with redirect_stdout(io.StringIO()):
            sg.cmd_release_at_cap(SimpleNamespace())
        v = json.loads((self.out / "panel_verdict.json").read_text())
        self.assertEqual(v["released_at_cap"]["round"], 2)
        self.assertEqual(v["median"], 6.95)
        self.assertEqual((self.out / "dispatch_master.mp4").read_bytes(), b"cut 2 dispatch_master.mp4")
        self.assertEqual((self.out / "poster.png").read_bytes(), b"poster 2")
        self.assertEqual((self.review / "contact.jpg").read_bytes(), b"sheet 2")
        code, text = self.check()
        self.assertEqual(code, 0, text)
        self.assertIn("SHIPPING AT THE ROUND CAP", text)
        self.assertTrue((self.out / "SHIP_NOW").exists())
        seal = json.loads((Path(self.tmp.name) / "runs" / "2026-12-10" / "seal.json").read_text())
        self.assertEqual(seal["released_at_cap"]["round"], 2)
        self.assertEqual(seal["artifacts"], v["artifacts"])

    def test_tie_goes_to_the_later_round(self):
        for r in range(1, 6):
            self.grade(r, [6.9 if r in (2, 4) else 6.5])
        self.assertEqual(sg.best_round(sg.round_manifests())["round"], 4)

    def test_check_refuses_a_cap_verdict_whose_bytes_changed(self):
        for r in range(1, 6):
            self.grade(r, [6.6 + r / 100])
        with redirect_stdout(io.StringIO()):
            sg.cmd_release_at_cap(SimpleNamespace())
        (self.out / "dispatch_square.mp4").write_bytes(b"edited after release")
        code, text = self.check()
        self.assertEqual(code, 1)
        self.assertIn("HAS CHANGED SINCE IT WAS GRADED", text)

    def test_check_refuses_a_hand_written_cap_verdict(self):
        for r in range(1, 4):
            self.grade(r, [6.8])
        (self.out / "panel_verdict.json").write_text(json.dumps({
            "median": 6.8, "judges": [6.8], "released_at_cap": {"round": 3, "cap": 5},
            "artifacts": {}, "evidence": {}}))
        code, text = self.check()
        self.assertEqual(code, 1)
        self.assertIn("released_at_cap", text)

    def test_below_bar_without_cap_still_blocks(self):
        self.grade(1, [6.9, 6.95, 7.0])
        v = {"median": 6.95, "judges": [6.9, 6.95, 7.0],
             "artifacts": {n: sg.sha(self.out / n) for n in sg.DELIVERABLES},
             "evidence": {"contact.jpg": sg.sha(self.review / "contact.jpg")}}
        (self.out / "panel_verdict.json").write_text(json.dumps(v))
        code, text = self.check()
        self.assertEqual(code, 1)
        self.assertIn("BELOW THE 7.0 SHIP BAR", text)

    # machine pass 2026-12-26 (queue release-at-cap-known-false-round): Ep1225 round 4 held the best
    # median with a closing plate two judges named false against c7.
    def test_withdrawn_round_is_skipped_at_the_cap(self):
        for r, t in {1: [6.7], 2: [6.8], 3: [6.9], 4: [7.23], 5: [7.1]}.items():
            self.grade(r, t)
        with redirect_stdout(io.StringIO()):
            sg.cmd_snapshot(SimpleNamespace(round=4, withdraw="closing plate false against c7"))
        buf = io.StringIO()
        with redirect_stdout(buf):
            sg.cmd_release_at_cap(SimpleNamespace())
        self.assertIn("skipping round 4", buf.getvalue())
        self.assertIn("closing plate false against c7", buf.getvalue())
        v = json.loads((self.out / "panel_verdict.json").read_text())
        self.assertEqual(v["released_at_cap"]["round"], 5)
        self.assertEqual((self.out / "dispatch_master.mp4").read_bytes(), b"cut 5 dispatch_master.mp4")
        code, text = self.check()
        self.assertEqual(code, 0, text)

    def test_withdraw_at_snapshot_time_and_never_cleared(self):
        self.grade(1, [7.0])
        for n in sg.DELIVERABLES:
            (self.out / n).write_bytes(f"cut 2 {n}".encode())
        (self.review / "contact.jpg").write_bytes(b"sheet 2")
        d = json.loads(self.cards.read_text())
        d["cards"]["r2j1"] = {"_round": 2, "_judge": 1, "weighted_total": 7.5}
        self.cards.write_text(json.dumps(d))
        with redirect_stdout(io.StringIO()):
            sg.cmd_snapshot(SimpleNamespace(round=2, withdraw="false plate"))
            sg.cmd_snapshot(SimpleNamespace(round=2))
        m = json.loads((self.out / "rounds" / "r2" / "manifest.json").read_text())
        self.assertEqual(m["withdrawn"], "false plate")
        self.assertEqual(sg.best_round(sg.round_manifests())["round"], 1)
        with redirect_stdout(io.StringIO()), self.assertRaises(SystemExit):
            sg.cmd_snapshot(SimpleNamespace(round=1, withdraw="  "))

    def test_every_round_withdrawn_refuses_release(self):
        for r in range(1, 6):
            self.grade(r, [7.1])
            with redirect_stdout(io.StringIO()):
                sg.cmd_snapshot(SimpleNamespace(round=r, withdraw="wrong"))
        self.assertIsNone(sg.best_round(sg.round_manifests()))
        with redirect_stdout(io.StringIO()), self.assertRaises(SystemExit):
            sg.cmd_release_at_cap(SimpleNamespace())

    def test_check_refuses_a_verdict_bound_to_a_withdrawn_round(self):
        self.grade(1, [7.4, 7.5, 7.6])
        with redirect_stdout(io.StringIO()):
            sg.cmd_snapshot(SimpleNamespace(round=1, withdraw="false plate against c7"))
        v = {"median": 7.5, "judges": [7.4, 7.5, 7.6],
             "artifacts": {n: sg.sha(self.out / n) for n in sg.DELIVERABLES},
             "evidence": {"contact.jpg": sg.sha(self.review / "contact.jpg")}}
        (self.out / "panel_verdict.json").write_text(json.dumps(v))
        code, text = self.check()
        self.assertEqual(code, 1)
        self.assertIn("WITHDRAWN", text)
        # a cap verdict pointing at the withdrawn round is not valid either
        v["released_at_cap"] = {"round": 1, "cap": 5}
        self.assertTrue(sg.cap_release_problems(v))


if __name__ == "__main__":
    unittest.main()
