#!/usr/bin/env python3
"""Fail a label that a character, a card or the camera cuts for half a second or more.

WHY THIS EXISTS (machine pass 2026-10-23, queue item label-footprint-check, repeat 1).
------------------------------------------------------------------------------------
The 10-23 film lost four cuts in a row to one defect class, a different label each time and
each one found only by the editor or a judge after a 20 minute cut: the BOROUGH LAND sign with
Dotty standing in front of it, the end of a hanging tag behind Dotty, the FAA sign under a quote
card leaving "AA", and cards wider than the frame after a push-in. 10-02 lost a round to the same
class (POLLOCK STONES lost its final S behind a hopper moved for another note).

Every geometry gate in this repo passed all of them, correctly, because each models one
relationship from source: text_fit a string against its own plate, plate_overlap a plate against
another plate, zoom_clip a plate against the frame under a `<Stage>` zoom. None of them models a
label against ART painted after it, and zoom_clip reads the Frame camera that 10-09 onward uses
(`cam={track([...])}`, z0/z1) as scale 1.0 for every shot. probe_frames.sh said so in 2026-08:
"every one of these was an element landing on ART, which no gate in this repo models".

This one asks the browser instead of the source. scripts/label_footprint_probe.cjs renders the
real composition in Remotion's Chrome, seeks every third story frame, and for every visible SVG
<text> (cumulative opacity 0.95 or more, rendered at least 12 px tall, not the caption bar) it
reads the projected box, which carries the Frame camera, and hit-tests a grid over the glyph
cells with document.elementsFromPoint, which carries the paint order. A point is covered when a
painted SVG element above the text sits on it and is not part of the label's own group (its
plate, shadow and sibling lines), not a full-frame layer (sky, grade, wipe), not a speck under
10 px (a snowflake), and at least 0.4 opaque.

A label FAILS when, for 15 or more observed frames (0.5 s) in a row, it is either partly outside
the 1080x1920 frame or between 6 and 90 percent covered. Observed means first to last sampled
frame inclusive, so at the default step of 3 it takes six consecutive samples, and a stamp head
passing over a card for 13 frames is a NOTE, not a FAIL. A label covered 90 percent or more is
not clipped text, it is not shown, and a label wholly off frame is a NOTE.

A label fully covered for 0.5 s or more FAILS as hidden (machine pass 2026-11-25, queue item
covered-label-only-a-note). 11-25 drew 'BOARD · FRIDAY' and then parked the TENANT FIRST card on
it for 10.3 s; this gate printed that as a NOTE beside the clean verdict, and it was the very label
the editor's hard blocker required, found a cut later. A label nobody can read is either a defect
or ink with no job. When the cover is the point (a card stacked on a card, a notice replaced) mark
the label or its group `data-hidden="ok"` in source and the run stays a NOTE.

It also FAILS a label that faces the reader wrong for 0.5 s or more: turned past 100 degrees, so
upside down, or mirrored (machine pass 2026-11-15, after 11-15's turned-over timer read "60" as
"09" for 4.5 s). See reads_wrong.

And it FAILS a lib Suit's face that a prop, a label or another figure covers a third or more of for
0.5 s or more while the head still partly shows (machine pass 2026-12-02, restage-head-height-collision:
Ep1202's round 2 restage moved Hannan and Nauman down and the toggle rail up, the rail landed across both
faces and only the panel saw it; no source gate modelled a prop against a head). The Suit's skull carries
data-head; the probe hit-tests the face and its crown, ears and chin. A head wholly behind its cover is a
person not shown, a NOTE by shot, since at a roll call every member must still be seen. Run against the
shipped Ep1202 it names the round 2 rail (on ef9a993's S13) and, on the final cut, the TRIAL tag across
the middle staff member in S6, members sliced by the S11 board edges and the S13 easel, and the S13 placard
over two members' faces, all of which the panel named or shows.

And it FAILS a label whose own prop strokes through it (machine pass 2026-12-12, faced-prop-label-collision):
a rule or box edge of the label's own component (its nearest transformed <g> under a third of the frame) that
is the first painted thing beneath 12 percent or more of the glyph points across the cap band, for 0.5 s.
Ep1212 cut 1's TimeCard printed JUNEAU · 17,800 JOBS through the bottom of its own eye boxes, a judge's hard
blocker; painted first, those strokes were under the text and the cover test could not see them. Rerun on
that cut's timecard.tsx (git 2c8fc7e) it FAILS S1 and S6 at 34 to 36 percent; the shipped card is clean.

And it FAILS a label the LinkedIn square cuts in half (machine pass 2026-12-24, queue square-crop-page-title):
the square is crop=1080:1080:0:420 off the master, so a label whose projected glyph box crosses y 420 or
y 1500 by SQUARE_DEPTH px or more on both sides, for 0.5 s, is half a word at the square's edge. Ep1224
S5's full-frame App Store page printed (NOT BORING) CAMERA across y 420 under its push-in (24.5 to 26.5
s); crop_safety flagged it as an advisory pixel note and it shipped half cut in the square, because the
episode kept plates below the line and nobody checked the page's own title. Run on the shipped Ep1224
props it names that title and nothing else.

WHAT IT CAN'T SEE: HTML text (only SVG <text>), text clipped by a clipPath or mask (the hit test
honours the clip, so the clipped part is simply not on the text), and type under about 10 px.
caption_band_check owns the caption band.

    python3 scripts/label_footprint_check.py                 # this run's episode, every shot
    python3 scripts/label_footprint_check.py --shots 7,13    # a fast re-check of named shots
    python3 scripts/label_footprint_check.py --self-test     # aggregation rules, then a fixture
                                                             # episode with known defects in Chrome
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(REPO, "scripts"))

FPS = 30
MIN_FRAMES = 15          # 0.5 s of observed frames
CLIP_LO, HIDE_HI = 0.06, 0.90
MIN_POINTS = 3           # a label hit on fewer glyph points than this is not graded for cover
FIXTURE = os.path.join(REPO, "video-engine", "src", "fixtures", "LabelFootprintFixture.tsx")


def status(label):
    if label.get("cut"):
        return "cut"
    frac = label.get("frac", 0)
    if label.get("onText", 0) < MIN_POINTS:
        return "ok"
    if frac >= HIDE_HI:
        return "hidden"
    if frac >= CLIP_LO:
        return "clipped"
    return "ok"


def aggregate(data):
    """Turn per-frame samples into runs per label. A run breaks when the label is absent from a
    sample, when its state changes between defect and not, or at a shot boundary."""
    samples = sorted(data["samples"], key=lambda s: s["frame"])
    fails, notes = [], []
    open_runs = {}           # label id -> run dict
    measured = set()

    def close(lid):
        run = open_runs.pop(lid, None)
        if not run:
            return
        frames = run["last"] - run["first"] + 1
        run["frames"] = frames
        if frames >= MIN_FRAMES and (run["kind"] in ("cut", "clipped")
                                     or (run["kind"] == "hidden" and not run.get("hidden_ok"))):
            fails.append(run)
        else:
            notes.append(run)

    prev_shot = None
    for s in samples:
        if s["shot"] != prev_shot:
            for lid in list(open_runs):
                close(lid)
            prev_shot = s["shot"]
        seen = set()
        for lab in s["labels"]:
            lid = lab["id"]
            measured.add(lid)
            seen.add(lid)
            st = status(lab)
            run = open_runs.get(lid)
            defect = st != "ok"
            if run and (not defect or run["kind_class"] != ("hide" if st == "hidden" else "defect")):
                close(lid)
                run = None
            if not defect:
                continue
            if not run:
                run = {"id": lid, "shot": s["shot"], "text": lab["text"], "first": s["frame"],
                       "last": s["frame"], "kind": st, "kind_class": "hide" if st == "hidden" else "defect",
                       "max_frac": 0.0, "by": {}, "side": {}, "box": lab.get("box"), "samples": 0,
                       "by_box": {}, "hidden_ok": bool(lab.get("hiddenOk"))}
                open_runs[lid] = run
            run["last"] = s["frame"]
            run["samples"] += 1
            if st == "cut":
                run["kind"] = "cut"
                run["box"] = lab.get("box")
            run["max_frac"] = max(run["max_frac"], lab.get("frac", 0))
            if lab.get("by"):
                run["by"][lab["by"]] = run["by"].get(lab["by"], 0) + 1
                if lab.get("byBox"):
                    run["by_box"][lab["by"]] = lab["byBox"]
                if lab.get("frac", 0) >= run["max_frac"]:
                    run["box"] = lab.get("box") or run["box"]
            if lab.get("side"):
                run["side"][lab["side"]] = run["side"].get(lab["side"], 0) + 1
        for lid in list(open_runs):
            if lid not in seen:
                close(lid)
    for lid in list(open_runs):
        close(lid)
    return fails, notes, len(measured)


# READS WRONG (machine pass 2026-11-15; queue: rotating-label-reads-wrong). 11-15 turned a sand timer
# over and its 60 label read 09 for 4.5 s, the editor's only hard blocker; every geometry gate passed
# it, because the label was inside the frame and nothing covered it. The probe now reads each label's
# screen matrix: past TURN_MAX degrees either way it is upside down, a reflection reads backwards.
# A quarter turn (a spine label, a sign on a post) reads, so 90 is allowed. A lone character that
# reads the same turned over or mirrored is not flagged. Same 0.5 s rule as a cut label.
TURN_MAX = 100
SAME_TURNED = set("08HINOSXZosxz-+=|:")
SAME_MIRRORED = set("08AHIMOTUVWXYilovwx-+=|:")


def reads_wrong(label):
    """'turned' or 'mirrored' when the label's glyphs face the reader wrong, else None."""
    text = (label.get("text") or "").strip()
    if label.get("mirror") and not (len(text) == 1 and text in SAME_MIRRORED):
        return "mirrored"
    turn = label.get("turn")
    if isinstance(turn, (int, float)) and abs(turn) > TURN_MAX and not (len(text) == 1 and text in SAME_TURNED):
        return "turned"
    return None


