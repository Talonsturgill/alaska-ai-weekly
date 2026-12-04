#!/usr/bin/env python3
"""Predict the VO runtime from the SCRIPT, before spending a synth on it.

WHY THIS EXISTS (2026-08-09, and it cost this run a full re-synth round).
-----------------------------------------------------------------------
config/state.yaml carries `dispatch_vo_words_band`, and the routine treats it as the length
control: write inside the band and the read lands inside `dispatch_seconds_band`. That works
for a script of ordinary sentence length and it silently does not work otherwise.

This run wrote 281 words, comfortably inside the 262 to 282 band, and the first synth came
back at 146.5 seconds against a 112 to 130 ceiling. Nothing was wrong with the prompt: the
Pace paragraph was verbatim, the model was the primary one, the take was clean. The script
simply had 35 SENTENCES in 281 words, because this film's voice is short and declarative, and
the required Pace paragraph instructs the reader to "take a real breath at every period". Every
period is therefore a cost, and a word band cannot see periods.

THE MODEL, and it is honestly a TWO-POINT FIT, not a study:

    seconds = 0.4345 * words + 0.6974 * sentences

Both points are real synths of this run, same voice, same model, same verbatim Pace paragraph:

    281 words / 35 sentences -> 146.5 s   (measured, take 0 of the first synth)
    257 words / 24 sentences -> 128.4 s   (measured, the delivered take)

Two points fix two coefficients exactly, so the fit reproduces its own inputs by construction
and that is not evidence. What it IS good for is the DIRECTION and the ROUGH SIZE of the
sentence cost, which is the thing the words band cannot express at all: about 0.7 seconds per
sentence, which is roughly a word and a half. A script of 270 words in 20 sentences and one of
270 words in 40 sentences differ by about 14 seconds, and that is most of the band.

TREAT THE OUTPUT AS A STEER, NOT A GATE. It exits 0 always, on purpose. It is here so a run
finds out before it pays for a synth, not so it can refuse one. Add a third and fourth measured
point to POINTS below whenever a run measures a take, and re-solve.

    python3 scripts/vo_length_estimate.py [path/to/vo_script.txt]

REFITTED FROM THE ARCHIVE EVERY CALL (machine pass 2026-11-14, queue: vo-length-model-overshoots).
The two 08-09 points stayed the whole model for three months while the voice, model and Pace
paragraph changed under it. Over the 32 shipped films with a vo_script.txt and a vo_report.json the
two-point model predicted 16.0 s too long on average (MAE 16.2 s): 11-14 was told 137.4 s for a
take that ran 122.4, so a run trims facts that fit. And config/state.yaml's words band read 200 to
220 while every film shipped since 10-05 ran 249 to 325 words inside the seconds band. So the
coefficients are now least squares over every runs/<date>/vo_script.txt against its delivered
take's soundcheck seconds, refitted on each call, so each shipped film corrects the next. The
delivered takes were picked in band by best-of-N, which pulls the fit toward the band, which is
the question this tool answers anyway. On 2026-11-14 the fit is about 0.35 s/word + 0.98
s/sentence, leave-one-out MAE 6.3 s, bias -0.5 s. `--self-test` fails when the backtest drifts
(bias over 3 s, MAE over 10 s) or when the state.yaml words band, read at the archive's median
sentence density, would not land inside the seconds band.
"""
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DEFAULT = os.path.join(REPO, "out", "dispatch", "vo_script.txt")
STATE = os.path.join(REPO, "config", "state.yaml")

RUNS = os.path.join(REPO, "runs")

# (words, sentences, measured_seconds, note). The 08-09 fallback, used only when the archive has
# fewer than MIN_ARCHIVE measured films (a fresh clone without runs/).
POINTS = [
    (281, 35, 146.5, "2026-08-09 take 0, first synth, over band"),
    (257, 24, 128.4, "2026-08-09 delivered take, in band"),
]
MIN_ARCHIVE = 8
MAX_BIAS_S = 3.0
MAX_MAE_S = 10.0


