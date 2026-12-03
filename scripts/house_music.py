#!/usr/bin/env python3
"""Compose an original music bed for an Alaska.Ai video, so no platform can ever mute it.

Owner, December 3rd, 2026: a deck video on Pinterest was muted for copyright. The bed was a
Kevin MacLeod track under CC BY 4.0. The licence let us use it, but Pinterest, Meta and YouTube
match audio against fingerprint databases, and MacLeod's catalogue sits in those databases under
other people's claims. Any third-party track can be claimed the same way, whatever its licence.
"Whatever caused that, we need to correct so that doesn't happen again."

So every Alaska video now carries music this script composes for that video. Nothing in it comes
from a recording, a sample pack or a library, so there is no fingerprint anywhere to match. Each
bed is written from a seed (the edition date) and a mood, so consecutive days differ and a rerun
of the same edition gets the same music.

What it writes, all synthesised here with numpy:
- a chord progression in a key and tempo picked from the seed, voiced to move smoothly
- a warm pad, a soft electric piano, a plucked arpeggio and a round sub bass
- a light kit (kick, clap, hats) that enters after the intro and drops out for a breakdown
- the pad and keys duck under each kick, the whole mix runs through a stereo room reverb
- an intro, a build, a full section, a breakdown, a return and a ring-out sized to the video

Moods: hopeful, curious, measured, calm (the film's wider mood words map onto these).

Usage:
  python3 scripts/house_music.py --seconds 75 --seed 2026-12-03 --mood curious --out bed.wav
  python3 scripts/house_music.py --self-test

This file must stay identical in Talonsturgill/alaskaaicarousels and Talonsturgill/alaska-ai-weekly.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
COMPOSER = "Alaska.Ai"
CREDIT = "Original music composed for Alaska.Ai"

# Scale steps in semitones.
MAJOR = [0, 2, 4, 5, 7, 9, 11]
DORIAN = [0, 2, 3, 5, 7, 9, 10]
AEOLIAN = [0, 2, 3, 5, 7, 8, 10]
LYDIAN = [0, 2, 4, 6, 7, 9, 11]

# Each mood: scale, tempo range, progressions as scale degrees (0 based), drum density.
MOODS = {
    "hopeful":  {"scale": MAJOR,   "bpm": (94, 102), "drums": 1.0,
                 "progs": [[0, 4, 5, 3], [3, 0, 4, 5], [0, 5, 3, 4], [5, 3, 0, 4]]},
    "curious":  {"scale": DORIAN,  "bpm": (88, 96),  "drums": 0.9,
                 "progs": [[0, 3, 0, 6], [0, 6, 3, 4], [0, 2, 3, 6], [3, 0, 6, 4]]},
    "measured": {"scale": AEOLIAN, "bpm": (84, 92),  "drums": 0.85,
                 "progs": [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0], [0, 5, 3, 6]]},
    "calm":     {"scale": LYDIAN,  "bpm": (76, 84),  "drums": 0.55,
                 "progs": [[0, 1, 0, 1], [0, 4, 1, 4], [5, 1, 0, 4], [0, 3, 1, 4]]},
}

# The film's mood vocabulary (config/music_sources.yaml and scripts/valence.py) onto ours.
MOOD_WORDS = {
    "hopeful": "hopeful", "light": "hopeful", "upbeat": "hopeful", "warm": "hopeful",
    "bright": "hopeful", "uplifting": "hopeful", "celebratory": "hopeful", "grooving": "hopeful",
    "curious": "curious", "wonder": "curious", "wry": "curious", "investigative": "curious",
    "playful": "curious", "motion-forward": "curious", "public-records": "curious",
    "measured": "measured", "serious": "measured", "cautionary": "measured", "tense": "measured",
    "intense": "measured", "dark": "measured", "cold": "measured", "urgent": "measured",
    "cinematic": "measured",
    "calm": "calm", "ambient": "calm", "reflective": "calm", "pondering": "calm",
    "delicate": "calm", "patient": "calm", "glacial": "calm", "vast": "calm",
}

KEYS = [45, 46, 47, 48, 49, 50, 51, 52, 53]   # A2 to F3, the tonic the bass sits on


def mood_of(word: str | None) -> str:
    w = (word or "").strip().lower()
    return MOOD_WORDS.get(w, w if w in MOODS else "curious")


def rng_for(seed: str) -> np.random.Generator:
    return np.random.default_rng(int(hashlib.sha256(seed.encode()).hexdigest()[:16], 16))


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


# ---------------------------------------------------------------------------------- voices

def env_adsr(n: int, a: float, d: float, s: float, r: float) -> np.ndarray:
    """Attack, decay, sustain level, release, in seconds, over n samples."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), 1.0)
    e = np.where(t >= a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)), e)
    rel = int(r * SR)
    if rel and n > rel:
        e[-rel:] *= np.linspace(1, 0, rel) ** 2
    return e


