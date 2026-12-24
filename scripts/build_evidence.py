#!/usr/bin/env python3
"""Build the panel evidence pack, with sample times DERIVED FROM THE SHIPPED TAKE.

WHY THIS EXISTS (2026-08-03). The evidence pack for this run's first panel was cut at
STORYBOARD times while the shipped take's line starts differ by up to ~12s. The result
was that two of the three motion filmstrips sampled windows in which nothing was
happening: the punch fires at 38.1s and the strip was cut at 40.0, the drain runs
74.1 to 76.5 and the strip was cut at 74.0 and caught only its first 0.27s. All three
judges then reported, correctly and independently, that the film's signature events
"do not happen on screen", and the panel median came in at 6.43 against a 7.5 bar on
evidence that misrepresented the film.

That is the same class of bug as the 2026-07-15 stale-frame incident: an artifact read
BY PATH that looked plausible and was wrong. The fix is the same shape, a code guard
rather than a doctrine note. Filmstrip centres are now computed from vo_lines.json plus
a named offset INTO the line, so re-synthesising the voice moves the evidence with the
picture exactly as it moves the scenes.

Usage: python3 scripts/build_evidence.py [--video out/dispatch/dispatch_master.mp4]

SAMPLES THE 9:16 MASTER, because that is the cut config/panel_protocol.md convenes the panel
on. It sampled the square until 2026-08-09, when all three judges independently reported they
could not see the frame they had been asked to grade.
"""
import argparse, glob, json, os, re, subprocess, sys, time

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(REPO, "out", "dispatch")
EV = os.path.join(REPO, "out", "evidence")

# (name, current storyboard beat id, seconds INTO that beat's action).
# September 19: all 40 Cordova powerhouse beats. Resolve the VO line/offset from the
# CONFORMED board at runtime, so later timing surgery cannot leave a second, stale clock
# in the evidence list. Samples witness TRAVEL rather than the later SFX contact: eases at
# +0.35s, camera moves and reveals at +0.45s, a settle after an overshoot at +0.60s, and a
# strike, slam or landing at +0.20s where the contact IS the event. Each value is clamped
# to its own beat's length, so a short beat samples inside itself rather than past its end.
# Retain the date guard: a future film must author its own action selection.
# PEAK_AFTER IS THE SECONDS FROM A BEAT'S ONSET TO THE MIDDLE OF ITS FILMSTRIP, and it
# was a flat 0.35 for every move in the film. The engine's eases run 20 to 40 frames on a
# fast-out curve, so peak velocity lands roughly 0.2 of the way in, and 0.35s put most
# strips on the settle instead of the move. evidence_coverage_check flagged nineteen
# anchors under its 3% floor, and on 2026-09-23 a judge read one of them as a defect in
# the FILM: "the named signature move does not execute", on a shove that executes fine
# 1.5s before the strip was taken. An anchor that photographs the wrong moment does not
# produce a softer score, it produces a false finding, which is more expensive.
# The run id the board must belong to. None means "read it from out/dispatch/.run_stamp.json"
# (machine pass 2026-10-09: this was a date literal hand-edited every run, and it failed the cut
# on 10-08 and 10-09). Tests pin it to a fixed id.
MOVE_RUN_DATE = None
LINE_START_ACTIONS = {}
# 2026-10-03 "The Choosing Isn't": one sample per board beat. Slams and stamps are sampled at their contact (+0.35 s). Contacts at +0.2s, scale reveals and camera
# moves at +0.45s, settles after an overshoot (stamps, slams, the count landing) at +0.6s.
# 2026-10-05 "Every Door": one sample per board beat, DERIVED from the board so the names can't
# go stale (slug of the beat's own subject, with its id to keep it unique). Slams and stamps are
# sampled at their contact (+0.35 s), camera moves and reveals at +0.45 s, the rest at +0.2 s.
def _slug(text, n=36):
    import re as _re
    return _re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")[:n].strip("_")


def _derive_moves():
    # Machine pass 2026-12-08 (queue test-build-evidence-clock-needs-scratch): importing this
    # module in a fresh checkout, with no out/dispatch, errored the clock tests at collection.
    # No board means no moves; main() still opens the board itself and stops there in a run.
    path = os.path.join(OUT, "storyboard.json")
    if not os.path.exists(path):
        return []
    _b = json.load(open(path))
    out = []
    for beat in _b["beats"]:
        peak = 0.35 if beat["sfx"] in ("boom", "stamp", "clank", "thud") else 0.45 if beat["sfx"] in ("whoosh", "riser", "chain") else 0.2
        out.append((f"{_slug(beat['draw']['subject'])}_{beat['id']}", beat["id"], peak))
    return out


MOVES = _derive_moves()


def _spans(rows, film_end):
    """(id -> (start, end)) for beats or shots, whichever board schema wrote them.

    TWO SCHEMAS, ONE CLOCK (2026-09-19). `build_scenes.py` accepts a board whose `t` is a
    RANGE STRING ("0.000-1.188") and a board whose `t` is a bare float onset with the end
    implied by the next row. This file only ever understood the first, and on a float board
    it died inside a `dict.get` default, because Python evaluates that default eagerly and
    `0.0.split` is an AttributeError before the fallback can be chosen. A run cannot convene
    a panel without an evidence pack, so an unreadable board here is a dead run, and the
    schema the rest of the pipeline rendered from is not the wrong one.

    A float row's end is the next row's onset, and the last row's end is the film's end,
    which is the same arithmetic the board's own range strings encode.
    """
    def _on(r):
        v = r.get("at_s", r.get("start_s", r.get("t")))
        return float(v.split("-", 1)[0]) if isinstance(v, str) else float(v)

    out, ordered = {}, sorted(rows, key=_on)
    for i, row in enumerate(ordered):
        t = row.get("t")
        if isinstance(t, str) and "-" in t:
            lo, hi = map(float, t.split("-"))
        else:
            lo = _on(row)
            hi = _on(ordered[i + 1]) if i + 1 < len(ordered) else film_end
        out[row["id"]] = (lo, hi)
    return out