def aggregate_facing(data):
    """[run] for every label that faces the reader wrong for MIN_FRAMES observed frames in a row,
    within one shot; a run breaks on a missing sample, a change of state or a shot boundary."""
    fails, open_runs, prev_shot = [], {}, None

    def close(lid):
        run = open_runs.pop(lid, None)
        if run:
            run["frames"] = run["last"] - run["first"] + 1
            if run["frames"] >= MIN_FRAMES:
                fails.append(run)

    for s in sorted(data["samples"], key=lambda s: s["frame"]):
        if s["shot"] != prev_shot:
            for lid in list(open_runs):
                close(lid)
            prev_shot = s["shot"]
        seen = set()
        for lab in s["labels"]:
            lid, why = lab["id"], reads_wrong(lab)
            run = open_runs.get(lid)
            if run and run["kind"] != why:
                close(lid)
                run = None
            if not why:
                continue
            seen.add(lid)
            if not run:
                open_runs[lid] = run = {"id": lid, "shot": s["shot"], "text": lab["text"], "kind": why,
                                        "first": s["frame"], "last": s["frame"], "turn": lab.get("turn"),
                                        "box": lab.get("box")}
            run["last"] = s["frame"]
        for lid in list(open_runs):
            if lid not in seen:
                close(lid)
    for lid in list(open_runs):
        close(lid)
    return fails


