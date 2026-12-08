#!/usr/bin/env python3
"""A tally on screen that the VO never says. SOURCE CHECK, advisory.

WHY THIS EXISTS (machine pass 2026-12-08, queue unspoken-tallies-on-plates). "Two Piers" (Ep1208)
was a film about two votes, and the VO said both of them, "seven to zero" and "four to three". Its
plates also carried FIRST READING · 5 TO 1 and NOVEMBER 16TH · WIDENED 5 TO 2, counts the narration
never mentions. Judges 2 and 3 and the flow critic all named them across eight rounds: a viewer who
is told two numbers and shown four has to stop and work out which ones the story is about, and the
film's hook ("seven to zero, then four to three") loses its clarity. Both plates were in the episode
source before the first render, so this reads the source and the script, not frames.

THE CHECK. Every readable string in the episode (a Plate's text, a SignBoard's lines, a label prop,
a <text> child: any literal with a two-letter capital word in it) is scanned for a tally, `N TO M`
or `N-M` in digits or number words. A tally whose pair is not in any VO line, spoken as "five to
one" or written "5-1" or "5 to 1", is named with its scene.

ADVISORY (exit 2 on a finding, never 1), on the house rule for a new check: it has not yet been read
on a film that cleared it. Remedy: say the count in the VO, or take it off the plate and let the
plate carry the date or the attribution only. A range that is not a vote (2 TO 4 FEET) is the same
question for a viewer, a figure on screen that the voice never gives them, so it is named too.

    python3 scripts/tally_spoken_check.py                      # this run's episode and out/dispatch VO
    python3 scripts/tally_spoken_check.py --vo runs/<d>/vo_script.json video-engine/src/Ep<n>.tsx
    python3 scripts/tally_spoken_check.py --self-test
"""
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
DEFAULT_VO = os.path.join(REPO, "out", "dispatch", "vo_script.json")

ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
        "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen",
        "nineteen"]
TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70,
        "eighty": 80, "ninety": 90}
WORDNUM = {w: i for i, w in enumerate(ONES)}
WORDNUM.update({"nil": 0, "none": 0})
NUMWORD = r"(?:" + "|".join(sorted(list(ONES) + list(TENS), key=len, reverse=True)) + r")"

SCENE = re.compile(r"^const (S\d+[A-Za-z]?)\s*:\s*React\.FC", re.M)
LITERAL = re.compile(r""""([^"\n]*)"|'([^'\n]*)'|`([^`$\n]*)`|>([^<>{}\n]+)<""")
READABLE = re.compile(r"\b[A-Z]{2,}\b")
# two numbers of one or two digits (a vote, a score): a figure with a comma or three digits is a
# quantity range, which the other number gates own
TALLY = re.compile(r"(?<![\w])(?<![\d][.,])(\d{1,2}|" + NUMWORD + r")(\s+TO\s+|-|–)(\d{1,2}|" + NUMWORD
                   + r")(?![\w%])(?![.,]\d)",
                   re.I)
# the dash form is also how parcels, lots and dockets are numbered (NORTH 27-1 on Ep1206), so on
# screen it counts as a tally only beside a vote word or standing alone
VOTE = re.compile(r"\b(VOTES?|VOTED|PASS(ED|ES)?|BACKED|READING|SPLIT|WIDENED|ADVANCED|FAILED|"
                  r"APPROVED|REJECTED|YEAS?|NAYS?|AYES?|TALLY|UNANIMOUS)\b", re.I)
COMPOUND = re.compile(r"\b(" + "|".join(TENS) + r")[\s-](" + "|".join(ONES[1:10]) + r")\b", re.I)


def _compound(s):
    """twenty one / TWENTY-ONE -> 21, so the dash inside a number word is not read as a tally."""
    return COMPOUND.sub(lambda m: str(TENS[m.group(1).lower()] + WORDNUM[m.group(2).lower()]), s)


def _num(tok):
    t = tok.lower()
    if t.isdigit():
        return int(t)
    if t in WORDNUM:
        return WORDNUM[t]
    return TENS.get(t)


def spoken_pairs(lines):
    """Every (a, b) the VO says as 'a to b' or 'a-b', number words read as numbers."""
    pairs = set()
    for line in lines:
        s = _compound(line.lower().replace("’", "'"))
        for m in TALLY.finditer(s):
            a, b = _num(m.group(1)), _num(m.group(3))
            if a is not None and b is not None:
                pairs.add((a, b))
    return pairs


NUMTOK = re.compile(r"(?<![\w])(?<![\d][.,])(\d{1,2}|" + NUMWORD + r")(?![\w%])(?![.,]\d)", re.I)


def line_numbers(lines):
    """Per VO line, the small numbers it says in order ("from 60 working days to 30" -> [60, 30])."""
    out = []
    for line in lines:
        s = _compound(line.lower().replace("’", "'"))
        out.append([_num(m.group(1)) for m in NUMTOK.finditer(s)])
    return out


def _said_in_order(pair, numbered):
    a, b = pair
    for nums in numbered:
        if a in nums and b in nums[nums.index(a) + 1:]:
            return True
    return False


def load_vo(path):
    if path.endswith(".json"):
        data = json.load(open(path))
        return [l.get("text", "") for l in data.get("lines", [])]
    return [l for l in open(path).read().splitlines() if l.strip()]


