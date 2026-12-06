"""EndCredits' live backdrop moves the tail and keeps every credit row readable (machine pass 2026-12-06).

Queue static-credits-dead-tail: the 12-03 and 12-05 panels called the end card a static dead tail
(identical stills one second apart for 10 to 12 s). This renders the CreditsLook sheet in both modes
into a temp dir and measures the stills the way build_evidence does (share of pixels moving more
than 12/255) and the way credits_check does (row_contrast: near-black ground, bright type).
"""
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
ENGINE = ROOT / "video-engine"
sys.path.insert(0, str(ROOT / "scripts"))

DATA = {"music": "\"Volatile Reaction\" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0",
        "sources": ["SAM.GOV NOTICE IVV121, DECEMBER 1ST", "MILITARY TIMES, DECEMBER 2ND", "WIKIPEDIA"],
        "site": "alaskaaihq.com", "srcMax": 36, "musicMax": 34}


def changed_pct(a, b):
    from PIL import ImageChops
    hist = ImageChops.difference(a.convert("L"), b.convert("L")).histogram()
    return 100.0 * sum(hist[12:]) / (a.size[0] * a.size[1])


@unittest.skipUnless((ENGINE / "node_modules" / ".bin" / "remotion").exists(), "needs the video engine")
class CreditsBackdropTest(unittest.TestCase):
    def render(self, tmp, mode, frame):
        out = pathlib.Path(tmp) / f"{mode}_{frame}.png"
        subprocess.run(["npx", "--no-install", "remotion", "still", "src/index.ts", "CreditsLook", str(out),
                        f"--frame={frame}", "--props=" + json.dumps({"mode": mode})],
                       cwd=ENGINE, check=True, capture_output=True, timeout=300)
        from PIL import Image
        return Image.open(out).convert("RGB")

    def test_live_backdrop_moves_and_rows_stay_readable(self):
        import credits_check as cc
        rows = cc.credit_rows(DATA)
        with tempfile.TemporaryDirectory() as tmp:
            shots = {(m, fr): self.render(tmp, m, fr) for m in ("plain", "live") for fr in (60, 90)}
        for key, image in shots.items():
            _, problems = cc.row_contrast(image, rows)
            self.assertEqual(problems, [], f"{key}: {problems}")
        plain = changed_pct(shots[("plain", 60)], shots[("plain", 90)])
        live = changed_pct(shots[("live", 60)], shots[("live", 90)])
        self.assertLess(plain, 1.0, "the plain card is the historical one and should not change")
        self.assertGreaterEqual(live, 6.0, f"live backdrop moved only {live:.1f} percent in one second")


if __name__ == "__main__":
    unittest.main()
