#!/usr/bin/env python3
"""Name the beats whose evidence strip barely moves, before a judge does. ADVISORY.

WHY THIS EXISTS (machine pass 2026-10-09; queue: ship-hold-under-2pct 10-08,
held-beats-under-2pct 10-09, repeat 1). On 10-08 all three judges listed the same boats,
chair, phone, pencil and closing lens at 1.3 to 2 percent change; on 10-09 the pen, barge,
news card and bench at 0.6 to 1.3 percent, again from all three. build_evidence.py had
already measured every one of them into out/evidence/motion.json, and nothing read it until
the panel did. A held beat under 2 percent reads as a still with a caption
(DISPATCH_STANDARD section 11), and the fix is one continuous idle cycle on that beat.

This prints those beats, by strip name and board beat, so make_cut's summary carries them as a
NOTE line before a panel is spent. It never fails a cut: exit 0 when every strip is at or
above the floor, exit 2 (preflight NOTE) when some are under it or the data is missing.
It changes no threshold of any other gate.

CAMERA SOLVED OUT (machine pass 2026-10-25; queue: held-beats-under-six-percent, repeat 2). The
10-24 and 10-25 panels capped Motion at 6.5 to 7.2 on both films for held beats (island, cord,
intakes, podium, testimony sheet) at 2.0 to 5.9 percent, and wrote that the camera push and the
rain do not count. motion.json's changed_pct is frame 1 against frame 8 of the strip with the
camera IN it, so a push repaints the frame and a beat whose objects are statues still reads 5 or 7
percent. So every strip is now measured a second time on the delivered master: the engine's own
camera (uniform scale about the centre plus translation) is solved with motion_check.register and
warped out, a 3x3 median removes thin rain streaks and grain, the caption band counts as still, and
what is left is the share of the frame that moved more than 12/255. A strip under --held-floor
(6 percent, the panel's own line) is printed as HELD with both numbers side by side. ADVISORY in
preflight like the 2 percent floor above, until a shipped film clears it; `--strict` exits 1, and
the named beats are the work order: an object-level secondary motion on the held thing (HeldProp
from lib/heldidle.tsx, a drip, a sway, a flutter), never a bigger camera move.

BEFORE THE RENDER (machine pass 2026-10-26; queue: held beats under 6 percent, repeat 3: the
judges named the class on 10-22, 10-24, 10-25 and 10-26, twelve strips on 10-26: map, alert lamp,
chamber doors, LATER tab, sponsor tag). The measure above runs on the delivered master, so the work
order arrived after a 20 minute render and the run shipped it rather than spend another. Every input
except the pixels is known before the render: `--source` plans the same strip windows build_evidence
will cut (conformed_moves on the board and the VO clock, slid off shot boundaries the same way),
renders only frame 1 and frame 8 of each window in Remotion's Chrome (scripts/held_beat_probe.cjs,
the label_footprint bundle path, about two frames a second), and applies the same camera solve.
make_cut runs it as an advisory source step, so the summary names each HELD beat, its shot and what
the board says it shows before a frame of the full render is spent. The remedy it prints is a
TRAVELLING element on the held thing (HeldTravel in lib/heldidle.tsx: a light sweep, a runner along
a cord or rail, a drifting shadow), because a HeldProp rock alone moves edges, not area.

Usage: python3 scripts/held_beat_check.py [--motion out/evidence/motion.json] [--floor 2.0]
                                          [--held-floor 6.0] [--no-solve] [--strict]
       python3 scripts/held_beat_check.py --source [EPISODE.tsx] [--props ...] [--strict]
"""
import argparse
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MOTION = os.path.join(REPO, "out", "evidence", "motion.json")
BOARD = os.path.join(REPO, "out", "dispatch", "storyboard.json")
VIDEO = os.path.join(REPO, "out", "dispatch", "dispatch_master.mp4")
FLOOR = 2.0
HELD_FLOOR = 6.0        # the panel's line, 10-24 and 10-25: under 6 percent reads as held
CAPTION_TOP = 1310      # the most conservative caption top in the gates (plate_overlap_check)
MID_W, MID_H = 270, 480 # quarter resolution: a prop's drift survives, a 1 px rain streak does not


def solved_change(a_rgb, b_rgb):
    """Percent of the frame changing by more than 12/255 after the engine's camera is solved and
    warped out. The caption band counts as unchanged (burned words are not the beat) but stays in
    the denominator, so the figure is on the same whole-frame scale as motion.json's changed_pct."""
    import numpy as np
    from PIL import ImageFilter
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import motion_check as mc
    w_full, h_full = a_rgb.size
    small = [np.asarray(im.convert("L").resize((mc.RW, mc.RH)), dtype=np.float32) / 255.0
             for im in (a_rgb, b_rgb)]
    # Register on the picture above the captions only, so changing words cannot pull the solve.
    rcap = int(mc.RH * CAPTION_TOP / 1920.0)
    k, dx, dy, _ = mc.register(small[0][:rcap], small[1][:rcap])
    # register() scales about the centre of the array it was given; rebase dy to the full frame.
    dy_full = dy + (rcap - mc.RH) / 2.0 * (1 - k)
    mid = [np.asarray(im.convert("L").resize((MID_W, MID_H)).filter(ImageFilter.MedianFilter(3)),
                      dtype=np.float32) / 255.0 for im in (a_rgb, b_rgb)]
    warped = mc.warp(mid[1], k, dx * MID_W / mc.RW, dy_full * MID_H / mc.RH)
    moved = np.abs(mid[0] - warped) > 12 / 255.0
    moved[int(MID_H * CAPTION_TOP / 1920.0):, :] = False       # captions are not the beat
    bx, by = int(MID_W * 0.04), int(MID_H * 0.04)               # the warp clamps at the border
    moved[:by, :] = moved[MID_H - by:, :] = False
    moved[:, :bx] = moved[:, MID_W - bx:] = False
    return float(moved.mean() * 100.0), float(k)


def _grab(video, t):
    import subprocess
    import tempfile
    from PIL import Image
    fd, path = tempfile.mkstemp(suffix=".png")
    os.close(fd)
    try:
        r = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{t:.3f}", "-i",
                            video, "-frames:v", "1", "-y", path], capture_output=True)
        if r.returncode != 0 or not os.path.getsize(path):
            return None
        return Image.open(path).convert("RGB")
    finally:
        try:
            os.remove(path)
        except OSError:
            pass


def held_solved(strips, video, floor=HELD_FLOOR):
    """[(name, solved_pct, gross_pct)] for within-shot strips under `floor` once the camera is
    solved out, measured frame 1 against frame 8 of the same window build_evidence used."""
    out, measured = [], 0
    for name, s in strips.items():
        if s.get("within_shot") is False or not isinstance(s.get("window_start_s"), (int, float)):
            continue
        t0 = float(s["window_start_s"])
        a, b = _grab(video, t0), _grab(video, t0 + 7 / 30.0)
        if a is None or b is None:
            continue
        pct, _k = solved_change(a, b)
        pct = round(pct, 1)
        s["solved_pct"] = pct
        measured += 1
        if pct < floor:
            out.append((name, pct, s.get("changed_pct")))
    return sorted(out, key=lambda x: (x[1], x[0])), measured


REMEDY = ("give each held thing a TRAVELLING element, <HeldTravel> from lib/heldidle.tsx (a sweep "
          "across it, a runner along its cord or rail, a shadow drifting over it), at the lib's default "
          "strength and mode=\"shadow\" on snow or a white wall, where a light sweep moves nothing, "
          "with the prop as its children so the travel is masked to the prop; a card, page or chart on "
          "pale paper takes <HeldProp kind=\"rest\" sheen={0}> instead (a cast or shadow there reads as a "
          "grey smudge, 12-02 and 12-04); not a camera move, and not a scale or slide of the largest "
          "object, which the solve removes as camera (12-07); a draw-on or a second object travelling")


