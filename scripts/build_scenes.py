#!/usr/bin/env python3
"""Compute scene frame boundaries from the VO line timings so the timeline stays
in sync with the narration automatically. Scene i begins at the start of a mapped
VO line; S1 covers lines 0-1. Writes episode_props.json {captions, scenes, total}
and the quality gate's shots.json from those same authoritative bounds.
"""
import json
import math
import os
import re
from urllib.parse import urlparse

from jolt_check import kick_budget

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(REPO, "out", "dispatch")
FPS = 30
TAIL = 1.0  # hold after the last word (1.5 -> 1.0 on 2026-08-12 to land in band)


def delivered_max_seconds():
    """The ceiling on the DELIVERED film, credits included, or None when the format has none.

    THE DELIVERED FILM STAYS UNDER SIXTY (2026-12-04). The under-a-minute format (2026-12-03) put
    its band on the voice, and this script then adds the tail and 12.3 s of credits, so the first
    short film read 55.4 s and shipped at 69.7 s. The ceiling binds only while the target is under
    a minute, so a two-minute re-run of the archive is untouched.
    """
    try:
        import yaml
        st = yaml.safe_load(open(os.path.join(REPO, "config", "state.yaml"))) or {}
    except Exception:
        return None
    cap, target = st.get("dispatch_delivered_max_seconds"), st.get("dispatch_target_seconds")
    if cap is None or target is None or float(target) >= 60:
        return None
    return float(cap)

