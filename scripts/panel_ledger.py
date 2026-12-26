#!/usr/bin/env python3
"""Persist every panel card, so a re-grade can carry the judge's own previous one.

WHY THIS EXISTS (2026-08-09).
-----------------------------
`config/panel_protocol.md` was written after a run in which the panel's numbers drifted
downward across re-grades of a film that was measurably improving. It names three causes and
prescribes a fix for each. The second one is this:

    "A re-grade had no memory of its own previous card. Nothing forced a judge to notice they
     had moved an axis by two points on an unchanged element, so re-calibration happened
     silently and read as a finding about the film.
     FIX: a re-grade prompt MUST carry that judge's own previous axis scores."

That fix was never implemented as a mechanism. It was implemented as an intention: the
orchestrator held the cards in its context and pasted them into the next round's prompt. That
works until the context is compacted, and on a long run the context is ALWAYS compacted. This
run reached round 4 able to recover three axis scores out of thirty-three, from a summary,
because the only copy of round 3 lived in a conversation that no longer existed.

A protocol requirement that depends on the orchestrator remembering is not a requirement, it is
a hope. The cards are small, they are JSON, and there is no reason for them to live anywhere but
on disk.

WHAT IT DOES
    record   store one judge's card for a round, and refuse to overwrite a different card
    previous print the judge's most recent PRIOR card as the block a re-grade prompt needs
    --self-test  hermetic checks of the card shape and the re-record rule
    median   print the round's median weighted total and whether every judge cleared the bar,
             reading the threshold from config/dispatch_rubric.yaml rather than restating it

    python3 scripts/panel_ledger.py record   --round 4 --judge 1 --card out/panel/round4/j1.json
    python3 scripts/panel_ledger.py previous --round 4 --judge 1
    python3 scripts/panel_ledger.py median   --round 4
"""
import argparse
import json
import os
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LEDGER = os.path.join(REPO, "out", "panel", "cards.json")
RUBRIC = os.path.join(REPO, "config", "dispatch_rubric.yaml")


def _load():
    if not os.path.exists(LEDGER):
        return {"note": "every panel card this run, keyed 'r<round>j<judge>'. Written by "
                        "scripts/panel_ledger.py so a re-grade can carry the judge's own "
                        "previous card across a context compaction.",
                "cards": {}}
    return json.load(open(LEDGER))


def _save(d):
    os.makedirs(os.path.dirname(LEDGER), exist_ok=True)
    json.dump(d, open(LEDGER, "w"), indent=1)


def threshold() -> float:
    """Read the bar, never restate it. The 2026-08-06 lesson: a number restated in a second
    place will eventually be wrong in one of them, and this is the number that decides whether
    a film ships."""
    for line in open(RUBRIC):
        s = line.strip()
        if s.startswith("ship_threshold:"):
            return float(s.split(":", 1)[1].split("#")[0].strip())
    sys.exit("panel_ledger: no ship_threshold in the rubric, which is not a thing to guess at")


def normalize(card, bar=None):
    """The card in the one shape this ledger keeps, from either shape a judge returns.

    Machine pass 2026-12-12 (panel-card-shape). The runbook's panel prompts ask judges for
    `axis_scores` (the shape runs/<date>/panel_cards.json and week_digest.py read), while record
    demanded `axes` and `ship`, so 12-12 reshaped its cards by hand. `axis_scores` is now read as
    `axes` (both are kept), and a card with no `ship` gets one derived from its own total against
    the rubric's bar and its own hard blockers, never typed. A card that declares `ship` keeps it."""
    card = dict(card)
    if "axes" not in card and isinstance(card.get("axis_scores"), dict):
        card["axes"] = card["axis_scores"]
    # 2026-12-25: a scorer returned its weighted total as `total`; read it as the same field.
    if "weighted_total" not in card and isinstance(card.get("total"), (int, float)):
        card["weighted_total"] = card["total"]
    if "ship" not in card and isinstance(card.get("weighted_total"), (int, float)):
        bar = threshold() if bar is None else bar
        card["ship"] = bool(card["weighted_total"] >= bar and not (card.get("hard_blockers") or []))
        card["ship_derived"] = True
    return card


def _same(stored, card):
    """A stored card carries the ledger's own _round and _judge; the file on disk does not.
    Before 2026-12-12 they were compared whole, so re-recording the IDENTICAL file was refused
    as a DIFFERENT card."""
    strip = lambda c: {k: v for k, v in c.items() if not k.startswith("_")}
    return strip(stored) == strip(card)


def cmd_record(a) -> int:
    card = normalize(json.load(open(a.card)))
    for req in ("axes", "weighted_total", "ship"):
        if req not in card:
            sys.exit(f"panel_ledger: card is missing '{req}'" +
                     (" (or 'axis_scores')" if req == "axes" else "") + ", so it is not a card")
    d = _load()
    key = f"r{a.round}j{a.judge}"
    if key in d["cards"] and not _same(d["cards"][key], card):
        # A round is a measurement of specific bytes. Silently replacing one loses the trail
        # that makes drift visible at all, which is the entire point of this file.
        sys.exit(f"panel_ledger: {key} is already recorded with a DIFFERENT card. "
                 f"A round grades one cut. Use a new round number for a new cut.")
    card["_round"], card["_judge"] = a.round, a.judge
    d["cards"][key] = card
    _save(d)
    print(f"panel_ledger: recorded {key}  total {card['weighted_total']}  "
          f"ship {card['ship']}{' (derived)' if card.get('ship_derived') else ''}  "
          f"({len(card['axes'])} axes)")
    return 0


