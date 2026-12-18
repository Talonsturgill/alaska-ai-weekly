#!/usr/bin/env python3
"""Fail a readout that counts a different clock from the instrument drawn beside it.

WHY (machine pass 2026-11-26; queue eased-readout-wrong-value). Ep1126 S9 drew a stopwatch whose
hand ran on an EASED progress, `sweep = lerp(0.5, 4.38, Easing.inOut(Easing.quad)(run))`, and printed
its readout from the RAW progress, `hrs = Math.min(4, Math.floor(5.2 * run))`. The two clocks agree
only at the ends: an ease-in-out lags the linear count at the start and leads it later, so the dial
and the number disagreed for most of the sweep, and the flow critic and seat 1 read "0 HR" sitting
under a hand that had already swept past the first hours (the 4 h 23 min beat). The run's fix was a
third constant (4.38 became 5.2), which moves where they disagree rather than removing it.

The rule: a number painted on screen counts the SAME value that draws the instrument. Derive it from
the drawn quantity (`Math.floor(sweep)` for revolutions, the needle's own value), never from the
progress that quantity was eased from.

What it reads, per scene body (`const S<n>: React.FC`) or component of the episode source:
  - a DRAWN variable D whose initializer applies an easing to a progress variable P
    (`Easing.<...>(P)`, `ease*(P ...)`, `spr(P ...)`, or `interpolate(P, ..., {easing ...})`);
  - a COUNT variable V whose initializer has `Math.floor(`/`Math.round(`/`Math.ceil(` over P (the
    raw progress, not D);
  - V painted on screen: inside a template literal `${V}`, a JSX text child `{V}`, or a variable that
    is itself painted and built from V.
Each such V is a FAIL naming the line, P and D. Exit 0 clean, 1 on a finding, 2 when no episode found.

SECOND RULE, BETWEEN CLAIMS (machine pass 2026-12-18; queue eased-readout-wrong-value, repeat 1).
Ep1218 cut 1 rolled its Odometer `Math.round(lerp(7191, 8939, roll))`: 7,191 (2024) up to 8,939 (2025),
both figures from the bid, so for 2.3 s under the spoken 8,939 the wheels showed numbers the bid never
printed, and the editor caught it as an error after the first rule passed it. A counter whose start AND
end are both sourced figures is an interpolation between two claims, and every reading between them is
invented. What it reads: a shown value (a painted variable, as above, or a `value={...}` prop on a
counter component) built from `lerp(A, B, ...)` or `interpolate(x, [...], [A, B])` with numeric
literals A and B, where both are nonzero, more than 1 apart, and both are sourced figures. Sourced
figures are every number in the run's claims.json (spoken, on_screen, verbatim_source) plus every
number the episode itself prints as copy (a text-like prop's string or JSX text). Fix by showing the figures as two labelled
readings (the 12-18 fix: lock on 8,939, the 2024 figure a labelled second line), or count from zero.

    python3 scripts/readout_check.py [EPISODE.tsx ...]
    python3 scripts/readout_check.py --self-test
"""
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

DECL = re.compile(r"^\s*const\s+(\w+)\s*=\s*(.+?);\s*$", re.M)
ROUND = re.compile(r"Math\.(?:floor|round|ceil)\(")


def _bodies(src):
    """[(name, start_offset, body)] for every top-level `const Name: React.FC` or arrow component."""
    heads = [(m.group(1), m.start()) for m in re.finditer(r"^const (\w+)\s*(?::\s*React\.FC[^=]*)?=\s*\(", src, re.M)]
    out = []
    for i, (name, a) in enumerate(heads):
        out.append((name, a, src[a:heads[i + 1][1] if i + 1 < len(heads) else len(src)]))
    return out


def _eases(expr, var):
    v = re.escape(var)
    return bool(re.search(r"Easing\.[\w.]+(?:\([^()]*\))?\(\s*%s\b" % v, expr)
                or re.search(r"\b(?:ease\w*|spr|spring\w*)\(\s*%s\b" % v, expr)
                or (re.search(r"\binterpolate\(\s*%s\b" % v, expr) and "easing" in expr))


def _rounds_raw(expr, var):
    """True when a Math.floor/round/ceil call in expr reads `var` directly."""
    for m in ROUND.finditer(expr):
        i, depth = m.end(), 1
        while i < len(expr) and depth:
            depth += {"(": 1, ")": -1}.get(expr[i], 0)
            i += 1
        if re.search(r"\b%s\b" % re.escape(var), expr[m.end():i - 1]):
            return True
    return False


