#!/usr/bin/env python3
"""Every plate and tag maps to a claim, and no plate hedges or quantifies past what its claim says.

WHY THIS EXISTS (machine pass 2026-12-26; queue plate-claim-map, prior bite cast-state-vs-claim-wording
2026-10-10). Ep1225 round 4 closed on the plate FOR NOW · MOSTLY THE TEACHER'S CALL. It was copied
from angle.json's one_point ("mostly the teacher's call"); no claim carried "mostly", and c7 ("AI
generally is not recommended or allowed in most district classrooms") contradicts it. It passed
claims_contract_check, board_claims_check ("mostly" is no status word), Gate 0 and three editor reads,
and only round 4 seats 2 and 3 caught it, after that round had cleared the bar, so a fifth round was
spent correcting a sentence a script can read. Three modes, one rule:

  SOURCE (make_cut, before a frame): every `<Plate text="...">` (any JSX component whose name ends in
        Plate) and every SVG `<text>` literal carrying the plate separator ' · ' in the episode source
        is mapped to claim ids by script, in this order:
          1. an explicit `claim="c7"` or `claims={["c7", "c8"]}` prop on a Plate (declare it in the
             episode's Plate props), or `data-claim="c7"` on a <text>;
          2. the whole string equals a claim's approved on_screen string;
          3. the whole string equals a board beat's `draw.annotation` (its `claims` list, or narration);
          4. every ' · ' segment equals a segment of a claim's on_screen or of a board annotation.
        FAIL  a plate no step maps (the unmapped segments are named).
        FAIL  a hedge or quantifier on the plate (HEDGES below) that none of its mapped claims carries
              in spoken, on_screen or verbatim_source. A narration-only plate carries none.
        A plate whose text is not a literal is printed as not read, so coverage is never assumed.
  BOARD (Gate 0A, inside storyboard_check): the same hedge rule on every beat annotation against the
        claims the beat cites. Boards dated before FIRST_DATE are not checked.
  ANGLE (end of Phase 3.5, `--angle`): angle.json's one_point and thesis against every claim in
        claims.json; FAIL a hedge or quantifier no claim carries, so the room never starts from an
        overstated thesis. The shipped 12-25 angle fails it on "mostly", the root of the false plate.

The words are matched whole and case-insensitively; "most" does not license "mostly" (c7 says most
classrooms, not mostly the teacher's call). The fix is always the words: cite the claim that says it,
or say what the claim says.

    python3 scripts/plate_claims_check.py [episode.tsx] [--board storyboard.json] [--claims claims.json]
    python3 scripts/plate_claims_check.py --angle [angle.json] [--claims claims.json]
    python3 scripts/plate_claims_check.py --self-test
"""
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DEFAULT_CLAIMS = os.path.join(REPO, "out", "dispatch", "claims.json")
DEFAULT_BOARD = os.path.join(REPO, "out", "dispatch", "storyboard.json")
DEFAULT_ANGLE = os.path.join(REPO, "out", "dispatch", "angle.json")
FIRST_DATE = "2026-12-25"
NARRATION = "narration"
SEP = "\u00b7"

# Hedges and quantifiers: each one changes how much of the world a sentence claims.
HEDGES = ("for now", "right now", "mostly", "only", "all", "every", "most", "generally", "today",
          "always", "never", "nearly", "almost", "largely", "entirely")


def _norm(t):
    t = (t or "").replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    return re.sub(r"\s+", " ", t).strip().lower()


def _segments(t):
    return [s for s in (_norm(x) for x in (t or "").split(SEP)) if s]


def hedges_in(text):
    """The HEDGES phrases found in text, whole words, case-insensitive, in list order."""
    n = " " + re.sub(r"[^a-z0-9']+", " ", _norm(text).replace(SEP, " ")) + " "
    return [h for h in HEDGES if f" {h} " in n]


def claim_index(claims):
    out = {}
    for c in (claims.get("claims") if isinstance(claims, dict) else claims) or []:
        if isinstance(c, dict) and c.get("id"):
            out[str(c["id"])] = c
    return out


def claim_text(c):
    return " ".join(str(c.get(k) or "") for k in ("spoken", "on_screen", "verbatim_source"))


def unlicensed(text, ids, index):
    """Hedges on `text` that none of the claims `ids` carries."""
    carried = set()
    for i in ids:
        if i in index:
            carried.update(hedges_in(claim_text(index[i])))
    return [h for h in hedges_in(text) if h not in carried]


