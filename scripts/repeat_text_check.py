#!/usr/bin/env python3
"""The same words on screen twice in one shot. SOURCE CHECK, advisory.

WHY THIS EXISTS (machine pass 2026-12-03, from the week digest, not the queue). The panel names one
defect class film after film that no gate reads: a plate that says what the art already says.
  11-21  "plates repeat captions" (S2, S6), named by all three seats
  11-25  the Plural quote "on screen twice, as a top plate and on the billboard"; MORATORIUM UNTIL
         RULES "plated above" and on the card, "so the line appears twice on one frame"
  12-01  "'WHO WAS RIGHT?' is plated twice, once as the dark plate and again on the flag directly
         below it", and ALPINE three times in one plate stack (all three seats)
  12-03  "NO RESULTS PUBLISHED YET on a plate and the tag at once" (Ep1203 S8: Plate "NO RESULTS
         PUBLISHED YET" over a drawn tag reading NO RESULTS)
A repeat is not emphasis to a judge; it is a crowded frame and a sign nobody looked. Each of these was
in the episode source before the first render, so this reads the source, scene by scene, and names:

  TWICE   two <Plate>s in one scene with the same words
  ECHO    in-art text (a <text>/<tspan> child, or a lib prop such as label="...") of two words or more
          that a Plate in the same scene also carries: a whole ' · ' segment of the plate, or at least
          half the words of the segment it sits in (NO RESULTS inside NO RESULTS PUBLISHED YET; a map's
          ARCTIC CIRCLE inside FIRST VOYAGER ACROSS THE ARCTIC CIRCLE is context and passes)
  STACK   one ' · ' segment of two letters or more on three or more surfaces of one scene (ALPINE),
          attributions (PER ..., VIA ..., OUR COUNT) excepted, since the house cites beside each figure
  SWAP    (machine pass 2026-12-26, queue plate-text-swap-mid-shot) two plates in one scene at the same
          literal y (one slot) that share a ' · ' segment of two words or more: the plate re-fades into
          a near copy of itself mid-shot. Ep1225 S6 read LOGAN MULLUN · ONE PARENT, then ONE PARENT ·
          CRITICAL THINKING in the same slot (round 5 j1). Give the second fact its own slot or a cut.

DOUBLE is the one FAIL (exit 1), promoted by the 2026-12-24 machine pass (queue
repeat-text-advisory-to-fail): the art carries, word for word, a whole ' · ' segment of two words or
more that a plate in the same scene also carries (not an attribution), or two plates read the same
(TWICE). That is the same name painted twice at headline weight, and the panel names it every time:
  12-17  "duplicate THEY SAY" (Ep1217 S6: a THEY SAY tag under the 'THEY SAY · SALE PRICE' plate)
  12-24  "ANDY ALLEN appears twice, in the header and the name box" (all three seats; Ep1224 S2 BoxLabel
         'ANDY ALLEN' under the 'ANDY ALLEN · CO-FOUNDER · RAISED IN BETHEL' plate)
A partial echo (the art is half a segment, or a segment sits inside a longer label) and STACK stay
NOTEs (exit 2, or 0 under --strict, which is how make_cut runs it as a source gate). Remedy for a
DOUBLE: drop the name from the plate and let it say the other half (CO-FOUNDER · RAISED IN BETHEL),
or drop the drawn label. It binds this run's episode (caption_band_check.default_targets); pass
paths to audit others. Remedy: keep the words in ONE place, the art if the art can carry them, and
let the plate say the other half of the claim (the attribution, the date), or drop it.

    python3 scripts/repeat_text_check.py [--strict] [Ep.tsx ...]
    python3 scripts/repeat_text_check.py --self-test
"""
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

