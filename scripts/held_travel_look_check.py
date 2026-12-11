#!/usr/bin/env python3
"""Prove HeldTravel lifts a held prop over the panel's line where HeldProp alone does not.

Machine pass 2026-10-26 (queue: held beats under 6 percent with the camera solved out, repeat 3,
named on 10-22, 10-24, 10-25 and 10-26). HeldTravelLook draws one held sheet the size of 10-26's
painted map, wrapped in HeldProp, with no camera, in four modes: 'none' (HeldProp alone) and the
three HeldTravel modes. This renders frame 1 and frame 8 of eight evenly spaced windows of each
through scripts/held_beat_probe.cjs, the Chrome path held_beat_check --source uses, and measures the
same camera-solved whole-frame change (held_beat_check.solved_change).

The prop covers about 7 percent of the frame, so the share a held beat can gain from it is bounded
by that. PASS needs, as medians over the windows: 'none' under 2 percent (the rig alone moves
edges, which is why the 10-26 beats were held), 'sweep' and 'shadow' each at least 2.0 points over
'none' (enough to lift the median 10-26 HELD beat, 4.8 percent, over 6), and 'runner' over 'none' at all.

GLARE (machine pass 2026-11-15; queue: heldtravel-glare, repeat 2). 'loose' draws the sweep through a
box 1.9x the sheet, the hand-typed box that drifted from its prop on 11-14 (a quad over the gold
plate) and 11-15 (pale quads over the letterbox); 'wrap' passes the sheet to HeldTravel as children.
Against 'none' frame for frame, outside the sheet's footprint grown by 40 px for the HeldProp rock,
PASS also needs 'wrap' to change under 0.05 percent of those pixels by more than 12/255 while
'loose' changes over 1 percent (the stand reproduces the defect), and 'wrap' to lift as 'sweep' does.

CAST (machine pass 2026-12-01; queue paper-sweep-chrome). Ep1201 wrapped its cards and pages in
mode="shadow" and every seat still read "vertical specular sweep bands" on them: both band modes paint
a change that is constant down each column of the prop, a straight stripe with a lit gap between two
dark faces. 'cast' is one soft oval wandering on the prop. PASS also needs 'cast' to lift at least
LIFT points over 'none' like the band modes, and its shadow to be a BLOB, not a band: BAND is the
share of the variance of the travel's own alpha (recovered per pixel against 'none', so the map on
the sheet does not count) that its column means explain, 1.0 a perfect vertical stripe, as a median
over the probed frames. 'shadow' must read at or
over BAND_STRIPE (the stand still reproduces the chrome) and 'cast' under BAND_BLOB.

EDGE (machine pass 2026-12-11; queue heldtravel-shadow-clip-hard-edge). 'wall' is a self-closing shadow
through a box on the bare wall, the 12-11 hall construct. PASS also needs its step in shade across every
side of the box at most EDGE_MAX levels (a feathered edge, not a cut) and its lift at least LIFT.

    python3 scripts/held_travel_look_check.py      # exit 0 PASS, 1 FAIL
"""
import json
import os
import statistics
import subprocess
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.join(REPO, "scripts"))
SOURCE = os.path.join(REPO, "video-engine", "src", "HeldTravelLook.tsx")
WINDOWS = [8 + 27 * i for i in range(8)]
LIFT = 2.0


def measure(mode, tmp):
    from PIL import Image
    from held_beat_check import solved_change
    props = os.path.join(tmp, f"{mode}.json")
    with open(props, "w") as fh:
        json.dump({"mode": mode, "scenes": [{"from": 0, "dur": 240}]}, fh)
    opts = os.path.join(tmp, f"{mode}_o.json")
    frames = sorted({f for w in WINDOWS for f in (w, w + 7)})
    with open(opts, "w") as fh:
        json.dump({"source": SOURCE, "props": props, "frames": frames, "component": "HeldTravelLook"}, fh)
    out = os.path.join(tmp, mode)
    r = subprocess.run(["node", os.path.join(REPO, "scripts", "held_beat_probe.cjs"), opts, out],
                       cwd=REPO, capture_output=True, text=True, timeout=900)
    if r.returncode:
        raise RuntimeError(f"probe failed for {mode}:\n" + r.stderr[-1500:])
    vals = []
    for w in WINDOWS:
        a = Image.open(os.path.join(out, f"f{w:05d}.png")).convert("RGB")
        b = Image.open(os.path.join(out, f"f{w + 7:05d}.png")).convert("RGB")
        vals.append(solved_change(a, b)[0])
    return statistics.median(vals), min(vals)


# the sheet in HeldTravelLook (310..770 x 760..1080) grown by 40 px for the HeldProp rock and stroke
SHEET_GROWN = (270, 720, 810, 1120)


