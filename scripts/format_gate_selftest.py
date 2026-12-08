#!/usr/bin/env python3
"""FORMAT GATE SELF-TEST — prove the gates enforce the runtime format they claim to.

WHY THIS EXISTS (2026-08-05, the 90s -> 120s upgrade). A format change edits numbers in
three config files and rules in two gate scripts, and the failure mode is silent in BOTH
directions:

  - a rule that does not actually bind lets a padded two-minute film pass, and the whole
    point of the upgrade was that the extra thirty seconds must be earned;
  - a rule that binds too hard retroactively fails a legal SHORTER board, which breaks
    the archive and any re-run.

Neither shows up by running the gates on the one board you happen to have. So this
builds three boards from a real shipped one and asserts the gates react correctly:

  CONFORMING  a 120s board that satisfies every two-minute rule            -> must PASS
  PADDED      the 86s story with filler beats out to 120s and nothing else -> must FAIL,
              and must fail with the SPECIFIC two-minute rules, not by accident
  LEGACY      the shipped 86s board, untouched                             -> must PASS
  SHORT       the same film cut to the target voice length (config/state.yaml, 43s since
              2026-12-04 so the film WITH its credits stays under sixty), one point,
              same cadence -> must PASS (the under-a-minute format, owner 2026-12-03),
              and the same cut with half
              its beats must FAIL, because short never means a thinner picture

Divergence/ledger failures are ignored throughout: a synthetic board reuses a real
board's composition on purpose, and the ledger is right to say so. This test is about the
RUNTIME rules only.

Usage: python3 scripts/format_gate_selftest.py
Exit 0 if every assertion holds.
"""
import copy, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, HERE)
BASE = os.path.join(REPO, "archive", "dispatch-2026-08-05-net-comes-first", "storyboard.json")

# problems that are NOT about runtime and are expected on a synthetic board
IGNORE = ("differs on only", "spatial signature", "camera_strategy", "palette",
          "repeats the previous", "too close to",
          # The archived fixture predates the independent set-variety gate.
          # That gate is production-required, but is not a runtime-format rule.
          "shot(s) declare no `stage`",
          # The archived fixture also predates the hook name and number rule
          # (December 2nd, 2026), which is about the cold open, not the runtime.
          "hook.name", "hook.headline has no number", "hook.headline does not contain",
          "hook.headline opens on the method",
          # and the hook_headline arm declaration (December 8th, 2026, config/film_tests.json).
          "hook.arm", "hook.headline asks a question", "hook.headline opens on the name")


def _pad(sb, end, target=120.0):
    """Model PADDING the way it actually happens.

    Not by stretching every timestamp: a proportional stretch moves the reveals and the
    loop payoff along with everything else, so the result still has a reveal in its final
    third and still pays its loop late. That is a re-timed film, not a padded one, and it
    would let this test pass while proving nothing.

    Real padding is the 90-second cut with thirty seconds of more-of-the-same on the end.
    The story lands where it always landed and the film keeps going. So: keep every
    original time, append legal filler beats out to the target, and add nothing else.
    Gaps are jittered because a fixed cadence would trip the metronome rule and the point
    is to be caught by the TWO-MINUTE rules, not by an unrelated one.
    """
    out = copy.deepcopy(sb)
    t, i, jitter = end, 0, [3.4, 4.6, 3.1, 4.9, 3.7, 4.3, 2.9, 4.7]
    while t < target - 1.0:
        t = round(t + jitter[i % len(jitter)], 2)
        i += 1
        b = copy.deepcopy(out["beats"][-1])
        b["t"] = t
        b["i"] = len(out["beats"]) + 1
        b["means"] = "more of the same"
        # A filler beat must not inherit the source beat's `rehook`. Padding is supposed to
        # be caught BY the rehook rule, and a copied rehook could land inside the 88-104s
        # window and silence the very assertion this board exists to trigger.
        b.pop("rehook", None)
        out["beats"].append(b)
    out["total_seconds"] = target
    return out