def conformed_moves(board, start, film_end):
    """Resolve named action samples and fail before writing a misleading pack."""
    run_date = MOVE_RUN_DATE
    if run_date is None:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from run_stamp import run_id
        run_date = run_id()
    if board.get("run_date") != run_date:
        raise ValueError("evidence move names belong to " + run_date + " (the stamped run), but "
                         "storyboard.json is for " + str(board.get("run_date")) + "; the board is stale")
    beats = {beat["id"]: beat for beat in board["beats"]}
    if (len(beats) != len(board["beats"]) or len(MOVES) != len(beats)
            or set(beats) != {beat for _, beat, _ in MOVES}
            or len({name for name, _, _ in MOVES}) != len(MOVES)):
        raise ValueError("evidence MOVES must cover every current board beat exactly once")
    beat_span = _spans(board["beats"], film_end)
    shot_span = _spans(board["shots"], film_end)
    shots = [(sid, lo, hi) for sid, (lo, hi) in shot_span.items()]
    covered, result, short = set(), [], []
    for name, beat_id, peak_after in MOVES:
        beat = beats[beat_id]
        # Both board schemas declare a VO clock. Do not silently disregard the
        # flat form and infer a plausible line from a stale absolute timestamp.
        anchor = beat.get("anchor")
        if anchor is None and ("vo_line" in beat or "offset" in beat):
            anchor = beat
        if anchor is not None:
            if "vo_line" not in anchor or "offset" not in anchor:
                raise ValueError(f"beat {beat_id} has an incomplete VO anchor")
            line, off = anchor["vo_line"], float(anchor["offset"])
            if line not in start:
                raise ValueError(f"beat {beat_id} references a missing aligned VO line")
            at = start[line] + off
            range_start = beat_span[beat_id][0]
            # an explicit `at_s` is the declared clock; the range start must agree with it too
            declared_at = float(beat["at_s"]) if "at_s" in beat else range_start
            if (abs(at - declared_at) > 1 / 30.0
                    or abs(at - range_start) > 1 / 30.0):
                raise ValueError(f"beat {beat_id} is not conformed to the current VO line clock")
        else:
            # Newer boards may persist either an explicit conformed `at_s` or the
            # documented `t` range alone. Use the range start as the action onset
            # when `at_s` is absent, matching build_scenes.py's board adapter.
            at = float(beat["at_s"]) if "at_s" in beat else beat_span[beat_id][0]
            prior = [idx for idx, line_start in start.items() if line_start <= at + 1 / 30.0]
            if not prior:
                raise ValueError(f"beat {beat_id} precedes the first aligned VO line")
            line = max(prior, key=lambda idx: start[idx])
            off = at - start[line]
        beat_start, beat_end = beat_span[beat_id]
        if beat_id in LINE_START_ACTIONS:
            if line != LINE_START_ACTIONS[beat_id]:
                raise ValueError(f"beat {beat_id} no longer matches its line-driven scene action")
            off, at = 0.0, start[line]
            beat_start = at
        centre = at + peak_after
        if not beat_start <= centre - 0.13 or centre + (8 / 30.0 - 0.13) > beat_end:
            # Name EVERY short beat with its arithmetic (machine pass 2026-10-23): 10-15, 10-17
            # twice and 10-22 each found one beat at a time, after a full render.
            need = peak_after + (8 / 30.0 - 0.13)
            short.append(f"beat {beat_id} ({name}) runs {beat_end - beat_start:.2f}s from "
                         f"{beat_start:.2f}s and its strip at +{peak_after:.2f}s needs "
                         f"{need:.2f}s after its onset")
            continue
        covered.update(sid for sid, left, right in shots if left <= centre < right)
        result.append((name, line, off + peak_after))
    if short:
        raise ValueError(f"{len(short)} beat(s) too short for their intended motion strip: "
                         + "; ".join(short) + ". Move the next beat's anchor later, merge the "
                         "two beats, or anchor this one a word earlier.")
    if covered != {sid for sid, _, _ in shots}:
        raise ValueError("evidence motion samples do not cover every current shot")
    return result


# A PHYSICAL ACTION GETS A STRIP ACROSS ITS WHOLE BEAT (machine pass 2026-11-27; queue:
# action-outside-strip-window). Every motion strip above is 8 CONSECUTIVE frames, 0.27 s, placed
# 0.2 to 0.45 s into its beat, and the engine stages a physical action later and longer than
# that. On 11-27 the S6 WORLD column slides for 20 frames and is shoved at +0.67 s, its strip
# covered +0.07 to +0.34 s, and seat 1 graded the shove absent on cuts 3 and 4 while it played
# in the film. So every beat whose draw.action names a physical verb, and runs ACTION_MIN_S or
# longer, ALSO gets an action strip: 8 frames spread evenly from its onset to its end (at most
# ACTION_MAX_S), named filmstrip_action_<slug>_<beat id>.jpg. The consecutive strips stay exactly
# as held_beat_check, figure_look_check and forest_look_check model them.
PHYSICAL = re.compile(
    r"\b(slid(?:e|es|ing)|shov(?:e|es|ed|ing)|push(?:es|ed|ing)?|pull(?:s|ed|ing)?|clack(?:s|ed)?|"
    r"slam(?:s|med)?|knock(?:s|ed)?|drop(?:s|ped)?|fall(?:s)?|tip(?:s|ped)?|topple(?:s|d)?|"
    r"rock(?:s|ed)?|sway(?:s|ed)?|swing(?:s)?|roll(?:s|ed)?|lift(?:s|ed)?|lean(?:s|ed)?|"
    r"wobble(?:s|d)?|bounce(?:s|d)?|stamp(?:s|ed)?|strike(?:s)?|struck|snap(?:s|ped)?|"
    r"pour(?:s|ed)?|rack(?:s|ed)?|hammer(?:s|ed)?|thump(?:s|ed)?|jolt(?:s|ed)?|shake(?:s)?|"
    r"spin(?:s)?|flip(?:s|ped)?|hop(?:s|ped)?|jump(?:s|ed)?|land(?:s|ed)?|touch(?:es|ed)?|"
    r"grab(?:s|bed)?|throw(?:s)?|toss(?:es|ed)?|kick(?:s|ed)?|crash(?:es|ed)?)\b", re.I)
