#!/usr/bin/env python3
"""Mix the Dispatch master audio: VO (dominant) + ducked music bed + SFX events,
with a real pre-button silence dip, normalized to -14 LUFS / TP <= -1.0 dBTP.

2026-07-21 SOUND-DESIGN OVERHAUL (owner: "ours is boring and reusing the same
sfx"). Every event is now PERFORMED, not placed:
  - VARIANT TAKES: sfx_bank.resolve(kind, episode_seed=DATE) shuffle-bags the
    6-take bank so no two plays of a kind reuse a take;
  - CLASS GAIN TIERS instead of flat volume=0.5 — hero hits peak ~-11 dBFS,
    standard accents ~-15, textures/sweeteners ~-19 (VO peaks -12..-6 stays
    the anchor);
  - DETERMINISTIC JITTER from crc32(DATE:idx): pitch (cents by family: UI ~40,
    impacts ~75, paper ~150, metal ~30 — metal variety lives in the modal
    variants), volume +/-1.5 dB, timing +/-15 ms (humanizes the grid);
  - PAN FROM THE PICTURE: each event carries the prop's storyboard x as a pan
    in [-1,1], scaled to max +/-0.35; hero payoff hits stay centered
    (mono-compatible for phone speakers);
  - FREQUENCY SLOTTING: the bed and all SUSTAINED sfx (whoosh/riser/paper/
    chain/creak) get a wide -2.5 dB dip at 3 kHz + a 100 Hz high-pass so they
    never fight VO intelligibility (2-5 kHz); short transients keep their
    energy — they read between syllables;
  - SCHEDULING ASSERT: no two consecutive events from the same sound FAMILY
    (spectral sameness is what reads "repetitive", not the count).

2026-07-22 "The checkpoint lever frozen at the midpoint" (Air Force EUL AI
data center dispatch). Episode-local: this file is rewritten per run with
EVENTS matched to THIS story's beats/storyboard; the doctrine above and the
machinery below CARRY OVER unchanged.
"""
import json, os, re, subprocess, sys, math, zlib, shutil
try:
    from .sfx_bank import scheduled_time
    from .run_stamp import board_run_id, RunStampError
except ImportError:
    from sfx_bank import scheduled_time
    from run_stamp import board_run_id, RunStampError

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(REPO, "out", "dispatch")
AUD = os.path.join(OUT, "audio")
FF = os.environ.get("FFMPEG_BIN", "ffmpeg")
SR = 44100
# The episode seed for the shuffle-bag and jitter is THE RUN ID, read from the run stamp
# (machine pass 2026-10-09: this was a hand-edited date literal that failed the cut on two
# consecutive runs). board_run_id also refuses a storyboard.json written for another run.
_board = json.load(open(os.path.join(OUT, "storyboard.json")))
try:
    DATE = board_run_id(_board, "dispatch_mix")
except RunStampError as _exc:
    raise SystemExit(f"dispatch_mix: {_exc}")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-2000:])
        raise SystemExit(f"ffmpeg failed: {' '.join(cmd[:6])}...")
    return r


# --- sound families (spectral neighborhoods, for the repetition assert + jitter)
FAMILY = {
    "thud": "sub", "stamp": "sub", "boom": "sub", "paw": "sub",
    "clank": "metal", "chain": "metal", "klaxon": "metal",
    "ding": "bell", "chime": "bell",
    "tick": "click", "pop": "blip", "snap": "pluck",
    "whoosh": "air", "riser": "air",
    "paper": "texture", "creak": "texture",
    "caw": "bird",
    "ratchet": "metal", "glass": "bell", "bloop": "blip", "boing": "spring",   # machine pass 2026-12-31
}
SUSTAINED = {"whoosh", "riser", "paper", "chain", "creak"}   # get VO-slot EQ
PITCH_CENTS = {"sub": 75, "metal": 30, "bell": 25, "click": 40, "blip": 40,
               "pluck": 60, "air": 50, "texture": 150, "bird": 60, "spring": 60}
# class -> target peak dBFS; bank takes peak at -6 dBFS, so gain = target+6 dB
CLASS_DB = {"hero": -11.0, "standard": -15.0, "texture": -19.0}


def jit(idx, salt, lo, hi):
    """Deterministic uniform in [lo,hi] from (DATE, event idx, salt)."""
    h = zlib.crc32(f"{DATE}:{idx}:{salt}".encode()) / 0xFFFFFFFF
    return lo + (hi - lo) * h


# September14 has18spoken lines. Music follows their measured starts;
# Each SFX follows the approved beat start plus any declared physical contact offset.
# Each event:
# (time, kind, class, pan) — pan is the prop's approximate storyboard x mapped to
# [-1,1], scaled by 0.35 in the graph.
_lines = json.load(open(os.path.join(OUT, "vo_lines.json")))["lines"]
L = {x["idx"]: x["start"] for x in _lines}
_TAIL = 1.0   # fallback hold after the last word when episode_props.json is absent
_props = os.path.join(OUT, "episode_props.json")
VIDEO_SECS = (json.load(open(_props))["total"] / 30.0) if os.path.exists(_props) \
    else max(x["end"] for x in _lines) + _TAIL
# THE STORY ENDS WHERE THE CREDITS START (machine pass 2027-01-01, queue mix-events-stop-counts-credits).
# VIDEO_SECS is the props total, credits card included, so on 12-31 the events tail check warned
# "EVENTS stop at 42.9 s on a 57.6 s film" about a film whose story ran to 45.3 s and whose last
# 12.3 s were the credits card, where no event belongs. The bed still plays to VIDEO_SECS.
_credits_frames = ((json.load(open(_props)).get("credits") or {}).get("frames", 0)
                   if os.path.exists(_props) else 0)
STORY_SECS = max(0.0, VIDEO_SECS - _credits_frames / 30.0) if _credits_frames else VIDEO_SECS

# The approved board is the single episode-local source of beat times and sound roles.
# Times are conformed from actual VO line anchors before mixing. (_board is loaded above.)
# One authored bank performance per approved beat: kind, class, prop pan, role.
# 2026-10-03 The Choosing Isn't: a typewriter-press, paper, a slot frame, stamps, a phone,
# a belt, a dune and a masthead carry the physical sounds.
# 2026-10-05 Every Door: the sound map is DERIVED from the approved board (kind = the beat's own
# `sfx`, class by what the sound is, pan 0 because the doors are centered), so it cannot go stale
# against the board the way a hand-listed map did. Impacts are hero, wet textures are texture.
_HERO = {"boom", "stamp"}
_TEXTURE = {"whoosh", "paper", "chain", "creak", "riser"}
# 2026-10-06 A Desk That Never Sleeps: the board's `sfx` field carries a DESCRIPTIVE name per beat ("ding-ring",
# "silence-pop-pop"), which is for the film's author. The bank only knows its own 17 kinds, so this run maps each
# beat id to ONE bank kind, chosen so no two adjacent beats share a spectral family and no kind carries the film.
# The name-to-kind tables and the walk live in scripts/sfx_names.py (machine pass 2026-10-23), which
# also stops an unknown name from silently becoming a tick (10-11, 10-20) and names it every mix.
sys.path.insert(0, HERE)
from sfx_names import FAM as _FAM, BY_NAME as _BY_NAME, ALT as _ALT, CYCLE as _CYCLE  # noqa: E402
from sfx_names import kinds_by_beat as _kinds_and_unknown, unknown_report, names_for_kind, class_conflicts  # noqa: E402
from sfx_names import recasts as _recasts, recast_report  # noqa: E402


def _beat_onset(beat):
    v = beat.get("at_s", beat.get("t"))
    return float(v.split("-", 1)[0]) if isinstance(v, str) else float(v)


def riser_beat_id(board):
    """The beat that carries the film's ONE riser: the beat whose onset is nearest the board's
    audio_arc.riser_at (ties go to the earlier beat, so the riser builds INTO the moment).

    Machine pass 2026-10-09: this was a hand-typed beat id (`_b["id"] == 42`) that had to be
    re-set every run and silently pointed at the wrong beat whenever a beat was inserted. The
    board already names the riser's time, so the beat follows from it. None when the board
    declares no riser_at (storyboard_check requires one, so that is a malformed board)."""
    try:
        at = float((board.get("audio_arc") or {}).get("riser_at"))
    except (TypeError, ValueError):
        return None
    beats = board.get("beats") or []
    if not beats:
        return None
    return min(beats, key=lambda b: (abs(_beat_onset(b) - at), _beat_onset(b)))["id"]


def kinds_by_beat(beats, riser_beat):
    """One bank kind per beat (scripts/sfx_names.py); unknown names go to UNKNOWN_SFX."""
    kinds, unknown = _kinds_and_unknown(beats, riser_beat)
    UNKNOWN_SFX[:] = unknown
    return kinds


UNKNOWN_SFX = []
RISER_BEAT = riser_beat_id(_board)
_KIND_BY_BEAT = kinds_by_beat(_board["beats"], RISER_BEAT)
# Known names the walk played as another kind (machine pass 2026-12-16, sfx-kind-drift): printed
# with the mix and written into sfx_events.json, so a reviewer who hears a boom on a slide can see
# it was a recast and which neighbour caused it.
RECASTS = _recasts(_board["beats"], RISER_BEAT)
_PERFORMANCE = [
    (_KIND_BY_BEAT[b["id"]], "hero" if _KIND_BY_BEAT[b["id"]] in _HERO else "texture" if _KIND_BY_BEAT[b["id"]] in _TEXTURE else "standard", 0.0, b["shows"][:70])  # label-only
    for b in _board["beats"]
]
_PERFORMANCE_KINDS = [kind for kind, _, _, _ in _PERFORMANCE]
if (_board.get("run_date") != DATE or
        sorted(b["id"] for b in _board["beats"]) != list(range(1, len(_PERFORMANCE) + 1)) or
        len(_PERFORMANCE_KINDS) != len(_board["beats"])):
    raise SystemExit("dispatch_mix: per-run sound map does not cover every approved beat")
EVENTS = [
    (scheduled_time(b, _board['beats'][i + 1]['at_s']
                    if i + 1 < len(_board['beats']) else VIDEO_SECS), kind, cls, pan)
    for i, (b, (kind, cls, pan, _)) in enumerate(zip(_board["beats"], _PERFORMANCE))
]
EVENT_LABELS = [
    f"{b['shows']} | Bank performance: {role}. Approved sound: {b['sfx']}"  # label-only
    for b, (_, _, _, role) in zip(_board["beats"], _PERFORMANCE)
]