def pad_note(f: float, n: int, rng) -> np.ndarray:
    """Three detuned voices of a soft, low-passed saw, built from harmonics."""
    t = np.arange(n) / SR
    out = np.zeros(n)
    cutoff = 1400.0
    for det in (-0.07, 0.0, 0.07):
        ff = f * 2 ** (det / 12)
        ph = rng.uniform(0, 2 * np.pi)
        for k in range(1, 14):
            fk = ff * k
            if fk > 9000:
                break
            amp = (1.0 / k) / (1 + (fk / cutoff) ** 4)
            out += amp * np.sin(2 * np.pi * fk * t + ph * k)
    return out / 3


def keys_note(f: float, n: int) -> np.ndarray:
    """A soft electric piano: two-operator FM whose brightness fades as the note rings."""
    t = np.arange(n) / SR
    index = 1.6 * np.exp(-t * 5.0) + 0.15
    tone = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tone += 0.18 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    return tone * np.exp(-t * 1.4) * np.minimum(t / 0.004, 1)


def pluck_note(f: float, n: int) -> np.ndarray:
    """A plucked string: upper harmonics die faster than the fundamental."""
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 9):
        fk = f * k
        if fk > 10000:
            break
        out += (0.9 ** k / k) * np.sin(2 * np.pi * fk * t) * np.exp(-t * (3.5 + 2.2 * k))
    return out * np.minimum(t / 0.002, 1)


def bass_note(f: float, n: int) -> np.ndarray:
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.38 * np.sin(2 * np.pi * 2 * f * t) + 0.16 * np.sin(2 * np.pi * 3 * f * t)
    return np.tanh(1.4 * tone) * env_adsr(n, 0.008, 0.25, 0.55, 0.06)


def kick(n: int) -> np.ndarray:
    t = np.arange(n) / SR
    freq = 45 + 85 * np.exp(-t * 28)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t * 7.5) * np.minimum(t / 0.002, 1)


def noise_band(rng, n: int, lo: float, hi: float) -> np.ndarray:
    spec = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    spec *= (fr > lo) & (fr < hi)
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)


def clap(rng, n: int) -> np.ndarray:
    t = np.arange(n) / SR
    body = noise_band(rng, n, 900, 5000) * np.exp(-t * 18)
    tone = 0.3 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return body + tone


def hat(rng, n: int) -> np.ndarray:
    t = np.arange(n) / SR
    return noise_band(rng, n, 7000, 15000) * np.exp(-t * 55)


# ---------------------------------------------------------------------------------- harmony

