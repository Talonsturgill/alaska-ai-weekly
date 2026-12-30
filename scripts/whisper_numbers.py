#!/usr/bin/env python3
"""Rejoin a number Whisper split at its thousands comma. One rule for every Whisper caller.

WHY THIS EXISTS (2026-12-29 panel round 2, weekly pass 2026-12-30). Whisper small wrote "$1,000," as
"$1" (4.12 to 4.52 s) and ",000," (4.52 to 5.60 s). The normalizer read the first as "1 dollars" and
the second as a bare "000" that matched nothing, so the spoken "thousand dollars," was pinned to the
0.2 s of "$1" and the 1.1 s of speech after it read as a silent gap; two judges then measured the
voice there as a music swell. The fix landed in-run inside vo_synth_gemini._align_wholefile only.
align_captions.py and dispatch_captions.py read Whisper words the same way, so it lives here now.

A token that opens with a comma and a digit continues the number before it when that one ends in a
digit: "$1" ",000," -> "$1,000,"; "725" ",000" -> "725,000"; "$7" ",000" ",000," -> "$7,000,000,".
"2025," "300" is left alone (a list, not a split number). The merged word keeps the first token's
other keys (seg) and spans first start to last end.

    python3 scripts/whisper_numbers.py --self-test
"""
import re
import sys

_CONT = re.compile(r"^,\d")
_ENDS_DIGIT = re.compile(r"\d$")


def merge_split_numbers(words, key="w", start="s", end="e"):
    """[{w, s, e, ...}] with each thousands-comma continuation folded into the token before it."""
    merged = []
    for x in words:
        if merged and _CONT.match(str(x.get(key, ""))) and _ENDS_DIGIT.search(str(merged[-1].get(key, ""))):
            prev = dict(merged[-1])
            prev[key] = prev[key] + x[key]
            prev[end] = x[end]
            merged[-1] = prev
        else:
            merged.append(x)
    return merged


def _self_test():
    def w(t, s, e, **kw):
        return {"w": t, "s": s, "e": e, **kw}
    cases = [
        ([w("rural", 3.5, 3.9), w("bills", 3.9, 4.1), w("$1", 4.12, 4.52), w(",000,", 4.52, 5.60)],
         [("rural", 3.5, 3.9), ("bills", 3.9, 4.1), ("$1,000,", 4.12, 5.60)]),
        ([w("a", 0.0, 0.1), w("725", 0.1, 0.6), w(",000", 0.6, 1.2), w("award.", 1.2, 1.6)],
         [("a", 0.0, 0.1), ("725,000", 0.1, 1.2), ("award.", 1.2, 1.6)]),
        ([w("$7", 2.0, 2.3), w(",000", 2.3, 2.6), w(",000,", 2.6, 3.4)], [("$7,000,000,", 2.0, 3.4)]),
        ([w("In", 0.0, 0.2), w("2025,", 0.2, 0.8), w("300", 0.9, 1.3)],
         [("In", 0.0, 0.2), ("2025,", 0.2, 0.8), ("300", 0.9, 1.3)]),
        ([w(",000", 0.0, 0.4)], [(",000", 0.0, 0.4)]),
    ]
    bad = []
    for words, want in cases:
        got = [(x["w"], x["s"], x["e"]) for x in merge_split_numbers(words)]
        if got != want:
            bad.append(f"{[x['w'] for x in words]} -> {got}, want {want}")
    kept = merge_split_numbers([w("$1", 0.0, 0.3, seg=2), w(",000.", 0.3, 0.9, seg=2)])
    if kept != [{"w": "$1,000.", "s": 0.0, "e": 0.9, "seg": 2}]:
        bad.append(f"extra keys not kept: {kept}")
    for b in bad:
        print("  FAIL " + b)
    print("whisper_numbers self-test:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(_self_test() if "--self-test" in sys.argv[1:] else 0)