def _conform(sb):
    """Add exactly what the two-minute format asks for, and nothing else."""
    out = copy.deepcopy(sb)
    # the primary loop must reach into minute two (don't assume the key exists)
    ol = out.setdefault("open_loop", {})
    ol.setdefault("what", "a promise planted early and withheld into minute two")
    ol["pay_t"] = 96.0
    ol["plant_t"] = 10.0
    out.setdefault("reveals", [])
    # a second, staggered loop for the middle
    out["open_loop_2"] = {
        "plant_t": 44.0, "pay_t": 78.0,
        "what": "the counter stalls at a number nobody explains until the field season lands",
    }
    # a rehook inside the third drift window
    for b in out["beats"]:
        t0 = float(str(b["t"]).split("-")[0])
        if 88 <= t0 <= 104:
            b["rehook"] = "the count moves for the first time in the film"
            break
    # a scale-class reveal in the final third
    out["reveals"].append({"t": 104.0, "type": "scale-pullback", "hold_s": 0.6,
                           "what": "the drawer wall opens out to the whole collection"})
    # the throughline object
    out["throughline"] = {
        "object": "the beetle",
        "lands_in_button": "named, filled, and alone in frame",
        "states": [
            {"at_s": 1.0, "state": "fully drawn and form-shaded"},
            {"at_s": 30.0, "state": "stripped to a dashed contour"},
            {"at_s": 62.0, "state": "one contour among nine thousand"},
            {"at_s": 98.0, "state": "the contour closes and fills"},
            {"at_s": 116.0, "state": "named"},
        ],
    }
    return out


def _short_target():
    """The voice target from config/state.yaml, never restated here (43 s on 2026-12-04)."""
    import yaml
    st = yaml.safe_load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "config", "state.yaml")))
    return float(st["dispatch_target_seconds"])


def _cut(sb, target=None):
    """The UNDER-A-MINUTE board (owner, 2026-12-03): the same film told as one point at the target.

    Cut the way the format asks a run to cut, by dropping the back of the story rather than
    stretching or squeezing anything: every beat, shot and reveal keeps its own time, the last
    shot ends at the new runtime, and the audio arc's late marks move inside it. The cadence and
    shot lengths are therefore exactly the shipped film's, which is the quality condition.
    """
    target = _short_target() if target is None else target
    out = copy.deepcopy(sb)
    t0 = lambda x: float(str(x).split("-")[0])
    out["beats"] = [b for b in out["beats"] if t0(b["t"]) < target - 1.0]
    for i, b in enumerate(out["beats"]):
        b["i"] = i + 1
    shots = [s_ for s_ in out["shots"] if t0(s_["t"]) < target - 3.0]
    # Scale variety is not a runtime rule, so restage it the way a run would at this length: a
    # kept shot that repeats a scale takes an unused one from the shots the cut dropped (at 43 s
    # the first four shots of the 08-05 film read insert, wide, insert, close).
    dropped = [s_.get("scale") for s_ in out["shots"][len(shots):] if s_.get("scale")]
    seen = set()
    for s_ in shots:
        sc = s_.get("scale")
        if sc in seen:
            spare = next((d for d in dropped if d not in seen and d not in {x.get("scale") for x in shots}), None)
            if spare:
                s_["scale"] = spare
                dropped.remove(spare)
        seen.add(s_.get("scale"))
    a, _e = str(shots[-1]["t"]).split("-")
    shots[-1]["t"] = f"{a}-{target}"
    out["shots"] = shots
    out["reveals"] = [r for r in out.get("reveals", []) if float(r["t"]) < target - 2.0]
    aa = out.get("audio_arc") or {}
    aa.update({"riser_at": target - 13.0, "dip_at": target - 6.0, "silence_at": target - 2.5})
    aa.pop("second_dip_at", None)
    aa.pop("second_dip_note", None)
    ol = out.get("open_loop") or {}
    if ol.get("pay_t") is not None and float(ol["pay_t"]) > target:
        ol["pay_t"] = target - 3.0
    # the one rehook the short format keeps, inside 25-38s
    if not any(b.get("rehook") and 25 <= t0(b["t"]) <= 38 for b in out["beats"]):
        for b in out["beats"]:
            if 25 <= t0(b["t"]) <= 38:
                b["rehook"] = "the count turns for the first time"
                break
    out["total_seconds"] = target
    return out


def run_gates(sb, tag):
    """Run both runtime gates on a board; return the list of runtime-relevant problems."""
    d = tempfile.mkdtemp(prefix=f"gate_{tag}_")
    p = os.path.join(d, "storyboard.json")
    json.dump(sb, open(p, "w"), indent=1)
    problems = []

    import importlib
    import flow_check
    importlib.reload(flow_check)
    R = flow_check.analyze(d)
    problems += R["problems"]

    r = subprocess.run([sys.executable, os.path.join(HERE, "storyboard_check.py"), p],
                       capture_output=True, text=True, cwd=REPO)
    for line in (r.stdout + r.stderr).splitlines():
        if line.strip().startswith("FAIL") and not any(k in line for k in IGNORE):
            problems.append(line.split("]", 1)[-1].strip())
    return [q for q in problems if not any(k in q for k in IGNORE)]


