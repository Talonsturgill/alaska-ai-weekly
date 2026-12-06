#!/usr/bin/env python3
"""Make the Facebook copy of an Alaska video: the same picture, with music nobody can claim.

Owner, December 6th, 2026: Facebook copies kept drawing copyright money claims on the music
(the CC BY Kevin MacLeod beds), which meant filing disputes by hand. Facebook alone now gets this
copy. Its audio is the video's own music-free mix (voice, effects, ambience) with, on top, the bed
scripts/fb_music.py returns: a fresh original Lyria instrumental when the owner has switched Lyria
on, otherwise no music at all. Every other platform keeps its released file and its music exactly
as before; Pinterest keeps its own music-free cut (owner, December 3rd, 2026).

The picture is copied stream for stream, never re-encoded or re-timed. Beside the copy goes
<copy>.music.json saying which bed it carries and the copy's SHA-256. The upload helper refuses
any Alaska Facebook video without that record.

    python3 scripts/facebook_cut.py --picture P --clean C --out X_facebook.mp4 --key 2026-12-06:film
    python3 scripts/facebook_cut.py ... --story-seconds 59     # also X_facebook_story1.mp4, ...
    python3 scripts/facebook_cut.py --self-test

--clean is a music-free WAV or a video whose audio is music-free; leave it out for a video with no
voice (the copy then carries the Lyria bed alone, or silence). Exit 0 writes the copy, exit 3 means
the music-free audio is missing so Facebook is SKIPPED today, any other failure exits 2.

This file must stay identical in Talonsturgill/alaskaaicarousels and Talonsturgill/alaska-ai-weekly.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fb_music  # noqa: E402

FF = os.environ.get("FFMPEG_BIN", "ffmpeg")
SOURCES = ("lyria", "none")
BED_UNDER_DB = 15.0          # the bed sits this far under the voice, then ducks while words play
DEFAULT_LUFS = -14.0


class Skip(Exception):
    pass


def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg failed: " + r.stderr.strip()[-400:])


def probe(path: Path) -> tuple[list[str], float]:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type:format=duration",
                        "-of", "json", str(path)], capture_output=True, text=True, check=True)
    data = json.loads(r.stdout)
    return [s.get("codec_type") for s in data.get("streams", [])], float(data["format"]["duration"])


def loudness(path: Path) -> float | None:
    r = subprocess.run([FF, "-hide_banner", "-i", str(path), "-map", "0:a:0", "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True)
    vals = [line for line in r.stderr.splitlines() if line.strip().startswith("I:")]
    try:
        v = float(vals[-1].split()[1])
    except (IndexError, ValueError):
        return None
    return None if v < -70 else v


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def level(src: Path, dst: Path, lufs: float, limit: bool) -> None:
    have = loudness(src)
    chain = f"volume={(lufs - have) if have is not None else 0.0:.2f}dB"
    if limit:
        chain += ",alimiter=limit=0.84:attack=5:release=60:level=disabled"
    run([FF, "-y", "-v", "error", "-i", str(src), "-af", chain + ",aresample=48000", "-ac", "2",
         "-c:a", "pcm_s16le", str(dst)])


def audio_for(clean: Path | None, bed: Path | None, secs: float, t: Path) -> tuple[Path, float | None]:
    """The Facebook mix as a WAV the picture's length, and its loudness."""
    fit = f"apad=whole_dur={secs:.3f},atrim=0:{secs:.3f},asetpts=PTS-STARTPTS"
    voice = None
    if clean:
        voice = t / "clean.wav"
        run([FF, "-y", "-v", "error", "-i", str(clean), "-map", "0:a:0", "-af",
             f"aresample=48000,aformat=channel_layouts=stereo,{fit}", "-c:a", "pcm_s16le", str(voice)])
    have = loudness(voice) if voice else None
    target = have if have is not None else DEFAULT_LUFS
    if not bed:
        if voice:
            return voice, have
        silent = t / "silent.wav"
        run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{secs:.3f}",
             "-c:a", "pcm_s16le", str(silent)])
        return silent, None
    music = t / "bed.wav"
    run([FF, "-y", "-v", "error", "-stream_loop", "-1", "-i", str(bed), "-af",
         f"aresample=48000,aformat=channel_layouts=stereo,atrim=0:{secs:.3f},asetpts=PTS-STARTPTS,"
         f"afade=t=in:d=0.6,afade=t=out:st={max(secs - 2.2, 0):.3f}:d=2.2", "-c:a", "pcm_s16le", str(music)])
    out = t / "facebook_mix.wav"
    if have is None:
        level(music, out, DEFAULT_LUFS, limit=True)
        return out, loudness(out)
    under = t / "bed_under.wav"
    level(music, under, target - BED_UNDER_DB, limit=False)
    ducked = t / "bed_ducked.wav"
    run([FF, "-y", "-v", "error", "-i", str(under), "-i", str(voice), "-filter_complex",
         "[0:a][1:a]sidechaincompress=threshold=0.02:ratio=5:attack=20:release=450:makeup=1[d]",
         "-map", "[d]", "-c:a", "pcm_s16le", str(ducked)])
    summed = t / "summed.wav"
    run([FF, "-y", "-v", "error", "-i", str(voice), "-i", str(ducked), "-filter_complex",
         "[0:a][1:a]amix=inputs=2:normalize=0:duration=first[x]", "-map", "[x]", "-c:a", "pcm_f32le", str(summed)])
    level(summed, out, target, limit=True)
    return out, loudness(out)


