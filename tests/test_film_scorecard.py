"""The film test loop: stamping, picking the 48 hour reading, and the keep or revert call."""
import copy
import json
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import film_scorecard as fs  # noqa: E402
import storyboard_check  # noqa: E402

BASE = json.loads((ROOT / "config" / "film_tests.json").read_text())


def reading(skip, views=150, age=48.0):
    return {"instagram": {"age_h": age, "views": views, "reels_skip_rate": skip}}


def with_films(skips, views=150, base_skips=(40, 44, 48), base_views=150):
    data = copy.deepcopy(BASE)
    data["editions"] = {}
    data["active"]["baseline"] = []
    for i, skip in enumerate(base_skips):
        ed = "2026-11-%02d" % (10 + i)
        data["editions"][ed] = {"levers": {"hook_headline": "name_number"}, "request_ids": {},
                                "readings": reading(skip, base_views)}
        data["active"]["baseline"].append(ed)
    data["active"]["started"] = "2026-12-09"
    for i, skip in enumerate(skips):
        data["editions"]["2026-12-%02d" % (9 + i)] = {"levers": {"hook_headline": "tease"},
                                                      "request_ids": {}, "readings": reading(skip, views)}
    return data


class Decide(unittest.TestCase):
    def test_waits_for_four_films(self):
        verdict, line = fs.decide(with_films([30, 31, 32]))
        self.assertIsNone(verdict)
        self.assertIn("3 of 4", line)

    def test_clear_win_keeps(self):
        self.assertEqual(fs.decide(with_films([28, 30, 31, 33]))[0], "keep")

    def test_clearly_worse_reverts(self):
        self.assertEqual(fs.decide(with_films([52, 55, 50, 51]))[0], "revert")

    def test_fewer_views_reverts(self):
        self.assertEqual(fs.decide(with_films([30, 30, 30, 30], views=100))[0], "revert")

    def test_tie_follows_rule(self):
        data = with_films([42, 43, 44, 45])
        self.assertEqual(fs.decide(data)[0], "keep")
        data["rule"]["on_tie"] = "revert"
        self.assertEqual(fs.decide(data)[0], "revert")

    def test_revert_flips_the_lever(self):
        data = with_films([52, 55, 50, 51])
        verdict, line = fs.decide(data)
        fs.apply(data, verdict, line, "2026-12-15")
        self.assertEqual(data["levers"]["hook_headline"], "name_number")
        self.assertEqual(data["history"][-1]["verdict"], "revert")


class Readings(unittest.TestCase):
    def test_nearest_48_hours_inside_window(self):
        rule = BASE["rule"]
        self.assertFalse(fs.better({"age_h": 15}, None, rule))
        self.assertTrue(fs.better({"age_h": 40}, None, rule))
        self.assertTrue(fs.better({"age_h": 50}, {"age_h": 70}, rule))
        self.assertFalse(fs.better({"age_h": 90}, {"age_h": 47}, rule))

    def test_cached_row_to_reading(self):
        row = {"platform": "tiktok", "request_id": "r", "upload_timestamp": "2026-12-03T21:00:00",
               "captured_at": "2026-12-05T21:00:00",
               "metrics": {"views": 151, "average_time_watched": 15.6, "new_followers": 1}}
        got = fs.reading_of(row)
        self.assertEqual((got["age_h"], got["views"], got["avg_watch_seconds"], got["follows"]),
                         (48.0, 151, 15.6, 1))

    def test_feed_ids_only(self):
        recs = [{"identity": {"edition_id": "d", "platform": "instagram", "placement": "story"},
                 "result": {"request_id": "s"}},
                {"identity": {"edition_id": "d", "platform": "instagram", "placement": "feed"},
                 "result": {"request_id": "f"}}]
        self.assertEqual(fs.ids_from_records(recs), {"d": {"instagram": "f"}})


class Stamp(unittest.TestCase):
    def test_refuses_a_storyboard_on_another_arm(self):
        # Hermetic: the live config is stamped by every run (12-08 set active.started), so
        # the test starts from an unstarted test of its own and never reads that date.
        data = copy.deepcopy(BASE)
        data["active"]["started"] = None
        data["editions"] = {}
        data["levers"][data["active"]["lever"]] = data["active"]["arm"]
        with tempfile.TemporaryDirectory() as tmp:
            sb = pathlib.Path(tmp) / "storyboard.json"
            sb.write_text(json.dumps({"hook": {"arm": data["active"]["control"]}}))
            with self.assertRaises(SystemExit):
                fs.stamp(data, "2026-12-09", sb)
            sb.write_text(json.dumps({"hook": {"arm": data["levers"]["hook_headline"]}}))
            fs.stamp(data, "2026-12-09", sb)
        self.assertEqual(data["active"]["started"], "2026-12-09")

    def test_a_started_test_keeps_its_first_day(self):
        data = copy.deepcopy(BASE)
        data["active"]["started"] = "2026-12-08"
        fs.stamp(data, "2026-12-09")
        self.assertEqual(data["active"]["started"], "2026-12-08")

    def test_storyboard_check_reads_the_lever(self):
        self.assertEqual(storyboard_check.hook_headline_arm(), BASE["levers"]["hook_headline"])
        self.assertEqual(storyboard_check.hook_headline_arm("/nonexistent.json"), "name_number")


if __name__ == "__main__":
    unittest.main()