# PLATE ON PLATE, WHERE THEY RENDER (machine pass 2026-11-30, queue: plate-reladder-lands-on-label).
# 11-30 moved the 1992 DETAILED DAILY REPORTS Plate down to clear a printout and parked it 14 px
# into the ATPCO Lab on the filing cabinet; seat 1 hard-blocked it at 30.9 s. Neither gate saw it.
# plate_overlap compares Plate against Plate in source, so a Lab drawn inside the camera layer is
# not a plate to it, and the glyph hit test above samples the middle of a label's type, so a plate
# that covers the label's backing and the tops of its capitals reads 0 percent covered. Reproduced
# on that commit's source (git 0317c85, shot 4): clean before this rule, a FAIL after it.
#
# So every label now reports its plate (the largest opaque rect in its own group under the text's
# centre, or its glyph box when it has none), projected through the camera, and two labels FAIL
# when their plates overlap at least TOUCH_FAIL px on both axes for 0.5 s or more in one shot.
# A label printed on another label's plate (one plate holds the other) is a sign, not a collision,
# and is not graded. A touch under TOUCH_FAIL px is a NOTE. When the stack is the point, mark either
# label or its group data-overlap="ok" in source.
TOUCH_FAIL = 6

# THE SQUARE CUT (machine pass 2026-12-24, queue square-crop-page-title). See the module docstring.
SQUARE_LINES = (420, 1500)   # crop=1080:1080:0:420, so the square's top and bottom rows on the master
SQUARE_DEPTH = 6             # px of glyph box each side of the line; a box that grazes it is a NOTE-free pass


def square_cut(label):
    """The square crop line the label's glyph box straddles, or None."""
    b = label.get("box")
    if not b:
        return None
    for y in SQUARE_LINES:
        if y - b[1] >= SQUARE_DEPTH and b[3] - y >= SQUARE_DEPTH:
            return y
    return None


def aggregate_square(data):
    """[run] for every label cut by a square crop line for MIN_FRAMES observed frames in a row, within
    one shot; a run breaks on a missing sample, a change of line or a shot boundary."""
    fails, open_runs, prev_shot = [], {}, None

    def close(lid):
        run = open_runs.pop(lid, None)
        if run:
            run["frames"] = run["last"] - run["first"] + 1
            if run["frames"] >= MIN_FRAMES:
                fails.append(run)

    for s in sorted(data["samples"], key=lambda s: s["frame"]):
        if s["shot"] != prev_shot:
            for lid in list(open_runs):
                close(lid)
            prev_shot = s["shot"]
        seen = set()
        for lab in s["labels"]:
            lid, line = lab["id"], square_cut(lab)
            run = open_runs.get(lid)
            if run and run["line"] != line:
                close(lid)
                run = None
            if line is None:
                continue
            seen.add(lid)
            if not run:
                open_runs[lid] = run = {"id": lid, "shot": s["shot"], "text": lab["text"], "line": line,
                                        "first": s["frame"], "last": s["frame"], "box": lab.get("box")}
            run["last"] = s["frame"]
        for lid in list(open_runs):
            if lid not in seen:
                close(lid)
    for lid in list(open_runs):
        close(lid)
    return fails


def describe_square(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    b = run.get("box") or [0, 0, 0, 0]
    edge = "top" if run["line"] == SQUARE_LINES[0] else "bottom"
    return (f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) '{run['text'][:40]}': crosses the square's "
            f"{edge} edge (master y {run['line']}) at y {b[1]}-{b[3]}, so the LinkedIn square shows half of it")


def _inside(a, b, tol=2):
    return a[0] >= b[0] - tol and a[1] >= b[1] - tol and a[2] <= b[2] + tol and a[3] <= b[3] + tol


def plate_touch(a, b):
    """(dx, dy) overlap of two labels' plates in px, or None when they don't overlap, share a group,
    or one plate holds the other."""
    pa, pb = a.get("plate"), b.get("plate")
    if not pa or not pb or a.get("group") == b.get("group"):
        return None
    dx = min(pa[2], pb[2]) - max(pa[0], pb[0])
    dy = min(pa[3], pb[3]) - max(pa[1], pb[1])
    if dx <= 0 or dy <= 0 or _inside(pa, pb) or _inside(pb, pa):
        return None
    return dx, dy


def aggregate_touch(data):
    """(fails, notes): runs of two labels whose plates overlap, per pair, within one shot. A run
    breaks on a missing sample, a shot boundary, or the overlap falling under 1 px."""
    fails, notes, open_runs, prev_shot = [], [], {}, None

    def close(key):
        run = open_runs.pop(key, None)
        if not run:
            return
        run["frames"] = run["last"] - run["first"] + 1
        hard = run["frames"] >= MIN_FRAMES and min(run["depth"]) >= TOUCH_FAIL and not run["ok"]
        (fails if hard else notes).append(run)

    for s in sorted(data["samples"], key=lambda s: s["frame"]):
        if s["shot"] != prev_shot:
            for key in list(open_runs):
                close(key)
            prev_shot = s["shot"]
        seen = set()
        # The lines of one multi-line plate are one plate: keep the first label per plate box.
        labs, boxes = [], set()
        for lab in s["labels"]:
            pb = tuple(lab.get("plate") or ())
            if pb and pb in boxes:
                continue
            boxes.add(pb)
            labs.append(lab)
        for i in range(len(labs)):
            for j in range(i + 1, len(labs)):
                a, b = labs[i], labs[j]
                d = plate_touch(a, b)
                if not d:
                    continue
                key = tuple(sorted((a["id"], b["id"])))
                seen.add(key)
                run = open_runs.get(key)
                if not run:
                    open_runs[key] = run = {"shot": s["shot"], "texts": (a["text"], b["text"]), "first": s["frame"],
                                            "last": s["frame"], "depth": d, "plates": (a["plate"], b["plate"]),
                                            "ok": bool(a.get("overlapOk") or b.get("overlapOk"))}
                run["last"] = s["frame"]
                if min(d) > min(run["depth"]):
                    run["depth"], run["plates"] = d, (a["plate"], b["plate"])
        for key in list(open_runs):
            if key not in seen:
                close(key)
    for key in list(open_runs):
        close(key)
    return fails, notes


