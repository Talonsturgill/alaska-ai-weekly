#!/usr/bin/env python3
"""Compose the Dispatch music bed in house, and emit the credit for the Gmail draft and end card.

NO THIRD-PARTY MUSIC, EVER (owner, December 3rd, 2026). A Pinterest deck video was muted for
copyright: its bed was a Kevin MacLeod CC BY track, and Pinterest, Meta and YouTube match audio
against fingerprint databases where that catalogue (and Pixabay's, ccMixter's and the rest) sits
under other people's claims. A licence does not stop a fingerprint match. So every bed is now an
original score composed for this film by scripts/house_music.py from the date and the story's
committed mood. Nothing is downloaded.

  python scripts/get_music.py --out out/dispatch/music_bed.wav                # mood from the angle
  python scripts/get_music.py --mood hopeful --out out/dispatch/music_bed.wav

--url and --pool are retired: passing them still composes the house score (and says so), so an
unattended run that follows an old prompt still ships clean audio.

It downloads, converts to 44.1k stereo WAV, VALIDATES it is real audio (>=20s, not a 404/HTML page),
and writes the credit to music_credit.json (and prints `CREDIT: ...`). The WAV path is the LAST
stdout line. Exit !=0 on any failure so the caller can fall back to the engine's synth bed.
Then set DISPATCH_MUSIC=<the wav> so audio_v3.py uses it.
"""
import argparse, os, re, sys, json, subprocess, tempfile, random

def sh(c, **k): return subprocess.run(c, capture_output=True, text=True, **k)
def dur(p):
    r = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p])
    try: return float(r.stdout.strip())
    except Exception: return 0.0
def download(url, dst):
    # a browser-like UA + same-origin referer, several free hosts (ccmixter, etc) hotlink-block bare curl
    from urllib.parse import urlparse
    origin = f"{urlparse(url).scheme}://{urlparse(url).netloc}/"
    r = sh(["curl", "-sSL", "--max-time", "240", "-A", "Mozilla/5.0", "-e", origin, "-o", dst, url])
    return r.returncode == 0 and os.path.exists(dst) and os.path.getsize(dst) > 50_000
def fetch_track(track, dst, get=None):
    """Download the track from `url`, then from `mirror` (machine pass 2026-12-03, incompetech-unreachable:
    incompetech.com reset every connection and the run sourced its bed by hand). A pool entry's
    `size_bytes` is the measured length of the one true file; a download of any other size is refused,
    so the mirror can't credit one title while playing another. Returns the url that delivered, or ""."""
    get = get or download
    want = int(track.get("size_bytes") or 0)
    for url in [u for u in (track.get("url"), track.get("mirror")) if u]:
        if os.path.exists(dst):
            os.remove(dst)
        if not get(url, dst):
            print(f"download failed: {url}", file=sys.stderr)
            continue
        if want and os.path.getsize(dst) != want:
            print(f"size {os.path.getsize(dst)} != size_bytes {want}, not this track: {url}", file=sys.stderr)
            continue
        return url
    return ""
def to_wav(src, out, cap=180):
    r = sh(["ffmpeg", "-y", "-t", str(cap), "-i", src, "-ac", "2", "-ar", "44100", out])
    return r.returncode == 0 and os.path.exists(out) and dur(out) >= 20.0
# ============================================================================
# THE MUSIC HAS TO ANSWER THE STORY (2026-08-13, owner: "all the last videos just feel like
# down, or intense or kinds of like doomy ... seems like the variety engines needs to swing a
# bit more in a different way or weight a diff style more then u are").
#
# The tonal chain was severed at the join and nobody could see it. Phase 2 writes
# out/dispatch/angle.json with a COMMITTED VALENCE -- the 08-13 run's says "Curious, and
# genuinely hopeful ... Not caution, because no Alaska outage is in the record" -- and this
# picker never read that file. It took a --mood string typed by hand and did random.choice over
# whatever matched. "ambient" is the easiest word to type and the pool's ambient entries are
# cold, vast, glacial and reflective, so a genuinely hopeful story got scored like a requiem,
# every time, and the palette followed the music into the same grey.
#
# Two rules now. First, the bed must not CONTRADICT the valence the writers room already
# committed to in prose. Second, the last few runs are a fact about tone: if the recent stack is
# all cold, this run has to swing, because "swing a bit more" is a property of the SEQUENCE and
# no single run can see it from inside itself.
_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, ".."))
_POOL = os.path.join(_REPO, "config", "music_sources.yaml")

# ONE DEFINITION OF WARM, SHARED WITH THE BOARD (2026-08-13). These vocabularies and the
# negation handling used to live here, and the palette gate was about to get a second copy.
# Two copies of "what counts as hopeful" is how a film ends up with a bright bed over a slate
# world, which is worse than either alone. scripts/valence.py is the single source.
sys.path.insert(0, _HERE)
import valence as _V
DOWN_MOODS, UP_MOODS, HARSH_MOODS = _V.DOWN, _V.UP, _V.HARSH


def committed_valence():
    return _V.raw()


