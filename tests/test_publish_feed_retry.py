"""publish_feed re-applies its entry when the site's main moves under the push (queue
publish-feed-non-fast-forward, 2026-12-28: all five push retries failed non-fast-forward because
alaskaaicarousels main moved during the watch-page build, and an idempotent rerun passed).

A local bare repo stands in for the site. The first push is preceded by a competing commit, so it is
rejected non-fast-forward; the script must re-clone the moved branch, apply the entry again and push,
keeping the other writer's change.
"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import publish_feed as pf  # noqa: E402


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True)


class NonFastForwardRetry(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        t = pathlib.Path(self.tmp.name)
        self.bare = t / "site.git"
        git("init", "--bare", "-b", "main", str(self.bare))
        seed = t / "seed"
        git("init", "-b", "main", str(seed))
        for k, v in (("user.email", "t@example.invalid"), ("user.name", "t")):
            git("config", k, v, cwd=seed)
        (seed / "docs" / "videos").mkdir(parents=True)
        (seed / pf.MANIFEST).write_text(json.dumps({"videos": [{"id": "old"}]}) + "\n")
        git("add", ".", cwd=seed)
        git("commit", "-m", "seed", cwd=seed)
        git("push", str(self.bare), "main", cwd=seed)
        self.other = t / "other"
        git("clone", str(self.bare), str(self.other))
        for k, v in (("user.email", "o@example.invalid"), ("user.name", "o")):
            git("config", k, v, cwd=self.other)

    def tearDown(self):
        self.tmp.cleanup()

    def competing_push(self):
        (self.other / "docs" / "other.txt").write_text("another writer\n")
        git("add", ".", cwd=self.other)
        git("commit", "-m", "another writer", cwd=self.other)
        git("push", "origin", "main", cwd=self.other)

    def test_moved_main_is_recloned_and_entry_reapplied(self):
        real_run, pushes = pf.run, []

        def run(cmd, cwd=None, ok_fail=False):
            if cmd[:1] == ["git"] and "push" in cmd:
                pushes.append(cmd)
                if len(pushes) == 1:
                    self.competing_push()
            return real_run(cmd, cwd=cwd, ok_fail=ok_fail)

        argv = ["publish_feed.py", "--id", "2026-12-28-test", "--date", "2026-12-28", "--title", "Test",
                "--caption", "A test entry.", "--video-url", "https://example.com/v.mp4",
                "--repo", "file://" + str(self.bare)]
        ident = {"GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@example.invalid",
                 "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@example.invalid"}
        with mock.patch.dict(os.environ, ident), mock.patch.object(pf, "run", run), mock.patch.object(pf, "require_ship_gate", lambda: None), \
                mock.patch.object(pf, "write_record", lambda a, r: None), \
                mock.patch.object(pf, "_mark_paid_published", lambda: None), \
                mock.patch.object(pf.time, "sleep", lambda s: None), mock.patch.object(sys, "argv", argv):
            pf.main()
        self.assertEqual(len(pushes), 2, "the second push must carry the re-applied entry")
        check = pathlib.Path(self.tmp.name) / "check"
        git("clone", str(self.bare), str(check))
        ids = [v["id"] for v in json.loads((check / pf.MANIFEST).read_text())["videos"]]
        self.assertEqual(ids, ["2026-12-28-test", "old"])
        self.assertTrue((check / "docs" / "other.txt").exists(), "the other writer's commit was kept")

    def test_non_fast_forward_reads_git_rejections(self):
        self.assertTrue(pf.non_fast_forward(" ! [rejected]        main -> main (fetch first)"))
        self.assertTrue(pf.non_fast_forward(" ! [rejected] main -> main (non-fast-forward)"))
        self.assertFalse(pf.non_fast_forward("fatal: unable to access: Could not resolve host"))


if __name__ == "__main__":
    unittest.main()