def plan_windows(out_dir=os.path.join(REPO, "out", "dispatch")):
    """[(name, beat_id, t0_s)] for every strip build_evidence will cut, from the board, the VO clock
    and the props alone, slid off shot boundaries exactly as build_evidence slides them. Beat-internal
    cuts (which build_evidence finds in the pixels) are caught later by the wholesale-change guard."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import build_evidence as be
    lines = json.load(open(os.path.join(out_dir, "vo_lines.json")))["lines"]
    start = {L["idx"]: L["start"] for L in lines}
    board = json.load(open(os.path.join(out_dir, "storyboard.json")))
    props = json.load(open(os.path.join(out_dir, "episode_props.json")))
    film_end = max(max(L["end"] for L in lines), props["total"] / 30.0)
    moves = be.conformed_moves(board, start, film_end)
    beat_of_name = {name: beat for name, beat, _ in be.MOVES}
    bounds = sorted({round(sc["from"] / 30.0, 3) for sc in props.get("scenes") or [] if sc.get("from")})
    win = 8 / 30.0
    out = []
    for name, line, off in moves:
        if line not in start:
            continue
        centre = start[line] + off
        t0 = max(0.0, centre - 0.13)
        cut = next((b for b in bounds if t0 < b < t0 + win), None)
        if cut is not None:
            t0 = cut + 1 / 30.0 if centre >= cut - 1e-6 else max(0.0, cut - win - 1 / 30.0)
        out.append((name, beat_of_name.get(name), t0))
    return out, props


# THE HOLD BETWEEN TWO BEATS (weekly pass 2026-12-28; queue held-figure-motion repeat 12 and
# static-credits-dead-tail repeat 5). plan_windows measures 8 frames at each board beat and nothing between,
# so the long hold after a beat's action is never measured before the panel. On Ep1227 all three seats and
# the flow critic named the S5 coast chart near still at 32.0 to 33.6 s (0.9 percent on the master at 32.60
# and 33.30 s), and j1 the 2.2 s idle picture after the last word (44.2 to 46.4 s, 0.6 percent); the source
# plan's nearest windows were 31.26 (a camera move) and 33.71, and 43.26, so neither hold had a strip.
# Every gap of HOLD_GAP seconds or more between planned windows, up to the end of the last shot (the
# credits are not a shot and stay out of scope), now carries a window every HOLD_STEP seconds, slid off
# shot boundaries, named hold_<t>s and attributed to the beat before it.
HOLD_GAP = 1.5
HOLD_STEP = 1.0
# THE STILL LINE, SET FROM THE PANEL (weekly pass 2026-12-29; queue held-figure-motion repeat 13). The 2 percent
# line above passed every strip the 12-28 panel called held: all three seats and the flow critic named
# a_hairline_pill_shaped_model_chip_4 (3.8 solved in this plan, 3.9 on the master), the_camera_3 (4.0 on the
# master) and tote_12 (4.1, 4.7 in the evidence) a frozen plate, while the beat strips no seat named held
# measured 4.6 (a_cream_plate_10), 4.8 (the_screen_5, a_plain_fingertip_8), 5.1, 5.2 and 5.3. The source plan
# and the master agreed within 0.3 on 35 of 44 strips and within 0.8 on 41 (re-measured off dispatch_master.mp4
# with this solve); the_camera_3, a camera landing, read 6.4 here against 4.0 on the master, so it is missed. 4.5 takes the named three and none of the unnamed beat strips; the one strip it takes that the flow
# critic cleared, the S5 kraft tag at 3.3, is the plan's worst. A whole-frame floor can't see a single-idea
# hold above it (the S6 hand at 7 to 8 percent, a duration call), so that stays with Gate 0B.
STILL_FLOOR = 4.5


def hold_windows(windows, props, gap=HOLD_GAP, step=HOLD_STEP):
    """[(name, beat, t0)] for windows inside every hold of `gap` s or more between the planned windows
    [(name, beat, t0)], up to the last shot's end. A window that would straddle a cut is dropped."""
    scenes = props.get("scenes") or []
    if not scenes or not windows:
        return []
    win = 8 / 30.0
    picture_end = max(sc["from"] + sc["dur"] for sc in scenes) / 30.0
    bounds = sorted({sc["from"] / 30.0 for sc in scenes if sc.get("from")})
    planned = sorted(windows, key=lambda w: w[2])
    out = []
    for i, (_n, beat, t0) in enumerate(planned):
        nxt = planned[i + 1][2] if i + 1 < len(planned) else picture_end
        t = t0 + win + step
        while t + win <= nxt - 2 / 30.0 and t + win <= picture_end:
            if not any(t - 1 / 30.0 < b < t + win + 1 / 30.0 for b in bounds):
                out.append((f"hold_{t:.2f}s", beat, round(t, 3)))
            t += step
        if nxt - (t0 + win) < gap:
            out = [w for w in out if not (t0 < w[2] < nxt)]
    return out


def still_strips(low, gain0_shots=(), floor=STILL_FLOOR):
    """The HELD strips [(name, beat, shot, t0, pct)] under `floor`, rig or no rig, except a shot whose rig
    says gain={0} (the stillness is the point)."""
    return [x for x in low if x[4] < floor and x[2] not in set(gain0_shots)]


# THE PICTURE AFTER THE LAST WORD (weekly pass 2026-12-29; queue static-credits-dead-tail repeat 5, the step
# its 12-28 escalation named). j1 called 44.2 to 46.4 s on Ep1227 idle picture before the credits; the hold
# windows read it 6.8 and 7.8 percent as drawn, so neither STILL nor BOOKEND HELD saw it, but 2.5 and 2.6 with
# type and plates hidden: the caption and a plate carried the change and the art was near still. After the last
# word no caption is being read, so a strip there is judged on the art alone, at the STILL line. On Ep1228 the
# two strips past the last word (44.24 s) read 10.1 and 8.2 masked and pass.
def tail_still(masked, vo_end, gain0=(), floor=None):
    """The masked rows [(name, beat, shot, t0, pct, masked_pct)] whose window reaches past the last spoken
    word and whose change with type and plates hidden is under `floor` (STILL_FLOOR), except gain={0} shots."""
    floor = STILL_FLOOR if floor is None else floor
    if vo_end is None:
        return []
    return [x for x in masked if x[3] + 8 / 30.0 > vo_end and x[5] < floor and x[2] not in set(gain0)]


def gain0_shots(source):
    """{shot} for each S<n> whose body draws a rig with gain={0}."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from shot_map import scene_bodies
    return {int(n[1:]) for n, body in scene_bodies(source).items()
            if any(_num(a, "gain") == 0 for _t, a in _rig_tags(body))}


def shot_at(props, t):
    f = t * 30.0
    for i, sc in enumerate(props.get("scenes") or []):
        if sc["from"] <= f < sc["from"] + sc["dur"]:
            return i + 1
    return None


# THE STRIP ON A CUT (machine pass 2026-12-17; queue held-plan-cut-window). plan_windows slides a
# window that would straddle a shot boundary to start one frame after the cut, so a beat that opens a
# shot is measured on frames 1 to 8 of that shot, never before it. On 12-17 five shot-opening beats
# stayed HELD through three source runs because their actions began at the beat minus 4 frames, before
# the shot existed, and finished before the window closed. The HELD line now names the exact frames.
def cut_window(props, t0, near=2):
    """(shot, local_f0, local_f1, film_f0, film_f1) when the strip starting at t0 opens its shot
    (within `near` frames of the cut), else None. Local frames are the shot Sequence's own clock."""
    f0 = int(round(t0 * 30))
    for i, sc in enumerate(props.get("scenes") or []):
        if sc["from"] <= f0 < sc["from"] + sc["dur"]:
            lo = f0 - sc["from"]
            return (i + 1, lo, lo + 7, f0, f0 + 7) if sc["from"] and lo <= near else None
    return None


def cut_window_note(props, t0):
    w = cut_window(props, t0)
    if not w:
        return ""
    shot, l0, l1, g0, g1 = w
    return (f"\n      ON THE CUT: this strip is S{shot}'s own frames {l0} to {l1} (film {g0} to {g1}); "
            f"the action must START at or after shot frame {l0} and still be moving at {l1}, "
            f"so an action keyed to the beat minus a lead is already over or not yet begun")


def hero_travel(fig0, figs1):
    """Screen px the figure's head travels from frame 1 to frame 8 of a strip, camera out: the change in the
    probe's posed-minus-rest head offset (lib IdleFigure data-pose). None when either frame lacks the pose."""
    p0 = fig0.get("pose")
    p1 = next((g.get("pose") for g in figs1 if g.get("id") == fig0.get("id") and g.get("pose")), None)
    if not p0 or not p1:
        return None
    return round(((p1["ox"] - p0["ox"]) ** 2 + (p1["oy"] - p0["oy"]) ** 2) ** 0.5, 1)


