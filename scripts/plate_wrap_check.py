#!/usr/bin/env python3
"""A plate that wraps breaks AT its separators and drops them; no line ends or starts on one.

WHY THIS EXISTS (machine pass 2026-12-26; queue plate-wrap-separator, repeat 2). Ep1226 S7 shipped
the plate PROPOSAL SAYS · FAR FROM CARE · LITTLE INFO TILL NEXT VISIT hand-split as
['PROPOSAL SAYS ·', 'FAR FROM CARE ·', 'LITTLE INFO TILL NEXT VISIT'], and all three seats named the
trailing middots at 39.6 s. The separator joins two phrases on ONE line; once the plate wraps, the
line break is the separator, and a middot left hanging at a line end reads as a stray glyph. The
same shape sits in dozens of shipped episodes (ITS WORDS ·, HOPED ·, CONDITIONS ·), so it was a
habit, not a slip, and no gate read it: text_fit measures widths, claims_contract reads the words.

SOURCE (make_cut block 1, before a frame): every JSX prop whose name ends in `Lines` (displayLines,
lines, noteLines, ...) given as an array of string literals is read line by line.
  FAIL  a line that ends with a separator (SEPARATORS below), or starts with one.
  The fix is printed: the same words broken at the separators with the separators dropped, packed
  greedily into the same number of lines or fewer, so the builder pastes it.
A `{/* plate-wrap-ok */}` marker on the same source line waives it, for a separator that is the
content (a quoted sign that really reads that way).

Only this run's episode is read by default (caption_band_check.default_targets), so shipped films
are never failed; pass paths to audit any other file.

    python3 scripts/plate_wrap_check.py [episode.tsx ...]
    python3 scripts/plate_wrap_check.py --self-test
"""
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SEPARATORS = ("\u00b7", "|", "/", "+", "&", "\u2022")
WAIVER = "plate-wrap-ok"

LINES_PROP_RE = re.compile(r"\b(?P<prop>[A-Za-z]*[lL]ines)=\{\[(?P<body>[^\]]*)\]\}", re.S)
STR_RE = re.compile(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"")


def _lit(m):
    s = m.group(1) if m.group(1) is not None else m.group(2)
    return s.replace("\\'", "'").replace('\\"', '"')


def line_problem(line):
    """Why a single display line is badly broken, or None."""
    t = line.strip()
    if not t:
        return None
    for s in SEPARATORS:
        if t.endswith(s):
            return f"ends on the separator '{s}'"
        if t.startswith(s):
            return f"starts on the separator '{s}'"
    return None


def suggest(lines):
    """The same words, broken at the separators with the separators dropped, in <= len(lines) lines."""
    whole = " ".join(l.strip() for l in lines)
    pat = "|".join(re.escape(s) for s in SEPARATORS)
    phrases = [p.strip() for p in re.split(rf"\s*(?:{pat})\s*", whole) if p.strip()]
    if not phrases:
        return lines
    n = max(1, len(lines))
    if len(phrases) <= n:
        return phrases
    # pack phrases into n lines, keeping the widest line as narrow as possible (joined by the separator)
    width = max(len(l.strip()) for l in lines)
    out, cur = [], ""
    for p in phrases:
        cand = f"{cur} \u00b7 {p}" if cur else p
        if cur and len(cand) > width and len(out) < n - 1:
            out.append(cur)
            cur = p
        else:
            cur = cand
    out.append(cur)
    return out


def check_source(src):
    """[(line_no, prop, lines, why, suggestion)] for every badly broken *Lines array."""
    fails, read = [], 0
    for m in LINES_PROP_RE.finditer(src):
        lits = [_lit(s) for s in STR_RE.finditer(m.group("body"))]
        if not lits:
            continue
        line_no = src.count("\n", 0, m.start()) + 1
        src_line = src.splitlines()[line_no - 1] if line_no - 1 < len(src.splitlines()) else ""
        end_line = src[m.end():src.find("\n", m.end()) if src.find("\n", m.end()) >= 0 else len(src)]
        read += 1
        if WAIVER in src_line or WAIVER in end_line:
            continue
        whys = [f"line {i + 1} '{l}' {w}" for i, l in enumerate(lits) for w in [line_problem(l)] if w]
        if whys:
            fails.append((line_no, m.group("prop"), lits, "; ".join(whys), suggest(lits)))
    return fails, read


def _fmt(lines):
    return "[" + ", ".join("'" + l.replace("'", "\\'") + "'" for l in lines) + "]"


def _self_test():
    bad = """<Plate text="PROPOSAL SAYS · FAR FROM CARE · LITTLE INFO TILL NEXT VISIT" displayLines={['PROPOSAL SAYS ·', 'FAR FROM CARE ·', 'LITTLE INFO TILL NEXT VISIT']} y={560} />"""
    good = """<Plate text="PARTNER · KETCHIKAN INDIAN COMMUNITY" displayLines={['PARTNER', 'KETCHIKAN INDIAN COMMUNITY']} y={1170} />
<Plate text="A · B" displayLines={['AIDEA · MINING', 'SEAFOOD']} y={1} />
<Plate text="KETCHIKAN + 2" displayLines={['CONNECTIVITY TESTS', 'KETCHIKAN + 2']} y={1} />"""
    waived = """<Sign lines={['NO ENTRY ·', 'STAFF']} /> {/* plate-wrap-ok */}"""
    lead = """<Card noteLines={["ITS WORDS", "· WHAT IT READS"]} />"""
    probs = []
    f, r = check_source(bad)
    if len(f) != 1 or r != 1:
        probs.append(f"the Ep1226 S7 plate should fail once, got {f}")
    elif f[0][4] != ["PROPOSAL SAYS", "FAR FROM CARE", "LITTLE INFO TILL NEXT VISIT"]:
        probs.append(f"suggestion for Ep1226 S7 wrong: {f[0][4]}")
    f, r = check_source(good)
    if f or r != 3:
        probs.append(f"clean plates should pass (3 read), got {f} read {r}")
    f, _ = check_source(waived)
    if f:
        probs.append(f"the plate-wrap-ok waiver was ignored: {f}")
    f, _ = check_source(lead)
    if len(f) != 1 or "starts on" not in f[0][3]:
        probs.append(f"a line starting on a separator should fail: {f}")
    packed = suggest(["AIDEA · MINING · SEAFOOD ·", "MANUFACTURING · DATA CENTERS"])
    if len(packed) > 2 or any(line_problem(l) for l in packed) or "MANUFACTURING" not in " ".join(packed):
        probs.append(f"packing five phrases into two lines went wrong: {packed}")
    for p in probs:
        print(f"SELF-TEST FAIL: {p}")
    print("plate_wrap_check self-test: " + ("FAIL" if probs else "PASS"))
    return 1 if probs else 0


def _this_runs_episode():
    sys.path.insert(0, os.path.join(REPO, "scripts"))
    from caption_band_check import default_targets
    return default_targets()


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if "--self-test" in argv:
        return _self_test()
    files = argv or _this_runs_episode()
    bad = 0
    for path in files:
        src = open(path).read()
        rel = os.path.relpath(path, REPO)
        fails, read = check_source(src)
        for line_no, prop, lits, why, sug in fails:
            print(f"FAIL {rel}:{line_no}  {prop}={_fmt(lits)}: {why}. Break at the separator and drop it: "
                  f"{prop}={{{_fmt(sug)}}}")
        bad += len(fails)
        print(f"plate_wrap_check: {rel}: {read} wrapped label(s) read, {len(fails)} failing")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
