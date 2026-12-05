#!/usr/bin/env python3
"""Fetch + prepare the Dispatch music bed, and emit the credit for the Gmail draft.

PRIMARY (every run): the routine RESEARCHES a fresh royalty-free track that fits THIS story, then
passes it here to download + validate + credit:
  python scripts/get_music.py --url <direct audio url> --title "T" --composer "C" \
      --license "CC BY 4.0" --source "pixabay.com" --out out/dispatch/music_bed.wav

BACKUP (only if the live search fails): pick a verified track from config/music_sources.yaml:
  python scripts/get_music.py --pool --mood ambient --out out/dispatch/music_bed.wav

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


# machine pass 2026-12-04 (music-pool-ignores-recency): 12-04's --pool --mood curious drew Frost
# Waltz, played 11-11, while Clean Soul, Silver Blue Light and Gymnopedie No 1 had not played in 30
# days. pool_pick never looked at what had played, and recent_bed_moods read a `music` key that
# config/state.yaml's dispatch_history has never carried and a `tracks` key the pool file does not
# have, so it returned [] on every run and the SWING advice never fired. The record of what played is
# runs/<date>/music_credit.json, one per shipped film; both now read it.
RECENCY_DAYS = 30

# OWNER, 2026-12-05 (voice): "I do want you to start rotating fresh tracks and ... no two posts ever
# should use like the same track back to back." The Reels (alaskaaicarousels deck_reel.py) keep their
# own play log; the film stays out of their library entirely, so a film and a Reel can never share a
# track. And a researched --url track that already played inside RECENCY_DAYS (Life of Riley played
# 11-26 and again 11-29, because only the pool checked recency) is swapped for a fresh pool pick.
_RESERVED = os.path.join(_REPO, "config", "music_reserved.json")


def reserved_titles(path=None):
    """Lowercased titles the Reels own, which the film never plays."""
    try:
        return {str(t).strip().lower() for t in json.load(open(path or _RESERVED)).get("titles", [])}
    except (OSError, ValueError):
        return set()


def url_track_refusal(title, recent=None, reserved=None):
    """Why a researched track may not play this run, or "" when it may."""
    key = str(title or "").strip().lower()
    if not key:
        return ""
    if key in (reserved_titles() if reserved is None else reserved):
        return f"{title!r} belongs to the Reel library (config/music_reserved.json)"
    recent = recent_titles() if recent is None else recent
    if key in recent:
        return f"{title!r} already played on {recent[key]}, inside {RECENCY_DAYS} days"
    return ""


def played_beds(runs_dir=None):
    """[(date, title)] of every shipped bed, oldest first, from runs/<date>/music_credit.json."""
    runs_dir = runs_dir or os.path.join(_REPO, "runs")
    out = []
    try:
        names = sorted(os.listdir(runs_dir))
    except OSError:
        return out
    for d in names:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
            continue
        try:
            title = str(json.load(open(os.path.join(runs_dir, d, "music_credit.json"))).get("title", "")).strip()
        except (OSError, ValueError):
            continue
        if title:
            out.append((d, title))
    return out


def recent_titles(days=RECENCY_DAYS, today=None, runs_dir=None):
    """{lowercased title: last date played} for beds shipped in the `days` before `today`."""
    import datetime as _dt
    today = today or _dt.date.today().isoformat()
    t0 = _dt.date.fromisoformat(today)
    out = {}
    for d, title in played_beds(runs_dir):
        age = (t0 - _dt.date.fromisoformat(d)).days
        if 0 <= age <= days:
            out[title.lower()] = d
    return out


def fresh_first(cands, recent):
    """The candidates not played in the window; if every one has played, the least recently played."""
    if not cands:
        return cands
    fresh = [t for t in cands if str(t.get("title", "")).lower() not in recent]
    if fresh:
        return fresh
    oldest = min(recent.get(str(t.get("title", "")).lower(), "") for t in cands)
    return [t for t in cands if recent.get(str(t.get("title", "")).lower(), "") == oldest]


def recent_bed_moods(n=5, runs_dir=None):
    """Moods of the last n shipped beds, so a run can tell whether the stack is already grey."""
    try:
        import yaml
        pool = {str(t["title"]).lower(): t.get("mood", []) for t in (yaml.safe_load(open(_POOL)) or {}).get("pool", [])}
        out = []
        for _d, title in played_beds(runs_dir)[-n:]:
            out += [m.lower() for m in pool.get(title.lower(), [])]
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
    reserved = reserved_titles()
    pool = [t for t in (yaml.safe_load(open(cfg)) or {}).get("pool", [])
            if str(t.get("title", "")).strip().lower() not in reserved]
    wants_up, down_share = tone_advice()
    # A hopeful story may not be scored from the DOWN branch. This is the actual defect: the
    # mood word is chosen by whoever types the command and nothing checked it against the film.
    if mood and wants_up and mood.lower() in DOWN_MOODS:
        print(f"  REFUSING mood={mood!r}: the committed valence is hopeful and {mood!r} is in the "
              f"DOWN set. Falling back to the warm/upbeat branch. Override only by changing the "
              f"angle, which is the thing that should decide this.")
        mood = ""
    recent = recent_titles()
    if not mood and wants_up:
        up = [t for t in pool if _V.is_warm_tagset(t.get("mood", []))]
        if up:
            return _choose(up, recent)
    if mood:
        m = [t for t in pool if mood.lower() in [x.lower() for x in t.get("mood", [])]]
        pool = m or pool
    return _choose(pool, recent) if pool else None


def _choose(cands, recent, quiet=False):
    picks = fresh_first(cands, recent)
    skipped = len(cands) - len(picks)
    if skipped and not quiet:
        print(f"  recency: {skipped} of {len(cands)} candidate tracks played in the last {RECENCY_DAYS} days; "
              f"choosing from {len(picks)}")
    return random.choice(picks)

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
    # recency (12-04): the record is runs/<date>/music_credit.json, the window is inclusive
    rd = os.path.join(d, "runs")
    for day, title in (("2026-11-11", "Frost Waltz"), ("2026-12-01", "Clean Soul"), ("2026-12-03", "Feelin Good")):
        os.makedirs(os.path.join(rd, day)); json.dump({"title": title}, open(os.path.join(rd, day, "music_credit.json"), "w"))
    os.makedirs(os.path.join(rd, "2026-12-02"))  # a run with no bed is skipped, not fatal
    rec = recent_titles(today="2026-12-04", runs_dir=rd)
    assert set(rec) == {"frost waltz", "clean soul", "feelin good"}, rec
    assert set(recent_titles(today="2026-12-20", runs_dir=rd)) == {"clean soul", "feelin good"}
    cur = [{"title": "Frost Waltz"}, {"title": "Clean Soul"}, {"title": "Gymnopedie No 1"}]
    assert [t["title"] for t in fresh_first(cur, rec)] == ["Gymnopedie No 1"]
    assert [t["title"] for t in fresh_first(cur[:2], rec)] == ["Frost Waltz"]   # all played: the oldest
    for _ in range(20):
        assert _choose(cur, rec, quiet=True)["title"] == "Gymnopedie No 1"
    assert played_beds(rd)[-1] == ("2026-12-03", "Feelin Good")
    # fresh tracks only (12-05): Reel titles are never the film's, a recent --url title is swapped out
    res = reserved_titles()
    assert "deep haze" in res and "cool hard facts" in res, "config/music_reserved.json missing the Reel titles"
    assert url_track_refusal("Deep Haze", recent={}, reserved=res)
    assert url_track_refusal("Feelin Good", recent=rec, reserved=set())
    assert not url_track_refusal("Gymnopedie No 1", recent=rec, reserved=set())
    real = played_beds()
    assert real and all(re.fullmatch(r"\d{4}-\d{2}-\d{2}", x) for x, _ in real), "runs/*/music_credit.json unreadable"
    print(f"get_music self-test: PASS (dead url falls through to the mirror, a wrong-size file is refused, "
          f"{len(pool)} pool entries all carry a sized mirror; recency reads {len(real)} shipped beds and "
          f"a played track is never drawn while an unplayed one is in the branch)")
    return 0

def main():
    if "--self-test" in sys.argv:
        sys.exit(_self_test())
    ap = argparse.ArgumentParser()
    ap.add_argument("--url"); ap.add_argument("--title", default=""); ap.add_argument("--composer", default="")
    ap.add_argument("--license", default=""); ap.add_argument("--source", default=""); ap.add_argument("--credit", default="")
    ap.add_argument("--pool", action="store_true"); ap.add_argument("--mood", default="")
    ap.add_argument("--out", default="out/dispatch/music_bed.wav")
    a = ap.parse_args()
    # machine pass 2026-11-28 (music-bed-not-built): 11-28 passed --out music.mp3, so the credit named an
    # mp3 and the mix found no music_bed.wav. The output is a WAV the mix reads, so refuse anything else.
    if not a.out.lower().endswith(".wav"):
        print(f"--out must be the WAV the mix reads (out/dispatch/music_bed.wav), not {a.out}", file=sys.stderr); sys.exit(2)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    if a.pool or not a.url:
        t = pool_pick(a.mood)
        if not t: print("no pool track available", file=sys.stderr); sys.exit(2)
        track = {k: t.get(k, "") for k in ("url", "mirror", "size_bytes", "title", "composer", "license", "source", "credit")}
        print(f"(pool fallback: {track['title']})", file=sys.stderr)
    else:
        track = dict(url=a.url, title=a.title, composer=a.composer, license=a.license, source=a.source, credit=a.credit)
        why = url_track_refusal(a.title)
        if why:
            t = pool_pick(a.mood)
            if not t: print(f"{why}, and no fresh pool track is left", file=sys.stderr); sys.exit(2)
            track = {k: t.get(k, "") for k in ("url", "mirror", "size_bytes", "title", "composer", "license", "source", "credit")}
            print(f"(not fresh: {why}; pool pick instead: {track['title']})", file=sys.stderr)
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
