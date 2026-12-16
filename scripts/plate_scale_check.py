#!/usr/bin/env python3
"""Fail a lettered sign-kit Plate drawn too small to read, from the episode source, before the render.

WHY THIS EXISTS (machine pass 2026-10-25; queue: plate-hero-clutter-on-small-sizes). The 10-25
film drew its hero, the faced Plate from lib/sign.tsx, at s 0.5 to 0.62 in three shots. Its
DATA CENTER lettering is 34 px in draw space, so it landed at 17 to 21 px, and all three seats
called it unreadable (Composition 6.8 to 7.5). No gate measures it: text_fit_check reads mono
<text> beside a rect and the episode Plate's call sites, not a lib component's own lettering.

WHAT IT DOES. It reads the episode's imports to find every local name bound to lib/sign's Plate
(`import {Plate as Sign} from './lib/sign'` makes it `Sign`; a namespace import makes it
`ns.Plate`), finds each JSX use, and FAILS one whose literal `s` is under PLATE_MIN_LETTERED_S
(read from lib/sign.tsx, 0.8) unless it passes `lettered={false}`. An `s` it can't evaluate (a
variable, a lerp) is printed as not measured, so coverage is never assumed.

RULEBOOK TITLES (machine pass 2026-12-16; queue rulebook-title-size). lib/polecam's Rulebook
fits its title on one line in a plate w - 100 wide, so at w 150 '11 AAC 02' was about 6 px and
the 12-16 editor could not read it. The same pass reads every <Rulebook> bound to lib/polecam and
FAILS a literal title whose size (polecam's own rulebookTitle arithmetic, times a literal `scale`)
is under RULEBOOK_TITLE_MIN (read from lib/polecam.tsx, 14), naming the size `titleFit="wrap"`
would give. An empty title is a blank book and passes; a title or width that is not a literal is
printed as not measured.

HONEST LIMITS: it multiplies no parent transform (a Plate at s 0.9 inside a scale(0.5) group is
not seen), and it reads the episode only, never another file that renders a Plate.

Usage: python3 scripts/plate_scale_check.py [episode.tsx ...]     # default: this run's episode
       python3 scripts/plate_scale_check.py --self-test
"""
import ast
import operator
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SIGN_LIB = os.path.join(REPO, "video-engine", "src", "lib", "sign.tsx")


def min_s():
    try:
        m = re.search(r"PLATE_MIN_LETTERED_S\s*=\s*([0-9.]+)", open(SIGN_LIB).read())
        return float(m.group(1)) if m else 0.8
    except OSError:
        return 0.8


def plate_names(src):
    """Local JSX names that resolve to lib/sign's Plate."""
    names = []
    for m in re.finditer(r"import\s*\{([^}]*)\}\s*from\s*['\"](?:\.\.?/)+lib/sign['\"]", src):
        for part in m.group(1).split(","):
            bits = part.strip().split()
            if bits and bits[0] == "Plate":
                names.append(bits[2] if len(bits) == 3 and bits[1] == "as" else "Plate")
    for m in re.finditer(r"import\s*\*\s*as\s+(\w+)\s+from\s*['\"](?:\.\.?/)+lib/sign['\"]", src):
        names.append(f"{m.group(1)}.Plate")
    return names


def jsx_tags(src, name):
    """(line, attribute text) for each <name ...> opening tag, braces balanced."""
    out = []
    for m in re.finditer(r"<" + re.escape(name) + r"(?=[\s/>])", src):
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
        out.append((src.count("\n", 0, m.start()) + 1, src[m.end():i]))
    return out


def attr(attrs, key):
    """The raw value of `key=` in a JSX attribute string, or None."""
    m = re.search(r"(?<![\w.])" + re.escape(key) + r"\s*=\s*", attrs)
    if not m:
        return None
    i = m.end()
    if i < len(attrs) and attrs[i] in "\"'":
        j = attrs.index(attrs[i], i + 1)
        return attrs[i + 1:j]
    if i < len(attrs) and attrs[i] == "{":
        depth, j = 0, i
        while j < len(attrs):
            depth += attrs[j] == "{"
            depth -= attrs[j] == "}"
            if depth == 0:
                return attrs[i + 1:j].strip()
            j += 1
    return None


_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def evaluate(expr):
    """A number for a pure arithmetic literal expression, else None."""
    try:
        node = ast.parse(expr, mode="eval").body
    except SyntaxError:
        return None

    def ev(n):
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return float(n.value)
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub):
            v = ev(n.operand)
            return None if v is None else -v
        if isinstance(n, ast.BinOp) and type(n.op) in _OPS:
            a, b = ev(n.left), ev(n.right)
            return None if a is None or b is None else _OPS[type(n.op)](a, b)
        return None
    return ev(node)


