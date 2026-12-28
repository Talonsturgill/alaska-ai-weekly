#!/usr/bin/env python3
"""GATE 0F: the editor reads the VO script against claims.json BEFORE the first synth.

WHY THIS EXISTS (machine pass 2026-11-09; queue: editor wording check runs after the VO is
synthesized). On 11-09 the editor's first read of the narration came after the synth, at the
panel, and found five wording risks in the spoken line ("the party gets" where the claim says
requests, "searchable", a present tense, the scope of "downloads", "everything else is a yes").
Fixing them cost a full re-synth, and three more were shipped as disclosed risks rather than pay a
third. The same class bit on 10-09 (caption-vs-vo-claim-wording: "would recover" against a claim
that says "can recover") and on 11-01, where Gate 0E's cold read failed twice. Gate 0E is a NAIVE
read on purpose (the VO text only), so it can never compare wording to the evidence, and
vo_claims_check is mechanical. The editor is the only reader who does that, and it read too late.

So vo_synth_gemini.py refuses to spend a TTS call until out/dispatch/editor_vo.json exists, says
ship true, and is STAMPED with the sha256 of the vo_script.txt and claims.json it was given. Any
later edit to either changes the hash, and the synth asks for a fresh read, which is the point:
a wording fix made after the editor is a wording fix nobody checked.

  # the editor agent (no-spawn) is given vo_script.txt and claims.json and writes
  #   out/dispatch/editor_vo.json  {"ship": true|false, "findings": [{"line": n, "risk": "...", "fix": "..."}]}
  python3 scripts/editor_vo_check.py --stamp    # binds that verdict to the current script and claims
  python3 scripts/editor_vo_check.py            # exit 0 when the receipt is current, 1 otherwise
  python3 scripts/editor_vo_check.py --self-test

--stamp also refuses a script whose opening and closing lines phrase one count two ways (machine
pass 2026-12-02, queue vo-hook-vs-outro-framing): Ep1202 opened on "Eight yes, none no" and closed
on "Eight yeas, zero nays", the editor flagged it at the panel after Gate 0F had passed the script,
and a listener hears two different tallies. A tally is a quantity (a number word, a digit, none,
zero, all) directly before a vote word (yes, yea, aye, no, nay and their plurals). When the first two
and the last two lines both carry tallies, their quantity words and vote words must match.

--stamp also refuses a line that breaks the `requires` of a claim it cites (machine pass 2026-12-05,
queue panel-verb-vs-0f-verb): a quoted never 'X' phrase on a citing line, or a short "say W" phrase
that no citing line carries. An editor who reads a required phrase as said another way records why in
editor_vo.json "wording_waivers": {"c6": "..."}; a banned phrase is never waived.
"""
import hashlib
import json
import os
import re
import sys
import tempfile

_QTY = set("zero none no all one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
           "fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty".split())
_VOTE = {"yes", "yeses", "yea", "yeas", "aye", "ayes", "no", "noes", "nay", "nays"}


def tallies(text):
    """[(quantity, vote word)] in the order spoken, e.g. "Eight yes, none no" -> [(eight, yes), (none, no)]."""
    w = re.findall(r"[a-z0-9]+", text.lower())
    out, i = [], 0
    while i < len(w) - 1:
        if (w[i] in _QTY or w[i].isdigit()) and w[i + 1] in _VOTE:
            out.append((w[i], w[i + 1]))
            i += 2          # the vote word is never the next tally's quantity ("none no, no member")
        else:
            i += 1
    return out


def bookend_tallies(script):
    """None when the count is phrased the same at both ends (or only once), else the message."""
    lines = [ln.strip() for ln in script.splitlines() if ln.strip()]
    if len(lines) < 3:
        return None
    a, b = tallies(" ".join(lines[:2])), tallies(" ".join(lines[-2:]))
    if not a or not b or a == b:
        return None
    say = lambda t: ", ".join(f"{q} {v}" for q, v in t)
    return (f"the opening says the count as '{say(a)}' and the close as '{say(b)}': a listener hears two tallies. "
            f"Phrase it the same way at both ends (one quantity word and one vote word each), then re-read and stamp")