# scene -> index of the VO line that starts it. 2026-07-22 "the checkpoint lever frozen
# at the midpoint" has 7 scenes (S1..S7 in video-engine/src/Episode.tsx, SCENE_COMPONENTS)
# mapped onto 9 VO lines (vo_lines.json has exactly 9 lines this run, some scenes span 2
# lines of VO): S1 line0 (map/counter+offer), S2 line1 (parcels+NOT FOR SALE+"not a sale"
# is still S2's content but starts visually at the parcels line), S3 line3 (EUL
# mechanism), S4 line4 (MachineShadow/Moriarty), S5 line5 (Hollister), S6 line6 (lever
# return, covers "nobody picked"+"still open"), S7 line8 (closing question+hold+loop).
# (keep this list's length equal to SCENE_COMPONENTS.length every run -- an earlier list
# here silently mismatched it once and Episode fell back to hardcoded DEFAULT_BOUNDS.)
# 2026-07-23 "Counting Belugas From Orbit": 7 scenes (S1..S7) onto 11 VO lines.
# S1 L0 (silt/find-the-whale), S2 L1 (331+decline), S3 L2 (from space, SatelliteEye),
# S4 L3-L4 (GAIA+partners, the learning pipeline), S5 L5-L6 (cannot-count-yet, needs a
# clear look), S6 L7-L8 (June 2025 empty, sky booked), S7 L9-L10 (holding on, the question).
# 2026-07-25 "The One It Didn't Hear": 7 scenes (S1..S7) onto 12 VO lines. Shot boundaries
# are anchored to VO LINE STARTS so the picture can never drift from the words (the Gate 0B/0C
# finding that killed the first board: the collapse was spoken at 19.6s and drawn at 33.9s).
# S1 L0-L1 (Otto at work + the second job), S2 L2 (duration lanes + the gate latching),
# S3 L3-L4 (boundary + travel out + THE COLLAPSE), S4 L5 (signature shot + the dark lamp),
# S5 L6-L7 (still heard + by hand + the boulder), S6 L8 (crate + money),
# S7 L9-L11 (wireframe twin + calendar + button).
# 2026-07-26 "The Field That Stopped in 2019": NINE scenes (S1..S9 in Episode.tsx) onto
# 14 VO lines. Shot boundaries are anchored to VO LINE STARTS so the picture can never
# drift from the words. S1 L0 (the letter opens), S2 L1-L2 (the 200 baseline + McCabe's
# fair defense, VOICED not merely posted), S3 L3-L4 (the mouth cranks wide + the intake +
# the burst from the unchanged stem), S4 L5 (the plain letter + 3,048 into one finite
# tape), S5 L6 (three Alaskans reacting three different ways), S6 L7-L8 (the machine opens
# on the capped third pipe + the pawl + the two records), S7 L9-L10 (the arrow on the
# doorless wall + the door swinging free), S8 L11-L12 (NO ALGORITHM + the signature shot),
# S9 L13 (the button, back at the same table, staying interior).
# 2026-08-02 "The Copy In The Mud": TWELVE shots (S1..S12 in video-engine/src/Ep0802.tsx) onto
# 16 VO lines. Shot boundaries are anchored to VO LINE STARTS so the picture can never drift
# from the words. S1 L0 (the lamp arrives + the notches), S2 L1 (the stack + THE BLADE WIPE),
# S3 L2 (the bench lamp match-cut + the USGS AVO plate), S4 L3 (THE DROP through the waterline
# + the coring punch), S5 L4 (eight columns rise + the running count to 70), S6 L5 (the sort
# down to 37), S7 L6-L7 (THE CARD PRINTS WIDE + the shard's machined edge), S8 L8 (the grain
# runs the chain), S9 L9 (the three name plates + the strips stack + MAGENTA FUSES),
# S10 L10-L11 (out of register + THE SIGNATURE PULL-BACK + the set-down), S11 L12-L13 (the dark
# bench + the calipers + COULD and COULDN'T + the crumb lands), S12 L14-L15 (the button + the
# lamp withdrawing onto the unread stripe, which is frame 1 unlit).
# 2026-08-03 "The Days You Are Allowed To Burn": 10 shots onto 17 VO lines, derived FROM the
# beat table rather than written alongside it (the Gate 0C finding that killed the first board:
# beats had been re-timed and re-anchored while the shots kept their old boundaries, so seven
# beats played inside shots that did not contain their subject).
# S1 L0-L1 (the wash + the paired counters), S2 L2 (the award plates + the stamp),
# S3 L3-L4 (the drip torch + the flame line + one treated patch), S4 L5 (the empty cradle),
# S5 L6-L7 (the engine assembles, the intake re-cut, the reject chute, THE PUNCH, the pullback),
# S6 L8-L9 (the sheet handed across + the four fields colliding), S7 L10-L11 (four hands + the
# plates turning), S8 L12-L13 (the 2026-2030 rule + the empty liability box), S9 L14 (the waiting
# crew), S10 L15-L16 (the wash drains, the windows open, the pulaski flips).
# 2026-08-05 "The Net Comes First": EIGHT shots onto 19 VO lines. Shot boundaries are
# anchored to VO LINE STARTS so the picture can never drift from the words.
# NINE shots (S2 was split at L5: 21.6s was past the 16s oner ceiling).
# S1 L0-L2 (the beetle stripped to a contour + the two counters + the gap + the shuttered machine),
# S2 L3-L6 (the collection room, the drawer, the pin, the odometer, born digital, the sequence, no match),
# S3 L7-L8 (the newspaper laid down, the hole in the column, the NameEngine assembling, the gene window),
# S4 L9-L10 (eighty beetles resolve, the two misses, the author plate turns, SIKES lights on his own name),
# S5 L11-L12 (the decade dial's one tooth, THE SIGNATURE PULL-BACK, the 210-year plate),
# S6 L13-L14 (the machine still, the cutaway iris opening on nothing, the chain running backwards),
# S7 L15-L16 (the net sweep in tussock, the ghost of a newer model),
# S8 L17-L18 (the drawer wall rolling closed, the caught beetle named, the question).
# 2026-08-06 "The Same Face, The Same Plate": ELEVEN shots (S1..S11 in
# video-engine/src/Ep0806.tsx) onto 25 VO lines. Boundaries are anchored to VO LINE
# STARTS so the picture can never drift from the words. Rebalanced at Gate 0C, which
# measured the first map demanding 196 to 210 wpm in three shots and under 120 in three
# others: the total was fine and the DISTRIBUTION desynchronised say-it-show-it across
# roughly 40 seconds. S1 L0-1 (the frame, the refused bracket, the two cities, the pipe),
# S2 L2-3 (capacity and price), S3 L4-5 (the rule and the mismatch), S4 L6-7 (the promise,
# then north), S5 L8-9 (the redaction lands, the tool is unnamed), S6 L10-11 (two jobs),
# S7 L12-13 (the mechanism and the growing line), S8 L14-16 (the curve, one technician,
# the spool), S9 L17-18 (the quote, the idea, the attorneys), S10 L19-21 (the concession,
# the denial, the fusion), S11 L22-24 (the date, the wall, the button).
# 2026-08-07 "The Boat, Not The Brain": TWELVE scenes (S1..S12 in video-engine/src/Ep0807.tsx)
# onto 29 VO lines. Boundaries are anchored to VO LINE STARTS so the picture can never drift
# from the words. S1 L0-L1 (the held breath, the spike that does not descend), S2 L2-L3 (ike
# jime's three steps + the trained hand), S3 L4-L5 (the machine arrives + THE SPOT MOVES),
# S4 L6-L7 (the founder quote drawn as three fish with three different true points),
# S5 L8-L9 (the jig comes down straight and misses), S6 L10-L11 (the machine's own view +
# the lock, THE LOOKING), S7 L12 (Cook Inlet + the dotted mark), S8 L13-L14 (the claim ledger
# + the blank price tag), S9 L15-L18 (THE TEST, one boat one bay + the CTO quote),
# S10 L19-L22 (the seam, one write-up, the empty rack, NO BOAT COUNT), S11 L23-L25 (ten
# machines against 1,300+ permits), S12 L26-L28 (THE TURN to a dozen hulls + the button).
# 2026-08-08 "Not In The Buying": FIFTEEN scenes (S1..S15 in video-engine/src/Ep0808.tsx)
# onto 26 VO lines. Boundaries anchored to VO LINE STARTS so the picture cannot drift
# from the words. S1 L0-L1 (the slug drops, the money block builds), S2 L2 (the two rule
# plates bolt on), S3 L3-L4 (the 20% collar clamps, the flow bends away), S4 L5-L6 (Mina,
# dated June, and the quote), S5 L7-L8 (the state list posts, the slug lifts, the question),
# S6 L9-L11 (Aug 7th, 19 cards deal, only the described ones light), S7 L12-L13 (Chugachmiut,
# the case opens, the arm rises, the plate answers), S8 L14 (five doors swing, the kiosk),
# S9 L15 (THE SIGNATURE: the slug against card after card, fitting none), S10 L16-L17 (Act 3,
# the undecided block), S11 L18 (three regions go dark), S12 L19 (the spreadsheet refuses),
# S13 L20-L22 (the statute opens, the slug descends the column), S14 L23 (it seats flush in
# the training clause), S15 L24-L25 (the button, two empty recesses and one filled).
# 2026-08-09 "The Method, Not The Metal": ELEVEN scenes (S1..S11 in video-engine/src/Ep0809.tsx)
# onto 23 VO lines. Boundaries anchored to VO LINE STARTS so the picture cannot drift from the
# words. S1 L0-L1 (the lamp, the empty vessel, the award plate), S2 L2-L3 (coal waste, the cell,
# the atoms that bind and do not go in), S3 L4-L5 (the money splits, NSF's sentence prints),
# S4 L6-L7 (THE REFUSAL, the cable stops short and the twin draws itself), S5 L8-L10 (the tag
# still turned away, four papers, thin material), S6 L11-L12 (ACT 3, the lamp swings cold and
# Wyoming holds zero), S7 L13-L14 (one coal mine, the unlocated waste as an absence, a sentence
# not a supply), S8 L15-L16 (the payroll accusation, then the crack), S9 L17-L18 (THE ANSWER,
# energy constrained seats into the core and the plant runs), S10 L19-L21 (THE SIGNATURE, the
# ring lifts and the tag turns), S11 L22 (the button).
# 2026-08-12 "The Smallest Door": THIRTEEN shots (S1..S13 in video-engine/src/Ep0812.tsx)
# onto 20 VO lines. S1 L0 (the sill lands + the definition), S2 L1 (the agency nameplate +
# SEDS Alaska figures + the gauge locking at 100,000), S3 L2 (the desk lamp + a slip clearing
# the low step), S4 L3 (the notice slides in + the chips go dark), S5 L4 (THE REHOOK, the money
# grew + EAGLE at full size + eligibility unchanged), S6 L5-L6 (the second gauge at 300,000 +
# the rail extending + the step tripling), S7 L7 (the page turns + the tall slot + its two
# facts), S8 L8 (THE SIGNATURE RISE, every AI dollar into one slot), S9 L9-L11 (ACT 3, the
# 229 field + the contract + the collapse into one volume), S10 L12-L13 (the envelopes + the
# notice printing its own objections + the red stamp), S11 L14-L15 (THE DIP + one sheet + the
# warm side step), S12 L16-L17 (twelve slips sort + the two named asks + four over eight below),
# S13 L18-L19 (the verdict + the envelope closing + the button returning frame 1 inverted).
# Remapped 2026-08-12 for the round-2 VO recut: 20 lines became 17, so the old table's
# last entry (18) no longer exists and every index past 6 pointed at the wrong sentence.
# 13 shots, 17 lines. Each entry is the VO line a shot opens on; a shot holds until the
# next entry, so lines 9, 11, 13 and 15 are absorbed into the shot before them.
# S13 moved from line 16 to line 15 (2026-08-12, panel round 3). The thesis card lives in
# S13, but S13 opened on line 16 ("Applications close..."), so the film's two most important
# lines, "The institute isn't the mistake" at 97.76s and "Retiring the small Alaska door in
# the same notice is", were spoken while S12 was still holding the Nome and Alakanuk grid.
# All three judges measured the lag; one put it at six seconds, at the beat the whole piece
# turns on. The card now lands on the line it belongs to.
# 2026-08-30 "The Model Made the Number": THIRTEEN shots (S1..S13 in
# video-engine/src/Ep0830.tsx) onto 15 VO lines. S1 L0 (drone and company estimate),
# S2 L1 (Kenai and the Evidence Column), S3 L2 (fleet, sorties and flares), S4 L3
# (temperature band and nominal mass), S5 L4 (seven radar features), S6 L5 (observed
# reflectivity versus company interpretation), S7 L6 (assumed background and 27 models),
# S8 L7 (company mean and about 19M), S9 L8 (model spread), S10 L9-L10 (radar altitude
# then the 87-second ground-record payoff), S11 L11 (SNOWIE precedent), S12 L12-L13
# (Rainmaker countercase and split verdict), S13 L14 (landing, number and measuring cup).
# 2026-09-01 "The Ceiling Was in the Measurement": FOURTEEN shots (S1..S14 in
# video-engine/src/Ep0901.tsx) onto 19 VO lines. S1 L0 (ceiling impact), S2 L1
# (Nature authorship), S3 L2 (Wind today and L1 distance), S4 L3-L4 (paired-minute
# field and changing signal), S5 L5 (uncertainty mechanics), S6 L6-L7 (simulated
# ceiling and calibration), S7 L8 (corrected linear relation), S8 L9-L10 (the test
# and the 15 boundary), S9 L11-L12 (extrapolated two-times result and unresolved
# later saturation), S10 L13-L14 (no operational AI tested and flexible-model
# warning), S11 L15 (general hazards with scope limits), S12 L16-L17 (moved ceiling,
# fixed evidence boundary), S14 L18 (button and loopback). The original combined
# projection/counterpoint shot held 17.9 seconds, beyond the 16-second oner ceiling,
# so the unresolved physical-saturation counterpoint opens its own shot at L12.
# September 6: proposed subsea compute, power routing, proof bench, FERC status and Alaska-value button.
# 12 scenes: hook, map, speed, photo check, stats, separation, pulse,
# measured-vs-estimated lag, model, missing evidence, resolution, field test.
# 2026-09-12 "The Question Comes First": fourteen shots onto twenty VO lines.
# Notebook hook, new sensor, announcement and training, scalp recording, public
# archive, scope question, reading plan, programming plan, archive callback,
# question fit, extra page, independent test, methods boundary and learning question.
def scene_line_indices(board, starts):
    """Read current shot anchors, refusing a leftover episode's private cut list."""
    shots = board.get("shots") or []
    indices = [shot.get("vo_line") for shot in shots]
    if not indices or any(type(index) is not int or index not in starts for index in indices):
        raise ValueError("every storyboard shot needs a valid integer vo_line in the aligned narration")
    if indices[0] != 0 or any(right <= left for left, right in zip(indices, indices[1:])):
        raise ValueError("shot vo_line anchors must start at zero and increase strictly")
    return indices


def scene_start_times(board, starts):
    """Allow a declared subsecond edit in a breath without retiming narration."""
    anchors = scene_line_indices(board, starts)
    result = []
    for shot, anchor in zip(board['shots'], anchors):
        offset = shot.get('cut_offset_s', 0)
        if (type(offset) not in (int, float) or not math.isfinite(offset)
                or abs(offset) > .5):
            raise ValueError('cut_offset_s must be a finite number within half a second')
        if offset and not str(shot.get('cut_reason', '')).strip():
            raise ValueError('a shifted cut must explain its visible or spoken anchor')
        result.append(starts[anchor] + offset)
    if abs(result[0]) > .00001 or any(b <= a for a, b in zip(result, result[1:])):
        raise ValueError('scene starts must begin at zero and increase strictly')
    return result


