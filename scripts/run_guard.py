#!/usr/bin/env python3
"""Run-freshness guard: make it physically impossible to ship a PREVIOUS run's scratch.

WHY THIS EXISTS
---------------
out/dispatch/ is gitignored scratch that survives across container sessions.
The pipeline reads and writes artifacts BY PATH, and a stale file at the right
path is byte-for-byte indistinguishable from a fresh one. Two runs have already
been bitten by this:
  - 2026-07-18 found a stale shots.json left over from the 07-17 episode.
  - 2026-07-19 found stale post.txt / sources.json / shots.json / vo_script.json
    left over from a run about an ENTIRELY DIFFERENT story (the Mat-Su AIDEA land
    conveyance). Delivery could have emailed the wrong caption and source list.

The root cause is not "someone forgot to clean up." It is that the pipeline
DRIFTS: newer runs stopped producing some of the old artifacts (they moved to
caption.txt, inline shots, etc.), so those old outputs are never overwritten and
just linger. Any fix that asks every PRODUCER to stamp or register its output
re-introduces exactly this drift problem the next time the pipeline changes.

THE INVARIANT (why this is a real fix and not another sticky note)
------------------------------------------------------------------
A run starts at a recorded instant T. Every artifact this run legitimately
produces is written at or after T. Therefore ANY scratch file with mtime < T is,
by definition, a leftover from an earlier run and must never be trusted.

Freshness is thus a property the filesystem already tracks (mtime), and mtime is
trustworthy here precisely because scratch files are gitignored -- git never
rewrites their timestamps the way it does for checked-out files. No producer has
to change; only:
  1. Phase 0 stamps the run ONCE, before any artifact is produced:
         python3 scripts/run_guard.py init --run-id 2026-07-19
  2. Consumers route their reads through fresh(), which refuses (loudly, with
     both timestamps) anything older than the stamp:
         from run_guard import fresh
         post = open(fresh("out/dispatch/post.txt")).read()

A missing stamp is also a hard failure: if the run was never stamped we cannot
PROVE a file is fresh, so we refuse rather than guess. The escape hatch for
deliberate manual/standalone use is an explicit opt-out on the consumer
(dispatch_email.py --no-freshness-check), never a silent fallback.
"""
import argparse
import datetime as dt
import hashlib
import json
import math
import os
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

STAMP_REL = "out/dispatch/.run_stamp.json"

# A file written up to GRACE_S seconds before the stamp is still accepted. Real
# leftovers are hours-to-days old, so this never lets a genuine stale file
# through; it only avoids a false positive on a file created moments before init
# in the same run's own setup.
GRACE_S = 5.0


class StaleArtifactError(RuntimeError):
    """Raised when a scratch artifact predates the current run (or the run was
    never stamped, so freshness cannot be proven)."""


class RunInitError(RuntimeError):
    """Initialization cannot safely replace the previous run's state."""


def _stamp_path(root: str | None = None) -> Path:
    base = Path(root) if root else Path.cwd()
    return base / STAMP_REL


def _fmt(ts: float) -> str:
    return time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(ts))


def _read_object(path: Path) -> dict:
    try:
        if path.is_symlink() or not path.is_file():
            raise ValueError
        data = json.loads(path.read_text())
        if not isinstance(data, dict):
            raise ValueError
        return data
    except (OSError, ValueError):
        # Never put receipt bodies, subjects, addresses or IDs in diagnostics.
        raise RunInitError(f"{path.name} is missing, unreadable or ambiguous") from None


def _instant(value, field: str) -> dt.datetime:
    try:
        instant = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
        if instant.tzinfo is None:
            raise ValueError
        return instant.astimezone(dt.timezone.utc)
    except (AttributeError, TypeError, ValueError):
        raise RunInitError(f"{field} needs an unambiguous timezone-aware timestamp") from None