POLECAM_LIB = os.path.join(REPO, "video-engine", "src", "lib", "polecam.tsx")


def rulebook_min():
    try:
        m = re.search(r"RULEBOOK_TITLE_MIN\s*=\s*([0-9.]+)", open(POLECAM_LIB).read())
        return float(m.group(1)) if m else 14.0
    except OSError:
        return 14.0


def rulebook_title_size(title, w=170.0, fit="line"):
    """The font size lib/polecam rulebookTitle gives `title`, in the book's own px."""
    if fit != "wrap":
        return min(26.0, (w - 116) / (len(title) * 0.602 + 0.1))
    spaces = [i for i, c in enumerate(title) if c == " "]
    mid = (len(title) - 1) / 2
    lines = [title]
    if spaces:
        cut = spaces[0]
        for b in spaces[1:]:
            if abs(b - mid) <= abs(cut - mid):
                cut = b
        lines = [title[:cut], title[cut + 1:]]
    return min(26.0, (w - 40 - 16) / (max(1, max(len(l) for l in lines)) * 0.602 + 0.1))


def rulebook_names(src):
    names = []
    for m in re.finditer(r"import\s*\{([^}]*)\}\s*from\s*['\"](?:\.\.?/)+lib/polecam['\"]", src):
        for part in m.group(1).split(","):
            bits = part.strip().split()
            if bits and bits[0] == "Rulebook":
                names.append(bits[2] if len(bits) == 3 and bits[1] == "as" else "Rulebook")
    return names


def _literal_text(attrs, key):
    """The string `key=` holds when it is a quoted literal ("x", {'x'} or {"x"}), else None."""
    m = re.search(r"(?<![\w.])" + re.escape(key) + r"\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|\{\s*(?:'([^']*)'|\"([^\"]*)\")\s*\})", attrs)
    if not m:
        return None
    return next(g for g in m.groups() if g is not None)


def check_rulebooks(src, floor):
    """(fails, unmeasured, measured) for lib Rulebook titles; a fail is (line, title, size, wrapped size)."""
    fails, unmeasured, measured = [], [], 0
    for name in rulebook_names(src):
        for line, attrs in jsx_tags(src, name):
            title = _literal_text(attrs, "title")
            w_raw, sc_raw, fit_raw = attr(attrs, "w"), attr(attrs, "scale"), attr(attrs, "titleFit")
            w = 170.0 if w_raw is None else evaluate(w_raw)
            sc = 1.0 if sc_raw is None else evaluate(sc_raw)
            if title is None or w is None:
                unmeasured.append((line, "title or w"))
                continue
            measured += 1
            if not title.strip():
                continue
            fit = "wrap" if fit_raw is not None and "wrap" in fit_raw else "line"
            k = 1.0 if sc is None else sc
            size = rulebook_title_size(title, w, fit) * k
            if size < floor:
                fails.append((line, title, size, rulebook_title_size(title, w, "wrap") * k, fit))
    return fails, unmeasured, measured


def check_source(src, floor):
    fails, unmeasured, measured = [], [], 0
    for name in plate_names(src):
        for line, attrs in jsx_tags(src, name):
            lettered = attr(attrs, "lettered")
            if lettered is not None and lettered.strip() == "false":
                measured += 1
                continue
            raw = attr(attrs, "s")
            if raw is None:
                measured += 1           # the default s is 1
                continue
            v = evaluate(raw)
            if v is None:
                unmeasured.append((line, raw))
                continue
            measured += 1
            if v < floor:
                fails.append((line, v))
    return fails, unmeasured, measured


def _this_runs_episode():
    sys.path.insert(0, os.path.join(REPO, "scripts"))
    from caption_band_check import default_targets
    return default_targets()