def write_record(video: Path, record: dict) -> Path:
    side = video.with_name(video.name + ".music.json")
    side.write_text(json.dumps({**record, "file": video.name, "sha256": sha256(video)}, indent=2) + "\n")
    return side


def stories(copy: Path, secs: float, each: float, record: dict) -> list[Path]:
    """Contiguous segments of at most each seconds covering the copy once, each with its record."""
    n = max(1, math.ceil(secs / each - 1e-6))
    span = secs / n
    parts = []
    for k in range(n):
        part = copy.with_name(f"{copy.stem}_story{k + 1}.mp4")
        run([FF, "-y", "-v", "error", "-ss", f"{k * span:.3f}", "-i", str(copy), "-t", f"{span:.3f}",
             "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(part)])
        write_record(part, {**record, "story_of": copy.name, "story_index": k + 1, "story_count": n})
        parts.append(part)
    return parts


def make(picture: Path, out: Path, key: str, clean: Path | None = None, mood: str | None = None,
         story_seconds: float | None = None, bed_maker=fb_music.make) -> dict:
    if "facebook" not in out.name:
        raise ValueError("the Facebook copy's file name must contain 'facebook'")
    if not picture.is_file():
        raise ValueError(f"no picture at {picture}")
    if clean is not None and not clean.is_file():
        raise Skip(f"no music-free audio at {clean}; Facebook is skipped today rather than posted with a library track")
    kinds, secs = probe(picture)
    if "video" not in kinds:
        raise ValueError("the picture has no video stream")
    if clean is not None:
        ckinds, csecs = probe(clean)
        if "audio" not in ckinds:
            raise Skip(f"{clean} has no audio stream")
        if abs(csecs - secs) > 0.35:
            raise ValueError(f"the music-free audio is {csecs:.2f}s and the picture {secs:.2f}s, so it belongs to another mix")
    with tempfile.TemporaryDirectory(prefix="facebook_cut_") as td:
        t = Path(td)
        record = bed_maker(key, secs, t / "lyria.mp3", mood)
        bed = Path(record["path"]) if record.get("source") == "lyria" and record.get("path") else None
        mix, lufs = audio_for(clean, bed, secs, t)
        tmp = out.with_name(out.stem + ".part.mp4")
        run([FF, "-y", "-v", "error", "-i", str(picture), "-i", str(mix), "-map", "0:v:0", "-map", "1:a:0",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart",
             "-t", f"{secs:.3f}", str(tmp)])
    k2, s2 = probe(tmp)
    if k2.count("video") != 1 or k2.count("audio") != 1 or abs(s2 - secs) > 0.3:
        tmp.unlink(missing_ok=True)
        raise ValueError("the copy did not keep one video and one audio stream at the picture's length")
    os.replace(tmp, out)
    record = {k: v for k, v in record.items() if k != "path"}
    record.update(picture=picture.name, music_free_audio=clean.name if clean else None,
                  seconds=round(s2, 2), lufs=lufs)
    write_record(out, record)
    facts = {**record, "path": str(out)}
    if story_seconds:
        facts["stories"] = [str(p) for p in stories(out, s2, story_seconds, record)]
    return facts


def self_test() -> int:
    with tempfile.TemporaryDirectory() as td:
        t = Path(td)
        master = t / "dispatch_master.mp4"
        run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=navy:s=108x192:d=70:r=30",
             "-f", "lavfi", "-i", "sine=f=440:d=70", "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-shortest", str(master)])
        clean = t / "master_no_music.wav"
        run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=220:d=70", "-ac", "2", "-af", "volume=-12dB", str(clean)])
        tone = t / "tone.mp3"
        run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=660:d=30", "-ac", "2", str(tone)])
        off = lambda key, secs, out, mood=None: {"source": "none", "lane": "pop_dance", "why": "off"}
        on = lambda key, secs, out, mood=None: {"source": "lyria", "lane": "pop_dance", "path": str(tone),
                                                "model": "lyria-3-pro-preview"}
        try:
            make(master, t / "other.mp4", "2026-12-06:film", clean, bed_maker=off)
            raise AssertionError("a copy not named facebook must be refused")
        except ValueError:
            pass
        try:
            make(master, t / "x_facebook.mp4", "2026-12-06:film", t / "missing.wav", bed_maker=off)
            raise AssertionError("missing music-free audio must skip")
        except Skip:
            pass
        quiet = make(master, t / "dispatch_master_facebook.mp4", "2026-12-06:film", clean, bed_maker=off,
                     story_seconds=59)
        side = json.loads((t / "dispatch_master_facebook.mp4.music.json").read_text())
        assert side["source"] == "none" and side["sha256"] == sha256(t / "dispatch_master_facebook.mp4"), side
        assert abs(quiet["seconds"] - 70) < 0.3 and len(quiet["stories"]) == 2, quiet
        for p in quiet["stories"]:
            s = json.loads(Path(p + ".music.json").read_text())
            assert s["source"] == "none" and s["sha256"] == sha256(Path(p)) and probe(Path(p))[1] <= 59.5, s
        loud = make(master, t / "reel_facebook.mp4", "2026-12-06:deck", clean, bed_maker=on)
        assert loud["source"] == "lyria" and loud["lufs"] is not None, loud
        alone = make(master, t / "novoice_facebook.mp4", "2026-12-06:deck", None, bed_maker=on)
        assert alone["source"] == "lyria" and abs(alone["lufs"] - DEFAULT_LUFS) < 2.5, alone
        silent = make(master, t / "silent_facebook.mp4", "2026-12-06:deck", None, bed_maker=off)
        assert silent["source"] == "none" and silent["lufs"] is None, silent
    print("facebook_cut self-test: clean")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--picture", type=Path, help="the released video whose picture is copied")
    ap.add_argument("--clean", type=Path, help="music-free audio (WAV, or a video whose audio has no music)")
    ap.add_argument("--out", type=Path, help="the Facebook copy; its name must contain 'facebook'")
    ap.add_argument("--key", help="<YYYY-MM-DD>:<pipeline>, which picks the sound lane")
    ap.add_argument("--mood", choices=sorted(fb_music.MOODS))
    ap.add_argument("--story-seconds", type=float, help="also cut Facebook Story segments of at most this length")
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if not (a.picture and a.out and a.key):
        ap.error("--picture, --out and --key are required")
    try:
        facts = make(a.picture, a.out, a.key, a.clean, a.mood, a.story_seconds)
    except Skip as e:
        print(f"facebook_cut: SKIPPED, {e}")
        return 3
    except (ValueError, RuntimeError, subprocess.CalledProcessError) as e:
        print(f"facebook_cut: FAIL, {e}")
        return 2
    print(json.dumps(facts, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