def _draft_delivery(receipt: dict, prior_id: str) -> dt.datetime:
    """Read either verified receipt schema without interpreting local wall time.

    record_draft.py writes a timezone-naive creation time. The connected-account
    verifier records a separate UTC readback instant and complete attestations
    under verification; that instant proves delivery, not the ambiguous creation
    time. A bare record_draft receipt still cannot unlock a passing cut.
    """
    failure = "Gmail receipt lacks verified unsent draft delivery and complete readback"
    if not all(isinstance(receipt.get(key), str) and receipt[key].strip()
               for key in ('draft_id', 'message_id')):
        raise RunInitError(failure)

    # If legacy claims are present, require all of them even when a nested
    # verification exists. Conflicting or partial evidence must fail closed.
    legacy = 'verification' not in receipt or any(
        key in receipt for key in ('unsent', 'labels', 'readback'))
    if legacy:
        readback = receipt.get('readback')
        if (receipt.get('unsent') is not True or receipt.get('labels') != ['DRAFT']
                or not isinstance(readback, dict)
                or any(readback.get(key) is not True for key in
                       ('exact_caption', 'square_link', 'vertical_link', 'all_sources', 'credits'))):
            raise RunInitError(failure)
        created = _instant(receipt.get('created_at'), 'draft created_at')
    if 'verification' not in receipt:
        return created

    verification = receipt['verification']
    if (not isinstance(verification, dict)
            or verification.get('run_date') != prior_id
            or verification.get('labels') != ['DRAFT']
            or verification.get('sent') is not False
            or any(verification.get(key) is not True for key in
                   ('verified_draft_only', 'recipient_matches_current_connected_profile',
                    'no_from_override_requested', 'exact_html_readback', 'exact_post_copy',
                    'both_full_video_links', 'music_and_voice_credits'))
            or type(verification.get('primary_sources')) is not int
            or verification['primary_sources'] <= 0
            or not isinstance(verification.get('html_sha256'), str)
            or not re.fullmatch(r'[0-9a-f]{64}', verification['html_sha256'])):
        raise RunInitError(failure)
    verified = _instant(verification.get('verified_at'), 'draft verified_at')
    if legacy and (created.date() != verified.date() or created > verified):
        raise RunInitError("draft creation and verification metadata disagree")
    return verified


DELIVERABLES = ('dispatch_master.mp4', 'dispatch_square.mp4', 'dispatch_master_720.mp4')


def _fossil_lock(out: Path) -> bool:
    """True when a lock survives but the cut it protects does not exist on this disk.

    The guard protects BYTES: a passing cut that a new run would otherwise
    overwrite. On 2026-09-19 every run was wedged instead, because the 09-14 run
    committed its scratch (out/ is gitignored, so it took a force-add) and a
    routine container clones fresh. That clone carries SHIP_NOW and
    panel_verdict.json, and it can never carry the mp4s, which are heavy and
    correctly never committed. So `init` demanded three hash matches against
    three files that by construction are not there, on every future run.

    A lock with none of its deliverables present is a fossil of a previous
    container, not a cut at risk. There is nothing to overwrite and nothing to
    lose, so it is archived (never deleted) and the run proceeds. The moment ANY
    of the three exists the full delivery proof is required again, unchanged,
    because then there really are bytes to protect.
    """
    return not any((out / name).is_file() and (out / name).stat().st_size
                   for name in DELIVERABLES)


