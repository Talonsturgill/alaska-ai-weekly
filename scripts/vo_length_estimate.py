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


# THE PACE LINE MOVES THE RATE (machine pass 2026-12-05; queue words-band-misfit-short-pace and
# short-format-first-reads). The archive fit is 48 two-minute films and 3 short ones, so its shape is
# a two-minute read. Under the 43 s Pace line ("SHORT PIECE, UNDER ONE MINUTE, about forty-three
# seconds") Sulafat read slower per word than that shape: the fit said 44.2 s for 104 words and the
# takes ran 46.6 to 51.8 s, 98 words ran 45.2 to 50.3 s, and only 94 words landed in band. Five synth
# rounds went on a words band (94 to 104) derived from the two-minute shape. So the shape is kept and
# SCALED by one factor, least squares over every take read with the CURRENT Pace line: shipped films
# whose vo_direction.json names the same "about N seconds" as the line vo_synth_gemini builds from
# config/state.yaml today, plus the measured takes below that a run rejected and only recorded in the
# queue. One factor, not a refit, because a handful of takes can't hold two coefficients. A Pace line
# change empties the matched set and the plain archive fit returns until MIN_PACE_TAKES are read.
# (words, sentences, seconds, pace seconds, note). Rejected takes of a shipped film, measured by its run.
PACE_TAKES = [
    (104, 8, 46.6, 43, "2026-12-05 round 1 low take (queue words-band-misfit-short-pace)"),
    (104, 8, 51.8, 43, "2026-12-05 round 1 high take"),
    (98, 8, 45.2, 43, "2026-12-05 trimmed script, low take"),
    (98, 8, 50.3, 43, "2026-12-05 trimmed script, high take"),
    (94, 8, 40.6, 43, "2026-12-05 delivered round, other in-band take"),
    (94, 8, 45.8, 43, "2026-12-05 delivered round, rejected take (WER)"),
    # Read under the BRISK line ("about one hundred and seventy words a minute", 2026-12-10). The
    # 4th field names the line as (mode, seconds) when it is not PACE_TAKES_MODE. 12-11's first script
    # was not kept (out/ is scratch); its sentence count is the 12-05 convention, 8, and a miscount
    # of one moves the prediction about 0.4 s against the 8 s miss below.
    (126, 8, 51.9, ("BRISK", 43), "2026-12-11 first script, rejected take (queue vo-pace-170-not-read)"),
    # 2026-12-26 synth round 1 (queue vo-rate-over-pace): the 109-word, 11-sentence script was
    # estimated at 44.8 s and its six takes ran 47.3 to 53.6 s, none in the 40 to 45 band, so the run
    # trimmed to 98 words and paid a fourth 0F read. Only the shipped take reaches runs/, so this row is
    # how the scale learns that read. ONE row, the round's shortest take (47.3 s, the rough-cut take the
    # worklog logged; 47.8, 49.2 and 53.6 are the others left on disk), because every archive row is the
    # take best-of-N selected, and the question this tool answers is whether one take lands in band.
    (109, 11, 47.3, ("BRISK", 43), "2026-12-26 round 1, shortest of six takes (worklog), none in band"),
]
# Sentences are 8 for every 12-05 take: the script kept its eight lines through each trim
# (vo_patch_lines replaces a line in its slot). A sentence costs about half a second, so a miscount
# of one moves a take's prediction far less than the 5 s spread between takes of one script.
MIN_PACE_TAKES = 4
# A DECLARED RATE IS NOT A READ (machine pass 2026-12-11, queue vo-pace-170-not-read). The BRISK line
# declares about 170 wpm; Sulafat read it at about 140 to 146 (126 words in 51.9 s, 104 words in
# 44.0 s). Held to the declared rate, the fit said 42.9 s for the 51.9 s read and 35.7 s for the
# shipped 44.0 s one, and the run paid a script rewrite, two gate rounds and a re-synth for it. Two
# takes of one line already miss by far less than a declared rate the voice does not follow, so from
# MIN_MEASURED_TAKES the measured scale replaces the declared rate; MIN_PACE_TAKES still names when
# the scale is trusted enough to backtest.
MIN_MEASURED_TAKES = 2
# Every PACE_TAKES row above was read under the MEASURED short line. A take only scales the line it
# was read under, so the mode word after "Pace:" is part of the match as well as the seconds.
PACE_TAKES_MODE = "MEASURED"