def source_held(source, props_path, floor=HELD_FLOOR, out_dir=os.path.join(REPO, "out", "dispatch")):
    """Render frame 1 and frame 8 of every planned strip in Chrome and solve the camera out.
    Returns ([(name, beat_id, shot, t0, pct)] under floor, measured count, cut-straddling names)."""
    import subprocess
    import tempfile
    from PIL import Image
    windows, props = plan_windows(out_dir)
    windows = windows + hold_windows(windows, props)
    try:
        os.remove(os.path.join(out_dir, "figure_plan.json"))   # never report a previous source's figures
    except OSError:
        pass
    pairs = [(name, beat, t0, int(round(t0 * 30)), int(round(t0 * 30)) + 7) for name, beat, t0 in windows]
    with tempfile.TemporaryDirectory(prefix="held-beat-") as tmp:
        opts = os.path.join(tmp, "o.json")
        with open(opts, "w") as fh:
            json.dump({"source": os.path.abspath(source), "props": os.path.abspath(props_path),
                       "frames": sorted({f for p in pairs for f in p[3:]}), "maskType": True}, fh)
        frames_dir = os.path.join(tmp, "frames")
        r = subprocess.run(["node", os.path.join(REPO, "scripts", "held_beat_probe.cjs"), opts, frames_dir],
                           cwd=REPO, capture_output=True, text=True, timeout=1800)
        if r.returncode:
            raise RuntimeError("held_beat_probe failed:\n" + (r.stderr or r.stdout)[-3000:])
        low, measured, straddled = [], 0, []
        masked = []
        # The same Chrome frames also measure the TOP OF THE SQUARE (machine pass 2026-11-06), so
        # dead_space_check --plan can fail an empty top band before the full render is spent.
        import dead_space_check as dsc
        tops = []
        for name, beat, t0, f0, f1 in pairs:
            pa, pb = (os.path.join(frames_dir, f"f{f:05d}.png") for f in (f0, f1))
            if not (os.path.exists(pa) and os.path.exists(pb)):
                continue
            a, b = Image.open(pa).convert("RGB"), Image.open(pb).convert("RGB")
            bottom = dsc.bottom_band_fraction(a)
            tops.append({"frame": f0, "top": round(dsc.top_band_fraction(a), 4),
                         **({"bottom": round(bottom, 4)} if bottom is not None else {})})
            if _wholesale(a, b):
                straddled.append(name)      # a beat-internal cut: build_evidence slides off it
                continue
            pct, _k = solved_change(a, b)
            measured += 1
            if pct < floor:
                low.append((name, beat, shot_at(props, t0), t0, round(pct, 1)))
            ma, mb = (os.path.join(frames_dir, f"m{f:05d}.png") for f in (f0, f1))
            if os.path.exists(ma) and os.path.exists(mb):
                mpct, _k = solved_change(Image.open(ma).convert("RGB"), Image.open(mb).convert("RGB"))
                masked.append((name, beat, shot_at(props, t0), t0, round(pct, 1), round(mpct, 1)))
        # HERO SCALE (machine pass 2026-11-19; queue: composition, small heroes, repeat 3). The probe
        # records every <IdleFigure>'s projected box; keep the tallest visible figure on each strip.
        # HERO TRAVEL (machine pass 2026-12-18; queue held-figure-motion, repeat 6). Each row also keeps the
        # figure's box and head_travel_px, the head's own screen travel from frame 1 to frame 8 with the camera
        # cancelled (IdleFigure data-pose). DIAGNOSTIC ONLY: on Ep1218 the three strips every seat called held
        # (0.07 s, 36.9 s, 38.97 s) travelled 6.1, 19.5 and 12.2 px, against 14.9 and 13.7 on Dotty strips no
        # seat named, and a box-cropped pixel measure with flicker and the rigid move solved out read 15.7, 33.1
        # and 18.0 percent against 34.1 and 31.5. Neither separates the judges' call, so neither is a floor yet:
        # what the seats call held is a figure that leans as one rigid sprite with no arm, face or blink acting.
        try:
            with open(os.path.join(frames_dir, "figures.json")) as fh:
                boxes = json.load(fh)
        except (OSError, ValueError):
            boxes = None
        if boxes is not None:
            rows = []
            for name, beat, t0, f0, f1 in pairs:
                figs = boxes.get(str(f0)) or []
                if figs:
                    top = max(figs, key=lambda b: b["h"])
                    row = {"strip": name, "beat": beat, "shot": shot_at(props, t0), "t0": t0,
                           "figures": len(figs), "tallest_px": top["h"], "tallest_id": top["id"],
                           "foot_y": top["y"] + top["h"], "box": [top["x"], top["y"], top["w"], top["h"]]}
                    travel = hero_travel(top, boxes.get(str(f1)) or [])
                    if travel is not None:
                        row["head_travel_px"] = travel
                    rows.append(row)
            with open(os.path.join(out_dir, "figure_plan.json"), "w") as fh:
                json.dump({"source": os.path.relpath(os.path.abspath(source), REPO),
                           "measure": "getBoundingClientRect of each visible [data-figure] (lib IdleFigure) on Chrome "
                                      "frame 1 of each strip, frame pixels of 1920, camera included",
                           "strips": rows}, fh, indent=1)
    with open(os.path.join(out_dir, "top_band_plan.json"), "w") as fh:
        json.dump({"source": os.path.relpath(os.path.abspath(source), REPO),
                   "measure": "dead_space_check.top_band_fraction and bottom_band_fraction on Chrome frame 1 of each strip",
                   "samples": tops}, fh, indent=1)
    with open(os.path.join(out_dir, "type_masked_plan.json"), "w") as fh:
        json.dump({"source": os.path.relpath(os.path.abspath(source), REPO),
                   "measure": "held_beat_check.solved_change on Chrome frames 1 and 8 of each strip, as drawn and "
                              "with every <text> and its plate hidden (held_beat_probe maskType)",
                   "strips": [{"strip": n, "beat": bt, "shot": sh, "t0": t, "pct": p, "masked_pct": mp}
                              for n, bt, sh, t, p, mp in masked]}, fh, indent=1)
    source_held.masked = masked
    source_held.props = props
    return sorted(low, key=lambda x: (x[4], x[0])), measured, straddled


# ACTION-NOT-DRAWN (machine pass 2026-11-26; queue held-action-beat-excused-by-rig 11-25 and
# board-action-carried-by-plate 11-26, repeat 1). On 11-25 the freight-scale needle that "swings hard"
# read 4.3 percent and shipped because its shot carried a HeldTravel; on 11-26 the S7 doors "never swing"
# (seat 3) while the strip read 30.5 percent, all of it the MID-60s plate arriving. A rig moves light over a
# prop and a plate fade repaints the frame; neither draws the action. So every strip is measured a second
# time with type and plates hidden, and a strip whose board draw.action names a TRAVEL verb but whose
# masked change is under the held floor is listed, rig or no rig. ADVISORY for a week of films, to be
# compared with the beats the judges name before anything is promoted (the 11-25 escalation's next step).
TRAVEL = re.compile(r"\b(swing|swings|swung|slam|slams|throw|throws|drop|drops|roll|rolls|slide|slides|lay|lays|"
                    r"tip|tips|fall|falls|peel|peels|knock|knocks|flip|flips|jam|jams|bounce|bounces|"
                    r"open|opens|shut|shuts|bang|bangs|spin|spins|sweep|sweeps|press|presses|stamp|stamps)\b", re.I)


def action_not_drawn(masked, beats, floor=HELD_FLOOR):
    """[(name, beat, shot, t0, pct, masked_pct, verb, action)] for strips whose board action names travel
    and whose type-masked change is under `floor`, stillest first."""
    out = []
    for name, beat, shot, t0, pct, mpct in masked:
        b = beats.get(beat) or {}
        action = ((b.get("draw") or {}).get("action") or "").strip()
        m = TRAVEL.search(action)
        if m and mpct < floor:
            out.append((name, beat, shot, t0, pct, mpct, m.group(1).lower(), action))
    return sorted(out, key=lambda x: (x[5], x[0]))


# A GESTURE TOO SMALL FOR THE STRIP (machine pass 2026-11-30; queue strip-invisible-performance, repeat 3).
# 11-30 coded the plaintiffs' duffel set-down as a 46 px drop (60 px on screen under its scale(1.3)) and
# the airliner's brake as a 5 degree nose dip; all three seats read neither at strip scale, and this
# step's own ACTION-NOT-DRAWN had them at 2.5 and 2.8 percent. The pixels say a beat is still; they do
# not say which line of code is the reason. So the source is read for every envelope-driven move, an
# amplitude times an ease, easeIO, lin, dingEnv or strike (or a const holding one), inside a translate
# or a rotate, and the ones under the doctrine minimum (DISPATCH_STANDARD, the 2026-11-30 weekly pass
# section) are named by line, shot and beat: a travel under SET_MIN_PX on screen after the literal
# scale of the groups around it, or a tip under TIP_MIN_DEG. ADVISORY: idle drift uses sin and is never
# read, and a small move that is not the beat's action is fine.
SET_MIN_PX = 90.0
TIP_MIN_DEG = 8.0
_ENV_CALLS = r"(?:ease|easeIO|easeIn|easeOut|lin|dingEnv|strike)"


def _g_scales(src):
    """[(open_offset, close_offset, scale)] for every non-self-closing <g ...>, scale being the leading
    literal factor of a scale() in its transform (1.0 when none or not literal)."""
    out, stack, i, n = [], [], 0, len(src)
    while i < n:
        if src.startswith("<g", i) and i + 2 < n and src[i + 2] in " >\n":
            j, depth = i + 2, 0
            while j < n:
                c = src[j]
                if c == "{":
                    depth += 1
                elif c == "}":
                    depth -= 1
                elif c == ">" and depth == 0:
                    break
                j += 1
            head = src[i:j]
            m = re.search(r"\bscale\(\s*(?:\$\{\s*)?(\d+(?:\.\d+)?)", head)
            if not head.endswith("/"):
                stack.append((j, float(m.group(1)) if m else 1.0))
            i = j + 1
            continue
        if src.startswith("</g>", i):
            if stack:
                start, k = stack.pop()
                out.append((start, i, k))
            i += 4
            continue
        i += 1
    return out


def episode_ids(source_path):
    """The generated authoring-key -> board-beat map beside an episode (Ep1130Ids.ts), or {} when the
    episode has none, in which case p.b(n) already names board beat n."""
    ids_path = re.sub(r"\.tsx$", "Ids.ts", source_path)
    try:
        m = re.search(r"=\s*(\{.*?\})\s*;", open(ids_path).read(), re.S)
        return {int(k): int(v) for k, v in json.loads(m.group(1)).items()} if m else {}
    except (OSError, ValueError):
        return {}