SCENE = re.compile(r"^const (S\d+[A-Za-z]?)\s*:\s*React\.FC", re.M)
PLATE = re.compile(r"<Plate\b")
ATTR = re.compile(r"""\btext=(?:"([^"]*)"|\{'([^']*)'\}|\{"([^"]*)"\}|\{`([^`$]*)`\})""")
PROP = re.compile(r"""<([A-Z]\w*)\b[^<]*?\b(?:label|text|title|sign|stamp|caption|word)=(?:"([^"]{3,})"|\{'([^']{3,})'\})""")
CHILD = re.compile(r"<(text|tspan)\b[^<]*?>([^<{}]+)</\1>")
IGNORE = {"ILLUSTRATION", "ILLUSTRATIVE"}
# an attribution repeated beside each figure it sources is the house citation style, not a repeat
ATTRIB = re.compile(r"^(PER|VIA|SOURCE|OUR|FROM|ON) ")


def norm(s):
    s = s.upper().replace("’", "'")
    s = re.sub(r"[^A-Z0-9%·' ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def segments(s):
    return [x.strip() for x in norm(s).split("·") if x.strip()]


def words(s):
    return re.findall(r"[A-Z0-9%']+", s)


def scenes(src):
    """[(name, body)] for each `const S<n>: React.FC` up to the first column-0 `};` after it."""
    out = []
    for m in SCENE.finditer(src):
        end = src.find("\n};", m.end())
        out.append((m.group(1), src[m.start(): end if end > 0 else len(src)]))
    return out


YLIT = re.compile(r"(?<![\w.])y=\{\s*(-?\d+(?:\.\d+)?)\s*\}")


def plate_slots(body):
    """[(plate text, literal y or None)] for each <Plate> in a scene, in source order."""
    out = []
    for m in PLATE.finditer(body):
        nxt = body.find("<", m.end())
        tag = body[m.end(): nxt if nxt > 0 else m.end() + 600]
        a = ATTR.search(tag)
        if a:
            t = next(g for g in a.groups() if g is not None)
            if norm(t) and norm(t) not in IGNORE:
                y = YLIT.search(tag)
                out.append((t, float(y.group(1)) if y else None))
    return out


def surfaces(body):
    plates, art = [p for p, _y in plate_slots(body)], []
    for m in PROP.finditer(body):
        if m.group(1) == "Plate":
            continue
        t = m.group(2) or m.group(3)
        if norm(t) and norm(t) not in IGNORE:
            art.append(t)
    for m in CHILD.finditer(body):
        t = m.group(2).strip()
        if re.search(r"[A-Za-z]{2}", t) and norm(t) not in IGNORE:
            art.append(t)
    return plates, art


def _inside(a, b):
    return re.search(r"(?<![A-Z0-9])" + re.escape(a) + r"(?![A-Z0-9])", b) is not None


def analyze_scene(name, body):
    plates, art = surfaces(body)
    found = []
    np_ = [norm(p) for p in plates]
    for i, p in enumerate(np_):
        if p in np_[:i]:
            found.append(f"{name} FAIL TWICE: two plates read {plates[i]!r}")
    for t in dict.fromkeys(art):
        nt = norm(t)
        if len(words(nt)) < 2:
            continue
        for p, raw in zip(np_, plates):
            # the art says at least half of the plate segment it sits in, or carries a whole segment of
            # two words or more: a map label inside a long sentence plate is context, not an echo
            same = [s for s in segments(raw) if len(words(s)) >= 2 and not ATTRIB.match(s)
                    and s in {a for a in segments(t) if not ATTRIB.match(a)}]
            if same:
                found.append(f"{name} FAIL DOUBLE: the art reads {t.strip()!r} and a plate reads {raw!r}; "
                             f"{same[0]!r} is painted twice")
                break
            hit = any(_inside(nt, s) and 2 * len(words(nt)) >= len(words(s)) for s in segments(raw))
            if hit or any(len(words(s)) >= 2 and _inside(s, nt) for s in segments(raw)):
                found.append(f"{name} ECHO: the art reads {t.strip()!r} and a plate reads {raw!r}")
                break
    counts = {}
    for raw in plates + art:
        for s in set(segments(raw)):
            if len(s) >= 2 and s not in IGNORE and not ATTRIB.match(s):
                counts[s] = counts.get(s, 0) + 1
    for s, n in counts.items():
        if n >= 3:
            found.append(f"{name} STACK: {s!r} is on {n} surfaces in one shot")
    slots = plate_slots(body)
    for i, (a, ya) in enumerate(slots):
        for b, yb in slots[i + 1:]:
            if ya is None or ya != yb or norm(a) == norm(b):
                continue
            shared = [x for x in segments(a) if len(words(x)) >= 2 and not ATTRIB.match(x)
                      and x in segments(b)]
            if shared:
                found.append(f"{name} SWAP: {a!r} re-fades to {b!r} in one slot (y {ya:g}), both carry "
                             f"{shared[0]!r}; give the second fact its own slot or a cut")
    return found


def analyze(path):
    src = open(path).read()
    return [f for name, body in scenes(src) for f in analyze_scene(name, body)]


def _self_test():
    ep1203_s8 = '''const S8: React.FC<SceneProps> = ({p}) => {
  return (<Frame overlay={<>
        <Plate text="PER SAILDRONE" x={540} y={600} p={1} />
        <Plate text="NO RESULTS PUBLISHED YET" x={540} y={680} size={38} p={win(f, b(19) + 6, 1e9)} />
      </>}>
      <g><text x={10} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={18} fill={INK}>NO RESULTS</text></g>
  </Frame>);
};
'''
    ep1201_s8 = '''const S8: React.FC<SceneProps> = ({p}) => {
  return (<Frame overlay={<>
        <Plate text="PAPER'S EXAMPLE · NOVEMBER 30TH, 2023 · ALPINE" x={540} y={560} size={30} p={1} />
        <Plate text="ALPINE · CONSIDERABLE 52%" x={540} y={640} p={1} tone="peach" />
        <Plate text="WHO WAS RIGHT?" x={540} y={800} size={40} p={1} tone="dark" />
      </>}>
      <Flag label="WHO WAS RIGHT?" x={1} />
      <text x={-220} y={-170} fontSize={20} fill={INK}>NOVEMBER 30TH, 2023 · ALPINE</text>
  </Frame>);
};
'''
    clean = '''const S2: React.FC<SceneProps> = ({p}) => {
  return (<Frame overlay={<Plate text="GUSTS OF 30 KNOTS" x={540} y={590} p={1} />}>
      <text x={1} y={2}>CTD</text><Tag label="DUTCH HARBOR" />
      <Plate text="ILLUSTRATION" x={1} y={1} p={1} />
  </Frame>);
};
'''
    twice = '''const S3: React.FC<SceneProps> = ({p}) => {
  return (<><Plate text="NO ONE ABOARD" p={a} /><Plate text="No one aboard" p={b} /></>);
};
'''
    bad = []
    got = analyze_scene("S8", scenes(ep1203_s8)[0][1])
    if not any("ECHO" in g and "NO RESULTS" in g for g in got):
        bad.append(f"12-03 S8 NO RESULTS echo not found: {got}")
    got = analyze_scene("S8", scenes(ep1201_s8)[0][1])
    if not any("FAIL DOUBLE" in g and "WHO WAS RIGHT" in g for g in got) or not any("STACK" in g and "ALPINE" in g for g in got):
        bad.append(f"12-01 S8 flag echo and ALPINE stack not both found: {got}")
    got = analyze_scene("S2", scenes(clean)[0][1])
    if got:
        bad.append(f"clean scene flagged: {got}")
    got = analyze_scene("S3", scenes(twice)[0][1])
    if not any("FAIL TWICE" in g for g in got):
        bad.append(f"two identical plates not found: {got}")
    ep1224_s2 = '''const S2: React.FC<SceneProps> = ({p}) => {
  return (<Frame p={p} overlay={<>
      <Plate x={540} y={520} size={28} text="ANDY ALLEN · CO-FOUNDER · RAISED IN BETHEL" p={1} />
      <Plate x={540} y={560} size={24} text="PER KYUK · ALASKA PUBLIC MEDIA" p={1} />
    </>}>
      <BoxLabel x={1} y={2} text="ANDY ALLEN" w={150} h={34} fs={18} />
      <BoxLabel x={1} y={2} text="BASED IN SEATTLE · PER KYUK" w={150} h={34} fs={18} />
  </Frame>);
};
'''
    got = analyze_scene("S2", scenes(ep1224_s2)[0][1])
    fails = [g for g in got if " FAIL " in g]
    if len(fails) != 1 or "ANDY ALLEN" not in fails[0]:
        bad.append(f"12-24 S2 ANDY ALLEN double not the one FAIL (PER KYUK is an attribution): {got}")
    fixed = ep1224_s2.replace("ANDY ALLEN · CO-FOUNDER", "CO-FOUNDER")
    got = analyze_scene("S2", scenes(fixed)[0][1])
    if any(" FAIL " in g for g in got):
        bad.append(f"12-24 S2 with the name dropped from the plate still fails: {got}")
    got = analyze_scene("S8", scenes(ep1203_s8)[0][1])
    if any(" FAIL " in g for g in got):
        bad.append(f"12-03 partial echo promoted to FAIL: {got}")
    ep1225_s6 = '''const S6: React.FC<SceneProps> = ({p}) => {
  return (<Frame p={p} overlay={<>
        <Plate text="LOGAN MULLUN · ONE PARENT" y={515} size={32} p={plateSeq(f, T6, 0)} />
        <Plate text="ONE PARENT · CRITICAL THINKING" y={515} size={30} p={plateSeq(f, T6, 1)} />
        <Plate text="TEACHERS UNION · AD HOC AI COMMITTEE" y={515} size={28} p={plateSeq(f, T6, 3)} />
        <Plate text="ONE PARENT · AT HOME" y={1250} size={28} p={1} />
    </>}></Frame>);
};
'''
    got = analyze_scene("S6", scenes(ep1225_s6)[0][1])
    swaps = [g for g in got if " SWAP:" in g]
    if len(swaps) != 1 or "LOGAN MULLUN" not in swaps[0] or any(" FAIL " in g for g in got):
        bad.append(f"12-25 S6 ONE PARENT swap in one slot not the one NOTE (the y 1250 plate is another slot): {got}")
    print("repeat_text_check self-test:", "FAIL " + "; ".join(bad) if bad else
          "PASS (12-03 S8 NO RESULTS echo stays a NOTE, 12-01 S8 WHO WAS RIGHT? double and ALPINE stack, "
          "twice-plated, 12-24 S2 ANDY ALLEN double fails and passes once the plate drops the name, 12-25 S6 "
          "ONE PARENT slot swap is a NOTE, clean scene quiet)")
    return 1 if bad else 0


def main(argv):
    if argv[:1] == ["--self-test"]:
        return _self_test()
    strict = "--strict" in argv
    paths = [a for a in argv if a != "--strict"]
    if not paths:
        try:
            import caption_band_check
            paths = caption_band_check.default_targets()
        except Exception as exc:  # never the reason a run stops
            print(f"repeat_text_check: no episode resolved ({exc})")
            return 2
    found = []
    for p in paths:
        found += [f"{os.path.basename(p)} {x}" for x in analyze(p)]
    fails = [f for f in found if " FAIL " in f]
    for f in found:
        print(f"  {'FAIL' if f in fails else 'NOTE'} [repeat-text] {f}")
    if fails:
        print(f"repeat_text_check: FAIL, {len(fails)} name(s) painted twice in one shot (and {len(found) - len(fails)} "
              f"note(s)); say it once, on the art or the plate")
        return 1
    if found:
        print(f"repeat_text_check: {len(found)} repeat(s) of on-screen words within a shot; keep the words in one place")
        return 0 if strict else 2
    print(f"repeat_text_check: no words repeated within a shot across {len(paths)} file(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
