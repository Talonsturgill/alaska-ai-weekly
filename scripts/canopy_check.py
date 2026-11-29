#!/usr/bin/env python3
"""Prove lib TopCanopy reads as forest, not as a tiled texture, and that it moves on a held aerial.

Machine pass 2026-11-29 (queue basin-canopy-texture; one-outdoor-vocabulary shares the root). Ep1129 drew its
overhead forest as a lattice of inked circles and the flow critic labelled it "bubble wrap at thumb scale" on
five frames; two seats wrote "flat canopy circles". A lattice is a texture because it REPEATS: shift it by one
cell and it lands on itself. A forest doesn't. So this renders CanopyLook (src/CanopyLook.tsx), the shipped
lattice above and TopCanopy below, through scripts/held_beat_probe.cjs, and measures in each box:

  REPEAT   the strongest normalised autocorrelation of the grey image at any shift of 25 to 140 px
           (the lattice's own cell is 40 x 36), after a high-pass that removes stand-sized light and dark. A tiled pattern scores close
           to its zero-shift value; a field of irregular crowns in stands falls away.
  RELIEF   the spread of luminance (10th to 90th percentile), so a "fix" that is merely flat can't pass.
  GUST     the plain change across a seven-frame strip, so a held aerial carries a travelling element
           of its own (the held_plan floor is 6 percent of the frame; this is the canopy's own box).

PASS needs TopCanopy's REPEAT at most REPEAT_MAX and at most REPEAT_RATIO of the lattice's, its RELIEF at
least the lattice's, and its GUST at least GUST_FLOOR. Calibration is in the constants' comment.

    python3 scripts/canopy_check.py      # exit 0 PASS, 1 FAIL, 2 could not render
"""
import json
import os
import statistics
import subprocess
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SOURCE = os.path.join(REPO, "video-engine", "src", "CanopyLook.tsx")
BOXES = {"old": (0, 120, 1080, 940), "lib": (0, 1000, 1080, 1820)}   # CANOPY_LOOK_BOXES as (x0, y0, x1, y1)
GUST_WINDOWS = [10, 40, 70, 100]
# Calibration, measured on this stand 2026-11-29 (high-passed at a 12 px blur on the half-scale image): the
# shipped Ep1129 lattice REPEAT 0.090, TopCanopy 0.034; RELIEF lattice 85, TopCanopy 120; GUST TopCanopy 3.2
# to 8.5 percent per strip (median 7.2) at the default wind 0.6, the lattice 0.0. The bounds sit between the
# two with margin on both sides.
REPEAT_MAX, REPEAT_RATIO, GUST_FLOOR = 0.06, 0.6, 2.0


def grey(img, box):
    import numpy as np
    return np.asarray(img.convert("L").crop(box), dtype=np.float64)


def repeat_score(a):
    """max normalised autocorrelation over shifts of 25 to 140 px (FFT, mean removed)"""
    import numpy as np
    from PIL import Image, ImageFilter
    a = a[::2, ::2]
    # high-pass first: a stand of light crowns beside a dark one is correlation, not repetition, so remove
    # everything coarser than about two crowns before looking for a shift that lands the image on itself
    low = np.asarray(Image.fromarray(a.astype("uint8")).filter(ImageFilter.GaussianBlur(12)), dtype=np.float64)
    a = a - low
    a = a - a.mean()
    h, w = a.shape
    F = np.fft.rfft2(a, s=(2 * h, 2 * w))
    ac = np.fft.irfft2(F * np.conj(F), s=(2 * h, 2 * w))[:h, :w]
    # unbiased: divide by the overlap area at each shift
    ov = np.outer(np.arange(h, 0, -1), np.arange(w, 0, -1))
    ac = ac / ov
    ac = ac / ac[0, 0]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot(yy, xx) * 2
    band = (r >= 25) & (r <= 140)
    return float(ac[band].max())


def relief(a):
    import numpy as np
    return float(np.percentile(a, 90) - np.percentile(a, 10))


def plain(a, b):
    import numpy as np
    return float((np.abs(a - b) > 12).mean() * 100.0)


def render(frames, tmp):
    from PIL import Image
    props = os.path.join(tmp, "p.json")
    with open(props, "w") as fh:
        json.dump({"scenes": [{"from": 0, "dur": 120}]}, fh)
    opts = os.path.join(tmp, "o.json")
    with open(opts, "w") as fh:
        json.dump({"source": SOURCE, "props": props, "component": "CanopyLook", "frames": sorted(set(frames))}, fh)
    out = os.path.join(tmp, "frames")
    r = subprocess.run(["node", os.path.join(REPO, "scripts", "held_beat_probe.cjs"), opts, out],
                       cwd=REPO, capture_output=True, text=True, timeout=900)
    if r.returncode:
        raise RuntimeError("probe failed:\n" + (r.stderr or r.stdout)[-1500:])
    return {f: Image.open(os.path.join(out, f"f{f:05d}.png")).convert("RGB") for f in set(frames)}


def main():
    frames = [f for w in GUST_WINDOWS for f in (w, w + 7)]
    try:
        with tempfile.TemporaryDirectory(prefix="canopy-check-") as tmp:
            imgs = render(frames, tmp)
    except (RuntimeError, OSError) as exc:
        print(f"canopy_check: could not render: {exc}")
        return 2
    f0 = imgs[GUST_WINDOWS[0]]
    old, lib = grey(f0, BOXES["old"]), grey(f0, BOXES["lib"])
    rep_o, rep_l = repeat_score(old), repeat_score(lib)
    rel_o, rel_l = relief(old), relief(lib)
    gust_l = [plain(grey(imgs[w], BOXES["lib"]), grey(imgs[w + 7], BOXES["lib"])) for w in GUST_WINDOWS]
    gust_o = [plain(grey(imgs[w], BOXES["old"]), grey(imgs[w + 7], BOXES["old"])) for w in GUST_WINDOWS]
    gl, go = statistics.median(gust_l), statistics.median(gust_o)
    print(f"  repeat  lattice {rep_o:.3f}, TopCanopy {rep_l:.3f}")
    print(f"  relief  lattice {rel_o:.0f}, TopCanopy {rel_l:.0f}")
    print(f"  gust    TopCanopy {gl:.2f}% (strips {', '.join(f'{v:.1f}' for v in gust_l)}), lattice {go:.2f}%")
    fails = []
    if rep_l > REPEAT_MAX:
        fails.append(f"TopCanopy repeats at {rep_l:.3f}, over {REPEAT_MAX}")
    if rep_l > REPEAT_RATIO * rep_o:
        fails.append(f"TopCanopy's repeat {rep_l:.3f} is not under {REPEAT_RATIO}x the lattice's {rep_o:.3f}")
    if rel_l < rel_o:
        fails.append(f"TopCanopy's relief {rel_l:.0f} is flatter than the lattice's {rel_o:.0f}")
    if gl < GUST_FLOOR:
        fails.append(f"TopCanopy moves {gl:.2f}% of its box per strip, under {GUST_FLOOR}")
    if fails:
        print("FAIL [canopy] " + "; ".join(fails))
        return 1
    print(f"PASS [canopy] TopCanopy repeats at {rep_l:.2f} against the shipped lattice's {rep_o:.2f}, "
          f"relief {rel_l:.0f} against {rel_o:.0f}, and its gust moves {gl:.1f}% of the box per strip")
    return 0


if __name__ == "__main__":
    sys.exit(main())
