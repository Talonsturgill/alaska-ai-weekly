"""Whisper's thousands-comma split is rejoined before alignment (weekly pass 2026-12-30; queue
whisper-splits-thousands).

On 12-29 Whisper small heard "$1,000," as "$1" (4.12 to 4.52 s) and ",000," (4.52 to 5.60 s), the
spoken "thousand dollars" was pinned to 0.2 s and the captions showed a 1.08 s gap. The in-run fix
lived inside vo_synth_gemini._align_wholefile; it is now scripts/whisper_numbers.py, shared with
align_captions.py and dispatch_captions.py. This feeds _align_wholefile a fake Whisper with the 12-29
split, so no model is loaded.
"""
import pathlib
import sys
import types
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from whisper_numbers import merge_split_numbers  # noqa: E402

HEARD = [("Rural", 3.30, 3.62), ("bills", 3.62, 3.90), ("topped", 3.90, 4.12), ("$1", 4.12, 4.52),
         (",000,", 4.52, 5.60), ("then", 5.70, 5.90), ("a", 5.90, 5.98), ("725", 5.98, 6.50),
         (",000", 6.50, 7.10), ("award", 7.10, 7.50), ("and", 7.50, 7.62), ("$7", 7.62, 7.90),
         (",000", 7.90, 8.20), (",000.", 8.20, 9.00)]
LINE = "Rural bills topped $1,000, then a $725,000 award and $7,000,000."


class _W:
    def __init__(self, w, s, e):
        self.word, self.start, self.end = " " + w, s, e


class _FakeModel:
    def __init__(self, *a, **k):
        pass

    def transcribe(self, *a, **k):
        return [types.SimpleNamespace(words=[_W(*h) for h in HEARD])], None


class MergeRule(unittest.TestCase):
    def test_cases(self):
        got = [x["w"] for x in merge_split_numbers([{"w": w, "s": s, "e": e} for w, s, e in HEARD])]
        self.assertEqual(got, ["Rural", "bills", "topped", "$1,000,", "then", "a", "725,000", "award",
                               "and", "$7,000,000."])

    def test_list_is_not_a_number(self):
        words = [{"w": "2025,", "s": 0, "e": 1}, {"w": "300", "s": 1, "e": 2}]
        self.assertEqual(merge_split_numbers(words), words)


class AlignWholefile(unittest.TestCase):
    def test_thousand_spans_its_speech(self):
        fake = types.ModuleType("faster_whisper")
        fake.WhisperModel = _FakeModel
        saved = sys.modules.get("faster_whisper")
        sys.modules["faster_whisper"] = fake
        try:
            import vo_synth_gemini as v
            words, spans, _, _ = v._align_wholefile("unused.wav", [LINE])
        finally:
            if saved is None:
                sys.modules.pop("faster_whisper", None)
            else:
                sys.modules["faster_whisper"] = saved
        by = {w["w"]: w for w in words}
        self.assertEqual((by["$1,000,"]["s"], by["$1,000,"]["e"]), (4.12, 5.6))
        self.assertEqual((by["$725,000"]["s"], by["$725,000"]["e"]), (5.98, 7.1))
        self.assertEqual((by["$7,000,000."]["s"], by["$7,000,000."]["e"]), (7.62, 9.0))


if __name__ == "__main__":
    unittest.main()