def _painted(body, var, decls, seen=None):
    seen = seen or set()
    if var in seen:
        return False
    seen.add(var)
    v = re.escape(var)
    # inside a template literal ${...var...}, or a bare JSX child {var}
    for m in re.finditer(r"\$\{([^}]*)\}", body):
        if re.search(r"\b%s\b" % v, m.group(1)):
            # a template inside a const that is not itself painted is followed through below
            line_start = body.rfind("\n", 0, m.start()) + 1
            dm = re.match(r"\s*const\s+(\w+)\s*=", body[line_start:m.start()])
            if not dm:
                return True
            if _painted(body, dm.group(1), decls, seen):
                return True
    if re.search(r">\s*\{\s*%s\s*\}" % v, body) or re.search(r"\{\s*%s\s*\}\s*<" % v, body):
        return True
    for name, expr in decls:
        if name != var and re.search(r"\b%s\b" % v, expr) and not expr.lstrip().startswith("`") and "${" not in expr:
            if re.search(r"['\"`]", expr) and _painted(body, name, decls, seen):
                return True
    return False


def check_source(path):
    src = open(path).read()
    findings = []
    for name, a, body in _bodies(src):
        decls = [(m.group(1), m.group(2)) for m in DECL.finditer(body)]
        names = {n for n, _ in decls}
        drawn = []          # (D, P)
        for d, expr in decls:
            for p in names:
                if p != d and _eases(expr, p):
                    drawn.append((d, p))
        if not drawn:
            continue
        for m in DECL.finditer(body):
            v, expr = m.group(1), m.group(2)
            if not ROUND.search(expr):
                continue
            for d, p in drawn:
                if v in (d, p) or not _rounds_raw(expr, p) or re.search(r"\b%s\b" % re.escape(d), expr):
                    continue
                if _painted(body, v, decls):
                    line = src.count("\n", 0, a + m.start()) + 1 + (1 if body[m.start()] == "\n" else 0)
                    findings.append((line, name, v, p, d))
                    break
    return findings


NUM = re.compile(r"(?<![\w.])-?\d{1,3}(?:,\d{3})+(?![\d])|(?<![\w.])-?\d+(?:\.\d+)?(?![\w])")
LIT = r"(-?\d[\d_]*(?:\.\d+)?)"
PAIR = [re.compile(r"\blerp\(\s*%s\s*,\s*%s\s*," % (LIT, LIT)),
        re.compile(r"\binterpolate\([^()\[\]]*,\s*\[[^\]]*\]\s*,\s*\[\s*%s\s*,\s*%s\s*\]" % (LIT, LIT))]


def _num(t):
    try:
        v = float(t.replace(",", "").replace("_", ""))
    except ValueError:
        return None
    return v


def figures_in(text):
    out = set()
    for m in NUM.finditer(text or ""):
        v = _num(m.group(0))
        if v is not None:
            out.add(v)
    return out


def _run_dir_for(path):
    """runs/<date> for an episode file EpMMDD.tsx (newest year with that day), else the run stamp's run."""
    import glob
    m = re.search(r"Ep(\d{2})(\d{2})\w*\.tsx$", os.path.basename(path))
    if m:
        hits = sorted(glob.glob(os.path.join(REPO, "runs", "*-%s-%s" % (m.group(1), m.group(2)))))
        if hits:
            return hits[-1]
    return None


def sourced_figures(path):
    """Numbers the film may show: every figure in its run's claims.json and every figure in a string literal of the episode."""
    import json
    figs = set()
    rd = _run_dir_for(path)
    cp = os.path.join(rd, "claims.json") if rd else None
    if cp and os.path.exists(cp):
        try:
            for c in json.load(open(cp)).get("claims", []) or []:
                for k in ("spoken", "on_screen", "verbatim_source"):
                    if isinstance(c.get(k), str):
                        figs |= figures_in(c[k])
        except (ValueError, AttributeError):
            pass
    src = open(path).read()
    # only reader-facing copy: a text-like prop's string, or JSX text. A bare string literal would also harvest SVG
    # paths and transforms ("translate(895,1010)"), and every coordinate lerp would then look like a sourced pair.
    for m in re.finditer(r"\b(?:text|label|title|sub|caption|kicker|line\d?)=\{?\s*['\"`]([^'\"`\n]*)", src):
        figs |= figures_in(m.group(1))
    for m in re.finditer(r"(?<![=\-])>([^<>{}\n]*[A-Za-z][^<>{}\n]*)<", src):
        figs |= figures_in(m.group(1))
    return figs


