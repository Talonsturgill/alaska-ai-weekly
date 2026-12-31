#!/usr/bin/env python3
"""2026-12-30 "Every Bear in a Box": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1230.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1230.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 1 is the p2 Dramatist treatment with the scorer's grafts and fixes. Brack, a cyan faced bounding box, snaps
around a polar bear on a summer Beaufort Sea coast satellite tile, and boxes pop on across plain coast. A pull back
to orbit and back sets up the USGS study, a brass 90 tape won't line up with the new tile's ruler (a different
measure), a fresh tile fills with boxes until every bear is in one and about two in three go grey, an amber cursor
on an analyst's monitor turns every box to face it (the rehook), the authors' upside plays at an even pace, a
blank stopwatch carries the fair case, and the button is one cyan box with a bear beside one empty grey box.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import board_1102 as base  # noqa: E402  (shared helpers only)
import board_1130 as prev  # noqa: E402  (the build() machinery, reused with this film's data)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "dispatch"
LINES = base.LINES

W = lambda w, n=1: (w, n)
BRACK = "Brack, the cyan faced bounding box with thick bracket corners and a face tab with dot eyes and brow bars"
BEAR = "a cream polar bear seen from straight above"
TILE = "a summer Beaufort Sea coast satellite tile of khaki-olive tundra, a sand shore and slate-teal sea, plain featureless texture"
STAT = "100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS"
# Rulings (binding, scorer fixes): 100 percent never on screen without 35 percent, so STAT carries both and the
# NEW IMAGERY plate is up through the button. The 90 tape never moves downward, never stacks with the 35 and shares
# no arrow or axis with it. Empty boxes hold plain coast texture only (no rocks, ice, snow, debris, seals, drones).
# Box scatters are proportion only, never countable, and no numeral other than 100, 35 and 90 is painted (the sites
# plate reads THREE SITES, the date plate OCTOBER 8TH). The cursor checks at an even pace, never zipping. No taffy
# gag, no AlaskaOutline locator, no stamp (the hook plate slides in with a tick). It's a study: TESTED is on screen.
# 'A person checks every box' is the film's own line, the authors' attribution chip only rides the upside line.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", BEAR,
  "is found as the camera drops straight down through a thin cyan scanline onto " + TILE + ", the bear lying on the tundra near the shore, breathing, its long shadow running down-right",
  "calm", "", "the scanline sweeps past and the grid fades", ""),
 (2, 0, W("found"), "snap", BRACK,
  "snaps shut around the bear with an anticipation squeeze and an overshoot, then puffs up proud, its brow bars lifting",
  "proud", "", "the bear's ear flicks", ""),
 (3, 0, W("percent"), "pop", "a scatter of cyan faced boxes",
  "pop on across the tile like popcorn, only about 1 in 3 of them landing around a bear near the tile's edges and the other 2 in 3 on plain coast with no bear inside, each face proud, as a plate slides in with a tick",
  "smug", STAT, "the boxes bob once as they land", ""),
 (4, 1, 0.0, "creak", BEAR,
  "rolls its head up inside Brack and stares flat at the camera while the bearless boxes around it stay cyan and proud, because nobody has looked yet",
  "unimpressed", "", "the bearless boxes blink their dot eyes", ""),
 (6, 2, 0.0, "swoosh", "the camera",
  "rises straight up off the tile through a cloud wisp into orbit, the tile shrinking into the Beaufort Sea coastline under a cyan-lensed SatelliteEye that clicks its shutter, the only scale reveal",
  "focused", "TESTED · SATELLITE + DEEP LEARNING · PER USGS", "the satellite's solar wings tilt and the limb glows", ""),
 (7, 2, W("three"), "ding", "three soft ink rings",
  "bloom one after another along the unlabelled coastline below the satellite, no name on any of them",
  "curious", "THREE SITES · BEAUFORT SEA COAST · PER USGS", "each ring ripples once and holds", ""),
 (9, 2, W("October"), "squeak", BRACK,
  "is back on the tile as the camera drops in, lunges to box the PER USGS chip on the plate, catches itself mid-snap and backs off with an innocent face",
  "innocent", "MARINE MAMMAL SCIENCE · OCTOBER 8TH", "the plate wobbles where Brack nearly boxed it", ""),
 (10, 3, 0.0, "thud", "a brass plate on a graphite bench",
  "lands beside a validation image on a bone light table, its row engraving in as Brack, small and proud, sits on the image's corner",
  "proud", "90% AVERAGE PRECISION · VALIDATION · PLEIADES NEO · PER USGS", "the light table hums and the brass catches a sweep", ""),
 (11, 3, W("different"), "ratchet", BRACK,
  "drags the brass 90 tape sideways toward a new-imagery tile at the table's edge, but the tape's ticks won't line up with the new tile's own ruler, and the tape snaps back into its case while Brack blinks",
  "sheepish", "", "the tape case spins once and settles", ""),
 (13, 4, 0.0, "slam", TILE,
  "slams in fresh over the table like a slide in a projector, bears lying on the tundra and a long empty shore",
  "eager", STAT, "the tile's edge shudders and settles", ""),
 (14, 4, W("box"), "boing", BRACK,
  "spawns sibling boxes off its corners, two of them bonking corners and springing apart, until every bear is inside a box, and the whole field holds one proud lit second",
  "eager", "", "the siblings bob and settle", ""),
 (15, 4, W("two"), "hiss", "the field of boxes",
  "wilts box by box, staggered and uncountable, each empty box dropping its brackets and sagging down onto the coast, until about 1 in 3 stays lit cyan around a bear and the other 2 in 3 lie grey with sheepish faces around plain coast",
  "sheepish", STAT, "each grey box lets out a soft sag", ""),
 (16, 5, 0.0, "swish", "the camera",
  "pulls out off the tile to reveal it on a monitor at an analyst's desk in a dim room, a rust-sleeved hand on a mouse under a warm lamp, and a warm amber cursor sliding in from the screen's edge",
  "tense", "A PERSON CHECKS", "the lamp pool flickers on the mouse", ""),
 (17, 5, W("checks"), "boing", "every box on the screen, grey and cyan",
  "turns its face tab toward the amber cursor at once and holds for a full beat while Brack sweats at the centre",
  "nervous", "", "a bead of sweat drops off Brack's face tab", "rehook: a new actor, the person, turns the number into a job"),
 (18, 6, 0.0, "click", "the amber cursor",
  "clicks the first box at an even pace with a small chip pinned to it, and moves to the next at the same pace",
  "steady", "PER THE AUTHORS", "the hand's index finger presses and lifts", ""),
 (19, 6, W("bears"), "chime", "the checked boxes",
  "flip warm amber where a person finds a bear inside and deflate with a soft pff where they find plain coast, one at a time at an even pace",
  "relieved", "FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS", "the bear inside a warm box lifts its head", ""),
 (20, 7, 0.0, "clunk", "a brass stopwatch with a blank face",
  "drops onto the tile with a clunk, its hand parked inside a slowly rotating dotted pending ring",
  "blank", "THE ABSTRACT DOESN'T SAY", "the stopwatch rocks on its back and stills", ""),
 (21, 7, W("measured"), "tap", BRACK,
  "presses on the stopwatch's glass and its hand doesn't budge, while behind it a few grey boxes slide forward in a line, still waiting for the cursor",
  "uneasy", "", "the waiting boxes shuffle forward a step", ""),
 (22, 8, 0.0, "drone", "one cyan box holding a bear beside one empty grey box",
  "sit side by side in a hard top-down view, the amber cursor resting unclicked between them, the plate still up",
  "proud", STAT, "the cursor's click ring breathes", ""),
 (23, 8, W("Not"), "bloop", BEAR,
  "leans its head into the empty grey box next door, finds nothing, and shrugs at the camera",
  "amused", "", "the grey box sags a little more", ""),
 (24, 8, W("bear", 2), "snap", BRACK,
  "holds the bear as it yawns back into its own box, and the camera pushes straight down into the cyan box to match the cold-open snap and loop",
  "proud", "", "the scanline sweeps across as the loop restarts", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["narration"], 2: ["c-07"], 3: ["c-07", "c-08"], 4: ["c-08"], 6: ["c-01"], 7: ["c-02"], 9: ["c-12"],
             10: ["c-06"], 11: ["c-06"], 13: ["c-07", "c-08"], 14: ["c-07"], 15: ["c-07", "c-08"], 16: ["c-09"],
             17: ["c-09"], 18: ["c-09"], 19: ["c-09"], 20: ["c-09"], 21: ["c-09"], 22: ["c-07", "c-08"], 23: ["c-08"],
             24: ["c-07", "c-08"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "overhead", "summer-coast-tile", "orbital-aerial", "grid-modular", "radial-emanate", "multiplicity-swarm", "", "", "Every bear in a box",
  "Straight down through a cyan scanline onto a summer Beaufort Sea coast satellite tile, a cream polar bear on the tundra, Brack snapping shut around it and puffing up proud, cyan boxes popping on across plain coast, the plate 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS, and the bear rolling its head up to stare flat at the camera"),
 (2, 2, "map-territory", "extreme-wide", "high", "orbit-over-beaufort", "orbital-aerial", "map-territory", "vertical-rise", "landscape-as-subject", "pull-out", "build", "From orbit",
  "The camera rises off the tile into orbit, the tile shrinking into the Beaufort Sea coastline under a cyan-lensed SatelliteEye, TESTED · SATELLITE + DEEP LEARNING · PER USGS, three unlabelled ink rings blooming along the coast, THREE SITES · BEAUFORT SEA COAST · PER USGS, then dropping back to the tile where Brack nearly boxes the PER USGS chip on MARINE MAMMAL SCIENCE · OCTOBER 8TH"),
 (3, 3, "push-detail", "close", "eye", "validation-light-table", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "graphic-match", "match", "A different measure",
  "A graphic match from the tile's edge to a validation image on a bone light table on a graphite bench, a brass plate 90% AVERAGE PRECISION · VALIDATION · PLEIADES NEO · PER USGS, Brack dragging the brass 90 tape sideways toward a new-imagery tile whose own ruler has different ticks, and the tape snapping back into its case"),
 (4, 4, "wide-establish", "wide", "overhead", "summer-coast-tile", "top-down-map", "grid-modular", "assemble-build", "multiplicity-swarm", "mask-wipe", "build", "Two in three",
  "A fresh new-imagery tile slams in over the table, Brack spawning sibling boxes until every bear is in one, one proud lit second, then about 1 in 3 staying lit around a bear and 2 in 3 wilting grey around plain coast, 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS"),
 (5, 5, "alt-vantage", "medium", "eye", "analyst-desk-monitor", "instrument-screen", "hud-instrument-frame", "horizontal-traverse", "instrument-as-subject", "pull-out", "carry", "A person checks",
  "A pull out off the tile to a monitor at an analyst's desk in a dim room, a rust-sleeved hand on a mouse under a warm lamp, an amber cursor sliding in and every box on the screen turning to face it while Brack sweats, A PERSON CHECKS, then the cursor checking box after box at an even pace under PER THE AUTHORS, bear boxes flipping amber and empty ones deflating, FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS"),
 (6, 7, "two-up", "close", "overhead", "summer-coast-tile", "top-down-map", "fullbleed-split", "push-in-only", "single-organic-hero", "carried-element", "match", "Not every box a bear",
  "The amber cursor carries back to the tile, a blank stopwatch drops with its hand parked in a pending ring, THE ABSTRACT DOESN'T SAY, Brack taps it and nothing moves while grey boxes wait in line, then a hard top-down two-up of one cyan box with a bear beside one empty grey box, the cursor unclicked between them, the bear peeking into the empty box and shrugging, and the camera pushing into the cyan box to loop"),
]

AMBIENT = {1: "a thin coastal wind over the tile and a faint scanline hum", 2: "a soft orbital hush and the satellite's servo whir",
           3: "a quiet lab room tone and the light table's hum", 4: "a thin coastal wind over the tile and a faint scanline hum",
           5: "a quiet office room tone and a computer fan", 6: "a thin coastal wind over the tile"}
CENTER = {1: "the headline y440 to 600, the tile full frame, the bear x400 to 680 y860 to 1060 with Brack around it x360 to 720 y820 to 1100 (at least 240 px across, face tab 70 px or more on its top edge), popcorn boxes x80 to 1000 y640 to 1300 never countable, the plate y1200 to 1300",
          2: "orbit indigo above y700, the Earth limb arcing y700 to 820, the coastline below y820 to 1300 with three ink rings at about x300, x540 and x780 along it, the SatelliteEye x380 to 700 y480 to 700 looking down, the plate y1200 to 1300, then the drop back to the tile with Brack at x420 to 660 y800 to 1040 and the date plate y1180 to 1290",
          3: "the graphite bench full frame, the light table x80 to 1000 y620 to 1300, the validation image x140 to 560 y700 to 1100 with Brack small on its corner, the brass plate x120 to 960 y460 to 560, the tape case x560 y1000 with the tape running right toward the new tile x640 to 1000 y720 to 1120 whose ruler runs along its top edge at y720, never below the 90 row",
          4: "the tile full frame, the bears at about x260 y800, x560 y1040 and x820 y760 each in a lit box, the field of boxes x60 to 1020 y600 to 1300, at least 90 px each, the plate y1200 to 1300",
          5: "the dim olive-grey wall, the monitor x100 to 980 y480 to 1060 with the tile on screen and Brack centred at x540 y760, the cursor entering from x980 y700, the mouse and rust-sleeved hand x560 to 900 y1120 to 1320 in the lamp pool, plates y1180 to 1290 above the caption band",
          6: "the tile, the stopwatch x400 to 680 y760 to 1040 with its pending ring, a short line of grey boxes x620 to 1000 y1060 to 1180, the chip y1200 to 1290, then the hard top-down two-up, the cyan box with the bear x120 to 520 y760 to 1160 and the empty grey box x560 to 960 y760 to 1160, the cursor at x540 y1180 between them, the plate y460 to 560"}
HERO = {
 1: ("Brack + TopPolarBear + CoastTile + popcorn boxes + VisionGrid", "primary Brack and the bear 60%, secondary the popcorn boxes 30%, tertiary the tile and scanline 10%"),
 2: ("SatelliteEye + Beaufort coastline from orbit + ink rings", "primary the shrinking tile and coast 60%, secondary the satellite 25%, tertiary the rings 15%"),
 3: ("BrassPlate + TapeMeasure + LightTable + Brack + new-imagery ruler", "primary the tape and the two rulers 60%, secondary the plate 25%, tertiary Brack 15%"),
 4: ("CoastTile + Brack and siblings + three TopPolarBears", "primary the boxes greying 60%, secondary the bears in lit boxes 30%, tertiary the tile 10%"),
 5: ("monitor + MouseCursor + MouseHand + Brack and the boxes on screen + ClaimChip", "primary the boxes turning to the cursor 55%, secondary the hand on the mouse 30%, tertiary the room 15%"),
 6: ("Stopwatch + PendingMark + Brack + empty grey box + TopPolarBear + cursor", "primary the two boxes side by side 60%, secondary the stopwatch 25%, tertiary the cursor 15%"),
}
HITS = {}
PARTS = {1: 44, 2: 40, 3: 38, 4: 52, 5: 46, 6: 44}
KICKS = (13,)
CAMERA = {1: "craneDown+dollyThrough:straight down through the scanline onto the tile and then a slow push on Brack",
          2: "riseWith+craneDown:rises off the tile to orbit and drops back in to the tile",
          3: "truckAcross:a slow truck right following the tape toward the new tile",
          4: "dollyThrough:a slow push into the field as the boxes grey",
          5: "orbitReveal+dollyThrough:pulls back and swings off the tile to reveal the monitor on the desk and then pushes slowly on the screen as the boxes turn",
          6: "riseWith+dollyThrough:a short rise from the stopwatch to the hard top-down two-up and then a push straight down into the cyan box"}

PALETTE = ("A summer Beaufort Sea coast in khaki-olive tundra #A3A05E (shade #7C7A42), sand shore #D8C7A0 and slate-teal sea #2E5E63, the hero Brack in cyan #39D7E6 (highlight #A6F2F8, shade #1A96A6) "
           "that wilts to off-grey #8E9399, a cream polar bear #F3EAD3, orbit indigo #1E2440 for the one orbit shot, a bone light table #F1E7CF on a graphite bench #3C3F43, a warm-grey desk #8A8478 under a graphite bezel #2B2E31, "
           "ink #14181F outlines, olive-umber #2C2A1A shadows, and human amber #FFB02E only on the cursor, a checked box and the analyst's rust sleeve #B5532E")
FP_PALETTE = "Khaki-olive tundra #A3A05E, sand #D8C7A0, slate-teal sea #2E5E63, cyan #39D7E6, ash #8E9399, cream bear #F3EAD3, orbit indigo #1E2440, bone #F1E7CF, gunmetal #2B2E31, amber #FFB02E, rust #B5532E, ink #14181F"


def BOARD_HEAD(b_at, end, ad, tr):
    reasoning = next((l[len("Judge reasoning: "):] for l in tr if l.startswith("Judge reasoning: ")), "")
    return {
        "run_date": "2026-12-30", "slug": "every-bear-in-a-box", "title": "Every Bear in a Box",
        "concept": ("USGS scientists tested a deep learning detector (a faster region based convolutional neural network) on satellite images of three sites on "
                    "Alaska's Beaufort Sea coast, in a study out October 8th in Marine Mammal Science. In validation, Pleiades Neo images reached 90 percent average "
                    "precision, a different measure. On new images it found every bear, 100 percent recall, but only 35 percent of its flags were bears. The authors "
                    "say that trade could speed up people looking for bears, because it rarely misses one, and the abstract gives no measured speedup. The one point, "
                    "it found every bear and a person still checks every box. Drawn as Brack, a faced cyan bounding box that boxes a bear and a lot of plain coast, "
                    "a brass 90 tape that won't line up with the new tile's ruler, a field of boxes that wilts grey, an amber cursor on an analyst's monitor that every "
                    "box turns to face, a blank stopwatch, and one bear box beside one empty box. A study, never a deployed system. No avian flu, no community named."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "orbital-aerial", "motion_vector": "radial-emanate", "hero_treatment": "multiplicity-swarm", "layout": "grid-modular",
                        "register": "a proud faced bounding box that boxes every bear on a satellite tile and a lot of empty coast, and a person's cursor that has to open every box",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a straight-down crane through a scanline onto a satellite tile, a rise to orbit and a drop back, a graphic match to a light table with a truck along a tape, a mask-wipe slam of a new tile with a push, a pull out to a monitor on a desk, and a crane to a hard top-down two-up with a push into one box to loop",
                        "light_story": "a low northwest summer sun throwing long shadows across the tile, the night side of orbit over the sunlit coast, an even clinical light table, one warm desk lamp where the person's amber enters, and that warmth left on the one checked box at the end",
                        "metaphor": "an object detector as a proud faced box that snaps around everything, its false alarms as boxes around nothing, and the human check as a cursor every box has to face"},
        "signature_shot": 5,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-29 (a saffron daylight wall, an ochre floor cut away around a plinth, a big faced copper ScalePans, a terracotta chalkboard, an oxblood bill wall "
                            "and forecast magenta, shot low three-quarter as an exploded diagram) and 12-28 (a cool white void, near-black phone glass, fern fields, a plum enamel Tote, "
                            "a walnut desk, mustard and vermilion, an instrument-screen film). This one is a satellite's straight-down view of a khaki-olive and slate-teal summer coast, "
                            "an indigo orbit, a bone light table and a warm-grey desk, with a cool cyan machine and a warm amber person as its only loud colours. Its film-level axes are "
                            "orbital-aerial, grid-modular, radial-emanate and a multiplicity swarm, none of which the last four films used as their fingerprint. Against 12-26's top-down "
                            "map film, this is imagery seen as the satellite saw it, with a box layer floating on its own plane above it, and only two of its six shots are flat plan views. "
                            "No stamp anywhere, no saffron, copper, terracotta, magenta, oxblood, white void, fern, plum or walnut. Against 07-23's 'Counting Belugas From Orbit' the "
                            "satellite is a one-shot cameo in cyan and graphite, not a gold hero, and the hero is the detection box itself."),
        "treatment": {"title": "Every Bear in a Box", "summary": ad["treatment"], "judge_reasoning": reasoning},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "arm": "tease",
                 "frame1": "Straight down through a thin cyan scanline onto a summer Beaufort Sea coast satellite tile, a cream polar bear on khaki-olive tundra, Brack already closing around it by about 0.5 s, the tease headline IT BOXED EVERY BEAR AND EMPTY COAST burned in above",
                 "headline": "IT BOXED EVERY BEAR AND EMPTY COAST", "name": "", "name_note": "tease arm, frame one names no agency and no method, it says what happens, and the numbers land on the plate at b3",
                 "motion_by_s": 0.5,
                 "loopback": "The last beat pushes straight down into the cyan box holding the bear, matching the cold-open snap at frame one, so the film loops on the same box and the same bear with the empty grey box now beside it."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(24), "plant_glow_s": 0.5, "plant_sfx": "pop",
                      "what": "If it found 100 percent of the bears, why were only 35 percent of its flags bears, and who sorts out the empty boxes? Planted by the boxes popping on around plain coast under the 100 and 35 plate. Paid by the button, one bear box beside one empty box with the person's cursor unclicked between them, 'Every bear in a box. Not every box a bear.'"},
        "throughline": {"object": "Brack, the proud cyan box", "lands_in_button": "holding the bear beside an empty grey box, the cursor between them",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 snapping shut around the bear, proud"},
                            {"at_s": b_at(9), "state": "T1 nearly boxing the source chip, innocent"},
                            {"at_s": b_at(11), "state": "T2 its 90 tape won't fit the new tile, sheepish"},
                            {"at_s": b_at(15), "state": "T3 watching its siblings go grey"},
                            {"at_s": b_at(17), "state": "T4 sweating as every box faces the cursor"},
                            {"at_s": b_at(24), "state": "T5 holding its bear beside an empty box"}]},
        "reveals": [
            {"t": b_at(6), "type": "scale-pullback", "what": "the camera rises from one bear on one tile to the whole Beaufort Sea coast from orbit", "hold_s": 0.8},
            {"t": b_at(15), "type": "build-on", "what": "the field of boxes wilts grey until about 1 in 3 stays lit around a bear", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 0.7}, {"line": 1, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(14) - 0.4, 3), "level": 0.55},
            {"at_s": round(b_at(15) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(15) + 0.3, 3), "level": 0.6},
            {"line": 8, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(14) - 0.4, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.3, 3),
            "payoff_at": b_at(15), "vo_gaps": [],
            "riser_source": "the sibling boxes' bonks speeding up into a rising whir, cut dead about 0.3 s before 'two' as the field holds its proud lit second",
            "button_pattern": "callback", "button_sfx": "a soft bracket snap as the camera pushes into the cyan box, the cold open's own snap, so the loop rhymes", "extra_dips": [],
            "ambience": ["wind"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        if not bt["draw"]["annotation"]:
            bt["draw"]["annotation"] = "none"
    for sh in board["shots"]:
        sh["start_s"] = min(b["at_s"] for b in board["beats"] if b["shot"] == sh["id"])
    end = round(total - board["tail_s"], 3)
    for i, sh in enumerate(board["shots"]):
        nx = board["shots"][i + 1]["start_s"] if i + 1 < len(board["shots"]) else end
        sh["t"] = f"{sh['start_s']:.3f}-{nx:.3f}"
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    for key, offs in HITS.items():
        for bt in board["beats"]:
            if bt["id"] == ids.get(key):
                bt["sfx_hits"] = offs
    (ROOT / "video-engine" / "src" / "Ep1230Ids.ts").write_text(
        "// GENERATED by scripts/board_1230.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
