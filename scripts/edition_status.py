#!/usr/bin/env python3
"""Where does this edition stand? Run at wake, before Phase 0 creates a branch.

WHY THIS EXISTS (2026-12-10). The Dec 10 run died at 05:45 UTC on the account's weekly usage
limit while it was writing Ep1210.tsx, after $34 and 31 subagents. Its board and asset work were
pushed to origin/claude/dispatch-2026-12-10 by the auto-push hook, but Phase 0 said "create the run
branch off latest main", so a re-fire on a fresh container would have started the film over. The
same hole sat after the seal: a run that passed ship_gate and then died kept its passing cut only
in out/, which a fresh container does not have. Social delivery already refuses a double post
through the remote claim branch; production had no matching check.

It reads only git, never the network APIs, and changes nothing:

  SHIPPED        origin/main carries runs/<date>/panel_verdict.json. Production is merged. Do not
                 render, grade, email or merge again. Finish and reconcile social delivery only.
  SEALED_LOCAL   out/dispatch/SHIP_NOW and runs/<date>/seal.json for this edition are on disk.
                 Run ship_gate.py check and go straight to Phase 7.
  SEALED_HOSTED  the run branch carries runs/<date>/seal.json and the hosted cuts are on the
                 dispatch-media branch. Check out the run branch, skip production and grading,
                 and deliver from the hosted cuts.
  SEALED_NO_BYTES the run branch carries the seal but no hosted cut. Check out the run branch and
                 re-cut from its source with make_cut.sh, grade that one cut with the full panel.
  IN_PROGRESS    origin has claude/dispatch-<date> without a seal. Check it out and resume.
  NEW            nothing exists for this edition. Branch off main as Phase 0 says.

    python3 scripts/edition_status.py --date 2026-12-10          # prints STATE and the next step
    python3 scripts/edition_status.py --date 2026-12-10 --json
Exit 0 always; the state is the answer.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOSTED = ("dispatch_square.mp4", "dispatch_master_hosted.mp4")

NEXT = {
    "SHIPPED": "Production for this edition is merged. Do not render, grade, email or merge again. "
               "Reconcile and finish social delivery only (DAILY SOCIAL DELIVERY, Duplicate "
               "prevention): the remote claim branch refuses any destination already claimed. "
               "Media come from out/dispatch if present, else from media/dispatch-<date>-* on "
               "the dispatch-media branch.",
    "SEALED_LOCAL": "A sealed cut is on disk. Run `python3 scripts/ship_gate.py check`, then "
                    "Phase 7 from step 1. Skip production and grading.",
    "SEALED_HOSTED": "Check out the run branch (`git checkout -B claude/dispatch-<date> "
                     "origin/claude/dispatch-<date>`). The sealed cut is hosted: skip production "
                     "and grading, take the cuts from media/dispatch-<date>-* on the dispatch-media "
                     "branch, and finish Phase 7 from step 2b, then social delivery.",
    "SEALED_NO_BYTES": "Check out the run branch. The seal survived but no hosted cut did: re-cut "
                       "with make_cut.sh from the branch's source, grade that one cut with the "
                       "full panel, then Phase 7. Do not redo the story, board or voice.",
    "IN_PROGRESS": "Check out the run branch (`git checkout -B claude/dispatch-<date> "
                   "origin/claude/dispatch-<date>`), never a fresh branch off main. Run "
                   "run_guard.py init for the same date, restore paid outputs, read the wip "
                   "commits and runs/<date>/ to find the last finished phase, and resume there.",
    "NEW": "Nothing exists for this edition. Create claude/dispatch-<date> off main (Phase 0).",
}


def classify(f):
    """f: shipped, local_sealed, branch_exists, branch_sealed, hosted (all bools)."""
    if f.get("shipped"):
        return "SHIPPED"
    if f.get("local_sealed"):
        return "SEALED_LOCAL"
    if f.get("branch_sealed"):
        return "SEALED_HOSTED" if f.get("hosted") else "SEALED_NO_BYTES"
    if f.get("branch_exists"):
        return "IN_PROGRESS"
    return "NEW"


def _git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)


def _remote_has(ref):
    r = _git("ls-remote", "--exit-code", "origin", f"refs/heads/{ref}")
    return r.returncode == 0


def _fetched_has(ref, path):
    """Fetch ref (shallow, no blobs) and report whether path exists in it."""
    if _git("fetch", "-q", "--depth=1", "--filter=blob:none", "origin", ref).returncode != 0:
        return None
    return _git("cat-file", "-e", f"FETCH_HEAD:{path}").returncode == 0


def facts(date):
    out = ROOT / "out" / "dispatch"
    stamp_ok = False
    try:
        stamp_ok = json.loads((out / ".run_stamp.json").read_text()).get("run_id") == date
    except (OSError, ValueError):
        pass
    f = {
        "shipped": bool(_fetched_has("main", f"runs/{date}/panel_verdict.json")),
        "local_sealed": stamp_ok and (out / "SHIP_NOW").exists()
                        and (ROOT / "runs" / date / "seal.json").exists(),
        "branch_exists": _remote_has(f"claude/dispatch-{date}"),
        "branch_sealed": False,
        "hosted": False,
    }
    if f["branch_exists"]:
        f["branch_sealed"] = bool(_fetched_has(f"claude/dispatch-{date}", f"runs/{date}/seal.json"))
    if f["branch_sealed"] and _remote_has("dispatch-media"):
        if _git("fetch", "-q", "--depth=1", "--filter=blob:none", "origin", "dispatch-media").returncode == 0:
            names = set(_git("ls-tree", "--name-only", "FETCH_HEAD", "media/").stdout.split())
            f["hosted"] = all(f"media/dispatch-{date}-{h}" in names for h in HOSTED)
    return f


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--date", required=True, help="the edition date, YYYY-MM-DD")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    f = facts(a.date)
    state = classify(f)
    nxt = NEXT[state].replace("<date>", a.date)
    if a.json:
        print(json.dumps({"edition": a.date, "state": state, "facts": f, "next": nxt}, indent=2))
    else:
        print(f"edition {a.date}: {state}")
        print(f"  facts: {json.dumps(f)}")
        print(f"  next: {nxt}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