def _pairs(expr):
    for rx in PAIR:
        for m in rx.finditer(expr):
            a, b = _num(m.group(1)), _num(m.group(2))
            if a is not None and b is not None:
                yield a, b


def _shown(body, var, decls, seen=None):
    """A value shown as a reading: a JSX text child, a counter or text prop, or a string const that is itself shown.
    Stricter than _painted, which counts any template literal, because a lerp between two big literals is far more
    often a coordinate in a transform than a reading."""
    seen = seen or set()
    if var in seen:
        return False
    seen.add(var)
    v = r"\b%s\b" % re.escape(var)
    if (re.search(r"(?<![=\-])>\s*\{(?!\s*/\*)[^{};]*%s[^{};]*\}" % v, body)
            or re.search(r"\{(?!\s*/\*)[^{};]*%s[^{};]*\}\s*<" % v, body)):
        return True
    if re.search(r"\b(?:value|text|label|count|n)=\{(?:[^{}]|\$\{[^}]*\})*%s" % v, body):
        return True
    for name, expr in decls:
        if name != var and re.search(v, expr) and re.search(r"['\"`]", expr) and _shown(body, name, decls, seen):
            return True
    return False


def check_between_claims(path, figures=None):
    """[(line, name, shown, A, B)] for a shown counter interpolating between two sourced figures."""
    src = open(path).read()
    figs = sourced_figures(path) if figures is None else set(figures)

    def bad(a, b):
        return a != 0 and b != 0 and abs(b - a) > 1 and a in figs and b in figs

    findings = []
    for name, a0, body in _bodies(src):
        decls = [(m.group(1), m.group(2)) for m in DECL.finditer(body)]
        for m in DECL.finditer(body):
            v, expr = m.group(1), m.group(2)
            hit = next(((a, b) for a, b in _pairs(expr) if bad(a, b)), None)
            if not hit:
                continue
            if _shown(body, v, decls):
                line = src.count("\n", 0, a0 + m.start()) + 1 + (1 if body[m.start()] == "\n" else 0)
                findings.append((line, name, v, hit[0], hit[1]))
        for m in re.finditer(r"\bvalue=\{", body):
            i, depth = m.end(), 1
            while i < len(body) and depth:
                depth += {"{": 1, "}": -1}.get(body[i], 0)
                i += 1
            hit = next(((a, b) for a, b in _pairs(body[m.end():i - 1]) if bad(a, b)), None)
            if hit:
                findings.append((src.count("\n", 0, a0 + m.start()) + 1, name, "value", hit[0], hit[1]))
    return findings


def _fmt(x):
    return f"{int(x):,}" if float(x).is_integer() else str(x)


def default_targets():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from caption_band_check import default_targets as dt
    return dt()