def outside_change(mode, tmp):
    """Max over the probed frames of the percent of pixels OUTSIDE the grown sheet that differ from
    'none' at the same frame by more than 12/255 on any channel."""
    import numpy as np
    from PIL import Image
    worst = 0.0
    for w in WINDOWS:
        for fr in (w, w + 7):
            a = np.asarray(Image.open(os.path.join(tmp, "none", f"f{fr:05d}.png")).convert("RGB"), dtype=np.int16)
            b = np.asarray(Image.open(os.path.join(tmp, mode, f"f{fr:05d}.png")).convert("RGB"), dtype=np.int16)
            moved = (np.abs(a - b).max(axis=2) > 12)
            x0, y0, x1, y1 = SHEET_GROWN
            keep = np.ones(moved.shape, dtype=bool)
            keep[y0:y1, x0:x1] = False
            worst = max(worst, 100.0 * float(moved[keep].sum()) / float(keep.sum()))
    return worst


# the sheet's interior, inset past its stroke and the HeldProp rock
SHEET_INNER = (330, 780, 750, 1060)
BAND_STRIPE = 0.8     # the shipped 'shadow' reads 0.93 on this stand
BAND_BLOB = 0.65      # 'cast' reads 0.50


def _lum(hexcol):
    r, g, b = (int(hexcol[k:k + 2], 16) for k in (1, 3, 5))
    return 0.299 * r + 0.587 * g + 0.114 * b


# the travel colours the two dark modes default to in lib/heldidle.tsx
INK_L = {"shadow": _lum("#141a22"), "cast": _lum("#1d1a26")}


def band_share(mode, tmp):
    """Median over the probed frames of how much of the travel's own alpha field inside the sheet its
    column means explain: 1.0 a vertical stripe, lower a blob. The alpha is recovered per pixel from
    'none' and the mode at the same frame (b = a (1 - alpha) + ink alpha), so the map drawn on the
    sheet does not enter the measure; pixels already within 60 levels of the ink are skipped."""
    import numpy as np
    from PIL import Image
    x0, y0, x1, y1 = SHEET_INNER
    vals = []
    for w in WINDOWS:
        for fr in (w, w + 7):
            a = np.asarray(Image.open(os.path.join(tmp, "none", f"f{fr:05d}.png")).convert("L"), dtype=np.float64)[y0:y1, x0:x1]
            b = np.asarray(Image.open(os.path.join(tmp, mode, f"f{fr:05d}.png")).convert("L"), dtype=np.float64)[y0:y1, x0:x1]
            den = a - INK_L[mode]
            ok = den > 60
            al = np.where(ok, (a - b) / np.where(ok, den, 1.0), np.nan)
            var = float(np.nanvar(al))
            if not np.isfinite(var) or var < 1e-4:
                continue
            cols = np.where(ok, np.broadcast_to(np.nanmean(al, axis=0, keepdims=True), al.shape), np.nan)
            vals.append(float(np.nanvar(cols)) / var)
    return statistics.median(vals) if vals else 0.0


# WALL_BOX in HeldTravelLook.tsx: a bare shadow box on the flat wall, no prop stroke over its edges
WALL_BOX = (500, 160, 980, 600)
EDGE_MAX = 4.0        # luminance levels; the unfeathered shadow stepped about 45 at every side


def edge_step(mode, tmp):
    """(worst step, side): the largest jump in shade across one side of WALL_BOX over the probed
    frames, in luminance levels. The shade is 'none' minus the mode at the same frame, so the wall
    and the cord do not count; each side compares the 3 px just inside with the 3 px just outside,
    as a median along the middle 60 percent of that side (the rounded corners left out).

    WHY (machine pass 2026-12-11; queue heldtravel-shadow-clip-hard-edge). A sweep or shadow band is
    flat at 0.92 to 1.0 of its opacity across most of its width and the box clip cut it there, so
    wherever a band crossed a side of the box the frame showed a straight edge in shade. On a prop
    the prop's stroke hid it; on 12-11's CSS-3D hall wall it read as a grey band at x 470 to j1 and
    the flow critic for two rounds. lib/heldidle.tsx now feathers the travel to zero over the outer
    15 percent of the box on every side."""
    import numpy as np
    from PIL import Image
    x0, y0, x1, y1 = WALL_BOX
    my0, my1 = y0 + (y1 - y0) // 5, y1 - (y1 - y0) // 5
    mx0, mx1 = x0 + (x1 - x0) // 5, x1 - (x1 - x0) // 5
    worst, where = 0.0, ""
    for w in WINDOWS:
        for fr in (w, w + 7):
            a = np.asarray(Image.open(os.path.join(tmp, "none", f"f{fr:05d}.png")).convert("L"), dtype=np.float64)
            b = np.asarray(Image.open(os.path.join(tmp, mode, f"f{fr:05d}.png")).convert("L"), dtype=np.float64)
            d = a - b
            sides = {
                "left": (d[my0:my1, x0 + 1:x0 + 4].mean(axis=1), d[my0:my1, x0 - 4:x0 - 1].mean(axis=1)),
                "right": (d[my0:my1, x1 - 4:x1 - 1].mean(axis=1), d[my0:my1, x1 + 1:x1 + 4].mean(axis=1)),
                "top": (d[y0 + 1:y0 + 4, mx0:mx1].mean(axis=0), d[y0 - 4:y0 - 1, mx0:mx1].mean(axis=0)),
                "bottom": (d[y1 - 4:y1 - 1, mx0:mx1].mean(axis=0), d[y1 + 1:y1 + 4, mx0:mx1].mean(axis=0)),
            }
            for side, (inside, outside) in sides.items():
                step = float(np.median(np.abs(inside - outside)))
                if step > worst:
                    worst, where = step, f"{side} side, frame {fr}"
    return worst, where


