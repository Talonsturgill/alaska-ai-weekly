#!/usr/bin/env python3
"""2026-12-30 "Every Bear in a Box": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1230.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1230.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 1 is the p2 Dramatist treatment with the scorer's grafts and fixes. Round 2 applies Gates 0B, 0C and 0D round 1:
S2 ends in orbit, S3 is a steel inspection frame (no light table, no brass), the fair case stays at the analyst's desk,
and the button is a hard cut to a held two-up, the shrug, then the loop push. Brack, a cyan faced bounding box, snaps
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
# 'So every box needs a human check' is the film's own line, the authors' attribution chip only rides the upside line.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
# Round 2 (Gate 0B/0C/0D round 1 fixes): keys renumbered 1 to 22 in time order. S2 ends in orbit, S3 is a
# validation print in a steel inspection frame (no light table, no brass), the fair case stays in the analyst's
# desk world, and the button is a hard cut to a two-up that holds, then the shrug, then the loop push.
B = [
 (1, 0, 0.0, "whoosh", BEAR,
  "is found as the camera drops straight down through a thin cyan scanline onto " + TILE + " in under a second, the bear lying on the tundra near the shore, breathing, its long shadow running down-right, as a cream plate already sits at the tile's foot from frame one",
  "calm", STAT, "the scanline sweeps past and the grid fades", ""),
 (2, 0, 0.16, "snap", BRACK,
  "snaps shut around the bear with an anticipation squeeze and an overshoot, then puffs up proud, its brow bars lifting",
  "proud", "", "the bear's ear flicks", ""),
 (3, 0, W("percent"), "pop", "a scatter of cyan faced boxes",
  "pop on across the tile like popcorn, only about 1 in 3 of them landing around a bear near the tile's edges and the other 2 in 3 on plain coast with no bear inside, each face proud, under the plate that stays up",
  "smug", "", "the boxes bob once as they land", ""),
 (4, 1, 0.0, "creak", BEAR,
  "rolls its head up inside Brack and stares flat at the camera while the bearless boxes around it stay cyan and proud, because nobody has looked yet",
  "unimpressed", "", "the bearless boxes blink their dot eyes as the plate's 35% chip pulses once on 'thirty-five'", ""),
 (5, 2, 0.0, "swoosh", "the camera",
  "rises straight up off the tile through a cloud wisp into orbit, the tile shrinking into the Beaufort Sea coastline under a cyan-lensed SatelliteEye looking down",
  "focused", "TESTED · SATELLITE + DEEP LEARNING · PER USGS", "the satellite's solar wings tilt and the limb glows", ""),
 (6, 2, W("tested"), "tick", "the SatelliteEye",
  "clicks its shutter with a dry mechanical click and a tiny descending scan tick, and a thin cyan scanline sweeps down onto the coastline below, a scatter of tiny cyan box glints pricking on along the shore",
  "focused", "", "the solar wings recoil a hair", ""),
 (7, 2, W("three"), "ding", "the SatelliteEye",
  "tracks its lens along the unlabelled coast and three cream #FBF3DE rings (4 px stroke, 1.5 px ink outer edge, at most 90 px across, on the box-glint plane z -130) bloom one after another at 0, 0.55 and 1.1 s, each in 10 frames on a shutter click and rippling once, centred on lit tundra or shore and never on open sea, no name, label or dot on any of them",
  "curious", "THREE SITES · BEAUFORT SEA COAST · PER USGS", "each ring ripples as the lens passes", ""),
 (8, 2, W("in"), "paper", "the SatelliteEye",
  "holds in orbit as a cream plate slides in under it and its square lens irises down toward the coast, framing the next picture",
  "focused", "MARINE MAMMAL SCIENCE · OCTOBER 8TH", "the plate settles and the lens glints once", ""),
 (9, 3, 0.0, "thud", "a cream plate with an ink border",
  "lands on the bottom rail of a steel inspection frame holding a validation print, and Brack, small and eager on the print's corner, lunges to box the PER USGS chip on it, aims with one corner, catches itself mid-squeeze and backs off with an innocent face",
  "innocent", "90% AVERAGE PRECISION · VALIDATION · PLEIADES NEO · PER USGS", "the plate wobbles where Brack nearly boxed it", ""),
 (10, 3, W("ninety"), "tick", BRACK,
  "pinches the nickel tape's pull tab between two bracket corners and drags the 90 tape sideways toward a new-imagery tile clipped beside the print, the tape's ticks visibly failing to line up with the new tile's own ruler for a held half second, then the tape snaps back into its case on the word 'measure' (its own sub-cue, never a fixed offset) while Brack blinks",
  "sheepish", "", "the tape case spins once and settles", ""),
 (11, 4, 0.0, "slam", TILE,
  "slams in fresh over the inspection frame like a slide in a projector, the 90 plate gone with the frame, bears lying on the tundra and a long empty shore",
  "eager", STAT, "the tile's edge shudders and settles", ""),
 (12, 4, W("images"), "boing", BRACK,
  "spawns sibling boxes off its corners, two of them bonking corners and springing apart, until every bear is inside a box, and the whole field holds one proud lit second",
  "eager", "", "the siblings bob and settle", ""),
 (13, 4, W("two"), "thud", "the field of boxes",
  "wilts box by box, staggered and uncountable, each empty box dropping its brackets and sagging down onto the coast, until about 1 in 3 stays lit cyan around a bear and the other 2 in 3 lie dark grey with sheepish faces around plain coast, the field holding still at the end as the plate's 35% chip pulses once",
  "sheepish", "", "each grey box lets out a soft sag", ""),
 (14, 5, 0.0, "ping", "the camera",
  "pulls out off the tile to reveal it on a monitor at an analyst's desk in a dim room, an oatmeal-sleeved hand under a warm lamp sliding the mouse, and that motion driving a warm amber cursor in from the screen's right edge",
  "tense", "A PERSON CHECKS", "the lamp pool warms on the hand", ""),
 (15, 5, W("needs"), "swish", "every box on the screen, grey and cyan",
  "turns its face tab toward the amber cursor at once in one tight flick and holds for a full beat while Brack sweats at the centre, the hand stopped dead, index finger raised over the button, not clicking yet",
  "nervous", "", "a bead of sweat drops off Brack's face tab", "rehook: a new actor, the person, turns the number into a job"),
 (16, 6, 0.0, "click", "the analyst's index finger",
  "presses and lifts at an even pace and the amber cursor clicks the first box with a small chip pinned to it, then moves to the next at the same pace",
  "steady", "PER THE AUTHORS", "the cursor's click ring opens with each press", ""),
 (17, 6, W("bears"), "chime", "the checked boxes",
  "change one click at a time at an even pace, the PER THE AUTHORS chip still pinned to the cursor: where a person finds a bear the four brackets close into one rounded amber frame with an ink check tick, and where they find plain coast the box deflates with a soft pff, its face tab folding flat",
  "relieved", "FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS", "the bear inside a closed frame lifts its head, and in this beat's last 0.8 s the camera starts its crane down toward the desk", ""),
 (18, 7, 0.0, "clunk", "a graphite stopwatch with a blank face",
  "drops onto the desk in the lamp pool with a clunk as the camera cranes down to a low eye-level macro, its hand parked inside a slowly rotating dotted pending ring, beside the oatmeal-sleeved hand, which rests flat and doesn't reach for it, the crane already settled as it lands",
  "blank", "THE ABSTRACT DOESN'T SAY", "the stopwatch rocks on its back and stills", ""),
 (19, 7, W("gives"), "pop", BRACK,
  "comes into focus, THE ABSTRACT DOESN'T SAY still up, as the focus racks from the stopwatch's blank face to the monitor behind, pressed against the inside of the glass and tapping it with one corner toward the stopwatch, which doesn't budge, while a line of grey boxes shuffles forward on the screen, still waiting for the cursor",
  "uneasy", "", "the waiting boxes shuffle forward a step", ""),
 (20, 8, 0.0, "stamp", "one cyan box holding a bear beside one empty dark grey box",
  "land side by side on a hard cut to a straight top-down view of the tile, cyan then grey a tenth of a second apart, the amber cursor resting unclicked between them, the plate up again",
  "proud", STAT, "the bear inside the cyan box settles its chin", ""),
 (21, 8, W("Not"), "pop", BEAR,
  "leans its head into the empty grey box next door, finds nothing, and shrugs at the camera",
  "amused", "", "the grey box sags a little more", ""),
 (22, 8, W("bear", 2), "snap", BRACK,
  "holds the bear as it yawns back into its own box, Brack gives a small proud squeeze, and the camera pushes straight down into the cyan box to match the cold-open snap and loop",
  "proud", "", "the scanline sweeps across as the loop restarts", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c-07", "c-08"], 2: ["c-07"], 3: ["c-07", "c-08"], 4: ["c-08"], 5: ["c-01"], 6: ["c-01"], 7: ["c-02"],
             8: ["c-12"], 9: ["c-06"], 10: ["c-06"], 11: ["c-07", "c-08"], 12: ["c-07"], 13: ["c-07", "c-08"], 14: ["c-09"],
             15: ["c-09"], 16: ["c-09"], 17: ["c-09"], 18: ["c-09"], 19: ["c-09"], 20: ["c-07", "c-08"], 21: ["c-08"],
             22: ["c-07", "c-08"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "overhead", "summer-coast-tile", "orbital-aerial", "grid-modular", "radial-emanate", "multiplicity-swarm", "", "", "Every bear in a box",
  "Straight down through a cyan scanline onto a summer Beaufort Sea coast satellite tile under the plate 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS from frame one, a cream polar bear on the tundra, Brack snapping shut around it and puffing up proud, cyan boxes popping on across plain coast, and the bear rolling its head up to stare flat at the camera"),
 (2, 2, "map-territory", "extreme-wide", "high", "orbit-over-beaufort", "orbital-aerial", "map-territory", "vertical-rise", "landscape-as-subject", "pull-out", "build", "From orbit",
  "The camera rises off the tile into orbit, the tile shrinking into the Beaufort Sea coastline under a cyan-lensed SatelliteEye, TESTED · SATELLITE + DEEP LEARNING · PER USGS, its shutter sweeping a scanline down and pricking tiny box glints along the shore, its lens tracking the coast as three unlabelled ink rings bloom, THREE SITES · BEAUFORT SEA COAST · PER USGS, and the shot ending in orbit as MARINE MAMMAL SCIENCE · OCTOBER 8TH slides in and the square lens irises down"),
 (3, 3, "push-detail", "close", "eye", "validation-inspection-frame", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "graphic-match", "match", "A different measure",
  "A graphic match from the satellite's square lens to a validation print held in a steel inspection frame on a slate wall, a cream plate 90% AVERAGE PRECISION · VALIDATION · PLEIADES NEO · PER USGS landing on the frame's rail, Brack nearly boxing its PER USGS chip and backing off, then pinching the nickel 90 tape toward a new-imagery tile whose own ruler has different ticks, and the tape snapping back into its case"),
 (4, 4, "wide-establish", "wide", "overhead", "summer-coast-tile", "top-down-map", "grid-modular", "assemble-build", "multiplicity-swarm", "mask-wipe", "build", "Two in three",
  "A fresh new-imagery tile slams in over the inspection frame, Brack spawning sibling boxes until every bear is in one, one proud lit second, then about 1 in 3 staying lit around a bear and 2 in 3 wilting dark grey around plain coast, the whole field held in frame, 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS"),
 (5, 5, "alt-vantage", "medium", "eye", "analyst-desk-monitor", "instrument-screen", "hud-instrument-frame", "horizontal-traverse", "instrument-as-subject", "pull-out", "carry", "A person checks",
  "A pull out off the tile to a monitor at an analyst's desk in a dim room, the oatmeal-sleeved hand sliding the mouse and driving an amber cursor in, every box on the screen turning to face it while the finger hangs over the button and Brack sweats, A PERSON CHECKS, then the finger pressing at an even pace under PER THE AUTHORS, bear boxes closing into amber frames and empty ones deflating, FEW MISSES · MANY FALSE ALARMS · A PERSON CHECKS, then a crane down to a low macro on the desk where a blank graphite stopwatch drops beside the resting hand, THE ABSTRACT DOESN'T SAY, and the focus racks to Brack tapping the inside of the screen while grey boxes wait in line"),
 (6, 8, "two-up", "close", "overhead", "summer-coast-tile", "top-down-map", "fullbleed-split", "push-in-only", "single-organic-hero", "hard-cut", "match", "Not every box a bear",
  "A hard cut on 'Every' to a straight top-down two-up of one cyan box with a bear beside one empty dark grey box, the cursor unclicked between them, 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS, held, then the bear peeking into the empty box and shrugging, then yawning back and the camera pushing into the cyan box to loop"),
]

AMBIENT = {1: "a thin coastal wind over the tile and a faint scanline hum", 2: "a soft orbital hush and the satellite's servo whir",
           3: "a quiet lab room tone and the tape case's faint spring tick", 4: "a thin coastal wind over the tile and a faint scanline hum",
           5: "a quiet office room tone and a computer fan, the stopwatch's dotted pending ring rotating and the queued grey boxes' slow breathing sag once the desk macro is up",
           6: "a thin coastal wind over the tile and the cursor's click ring breathing"}
CENTER = {1: "the headline y440 to 600, the tile full frame, the bear x400 to 680 y860 to 1060 with Brack around it x360 to 720 y820 to 1100 (at least 240 px across, face tab 70 px or more on its top edge), popcorn boxes x80 to 1000 y640 to 1300 never countable, the plate y1200 to 1300 from frame one",
          2: "orbit indigo above y700, the Earth limb arcing y700 to 820, the coastline below y820 to 1300 with three ink rings at about x300, x540 and x780 along it, the SatelliteEye x380 to 700 y480 to 700 looking down with its square lens at about x540 y640, the plates y1200 to 1300, and the shot ends in orbit",
          3: "the slate wall full frame, the steel inspection frame x80 to 1000 y600 to 1180, the validation print x140 to 520 y680 to 1100 with Brack small on its corner, its edges registered to where the satellite's square lens sat, the cream 90 plate on the frame's bottom rail x120 to 960 y1190 to 1290, the tape case x560 y1000 with the tape running right toward the new-imagery tile x620 to 980 y680 to 1100 whose Tick ruler runs down its left edge, never below the 90 row",
          4: "the tile full frame and held wide through the wilt, the bears at about x260 y800, x560 y1040 and x820 y760 each in a lit box, the field of boxes x60 to 1020 y600 to 1300, at least 90 px each, empty boxes only on tundra and sand, never on the sea, the plate y1200 to 1300",
          5: "the dim olive-grey wall showing at x0 to 116, x964 to 1080 and y420 to 536, the monitor screen x140 to 940 y560 to 1100 in a graphite bezel 24 px outside it, holding at most 9 boxes each at least 120 px with face tabs at least 40 px and eyes at least 9 px, Brack centred x440 to 640 at least 200 px, the cursor at least 72 px entering from the right edge to x820 y760, the hand and mouse x700 to 1000 y1150 to 1325 on the desk plane clear of the bezel and above the caption band, plates on the wall band y420 to 520 above the monitor; then the desk macro, the stopwatch x300 to 560 y900 to 1160 (at least 240 px, blank face to camera) in the lamp pool with its contact shadow, the resting hand x620 to 1000 y1000 to 1300, the monitor soft behind y420 to 860 with the waiting grey boxes (at least 90 px) and Brack against the glass (at least 160 px, eyes at least 9 px after the rack), the chip x80 to 520 y1190 to 1290",
          6: "the hard top-down two-up, the cyan box with the bear x120 to 520 y760 to 1160 (at least 240 px, face tab 70 px) and the empty dark grey box x560 to 960 y760 to 1160, both on tundra, the cursor at x540 y1180 between them, the plate y460 to 560"}
HERO = {
 1: ("Brack + TopPolarBear + CoastTile + popcorn boxes + VisionGrid", "primary Brack and the bear 60%, secondary the popcorn boxes 30%, tertiary the tile and scanline 10%"),
 2: ("SatelliteEye + Beaufort coastline from orbit + ink rings + box glints", "primary the shrinking tile and coast 55%, secondary the satellite and its lens 30%, tertiary the rings and glints 15%"),
 3: ("steel inspection frame + validation print + TapeMeasure + Tick ruler + Brack + cream plate", "primary the tape and the two rulers 60%, secondary Brack's near-miss on the chip 25%, tertiary the frame 15%"),
 4: ("CoastTile + Brack and siblings + three TopPolarBears", "primary the boxes greying 60%, secondary the bears in lit boxes 30%, tertiary the tile 10%"),
 5: ("monitor + MouseCursor + MouseHand + Brack and the boxes on screen + ClaimChip + Stopwatch + PendingMark", "primary the boxes turning to the cursor 50%, secondary the hand and the stopwatch 35%, tertiary the room 15%"),
 6: ("Brack + empty grey box + TopPolarBear + MouseCursor + CoastTile", "primary the two boxes side by side 60%, secondary the bear's peek and shrug 25%, tertiary the cursor 15%"),
}
HITS = {6: [0.12], 7: [0.55, 1.1]}
PARTS = {1: 44, 2: 42, 3: 38, 4: 52, 5: 50, 6: 40}
KICKS = (11,)
CAMERA = {1: "craneDown+dollyThrough:straight down through the scanline onto the tile in under a second and then a slow push on Brack",
          2: "riseWith+truckAcross:rises off the tile to orbit and then trucks slowly along the coast with the satellite's lens and ends in orbit",
          3: "truckAcross:a slow truck right following the tape toward the new tile",
          4: "riseWith:a slight rise off the field as the boxes grey so the whole proportion stays in frame",
          5: "orbitReveal+dollyThrough+craneDown:pulls back and swings off the tile to reveal the monitor on the desk and pushes slowly on the screen as the boxes turn and then cranes down from the last 0.8 s of the authors' upside to a low macro on the desk and racks focus from the stopwatch to the screen",
          6: "dollyThrough:a hard top-down hold on the two-up through the shrug and then a push straight down into the cyan box to loop"}

PALETTE = ("A summer Beaufort Sea coast in khaki-olive tundra #A3A05E (shade #7C7A42), sand shore #D8C7A0 and slate-teal sea #2E5E63, the hero Brack in cyan #39D7E6 (highlight #A6F2F8, shade #1A96A6) "
           "that wilts to dark grey #5F6369, a cream polar bear #F3EAD3, orbit indigo #1E2440 for the one orbit shot, a nickel-steel inspection frame #9AA0A6 on a slate panel #46525C, a warm-grey desk #8A8478 under a graphite bezel #2B2E31, "
           "ink #14181F outlines, olive-umber #2C2A1A shadows, and human amber #FFB02E only on the cursor, its click ring, and a checked bear frame, the analyst in an oatmeal heather fleece #D3C8B0 (shade #A99E86) with an amber zip pull, with no brass, gold, rust, copper or terracotta anywhere")
FP_PALETTE = "Khaki-olive tundra #A3A05E, sand #D8C7A0, slate-teal sea #2E5E63, cyan #39D7E6, dark ash #5F6369, cream bear #F3EAD3, orbit indigo #1E2440, slate panel #46525C, gunmetal #2B2E31, amber #FFB02E, oatmeal #D3C8B0, ink #14181F"


def BOARD_HEAD(b_at, end, ad, tr):
    reasoning = next((l[len("Judge reasoning: "):] for l in tr if l.startswith("Judge reasoning: ")), "")
    return {
        "run_date": "2026-12-30", "slug": "every-bear-in-a-box", "title": "Every Bear in a Box",
        "concept": ("USGS scientists tested a deep learning detector (a faster region based convolutional neural network) on satellite images of three sites on "
                    "Alaska's Beaufort Sea coast, in an October 8th study in Marine Mammal Science. In validation on Pleiades Neo images, the detector scored 90 percent on a "
                    "different measure, average precision, not the 35 percent. On new images it boxed every bear, 100 percent recall, but only 35 percent of its boxes held bears. The authors "
                    "say the detector could speed up people looking for bears, since it rarely misses, and the abstract gives no measured speedup. The one point, "
                    "it boxed every bear and every box still needs a human check. Drawn as Brack, a faced cyan bounding box that boxes a bear and a lot of plain coast, "
                    "a nickel 90 tape that won't line up with the new tile's ruler, a field of boxes that wilts grey, an amber cursor on an analyst's monitor that every "
                    "box turns to face, a blank stopwatch on the analyst's desk, and one bear box beside one empty box. A study, never a deployed system. No avian flu, no community named."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "orbital-aerial", "motion_vector": "radial-emanate", "hero_treatment": "multiplicity-swarm", "layout": "grid-modular",
                        "register": "a proud faced bounding box that boxes every bear on a satellite tile and a lot of empty coast, and a person's cursor that has to open every box",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a straight-down crane through a scanline onto a satellite tile, a rise to orbit that ends in orbit with a truck along the coast, a graphic match from the satellite's square lens to a print in a steel inspection frame with a truck along a tape, a mask-wipe slam of a new tile held wide, a pull out to a monitor on a desk that cranes down to a desk macro with a rack focus, and a hard cut to a top-down two-up with a push into one box to loop",
                        "light_story": "a low northwest summer sun throwing long shadows across the tile, space-dark indigo above a sunlit limb, one raking key across a print in a steel frame, one warm desk lamp where the person's amber enters, and on the button tile the lamp's warmth comes back only as the cursor, parked between a cyan box and a grey one",
                        "metaphor": "an object detector as a proud faced box that snaps around everything, its false alarms as boxes around nothing, and the human check as a cursor every box has to face"},
        "signature_shot": 5,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-29 (a saffron daylight wall, an ochre floor cut away around a plinth, a big faced copper ScalePans, a terracotta chalkboard, an oxblood bill wall "
                            "and forecast magenta, shot low three-quarter as an exploded diagram) and 12-28 (a cool white void, near-black phone glass, fern fields, a plum enamel Tote, "
                            "a walnut desk, mustard and vermilion, an instrument-screen film). This one is a satellite's straight-down view of a khaki-olive and slate-teal summer coast, "
                            "an indigo orbit, a nickel-steel inspection frame on a slate panel and a warm-grey desk, with a cool cyan machine and a warm amber person as its only loud colours. Its film-level axes are "
                            "orbital-aerial, grid-modular, radial-emanate and a multiplicity swarm, none of which the last four films used as their fingerprint. Against 12-26's top-down "
                            "map film, this is imagery seen as the satellite saw it, with a box layer floating on its own plane above it, and only two of its six shots are flat plan views. "
                            "No stamp anywhere, no saffron, copper, terracotta, magenta, oxblood, white void, fern, plum or walnut. Against 07-23's 'Counting Belugas From Orbit' the "
                            "satellite is a one-shot cameo in cyan and graphite, not a gold hero, and the hero is the detection box itself. Against 12-05 'Dottie and the Rock' (top-down survey photo, graphite under-lit light table, faced false alarms on the ground, a person checking marks): no light table here, the face lives on the machine's box and never on the empty coast, S2 stays in orbit, S3 is a print in a steel frame on a slate wall, and the person's half of the film plays at a desk, so the tile is three of six shots and never two in a row. Against 11-28 (LandsatTile, TapeMeasure, CheckHand) and 11-29 (SatelliteEye rings that wait to be checked): no CheckHand, the tape is a gag about a different measure, and the satellite never waits on a person."),
        "treatment": {"title": "Every Bear in a Box", "summary": ad["treatment"], "judge_reasoning": reasoning},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "arm": "tease",
                 "frame1": "Straight down through a thin cyan scanline onto a summer Beaufort Sea coast satellite tile, a cream polar bear on khaki-olive tundra, Brack already closing around it by about 0.5 s and shut by 1.0 s, the tease headline IT BOXED EVERY BEAR AND EMPTY COAST burned in above and the plate 100% RECALL · 35% PRECISION · NEW IMAGERY · PER USGS up from frame one, so every bear is never on screen without 35 and new imagery",
                 "headline": "IT BOXED EVERY BEAR AND EMPTY COAST", "name": "", "name_note": "tease arm, frame one names no agency and no method, it says what happens, and the 100 and 35 plate scoped to NEW IMAGERY is up from frame one",
                 "motion_by_s": 0.5,
                 "loopback": "The last beat pushes straight down into the cyan box holding the bear, matching the cold-open snap at frame one, so the film loops on the same box and the same bear with the empty grey box now beside it."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(21), "plant_glow_s": 0.5, "plant_sfx": "pop",
                      "what": "If it found 100 percent of the bears, why were only 35 percent of its flags bears, and who sorts out the empty boxes? Planted by the boxes popping on around plain coast under the 100 and 35 plate. Paid by the button, one bear box beside one empty box with the person's cursor unclicked between them, held from 'Every bear in a box', and the bear finding nothing in the empty box on 'Not every box a bear'."},
        "throughline": {"object": "Brack, the proud cyan box", "lands_in_button": "holding the bear beside an empty grey box, the cursor between them",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 snapping shut around the bear, proud"},
                            {"at_s": b_at(9), "state": "T1 nearly boxing the source chip, innocent"},
                            {"at_s": b_at(10), "state": "T2 its 90 tape won't fit the new tile, sheepish"},
                            {"at_s": b_at(13), "state": "T3 watching its siblings go grey"},
                            {"at_s": b_at(15), "state": "T4 sweating as every box faces the cursor"},
                            {"at_s": b_at(19), "state": "T5 tapping the screen glass at a stopwatch that doesn't move"},
                            {"at_s": b_at(22), "state": "T6 holding its bear beside an empty box"}]},
        "reveals": [
            {"t": b_at(5), "type": "scale-from-anchor", "what": "context: the camera rises from one bear on one tile to the whole Beaufort Sea coast from orbit", "hold_s": 0.8},
            {"t": round(b_at(14) - 0.9, 3), "type": "build-on", "what": "the end of the wilt, the field held still with about 1 in 3 lit around a bear and the plate's 35% chip pulsing once", "hold_s": 0.6},
            {"t": b_at(14), "type": "scale-pullback", "what": "the escalation: the tile pulls out to a monitor on an analyst's desk, so every box is a look a person has to give", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 0.7}, {"line": 1, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(12) - 0.4, 3), "level": 0.55},
            {"at_s": round(b_at(13) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(13) + 0.3, 3), "level": 0.6},
            {"line": 8, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(12) - 0.4, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(13) - 0.3, 3),
            "payoff_at": b_at(13), "vo_gaps": [],
            "riser_source": "the sibling boxes' bonks speeding up into a rising whir, cut dead about 0.3 s before 'two' as the field holds its proud lit second",
            "button_pattern": "callback", "button_sfx": "a soft bracket snap as the camera pushes into the cyan box, the cold open's own snap, so the loop rhymes", "extra_dips": [],
            "ambience": ["wind", "room"],
            # round 1 (12-31): wind over the tile and in orbit, a lab and office room tone indoors, crossfaded at each cut
            "ambience_windows": {"wind": [[0.0, b_at(9)], [b_at(11), b_at(14)], [b_at(20), 120.0]],
                                 "room": [[b_at(9), b_at(11)], [b_at(14), b_at(20)]]}},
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