def counts(text: str):
    words = len(text.split())
    # a sentence ends at . ! or ? — the units the Pace paragraph tells the reader to breathe at
    sentences = len([s for s in re.split(r"[.!?]+", text) if s.strip()])
    return words, sentences


def archive_points(runs=RUNS):
    """[(words, sentences, seconds, date)] for every shipped film whose delivered take was measured."""
    out = []
    for d in sorted(os.listdir(runs)) if os.path.isdir(runs) else []:
        try:
            text = open(os.path.join(runs, d, "vo_script.txt")).read()
            rep = json.load(open(os.path.join(runs, d, "vo_report.json")))
        except (OSError, ValueError):
            continue
        sec = (rep.get("soundcheck") or {}).get("seconds") if isinstance(rep, dict) else None
        if isinstance(sec, (int, float)) and sec > 0:
            w, n = counts(text)
            if w and n:
                out.append((w, n, float(sec), d))
    return out


def solve(points):
    """Least squares, no intercept: seconds = a * words + b * sentences."""
    sww = sum(p[0] * p[0] for p in points)
    sws = sum(p[0] * p[1] for p in points)
    sss = sum(p[1] * p[1] for p in points)
    swy = sum(p[0] * p[2] for p in points)
    ssy = sum(p[1] * p[2] for p in points)
    det = sww * sss - sws * sws
    if not points or abs(det) < 1e-9:
        raise ValueError("degenerate fit")
    return (swy * sss - ssy * sws) / det, (sww * ssy - sws * swy) / det


def model(runs=RUNS):
    """(per_word, per_sentence, points, source)."""
    pts = archive_points(runs)
    if len(pts) >= MIN_ARCHIVE:
        return (*solve(pts), pts, f"{len(pts)} shipped films in runs/")
    a, b = solve(POINTS)
    return a, b, list(POINTS), f"{len(POINTS)} fallback synths (2026-08-09)"


def backtest(points):
    """Leave-one-out (MAE, mean signed error) in seconds."""
    errs = []
    for i, p in enumerate(points):
        a, b = solve(points[:i] + points[i + 1:])
        errs.append(a * p[0] + b * p[1] - p[2])
    return sum(abs(e) for e in errs) / len(errs), sum(errs) / len(errs)


# GAP SHARE, FORECAST FROM THE SCRIPT (machine pass 2026-12-04; queue vo-pause-share-over-aim). The
# owner's pacing measure (2026-11-19) is the share of runtime in gaps of 0.35 s or more, aimed at 15
# percent, and vo_synth_gemini measures it only AFTER a synth. 12-04 delivered 22 percent at 12 sentences
# in 128 words, and 12 of the 13 films measured since 11-22 shipped over the aim (mean 20.3 percent).
# Every period and comma is a place the reader can stop: over those 13 films the gap share tracks BREAKS
# (sentences plus commas) per 100 words, and a one-variable fit on it has a leave-one-out error of 1.3
# points against 1.9 for guessing the mean. That is a steer, like the runtime fit, so it is refitted from
# runs/ on every call and only printed. Merging two sentences is the lever for both numbers.
MIN_GAP_FILMS = 8


def breaks(text: str) -> int:
    _w, n = counts(text)
    return n + text.count(",")


def gap_points(runs=RUNS):
    """[(breaks per 100 words, measured gap share, date)] for every shipped film whose report has one."""
    out = []
    for d in sorted(os.listdir(runs)) if os.path.isdir(runs) else []:
        try:
            text = open(os.path.join(runs, d, "vo_script.txt")).read()
            g = json.load(open(os.path.join(runs, d, "vo_report.json"))).get("gap_share")
        except (OSError, ValueError, AttributeError):
            continue
        w = len(text.split())
        if isinstance(g, dict) and isinstance(g.get("share"), (int, float)) and w:
            out.append((100.0 * breaks(text) / w, float(g["share"]), d))
    return out