def board_annotations(sb):
    """[(beat id, annotation, [claim ids])] for every beat with a plate."""
    out = []
    for bt in (sb or {}).get("beats") or []:
        d = bt.get("draw") if isinstance(bt.get("draw"), dict) else {}
        a = d.get("annotation")
        if not isinstance(a, str) or _norm(a) in ("", "none"):
            continue
        ids = bt.get("claims") or d.get("claims") or []
        out.append((bt.get("id"), a, [str(i) for i in ids]))
    return out


def build_maps(index, sb):
    """(whole-string map, segment map): normalized text -> set of claim ids."""
    whole, seg = {}, {}
    for cid, c in index.items():
        on = c.get("on_screen")
        if isinstance(on, str) and on.strip():
            whole.setdefault(_norm(on), set()).add(cid)
            for s in _segments(on):
                seg.setdefault(s, set()).add(cid)
    for _bid, a, ids in board_annotations(sb):
        whole.setdefault(_norm(a), set()).update(ids)
        for s in _segments(a):
            seg.setdefault(s, set()).update(ids)
    return whole, seg


def map_plate(text, explicit, whole, seg):
    """(claim ids or None, unmapped segments, how)."""
    if explicit:
        return set(explicit), [], "explicit"
    n = _norm(text)
    if n in whole and whole[n]:
        return set(whole[n]), [], "whole"
    ids, missing = set(), []
    for s in _segments(text):
        if s in seg and seg[s]:
            ids |= seg[s]
        else:
            missing.append(s.upper())
    if missing or not ids:
        return None, missing or [text], "unmapped"
    return ids, [], "segments"


# ---- reading the episode source ----

def _tags(src, name_re):
    """(line, name, attribute text) for each opening tag whose name matches name_re, braces balanced."""
    out = []
    for m in re.finditer(r"<(" + name_re + r")(?=[\s/>])", src):
        i, depth, quote = m.end(), 0, None
        while i < len(src):
            c = src[i]
            if quote:
                if c == quote:
                    quote = None
            elif c in "\"'`" and depth == 0:
                quote = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            elif c == ">" and depth == 0:
                break
            i += 1
        out.append((src.count("\n", 0, m.start()) + 1, m.group(1), src[m.end():i]))
    return out


def _attr(attrs, key):
    m = re.search(r"(?<![\w.])" + re.escape(key) + r"\s*=\s*", attrs)
    if not m:
        return None, False
    i = m.end()
    if i < len(attrs) and attrs[i] in "\"'":
        j = attrs.index(attrs[i], i + 1)
        return attrs[i + 1:j], True
    if i < len(attrs) and attrs[i] == "{":
        depth, j = 0, i
        while j < len(attrs):
            depth += attrs[j] == "{"
            depth -= attrs[j] == "}"
            if depth == 0:
                inner = attrs[i + 1:j].strip()
                lit = re.fullmatch(r"([\"'])(.*)\1", inner, re.S)
                return (lit.group(2), True) if lit else (inner, False)
            j += 1
    return None, False


def _explicit(attrs):
    for key in ("claim", "data-claim"):
        v, lit = _attr(attrs, key)
        if v and lit:
            return [x.strip() for x in v.split(",") if x.strip()]
    v, _ = _attr(attrs, "claims")
    if v:
        return re.findall(r"[\"'](c\d+[a-z]?|narration)[\"']", v)
    return []


def source_plates(src):
    """(line, text or None, explicit ids, raw) for every plate and separator tag in the source."""
    out = []
    for line, _name, attrs in _tags(src, r"(?=[A-Z])[\w.]*Plate"):
        v, lit = _attr(attrs, "text")
        if v is None:
            continue
        out.append((line, v if lit else None, _explicit(attrs), v))
    for m in re.finditer(r"<text\b([^>]*)>([^<>{}]*)</text>", src):
        body = m.group(2).strip()
        if SEP in body:
            out.append((src.count("\n", 0, m.start()) + 1, body, _explicit(m.group(1)), body))
    return sorted(out)


def check_source(src, claims, sb):
    index = claim_index(claims)
    whole, seg = build_maps(index, sb)
    fails, unread, read = [], [], 0
    for line, text, explicit, raw in source_plates(src):
        if text is None:
            unread.append((line, raw))
            continue
        read += 1
        bad_ids = [i for i in explicit if i != NARRATION and i not in index]
        if bad_ids:
            fails.append((line, text, f"cites {', '.join(bad_ids)}, which claims.json does not have"))
            continue
        ids, missing, how = map_plate(text, explicit, whole, seg)
        if ids is None:
            fails.append((line, text, "maps to no claim (no claim on_screen or board annotation carries "
                          + " · ".join(missing) + "); write the words of its board annotation or claim, or name the "
                          "claim: claim=\"cN\" on a Plate (declare claim?: string in the episode's Plate "
                          "props) or data-claim=\"cN\" on a <text>"))
            continue
        extra = unlicensed(text, ids - {NARRATION}, index)
        if extra:
            cited = ", ".join(sorted(ids))
            fails.append((line, text, f"says {', '.join(repr(h) for h in extra)}, which {cited} never says "
                          "(spoken, on_screen or verbatim_source); say what the claim says"))
    return fails, unread, read