def describe_touch(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    (ta, tb), (pa, pb) = run["texts"], run["plates"]
    return (f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) '{ta[:32]}' and '{tb[:32]}': plates overlap "
            f"{run['depth'][0]}x{run['depth'][1]} px; on screen x {pa[0]}-{pa[2]} y {pa[1]}-{pa[3]} and "
            f"x {pb[0]}-{pb[2]} y {pb[1]}-{pb[3]}")


# STRUCK BY ITS OWN PROP (machine pass 2026-12-12, queue faced-prop-label-collision). Ep1212's lib
# TimeCard printed its NAME line into the bottom stroke of its own IN and OUT eye boxes and shipped that
# way in cut 1, a judge's hard blocker. The cover test above never saw it: the eye boxes are painted
# before the text, so they sit UNDER it, and they belong to the same prop. The probe now also reports,
# per label, the share of glyph points a sibling shape's STROKE crosses inside the label's own
# component (its nearest transformed <g> smaller than a third of the frame), fills never counted.
# STRUCK_MIN of the glyph points for 0.5 s in one shot FAILS; a rule a label is meant to sit across
# says so with data-overlap="ok" on the label or a parent and stays a NOTE.
STRUCK_MIN = 0.12


def aggregate_struck(data):
    """(fails, notes): runs of a label whose glyph rows a stroke of its own component crosses, per
    label, within one shot. A run breaks on a missing sample, a shot boundary, or the share falling
    under STRUCK_MIN."""
    fails, notes, open_runs, prev_shot = [], [], {}, None

    def close(lid):
        run = open_runs.pop(lid, None)
        if not run:
            return
        run["frames"] = run["last"] - run["first"] + 1
        (fails if run["frames"] >= MIN_FRAMES and not run["ok"] else notes).append(run)

    for s in sorted(data["samples"], key=lambda s: s["frame"]):
        if s["shot"] != prev_shot:
            for lid in list(open_runs):
                close(lid)
            prev_shot = s["shot"]
        seen = set()
        for lab in s["labels"]:
            if lab.get("onText", 0) < MIN_POINTS or (lab.get("struck") or 0) < STRUCK_MIN:
                continue
            lid = lab["id"]
            seen.add(lid)
            run = open_runs.get(lid)
            if not run:
                open_runs[lid] = run = {"id": lid, "shot": s["shot"], "text": lab["text"], "first": s["frame"],
                                        "last": s["frame"], "max": 0.0, "by": {}, "box": lab.get("box"),
                                        "ok": bool(lab.get("overlapOk"))}
            run["last"] = s["frame"]
            if lab["struck"] > run["max"]:
                run["max"], run["box"] = lab["struck"], lab.get("box") or run["box"]
            if lab.get("struckBy"):
                run["by"][lab["struckBy"]] = run["by"].get(lab["struckBy"], 0) + 1
        for lid in list(open_runs):
            if lid not in seen:
                close(lid)
    for lid in list(open_runs):
        close(lid)
    return fails, notes


def describe_struck(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    b = run.get("box") or [0, 0, 0, 0]
    return (f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) '{run['text'][:40]}': "
            f"{round(run['max'] * 100)} percent of its glyph rows crossed by a stroke of its own prop, "
            f"{top(run['by'])}; label on screen x {b[0]}-{b[2]} y {b[1]}-{b[3]}")


HEAD_FRAC = 0.35        # a third of a face under a prop reads as a prop across the face


def aggregate_heads(data):
    """(fails, notes): runs of a Suit head (data-head) covered HEAD_FRAC or more by art that is not its own
    figure, per head, within one shot (machine pass 2026-12-02, restage-head-height-collision: Ep1202's
    round 2 restage put the toggle rail across Hannan's and Nauman's faces, a round 3 hard blocker)."""
    fails, notes, open_runs, prev_shot, hidden = [], [], {}, None, set()

    def close(key):
        run = open_runs.pop(key, None)
        if not run:
            return
        run["frames"] = run["last"] - run["first"] + 1
        (fails if run["frames"] >= MIN_FRAMES and not run["ok"] else notes).append(run)

    for s in sorted(data["samples"], key=lambda s: s["frame"]):
        if s["shot"] != prev_shot:
            for key in list(open_runs):
                close(key)
            prev_shot = s["shot"]
        seen = set()
        for h in s.get("heads") or []:
            if h["frac"] < HEAD_FRAC or h.get("whole"):
                if h.get("whole"):
                    hidden.add((s["shot"], tuple(h["box"][:1])))
                continue
            seen.add(h["id"])
            run = open_runs.get(h["id"])
            if not run:
                open_runs[h["id"]] = run = {"shot": s["shot"], "first": s["frame"], "last": s["frame"], "max_frac": 0,
                                            "by": {}, "box": h["box"], "ok": bool(h.get("ok"))}
            run["last"] = s["frame"]
            if h["frac"] > run["max_frac"]:
                run["max_frac"], run["box"] = h["frac"], h["box"]
            if h.get("by"):
                run["by"][h["by"]] = run["by"].get(h["by"], 0) + 1
        for key in list(open_runs):
            if key not in seen:
                close(key)
    for key in list(open_runs):
        close(key)
    data["_hidden_heads"] = sorted({sh for sh, _ in hidden})
    return fails, notes