ACTION_MIN_S = 0.9
ACTION_MAX_S = 2.4


def action_windows(board, film_end):
    """[(name, beat_id, t0, t1)] for every beat whose draw.action names a physical verb and runs
    ACTION_MIN_S or longer: the window an 8-frame action strip spreads across, inside the beat."""
    span = _spans(board["beats"], film_end)
    out = []
    for beat in board["beats"]:
        action = str((beat.get("draw") or {}).get("action") or "")
        lo, hi = span[beat["id"]]
        if not PHYSICAL.search(action) or hi - lo < ACTION_MIN_S:
            continue
        t0, t1 = lo + 2 / 30.0, min(hi - 2 / 30.0, lo + ACTION_MAX_S)
        out.append((f"action_{_slug(beat['draw'].get('subject', ''))}_{beat['id']}", beat["id"],
                    round(t0, 3), round(t1, 3)))
    return out


# THE CLAIMED FIX GETS ITS OWN FRAMES (machine pass 2026-12-22; queue: action-outside-strip-window,
# repeat 1). On 12-22 j1 and j3 could not verify round 4's change 8, the ? frost sparkle "at about
# 39.5 s", because no still or strip covered 39.5 s: the strips follow the board's beats, not the
# round's change list. So every moment changes.md names ("at 39.5 s", "at about 39.5 s", "from 31.30
# to 31.63 s", a range read at its middle) and every --also-at time gets a still and an 8-frame strip
# centred on it, named filmstrip_change_at_<t>s.jpg. A duration ("for about 0.37 s") is not a moment.
PANEL = os.path.join(REPO, "out", "panel")
_MOMENT = re.compile(r"\b(?:at|from)\s+(?:about\s+|around\s+|roughly\s+)?(\d{1,3}(?:\.\d{1,2})?)"
                     r"(?:\s*(?:to|-)\s*(\d{1,3}(?:\.\d{1,2})?))?\s*s\b")


def changed_moments(text):
    """Seconds from frame 0 for every moment a round's changes.md names, sorted and de-duplicated."""
    out = []
    for m in _MOMENT.finditer(text or ""):
        t = float(m.group(1)) if not m.group(2) else (float(m.group(1)) + float(m.group(2))) / 2
        if all(abs(t - u) > 0.15 for u in out):
            out.append(round(t, 2))
    return sorted(out)


def latest_changes(panel=PANEL):
    """(path, text) of the highest-numbered out/panel/round<n>/changes.md, or (None, '')."""
    best = None
    for p in glob.glob(os.path.join(panel, "round*", "changes.md")):
        m = re.search(r"round(\d+)", p)
        if m and (best is None or int(m.group(1)) > best[0]):
            best = (int(m.group(1)), p)
    if not best:
        return None, ""
    return best[1], open(best[1]).read()