def _self_test():
    import tempfile
    bad = """const S9: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const run = clamp01(f / Math.max(1, b(21)));
  const sweep = lerp(0.5, 4.38, Easing.inOut(Easing.quad)(run));
  const hrs = Math.min(4, Math.floor(5.2 * run));
  const readout = run >= 1 ? '4 HR 23 MIN' : `${hrs} HR`;
  return <g><Stopwatch sweep={sweep} /><text>{readout}</text></g>;
};
"""
    good = bad.replace("Math.floor(5.2 * run)", "Math.floor(sweep)")
    direct = """const S3: React.FC<SceneProps> = ({p}) => {
  const t = clamp01(p.f / 60);
  const fill = ease(t, 0, 1);
  const pct = Math.round(100 * t);
  return <g><Bar w={fill} /><text x={1}>{pct}</text></g>;
};
"""
    unpainted = """const S4: React.FC<SceneProps> = ({p}) => {
  const t = clamp01(p.f / 60);
  const fill = ease(t, 0, 1);
  const n = Math.floor(6 * t);
  return <g>{Array.from({length: n}, (_, i) => <rect key={i} />)}<Bar w={fill} /></g>;
};
"""
    res = {}
    for k, body in (("bad", bad), ("good", good), ("direct", direct), ("unpainted", unpainted)):
        with tempfile.NamedTemporaryFile("w", suffix=".tsx", delete=False) as fh:
            fh.write(body)
        try:
            res[k] = check_source(fh.name)
        finally:
            os.remove(fh.name)
    assert [(n, v, p, d) for _l, n, v, p, d in res["bad"]] == [("S9", "hrs", "run", "sweep")], res["bad"]
    assert res["bad"][0][0] == 5, res["bad"]
    assert res["good"] == [], res["good"]
    assert [(v, p, d) for _l, _n, v, p, d in res["direct"]] == [("pct", "t", "fill")], res["direct"]
    assert res["unpainted"] == [], res["unpainted"]
    # rule 2: Ep1218 cut 1, a counter rolled between two sourced figures
    roll = """const S2: React.FC<SceneProps> = ({p}) => {
  const {f, b} = p;
  const roll = 1 - Math.pow(1 - clamp01((f - 1) / Math.max(10, b(4) - 1)), 2.2);
  const v = f < b(4) ? Math.round(lerp(7191, 8939, roll)) : 8939;
  return <g><Plate text="UP FROM 7,191 IN 2024" /><Odometer x={0} y={0} value={v} digits={4} /></g>;
};
"""
    inline = roll.replace("value={v}", "value={Math.round(interpolate(roll, [0, 1], [7191, 8939]))}")
    locked = roll.replace("Math.round(lerp(7191, 8939, roll))", "8939")
    fromzero = roll.replace("lerp(7191, 8939, roll)", "lerp(0, 8939, roll)")
    unsourced = roll.replace("7,191", "the 2024 count")
    coords = """const S5: React.FC<SceneProps> = ({p}) => {
  const x = lerp(7191, 8939, p.f / 30);
  return <g transform={`translate(${x} 0)`}><Plate text="7,191 AND 8,939" /></g>;
};
"""
    r2 = {}
    for k, body in (("roll", roll), ("inline", inline), ("locked", locked), ("fromzero", fromzero),
                    ("unsourced", unsourced), ("coords", coords)):
        with tempfile.NamedTemporaryFile("w", suffix=".tsx", delete=False) as fh:
            fh.write(body)
        try:
            r2[k] = check_between_claims(fh.name, figures_in("8,939 online tests in 2025") | sourced_figures(fh.name))
        finally:
            os.remove(fh.name)
    assert [(n, v, a, b) for _l, n, v, a, b in r2["roll"]] == [("S2", "v", 7191, 8939)], r2["roll"]
    assert r2["roll"][0][0] == 4, r2["roll"]
    assert [(n, a, b) for _l, n, _v, a, b in r2["inline"]] == [("S2", 7191, 8939)], r2["inline"]
    for k in ("locked", "fromzero", "unsourced", "coords"):
        assert r2[k] == [], (k, r2[k])
    print("readout_check self-test: PASS (Ep1126 S9 shape caught at its line, the fixed form and an "
          "unpainted count clean; Ep1218 cut 1's 7,191 to 8,939 roll caught as a decl and inline, the "
          "locked count, a count from zero, an unsourced start and a coordinate lerp clean)")
    return 0


def main(argv):
    if argv[:1] == ["--self-test"]:
        return _self_test()
    targets = argv or default_targets()
    if not targets:
        print("readout_check: no episode file found")
        return 2
    worst = 0
    for t in targets:
        for line, name, v, p, d in check_source(t):
            print(f"  FAIL {os.path.relpath(t, REPO)}:{line} {name}: `{v}` is painted from Math.floor/round of the raw "
                  f"progress `{p}`, while the instrument `{d}` draws an EASED `{p}`, so the number and the dial disagree "
                  f"for most of the move. Derive `{v}` from `{d}` (the drawn value), e.g. Math.floor({d})")
            worst = 1
        for line, name, v, a, b in check_between_claims(t):
            print(f"  FAIL {os.path.relpath(t, REPO)}:{line} {name}: `{v}` rolls between two sourced figures, "
                  f"{_fmt(a)} and {_fmt(b)}, so every reading in between is a number no source printed. Show them as two "
                  f"labelled readings (lock on the spoken figure, the other a labelled line), or count from zero")
            worst = 1
    print("FAIL [readout] a painted count runs on a different clock from its instrument, or rolls between two sourced figures" if worst
          else f"PASS [readout] every painted count reads the value its instrument draws ({len(targets)} file(s))")
    return worst


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
