#!/usr/bin/env python3
"""Every agent of this routine runs on Opus 5.5 at medium effort, and no run can change that.

THE OWNER'S RULE
----------------
December 9th, 2026: "Don't ever run anything on Fable unless I explicitly say so." and "Everything
should run on Opus 5.5 medium by default." Restated December 16th, and on December 17th: "There
better not fucking be a Fable agent to burn my fucking money after I've already told you to correct
that shit." On December 12th a routine run moved agents to Fable by itself, and the night of
December 16th paid for it. A rule in a prompt did not stop that, so this is the lock, in four parts.

1. Every agent file names `model: claude-opus-5-5` itself. None inherits.
2. `.claude/settings.json` sets `env.CLAUDE_CODE_SUBAGENT_MODEL` to claude-opus-5-5 and
   `env.CLAUDE_CODE_SUBAGENT_MODEL_FORCE` to 1. Claude Code's subagent page (read 2026-12-17): "While
   CLAUDE_CODE_SUBAGENT_MODEL_FORCE is on, Claude Code ignores the model field in subagent
   definitions, and Claude can't pass a model when it starts a subagent" (v2.1.257 or later). So an
   agent file or an Agent call that names another model still runs on Opus 5.5. `effortLevel` is
   medium, and no other model key or model variable is set.
3. No agent, prompt, setting or workflow names another Claude model (Fable, Sonnet or Haiku). Prose
   that states the rule ("never Fable") is allowed. A model id is not.
4. The routine runs this first thing at wake. It puts back anything a run or a pull request changed
   and then the run goes on, because the owner's other rule is that a day is never skipped. It exits 2
   only for what it cannot put back by itself (a model id written into a prompt), and the run removes
   that before any agent starts. CI runs `--check` on every pull request and every push to main, so a
   change that breaks this is red before anyone merges it.

No run may change any model setting: an agent's model line, settings.json's model keys or effort,
or the routine's own model. The run that finds a reason to want another model writes it in its
retro for the owner, and changes nothing.

USAGE
-----
  python3 scripts/model_guard.py            # at wake: put everything back, then check
  python3 scripts/model_guard.py --check    # CI: report and exit 1 on any problem, change nothing
  python3 scripts/model_guard.py --self-test
  python3 scripts/model_guard.py --hook     # PreToolUse hook on Agent calls (scripts/primary_settings.py)
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
OPUS = "claude-opus-5-5"
EFFORT = "medium"
PIN = "CLAUDE_CODE_SUBAGENT_MODEL"
FORCE = "CLAUDE_CODE_SUBAGENT_MODEL_FORCE"
# a Claude model id or a model setting that is not Opus 5.5
BAD_ID = re.compile(r"claude-(?:fable|sonnet|haiku)[-a-z0-9.\[\]]*|claude-opus-(?!5-5\b)[0-9][-a-z0-9.\[\]]*", re.I)
BAD_SETTING = re.compile(r"""(?:^\s*model\s*:\s*|["']?model["']?\s*[:=]\s*["']?)(fable|sonnet|haiku|inherit)\b""", re.I | re.M)
SCANNED = (".claude/", "prompts/", "CLAUDE.md", "config/", ".github/workflows/")
SKIP = ("scripts/run_cost.py", "scripts/model_guard.py")  # a price table, and this file


def frontmatter(text):
    if not text.startswith("---"):
        return None, text
    end = text.find("\n---", 3)
    return (text[3:end], text[end:]) if end != -1 else (None, text)


def agent_problems(root):
    out = []
    for f in sorted((root / ".claude" / "agents").glob("*.md")):
        head, _ = frontmatter(f.read_text())
        models = re.findall(r"^model:\s*(\S+)\s*$", head or "", re.M)
        if models != [OPUS]:
            out.append((f"{f.relative_to(root)}", f"names {models or 'no model'}, not exactly {OPUS}", True))
    return out


def settings_problems(root):
    path = root / ".claude" / "settings.json"
    try:
        s = json.loads(path.read_text())
    except (OSError, ValueError) as exc:
        return [(".claude/settings.json", f"unreadable ({exc})", False)]
    out = []
    if s.get("effortLevel") != EFFORT:
        out.append((".claude/settings.json", f"effortLevel is {s.get('effortLevel')!r}, not {EFFORT}", True))
    if "model" in s and s["model"] != OPUS:
        out.append((".claude/settings.json", f"model is {s['model']!r}", True))
    env = s.get("env") or {}
    if env.get(PIN) != OPUS:
        out.append((".claude/settings.json", f"env.{PIN} is {env.get(PIN)!r}, not {OPUS}", True))
    if str(env.get(FORCE)) != "1":
        out.append((".claude/settings.json", f"env.{FORCE} is {env.get(FORCE)!r}, not 1", True))
    for k, v in env.items():
        if k not in (PIN, FORCE) and ("MODEL" in k.upper() or BAD_ID.search(str(v))):
            out.append((".claude/settings.json", f"env.{k} sets a model ({v!r})", True))
    return out


def tracked(root):
    try:
        files = subprocess.run(["git", "ls-files"], cwd=root, capture_output=True, text=True,
                               check=True).stdout.splitlines()
    except (OSError, subprocess.CalledProcessError):
        files = [str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()]
    return [f for f in files if f.startswith(SCANNED) and f not in SKIP
            and not f.endswith((".png", ".webp", ".jpg", ".mp4", ".mp3", ".wav", ".pdf", ".woff2"))]


def text_problems(root):
    out = []
    for rel in tracked(root):
        try:
            text = (root / rel).read_text()
        except (OSError, UnicodeDecodeError):
            continue
        for n, line in enumerate(text.splitlines(), 1):
            for m in list(BAD_ID.finditer(line)) + list(BAD_SETTING.finditer(line)):
                out.append((f"{rel}:{n}", f"names {m.group(0).strip()!r}", False))
    return out


def problems(root=REPO):
    return agent_problems(root) + settings_problems(root) + text_problems(root)


def fix(root=REPO):
    fixed = []
    for f in sorted((root / ".claude" / "agents").glob("*.md")):
        text = f.read_text()
        head, rest = frontmatter(text)
        if head is None or re.findall(r"^model:\s*(\S+)\s*$", head, re.M) == [OPUS]:
            continue
        lines = [l for l in head.split("\n") if not re.match(r"^model:", l)]
        new_head = "\n".join(lines).rstrip("\n") + f"\nmodel: {OPUS}\n"
        if not new_head.startswith("\n"):
            new_head = "\n" + new_head
        new = "---" + new_head + rest[1:]  # rest starts with the newline before the closing ---
        if new != text:
            f.write_text(new)
            fixed.append(str(f.relative_to(root)))
    path = root / ".claude" / "settings.json"
    try:
        raw = path.read_text()
        s = json.loads(raw)
    except (OSError, ValueError):
        return fixed
    before = json.dumps(s, sort_keys=True)
    s["effortLevel"] = EFFORT
    if "model" in s and s["model"] != OPUS:
        del s["model"]
    env = {k: v for k, v in (s.get("env") or {}).items()
           if k in (PIN, FORCE) or not ("MODEL" in k.upper() or BAD_ID.search(str(v)))}
    env[PIN] = OPUS
    env[FORCE] = "1"
    s["env"] = env
    if json.dumps(s, sort_keys=True) != before:
        path.write_text(json.dumps(s, indent=2, ensure_ascii=False) + "\n")
        fixed.append(".claude/settings.json")
    return fixed


# THE HOOK (December 17th, 2026). The film session starts above this repo, so the env pin and its
# force in .claude/settings.json did not load there. scripts/primary_settings.py registers this as a
# PreToolUse hook on Agent and Task at the folder the session starts in. It sees every Agent call
# before it runs and denies one that names a model other than Opus 5.5 or an effort other than
# medium, telling the run to call again without them, so the agent still runs and nothing stops.
# A malformed payload passes unjudged, so a bug here can never stop a run.
HOOK_MODELS = {"", "opus", OPUS, "inherit"}
HOOK_EFFORT = {"", EFFORT}


def verdict(payload):
    """A denial reason for an Agent call on another model or effort, or None."""
    if not isinstance(payload, dict) or payload.get("tool_name") not in ("Agent", "Task"):
        return None
    ti = payload.get("tool_input") or {}
    if not isinstance(ti, dict):
        return None
    model = str(ti.get("model") or "").strip().lower()
    effort = str(ti.get("effort") or "").strip().lower()
    if model not in HOOK_MODELS:
        return (f"MODEL GUARD: this Agent call asks for model {model!r}. Every agent runs on {OPUS} at "
                f"{EFFORT} (owner, December 9th, 2026), never Fable, Sonnet or Haiku. Call the Agent tool "
                "again with the same arguments and no `model` parameter. The agent file pins Opus 5.5.")
    if effort not in HOOK_EFFORT:
        return (f"MODEL GUARD: this Agent call asks for effort {effort!r}. Every agent runs at {EFFORT}. "
                "Call the Agent tool again with no `effort` parameter.")
    return None


def hook():
    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except (ValueError, OSError):
        return 0
    reason = verdict(payload)
    if reason:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
                                                 "permissionDecision": "deny",
                                                 "permissionDecisionReason": reason}}))
    return 0


def report(found):
    for where, what, _ in found:
        print(f"model_guard: {where} {what}")


def self_test():
    checks = []
    with tempfile.TemporaryDirectory() as d:
        root = Path(d)
        (root / ".claude" / "agents").mkdir(parents=True)
        (root / "prompts").mkdir()
        a = root / ".claude" / "agents"
        (a / "good.md").write_text(f"---\nname: good\nmodel: {OPUS}\n---\nbody\n")
        (a / "fable.md").write_text("---\nname: fable\nmodel: claude-fable-5-2\n---\nbody\n")
        (a / "bare.md").write_text("---\nname: bare\ntools: Read\n---\nbody\n")
        (a / "alias.md").write_text("---\nname: alias\nmodel: sonnet\n---\nbody\n")
        (root / ".claude" / "settings.json").write_text(json.dumps(
            {"effortLevel": "high", "model": "claude-fable-5-2", "env": {"ANTHROPIC_MODEL": "fable", "KEEP": "1"}}))
        (root / "prompts" / "run.md").write_text("Never Fable or Sonnet.\nSpawn it with model claude-sonnet-5.\n")
        found = problems(root)
        names = {w.split(":")[0] for w, _, _ in found}
        checks.append((".claude/agents/fable.md" in names, "an agent on Fable is caught"))
        checks.append((".claude/agents/bare.md" in names, "an agent with no model line is caught"))
        checks.append((".claude/agents/alias.md" in names, "an agent on a model alias is caught"))
        checks.append((".claude/agents/good.md" not in names, "an agent on Opus 5.5 passes"))
        checks.append((any(w == "prompts/run.md:2" for w, _, _ in found), "a model id in a prompt is caught"))
        checks.append((not any(w == "prompts/run.md:1" for w, _, _ in found), "prose that states the rule passes"))
        checks.append((any("effortLevel" in x for _, x, _ in found) and any(PIN in x for _, x, _ in found)
                       and any(FORCE in x for _, x, _ in found), "effort, the subagent pin and its force are checked"))
        fix(root)
        left = problems(root)
        checks.append(([w for w, _, _ in left] == ["prompts/run.md:2"],
                       "the fix puts every agent and setting back and leaves only the prompt id"))
        s = json.loads((root / ".claude" / "settings.json").read_text())
        checks.append((s["env"] == {"KEEP": "1", PIN: OPUS, FORCE: "1"} and s["effortLevel"] == EFFORT and "model" not in s,
                       "settings keep their other keys and pin Opus 5.5 medium"))
        checks.append(((a / "bare.md").read_text() == f"---\nname: bare\ntools: Read\nmodel: {OPUS}\n---\nbody\n",
                       "an agent file keeps its body and gains the model line"))
        checks.append((not BAD_ID.search(OPUS) and BAD_ID.search("claude-opus-5") and BAD_ID.search("claude-opus-4-8"),
                       "Opus 5.5 is the only Opus id that passes"))
    ag = lambda **ti: {"tool_name": "Agent", "tool_input": dict(subagent_type="x", prompt="p", **ti)}
    checks.append((verdict(ag()) is None and verdict(ag(model="opus")) is None and verdict(ag(effort="medium")) is None,
                   "the hook lets an Agent call on Opus at medium through"))
    checks.append((all(verdict(ag(model=m)) for m in ("fable", "sonnet", "haiku")) and verdict(ag(effort="high")),
                   "the hook denies an Agent call on another model or effort"))
    checks.append((verdict({"tool_name": "Task", "tool_input": {"model": "fable"}}) is not None
                   and verdict({"tool_name": "Bash", "tool_input": {"model": "fable"}}) is None
                   and verdict({}) is None and verdict("junk") is None, "the hook judges only Agent and Task calls"))
    bad = [m for ok, m in checks if not ok]
    for ok, m in checks:
        print(("ok   " if ok else "FAIL ") + m)
    if bad:
        sys.exit(1)
    print("model_guard self-test passed")


def main():
    ap = argparse.ArgumentParser(description="Every agent runs on Opus 5.5 medium.")
    ap.add_argument("--check", action="store_true", help="report and exit 1, change nothing (CI)")
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--hook", action="store_true", help="PreToolUse hook on Agent calls, payload on stdin")
    a = ap.parse_args()
    if a.hook:
        return hook()
    if a.self_test:
        return self_test()
    if a.check:
        found = problems()
        report(found)
        print("model_guard: every agent runs on Opus 5.5 medium" if not found else
              f"model_guard: {len(found)} problem(s), see above")
        sys.exit(1 if found else 0)
    fixed = fix()
    for f in fixed:
        print(f"model_guard: PUT BACK {f} to {OPUS} at {EFFORT}. Commit this file, and name it in the retro.")
    left = problems()
    report(left)
    if left:
        print(f"model_guard: exit 2. Replace each model id above with {OPUS}, commit, and run this again "
              "before any agent starts.")
        sys.exit(2)
    print("model_guard: every agent runs on Opus 5.5 medium")


if __name__ == "__main__":
    sys.exit(main())