def _completed_prior_run(out: Path, previous: dict | None, run_id: str) -> Path:
    """Prove a dated passing cut was delivered before permitting lock rollover.

    Bind verified draft readback to the prior stamp's date, the verdict time and
    the exact three deliverable hashes. SHIP_NOW is rewritten by ordinary final
    verification, so its mtime is not the time the cut was graded. Overnight or
    otherwise ambiguous records require investigation, never an automatic unlock.
    """
    if _fossil_lock(out):
        prior = previous.get('run_id') if isinstance(previous, dict) else None
        suffix = str(prior).replace('-', '_') if prior else 'unknown'
        archive = out / ('previous_run_gate_' + suffix)
        if archive.exists() or archive.is_symlink():
            raise RunInitError("prior gate archive already exists; refusing to overwrite evidence")
        return archive
    try:
        prior_id = previous['run_id']
        prior_day, next_day = dt.date.fromisoformat(prior_id), dt.date.fromisoformat(run_id)
        if prior_day.isoformat() != prior_id or next_day.isoformat() != run_id or prior_day >= next_day:
            raise ValueError
    except (KeyError, TypeError, ValueError):
        raise RunInitError("protected cut has no matching, strictly prior-date run stamp") from None

    lock, verdict_path = out / 'SHIP_NOW', out / 'panel_verdict.json'
    receipt_path = out / 'gmail_draft_receipt.json'
    if lock.is_symlink() or not lock.is_file() or not lock.stat().st_size:
        raise RunInitError("protected cut needs both a nonempty SHIP_NOW and its panel verdict")
    verdict, receipt = _read_object(verdict_path), _read_object(receipt_path)
    for data in (verdict, receipt):
        for key in ('run_id', 'run_date', 'date'):
            if key in data and data[key] != prior_id:
                raise RunInitError("delivery metadata disagrees with the prior run stamp")
        if 'composition' in data and data['composition'] != previous.get('composition'):
            raise RunInitError("delivery composition disagrees with the prior run stamp")

    graded = _instant(verdict.get('recorded_at'), 'panel recorded_at')
    delivered = _draft_delivery(receipt, prior_id)
    started = dt.datetime.fromtimestamp(previous['started_at'], dt.timezone.utc)
    locked = dt.datetime.fromtimestamp(lock.stat().st_mtime, dt.timezone.utc)
    verdict_written = dt.datetime.fromtimestamp(verdict_path.stat().st_mtime, dt.timezone.utc)
    if any(value.date() != prior_day for value in (started, graded, locked, verdict_written, delivered)):
        raise RunInitError("stamp, verdict, lock and draft must all identify the same prior UTC date")
    grace = dt.timedelta(seconds=GRACE_S)
    if graded + grace < started or locked + grace < graded or delivered < graded:
        raise RunInitError("draft receipt does not prove delivery after this passing verdict")

    scores = [verdict.get('median'), verdict.get('threshold')]
    if (any(type(value) not in (int, float) or not math.isfinite(value) for value in scores)
            or not 0 < scores[1] <= scores[0] <= 10):
        raise RunInitError("prior verdict does not establish a passing cut")
    try:
        lock_scores = re.match(r'^median (\d+(?:\.\d+)?) cleared (\d+(?:\.\d+)?) at ', lock.read_text())
        if not lock_scores or [float(value) for value in lock_scores.groups()] != scores:
            raise ValueError
    except (OSError, ValueError):
        raise RunInitError("SHIP_NOW scores do not match the passing verdict") from None
    artifacts, evidence = verdict.get('artifacts'), verdict.get('evidence')
    deliverables = DELIVERABLES
    if (not isinstance(artifacts, dict) or not set(deliverables) <= artifacts.keys()
            or not isinstance(evidence, dict) or not evidence
            or any(not isinstance(value, str) or not re.fullmatch(r'[0-9a-f]{64}', value)
                   for value in [*artifacts.values(), *evidence.values()])):
        raise RunInitError("prior verdict lacks bound deliverable and review-evidence hashes")
    for name in deliverables:
        path = out / name
        try:
            if path.is_symlink() or not path.is_file() or not path.stat().st_size:
                raise ValueError
            digest = hashlib.sha256()
            with path.open('rb') as fp:
                for block in iter(lambda: fp.read(1024 * 1024), b''):
                    digest.update(block)
            if digest.hexdigest() != artifacts[name]:
                raise ValueError
        except (OSError, ValueError):
            raise RunInitError(f"{name} is unavailable or does not match the prior verdict") from None
    archive = out / ('previous_run_gate_' + prior_id.replace('-', '_'))
    if archive.exists() or archive.is_symlink():
        raise RunInitError("prior gate archive already exists; refusing to overwrite evidence")
    return archive


