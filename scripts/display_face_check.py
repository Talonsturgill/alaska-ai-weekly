#!/usr/bin/env python3
"""A film puts at least one string on screen in the display face (Fraunces), not mono alone.

WHY THIS EXISTS (machine pass 2026-12-31; queue one-face-type-system, repeat 2). The 12-29 panel
(j1, j2) and the 12-30 panel (j2, j3) both scored Typography down because every plate, chip and
caption was JetBrains Mono: no Fraunces headline, pay figure or sign anywhere. Ep1229 and Ep1230
load Fraunces in their @font-face block and never draw a glyph in it, so the house two-face system
(Fraunces display over mono data, DISPATCH_STANDARD) silently became one face, and no gate read it.
Ep1222, Ep1226 and Ep1228, which the panel did not name for it, each draw a Fraunces moment.

SOURCE (make_cut block 1, before a frame). A display-face site is either
  - a `fontFamily` in the episode (JSX attribute or style key) whose value is a literal naming
    Fraunces or a bare serif stack, or an identifier the episode defines or imports as one
    (SERIF from grid/odds/folio/stack/norm), or
  - a lib component the episode imports AND draws (`<Name`), whose exported definition in
    video-engine/src/lib/<module>.tsx sets such a fontFamily (fiber's Calendar, polecam's day card).
The @font-face CSS block is not a site: loading a face is not drawing it. "sans-serif" is not serif.
  FAIL  no display-face site. The fix is to give the film's headline figure, pay plate or one sign
        the display face (fontFamily="Fraunces, Georgia, serif" or SERIF from lib/grid).
EndCredits and the CaptionBar are not counted: they are the same on every film.

Only this run's episode is read by default (caption_band_check.default_targets), so shipped films
are never failed; pass paths to audit any other file.

    python3 scripts/display_face_check.py [episode.tsx ...]
    python3 scripts/display_face_check.py --self-test
"""
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
LIB = os.path.join(REPO, "video-engine", "src", "lib")
NOT_COUNTED = {"EndCredits", "CaptionBar"}

SERIF_VALUE_RE = re.compile(r"Fraunces|(?<![-\w])serif\b", re.I)
# fontFamily="..." / fontFamily='...' / fontFamily={'...'} / fontFamily={IDENT} / fontFamily: '...'
FAMILY_RE = re.compile(
    r"fontFamily\s*(?:=\s*\{?\s*|:\s*)(?:(?P<q>['\"`])(?P<lit>.*?)(?P=q)|(?P<id>[A-Za-z_]\w*))")
CONST_RE = re.compile(r"\bconst\s+(?P<name>[A-Za-z_]\w*)\s*=\s*(?P<q>['\"`])(?P<val>.*?)(?P=q)")
IMPORT_RE = re.compile(r"import\s*\{(?P<names>[^}]*)\}\s*from\s*['\"]\./lib/(?P<mod>[\w./-]+)['\"]")
EXPORT_RE = re.compile(r"^export\s+(?:const|function|class)\s+(?P<name>[A-Za-z_]\w*)", re.M)
SERIF_CONSTS = {"SERIF"}


def _serif_idents(src, imported_consts=()):
    names = set(imported_consts)
    for m in CONST_RE.finditer(src):
        if SERIF_VALUE_RE.search(m.group("val")):
            names.add(m.group("name"))
    return names


def family_sites(src, idents):
    """Line numbers of fontFamily settings that resolve to the display face."""
    out = []
    for m in FAMILY_RE.finditer(src):
        lit, ident = m.group("lit"), m.group("id")
        if (lit is not None and SERIF_VALUE_RE.search(lit)) or (ident and ident in idents):
            out.append(src.count("\n", 0, m.start()) + 1)
    return out


_lib_cache = {}