def main():
    res = {}
    with tempfile.TemporaryDirectory(prefix="held-travel-") as tmp:
        for mode in ("none", "sweep", "shadow", "cast", "runner", "wrap", "loose", "wall"):
            res[mode] = measure(mode, tmp)
        spill = {m: outside_change(m, tmp) for m in ("wrap", "loose")}
        band = {m: band_share(m, tmp) for m in ("shadow", "cast")}
        edge = edge_step("wall", tmp)
    for mode, (med, lo) in res.items():
        print(f"  {mode:7s} median {med:5.2f}%  min {lo:5.2f}%  (whole frame, camera solved out)")
    base = res["none"][0]
    fails = []
    if base >= 2.0:
        fails.append(f"HeldProp alone reads {base:.2f}%, the stand no longer isolates the travel")
    for mode in ("sweep", "shadow", "cast"):
        if res[mode][0] - base < LIFT:
            fails.append(f"{mode} lifts {res[mode][0] - base:.2f} points, under {LIFT}")
    if res["runner"][0] <= base:
        fails.append("runner adds nothing")
    print(f"  outside the sheet: wrap {spill['wrap']:.3f}%, loose {spill['loose']:.3f}% of pixels changed")
    if res["wrap"][0] - base < LIFT:
        fails.append(f"wrap lifts {res['wrap'][0] - base:.2f} points, under {LIFT}")
    if spill["wrap"] >= 0.05:
        fails.append(f"wrap paints {spill['wrap']:.3f}% of the frame outside its prop (glare)")
    if spill["loose"] <= 1.0:
        fails.append(f"loose paints only {spill['loose']:.3f}% outside, the stand no longer reproduces the glare")
    print(f"  column-band share of the travel's alpha: shadow {band['shadow']:.2f}, "
          f"cast {band['cast']:.2f} (stripe >= {BAND_STRIPE}, blob < {BAND_BLOB})")
    if band["shadow"] < BAND_STRIPE:
        fails.append(f"shadow reads {band['shadow']:.2f} column-band, the stand no longer reproduces the stripe")
    if band["cast"] >= BAND_BLOB:
        fails.append(f"cast reads {band['cast']:.2f} column-band, a stripe like the mode it replaces on paper")
    print(f"  shadow box on a bare wall: worst step in shade across a side {edge[0]:.1f} levels "
          f"({edge[1] or 'none'}; at most {EDGE_MAX:g})")
    if res["wall"][0] - base < LIFT:
        fails.append(f"the feathered wall shadow lifts {res['wall'][0] - base:.2f} points, under {LIFT}")
    if edge[0] > EDGE_MAX:
        fails.append(f"a shadow box on a bare wall steps {edge[0]:.1f} levels across its {edge[1]}: a hard edge")
    if fails:
        print("FAIL [held_travel_look] " + "; ".join(fails))
        return 1
    print(f"PASS [held_travel_look] sweep +{res['sweep'][0] - base:.2f}, shadow +{res['shadow'][0] - base:.2f}, "
          f"cast +{res['cast'][0] - base:.2f} (band {band['cast']:.2f} vs shadow {band['shadow']:.2f}), "
          f"runner +{res['runner'][0] - base:.2f}, wrap +{res['wrap'][0] - base:.2f} points over HeldProp alone "
          f"({base:.2f}%); outside the prop wrap {spill['wrap']:.3f}% vs loose {spill['loose']:.3f}%")
    return 0


if __name__ == "__main__":
    sys.exit(main())