def init(run_id: str, root: str | None = None) -> dict:
    """Stamp a new run, or resume the same run without changing its freshness clock."""
    p = _stamp_path(root)
    previous = _read_object(p) if p.exists() or p.is_symlink() else None
    if previous is not None:
        started = previous.get('started_at')
        if (not isinstance(previous.get('run_id'), str)
                or type(started) not in (int, float) or not math.isfinite(started) or started <= 0):
            raise RunInitError("existing run stamp is invalid; refusing to replace it")
        try:
            dt.datetime.fromtimestamp(started, dt.timezone.utc)
        except (OSError, OverflowError, ValueError):
            raise RunInitError("existing run timestamp is outside the supported range") from None
        if previous['run_id'] == run_id:
            return previous  # Preserve exact bytes, mtime, composition and all added metadata.

    out = p.parent
    protected = [out / 'panel_verdict.json', out / 'SHIP_NOW']
    archive = (_completed_prior_run(out, previous, run_id)
               if any(path.exists() or path.is_symlink() for path in protected) else None)
    stamp = {"run_id": run_id, "started_at": time.time()}
    out.mkdir(parents=True, exist_ok=True)
    staged = None
    moved = []
    try:
        # Finish the new stamp write before moving any protected file. Replace the
        # live stamp only after archiving; a failed move restores the original lock.
        with tempfile.NamedTemporaryFile(mode='w', dir=out, prefix='.run_stamp.', delete=False) as fp:
            staged = Path(fp.name)
            json.dump(stamp, fp, indent=2)
        if archive:
            archive.mkdir()
            shutil.copy2(p, archive / p.name)
            receipt = out / 'gmail_draft_receipt.json'
            if receipt.is_file():
                shutil.copy2(receipt, archive / receipt.name)
            else:
                # Only reachable on the fossil path above, where no cut exists to
                # protect. Say so in the archive rather than leaving a silent gap.
                (archive / 'FOSSIL_LOCK.md').write_text(
                    "This lock was archived without a Gmail receipt because none of\n"
                    f"{', '.join(DELIVERABLES)} existed on disk when the next run started.\n"
                    "A routine container clones the repo fresh, so a committed lock can\n"
                    "arrive without the cut it protects. Nothing was overwritten.\n")
            for path in protected:  # The render-blocking lock moves last.
                target = archive / path.name
                path.rename(target)
                moved.append((path, target))
        os.replace(staged, p)
    except OSError:
        for original, archived in reversed(moved):
            archived.rename(original)
        # Keep copied proof on error for inspection; never silently overwrite it.
        raise RunInitError("initialization could not archive the prior gate and write the new stamp") from None
    finally:
        if staged is not None and staged.exists():
            staged.unlink()
    return stamp


def load_stamp(root: str | None = None) -> dict | None:
    p = _stamp_path(root)
    if not p.exists():
        return None
    try:
        return json.loads(p.read_text())
    except (json.JSONDecodeError, OSError):
        return None


def check_path(path: str, root: str | None = None) -> tuple[bool, str]:
    """Return (ok, reason). ok=False means the file is stale, missing, or the run
    was never stamped. Never raises -- for callers that want to branch."""
    stamp = load_stamp(root)
    if stamp is None:
        return False, (
            f"run not stamped (no {STAMP_REL}); cannot prove freshness. "
            f"Run `python3 scripts/run_guard.py init --run-id <date>` in Phase 0 first."
        )
    started = float(stamp["started_at"])
    fp = Path(path)
    if not fp.exists():
        return False, f"{path} does not exist"
    mtime = fp.stat().st_mtime
    if mtime < started - GRACE_S:
        return False, (
            f"STALE: {path} was last written {_fmt(mtime)}, but this run "
            f"(run_id={stamp.get('run_id')}) started {_fmt(started)}. "
            f"This file is a leftover from an earlier run -- regenerate it this run "
            f"or point at the artifact this run actually produced."
        )
    return True, "fresh"


def fresh(path: str, *, check: bool = True, root: str | None = None) -> str:
    """Assert `path` belongs to the current run and return it unchanged, so it
    drops into existing code:  open(fresh("out/dispatch/post.txt")).
    Set check=False to bypass (deliberate manual use only)."""
    if not check:
        return path
    ok, reason = check_path(path, root)
    if not ok:
        raise StaleArtifactError(reason)
    return path


ROOT_TSX_REL = "video-engine/src/Root.tsx"