def analyze_board(sb, claims):
    """Gate 0A: {'problems', 'checked', 'skipped'} for the hedge rule on board annotations."""
    if str((sb or {}).get("run_date") or "") < FIRST_DATE:
        return {"problems": [], "checked": 0, "skipped": f"board dated before {FIRST_DATE}"}
    index = claim_index(claims)
    problems, checked = [], 0
    for bid, a, ids in board_annotations(sb):
        checked += 1
        extra = unlicensed(a, [i for i in ids if i != NARRATION], index)
        if extra:
            problems.append(f"beat {bid} plate '{a}' says {', '.join(repr(h) for h in extra)}, which its "
                            f"claims ({', '.join(ids) or 'none'}) never say; say what the claim says")
    return {"problems": problems, "checked": checked, "skipped": ""}


def check_angle(angle, claims):
    index = claim_index(claims)
    problems = []
    for key in ("one_point", "thesis"):
        text = angle.get(key)
        if not isinstance(text, str):
            continue
        extra = unlicensed(text, list(index), index)
        if extra:
            problems.append(f"angle {key} says {', '.join(repr(h) for h in extra)}, which no claim in "
                            "claims.json says; the plates and VO inherit the thesis, so word it as the claims do")
    return problems


def _this_runs_episode():
    sys.path.insert(0, os.path.join(REPO, "scripts"))
    from caption_band_check import default_targets
    return default_targets()


def _load(path, default=None):
    if path and os.path.exists(path):
        return json.load(open(path))
    return default