def lib_serif_exports(mod):
    """{export name} in lib/<mod>.tsx whose own definition draws the display face."""
    if mod in _lib_cache:
        return _lib_cache[mod]
    path = os.path.join(LIB, mod if mod.endswith((".tsx", ".ts")) else mod + ".tsx")
    if not os.path.exists(path):
        path = path[:-1] if path.endswith(".tsx") and os.path.exists(path[:-1]) else path
    names = set()
    if os.path.exists(path):
        src = open(path).read()
        idents = _serif_idents(src, SERIF_CONSTS & set(re.findall(r"\b[A-Z_]+\b", src)))
        heads = list(EXPORT_RE.finditer(src))
        for i, h in enumerate(heads):
            body = src[h.start(): heads[i + 1].start() if i + 1 < len(heads) else len(src)]
            if family_sites(body, idents):
                names.add(h.group("name"))
    _lib_cache[mod] = names
    return names


def check_source(src):
    """(sites, imported_consts) where sites is [(line or component, how)]."""
    imported_consts, sites = set(), []
    body = re.sub(r"<style>\{`.*?`\}</style>", "", src, flags=re.S)  # @font-face is loading, not drawing
    for m in IMPORT_RE.finditer(src):
        names = [n.strip().split(" as ")[-1].strip() for n in m.group("names").split(",") if n.strip()]
        serif = lib_serif_exports(m.group("mod"))
        for n in names:
            if n in SERIF_CONSTS:
                imported_consts.add(n)
            elif n in serif and n not in NOT_COUNTED and re.search(r"<" + re.escape(n) + r"\b", body):
                sites.append((n, f"lib/{m.group('mod')} {n} draws the display face"))
    idents = _serif_idents(body, imported_consts)
    for ln in family_sites(body, idents):
        sites.append((ln, "fontFamily resolves to the display face"))
    return sites


def _self_test():
    probs = []
    mono = """import {MONO} from './lib/prospect';
<style>{`@font-face{font-family:Fraunces;src:url('x') format('truetype');}`}</style>
<text fontFamily={MONO}>23 BEARS</text>
<text fontFamily="Archivo, Inter, sans-serif">CHIP</text>"""
    if check_source(mono):
        probs.append(f"an all-mono source that only loads Fraunces should fail, got {check_source(mono)}")
    lit = """<text x={540} fontFamily="Fraunces" fontWeight={800}>23</text>"""
    if len(check_source(lit)) != 1:
        probs.append("a literal Fraunces text should count once")
    ident = """import {SERIF} from './lib/grid';\n<text fontFamily={SERIF}>$7 MILLION</text>"""
    if len(check_source(ident)) != 1:
        probs.append("SERIF imported from lib/grid should count")
    local = """const DISPLAY = 'Fraunces, Georgia, serif';\n<div style={{fontFamily: DISPLAY}}>NO</div>"""
    if len(check_source(local)) != 1:
        probs.append("a local const naming Fraunces used in a style should count")
    libc = """import {Calendar, ScalePans} from './lib/fiber';\n<Calendar x={1} y={2} f={f} text="DEC" />"""
    if not any(s[0] == "Calendar" for s in check_source(libc)):
        probs.append(f"fiber's Calendar draws Fraunces and should count: {check_source(libc)}")
    unused = """import {Calendar, ScalePans} from './lib/fiber';\n<ScalePans x={1} y={2} tilt={0} f={f} />"""
    if check_source(unused):
        probs.append(f"an imported but undrawn Calendar must not count: {check_source(unused)}")
    for p in probs:
        print(f"SELF-TEST FAIL: {p}")
    print("display_face_check self-test: " + ("FAIL" if probs else "PASS"))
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
        rel = os.path.relpath(path, REPO)
        sites = check_source(open(path).read())
        if not sites:
            bad += 1
            print(f"FAIL {rel}: no string is drawn in the display face, every glyph is mono or sans. "
                  "Give the headline figure, pay plate or one sign fontFamily=\"Fraunces, Georgia, serif\" "
                  "(or SERIF from lib/grid); loading Fraunces in @font-face is not drawing it.")
        else:
            where = ", ".join(str(s[0]) for s in sites[:6])
            print(f"display_face_check: {rel}: {len(sites)} display-face site(s) ({where})")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
