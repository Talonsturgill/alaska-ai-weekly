#!/usr/bin/env python3
"""episode_props.json must be built from the CURRENT board, VO clock and beat-id map. SOURCE GATE.

WHY THIS EXISTS (machine pass 2026-11-29, queue stale-props-after-board-gen). Ep1129 cut 2 rendered
with an episode_props.json written at 05:48 while storyboard.json and Ep1129Ids.ts were regenerated
at 06:07. The board had gained a beat, so board_1129.py renumbered every later beat in time order and
rewrote the IDS map, but the props still carried the old 41 beat clock. The episode looks a beat up as
`beats.find((y) => y.id === IDS[key])`, so from beat 19 on every lookup landed one beat off and the
F1 dial read about 0.7 for 0.36. Seat 1 and the editor both called it a hard blocker, a whole graded
cut was spent on it, and every source gate passed, because each one reads the props it is handed and
none asked whether those props belonged to the board on disk.

So this compares CONTENT, not file times (a fresh clone stamps every file with one mtime):
  - props.beats against the board's beats, id, start and annotation, the exact rows build_scenes writes
  - props.lines against vo_lines.json's line starts
  - the props scene count against the board's shot count
  - each board shot's declared start (start_s, else the first number of `t`) against the frame the
    engine cuts on, props.scenes[i].from (weekly pass 2026-12-30, queue plate-dwell-measured-on-
    engine-cut and evidence-labels-by-board-shot-clock). The engine cuts on the shot's vo_line start
    plus cut_offset_s, and a board gen that dates a shot from its first beat put 12-29's S5 at 26.75 s
    against a 25.40 s cut: the S4 tag dwell was planned at 2.9 s and played 1.5, all three seats named
    it, and the evidence INDEX labelled shots off the board clock. 12-24 shipped four shots 1.1 to
    3.5 s off. A shot more than CLOCK_TOL_S off FAILS, so every board-clock reader reads the picture.
  - the episode's generated Ids map, when it imports one: each board beat's authoring `key` must map to
    that beat's id, and every id the map names must exist in props.beats
Any mismatch FAILS with the remedy: rerun `python3 scripts/build_scenes.py` after every board gen.

    python3 scripts/props_fresh_check.py [--out DIR] [--episode Ep.tsx]
    python3 scripts/props_fresh_check.py --self-test
Exit 0 fresh, 1 stale, 2 nothing to read.
"""
import glob
import json
import os
import re
import shutil
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SRC = os.path.join(REPO, "video-engine", "src")
REMEDY = ("rerun `python3 scripts/build_scenes.py` (it rebuilds episode_props.json and shots.json from "
          "the current storyboard.json and vo_lines.json); do it after EVERY board gen or conform")
CLOCK_TOL_S = 0.1   # three frames; build_scenes rounds a cut to the nearest frame (0.017 s)
CLOCK_REMEDY = ("set each named shot's start_s and `t` to the engine cut (its vo_line start plus "
                "cut_offset_s, the frame build_scenes writes), or move the shot's vo_line, then rerun "
                "build_scenes; the plate dwell, loop spans and evidence labels all read the board clock")
IMPORT_IDS = re.compile(r"import\s*\{\s*IDS\s*\}\s*from\s*'\./(\w+)'")
IDS_BODY = re.compile(r"IDS\s*:\s*Record<[^>]*>\s*=\s*(\{.*?\})\s*;", re.S)


def _beat_start(b):
    """build_scenes._beat_start: at_s, else the first number of the timed `t` range."""
    if b.get("at_s") is not None:
        return float(b["at_s"])
    m = re.search(r"\d+(?:\.\d+)?", str(b.get("t", "0")).lower().replace(" to ", "-"))
    return float(m.group(0)) if m else None


def read_ids(episode):
    """The episode's generated IDS map {authoring key: beat id}, or None when it imports none."""
    if not episode or not os.path.exists(episode):
        return None, None
    m = IMPORT_IDS.search(open(episode).read())
    if not m:
        return None, None
    path = os.path.join(os.path.dirname(episode), m.group(1) + ".ts")
    if not os.path.exists(path):
        return path, {}
    body = IDS_BODY.search(open(path).read())
    if not body:
        return path, {}
    return path, {int(k): int(v) for k, v in json.loads(body.group(1)).items()}


