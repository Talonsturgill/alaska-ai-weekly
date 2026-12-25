"""probe_frames.sh writes into its own directory and never wipes a shared one.

Queue probe-frames-shared-dir (2026-12-24): the script ran `rm -rf out/dispatch/probe`, so two
dispatch-fixers probing in parallel deleted each other's strips, and render.sh stills kept in the
same folder went with them. Hermetic: npx and ffmpeg are stubs on PATH that write their output
file, so no render runs.
"""
import os
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "probe_frames.sh"

STUB = """#!/usr/bin/env bash
# write the output path a real npx remotion render / ffmpeg call would write
if [ "$(basename "$0")" = "npx" ]; then
  [ "$1" = "remotion" ] || exit 0
  : > "$5"; exit 0
fi
eval last=\\${$#}
: > "$last"
"""


class ProbeFramesDirTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        bin_ = self.tmp / "bin"
        bin_.mkdir()
        for name in ("npx", "ffmpeg"):
            p = bin_ / name
            p.write_text(STUB)
            p.chmod(p.stat().st_mode | stat.S_IEXEC)
        self.env = dict(os.environ, PATH=f"{bin_}:{os.environ['PATH']}",
                        PROPS=str(self.tmp / "props.json"))
        (self.tmp / "props.json").write_text("{}")

    def run_probe(self, *extra_env):
        env = dict(self.env, **dict(extra_env))
        return subprocess.run(["bash", str(SCRIPT), "StubComp", "1.0,2.0"], env=env,
                              capture_output=True, text=True, timeout=300)

    def test_given_dir_keeps_foreign_files(self):
        d = self.tmp / "probe"
        d.mkdir()
        (d / "still_120.png").write_text("someone else's still")
        r = self.run_probe(("PROBE_DIR", str(d)))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue((d / "still_120.png").exists(), "a file it didn't write was deleted")
        for f in ("f1.0.jpg", "f2.0.jpg", "probe_strip.jpg"):
            self.assertTrue((d / f).exists(), f)
        self.assertFalse(list(d.glob("*.mp4")), "temp mp4 left behind")
        self.assertIn(str(d), r.stdout)

    def test_default_is_per_process_under_shared_probe(self):
        shared = ROOT / "out" / "dispatch" / "probe"
        shared.mkdir(parents=True, exist_ok=True)
        sentinel = shared / "still_sentinel_test.png"
        sentinel.write_text("x")
        try:
            a = self.run_probe()
            b = self.run_probe()
            self.assertEqual(a.returncode, 0, a.stderr)
            self.assertEqual(b.returncode, 0, b.stderr)
            self.assertTrue(sentinel.exists(), "the shared probe folder was wiped")
            da = a.stdout.strip().splitlines()[-1].split(" in ")[1].split(". LOOK")[0]
            db = b.stdout.strip().splitlines()[-1].split(" in ")[1].split(". LOOK")[0]
            self.assertNotEqual(da, db)
            for d in (da, db):
                self.assertTrue(Path(d).parent == shared, d)
                self.assertTrue((Path(d) / "probe_strip.jpg").exists())
        finally:
            sentinel.unlink(missing_ok=True)
            for d in shared.glob("StubComp-*"):
                for f in d.iterdir():
                    f.unlink()
                d.rmdir()


if __name__ == "__main__":
    unittest.main()
