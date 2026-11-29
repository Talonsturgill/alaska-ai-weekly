#!/usr/bin/env python3
"""2026-11-29 "Past the Flight Line": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1129.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1129.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from board_anchor import AnchorBook  # noqa: E402
import board_1102 as base  # noqa: E402  (shared helpers only: line_starts, load_words, _phrase)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "dispatch"
LINES = base.LINES

W = lambda w, n=1: (w, n)
Y = "YOO, a cream-enamel steel playground chute bent into a U with porthole eyes and a face on its bend"
C = "the magenta Super Cub with a fuel-gauge eye on its dash"
SH = "SHARP EYE, the PlanetScope satellite with a small price tag swinging off its lens"
FR = "FREE EYE, the Sentinel-2 satellite with a FREE card on a lanyard"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", "a single aspen leaf on its long stem", "flips in a gust and flashes silver as the magenta Super Cub buzzes across the sky behind it trailing a dashed magenta line", "curious", "INTERIOR ALASKA", "the leaf spins back and settles", ""),
 (2, 0, W("silver."), "shimmer", "the silver on the leaf", "catches the high sun and a whole aspen crown behind it flickers silver and green", "wonder", "ASPENS TURN SILVER · LATE SUMMER", "the crown shivers", ""),
 (3, 1, 0.0, "squeak", "a silver tunnel inside the leaf", "wriggles across the leaf from the inside as a tiny yellow larva dot pushes its head forward", "curious", "ASPEN LEAFMINER · LARVAE TUNNEL INSIDE THE LEAF", "the leaf twitches on its stem", ""),
 (4, 1, W("tunnel"), "scribble", "a second tunnel", "branches off the first and doubles back, both trails flashing silver as the leaf turns", "curious", "LARVAE TUNNEL INSIDE THE LEAF", "the leaf turns in the breeze", ""),
 (5, 2, 0.0, "rustle", "the aspen stand behind the leaf", "pulls into focus, white trunks standing tall and alive with silver flecks in green crowns, and two increment cores slide out of a standing live trunk side by side, wide rings then a band of thin rings", "steady", "MOSTLY SURVIVE · GROW SLOWER · PER ALASKA SCIENCE FORUM", "the crowns sway", ""),
 (6, 3, 0.0, "rush", C, "swoops in and drops low past overhead, its belly camera blinking as stands directly under its dashed magenta line light up silver one by one", "proud", "ANNUAL AERIAL DETECTION SURVEYS", "the line unspools behind the tail", ""),
 (7, 3, W("surveys."), "swoosh", "the view", "rises straight up past the Cub until its magenta line is a hairline across a whole green Interior basin with the Tanana bending through it, silver only on the narrow band under the line", "wonder", "ANNUAL AERIAL DETECTION SURVEYS", "the Cub shrinks to a speck", ""),
 (8, 4, 0.0, "coins", "grey fog", "rolls in over the forest on both sides of the magenta line as the Cub's fuel-gauge needle drops a notch, and year tags along the line flip and skip a year", "uneasy", "COSTLY · HOLES IN SPACE AND TIME · PER THE PAPER", "the Cub's speck flickers through a cloud", "rehook: grey fog rolls over the basin on both sides of the plane's thin line"),
 (9, 4, 0.3, "ping", "a weathered trapper cabin on a far ridge with a faded survey sheet nailed to its wall", "glints once far past the line, the sheet's date too faded to read, as the Cub's line runs on without turning", "uneasy", "FAR PAST THE LINE", "a loose corner of the sheet lifts in the wind", ""),
 (10, 5, 0.0, "hum", "two satellites", "slide into view high above the Interior's curve, lenses turning down toward the fogged basin, a faint node-and-wire lattice blinking between their beams", "curious", "SATELLITE · NEURAL NETWORK", "their solar panels catch the sun", ""),
 (11, 5, W("fly?"), "blip", "a question mark", "pulses over the fog on both sides of the magenta line", "curious", "WHERE THE PLANES DON'T FLY?", "the fog swirls", ""),
 (12, 6, 0.0, "clank", Y, "is found half sunk in the spruce on a ridge above the Tanana as the camera cranes down out of the fog, then heaves up onto its steel cradle with a squash and blinks its porthole eyes open, fog swirling in its upper porthole", "wonder", "UAF-LED TEAM · WITH THE U.S. FOREST SERVICE", "spruce needles shake loose", "rehook: Yoo heaves up out of the spruce and lands on its cradle with a squash"),
 (13, 6, W("tried."), "click", "Yoo's upper left porthole", "snaps open like a shutter to show a journal cover inside it", "steady", "REMOTE SENSING · NOVEMBER 23RD", "the shutter rattles", ""),
 (14, 7, 0.0, "boing", Y, "puffs up proud as a plate drops onto its top", "proud", "DEEP LEARNING · U-NET", "its rivets twinkle", ""),
 (15, 8, 0.0, "slide", "a satellite picture of forest", "drops into Yoo's left mouth and slides down past three portholes, getting blockier", "curious", "IN · A PICTURE", "Yoo's eyes follow it down", ""),
 (16, 8, W("climbs"), "pop", "the picture", "squeezes through Yoo's bend as its cheeks puff and its eyes squint, then climbs the right arm and pops out the top as a dark map dotted with hollow dashed grey rings, not yet graded", "strain", "IN · A PICTURE · OUT · A MAP", "Yoo exhales with relief", ""),
 (17, 9, 0.0, "tick", SH, "drops a neat grid of small squares onto the canopy below one by one as Yoo's U glyph doubles into a ghost copy, one per eye", "proud", "PLANETSCOPE · 3 M · COMMERCIAL", "its price tag swings", "rehook: the sharp satellite drops a crisp grid of small squares onto the canopy"),
 (18, 10, 0.0, "thump", FR, "drops one fat square about three and a third little squares wide, small squares cut at its edges", "steady", "SENTINEL-2 · 10 M · FREE", "the canopy under it blurs", ""),
 (42, 10, W("Europe's"), "rustle", "aspens under the fat square", "peek out from its edges as it settles onto the canopy", "steady", "SENTINEL-2 · 10 M · FREE", "leaves flicker", ""),
 (19, 11, 0.0, "clack", "a cool white reference sheet on an easel beside Yoo on the ridge", "flips open: a satellite photo of forest under a tracing-paper overlay of 25 solid silver blotches drawn by hand, one corner of the tracing lifted", "steady", "INDEPENDENT TEST REGION", "the easel wobbles", ""),
 (20, 11, W("eighty"), "tick", "Sharp Eye's hatched outlines fed from Yoo's spout", "snap onto the sheet until 20 of 25 blotches carry silver hatching, and several more outlines land on blank tracing, each tagged with a brick false-alarm buzzer", "proud", "INDEPENDENT TEST REGION · 80% OF REFERENCE DAMAGE", "Yoo's spout puffs", ""),
 (21, 11, W("sixty-four."), "tock", "Free Eye's hatched outlines fed from Yoo's spout", "snap onto a second copy of the sheet until 16 of 25 blotches carry hatching, with visibly more buzzer-tagged outlines on blank tracing", "steady", "INDEPENDENT TEST REGION · 80% VS 64% OF REFERENCE DAMAGE", "Free Eye's card flutters", ""),
 (22, 12, 0.0, "clink", "a spruce-deadfall seesaw", "tips as empty miss tokens drop onto one end and brick false-alarm buzzers onto the other, and two unlabelled needles start swinging on a dial that runs from 0 to 1", "steady", "F1 · MISSES VS FALSE ALARMS", "the seesaw rocks", "rehook: a spruce-deadfall seesaw tips as miss tokens and false-alarm buzzers drop on it"),
 (40, 12, W("three"), "ding", "the two needles on the deadfall dial", "stop one after the other, Sharp Eye's just past the middle at 0.53 with a tick, then Free Eye's lower at 0.36, the dial's far end at 1 left empty", "steady", "TEST REGION · F1 0.53 VS 0.36", "the dial's glass glints", ""),
 (41, 18, W("Both"), "shimmer", "some of the brick false-alarm buzzers on the photo", "turn into hollow grey rings where they sit on stands the tracing never outlined", "curious", "BOTH MAPPED MORE THAN THE HAND-DRAWN REFERENCE", "Yoo peers through its porthole at them", ""),
 (23, 13, 0.0, "clip", SH, "seen through Yoo's porthole takes a small bow as a ribbon flutters down and pins beside its 0.53 needle", "proud", "TEST REGION · F1 0.53 VS 0.36", "its price tag swings", ""),
 (24, 13, W("hand."), "flap", "the lifted corner of the tracing overlay", "flaps in the wind through Yoo's porthole, a pencil line trailing off its edge", "uneasy", "DRAWN BY HAND", "Yoo's pupil narrows on it", ""),
 (25, 14, 0.0, "swish", "the view", "travels far over new valleys and ridges with no flight line under them", "curious", "FAR FROM WHERE THEY TRAINED", "cloud shadows slide over the valleys", ""),
 (26, 14, W("widely"), "blip", "hollow dashed grey rings", "drop onto the far valleys, many from Free Eye and fewer from Sharp Eye, none of them silver", "curious", "DISTANT SITES · SENTINEL-2 MAPPED MORE", "Free Eye squints proudly", ""),
 (27, 15, 0.0, "rattle", "a big rubber stamp with MORE = RIGHT? on its face", "swings in already caught on a long vaudeville hook, which yanks it off frame before it can land on the grey rings", "surprised", "MAPPED MORE ISN'T PROVEN RIGHT", "the hook rattles away", "rehook: a MORE = RIGHT? stamp swings in on a vaudeville hook and is yanked away"),
 (28, 16, 0.0, "creak", "a blank scoreboard on a post on the far ridge", "swings around to face us with nothing written on it as the Cub's speck appears on the horizon behind it, turning toward the rings", "uneasy", "NO SCORE OUT HERE", "the post creaks", ""),
 (29, 17, 0.0, "drone", C, "zigzags frantically between many grey rings over the forest as its fuel-gauge eye falls", "worried", "A LOOSER MAP · OUR READ", "its prop sputters", ""),
 (30, 17, W("chasing"), "buzz", "the grey rings below the Cub", "stay grey and unresolved, none checked, as its fuel needle drops toward empty and its engine sputters", "worried", "COULD CHASE SILVER THAT ISN'T THERE", "the Cub's eye squints", ""),
 (31, 18, 0.0, "fold", "the lifted corner of the tracing overlay", "peels back off the sheet beside Yoo, showing the satellite photo underneath, with pale mottled stands the tracing never outlined", "surprised", "THE ANSWER KEY", "the tracing crackles", "rehook: the tracing overlay peels back to show silvering stands with no blotch"),
 (32, 18, W("probably"), "pencil", "a pencil", "drops onto the sheet and writes PROBABLY in dashed letters beside the unfinished outlines", "steady", "PROBABLY MISSES SOME STANDS · PER THE AUTHORS", "the pencil rolls to a stop", ""),
 (33, 19, 0.0, "click", "the F1 dial's face card", "gets a dashed PROBABLY stamped where the answer key's name sits, the 0.53 and 0.36 needles staying solid, and one brick false-alarm buzzer on the spruce-deadfall seesaw flips to a dashed maybe", "steady", "SCORES GRADE AGAINST A LIKELY PARTIAL MAP", "the easel settles", ""),
 (34, 20, 0.0, "rush", "the view", "starts tight on one grey ring and pulls out over the whole basin until the magenta line is a hairline among dozens of rings on both sides", "wonder", "DAMAGE BEYOND THE FLIGHT LINES", "the fog thins", "rehook: the view pulls out from one ring to dozens beyond the flight lines"),
 (35, 20, W("since"), "snap", "the faded sheet on the trapper cabin's wall", "flutters flat as a grey ring settles round the cabin and the sheet's faded date tag turns legible", "wonder", "A SITE NOT SURVEYED SINCE 2020", "the cabin's door creaks", ""),
 (36, 21, 0.0, "swing", Y, "turns on its ridge between the two eyes side by side, Sharp Eye keeping its TEST REGION ribbon and Free Eye trailing its wider spread of grey rings, no scale between them", "steady", "A TRADE-OFF · PER THE AUTHORS", "the ribbon and the rings sway", ""),
 (37, 21, W("complement"), "chime", Y, "bends its right spout like a pointing finger at ONE grey ring by the far cabin", "proud", "\"CAN COMPLEMENT AERIAL SURVEYS\" · PER THE PAPER", "its pupils lock on the ring", ""),
 (38, 22, 0.0, "whirr", C, "draws a dashed plan line first, then flies one calm planned bend off its straight line to the single ring Yoo points at, fuel needle steady", "determined", "THE MAP POINTS · THE PLANE CHECKS · OUR READ", "Yoo watches it go", ""),
 (39, 23, 0.0, "whoosh", "the aspen leaf from the open", "fills the frame again and the Cub's bent magenta line crosses the sky behind it", "curious", "NEXT SUMMER · WHERE FIRST?", "the leaf flips silver once", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({1: "lower-third", 6: "lower-third", 12: "lower-third", 19: "lower-third", 34: "lower-third", 39: "lower-third"})
CLAIM_MAP = {1: ["c4"], 2: ["c4"], 3: ["c3"], 4: ["c3"], 5: ["c5"], 6: ["c6"], 7: ["c6"], 8: ["c7"], 9: ["narration"], 10: ["narration"], 11: ["narration"],
             12: ["c2"], 13: ["c1"], 14: ["c8"], 15: ["c8"], 16: ["c8"], 17: ["c9"], 18: ["c10"], 19: ["c11"], 20: ["c11"], 21: ["c11"], 22: ["c12"], 23: ["c12"],
             24: ["c13"], 25: ["c14"], 26: ["c14"], 27: ["c14"], 28: ["c14"], 29: ["narration"], 30: ["narration"], 31: ["c13"], 32: ["c13"], 33: ["c13"], 40: ["c12"], 41: ["c13"], 42: ["c10"],
             34: ["c15"], 35: ["c16"], 36: ["c17"], 37: ["c18"], 38: ["c18"], 39: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "leaf-macro", "macro-closeup", "single-object-void", "radial-emanate", "single-organic-hero", "", "", "Silver leaf",
  "A single aspen leaf flips silver in the late-morning sun as the magenta Cub crosses the sky behind it, silver tunnels wriggle across it from inside, then the alive aspen stand behind it pulls into focus"),
 (2, 3, "wide-establish", "extreme-wide", "high", "interior-aerial", "orbital-aerial", "stacked-layers", "vertical-rise", "landscape-as-subject", "match-action", "travel", "Where the planes fly",
  "The Cub roars past low with its belly camera lighting the stands under its line, the view rises until the line is a hairline across the whole Interior basin, fog rolls in on both sides, a far trapper cabin glints, and two satellites slide in over the curve"),
 (3, 6, "subject-portrait", "medium", "ground", "tanana-ridge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "pull-out", "travel", "The ridge",
  "The camera cranes down out of the fog onto a spruce ridge above the Tanana where Yoo sits half sunk in the trees, heaves up onto its cradle and wakes, and its upper porthole snaps open on a journal cover"),
 (4, 8, "push-detail", "close", "eye", "yoo-cutaway", "exploded-diagram", "single-object-void", "vertical-descent", "structure-as-subject", "match-action", "build", "The squeeze",
  "Close on Yoo, a forest picture slides down its left arm past the portholes, squeezes through the bend as its cheeks puff, and climbs the right arm to pop out as a dark map of hollow grey rings, not yet graded"),
 (5, 9, "two-up", "wide", "high", "orbit", "instrument-screen", "fullbleed-split", "vertical-descent", "multiplicity-swarm", "map-travel", "travel", "Two eyes",
  "High over the Interior, Sharp Eye drops a crisp grid of small squares on the canopy and Free Eye drops one fat square about three and a third little squares wide"),
 (6, 11, "data-panel", "medium", "eye", "ridge-easel", "instrument-screen", "grid-modular", "assemble-build", "data-as-subject", "hard-cut", "build", "The test region",
  "Beside Yoo on the ridge the reference sheet flips open, a satellite photo under a tracing of 25 silver blotches with one corner lifted, Yoo's spout feeds Sharp Eye's hatching onto 20 and Free Eye's onto 16 with buzzer-tagged false alarms on blank tracing, and a spruce-deadfall seesaw of misses and false alarms swings two needles to 0.53 and 0.36"),
 (7, 13, "macro-closeup", "close", "eye", "porthole-view", "macro-closeup", "single-object-void", "push-in-only", "data-as-subject", "match-action", "carry", "Drawn by hand",
  "Through the ring of Yoo's porthole, Sharp Eye bows beside its ribbon and the lifted corner of the tracing flaps, a pencil line trailing off it"),
 (8, 14, "map-territory", "extreme-wide", "high", "far-valleys", "orbital-aerial", "map-territory", "radial-emanate", "landscape-as-subject", "map-travel", "travel", "Far from home",
  "The view travels over far valleys with no flight line, and hollow grey rings pop up across them, more from Free Eye than Sharp Eye, none silver"),
 (9, 15, "subject-portrait", "medium", "low", "far-ridge-score", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "data-as-subject", "hard-cut", "carry", "No score out here",
  "On the far ridge a stamp marked MORE = RIGHT? enters already caught on a vaudeville hook and is yanked away before it lands, and a blank scoreboard swings round as the Cub's speck turns toward the rings on the horizon behind it"),
 (10, 17, "alt-vantage", "wide", "eye", "cub-chase", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "travel", "Chasing silver",
  "Alongside the Cub as it zigzags frantically between many grey rings over the forest, its fuel-gauge eye falling and the rings staying grey and unresolved"),
 (11, 18, "push-detail", "medium", "eye", "ridge-easel-key", "eye-level-immersive", "single-object-void", "assemble-build", "data-as-subject", "carried-element", "carry", "The answer key",
  "Back at the easel beside Yoo the tracing peels back to show the photo underneath, buzzers on unblotched silvering stands turn into grey rings, a pencil writes PROBABLY, and the dial's face card gets a dashed PROBABLY"),
 (12, 20, "map-territory", "extreme-wide", "high", "basin-return", "orbital-aerial", "map-territory", "vertical-rise", "multiplicity-swarm", "graphic-match", "match", "Beyond the lines",
  "Tight on one grey ring the view pulls out over the basin to dozens of rings beyond the flight line, and the far cabin's faded sheet turns legible, A SITE NOT SURVEYED SINCE 2020"),
 (13, 21, "two-up", "wide", "ground", "ridge-turn", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "hard-cut", "carry", "The map points",
  "On the ridge Yoo stands between Sharp Eye with its ribbon and Free Eye with its rings, bends its spout at one ring by the far cabin, and the Cub draws a dashed plan and flies one calm bend to it"),
 (14, 23, "macro-closeup", "insert", "eye", "leaf-closer", "macro-closeup", "single-object-void", "radial-emanate", "single-organic-hero", "match-cut", "match", "Where first",
  "The leaf from the open fills the frame again with the Cub's bent magenta line crossing the sky behind it"),
]

AMBIENT = {1: "aspen leaves rattling in a breeze, a far plane", 2: "wind and a small plane's drone", 3: "spruce wind, a far river", 4: "spruce wind",
           5: "a soft orbital hum", 6: "spruce wind on the ridge", 7: "spruce wind", 8: "high wind", 9: "ridge wind", 10: "a plane's drone, wind",
           11: "spruce wind", 12: "high wind", 13: "spruce wind, a plane passing", 14: "aspen leaves rattling"}
CENTER = {1: "the leaf at x540 y900", 2: "the Cub then the basin at x540 y960", 3: "YOO at x540 y1000", 4: "Yoo's bend at x540 y960", 5: "SHARP EYE and FREE EYE at x540 y760",
          6: "the reference sheet and Yoo at x600 y900", 7: "the lifted tracing corner in the porthole at x540 y920", 8: "the far valleys at x540 y960", 9: "the stamp and scoreboard at x540 y900",
          10: "the Cub at x540 y880", 11: "the peeled tracing at x620 y940", 12: "the far cabin at x540 y920", 13: "YOO and the two eyes at x540 y940", 14: "the leaf at x540 y900"}
HERO = {
 1: ("aspen leaf + silver tunnels + aspen stand", "primary the leaf 60%, secondary the stand 25%, tertiary the Cub 15%"),
 2: ("Super Cub + magenta line + basin + fog + cabin", "primary the line and basin 50%, secondary the Cub 30%, tertiary the cabin 20%"),
 3: ("Yoo + spruce ridge + journal sheet", "primary Yoo 60%, secondary the ridge 25%, tertiary the sheet 15%"),
 4: ("Yoo's portholes + travelling picture", "primary the picture in the portholes 55%, secondary Yoo's face 35%, tertiary the map 10%"),
 5: ("Sharp Eye + Free Eye + canopy squares", "primary the squares 50%, secondary the satellites 40%, tertiary the canopy 10%"),
 6: ("reference sheet + tracing + 25 blotches + hatching + seesaw + Yoo spout", "primary the sheets 55%, secondary the seesaw 30%, tertiary Yoo 15%"),
 7: ("Yoo's porthole + lifted tracing corner + Sharp Eye ribbon", "primary the lifted tracing corner 55%, secondary the porthole ring 30%, tertiary Sharp Eye 15%"),
 8: ("far valleys + grey rings", "primary the rings 50%, secondary the valleys 40%, tertiary the satellites 10%"),
 9: ("BETTER stamp + hook + blank scoreboard", "primary the stamp and hook 50%, secondary the scoreboard 35%, tertiary the rings 15%"),
 10: ("Super Cub + fuel-gauge eye + grey rings", "primary the Cub 55%, secondary the rings 30%, tertiary the aspens 15%"),
 11: ("peeled tracing + photo + grey rings + pencil + Yoo", "primary the peeled tracing 50%, secondary the rings 35%, tertiary the pencil 15%"),
 12: ("basin + rings beyond the line + far cabin", "primary the cabin 45%, secondary the rings 40%, tertiary the line 15%"),
 13: ("Yoo + Sharp Eye ribbon + Free Eye rings + Cub plan line", "primary Yoo 50%, secondary the two eyes 30%, tertiary the Cub 20%"),
 14: ("aspen leaf + bent magenta line", "primary the leaf 65%, secondary the line 25%, tertiary the sky 10%"),
}
PARTS = {1: 40, 2: 52, 3: 48, 4: 56, 5: 44, 6: 60, 7: 34, 8: 46, 9: 38, 10: 42, 11: 44, 12: 50, 13: 46, 14: 36}
KICKS = (12, 27)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "craneDown", 4: "dollyThrough", 5: "truckAcross", 6: "truckAcross", 7: "craneDown", 8: "truckAcross",
          9: "craneDown", 10: "truckAcross", 11: "dollyThrough", 12: "riseWith", 13: "truckAcross", 14: "dollyThrough"}

PALETTE = ("August late-morning Interior: cerulean sky #BFD6E2, spruce teal #1F4A44, aspen jade #7FA35A, birch-white bark #EDEBE2, Tanana silt #6F9AA8 and gravel #B9AE98; "
           "Yoo cream enamel #F2E9D6, marigold pupil #F2A23A; magenta #C43A7A Cub and flight-line; pearl silver #EEF0FA observed damage, hatched silver model output, dashed steel #8A9096 rings unchecked; chartreuse hits, brick false-alarm buzzers")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-11-29", "slug": "past-the-flight-line", "title": "Past the Flight Line",
        "concept": ("A UAF-led team with the U.S. Forest Service (Remote Sensing, November 23rd) trained a deep learning U-Net to map aspen leafminer damage across Interior Alaska from satellite images, "
                    "once on sharp 3 m commercial PlanetScope images and once on free 10 m Sentinel-2. On an independent test region the sharp model found 80 percent of the reference map's damage, the free one 64, F1 0.53 and 0.36. "
                    "Far from where they trained the free model mapped damage more widely, though the abstract gives no accuracy there, and both mapped more than the hand-drawn reference, which the authors say probably misses some stands. "
                    "Both found damage beyond the aerial survey flight lines, including a site not surveyed since 2020. The authors call it a trade-off and say such models can complement the surveys. "
                    "Drawn as YOO, a cream-enamel playground chute bent into a U on a ridge above the Tanana, a magenta Super Cub flying its line, two satellite eyes, a reference sheet under a hand-drawn tracing on an easel beside Yoo, a far trapper cabin, and grey rings for every ungraded detection."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "orbital-aerial", "motion_vector": "vertical-rise", "hero_treatment": "structure-as-subject", "layout": "stacked-layers",
                        "register": "cartoon-exterior-boreal-daylight", "palette": PALETTE, "camera_strategy": "macro-leaf-to-orbit-rises-and-ground-level-ridge",
                        "light_story": "a bright, warm, sunlit August late morning, clear and high, with the haze of the unknown rolling in and thinning",
                        "metaphor": "a playground-chute U that squeezes a picture into a map, a plane's thin line across a huge basin, and grey rings that wait to be checked"},
        "signature_shot": 2,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 11-28 a warm umber drafting den lit from below by amber vellum with an ultramarine pen tracing tiles on a light table; 11-27 a late-June evening storm on a sedge ridge with a faced glass hero and apricot light; "
                            "11-26 celadon CT tile under a bone lightbox indoors; 11-25 bone noon snow at a rail fork. This film is outdoors in August late morning under a hard high sun, teal spruce, green aspens and washed sky, "
                            "with a cream-enamel opaque steel chute hero (not glass, not a pen) and a magenta flight line. Honest overlaps: 11-28 also showed deep learning on satellite imagery; here there is no light table, no tracing, no tiles on a table, and the imagery is seen through portholes and from orbit. "
                            "11-27 was also an Interior exterior; here the light is high noon-like late morning with short shadows, not low evening sun."),
        "treatment": {"title": "Past the Flight Line", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "A single green aspen leaf on its stem fills the frame against a washed blue sky; at 0.2 s a gust flips it and it flashes silver while the magenta Cub buzzes across the sky behind it",
                 "headline": "INTERIOR ALASKA · LATE SUMMER", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is the aspen leaf flipping silver with the Cub's straight dashed line behind it; the last shot returns to the same leaf with the Cub's line now bent toward the far cabin."},
        "open_loop": {"plant_t": b_at(9), "pay_t": b_at(35), "plant_glow_s": 0.5, "plant_sfx": "ping", "what": "When was the far cabin's sheet last surveyed? Planted as a weathered trapper cabin glinting far past the Cub's line with a faded survey sheet nailed to its wall, its date too faded to read, while the line runs on without turning; paid when a grey ring settles round the cabin and the sheet's date turns legible, A SITE NOT SURVEYED SINCE 2020."},
        "open_loop_2": {"plant_t": b_at(19), "pay_t": b_at(31), "what": "What is under the tracing's lifted corner? Planted as the reference sheet flips open with one corner of its hand-drawn tracing lifted, then seen flapping through Yoo's porthole under DRAWN BY HAND; paid when the tracing peels back to show silvering stands with no blotch, and buzzer-tagged false alarms sitting on them turn into grey rings, BOTH MAPPED MORE THAN THE HAND-DRAWN REFERENCE."},
        "throughline": {"object": "the Cub's magenta flight line", "lands_in_button": "the magenta line bent off its straight track toward the far cabin, crossing the sky behind the leaf from the open",
                        "states": [
                            {"at_s": b_at(1), "state": "L0 one straight dashed magenta line across the sky behind the leaf"},
                            {"at_s": b_at(8), "state": "L1 a hairline across the whole basin with fog rolling in on both sides"},
                            {"at_s": b_at(19), "state": "L2 seen at the horizon behind the easel, running past the test region and not across it"},
                            {"at_s": b_at(25), "state": "L3 absent from the far valleys, the rings appearing where no line runs"},
                            {"at_s": b_at(34), "state": "L4 grey rings standing on both sides of it beyond its reach"},
                            {"at_s": b_at(38), "state": "L5 bent off its straight track toward the single ring by the far cabin"}]},
        "reveals": [
            {"t": b_at(7), "type": "scale-pullback", "what": "the view rises from the Cub until its line is a hairline across the whole Interior basin", "hold_s": 0.7},
            {"t": b_at(16), "type": "morph-to-chart", "what": "the forest picture pops out of Yoo's right mouth as a dark map of grey rings", "hold_s": 0.6},
            {"t": b_at(20), "type": "build-on", "what": "Sharp Eye's hatching covers 20 of the 25 blotches on the sheet", "hold_s": 0.6},
            {"t": b_at(26), "type": "scale-pullback", "what": "grey rings pop up across far valleys with no flight line", "hold_s": 0.7},
            {"t": b_at(41), "type": "build-on", "what": "buzzers on silvering stands the tracing missed turn into grey rings", "hold_s": 0.6},
            {"t": b_at(34), "type": "scale-pullback", "what": "tight on one grey ring the view pulls out to dozens beyond the flight line", "hold_s": 0.8}, {"t": b_at(35), "type": "build-on", "what": "the far cabin's faded sheet turns legible, A SITE NOT SURVEYED SINCE 2020", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 5, "offset": 0.0, "level": 1.15}, {"line": 7, "offset": 0.0, "level": 0.9},
            {"line": 9, "offset": 0.0, "level": 1.1}, {"line": 11, "offset": 0.0, "level": 1.15}, {"line": 15, "offset": 0.0, "level": 0.85},
            {"line": 18, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(35) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(35) + 0.5, 3), "level": 1.0},
            {"line": 22, "offset": 0.0, "level": 1.1}, {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 4, "dip_at": round(b_at(35) - 0.5, 3), "riser_at": round(b_at(34) - 1.0, 3), "silence_at": round(b_at(35) - 0.5, 3),
            "payoff_at": b_at(35), "button_pattern": "callback", "interrupt_at": b_at(27), "extra_dips": []},
    }


def build():
    starts, real = base.line_starts()
    end = starts["end"]
    words = base.load_words() if real else {}
    book = AnchorBook(words, real=real, lines=LINES)

    def at(line, anc):
        nxt = starts.get(line + 1, end)
        if isinstance(anc, tuple):
            want, nth = anc
            return book.word(line, want, nth, starts[line], nxt)
        return starts[line] + anc * (nxt - starts[line])

    def shot_for(line):
        return max(i for i, row in enumerate(S, 1) if row[1] <= line)

    beats = []
    for (bid, line, anc, sfx, subj, act, emo, ann, reaction, rehook) in B:
        sh = shot_for(line)
        shows = f"{subj} {act}" + (f", a plate reads {ann}" if ann else "")
        a = round(at(line, anc), 3)
        beats.append({
            "id": bid, "shot": sh, "at_s": a, "vo_line": line,
            "anchor": {"vo_line": line, "fraction": anc if not isinstance(anc, tuple) else 0.0, "offset": round(a - starts[line], 3)},
            "offset": round(a - starts[line], 3), "vo": LINES[line], "phrase": base._phrase(line, anc),
            "shows": shows, "sfx": sfx, "means": (ann or act).lower(), "rehook": rehook if rehook.startswith("rehook") else "",
            "draw": {"subject": subj, "action": act, "emotion": emo, "annotation": ann},
            "plate_at": PLATE_AT[bid], "claims": CLAIM_MAP[bid],
            "choreo": {"primary": shows, "reaction": reaction, "ambient": AMBIENT[S[sh - 1][0]]},
        })
    for b in beats:
        if b["id"] in KICKS:
            b["kick"] = True
    beats.sort(key=lambda b: (b["at_s"], b["id"]))
    for lo, hi in ((25, 38), (55, 72), (88, 104)):
        seen = False
        for b in beats:
            if lo <= b["at_s"] <= hi and b["rehook"]:
                if seen:
                    b["rehook"] = ""
                seen = True
    for i, b in enumerate(beats):
        nx = beats[i + 1]["at_s"] if i + 1 < len(beats) else end
        b["t"] = f"{b['at_s']:.3f}-{nx:.3f}"

    shots = []
    for idx, (sid, line, framing, scale, height, stage, pov, layout, mv, hero_t, trans, thread, title, means) in enumerate(S, 1):
        st = round(starts[line], 3)
        shots.append({
            "title": title, "vo_line": line, "framing": framing, "scale": scale, "height": height, "stage": stage,
            "pov": pov, "layout": layout, "motion_vector": mv, "hero_treatment": hero_t,
            "camera": CAMERA[sid], "transition_in": trans, "thread": thread, "stage3d": "planes",
            "centered": CENTER[sid], "means": means, "ambient": AMBIENT[sid],
            "hero": {"name": HERO[sid][0], "parts": PARTS[sid], "zones": 3, "detail_note": HERO[sid][1]},
            "id": idx, "start_s": st,
        })
    for i, s in enumerate(shots):
        nx = shots[i + 1]["start_s"] if i + 1 < len(shots) else end
        s["t"] = f"{s['start_s']:.3f}-{nx:.3f}"

    def b_at(i):
        return next(b for b in beats if b["id"] == i)["at_s"]

    ad = json.loads((OUT / "art_direction.json").read_text())
    tr = (OUT / "treatment.md").read_text().splitlines()
    board = BOARD_HEAD(b_at, end, ad, tr)
    board.update({"shots": shots, "beats": beats})
    board["throughline"]["states"].sort(key=lambda x: x["at_s"])
    order = sorted(board["beats"], key=lambda b: (b["at_s"], b["id"]))
    ids = {b["id"]: rank for rank, b in enumerate(order, 1)}
    for b in board["beats"]:
        b["key"] = b["id"]
        b["id"] = ids[b["key"]]
    board["beats"].sort(key=lambda b: b["id"])
    board["_ids"] = ids
    book.raise_if_missing("board_1129 conform")
    return board, real


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1129Ids.ts").write_text(
        "// GENERATED by scripts/board_1129.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