def change_moves(times, start, film_end):
    """[(name, line, offset)] strip entries for changed moments, on the VO clock like every other move."""
    out = []
    for t in times:
        if not 0 < t < film_end:
            continue
        line = max((i for i, s in start.items() if s <= t), key=lambda i: start[i], default=None)
        if line is None:
            line = min(start, key=lambda i: start[i])
        out.append((f"change_at_{t:.2f}".replace(".", "p") + "s", line, round(t - start[line], 3)))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", default=os.path.join(OUT, "dispatch_master.mp4"))
    ap.add_argument("--frames", type=int, default=14)
    ap.add_argument("--check-plan", action="store_true",
                    help="resolve every motion strip against the board and VO clock, write nothing")
    ap.add_argument("--also-at", default="",
                    help="comma-separated seconds to photograph with a still and a strip, beside the "
                         "moments the newest out/panel/round<n>/changes.md names")
    ap.add_argument("--changes-plan", action="store_true",
                    help="print the changed moments this pack would photograph, write nothing")
    a = ap.parse_args()
    _cpath, _ctext = latest_changes()
    _also = [float(x) for x in a.also_at.split(",") if x.strip()]
    _moments = sorted(set(changed_moments(_ctext)) | {round(x, 2) for x in _also})
    if a.changes_plan:
        print(f"build_evidence --changes-plan: {os.path.relpath(_cpath, REPO) if _cpath else 'no changes.md'}"
              f"{', --also-at' if _also else ''}: " + (", ".join(f"{t:.2f}s" for t in _moments) or "none"))
        return

    lines = json.load(open(os.path.join(OUT, "vo_lines.json")))["lines"]
    start = {L["idx"]: L["start"] for L in lines}
    _board = json.load(open(os.path.join(OUT, "storyboard.json")))
    _p0 = json.load(open(os.path.join(OUT, "episode_props.json")))
    try:
        moves = conformed_moves(_board, start,
                                max(max(L["end"] for L in lines), _p0["total"] / 30.0))
    except ValueError as exc:
        sys.exit(f"build_evidence: {exc}")
    if a.check_plan:
        # make_cut.sh runs this BEFORE the render (machine pass 2026-10-23). Every input is the
        # board, vo_lines.json and episode_props.json, so a beat too short for its strip fails in
        # a second instead of after a 13 to 24 minute render and encode.
        print(f"build_evidence --check-plan: {len(moves)} motion strip(s) fit their beats and cover every shot")
        return
    # THE FILM, NOT THE NARRATION. `end` was the last VO line's end (122.84s), so the
    # contact sheet stopped there and never photographed the final 2.6 seconds — which is
    # exactly where the sign-off plate and the music credit live. Five judges across three
    # rounds wrote "no composer credit is verifiable / the sign-off falls outside the
    # sampled stills" and every one of them was right about the pack. Sample the whole film.
    import json as _j
    _props = _j.load(open(os.path.join(OUT, "episode_props.json")))
    end = max(max(L["end"] for L in lines), _props["total"] / 30.0)
    _cm = change_moves(_moments, start, end)
    if _cm:
        moves = list(moves) + _cm
        print(f"changed moments ({os.path.relpath(_cpath, REPO) if _cpath else 'none'}"
              f"{', --also-at' if _also else ''}): " + ", ".join(f"{t:.2f}s" for t in _moments))

    os.makedirs(EV, exist_ok=True)
    for f in glob.glob(os.path.join(EV, "*.jpg")):
        os.remove(f)

    # ---- FRESHNESS GATE (added 2026-08-07, after it cost a whole panel round) ----
    # The 2026-08-07 run rendered a fix pass, built the pack while the encode was still
    # running, and graded the PREVIOUS cut. motion.json came back byte-identical to the
    # prior round, three judges wrote "the claimed fix did not land", and the run nearly
    # spent a fourth render chasing a defect that was already fixed. Nothing objected,
    # because every artifact existed and only their ORDER was wrong.
    # A pack is evidence about a FILM. If the file it samples is older than the engine that
    # drew it, it is evidence about a different film, so refuse rather than mislead a panel.
    _eng = os.path.join(REPO, "video-engine", "src")
    _newest_src, _newest_p = 0.0, ""
    for _root, _dirs, _files in os.walk(_eng):
        for _f in _files:
            if _f.endswith((".tsx", ".ts")):
                _fp = os.path.join(_root, _f)
                _m = os.path.getmtime(_fp)
                if _m > _newest_src:
                    _newest_src, _newest_p = _m, _fp
    if not os.path.exists(a.video):
        sys.exit(f"build_evidence: {a.video} does not exist. Encode before building a pack.")
    _vid_m = os.path.getmtime(a.video)
    if _newest_src and _vid_m < _newest_src:
        sys.exit(
            "build_evidence: REFUSING TO BUILD A STALE PACK.\n"
            f"  video : {a.video}\n          modified {time.strftime('%H:%M:%S', time.localtime(_vid_m))}\n"
            f"  engine: {os.path.relpath(_newest_p, REPO)}\n          modified "
            f"{time.strftime('%H:%M:%S', time.localtime(_newest_src))}\n"
            "  The cut is OLDER than the engine that draws it, so this pack would describe a\n"
            "  film that no longer exists. Judges would report fixes as not landing and the\n"
            "  run would re-fix things that are already fixed. Re-render and re-encode first.\n"
            "  (Waiting on encode_deliverables.sh to FINISH is usually the missing step.)")

    from PIL import Image, ImageChops, ImageDraw

    # ---- contact sheet: an even sweep, PLUS every scene photographed once it has settled ----
    # An even sweep alone samples a 125s film every 9.3s, and on 2026-08-09 that stride landed
    # inside the NSF quote's typewriter reveal. All three judges read a half-typed line as a
    # truncated string, one of them raised it as a hard blocker, and the pack had no frame
    # between 41.8s and 51.0s to settle it with. The film was correct. The evidence was not.
    #
    # A stride can always straddle a reveal, so the fix is not a smaller stride, it is a sample
    # taken WHERE NOTHING IS STILL ANIMATING: near the end of each scene, after every type-on,
    # slide and spring in it has finished. That is the state the shot actually holds, and it is
    # the state a judge should be grading.
    _sweep = [round(end * (i + 0.5) / a.frames, 2) for i in range(a.frames)]
    _settle = []
    for _sc in _props.get("scenes", []):
        _s_end = (_sc["from"] + _sc["dur"]) / 30.0
        _t = round(min(end - 0.1, _s_end - 0.5), 2)      # half a second before the cut
        if _t > 0.2:
            _settle.append(_t)
    # dedupe against the sweep, since a sweep sample that already sits in a settled tail is fine
    times = sorted(set(_sweep) | {t for t in _settle if all(abs(t - s) > 0.6 for s in _sweep)}
                   | {round(t, 1) for t in _moments if 0 < t < end})
    print(f"contact sampling: {len(_sweep)} even + "
          f"{len(times) - len(_sweep)} scene-settle = {len(times)} frames")
    paths = []
    for t in times:
        p = os.path.join(EV, f"f{t:05.1f}.jpg")
        subprocess.run(["ffmpeg", "-y", "-ss", str(t), "-i", a.video, "-frames:v", "1",
                        "-q:v", "3", p, "-v", "error"], check=True)
        paths.append((t, p))
    ims = [(t, Image.open(p).convert("RGB")) for t, p in paths]
    w, h = ims[0][1].size
    tw, th = int(w * 0.32), int(h * 0.32)
    cols = 5
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 18)), "white")
    d = ImageDraw.Draw(sheet)
    for i, (t, im) in enumerate(ims):
        x, y = (i % cols) * tw, (i // cols) * (th + 18)
        sheet.paste(im.resize((tw, th)), (x, y))
        d.text((x + 4, y + th + 3), f"t={t:.1f}s", fill="black")
    sheet.save(os.path.join(EV, "contact_square.jpg"), quality=90)
    print(f"contact sheet: {len(ims)} frames across {end:.1f}s ->", sheet.size)

    # ---- the caption cue list, so caption claims are gradeable at all ----
    # A judge wrote "the pack carries no caption cue or word-timing file... I do not credit
    # a fix I cannot see", about a caption defect that WAS fixed. Stills sample 14 moments
    # out of ~125 seconds, so a caption defect between two samples is unfalsifiable in
    # either direction. The cue list is 6KB and makes every caption in the film checkable.
    # episode_props.json now carries cues in the ENGINE's shape, {t, d, text}, because
    # build_scenes converts at the boundary (2026-08-12: the props used to hand the engine
    # {start, end}, which its reader compares against undefined, and the film shipped with an
    # empty caption band for all 4602 frames). This reader still spoke the old shape and
    # died on KeyError. Accept either, and emit start/end here because that is what a human
    # grading a cue list wants to read.
    def _se(c):
        if "t" in c and "d" in c:
            return round(c["t"], 2), round(c["t"] + c["d"], 2)
        return round(c["start"], 2), round(c["end"], 2)

    _cues = [{"start": s, "end": e, "text": c["text"]}
             for c in _props.get("captions", []) for s, e in [_se(c)]]
    _j.dump({"note": "every open-caption cue in the delivered cut, in order, as built into "
                     "episode_props.json and rendered by the episode. Times are seconds from "
                     "the first frame. Grade caption text against THIS, not against the 14 "
                     "contact stills, which sample only a fraction of the runtime.",
             "count": len(_cues), "cues": _cues},
            open(os.path.join(EV, "caption_cues.json"), "w"), indent=1)
    print(f"caption cues: {len(_cues)} written to evidence")

    # ---- motion filmstrips, CENTRED ON THE REAL MOVE ----
    #
    # A STRIP THAT STRADDLES A CUT MEASURES THE CUT (2026-08-13). Two judges independently
    # worked this out from the pack and one put it plainly: "every strip reporting 42-67%
    # sits exactly on a storyboard shot boundary, so those numbers measure cuts and not
    # animation." They were right, and it is the worst kind of wrong, because motion.json's
    # own note tells a judge to read these figures BEFORE recording a beat as frozen. The
    # instrument was handing out 66.7% for a hard cut between two frozen tableaux and a judge
    # who trusted it would have scored motion that does not exist.
    #
    # The cause is arithmetic: many MOVES carry off=0.0, so the centre IS the line start, and
    # a line start is a shot boundary. An 8-frame window centred there is 4 frames of the
    # outgoing shot and 4 of the incoming one.
    #
    # So the window is now slid off the boundary into whichever shot the centre belongs to,
    # and every entry records whether it had to move. changed_pct now means WITHIN-SHOT
    # motion in every row, which is the only thing it was ever supposed to mean.
    bounds = []
    try:
        _sc = json.load(open(os.path.join(OUT, "episode_props.json"))).get("scenes") or []
        bounds = sorted({round(s["from"] / 30.0, 3) for s in _sc if s.get("from")})
    except Exception as _e:
        print(f"  (no scene boundaries available, strips not de-straddled: {_e})")

    WIN = 8 / 30.0
    motion = {}
    for name, line, off in moves:
        if line not in start:
            print(f"  SKIP {name}: vo line {line} missing")
            continue
        centre = start[line] + off
        t0 = max(0.0, centre - 0.13)          # 8 frames at 30fps spans ~0.27s
        straddled = next((b for b in bounds if t0 < b < t0 + WIN), None)
        if straddled is None:
            # A CUT IS NOT ALWAYS A SHOT BOUNDARY (2026-08-13, round 4). All three judges
            # caught the same row: filmstrip_pulse visibly cuts between frames 4 and 5 while
            # this file marked it straddled_cut false, because that cut is a BEAT change
            # inside S14 (the threshold card giving way to the plate) and the scene table
            # knows nothing about it. So the boundary list is not the authority any more --
            # the PIXELS are. Cut a cheap probe pair either side of each interior frame and
            # slide off whichever gap is a cut. Empirical beats declarative here, because the
            # thing being measured is exactly "did the picture change wholesale".
            probe = os.path.join(EV, f"_p_{name}_%d.jpg")
            subprocess.run(["ffmpeg", "-y", "-ss", f"{t0:.3f}", "-i", a.video, "-frames:v", "8",
                            "-fps_mode", "passthrough", "-q:v", "6", "-vf", "scale=120:-1", probe,
                            "-v", "error"], check=False)
            pg = sorted(glob.glob(os.path.join(EV, f"_p_{name}_*.jpg")),
                        key=lambda q: int(q.rsplit("_", 1)[1].split(".")[0]))
            ims = [Image.open(q).convert("L") for q in pg]
            for k in range(len(ims) - 1):
                d = ImageChops.difference(ims[k], ims[k + 1]).histogram()
                px = ims[k].size[0] * ims[k].size[1]
                if 100.0 * sum(d[40:]) / px > 22.0:          # a wholesale picture change
                    straddled = t0 + (k + 1) / 30.0
                    break
            for q in pg:
                os.remove(q)
        if straddled is not None:
            # keep the shot the CENTRE belongs to, and sit clear of the cut by one frame
            # EPSILON, and it is not a nicety (2026-08-13, round 5). A beat whose centre IS the
            # cut -- every strip with off=0.0 -- compares equal, and float representation decided
            # which way it fell. On this run centre and cut were both 115.76 and it slid BACKWARD,
            # so the button strip showed only the OUTGOING shot and a judge correctly reported
            # "the plate has not returned" for a beat where the plate returns exactly on its line.
            # A tie must resolve FORWARD, into the shot the beat is about.
            t0 = (straddled + 1 / 30.0 if centre >= straddled - 1e-6
                  else max(0.0, straddled - WIN - 1 / 30.0))
            print(f"  filmstrip {name}: window straddled the cut at {straddled:.2f}s, "
                  f"slid to {t0:.2f}s so the measurement is within-shot")
        subprocess.run(["ffmpeg", "-y", "-ss", f"{t0:.3f}", "-i", a.video, "-frames:v", "8",
                        "-fps_mode", "passthrough", "-q:v", "3",
                        os.path.join(EV, f"s_{name}_%d.jpg"), "-v", "error"], check=True)
        g = sorted(glob.glob(os.path.join(EV, f"s_{name}_*.jpg")),
                   key=lambda q: int(q.rsplit("_", 1)[1].split(".")[0]))
        xs = [Image.open(q).convert("RGB") for q in g]

        # ------------------------------------------------------------------
        # MEASURE THE MOTION AND PRINT IT ON THE STRIP.
        #
        # Added 2026-08-05 after this cost FOUR panel rounds. Judges kept
        # reporting a beat as frozen while a pixel diff of the very frames the
        # strip is cut from showed 13.9 percent of the frame changing by more
        # than 12/255, with a max delta of 221. Two judges saw the motion and
        # two did not, on the same JPEG.
        #
        # Both readings were honest. The strip downscaled each 1080x1920 frame
        # to 22 percent, and a soft shadow raking across cream stock simply does
        # not survive that. The film was fine and the EVIDENCE was lying, which
        # is the same class as the stale-frame and wrong-anchor bugs above: an
        # artifact that looked plausible and misrepresented the film.
        #
        # So the panel now gets the number alongside their eyes. "I cannot see
        # it" and "it is not there" are different findings and a judge should
        # not have to guess which one they are making.
        # ------------------------------------------------------------------
        d = ImageChops.difference(xs[0].convert("L"), xs[-1].convert("L"))
        hist = d.histogram()
        px = xs[0].size[0] * xs[0].size[1]
        changed = 100.0 * sum(hist[12:]) / px
        peak = max((i for i, c in enumerate(hist) if c), default=0)
        motion[name] = {"centre_s": round(centre, 2), "changed_pct": round(changed, 1),
                        "peak_delta": peak, "window_start_s": round(t0, 2),
                        "straddled_cut": straddled is not None,
                        "within_shot": True}

        t2, h2 = int(w * 0.34), int(h * 0.34)
        st = Image.new("RGB", (len(xs) * t2, h2 + 34), "white")
        for i, im in enumerate(xs):
            st.paste(im.resize((t2, h2)), (i * t2, 34))
        dr = ImageDraw.Draw(st)
        dr.text((8, 9), f"{name}  centred {centre:.2f}s   "
                        f"frame 1 vs frame 8: {changed:.1f}% of pixels changed "
                        f"(peak delta {peak}/255)  <- MEASURED, not asserted",
                fill="black")
        st.save(os.path.join(EV, f"filmstrip_{name}.jpg"), quality=92)
        for q in g:
            os.remove(q)
        print(f"  filmstrip {name}: vo line {line} +{off}s -> centred {centre:.2f}s, "
              f"strip starts {t0:.2f}s, motion {changed:.1f}% peak {peak}")

    for name, bid, t0, t1 in action_windows(_board, end):
        step = max(1, int(round((t1 - t0) * 30 / 7)))
        subprocess.run(["ffmpeg", "-y", "-ss", f"{t0:.3f}", "-i", a.video, "-t", f"{t1 - t0 + 0.1:.3f}",
                        "-vf", f"select='not(mod(n\\,{step}))'", "-fps_mode", "passthrough",
                        "-frames:v", "8", "-q:v", "3", os.path.join(EV, f"s_{name}_%d.jpg"), "-v", "error"],
                       check=True)
        g = sorted(glob.glob(os.path.join(EV, f"s_{name}_*.jpg")),
                   key=lambda q: int(q.rsplit("_", 1)[1].split(".")[0]))
        if len(g) < 2:
            for q in g:
                os.remove(q)
            print(f"  action strip {name}: under two frames decoded in {t0:.2f}-{t1:.2f}s, skipped")
            continue
        xs = [Image.open(q).convert("RGB") for q in g]
        d = ImageChops.difference(xs[0].convert("L"), xs[-1].convert("L"))
        hist = d.histogram()
        changed = 100.0 * sum(hist[12:]) / (xs[0].size[0] * xs[0].size[1])
        peak = max((i for i, c in enumerate(hist) if c), default=0)
        span_s = (len(xs) - 1) * step / 30.0
        motion[name] = {"centre_s": round(t0 + span_s / 2, 2), "changed_pct": round(changed, 1),
                        "peak_delta": peak, "window_start_s": round(t0, 2),
                        "window_end_s": round(t0 + span_s, 2), "frame_step": step,
                        "action_strip": True, "straddled_cut": False, "within_shot": True}
        t2, h2 = int(w * 0.34), int(h * 0.34)
        st = Image.new("RGB", (len(xs) * t2, h2 + 34), "white")
        for i, im in enumerate(xs):
            st.paste(im.resize((t2, h2)), (i * t2, 34))
        ImageDraw.Draw(st).text(
            (8, 9), f"{name}  ACTION STRIP {t0:.2f}s to {t0 + span_s:.2f}s, every {step} frames, the "
                    f"whole beat  frame 1 vs last: {changed:.1f}% changed (peak {peak}/255)", fill="black")
        st.save(os.path.join(EV, f"filmstrip_{name}.jpg"), quality=92)
        for q in g:
            os.remove(q)
        print(f"  action strip {name}: {t0:.2f}-{t0 + span_s:.2f}s every {step} frames, motion {changed:.1f}%")

    json.dump({"note": "frame 1 vs frame 8 of each filmstrip window, measured on the "
                       "delivered cut. changed_pct is the share of pixels differing by "
                       "more than 12/255. A judge who cannot SEE motion in a strip should "
                       "read this before recording that the beat is frozen. EVERY WINDOW "
                       "HERE IS WITHIN A SINGLE SHOT: any window that straddled a cut has "
                       "been slid clear of it and is marked straddled_cut, because a strip "
                       "spanning a cut measures the cut and reports it as animation. Before "
                       "2026-08-13 it did not do this, and the large figures in older packs "
                       "are shot changes, not motion. Cross-check against "
                       "motion_registered.json, which solves the camera out per shot.",
               "strips": motion},
              open(os.path.join(EV, "motion.json"), "w"), indent=2)
    print("  motion.json written:", {k: v["changed_pct"] for k, v in motion.items()})

    import subprocess as _sp
    # SAMPLE THE CREDITS CARD (2026-08-12, panel round 6). The still sampler walks the VO's
    # named moves, and the credits sit AFTER the last word, so it never sampled them. Three
    # judges in one round reported the CC BY 4.0 music credit as unverifiable or absent and
    # docked Sound for it; the card was on screen the whole time, at 127.5s, and the pack
    # simply stopped at 125.0. Attribution is a licence condition, so "the evidence cannot
    # show it" is not an acceptable resting place. Grab a frame from the last two seconds.
    try:
        _dur = float(_sp.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "csv=p=0", a.video], capture_output=True,
                             text=True).stdout.strip())
        _t = max(0.0, _dur - 2.0)
        _sp.run(["ffmpeg", "-v", "error", "-ss", f"{_t:.2f}", "-i", a.video, "-vframes", "1",
                 "-q:v", "3", "-y", os.path.join(EV, f"f{_t:05.1f}.jpg")],
                capture_output=True, text=True)
        print(f"  credits card sampled at {_t:.1f}s")
    except Exception as _e:
        print(f"  !! could not sample the credits card: {_e}")

    # THE AUDIO REPORT IS PART OF THE PACK, SO THIS BUILDS IT (2026-08-12).
    # It used to be whatever audio_report.py last happened to write, whenever that was. On
    # this run the pack shipped a report describing a 153.5s cut to a panel grading a 119.57s
    # one: last_word_ends_s 150.94 and gap entries at 129.52s and 134.98s, both past the end
    # of the film, with loudness figures a full 0.65 LU off the delivered master. All three
    # judges spotted it and one filed it as an evidence-hygiene flag, which is a judge's
    # attention spent on our filing rather than on the film.
    #
    # Every other artifact in this directory is rebuilt from the delivered bytes each time.
    # This one was the exception purely because it lived in a different script, so run that
    # script here. A stale number in an evidence pack is worse than a missing one: a missing
    # file is obviously missing, and a stale file is quietly believed.
    _ar = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio_report.py")
    _r = _sp.run([sys.executable, _ar], capture_output=True, text=True)
    if _r.returncode == 0:
        print("  audio_report.json rebuilt from the delivered cut")
    else:
        # Loud, and not fatal: the rest of the pack is still worth having, but nobody should
        # be able to read past this and assume the report describes this film.
        print("  !! audio_report.json COULD NOT BE REBUILT and may describe a different cut:")
        print("     " + (_r.stderr or _r.stdout).strip()[-300:])

    n = write_index(EV, _board, end)
    print(f"  INDEX.txt: {n} files listed for the panel and the editor")