def _apply_caption_fixups(caps):
    """On-screen captions are force-aligned from Whisper's transcript of the
    PHONETICALLY-respelled audio, so proper-noun respellings ('Ex Prize', 'DRY-ad',
    'Nana' for Nenana) leak onto screen as typos (the 2026-07-20 panel caught all three
    as hard blockers). vo_script.json declares a `caption_fixups` {phonetic: display}
    map; apply it to every cue text (case-insensitive, word-boundary) so the REAL
    spelling always shows. Permanent pipeline fix so no future run leaks a respelling."""
    import re as _re
    sp = os.path.join(OUT, "vo_script.json")
    fixups = json.load(open(sp)).get("caption_fixups", {}) if os.path.exists(sp) else {}
    if not fixups:
        return caps
    # Use alnum lookarounds, NOT \b: \b fails on tokens whose edge char is punctuation
    # (e.g. "A.I." ends in '.', so \b after it never matches and the fixup silently no-ops —
    # the 2026-07-21c panel caught "A.I." leaking on screen while NOAA/GAIA normalized fine).
    # Longest keys first so a key that is a prefix of another can't pre-empt it.
    # A KEY SPLIT ACROSS TWO CUES IS INVISIBLE TO A PER-CUE SUBSTITUTION (2026-08-13).
    # The chunker broke "and N S F says" into "...about the same size, and N S" / "F says the
    # two can interact", so neither cue ever contained the declared key "N S F", the fixup
    # no-opped, caption_spelling_check reported clean, and "N S" shipped on screen at the exact
    # moment the film attributes its failure-mode claim to NSF. Multi-token keys are the whole
    # point of this map (initialisms are always spelled out phonetically), so the boundary case
    # is not an edge case, it is the main case. Pull a split key whole into the earlier cue
    # first, then substitute.
    multi = [k for k in fixups if len(k.split()) > 1]
    for a, b in zip(caps, caps[1:]):
        for key in sorted(multi, key=lambda k: -len(k)):
            toks = key.split()
            for cut in range(1, len(toks)):
                head, tail = " ".join(toks[:cut]), " ".join(toks[cut:])
                at = a.get("text", "").rstrip()
                bt = b.get("text", "").lstrip()
                tail_end = len(tail)
                whole_tail = (bt.lower().startswith(tail.lower()) and
                              (len(bt) == tail_end or not bt[tail_end].isalnum()))
                if at.lower().endswith(head.lower()) and whole_tail:
                    a["text"] = at + " " + bt[:len(tail)]
                    b["text"] = bt[len(tail):].lstrip()
                    break
    for c in caps:
        t = c.get("text", "")
        for wrong, right in sorted(fixups.items(), key=lambda kv: -len(kv[0])):
            # keep the matched word's leading capital (2026-12-11: 'Page three' fixed by the key
            # 'page three' shipped as 'page 3' at the start of a sentence, a judge hard blocker)
            t = _re.sub(r"(?<![A-Za-z0-9])" + _re.escape(wrong) + r"(?![A-Za-z0-9])",
                        lambda m, r=right: (r[:1].upper() + r[1:]) if (m.group(0)[:1].isupper() and r[:1].islower()) else r,
                        t, flags=_re.IGNORECASE)
        t = _re.sub(r"\s+([.,!?])", r"\1", t)
        c["text"] = t
    # a cue that follows sentence-ending punctuation starts a sentence (2026-12-11 hard blocker:
    # 'page 3, or the front.' after 'February.')
    for a, b in zip(caps, caps[1:]):
        at, bt = a.get("text", "").rstrip(), b.get("text", "")
        if at[-1:] in ".!?" and bt[:1].islower():
            b["text"] = bt[:1].upper() + bt[1:]
    return [c for c in caps if c.get("text", "").strip()]


def _resplit_bad_breaks(caps, dangling, numbers, limit=68):
    """Re-chunk a WHOLE VO line by sense when any break inside it is illegal.

    THE KNOWN LIMIT THIS CLOSES (2026-08-13). _rebalance_cues merges a cue that ends on a
    dangling or number word into the next, and abandons the merge when the result is too wide,
    leaving the bad break exactly where it was. Its own comment admits it: "on this run
    'obligated about six' / 'million dollars' still splits ... the real fix is chunking by
    SENSE rather than by width". Two judges then found the same defect here, where
    "just under three hundred" / "twenty five thousand dollars" cut a figure in half on screen.

    A PAIRWISE fix cannot solve it either, and it is worth writing down why: the only legal
    two-way break in that pair lands at 77 characters, and the caption renderer fits ~35 per
    line over two lines and DROPS the rest, so a 77-character cue would silently lose words.
    The unit that has to be re-chunked is the whole line.

    So: if any break inside a segment is illegal, rebuild that segment's cues from its joined
    text, greedily filling to `limit` and backing off to the last legal boundary. Time is
    allocated across the new chunks in proportion to characters, inside the segment's existing
    start and end, which are anchored to the VO line -- so the line stays in sync with the shot
    even though the words inside it regroup. Segments with no illegal break are untouched."""
    bad_tail = lambda w: w.lower().strip(",.;:") in dangling or w.lower().strip(",.;:") in numbers
    out, i = [], 0
    while i < len(caps):
        j = i
        while j + 1 < len(caps) and caps[j + 1].get("seg") == caps[i].get("seg"):
            j += 1
        grp = caps[i:j + 1]
        needs = any(bad_tail(grp[k]["text"].split()[-1])
                    for k in range(len(grp) - 1) if grp[k]["text"].split())
        if not needs or len(grp) < 2:
            out.extend(grp)
            i = j + 1
            continue
        words = " ".join(c["text"].strip() for c in grp).split()
        chunks, cur = [], []
        for w in words:
            trial = (" ".join(cur + [w])).strip()
            if cur and len(trial) > limit:
                back = len(cur)
                while back > 1 and bad_tail(cur[back - 1]):
                    back -= 1
                chunks.append(" ".join(cur[:back]))
                cur = cur[back:] + [w]
            else:
                cur.append(w)
        if cur:
            chunks.append(" ".join(cur))
        # a trailing stub is worse than a slightly wide card; fold it back
        if len(chunks) > 1 and len(chunks[-1]) <= 15:
            chunks[-2] = chunks[-2] + " " + chunks[-1]
            chunks.pop()
        t0, t1 = grp[0]["start"], grp[-1]["end"]
        total = max(1, sum(len(c) for c in chunks))
        acc = t0
        for n, text in enumerate(chunks):
            share = (t1 - t0) * len(text) / total
            out.append({"text": text, "start": round(acc, 3),
                        "end": round(t1 if n == len(chunks) - 1 else acc + share, 3),
                        "seg": grp[0].get("seg")})
            acc += share
        i = j + 1
    return out



def _merge_by_sense(caps, max_chars=68, force=None):
    """One card per clause, held long enough to read (2026-10-03, editor finding).

    Alignment chunks cues at about 34 characters, so a 70-character sentence arrived as three
    cards of under two seconds each, under the chars/15 s read floor, and torn mid-phrase
    ("takes" / "effect Sunday"). Within one spoken line, a cue that does not end a sentence
    absorbs the next while the pair still fits two caption rows (2 x 34), unless it already ends
    on a comma and the line has more to say, in which case the comma is the break. Then each
    card's HOLD extends into the silence after it, never past the next card, toward the read
    floor (characters / 15 seconds). Start times are untouched, so sync is exactly as aligned.
    """
    out = []
    _sp = os.path.join(OUT, "vo_script.json")
    if force is not None:
        _force = list(force)
    else:
        _force = [x.lower() for x in ((json.load(open(_sp)).get("caption_split_after") or []) if os.path.exists(_sp) else [])]
    for c in caps:
        if out:
            prev = out[-1]
            if any(prev["text"].lower().rstrip().endswith(f) for f in _force):
                out.append(dict(c))
                continue
            same_line = prev.get("seg") == c.get("seg")
            t = prev["text"].rstrip()
            joined = t + " " + c["text"].lstrip()
            if same_line and not t.endswith((".", "?", "!")) and len(joined) <= max_chars \
                    and not (t.endswith(",") and len(t) >= 24):
                prev["text"] = joined
                prev["end"] = c["end"]
                continue
        out.append(dict(c))
    for i, c in enumerate(out):
        need = len(c["text"]) / 15.0
        nxt = out[i + 1]["start"] - 0.04 if i + 1 < len(out) else c["end"] + 1.0
        if c["end"] - c["start"] < need:
            c["end"] = round(max(c["end"], min(nxt, c["start"] + need)), 3)
    return out



