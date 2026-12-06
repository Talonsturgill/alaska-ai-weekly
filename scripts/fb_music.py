#!/usr/bin/env python3
"""Facebook-only music: a fresh original instrumental for every Facebook video, or none.

Owner, December 6th, 2026: Facebook copies of the Alaska videos kept drawing copyright money
claims on the music, which meant filing disputes by hand. Facebook's Rights Manager matches audio
against reference files that anyone can register, and CC BY library tracks such as Kevin MacLeod's
are widely registered by third parties, so the on-screen credit does not stop a claim. Music
nobody else owns cannot match a reference. Every other platform keeps its music exactly as
before (Pinterest stays music-free, owner, December 3rd, 2026).

Facebook gets one of two beds, chosen here:
- source "lyria": a new instrumental composed for this one post by Google's Lyria through the
  Gemini API (GEMINI_API_KEY, already in the routine environment for the voice). Never a stored
  library track, so no two posts ever share a track. Only when config/facebook_music.json says
  "lyria": true, because each track costs money on the owner's key (about 8 cents).
- source "none": no music at all, the video's own voice, effects and ambience. Always safe.

Taste (owner, December 6th, 2026, on a call): music that sounds like hits without being hits.
Mostly upbeat pop and dance, some clean melodic hip hop groove, never "super hood", variety
across five to seven kinds of post. "Trap" means trapsoul (smooth moody R&B), and only as a rare
test. The owner leads taste; these six lanes carry it:

  pop_dance             upbeat pop dance, the default and most posts
  hiphop_groove         clean melodic hip hop groove, head-nod, upscale
  warm_house            warm soulful house
  cinematic_electronic  for big or serious stories
  disco_pop             funky nu-disco pop, for lighter stories
  trapsoul              smooth moody R&B, a rare test (about 1 post in 12)

The lane comes from a fixed 23-slot cycle walked by date and pipeline, so posts on the same day
sit side by side and never share a lane with their neighbour, with a mood override (serious goes cinematic, light goes disco pop). LinkedIn never
takes trapsoul (POLISHED below) should these beds ever be used beyond Facebook.

    python3 scripts/fb_music.py lane --key 2026-12-06:deck [--mood serious]
    python3 scripts/fb_music.py make --key 2026-12-06:deck --seconds 80 --out bed.mp3
    python3 scripts/fb_music.py sample --lane pop_dance --extra "..." --out sample.mp3
    python3 scripts/fb_music.py --self-test

`sample` makes one 30-second clip with Lyria 3 Clip ($0.04) for the owner to hear before Lyria is
switched on anywhere. It ignores config/facebook_music.json because the owner asked for it by name
(December 6th, 2026: "Just make one sample"), and it never touches a pipeline.

This file must stay identical in Talonsturgill/alaskaaicarousels and Talonsturgill/alaska-ai-weekly.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CONFIG = REPO / "config" / "facebook_music.json"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
# Lyria 3 Pro is the documented full-song model ($0.08 a song on the paid tier, read 2026-12-06);
# Lyria 3.5 is tried next if Google retires the preview name.
MODELS = ("lyria-3-pro-preview", "lyria-3.5")
COST_USD = 0.08

COMMON = ("Instrumental only, no vocals, no lyrics, no vocal chops of words, no spoken words. "
          "An original composition that does not imitate any existing song or artist. "
          "About {seconds} seconds long: a short two-bar intro, the main groove, and a clean "
          "ending on the last bar. Polished, modern, radio-ready mix. Leave room in the midrange "
          "for a narrator's voice on top.")

LANES = {
    "pop_dance": ("Upbeat modern pop dance instrumental at 118 BPM in A minor. Four-on-the-floor "
                  "kick, crisp claps on two and four, plucky synth chords, a bouncing octave "
                  "bassline, airy pads, a filtered riser into a catchy synth lead hook. Feel-good, "
                  "confident, makes you want to move."),
    "hiphop_groove": ("Clean melodic hip hop groove instrumental at 92 BPM in F major. Laid-back "
                      "head-nod pocket, punchy kick, crisp snare, lightly swung hi-hats, warm "
                      "Rhodes chords, a round bassline and small clean guitar licks. Smooth, "
                      "upscale and optimistic, nothing dark or aggressive."),
    "warm_house": ("Warm soulful house instrumental at 122 BPM in D minor. Rolling bassline, "
                   "shuffling hi-hats, soulful piano chord stabs, smooth pads and a subtle "
                   "percussion groove. Sophisticated, uplifting, golden-hour rooftop energy."),
    "cinematic_electronic": ("Cinematic electronic instrumental at 100 BPM in C minor. A pulsing "
                             "analog synth arpeggio, deep sub bass, wide strings and big modern "
                             "drums that build steadily. Focused, serious and forward-moving, "
                             "like a premium tech documentary. Resolves with confidence."),
    "disco_pop": ("Funky nu-disco pop instrumental at 116 BPM in E minor. Slap bass groove, "
                  "rhythm guitar with wah, string stabs, glittering synths and handclaps. Joyful, "
                  "playful, dance-floor energy with a modern polish."),
    "trapsoul": ("Smooth moody R&B trapsoul instrumental at 70 BPM, half-time feel. Soft "
                 "rounded 808 bass, gentle hi-hat rolls, dreamy reverb-washed electric piano and "
                 "warm pads. Intimate late-night mood, melodic and polished, never aggressive."),
}

# Every post takes the next slot of this 23-slot cycle: day ordinal times the eight pipelines,
# plus the pipeline's place, so posts on one day sit side by side and neighbours always differ
# (the cycle wraps cleanly too). 23 is prime, so each pipeline walks every slot over 23 days.
# Pop dance 8 of 23, trapsoul 2 of 23 (the rare test).
CYCLE = ("pop_dance", "warm_house", "hiphop_groove", "pop_dance", "disco_pop", "cinematic_electronic",
         "pop_dance", "hiphop_groove", "trapsoul", "pop_dance", "warm_house", "disco_pop",
         "pop_dance", "cinematic_electronic", "hiphop_groove", "pop_dance", "disco_pop", "warm_house",
         "hiphop_groove", "cinematic_electronic", "pop_dance", "trapsoul", "disco_pop")
POLISHED = ("pop_dance", "warm_house", "cinematic_electronic")   # all LinkedIn may take
MOODS = {"serious": "cinematic_electronic", "big": "cinematic_electronic", "light": "disco_pop"}
PIPELINES = ("velocity_1", "deck", "velocity_2", "film", "velocity_3", "agency", "roundup", "oneoff")


def config() -> dict:
    try:
        return json.loads(CONFIG.read_text())
    except (OSError, ValueError):
        return {"lyria": False}


def lane_for(key: str, mood: str | None = None, platform: str = "facebook") -> str:
    """key is '<YYYY-MM-DD...>:<pipeline>'. Same key, same lane, so a re-render keeps its lane."""
    day, _, pipeline = key.partition(":")
    try:
        ordinal = date.fromisoformat(day[:10]).toordinal()
    except ValueError:
        ordinal = int(hashlib.sha256(day.encode()).hexdigest()[:8], 16)
    place = PIPELINES.index(pipeline) if pipeline in PIPELINES else PIPELINES.index("oneoff")
    lane = CYCLE[(ordinal * len(PIPELINES) + place) % len(CYCLE)]
    if mood in MOODS:
        lane = MOODS[mood]
    if platform == "linkedin" and lane not in POLISHED:
        lane = "pop_dance"
    return lane


def prompt(lane: str, seconds: float) -> str:
    return LANES[lane] + " " + COMMON.format(seconds=int(round(seconds)))


def find_audio(node):
    """The first base64 audio payload anywhere in an Interactions response."""
    if isinstance(node, dict):
        kind = str(node.get("type") or node.get("mime_type") or node.get("mimeType") or "")
        if node.get("data") and ("audio" in kind):
            return node["data"], kind
        for value in node.values():
            found = find_audio(value)
            if found:
                return found
    elif isinstance(node, list):
        for value in node:
            found = find_audio(value)
            if found:
                return found
    return None


def seconds_of(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                        "default=nw=1:nk=1", str(path)], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def call_lyria(model: str, text: str, key: str, timeout: int = 300) -> bytes:
    body = json.dumps({"model": model, "input": text}).encode()
    req = urllib.request.Request(ENDPOINT, data=body, method="POST", headers={
        "Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode())
    found = find_audio(data)
    if not found:
        raise ValueError("the response carried no audio")
    return base64.b64decode(found[0])


def make(key: str, seconds: float, out: Path, mood: str | None = None,
         caller=call_lyria, cfg: dict | None = None, env: dict | None = None) -> dict:
    """Write a fresh bed to out and return its record, or return source none with the reason.
    Never raises for a missing key, a refused call or a bad file: Facebook then goes music-free."""
    cfg = config() if cfg is None else cfg
    env = os.environ if env is None else env
    lane = lane_for(key, mood)
    record = {"source": "none", "lane": lane, "key": key}
    if not cfg.get("lyria"):
        record["why"] = "lyria is off in config/facebook_music.json (owner's yes needed for the cost)"
        return record
    api_key = env.get("GEMINI_API_KEY") or env.get("GOOGLE_API_KEY")
    if not api_key:
        record["why"] = "no GEMINI_API_KEY in the environment"
        return record
    text = prompt(lane, seconds)
    errors = []
    for model in ([env["FB_MUSIC_MODEL"]] if env.get("FB_MUSIC_MODEL") else []) + list(MODELS):
        try:
            audio = caller(model, text, api_key)
        except (urllib.error.URLError, urllib.error.HTTPError, ValueError, OSError) as e:
            errors.append(f"{model}: {str(e)[:160]}")
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(audio)
        got = seconds_of(out)
        if got < 15:
            errors.append(f"{model}: audio was {got:.1f}s")
            out.unlink(missing_ok=True)
            continue
        record.update(source="lyria", model=model, path=str(out), seconds=round(got, 2),
                      prompt_sha=hashlib.sha256(text.encode()).hexdigest()[:16],
                      cost_usd=COST_USD, licence="Original instrumental generated for Alaska.Ai by Google Lyria")
        return record
    record["why"] = "lyria failed: " + "; ".join(errors)
    return record


CLIP_MODEL, CLIP_COST_USD = "lyria-3-clip-preview", 0.04


def sample(lane: str, out: Path, extra: str = "", caller=call_lyria, env: dict | None = None) -> dict:
    env = os.environ if env is None else env
    api_key = env.get("GEMINI_API_KEY") or env.get("GOOGLE_API_KEY")
    if not api_key:
        raise SystemExit("fb_music: no GEMINI_API_KEY in the environment")
    text = LANES[lane] + (" " + extra.strip() if extra.strip() else "") + " " + COMMON.format(seconds=30)
    audio = caller(CLIP_MODEL, text, api_key)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(audio)
    got = seconds_of(out)
    if got < 10:
        raise SystemExit(f"fb_music: the sample came back {got:.1f}s long")
    return {"source": "lyria", "model": CLIP_MODEL, "lane": lane, "path": str(out), "seconds": round(got, 2),
            "cost_usd": CLIP_COST_USD, "prompt": text}


def self_test() -> int:
    days = [date(2026, 12, d).isoformat() for d in range(1, 29)]
    lanes = [lane_for(f"{d}:deck") for d in days]
    assert set(lanes) == set(LANES), sorted(set(lanes))
    assert lanes.count("pop_dance") >= len(lanes) // 4, lanes
    assert lanes.count("trapsoul") <= 4, lanes
    assert all(CYCLE[i] != CYCLE[i - 1] for i in range(len(CYCLE))), "neighbours differ, wrap included"
    every = [lane_for(f"{d}:{p}") for d in days for p in PIPELINES]
    assert 0.02 < every.count("trapsoul") / len(every) < 0.12, every.count("trapsoul")
    for d in days:
        same_day = [lane_for(f"{d}:{p}") for p in PIPELINES]
        assert all(a != b for a, b in zip(same_day, same_day[1:])), (d, same_day)
        assert len(set(same_day)) >= 4, (d, same_day)
        assert lane_for(f"{d}:deck") == lane_for(f"{d}:deck"), "a re-render keeps its lane"
        assert lane_for(f"{d}:deck", "serious") == "cinematic_electronic"
        assert lane_for(f"{d}:film", platform="linkedin") in POLISHED
    for lane in LANES:
        text = prompt(lane, 80)
        assert "Instrumental only" in text and "80 seconds" in text
    off = make("2026-12-06:deck", 80, Path("/nonexistent/bed.mp3"), cfg={"lyria": False}, env={})
    assert off["source"] == "none" and "config" in off["why"], off
    nokey = make("2026-12-06:deck", 80, Path("/nonexistent/bed.mp3"), cfg={"lyria": True}, env={})
    assert nokey["source"] == "none" and "GEMINI_API_KEY" in nokey["why"], nokey
    with tempfile.TemporaryDirectory() as td:
        tone = Path(td) / "tone.mp3"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=330:d=20",
                        "-ac", "2", str(tone)], check=True)
        payload = {"steps": [{"type": "model_output", "content": [
            {"type": "text", "text": "structure"},
            {"type": "audio", "mime_type": "audio/mpeg", "data": base64.b64encode(tone.read_bytes()).decode()}]}]}
        def fake(model, text, key):
            if model == MODELS[0]:
                raise urllib.error.URLError("model retired")
            return base64.b64decode(find_audio(payload)[0])
        rec = make("2026-12-06:deck", 80, Path(td) / "bed.mp3", cfg={"lyria": True},
                   env={"GEMINI_API_KEY": "k"}, caller=fake)
        assert rec["source"] == "lyria" and rec["model"] == MODELS[1] and rec["seconds"] > 19, rec
        def short(model, text, key):
            raise ValueError("the response carried no audio")
        bad = make("2026-12-06:deck", 80, Path(td) / "bad.mp3", cfg={"lyria": True},
                   env={"GEMINI_API_KEY": "k"}, caller=short)
        assert bad["source"] == "none" and "lyria failed" in bad["why"], bad
        one = sample("pop_dance", Path(td) / "s.mp3", "light hip hop groove", env={"GEMINI_API_KEY": "k"},
                     caller=lambda m, t, k: (m == CLIP_MODEL and "light hip hop groove" in t
                                             and base64.b64decode(find_audio(payload)[0])))
        assert one["model"] == CLIP_MODEL and one["seconds"] > 19, one
    print("fb_music self-test: clean")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("command", nargs="?", choices=("lane", "make", "sample"))
    ap.add_argument("--lane", choices=sorted(LANES), default="pop_dance")
    ap.add_argument("--extra", default="", help="sample only: words added to the lane's prompt")
    ap.add_argument("--key", help="<YYYY-MM-DD>:<pipeline>, for example 2026-12-06:deck")
    ap.add_argument("--mood", choices=sorted(MOODS))
    ap.add_argument("--seconds", type=float, default=80)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if a.command == "sample":
        if not a.out:
            ap.error("--out is required")
        print(json.dumps(sample(a.lane, a.out, a.extra), indent=2))
        return 0
    if not a.key:
        ap.error("--key is required")
    if a.command == "lane":
        print(lane_for(a.key, a.mood))
        return 0
    if a.command == "make":
        if not a.out:
            ap.error("--out is required")
        print(json.dumps(make(a.key, a.seconds, a.out, a.mood), indent=2))
        return 0
    ap.error("say lane or make")
    return 2


if __name__ == "__main__":
    sys.exit(main())