def fit_line(pts):
    """Ordinary least squares share = a + b * density; None when degenerate."""
    n = len(pts)
    if n < 2:
        return None
    mx = sum(p[0] for p in pts) / n
    my = sum(p[1] for p in pts) / n
    sxx = sum((p[0] - mx) ** 2 for p in pts)
    if sxx < 1e-9:
        return None
    b = sum((p[0] - mx) * (p[1] - my) for p in pts) / sxx
    return my - b * mx, b


def gap_backtest(pts):
    """Leave-one-out MAE of the line, and of the mean, in share units."""
    e_fit, e_mean = [], []
    for i, p in enumerate(pts):
        rest = pts[:i] + pts[i + 1:]
        ab = fit_line(rest)
        if ab is None:
            continue
        e_fit.append(abs(ab[0] + ab[1] * p[0] - p[1]))
        e_mean.append(abs(sum(r[1] for r in rest) / len(rest) - p[1]))
    if not e_fit:
        return None
    return sum(e_fit) / len(e_fit), sum(e_mean) / len(e_mean)


def gap_aim():
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import vo_synth_gemini as _g
        return float(_g.GAP_SHARE_AIM)
    except Exception:
        return 0.15


def gap_forecast(text, runs=RUNS):
    """(forecast share, breaks, breaks to merge for the aim or 0, films fitted) or None without a fit
    that beats the mean."""
    pts = gap_points(runs)
    if len(pts) < MIN_GAP_FILMS:
        return None
    ab, bt = fit_line(pts), gap_backtest(pts)
    if ab is None or bt is None or ab[1] <= 0 or bt[0] >= bt[1]:
        return None
    w = len(text.split())
    if not w:
        return None
    nb = breaks(text)
    share = ab[0] + ab[1] * 100.0 * nb / w
    aim = gap_aim()
    target_density = (aim - ab[0]) / ab[1]
    merge = max(0, int(round(nb - target_density * w / 100.0))) if share > aim else 0
    return share, nb, merge, len(pts)


def band():
    """Read the bands out of state.yaml rather than restating them (the 2026-08-06 lesson:
    a number restated in a second place will be wrong in one of them)."""
    lo, hi = 112.0, 130.0
    wlo, whi = 262, 282
    try:
        import yaml
        d = yaml.safe_load(open(STATE)) or {}
        sb = d.get("dispatch_seconds_band") or [lo, hi]
        wb = d.get("dispatch_vo_words_band") or [wlo, whi]
        lo, hi = float(sb[0]), float(sb[1])
        wlo, whi = int(wb[0]), int(wb[1])
    except Exception:
        pass
    return lo, hi, wlo, whi


def main() -> int:
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
    if not os.path.exists(path):
        print(f"vo_length_estimate: no script at {path}")
        return 0
    text = open(path).read()
    w, s = counts(text)
    lo, hi, wlo, whi = band()
    PER_WORD, PER_SENTENCE, pts, source = model()
    est = PER_WORD * w + PER_SENTENCE * s

    print(f"vo_length_estimate: {w} words, {s} sentences  ({w / max(1, s):.1f} words per sentence)")
    print(f"  words band {wlo}-{whi}: {'inside' if wlo <= w <= whi else 'OUTSIDE'}")
    print(f"  predicted runtime {est:.1f}s   seconds band {lo:.0f}-{hi:.0f}: "
          f"{'inside' if lo <= est <= hi else 'OUTSIDE'}")
    print(f"  model: {PER_WORD:.4f} s/word + {PER_SENTENCE:.4f} s/sentence, fitted on "
          f"{source} (treat as a steer)")

    gf = gap_forecast(text)
    if gf:
        share, nb, merge, nfit = gf
        print(f"  gap share forecast {share:.0%} of runtime in gaps of 0.35 s or more (aim {gap_aim():.0%}), "
              f"from {nb} breaks (sentences plus commas), fitted on {nfit} shipped films")
        if merge:
            print(f"  PAUSES: about {merge} fewer breaks would forecast the aim. Merge short sentences and drop "
                  f"list commas before the synth; it costs no facts and it also shortens the read.")

    if est > hi:
        over = est - hi
        # a sentence costs about 1.6 words, so say which lever is cheaper for THIS script
        by_words = over / PER_WORD
        by_merge = over / PER_SENTENCE
        print(f"  OVER by {over:.1f}s. Either cut about {by_words:.0f} words, or merge about "
              f"{by_merge:.0f} sentence breaks into single clauses, or split the difference.")
        print("  MERGING IS USUALLY THE BETTER TRADE, because it costs no facts. Joining two "
              "short sentences with 'and', 'so' or 'because' also strengthens the causal chain "
              "Gate 0E grades, so it buys twice.")
    elif est < lo:
        print(f"  UNDER by {lo - est:.1f}s. There is room for a fact you were about to cut.")
    else:
        print("  Looks synthesisable as written. Synth it.")
    return 0