_SPLIT_BAD_END = {"a", "an", "the", "and", "or", "of", "to", "in", "on", "at", "for", "from", "with", "by",
                  "as", "that", "its", "his", "her", "their", "is", "was", "are", "who", "whether", "more",
                  "than", "conservative", "competing", "says", "discount", "include", "lists", "up", "about", "across", "it", "puts", "sixty-six", "hundred", "thirteen", "nearly", "ten", "million", "never"}
_SPLIT_GOOD_START = {"and", "but", "so", "because", "while", "whether", "which", "who", "a", "with", "in",
                     "on", "at", "for", "from", "are", "more", "still"}


def apply_fixups(text, fix):
    """Apply a caption_fixups map to one string, LONGEST KEY FIRST, with the same alnum
    boundary _apply_caption_fixups and caption_spelling_check use.

    Machine pass 2026-10-22. The card builder walked the map in dict order, so with both
    "A I" and "A I driven" declared, "A I" fired first and the longer key never matched.
    The 10-22 film shipped "AI driven" while its own map said "AI-driven", and
    caption_spelling_check passed it, because the spelled key was gone by then. One
    ordering rule for every place a fixup is applied."""
    for k, v in sorted(fix.items(), key=lambda kv: -len(kv[0])):
        text = re.sub(r"(?<![A-Za-z0-9])" + re.escape(k) + r"(?![A-Za-z0-9])",
                      lambda m, r=v: (r[:1].upper() + r[1:]) if (m.group(0)[:1].isupper() and r[:1].islower()) else r,
                      text, flags=re.I)
    return text


def _split_words(ws, fix, force, quotes, max_chars=68):
    """One card if it fits, else the best clause split, recursively (2026-10-08: a 180
    character sentence has no two-way split with both halves under the limit, and the old
    fall-through drew the whole sentence as ONE card of four tiny rows). `ws` is a list of
    {"w": token} dicts; only the token text is read, so the script stage can run it on the
    script's own words before any synth (machine pass 2026-10-29, cards_for_script)."""
    def show(part):
        return apply_fixups(" ".join(x["w"] for x in part), fix)

    def inside_fix(part, k):
        left = " ".join(x["w"] for x in part[:k]).lower()
        right = " ".join(x["w"] for x in part[k:]).lower()
        whole = (left + " " + right)
        for ph in list(fix) + list(quotes):     # never split a card inside a fixup or a quote
            ph = ph.lower()
            for m in re.finditer(re.escape(ph), whole):
                if m.start() < len(left) < m.end():
                    return True
        return False

    def split_unit(part, depth=0):
        full = show(part)
        if len(full) <= max_chars and not any(f in full.lower() for f in force):
            return [part]
        best, cost = None, 1e9
        for strict in (True, False):
            for k in range(2, len(part) - 1):
                a, b = show(part[:k]), show(part[k:])
                _forced = any(a.lower().endswith(f) for f in force)
                if inside_fix(part, k):
                    continue
                if strict and not _forced and (len(a) > max_chars or len(b) > max_chars):
                    continue
                last = part[k - 1]["w"].lower().strip(",.?!")
                c = abs(len(a) - len(b)) * 0.5
                if not strict:
                    c += 0.8 * (max(0, len(a) - max_chars) + max(0, len(b) - max_chars))
                if part[k - 1]["w"].endswith((",", ".", "?")):
                    c -= 40
                if part[k]["w"].lower() in _SPLIT_GOOD_START:
                    c -= 12
                if last in _SPLIT_BAD_END or (last.endswith("'s") and last not in ("it's", "that's", "what's", "there's", "here's", "let's")):
                    c += 60
                if any(show(part[:k]).lower().endswith(f) for f in force):
                    c -= 500
                if c < cost:
                    best, cost = k, c
            if best is not None:
                break
        if best is None or depth > 4:
            return [part]
        return split_unit(part[:best], depth + 1) + split_unit(part[best:], depth + 1)

    return split_unit(ws)


def cards_for_script(script, max_chars=68):
    """[(line idx, card text)] as build_scenes will cut them, from vo_script.json alone.

    Machine pass 2026-10-29 (caption-row-figure-phrase). The 10-29 line "about 14.5% under the
    $10.82 reference price" had no row break that did not end on a figure or a dangling word,
    which caption_render_check found only after the synth, the alignment and the build, and
    the fix cost a re-synth. The card builder reads only the words' TEXT (timings only stamp
    the result), and the aligned words are the script's own tokens, so the same cards can be
    cut at the script stage: one per sentence, split at the same clause boundaries, with the
    same caption_fixups, caption_split_after and caption_quotes, then rejoined by the same
    _merge_by_sense (a forced phrase can split a sentence into pieces the merge puts back)."""
    fix = script.get("caption_fixups") or {}
    force = [x.lower() for x in (script.get("caption_split_after") or [])]
    quotes = [x.strip().strip('"') for x in (script.get("caption_quotes") or [])
              if isinstance(x, str) and x.strip().strip('"')]
    cards = []
    for n, line in enumerate(script.get("lines") or []):
        units, cur = [], []
        for tok in str(line.get("text") or "").split():
            cur.append({"w": tok})
            if tok.endswith((".", "?", "!")):
                units.append(cur)
                cur = []
        if cur:
            units.append(cur)
        for unit in units:
            for p in _split_words(unit, fix, force, quotes, max_chars):
                # timings are placeholders: the merge reads only seg and text, and the hold
                # pass after it only stretches end times, which this never reports
                t = float(len(cards))
                cards.append({"text": apply_fixups(" ".join(x["w"] for x in p), fix),
                              "start": t, "end": t + 1.0, "seg": n, "idx": line.get("idx")})
    return [(c["idx"], c["text"]) for c in _merge_by_sense(cards, max_chars, force)]


def _cards_from_words(caps, max_chars=68):
    """Rebuild each spoken line as one card, or two split at the best clause boundary
    (2026-10-03, panel finding: aligner chunk edges tore "conservative / pollster" and left
    "said it should have." as an orphan). Times come from the forced-alignment WORDS, never
    from proportion. Display text is the spoken half with the caption fixups applied, and no
    split may fall inside a fixup phrase. Sentences inside one line are cards of their own, so
    the button's second sentence arrives on its word, not two seconds early."""
    wpath = os.path.join(OUT, "audio", "words.json")
    if not os.path.exists(wpath):
        return caps
    words = json.load(open(wpath)).get("words") or []
    by_seg = {}
    for w in words:
        by_seg.setdefault(w.get("seg"), []).append(w)
    fix = {}
    force = []
    sp = os.path.join(OUT, "vo_script.json")
    if os.path.exists(sp):
        _vs = json.load(open(sp))
        fix = _vs.get("caption_fixups", {}) or {}
        # a run may name a phrase a card MUST break after (2026-10-05: a 130-character sentence
        # whose only clause boundary sat past the 68-character half limit)
        force = [x.lower() for x in (_vs.get("caption_split_after") or [])]
    quotes = caption_quotes()
    show = lambda ws: apply_fixups(" ".join(x["w"] for x in ws), fix)
    split_unit = lambda ws: _split_words(ws, fix, force, quotes, max_chars)
    out = []
    units = []
    for seg in sorted(k for k in by_seg if k is not None):
        cur = []
        for w in by_seg[seg]:
            cur.append(w)
            if w["w"].endswith((".", "?", "!")):
                units.append((seg, cur)); cur = []
        if cur:
            units.append((seg, cur))
    for seg, ws in units:
        for piece in split_unit(ws):
            out.append({"text": show(piece), "start": piece[0]["s"], "end": piece[-1]["e"], "seg": seg})
    return out

def caption_quotes(out_dir=None):
    """The `caption_quotes` list from vo_script.json: spoken phrases that are a source's own words."""
    sp = os.path.join(out_dir or OUT, "vo_script.json")
    if not os.path.exists(sp):
        return []
    q = json.load(open(sp)).get("caption_quotes") or []
    return [x.strip().strip('"') for x in q if isinstance(x, str) and x.strip().strip('"')]


