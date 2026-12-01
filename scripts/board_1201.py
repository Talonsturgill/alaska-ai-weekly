#!/usr/bin/env python3
"""2026-12-01 "Goes Second": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1201.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1201.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from board_anchor import AnchorBook  # noqa: E402
import board_1102 as base  # noqa: E402  (shared helpers only: line_starts, load_words, _phrase)
import board_1130 as prev  # noqa: E402  (the build() machinery, reused with this film's data)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "dispatch"
LINES = base.LINES

W = lambda w, n=1: (w, n)
C = "CORE, a faced frosted snow-core cylinder whose stacked strata are the archived forecast seasons, brass caps, a round face on the top cap"
FC = "the forecaster, a parka figure in deep teal with a fur ruff"
CARD = "the rating card, a cream five-box danger card"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "boom", C, "punches up through the snow beside the Sunburst weather mast on a Turnagain ridge, crumbs flying, and squashes on landing", "curious", "TURNAGAIN PASS", "spindrift peels off the ridge", ""),
 (2, 0, W("avalanches"), "stamp", "a tilted sign reading PREDICTS AVALANCHES?", "slams into the snow in front of CORE, who leans back from it", "surprised", "PREDICTS AVALANCHES?", "the sign wobbles on its stake", ""),
 (3, 0, W("quite,"), "swish", C, "shakes its head so hard snow sprays off its cap, and a blank rating card blows past into a gloved hand at the frame edge", "wry", "NOT QUITE", "the card flutters in the glove", ""),
 (4, 1, 0.0, "whoosh", "the view", "swings down off the ridge and tracks along the Seward Highway through the pass to a small timber office with its lit window", "steady", "CHUGACH AVALANCHE CENTER · GIRDWOOD", "a truck's lights crawl along the highway", ""),
 (5, 1, W("Girdwood"), "hum", "a snowmachine", "carves a plume across the motorized slope beside the highway", "eager", "MOTORIZED AREA OPENING NOVEMBER 25TH", "its spray drifts and settles", ""),
 (6, 1, 0.7, "page", "a trailhead forecast board", "flips its top panel down to show an empty dated slot", "steady", "DAILY FORECASTS SET TO START NOVEMBER 28TH", "the panel swings on its hinge", ""),
 (7, 2, 0.0, "door", FC, "sits at a desk by the pink window and lifts the blank rating card into the lamp light", "steady", "5 DANGER LEVELS · LOW TO EXTREME", "the lamp sways a little", ""),
 (8, 2, W("Low"), "pop", "the card's five boxes", "pop up off the card as little blocks one by one, green, yellow, orange, red, black, and land in a row on the desk", "steady", "5 DANGER LEVELS · LOW TO EXTREME", "each box pops as it lights", ""),
 (9, 3, 0.0, "page", "a bound paper", "drops onto the desk beside the card and its cover flips open", "curious", "SCHAUER AND SYKES · CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY", "loose pages lift", ""),
 (10, 3, W("subjective"), "creak", "the forecaster's pencil", "hovers and wobbles between the orange and the red box", "uneasy", "\"A LARGE DEGREE OF SUBJECTIVE JUDGMENT\" · PER THE AUTHORS", "the forecaster tilts their head", ""),
 (11, 3, W("paper"), "flutter", "old forecast pages", "pour off the desk into a snow pit and pack down into layers", "curious", "SNOW SCIENCE WORKSHOP PROCEEDINGS · WHISTLER · FALL 2026", "the layers settle with a puff", ""),
 (12, 3, W("tool"), "thump", C, "pops up out of the packed layers, blinks and sits upright on the desk", "eager", "A TOOL TO SUGGEST THE RATING", "a crumb rolls off its cap", "rehook: CORE pops up out of the packed forecast pages and blinks"),
 (13, 4, 0.0, "slide", C, "slides open into a cutaway, its season strata stacked from oldest at the bottom to newest at the top", "proud", "FORECASTS · DECEMBER 2009 TO APRIL 2025", "the strata shimmer", ""),
 (14, 4, W("three"), "rattle", "three weather-station cables", "snake down from three masts on the ridge and plug into CORE's base, one after another", "eager", "3 WEATHER STATIONS ON THE PASS", "each plug sparks", ""),
 (15, 4, W("pass."), "ping", "the Sunburst mast high on the ridge", "glows and its cups spin, a white ptarmigan on the crossarm blinking once", "steady", "SUNBURST · 3,800 FT", "the ptarmigan ruffles", ""),
 (16, 5, 0.0, "squeak", C, "folds its stubby arms and sits back, its cap slot shut, waiting", "steady", "BUILT FOR FORECASTER INPUT FIRST · MODEL RETURNS ODDS", "its eyes flick to the door", ""),
 (17, 5, W("enters"), "clip", FC, "slides the rating card, filled in pencil, into CORE's cap slot", "steady", "BUILT FOR FORECASTER INPUT FIRST · MODEL RETURNS ODDS", "the slot snaps shut on the card", ""),
 (18, 5, W("odds."), "bloop", "five rounded snow columns", "grow out of CORE's cap at five different heights, green to black", "curious", "A SPREAD OF ODDS · NOT ONE ANSWER", "the columns wobble and settle", ""),
 (19, 6, 0.0, "whirr", C + " and a faced photocopier with yesterday's sheet in its tray", "line up on a snow track lined with season-disc hurdles marked HELD OUT", "eager", "73 TO 79% · BY ELEVATION BAND · HELD-OUT SEASONS", "the copier's lid flaps", ""),
 (20, 6, W("elevation,"), "ding", "CORE's band bars for ALPINE, TREELINE and BELOW TREELINE", "fill to 79, 73 and 73 on one shared scale from zero", "proud", "73 TO 79% · BY ELEVATION BAND · HELD-OUT SEASONS", "CORE hops over a hurdle", ""),
 (21, 6, W("copying"), "type", "the SAME AS YESTERDAY copier", "spits out an identical sheet while its band bars stop lower, at 63, 67 and 68", "smug", "COPYING YESTERDAY · 63 TO 68%", "the copied sheets pile up", "rehook: the copier proudly spits out the same sheet again and its bars stop short"),
 (22, 7, 0.0, "tear", "a day card", "slams onto the corkboard on a thumbtack beside CORE, and a furled flag on a stake drops into the pencil cup below it", "curious", "PAPER'S EXAMPLE · NOVEMBER 30TH, 2023 · ALPINE · CONSIDERABLE 52%", "the pin quivers", ""),
 (23, 7, W("Considerable"), "bloop", "CORE's alpine snow columns", "rise, the orange Considerable column tallest, just past the halfway line", "steady", "PAPER'S EXAMPLE · NOVEMBER 30TH, 2023 · ALPINE · CONSIDERABLE 52%", "the column wobbles", "rehook: the orange column shoots up past the halfway line to 52"),
 (24, 7, W("call."), "flip", "the forecaster's alpine card", "lands face-down beside the orange column", "steady", "HUMAN'S CALL WASN'T THE MODEL'S TOP PICK · ALPINE", "CORE glances at the card", ""),
 (25, 8, 0.0, "snap", "the furled flag on its stake", "bursts open between the card and the columns reading WHO WAS RIGHT?, the columns jolt and both CORE and the forecaster look up at it", "curious", "WHO WAS RIGHT? NOT STATED", "the flag ripples", ""),
 (26, 8, W("yardstick."), "clack", "a wooden yardstick leaning on the desk", "slides down and clatters flat, and the forecaster catches it", "wry", "HUMANS AREN'T A PERFECT YARDSTICK", "the pencil cup rattles", ""),
 (27, 9, 0.0, "stamp", FC, "stamps yesterday's card RE-GRADED in the morning light", "steady", "SINCE 2021 · YESTERDAY'S RATING, RE-GRADED", "the stamp leaves a ring", ""),
 (28, 9, W("band"), "ding", "the humans' band bars beside CORE's", "rise to 93, 91 and 92 on the same scale, above CORE's 79, 73 and 73", "steady", "HUMANS VS THEIR RE-GRADE · 91 TO 93% PER BAND", "CORE's face lifts to look up at them", "rehook: the human bars rise past CORE's bars on one shared scale"),
 (29, 9, W("ninety"), "chime", "a framed quote card", "hangs on the wall above both sets of bars", "steady", "\"PERFORMED SIMILARLY\" · PER THE AUTHORS", "the frame swings on its nail", ""),
 (30, 10, 0.0, "crack", C, "splits across into a stack of season discs on a snow bench outside, each disc a winter", "uneasy", "ONE DISC PER SEASON", "snow sifts off the bench", ""),
 (31, 10, W("once"), "boom", "the one disc with a thin black Extreme band", "glows low in the stack", "uneasy", "EXTREME · ONCE IN THE 2009 TO 2025 RECORD · FEBRUARY 18TH, 2010", "the black band glints", ""),
 (32, 10, W("outside"), "swish", "a long steel probe", "lifts out the held-out test discs one by one onto a tray, and the black-banded disc stays in the stack", "steady", "NOT IN THE TEST SEASONS", "the tray clinks", ""),
 (33, 10, W("asked."), "pulse", "an empty question tag", "swings on the black-banded disc while CORE peers down at it", "uneasy", "THE TEST NEVER ASKED", "the tag turns on its string", "rehook: the empty question tag swings on the one disc the test never touched"),
 (34, 11, 0.0, "pin", "a line of orange marker wands", "plant themselves one by one around Turnagain Pass on a true map of the Kenai Peninsula", "steady", "TURNAGAIN PASS ONLY · NOT VALIDATED ELSEWHERE", "each wand wobbles in", ""),
 (35, 11, W("travel"), "rustle", "the TRAVEL ADVICE box on the rating card", "glows while CORE's reach stops a hand short of it", "steady", "NO TRAVEL ADVICE · \"OFTEN THE DETERMINING FACTOR\"", "CORE's arm strains", ""),
 (36, 12, 0.0, "clunk", "a dashed ghost outline of CORE", "settles down on top of the forecaster's blank card, covering it", "uneasy", "\"REPLACES, RATHER THAN CHECKS\" · THE RISK, PER THE AUTHORS", "the card's corner curls", ""),
 (37, 12, W("say"), "click", FC, "lays the pencilled card down first and the ghost fades as the real CORE rolls back behind a chalk line on the desk", "steady", "RATE FIRST · THEN CHECK", "the chalk dust puffs", ""),
 (38, 13, 0.0, "boing", C, "raises a small flag over one day page whose rating sits unlike the similar days beside it, and holds it out to the forecaster", "curious", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the flag waves", "rehook: CORE raises the WHO WAS RIGHT flag again, now a CHECK THIS DAY flag, and hands it over"),
 (39, 13, W("rating."), "knock", FC, "takes the flag and keeps the pencil, and CORE's arms stay folded, pencil-less", "steady", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the pencil taps the desk", ""),
 (40, 14, 0.0, "shimmer", C, "glows from inside, its strata lighting season by season like a shelf of logbooks", "proud", "\"CAPTURE THE INSTITUTIONAL KNOWLEDGE\" · PER THE AUTHORS", "the glow spills on the desk", ""),
 (41, 14, W("veterans"), "step", "a newer forecaster with a fresh notebook and a veteran with a worn one", "lean in on either side of CORE to read it", "curious", "NEWER FORECASTERS · SEASONED ONES' BIASES", "the veteran's notebook flaps open", ""),
 (42, 15, 0.0, "swoosh", "the ridge at alpenglow, CORE in its snow pit beside the Sunburst mast", "returns as in the opening, the forecaster's glove coming in with the pencilled card", "steady", "RATE FIRST · THEN CHECK", "spindrift blows across the cap", ""),
 (44, 3, W("Sykes,"), "glass", "a second name tab", "slides onto the paper's cover beside the first", "curious", "SCHAUER AND SYKES · CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY", "the cover settles", ""),
 (45, 12, W("replaces,"), "hiss", "the dashed ghost CORE", "flickers as the forecaster's hand slides the blank card out from under it", "uneasy", "\"REPLACES, RATHER THAN CHECKS\" · THE RISK, PER THE AUTHORS", "the ghost's outline breaks up", ""),
 (46, 13, W("similar"), "fold", "a row of similar day pages", "fans out beside the flagged one, all rated alike while the flagged one sits apart", "curious", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the pages settle in a fan", ""),
 (47, 14, W("centers,"), "bell", "small lights along CORE's strata", "pop on one season after another and a drawer in CORE's side slides open", "proud", "\"CAPTURE THE INSTITUTIONAL KNOWLEDGE\" · PER THE AUTHORS", "the desk glows", ""),
 (48, 15, W("design"), "tap", "the forecaster's glove", "drops the pencilled card onto CORE's cap, which squashes under it, and CORE looks up at it", "steady", "RATE FIRST · THEN CHECK", "snow puffs off the cap", ""),
 (43, 15, W("archive"), "thud", C, "sinks back into the snow as it rose in the opening, the card riding on top", "steady", "THE ARCHIVE ANSWERS SECOND", "a puff of snow closes over the cap", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({4: "lower-third", 7: "lower-third", 13: "lower-third", 19: "lower-third", 22: "lower-third", 27: "lower-third", 34: "lower-third", 40: "lower-third"})
CLAIM_MAP = {1: ["narration"], 2: ["narration"], 3: ["narration"], 4: ["c1"], 5: ["c3"], 6: ["c2"], 7: ["c4"], 8: ["c4"], 9: ["c6"], 10: ["c5"], 11: ["c7"], 12: ["c6"],
             13: ["c8"], 14: ["c9"], 15: ["c10"], 16: ["c11"], 17: ["c11"], 18: ["c29"], 19: ["c13"], 20: ["c13", "c12"], 21: ["c31", "c14"], 22: ["c18"], 23: ["c18"],
             24: ["c19"], 25: ["c19"], 26: ["c30"], 27: ["c15"], 28: ["c30"], 29: ["c17", "c16"], 30: ["c8"], 31: ["c23"], 32: ["c24"], 33: ["c24"], 34: ["c25"],
             35: ["c26"], 36: ["c20"], 37: ["c21"], 38: ["c22"], 39: ["c22"], 40: ["c27"], 41: ["c28"], 42: ["c21"], 43: ["narration"], 44: ["c6"], 45: ["c20"], 46: ["c22"], 47: ["c27"], 48: ["c21"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "low", "sunburst-ridge", "eye-level-immersive", "single-object-void", "vertical-rise", "single-organic-hero", "", "", "Up through the snow",
  "On a Turnagain ridge at alpenglow CORE punches up through the snow beside the Sunburst mast, a PREDICTS AVALANCHES? sign slams in, CORE shakes its head and a blank card blows into a glove"),
 (2, 1, "wide-establish", "extreme-wide", "eye", "the-pass", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "landscape-as-subject", "whip-pan", "travel", "The pass",
  "The view swings down and tracks along the highway through the pass, the Seward Highway, a snowmachine on the motorized slope and a trailhead forecast board flipping to its November 28th slot"),
 (3, 2, "wide-establish", "wide", "eye", "office", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "data-as-subject", "push-in", "carry", "Five boxes",
  "In the Girdwood office the forecaster lifts the blank card and its five danger boxes light green to black"),
 (4, 3, "push-detail", "close", "eye", "office-desk", "macro-closeup", "single-object-void", "assemble-build", "structure-as-subject", "focus-pull", "build", "The paper",
  "The paper lands, the pencil wobbles between two boxes, old forecast pages pack down into layers and CORE pops up out of them"),
 (5, 4, "data-panel", "medium", "eye", "core-cutaway", "cross-section-cutaway", "stacked-layers", "assemble-build", "data-as-subject", "morph", "build", "Strata",
  "CORE opens into a cutaway of its season strata and three station cables plug into its base from the ridge, Sunburst glowing at 3,800 ft"),
 (6, 5, "two-up", "medium", "eye", "office-desk", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "match-action", "carry", "Goes second",
  "CORE waits with its arms folded, the forecaster slides the pencilled card in first, and five snow columns of odds grow from CORE's cap"),
 (7, 6, "data-panel", "wide", "ground", "snow-track", "instrument-screen", "grid-modular", "horizontal-traverse", "data-as-subject", "whip-pan", "build", "The race",
  "On a snow track of held-out season hurdles CORE's band bars fill to 79, 73 and 73 while the SAME AS YESTERDAY copier stops at 63 to 68"),
 (8, 7, "two-up", "close", "eye", "office-board", "eye-level-immersive", "fullbleed-split", "push-in-only", "data-as-subject", "hard-cut", "match", "The example",
  "The paper's example day pins up, CORE's orange column rises to 52, the forecaster's card lands face-down beside it, and a WHO WAS RIGHT? flag springs up between them"),
 (9, 9, "data-panel", "medium", "eye", "office-morning", "instrument-screen", "grid-modular", "vertical-rise", "data-as-subject", "crossfade", "build", "Re-graded",
  "Next morning the forecaster stamps yesterday's card RE-GRADED and three human bars rise to 91 to 93 above CORE's 73 to 79, under the authors' PERFORMED SIMILARLY"),
 (10, 10, "macro-closeup", "close", "low", "snow-bench", "exploded-diagram", "stacked-layers", "vertical-descent", "structure-as-subject", "graphic-match", "match", "The one disc",
  "Outside on a snow bench CORE splits into season discs, a probe lifts out the test discs and the one black-banded 2010 disc stays, an empty question tag swinging on it"),
 (11, 11, "map-territory", "wide", "overhead", "kenai-map", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "map-travel", "travel", "Only here",
  "On a true map of the Kenai, marker wands ring Turnagain Pass, and on the card the TRAVEL ADVICE box glows just out of CORE's reach"),
 (12, 12, "alt-vantage", "medium", "high", "office-desk-top", "top-down-map", "centered-hero-lowerthird", "vertical-descent", "instrument-as-subject", "hard-cut", "carry", "Rate first",
  "From above the desk a dashed ghost CORE settles over the blank card, then the forecaster lays the pencilled card down first and the real CORE rolls back behind a chalk line"),
 (13, 13, "two-up", "wide", "eye", "office-night", "eye-level-immersive", "fullbleed-split", "radial-emanate", "single-organic-hero", "carried-element", "carry", "The flag",
  "CORE raises a flag over one divergent day and hands it to the forecaster, who keeps the pencil, then CORE glows like a shelf of seasons as a newer and a veteran forecaster lean in"),
 (14, 15, "subject-portrait", "medium", "low", "sunburst-ridge-end", "eye-level-immersive", "single-object-void", "vertical-descent", "single-organic-hero", "match-cut", "match", "Second",
  "Back on the ridge the forecaster's glove lays the pencilled card on CORE's cap and CORE sinks back into the snow as it rose"),
]

AMBIENT = {1: "wind over the ridge, spindrift", 2: "high wind, a far snowmachine", 3: "a quiet office, a lamp hum", 4: "a quiet office", 5: "a low hum inside the core",
           6: "a quiet office", 7: "wind over a snow track", 8: "a quiet office", 9: "a quiet morning office", 10: "wind over snow", 11: "high wind",
           12: "a quiet office", 13: "a quiet night office", 14: "wind over the ridge, spindrift"}
CENTER = {1: "CORE at x540 y1020", 2: "the pass at x540 y940", 3: "the forecaster and card at x540 y980", 4: "the desk and pit at x540 y1000", 5: "the cutaway at x540 y960",
          6: "CORE and the forecaster at x540 y1020", 7: "the bars at x540 y900", 8: "the column and card at x540 y980", 9: "the bars at x540 y920",
          10: "the disc stack at x540 y1000", 11: "Turnagain Pass at x540 y940", 12: "the card at x540 y980", 13: "CORE and the flag at x540 y1000", 14: "CORE at x540 y1040"}
HERO = {
 1: ("CORE + Sunburst mast + sign", "primary CORE 60%, secondary the sign 25%, tertiary the mast 15%"),
 2: ("the pass + highway + snowmachine + forecast board", "primary the pass 50%, secondary the board 30%, tertiary the snowmachine 20%"),
 3: ("forecaster + rating card + office", "primary the card 50%, secondary the forecaster 35%, tertiary the window 15%"),
 4: ("paper + pencil + page pit + CORE", "primary CORE 45%, secondary the pages 35%, tertiary the pencil 20%"),
 5: ("CORE cutaway + station cables + Sunburst mast", "primary the strata 55%, secondary the cables 30%, tertiary the mast 15%"),
 6: ("CORE + forecaster + card + odds columns", "primary the columns 45%, secondary CORE 35%, tertiary the card 20%"),
 7: ("CORE + copier + band bars + hurdles", "primary the bars 50%, secondary CORE 30%, tertiary the copier 20%"),
 8: ("orange column + face-down card + flag", "primary the column 45%, secondary the card 35%, tertiary the flag 20%"),
 9: ("forecaster + stamp + human bars + CORE bars", "primary the bars 55%, secondary the stamp 25%, tertiary the quote card 20%"),
 10: ("season disc stack + probe + black-banded disc", "primary the black disc 50%, secondary the probe 30%, tertiary the stack 20%"),
 11: ("Kenai map + wands + card travel box", "primary the wands 50%, secondary the map 35%, tertiary the card 15%"),
 12: ("ghost CORE + card + chalk line", "primary the card 50%, secondary the ghost 35%, tertiary the chalk 15%"),
 13: ("CORE + flag + forecasters", "primary CORE 45%, secondary the flag 30%, tertiary the forecasters 25%"),
 14: ("CORE + card + Sunburst mast", "primary CORE 55%, secondary the card 30%, tertiary the mast 15%"),
}
PARTS = {1: 46, 2: 48, 3: 44, 4: 42, 5: 50, 6: 46, 7: 44, 8: 42, 9: 44, 10: 48, 11: 42, 12: 40, 13: 46, 14: 46}
KICKS = (1, 31)
CAMERA = {1: "riseWith", 2: "truckAcross", 3: "dollyThrough", 4: "craneDown", 5: "craneDown", 6: "truckAcross", 7: "truckAcross", 8: "dollyThrough",
          9: "riseWith", 10: "craneDown", 11: "orbitReveal", 12: "craneDown", 13: "truckAcross", 14: "dollyThrough"}

PALETTE = ("Turnagain alpenglow: peach-rose #F3B79E ridgelines under dusty periwinkle #8E93C4 and a plum zenith #4B3B63, powder #F5F1EA with lilac shade #C9C1DB, "
           "bottle-green conifers #22463A, aubergine #241E2E linework; CORE frosted rime #EAF0F2 with brass caps #C79A4B; the five public danger hues only for ratings and odds; "
           "the forecaster's parka deep lagoon #2E7378; the rating card parchment #FFF6E3")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-01", "slug": "goes-second", "title": "Goes Second",
        "concept": ("The Chugach avalanche center set its daily Turnagain Pass forecasts to start November 28th. Andrew Schauer and John Sykes's paper in the fall 2026 snow science workshop proceedings builds a machine learning tool "
                    "trained on the center's Turnagain forecasts since December 2009 and three weather stations on the pass. It suggests the danger rating, it doesn't predict avalanches, and it's built to go second: the forecaster enters the day's problems, "
                    "the model answers in odds. On held-out seasons it scored 73 to 79 percent by elevation on a weighted measure where copying yesterday scored 63 to 68, while forecasters' own re-grades held up 91 to 93 percent per band. "
                    "Extreme appears once in its record, February 18th, 2010, outside the test seasons. It's unvalidated beyond Turnagain and skips travel advice, and the authors warn against a model that replaces rather than checks. "
                    "Drawn as CORE, a faced snow core whose strata are the archived seasons, a forecaster in a teal parka whose rating card is the throughline, a SAME AS YESTERDAY photocopier, a stack of season discs from which a probe lifts the test discs and leaves the black one."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-rise", "hero_treatment": "data-as-subject", "layout": "fullbleed-split",
                        "register": "editorial-schematic", "palette": PALETTE, "camera_strategy": "rise-reveal",
                        "light_story": "dawn-backlight",
                        "metaphor": "a snow core packed from past forecast pages that answers in snow columns of odds only after the forecaster's card goes in, split into season discs where one black-banded disc never got tested"},
        "signature_shot": 10,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 11-30 winter blue hour on a flat Yukon-Kuskokwim strip with a chrome kitchen timer, a snail, airliners and a courtroom; 11-29 an August late morning in green aspens with a magenta Cub line; "
                            "11-28 a warm umber drafting den with an ultramarine pen on a light table; 11-27 an apricot storm evening on a sedge ridge with a faced glass instrument. This film is a steep alpine pass and a timber forecast office under peach-rose alpenglow "
                            "with lilac snow shade, a soft round snow-core hero made of the archive itself, and the only saturated colours are the five public danger hues. Honest overlaps: 11-30 was also winter snow (here vertical peaks and lilac shade, not flat tundra and slate); "
                            "11-27 also drew a model's numbers as columns (here rounded snow columns on one shared scale beside the humans', never a projected range)."),
        "treatment": {"title": "Goes Second", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "frame1": "A Turnagain ridge at alpenglow with the Sunburst mast; at 0.2 s CORE, a faced snow core, punches up through the snow beside it, crumbs flying",
                 "headline": "PREDICTS AVALANCHES? NOT QUITE", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is CORE punching up through the ridge snow beside the mast; the last shot returns to the same ridge and CORE sinks back down as it rose, the forecaster's card on its cap."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(42), "plant_glow_s": 0.5, "plant_sfx": "swish", "what": "If it doesn't predict avalanches, what does it do, and whose card is that? Planted as CORE shakes its head at PREDICTS AVALANCHES? and a blank rating card blows into a gloved hand; paid on the same ridge when the glove lays the pencilled card on CORE's cap first and CORE answers second."},
        "open_loop_2": {"plant_t": b_at(22), "pay_t": b_at(38), "what": "Who was right on November 30th, 2023? Planted as a furled flag on a stake drops into the pencil cup under the example day card, then bursts open WHO WAS RIGHT? between CORE's 52 percent column and the face-down card; paid when CORE raises the flag again over a divergent day and hands it to the forecaster, NOT THE SOURCE OF THE RATING."},
        "throughline": {"object": "the rating card", "lands_in_button": "the pencilled card on CORE's cap on the ridge as CORE sinks back into the snow, the human's call on top",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 blank, blowing into a gloved hand on the ridge"},
                            {"at_s": b_at(8), "state": "T1 five boxes lit green to black in the office, still unmarked"},
                            {"at_s": b_at(17), "state": "T2 pencilled and slid into CORE's cap first"},
                            {"at_s": b_at(24), "state": "T3 face-down beside CORE's 52 percent column, neither marked right"},
                            {"at_s": b_at(35), "state": "T4 its TRAVEL ADVICE box glowing out of CORE's reach"},
                            {"at_s": b_at(48), "state": "T5 laid on CORE's cap on the ridge, the human's call on top"}]},
        "reveals": [
            {"t": b_at(4), "type": "scale-pullback", "what": "from the core on the ridge the view swings out to the whole pass and the highway", "hold_s": 0.7},
            {"t": b_at(13), "type": "build-on", "what": "CORE opens into a cutaway of its season strata, 2009 at the bottom to 2025 on top", "hold_s": 0.6},
            {"t": b_at(20), "type": "morph-to-chart", "what": "CORE's band bars fill to 79, 73 and 73 on one shared scale", "hold_s": 0.6},
            {"t": b_at(28), "type": "morph-to-chart", "what": "the humans' bars rise to 91 to 93 above CORE's on the same scale", "hold_s": 0.6},
            {"t": b_at(32), "type": "build-on", "what": "the probe lifts the test discs out and the one black-banded disc stays", "hold_s": 0.7},
            {"t": b_at(34), "type": "scale-pullback", "what": "from the disc to a true map of the Kenai ringed by wands around Turnagain Pass", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.8}, {"line": 5, "offset": 0.0, "level": 1.05},
            {"line": 7, "offset": 0.0, "level": 1.1}, {"line": 9, "offset": 0.0, "level": 0.85}, {"line": 10, "offset": 0.0, "level": 1.15},
            {"line": 12, "offset": 0.0, "level": 0.85}, {"line": 13, "offset": 0.0, "level": 1.0},
            {"at_s": round(b_at(42) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(42) + 0.5, 3), "level": 1.0},
            {"line": 15, "offset": 0.0, "level": 1.1}, {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 4, "dip_at": round(b_at(42) - 0.5, 3), "riser_at": round(b_at(31) - 1.0, 3), "silence_at": round(b_at(42) - 0.5, 3),
            "payoff_at": b_at(42), "button_pattern": "callback", "interrupt_at": b_at(30), "extra_dips": []},
    }


def main():
    # reuse 11-30's build() with this film's data: patch the module globals it reads
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1201Ids.ts").write_text(
        "// GENERATED by scripts/board_1201.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