def self_test() -> int:
    bad = []
    a, b = solve([(100, 10, 50.0, ""), (200, 10, 90.0, ""), (150, 30, 90.0, "")])
    if abs(a * 100 + b * 10 - 50) > 1e-6 or abs(a * 150 + b * 30 - 90) > 1e-6:
        bad.append("solve does not reproduce an exact three-point system")
    per_word, per_sentence, pts, source = model()
    print(f"  fit: {per_word:.4f} s/word + {per_sentence:.4f} s/sentence on {source}")
    if len(pts) < MIN_ARCHIVE:
        print("  NOTE runs/ has too few measured films for a backtest; fallback fit only")
    else:
        mae, bias = backtest(pts)
        print(f"  leave-one-out: MAE {mae:.1f} s, bias {bias:+.1f} s")
        if abs(bias) > MAX_BIAS_S or mae > MAX_MAE_S:
            bad.append(f"backtest bias {bias:+.1f} s / MAE {mae:.1f} s outside {MAX_BIAS_S:g} / {MAX_MAE_S:g}")
        lo, hi, wlo, whi = band()
        dens = sorted(p[1] / p[0] for p in pts)[len(pts) // 2]
        at_lo, at_hi = (per_word + per_sentence * dens) * wlo, (per_word + per_sentence * dens) * whi
        print(f"  state.yaml words band {wlo}-{whi} at median density {dens:.3f} sentences/word -> "
              f"{at_lo:.1f} to {at_hi:.1f} s against {lo:g}-{hi:g}")
        if at_lo < lo or at_hi > hi:
            bad.append(f"words band {wlo}-{whi} predicts {at_lo:.1f}-{at_hi:.1f} s, outside the "
                       f"{lo:g}-{hi:g} s band: re-derive dispatch_vo_words_band from this fit")
    gp = gap_points()
    if len(gp) >= MIN_GAP_FILMS:
        ab, bt = fit_line(gp), gap_backtest(gp)
        print(f"  gap share: {len(gp)} films, share = {ab[0]:.3f} + {ab[1]:.4f} x breaks/100w, "
              f"leave-one-out MAE {bt[0]:.3f} against {bt[1]:.3f} for the mean")
        dense = "One. Two. Three, four, five. Six. Seven, eight. Nine. Ten. " * 6
        loose = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen. " * 6
        fd, fl = gap_forecast(dense), gap_forecast(loose)
        if fd and fl and not fd[0] > fl[0]:
            bad.append("gap forecast does not rise with breaks per word")
        if fd and not fd[2] > 0:
            bad.append("a break-dense script over the aim names no breaks to merge")
    a0, b0 = fit_line([(1, 0.1, ""), (3, 0.3, "")])
    if abs(a0) > 1e-9 or abs(b0 - 0.1) > 1e-9:
        bad.append("fit_line does not reproduce an exact line")
    for line in bad:
        print("  FAIL " + line)
    print("vo_length_estimate self-test: " + ("FAIL" if bad else "PASS"))
    return 1 if bad else 0


if __name__ == "__main__":
    if "--self-test" in sys.argv[1:]:
        raise SystemExit(self_test())
    raise SystemExit(main())