def _apply_caption_quotes(caps, quotes):
    """Burn straight double quotes around each declared spoken quote (machine pass 2026-10-26).

    WHY. On 10-26 the VO read a candidate's words verbatim ("I'm a big believer in data
    centers") and the card showed them bare, so they read as the narrator's opinion; the editor
    flagged it and there was no way to declare it short of hand-editing the built props, which
    the next build_scenes run would throw away. vo_script.json may now carry `caption_quotes`, a
    list of phrases as they appear on the card (after caption_fixups), and each is wrapped in
    straight quotes where it is spoken. Matching is case-insensitive on alphanumeric boundaries,
    the first occurrence per card, and a phrase already in quotes is left alone. A phrase that
    the card splitter still had to break across two cards gets its opening mark on the first and
    its closing mark on the second. A declared phrase that is never found is reported, never
    silently dropped."""
    if not quotes:
        return caps, []
    missing = []
    for q in sorted(quotes, key=len, reverse=True):
        pat = re.compile(r"(?<![A-Za-z0-9\"])" + re.escape(q) + r"(?![A-Za-z0-9\"])", re.I)
        found = any(('"' + q.lower() + '"') in c["text"].lower() for c in caps)
        for c in caps:
            m = pat.search(c["text"])
            if m:
                _rest = c["text"][m.end():]
                _pun = _rest[:1] if _rest[:1] in (".", ",") else ""
                c["text"] = c["text"][:m.start()] + '"' + m.group(0) + _pun + '"' + _rest[len(_pun):]
                found = True
        if not found:
            toks = q.split()
            for a, b in zip(caps, caps[1:]):
                for cut in range(1, len(toks)):
                    head, tail = " ".join(toks[:cut]), " ".join(toks[cut:])
                    at, bt = a["text"].rstrip(), b["text"].lstrip()
                    if (at.lower().endswith(head.lower()) and bt.lower().startswith(tail.lower())
                            and (len(bt) == len(tail) or not bt[len(tail)].isalnum())):
                        a["text"] = at[:len(at) - len(head)] + '"' + at[len(at) - len(head):]
                        _rest = bt[len(tail):]
                        _pun = _rest[:1] if _rest[:1] in (".", ",") else ""
                        b["text"] = bt[:len(tail)] + _pun + '"' + _rest[len(_pun):]
                        found = True
                        break
                if found:
                    break
        if not found:
            missing.append(q)
    return caps, missing


def _rebalance_cues(caps):
    """Never break a caption between a number and its unit, or inside a proper noun.

    ADDED 2026-08-02 after a panel judge caught both failure modes in one film. Forced
    alignment chunks cues by width, which is correct for timing and blind to sense, so it
    produced "70 ash layers out of 8" / "tubes, a record they call virtually" (a number torn
    off its unit) and "It's confident about Katmai, Fisher" / "Caldera and Emmons Lake,
    because" (a two-word proper noun split across cards). Both read as errors to a viewer,
    because the eye finishes the line before the next one arrives.

    The fix is a MERGE, never a re-time: when a cue ends on a dangling token, it absorbs the
    next cue and takes its end time. Timing stays exactly as aligned, so caption sync is
    untouched; only the grouping changes. Merging is capped so a cue can't grow past what
    fits on two lines at phone size.
    """
    DANGLING = ("of", "out of", "the", "a", "an", "to", "in", "on", "and", "or", "for", "usda's",
                "at", "by", "with", "from", "into", "than", "as", "is", "was", "which",
                "you", "it", "they", "we", "that", "this", "has", "have", "had", "be",
                # NUMBER WORDS, added 2026-08-09. The digit guard below cannot see these, and
                # the VO script spells every number out for the synth, so a panel judge found
                # "obligated about six" / "million dollars" split across two cards. A spelled
                # number is exactly as torn from its unit as a numeral is.
                # THE TEENS WERE MISSING, and "point" with them (2026-09-19). All three panel
                # judges independently hard-failed the same two frames. The cue stream read
                # "Eighteen megawatts, fifteen" / "sixty six customers, no wire out." for three
                # seconds, so a muted viewer saw a co-op with SIXTY SIX customers when it has
                # 1,566; and "About eighty percent hydro, from two creeks. Ten point" / "eight
                # megawatts of diesel behind it.", which contradicted the 10.8 MW DIESEL plate in
                # its own frame. Both are one gap: this list jumps twelve to twenty, so every
                # teen fell through, and "point" is the decimal joint and was never here at all.
                "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
                "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
                "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty", "sixty", "seventy",
                "eighty", "ninety", "hundred", "thousand", "million", "billion", "point")
    MAXLEN = 68
    # ORPHAN TAILS, added 2026-08-04. The forward-merge above only fires when the CURRENT
    # cue ends badly, so it never caught a cue whose NEXT cue is a stub. This film shipped
    # "Nobody has mapped the days you" / "can." and "It works, and Alaska barely uses" /
    # "it." -- both of the piece's punchlines alone on a card, which reads as a stutter and
    # throws the line away. A tail of one or two short words is never its own caption.
    ORPHAN_WORDS, ORPHAN_CHARS = 2, 15
    NUMBER_WORDS = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
                    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
                    "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty",
                    "sixty", "seventy", "eighty", "ninety", "hundred", "thousand", "million",
                    "billion", "point"}
    caps = _resplit_bad_breaks(caps, set(DANGLING), NUMBER_WORDS)
    out = []
    i = 0
    while i < len(caps):
        cur = dict(caps[i])
        while i + 1 < len(caps):
            t = cur["text"].rstrip()
            last = t.split()[-1] if t.split() else ""
            nxt = caps[i + 1]["text"].strip()
            first = nxt.split()[0] if nxt.split() else ""
            # NEVER merge across a full stop or across a VO line: a caption that spans two
            # sentences reads as one run-on, and one that spans two lines desyncs from the
            # shot boundary, which is anchored to the line start. Widening DANGLING without
            # this guard produced "It works, and Alaska barely uses it. NSF says Alaska lacks"
            # in one pass -- two sentences from two different lines on a single card.
            if cur.get("seg") != caps[i + 1].get("seg") or t.endswith((".", "!", "?")):
                break
            bad = (
                last.lower().strip(",.") in DANGLING            # dangling function word
                or last.rstrip(",.").isdigit()                  # a number torn from its unit
                # a proper noun split across cards: "... Fisher" / "Caldera ..."
                or (last.rstrip(",").istitle() and first.istitle() and not last.endswith("."))
                # the next cue is an orphan tail, e.g. "can." or "it."
                or (len(nxt.split()) <= ORPHAN_WORDS and len(nxt) <= ORPHAN_CHARS)
                # A CARD NEVER OPENS ON PUNCTUATION (2026-09-19). Two judges read a cue that
                # was literally ", nine months." on screen for 1.98 seconds. Whatever the
                # width arithmetic wants, a leading comma is a rendering error to anyone
                # watching, so the fragment always goes back onto the card it broke off.
                or nxt[:1] in ",;:."
            )
            # an orphan tail gets a longer leash than a normal merge: a stub alone on a
            # card is a worse defect than a cue the renderer has to set on two lines, and
            # the renderer now wraps and auto-fits rather than overflowing its own bar.
            # A NUMBER AND ITS UNIT GET A LONGER LEASH, same reasoning as the orphan tail:
            # "obligated about six" / "million dollars" reads as an error to a viewer, because
            # the eye finishes the card before the next one arrives, and a slightly wide card
            # is a far smaller defect than a severed figure. The renderer wraps and auto-fits.
            _numtail = last.lower().strip(",.") in NUMBER_WORDS
            if len(nxt.split()) <= ORPHAN_WORDS and len(nxt) <= ORPHAN_CHARS:
                limit = 74
            elif _numtail:
                # 78 rather than higher ON PURPOSE. A number-unit merge is worth a slightly wide
                # card, and it is NOT worth a 97-character one. KNOWN LIMIT, logged rather than
                # papered over: on this run "obligated about six" / "million dollars" still splits,
                # because the VO line is 19 words and every width-based split point in it lands
                # badly. The real fix is chunking by SENSE rather than by width, which is a
                # bigger change than a delivery run should make.
                limit = 78
            else:
                limit = MAXLEN
            if not bad or len(t) + 1 + len(nxt) > limit:
                break
            cur["text"] = t + " " + nxt
            cur["end"] = caps[i + 1]["end"]
            i += 1
        out.append(cur)
        i += 1
    return out