def _self_test() -> int:
    """Hermetic: a temp ledger, the 12-12 card shape, a re-record of the same file."""
    import tempfile
    global LEDGER
    fails = []

    def eq(name, got, want):
        ok = got == want
        print(f"  [{'x' if ok else ' '}] {name}: {got}")
        if not ok:
            fails.append(f"{name}: got {got!r}, want {want!r}")
    saved = LEDGER
    with tempfile.TemporaryDirectory() as td:
        LEDGER = os.path.join(td, "cards.json")
        try:
            c = {"axis_scores": {"Hook & retention": 7.1, "Motion & animation craft": 7.0},
                 "weighted_total": 7.37, "concrete_defects": [], "hard_blockers": []}
            n = normalize(c, bar=7.0)
            eq("axis_scores is read as axes", n["axes"], c["axis_scores"])
            eq("ship derived from total against the bar", (n["ship"], n["ship_derived"]), (True, True))
            eq("ship derived false under the bar", normalize(c, bar=8.0)["ship"], False)
            eq("a hard blocker derives ship false",
               normalize({**c, "hard_blockers": [{"what": "x"}]}, bar=7.0)["ship"], False)
            eq("a declared ship is kept", normalize({**c, "ship": False}, bar=7.0)["ship"], False)
            path = os.path.join(td, "j1.json")
            json.dump(c, open(path, "w"))
            ns = argparse.Namespace(round=1, judge=1, card=path)
            eq("record takes the axis_scores card", cmd_record(ns), 0)
            eq("re-recording the identical file is not a DIFFERENT card", cmd_record(ns), 0)
            json.dump({**c, "weighted_total": 7.5}, open(path, "w"))
            try:
                cmd_record(ns)
                eq("a changed card is still refused", "accepted", "refused")
            except SystemExit as e:
                eq("a changed card is still refused", "DIFFERENT" in str(e), True)
            json.dump({"weighted_total": 7.0}, open(path, "w"))
            try:
                cmd_record(argparse.Namespace(round=2, judge=1, card=path))
                eq("a card with no axes is refused", "accepted", "refused")
            except SystemExit as e:
                eq("a card with no axes is refused", "missing 'axes'" in str(e), True)
        finally:
            LEDGER = saved
    print("SELF-TEST", "FAIL" if fails else "PASS")
    for f in fails:
        print("  FAIL", f)
    return 1 if fails else 0


def cmd_previous(a) -> int:
    d = _load()
    prior = [(int(k.split("j")[0][1:]), v) for k, v in d["cards"].items()
             if v.get("_judge") == a.judge and v.get("_round", 0) < a.round]
    if not prior:
        print(f"NO PRIOR CARD for judge {a.judge} before round {a.round}. "
              f"Grade fresh; there is nothing to declare a move against.")
        return 0
    r, card = max(prior, key=lambda t: t[0])
    print(f"YOUR OWN PREVIOUS CARD (judge {a.judge}, round {r}). "
          f"weighted_total {card['weighted_total']}, ship {card['ship']}.")
    for name, sc in card["axes"].items():
        # a judge's own axis shape records as returned: a bare number or {score, reason}
        if isinstance(sc, dict):
            sc = sc.get("score", sc)
        print(f"  {sc!s:>5}  {name}")
    print("\nAny axis you move by more than 1.0 from the above, you must name the element that\n"
          "changed and say whether the film moved or your standard did. Both are legitimate.\n"
          "Silently doing the second while reporting the first is not.")
    return 0


def cmd_median(a) -> int:
    d = _load()
    cards = sorted((v for v in d["cards"].values() if v.get("_round") == a.round),
                   key=lambda c: c["weighted_total"])
    if not cards:
        sys.exit(f"panel_ledger: no cards recorded for round {a.round}")
    bar = threshold()
    totals = [c["weighted_total"] for c in cards]
    med = totals[len(totals) // 2] if len(totals) % 2 else \
        (totals[len(totals) // 2 - 1] + totals[len(totals) // 2]) / 2
    blockers = [(c["_judge"], b) for c in cards for b in c.get("hard_blockers", []) or []]
    print(f"round {a.round}: {len(cards)} card(s)  totals {totals}  MEDIAN {med:.2f}  bar {bar}")
    for c in cards:
        print(f"  judge {c['_judge']}: {c['weighted_total']:.2f}  ship={c['ship']}")
    for j, b in blockers:
        what = b.get("what", b) if isinstance(b, dict) else b
        print(f"  HARD BLOCKER from judge {j}: {what}")
    if blockers:
        print("\nA hard blocker fails the film at ANY score. Median is not the question yet.")
        return 1
    if med < bar:
        print(f"\nBELOW BAR by {bar - med:.2f}. This is an instruction to re-enter the loop.")
        return 1
    print("\nMedian clears the bar and no judge raised a hard blocker.")
    return 0


def main() -> int:
    if sys.argv[1:] == ["--self-test"]:
        return _self_test()
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("record"); r.add_argument("--round", type=int, required=True)
    r.add_argument("--judge", type=int, required=True); r.add_argument("--card", required=True)
    r.set_defaults(fn=cmd_record)
    p = sub.add_parser("previous"); p.add_argument("--round", type=int, required=True)
    p.add_argument("--judge", type=int, required=True); p.set_defaults(fn=cmd_previous)
    m = sub.add_parser("median"); m.add_argument("--round", type=int, required=True)
    m.set_defaults(fn=cmd_median)
    a = ap.parse_args()
    return a.fn(a)


if __name__ == "__main__":
    raise SystemExit(main())