def describe_head(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    b = run["box"]
    return (f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) a Suit's head at x {b[0]}-{b[2]} y {b[1]}-{b[3]} "
            f"is {round(run['max_frac'] * 100)} percent covered by {top(run['by'])}")


def describe_facing(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    how = (f"turned {run['turn']} degrees, so it reads upside down" if run["kind"] == "turned"
           else "mirrored, so it reads backwards")
    return f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) '{run['text'][:40]}': {how}"


def top(d):
    return max(d.items(), key=lambda kv: kv[1])[0] if d else None


def describe(run):
    t0, t1 = run["first"] / FPS, (run["last"] + 1) / FPS
    head = f"S{run['shot']} {t0:.1f}-{t1:.1f}s ({run['frames']} frames) '{run['text'][:40]}'"
    if run["kind"] == "cut":
        return head + f": partly outside the frame, box {run['box']}"
    if run["kind"] == "hidden":
        return head + f": covered {round(run['max_frac'] * 100)} percent, so not shown at all, by {top(run['by'])}"
    return head + (f": {round(run['max_frac'] * 100)} percent covered on its {top(run['side'])} side "
                   f"by {top(run['by'])}") + where(run)


def where(run):
    """Screen y of the label and of what covers it (machine pass 2026-11-13, repeat offender
    label-footprint-vs-plates-in-macro-shots: 11-12 and 11-13 spent seven and eight make_cut
    relaunches moving a label or a plate blind, each move landing on the next collision). The
    boxes are projected, so they already carry the camera; the fix is arithmetic on them."""
    lab, occ = run.get("box"), (run.get("by_box") or {}).get(top(run["by"]))
    bits = []
    if lab:
        bits.append(f"label x {lab[0]}-{lab[2]} y {lab[1]}-{lab[3]}")
    if occ:
        bits.append(f"cover x {occ[0]}-{occ[2]} y {occ[1]}-{occ[3]}")
    return ("; on screen " + ", ".join(bits)) if bits else ""


REMEDY = {
    "cut": "keep it inside the camera's visible span at that zoom (fx +- 540/z, fy +- 960/z), "
           "retire it before the push-in, or hang it in the Frame overlay",
    "clipped": "move the label or the art clear of each other for the shot, retire the label before "
               "the art arrives, or draw the art behind it; if the label has no job here, don't draw it",
    "hidden": "move the covering card or prop off the label, retire the label before the cover arrives, "
              "or, when the cover is the point, mark the label's group data-hidden=\"ok\"",
    "touch": "move one plate clear of the other by the overlap printed plus 12 px (the boxes are on screen, so "
             "they already carry the camera), retire one before the other lands, or put the label on the plate it "
             "belongs to; if the stack is deliberate, mark it data-overlap=\"ok\"",
    "head": "move the prop off the face (after a restage, re-read every prop's screen y against every head), "
            "move the figure, or draw the prop behind it; if the figure stands behind it on purpose, mark a parent "
            "data-hidden=\"ok\"",
    "struck": "move the text off its own prop's rule or box edge (inside the component: shrink the box, move "
              "the baseline, or give the line a clear band at least the font's cap height tall); if the rule is "
              "meant to run through it (a strike-through), mark it data-overlap=\"ok\"",
    "facing": "counter-rotate the <text> inside the turning group (rotate(-angle) about its own centre) so "
              "it stays upright, or hide it while the prop is past a quarter turn; never let a turn carry a label",
    "square": "keep the type wholly above y 420 (gone in the square) or wholly inside y 420 to 1500 for the "
              "whole shot, with the camera's push counted: move the line, or start the push lower",
}


def probe(source, props, step, shots):
    with tempfile.TemporaryDirectory(prefix="label-footprint-") as tmp:
        opts, out = os.path.join(tmp, "o.json"), os.path.join(tmp, "r.json")
        with open(opts, "w") as fh:
            json.dump({"source": os.path.abspath(source), "props": os.path.abspath(props),
                       "step": step, "shots": shots or []}, fh)
        run = subprocess.run(["node", os.path.join(REPO, "scripts", "label_footprint_probe.cjs"), opts, out],
                             cwd=REPO, capture_output=True, text=True, timeout=1800)
        if run.returncode:
            raise RuntimeError("label_footprint_probe failed:\n" + (run.stderr or run.stdout)[-4000:])
        with open(out) as fh:
            return json.load(fh)