def composition(root: str | None = None) -> str:
    """The run's composition id, written into the stamp once the run's episode is registered.

    Weekly pass 2026-12-30 (queue run-stamp-no-composition): 12-29's stamp had no `composition`, so
    make_cut and render.sh needed Dispatch1229 typed by hand and render.sh's wrong-movie guard had
    nothing to compare against. init can't know it (the episode is registered later, in Phase 4), so
    this fills it from the run id when Root.tsx registers exactly `Dispatch<MMDD>`. An id already in
    the stamp is kept as is. Every other key, and the file's mtime, are preserved. Raises
    RunInitError when the run is unstamped or its episode isn't registered yet."""
    p = _stamp_path(root)
    stamp = load_stamp(root)
    if not isinstance(stamp, dict) or not isinstance(stamp.get("run_id"), str):
        raise RunInitError(f"run not stamped ({STAMP_REL}); run `run_guard.py init --run-id <date>` first")
    if isinstance(stamp.get("composition"), str) and stamp["composition"]:
        return stamp["composition"]
    m = re.fullmatch(r"\d{4}-(\d{2})-(\d{2})", stamp["run_id"])
    if not m:
        raise RunInitError(f"run id {stamp['run_id']!r} is not a date; set \"composition\" in the stamp by hand")
    comp = f"Dispatch{m.group(1)}{m.group(2)}"
    tsx = (Path(root) if root else Path.cwd()) / ROOT_TSX_REL
    try:
        registered = re.search(r'<Composition\s+id="' + comp + r'"', tsx.read_text())
    except OSError:
        registered = None
    if not registered:
        raise RunInitError(f"{comp} is not registered in {ROOT_TSX_REL} yet; register the episode first")
    st = p.stat()
    stamp["composition"] = comp
    with tempfile.NamedTemporaryFile(mode="w", dir=p.parent, prefix=".run_stamp.", delete=False) as fp:
        json.dump(stamp, fp, indent=2)
    os.replace(fp.name, p)
    os.utime(p, (st.st_atime, st.st_mtime))
    return comp


def _carry_paid_outputs(run_id: str) -> None:
    """Owner, December 8th, 2026: "Don't you ever burn money and receive no output." A run that paid
    Gemini and published nothing left its outputs on the paid-assets branch. Bring the newest such
    run into out/dispatch/carried/ so this run uses them before it pays for anything new."""
    try:
        os.environ["PAID_RUN_ID"] = f"alaska-{run_id}"
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import paid_outputs
        waiting = paid_outputs.latest_unpublished()
        if waiting:
            dest = Path.cwd() / "out" / "dispatch" / "carried"
            paid_outputs.restore(waiting, dest)
            print(f"run_guard: {waiting} paid Gemini for outputs and published nothing. They are in "
                  f"out/dispatch/carried/. Reuse what fits this run before paying for anything new.")
    except Exception as exc:  # noqa: BLE001  the check never blocks a run
        print(f"run_guard: could not check the paid-assets branch ({type(exc).__name__}); carrying on.")


def _main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)

    pi = sub.add_parser("init", help="stamp the current run (Phase 0, once)")
    pi.add_argument("--run-id", required=True, help="e.g. the run date 2026-07-19")

    pc = sub.add_parser("check", help="check one path; exit 0 fresh, 1 stale/missing")
    pc.add_argument("path")

    sub.add_parser("composition", help="print the run's composition id, filling it into the stamp "
                                       "once Root.tsx registers Dispatch<MMDD>; exit 1 when it can't")

    a = ap.parse_args()
    if a.cmd == "composition":
        try:
            print(composition())
        except RunInitError as exc:
            print(f"run_guard: composition: {exc}", file=sys.stderr)
            return 1
        return 0
    if a.cmd == "init":
        try:
            s = init(a.run_id)
        except RunInitError as exc:
            print(f"run_guard: init refused: {exc}. Preserve the passing cut and investigate its delivery evidence.", file=sys.stderr)
            return 1
        print(f"run ready: run_id={s['run_id']} started_at={_fmt(s['started_at'])} -> {STAMP_REL}")
        _carry_paid_outputs(s['run_id'])
        return 0
    if a.cmd == "check":
        ok, reason = check_path(a.path)
        print(("OK: " if ok else "FAIL: ") + reason, file=sys.stderr if not ok else sys.stdout)
        return 0 if ok else 1
    return 2


if __name__ == "__main__":
    raise SystemExit(_main())