def analyze(out_dir, episode=None):
    """[problem, ...] naming every way the props disagree with the board, VO clock or Ids map."""
    def load(name):
        return json.load(open(os.path.join(out_dir, name)))
    props, board, vo = load("episode_props.json"), load("storyboard.json"), load("vo_lines.json")
    probs = []
    want = [(b["id"], _beat_start(b), (b.get("draw") or {}).get("annotation")) for b in board.get("beats", [])]
    have = [(b.get("id"), b.get("at"), b.get("label")) for b in props.get("beats") or []]
    if len(want) != len(have):
        probs.append(f"props carry {len(have)} beats, the board has {len(want)}")
    for w, h in zip(want, have):
        if (w[0] != h[0] or w[2] != h[2] or w[1] is None or h[1] is None
                or abs(float(w[1]) - float(h[1])) > 0.002):
            probs.append(f"first differing beat: board {w} vs props {h}")
            break
    lines = [round(L["start"], 3) for L in sorted(vo["lines"], key=lambda x: x["idx"])]
    plines = props.get("lines") or []
    if len(lines) != len(plines) or any(abs(a - b) > 0.002 for a, b in zip(lines, plines)):
        bad = next((i for i, (a, b) in enumerate(zip(lines, plines)) if abs(a - b) > 0.002), None)
        probs.append(f"props carry {len(plines)} VO line starts against vo_lines.json's {len(lines)}"
                     + (f" (first differs at line {bad}: {plines[bad]} vs {lines[bad]})" if bad is not None else ""))
    shots = board.get("shots") or []
    if len(props.get("scenes") or []) != len(shots):
        probs.append(f"props carry {len(props.get('scenes') or [])} scenes, the board has {len(shots)} shots")
    for shot, scene in zip(shots, props.get("scenes") or []):
        declared = _beat_start({"at_s": shot.get("start_s"), "t": shot.get("t", "")}) \
            if (shot.get("start_s") is not None or shot.get("t")) else None
        if declared is None or not isinstance(scene.get("from"), (int, float)):
            continue
        cut = scene["from"] / 30.0
        if abs(declared - cut) > CLOCK_TOL_S:
            probs.append(f"board clock: S{shot.get('id')} starts at {declared:.2f} s on the board but the "
                         f"engine cuts at {cut:.2f} s (vo_line {shot.get('vo_line')}); {CLOCK_REMEDY}")
    ids_path, ids = read_ids(episode)
    if ids_path is not None:
        rel = os.path.relpath(ids_path, REPO)
        if not ids:
            probs.append(f"{rel} is missing or carries no IDS map the episode imports")
        else:
            pids = {b.get("id") for b in props.get("beats") or []}
            off = [(b["key"], ids.get(int(b["key"])), b["id"]) for b in board.get("beats", [])
                   if b.get("key") is not None and ids.get(int(b["key"])) != b["id"]]
            if off:
                probs.append(f"{rel} maps {len(off)} authoring key(s) to a different beat than the board "
                             f"(key, map, board): {off[:4]}")
            gone = sorted(v for v in ids.values() if v not in pids)
            if gone:
                probs.append(f"{rel} names beat id(s) {gone[:6]} that props.beats does not carry")
    return probs


def default_episode():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    try:
        from caption_band_check import default_targets
        t = default_targets()
        return t[0] if t else None
    except Exception:
        found = sorted(glob.glob(os.path.join(SRC, "Ep[0-9][0-9][0-9][0-9].tsx")))
        return found[-1] if found else None