def chord_notes(root: int, scale: list[int], degree: int, prev: list[int] | None) -> list[int]:
    """A seventh chord with an added ninth on the scale degree, voiced near the last chord."""
    def step(d):
        return root + 12 * (d // 7) + scale[d % 7]
    pcs = [step(degree + i) for i in (0, 2, 4, 6, 8)]
    center = float(np.mean(prev)) if prev else root + 7
    voiced = []
    for p in pcs:
        cands = [p + 12 * o for o in range(-2, 4)]
        voiced.append(min(cands, key=lambda c: abs(c - center)))
    voiced = sorted(set(voiced))
    while voiced[-1] - voiced[0] > 16:          # keep the voicing within about an octave and a third
        voiced[-1] -= 12
        voiced = sorted(set(voiced))
    return voiced


# ---------------------------------------------------------------------------------- mix tools

def add(buf: np.ndarray, start: int, x: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    """Mix mono x into stereo buf at start with a constant-power pan (-1 left, 1 right)."""
    if start >= len(buf):
        return
    x = x[: len(buf) - start]
    ang = (pan + 1) * np.pi / 4
    buf[start:start + len(x), 0] += x * gain * np.cos(ang)
    buf[start:start + len(x), 1] += x * gain * np.sin(ang)


def reverb(x: np.ndarray, rng, seconds: float = 2.4, wet: float = 0.28) -> np.ndarray:
    """A stereo room: convolve with decaying, darkened noise (FFT convolution)."""
    m = int(seconds * SR)
    t = np.arange(m) / SR
    out = np.empty_like(x)
    nfft = 1 << int(math.ceil(math.log2(len(x) + m)))
    for ch in range(2):
        ir = rng.standard_normal(m) * np.exp(-t * 6.9 / seconds)
        ir = np.convolve(ir, np.ones(12) / 12, mode="same")       # darken the tail
        ir[: int(0.012 * SR)] = 0                                 # a little pre-delay
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        y = np.fft.irfft(np.fft.rfft(x[:, ch], nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]
        out[:, ch] = (1 - wet) * x[:, ch] + wet * y
    return out


# ---------------------------------------------------------------------------------- composer

def plan(seconds: float, seed: str, mood: str) -> dict:
    rng = rng_for(f"plan:{seed}:{mood}")
    spec = MOODS[mood]
    bpm = float(rng.integers(spec["bpm"][0], spec["bpm"][1] + 1))
    root = int(rng.choice(KEYS))
    prog = spec["progs"][int(rng.integers(len(spec["progs"])))]
    beat = 60.0 / bpm
    bar = 4 * beat
    bars = int(math.ceil((seconds + 0.5) / bar)) + 1
    return {"bpm": bpm, "root": root, "prog": prog, "beat": beat, "bar": bar, "bars": bars,
            "arp": int(rng.integers(3)), "groove": int(rng.integers(3)), "swing": float(rng.uniform(0.0, 0.06))}


def sections(bars: int) -> list[str]:
    """Label each bar intro, build, full, break, full2 or tail, scaled to the video's length."""
    if bars <= 6:
        return ["intro"] + ["build"] * max(bars - 2, 0) + ["tail"]
    intro = 2 if bars < 16 else 4
    build = 2 if bars < 16 else 4
    tail = 1
    body = bars - intro - build - tail
    brk = 2 if body >= 10 else 0
    first = (body - brk) // 2 if brk else body
    lab = ["intro"] * intro + ["build"] * build + ["full"] * first + ["break"] * brk
    lab += ["full2"] * (bars - len(lab) - tail) + ["tail"] * tail
    return lab


def compose(seconds: float, seed: str = "alaska", mood: str = "curious") -> tuple[np.ndarray, dict]:
    mood = mood_of(mood)
    p = plan(seconds, seed, mood)
    spec = MOODS[mood]
    rng = rng_for(f"notes:{seed}:{mood}")
    n = int((seconds + 3.0) * SR)
    pad = np.zeros((n, 2)); keys = np.zeros((n, 2)); arp = np.zeros((n, 2))
    bass = np.zeros((n, 2)); drums = np.zeros((n, 2))
    duck = np.ones(n)
    beat, bar = p["beat"], p["bar"]
    labels = sections(p["bars"])
    kick_s = kick(int(0.45 * SR)); clap_s = clap(rng, int(0.35 * SR)); hat_s = hat(rng, int(0.09 * SR))
    prev = None
    S = lambda sec: int(round(sec * SR))
    for b, lab in enumerate(labels):
        t0 = b * bar
        if t0 >= seconds + 2.5:
            break
        deg = p["prog"][b % len(p["prog"])]
        notes = chord_notes(p["root"] + 12, spec["scale"], deg, prev)
        prev = notes
        drums_on = lab in ("full", "full2") and spec["drums"] > 0
        # Pad: the whole bar, overlapping the next a little so changes blend.
        ln = S(bar + 0.6)
        e = env_adsr(ln, 0.9 if lab in ("intro", "tail") else 0.35, 1.5, 0.8, 0.6)
        for i, m in enumerate(notes[:4]):
            add(pad, S(t0), pad_note(hz(m), ln, rng) * e, 0.16, pan=(-0.45, 0.45, -0.2, 0.2)[i])
        # Keys: a syncopated comp on beat one and the and of two (and of three in the full sections).
        hits = [0.0, 1.5] + ([2.5] if lab in ("full", "full2") else [])
        if lab != "tail" or b == len(labels) - 1:
            for h in hits if lab != "tail" else [0.0]:
                ln2 = S(beat * 2.2)
                vel = 0.75 + 0.25 * rng.random()
                for m in notes:
                    add(keys, S(t0 + h * beat), keys_note(hz(m + 12 if m < 55 else m), ln2), 0.055 * vel,
                        pan=float(rng.uniform(-0.25, 0.25)))
        # Arp: eighth notes over the chord, an octave up, from the build on.
        if lab in ("build", "full", "break", "full2"):
            tones = [m + 12 for m in notes]
            pats = [tones + tones[-2:0:-1], [tones[0], tones[2], tones[1], tones[3], tones[2], tones[4 % len(tones)], tones[1], tones[3]],
                    [tones[0], tones[-1], tones[1], tones[-2], tones[2], tones[-1], tones[1], tones[0]]]
            pat = pats[p["arp"]]
            for k in range(8):
                sw = p["swing"] * beat if k % 2 else 0.0
                m = pat[k % len(pat)]
                gain = 0.07 * (1.0 if k % 2 == 0 else 0.78) * (0.7 if lab == "build" else 1.0)
                add(arp, S(t0 + k * beat / 2 + sw), pluck_note(hz(m), S(0.9)), gain, pan=0.5 if k % 2 else -0.5)
        # Bass: the chord's root, from the build on (sparser in the break).
        if lab in ("build", "full", "break", "full2"):
            r = p["root"] + 12 * (deg // 7) + spec["scale"][deg % 7] - 12
            while r > 47:
                r -= 12
            grooves = [[(0, 1.4), (1.5, 0.45), (2.5, 1.3)], [(0, 1.9), (2.0, 0.9), (3.5, 0.45)],
                       [(0, 0.9), (1.0, 0.45), (2.0, 1.4), (3.5, 0.4)]]
            g = grooves[p["groove"]] if lab != "break" else [(0, 3.6)]
            for pos, ln_b in g:
                add(bass, S(t0 + pos * beat), bass_note(hz(r), S(ln_b * beat)), 0.22)
        # Drums.
        if drums_on:
            dens = spec["drums"]
            for k in (0, 2) + ((2.75,) if p["groove"] == 1 else ()):
                add(drums, S(t0 + k * beat), kick_s, 0.42 * dens)
                st = S(t0 + k * beat)
                ln_d = min(S(0.28), n - st)
                if ln_d > 0:
                    duck[st:st + ln_d] = np.minimum(duck[st:st + ln_d], 1 - 0.38 * np.exp(-np.arange(ln_d) / SR * 9))
            for k in (1, 3):
                add(drums, S(t0 + k * beat), clap_s, 0.16 * dens, pan=0.05)
            for k in range(8):
                sw = p["swing"] * beat if k % 2 else 0.0
                add(drums, S(t0 + k * beat / 2 + sw), hat_s, (0.06 if k % 2 else 0.045) * dens,
                    pan=0.3)
    bed = pad * duck[:, None] + keys * duck[:, None] + arp + bass + drums
    bed = reverb(bed, rng_for(f"room:{seed}"), 2.4, 0.26)
    bed = bed[: int(seconds * SR)]
    fade = min(int(2.0 * SR), len(bed))
    bed[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    bed[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))[:, None]
    bed = np.tanh(bed * 1.6) / np.tanh(1.6)
    peak = np.abs(bed).max()
    if peak > 0:
        bed *= 0.89 / peak                                    # about -1 dBFS
    meta = {"title": f"Alaska.Ai score {seed} ({mood})", "composer": COMPOSER, "credit": CREDIT,
            "licence": "owned, composed by scripts/house_music.py", "source": "house_music.py",
            "seed": seed, "mood": mood, "bpm": p["bpm"], "key_midi": p["root"], "seconds": round(seconds, 2)}
    return bed.astype(np.float32), meta


def write_wav(path: Path, audio: np.ndarray) -> None:
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def render(out: Path, seconds: float, seed: str, mood: str) -> dict:
    audio, meta = compose(seconds, seed, mood)
    out.parent.mkdir(parents=True, exist_ok=True)
    write_wav(out, audio)
    meta["file"] = str(out)
    return meta


def _self_test() -> int:
    checks = []
    a, meta = compose(24.0, "2026-12-03", "curious")
    checks.append((a.shape == (int(24 * SR), 2), f"24 s stereo bed, shape {a.shape}"))
    rms = float(np.sqrt(np.mean(a ** 2)))
    checks.append((0.05 < rms < 0.5, f"bed is audible and not clipped flat, RMS {rms:.3f}"))
    checks.append((float(np.abs(a).max()) <= 0.9, "peaks stay under -0.9 dBFS"))
    quiet = [float(np.sqrt(np.mean(a[i:i + SR] ** 2))) for i in range(0, len(a) - SR, SR)]
    checks.append((min(quiet[1:-2]) > 0.02, "no silent second between the first and the fade"))
    b, _ = compose(24.0, "2026-12-03", "curious")
    checks.append((np.array_equal(a, b), "same seed and mood give the same music"))
    c, meta_c = compose(24.0, "2026-12-04", "curious")
    checks.append((not np.allclose(a, c[: len(a)]), "a different day gives different music"))
    for m in MOODS:
        x, mm = compose(8.0, "selftest", m)
        checks.append((x.shape[0] == 8 * SR and mm["mood"] == m, f"mood {m} renders"))
    checks.append((mood_of("ambient") == "calm" and mood_of("wry") == "curious" and mood_of("nonsense") == "curious",
                   "film mood words map onto the four moods"))
    checks.append((not any(ch in CREDIT for ch in ";:—"), "credit line has no colon, semicolon or em dash"))
    spec = np.abs(np.fft.rfft(a[:, 0]))
    fr = np.fft.rfftfreq(len(a), 1 / SR)
    low = spec[(fr > 30) & (fr < 200)].sum(); mid = spec[(fr > 200) & (fr < 3000)].sum(); high = spec[(fr > 3000)].sum()
    checks.append((low > 0 and mid > 0 and high > 0, "bass, mids and highs are all present"))
    ok = all(c for c, _ in checks)
    for c, msg in checks:
        print(("PASS " if c else "FAIL ") + msg)
    print("house_music self-test: " + ("PASS" if ok else "FAIL"))
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--seconds", type=float)
    ap.add_argument("--seed", default="alaska")
    ap.add_argument("--mood", default="curious")
    ap.add_argument("--out", type=Path)
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return _self_test()
    if not a.out or not a.seconds:
        ap.error("--out and --seconds are required")
    meta = render(a.out, a.seconds, a.seed, a.mood)
    print(json.dumps(meta))
    return 0


if __name__ == "__main__":
    sys.exit(main())