def event_delay_ms(t, index):
    return int(max(0.0, t + jit(index, 'time', -0.015, 0.015)) * 1000)


def event_timing(index, t):
    beat = _board['beats'][index]
    return {'beat_id': beat['id'], 'visual_at_s': beat['at_s'],
            'sfx_offset_frames': beat.get('sfx_offset_frames', 0),
            'sfx_offset_reason': beat.get('sfx_offset_reason', ''),
            'rendered_start_s': event_delay_ms(t, index) / 1000}

# THE MIX HAS AN ARC NOW (2026-07-31, round 6 panel note: "the mix is flat -- LRA 3.10").
#
# Two separate things were making it flat, and only one of them was the bed.
#
# 1. The bed sat at a constant 0.30 for the whole 91 seconds. A documentary bed that never
#    moves is wallpaper: it tells the ear that nothing in the argument is more important
#    than anything else, which is exactly the opposite of what this script does. The arc
#    below is written against the SCRIPT, not against a clock -- it thins hard under the
#    two concession lines (43.4s "so he's right that there's a hole" and 46.1s "Alaska has
#    a patchwork, not a process"), because a concession delivered over a full bed sounds
#    like a rhetorical move rather than an honest one, and it swells into the closing
#    questions at 82.5s where the piece stops arguing and starts asking.
#
# 2. Single-pass dynamic loudnorm was undoing whatever arc existed anyway. In dynamic mode
#    loudnorm is a slow AGC: it walks the gain toward the target continuously, so a bed
#    that drops 6 dB gets quietly pushed back up over the next few seconds and the range
#    collapses. That is where an LRA of 3.10 comes from. main() now measures the premix and
#    applies a LINEAR (static-gain) correction, which hits the same -14 LUFS without
#    touching the dynamics.
#
# Multipliers are relative to the bed's base level, so the shape lives here and the level
# lives in one place in the graph.
#
# THE ARC COMES FROM THE BOARD (machine pass 2026-10-09). It was a 22-node table rewritten by
# hand every run against that film's line indices, and it failed the cut on consecutive runs.
# bed_arc() reads the board instead:
#   1. `audio_arc.bed` when the board authors one: a list of nodes, each [t, level] or
#      {"line": <vo line idx>, "offset": <s>, "level": m} or {"at_s": t, "level": m} or
#      {"from_end": <s before the last frame>, "level": m}. This is the place to write a
#      script-shaped arc (thin under a concession, swell into the question).
#   2. otherwise an arc DERIVED from the audio_arc block storyboard_check already requires:
#      every line start at 0.60, a hook swell, the interrupt at 0.78, the last build_steps line
#      starts before riser_at ramping to 0.76, a silence pocket at each extra_dips time and at
#      dip_at recovering to 0.34/0.36, then the tail resolve. The same shape the hand tables had.
BED_FLOOR, BED_CEIL = 0.0, 2.0


def bed_arc(board, line_starts, video_secs):
    """(time, multiplier) breakpoints for the bed, and where they came from."""
    aa = board.get("audio_arc") or {}
    authored = aa.get("bed")
    if authored:
        pts = []
        for n in authored:
            if isinstance(n, (list, tuple)):
                t, m = float(n[0]), float(n[1])
            elif "line" in n:
                t, m = line_starts[int(n["line"])] + float(n.get("offset", 0.0)), float(n["level"])
            elif "from_end" in n:
                t, m = video_secs - float(n["from_end"]), float(n["level"])
            else:
                t, m = float(n["at_s"]), float(n["level"])
            if not (BED_FLOOR <= m <= BED_CEIL) or not (-0.5 <= t <= video_secs + 1.0):
                raise SystemExit(f"dispatch_mix: audio_arc.bed node {n!r} is out of range "
                                 f"(level {BED_FLOOR} to {BED_CEIL}, time 0 to {video_secs:.1f}s)")
            pts.append((t, m))
        # An authored bed OWNS the arc, so the derived arc's pockets never run (machine pass
        # 2026-11-21, queue extra-dips-ignored-with-authored-bed: on 11-08 board extra_dips had no
        # effect and it was found only by reading the audio report). Say so where the arc is printed.
        ignored = [k for k in ("extra_dips",)
                   if aa.get(k) not in (None, [], "")]
        note = (f" (IGNORED with an authored bed: {', '.join(ignored)}; write those dips as bed nodes)"
                if ignored else "")
        return sorted(pts), "board audio_arc.bed" + note

    def num(key):
        try:
            return float(aa.get(key))
        except (TypeError, ValueError):
            return None

    starts = sorted(line_starts.values())
    pts = {}

    def put(t, m):
        if 0.0 <= t <= video_secs:
            pts[round(t, 3)] = m

    for s in starts:
        put(s, 0.60)
    if starts:
        put(starts[0], 0.55)                                # the cold open sits low
        if len(starts) < 2 or starts[1] > starts[0] + 2.5:
            put(starts[0] + 2.5, 0.72)                      # and swells under the hook
    riser = num("riser_at")
    steps = aa.get("build_steps")
    steps = len(steps) if isinstance(steps, list) else int(steps or 0)
    build = [s for s in starts if riser is not None and s < riser][-steps:] if steps > 0 else []
    for k, s in enumerate(build):
        put(s, 0.60 + 0.16 * (k + 1) / len(build))          # build into the riser
    if num("interrupt_at") is not None:
        put(num("interrupt_at"), 0.78)                      # the energy peak
    pockets = []
    for d in aa.get("extra_dips") or []:
        try:
            d = float(d)
        except (TypeError, ValueError):
            continue
        nxt = min([s for s in starts if s > d + 0.2] or [d + 1.6])
        pockets.append((d - 0.4, 0.05, min(d + 1.6, max(nxt, d + 0.6)), 0.34))
    if num("dip_at") is not None:
        d, pay = num("dip_at"), num("payoff_at")
        pockets.append((d, 0.04, max(pay if pay is not None else d, d + 0.6), 0.36))
    for a, lo, b, up in pockets:
        for t in [t for t in pts if a < t < b]:
            del pts[t]                                      # the pocket owns its window
        put(a, lo)
        put(b, up)
    last = max(pts) if pts else 0.0
    tail = max(video_secs - 3.5, min(last + 0.5, video_secs - 1.0))
    for t in [t for t in pts if t > tail]:
        del pts[t]
    put(tail, 0.50)
    put(video_secs - 0.4, 0.0)                              # resolve before the last frame
    return sorted(pts.items()), "derived from board audio_arc"


BED_ARC, BED_ARC_SOURCE = bed_arc(_board, L, VIDEO_SECS)
print(f"dispatch_mix: bed arc {len(BED_ARC)} nodes, {BED_ARC_SOURCE}")

# A WIND BED FOR THE COUNTRY THE FILM DRIVES INTO. The same panel note asked for ambience,
# and undifferentiated room tone under the whole piece would be another flat layer. This is
# geography instead: nothing but the bed on the Railbelt side, and wind from the moment the
# VO says "now go north, onto state land, where neither reaches" until the comment count
# lands. It is synthesised (brown noise, lowpassed, slowly gusting) rather than sampled, so
# it is deterministic and carries no attribution.
# 2026-08-09: this film does not drive anywhere. It stands in one boiler room for 130 seconds,
# and all three judges independently reported the same absence: 34 discrete one-shots, a music
# bed, and no continuous layer under any of it, with 30.24s of VO silence across 33 gaps sitting
# on music alone. The window above (21.9 to 42.6) belonged to a film that went north onto state
# land; carried into this one it put twenty seconds of wind in a machine room and left the other
# hundred and ten bare. A room that is visibly a working plant should hum for its whole runtime,
# so the bed now runs the full film at a lower level, where it reads as air rather than as an
# event. Still synthesised, still deterministic, still no attribution owed.
# October 6th: a trading-post room, stove tick and soft air. The filtered noise stays
# subordinate to the voice and fades before the final frame.
AMB_IN, AMB_OUT = 0.0, max(0.0, VIDEO_SECS - 2.6)
AMB_LEVEL = 0.045
# In the pre-payoff silence dip the music drops to 0.015 and the effects to 0.15, but the
# ambience bus keeps this gain (unity: the room goes on), so the breath is never digital quiet (the
# post-mix DIP FLOOR check below fails a dip window under audio_report's dead-air floor).
AMB_DIP_GAIN = 1.0
# The DIP FLOOR fails this far ABOVE the dead-air floor (machine pass 2026-12-27; queue
# dip-floor-test-margin-vs-mixer-gate). tests/test_mix_dip_floor.py has always held the breath at
# DEAD_AIR_DBFS + 5, while this gate failed only under DEAD_AIR_DBFS, so the 12-25 mix (-51.4 dBFS)
# passed at mix time and failed the local test days later. One margin, held where the mix is made.
DIP_FLOOR_MARGIN_DB = 5.0

# THE BED HAS TO BE THE WORLD ON SCREEN (machine pass 2026-10-25; queue: no-ambient-bed-in-mix,
# location-ambience-beds). On 10-25 all three seats capped Sound at 7.0 to 7.3 for "no continuous
# rain or harbor bed" in a film whose board names rain in 9 of its 14 shots' ambient lines. The
# brown-noise air above was in the mix, at 0.045 and lowpassed to 560 Hz, under a music bed: it
# reads as nothing, and certainly not as rain. Two additions, both no-ops unless asked for:
#   1. RAIN, synthesised (pink noise band-passed to the hiss of rain on glass and boardwalk, a slow
#      intensity drift prime to the sfx grid), when the board sets audio_arc.ambience to ["rain"].
#      Deterministic and owes no attribution, like the air. It is AUTHORED on audio_arc, not read
#      off the shots' ambient prose, because the mix receipt deliberately does not hash prose (a
#      text fix must not stale a mix); storyboard_check FAILS a board whose shot ambient lines name
#      rain in a quarter of its shots without asking for it (board_sync_check.rain_shots), so the
#      world still reaches the mix.
#   2. A STEM, when the board sets audio_arc.ambience_stem to a repo-relative WAV (a CC0 loop with
#      its provenance in assets/sfx/MANIFEST.md): looped under the whole film at
#      audio_arc.ambience_level (default 0.10), with the same fades. A configured stem that is
#      missing ends the mix, because a bed the board promised and the mix dropped is the defect.
# A board with neither (every board from 10-20 to 10-25) mixes exactly as before. The mix
# writes what it performed into sfx_events.json under "ambience", so a judge can see the bed.
AMBIENCE_KINDS = ("rain", "room", "wind", "storm", "snow")
RAIN_LEVEL = 0.28      # about -36 dBFS RMS: 18 to 20 dB under the VO, 12 under the music bed

