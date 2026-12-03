#!/usr/bin/env python3
"""Make the Pinterest-only cut of the released film: the same picture, with the music bed left out.

Owner, December 3rd, 2026: Pinterest matched the CC BY Kevin MacLeod bed in a pin's video and
muted it. Every other platform keeps the track and its credit exactly as before. Pinterest alone
gets this cut, whose audio is the film's own voice, effects and ambience mix without the music,
written by scripts/dispatch_mix.py as out/dispatch/audio/master_no_music.wav.

The picture is copied stream for stream from the released master, never re-encoded, re-cut or
re-timed. Only the audio track is swapped. The upload helper refuses any other Alaska video on
Pinterest.

    python3 scripts/pinterest_cut.py                 # out/dispatch/dispatch_master_pinterest.mp4
    python3 scripts/pinterest_cut.py --master M --audio A --out O
    python3 scripts/pinterest_cut.py --self-test

Exit 0 writes the cut. Exit 3 means no music-free audio exists for this film, so Pinterest is
skipped today and reported SKIPPED with this script's message. Any other failure exits 2.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "out", "dispatch")
NAME = "dispatch_master_pinterest.mp4"
FF = os.environ.get("FFMPEG_BIN", "ffmpeg")


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration:format=duration",
                        "-of", "json", path], capture_output=True, text=True, check=True)
    data = json.loads(r.stdout)
    kinds = [s.get("codec_type") for s in data.get("streams", [])]
    return kinds, float(data["format"]["duration"])


def cut(master, audio, out):
    if not os.path.isfile(audio):
        print(f"pinterest_cut: SKIPPED, no music-free audio at {audio}; Pinterest is skipped today")
        return 3
    if not os.path.isfile(master):
        print(f"pinterest_cut: FAIL, no released master at {master}")
        return 2
    if os.path.basename(out) != NAME:
        print(f"pinterest_cut: FAIL, the cut must be named {NAME}")
        return 2
    kinds, master_secs = probe(master)
    if "video" not in kinds:
        print("pinterest_cut: FAIL, the master has no video stream")
        return 2
    _, audio_secs = probe(audio)
    if abs(audio_secs - master_secs) > 0.25:
        print(f"pinterest_cut: FAIL, music-free audio is {audio_secs:.2f}s and the film {master_secs:.2f}s, "
              "so it belongs to another mix")
        return 2
    tmp = out + ".part.mp4"
    r = subprocess.run([FF, "-y", "-v", "error", "-i", master, "-i", audio, "-map", "0:v:0", "-map", "1:a:0",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000",
                        "-movflags", "+faststart", "-t", f"{master_secs:.3f}", tmp],
                       capture_output=True, text=True)
    if r.returncode != 0:
        print("pinterest_cut: FAIL, ffmpeg " + r.stderr.strip()[-400:])
        if os.path.exists(tmp):
            os.remove(tmp)
        return 2
    kinds, cut_secs = probe(tmp)
    if kinds.count("video") != 1 or kinds.count("audio") != 1 or abs(cut_secs - master_secs) > 0.25:
        os.remove(tmp)
        print("pinterest_cut: FAIL, the cut did not keep one video and one audio stream at the film's length")
        return 2
    os.replace(tmp, out)
    print(f"pinterest_cut: wrote {out} ({cut_secs:.2f}s, picture copied, no music bed)")
    return 0


def self_test():
    with tempfile.TemporaryDirectory() as td:
        master, audio, out = (os.path.join(td, n) for n in ("dispatch_master.mp4", "nm.wav", NAME))
        subprocess.run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=108x192:d=6:r=30",
                        "-f", "lavfi", "-i", "sine=f=440:d=6", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-shortest", master], check=True)
        subprocess.run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=220:d=6", "-ac", "2", audio],
                       check=True)
        assert cut(master, os.path.join(td, "missing.wav"), out) == 3, "missing audio must skip"
        assert cut(master, audio, os.path.join(td, "other.mp4")) == 2, "wrong name must fail"
        assert cut(master, audio, out) == 0 and os.path.isfile(out), "cut must be written"
        kinds, secs = probe(out)
        assert sorted(kinds) == ["audio", "video"] and abs(secs - 6.0) < 0.25, (kinds, secs)
        short = os.path.join(td, "short.wav")
        subprocess.run([FF, "-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=220:d=3", short], check=True)
        assert cut(master, short, out) == 2, "audio from another mix must fail"
    print("pinterest_cut self-test: clean")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--master", default=os.path.join(OUT, "dispatch_master.mp4"))
    ap.add_argument("--audio", default=os.path.join(OUT, "audio", "master_no_music.wav"))
    ap.add_argument("--out", default=os.path.join(OUT, NAME))
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    return self_test() if a.self_test else cut(a.master, a.audio, a.out)


if __name__ == "__main__":
    sys.exit(main())