def _self_test():
    claims = {"claims": [
        {"id": "c7", "spoken": "For now, Meinert says AI is generally not recommended or allowed in most district classrooms.",
         "on_screen": "MEINERT \u00b7 AI GENERALLY NOT ALLOWED IN MOST CLASSROOMS",
         "verbatim_source": "AI generally is not recommended or allowed in most district classrooms."},
        {"id": "c8", "spoken": "When a teacher does allow AI on an assignment, he says they have to spell out the rules for using it.",
         "on_screen": "AI ON AN ASSIGNMENT \u00b7 TEACHER SETS THE RULES", "verbatim_source": "teachers must be prescriptive"},
        {"id": "c3", "spoken": "About two dozen parents took part.", "on_screen": "ABOUT 24 PARENTS \u00b7 IN THE ROOM",
         "verbatim_source": "Around two dozen parents took part"},
    ]}
    sb = {"run_date": "2026-12-25", "beats": [
        {"id": 10, "draw": {"annotation": "ONE LINE \u00b7 ONE NOTCH"}, "claims": ["c8"]},
        {"id": 11, "draw": {"annotation": "LINE THREE \u00b7 NOTCH THREE"}, "claims": ["narration"]},
        {"id": 28, "draw": {"annotation": "IF ALLOWED \u00b7 TEACHER SPELLS OUT THE RULES"}, "claims": ["c7", "c8"]},
        {"id": 29, "draw": {"annotation": "none"}, "claims": ["narration"]},
    ]}
    good = ('const A = () => <g>\n'
            '  <Plate text="MEINERT \u00b7 AI GENERALLY NOT ALLOWED IN MOST CLASSROOMS" y={490} />\n'
            '  <Plate text="ABOUT 24 PARENTS \u00b7 IN THE ROOM" y={1250} />\n'
            '  <Plate text="IF ALLOWED \u00b7 TEACHER SPELLS OUT THE RULES" tone="violet" p={x > 1 ? 1 : 0} />\n'
            '  <Plate text="LINE THREE \u00b7 NOTCH THREE" />\n'
            '  <Plate text="TEACHER SETS THE RULES \u00b7 ONE NOTCH" />\n'
            '  <Plate text={`${n} PARENTS`} />\n'
            '  <text x={0} y={-50} fontSize={22}>AI ON AN ASSIGNMENT \u00b7 TEACHER SETS THE RULES</text>\n'
            '  <text x={0}>DRAFT</text>\n'
            '</g>;\n')
    f, u, r = check_source(good, claims, sb)
    assert f == [] and r == 6 and [x[0] for x in u] == [7], (f, u, r)
    # round 4's closing plate: unmapped against the round 5 board, hedge fail against its own board
    bad = '<Plate text="FOR NOW \u00b7 MOSTLY THE TEACHER\'S CALL" y={1250} size={28} />\n'
    f, _, _ = check_source(bad, claims, sb)
    assert len(f) == 1 and "maps to no claim" in f[0][2], f
    sb4 = json.loads(json.dumps(sb))
    sb4["beats"][2]["draw"]["annotation"] = "FOR NOW \u00b7 MOSTLY THE TEACHER'S CALL"
    f, _, _ = check_source(bad, claims, sb4)
    assert len(f) == 1 and "'mostly'" in f[0][2] and "for now" not in f[0][2], f
    assert analyze_board(sb, claims)["problems"] == []
    p4 = analyze_board(sb4, claims)["problems"]
    assert len(p4) == 1 and "beat 28" in p4[0] and "'mostly'" in p4[0], p4
    # an explicit claim prop maps a plate, and a hedge the claim lacks still fails
    f, _, _ = check_source('<Plate text="ONLY THE TEACHER" claim="c8" />', claims, sb)
    assert len(f) == 1 and "'only'" in f[0][2], f
    f, _, _ = check_source('<Plate text="ONLY THE TEACHER" claims={["c9"]} />', claims, sb)
    assert len(f) == 1 and "does not have" in f[0][2], f
    f, _, _ = check_source('<text x={0} data-claim="c3">TWO DOZEN \u00b7 IN ONE ROOM</text>', claims, sb)
    assert f == [], f
    f, _, _ = check_source('<SignPlate text="AI ON AN ASSIGNMENT \u00b7 ALL CLASSROOMS" />', claims, sb)
    assert len(f) == 1 and "ALL CLASSROOMS" in f[0][2], f
    # whole words: ALLOWED is not ALL, MOSTLY is not MOST
    assert hedges_in("AI GENERALLY NOT ALLOWED IN MOST CLASSROOMS") == ["most", "generally"]
    assert hedges_in("Mostly the teacher's call, for now") == ["for now", "mostly"]
    # angle: the shipped 12-25 one_point carries 'mostly', which no claim does
    pa = check_angle({"one_point": "Right now, AI on an assignment is mostly the teacher's call.",
                      "thesis": "Meinert says AI is generally not allowed in most classrooms."}, claims)
    assert len(pa) == 1 and "one_point" in pa[0] and "'mostly'" in pa[0] and "'right now'" in pa[0], pa
    assert analyze_board({"run_date": "2026-12-24", "beats": sb4["beats"]}, claims)["problems"] == []
    print("plate_claims_check self-test: PASS")
    return 0


def _opt(argv, flag):
    if flag in argv:
        i = argv.index(flag)
        v = argv[i + 1] if i + 1 < len(argv) else None
        del argv[i:i + 2]
        return v
    return None


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if "--self-test" in argv:
        return _self_test()
    claims_path = _opt(argv, "--claims") or DEFAULT_CLAIMS
    claims = _load(claims_path)
    if claims is None:
        print(f"FAIL plate_claims_check: no claims.json at {claims_path}")
        return 1
    if "--angle" in argv:
        argv.remove("--angle")
        apath = argv[0] if argv else DEFAULT_ANGLE
        angle = _load(apath)
        if angle is None:
            print(f"FAIL angle_claims_check: no angle.json at {apath}")
            return 1
        probs = check_angle(angle, claims)
        for p in probs:
            print(f"FAIL angle_claims_check: {p}")
        print(f"angle_claims_check: one_point and thesis read against {len(claim_index(claims))} claims, "
              f"{len(probs)} failing")
        return 1 if probs else 0
    board_path = _opt(argv, "--board") or DEFAULT_BOARD
    sb = _load(board_path, {})
    files = argv or _this_runs_episode()
    bad = 0
    for path in files:
        src = open(path).read()
        rel = os.path.relpath(path, REPO)
        fails, unread, read = check_source(src, claims, sb)
        for line, raw in unread:
            print(f"  not read {rel}:{line}  text={{{raw}}} (not a literal; its words were not mapped to a claim)")
        for line, text, why in fails:
            print(f"FAIL {rel}:{line}  plate '{text}' {why}")
        bad += len(fails)
        print(f"plate_claims_check: {rel}: {read} plates read against claims and the board, {len(unread)} not "
              f"read, {len(fails)} failing")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