# ---------------------------------------------------------------- end credits
# THE ATTRIBUTION RIDES IN THE PICTURE (2026-08-09, owner's request).
#
# The music is CC BY 4.0 and the licence requires attribution wherever the work is
# distributed. The sources are what make the film's claims checkable. Both were being pasted
# into a LinkedIn first comment by hand every run, which put them on exactly one of the
# surfaces the video reaches: a file on TikTok, embedded on the site, or forwarded to anyone
# carried neither. A judge raised the missing credit as a hard blocker and was right.
#
# So the credits are DERIVED HERE, from the same files the rest of the run is checked
# against, and rendered by lib/EndCredits.tsx. Nothing is typed per run, so the card cannot
# drift from the record, and scripts/credits_check.py fails the run if it ever does.
# THE CREDITS DWELL IS A FLOOR, NOT A BUDGET (owner rule, 2026-08-12):
# "for the final scene that flashes the credits and sources and whatnot, leave that on screen
# for 10 seconds so ppl can actually read that stuff."
#
# It had drifted to 4.6s, and I am the one who cut it there, to claw back runtime after a
# slower VO take pushed the film past its ceiling. That was the wrong place to take the time
# from: the card carries the source list and the CC BY 4.0 music attribution, and attribution
# nobody can read is not attribution. Four and a half seconds is a flash, not a credit.
#
# This number may go UP for a longer card. It may not go down. scripts/credits_check.py
# enforces the floor against the DELIVERED BYTES, so editing this constant alone cannot
# defeat it, and neither can a run that decides it needs the seconds back.
CREDITS_MIN_S = 10.0
# The floor is 10s of READABLE body, not 10s of card. lib/EndCredits runs two fades: the body
# (site, sources, licence) clears 46 frames before the end and starts fading 12 before that,
# then the mark holds alone and fades last, so the film signs off on the logo. At a flat 10s
# card that left about 7.8s of legible source list, which is not what was asked for. The tail
# is added ON TOP of the floor so the readable window is the full ten seconds.
CREDITS_TAIL_S = 2.3          # EndCredits: 0.3 fade-in + 0.4 body-out + 1.6 mark sign-off
CREDITS_S = CREDITS_MIN_S + CREDITS_TAIL_S
CREDITS_SRC_MAX = 36          # source-line ceiling, px (historical default 22)
CREDITS_MUSIC_MAX = 34        # licence-line ceiling, px (historical default 32)

# AN OUTLET IS CREDITED BY ITS NAME, NOT ITS HOSTNAME (2026-11-18 machine pass). The 11-18
# card read NEWSMINER.COM, ALASKASNEWSSOURCE.COM and ADN.COM, a list of domains rather than
# the newsrooms that reported the story. These are the Alaska outlets the Dispatch cites
# most; a host not listed here still falls back to its bare hostname. Keys are lowercase
# hosts with any leading www. removed.
_HOST_NAMES = {
    "frontiersin.org": "FRONTIERS IN ECOLOGY AND EVOLUTION",
    "adfg.alaska.gov": "ALASKA DEPARTMENT OF FISH AND GAME",
    "geomorphic.ai": "GEOMORPHIC AI",
    "miningnewsnorth.com": "NORTH OF 60 MINING NEWS",
    "saildrone.com": "SAILDRONE",
    "seapowermagazine.org": "SEAPOWER MAGAZINE",
    "oceannews.com": "OCEAN NEWS AND TECHNOLOGY",
    "kucb.org": "KUCB",
    "alaskanews.com": "ALASKANEWS",
    "cnfaic.org": "CHUGACH AVALANCHE CENTER",
    "issw2026.com": "ISSW 2026",
    "arc.lib.montana.edu": "MONTANA STATE UNIVERSITY LIBRARY",
    "newsminer.com": "FAIRBANKS DAILY NEWS-MINER",
    "nature.com": "NATURE CLIMATE CHANGE",
    "phys.org": "TU GRAZ VIA PHYS.ORG",
    "tugraz.at": "TU GRAZ",
    "figshare.com": "FIGSHARE",
    "en.wikipedia.org": "WIKIPEDIA",
    "alaskasnewssource.com": "ALASKA'S NEWS SOURCE",
    "adn.com": "ANCHORAGE DAILY NEWS",
    "alaskapublic.org": "ALASKA PUBLIC MEDIA",
    "alaskabeacon.com": "ALASKA BEACON",
    # KTOO republishes Alaska Beacon stories; credit the newsroom that reported it (2026-11-25, OCR also misread KTOO.ORG).
    "ktoo.org": "ALASKA BEACON",
    "mustreadalaska.com": "MUST READ ALASKA",
    "prnewswire.com": "PR NEWSWIRE",
    "aidea.org": "AIDEA",
    "statnews.com": "STAT",
    "cms.gov": "CMS",
    "rapidai.com": "RAPIDAI",
    "mdpi.com": "REMOTE SENSING",
    "api.openalex.org": "OPENALEX",
    "openalex.org": "OPENALEX",
    "gi.alaska.edu": "ALASKA SCIENCE FORUM",
}


# AN OUTLET NAMED ON SCREEN IS AN OUTLET THE CREDITS NAME (machine pass 2026-11-25). The 11-25
# film attributed a plate "DNR, PER MAT-SU SENTINEL" while its end card read ANCHORAGE DAILY NEWS
# for that source, because the URL was adn.com and the label came from the host. sources.json
# already said whose reporting it was ("Mat-Su Sentinel via ADN, Amy Bushatz"). So the credit
# reads the film's own "PER <OUTLET>" attributions, and a source whose outlet names one of them
# before any " via " is credited under that name. A source may also carry `credit`, an explicit
# label, which wins over both. credits_check fails an on-screen outlet the card still omits.
_PER_RE = re.compile(r"(?<![A-Za-z])PER\s+((?:[A-Z][A-Z0-9'\u2019&.\-]*)(?:[ ]+[A-Z][A-Z0-9'\u2019&.\-]*){0,5})")


def per_outlets(src_text):
    """The names a film attributes on screen with "PER <NAME>", upper case, a leading THE and
    any " VIA ..." relay dropped, in first-seen order. Units ("PER ACRE") come back too; the
    callers only act on names that match a source's outlet."""
    body = re.sub(r"/\*.*?\*/", " ", src_text or "", flags=re.S)
    body = re.sub(r"^\s*//.*$", " ", body, flags=re.M)
    out = []
    for m in _PER_RE.finditer(body):
        name = re.split(r"\s+VIA\s+", m.group(1))[0].strip(" '\u2019.-")
        name = re.sub(r"^THE\s+", "", name)
        if len(name) >= 2 and name not in out:
            out.append(name)
    return out


def outlet_credited(name, labels):
    """True when a credit label carries the on-screen name: equal, contained, or its initials
    (PER ADN against ANCHORAGE DAILY NEWS, PER THE NEWS-MINER against FAIRBANKS DAILY NEWS-MINER)."""
    n = name.upper()
    for lab in labels:
        u = lab.upper()
        words = [w for w in re.split(r"[\s\-]+", re.sub(r"'S\b", "", u)) if w]
        if n == u or re.search(r"(?<![A-Z0-9])" + re.escape(n) + r"(?![A-Z0-9])", u) \
                or n == "".join(w[0] for w in words):
            return True
    return False


def outlet_names(name, outlet):
    """True when a sources.json `outlet` string LEADS with this on-screen outlet as its reporter:
    the text before any " via ", split on "/" and ";", each part's opening words ("Mat-Su Sentinel
    via ADN", "KTOO / Alaska Public Media"). A name inside the prose ("peer-reviewed paper",
    "Yahoo News (ADN copy)") is not the reporter."""
    reporter = re.split(r"\s+via\s+", outlet or "", flags=re.I)[0].lower()
    n = re.escape(name.lower())
    return any(re.match(r"(?:the\s+)?" + n + r"(?![a-z0-9])", part.strip())
               for part in re.split(r"[/;]", reporter))


def _episode_text():
    try:
        from caption_band_check import default_targets
        targets = default_targets()
        return open(targets[0]).read() if targets else ""
    except Exception:
        return ""