def small_gestures(src, set_min=SET_MIN_PX, tip_min=TIP_MIN_DEG, ids=None):
    """[(line, shot, beat, kind, coded, on_screen)] for envelope-driven translates whose largest travel
    is under set_min px after the enclosing literal scales, and rotates under tip_min degrees. `beat` is
    the board beat of the line's p.b(key), through `ids` when the episode maps authoring keys."""
    envs = set(re.findall(r"\bconst\s+(\w+)\s*=\s*(?:Math\.max\(\s*0\s*,\s*)?" + _ENV_CALLS + r"\s*\(", src))
    env = (r"(?:Math\.max\(\s*0\s*,\s*)?\(?\s*(?:1\s*-\s*)?(?:" + _ENV_CALLS + r"\s*\("
           + ("|(?:" + "|".join(sorted(envs)) + r")\b" if envs else "") + ")")
    amp = re.compile(r"(?<![\w.*])(?<!\*\s)(-?\d+(?:\.\d+)?)\s*\*\s*" + env)
    # the same product written the other way round, an envelope const times its amplitude (drop * 218)
    amp_after = (re.compile(r"\b(?:" + "|".join(sorted(envs)) + r")\s*\*\s*(-?\d+(?:\.\d+)?)(?![\w.]|\s*\*)")
                 if envs else None)
    groups = _g_scales(src)
    shots = [(m.start(), int(m.group(1))) for m in re.finditer(r"^const S(\d+)\w*\s*:", src, re.M)]
    out = []
    for tm in re.finditer(r"\b(translate|rotate)\(", src):
        kind = tm.group(1)
        i, depth = tm.end(), 1
        while i < len(src) and depth and src[i] != "\n":
            depth += (src[i] == "(") - (src[i] == ")")
            i += 1
        args = src[tm.end():i - 1]
        if "${" not in args:
            continue
        amps = [abs(float(m.group(1))) for m in amp.finditer(args)]
        if amp_after:
            amps += [abs(float(m.group(1))) for m in amp_after.finditer(args)]
        amps = [a for a in amps if a >= 2]
        if not amps:
            continue
        coded = max(amps)
        k = 1.0
        for start, end, sc in groups:
            if start < tm.start() < end:
                k *= sc
        on_screen = coded * k if kind == "translate" else coded
        if on_screen >= (set_min if kind == "translate" else tip_min):
            continue
        line_start = src.rfind("\n", 0, tm.start()) + 1
        line_end = src.find("\n", tm.start())
        bm = re.search(r"p\.b\((\d+)\)", src[line_start:line_end])
        shot = next((n for off, n in reversed(shots) if off < tm.start()), None)
        beat = (ids or {}).get(int(bm.group(1)), int(bm.group(1))) if bm else None
        out.append((src.count("\n", 0, tm.start()) + 1, shot, beat, kind,
                    coded, round(on_screen, 1)))
    return out


# THE BOOKENDS DO NOT GET A RIG'S EXCUSE (machine pass 2026-11-29; Motion & animation craft was the lowest
# axis on 29 of 36 judge cards in the 14 days to 11-29, and the opener or the close was named held on 5 of
# 12 films: 11-19 "near-static vault opener", 11-24 "opening scanline over a static khaki field", 11-25
# "the open is a mostly still switch stand" and "the closing question lands on a held frame", 11-28 "S14
# holds 1:52-2:02 under 5.3%", 11-29 "opener 7.1%" and "108-120s closing near held" from all three seats).
# On Ep1129 this step had already named both, S1 beat 1 at 5.6 and S13 beat 41 at 5.3, and both shipped as
# a NOTE because their shots carried a HeldTravel. The open is the hook and the close is the line the
# viewer leaves on, so a HELD strip that STARTS in the first OPEN_S seconds or the last CLOSE_S seconds of
# the VO clock fails --gate, rig or no rig. The windows are the judges' own: 0 to 5.1 s on 11-25, 108 to
# 120 s against a 119.7 s read on 11-29, 112 to 122 s against 125.4 s on 11-28. The floor is the same
# HELD_FLOOR; the remedy is the board action drawn as travel on the hero, not a stronger sweep.
OPEN_S = 6.0
CLOSE_S = 12.0
# MONOTONIC ACROSS THE WINDOW (machine pass 2026-12-04; queue held-beat-symmetric-motion). The measure
# compares frame 1 with frame 8 of a strip window centred on the beat, so a hop, a bob or a nod that
# leaves and comes back inside those eight frames cancels to nothing: three 12-04 bookend strips stayed
# HELD after hops were added. The remedy says so, so the next fix is a travel and not another bounce.
BOOKEND_REMEDY = ("draw the board action itself on the hook and the closing beats: the hero or the named "
                  "prop travels, turns or strikes across the strip (strike(), a rotation, a path), "
                  "a light sweep or a plate fade is not the action. Make it MONOTONIC across the 8-frame "
                  "window (frame 1 against frame 8, centred on the beat): a travel, a turn or a draw-on "
                  "that ends somewhere else, never a hop, bob or nod that returns to where it began. "
                  + "A scale or slide of the LARGEST object reads as camera and is solved out with it: "
                  "draw something on, or travel a SECOND object, inside [beat, beat + 7] frames")


# THE SOLVE TAKES THE BIGGEST THING AS THE CAMERA (machine pass 2026-12-07; queue held-solve-absorbs-scale).
# Ep1207 beat 17 stayed at 5.8 to 5.9 percent through three edits, a larger memo slide, a bigger scale and
# a rotation, because solved_change fits ONE uniform scale plus translation to the whole picture, and when
# a single prop dominates the frame its own scale or slide IS the best fit: the move is warped out with
# the camera. Only moving a draw-on into the 8-frame window cleared it. Reproduced in --self-test: a prop
# over half the frame scaled 3 percent reads under 1 percent solved, a draw-on beside it reads over the floor.
def bookend_held(low, vo_end, open_s=OPEN_S, close_s=CLOSE_S):
    """The HELD strips [(name, beat, shot, t0, pct)] that start inside the opening or closing window."""
    return [x for x in low if x[3] < open_s or (vo_end is not None and x[3] >= vo_end - close_s)]


TREATMENTS = ("HeldTravel", "HeldProp")
# A HeldTravel under this group opacity, or any rig at 0 < gain < 1, is a TOKEN rig (machine pass
# 2026-11-11). The lib defaults are 0.38 for a sweep or runner and 0.30 for a shadow.
WORKING_STRENGTH = 0.3


def _rig_tags(body):
    """[(tag, attribute_text)] for every <HeldTravel ...> and <HeldProp ...> opening tag in `body`,
    reading attributes with balanced braces so an arrow function inside a prop cannot end the tag."""
    out = []
    for m in re.finditer(r"<(%s)\b" % "|".join(TREATMENTS), body):
        i, depth = m.end(), 0
        while i < len(body):
            c = body[i]
            if c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            elif c == ">" and depth == 0:
                break
            i += 1
        out.append((m.group(1), body[m.end():i]))
    return out


def _num(attrs, name):
    m = re.search(r"\b%s=\{\s*([0-9]*\.?[0-9]+)\s*\}" % name, attrs)
    return float(m.group(1)) if m else None


def rig_working(tag, attrs):
    """True when a rig is drawn at working strength, or switched off on purpose with gain={0}.

    WHY (machine pass 2026-11-11; queue: held-beats-under-six-percent, repeat 3 on 11-05, 11-08, 11-10
    and 11-11). The 11-06 gate asked for a rig in any shot with a held strip, and the films complied
    with a rig turned down to a token: all twelve HeldTravels on Ep1111 at strength 0.2, Ep1110's at
    0.08 to 0.16, Ep1108's HeldProps at gain 0.4 to 0.8. held_plan named 18 of 42 Ep1111 strips and the
    panel capped Motion at 6.5 to 7.2 on all three cuts. Restoring the lib default strength on a
    scratch copy of Ep1111 took held_plan from 18 to 12 strips, and turning the S6 whiteout sweep into
    a shadow took it to 10 (S6 2.9 and 3.6 cleared 6). A literal strength or gain is read; an
    expression is trusted, because the source cannot say what it evaluates to."""
    gain = _num(attrs, "gain")
    if gain is not None:
        if gain == 0:
            return True                 # an explicit held-breath beat: the stillness is the point
        if gain < 1:
            return False
    if tag == "HeldTravel":
        strength = _num(attrs, "strength")
        if strength is not None and strength < WORKING_STRENGTH:
            return False
        if blanket_rig(attrs):
            return False
    return True


# A BLANKET RIG IS NOT A TREATMENT (machine pass 2026-12-27; queue held-figure-motion, repeat 11).
# Every episode from Ep1211 to Ep1226 wraps each shot's whole picture in one
# <HeldTravel x={0} y={0} w={1080} h={1920} mode="cast" strength={0.3}> inside its Frame component, so
# treated_shots read every shot as rigged and --gate never failed a HELD strip. On Ep1226 held_plan named
# S2's map pin HELD at 2.2 percent solved before the render, it stayed a NOTE behind that blanket, and j2 and
# j3 named the same S2 pin and plate near static at 11.8 to 15.0 s. A light cast over the whole frame
# moves no object; the remedy the gate asks for is a rig on the held thing. A HeldTravel whose literal box
# covers BLANKET_SHARE of the 1080 x 1920 frame or more still renders, but no longer excuses a held strip.
FRAME_AREA = 1080 * 1920
BLANKET_SHARE = 0.5


def blanket_rig(attrs):
    """True for a HeldTravel whose literal w and h cover BLANKET_SHARE of the frame or more."""
    w, h = _num(attrs, "w"), _num(attrs, "h")
    return w is not None and h is not None and w * h >= BLANKET_SHARE * FRAME_AREA


def loose_travels(source_text):
    """Line numbers of every self-closing sweep or shadow <HeldTravel .../> with no clipD: a travel
    clipped to a hand-typed box instead of its prop's own pixels.

    WHY (machine pass 2026-11-15; queue: heldtravel-glare, repeat 2). The box is a second copy of the
    prop's outline and it drifts from the first: 11-14 shipped a translucent quad over the gold plate
    and an ellipse over the seal, 11-15's first probe had pale quads over the letterbox. The wrap form,
    <HeldTravel ...><Prop /></HeldTravel>, masks the travel to the prop's drawn pixels and
    held_travel_look_check proves it paints nothing outside them. A runner is a bead on a path and is
    left alone."""
    out = []
    for m in re.finditer(r"<HeldTravel\b", source_text):
        i, depth = m.end(), 0
        while i < len(source_text):
            c = source_text[i]
            if c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            elif c == ">" and depth == 0:
                break
            i += 1
        attrs = source_text[m.end():i]
        if not attrs.rstrip().endswith("/"):
            continue                          # the wrap form: children carry the mask
        if re.search(r"\bclipD=", attrs) or re.search(r"\bmode=[\"{']*\s*['\"]?runner", attrs):
            continue
        if re.search(r"\bgain=\{\s*0\s*\}", attrs):
            continue
        out.append(source_text.count("\n", 0, m.start()) + 1)
    return out