def check_pace_line_matches_the_measurement():
    """The pace paragraph the pipeline GENERATES must be the one that was MEASURED.

    vo_synth_gemini._pace_line() builds this text from config/state.yaml so it tracks the
    format target, and vo_length_probe.PACE_MODES["anchored"] is the exact string that was
    synthesized and timed (121.3s and 119.9s for the 2026-08-05 line; 118.7s at 22.7 percent
    gap share for the 2026-11-21 never-padded line that replaced it). The entire word band rests on that
    measurement. If the two drift apart, the pipeline is shipping a pace instruction nobody
    ever timed, while the docs still quote the old numbers as evidence.
    """
    import vo_synth_gemini as vs
    import vo_length_probe as pr
    import vo_soundcheck as sc
    lo, _, target = sc._target_band()
    gen, tested = vs._pace_line(target or 120.0, lo), pr.PACE_MODES["anchored"]
    if gen == tested:
        print("PACE LINE: generated text is byte-identical to the measured probe prompt")
        return []
    return [f"the generated pace line no longer matches the measured one.\n"
            f"      generated: {gen}\n      measured:  {tested}"]


def main():
    base = json.load(open(BASE))
    beats = [float(str(b["t"]).split("-")[0]) for b in base["beats"]]
    end = max(beats)
    print(f"base board: {len(base['beats'])} beats, ends {end:.1f}s\n")

    fails = []
    fails += check_pace_line_matches_the_measurement()

    # ---- LEGACY: the shipped 86s board must still pass the runtime rules ----
    legacy = run_gates(base, "legacy")
    print(f"LEGACY  ({end:.0f}s, untouched): {len(legacy)} runtime problem(s)")
    for q in legacy:
        print("    ", q[:150])
    if legacy:
        fails.append("LEGACY board must still pass the runtime rules after the format change")

    # ---- PADDED: stretched to 120s, nothing added. Must fail, for the right reasons ----
    padded = _pad(base, end, 120.0)
    pad_problems = run_gates(padded, "padded")
    print(f"\nPADDED  ({len(padded['beats'])} beats, story still ends at {end:.0f}s, "
          f"filler out to 120s): {len(pad_problems)} runtime problem(s)")
    for q in pad_problems:
        print("    ", q[:150])
    expect = {
        "throughline": "throughline",
        "second open loop": "OPEN LOOP 2",
        "third rehook window": "88-104",
        "reveal per third": "ONE PER THIRD",
        "loop payoff depth": "must land no earlier than",
    }
    for name, needle in expect.items():
        if not any(needle in q for q in pad_problems):
            fails.append(f"PADDED board was NOT caught by the {name} rule (no problem mentioning "
                         f"{needle!r})")
        else:
            print(f"    [ok] caught by the {name} rule")

    # ---- SHORT: the under-a-minute format (owner, 2026-12-03) must pass, at the same cadence ----
    import flow_check
    S = _short_target()
    short = _cut(base, S)
    short_problems = run_gates(short, "short")
    print(f"\nSHORT   ({S:g}s, {len(short['beats'])} beats, {len(short['shots'])} shots, the same cadence): "
          f"{len(short_problems)} runtime problem(s)")
    for q in short_problems:
        print("    ", q[:150])
    if short_problems:
        fails.append(f"SHORT {S:g}s board must pass the runtime rules (the two-minute rules must not bind it)")
    need = flow_check.math.ceil(S / flow_check.CFG["beats"]["max_gap_s"])
    if len(short["beats"]) < need:
        fails.append(f"SHORT board fixture has {len(short['beats'])} beats, under the derived floor {need}")
    thin = _cut(base, S)
    thin["beats"] = thin["beats"][::2]          # the same cut with half the picture: must FAIL
    thin_problems = run_gates(thin, "thin")
    if not any("beats_min" in q or "max_gap" in q for q in thin_problems):
        fails.append(f"a {S:g}s board with half its beats was NOT caught by the beat floor or the never-rest gap")
    else:
        print(f"    [ok] a {S:g}s board thinned to half its beats is caught (short never means thinner)")

    # ---- CONFORMING: a real two-minute board must pass ----
    good = _conform(padded)
    good_problems = run_gates(good, "conforming")
    print(f"\nCONFORMING (120s, every two-minute rule satisfied): "
          f"{len(good_problems)} runtime problem(s)")
    for q in good_problems:
        print("    ", q[:150])
    if good_problems:
        fails.append("CONFORMING 120s board must PASS the runtime rules")

    print()
    if fails:
        print("SELF-TEST FAILED:")
        for f in fails:
            print("  -", f)
        return 1
    print("SELF-TEST PASSED. The gates bind on a padded two-minute board, stay off a legal "
          "shorter one, and accept a conforming one.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
