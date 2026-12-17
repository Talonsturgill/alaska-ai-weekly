#!/usr/bin/env python3
"""Give the film session this repo's 400K compaction window and Opus lock, though it starts above it.

WHY (December 17th, 2026). The Dispatch routine checks out three repositories, so its session
starts in /home/user, one folder above this checkout, and Claude Code reads project settings from
the folder a session starts in. This repo's .claude/settings.json (autoCompactWindow 400000 from
#315, the Opus 5.5 subagent pin and its force, the worklog compact hook) never loaded. The
December 16th film session ran with the host default compaction threshold of 784K tokens. The deck
session, which starts inside its own repository, loads its settings and compacts at 400K.

The Texas film routine had the same problem and fixed it the same way (TexasAIDispatch #459): copy
the checkout's window and model lock into the settings file of the folder the session starts in.

WHAT IT WRITES, into <workspace>/.claude/settings.json, merged with anything already there:
  autoCompactWindow and effortLevel, copied from this repo's settings;
  env CLAUDE_CODE_SUBAGENT_MODEL, CLAUDE_CODE_SUBAGENT_MODEL_FORCE and CLAUDE_CODE_AUTO_COMPACT_WINDOW,
    copied from this repo's settings, and nothing else from its env;
  a PreToolUse hook on Agent and Task that runs `scripts/model_guard.py --hook`, which denies an
    Agent call that names a model other than Opus or an effort other than medium;
  a SessionStart compact hook that prints this run's worklog, so a compacted run resumes from it.
It never writes permissions, a model key or any other setting, and it replaces only the hooks it
added itself on an earlier run (recorded in <workspace>/.claude/alaska-film-settings.json).

WHEN IT RUNS. scripts/setup_env.sh calls it, so an environment setup step that runs setup_env.sh
before the session launches gives the session these settings from its first turn. The routine's
first command runs it again, because Claude Code watches its settings files and picks up a change
during a session. The runbook's next command records whether the window loaded.

It does nothing when the workspace is this checkout itself (a single-repository session, where the
repo's own settings load), when the workspace is inside any Git checkout, or outside a cloud session
(CLAUDE_CODE_REMOTE unset), so a Mac run never writes into the folder above the repo. It never fails
a run: any problem prints a line and exits 0.

    python3 scripts/primary_settings.py [--workspace /home/user]
    python3 scripts/primary_settings.py --self-test
"""
from __future__ import annotations

import argparse
import json
import os
import shlex
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
RECORD = "alaska-film-settings.json"
SCHEMA = "alaska_film_primary_settings/1"
ENV_KEYS = ("CLAUDE_CODE_SUBAGENT_MODEL", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE",
            "CLAUDE_CODE_AUTO_COMPACT_WINDOW")


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", dir=path.parent, delete=False) as stream:
        tmp = Path(stream.name)
        try:
            stream.write(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
            stream.flush()
            os.fsync(stream.fileno())
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)


def repo_settings(repo: Path) -> dict:
    s = json.loads((repo / ".claude" / "settings.json").read_text())
    if not isinstance(s, dict):
        raise ValueError("this repo's .claude/settings.json is not a JSON object")
    return s


def window_of(settings: dict):
    v = settings.get("autoCompactWindow")
    return v if isinstance(v, int) and not isinstance(v, bool) and 100000 <= v <= 1000000 else None


def registrations(repo: Path) -> dict:
    guard = "python3 %s --hook" % shlex.quote(str(repo / "scripts" / "model_guard.py"))
    worklog = repo / "out" / "dispatch" / "WORKLOG.md"
    resume = ("f=%s; if [ -f \"$f\" ]; then echo 'AFTER COMPACTION: resume from this run worklog "
              "(alaska-ai-weekly/out/dispatch/WORKLOG.md), never redo a finished phase. Then read "
              "alaska-ai-weekly/prompts/run/START.md and start a film-runner at the step you are on, never "
              "the whole runbook.'; "
              "head -c 3000 \"$f\"; fi; true") % shlex.quote(str(worklog))
    return {
        "PreToolUse": {"matcher": "Agent|Task", "hooks": [{"type": "command", "command": guard, "timeout": 10}]},
        "SessionStart": {"matcher": "compact", "hooks": [{"type": "command", "command": resume, "timeout": 10}]},
    }


def in_checkout(path: Path) -> bool:
    return any((p / ".git").exists() for p in (path, *path.parents))