def _source_labels(srcs, on_screen=()):
    """Group sources.json into lines a person can read off a phone in six seconds.

    One label per URL produced junk: the aggregate award query rendered as "API.NSF.GOV",
    the human-readable award page duplicated an id already listed, and eight near-identical
    rows pushed real sources off the card behind an "AND 4 MORE". Grouping by KIND is what a
    credit roll actually wants: every NSF award on one line, every indexed paper on the next.
    """
    awards, papers, dois, other, seen = [], [], [], [], set()
    hosts = [_host_label((e.get("url") or "").strip()) for e in srcs]
    for e in srcs:
        url = (e.get("url") or "").strip()
        m = re.search(r"/awards/(\d+)\.json", url) or re.search(r"AWD_ID=(\d+)", url)
        # AN AWARD CITED BY KEYWORD IS STILL AN AWARD (2026-08-13). The companion award's only
        # stable URL is an aggregate keyword query, so it fell through to the `awards.json?keyword`
        # skip below and its id never reached the card. The end card then read "NSF AWARDS
        # 2626692" -- plural, one number -- while the companion award's $225,000 was on screen
        # in the film. Two judges caught it. The id is in the source TITLE, so read it there.
        if not m:
            m = re.search(r"\bAwards?\s+(\d{7,})", e.get("title") or "")
        if m:
            if m.group(1) not in awards:
                awards.append(m.group(1))
            continue
        m = re.search(r"pubmed\.ncbi\.nlm\.nih\.gov/(\d+)", url)
        if m:
            if m.group(1) not in papers:
                papers.append(m.group(1))
            continue
        # A DOI IS THE CITATION, NOT ITS RESOLVER (2026-10-02). A paper cited by doi.org rendered
        # as "DOI.ORG" on the end card, which names the redirect service and not the paper, so a
        # viewer could not find it. The identifier itself is what a credit roll should carry.
        m = re.search(r"doi\.org/(10\.\d{4,9}/[^\s?#]+)", url)
        if m:
            if m.group(1) not in dois:
                dois.append(m.group(1))
            continue
        named = next((n for n in on_screen if outlet_names(n, e.get("outlet"))), None)
        if named and outlet_credited(named, hosts):
            named = None          # already on the card under its full name (PER ADN, adn.com)
        if (e.get("credit") or "").strip():
            lab = e["credit"].strip().upper()
        elif "awards.json?keyword" in url:
            continue          # the aggregate query behind the total, already implied by the ids
        elif named:
            lab = named
        elif "eutils.ncbi" in url or "esearch.fcgi" in url:
            lab = "PUBMED QUERY"
        elif "dggs.alaska.gov" in url:
            lab = "ALASKA DGGS"
        elif "epscor" in url:
            lab = "NSF EPSCOR"
        elif "muni.org" in url:
            lab = "MUNI.ORG AO 2026-108 AND 108(S)"
        elif "fisheries.noaa.gov" in url:
            lab = "NOAA FISHERIES"      # FISHERIES.NOAA.GOV failed rendered OCR at credit size (2026-11-10)
        elif "federalregister.gov" in url:
            lab = "FEDERAL REGISTER"    # the public-inspection host is long and reads as a URL, not a source
        elif "eos.org" in url:
            lab = "AGU EOS HIGHLIGHT"   # EOS.ORG defeats the rendered OCR at credit size (2026-11-08)
        else:
            lab = _host_label(url)
        if lab and lab not in seen:
            seen.add(lab)
            other.append(lab)

    labels = []
    if awards:
        labels.append(("NSF AWARDS " if len(awards) > 1 else "NSF AWARD ") + ", ".join(awards))
    if papers:
        labels.append(("PUBMED " if len(papers) > 1 else "PUBMED ") + ", ".join(papers))
    if dois:
        labels.append("DOI " + ", ".join(d.upper() for d in dois))
    labels.extend(other)
    return labels


def _host_label(url):
    host = re.sub(r"^www\.", "", urlparse(url).netloc).lower()
    return _HOST_NAMES.get(host) or host.upper()


def _credits():
    """Build the credits block, or return None and say why. Never invents a credit."""
    try:
        music = json.load(open(os.path.join(OUT, "music_credit.json"))).get("credit", "").strip()
    except Exception:
        music = ""
    try:
        srcs = json.load(open(os.path.join(OUT, "sources.json"))).get("sources", [])
    except Exception:
        srcs = []
    # THE LEDGER AND THE END CARD ARE TWO DIFFERENT OBLIGATIONS (2026-08-13, round 8).
    # sources.json must account for EVERY claim in claims.json, so the accuracy record is
    # auditable and a removal cannot pass silently -- three judges docked the film for a
    # ledger that skipped s6 and carried no entry for c14 or c21. The END CARD has the
    # opposite duty: it may only cite sources for claims the film actually MAKES, and a
    # previous panel specifically credited it for not listing the two dropped ones. Those
    # requirements only conflict if one file serves both, so entries carry `used_in_film`
    # and the card reads the subset. Absent means true, so an entry cannot vanish from the
    # card by omission.
    srcs = [s for s in srcs if s.get("used_in_film", True)]
    labels = _source_labels(srcs, per_outlets(_episode_text()))
    # A BARE HOSTNAME ON THE CARD IS A WARNING BEFORE THE RENDER (machine pass 2026-11-25, queue
    # credits-host-ocr): 11-25's KTOO.ORG failed credits_check's rendered OCR after the mux, a
    # render too late. Name the outlet in _HOST_NAMES or give the source a `credit` label.
    for lab in labels:
        if re.fullmatch(r"[A-Z0-9\-]+(\.[A-Z0-9\-]+)+", lab):
            print(f"build_scenes: WARN the credits name {lab} by its hostname. Add it to _HOST_NAMES "
                  f"or set `credit` on its sources.json entry, so the card names the newsroom and "
                  f"the rendered OCR reads a word, not a URL.")
    if not music:
        print("build_scenes: NO MUSIC CREDIT. out/dispatch/music_credit.json has no `credit`.")
        return None
    if not labels:
        print("build_scenes: NO SOURCE LABELS. out/dispatch/sources.json produced none.")
        return None
    # six lines is what fits above the licence strap at a size a phone can read
    if len(labels) > 6:
        labels = labels[:5] + [f"AND {len(labels) - 5} MORE AT ALASKAAIHQ.COM"]
    # CREDITS TYPE SIZED FOR A PHONE (2026-11-13 machine pass). All three 11-13 judges, and
    # seats on 10-31 and 11-12, called the source lines unreadable at phone size: they were
    # capped at 22px, about 5px tall in a 270px feed thumbnail. These ceilings ride in the data
    # so every new episode gets them without a prop; lib/EndCredits.tsx still fits each line
    # to the safe width, and credits_check.py measures and OCRs the rows at these sizes.
    return {"music": music, "sources": labels, "site": "alaskaaihq.com",
            "srcMax": CREDITS_SRC_MAX, "musicMax": CREDITS_MUSIC_MAX,
            "seconds": CREDITS_S, "frames": round(CREDITS_S * FPS)}


