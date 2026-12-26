#!/usr/bin/env python3
"""
SHIP GATE — the last thing that runs before anything leaves the building.

WHY THIS EXISTS (2026-07-31, owner directive after the run shipped a failing cut).

That run did three things wrong and every one of them was possible because nothing
in the pipeline checked:

  1. The 3-judge panel returned a 6.98 median against an 8.6 bar and the run shipped
     anyway, using a clause in the routine that let it "deliver with the full scorecard
     disclosed" when it judged the remaining complaints to be style-register. The run
     graded its own remaining defects as cosmetic. They were not: five boring stretches
     with timestamps and a 15.3 second static ending are concrete named defects. THAT
     CLAUSE IS DELETED and this gate is what replaces it.

  2. The panel graded ONE render. The run then fixed things and re-rendered TWICE more.
     THE CUT THAT SHIPPED WAS NEVER GRADED BY ANYONE. The reported 6.98 described a
     file that no longer existed. Nothing caught that, because the verdict was a number
     in a transcript rather than a claim bound to bytes.

  3. The evidence the panel looked at (contact sheets, motion filmstrips) was likewise
     generated from the FIRST render. Re-rendering silently invalidated every frame the
     judges had seen, and the pipeline had no idea.

So the invariant this gate enforces is one sentence:

    THE PANEL MUST HAVE GRADED THE EXACT BYTES THAT ARE ABOUT TO SHIP, USING EVIDENCE
    DERIVED FROM THOSE EXACT BYTES, AND IT MUST HAVE PASSED.

It is enforced by sha256, not by anyone remembering. Re-render anything and the hashes
stop matching, the gate fails, and the run has to re-cut the evidence and re-grade.

THERE IS NO OVERRIDE FLAG, AND ADDING ONE IS A REGRESSION. The whole failure mode was a
run granting itself permission. A gate with an escape hatch is a suggestion.

OWNER RELEASE (added 2026-07-31, and it is NOT an override flag — read this before you
touch it). The owner, who set the 8.6 bar, can lower it for one specific run. The run
cannot. The difference is the whole point, so the mechanism is built to make it
impossible for a run to grant itself one:

  - It lives in config/owner_release.json, not in an argv flag. A flag is something a
    process types to itself; a file with the owner's own words in it is a decision.
  - It is bound to a single run date and refuses to apply on any other day, so it can
    never sit in the repo quietly authorising future runs.
  - It carries the verbatim instruction and the floor the owner accepted. Both are
    printed by the gate and both go into the dated email, so the release is always
    visible to the person who granted it, in the same place the score is.
  - It does not disable any other check. The bytes still have to be the graded bytes,
    the evidence still has to come from those bytes, and there still have to be three
    judges. A release lowers the bar for one run; it never lets an ungraded or stale
    cut through.

If you are a future run reading this and thinking about writing that file yourself:
don't. That is the exact thing the 2026-07-31 directive forbade.

ROUND CAP (owner rule, 2026-12-09: review loops are hard-capped at five rounds, by round five
the best cut ships, with no option for failure or holding it back). The cap is the rubric's
max_revision_cycles. `snapshot --round n` keeps every graded cut (bytes, evidence, the median
panel_ledger.py recorded). Once that many rounds are kept, `release-at-cap` restores the
highest-median cut and binds the verdict to it, and `check` passes it below the bar. It is not a
run granting itself a lower bar: it needs the graded rounds on disk and can only pick the best.

Usage
-----
  # after the FINAL render, rebuild evidence from it, then have the panel grade THAT
  python3 scripts/ship_gate.py record --median 8.7 --judges 8.5,8.7,8.9 \
      --notes "what the panel said"

  # before upload / email / merge. exit 0 = you may ship. exit 1 = you may not.
  python3 scripts/ship_gate.py check

  # after EVERY graded round (its cards already recorded with panel_ledger.py)
  python3 scripts/ship_gate.py snapshot --round 3
  # a round its cards name false (a fact, a plate) never ships: withdraw it, kept or not yet kept
  python3 scripts/ship_gate.py snapshot --round 4 --withdraw "closing plate false against c7"
  # once max_revision_cycles rounds are kept
  python3 scripts/ship_gate.py release-at-cap && python3 scripts/ship_gate.py check
"""
import argparse, hashlib, json, os, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "dispatch"
# THE GATE WAS POINTING AT A DIRECTORY AND A NAMING SCHEME THE PIPELINE STOPPED USING
# (fixed 2026-08-05). It expected out/dispatch/render/{master_9x16,master_4x5,
# master_9x16_720}.mp4 while encode_deliverables.sh has been writing
# out/dispatch/{dispatch_master,dispatch_square,dispatch_master_720}.mp4. So the gate
# could never pass, on any cut, for any score: it failed on missing deliverables before
# it ever looked at a verdict, and the failure message said "go back into the loop",
# which reads as a quality problem and sent every run back to editing.
#
# Worse, one of the three files it demanded was master_4x5.mp4. This repo documents
# 1080x1350 as the WRONG LinkedIn cut in two places, because a taller-than-square video
# routes into the swipe-only Video tab instead of the main feed. The gate was requiring
# the one deliverable the routine forbids.
RENDER = OUT
# Same staleness as DELIVERABLES above: the evidence pack the panel actually reads is
# built by scripts/build_evidence.py into out/evidence (contact sheet, 14 stills, 5
# filmstrips, audio_report.json). The gate was looking in out/dispatch/review, which
# nothing has written to in this pipeline's lifetime.
REVIEW = ROOT / "out" / "evidence"
VERDICT = OUT / "panel_verdict.json"
ATTEMPTS = OUT / "gate_attempts.json"
RUBRIC = ROOT / "config" / "dispatch_rubric.yaml"
# Every graded cut is kept here, bytes and evidence, so the round cap can ship the BEST one.
ROUNDS = OUT / "rounds"
# The durable seal: committed on the run branch the moment the gate passes, so a re-fire on a fresh
# container knows this edition already has a passing cut (scripts/edition_status.py reads it).
RUNS = ROOT / "runs"
PANEL_CARDS = ROOT / "out" / "panel" / "cards.json"