def apply(workspace: Path, repo: Path = REPO) -> dict:
    repo, workspace = repo.resolve(), workspace.resolve()
    if workspace == repo:
        return {"ok": True, "skipped": "the session starts in this repo, so its own settings load"}
    if not repo.is_relative_to(workspace):
        raise ValueError(f"{workspace} is not a folder above this checkout")
    if in_checkout(workspace):
        raise ValueError(f"{workspace} is inside a Git checkout; its tracked settings are left alone")
    mine = repo_settings(repo)
    window = window_of(mine)
    target = workspace / ".claude" / "settings.json"
    record = workspace / ".claude" / RECORD
    current = json.loads(target.read_text()) if target.exists() else {}
    if not isinstance(current, dict):
        raise ValueError(f"{target} is not a JSON object")
    previous = json.loads(record.read_text()) if record.exists() else {}
    if not isinstance(previous, dict) or (previous and previous.get("schema") != SCHEMA):
        raise ValueError(f"{record} has an unknown schema")

    if window:
        current["autoCompactWindow"] = window
    if mine.get("effortLevel"):
        current["effortLevel"] = mine["effortLevel"]
    env = current.get("env") if isinstance(current.get("env"), dict) else {}
    for k in ENV_KEYS:
        if k in (mine.get("env") or {}):
            env[k] = str(mine["env"][k])
    current["env"] = env

    hooks = current.get("hooks") if isinstance(current.get("hooks"), dict) else {}
    old = previous.get("registrations") or {}
    new = registrations(repo)
    for event, item in new.items():
        rows = hooks.get(event) if isinstance(hooks.get(event), list) else []
        rows = [r for r in rows if r != old.get(event)]  # only the entry this script added before
        if item not in rows:
            rows.append(item)
        hooks[event] = rows
    current["hooks"] = hooks

    write_json(target, current)
    write_json(record, {"schema": SCHEMA, "repo": str(repo), "registrations": new})
    return {"ok": True, "settings": str(target), "autoCompactWindow": current.get("autoCompactWindow"),
            "env": {k: env.get(k) for k in ENV_KEYS}, "hooks": sorted(new)}


def default_workspace() -> Path:
    return Path("/home/user")


def self_test() -> int:
    checks = []
    with tempfile.TemporaryDirectory() as d:
        ws = Path(d) / "home-user"
        repo = ws / "alaska-ai-weekly"
        (repo / ".claude").mkdir(parents=True)
        (repo / "scripts").mkdir()
        (repo / ".claude" / "settings.json").write_text(json.dumps({
            "permissions": {"defaultMode": "bypassPermissions"}, "effortLevel": "medium",
            "autoCompactWindow": 400000,
            "env": {"CLAUDE_CODE_SUBAGENT_MODEL": "claude-opus-5-5", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1",
                    "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "400000", "OTHER": "x"}}))
        (ws / ".claude").mkdir()
        foreign = {"matcher": "Bash", "hooks": [{"type": "command", "command": "echo theirs"}]}
        (ws / ".claude" / "settings.json").write_text(json.dumps(
            {"model": "keep-as-is", "env": {"THEIRS": "1"}, "hooks": {"PreToolUse": [foreign]}}))
        r = apply(ws, repo)
        s = json.loads((ws / ".claude" / "settings.json").read_text())
        checks.append((s["autoCompactWindow"] == 400000, "the 400K window is copied up"))
        checks.append((s["env"]["CLAUDE_CODE_AUTO_COMPACT_WINDOW"] == "400000"
                       and s["env"]["CLAUDE_CODE_SUBAGENT_MODEL"] == "claude-opus-5-5"
                       and s["env"]["CLAUDE_CODE_SUBAGENT_MODEL_FORCE"] == "1", "the window and Opus pin env are copied"))
        checks.append(("OTHER" not in s["env"] and s["env"]["THEIRS"] == "1", "only the three env keys are copied, others kept"))
        checks.append(("permissions" not in s and s["model"] == "keep-as-is", "permissions and other keys are never written"))
        pre = s["hooks"]["PreToolUse"]
        checks.append((foreign in pre and any("model_guard.py --hook" in h["hooks"][0]["command"] for h in pre),
                       "the model guard hook is added beside the existing hook"))
        checks.append((s["hooks"]["SessionStart"][0]["matcher"] == "compact", "the worklog compact hook is added"))
        apply(ws, repo)
        s2 = json.loads((ws / ".claude" / "settings.json").read_text())
        checks.append((s2 == s, "a second run changes nothing"))
        checks.append((apply(repo, repo).get("skipped"), "a session that starts in the repo is left alone"))
        (ws / ".git").mkdir()
        try:
            apply(ws, repo)
            checks.append((False, "a workspace inside a Git checkout is refused"))
        except ValueError:
            checks.append((True, "a workspace inside a Git checkout is refused"))
        checks.append((r["autoCompactWindow"] == 400000, "the result reports the window"))
    bad = [m for ok, m in checks if not ok]
    for ok, m in checks:
        print(("ok   " if ok else "FAIL ") + m)
    print("primary_settings self-test:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--workspace", type=Path, default=None)
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if os.environ.get("CLAUDE_CODE_REMOTE") != "true" and a.workspace is None:
        print("primary_settings: not a cloud session, nothing written")
        return 0
    try:
        print("primary_settings: " + json.dumps(apply(a.workspace or default_workspace())))
    except (OSError, ValueError, TypeError) as exc:
        print(f"primary_settings: WARN nothing written ({exc})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