def main():
    lines = json.load(open(os.path.join(OUT, "vo_lines.json")))["lines"]
    # FIXUPS RUN LAST, NOT FIRST (2026-08-12). They used to run only on the way IN, and
    # _rebalance_cues re-splits cues from the word timings, which rebuilds cue text and
    # throws the corrected spellings away. So the map was applied, discarded, and the
    # respelling reached the props anyway: this run built "the A I three Action Institute"
    # onto the screen with a caption_fixups map sitting right there declaring AI3.
    # caption_spelling_check reads the BUILT PROPS, so it caught it, and its advice
    # ("re-run build_scenes.py") could never help, because re-running reproduced it exactly.
    # Apply on the way in AND on the way out; the inbound pass still helps rebalance split
    # on corrected text.
    caps = _rebalance_cues(_apply_caption_fixups(json.load(open(os.path.join(OUT, "captions.json")))))
    caps = _merge_by_sense(_cards_from_words(_apply_caption_fixups(caps)))
    caps, _missing_quotes = _apply_caption_quotes(caps, caption_quotes())
    if _missing_quotes:
        raise SystemExit("build_scenes: caption_quotes not found on any card (write each phrase as "
                         "the card shows it, after caption_fixups): " + "; ".join(_missing_quotes))
    start = {L["idx"]: L["start"] for L in lines}
    last_end = max(L["end"] for L in lines)
    # A board may ask for a longer hold on its final frame (tail_s), so a loop-closing question can be read.
    try:
        _tail = float(json.load(open(os.path.join(OUT, "storyboard.json"))).get("tail_s", TAIL))
    except (OSError, ValueError, TypeError):
        _tail = TAIL
    total_s = last_end + max(TAIL, min(_tail, 2.5))
    total_f = round(total_s * FPS)

    board = json.load(open(os.path.join(OUT, "storyboard.json")))
    try:
        bounds = [round(t * FPS) for t in scene_start_times(board, start)]
    except ValueError as exc:
        raise SystemExit(f"build_scenes: {exc}")
    scenes = []
    for i, b in enumerate(bounds):
        end = bounds[i + 1] if i + 1 < len(bounds) else total_f
        scenes.append({"from": b, "dur": end - b})

    # THE VO LINE START TABLE, and it is not a convenience (2026-08-02).
    # Scenes used to hardcode beat times as ABSOLUTE seconds copied off the storyboard. That
    # silently rots the moment the VO is re-synthesized, because a new take shifts every line
    # start by a different amount (this run: up to 1.8s of drift between the archived board and
    # the re-synth). The picture then plays against words it was not cut to, and no gate catches
    # it because the scene BOUNDARIES are still correct. Shipping the line table lets a scene
    # anchor each beat to the VO LINE IT BELONGS TO, so the film re-times itself with the voice.
    # the credits tail sits AFTER the story, so it lengthens the film without touching the
    # VO seconds band, which governs the spoken read and not the runtime. That separation is
    # what makes the 10s credits floor safe: a longer card costs the story nothing, and a
    # run that finds itself over the runtime ceiling takes the time out of the SCRIPT, never
    # out of the card people are supposed to read.
    cred = _credits()
    if cred:
        total_f += cred["frames"]
    _cap = delivered_max_seconds()
    if _cap is not None and total_f > math.floor(_cap * FPS):
        _cred_s = (cred or {}).get("frames", 0) / FPS
        _room = _cap - _cred_s - max(TAIL, min(_tail, 2.5))
        raise SystemExit(
            f"build_scenes: the delivered film would run {total_f / FPS:.2f}s "
            f"(voice {last_end:.2f}s + tail + credits {_cred_s:.1f}s), over the "
            f"{_cap:g}s ceiling in config/state.yaml. The credits floor may not go down and the read "
            f"may not be sped up: TRIM THE SCRIPT so the last word lands by {_room:.1f}s, re-synth, "
            f"then run this again.")

    # THE CAPTION CONTRACT IS {t, d, text} AND IT IS NOT THE SHAPE captions.json USES
    # (2026-08-12, found by a panel judge, not by any gate).
    #
    # captions.json is the forced-alignment output and speaks in {start, end}. Every caption
    # component this engine has ever had reads {t, d} — Ep0812's is
    #     cues.find((c) => t >= c.t && t < c.t + c.d)
    # Handed a {start, end} cue, c.t is undefined, `t >= undefined` is false for every frame,
    # and .find() returns undefined forever. The component's own guard (`if (!cue) return null`)
    # then does exactly what it was written to do and draws nothing. So the film rendered with
    # a completely empty caption band, all 4602 frames of it, and NOTHING objected: the props
    # were valid JSON, the zod schema is only applied to Studio inputs and not to CLI --props,
    # caption_check.py lints the caption TEXT rather than its delivery, and the pixel gates look
    # at the story region. It took three judges reading 57 frames to notice.
    #
    # Convert here, at the boundary, because this is the one place that knows both shapes. Do
    # not "fix" it by teaching the component to accept {start, end} as well: two accepted shapes
    # is how a mismatch hides, and the next component would have to know both too.
    caps = [{"t": round(float(c["start"]), 3),
             "d": round(float(c["end"]) - float(c["start"]), 3),
             "text": c["text"]}
            for c in caps]
    # NO TWO CUES ON ONE FRAME (2026-12-22 panel round 1, editor): alignment can end a cue a few
    # hundredths after the next one starts (8.68 to 12.08 against 12.04). Starts stay exactly as
    # aligned; only the overlapping tail is trimmed to the next start.
    for _a, _b in zip(caps, caps[1:]):
        if _a["t"] + _a["d"] > _b["t"]:
            _a["d"] = round(_b["t"] - _a["t"], 3)
    bad = [c for c in caps if c["d"] <= 0]
    if bad:
        raise SystemExit(f"build_scenes: {len(bad)} caption cue(s) have a non-positive duration "
                         f"and would never display: {bad[:3]}")

    # a card after sentence-ending punctuation starts a sentence (2026-12-11 hard blocker)
    for _a, _b in zip(caps, caps[1:]):
        _at, _bt = str(_a.get("text", "")).rstrip(), str(_b.get("text", ""))
        if _at[-1:] in ".!?" and _bt[:1].islower():
            _b["text"] = _bt[:1].upper() + _bt[1:]
    props = {"captions": caps, "scenes": scenes, "total": total_f,
             "lines": [round(L["start"], 3) for L in sorted(lines, key=lambda x: x["idx"])]}
    # voice-acting data (scripts/vo_envelope.py): per-frame mouth envelope + the
    # vo-director's emphasis accents, for lib/voice.tsx. Optional, additive.
    mt = os.path.join(OUT, "mouth_track.json")
    ac = os.path.join(OUT, "accents.json")
    if os.path.exists(mt):
        props["mouth"] = json.load(open(mt))["values"]
    if os.path.exists(ac):
        props["accents"] = json.load(open(ac))
    if cred:
        props["credits"] = cred
        print(f"credits: {len(cred['sources'])} source label(s), {cred['seconds']}s tail "
              f"-> {cred['sources']}")
    json.dump(props, open(os.path.join(OUT, "episode_props.json"), "w"))
    # shots.json used to survive from the previous episode even after episode_props.json was
    # rebuilt. The quality gate then measured current pixels against yesterday's boundaries and
    # framings, which is a green-or-red result with no relationship to the film being shipped.
    # Derive both artifacts in the same invocation so they cannot drift independently.
    try:
        board = json.load(open(os.path.join(OUT, "storyboard.json")))
        board_shots = board.get("shots") or []
    except Exception as exc:
        raise SystemExit(f"build_scenes: could not read storyboard shots for shots.json ({exc})")
    if len(board_shots) != len(scenes):
        raise SystemExit(f"build_scenes: storyboard has {len(board_shots)} shots but episode props have "
                         f"{len(scenes)} scenes; refusing to write a misleading shots.json")
    # Picture, sound and evidence all consume the conformed beat clock, not
    # duplicated offsets typed into the episode. The board is already voice-bound.
    def _beat_start(b):
        """Accept the documented timed-beat `t` range when legacy `at_s` is absent."""
        if b.get("at_s") is not None:
            return float(b["at_s"])
        raw = str(b.get("t", "0")).lower().replace(" to ", "-")
        match = re.search(r"\d+(?:\.\d+)?", raw)
        if not match:
            raise SystemExit(f"build_scenes: beat {b.get('id')} has no usable at_s or t")
        return float(match.group(0))

    props["beats"] = [{"id": b["id"], "at": _beat_start(b),
                       "label": b["draw"]["annotation"]} for b in board["beats"]]
    # THE CAMERA DOES NOT PUNCTUATE BEATS (owner, 2026-10-03: a whole-frame kick on every beat,
    # one every 2.8 s, was "overstimulating"). A beat kicks the camera only when the board flags
    # it "kick": true, and the board is held to jolt_check's budget here, before a frame renders.
    # lib/camera.ts reads `kicks` and nothing else.
    props["kicks"] = kick_budget(_beat_start(b) for b in board["beats"] if b.get("kick"))
    json.dump(props, open(os.path.join(OUT, "episode_props.json"), "w"))
    gate_shots = []
    for i, (scene, shot) in enumerate(zip(scenes, board_shots), start=1):
        gate_shots.append({"id": shot.get("id") or f"S{i}",
                           "start": scene["from"],
                           "end": scene["from"] + scene["dur"],
                           "framing": shot.get("framing", "")})
    json.dump({"fps": FPS,
               "note": f"Generated by build_scenes.py from {board.get('title', 'current storyboard')} and episode_props scene bounds.",
               "shots": gate_shots}, open(os.path.join(OUT, "shots.json"), "w"), indent=2)
    print(f"total={total_f}f ({total_f / FPS:.2f}s delivered, story {total_s:.2f}s)  mouth={'y' if 'mouth' in props else 'n'} accents={len(props.get('accents', []))}")
    for i, s in enumerate(scenes):
        print(f"  S{i+1}: from={s['from']} dur={s['dur']} ({s['dur']/FPS:.2f}s)")


def _self_test_quotes():
    cases = [
        ([{"text": "I'm a big believer in data centers,"}], ["I'm a big believer in data centers"],
         ['"I\'m a big believer in data centers,"'], []),
        ([{"text": "Taylor said, we need to embrace it."}], ["we need to embrace it"],
         ['Taylor said, "we need to embrace it."'], []),
        ([{"text": "he said, we need"}, {"text": "to embrace it. Then"}], ["we need to embrace it"],
         ['he said, "we need', 'to embrace it." Then'], []),
        ([{"text": '"we need to embrace it" again'}], ["we need to embrace it"],
         ['"we need to embrace it" again'], []),
        ([{"text": "nothing to see"}], ["absent phrase"], ["nothing to see"], ["absent phrase"]),
        ([{"text": "unchanged card"}], [], ["unchanged card"], []),
    ]
    bad = 0
    for caps, quotes, want, want_missing in cases:
        got, missing = _apply_caption_quotes([dict(c) for c in caps], quotes)
        ok = [c["text"] for c in got] == want and missing == want_missing
        bad += not ok
        print(f"  [{'x' if ok else ' '}] {quotes} -> {[c['text'] for c in got]} missing={missing}")
    print("build_scenes caption_quotes self-test:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


if __name__ == "__main__":
    import sys as _sys
    if _sys.argv[1:2] == ["--self-test-quotes"]:
        _sys.exit(_self_test_quotes())
    main()