def report(data, rel):
    fails, notes, n = aggregate(data)
    facing = aggregate_facing(data)
    touch, touch_notes = aggregate_touch(data)
    print(f"label_footprint_check: {rel}, {data['frames']} frames sampled every {data['step']}, "
          f"{n} label(s) seen")
    for run in fails:
        print(f"  FAIL {describe(run)}")
        print(f"       fix: {REMEDY[run['kind']]}")
    shown = [r for r in notes if r["kind"] != "hidden"][:12]
    for run in shown:
        print(f"  NOTE {describe(run)} (under 0.5 s)")
    hidden = [r for r in notes if r["kind"] == "hidden"]
    if hidden:
        print(f"  NOTE {len(hidden)} run(s) where a label is fully covered, so not shown, e.g. "
              + "; ".join(describe(r) for r in hidden[:3]))
    heads, head_notes = aggregate_heads(data)
    for run in heads:
        print(f"  FAIL {describe_head(run)}")
        print(f"       fix: {REMEDY['head']}")
    if data.get("_hidden_heads"):
        print(f"  NOTE a Suit stands wholly behind a cover in shot(s) {', '.join(f'S{x}' for x in data['_hidden_heads'])}: "
              f"not shown at all, which is staging; at a roll call or a count, every member is seen")
    for run in head_notes[:4]:
        why = "marked data-hidden=ok" if run["ok"] else "under 0.5 s"
        print(f"  NOTE {describe_head(run)} ({why})")
    for run in facing:
        print(f"  FAIL {describe_facing(run)}")
        print(f"       fix: {REMEDY['facing']}")
    for run in touch:
        print(f"  FAIL {describe_touch(run)}")
        print(f"       fix: {REMEDY['touch']}")
    square = aggregate_square(data)
    for run in square:
        print(f"  FAIL {describe_square(run)}")
        print(f"       fix: {REMEDY['square']}")
    struck, struck_notes = aggregate_struck(data)
    for run in struck:
        print(f"  FAIL {describe_struck(run)}")
        print(f"       fix: {REMEDY['struck']}")
    for run in struck_notes[:4]:
        why = "marked data-overlap=ok" if run["ok"] else "under 0.5 s"
        print(f"  NOTE {describe_struck(run)} ({why})")
    long_touch = [r for r in touch_notes if r["frames"] >= MIN_FRAMES]
    for run in long_touch[:6]:
        why = "marked data-overlap=ok" if run["ok"] else f"under {TOUCH_FAIL} px, a touch"
        print(f"  NOTE {describe_touch(run)} ({why})")
    if n == 0:
        print("label_footprint_check: measured NOTHING, which is a failure and not a pass")
        return 1, fails, notes
    if facing or fails or touch or heads or struck or square:
        parts = []
        if square:
            parts.append(f"{len(square)} label(s) cut in half by the square crop line")
        if struck:
            parts.append(f"{len(struck)} label(s) crossed by a stroke of their own prop")
        if heads:
            parts.append(f"{len(heads)} Suit head(s) covered by a prop or another figure")
        if facing:
            parts.append(f"{len(facing)} label(s) upside down or mirrored")
        if fails:
            parts.append(f"{len(fails)} label(s) cut or fully covered by art, or cut by the frame edge")
        if touch:
            parts.append(f"{len(touch)} pair(s) of labels whose plates overlap {TOUCH_FAIL} px or more")
        print("\nlabel_footprint_check: " + ", ".join(parts) + ", for 0.5 s or more.")
        return 1, fails + facing + touch + heads + struck + square, notes
    print("label_footprint_check: clean, no label is cut by art, the frame edge or the square crop line, faces "
          "the reader wrong, or has its plate on another label's plate, for 0.5 s or more")
    return 0, fails, notes