# THE CLAIM'S OWN WORDING RULES, CHECKED AT THE STAMP (machine pass 2026-12-05; queue
# panel-verb-vs-0f-verb). On 12-05 Gate 0F chose "counted" to pair the hook with the outro, and the
# film editor then hard-blocked it at the panel because claim c6 says "say Fish and Game marked them";
# a VO patch and a re-read fixed what the stamp could have refused. A claim's `requires` already
# carries the wording the fact-check settled, in two shapes this reads mechanically:
#   never 'X' (or 'Y')   a quoted phrase no line citing that claim may say
#   say W (or V)         a short phrase (up to four words) at least one line citing it must say
# Anything longer or conditional ("say only what was tested", "say 'X' if voiced") stays the
# editor's read. Lines map to claims through vo_script.json's per-line `claims`, by index.
_QUOTED = re.compile(r"(?<![A-Za-z])['\"]([^'\"]+?)['\"](?![A-Za-z])")
_SAY = re.compile(r"(?:^|[;,.]\s*)say\s+([^,;.]+)", re.I)
_SAY_SKIP = re.compile(r"^(only|so|what|which|whether|how|that|it\b|nothing)|\bif\b|\bon screen\b|['\"]", re.I)
_SAY_TRIM = re.compile(r"\s+(as the paper does|as the source does|them|it|so)$", re.I)
_STOP = {"a", "an", "the", "to", "of", "and", "has", "have", "been", "is", "was", "it", "them", "in", "on"}


def _words(t):
    return re.findall(r"[a-z0-9]+(?:['-][a-z0-9]+)*", t.lower())


def _has(line, phrase):
    """The exact phrase, as whole words."""
    return re.search(r"(?<![a-z0-9'-])" + re.escape(" ".join(_words(phrase))) + r"(?![a-z0-9'-])",
                     " ".join(_words(line))) is not None


def _says(line, phrase):
    """Every content word of the phrase is in the line ("set ... to start" says "set to start")."""
    need = [w for w in _words(phrase) if w not in _STOP] or _words(phrase)
    have = set(_words(line))
    return bool(need) and all(w in have for w in need)


def wording_rules(requires):
    """(banned phrases, [required alternatives]) parsed from one claim's requires list."""
    banned, required = [], []
    for r in requires or []:
        if not isinstance(r, str):
            continue
        for seg in re.split(r";|\.\s", r):
            masked = _QUOTED.sub(lambda m: "'" + "x" * len(m.group(1)) + "'", seg)   # a never inside a quote is not a rule
            m = re.search(r"\bnever\b", masked, re.I)
            if m:
                banned += [q.group(1).strip() for q in _QUOTED.finditer(seg) if q.start() > m.start() and q.group(1).strip()]
        for m in _SAY.finditer(r):
            phrase = re.split(r"\s+never\b", m.group(1).strip(), flags=re.I)[0].strip(" .")
            if not phrase or _SAY_SKIP.search(phrase) or phrase.isupper():   # caps name an on-screen card
                continue
            phrase = _SAY_TRIM.sub("", phrase)
            alts = [a.strip() for a in re.split(r"\s+or\s+", phrase) if a.strip()]
            if alts and all(len(a.split()) <= 4 for a in alts):
                required.append(alts)
    return banned, required


def wording_findings(script, vo_script, claims, waivers=None):
    """Messages for lines that break a cited claim's settled wording; [] when clean or unmappable.
    `waivers` ({claim id: reason}, from editor_vo.json `wording_waivers`) excuses a REQUIRED phrase the
    editor read as said another way; a banned phrase is never waived."""
    lines = [ln.strip() for ln in script.splitlines() if ln.strip()]
    rows = (vo_script or {}).get("lines") if isinstance(vo_script, dict) else None
    if not rows or len(rows) != len(lines):
        return []
    waivers = {k: v for k, v in (waivers or {}).items() if isinstance(v, str) and v.strip()}
    by_id = {c.get("id"): c for c in ((claims or {}).get("claims") or []) if isinstance(c, dict)}
    cited = {}
    for i, row in enumerate(rows):
        for cid in (row.get("claims") or []) if isinstance(row, dict) else []:
            cited.setdefault(cid, []).append(i)
    out = []
    for cid, idx in cited.items():
        banned, required = wording_rules((by_id.get(cid) or {}).get("requires"))
        for b in banned:
            for i in idx:
                if _has(lines[i], b):
                    out.append(f"line {i} cites {cid}, whose requires says never '{b}', and the line says it")
        if cid in waivers:
            continue
        for alts in required:
            if not any(_says(lines[i], a) for i in idx for a in alts):
                out.append(f"{cid} requires 'say {' or '.join(alts)}', and no line citing it (line(s) "
                           f"{', '.join(map(str, idx))}) does; use those words, or if the editor reads it as "
                           f"said another way, record why in editor_vo.json wording_waivers {{\"{cid}\": \"...\"}}")
    return out


REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(REPO, "out", "dispatch")
REMEDY = ("give the editor agent vo_script.txt and claims.json (wording against each cited claim: "
          "verbs, tense, scope, absolutes), apply its fixes to the script, write its verdict to "
          "out/dispatch/editor_vo.json, then run python3 scripts/editor_vo_check.py --stamp")


def _sha(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def stamp(out=OUT):
    rp = os.path.join(out, "editor_vo.json")
    try:
        rec = json.load(open(rp))
    except (OSError, ValueError) as exc:
        return 1, f"editor_vo_check: no editor verdict to stamp ({exc}). {REMEDY}"
    if rec.get("ship") is not True:
        n = len(rec.get("findings") or [])
        return 1, (f"editor_vo_check: the editor returned ship {rec.get('ship')!r} with {n} finding(s). "
                   "Fix the script and re-run the editor; a verdict that does not ship is never stamped")
    # A RUNNER'S REASON IS NOT AN EDITOR'S READ (weekly pass 2026-12-28; queue runner-self-verdict). On 12-27 a
    # film-runner set this file to ship true itself and wrote its own `ship_basis`; no editor card carries
    # that field, so a verdict that does is refused and the step goes back to a real editor read.
    if "ship_basis" in rec:
        return 1, ("editor_vo_check: not stamped, the verdict carries a ship_basis, which no editor read writes: "
                   "a runner or the main session set this verdict. Brief the editor agent, save its returned JSON "
                   "unchanged to out/dispatch/editor_vo.json, then --stamp")
    try:
        why = bookend_tallies(open(os.path.join(out, "vo_script.txt")).read())
    except OSError:
        why = None
    if why:
        return 1, f"editor_vo_check: not stamped, {why}"
    try:
        found = wording_findings(open(os.path.join(out, "vo_script.txt")).read(),
                                 json.load(open(os.path.join(out, "vo_script.json"))),
                                 json.load(open(os.path.join(out, "claims.json"))),
                                 rec.get("wording_waivers"))
    except (OSError, ValueError):
        found = []
    if found:
        return 1, ("editor_vo_check: not stamped, the script breaks a cited claim's settled wording: "
                   + " | ".join(found))
    rec["script_sha256"] = _sha(os.path.join(out, "vo_script.txt"))
    rec["claims_sha256"] = _sha(os.path.join(out, "claims.json"))
    with open(rp, "w") as fh:
        json.dump(rec, fh, indent=1)
    return 0, f"editor_vo_check: stamped the editor's ship verdict to vo_script.txt {rec['script_sha256'][:12]}"


def check(out=OUT):
    rp = os.path.join(out, "editor_vo.json")
    try:
        rec = json.load(open(rp))
    except (OSError, ValueError):
        return 1, f"GATE 0F: no editor verdict on the VO script before the synth. {REMEDY}"
    if rec.get("ship") is not True:
        return 1, f"GATE 0F: the editor's verdict is ship {rec.get('ship')!r}. {REMEDY}"
    for name, key in (("vo_script.txt", "script_sha256"), ("claims.json", "claims_sha256")):
        p = os.path.join(out, name)
        if not os.path.exists(p):
            return 1, f"GATE 0F: {name} is missing, nothing to compare the editor's read against"
        if rec.get(key) != _sha(p):
            why = "was never stamped" if not rec.get(key) else "changed after the editor read it"
            return 1, f"GATE 0F: {name} {why}. {REMEDY}"
    return 0, f"GATE 0F: the editor's ship verdict is current for this script and claim set"


def _self_test():
    bad = []
    with tempfile.TemporaryDirectory(prefix="editor-vo-") as d:
        open(os.path.join(d, "vo_script.txt"), "w").write("Alaska's courts won't let staff transcribe hearings.\n")
        open(os.path.join(d, "claims.json"), "w").write('{"claims": []}')
        if check(d)[0] != 1:
            bad.append("no receipt should fail")
        json.dump({"ship": False, "findings": [{"line": 0, "risk": "scope"}]}, open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 1:
            bad.append("a ship false verdict must not stamp")
        json.dump({"ship": True, "findings": []}, open(os.path.join(d, "editor_vo.json"), "w"))
        if check(d)[0] != 1:
            bad.append("an unstamped verdict should fail")
        json.dump({"ship": True, "findings": [], "ship_basis": "runner read the 0E notes"},
                  open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 1:
            bad.append("a verdict with a runner's ship_basis must not stamp")
        json.dump({"ship": True, "findings": []}, open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 0 or check(d)[0] != 0:
            bad.append("a stamped ship verdict should pass")
        open(os.path.join(d, "vo_script.txt"), "a").write("A judge opens the AI transcript.\n")
        if check(d)[0] != 1:
            bad.append("a script edit after the stamp should fail")
        stamp(d)
        open(os.path.join(d, "claims.json"), "w").write('{"claims": [{"id": "c1"}]}')
        if check(d)[0] != 1:
            bad.append("a claims edit after the stamp should fail")
        # 12-02: "Eight yes, none no" at the hook against "Eight yeas, zero nays" at the close
        open(os.path.join(d, "vo_script.txt"), "w").write(
            "The council approved it. Eight yes, none no, no member questions.\nMiddle line.\nAnother.\n"
            "The council approved the contract.\nEight yeas, zero nays, and no member questions.\n")
        json.dump({"ship": True, "findings": []}, open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 1:
            bad.append("a count phrased two ways at open and close must not stamp")
        open(os.path.join(d, "vo_script.txt"), "w").write(
            "Eight yeas, zero nays.\nMiddle.\nAnother.\nClose.\nEight yeas, zero nays, on the record.\n")
        if stamp(d)[0] != 0:
            bad.append("the same count at both ends should stamp")
        if tallies("Eight yes, none no, no member questions") != [("eight", "yes"), ("none", "no")]:
            bad.append("a vote word is not the next tally's quantity")
        if tallies("No member questions, no source ties it") != []:
            bad.append("'no member' is not a tally")
        # 12-05: Gate 0F chose "counted"; claim c6 says "say Fish and Game marked them"
        claims = {"claims": [
            {"id": "c6", "requires": ["never 'staff' or 'by hand' as a stated fact; say Fish and Game marked them"]},
            {"id": "c2", "requires": ["Verbatim phrase 'a desk that never sleeps', attribute on screen"]},
            {"id": "c9", "requires": ["say PROPOSED", "say per NOAA on screen", "say only what was tested"]}]}
        json.dump(claims, open(os.path.join(d, "claims.json"), "w"))
        rows = {"lines": [{"idx": 0, "claims": ["c6"]}, {"idx": 1, "claims": ["c2"]}, {"idx": 2, "claims": ["c9"]}]}
        json.dump(rows, open(os.path.join(d, "vo_script.json"), "w"))
        body = "\nHe calls it a desk that never sleeps.\nThe model was tested.\n"
        open(os.path.join(d, "vo_script.txt"), "w").write("Fish and Game counted every caribou." + body)
        json.dump({"ship": True, "findings": []}, open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 1:
            bad.append("'counted' where the claim says 'say Fish and Game marked them' must not stamp")
        open(os.path.join(d, "vo_script.txt"), "w").write("Fish and Game marked every caribou." + body)
        if stamp(d)[0] != 0:
            bad.append("the claim's own verb should stamp (caps, on-screen and 'say only' rules are not phrases)")
        open(os.path.join(d, "vo_script.txt"), "w").write("Fish and Game staff marked every caribou." + body)
        if stamp(d)[0] != 1:
            bad.append("a quoted never phrase ('staff') on a citing line must not stamp")
        open(os.path.join(d, "vo_script.txt"), "w").write("Fish and Game counted every caribou." + body)
        json.dump({"ship": True, "findings": [], "wording_waivers": {"c6": "counted is the same act here"}},
                  open(os.path.join(d, "editor_vo.json"), "w"))
        if stamp(d)[0] != 0:
            bad.append("an editor waiver with a reason should excuse a required phrase")
        open(os.path.join(d, "vo_script.txt"), "w").write("Fish and Game staff counted every caribou." + body)
        if stamp(d)[0] != 1:
            bad.append("a waiver must never excuse a banned phrase")
        open(os.path.join(d, "vo_script.json"), "w").write('{"lines": [{"idx": 0, "claims": ["c6"]}]}')
        if stamp(d)[0] != 0:
            bad.append("a vo_script.json that does not map line for line is skipped, not guessed")
    print("editor_vo_check self-test:", "FAIL " + "; ".join(bad) if bad else "PASS (17 cases)")
    return 1 if bad else 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if argv[:1] == ["--self-test"]:
        return _self_test()
    code, msg = stamp() if argv[:1] == ["--stamp"] else check()
    print(msg)
    return code


if __name__ == "__main__":
    sys.exit(main())
