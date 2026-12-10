"""A re-fire for the same edition resumes or posts the sealed cut, never re-produces it."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import edition_status as es  # noqa: E402


class ClassifyTests(unittest.TestCase):
    def test_states(self):
        cases = [
            ({}, "NEW"),
            ({"branch_exists": True}, "IN_PROGRESS"),
            ({"branch_exists": True, "branch_sealed": True}, "SEALED_NO_BYTES"),
            ({"branch_exists": True, "branch_sealed": True, "hosted": True}, "SEALED_HOSTED"),
            ({"branch_exists": True, "local_sealed": True}, "SEALED_LOCAL"),
            ({"branch_exists": True, "branch_sealed": True, "local_sealed": True, "shipped": True},
             "SHIPPED"),
        ]
        for f, want in cases:
            with self.subTest(f=f):
                self.assertEqual(es.classify(f), want)

    def test_only_new_branches_off_main(self):
        self.assertIn("off main", es.NEXT["NEW"])
        self.assertIn("never a fresh branch off main", es.NEXT["IN_PROGRESS"])
        for state in ("SEALED_HOSTED", "SEALED_NO_BYTES", "IN_PROGRESS"):
            self.assertIn("origin/claude/dispatch-<date>" if state != "SEALED_NO_BYTES"
                          else "run branch", es.NEXT[state])

    def test_shipped_never_reproduces(self):
        self.assertIn("Do not render, grade, email or merge again", es.NEXT["SHIPPED"])
        self.assertIn("skip production and grading", es.NEXT["SEALED_HOSTED"])


if __name__ == "__main__":
    unittest.main()
