#!/usr/bin/env python3
"""Finish an edge-tts fallback take into the artifacts the Gemini pipeline writes.

WHY THIS EXISTS (2026-12-08). The Gemini API key's prepay credits ran out (HTTP 402
RESOURCE_EXHAUSTED on gemini-3.1-flash-tts-preview, gemini-2.5-pro-preview-tts and
gemini-2.5-flash-preview-tts), so vo_synth_gemini.py could not voice the film. The
routine's fallback, scripts/dispatch_vo_edge.py (Microsoft neural, the owner's
2026-07-16 pick over the clone), wrote out/dispatch/audio/vo.wav and exact per-line
spans, but the installed edge-tts returned no word boundaries, and it never wrote
words.json, captions.json or vo_report.json in the shapes build_scenes.py, the board
conform and the gates read. This runs the Gemini path's OWN whole-file aligner on that
take, so captions still come from the script and timing from the audio
(DISPATCH_STANDARD section 5), and writes the same four files. It synthesizes nothing.

    python3 scripts/dispatch_vo_edge.py    # the take, per line, exact line spans
    python3 scripts/vo_edge_finish.py      # words.json, captions.json, vo_lines.json, vo_report.json
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vo_synth_gemini as g  # noqa: E402  (aligner, gap share, constants; no network at import)
from dispatch_captions import word_document  # noqa: E402

OUT, AUD = g.OUT, g.AUD


def main():
    edge = json.load(open(os.path.join(OUT, "vo_lines.json")))
    if edge.get("model") or not edge.get("rate"):
        sys.exit("vo_edge_finish: vo_lines.json is not an edge-tts take (run scripts/dispatch_vo_edge.py first)")
    lines = [l["text"] for l in edge["lines"]]
    words, spans, total, cues = g._align_wholefile(os.path.join(AUD, "vo.wav"), lines)
    total = max(total, edge["total"])
    json.dump(word_document(words, total), open(os.path.join(AUD, "words.json"), "w"), indent=2)
    json.dump({"total": round(total, 3), "voice": edge["voice"], "model": "edge-tts", "rate": edge["rate"],
               "lines": edge["lines"]}, open(os.path.join(OUT, "vo_lines.json"), "w"), indent=2)
    json.dump(cues, open(os.path.join(OUT, "captions.json"), "w"), indent=2)
    gaps = g.gap_share(words, total)
    json.dump({"backend": "edge-tts", "model": "edge-tts", "voice": edge["voice"], "rate": edge["rate"],
               "reason": os.environ.get("VO_FALLBACK_REASON") or
               "Gemini TTS unavailable: HTTP 402 RESOURCE_EXHAUSTED, prepay credits depleted on every configured model",
               "gap_share": gaps, "aligned_words": len(words),
               "watermark": "none (Microsoft neural preset voice via edge-tts, not a clone)",
               "license": "Microsoft Edge read-aloud neural voice via edge-tts"},
              open(os.path.join(OUT, "vo_report.json"), "w"), indent=2)
    print(f"vo_edge_finish: {len(words)} words aligned over {total:.2f}s, {len(cues)} cues, "
          f"gap share {100 * gaps['share']:.1f} percent")
    return soundcheck()


def soundcheck():
    """Run the same sound check the Gemini path runs on its kept take, on the edge take, and
    record it in vo_report.json as `soundcheck`. dispatch_email.py refuses a draft without a
    passing one (2026-12-08: the first edge fallback wrote no soundcheck, so the email gate
    stopped the delivery). It records the check's own verdict, pass or fail, and touches no
    timing file, so a run can add it after the cut without changing the graded render."""
    import vo_soundcheck as sc
    edge = json.load(open(os.path.join(OUT, "vo_lines.json")))
    spoken = " ".join(l["text"] for l in edge["lines"])
    res = sc.check(os.path.join(AUD, "vo.wav"), spoken)
    path = os.path.join(OUT, "vo_report.json")
    report = json.load(open(path))
    report["soundcheck"] = res
    json.dump(report, open(path, "w"), indent=2)
    wa = res["checks"]["word_accuracy"]
    print(f"vo_edge_finish: soundcheck {'PASS' if res['pass'] else 'FAIL'}, WER {wa['wer']}, score {res['score']}")
    return 0 if res["pass"] else 1


if __name__ == "__main__":
    if sys.argv[1:] == ["--soundcheck"]:
        sys.exit(soundcheck())
    sys.exit(main())