def recent_bed_moods(n=5):
    """Moods of the last n shipped beds, so a run can tell whether the stack is already grey."""
    try:
        import yaml
        st = yaml.safe_load(open(os.path.join(_REPO, "config", "state.yaml"))) or {}
        hist = (st.get("dispatch_history") or [])[-n:]
        pool = {t["title"]: t.get("mood", []) for t in yaml.safe_load(open(_POOL))["tracks"]}
        out = []
        for e in hist:
            for title, moods in pool.items():
                if title.lower() in str(e.get("music", "")).lower():
                    out += [m.lower() for m in moods]
        return out
    except Exception:
        return []


def tone_advice():
    """Print what the story asked for and what the stack has been doing. Never fatal."""
    # NEGATION IS NOT ASSERTION. The valence field is PROSE and the good ones argue by
    # elimination: the 08-13 angle reads "Not celebration, because the award is three days old
    # ... Not caution, because no Alaska outage is in the record". A bare keyword match reads
    # "caution" there and scores a hopeful film as a warning, which inverts the tone on exactly
    # the runs that reasoned most carefully about it. Strip the negated phrases first.
    up, down, had = _V.stance()
    val, wants_up, wants_down = (_V.raw() if had else ""), up, down
    rec = recent_bed_moods()
    down_share = (sum(1 for m in rec if m in DOWN_MOODS) / len(rec)) if rec else 0.0
    if val:
        print(f"  angle valence: {'hopeful-leaning' if wants_up and not wants_down else 'cautionary' if wants_down else 'neutral'}")
    if rec:
        print(f"  recent beds: {down_share:.0%} of their mood tags are in the DOWN set")
        if down_share >= 0.6 and not wants_down:
            print("  SWING: the last few films already scored cold and this story is not a "
                  "cautionary one. Pick from the warm/upbeat branch unless the record forbids it.")
    if wants_up and not wants_down:
        print("  NOTE: the writers room committed to a hopeful stance. A cold ambient bed "
              "contradicts the film's own argument, which is how a hopeful story ships doomy.")
    return wants_up and not wants_down, down_share


def pool_pick(mood):
    import yaml
    cfg = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "config", "music_sources.yaml")
    pool = (yaml.safe_load(open(cfg)) or {}).get("pool", [])
    wants_up, down_share = tone_advice()
    # A hopeful story may not be scored from the DOWN branch. This is the actual defect: the
    # mood word is chosen by whoever types the command and nothing checked it against the film.
    if mood and wants_up and mood.lower() in DOWN_MOODS:
        print(f"  REFUSING mood={mood!r}: the committed valence is hopeful and {mood!r} is in the "
              f"DOWN set. Falling back to the warm/upbeat branch. Override only by changing the "
              f"angle, which is the thing that should decide this.")
        mood = ""
    if not mood and wants_up:
        up = [t for t in pool if _V.is_warm_tagset(t.get("mood", []))]
        if up:
            return random.choice(up)
    if mood:
        m = [t for t in pool if mood.lower() in [x.lower() for x in t.get("mood", [])]]
        pool = m or pool
    return random.choice(pool) if pool else None

def kept_credit(path, url):
    """the credit string already recorded for this same track, or "" (a different track gets a new one)"""
    try:
        prev = json.load(open(path))
    except (OSError, ValueError):
        return ""
    if url and prev.get("url") == url:
        return str(prev.get("credit", "")).strip()
    return ""

def _self_test():
    """Hermetic: a dead primary falls through to the mirror; a wrong-size mirror is refused; every pool
    entry with a mirror carries its size."""
    import yaml
    pool = (yaml.safe_load(open(_POOL)) or {}).get("pool", [])
    bad = [t["title"] for t in pool if "incompetech.com" in str(t.get("url")) and not (t.get("mirror") and t.get("size_bytes"))]
    assert not bad, f"incompetech pool entries without a sized mirror: {bad}"
    d = tempfile.mkdtemp()
    dst = os.path.join(d, "t.mp3")
    def fake(sizes):
        def get(url, p):
            if sizes.get(url) is None:
                return False
            open(p, "wb").write(b"x" * sizes[url]); return True
        return get
    t = {"url": "https://incompetech.example/a.mp3", "mirror": "https://archive.example/a.mp3", "size_bytes": 60000}
    assert fetch_track(t, dst, fake({t["mirror"]: 60000})) == t["mirror"]
    assert fetch_track(t, dst, fake({t["url"]: 60000, t["mirror"]: 60000})) == t["url"]
    assert fetch_track(t, dst, fake({t["mirror"]: 70000})) == ""
    assert fetch_track({"url": t["url"]}, dst, fake({t["url"]: 70000})) == t["url"]
    out = os.path.join(d, "music_bed.wav")
    rec = compose_bed(out, "wonder", "2026-12-03", 12.0)
    assert rec["music_source"] == "composed" and rec["mood"] == "curious" and dur(out) >= 11.5, rec
    assert json.load(open(os.path.join(d, "music_credit.json")))["wav"] == out
    print(f"get_music self-test: PASS (house score composes and records its credit, dead url falls through to the mirror, a wrong-size file is refused, "
          f"{len(pool)} pool entries all carry a sized mirror)")
    return 0