PAPER_COMP = re.compile(r"<((?:[A-Z][a-z0-9]*)*(?:Card|Page|Paper|Sheet|Poster|Form|Clipboard|Letter|Memo|Slip|"
                        r"Ticket|Receipt|Folder|Notebook|Binder|Report|Envelope|Plan|Chart)s?)\b")
PALE_WORDS = r"(?:parchment|paper|cream|ivory|page|whiteprint|tooth|linen|bone)"
PAPER_FILL = re.compile(r"<rect\b[^>]*\bfill=\{?[\"']?[^\s>]*" + PALE_WORDS, re.I)
PALE_LUMA = 0.82        # a ground this light shows a darkening oval as grey (12-02 #F7F1E3, 12-04 #F3F1EA)


def _tag_end(src, start):
    """Index of the '>' closing the JSX opening tag that starts at `start`, braces respected."""
    i, depth = start, 0
    while i < len(src):
        c = src[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        elif c == ">" and depth == 0:
            return i
        i += 1
    return len(src)


def _hex_luma(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if not re.fullmatch(r"[0-9a-fA-F]{6}", h):
        return None
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _is_pale(expr, src):
    """True for a colour expression that paints pale paper: a light hex literal, a palette key whose own
    literal in this file is light, or a key named for paper (C.paper, DP.cream, SC.parchment)."""
    expr = (expr or "").strip().strip("{}").strip().strip("\"'")
    if not expr:
        return False
    if expr.startswith("#"):
        return _pale_hex(expr)
    key = expr.split(".")[-1]
    m = re.search(r"\b%s\s*:\s*['\"](#[0-9a-fA-F]{3,6})['\"]" % re.escape(key), src)
    if m:
        return _pale_hex(m.group(1))
    return bool(re.fullmatch(PALE_WORDS + r"\w*", key, re.I))


def _pale_hex(h):
    """Light and near-neutral: paper, not a lit window (#FFD9A0) or a saturated card."""
    lu = _hex_luma(h)
    if lu is None or lu < PALE_LUMA:
        return False
    h = h.lstrip("#")
    h = "".join(c * 2 for c in h) if len(h) == 3 else h
    ch = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return max(ch) - min(ch) <= 0.2


def _local_def(src, name):
    """The source of a component defined in this file (const or function), up to the next top-level one."""
    m = re.search(r"\n(?:export )?(?:const|function) %s\b" % re.escape(name), src)
    if not m:
        return ""
    n = re.search(r"\n(?:export )?(?:const|function) [A-Z]", src[m.end():])
    return src[m.end():m.end() + (n.start() if n else len(src) - m.end())]


def _paper_comp_in(body, src):
    """A component in `body`, defined in this file, that draws a <rect> filled pale paper (one level)."""
    for c in dict.fromkeys(re.findall(r"<([A-Z]\w*)", body)):
        d = _local_def(src, c)
        if any(_is_pale(f, src) for f in re.findall(r"<rect\b[^>]*?\bfill=(\{[^}]*\}|\"[^\"]*\")", d)):
            return c
    return None


def _ground_at(src, pos):
    """The bg expression of the <Frame> enclosing `pos` (its own bg=, else the Frame component's default)."""
    starts = [m for m in re.finditer(r"<Frame\b", src[:pos])]
    if not starts:
        return None
    m = starts[-1]
    attrs = src[m.end():_tag_end(src, m.end())]
    bm = re.search(r"\bbg=(\{[^}]*\}|\"[^\"]*\"|'[^']*')", attrs)
    if bm:
        return bm.group(1)
    dm = re.search(r"\bbg\s*=\s*([\w.#'\"]+)\s*[,}]", src)
    return dm.group(1) if dm else None


def paper_travels(source_text):
    """[(line, mode, what)] for every 'sweep', 'shadow' or 'cast' <HeldTravel> on paper: wrapped around a
    component named for a paper thing (RatingCard, ArchivePage, Poster, DrillPlan ...) or a <rect>
    filled a paper colour, or, for the two DARKENING modes ('shadow', 'cast'), wrapped around a
    component defined in the episode that draws a pale-paper <rect>, or a bare box on a pale Frame ground.

    WHY (machine pass 2026-12-01; queue paper-sweep-chrome). Both band modes are straight near-vertical
    bands with a lit gap between two faces, and on paper the gap reads as a specular highlight: Ep1201
    wrapped its RatingCards, the archive page and the danger poster in mode="shadow", and all three
    seats wrote "vertical specular sweep bands", "chrome-sheened".
    WHY CAST TOO (machine pass 2026-12-04; queue heldtravel-cast-smudge, repeat 1). The 12-01 remedy
    was mode="cast", and it failed on the next two films that used it: 12-02's cast on the cream binder
    and policy card was "a grey stain" to the round 1 panel, and 12-04's cast and shadow over the
    whiteprint plan and chart were "grey blobs" to seat 1 and the flow critic, because a dark oval at
    0.38 over #F3F1EA paper is a grey smudge, not a shadow. Both runs fixed it the same way, with
    <HeldProp kind="rest" sheen={0}>, so that is the remedy the NOTE names. A runner or a gain={0}
    travel is not named."""
    out = []
    for m in re.finditer(r"<HeldTravel\b", source_text):
        end = _tag_end(source_text, m.end())
        attrs = source_text[m.end():end]
        mm = re.search(r"\bmode=\{?\s*[\"']([a-z]+)[\"']", attrs)
        mode = mm.group(1) if mm else ("sweep" if "mode=" not in attrs else "")
        if mode not in ("sweep", "shadow", "cast") or re.search(r"\bgain=\{\s*0\s*\}", attrs):
            continue
        darkens = mode in ("shadow", "cast")
        if attrs.rstrip().endswith("/"):
            # a bare box names no prop (loose_travels speaks to it), but a darkening one on a pale Frame
            # ground paints its oval straight onto the paper
            if darkens and _is_pale(_ground_at(source_text, m.start()), source_text):
                out.append((source_text.count("\n", 0, m.start()) + 1, mode, "pale ground (bare box)"))
            continue
        close = source_text.find("</HeldTravel>", end)
        body = source_text[end:close if close > 0 else len(source_text)]
        comp = PAPER_COMP.search(body)
        what = comp.group(1) if comp else ("a paper-filled rect" if PAPER_FILL.search(body) else None)
        if not what and darkens:
            # the wrapped form masks the travel to the children's pixels, so what it darkens is whatever
            # the children paint: a local Sheet, MapSheet or Filing that draws a pale rect is paper
            what = _paper_comp_in(body, source_text)
        if what:
            out.append((source_text.count("\n", 0, m.start()) + 1, mode, what))
    return out


def _has_working_rig(body, rigged_comps=()):
    if any(rig_working(t, a) for t, a in _rig_tags(body)):
        return True
    return any(re.search(r"<%s\b" % c, body) for c in rigged_comps)


def treated_shots(source):
    """{shot_number: bool} for each `const S<n>: React.FC<SceneProps>` in the episode: True when the
    shot draws a lib held-motion rig AT WORKING STRENGTH (rig_working), directly or through a
    component of the same file that does.

    WHY (machine pass 2026-11-06; queue: held-beats-under-six-percent, repeat 3 after 11-02 and
    11-06). held_plan named 18 of 48 strips on 11-06 before the render and the panel named 19 after
    it, and it has named the class on every film since 10-26, but it was a NOTE, and no film from
    10-24 to 11-06 drew a single HeldTravel or HeldProp. On a scratch copy of Ep1106 two shadow
    HeldTravels (one on the S6 quote sheet, one over the S7 faculty table) lifted the typewriter
    (3.4), the pencil marks (2.9) and the faculty (5.1) strips over 6 percent. So the gate does not
    demand a number, it demands the known remedy where the measure names a held beat: a held strip
    in a shot that carries no rig fails the source gates. `gain={0}` on a rig is an explicit, visible
    decision that the stillness is the point, and counts. A token rig (strength under 0.3, or gain
    between 0 and 1) does not count, since 2026-11-11 (see rig_working)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from shot_map import scene_bodies
    src = open(source).read()
    comps = [(m.group(1), m.start()) for m in re.finditer(r"^const (\w+)\s*:\s*React\.FC", src, re.M)]
    rigged = set()
    for i, (name, a) in enumerate(comps):
        body = src[a:comps[i + 1][1] if i + 1 < len(comps) else len(src)]
        if not re.match(r"S\d+$", name) and _has_working_rig(body):
            rigged.add(name)
    out = {}
    for name, body in scene_bodies(source).items():
        out[int(name[1:])] = _has_working_rig(body, sorted(rigged))
    return out


def _wholesale(a, b):
    """build_evidence's own cut test: more than 22 percent of a 120 px wide copy moving 40/255."""
    from PIL import ImageChops
    sa = a.convert("L").resize((120, 213))
    sb = b.convert("L").resize((120, 213))
    h = ImageChops.difference(sa, sb).histogram()
    return 100.0 * sum(h[40:]) / (120 * 213) > 22.0


def held(strips, floor=FLOOR):
    """[(name, pct)] for strips measured within one shot under `floor` percent, stillest first."""
    out = []
    for name, s in strips.items():
        if s.get("within_shot") is False:
            continue          # a strip across a cut measures the cut, not the beat
        pct = s.get("changed_pct")
        if isinstance(pct, (int, float)) and pct < floor:
            out.append((name, float(pct)))
    return sorted(out, key=lambda x: (x[1], x[0]))


def beat_of(name):
    m = re.search(r"_(\d+)$", name)
    return int(m.group(1)) if m else None


def _self_test():
    """A pure camera push over a still picture must read near zero; the same push with a moving
    prop must read over the floor. Proves the solve removes the camera and keeps the object."""
    import numpy as np
    from PIL import Image, ImageDraw
    rng = np.random.default_rng(7)
    base = Image.fromarray((rng.random((60, 34, 3)) * 255).astype("uint8")).resize((1080, 1920), Image.BILINEAR)

    def push(im, k):
        w, h = im.size
        cw, ch = int(w / k), int(h / k)
        x0, y0 = (w - cw) // 2, (h - ch) // 2
        return im.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.BILINEAR)

    still, _ = solved_change(base, push(base, 1.012))
    moved_b = push(base, 1.012)
    d = ImageDraw.Draw(moved_b)
    d.rectangle((300, 500, 780, 1000), fill=(250, 40, 40))
    moving, _ = solved_change(base, moved_b)
    capb = base.copy()
    ImageDraw.Draw(capb).rectangle((0, 1400, 1080, 1700), fill=(255, 255, 255))
    caption_only, _ = solved_change(base, capb)
    # A 1.2 percent push (four times an 8-frame push on the 10-25 film) repaints 26 percent of
    # this texture before the solve; the 0.0025 solve grid leaves about 1.4 percent.
    assert still < 2.5, f"a pure camera push read {still:.2f}%"
    assert moving > HELD_FLOOR, f"a moving prop read {moving:.2f}%"
    assert caption_only < 0.5, f"a caption change read {caption_only:.2f}%"
    import tempfile
    ep = ("const Lamp: React.FC<{f: number}> = ({f}) => <g><HeldTravel f={f} x={0} y={0} w={9} h={9} /></g>;\n"
          "const Desk: React.FC<{f: number}> = ({f}) => <rect />;\n"
          "const S1: React.FC<SceneProps> = ({p}) => <g><HeldTravel f={p.f} x={1} y={1} w={2} h={2} /></g>;\n"
          "const S2: React.FC<SceneProps> = ({p}) => <g><Desk f={p.f} /></g>;\n"
          "const S3: React.FC<SceneProps> = ({p}) => <g><Lamp f={p.f} /></g>;\n"
          "const S4: React.FC<SceneProps> = ({p}) => <g><HeldProp f={p.f} gain={0}><Desk f={p.f} /></HeldProp></g>;\n"
          "const S5: React.FC<SceneProps> = ({p}) => <g><HeldTravel f={p.f} x={1} y={1} w={2} h={2} strength={0.2} rx={20} /></g>;\n"
          "const S6: React.FC<SceneProps> = ({p}) => <g><HeldProp f={p.f} px={1} py={1} w={2} h={2} gain={0.5}><Desk f={p.f} /></HeldProp></g>;\n"
          "const S7: React.FC<SceneProps> = ({p}) => <g><HeldTravel f={p.f} x={1} y={1} w={2} h={2} mode=\"shadow\" path={[0, 1].map((i) => [i, i])} strength={0.3} /></g>;\n"
          "const S8: React.FC<SceneProps> = ({p}) => <g><HeldProp f={p.f} px={1} py={1} w={2} h={2} gain={2.5}><Desk f={p.f} /></HeldProp></g>;\n"
          "const Frame: React.FC<{p: SP}> = ({p, children}) => <svg><HeldTravel f={p.f} x={0} y={0} w={1080} h={1920} mode=\"cast\" strength={0.3} seed={p.from}>{children}</HeldTravel></svg>;\n"
          "const S9: React.FC<SceneProps> = ({p}) => <Frame p={p}><Desk f={p.f} /></Frame>;\n")
    with tempfile.NamedTemporaryFile("w", suffix=".tsx", delete=False) as fh:
        fh.write(ep)
    try:
        rig = treated_shots(fh.name)
    finally:
        os.remove(fh.name)
    # S9 is the Ep1211 to Ep1226 shape: a frame-wide cast in Frame is a blanket, not a treatment
    assert rig == {1: True, 2: False, 3: True, 4: True, 5: False, 6: False, 7: True, 8: True, 9: False}, \
        f"treated_shots read {rig}"
    lt = loose_travels(ep + "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"sweep\"><Desk f={f} /></HeldTravel>\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2} clipD=\"M0 0\" />\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"runner\" path={[[0, 0], [1, 1]]} />\n")
    assert lt == [1, 3, 7, 9], f"loose_travels read {lt}"
    beats_t = {7: {"draw": {"action": "swing open on the MID-60s line"}}, 8: {"draw": {"action": "stands at the desk"}},
               9: {"draw": {"action": "swings hard toward MOSTLY OPPOSED and bounces"}}}
    nd = action_not_drawn([("doors_7", 7, 7, 41.8, 30.5, 2.1), ("desk_8", 8, 7, 44.0, 2.0, 1.5),
                           ("needle_9", 9, 8, 50.0, 4.3, 7.0)], beats_t)
    assert [(n, v) for n, _b, _s, _t, _p, _m, v, _a in nd] == [("doors_7", "swing")], nd
    # the shipped Ep1129 held_plan rows: S1 beat 1 and S13 beat 41 are the bookends, S5 is mid-film
    low_t = [("sharp_eye_17", 17, 5, 42.87, 3.9), ("aspens_19", 19, 5, 50.06, 4.1),
             ("cub_41", 41, 13, 113.75, 5.3), ("leaf_1", 1, 1, 0.32, 5.6)]
    be_t = [n for n, *_ in bookend_held(low_t, 119.7)]
    assert be_t == ["cub_41", "leaf_1"], f"bookend_held read {be_t}"
    assert bookend_held(low_t, None) == [low_t[3]], "with no VO clock only the opener can be named"
    sg_src = ("const S3: React.FC<SceneProps> = ({p}) => {\n"
              "  const brake = ease(f, p.b(6), 10);\n"
              "  return <g transform=\"translate(200 1300) scale(1.3)\">\n"
              "    <g transform={`translate(0 ${-46 * (1 - ease(f, 2, 18))})`}><rect /></g>\n"
              "    <g transform={`translate(0 ${-80 * (1 - ease(f, 2, 18))})`}><rect /></g>\n"
              "  </g>;\n"
              "};\n"
              "const S4: React.FC<SceneProps> = ({p}) => <g>\n"
              "  <g transform={`rotate(${-5 * Math.max(0, dingEnv(f, p.b(6) - 4))} 10 10)`} />\n"
              "  <g transform={`rotate(${-10 * brake} 10 10)`}><rect /></g>\n"
              "  <g transform={`translate(0 ${3 * Math.sin(f / 14)})`}><rect /></g>\n"
              "</g>;\n")
    sg = [(ln, sh, b, k, c, o) for ln, sh, b, k, c, o in small_gestures(sg_src)]
    assert sg == [(4, 3, None, "translate", 46.0, 59.8), (9, 4, 6, "rotate", 5.0, 5.0)], f"small_gestures read {sg}"
    assert [x[2] for x in small_gestures(sg_src, ids={6: 7})] == [None, 7], "p.b(key) must read through the Ids map"
    pt = paper_travels("<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"shadow\" seed={3}>\n"
                       "  <RatingCard f={f} />\n</HeldTravel>\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2}><g><rect x={0} fill={SC.parchment} /></g></HeldTravel>\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"cast\"><RatingCard f={f} /></HeldTravel>\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"shadow\"><Office f={f} /></HeldTravel>\n"
                       "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"sweep\" gain={0}><Poster /></HeldTravel>\n")
    assert pt == [(1, "shadow", "RatingCard"), (4, "sweep", "a paper-filled rect"), (5, "cast", "RatingCard")], \
        f"paper_travels read {pt}"
    # 12-04 (heldtravel-cast-smudge): a darkening travel over art on a pale Frame ground is named, a sweep
    # there is not (it lifts, it doesn't stain), and a dark ground is never named
    pg = ("const C = {paper: '#F3F1EA', night: '#1B2233', lamp: '#FFD9A0'};\n"
          "const Frame = ({p, bg = C.paper, children}) => <g />;\n"
          "const Plan = ({f}) => <g><rect fill={C.paper} /></g>;\n"
          "const Window = ({f}) => <g><rect fill={C.lamp} /></g>;\n"
          "<Frame p={p}>\n<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"cast\" />\n"
          "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"sweep\" />\n"
          "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"shadow\"><Trace f={f} /></HeldTravel>\n</Frame>\n"
          "<Frame p={p} bg={C.night}>\n<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"shadow\" />\n</Frame>\n"
          "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"cast\"><Plan f={f} /></HeldTravel>\n"
          "<HeldTravel f={f} x={1} y={1} w={2} h={2} mode=\"shadow\"><Window f={f} /></HeldTravel>\n")
    assert paper_travels(pg) == [(6, "cast", "pale ground (bare box)"), (13, "cast", "Plan")], \
        f"pale paper read {paper_travels(pg)}"
    assert "MONOTONIC" in BOOKEND_REMEDY and "never a hop" in BOOKEND_REMEDY, "bookend remedy lost the monotonic rule"
    # 12-07 (held-solve-absorbs-scale): a dominant prop's own scale is solved out as camera, so the remedy
    # must name a draw-on or a second object; prove the class so the wording stays true
    ground = Image.new("RGB", (1080, 1920), (60, 50, 70))
    slab = Image.fromarray((rng.random((40, 30, 3)) * 255).astype("uint8")).resize((760, 1000), Image.BILINEAR)

    def slab_at(k, extra=None):
        im = ground.copy()
        sp = slab.resize((int(760 * k), int(1000 * k)), Image.BILINEAR)
        im.paste(sp, (540 - sp.size[0] // 2, 700 - sp.size[1] // 2))
        if extra:
            ImageDraw.Draw(im).rectangle(extra, fill=(250, 200, 40))
        return im
    absorbed, _ = solved_change(slab_at(1.0), slab_at(1.03))
    drawn, _ = solved_change(slab_at(1.0), slab_at(1.0, (150, 150, 930, 330)))
    assert absorbed < 1.0, f"a dominant prop's 3 percent scale read {absorbed:.2f}% (expected absorbed as camera)"
    assert drawn > HELD_FLOOR, f"a draw-on beside the dominant prop read {drawn:.2f}%"
    assert "LARGEST object reads as camera" in BOOKEND_REMEDY and "second object" in REMEDY, \
        "the remedies lost the largest-object rule"
    assert "HeldProp kind=\"rest\" sheen={0}" in REMEDY, "held remedy still sends pale paper to a darkening travel"
    # 12-17 (held-plan-cut-window): a strip slid to open a shot names that shot's own frames
    cprops = {"scenes": [{"from": 0, "dur": 90}, {"from": 90, "dur": 120}]}
    assert cut_window(cprops, 91 / 30.0) == (2, 1, 8, 91, 98), f"cut_window read {cut_window(cprops, 91 / 30.0)}"
    assert cut_window(cprops, 120 / 30.0) is None, "a mid-shot strip is not on a cut"
    assert cut_window(cprops, 1 / 30.0) is None, "the film's first frame is not a cut"
    assert "shot frame 1" in cut_window_note(cprops, 91 / 30.0), "the cut note lost the frame numbers"
    # hero travel (2026-12-18): the head offset's change, camera already cancelled by the probe
    f0 = {"id": "idle-7", "pose": {"ox": 0.0, "oy": -600.0}}
    assert hero_travel(f0, [{"id": "idle-7", "pose": {"ox": 3.0, "oy": -596.0}}]) == 5.0
    assert hero_travel(f0, [{"id": "idle-8", "pose": {"ox": 3.0, "oy": -596.0}}]) is None
    assert hero_travel({"id": "idle-7"}, [{"id": "idle-7", "pose": {"ox": 1, "oy": 1}}]) is None
    # 12-28 (held-figure-motion repeat 12): the Ep1227 holds the source plan never sampled get windows
    hp = {"scenes": [{"from": 0, "dur": 713}, {"from": 713, "dur": 296}, {"from": 1009, "dur": 371}]}
    hw = hold_windows([("the_brass_scale_17", 17, 27.2), ("the_camera_18", 18, 31.26),
                       ("the_three_kenai_tiles_19", 19, 33.71), ("clicky_24", 24, 43.26)], hp)
    starts = [w[2] for w in hw]
    assert any(32.0 <= x <= 33.3 for x in starts), f"no window in the S5 chart hold: {starts}"
    assert any(44.2 <= x <= 45.8 for x in starts), f"no window in the closing idle tail: {starts}"
    assert all(x + 8 / 30.0 <= 46.0 for x in starts), f"a window past the last shot: {starts}"
    assert not any(x < 33.63 < x + 8 / 30.0 + 1 / 30.0 for x in starts), f"a window across the 33.63 cut: {starts}"
    assert hold_windows([("a", 1, 1.0), ("b", 2, 2.0)], {"scenes": [{"from": 0, "dur": 75}]}) == [], \
        "a gap under HOLD_GAP got a hold window"
    low_rows = [("hold_32.53s", 18, 5, 32.53, 0.9), ("x_7", 7, 2, 8.54, 5.2), ("hold_9.00s", 4, 4, 9.0, 1.1)]
    assert still_strips(low_rows) == [low_rows[0], low_rows[2]], "STILL must take every strip under the line"
    assert still_strips(low_rows, {4}) == [low_rows[0]], "gain={0} on the shot excuses STILL"
    # 12-29 (held-figure-motion repeat 13): Ep1228's plan, the three strips every seat called a frozen plate
    # against the beat strips no seat named held. The 2 percent line passed all of them.
    named = [("a_hairline_pill_shaped_model_chip_4", 4, 2, 6.92, 3.8), ("tote_12", 12, 2, 17.52, 4.1)]
    unnamed = [("a_cream_plate_10", 10, 2, 15.98, 4.6), ("the_screen_5", 5, 2, 8.18, 4.8),
               ("a_plain_fingertip_8", 8, 2, 12.52, 4.8), ("tote_15", 15, 4, 22.45, 5.1),
               ("the_vermilion_grip_11", 11, 2, 16.82, 5.2), ("tote_the_plum_enamel_courier_robot_a_6", 6, 2, 9.88, 5.3)]
    assert still_strips(named + unnamed) == named, f"STILL must take the 12-28 named strips only: {still_strips(named + unnamed)}"
    assert still_strips(named, floor=FLOOR) == [], "the old 2 percent line passed them (the bug)"
    # 12-29 (static-credits-dead-tail repeat 5): Ep1227's tail after the last word (44.2 s) read 6.8 and 7.8 as drawn
    # but 2.5 and 2.6 with type hidden; Ep1228's two tail strips read 10.1 and 8.2 masked after its 44.24 s word
    t27 = [("clicky_24", 24, 6, 43.26, 9.0, 8.0), ("hold_44.53s", 24, 6, 44.53, 6.8, 2.5),
           ("hold_45.53s", 24, 6, 45.53, 7.8, 2.6)]
    assert [x[0] for x in tail_still(t27, 44.2)] == ["hold_44.53s", "hold_45.53s"], tail_still(t27, 44.2)
    assert tail_still(t27, 44.2, {6}) == [], "gain={0} on the end shot excuses TAIL STILL"
    assert tail_still(t27, None) == [], "no VO clock, no tail"
    t28 = [("the_dashed_unnamed_signer_hand_27", 27, 6, 43.64, 15.6, 10.1), ("hold_44.91s", 27, 6, 44.91, 9.3, 8.2)]
    assert tail_still(t28, 44.24) == [], "Ep1228's tail moves and must pass"
    print(f"held_beat_check self-test: PASS (push only {still:.2f}%, push plus prop {moving:.2f}%, "
          f"caption only {caption_only:.2f}%)")
    return 0


def figure_summary(path):
    """One NOTE line on how tall the held figures are drawn, from figure_plan.json, or ''. Advisory: no
    floor until two films have been read with it (queue line, 2026-11-09 escalation)."""
    try:
        rows = json.load(open(path)).get("strips") or []
    except (OSError, ValueError):
        return ""
    if not rows:
        return "NOTE figure scale: no <IdleFigure> drawn on any strip frame"
    hs = sorted(r["tallest_px"] for r in rows)
    med = hs[len(hs) // 2]
    small = sorted(rows, key=lambda r: r["tallest_px"])[:3]
    return (f"NOTE figure scale: a figure on {len(rows)} strip(s), tallest figure median {med} px "
            f"({100 * med / 1920:.0f}% of frame height), smallest "
            + ", ".join(f"S{r['shot']} {r['strip']} {r['tallest_px']} px" for r in small)
            + " (out/dispatch/figure_plan.json)")


def main(argv=None):
    args = argv if argv is not None else sys.argv[1:]
    if args[:1] == ["--self-test"]:
        return _self_test()
    if args[:1] == ["--source"]:
        return main_source(args[1:])
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--motion", default=MOTION)
    ap.add_argument("--board", default=BOARD)
    ap.add_argument("--floor", type=float, default=FLOOR)
    ap.add_argument("--video", default=VIDEO)
    ap.add_argument("--held-floor", type=float, default=HELD_FLOOR,
                    help="percent of picture moving with the camera solved out (panel line: 6)")
    ap.add_argument("--no-solve", action="store_true", help="skip the camera-solved pass")
    ap.add_argument("--strict", action="store_true",
                    help="exit 1 when a beat is under the held floor (default advisory, exit 2)")
    a = ap.parse_args(argv)
    try:
        strips = json.load(open(a.motion))["strips"]
    except (OSError, ValueError, KeyError) as exc:
        print(f"held beats: no readable motion.json ({exc}); run build_evidence.py first")
        return 2
    try:
        beats = {b["id"]: b for b in json.load(open(a.board))["beats"]}
    except (OSError, ValueError, KeyError):
        beats = {}
    low = held(strips, a.floor)
    solved, measured = [], 0
    if not a.no_solve and os.path.exists(a.video):
        solved, measured = held_solved(strips, a.video, a.held_floor)
        for name, pct, gross in solved:
            b = beats.get(beat_of(name))
            shows = f" | {b.get('shows', '')[:80]}" if b else ""
            print(f"  HELD {pct:4.1f}% solved ({gross}% with camera)  {name}{shows}")
        if measured:
            print(f"camera solved out: {len(solved)} of {measured} strips under {a.held_floor:g}%"
                  + (": " + ", ".join(f"{n} {p:.1f}" for n, p, _g in solved) if solved else ""))
    elif not a.no_solve:
        print(f"held beats: no master at {os.path.relpath(a.video, REPO)}, camera-solved pass skipped")
    if not low and not solved:
        print(f"held beats: all {len(strips)} strips change {a.floor:g} percent or more"
              + (f", and {a.held_floor:g} percent with the camera solved out" if measured else ""))
        return 0
    if not low:
        print(f"{len(solved)} held under {a.held_floor:g}% with the camera solved out: "
              + ", ".join(f"{n} {p:.1f}" for n, p, _g in solved)
              + f" ({REMEDY})")
        return 1 if a.strict else 2
    for name, pct in low:
        b = beats.get(beat_of(name))
        shows = f" | {b.get('shows', '')[:90]}" if b else ""
        print(f"  {pct:4.1f}%  {name}{shows}")
    # Names first: make_cut keeps the first 220 characters of a NOTE line.
    print(f"{len(low)} under {a.floor:g}%: " + ", ".join(f"{n} {p:.1f}" for n, p in low)
          + f" (of {len(strips)} strips; wrap each held prop in <HeldProp> from lib/heldidle.tsx)")
    return 1 if (a.strict and solved) else 2


def main_source(argv):
    ap = argparse.ArgumentParser(description="held beats, measured from the source before the render")
    ap.add_argument("targets", nargs="*")
    ap.add_argument("--props", default=os.path.join(REPO, "out", "dispatch", "episode_props.json"))
    ap.add_argument("--board", default=BOARD)
    ap.add_argument("--held-floor", type=float, default=HELD_FLOOR)
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--gate", action="store_true",
                    help="make_cut's source gate: exit 1 ONLY for a held strip in a shot with no rig, a held "
                         "strip in the opening or closing window (BOOKEND HELD, rig or no rig), or a strip under "
                         "4.5 percent anywhere (STILL, rig or no rig, holds between beats included), or a strip after the last "
                         "word under 4.5 percent with type hidden (TAIL STILL); 0 otherwise "
                         "(held but treated mid-film, or not measurable, prints and passes)")
    a = ap.parse_args(argv)
    targets = a.targets
    if not targets:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from caption_band_check import default_targets
        targets = default_targets()
    if not targets:
        print("held beats (source): no episode file found")
        return 2
    try:
        beats = {b["id"]: b for b in json.load(open(a.board))["beats"]}
    except (OSError, ValueError, KeyError):
        beats = {}
    worst = 0
    bookend_fail = False
    for t in targets:
        try:
            low, measured, straddled = source_held(t, a.props, a.held_floor)
        except (RuntimeError, ValueError, OSError, KeyError) as exc:
            print(f"held beats (source): could not measure {os.path.relpath(t, REPO)}: {exc}")
            worst = max(worst, 2)
            continue
        fs_line = figure_summary(os.path.join(REPO, "out", "dispatch", "figure_plan.json"))
        if fs_line:
            print("  " + fs_line)
        nd = action_not_drawn(getattr(source_held, "masked", []), beats, a.held_floor)
        for name, beat, shot, t0, pct, mpct, verb, action in nd:
            print(f"  ACTION-NOT-DRAWN {mpct:4.1f}% with type and plates hidden ({pct:.1f}% as drawn)  S{shot} "
                  f"{t0:6.2f}s beat {beat}  board action ({verb}): {action[:70]}")
        try:
            small = small_gestures(open(t).read(), ids=episode_ids(t))
        except OSError:
            small = []
        named = {beat for _n, beat, *_r in nd}
        for line, shot, beat, kind, coded, on_screen in small:
            what = (f"travels {on_screen:g} px on screen (coded {coded:g})" if kind == "translate"
                    else f"tips {coded:g} degrees")
            flag = ", and its strip is ACTION-NOT-DRAWN" if beat in named else ""
            print(f"  SMALL GESTURE line {line} S{shot} beat {beat if beat is not None else '-'}: {what}{flag}")
        try:
            paper = paper_travels(open(t).read())
        except OSError:
            paper = []
        if paper:
            print(f"  NOTE {len(paper)} HeldTravel on paper (line "
                  + ", ".join(f"{ln} {md} on {what}" for ln, md, what in paper[:10])
                  + "): bands on a card or page read as chrome and a cast or shadow over pale paper reads as "
                  "a grey smudge (12-01, 12-02, 12-04 panels); give a paper prop <HeldProp kind=\"rest\" "
                  "sheen={0}> instead (heldtravel-cast-smudge, advisory)")
        if small:
            print(f"  NOTE {len(small)} envelope-driven move(s) under the strip minimum: a set-down or travel "
                  f"{SET_MIN_PX:g} px or more on screen, a brake or tip {TIP_MIN_DEG:g} to 12 degrees with an "
                  f"overshoot (DISPATCH_STANDARD, 2026-11-30 weekly pass) when the move IS the beat's action (advisory)")
        if nd:
            print(f"  NOTE {len(nd)} board action(s) name a travel the strip does not draw once plates are hidden "
                  f"(out/dispatch/type_masked_plan.json): draw the object moving on the beat (a strike() or a "
                  f"rotation on the named prop), a rig or a plate fade is not the action (advisory)")
        for name, beat, shot, t0, pct in low:
            b = beats.get(beat)
            shows = f" | {b.get('shows', '')[:80]}" if b else ""
            print(f"  HELD {pct:4.1f}% solved  S{shot} {t0:6.2f}s beat {beat}  {name}{shows}"
                  + cut_window_note(getattr(source_held, "props", {}) or {}, t0))
        if straddled:
            print(f"  (skipped {len(straddled)} window(s) on a beat-internal cut: {', '.join(straddled[:6])})")
        if not measured:
            print("held beats (source): measured NOTHING")
            worst = max(worst, 2)
            continue
        try:
            vo_end = max(L["end"] for L in json.load(open(os.path.join(os.path.dirname(os.path.abspath(a.props)),
                                                                     "vo_lines.json")))["lines"])
        except (OSError, ValueError, KeyError):
            vo_end = None
        try:
            quiet = gain0_shots(t)
        except (OSError, ValueError):
            quiet = set()
        tail = tail_still(getattr(source_held, "masked", []), vo_end, quiet)
        if tail:
            print(f"TAIL STILL: {len(tail)} strip(s) after the last word ({vo_end:.2f} s) move under {STILL_FLOOR:g}% "
                  "with type and plates hidden, so the art is idle before the credits: "
                  + ", ".join(f"S{shot} {t0:.2f}s {name} {mp:.1f} ({p:.1f} as drawn)" for name, _b, shot, t0, p, mp in tail)
                  + " (land the end shot's last action on or after the last word, a hero settle or a prop arriving, "
                  "drawn in the art, not a plate; gain={0} on the shot's rig if the stillness is the point)")
            bookend_fail = True
        if not low:
            print(f"held beats (source): all {measured} planned strips move {a.held_floor:g} percent or "
                  "more with the camera solved out")
            continue
        try:
            loose = loose_travels(open(t).read())
        except OSError:
            loose = []
        if loose:
            print(f"  NOTE {len(loose)} HeldTravel sweep/shadow clipped to a hand-typed box, not its prop "
                  f"(line {', '.join(map(str, loose[:12]))}): wrap the prop, <HeldTravel ...><Prop /></HeldTravel>, "
                  "so the travel is masked to the prop's own pixels and can't paint a glare quad (heldtravel-glare)")
        try:
            rig = treated_shots(t)
        except (OSError, ValueError):
            rig = {}
        still = still_strips(low, quiet)
        if still:
            print(f"STILL: {len(still)} strip(s) under {STILL_FLOOR:g}% with the camera solved out before the render, "
                  f"rig or no rig (a rig that moves under {STILL_FLOOR:g} percent is not moving the picture; the 12-28 panel "
                  "called 3.8 to 4.1 percent a frozen plate): "
                  + ", ".join(f"S{shot} {t0:.2f}s {name} {pct:.1f}" for name, _b, shot, t0, pct in still)
                  + f" ({REMEDY}; gain={{0}} on the shot's rig if the stillness is the point)")
            bookend_fail = True
        book = bookend_held(low, vo_end)
        if book:
            print(f"BOOKEND HELD: {len(book)} strip(s) in the first {OPEN_S:g} s or the last {CLOSE_S:g} s of the read "
                  f"move under {a.held_floor:g}% before the render, rig or no rig: "
                  + ", ".join(f"S{shot} {t0:.2f}s beat {beat} {pct:.1f}" for _n, beat, shot, t0, pct in book)
                  + f" ({BOOKEND_REMEDY})")
            bookend_fail = True
        bare = sorted({shot for _n, _b, shot, _t, _p in low if shot is not None and rig.get(shot) is False})
        # Names first: make_cut keeps the first 200 characters of the last line.
        if bare:
            print(f"UNTREATED: {len(low)} of {measured} strips HELD under {a.held_floor:g}% before the render, "
                  f"and shot(s) {', '.join(f'S{s}' for s in bare)} carry no HeldTravel or HeldProp at working strength: "
                  + ", ".join(f"S{shot} {name} {pct:.1f}" for name, _b, shot, _t, pct in low if shot in bare)
                  + f" (a strength under {WORKING_STRENGTH:g} or a gain between 0 and 1 is a token, and a HeldTravel over "
                  f"half the frame or more, like a cast in the Frame component, is a blanket: neither counts; "
                  f"{REMEDY}; gain={{0}} on the rig if the stillness is the point)")
            worst = max(worst, 1)
            continue
        print(f"{len(low)} of {measured} strips HELD under {a.held_floor:g}% before the render: "
              + ", ".join(f"S{shot} {name} {pct:.1f}" for name, _b, shot, _t, pct in low)
              + f" ({REMEDY})")
        worst = max(worst, 1 if a.strict else 2)
    if a.gate:
        return 1 if (worst == 1 or bookend_fail) else 0
    return worst


if __name__ == "__main__":
    sys.exit(main())