_UNITS = {w: i for i, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
    "sixteen seventeen eighteen nineteen".split())}
_TENS = {w: 10 * i for i, w in enumerate(
    "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()) if w != "_"}


def words_to_int(phrase):
    """'one hundred and fifteen' -> 115, 'forty-three' -> 43, '43' -> 43; None when not a number."""
    phrase = phrase.strip().lower()
    if phrase.isdigit():
        return int(phrase)
    total, cur, seen = 0, 0, False
    for tok in re.split(r"[\s-]+", phrase):
        if tok in ("", "and"):
            continue
        if tok in _UNITS:
            cur += _UNITS[tok]
        elif tok in _TENS:
            cur += _TENS[tok]
        elif tok == "hundred":
            cur = max(cur, 1) * 100
        else:
            return None
        seen = True
    return total + cur if seen else None


_PACE_RE = re.compile(r"THIS IS A [A-Z ]+?PIECE(?:, UNDER ONE MINUTE)?, about ([a-z0-9 -]+?) seconds")


def pace_seconds_of(text):
    """The seconds a Pace line names ('... PIECE, about forty-three seconds'), or None."""
    m = _PACE_RE.search(re.sub(r"\s+", " ", text.replace("\\n", " ")))
    return words_to_int(m.group(1)) if m else None


_MODE_RE = re.compile(r"Pace: ([A-Z]+)")
_WPM_RE = re.compile(r"about ([a-z0-9 -]+?) words a minute")


def pace_key_of(text):
    """(mode word, seconds) of a Pace line, e.g. ('BRISK', 43). A take scales only its own line."""
    flat = re.sub(r"\s+", " ", text.replace("\\n", " "))
    m = _MODE_RE.search(flat)
    sec = pace_seconds_of(flat)
    return (m.group(1) if m else None, sec) if sec is not None else None


def pace_wpm_of(text):
    """The words-a-minute a Pace line declares, or None."""
    m = _WPM_RE.search(re.sub(r"\s+", " ", text.replace("\\n", " ")))
    return words_to_int(m.group(1)) if m else None


def current_pace_line():
    """The Pace line the synth would send today, built from state.yaml, or None."""
    try:
        import yaml
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import vo_synth_gemini as _g
        d = yaml.safe_load(open(STATE)) or {}
        band_ = d.get("dispatch_seconds_band") or [None]
        return _g._pace_line(float(d["dispatch_target_seconds"]),
                             float(band_[0]) if band_[0] is not None else None)
    except Exception:
        return None


def current_pace_seconds():
    """The seconds named by the Pace line the synth would send today, built from state.yaml."""
    line = current_pace_line()
    return pace_seconds_of(line) if line else None


def pace_points(runs=RUNS, pace=None):
    """[(words, sentences, seconds, label)] for every take read with the Pace line keyed `pace`
    ((mode, seconds); a bare number of seconds matches any mode)."""
    if pace is None:
        line = current_pace_line()
        pace = pace_key_of(line) if line else None
    if pace is None:
        return []
    def same(key):
        if key is None:
            return False
        return key[1] == pace if isinstance(pace, (int, float)) else key == tuple(pace)
    out = []
    for w, n, sec, d in archive_points(runs):
        try:
            text = open(os.path.join(runs, d, "vo_direction.json")).read()
        except OSError:
            continue
        if same(pace_key_of(text)):
            out.append((w, n, sec, d))
    out += [(w, n, sec, note) for w, n, sec, ps, note in PACE_TAKES
            if same(tuple(ps) if isinstance(ps, (tuple, list)) else (PACE_TAKES_MODE, ps))]
    return out


def pace_scale(a, b, pts):
    """Least squares factor k for seconds = k * (a * words + b * sentences)."""
    pp = sum((a * w + b * n) ** 2 for w, n, *_ in pts)
    return sum((a * w + b * n) * y for w, n, y, *_ in pts) / pp if pp else 1.0


def pace_backtest(a, b, pts):
    """Leave-one-out (MAE, mean signed error) of the scaled model over the matched takes."""
    errs = []
    for i, p in enumerate(pts):
        k = pace_scale(a, b, pts[:i] + pts[i + 1:])
        errs.append(k * (a * p[0] + b * p[1]) - p[2])
    return sum(abs(e) for e in errs) / len(errs), sum(errs) / len(errs)


def model(runs=RUNS, pace=None):
    """(per_word, per_sentence, points, source). `points` is the archive behind the SHAPE; the scale
    for the current Pace line, when there are enough takes read with it, is folded into the two
    coefficients and named in `source`."""
    pts = archive_points(runs)
    if len(pts) < MIN_ARCHIVE:
        a, b = solve(POINTS)
        return a, b, list(POINTS), f"{len(POINTS)} fallback synths (2026-08-09)"
    a, b = solve(pts)
    source = f"{len(pts)} shipped films in runs/"
    pp = pace_points(runs, pace)
    if len(pp) >= MIN_MEASURED_TAKES:
        k = pace_scale(a, b, pp)
        a, b = a * k, b * k
        source += f", scaled x{k:.3f} on {len(pp)} takes read with the current Pace line"
        if len(pp) < MIN_PACE_TAKES:
            source += f" ({len(pp)} of {MIN_PACE_TAKES} for a backtest; the measured read replaces the declared rate)"
    elif pace is None:
        # A Pace line that declares a rate and has too few measured takes is held to that rate at
        # the archive's median sentence density: a design rate, replaced by the measured scale as
        # soon as MIN_PACE_TAKES takes are read under the line.
        line = current_pace_line()
        wpm = pace_wpm_of(line) if line else None
        if wpm:
            dens = sorted(p[1] / p[0] for p in pts)[len(pts) // 2]
            k = (60.0 / wpm) / (a + b * dens)
            a, b = a * k, b * k
            source += (f", scaled x{k:.3f} to the Pace line's declared {wpm} wpm (a design rate, "
                       f"{len(pp)} of {MIN_PACE_TAKES} takes measured under it so far)")
    return a, b, pts, source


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
        sa, sb = solve(pts)
        pp = pace_points()
        if len(pp) >= MIN_PACE_TAKES:
            pmae, pbias = pace_backtest(sa, sb, pp)
            raw = sum(sa * p[0] + sb * p[1] - p[2] for p in pp) / len(pp)
            print(f"  current Pace line ({current_pace_seconds()} s): {len(pp)} takes, unscaled bias {raw:+.1f} s, "
                  f"scaled leave-one-out MAE {pmae:.1f} s, bias {pbias:+.1f} s")
            if abs(pbias) > MAX_BIAS_S or pmae > MAX_MAE_S:
                bad.append(f"pace-scaled backtest bias {pbias:+.1f} s / MAE {pmae:.1f} s outside "
                           f"{MAX_BIAS_S:g} / {MAX_MAE_S:g}")
        else:
            print(f"  current Pace line: {len(pp)} matched takes, under {MIN_PACE_TAKES}; "
                  f"{'held to its declared rate' if 'declared wpm' in source else 'measured scale' if 'scaled x' in source else 'archive shape unscaled'}")
        if len(pp) >= MIN_MEASURED_TAKES:
            pa, pb = model()[:2]
            worst = max(abs(pa * p[0] + pb * p[1] - p[2]) for p in pp)
            print(f"  measured takes under the current line: worst miss {worst:.1f} s")
            if worst > MAX_BIAS_S * 2:   # the declared 170 wpm missed 12-11's takes by 7.8 and 9.0 s
                bad.append(f"the model misses a take read under the current Pace line by {worst:.1f} s")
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
    for phrase, want in (("forty-three", 43), ("one hundred and fifteen", 115), ("fifty-five", 55), ("43", 43),
                         ("purple", None)):
        if words_to_int(phrase) != want:
            bad.append(f"words_to_int({phrase!r}) is not {want}")
    try:
        import vo_synth_gemini as _g
        if pace_seconds_of(_g._pace_line(43.0, 40.0)) != 43 or pace_seconds_of(_g._pace_line(120.0, 112.0)) != 115:
            bad.append("pace_seconds_of does not read back the seconds _pace_line names")
        if pace_wpm_of(_g._pace_line(43.0, 40.0)) != _g.BRISK_WPM:
            bad.append("pace_wpm_of does not read back the rate the short Pace line declares")
        if pace_key_of(_g._pace_line(43.0, 40.0))[0] == PACE_TAKES_MODE:
            bad.append("the short Pace line changed but still matches the MEASURED takes")
    except ImportError:
        pass
    k = pace_scale(0.4, 0.5, [(100, 10, 49.5, ""), (90, 9, 44.55, "")])
    if abs(k - 1.1) > 1e-9:
        bad.append("pace_scale does not reproduce an exact factor")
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