def _self_test():
    """The 11-29 shape on a synthetic board: a beat added, the board renumbered, props left stale."""
    bad = []
    tmp = tempfile.mkdtemp(prefix="props_fresh_")
    try:
        def board_for(keys_at):
            order = sorted(keys_at, key=lambda ka: (ka[1], ka[0]))
            ids = {k: r for r, (k, _) in enumerate(order, 1)}
            beats = [{"id": ids[k], "key": k, "at_s": at, "draw": {"annotation": f"B{k}"}} for k, at in order]
            return ({"shots": [{"id": "S1"}, {"id": "S2"}], "beats": beats}, ids)

        def props_for(board, lines):
            return {"scenes": [{"from": 0, "dur": 10}, {"from": 10, "dur": 10}], "lines": lines,
                    "beats": [{"id": b["id"], "at": b["at_s"], "label": b["draw"]["annotation"]}
                              for b in board["beats"]]}

        vo = {"lines": [{"idx": 0, "start": 0.0}, {"idx": 1, "start": 5.5}]}
        old_board, old_ids = board_for([(1, 0.0), (2, 4.0), (3, 8.0)])
        new_board, new_ids = board_for([(1, 0.0), (2, 4.0), (3, 8.0), (4, 6.0)])   # key 4 lands third
        ep = os.path.join(tmp, "Ep9999.tsx")
        open(ep, "w").write("import {IDS} from './Ep9999Ids';\n")

        def write(board, ids, props):
            json.dump(board, open(os.path.join(tmp, "storyboard.json"), "w"))
            json.dump(props, open(os.path.join(tmp, "episode_props.json"), "w"))
            json.dump(vo, open(os.path.join(tmp, "vo_lines.json"), "w"))
            open(os.path.join(tmp, "Ep9999Ids.ts"), "w").write(
                "export const IDS: Record<number, number> = "
                + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")

        write(new_board, new_ids, props_for(new_board, [0.0, 5.5]))
        if analyze(tmp, ep):
            bad.append(f"fresh props were flagged: {analyze(tmp, ep)}")
        write(new_board, new_ids, props_for(old_board, [0.0, 5.5]))      # the 11-29 cut-2 shape
        got = analyze(tmp, ep)
        if not any("3 beats" in p for p in got) or not any("does not carry" in p for p in got):
            bad.append(f"the 11-29 stale-props shape was not named (beat count and missing id): {got}")
        write(new_board, old_ids, props_for(new_board, [0.0, 5.5]))      # a board gen without the Ids write
        if not any("maps" in p for p in analyze(tmp, ep)):
            bad.append(f"a stale Ids map was not named: {analyze(tmp, ep)}")
        write(new_board, new_ids, props_for(new_board, [0.0, 5.9]))      # a re-voice without build_scenes
        if not any("VO line starts" in p for p in analyze(tmp, ep)):
            bad.append(f"a re-voiced clock was not named: {analyze(tmp, ep)}")
        moved = props_for(new_board, [0.0, 5.5])
        moved["beats"][1]["at"] = 4.5                                     # a conform moved one beat
        write(new_board, new_ids, moved)
        if not any("first differing beat" in p for p in analyze(tmp, ep)):
            bad.append(f"a moved beat time was not named: {analyze(tmp, ep)}")
        clocked = json.loads(json.dumps(new_board))                      # the 12-29 shot clock
        clocked["shots"] = [{"id": 1, "start_s": 0.0, "t": "0.000-6.000"},
                            {"id": 2, "start_s": 6.0, "t": "6.000-12.000"}]
        cprops = props_for(new_board, [0.0, 5.5])
        cprops["scenes"] = [{"from": 0, "dur": 165}, {"from": 165, "dur": 200}]   # cut at 5.50 s
        write(clocked, new_ids, cprops)
        if not any("board clock: S2" in p for p in analyze(tmp, ep)):
            bad.append(f"a board shot 0.5 s off the engine cut was not named: {analyze(tmp, ep)}")
        clocked["shots"][1] = {"id": 2, "t": "5.520-12.000"}                # inside tolerance, `t` only
        write(clocked, new_ids, cprops)
        if any("board clock" in p for p in analyze(tmp, ep)):
            bad.append(f"a board shot within a frame of the cut was flagged: {analyze(tmp, ep)}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    for b in bad:
        print("  FAIL " + b)
    print("props_fresh_check self-test:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if "--self-test" in argv:
        return _self_test()
    out_dir = os.path.join(REPO, "out", "dispatch")
    episode = None
    if "--out" in argv:
        out_dir = argv[argv.index("--out") + 1]
    if "--episode" in argv:
        episode = argv[argv.index("--episode") + 1]
    else:
        episode = default_episode()
    need = [n for n in ("episode_props.json", "storyboard.json", "vo_lines.json")
            if not os.path.exists(os.path.join(out_dir, n))]
    if need:
        print(f"props_fresh_check: nothing to read, missing {need} in {out_dir}")
        return 2
    probs = analyze(out_dir, episode)
    ep = os.path.relpath(episode, REPO) if episode else "no episode"
    if probs:
        for p in probs:
            print(f"  FAIL  {p}")
        if all(p.startswith("board clock:") for p in probs):
            print(f"FAIL [props_fresh_check] the board's shot clock is not the engine's ({ep}). {CLOCK_REMEDY}")
        else:
            print(f"FAIL [props_fresh_check] episode_props.json is stale against the board ({ep}). {REMEDY}")
        return 1
    print(f"PASS [props_fresh_check] props match the board's beats, VO clock, shots and Ids map ({ep})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