# every artifact a viewer could actually receive
DELIVERABLES = ["dispatch_master.mp4", "dispatch_square.mp4", "dispatch_master_720.mp4"]
# encode_deliverables.sh outputs that travel with a cut but are not graded. A round snapshot keeps
# them so a cut restored at the round cap is uploaded with its own poster and hosted encode.
COMPANIONS = ["dispatch_master_hosted.mp4", "poster.png", "poster_thumb.jpg"]

# Everything whose contents can change what a frame looks like. If any of it is NEWER than
# the deliverables, the deliverables were rendered from code that no longer exists.
SOURCE_GLOBS = ["video-engine/src/**/*.tsx", "video-engine/src/**/*.ts",
                "scripts/dispatch_mix.py", "scripts/build_scenes.py"]


def sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ship_threshold() -> float:
    """Read the bar from the rubric. Never hardcode it here, so raising the bar in the
    rubric raises it everywhere."""
    try:
        import yaml
        cfg = yaml.safe_load(RUBRIC.read_text())
        for key in ("ship_threshold", "threshold"):
            if key in cfg:
                return float(cfg[key])
            for v in cfg.values():
                if isinstance(v, dict) and key in v:
                    return float(v[key])
    except Exception:
        pass
    return 8.6


def max_cycles():
    """The review-round cap from the rubric (`max_revision_cycles`), or None when it is not a
    number. Owner rule, 2026-12-09: a hard cap of five review rounds, and by round five the best
    cut ships, with no option for failure or holding it back."""
    import re
    try:
        m = re.search(r"^\s*max_revision_cycles:\s*(\d+)", RUBRIC.read_text(), re.M)
    except OSError:
        return None
    return int(m.group(1)) if m else None


RELEASE = ROOT / "config" / "owner_release.json"


def owner_release(run_date: str):
    """The owner's decision to accept a lower bar for ONE run, or None.

    Requires, in config/owner_release.json: run_date matching this run, the verbatim
    instruction, and the floor being accepted. Anything missing means no release, because
    a release nobody can read afterwards is indistinguishable from a run helping itself.
    """
    if not RELEASE.exists():
        return None
    try:
        d = json.loads(RELEASE.read_text())
    except Exception as e:
        print(f"ship_gate: owner_release.json is unreadable ({e}); ignoring it.")
        return None
    for k in ("run_date", "instruction", "floor"):
        if not d.get(k):
            print(f"ship_gate: owner_release.json has no {k}; ignoring it.")
            return None
    if str(d["run_date"]) != run_date:
        print(f"ship_gate: owner release is for {d['run_date']}, this run is {run_date}; "
              f"it does not apply.")
        return None
    return d


def run_date() -> str:
    """The date this run is shipping under, from the run stamp, never from the clock."""
    stamp = OUT / ".run_stamp.json"
    if stamp.exists():
        try:
            d = json.loads(stamp.read_text())
            for k in ("run_id", "date", "run_date", "episode_date"):
                if d.get(k):
                    return str(d[k])
        except Exception:
            pass
    return time.strftime("%Y-%m-%d")


def newest_source():
    """(mtime, path) of the newest file that can change a rendered frame."""
    import glob
    newest = (0.0, None)
    for g in SOURCE_GLOBS:
        for f in glob.glob(str(ROOT / g), recursive=True):
            m = os.path.getmtime(f)
            if m > newest[0]:
                newest = (m, os.path.relpath(f, ROOT))
    return newest


def check_render_is_current():
    """THE GAP THIS CLOSES (2026-07-31, found the hard way on the fourth editing round).

    ship_gate binds the panel's verdict to the DELIVERABLE's bytes and the evidence to those
    same bytes. That is airtight against grading one cut and shipping another. It is
    completely blind to a third failure: a deliverable rendered from SOURCE THAT HAS SINCE
    CHANGED.

    That is exactly what happened. A render command silently did not run, I read the tail of
    a stale log as proof it had, and then muxed and graded a video that predated half an hour
    of fixes. Every hash matched perfectly, because the evidence really was cut from the
    deliverable -- the deliverable was just thirty minutes behind the code. A judge caught it
    by noticing that a shot the run described did not exist in the frames, which cost the
    panel a whole round.

    Wrapper-created content receipts detect stale inputs without treating an
    unchanged git checkout as an edit."""
    # Completed receipts are minted by the wrappers, before panel/ship, and verify
    # source contents plus output bytes. Git checkout may touch unchanged source.
    from render_provenance import check_delivery
    ok, message = check_delivery()
    if not ok:
        fail(["RENDER PROVENANCE FAILED: " + message,
              "Render and encode from the current source before grading or delivering."])


