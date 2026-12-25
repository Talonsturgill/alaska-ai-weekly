#!/usr/bin/env python3
"""A caption cue that comes up a few frames before its shot's cut. SOURCE GATE.

WHY THIS EXISTS (machine pass 2026-12-24, queue cue-before-cut). Ep1224's "At two x or eight x" cue
started at 30.24 s and the S6 to S7 cut landed at frame 914 (30.47 s), so for 7 frames the line about
the studio zoom sat over the S6 riverbank; j1 named it ("appears over the riverbank a few frames before
the cut to the studio zoom"). The cue and the cut come from two different files (captions.json from the
VO alignment, shots.json from the board's scene bounds), so no gate compared them, and a cue that leads
its cut by a fraction of a second reads as the edit being late, not as a deliberate overlap.

So this reads out/dispatch/captions.json and out/dispatch/shots.json and FAILS any cue that starts more
than ON_CUT frames and at most LEAD_MAX frames before a cut it runs across. A cue starting on the cut
(within ON_CUT, alignment rounding) is fine, and so is one that starts well before (over LEAD_MAX): that
line belongs to the outgoing shot and carries across the cut, which reads as continuity. The 12-24
numbers: two cues 0.2 frames ahead of their cuts (on the cut), "It doesn't ban AI." 14.6 frames ahead
(carried), and "At two x or eight x" 6.8 frames ahead, the one the judge saw.

Remedy: move the cut onto the cue start (the board's scene bound for that beat), or start the cue on
the cut.

    python3 scripts/cue_cut_check.py [--captions out/dispatch/captions.json] [--shots out/dispatch/shots.json]
    python3 scripts/cue_cut_check.py --self-test
Exit 0 clean, 1 a cue leads its cut, 2 nothing to read.
"""
import argparse
import json
import os
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ON_CUT = 1.0     # frames: a cue this close to the cut is on it
LEAD_MAX = 10.0  # frames: a cue leading by more than this carries across the cut as the outgoing shot's line


def find(captions, shots):
    fps = float(shots.get("fps") or 30)
    cuts = [int(s["start"]) for s in shots.get("shots", [])[1:]]
    out = []
    for c in captions:
        a, b = float(c["start"]) * fps, float(c["end"]) * fps
        for k in cuts:
            lead = k - a
            if a < k < b and ON_CUT < lead <= LEAD_MAX:
                out.append({"text": c["text"], "start": c["start"], "cut": k, "cut_s": round(k / fps, 3),
                            "lead": round(lead, 1)})
    return out


def _self_test():
    shots = {"fps": 30, "shots": [{"start": 0}, {"start": 158}, {"start": 407}, {"start": 914}, {"start": 1106}]}
    caps = [{"text": "Its co-founder Andy Allen grew", "start": 5.26, "end": 6.91},
            {"text": "Switch to manual and the dials", "start": 13.56, "end": 15.33},
            {"text": "At two x or eight x", "start": 30.24, "end": 31.47},
            {"text": "It doesn't ban AI.", "start": 36.38, "end": 37.46}]
    got = find(caps, shots)
    bad = []
    if [g["text"] for g in got] != ["At two x or eight x"]:
        bad.append(f"12-24: only the zoom cue should lead its cut, got {got}")
    fixed = [dict(c, start=914 / 30) if c["text"].startswith("At two") else c for c in caps]
    if find(fixed, shots):
        bad.append("the zoom cue started on the cut still fails")
    print("cue_cut_check self-test:", "FAIL " + "; ".join(bad) if bad else
          "PASS (12-24 'At two x or eight x' 6.8 frames before the S7 cut fails; cues on the cut and one "
          "14.6 frames ahead pass; the same cue on the cut passes)")
    return 1 if bad else 0


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--captions", default=os.path.join(REPO, "out", "dispatch", "captions.json"))
    ap.add_argument("--shots", default=os.path.join(REPO, "out", "dispatch", "shots.json"))
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args(argv)
    if a.self_test:
        return _self_test()
    try:
        captions = json.load(open(a.captions))
        shots = json.load(open(a.shots))
    except (OSError, ValueError) as exc:
        print(f"cue_cut_check: nothing to read ({exc})")
        return 2
    found = find(captions, shots)
    for g in found:
        print(f"  FAIL cue {g['text']!r} starts at {g['start']:.2f} s, {g['lead']} frames before the cut at frame "
              f"{g['cut']} ({g['cut_s']:.2f} s): it shows over the outgoing shot. Move the cut onto the cue start, "
              f"or start the cue on the cut")
    if found:
        print(f"cue_cut_check: FAIL, {len(found)} caption cue(s) lead their shot's cut by {ON_CUT:g} to {LEAD_MAX:g} frames")
        return 1
    print(f"cue_cut_check: clean, {len(captions)} cue(s), no cue comes up {ON_CUT:g} to {LEAD_MAX:g} frames before a cut")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