# ROOM TONE AND DUSK WIND (machine pass 2026-10-28, queue "No room-tone stems", repeat 2). The mix
# could perform rain only, so interior and dusk films drew "no ambient bed" from all three seats
# and Sound capped at 6.5 to 7 (10-02, 10-25, 10-26). The queued fix was two CC0 loops, which this
# container can't fetch with provenance, so both are SYNTHESISED like the rain: deterministic, no
# attribution owed, a no-op unless the board asks with audio_arc.ambience.
#   room  a hall or office at rest, pink noise held to 120 Hz to 1.4 kHz with a soft 120 Hz mains
#         body and a breath of drift, the layer a room mic hears between lines.
#   wind  dusk wind and wire hum, brown noise from 180 Hz to 2.2 kHz gusting on a 13.1 s cycle,
#         with a narrow resonance at 410 Hz that sings like a line in the wind.
# Each has its own noise seed so two layers never phase. Levels are measured by --ambience-preview
# with the air under them. The 11-08 run raised room 0.33 to 0.45 and wind 0.38 to 0.5 (b673a1b,
# after judges heard no bed) without moving the self-test bands, so --ambience-self-test FAILED on
# main from then until the 2026-11-27 machine pass re-measured them on this container's ffmpeg
# 6.1.1, room -30.7 and wind -30.6 dBFS RMS against the rain's -39.3. The voice keeps its 18 dB
# because speech_priority.py ducks every background layer to that margin under narration, and
# --ambience-self-test holds each layer to its band so the next silent retune fails loudly.
AMBIENCE_SPEC = {
    "rain": {"color": "pink", "seed": 1025,
             "note": "rain (synthesised pink noise, 900 Hz to 7 kHz, audio_arc.ambience)"},
    "room": {"color": "pink", "seed": 1028, "level": 0.45,
             "drift": "0.92+0.05*sin(2*PI*t/17.3)+0.03*sin(2*PI*t/5.1)",
             "chain": "highpass=f=120,lowpass=f=1400,equalizer=f=120:t=q:w=2:g=5,equalizer=f=3000:t=q:w=1:g=-4",
             "note": "room tone (synthesised pink noise, 120 Hz to 1.4 kHz with a mains body, audio_arc.ambience)"},
    "wind": {"color": "brown", "seed": 1029, "level": 0.5,
             "drift": "0.55+0.35*sin(2*PI*t/13.1)+0.10*sin(2*PI*t/4.3)",
             "chain": "highpass=f=180,lowpass=f=2200,equalizer=f=410:t=q:w=12:g=9,equalizer=f=3000:t=q:w=1:g=-4",
             "note": "dusk wind and wire hum (synthesised brown noise, 180 Hz to 2.2 kHz, gusting, audio_arc.ambience)"},
    # snow: the wind layer WITHOUT its 410 Hz line resonance (2026-12-22 panel round 1: the editor and
    # the flow-critic read "wire hum" in layers_played on a film whose Gate 0B had removed every wire,
    # so nothing could tie the state's broadband line to the clinic). Open-snow air, no singing line.
    "snow": {"color": "brown", "seed": 1222, "level": 0.56,
             "drift": "0.55+0.35*sin(2*PI*t/13.1)+0.10*sin(2*PI*t/4.3)",
             "chain": "highpass=f=180,lowpass=f=2200,equalizer=f=3000:t=q:w=1:g=-4",
             "note": "open-snow wind, no wire (synthesised brown noise, 180 Hz to 2.2 kHz, gusting, audio_arc.ambience)"},
    "storm": {"color": "brown", "seed": 1127, "level": 0.32, "floor": 0.15,
              "chain": "highpass=f=38,lowpass=f=900,equalizer=f=85:t=q:w=1.2:g=6,equalizer=f=420:t=q:w=1.5:g=3",
              "note": "storm, distant thunder rolls placed in VO gaps over a low rumble (synthesised brown noise, 38 to 900 Hz, audio_arc.ambience)"},
}

# THUNDER THE FILM CAN HEAR (machine pass 2026-11-27; queue: ambience-synth-only, repeat 2). On
# 11-27, a lightning film, every seat capped Sound because the mix could only perform air, wind,
# rain and room, so the storm on screen was silent. "storm" is synthesised like the others
# (deterministic, no network, no attribution owed): a low brown-noise rumble held at a floor, and
# THUNDER ROLLS whose onsets sit in the VO's own breaths, read from vo_lines.json, so a roll
# answers a line rather than landing on a word. Each roll swells over about 0.3 s, decays over
# 1.3 to 2.3 s with a second, later hump (the roll), and speech_priority still ducks any tail that
# runs under the next line. Rolls keep STORM_SPACING_S apart, never enter the pre-payoff breath,
# and are written into sfx_events.json so a judge can see where the thunder is.
STORM_MIN_GAP_S = 0.6     # a breath this long or longer can take a roll onset
STORM_SPACING_S = 13.0    # rolls are events, not a texture, so they stay apart
STORM_EVERY_S = 17.0      # at most one roll per this many seconds of film