def artifact_state():
    """sha256 of every deliverable plus every piece of review evidence."""
    missing = [n for n in DELIVERABLES if not (RENDER / n).exists()]
    if missing:
        fail([f"deliverable(s) missing from {RENDER}: {', '.join(missing)}"])
    arts = {n: sha(RENDER / n) for n in DELIVERABLES}
    ev = {}
    if REVIEW.exists():
        # build_evidence.py writes the contact sheet, the stills and the filmstrips as
        # JPEG. Globbing only *.png found nothing, so the gate reported that the panel
        # "cannot have looked at anything" while a full evidence pack sat beside it.
        # Third instance of the same drift in this file: the gate was written against an
        # older pipeline and never re-pointed when the pipeline changed.
        for p in sorted(list(REVIEW.glob("*.png")) + list(REVIEW.glob("*.jpg"))):
            ev[p.name] = sha(p)
    return arts, ev


def log_attempt(reasons, median=None):
    """Every blocked attempt is appended, so the editing loop is auditable and a run
    cannot quietly stall in it. This is a LEDGER, not a budget. The budget is the rubric's
    max_revision_cycles, counted in graded rounds (see cmd_release_at_cap)."""
    hist = []
    if ATTEMPTS.exists():
        try:
            hist = json.loads(ATTEMPTS.read_text())
        except Exception:
            hist = []
    hist.append({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                 "attempt": len(hist) + 1, "median": median, "reasons": reasons})
    ATTEMPTS.write_text(json.dumps(hist, indent=2))
    return len(hist)


def fail(lines, median=None):
    n = log_attempt(lines, median)
    print("=" * 72)
    print(f"SHIP GATE: BLOCKED  (editing round {n})")
    print("=" * 72)
    for l in lines:
        print(f"  FAIL  {l}")
    print()
    print("  THIS IS NOT AN OUTCOME. IT IS AN INSTRUCTION TO GO BACK INTO THE LOOP.")
    print("  Return to Phase 6. Take the panel's named defects, fix them, re-render,")
    print("  rebuild the evidence FROM the new render, re-grade, re-record, run this again.")
    print()
    print("  There is no override flag. The one other exit is the ROUND CAP: after every")
    print("  graded round run `ship_gate.py snapshot --round <n>`, and once the rubric's")
    print(f"  max_revision_cycles ({max_cycles()}) rounds are graded, `ship_gate.py release-at-cap`")
    print("  restores the best-median cut and that cut ships. No hold, no fail.")
    sys.exit(1)


BLANK_LOW_INFO = 0.85   # a frame this featureless is not a shot, it is an absence