def self_test():
    ok = True

    def expect(name, cond):
        nonlocal ok
        print(("  ok   " if cond else "  FAIL ") + name)
        ok = ok and cond

    def lab(i, frac=0.0, cut=False, on=20, text="SIGN"):
        return {"id": i, "text": text, "frac": frac, "cut": cut, "onText": on, "by": "a path", "side": "right",
                "box": [0, 0, 10, 10]}

    def series(frames, fn, shot=1):
        return [{"frame": f, "shot": shot, "labels": fn(f)} for f in frames]

    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, 0.3)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label 30 percent covered for 28 observed frames fails", len(f) == 1 and f[0]["frames"] == 28)
    d = {"samples": series(range(0, 15, 3), lambda f: [lab(1, 0.3)]), "frames": 5, "step": 3}
    f, n, _ = aggregate(d)
    expect("five samples observe 13 frames, a note and not a fail", not f and n and n[0]["frames"] == 13)
    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, 1.0)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label fully covered for 28 observed frames fails as hidden", len(f) == 1 and f[0]["kind"] == "hidden")
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1, 1.0), hiddenOk=True)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a fully covered label marked data-hidden=ok is a note", not f and n[0]["kind"] == "hidden")
    d = {"samples": series(range(0, 12, 3), lambda f: [lab(1, 1.0)]), "frames": 4, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label fully covered for 10 frames is a note", not f and n[0]["kind"] == "hidden")
    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, 0.03)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a speck over 3 percent of a label is not a defect", not f and not n)
    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, cut=True)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label partly off frame for 28 frames fails as cut", len(f) == 1 and f[0]["kind"] == "cut")
    d = {"samples": series(range(0, 12, 3), lambda f: [lab(1, 0.3)], 1) + series(range(12, 30, 3), lambda f: [lab(1, 0.3)], 2),
         "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a run does not carry across a shot boundary", len(f) == 1 and f[0]["shot"] == 2 and f[0]["frames"] == 16)
    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, 0.3)] if f != 12 else []), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label absent from one sample breaks its run", not f)
    d = {"samples": series(range(0, 30, 3), lambda f: [lab(1, 0.5, on=2)]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a label hit on fewer than 3 glyph points is not graded for cover", not f and not n)
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1, 0.3), box=[100, 800, 400, 840],
                                                            byBox=[80, 780, 600, 900])]), "frames": 10, "step": 3}
    f, n, _ = aggregate(d)
    expect("a clipped fail prints the label's and the cover's screen y",
           len(f) == 1 and "label x 100-400 y 800-840" in describe(f[0]) and "cover x 80-600 y 780-900" in describe(f[0]))

    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1), turn=180)]), "frames": 10, "step": 3}
    expect("a label turned 180 degrees for 28 frames fails as turned", [r["kind"] for r in aggregate_facing(d)] == ["turned"])
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1), turn=-90)]), "frames": 10, "step": 3}
    expect("a quarter-turn label reads and passes", not aggregate_facing(d))
    d = {"samples": series(range(0, 12, 3), lambda f: [dict(lab(1), turn=170)]), "frames": 4, "step": 3}
    expect("a label passing upside down for 10 frames in a flip is not a fail", not aggregate_facing(d))
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1, text="0"), turn=180)]), "frames": 10, "step": 3}
    expect("a turned lone 0 reads the same and passes", not aggregate_facing(d))
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1, text="60"), mirror=True, turn=0)]), "frames": 10, "step": 3}
    expect("a mirrored label fails as mirrored", [r["kind"] for r in aggregate_facing(d)] == ["mirrored"])

    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1, text="(NOT BORING) CAMERA"),
                                                            box=[230, 381 + f // 2, 760, 434 + f // 2])]),
         "frames": 10, "step": 3}
    sq = aggregate_square(d)
    expect("Ep1224 S5's page title across y 420 for 28 frames fails as square",
           len(sq) == 1 and sq[0]["line"] == 420 and "top edge" in describe_square(sq[0]))
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1), box=[100, 380, 400, 424])]), "frames": 10, "step": 3}
    expect("a box grazing the line by 4 px passes", not aggregate_square(d))
    d = {"samples": series(range(0, 30, 3), lambda f: [dict(lab(1), box=[100, 1480, 400, 1530])]), "frames": 10, "step": 3}
    expect("a label across y 1500 fails on the bottom edge", [r["line"] for r in aggregate_square(d)] == [1500])
    d = {"samples": series(range(0, 12, 3), lambda f: [dict(lab(1), box=[100, 400, 400, 450])]), "frames": 4, "step": 3}
    expect("a label crossing for 10 frames during a move passes", not aggregate_square(d))

    pa = {"id": 1, "group": 1, "text": "A", "plate": [0, 100, 200, 150]}
    expect("two plates 12 px deep on both axes touch", plate_touch(pa, {"id": 2, "group": 2, "text": "B",
           "plate": [100, 138, 400, 200]}) == (100, 12))
    expect("a plate held inside another is a sign, not a touch", plate_touch(pa, {"id": 2, "group": 2, "text": "B",
           "plate": [20, 110, 120, 140]}) is None)
    expect("two labels in one group never touch", plate_touch(pa, {"id": 2, "group": 1, "text": "B",
           "plate": [100, 138, 400, 200]}) is None)
    run = lambda d: {"samples": series(range(0, 30, 3), lambda f: [pa, {"id": 2, "group": 2, "text": "B",
                     "plate": [100, 150 - d, 400, 200]}]), "frames": 10, "step": 3}
    f, n = aggregate_touch(run(12))
    expect("a 12 px plate overlap held 28 frames fails", len(f) == 1 and f[0]["frames"] == 28)
    f, n = aggregate_touch(run(3))
    expect("a 3 px touch held 28 frames is a note", not f and len(n) == 1)

    hd = lambda frac, **k: dict({"id": 7, "frac": frac, "on": 12, "box": [700, 800, 760, 870], "by": "a rect", "whole": False,
                                 "ok": False}, **k)
    hser = lambda fn: {"samples": [{"frame": f, "shot": 13, "labels": [], "heads": [fn(f)]} for f in range(0, 30, 3)],
                       "frames": 10, "step": 3}
    f, n = aggregate_heads(hser(lambda f: hd(1.0)))
    expect("a toggle rail across a Suit's face for 28 frames fails (Ep1202 round 2)",
           len(f) == 1 and "head at x 700-760" in describe_head(f[0]))
    f, n = aggregate_heads(hser(lambda f: hd(1.0, whole=True)))
    expect("a Suit wholly behind its cover is staging, not a fail", not f and not n)
    f, n = aggregate_heads(hser(lambda f: hd(1.0, ok=True)))
    expect("a head marked data-hidden=ok is a note", not f and len(n) == 1)
    f, n = aggregate_heads(hser(lambda f: hd(0.2)))
    expect("a prop over a fifth of a face is not a fail", not f and not n)

    sl = lambda v, **k: dict(lab(9, text="JUNEAU"), struck=v, struckBy="a rect", **k)
    sser = lambda fn, n=10: {"samples": series(range(0, 3 * n, 3), lambda f: [fn(f)]), "frames": n, "step": 3}
    f, n = aggregate_struck(sser(lambda f: sl(0.3)))
    expect("a label whose own eye box stroke crosses 30 percent of its glyphs for 28 frames fails (Ep1212 TimeCard)",
           len(f) == 1 and f[0]["frames"] == 28 and "own prop" in describe_struck(f[0]))
    f, n = aggregate_struck(sser(lambda f: sl(0.05)))
    expect("a stroke under 12 percent of the glyph points is not graded", not f and not n)
    f, n = aggregate_struck(sser(lambda f: sl(0.3), n=4))
    expect("a stroke passing a label for 10 frames is a note", not f and len(n) == 1)
    f, n = aggregate_struck(sser(lambda f: sl(0.3, overlapOk=True)))
    expect("a strike-through marked data-overlap=ok is a note", not f and len(n) == 1)

    # The browser half: a fixture episode with one defect of each kind and two controls.
    if not os.path.exists(FIXTURE):
        expect("fixture episode exists", False)
        return 1
    with tempfile.TemporaryDirectory(prefix="label-footprint-fixture-") as tmp:
        props = os.path.join(tmp, "props.json")
        with open(props, "w") as fh:
            json.dump({"scenes": [{"from": 0, "dur": 45}, {"from": 45, "dur": 45}]}, fh)
        data = probe(FIXTURE, props, 3, None)
    f, n, count = aggregate(data)
    texts = {(r["text"], r["kind"]) for r in f}
    expect("fixture: the sign behind the character fails as clipped", ("BOROUGH LAND", "clipped") in texts)
    expect("fixture: the card past the frame after the push-in fails as cut", ("CARD PAST THE EDGE", "cut") in texts)
    expect("fixture: the clean label is not flagged", not any(r["text"] == "CLEAR LABEL" for r in f + n))
    expect("fixture: the label a ball crosses for 9 frames is a note, not a fail",
           not any(r["text"] == "BRIEF PASS" for r in f) and any(r["text"] == "BRIEF PASS" for r in n))
    expect("fixture: the label fully covered all shot fails as hidden",
           any(r["text"] == "UNDER THE CARD" and r["kind"] == "hidden" for r in f))
    expect("fixture: the covered label marked data-hidden=ok is a hidden note",
           any(r["text"] == "STACKED ON PURPOSE" and r["kind"] == "hidden" for r in n)
           and not any(r["text"] == "STACKED ON PURPOSE" for r in f))
    expect("fixture: the plate's own rect never counts against its text", not any(r["text"] == "ON ITS PLATE" for r in f + n))
    expect("fixture: the tag under the lib caption card fails (Ep1229 r2 S7 GOAL tag, caption-card-not-a-cover)",
           any(r["text"] == "GOAL TAG" for r in f))
    expect("fixture: a tag under a data-band=ok rect that is not the card stays caption_band_check's",
           not any(r["text"] == "BAND DECOR" for r in f + n))
    expect("fixture: the caption's own text is never a label", not any(r["text"] == "THE CAPTION" for r in f + n))
    expect("fixture: exactly four fails", len(f) == 4)
    turned = aggregate_facing(data)
    expect("fixture: the turned-over timer label fails as turned",
           [(r["text"], r["kind"]) for r in turned] == [("60 MIN", "turned")])
    expect("fixture: the clipped sign names where its cover sits on screen",
           any(r["text"] == "BOROUGH LAND" and "cover x" in describe(r) for r in f))
    touch, touch_notes = aggregate_touch(data)
    pairs = [set(r["texts"]) for r in touch]
    expect("fixture: the plate parked on the ATPCO label's backing fails as a touch",
           {"ATPCO", "DAILY REPORTS"} in pairs)
    expect("fixture: the card parked on a tab that remounts every frame fails as a touch (Ep1231 S6 DIGITIZATION)",
           {"REMOUNT TAB", "CARD ON THE TAB"} in pairs and len(pairs) == 2)
    expect("fixture: a tag printed on its own sign's plate is not a touch",
           not any("TAG" in set(r["texts"]) for r in touch + touch_notes))
    expect("fixture: the stack marked data-overlap=ok is a note, not a fail",
           any(set(r["texts"]) == {"STACK", "ON PURPOSE"} and r["ok"] for r in touch_notes))
    expect("fixture: the touch names both plates on screen", bool(touch) and "on screen x" in describe_touch(touch[0]))
    struck, struck_notes = aggregate_struck(data)
    expect("fixture: the faced card's NAME line through its own eye box strokes fails as struck, and only it",
           [r["text"] for r in struck] == ["JUNEAU 17,800"])
    expect("fixture: the same card with the line clear of the boxes is not struck",
           not any(r["text"] == "CLEAR NAME" for r in struck + struck_notes))
    heads, head_notes = aggregate_heads(data)
    expect("fixture: the Suit with a rail across its face fails as a covered head, and only it",
           len(heads) == 1 and heads[0]["box"][0] < 300)
    expect("fixture: the Suit wholly behind the board is staging, noted by shot", data.get("_hidden_heads") == [1])
    print("label_footprint_check self-test: " + ("PASS" if ok else "FAIL"))
    return 0 if ok else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("targets", nargs="*")
    ap.add_argument("--props", default=os.path.join(REPO, "out", "dispatch", "episode_props.json"))
    ap.add_argument("--step", type=int, default=3)
    ap.add_argument("--shots", help="comma separated shot numbers, for a fast re-check")
    ap.add_argument("--json", help="write the runs here")
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    targets = a.targets
    if not targets:
        from caption_band_check import default_targets
        targets = default_targets()
    if not targets:
        print("label_footprint_check: no episode file found, which is itself wrong")
        return 1
    if not os.path.exists(a.props):
        print(f"label_footprint_check: FAIL no props at {a.props}; run build_scenes first")
        return 1
    shots = [int(x) for x in a.shots.split(",")] if a.shots else None
    worst, dump = 0, []
    for t in targets:
        try:
            data = probe(t, a.props, a.step, shots)
        except (RuntimeError, subprocess.TimeoutExpired, OSError, ValueError) as exc:
            print(f"label_footprint_check: FAIL {t}: {exc}")
            return 1
        code, fails, notes = report(data, os.path.relpath(t, REPO))
        worst = max(worst, code)
        dump.append({"source": os.path.relpath(t, REPO), "fails": fails, "notes": notes})
    if a.json:
        with open(a.json, "w") as fh:
            json.dump(dump, fh, indent=1)
    return worst


if __name__ == "__main__":
    sys.exit(main())