def scene_of(src):
    starts = [(m.start(), m.group(1)) for m in SCENE.finditer(src)]

    def at(pos):
        name = "top"
        for st, n in starts:
            if st <= pos:
                name = n
        return name
    return at


def shown_tallies(src):
    """[(scene, literal, (a, b))] for every tally in a readable string of the episode."""
    at = scene_of(src)
    out = []
    for m in LITERAL.finditer(src):
        text = next(g for g in m.groups() if g is not None)
        if not READABLE.search(text):
            continue
        norm = _compound(text)
        for t in TALLY.finditer(norm):
            a, b = _num(t.group(1)), _num(t.group(3))
            if a is None or b is None:
                continue
            if "TO" not in t.group(2).upper() and not (VOTE.search(norm) or norm.strip() == t.group(0)):
                continue
            out.append((at(m.start()), text.strip(), (a, b)))
    return out


def analyze(src, vo_lines):
    said = spoken_pairs(vo_lines)
    numbered = line_numbers(vo_lines)
    found, seen = [], set()
    for scene, text, pair in shown_tallies(src):
        # a change said with words between ("from 60 working days to 30", Ep1115) is still said
        if pair in said or _said_in_order(pair, numbered) or (scene, text, pair) in seen:
            continue
        seen.add((scene, text, pair))
        found.append(f"{scene}: {text!r} shows {pair[0]} TO {pair[1]}, which no VO line says")
    return found


def _self_test():
    ep1208 = '''const S3: React.FC<SceneProps> = ({p}) => {
  return (<>
      <Plate x={540} text="NOVEMBER 16TH · WIDENED 5 TO 2" y={510} p={1} />
      <Plate x={540} text="SECOND READING · 7 TO 0" y={510} p={1} />
      <SignBoard lines={['NOVEMBER 30TH', '4 TO 3', 'PER THE PETERSBURG PILOT']} />
      <path d="M 0 -78 Q 30 -50 28 30 L 60 -60" />
      <Lab text="ORDINANCE 2026-24A" />
      <text x={540}>SOURCES SOUGHT · NORTH 27-1</text>
      <Plate text="NEARLY 20,000 TO 6,800 ACRES" />
      <Plate text="ALASKA · 931 TO 1,078 · +16%" />
      <Plate text="APPEAL WINDOW 60 TO 30 WORKING DAYS" />
  </>);
};
const S4: React.FC<SceneProps> = ({p}) => {
  return (<Plate x={540} text="FIRST READING · 5 TO 1 · NOVEMBER 2ND" p={1} />);
};
const S5: React.FC<SceneProps> = ({p}) => {
  return (<><text x={1}>BACKED 7-0</text><Plate text="TWENTY-ONE TO FOUR" /></>);
};
'''
    vo = ["Seven to zero, then four to three on Petersburg's data center pause.",
          "November sixteenth, the Assembly widened it and backed it 7-0.",
          "It passed twenty one to four.",
          "The appeal window would drop from 60 working days to 30."]
    got = analyze(ep1208, vo)
    bad = []
    want = {"5 TO 2", "5 TO 1"}
    named = {g.split(" shows ")[1].split(",")[0] for g in got}
    if named != want:
        bad.append(f"expected exactly {sorted(want)} unspoken, got {got}")
    if not any(g.startswith("S4:") for g in got):
        bad.append(f"5 TO 1 not attributed to S4: {got}")
    if spoken_pairs(["the board split 5-2, then twenty-one to four"]) != {(5, 2), (21, 4)}:
        bad.append("spoken_pairs misreads a score form or a compound number word")
    print("tally_spoken_check self-test:", "FAIL " + "; ".join(bad) if bad else
          "PASS (Ep1208 5 TO 1 and 5 TO 2 named; 7 TO 0, 4 TO 3, 7-0, 21 TO 4 and 'from 60 working days to 30' spoken; paths, ordinance, parcel NORTH 27-1 and comma ranges quiet)")
    return 1 if bad else 0


def main(argv):
    if argv[:1] == ["--self-test"]:
        return _self_test()
    vo = DEFAULT_VO
    if argv[:1] == ["--vo"]:
        if len(argv) < 2:
            print("tally_spoken_check: --vo needs a path")
            return 2
        vo, argv = argv[1], argv[2:]
    paths = argv
    if not paths:
        try:
            import caption_band_check
            paths = caption_band_check.default_targets()
        except Exception as exc:  # never the reason a run stops
            print(f"tally_spoken_check: no episode resolved ({exc})")
            return 2
    if not os.path.exists(vo):
        print(f"tally_spoken_check: no VO script at {vo}; nothing to compare")
        return 2
    lines = load_vo(vo)
    found = []
    for p in paths:
        found += [f"{os.path.basename(p)} {x}" for x in analyze(open(p).read(), lines)]
    for f in found:
        print(f"  NOTE [tally-spoken] {f}")
    if found:
        print(f"tally_spoken_check: {len(found)} tally(ies) on screen the VO never says; say it or take it off the plate")
        return 2
    print(f"tally_spoken_check: every tally on screen is spoken ({len(lines)} VO lines)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