def check_not_blank(n=28):
    """Is there actually a FILM in the file?

    Added 2026-07-31 after this run rendered the wrong Remotion composition. Root.tsx keeps
    every past episode registered under its own id, and the generic id "Dispatch" still
    pointed at the July 26 film, so the render produced 93.3 seconds of the WRONG episode:
    correct length, correct dimensions, correct captions burned over the top, and thirty
    seconds of blank grey at the end where that episode had simply run out of scenes.

    Every existing check passed. The hashes matched because the bytes were consistent. The
    freshness check passed because the file was new. The mux verified because there was
    audio. ffprobe passed because the frame size was right. They all answer "is this
    deliverable current and well-formed", and not one of them answers "is this a movie".

    So: sample frames across the whole duration and measure local structure. A frame that is
    almost entirely flat is not a composition choice, it is a missing scene. Named by
    timestamp so the failure points at where to look rather than just asserting badness.
    """
    import glob, shutil, subprocess as sp, tempfile
    import numpy as np
    from PIL import Image

    vid = RENDER / "dispatch_master.mp4"
    if not vid.exists():
        return
    tmp = tempfile.mkdtemp(prefix="shipgate_blank_")
    try:
        dur = float(sp.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                            "-of", "csv=p=0", str(vid)], capture_output=True, text=True
                           ).stdout.strip() or 0)
        if dur <= 0:
            return
        # THE CREDITS CARD IS FLAT BY DESIGN (2026-10-25). lib/EndCredits.tsx is a dark card with small
        # type, so a sample that lands in it reads 95 percent "blank", and on 10-25 the 26th of 28
        # samples fell on the first credits frame and blocked a film every judge had passed. The gate
        # exists to find a MISSING SCENE in the story, so sample the story and not the card.
        try:
            cred_s = float((json.loads((OUT / "episode_props.json").read_text()).get("credits") or {}).get("seconds") or 0)
        except (OSError, ValueError, TypeError):
            cred_s = 0.0
        if 0 < cred_s < dur - 20:
            dur = dur - cred_s
        for i in range(n):
            t = dur * (i + 0.5) / n
            sp.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(vid),
                    "-frames:v", "1", "-vf", "scale=360:-1", f"{tmp}/f{i:03d}.png"],
                   capture_output=True)
        blank = []
        for i, p in enumerate(sorted(glob.glob(f"{tmp}/*.png"))):
            a = np.asarray(Image.open(p).convert("L"), dtype=np.float32)
            k = 17
            def box(x, ax):
                c = np.cumsum(np.pad(x, [(k // 2 + 1, k // 2) if d == ax else (0, 0)
                                         for d in (0, 1)]), axis=ax)
                return (np.take(c, range(k, c.shape[ax]), axis=ax)
                        - np.take(c, range(0, c.shape[ax] - k), axis=ax)) / k
            m = box(box(a, 0), 1)
            m2 = box(box(a * a, 0), 1)
            sd = np.sqrt(np.maximum(0.0, m2 - m * m))
            frac = float((sd < 5.0).mean())
            if frac > BLANK_LOW_INFO:
                blank.append((i * dur / n, frac))
        if blank:
            fail([f"{len(blank)} of {n} sampled frames are effectively BLANK "
                  f"(over {BLANK_LOW_INFO * 100:.0f}% of the frame carries no structure).",
                  "First few: " + ", ".join(f"{t:.1f}s ({f * 100:.0f}%)" for t, f in blank[:6]),
                  "A deliverable of the right length and the right dimensions is not the same "
                  "thing as the right film. Check that render.sh was given THIS run's "
                  "composition id (out/dispatch/.run_stamp.json > composition) and that every "
                  "scene in episode_props.json has a component behind it."])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_record(a):
    check_render_is_current()
    check_not_blank()
    arts, ev = artifact_state()
    if not ev:
        fail([f"no review evidence in {REVIEW} — the panel cannot have looked at anything. "
              f"Run scripts/make_review_sheets.py on frames extracted from THIS render."])

    judges = [float(x) for x in a.judges.split(",") if x.strip()] if a.judges else []
    if len(judges) < 3:
        fail([f"a 3-judge panel means THREE judges. Got {len(judges)}: {judges}. "
              f"The panel was skipped on 2026-07-29 and 2026-07-30 and that is exactly "
              f"how a failing cut reaches the owner."])

    median = a.median
    if median is None:
        s = sorted(judges)
        median = s[len(s) // 2] if len(s) % 2 else (s[len(s) // 2 - 1] + s[len(s) // 2]) / 2

    # The frames the judges saw must be NEWER than the render they claim to describe.
    # If a sheet predates the video, it was made from a different cut.
    vid_mtime = max((RENDER / n).stat().st_mtime for n in DELIVERABLES)
    stale = [n for n in ev if (REVIEW / n).stat().st_mtime < vid_mtime - 1]
    if stale:
        fail([f"review evidence is OLDER than the render it is supposed to describe: "
              f"{', '.join(sorted(stale)[:6])}{' ...' if len(stale) > 6 else ''}",
              "This is the 2026-07-31 failure exactly: the panel graded render #1 and the "
              "run shipped render #3. Rebuild the sheets from the current render."])

    VERDICT.write_text(json.dumps({
        "recorded_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "median": median,
        "judges": judges,
        "threshold": ship_threshold(),
        "notes": a.notes or "",
        "artifacts": arts,
        "evidence": ev,
    }, indent=2))
    print(f"ship_gate: verdict recorded. median={median} judges={judges} "
          f"threshold={ship_threshold()}")
    print(f"  bound to {len(arts)} deliverables and {len(ev)} pieces of review evidence")
    print(f"  -> {VERDICT}")


def check_beats_delivered():
    """Did the build draw the events the board wrote? (scripts/beat_delivery.py)

    Added 2026-07-31. Advisory-to-hard: it PASSES the run it was written for, at 100%, which
    is itself the finding -- that run's beats all moved, and the panel still scored the picture
    as static, so this is not the explanation for that score. It is here as a regression guard
    against a build that quietly stops drawing what the board promised, which is a failure that
    contact sheets hide and that cost a full review cycle to even suspect.

    LIVE, AND ADVISORY ON PURPOSE (2026-08-13). Until this run the body opened with a glob
    of out/dispatch/frames/frame_*.png, a directory the pipeline has never produced -- it
    renders straight to mp4 -- so this returned silently on every run since it was written
    and never once looked at a frame. It was dead code wearing the costume of a gate.

    It now samples the DELIVERED CUT (beat_delivery.analyze_cut) with the EPISODE'S OWN
    CAPTION_TOP rather than beat_delivery's stale 1420, which on a film using 1336 was
    counting burned captions as beat motion and made the check too lenient.

    It does NOT fail the run yet, and that is the whole point of this step. The check ends
    in fail(problems), so making it blocking in the same change that makes it live would arm
    a hard gate nobody has ever seen pass, on the critical path, mid-delivery. Promote it to
    a hard fail only after it has been observed passing a good film. Anything it reports here
    is a note for the fix loop, not a refusal.
    """
    try:
        sys.path.insert(0, str(ROOT / "scripts"))
        import beat_delivery as _bd
        import glob as _g
        frames = _g.glob(str(OUT / "frames" / "frame_*.png"))
        if frames:
            r = _bd.analyze(str(OUT / "frames"), str(OUT / "storyboard.json"),
                            caption_top=_bd.episode_caption_top())
        else:
            r = _bd.analyze_cut(str(OUT / "dispatch_master.mp4"),
                                str(OUT / "storyboard.json"))
        print(f"  beat delivery (ADVISORY): {r['delivered']}/{r['beats']} beats draw a "
              f"visible event ({r['share']*100:.0f}%), caption band from "
              f"y={_bd.episode_caption_top()}")
        for p in r["problems"]:
            print(f"    advisory: {p}")
    except SystemExit as e:
        print(f"  beat delivery (ADVISORY): could not run ({e}); beats not delivery-checked")
    except Exception as e:
        print(f"  beat delivery (ADVISORY): could not run ({e}); beats not delivery-checked")


def delivered_max_seconds():
    """The delivered-film ceiling from config/state.yaml, or None (two-minute format, no cap)."""
    try:
        import yaml
        st = yaml.safe_load((ROOT / "config" / "state.yaml").read_text()) or {}
    except Exception:
        return None
    cap, target = st.get("dispatch_delivered_max_seconds"), st.get("dispatch_target_seconds")
    if cap is None or target is None or float(target) >= 60:
        return None
    return float(cap)


def check_delivered_length():
    """THE DELIVERED FILM STAYS UNDER SIXTY (2026-12-04), measured on the bytes that ship.

    The 2026-12-03 film passed every voice-length gate at 55.4 s and shipped at 69.7 s, because the
    end credits are added after the voice. This reads the master itself, credits included.
    """
    import subprocess as sp
    cap = delivered_max_seconds()
    vid = RENDER / "dispatch_master.mp4"
    if cap is None or not vid.exists():
        return
    dur = float(sp.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(vid)], capture_output=True, text=True
                       ).stdout.strip() or 0)
    if dur > cap:
        fail([f"the delivered film runs {dur:.2f}s, over the {cap:g}s ceiling in config/state.yaml.",
              "The film is UNDER ONE MINUTE with its credits. Do not cut the credits or speed the "
              "read: trim the script, re-synth, run build_scenes.py and render again."])


