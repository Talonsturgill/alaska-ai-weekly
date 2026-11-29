#!/usr/bin/env python3
"""2026-11-29 "The Map Points": the storyboard as DATA, plus its conform step.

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
 (1, 0, 0.0, "whoosh", "a single aspen leaf on its long stem", "flips in a gust and flashes silver as the magenta Super Cub buzzes across the sky behind it trailing a dashed magenta line", "curious", "INTERIOR ALASKA · LATE SUMMER", "the leaf spins back and settles", ""),
 (2, 0, W("silver."), "shimmer", "the silver on the leaf", "catches the high sun and a whole aspen crown behind it flickers silver and green", "wonder", "SINCE AT LEAST 2003 · INTERIOR ALASKA", "the crown shivers", ""),
 (3, 1, 0.0, "squeak", "a silver tunnel inside the leaf", "wriggles across the leaf from the inside as a tiny yellow larva dot pushes its head forward", "curious", "ASPEN LEAFMINER · LARVAE TUNNEL INSIDE THE LEAF", "the leaf twitches on its stem", ""),
 (4, 1, W("tunnel"), "scribble", "a second tunnel", "branches off the first and doubles back, both trails flashing silver as the leaf turns", "curious", "LARVAE TUNNEL INSIDE THE LEAF", "the leaf turns in the breeze", ""),
 (5, 2, 0.0, "rustle", "the aspen stand behind the leaf", "pulls into focus, white trunks standing tall and alive, silver flecks in green crowns, a thin growth ring sliding out of a cut stump at their feet", "steady", "\"THEY HAVEN'T KILLED MANY OUTRIGHT\" · DIANE WAGNER, UAF · PER ALASKA SCIENCE FORUM", "the crowns sway", ""),
 (6, 3, 0.0, "rush", C, "swoops in and drops low past overhead, its belly camera blinking as stands directly under its dashed magenta line light up silver one by one", "proud", "ANNUAL AERIAL DETECTION SURVEYS", "the line unspools behind the tail", ""),
 (7, 3, W("surveys."), "swoosh", "the view", "rises straight up past the Cub until its magenta line is a hairline across a whole green Interior basin with the Tanana bending through it, silver only on the narrow band under the line", "wonder", "ANNUAL AERIAL DETECTION SURVEYS", "the Cub shrinks to a speck", ""),
 (8, 4, 0.0, "rumble", "grey fog", "rolls in over the forest on both sides of the magenta line, leaving only the narrow lit band", "uneasy", "COSTLY · HOLES IN SPACE AND TIME · PER THE PAPER", "the Cub's speck flickers through a cloud", "rehook: grey fog rolls over the basin on both sides of the plane's thin line"),
 (9, 4, 0.3, "ping", "a weathered survey stake on a far ridge", "glints once far past the line, a cobweb on it and its tag turned face down, as the Cub's line runs on without turning", "uneasy", "FAR PAST THE LINE", "the cobweb trembles", ""),
 (10, 5, 0.0, "hum", "two satellites", "slide into view high above the Interior's curve, lenses turning down toward the fogged basin", "curious", "SATELLITE · NEURAL NETWORK", "their solar panels catch the sun", ""),
 (11, 5, W("fly?"), "blip", "a question mark", "pulses over the fog on both sides of the magenta line", "curious", "WHERE THE PLANES DON'T FLY?", "the fog swirls", ""),
 (12, 6, 0.0, "clank", Y, "rises up out of the spruce on a ridge above the Tanana, lands on its steel cradle with a squash and blinks its porthole eyes open", "wonder", "UAF-LED TEAM · WITH THE U.S. FOREST SERVICE", "spruce needles shake loose", "rehook: Yoo rises out of the spruce and lands on its cradle with a squash"),
 (13, 6, W("tried."), "tap", "a journal sheet", "drops onto a spruce trunk beside Yoo and pins itself there", "steady", "REMOTE SENSING · NOVEMBER 23RD", "the sheet flaps once", ""),
 (14, 7, 0.0, "boing", Y, "puffs up proud as a plate drops onto its top", "proud", "DEEP LEARNING · U-NET", "its rivets twinkle", ""),
 (15, 8, 0.0, "slide", "a satellite picture of forest", "drops into Yoo's left mouth and slides down past three portholes, getting blockier", "curious", "IN · A PICTURE", "Yoo's eyes follow it down", ""),
 (16, 8, W("climbs"), "pop", "the picture", "squeezes through Yoo's bend as its cheeks puff and its eyes squint, then climbs the right arm and pops out the top as a dark map with silver hatching", "strain", "IN · A PICTURE · OUT · A MAP", "Yoo exhales with relief", ""),
 (17, 9, 0.0, "whirr", SH, "drops a neat grid of small squares onto the canopy below, each square crisp", "proud", "PLANETSCOPE · 3 M · COMMERCIAL", "its price tag swings", "rehook: the sharp satellite drops a crisp grid of small squares onto the canopy"),
 (18, 10, 0.0, "thump", FR, "drops one fat square that blankets three by three of Sharp Eye's little squares, 9 of the small squares under one big one", "steady", "SENTINEL-2 · 10 M · FREE", "aspens peek out from under it", ""),
 (19, 11, 0.0, "clack", "a cool white reference sheet on a driftwood easel on a gravel bar", "flips open on its clipboard showing 25 solid silver blotches drawn by hand, the magenta flight line across its top and its lower corner folded behind the clipboard", "steady", "INDEPENDENT TEST REGION", "the easel wobbles in the gravel", ""),
 (20, 11, W("eighty"), "tick", "Sharp Eye's hatched outlines", "snap onto the sheet one by one until 20 of 25 blotches carry silver hatching", "proud", "INDEPENDENT TEST REGION · 80% VS 64% OF REFERENCE DAMAGE", "Sharp Eye polishes its lens", ""),
 (21, 11, W("sixty-four."), "tock", "Free Eye's hatched outlines", "snap onto a second copy of the sheet until 16 of 25 blotches carry hatching", "steady", "INDEPENDENT TEST REGION · 80% VS 64% OF REFERENCE DAMAGE", "Free Eye's card flutters", ""),
 (22, 12, 0.0, "clink", "a driftwood seesaw", "tips as green hit chips and red false-alarm buzzers drop onto its two ends, and two needles swing to their marks on a dial that runs from 0 to 1", "steady", "TEST REGION · F1 0.53 VS 0.36", "the seesaw rocks and settles", "rehook: a driftwood seesaw tips as hit chips and false-alarm buzzers drop on it"),
 (40, 12, W("three"), "ding", "the two needles on the driftwood dial", "stop and quiver, Sharp Eye's just past the middle at 0.53 and Free Eye's lower at 0.36, the dial's far end at 1 left empty", "steady", "TEST REGION · F1 0.53 VS 0.36", "the dial's glass glints", ""),
 (41, 18, W("Both"), "thock", "the pencil-drawn edge line on the sheet", "runs across the paper and stops short where the folded-out forest begins, a pencil dropping onto it", "curious", "THE HAND-DRAWN REFERENCE", "the pencil rolls", ""),
 (23, 13, 0.0, "stamp", SH, "takes a bow over the seesaw as a small ribbon drops beside its 0.53 needle", "proud", "TEST REGION · F1 0.53 VS 0.36", "its price tag swings", ""),
 (24, 13, W("hand."), "pencil", "the reference sheet's lower corner", "is folded behind the clipboard, pencil marks running off the visible edge", "uneasy", "DRAWN BY HAND", "the folded corner flaps once in the wind", ""),
 (25, 14, 0.0, "swish", "the view", "travels far over new valleys and ridges with no flight line under them", "curious", "FAR FROM WHERE THEY TRAINED", "cloud shadows slide over the valleys", ""),
 (26, 14, W("widely"), "blip", "hollow dashed grey rings", "drop onto the far valleys, many from Free Eye and fewer from Sharp Eye, none of them silver", "curious", "DISTANT SITES · SENTINEL-2 MAPPED MORE", "Free Eye squints proudly", ""),
 (27, 15, 0.0, "slam", "a big rubber stamp marked better", "swings down toward the grey rings and a long vaudeville hook yanks it off frame before it lands", "surprised", "MAPPED MORE ISN'T PROVEN RIGHT", "the hook rattles away", "rehook: a big BETTER stamp swings down and a vaudeville hook yanks it away"),
 (28, 16, 0.0, "creak", "a blank scoreboard on a post on the far ridge", "swings around to face us with nothing written on it", "uneasy", "NO SCORE OUT HERE", "the post creaks", ""),
 (29, 17, 0.0, "drone", C, "banks hard off its line and chases a string of grey rings over the horizon as its fuel-gauge eye drops toward empty", "worried", "A LOOSER MAP · OUR READ", "its prop sputters", ""),
 (30, 17, W("chasing"), "crack", "the grey ring the Cub reaches", "cracks apart and falls away over plain green aspens", "worried", "SILVER THAT ISN'T THERE?", "the Cub's eye squints", ""),
 (31, 18, 0.0, "fold", "the reference sheet's folded corner", "swings out from behind the clipboard showing more forest past the hand-drawn edge", "surprised", "THE ANSWER KEY", "the clipboard clatters", "rehook: the sheet's folded corner swings out showing forest past the hand-drawn edge"),
 (32, 18, W("probably"), "shimmer", "hatched outlines from both models", "light up on stands in that folded-out forest that have no hand-drawn blotch under them", "curious", "BOTH MAPPED MORE THAN THE HAND-DRAWN REFERENCE", "Yoo leans in from the frame edge", ""),
 (33, 19, 0.0, "scrape", "a pencil", "writes a small PROBABLY beside the sheet's edge, dashed", "steady", "SCORES GRADE AGAINST A LIKELY PARTIAL MAP", "the easel settles", ""),
 (34, 20, 0.0, "rush", "the view", "sweeps out over the basin as hollow grey rings appear beyond both sides of the magenta flight line", "wonder", "DAMAGE BEYOND THE FLIGHT LINES", "the fog thins", "rehook: the view sweeps over the basin as rings appear beyond the flight lines"),
 (35, 20, W("since"), "snap", "the cobwebbed stake's tag on the far ridge", "flips face up as a grey ring settles around it and the cobweb snaps", "wonder", "A SITE NOT SURVEYED SINCE 2020", "the stake shakes off its cobweb", ""),
 (36, 21, 0.0, "swing", Y, "turns on its ridge as two satellites hang level on a balance beam over the basin, neither side lower", "steady", "A TRADE-OFF · PER THE AUTHORS", "the beam sways and settles level", ""),
 (37, 21, W("complement"), "chime", Y, "bends its right spout like a pointing finger toward the far ridge's stake", "proud", "\"CAN COMPLEMENT AERIAL SURVEYS\" · PER THE PAPER", "its pupils lock on the ridge", ""),
 (38, 22, 0.0, "swell", C, "banks off its straight line and flies toward the stake Yoo points at, its new magenta line bending through the grey rings", "determined", "THE MAP POINTS · THE PLANE CHECKS", "Yoo watches it go", ""),
 (39, 23, 0.0, "whoosh", "the aspen leaf from the open", "fills the frame again and the Cub's bent magenta line crosses the sky behind it", "curious", "NEXT SUMMER · WHERE FIRST?", "the leaf flips silver once", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({1: "lower-third", 6: "lower-third", 12: "lower-third", 19: "lower-third", 34: "lower-third", 39: "lower-third"})
CLAIM_MAP = {1: ["c4"], 2: ["c4"], 3: ["c3"], 4: ["c3"], 5: ["c5"], 6: ["c6"], 7: ["c6"], 8: ["c7"], 9: ["narration"], 10: ["narration"], 11: ["narration"],
             12: ["c2"], 13: ["c1"], 14: ["c8"], 15: ["c8"], 16: ["c8"], 17: ["c9"], 18: ["c10"], 19: ["c11"], 20: ["c11"], 21: ["c11"], 22: ["c12"], 23: ["c12"],
             24: ["c13"], 25: ["c14"], 26: ["c14"], 27: ["c14"], 28: ["c14"], 29: ["narration"], 30: ["narration"], 31: ["c13"], 32: ["c13"], 33: ["c13"], 40: ["c12"], 41: ["c13"],
             34: ["c15"], 35: ["c16"], 36: ["c17"], 37: ["c18"], 38: ["c18"], 39: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "leaf-macro", "macro-closeup", "single-object-void", "radial-emanate", "single-organic-hero", "", "", "Silver leaf",
  "A single aspen leaf flips silver in the late-morning sun as the magenta Cub crosses the sky behind it, silver tunnels wriggle across it from inside, then the alive aspen stand behind it pulls into focus"),
 (2, 3, "wide-establish", "extreme-wide", "high", "interior-aerial", "orbital-aerial", "stacked-layers", "vertical-rise", "landscape-as-subject", "match-action", "travel", "Where the planes fly",
  "The Cub roars past low with its belly camera lighting the stands under its line, the view rises until the line is a hairline across the whole Interior basin, fog rolls in on both sides, a cobwebbed stake glints far off, and two satellites slide in over the curve"),
 (3, 6, "subject-portrait", "medium", "ground", "tanana-ridge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "hard-cut", "carry", "The ridge",
  "On a spruce ridge above the Tanana, Yoo rises out of the trees onto its steel cradle and blinks awake as a journal sheet pins itself to a trunk"),
 (4, 8, "push-detail", "close", "eye", "yoo-cutaway", "exploded-diagram", "single-object-void", "vertical-descent", "structure-as-subject", "match-action", "build", "The squeeze",
  "Close on Yoo, a forest picture slides down its left arm past the portholes, squeezes through the bend as its cheeks puff, and climbs the right arm to pop out as a hatched map"),
 (5, 9, "two-up", "wide", "high", "orbit", "instrument-screen", "fullbleed-split", "vertical-descent", "multiplicity-swarm", "map-travel", "travel", "Two eyes",
  "High over the Interior, Sharp Eye drops a crisp grid of small squares on the canopy and Free Eye drops one fat square over nine of them"),
 (6, 11, "data-panel", "medium", "eye", "gravel-bar-test", "instrument-screen", "grid-modular", "assemble-build", "data-as-subject", "hard-cut", "build", "The test region",
  "On a Tanana gravel bar the reference sheet flips open with 25 silver blotches, Sharp Eye's hatching covers 20 and Free Eye's 16, and a driftwood seesaw of hit chips and false-alarm buzzers swings two needles to 0.53 and 0.36"),
 (7, 13, "alt-vantage", "close", "overhead", "reference-sheet", "top-down-map", "single-object-void", "push-in-only", "data-as-subject", "match-action", "carry", "Drawn by hand",
  "From straight above the easel, Sharp Eye bows beside its ribbon and the camera pushes to the sheet's lower corner folded behind the clipboard"),
 (8, 14, "map-territory", "extreme-wide", "high", "far-valleys", "orbital-aerial", "map-territory", "radial-emanate", "landscape-as-subject", "map-travel", "travel", "Far from home",
  "The view travels over far valleys with no flight line, and hollow grey rings pop up across them, more from Free Eye than Sharp Eye, none silver"),
 (9, 15, "subject-portrait", "medium", "low", "far-ridge-score", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "data-as-subject", "hard-cut", "carry", "No score out here",
  "On the far ridge a BETTER stamp swings down at the grey rings and a vaudeville hook yanks it away, and a blank scoreboard swings round with nothing on it"),
 (10, 17, "alt-vantage", "wide", "eye", "cub-chase", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "travel", "Chasing silver",
  "Alongside the Cub as it chases a string of grey rings over the horizon, its fuel-gauge eye dropping, one ring fizzling over plain green aspens"),
 (11, 18, "push-detail", "medium", "eye", "gravel-bar-key", "eye-level-immersive", "single-object-void", "assemble-build", "data-as-subject", "carried-element", "carry", "The answer key",
  "Back at the easel the folded corner swings out showing forest past the hand-drawn edge, both models' hatching lights stands there with no blotch, and a pencil writes PROBABLY"),
 (12, 20, "map-territory", "extreme-wide", "high", "basin-return", "orbital-aerial", "map-territory", "vertical-rise", "multiplicity-swarm", "graphic-match", "match", "Beyond the lines",
  "The view sweeps out over the basin as grey rings appear beyond the flight line and the far stake's tag flips to A SITE NOT SURVEYED SINCE 2020"),
 (13, 21, "two-up", "wide", "ground", "ridge-turn", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "hard-cut", "carry", "The map points",
  "On the ridge Yoo turns as two satellites hang level on a balance beam, then bends its spout toward the far stake, and the Cub banks off its line toward it"),
 (14, 23, "macro-closeup", "insert", "eye", "leaf-closer", "macro-closeup", "single-object-void", "radial-emanate", "single-organic-hero", "match-cut", "match", "Where first",
  "The leaf from the open fills the frame again with the Cub's bent magenta line crossing the sky behind it"),
]

AMBIENT = {1: "aspen leaves rattling in a breeze, a far plane", 2: "wind and a small plane's drone", 3: "spruce wind, a far river", 4: "spruce wind",
           5: "a soft orbital hum", 6: "river riffle over gravel, wind", 7: "river riffle", 8: "high wind", 9: "ridge wind", 10: "a plane's drone, wind",
           11: "river riffle", 12: "high wind", 13: "spruce wind, a plane passing", 14: "aspen leaves rattling"}
CENTER = {1: "the leaf at x540 y900", 2: "the Cub then the basin at x540 y960", 3: "Yoo at x540 y1000", 4: "Yoo's bend at x540 y960", 5: "SHARP EYE and FREE EYE at x540 y760",
          6: "the reference sheet at x540 y900", 7: "the folded corner at x600 y980", 8: "the far valleys at x540 y960", 9: "the stamp and scoreboard at x540 y900",
          10: "the Cub at x540 y880", 11: "the folded corner at x620 y940", 12: "the far stake at x540 y920", 13: "Yoo and the beam at x540 y940", 14: "the leaf at x540 y900"}
HERO = {
 1: ("aspen leaf + silver tunnels + aspen stand", "primary the leaf 60%, secondary the stand 25%, tertiary the Cub 15%"),
 2: ("Super Cub + magenta line + basin + fog + stake", "primary the line and basin 50%, secondary the Cub 30%, tertiary the stake 20%"),
 3: ("Yoo + spruce ridge + journal sheet", "primary Yoo 60%, secondary the ridge 25%, tertiary the sheet 15%"),
 4: ("Yoo's portholes + travelling picture", "primary the picture in the portholes 55%, secondary Yoo's face 35%, tertiary the map 10%"),
 5: ("Sharp Eye + Free Eye + canopy squares", "primary the squares 50%, secondary the satellites 40%, tertiary the canopy 10%"),
 6: ("reference sheet + 25 blotches + hatching + seesaw", "primary the sheets 55%, secondary the seesaw 30%, tertiary the satellites 15%"),
 7: ("reference sheet + folded corner + ribbon", "primary the folded corner 55%, secondary the sheet 30%, tertiary Sharp Eye 15%"),
 8: ("far valleys + grey rings", "primary the rings 50%, secondary the valleys 40%, tertiary the satellites 10%"),
 9: ("BETTER stamp + hook + blank scoreboard", "primary the stamp and hook 50%, secondary the scoreboard 35%, tertiary the rings 15%"),
 10: ("Super Cub + fuel-gauge eye + grey rings", "primary the Cub 55%, secondary the rings 30%, tertiary the aspens 15%"),
 11: ("folded corner + hatching outside the blotches + pencil", "primary the corner 50%, secondary the hatching 35%, tertiary the pencil 15%"),
 12: ("basin + rings beyond the line + far stake", "primary the stake 45%, secondary the rings 40%, tertiary the line 15%"),
 13: ("Yoo + balance beam + Cub banking", "primary Yoo 50%, secondary the beam 30%, tertiary the Cub 20%"),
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
        "run_date": "2026-11-29", "slug": "the-map-points", "title": "The Map Points",
        "concept": ("A UAF-led team with the U.S. Forest Service (Remote Sensing, November 23rd) trained a deep learning U-Net to map aspen leafminer damage across Interior Alaska from satellite images, "
                    "once on sharp 3 m commercial PlanetScope images and once on free 10 m Sentinel-2. On an independent test region the sharp model found 80 percent of the reference map's damage, the free one 64, F1 0.53 and 0.36. "
                    "Far from where they trained the free model mapped damage more widely, though the abstract gives no accuracy there, and both mapped more than the hand-drawn reference, which the authors say probably misses some stands. "
                    "Both found damage beyond the aerial survey flight lines, including a site not surveyed since 2020. The authors call it a trade-off and say such models can complement the surveys. "
                    "Drawn as YOO, a cream-enamel playground chute bent into a U on a ridge above the Tanana, a magenta Super Cub flying its line, two satellite eyes, a reference sheet on a gravel-bar easel, and grey rings for every ungraded detection."),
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
        "treatment": {"title": "The Map Points", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "A single green aspen leaf on its stem fills the frame against a washed blue sky; at 0.2 s a gust flips it and it flashes silver while the magenta Cub buzzes across the sky behind it",
                 "headline": "INTERIOR ALASKA · LATE SUMMER", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is the aspen leaf flipping silver with the Cub's straight dashed line behind it; the last shot returns to the same leaf with the Cub's line now bent toward the far ridge."},
        "open_loop": {"plant_t": b_at(9), "pay_t": b_at(35), "plant_glow_s": 0.5, "plant_sfx": "ping", "what": "What is the cobwebbed stake on the far ridge? Planted as a weathered survey stake glinting far past the Cub's line, its tag face down and a cobweb on it, while the line runs on without turning; paid when its tag flips face up, A SITE NOT SURVEYED SINCE 2020, as a grey ring settles round it and the cobweb snaps."},
        "open_loop_2": {"plant_t": b_at(19), "pay_t": b_at(31), "what": "What is behind the reference sheet's folded corner? Planted as the hand-drawn sheet's lower corner folded behind the clipboard when it flips open on the gravel bar, then pushed in on under DRAWN BY HAND; paid when it swings out showing forest past the hand-drawn edge where both models' hatching lights stands with no blotch, BOTH MAPPED MORE THAN THE HAND-DRAWN REFERENCE."},
        "throughline": {"object": "the Cub's magenta flight line", "lands_in_button": "the magenta line bent off its straight track toward the far stake, crossing the sky behind the leaf from the open",
                        "states": [
                            {"at_s": b_at(1), "state": "L0 one straight dashed magenta line across the sky behind the leaf"},
                            {"at_s": b_at(8), "state": "L1 a hairline across the whole basin with fog rolling in on both sides"},
                            {"at_s": b_at(19), "state": "L2 drawn across the top of the reference sheet on the gravel bar"},
                            {"at_s": b_at(25), "state": "L3 absent from the far valleys, the rings appearing where no line runs"},
                            {"at_s": b_at(34), "state": "L4 grey rings standing on both sides of it beyond its reach"},
                            {"at_s": b_at(38), "state": "L5 bent off its straight track toward the far stake through the rings"}]},
        "reveals": [
            {"t": b_at(7), "type": "scale-pullback", "what": "the view rises from the Cub until its line is a hairline across the whole Interior basin", "hold_s": 0.7},
            {"t": b_at(16), "type": "morph-to-chart", "what": "the forest picture pops out of Yoo's right mouth as a dark map with silver hatching", "hold_s": 0.6},
            {"t": b_at(20), "type": "build-on", "what": "Sharp Eye's hatching covers 20 of the 25 blotches on the sheet", "hold_s": 0.6},
            {"t": b_at(26), "type": "scale-pullback", "what": "grey rings pop up across far valleys with no flight line", "hold_s": 0.7},
            {"t": b_at(32), "type": "build-on", "what": "hatching lights stands past the sheet's hand-drawn edge", "hold_s": 0.6},
            {"t": b_at(35), "type": "build-on", "what": "the far stake's tag flips to A SITE NOT SURVEYED SINCE 2020", "hold_s": 0.8}],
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