# THE PACK HAS AN INDEX (machine pass 2026-10-21). The editor agent has only Read, and the panel
# seats are briefed with a directory, so on 10-17 the editor could not confirm 3 of 5 claimed
# fixes and on 10-18 all three seats guessed still names and scored Motion in round 1 without
# opening a filmstrip. A judge who cannot list the directory needs the list written down: every
# file, its timecode, and the shot and beat it photographs. Written LAST, so it lists what exists.
NOTES = {
    "contact_square.jpg": "contact sheet, every still below at a third of full size",
    "caption_cues.json": "every open-caption cue in the delivered cut, start/end/text",
    "motion.json": "measured frame 1 vs frame 8 change for every filmstrip, read before calling a beat frozen",
    "motion_registered.json": "the same with the camera solved out per shot",
    "audio_report.json": "loudness, true peak, LRA and VO gaps of the delivered mix",
}


def write_index(ev, board, film_end):
    """Write ev/INDEX.txt naming every file in the pack; return how many it listed."""
    beat_span = _spans(board["beats"], film_end)
    shot_span = _spans(board["shots"], film_end)
    subj = {b["id"]: b.get("draw", {}).get("subject", "") for b in board["beats"]}

    def where(t):
        sh = next((s for s, (lo, hi) in shot_span.items() if lo <= t < hi), None)
        bt = max((b for b, (lo, _) in beat_span.items() if lo <= t + 1e-6),
                 key=lambda b: beat_span[b][0], default=None)
        return (f"shot {sh}" if sh is not None else "after the last shot (credits)",
                f"beat {bt} ({subj.get(bt, '')})" if bt is not None and sh is not None else "")

    try:
        motion = json.load(open(os.path.join(ev, "motion.json"))).get("strips", {})
    except (OSError, ValueError):
        motion = {}
    stills, strips, notes = [], [], []
    for f in sorted(os.listdir(ev)):
        p = os.path.join(ev, f)
        if f == "INDEX.txt" or f.startswith("_") or not os.path.isfile(p):
            continue
        m = re.fullmatch(r"f(\d+(?:\.\d+)?)\.jpg", f)
        if m:
            t = float(m.group(1))
            sh, bt = where(t)
            stills.append((t, f"{f:<44} still  t={t:6.1f}s  {sh}  {bt}".rstrip()))
            continue
        m = re.fullmatch(r"filmstrip_(.+)\.jpg", f)
        if m:
            name = m.group(1)
            row = motion.get(name, {})
            c = row.get("centre_s")
            bid = name.rsplit("_", 1)[-1]
            bid = int(bid) if bid.isdigit() else None
            sh, _ = where(c) if c is not None else ("shot ?", "")
            pct = f"  changed {row['changed_pct']}%" if "changed_pct" in row else ""
            cs = f"centre {c:6.2f}s" if c is not None else "centre ?"
            what = (f"beat {bid} ({subj.get(bid, '')})" if bid is not None or not name.startswith("change_at_")
                    else "a moment the round's changes.md names")
            strips.append((c if c is not None else 1e9,
                           f"{f:<44} strip  {cs}  {sh}  {what}{pct}"))
            continue
        notes.append(f"{f:<44} {NOTES.get(f, 'pack file')}")
    lines = ["# out/evidence/INDEX.txt, written by scripts/build_evidence.py from the files on disk.",
             "# Open files by these exact names; never guess a name. Times are seconds from frame 0.",
             "", "## Reference files", *notes,
             "", f"## Stills ({len(stills)}), in time order", *[s for _, s in sorted(stills)],
             "", f"## Motion filmstrips ({len(strips)}), 8 frames each, in time order",
             *[s for _, s in sorted(strips)], ""]
    with open(os.path.join(ev, "INDEX.txt"), "w") as fh:
        fh.write("\n".join(lines))
    return len(stills) + len(strips) + len(notes)