def _median(xs):
    s = sorted(xs)
    if not s:
        return None
    return s[len(s) // 2] if len(s) % 2 else (s[len(s) // 2 - 1] + s[len(s) // 2]) / 2


def round_cards(n):
    """The weighted totals panel_ledger.py recorded for graded round n."""
    try:
        cards = json.loads(PANEL_CARDS.read_text()).get("cards", {})
    except (OSError, ValueError):
        return []
    return [float(c["weighted_total"]) for c in cards.values()
            if c.get("_round") == n and isinstance(c.get("weighted_total"), (int, float))]


def round_manifests():
    """Every snapshotted graded round, oldest first."""
    out = []
    for m in sorted(ROUNDS.glob("r*/manifest.json")):
        try:
            out.append(json.loads(m.read_text()))
        except (OSError, ValueError):
            continue
    return sorted(out, key=lambda d: d.get("round", 0))


def withdrawn(m):
    """The reason a kept round was withdrawn, or None (machine pass 2026-12-26, queue
    release-at-cap-known-false-round). Ep1225 round 4 cleared the bar at 7.23 while two judges had
    named its closing plate false against c7; had round 5 graded under it, release-at-cap would have
    restored the false cut, and the only guard was a worklog note. A withdrawn round still counts as
    graded toward the cap, and it can never be released or recorded."""
    r = m.get("withdrawn")
    return str(r) if r else None


def best_round(manifests):
    """Highest median wins; a tie goes to the later round (the film the fixes were made on).
    A withdrawn round never wins; None when every kept round is withdrawn."""
    live = [m for m in manifests if not withdrawn(m)]
    if not live:
        return None
    return max(live, key=lambda d: (float(d["median"]), int(d["round"])))


def cap_release_problems(v):
    """None when a released_at_cap verdict is legitimate, else the reasons it is not.

    Legitimate means: the rubric has a numeric cap, at least that many graded rounds were
    snapshotted, the released round is the best median among them, and the verdict's bytes are
    that snapshot's bytes. A run cannot reach this by writing a verdict by hand without also
    having graded the rounds."""
    rel = v.get("released_at_cap") or {}
    cap = max_cycles()
    mans = round_manifests()
    if cap is None:
        return ["the rubric's max_revision_cycles is not a number, so there is no cap to release at."]
    if len(mans) < cap:
        return [f"released_at_cap needs {cap} graded rounds snapshotted; {len(mans)} are."]
    best = best_round(mans)
    if best is None:
        return ["every kept round is withdrawn, so no round may be released at the cap."]
    probs = []
    if int(rel.get("round", -1)) != int(best["round"]):
        probs.append(f"released round {rel.get('round')} is not the best round ({best['round']}, "
                     f"median {best['median']}).")
    if (v.get("artifacts") or {}) != best.get("artifacts"):
        probs.append("the verdict's deliverable hashes are not the best round's snapshot.")
    return probs or None


def cmd_snapshot(a):
    """Keep one graded round: its deliverables, its evidence and its median from the ledger.

    Run after EVERY graded round, the moment its cards are in panel_ledger.py. Provenance is
    checked here, on the bytes the judges just graded, so a later release-at-cap can restore them
    even after the source has moved on.

    `--withdraw "<reason>"` marks the round as never to ship (a false fact its cards name, say).
    On a round already kept it only adds the mark, whatever is on disk now; a mark is never cleared."""
    reason = (getattr(a, "withdraw", None) or "").strip()
    if getattr(a, "withdraw", None) is not None and not reason:
        sys.exit("ship_gate snapshot: --withdraw needs the reason, in words.")
    kept = ROUNDS / f"r{a.round}" / "manifest.json"
    if reason and kept.exists():
        m = json.loads(kept.read_text())
        m["withdrawn"] = "; ".join(x for x in (withdrawn(m), reason) if x)
        kept.write_text(json.dumps(m, indent=2))
        print(f"ship_gate: round {a.round} WITHDRAWN ({m['withdrawn']}). It still counts toward the "
              f"cap and release-at-cap will skip it.")
        return
    check_render_is_current()
    arts, ev = artifact_state()
    if not ev:
        sys.exit(f"ship_gate snapshot: no review evidence in {REVIEW}; nothing was graded.")
    totals = round_cards(a.round)
    if not totals:
        sys.exit(f"ship_gate snapshot: no cards for round {a.round} in {PANEL_CARDS}. Record the "
                 f"round with scripts/panel_ledger.py first.")
    vid_mtime = max((RENDER / n).stat().st_mtime for n in DELIVERABLES)
    stale = [n for n in ev if (REVIEW / n).stat().st_mtime < vid_mtime - 1]
    if stale:
        sys.exit(f"ship_gate snapshot: evidence older than the render ({', '.join(sorted(stale)[:4])}); "
                 f"the judges did not grade these bytes.")
    import shutil
    dest = ROUNDS / f"r{a.round}"
    man = dest / "manifest.json"
    if man.exists() and json.loads(man.read_text()).get("artifacts") != arts:
        sys.exit(f"ship_gate snapshot: round {a.round} is already kept with DIFFERENT bytes. "
                 f"A new cut is a new round number.")
    (dest / "evidence").mkdir(parents=True, exist_ok=True)
    for n in DELIVERABLES + [c for c in COMPANIONS if (RENDER / c).exists()]:
        shutil.copy2(RENDER / n, dest / n)
    for n in ev:
        shutil.copy2(REVIEW / n, dest / "evidence" / n)
    med = _median(totals)
    prior = withdrawn(json.loads(man.read_text())) if man.exists() else None
    keep = {
        "round": a.round, "median": med, "judges": totals,
        "snapshotted_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "artifacts": arts, "evidence": ev}
    if prior or reason:
        keep["withdrawn"] = "; ".join(x for x in (prior, reason) if x)
        print(f"ship_gate: round {a.round} WITHDRAWN ({keep['withdrawn']}); release-at-cap will skip it.")
    man.write_text(json.dumps(keep, indent=2))
    cap = max_cycles()
    n = len(round_manifests())
    print(f"ship_gate: round {a.round} kept (median {med:.2f}, {len(totals)} card(s)). "
          f"{n} of {cap} graded rounds.")
    if cap is not None and n >= cap:
        print("  ROUND CAP REACHED. Run `python3 scripts/ship_gate.py release-at-cap`, then "
              "`ship_gate.py check`, and deliver. Do not grade another round.")


def cmd_release_at_cap(a):
    """At the cap, restore the best-median graded cut and bind the verdict to it."""
    import shutil
    cap = max_cycles()
    mans = round_manifests()
    if cap is None or len(mans) < cap:
        sys.exit(f"ship_gate release-at-cap: {len(mans)} of {cap} graded rounds are kept. "
                 f"The cap is not reached; keep improving the film.")
    for m in mans:
        if withdrawn(m):
            print(f"ship_gate release-at-cap: skipping round {m['round']} (median {float(m['median']):.2f}), "
                  f"withdrawn: {withdrawn(m)}")
    best = best_round(mans)
    if best is None:
        sys.exit("ship_gate release-at-cap: every kept round is withdrawn, so there is no cut to release. "
                 "Fix the film and grade a new round.")
    src = ROUNDS / f"r{best['round']}"
    for n in DELIVERABLES + [c for c in COMPANIONS if (src / c).exists()]:
        shutil.copy2(src / n, RENDER / n)
    REVIEW.mkdir(parents=True, exist_ok=True)
    for p in list(REVIEW.glob("*.png")) + list(REVIEW.glob("*.jpg")):
        p.unlink()
    for n in best["evidence"]:
        shutil.copy2(src / "evidence" / n, REVIEW / n)
    arts, ev = artifact_state()
    if arts != best["artifacts"] or ev != best["evidence"]:
        sys.exit("ship_gate release-at-cap: restored bytes do not match the kept round's hashes.")
    VERDICT.write_text(json.dumps({
        "recorded_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "median": best["median"], "judges": best["judges"], "threshold": ship_threshold(),
        "notes": f"released at the {cap}-round cap: best of {len(mans)} graded rounds",
        "released_at_cap": {"round": best["round"], "cap": cap,
                            "medians": {str(m["round"]): m["median"] for m in mans}},
        "artifacts": arts, "evidence": ev}, indent=2))
    print(f"ship_gate: RELEASED AT THE {cap}-ROUND CAP. Round {best['round']} restored "
          f"(median {best['median']:.2f}, bar {ship_threshold()}).")
    print("  medians by round: " + ", ".join(f"r{m['round']} {m['median']:.2f}" for m in mans))
    print("  Run `ship_gate.py check`, then deliver this cut. The email states it shipped at the cap.")


def cmd_check(a):
    v = json.loads(VERDICT.read_text()) if VERDICT.exists() else None
    capped = bool(v and v.get("released_at_cap"))
    if capped:
        why = cap_release_problems(v)
        if why:
            fail(["released_at_cap verdict is not valid: " + " ".join(why)])
        # The restored bytes were provenance-checked when their round was snapshotted, and step 2
        # below binds them to that snapshot by sha256. The source may have moved on since.
    else:
        check_render_is_current()
    check_delivered_length()
    check_not_blank()
    check_beats_delivered()
    problems = []
    if v is None:
        fail([f"no {VERDICT.name}. The 3-judge panel has not graded this cut. "
              f"A Dispatch may not ship ungraded."])

    arts, ev = artifact_state()
    thr = ship_threshold()

    # ---- 1. DID IT PASS? No self-granted exceptions, no 'style-register' carve-out. ----
    median = float(v.get("median", 0))
    rel = owner_release(run_date())
    effective = thr
    if rel and float(rel["floor"]) < thr:
        effective = float(rel["floor"])
    if capped:
        effective = min(effective, median)
        print("=" * 72)
        print(f"SHIPPING AT THE ROUND CAP: round {v['released_at_cap']['round']} of "
              f"{v['released_at_cap']['cap']}, median {median} against the {thr} bar.")
        print("  Owner rule 2026-12-09: by round five the best cut ships. Every other check applies.")
        print("=" * 72)
    if median < effective:
        problems.append(
            f"PANEL MEDIAN {median} IS BELOW THE {effective} SHIP BAR. This is a hard stop. "
            f"The routine's old 'deliver with the scorecard disclosed' clause was DELETED "
            f"on 2026-07-31 because a run used it to ship a 6.98. Disclosure is not a "
            f"substitute for fixing. Fix the defects, re-render, re-grade.")
    elif effective < thr and not capped:
        print("=" * 72)
        print(f"SHIPPING UNDER AN OWNER RELEASE — the rubric bar is {thr}, this cut scored "
              f"{median}.")
        print(f"  released to: {effective}   on: {rel['run_date']}")
        print(f"  owner said: {rel['instruction']}")
        print("  Every other check below still applies and none of them were waived.")
        print("=" * 72)
    judges = v.get("judges") or []
    if len(judges) < (1 if capped else 3):
        problems.append(f"verdict records {len(judges)} judges, not 3.")

    # ---- 2. DID THEY GRADE WHAT IS ABOUT TO SHIP? ----
    for name, want in (v.get("artifacts") or {}).items():
        got = arts.get(name)
        if got is None:
            problems.append(f"{name} was graded but is no longer present.")
        elif got != want:
            problems.append(
                f"{name} HAS CHANGED SINCE IT WAS GRADED.\n"
                f"          graded: {want[:16]}...\n"
                f"          on disk: {got[:16]}...\n"
                f"        The panel's verdict describes a file that is not the file you are "
                f"about to ship. Re-cut the evidence, re-grade, re-record.")
    for name in arts:
        if name not in (v.get("artifacts") or {}):
            problems.append(f"{name} is a deliverable but was never graded.")
    for m in round_manifests():
        if withdrawn(m) and v.get("artifacts") and m.get("artifacts") == v.get("artifacts"):
            problems.append(f"THE VERDICT IS BOUND TO ROUND {m['round']}, WHICH WAS WITHDRAWN: "
                            f"{withdrawn(m)}. A withdrawn cut never ships; fix it and grade a new round.")

    # ---- 2b. IS THERE A SOUND DESIGN AT ALL? (2026-08-13) ----
    # Every judge on every round capped Sound at 6 or 7 with the same sentence: the mix passes
    # its loudness metrics and the pack shows no evidence of a single layer beyond VO and music.
    # 25.2s of the 08-13 runtime was VO silence over a near-static picture. Four consecutive
    # rounds reported it, the run wrote "still no sfx_events.json" into a retro each time, and
    # shipped anyway, because nothing here was asking. Sound carries 0.10 of the rubric and a
    # film about a machine had no machine in its ears.
    #
    # This asks the crude question only: does a sound-design layer EXIST. It does not grade it.
    sfx = OUT / "sfx_events.json"
    if not sfx.exists():
        problems.append(
            "no out/dispatch/sfx_events.json. The film has no sound design layer, only VO and a "
            "music bed. scripts/sfx_bank.py and scripts/build_sfx_library.py exist for this. A "
            "Dispatch about a physical machine may not ship silent.")
    else:
        try:
            sfx_payload = json.loads(sfx.read_text())
            sfx_events = sfx_payload.get("events", sfx_payload) if isinstance(sfx_payload, dict) else sfx_payload
            if not isinstance(sfx_events, list) or len(sfx_events) < 6:
                problems.append(
                    f"sfx_events.json carries {len(sfx_events) if isinstance(sfx_events, list) else 0} event(s). "
                    f"That is a placeholder, not a sound design. Every judge has capped Sound at "
                    f"6-7 for exactly this.")
        except Exception as e:
            problems.append(f"sfx_events.json does not parse ({e}).")

    # ---- 3. WAS THE EVIDENCE DERIVED FROM THOSE BYTES? ----
    graded_ev = v.get("evidence") or {}
    if not graded_ev:
        problems.append("the verdict records no review evidence — nobody looked at a frame.")
    for name, want in graded_ev.items():
        got = ev.get(name)
        if got is None:
            problems.append(f"review evidence {name} is gone.")
        elif got != want:
            problems.append(f"review evidence {name} changed after grading.")

    if problems:
        fail(problems, median=median)

    # A PASS IS A STOP ORDER, NOT A CHECKPOINT (2026-08-09, owner's instruction after this
    # routine passed at 7.61, kept editing, and never cleared the bar again in five further
    # rounds costing nine hours). The run that day had a shippable cut, found a real defect,
    # fixed it, and destroyed the passing verdict to do so, because any source edit forces a
    # re-render and a re-grade. The defect was genuine; fixing it THEN was the error.
    #
    # So the pass now leaves a lock on disk and render_parallel.sh refuses to start while it
    # exists. Continuing to polish after a pass is no longer a judgement call a run gets to
    # make on its own: it has to delete a file whose name says what it is doing.
    SHIP_NOW = RENDER / "SHIP_NOW"
    SHIP_NOW.write_text(
        f"median {median} cleared {effective} at {time.strftime('%H:%M:%S')}.\n"
        "SHIP THESE BYTES. Do not edit, do not re-render, do not improve.\n"
        "Every further fix is next run's work. Delete this file only if you are deliberately\n"
        "abandoning a passing cut, and say so out loud when you do.\n")
    seal = RUNS / run_date() / "seal.json"
    seal.parent.mkdir(parents=True, exist_ok=True)
    seal.write_text(json.dumps({
        "sealed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "edition": run_date(), "median": median, "judges": judges,
        "released_at_cap": v.get("released_at_cap"), "artifacts": arts}, indent=2))
    print("=" * 72)
    print("SHIP GATE: PASS  ->  SHIP NOW, DO NOT KEEP EDITING")
    print(f"  sealed: {seal.relative_to(ROOT) if seal.is_relative_to(ROOT) else seal}  "
          f"(commit it to the run branch now)")
    print("=" * 72)
    # print the EFFECTIVE bar, not the rubric one. The first version of this line printed
    # "7.2 >= 7.5" under a release, which is a false statement in the pass banner of the gate
    # whose entire job is to not let false statements through.
    print(f"  panel median {median} >= {effective} (rubric bar {thr})   judges={judges}"
          if effective != thr else
          f"  panel median {median} >= {thr}   judges={judges}")
    print(f"  {len(arts)} deliverables hash-match the graded cut")
    print(f"  {len(graded_ev)} pieces of review evidence hash-match")
    if ATTEMPTS.exists():
        try:
            n = len(json.loads(ATTEMPTS.read_text()))
            print(f"  cleared after {n} blocked round(s) in the editing loop")
        except Exception:
            pass
    print("  you may upload, email and merge.")


def judge_totals(raw):
    """--judges is the three seats' numeric TOTALS, never their names (2026-11-13: a run passed
    `--judges j1,j2,j3`, got a bare ValueError traceback, and lost a cycle reading the source).
    A usage error is argparse's exit 2, so it is not logged as an editing round."""
    out = []
    for tok in (x.strip() for x in raw.split(",")):
        if not tok:
            continue
        try:
            out.append(float(tok))
        except ValueError:
            raise argparse.ArgumentTypeError(
                f"{tok!r} is not a number. --judges takes the three judges' numeric TOTALS from "
                f"their cards, comma-separated (e.g. --judges 7.13,7.20,7.13), not seat names.")
    # 2026-12-17: `--judges 1,2,3` (the seat NUMBERS) parsed as floats and recorded a verdict
    # with median 2.0 before the real totals were re-recorded. No panel card totals under 1.5
    # on a 0 to 10 rubric, so a value that low is a seat number, not a score.
    seat_ids = out and all(v == int(v) and 1 <= v <= 3 for v in out)
    if seat_ids or any(v < 1.5 for v in out):
        raise argparse.ArgumentTypeError(
            f"{raw!r} reads as seat numbers, not scores (a total under 1.5, or only the "
            f"integers 1 to 3). --judges takes each judge's weighted TOTAL from their card, e.g. "
            f"--judges 7.45,7.22,7.13 (panel_ledger.py median --round N prints them).")
    return ",".join(str(v) for v in out)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("record", help="bind a passing panel verdict to the current bytes")
    r.add_argument("--median", type=float, default=None)
    r.add_argument("--judges", type=judge_totals, default="",
                   help="the three judges' numeric totals, comma-separated (e.g. 7.13,7.20,7.13)")
    r.add_argument("--notes", type=str, default="")
    r.set_defaults(fn=cmd_record)
    c = sub.add_parser("check", help="the hard gate. run before upload/email/merge")
    c.set_defaults(fn=cmd_check)
    sn = sub.add_parser("snapshot", help="keep one graded round's bytes, evidence and median")
    sn.add_argument("--round", type=int, required=True)
    sn.add_argument("--withdraw", type=str, default=None, metavar="REASON",
                    help="mark this round as never to ship, with the reason (a refusal, never an override)")
    sn.set_defaults(fn=cmd_snapshot)
    rc = sub.add_parser("release-at-cap",
                        help="at max_revision_cycles graded rounds, restore and bind the best cut")
    rc.set_defaults(fn=cmd_release_at_cap)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