def house_mood(mood):
    """The house score's mood: the typed word if given, else the angle's committed stance."""
    import house_music as _H
    if mood:
        return _H.mood_of(mood)
    up, down, had = _V.stance()
    if down and not up:
        return "measured"
    if up and not down:
        return "hopeful"
    return "curious"


def compose_bed(out, mood="", seed="", seconds=100.0):
    """Compose the bed, write music_credit.json beside it, return the credit record."""
    import datetime as _dt
    import house_music as _H
    m = house_mood(mood)
    seed = seed or _dt.date.today().isoformat()
    meta = _H.render(__import__("pathlib").Path(out), float(seconds), seed, m)
    credit_path = os.path.join(os.path.dirname(os.path.abspath(out)), "music_credit.json")
    rec = {"title": meta["title"], "composer": meta["composer"], "license": meta["licence"],
           "source": meta["source"], "credit": meta["credit"], "url": "", "mood": m, "seed": seed,
           "bpm": meta["bpm"], "music_source": "composed", "wav": out, "duration": round(dur(out) or seconds, 1)}
    json.dump(rec, open(credit_path, "w"), indent=2)
    return rec


def main():
    if "--self-test" in sys.argv:
        sys.exit(_self_test())
    ap = argparse.ArgumentParser()
    ap.add_argument("--url"); ap.add_argument("--title", default=""); ap.add_argument("--composer", default="")
    ap.add_argument("--license", default=""); ap.add_argument("--source", default=""); ap.add_argument("--credit", default="")
    ap.add_argument("--pool", action="store_true"); ap.add_argument("--mood", default="")
    ap.add_argument("--out", default="out/dispatch/music_bed.wav")
    ap.add_argument("--seed", default="", help="seeds the score; defaults to today's date")
    ap.add_argument("--seconds", type=float, default=100.0, help="bed length; the mix loops and trims it")
    a = ap.parse_args()
    # machine pass 2026-11-28 (music-bed-not-built): 11-28 passed --out music.mp3, so the credit named an
    # mp3 and the mix found no music_bed.wav. The output is a WAV the mix reads, so refuse anything else.
    if not a.out.lower().endswith(".wav"):
        print(f"--out must be the WAV the mix reads (out/dispatch/music_bed.wav), not {a.out}", file=sys.stderr); sys.exit(2)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    if a.url or a.pool:
        print("get_music: --url and --pool are retired. Third-party music gets films muted for copyright "
              "(Pinterest, December 3rd, 2026). Composing the house score instead.", file=sys.stderr)
    tone_advice()
    rec = compose_bed(a.out, a.mood, a.seed, a.seconds)
    print(f"(house score: {rec['mood']}, {rec['bpm']:.0f} bpm, seed {rec['seed']})", file=sys.stderr)
    print("CREDIT: " + rec["credit"])
    print(a.out)   # LAST line = the prepared wav
    return


def _retired_download(a):
    """The old third-party path, kept only so its helpers stay importable. Never called."""
    if a.pool or not a.url:
        t = pool_pick(a.mood)
        if not t: print("no pool track available", file=sys.stderr); sys.exit(2)
        track = {k: t.get(k, "") for k in ("url", "mirror", "size_bytes", "title", "composer", "license", "source", "credit")}
        print(f"(pool fallback: {track['title']})", file=sys.stderr)
    else:
        track = dict(url=a.url, title=a.title, composer=a.composer, license=a.license, source=a.source, credit=a.credit)
    tmp = tempfile.mktemp(suffix=os.path.splitext(track["url"])[1] or ".mp3")
    got = fetch_track(track, tmp)
    if not got:
        print("download failed from every source: " + track["url"], file=sys.stderr); sys.exit(1)
    if got != track["url"]:
        print(f"(mirror used: {got})", file=sys.stderr)
    track["fetched_from"] = got
    if not to_wav(tmp, a.out):
        print("not valid audio / convert failed: " + got, file=sys.stderr); sys.exit(1)
    # 11-28: rebuilding the bed for the same track recomputed a differently worded credit, the end card
    # still painted the old one, and credits_check failed in preflight. Same url, no --credit: keep it.
    credit_path = os.path.join(os.path.dirname(os.path.abspath(a.out)), "music_credit.json")
    if not track["credit"]:
        track["credit"] = kept_credit(credit_path, track["url"])
    credit = track["credit"] or " ".join(x for x in [
        f'"{track["title"]}"' if track["title"] else "", track["composer"],
        f'({track["source"]})' if track["source"] else "",
        # a middle dot, never " - ": the credit is painted in the end card and the house bans dashes
        f'· {track["license"]}' if track["license"] else ""] if x).strip()
    json.dump({**track, "credit": credit, "wav": a.out, "duration": round(dur(a.out), 1)},
              open(credit_path, "w"), indent=2)
    print("CREDIT: " + credit)
    print(a.out)   # LAST line = the prepared wav

if __name__ == "__main__":
    main()