def _self_test():
    import tempfile
    board = {"shots": [{"id": 1, "t": "0.000-5.000"}, {"id": 2, "t": "5.000-9.000"}],
             "beats": [{"id": 1, "t": "0.000-2.000", "draw": {"subject": "calf"}},
                       {"id": 2, "t": "2.000-5.000", "draw": {"subject": "frame"}},
                       {"id": 3, "t": "5.000-9.000", "draw": {"subject": "plane"}}]}
    with tempfile.TemporaryDirectory() as d:
        for f in ("f001.0.jpg", "f006.5.jpg", "f009.6.jpg", "filmstrip_frame_2.jpg",
                  "contact_square.jpg", "_p_tmp_1.jpg"):
            open(os.path.join(d, f), "w").close()
        json.dump({"strips": {"frame_2": {"centre_s": 2.2, "changed_pct": 4.1}}},
                  open(os.path.join(d, "motion.json"), "w"))
        n = write_index(d, board, 10.0)
        txt = open(os.path.join(d, "INDEX.txt")).read()
    checks = [
        (n == 6, "lists every pack file and skips probe scratch (6)"),
        ("f001.0.jpg" in txt and "shot 1  beat 1 (calf)" in txt, "a still names its shot and beat"),
        ("f006.5.jpg" in txt and "shot 2  beat 3 (plane)" in txt, "a later still lands in its own shot"),
        ("after the last shot (credits)" in txt, "a still past the board is the credits"),
        ("centre   2.20s  shot 1  beat 2 (frame)  changed 4.1%" in txt, "a strip carries centre, beat and motion"),
        ("_p_tmp" not in txt, "probe scratch is not listed"),
    ]
    ab = {"beats": [{"id": 1, "t": "0.000-1.500", "draw": {"subject": "WORLD column", "action": "slides in beside Alaska's"}},
                    {"id": 2, "t": "1.500-2.000", "draw": {"subject": "plank", "action": "drops"}},
                    {"id": 3, "t": "2.000-6.000", "draw": {"subject": "seal", "action": "glows amber"}},
                    {"id": 4, "t": "6.000-9.500", "draw": {"subject": "two columns", "action": "touch shoulders and rock"}}]}
    aw = action_windows(ab, 10.0)
    checks += [
        ([x[1] for x in aw] == [1, 4], "action strips go to physical beats of 0.9 s or more only"),
        (aw and aw[0][0] == "action_world_column_1", "an action strip is named for its beat id"),
        (aw and abs(aw[0][2] - 2 / 30.0) < 1e-3 and abs(aw[0][3] - (1.5 - 2 / 30.0)) < 1e-3,
         "an action window spans its beat, inset two frames"),
        (len(aw) == 2 and abs(aw[1][3] - (6.0 + ACTION_MAX_S)) < 1e-3, "a long beat's window stops at ACTION_MAX_S"),
    ]
    ch = ("1. S2: the sticker touches the cabinet for about 0.37 s (peel starts k8+3).\n"
          "8. S5: the ? frost-sparkles once at about 39.5 s on 'isn't measured yet'.\n"
          "9. Audio: the bed takes a 0.1 gain from 31.30 to 31.63 s (the 0.35 s before the slam), "
          "the dip at 40.22 s is untouched; swing cut to 3.5 degrees.")
    cm = changed_moments(ch)
    cmv = change_moves(cm, {0: 0.0, 1: 30.0, 2: 39.0}, 45.0)
    checks += [
        (cm == [31.46, 39.5, 40.22], "changes.md moments: 'at about', a range at its middle, 'at'; never a duration"),
        ([m[0] for m in cmv] == ["change_at_31p46s", "change_at_39p50s", "change_at_40p22s"]
         and cmv[1][1:] == (2, 0.5), "a changed moment becomes a strip on the VO clock, named by its time"),
        (change_moves([50.0], {0: 0.0}, 45.0) == [], "a moment past the film is dropped"),
    ]
    with tempfile.TemporaryDirectory() as d:
        open(os.path.join(d, "filmstrip_change_at_39p50s.jpg"), "w").close()
        json.dump({"strips": {"change_at_39p50s": {"centre_s": 39.5, "changed_pct": 2.0}}},
                  open(os.path.join(d, "motion.json"), "w"))
        write_index(d, {"shots": [{"id": 1, "t": "0.000-45.000"}], "beats": [{"id": 1, "t": "0.000-45.000"}]}, 45.0)
        checks.append(("a moment the round's changes.md names" in open(os.path.join(d, "INDEX.txt")).read(),
                       "the index names a change strip as a changed moment, not a beat"))
    for ok, what in checks:
        print(f"  [{'x' if ok else ' '}] {what}")
    ok = all(c for c, _ in checks)
    print("SELF-TEST", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        sys.exit(_self_test())
    if "--index-only" in sys.argv:
        # Rebuild INDEX.txt for the pack already on disk, without re-sampling the cut.
        _b = json.load(open(os.path.join(OUT, "storyboard.json")))
        _p = json.load(open(os.path.join(OUT, "episode_props.json")))
        print("INDEX.txt:", write_index(EV, _b, _p["total"] / 30.0), "files")
        sys.exit(0)
    main()