def storm_rolls(lines, video_secs, dip=(0.0, 0.0), salt="storm"):
    """[(onset_s, decay_s, gain)] for the thunder rolls, longest breaths first, then by time.

    Pure and deterministic: the same lines and the same run id give the same rolls."""
    gaps = sorted(((b["start"] - a["end"], a["end"]) for a, b in zip(lines, lines[1:])
                   if b["start"] - a["end"] >= STORM_MIN_GAP_S), key=lambda g: (-g[0], g[1]))
    d0, d1 = dip[0], dip[0] + dip[1]
    cap = max(1, int(video_secs // STORM_EVERY_S))
    picked = []
    for _, at in gaps:
        onset = round(at + 0.08, 3)
        if onset < 2.0 or onset > video_secs - 6.0:
            continue
        if dip[1] > 0 and d0 - 4.0 <= onset <= d1:
            continue
        if any(abs(onset - p) < STORM_SPACING_S for p in picked):
            continue
        picked.append(onset)
        if len(picked) >= cap:
            break
    return [(t, round(jit(i, salt + "-decay", 1.3, 2.3), 3), round(jit(i, salt + "-gain", 0.7, 1.0), 3))
            for i, t in enumerate(sorted(picked))]


def storm_envelope(rolls, floor):
    """The volume expression of the storm layer: the rumble floor plus each roll's two humps."""
    terms = [f"{floor}"]
    for a, tau, g in rolls:
        end = a + 6 * tau
        terms.append(f"between(t,{a},{end:.3f})*{g}*(1-exp(-(t-{a})/0.3))*exp(-(t-{a})/{tau})")
        b = a + 0.9 * tau
        terms.append(f"between(t,{b:.3f},{end:.3f})*{g * 0.55:.3f}*(1-exp(-(t-{b:.3f})/0.45))"
                     f"*exp(-(t-{b:.3f})/{tau * 1.3:.3f})")
    return "+".join(terms)


STORM_ROLLS = []          # set by main() / the preview before the storm filter is built


def ambience_input(name, secs):
    """The lavfi noise input of one synthesised ambience layer."""
    sp = AMBIENCE_SPEC[name]
    return ["-f", "lavfi", "-i", f"anoisesrc=color={sp['color']}:sample_rate={SR}:amplitude=0.9:"
                                 f"duration={secs:.3f}:seed={sp['seed']}"]


# AMBIENCE BY SHOT (2026-12-31, Ep1230 round 1: the lab and the office played the same coastal wind as the tile). A board
# may set audio_arc.ambience_windows to {"<layer>": [[t0, t1], ...]}: that layer then plays only inside its windows, each
# edge a 0.4 s crossfade centred on the time, so wind can hand over to room tone at a cut. A layer with no entry plays the
# whole film as before, and a board without the key builds the identical filtergraph it always did.
AMB_XFADE = 0.4


def window_gate(windows):
    """An ffmpeg volume expression that is 1 inside the windows and 0 outside, with AMB_XFADE edges."""
    d = AMB_XFADE
    terms = [f"clip((t-{t0 - d / 2:.3f})/{d},0,1)*clip(({t1 + d / 2:.3f}-t)/{d},0,1)" for t0, t1 in windows]
    return f"min(1,{'+'.join(terms)})"


def ambience_filter(name, idx, amb_in, amb_out, windows=None):
    """The filter chain of one synthesised ambience layer. Rain is its original chain, unchanged."""
    if name == "rain":
        return rain_filter(idx, "rain", amb_in, amb_out)
    sp = AMBIENCE_SPEC[name]
    if name == "storm":
        sp = dict(sp, drift=storm_envelope(STORM_ROLLS, sp["floor"]))
    gate = (f"volume=volume={window_gate(windows).replace(',', chr(92) + ',')}:eval=frame," if windows else "")
    return (f"[{idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo,{sp['chain']},"
            f"volume=volume={sp['drift'].replace(',', chr(92) + ',')}:eval=frame,"
            f"{gate}volume={sp['level']},"
            f"afade=t=in:st={amb_in}:d=1.8,afade=t=out:st={amb_out}:d=2.6[{name}]")


def ambience_layers(board):
    """{'rain': True} when audio_arc.ambience asks for it, else {}. Unknown kinds end the mix."""
    want = (board.get("audio_arc") or {}).get("ambience") or []
    if isinstance(want, str):
        want = [want]
    bad = [w for w in want if w not in AMBIENCE_KINDS]
    if not bad and len(set(want)) != len(want):
        bad = [w for w in want if want.count(w) > 1]
    if bad:
        raise SystemExit(f"dispatch_mix: audio_arc.ambience {bad} unknown; the mix can perform "
                         f"{list(AMBIENCE_KINDS)} or a stem via audio_arc.ambience_stem")
    return {w: True for w in AMBIENCE_KINDS if w in want}    # fixed order, so inputs are stable


def ambience_stem(board, repo=REPO):
    """(absolute path, level) of the board's configured ambience stem, or (None, 0.0)."""
    aa = board.get("audio_arc") or {}
    rel = aa.get("ambience_stem")
    if not rel:
        return None, 0.0
    path = rel if os.path.isabs(rel) else os.path.join(repo, rel)
    if not os.path.isfile(path):
        raise SystemExit(f"dispatch_mix: audio_arc.ambience_stem {rel!r} does not exist; add the "
                         f"loop (with provenance) or remove the key")
    return path, float(aa.get("ambience_level", 0.10))


def rain_filter(idx, out_label, amb_in, amb_out):
    """The rain layer's filter chain on lavfi input `idx`."""
    drift = "0.78+0.16*sin(2*PI*t/11.3)+0.06*sin(2*PI*t/2.9)"
    return (f"[{idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo,"
            f"highpass=f=900,lowpass=f=7000,equalizer=f=3000:t=q:w=1:g=-4,"
            f"volume=volume={drift.replace(',', chr(92) + ',')}:eval=frame,"
            f"volume={RAIN_LEVEL},"
            f"afade=t=in:st={amb_in}:d=1.8,afade=t=out:st={amb_out}:d=2.6[{out_label}]")


def stem_filter(idx, out_label, level, secs, amb_in, amb_out):
    return (f"[{idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo,"
            f"aloop=loop=-1:size={int(SR * 600)},atrim=0:{secs:.3f},"
            f"equalizer=f=3000:t=q:w=1:g=-2.5,volume={level:.4f},"
            f"afade=t=in:st={amb_in}:d=1.8,afade=t=out:st={amb_out}:d=2.6[{out_label}]")


AMB_LAYERS = ambience_layers(_board)
AMB_WINDOWS = {k: [(float(a), float(b)) for a, b in v]
               for k, v in ((_board.get("audio_arc") or {}).get("ambience_windows") or {}).items()}
for _k, _v in AMB_WINDOWS.items():
    if _k not in AMB_LAYERS or not _v or any(not (0 <= a < b) for a, b in _v):
        raise SystemExit(f"dispatch_mix: audio_arc.ambience_windows[{_k!r}] must name a played layer with [t0, t1] windows")

# MUSIC-ONLY DUCKS (2026-12-24, Ep1222 round 3 panel: "duck the bed in the hush before the slam"). A board may set
# audio_arc.music_ducks to [[t0, t1, gain], ...]: the music bed alone takes that gain inside each window while the
# room ambience and the effects keep the authored arc, so a hush is the music stopping and the room going on (the
# DIP FLOOR reasoning above). Absent, the filtergraph is the one it always was.
MUSIC_DUCKS = [(float(t0), float(t1), float(g)) for t0, t1, g in ((_board.get("audio_arc") or {}).get("music_ducks") or [])]
for _t0, _t1, _g in MUSIC_DUCKS:
    if not (0 <= _t0 < _t1 <= VIDEO_SECS and 0 <= _g <= 1):
        raise SystemExit(f"dispatch_mix: audio_arc.music_ducks entry {(_t0, _t1, _g)!r} is out of range")
AMB_STEM, AMB_STEM_LEVEL = ambience_stem(_board)
print(f"dispatch_mix: ambience air" + "".join(f", {w} (audio_arc.ambience)" for w in AMB_LAYERS)
      + (f", stem {os.path.relpath(AMB_STEM, REPO)} at {AMB_STEM_LEVEL}" if AMB_STEM else ""))


def ambience_preview(path, secs=12.0):
    """Render the ambience layers alone (no VO, music or sfx) for listening and measurement."""
    inputs = ["-f", "lavfi", "-i",
              f"anoisesrc=color=brown:sample_rate={SR}:amplitude=0.9:duration={secs:.3f}"]
    gust = "0.62+0.38*sin(2*PI*t/9.5)+0.12*sin(2*PI*t/3.7)"
    fc = [f"[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,highpass=f=70,lowpass=f=560,"
          f"equalizer=f=3000:t=q:w=1:g=-2.5,volume=volume={gust.replace(',', chr(92) + ',')}:eval=frame,"
          f"volume={AMB_LEVEL}[amb]"]
    labels = ["[amb]"]
    if "storm" in AMB_LAYERS:
        # two fixed rolls inside the preview, so a listen and the self-test hear the thunder
        STORM_ROLLS[:] = [(2.4, 1.8, 0.9), (7.2, 1.6, 0.8)]
    for name in AMB_LAYERS:
        inputs += ambience_input(name, secs)
        fc.append(ambience_filter(name, len(labels), 0.0, secs - 2.6))
        labels.append(f"[{name}]")
    if AMB_STEM:
        inputs += ["-i", AMB_STEM]
        fc.append(stem_filter(len(labels), "stem", AMB_STEM_LEVEL, secs, 0.0, secs - 2.6))
        labels.append("[stem]")
    fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0[out]")
    run([FF, "-y", *inputs, "-filter_complex", ";".join(fc), "-map", "[out]",
         "-ar", str(SR), "-ac", "2", "-t", f"{secs:.3f}", path])
    print(f"ambience preview: {path} ({', '.join(l.strip('[]') for l in labels)})")


def events_tail_warnings(ev_end, video_secs, story_secs):
    """The EVENTS tail against the story, credits card excluded (2027-01-01). An event past the
    last frame is still measured against the whole film."""
    warn = []
    if ev_end < story_secs * 0.85:
        cred = video_secs - story_secs
        warn.append(f"EVENTS stop at {ev_end:.1f}s on a {story_secs:.1f}s story"
                    + (f" (the {cred:.1f}s credits card not counted)" if cred > 0.05 else "")
                    + f"; the last {story_secs - ev_end:.1f}s of story carry no motivated sound. "
                    f"Re-anchor EVENTS to THIS film's beats.")
    if ev_end > video_secs + 1.0:
        warn.append(f"EVENTS run to {ev_end:.1f}s past a {video_secs:.1f}s film; those sounds fire "
                    f"after the last frame.")
    return warn


def _assert_per_run_data_covers_the_film():
    """BED_ARC and EVENTS are PER-RUN DATA. Fail loudly when they belong to another film.

    This has already cost a panel round once. On 2026-08-04 the arc in this file still
    carried the previous episode's breakpoints, labelled "go north" and "the wellhead
    lease", with its last two nodes at 82.5s and 87.9s on a film that ended at 83.76s. The
    bed spent the whole run following someone else's story and its final move never played.
    Two judges measured the consequence from opposite directions, LRA 3.0 across the piece
    and "the arc is not in the dynamics, so the punch cannot punch", and neither could see
    the cause from the audio alone. It is the same class as the stale-frame and
    wrong-filmstrip-anchor bugs: an artifact read BY PATH that looked plausible and
    described a different film.

    The 120-second format makes it worse rather than better. An arc left over from a 90s
    run now stops two thirds of the way through and leaves the last forty seconds flat,
    which is exactly the stretch the two-minute format is fighting hardest to hold.

    A warning rather than a hard fail: a run may legitimately resolve its bed a little
    before the last frame, and blocking a mix on a judgement call is worse than a loud
    line in the log. The numbers make the diagnosis immediate either way.
    """
    warn = []
    # `for t, *_` not `for t, _`: BED_ARC used to be hand-rewritten every run, and a node written
    # with a trailing comment value or a third element would raise inside the guard that
    # exists to protect the mix, killing it at import. EVENTS is already tolerant.
    arc_end = max(t for t, *_ in BED_ARC) if BED_ARC else 0.0
    # 0.95, not 0.9. The arc is supposed to RESOLVE at the end rather than stop near it, and
    # the looser threshold missed a live case: the 2026-08-05 film ran 88.8s against an arc
    # ending at 83.7s, which is 94 percent and would have passed while leaving the last five
    # seconds, the button, with no bed move at all.
    if arc_end < VIDEO_SECS * 0.95:
        warn.append(f"BED_ARC ends at {arc_end:.1f}s but the film runs {VIDEO_SECS:.1f}s. The last "
                    f"{VIDEO_SECS - arc_end:.1f}s have no bed automation. Fix the board's "
                    f"audio_arc.bed nodes (or delete them to use the derived arc).")
    if arc_end > VIDEO_SECS + 1.0:
        warn.append(f"BED_ARC runs to {arc_end:.1f}s past a {VIDEO_SECS:.1f}s film; its last moves "
                    f"never play. Check the board's audio_arc.bed nodes.")
    ev_end = max((t for t, *_ in EVENTS), default=0.0)
    warn += events_tail_warnings(ev_end, VIDEO_SECS, STORY_SECS)
    for w in warn:
        print(f"  !! STALE PER-RUN DATA: {w}")
    return warn


_assert_per_run_data_covers_the_film()


def pw_expr(points, var="t"):
    """A piecewise-linear ffmpeg volume expression through (time, value) breakpoints.

    Held flat before the first point and after the last, linear in between. Single-quoted
    at the call site so the commas survive the filtergraph parser.

    FLAT SUM OF GATED SEGMENTS, NOT NESTED ifs (rewritten 2026-08-05, and it was a real
    outage rather than a tidy-up). This function used to wrap one `if(lt(t,..),..,..)`
    around the previous result per breakpoint, so the nesting depth equalled the number of
    breakpoints. ffmpeg's expression evaluator gives up somewhere above roughly a hundred
    levels, and it does not fail with "too deep", it fails with a bare "Invalid argument"
    on the whole filtergraph, which points at nothing.

    That threshold is a function of THE NARRATION, not of the code: the bed lifts into
    every inter-line gap of 0.5s or longer, at four breakpoints each. A VO with 25 such
    gaps, which is an ordinary 90-second read and exactly what this run produced, emits
    106 nested ifs and the entire mix dies. Any future run with a slightly breathier
    delivery would have hit it too.

    A sum of half-open interval gates has NO nesting at all, so the depth is constant no
    matter how many breakpoints there are. `gte(t,a)*lt(t,b)` is used rather than
    `between(t,a,b)` on purpose: between() is inclusive at both ends, so adjacent segments
    would both fire on their shared boundary and the sum would double there.
    """
    pts = sorted(points)
    terms = [f"lt({var}\\,{pts[0][0]:.3f})*{pts[0][1]:.4f}"]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        span = t1 - t0
        if span <= 0:
            continue
        seg = f"({v0:.4f}+({v1 - v0:.4f})*({var}-{t0:.3f})/{span:.3f})"
        terms.append(f"gte({var}\\,{t0:.3f})*lt({var}\\,{t1:.3f})*{seg}")
    terms.append(f"gte({var}\\,{pts[-1][0]:.3f})*{pts[-1][1]:.4f}")
    return "(" + "+".join(terms) + ")"


# THE BREATH BEFORE THE PAYOFF, NOW SELF-FITTING (hardened 2026-07-30 after code review).
#
# This used to be two hand-tuned constants, an offset from a chosen line and a fixed 0.90s
# length. That is fragile in exactly the way the 07-29 comment it replaced already warned
# about: on this run the chosen gap measured 0.84s while the dip was 0.90s, so the silence
# overlapped speech at BOTH ends and the "real pre-button silence" the audio gate checks for
# was landing on top of the two lines it was supposed to sit between.
#
# The fix is to stop guessing. Measure every real inter-line gap in the back half, take the
# widest one, and fit the dip inside it with a margin at each end. A dip can then never be
# wider than the hole it goes in, on this run or any future one, whatever the VO timing turns
# out to be.
_MARGIN = 0.10          # keep this much clear speech either side of the dip
_MIN_DIP = 0.35         # below this it is not an audible breath, so do not bother
_MAX_DIP = 0.90         # above this it reads as a dropout rather than a beat

def _fit_silence_dip(lines, after_frac=0.5):
    """Return (start_seconds, length_seconds) for the pre-button breath, fitted to a REAL gap."""
    if len(lines) < 3:
        return None, 0.0
    end = max(x["end"] for x in lines)
    cands = []
    for a, b in zip(lines, lines[1:]):
        gap = b["start"] - a["end"]
        # only the back half, and never the gap immediately before the final line, so the
        # button itself still lands into its own silence rather than sharing one
        if b["start"] >= end * after_frac and gap > 0:
            cands.append((gap, a["end"], b["start"]))
    if not cands:
        return None, 0.0
    gap, gstart, gend = max(cands)
    usable = gap - 2 * _MARGIN
    if usable < _MIN_DIP:
        return None, 0.0
    dip = min(_MAX_DIP, usable)
    start = gstart + _MARGIN + (usable - dip) / 2.0     # centre it in the hole
    return round(start, 3), round(dip, 3)


# Episode-local: fit the breath ONLY in the real gap before line15's final question.
# The shared helper and its minimum/margins remain unchanged. If the natural take
# has no usable final gap, warn rather than invent a pause or attenuate spoken words.
_BUTTON_LINE = max(L) if L else 12  # the button is the last narration line (was hand-set per run)
SILENCE_DIP_AT, DIP_LEN = _fit_silence_dip(
    _lines, after_frac=(L[_BUTTON_LINE] - 0.000001) / max(x["end"] for x in _lines))
if SILENCE_DIP_AT is None:
    # No gap in the back half is wide enough to hold an audible breath. Say so loudly rather
    # than silently placing one on top of speech.
    print("dispatch_mix: WARNING no back-half VO gap wide enough for a silence dip; skipping it")
    SILENCE_DIP_AT, DIP_LEN = 0.0, 0.0
else:
    print(f"dispatch_mix: silence dip {DIP_LEN:.2f}s at {SILENCE_DIP_AT:.2f}s "
          f"(fitted inside a real VO gap, not hand-tuned)")


def check_schedule(events):
    """No two consecutive events share a sound family — spectral repetition is
    the 'boring sfx' failure mode. Also: at most one riser per episode."""
    seq = sorted(events, key=lambda e: e[0])
    for a, b in zip(seq, seq[1:]):
        fa, fb = FAMILY[a[1]], FAMILY[b[1]]
        if fa == fb:
            raise SystemExit(
                f"SFX SCHEDULE: consecutive '{fa}' family events at {a[0]:.2f}s "
                f"({a[1]}) and {b[0]:.2f}s ({b[1]}) — recast one to a different "
                f"family (spectral sameness reads as repetition).")
    risers = [e for e in events if e[1] == "riser"]
    if len(risers) > 1:
        raise SystemExit(f"SFX SCHEDULE: {len(risers)} risers — reserve the riser "
                         f"for exactly one moment per episode.")
    # CONCENTRATION, NOT JUST ADJACENCY (2026-08-13, owner: "it seems in the last few videos
    # you just keep on re-using the same sounds and they're not very unique").
    #
    # The adjacency rule above is necessary and nowhere near sufficient. Measured on the 08-13
    # schedule, which passed it clean: 36 events, and the top four kinds carried 24 of them, 67
    # percent. thud 8, tick 6, whoosh 6, pop 4. Six of the seventeen kinds in the bank were never
    # used at all. Alternating thud/tick/thud/whoosh satisfies "no consecutive family" on every
    # pair and still sounds like four sounds on a loop, which is exactly what the owner heard.
    #
    # So the schedule is now held to its PALETTE as well as its ordering: no single kind may
    # dominate, and a schedule must actually reach into the bank it has.
    from collections import Counter as _C
    n = len(events)
    kinds = _C(e[1] for e in events)
    if n >= 12:
        want_distinct = max(8, round(n * 0.30))
        if len(kinds) < want_distinct:
            raise SystemExit(
                f"SFX SCHEDULE: only {len(kinds)} distinct kinds across {n} events; need >= "
                f"{want_distinct}. Unused in the bank: "
                f"{sorted(set(FAMILY) - set(kinds))}. A small palette read on a long film is the "
                f"'same sounds again' note.")
        top, c = kinds.most_common(1)[0]
        if c / n > 0.18:
            raise SystemExit(
                f"SFX SCHEDULE: '{top}' is {c} of {n} events ({c/n:.0%}), over the 18% ceiling. "
                f"No single kind may carry a film. Recast some of them; the bank has "
                f"{len(FAMILY)} kinds and six takes each. Board sfx names on '{top}': "
                f"{', '.join(names_for_kind(_board['beats'], _KIND_BY_BEAT, top)) or 'none'}"
                f" (the table is BY_NAME in scripts/sfx_names.py).")
        heavy = sum(c for _, c in kinds.most_common(4))
        if heavy / n > 0.55:
            raise SystemExit(
                f"SFX SCHEDULE: the top four kinds carry {heavy} of {n} events ({heavy/n:.0%}), "
                f"over the 55% ceiling (08-13 ran 67% and passed every assert). Spread the "
                f"schedule across the bank.")
    print(f"sfx schedule OK: {n} events, {len(kinds)} distinct kinds, "
          f"heaviest {kinds.most_common(1)[0][1]}/{n}, no consecutive family repeats")


def storm_self_test():
    """The thunder rolls land in VO breaths, keep apart, stay out of the pre-payoff breath, are
    deterministic, and swell well clear of the rumble floor."""
    import math as _m
    bad = []
    lines, t = [], 0.0
    for i, gap in enumerate([0.7, 0.3, 1.0, 0.65, 0.9, 0.2, 0.8, 1.1, 0.75, 0.4, 0.95]):
        lines.append({"idx": i, "start": t, "end": t + 6.0})
        t += 6.0 + gap
    lines.append({"idx": len(lines), "start": t, "end": t + 5.0})
    secs = t + 8.0
    gaps = [(a["end"], b["start"]) for a, b in zip(lines, lines[1:])]
    dip = (lines[-1]["start"] - 0.9, 0.7)
    rolls = storm_rolls(lines, secs, dip)
    if not rolls:
        bad.append("storm_rolls placed no roll in a film with eight breaths over 0.6 s")
    for on, tau, g in rolls:
        if not any(a <= on < b and b - a >= STORM_MIN_GAP_S for a, b in gaps):
            bad.append(f"thunder roll at {on}s is not inside a VO breath of {STORM_MIN_GAP_S}s or more")
        if dip[0] - 4.0 <= on <= dip[0] + dip[1]:
            bad.append(f"thunder roll at {on}s sits in the pre-payoff breath")
        if not (1.3 <= tau <= 2.3 and 0.7 <= g <= 1.0):
            bad.append(f"thunder roll at {on}s has decay {tau} or gain {g} outside its range")
    ons = [r[0] for r in rolls]
    if any(b - a < STORM_SPACING_S for a, b in zip(ons, ons[1:])):
        bad.append(f"thunder rolls {ons} are closer than {STORM_SPACING_S}s")
    if len(rolls) > max(1, int(secs // STORM_EVERY_S)):
        bad.append(f"{len(rolls)} thunder rolls in {secs:.0f}s, over one per {STORM_EVERY_S}s")
    if storm_rolls(lines, secs, dip) != rolls:
        bad.append("storm_rolls is not deterministic")
    if storm_rolls([{"idx": 0, "start": 0.0, "end": 9.0}, {"idx": 1, "start": 9.3, "end": 20.0}], 25.0):
        bad.append("a roll was placed with no breath of 0.6 s in the read")
    expr = storm_envelope([(2.0, 1.8, 1.0)], AMBIENCE_SPEC["storm"]["floor"])
    env = lambda tt: eval(expr, {"t": tt, "exp": _m.exp,
                                 "between": lambda x, a, b: 1.0 if a <= x <= b else 0.0})
    peak = max(env(2.0 + k * 0.05) for k in range(80))
    if peak < 4 * env(1.0) or abs(env(30.0) - env(1.0)) > 1e-9:
        bad.append(f"the roll envelope peaks at {peak:.2f} against a floor of {env(1.0):.2f}, under 12 dB "
                   f"clear, or does not return to the floor")
    print(f"  storm: rolls {ons} in a {secs:.0f}s test read")
    return bad


def ambience_self_test():
    """Each synthesised layer renders, sits in its measured band under the voice, and a board that
    asks for none adds no input (machine pass 2026-10-28). Measured on 7 s of a 12 s preview with
    the air under it, which alone measures about -50.6 dBFS RMS."""
    import tempfile
    # storm is measured across its two preview rolls, so its band is the thunder's, not a bed's
    band = {"rain": (-42.0, -37.0), "room": (-33.5, -28.0), "wind": (-33.5, -28.0),
            "storm": (-33.5, -28.0), "snow": (-33.5, -28.0)}
    bad = []
    saved = dict(AMB_LAYERS)
    with tempfile.TemporaryDirectory() as td:
        for name, (lo, hi) in band.items():
            AMB_LAYERS.clear()
            AMB_LAYERS[name] = True
            path = os.path.join(td, f"{name}.wav")
            ambience_preview(path)
            r = subprocess.run([FF, "-hide_banner", "-nostats", "-ss", "2", "-t", "7", "-i", path, "-af",
                                "astats=measure_overall=RMS_level:measure_perchannel=0", "-f", "null", "-"],
                               capture_output=True, text=True).stderr
            rms = float([ln for ln in r.splitlines() if "RMS level" in ln][-1].split(":")[-1])
            print(f"  {name}: {rms:.1f} dBFS RMS (band {lo} to {hi})")
            if not lo <= rms <= hi:
                bad.append(f"{name} measured {rms:.1f} dBFS RMS, outside {lo} to {hi}")
    AMB_LAYERS.clear()
    AMB_LAYERS.update(saved)
    if ambience_layers({"audio_arc": {}}) != {}:
        bad.append("a board with no ambience asked for a layer")
    if list(ambience_layers({"audio_arc": {"ambience": ["wind", "room"]}})) != ["room", "wind"]:
        bad.append("layers are not in the fixed order, so the input list would move")
    for want in (["harbor"], ["room", "room"]):
        try:
            ambience_layers({"audio_arc": {"ambience": want}})
            bad.append(f"ambience {want} was accepted")
        except SystemExit:
            pass
    bad += storm_self_test()
    # The events tail is measured against the story, not the credits card (2027-01-01): the 12-31
    # numbers, events to 42.9 s on a 57.6 s film with a 12.3 s card, are clean; the same events on
    # a 57.6 s story still warn, and an event past the last frame still warns.
    if events_tail_warnings(42.9, 57.57, 45.27):
        bad.append(f"the 12-31 events tail warned against the credits card: {events_tail_warnings(42.9, 57.57, 45.27)}")
    if not events_tail_warnings(42.9, 57.57, 57.57):
        bad.append("events stopping 14.7 s before the end of a story with no credits did not warn")
    if not events_tail_warnings(59.0, 57.57, 45.27):
        bad.append("an event past the last frame did not warn")
    for b in bad:
        print("  FAIL " + b)
    print("dispatch_mix ambience self-test: " + ("FAIL" if bad else "PASS"))
    return 1 if bad else 0


PINTEREST_AUDIO = "master_no_music.wav"


def pinterest_audio(voice_stem, background_stem):
    """The same mix with the music bed left out, for the Pinterest cut alone (owner, December 3rd,
    2026). Pinterest matched the CC BY Kevin MacLeod bed in a pin and muted it. Every other platform
    keeps the track and its credit, so master.wav is untouched; this writes a second file from the
    same voice and effects stems, mastered to the same loudness and true peak. A failure here never
    fails the film: scripts/pinterest_cut.py then finds no file and Pinterest is skipped."""
    out = os.path.join(AUD, PINTEREST_AUDIO)
    premix = os.path.join(AUD, "premix_no_music.wav")
    try:
        if os.path.exists(out):
            os.remove(out)
        from speech_priority import mix_files
        mix_files(voice_stem, background_stem, premix, os.path.join(AUD, "speech_priority_no_music.json"), SR, FF)
        p = subprocess.run([FF, "-i", premix, "-af", "loudnorm=I=-14:TP=-2.0:LRA=7:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True)
        a = json.loads(re.search(r"\{[^{}]*input_i[^{}]*\}", p.stderr, re.S).group(0))
        ln = (f"loudnorm=I=-14:TP=-2.0:LRA=11:linear=true"
              f":measured_I={a['input_i']}:measured_TP={a['input_tp']}"
              f":measured_LRA={a['input_lra']}:measured_thresh={a['input_thresh']}"
              f":offset={a['target_offset']}")
        for restore in (1.0, 0.6, 0.2, -0.2):
            run([FF, "-y", "-i", premix, "-af",
                 f"{ln},volume=-0.4dB,alimiter=limit=0.6:attack=0.5:release=40:level=false,volume={restore}dB",
                 "-ar", str(SR), "-ac", "2", out])
            chk = subprocess.run([sys.executable, os.path.join(HERE, "mix_aac_check.py"), "--wav", out,
                                  "--report", os.path.join(AUD, "aac_check_no_music.json")],
                                 capture_output=True, text=True)
            if chk.returncode == 0:
                break
        print("wrote", out, "(Pinterest cut, no music bed)")
    except (Exception, SystemExit) as exc:
        if os.path.exists(out):
            os.remove(out)
        print(f"dispatch_mix: Pinterest no-music audio SKIPPED ({exc}); Pinterest will be skipped today")
    finally:
        if os.path.exists(premix):
            os.remove(premix)


def main():
    if sys.argv[1:2] == ["--ambience-self-test"]:
        sys.exit(ambience_self_test())
    if len(sys.argv) > 2 and sys.argv[1] == "--ambience-preview":
        # `--ambience-preview OUT.wav [rain] [room] [wind] [storm]`: render the ambience alone, named
        # layers forced on (machine pass 2026-10-28 added room and wind).
        named = [w for w in AMBIENCE_KINDS if w in sys.argv[3:]]
        if named:
            AMB_LAYERS.clear()
            AMB_LAYERS.update({w: True for w in named})
        ambience_preview(sys.argv[2])
        return
    sys.path.insert(0, HERE)
    from sfx_bank import resolve

    if len(EVENT_LABELS) != len(EVENTS):
        raise SystemExit(f"SFX SCHEDULE: {len(EVENTS)} events but {len(EVENT_LABELS)} labels")
    for line in unknown_report(UNKNOWN_SFX):
        print("dispatch_mix: NOTE " + line)
    for line in recast_report(RECASTS):
        print("dispatch_mix: NOTE " + line)
    for bid, nm in class_conflicts(_board["beats"]):
        print(f"dispatch_mix: NOTE beat {bid} names the animal sound '{nm}' but declares sfx_class object, "
              f"so it plays an object kind (scripts/sfx_names.py KIND_CLASS).")
    check_schedule(EVENTS)
    if "storm" in AMB_LAYERS:
        _dip = (SILENCE_DIP_AT, DIP_LEN)
        if not DIP_LEN and (_board.get("audio_arc") or {}).get("dip_at") is not None:
            _dip = (float(_board["audio_arc"]["dip_at"]), 1.0)   # the board's authored breath
        STORM_ROLLS[:] = storm_rolls(_lines, VIDEO_SECS, _dip)
        print(f"dispatch_mix: storm, {len(STORM_ROLLS)} thunder roll(s) in VO breaths at "
              f"{', '.join(f'{t:.2f}s' for t, _, _ in STORM_ROLLS) or 'none (no breath of 0.6 s)'}")

    # THE SOUND DESIGN HAS TO BE VISIBLE, NOT JUST AUDIBLE (2026-08-13).
    # EVENTS has always lived inline here and was never written anywhere a reader could find
    # it. The cost of that was not theoretical: for four consecutive panel rounds every judge
    # wrote that the pack showed "no evidence of layered ambient or motivated SFX" and capped
    # Sound at 6-7 on 0.10 of the rubric, and the run agreed with them in its own retro --
    # "still no sfx_events.json" -- and concluded the film was VO and a music bed. The film had
    # 36 motivated events across 11 kinds at the time. Everyone was reasoning correctly from an
    # artifact that did not exist, including me, and I repeated the wrong conclusion to the
    # owner. A layer nobody can inspect is scored as a layer that is not there.
    #
    # This writes the schedule the mix ACTUALLY performed, at the moment it performs it, so the
    # file cannot drift from the audio the way a hand-maintained table would.
    try:
        _sfx_out = os.path.join(OUT, "sfx_events.json")
        json.dump({
            "run_date": DATE,
            "video_seconds": VIDEO_SECS,
            "count": len(EVENTS),
            "kinds": sorted({k for _, k, _, _ in EVENTS}),
            "note": ("written by dispatch_mix.py at mix time from the schedule it performed. "
                     "One entry per motivated hit: t seconds, kind, loudness class, stereo pan."),
            "recast": [{"beat": r["id"], "board_name": r["name"], "asked": r["asked"], "played": r["played"],
                        "why": r["why"]} for r in RECASTS],
            "events": [{"t": t, "kind": k, "class": c, "pan": p, "label": EVENT_LABELS[i],
                        **event_timing(i, t),
                        **({"hits_s": [round(t + float(h), 3) for h in _board["beats"][i]["sfx_hits"]]}
                           if _board["beats"][i].get("sfx_hits") else {})}
                       for i, (t, k, c, p) in enumerate(EVENTS)],
            "ambience": {
                "note": "continuous layers under the whole film, faded in over 1.8 s and out over 2.6 s",
                "span_s": [AMB_IN, round(AMB_OUT + 2.6, 2)],
                "layers": (["air (synthesised brown noise, lowpassed)"]
                           + [AMBIENCE_SPEC[w]["note"] for w in AMB_LAYERS]
                           + ([f"stem {os.path.relpath(AMB_STEM, REPO)} at {AMB_STEM_LEVEL}"]
                              if AMB_STEM else [])),
                **({"thunder_rolls": [{"t": t, "decay_s": d, "gain": g} for t, d, g in STORM_ROLLS]}
                   if "storm" in AMB_LAYERS else {}),
                **({"windows_s": {k: [[a, b] for a, b in v] for k, v in AMB_WINDOWS.items()}} if AMB_WINDOWS else {}),
            },
        }, open(_sfx_out, "w"), indent=1)
        print(f"sfx_events.json written: {len(EVENTS)} events, {len(set(k for _, k, _, _ in EVENTS))} kinds")
    except Exception as _e:
        print(f"WARNING: could not write sfx_events.json ({_e}); the mix is unaffected but the "
              f"panel and ship_gate will not be able to see the sound design.")

    os.makedirs(os.path.join(AUD, "sfx"), exist_ok=True)

    # 1) deal a variant take per EVENT (shuffle-bag, episode-seeded) — events of
    #    the same kind get different takes, in deterministic order
    takes = []
    for i, (t, kind, cls, pan) in enumerate(EVENTS):
        takes.append(resolve(kind, episode_seed=DATE))

    # Bind this WAV to the exact VO, music, foley and mix-source bytes consumed.
    provenance_cmd = [sys.executable, os.path.join(HERE, "render_provenance.py")]
    mix_output = os.path.join(AUD, "master.wav")
    mix_begin = provenance_cmd + ["begin-mix", "--wav", mix_output,
        "--vo", os.path.join(AUD, "vo.wav"),
        "--input", os.path.join(OUT, "music_bed.wav")]
    for mix_input in sorted(set(takes)):
        mix_begin += ["--input", mix_input]
    if AMB_STEM:
        mix_begin += ["--input", AMB_STEM]
    subprocess.run(mix_begin, check=True)

    # 2) assemble inputs: [0]=VO padded to VIDEO, [1]=music looped/trimmed, then SFX,
    #    then [last]=synthesised wind for the north block
    inputs = ["-i", os.path.join(AUD, "vo.wav"), "-i", os.path.join(OUT, "music_bed.wav")]
    for p in takes:
        inputs += ["-i", p]
    amb_idx = 2 + len(takes)
    inputs += ["-f", "lavfi", "-i",
               f"anoisesrc=color=brown:sample_rate={SR}:amplitude=0.9:duration={VIDEO_SECS:.3f}"]
    # World ambience (machine pass 2026-10-25): appended after the air, so a board with no rain
    # and no stem builds the identical input list and filtergraph it always did.
    extra_amb = []
    for name in AMB_LAYERS:
        inputs += ambience_input(name, VIDEO_SECS)
        extra_amb.append((name, amb_idx + 1 + len(extra_amb)))
    if AMB_STEM:
        inputs += ["-i", AMB_STEM]
        extra_amb.append(("stem", amb_idx + 1 + len(extra_amb)))

    fc = []
    # Narration remains constant. The old VO arc cut quiet lines to 35% to chase
    # LRA while music and SFX stayed up. Artistic dynamics belong to the background.
    mix_arc = pw_expr([(t, 1.0 + (m - 1.0) * 0.9) for t, m in BED_ARC])
    fc.append(f"[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,apad=whole_dur={VIDEO_SECS},"
              f"atrim=0:{VIDEO_SECS},asplit=2[vo][vok]")
    # Music: loop, trim, base level, VO-slot EQ (wide -2.5dB dip at 3k so the bed
    # never fights intelligibility), scripted dip before the button, gentle lift
    # in the post-VO tail where there's no voice to serve
    dip0, dip1 = SILENCE_DIP_AT, SILENCE_DIP_AT + DIP_LEN
    vo_end = max(x["end"] for x in _lines)
    # AND THE TAIL LIFT WAS APPENDED OUT OF ORDER. BED_ARC already ends with points at
    # 81.2, 82.4 and 83.7; appending (vo_end + 0.4, 1.60) put a t=81.5 point AFTER the
    # t=83.7 one, so the piecewise envelope was non-monotonic in time and the lift the
    # comment above promises never happened. A judge measured the 2.6s tail, the one
    # stretch in the film with no voice at all, sitting at -30.5 dBFS and fading rather
    # than opening. Sort by time, and hold the lift long enough to be heard before the
    # credit fade takes it.
    arc = pw_expr(sorted(BED_ARC + [(vo_end + 0.4, 1.62), (vo_end + 1.4, 1.55)]))

    # OPEN THE BED INTO THE GAPS THAT ACTUALLY EXIST (2026-08-05).
    #
    # Three judges measured the same thing from three directions: the bed sits 9 to 15 dB
    # under the VO and stays there THROUGH the gaps, so the mix never breathes and LRA
    # sticks at about 4.1 against a 6 to 9 target. The longest gap in the film measured
    # within 1 dB of the average gap, which is the signature of a bed that is not
    # responding to the voice at all in the direction that matters.
    #
    # Chasing this through the sidechain compressor did not work: shortening the release
    # from 320ms to 150ms changed the delivered LRA by nothing measurable. So this stops
    # asking the compressor to infer the gaps and states them. The gaps are KNOWN, to the
    # word, in the same forced-alignment data the captions are built from. Each one over
    # half a second gets an explicit lift, ramped in and out so it swells rather than
    # steps, applied downstream of the duck where it is a clean level move.
    gap_lift = [(0.0, 1.0)]
    try:
        # Line-to-line breaths are the editorial openings the score should answer. Using
        # every word-level pause made the filter expression unnecessarily huge on this
        # 219-word read and exhausted ffmpeg's expression allocator before mixing began.
        _gaps = [(a["end"], b["start"]) for a, b in zip(_lines, _lines[1:])
                 if b["start"] - a["end"] >= 0.5]
        for a, b in _gaps:
            pk = 4.6 if b - a < 1.6 else 6.5  # a long breath (over 1.6s) carries the bed up so it can't read as a hole in the range
            ramp = min(0.4, (b - a) / 3)
            gap_lift += [(a + 0.05, 1.0), (a + ramp, pk), (b - ramp, pk), (b - 0.05, 1.0)]
        print(f"bed opens into {len(_gaps)} gaps of 0.5s or longer "
              f"({sum(b - a for a, b in _gaps):.1f}s of room)")
    except Exception as e:
        print(f"bed gap-lift SKIPPED ({e}); the mix will be flatter than it should be")
    gap_expr = pw_expr(sorted(gap_lift))
    fc.append(
        f"[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,aloop=loop=-1:size={int(SR*200)},"
        f"atrim=0:{VIDEO_SECS},equalizer=f=3000:t=q:w=1:g=-2.5,volume=0.46[bedraw]"
    )
    # sidechain duck the bed under the VO (uses the key copy)
    # THE BED NEVER OPENED INTO GAPS THAT ALREADY EXISTED (2026-08-04). Two judges
    # measured this independently in the same round: the VO leaves 21 gaps of 0.35s or
    # longer, 13 of them over 0.50s, about 11.9s of silence in total, and the bed sat
    # flat through all of them. The run's own evidence pack had been claiming there was
    # only one such gap and that the flat loudness range was structural, so the fix kept
    # being aimed at cutting VO instead of at this line.
    #
    # release=320ms was the cause. After a line ends the gain recovers on a 320ms time
    # constant, so a 0.5s gap closes again before the bed has come up meaningfully and a
    # 0.7s gap only gets part way. At 150ms the bed is substantially back inside every
    # gap over about 0.4s, which is 13 of them. Ratio eases 9 -> 6 so the duck is a lean
    # rather than a clamp, and the threshold rises slightly so quiet consonants stop
    # holding the bed down through the tail of a line.
    # Avoid double-ducking the music under spoken lines. The downstream hard guard
    # still enforces the original combined music/effects/ambience speech margin.
    fc.append(f"[bedraw][vok]sidechaincompress=threshold=0.075:ratio=2:attack=8:release=100:makeup=1[bedduck]")
    # THE ARC GOES AFTER THE DUCK, NOT BEFORE IT. Placed upstream, the arc feeds a ratio-9
    # compressor: a quieter bed sits closer to the threshold, gets less gain reduction, and
    # comes out the far side pushed back toward where it started. The compressor was undoing
    # the shape. Downstream it is a clean level move on an already-ducked bed, so the written
    # arc is the arc you hear.
    fc.append(f"[bedduck]volume=volume={gap_expr}:eval=frame,"
              f"volume=volume={arc}:eval=frame,"
              f"volume=enable='between(t,{dip0},{dip1})':volume=0.015[bed]")

    # SFX: per-event performance — pitch/volume/timing jitter, class gain, pan
    sfx_labels = []
    for i, (t, kind, cls, pan) in enumerate(EVENTS):
        idx = 2 + i
        fam = FAMILY[kind]
        cents = jit(i, "pitch", -PITCH_CENTS[fam], PITCH_CENTS[fam])
        rate = 2 ** (cents / 1200)
        gain_db = CLASS_DB[cls] + 6.0 + jit(i, "vol", -1.5, 1.5)   # bank peaks -6
        ms = event_delay_ms(t, i)
        p = max(-1.0, min(1.0, pan)) * 0.35
        gl, gr = math.cos((p + 1) * math.pi / 4), math.sin((p + 1) * math.pi / 4)
        chain = [f"[{idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo",
                 f"asetrate={int(SR * rate)}", f"aresample={SR}"]
        if kind in SUSTAINED:
            chain += ["highpass=f=100", "equalizer=f=3000:t=q:w=1:g=-2.5"]
        chain += [f"volume={10 ** (gain_db / 20):.4f}",
                  f"pan=stereo|c0={gl:.3f}*c0|c1={gr:.3f}*c1"]
        lbl = f"s{i}"
        # REPEAT STRIKES ON ONE BEAT (2026-12-29 panel round 2, flow-critic: the S3 figure is struck in
        # five punches and only the first made a sound). A board beat may carry `sfx_hits`, extra onsets
        # in seconds after its own, and its take plays again at each, 2.5 dB softer per hit. The beat is
        # still ONE event, so the kind counts, family walk and schedule gates read exactly what they did.
        hits = [float(h) for h in (_board["beats"][i].get("sfx_hits") or []) if float(h) > 0]
        if hits:
            n = len(hits) + 1
            fc.append(",".join(chain) + f",asplit={n}" + "".join(f"[{lbl}h{k}]" for k in range(n)))
            for k, off in enumerate([0.0] + hits):
                hms = ms + int(off * 1000)
                fc.append(f"[{lbl}h{k}]volume={10 ** (-2.5 * k / 20):.4f},adelay={hms}|{hms}[{lbl}d{k}]")
            fc.append("".join(f"[{lbl}d{k}]" for k in range(n)) + f"amix=inputs={n}:normalize=0:duration=longest[{lbl}]")
        else:
            fc.append(",".join(chain) + f",adelay={ms}|{ms}[{lbl}]")
        sfx_labels.append(f"[{lbl}]")

    # WIND for the north block: brown noise, lowpassed to a distant hiss, gusting on a
    # 9.5s cycle that is deliberately prime to nothing else in the mix so it never lines up
    # with the sfx grid, opened and closed by fades so it exists only where the film is
    # standing on state land.
    gust = "0.62+0.38*sin(2*PI*t/9.5)+0.12*sin(2*PI*t/3.7)"
    fc.append(
        f"[{amb_idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo,"
        f"highpass=f=70,lowpass=f=560,equalizer=f=3000:t=q:w=1:g=-2.5,"
        f"volume=volume={gust.replace(',', chr(92) + ',')}:eval=frame,"
        f"volume={AMB_LEVEL},"
        f"afade=t=in:st={AMB_IN}:d=1.8,afade=t=out:st={AMB_OUT}:d=2.6[amb]"
    )

    amb_labels = ""
    for name, idx in extra_amb:
        if name in AMBIENCE_SPEC:
            fc.append(ambience_filter(name, idx, AMB_IN, AMB_OUT, AMB_WINDOWS.get(name)))
        else:
            fc.append(stem_filter(idx, "stem", AMB_STEM_LEVEL, VIDEO_SECS, AMB_IN, AMB_OUT))
        amb_labels += f"[{name}]"

    # Output separate music and effects stems for score-specific recovery.
    # The downstream combined speech margin still covers every non-voice layer.
    ducks = "".join(f"volume=enable='between(t,{t0:.3f},{t1:.3f})':volume={g:g}," for t0, t1, g in MUSIC_DUCKS)
    fc.append(f"[bed]volume=volume={mix_arc}:eval=frame,{ducks}"
              f"volume=enable='between(t,{dip0},{dip1})':volume=0.15,apad=whole_dur={VIDEO_SECS}[musicmeter]")
    # THE BREATH KEEPS ITS AIR (machine pass 2026-11-23; queue: pre-payoff-silence-reads-dead-air).
    # The dip used to pull the whole background bus to 0.15 with the music already at 0.015, so
    # the ambience went down with everything else and the pre-payoff window measured -59.9 dBFS
    # on 11-23, under audio_report's -55 dBFS dead-air floor, and all three seats wrote "dead air"
    # (the board's bed point was raised 0.15 to 0.35 in the run and changed nothing, because it
    # scales a bed that is near zero there). A breath is the music stopping while the room goes
    # on. So the effects still dip to 0.15, and the ambience bus holds AMB_DIP_GAIN (unity).
    amb_n = 1 + len(extra_amb)
    fc.append(f"[amb]{amb_labels}amix=inputs={amb_n}:normalize=0:dropout_transition=0,"
              f"volume=enable='between(t,{dip0},{dip1})':volume={AMB_DIP_GAIN}[ambbus]")
    if sfx_labels:
        fc.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:normalize=0:dropout_transition=0,"
                  f"volume=enable='between(t,{dip0},{dip1})':volume=0.15[sfxbus]")
        fc.append("[ambbus][sfxbus]amix=inputs=2:normalize=0:dropout_transition=0[background]")
    else:
        fc.append("[ambbus]anull[background]")
    fc.append(f"[background]volume=volume={mix_arc}:eval=frame[bg]")
    master = os.path.join(AUD, "master.wav")
    premix = os.path.join(AUD, "premix.wav")
    voice_stem = os.path.join(AUD, "voice_stem.wav")
    background_stem = os.path.join(AUD, "background_stem.wav")
    music_stem = os.path.join(AUD, "music_meter_stem.wav")
    report_path = os.path.join(AUD, "speech_priority.json")
    run([FF, "-y", *inputs, "-filter_complex", ";".join(fc),
         "-map", "[vo]", "-ar", str(SR), "-ac", "2", "-t", str(VIDEO_SECS),
         "-c:a", "pcm_f32le", voice_stem,
         "-map", "[bg]", "-ar", str(SR), "-ac", "2", "-t", str(VIDEO_SECS),
         "-c:a", "pcm_f32le", background_stem,
         "-map", "[musicmeter]", "-ar", str(SR), "-ac", "2", "-t", str(VIDEO_SECS),
         "-c:a", "pcm_f32le", music_stem])
    from speech_priority import mix_files, sha as audio_sha
    priority = mix_files(voice_stem, background_stem, premix, report_path, SR, FF, music_path=music_stem)
    print(f"speech priority PASS: stereo {priority['minimum_stereo_margin_db']:.1f} dB; "
          f"mono {priority['minimum_mono_margin_db']:.1f} dB minimum")
    # Final normalization applies common gain; it never restores background independently.
    p = subprocess.run([FF, "-i", premix, "-af",
                        "loudnorm=I=-14:TP=-2.0:LRA=7:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.search(r"\{[^{}]*input_i[^{}]*\}", p.stderr, re.S)
    if not m:
        raise SystemExit("dispatch_mix: loudnorm analysis pass produced no JSON")
    a = json.loads(m.group(0))
    print(f"premix measured: {a['input_i']} LUFS  TP {a['input_tp']}  LRA {a['input_lra']}")
    ln = (f"loudnorm=I=-14:TP=-2.0:LRA=11:linear=true"
          f":measured_I={a['input_i']}:measured_TP={a['input_tp']}"
          f":measured_LRA={a['input_lra']}:measured_thresh={a['input_thresh']}"
          f":offset={a['target_offset']}:print_format=summary")
    # A SAMPLE-PEAK CEILING IS NOT A TRUE-PEAK CEILING (2026-08-13). This limited to 0.89,
    # which is -1.01 dBFS of SAMPLE peak, and the gate measures TRUE peak -- the inter-sample
    # reconstruction, which is always higher and is higher again after a lossy encode. So the
    # ceiling sat exactly on the limit it was supposed to protect, with no margin, and the run
    # came out at -0.89 dBTP against a -1.0 ceiling: a hard blocker on a mix nobody had
    # changed. Earlier runs measuring -1.67 were not safer, they were luckier.
    # September 3: even PCM -2.35 dBTP reconstructed to -0.48 dBTP in the exact AAC
    # codec. Limit isolated transients further, then restore 0.3 dB of level after the
    # limiter. The limiter acts on peaks, not the story's bed/VO arc. The AAC preview
    # and final encoded cut must still prove both loudness and true peak independently.
    # ADAPTIVE RESTORE (2026-10-18). The restore gain after the limiter was a constant 1.0 dB, and a take
    # whose inter-sample peaks happened to survive the limiter higher than usual measured -0.91 dBTP in the
    # exact AAC codec against a -1.0 ceiling (the same film's earlier take was -2.44). A constant that
    # depends on how a random TTS take is shaped is a coin flip, so step the restore down 0.4 dB at a time
    # and keep the first master whose AAC true peak clears the ceiling. Loudness lands -14.0 to -14.6 LUFS.
    for _restore in (1.0, 0.6, 0.2, -0.2):
        run([FF, "-y", "-i", premix, "-af", f"{ln},volume=-0.4dB,alimiter=limit=0.6:attack=0.5:release=40:level=false,volume={_restore}dB",
             "-ar", str(SR), "-ac", "2", master])
        _chk = subprocess.run([sys.executable, os.path.join(HERE, "mix_aac_check.py"), "--wav", master,
                               "--report", os.path.join(AUD, "aac_check.json")], capture_output=True, text=True)
        print(f"restore {_restore} dB -> {_chk.stdout.strip().splitlines()[-1] if _chk.stdout.strip() else _chk.returncode}")
        if _chk.returncode == 0:
            break
    # DIP FLOOR (machine pass 2026-11-23): measure the performed breath in the master, the way
    # audio_report measures every gap, and fail here rather than in front of the panel.
    if DIP_LEN > 0:
        from audio_report import decode_mono, DEAD_AIR_DBFS, EDGE_S
        import numpy as _np
        _mono = decode_mono(master)
        _seg = _mono[int((dip0 + EDGE_S) * 16000):int((dip1 - EDGE_S) * 16000)] if _mono is not None else []
        if len(_seg):
            _db = 20 * math.log10(max(float(_np.sqrt(_np.mean(_np.square(_seg, dtype=_np.float64)))), 1e-9))
            _floor = DEAD_AIR_DBFS + DIP_FLOOR_MARGIN_DB
            print(f"dispatch_mix: DIP FLOOR silence dip window {dip0:.2f}-{dip1:.2f}s measures {_db:.1f} dBFS "
                  f"(dead-air floor {DEAD_AIR_DBFS:g}, gate {_floor:g})")
            if _db < _floor:
                raise SystemExit(f"dispatch_mix: DIP FLOOR FAIL, the pre-payoff breath is near digital quiet "
                                 f"({_db:.1f} dBFS < {_floor:g}); raise AMB_DIP_GAIN or the board's "
                                 f"audio_arc.ambience / ambience_level so the room plays through it")
    priority["master_sha256"] = audio_sha(master)
    json.dump(priority, open(report_path, "w"), indent=2, allow_nan=False)
    # THE DUCKS ARE MEASURED ON THE MUSIC ITSELF (machine pass 2026-12-22; queue: audio-report-music-ducks).
    # The music stem exists only here, so its level inside each audio_arc.music_ducks window and in the
    # second before goes into audio/music_ducks.json, bound to this master; audio_report joins it to the
    # delivered-mix rows so a judge sees the music drop, not just the overall level.
    _ducks_path = os.path.join(AUD, "music_ducks.json")
    if MUSIC_DUCKS:
        from audio_report import decode_mono as _dm, duck_rows as _duck_rows
        _stem = _dm(music_stem)
        _rows = _duck_rows(_stem, 16000, MUSIC_DUCKS) if _stem is not None else []
        json.dump({"master_sha256": priority["master_sha256"], "rows": _rows}, open(_ducks_path, "w"), indent=1)
        for _r in _rows:
            print(f"dispatch_mix: music duck {_r['t0']:.2f}-{_r['t1']:.2f}s gain {_r['gain']:g}, music stem "
                  f"{_r['dbfs_inside']} dBFS inside vs {_r['dbfs_before']} before ({_r['drop_db']} dB drop)")
        # the duck must be heard on the music itself (weekly pass 2026-12-28, audio_report.duck_shortfalls)
        from audio_report import duck_shortfalls as _short
        _bad = _short(_rows)
        if _bad:
            raise SystemExit("dispatch_mix: MUSIC DUCK SHORTFALL, the music stem doesn't fall where the board ducks it: "
                             + "; ".join(f"{r['t0']:.2f}-{r['t1']:.2f}s gain {r['gain']:g} drops {r['drop_db']} dB "
                                         f"against the second before (needs {need:g})" for r, need in _bad)
                             + ". The track swells there: lower that duck's gain, or start the window before the "
                               "swell, in storyboard audio_arc.music_ducks")
    elif os.path.exists(_ducks_path):
        os.remove(_ducks_path)
    pinterest_audio(voice_stem, background_stem)
    os.remove(premix)
    os.remove(voice_stem)
    os.remove(background_stem)
    os.remove(music_stem)
    print("wrote", master)

    # Keep the legacy quality-gate aliases synchronized with the actual episode mix.  These
    # used to survive from a previous run, so a successful new mix could be graded against old
    # audio and old music credit metadata.
    shutil.copyfile(master, os.path.join(AUD, "master60.wav"))
    try:
        credit = json.load(open(os.path.join(OUT, "music_credit.json")))
        json.dump({"source": "sourced", "credit": credit["credit"]},
                  open(os.path.join(AUD, "music_status.json"), "w"), indent=2)
    except Exception as exc:
        raise SystemExit(f"dispatch_mix: could not synchronize music_status.json ({exc})")

    # write sfx_events.json for the gate (schema: t/kind as before, + performance)
    json.dump({"events": [
                   {"t": t, "kind": k, "class": c, "pan": p,
                    "take": os.path.basename(takes[i]), "family": FAMILY[k],
                    "label": EVENT_LABELS[i], **event_timing(i, t),
                    **({"hits_s": [round(t + float(h), 3) for h in _board["beats"][i]["sfx_hits"]]}
                       if _board["beats"][i].get("sfx_hits") else {})}
                   for i, (t, k, c, p) in enumerate(EVENTS)],
               # quality_gate measures a centered analysis window, so record the center of the
               # performed dip rather than its filtergraph start time.
               "silence_dip_at": SILENCE_DIP_AT + DIP_LEN / 2, "count": len(EVENTS)},
              open(os.path.join(AUD, "sfx_events.json"), "w"), indent=2)

    subprocess.run([sys.executable, os.path.join(HERE, "mix_aac_check.py"),
                    "--wav", mix_output, "--report", os.path.join(AUD, "aac_check.json")],
                   check=True)
    subprocess.run(provenance_cmd + ["finish-mix", "--wav", mix_output], check=True)


if __name__ == "__main__":
    main()