def _self_test():
    src = ("import {Plate as Sign, Ruler} from './lib/sign';\n"
           "const A = () => <g>\n"
           "  <Sign x={1} s={0.62} f={g} mood=\"plain\" />\n"
           "  <Sign x={2} s={0.5} lettered={false} f={g} />\n"
           "  <Sign x={3} s={0.9} f={g} look={f > 3 ? 1 : 0} />\n"
           "  <Sign x={4} f={g} />\n"
           "  <Sign x={5} s={lerp(0.4, 1, k)} f={g} />\n"
           "  <Plate text=\"NOT THE LIB PLATE\" y={5} />\n"
           "</g>;\n")
    fails, unmeasured, measured = check_source(src, 0.8)
    assert fails == [(3, 0.62)], fails
    assert [u[0] for u in unmeasured] == [7], unmeasured
    assert measured == 4, measured
    assert plate_names("import * as sk from '../lib/sign';") == ["sk.Plate"]
    assert plate_names("import {Plate} from './lib/sign';") == ["Plate"]
    assert plate_names("import {Plate} from './lib/stack';") == []
    # Rulebook titles: the three shipped Ep1216 uses and Ep1010's two, by the lib's own arithmetic
    rb = ("import {Rulebook} from './lib/polecam';\n"
          "const B = () => <g>\n"
          "  <Rulebook f={f} x={0} y={0} color={C.navy} deep={C.navyD} title={''} sub={undefined} w={150} h={210} />\n"
          "  <Rulebook f={f} x={0} y={-10} color={C.navy} deep={C.navyD} title=\"11 AAC 02\" w={120} h={160} />\n"
          "  <Rulebook f={f} x={0} y={0} color={C.navy} deep={C.navyD} title=\"11 AAC 02\" w={150} h={210} />\n"
          "  <Rulebook f={f} x={0} y={0} color={C.navy} deep={C.navyD} title=\"11 AAC 02\" w={150} h={210} titleFit=\"wrap\" />\n"
          "  <Rulebook f={f} x={1} y={2} scale={0.9} w={240} h={220} color={a} deep={b} title=\"AO 2026-108\" />\n"
          "  <Rulebook f={f} x={1} y={2} w={lerp(100, 200, k)} color={a} deep={b} title=\"AO 108(S)\" />\n"
          "  <Rulebook f={f} x={1} y={2} scale={0.4} w={240} color={a} deep={b} title=\"AO 108(S)\" titleFit=\"wrap\" />\n"
          "</g>;\n")
    rf, ru, rm = check_rulebooks(rb, 14.0)
    assert [(x[0], round(x[2], 1)) for x in rf] == [(4, 0.7), (5, 6.2), (9, 10.4)], rf
    assert round(rf[1][3], 1) == 25.3, rf            # what wrap would give the w 150 book
    assert [u[0] for u in ru] == [8] and rm == 6, (ru, rm)
    assert abs(rulebook_title_size("AO 2026-108", 240) - 18.45) < 0.05
    assert rulebook_names("import {Rulebook as Binder} from '../lib/polecam';") == ["Binder"]
    assert check_rulebooks("const Rulebook = () => null; const A = <Rulebook title=\"X\" w={10} />;", 14.0)[2] == 0
    print("plate_scale_check self-test: PASS")
    return 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if "--self-test" in argv:
        return _self_test()
    files = argv or _this_runs_episode()
    floor = min_s()
    bad = 0
    for path in files:
        src = open(path).read()
        fails, unmeasured, measured = check_source(src, floor)
        rel = os.path.relpath(path, REPO)
        for line, raw in unmeasured:
            print(f"  not measured {rel}:{line}  s={{{raw}}} (not a literal; keep it at {floor} or more "
                  f"while lettered)")
        for line, v in fails:
            print(f"FAIL {rel}:{line}  lettered Plate at s {v:g}, under {floor} (its 34 px lettering lands "
                  f"at {34 * v:.0f} px): scale it to {floor} or pass lettered={{false}}")
        bad += len(fails)
        print(f"plate_scale_check: {rel}: {measured} lib Plate uses measured, {len(unmeasured)} not "
              f"measured, {len(fails)} failing")
        rfloor = rulebook_min()
        rf, ru, rm = check_rulebooks(src, rfloor)
        for line, what in ru:
            print(f"  not measured {rel}:{line}  Rulebook {what} is not a literal; keep its title at "
                  f"{rfloor:g} px or more")
        for line, title, size, wrapped, fit in rf:
            fix = (f'titleFit="wrap" gives {wrapped:.0f} px' if fit == "line" and wrapped >= rfloor
                   else "widen the book or draw the label yourself at 30 px or more")
            print(f"FAIL {rel}:{line}  Rulebook title '{title}' lands at {size:.1f} px, under {rfloor:g}: {fix}")
        bad += len(rf)
        if rm or ru:
            print(f"plate_scale_check: {rel}: {rm} lib Rulebook titles measured, {len(ru)} not measured, "
                  f"{len(rf)} failing")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
