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
C = "CORE, a squat opaque packed-snow core with neutral winter strata, a face on its upper front and snow-mitten arms"
FC = "the forecaster, a figure in a lagoon parka with a peach rim"
CARD = "the rating card, its FRONT the five danger boxes for the human's rating and its BACK the PROBLEMS lines and a TRAVEL ADVICE tab"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
GL = "the forecaster's gloved hand"
PAPER = "the paper's open page, drawn as a blueprint diagram"
B = [
 (1, 0, 0.0, "slam", GL, "slaps a sticky label reading PREDICTS AVALANCHES? onto a clipboard on the shelf of a snow pit, a pencil already swinging toward it, the pit wall's layers behind", "steady", "PREDICTS AVALANCHES?", "spindrift ticks across the clipboard", ""),
 (2, 0, W("avalanches"), "scrape", "the pencil", "drags back for the strike as a crust of snow breaks off the pit wall", "wry", "TURNAGAIN PASS", "the crust tumbles down the wall", ""),
 (51, 0, W("Not"), "snap", "the pencil", "slashes a hard strike line through PREDICTS AVALANCHES? and the clipboard jumps on the snow shelf", "wry", "NOT QUITE", "snow puffs off the clipboard", ""),
 (3, 0, W("that's"), "clip", GL, "flips an undated rating card face-down under the clip, its back of PROBLEMS lines up", "steady", "A RATING CARD · NO DATE", "the clip snaps shut", ""),
 (4, 1, 0.0, "whoosh", "the view", "swings up out of the pit and tracks along the Seward Highway through the pass to a small timber office with a lit window", "steady", "CHUGACH AVALANCHE CENTER · GIRDWOOD", "a truck's lights crawl along the highway", ""),
 (5, 1, W("Turnagain"), "hum", "a snowmachine", "carves a plume across the motorized slope beside the highway", "eager", "TURNAGAIN MOTORIZED AREA · OPENING TO SNOWMACHINES", "its spray drifts and settles", ""),
 (6, 1, W("start"), "page", "a trailhead forecast board", "flips its top panel down to show an empty dated slot", "steady", "DAILY FORECASTS SET TO START NOVEMBER 28TH", "the panel swings on its hinge", ""),
 (7, 2, 0.0, "click", FC, "pulls the desk lamp's chain on beside a danger-scale poster on the office wall", "steady", "5 DANGER LEVELS · LOW TO EXTREME", "the lamp sways a little", ""),
 (8, 2, W("Low"), "pop", "the poster's five boxes", "pop out of the poster as little blocks one by one, green, yellow, orange, red, black, and land in a row on its ledge", "steady", "5 DANGER LEVELS · LOW TO EXTREME", "each block pops as it lands", ""),
 (9, 3, 0.0, "page", "a bound paper", "drops onto the desk and its cover flips open to two name tabs", "curious", "SCHAUER AND SYKES · CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY", "loose pages lift", ""),
 (44, 3, W("Simon"), "pop", "a small university pennant tab", "is jammed into the paper's spine by the forecaster's pencil and flaps open beside the center's tab", "curious", "SCHAUER AND SYKES · CHUGACH AVALANCHE CENTER · SIMON FRASER UNIVERSITY", "the tab flutters", ""),
 (10, 3, W("subjective"), "creak", "a past forecaster's pencil", "drops out of a drawer onto a blank archive card, then hovers and wobbles between the orange and the red box", "uneasy", "\"A LARGE DEGREE OF SUBJECTIVE JUDGMENT\" · PER THE AUTHORS", "the archive card's corner curls", ""),
 (11, 3, W("paper"), "stamp", "a PROCEEDINGS stamp", "thumps onto the paper's cover and its pages riffle", "curious", "SNOW SCIENCE WORKSHOP PROCEEDINGS · WHISTLER · FALL 2026", "the stamp leaves a ring", ""),
 (12, 3, W("tool"), "riser", "years of old forecast pages", "lift off a shelf behind the desk and stream out the window toward the pass", "eager", "A TOOL TO SUGGEST THE RATING", "the window curtain snaps", "rehook: the old forecast pages stream out the window toward the pass"),
 (13, 4, 0.0, "rumble", "in a snow pit dug on the pass, " + C, "packs together from the falling pages, layer by layer, and blinks awake, its winter strata labelled oldest at the bottom", "proud", "FORECASTS · DECEMBER 2009 TO APRIL 2025", "loose pages settle into its layers", ""),
 (14, 4, W("three"), "rattle", "three weather-station cables", "run down from three masts at three heights on the ridge and plug into CORE's base one after another", "eager", "3 WEATHER STATIONS ON THE PASS", "each plug sparks", ""),
 (15, 4, W("pass."), "shimmer", "the Sunburst mast, the highest, against the plum sky", "glows, its cups spin and rime feathers grow along them", "steady", "SUNBURST · 3,800 FT", "the rime glitters", ""),
 (16, 5, 0.0, "squeak", C + ", flattened into its own diagram on " + PAPER, "folds its mitten arms and sits back, its top slot shut, waiting", "steady", "BUILT FOR FORECASTER INPUT FIRST · MODEL RETURNS ODDS", "its eyes flick to the pencil", ""),
 (17, 5, W("enters"), "tear", GL, "traces the PROBLEMS lines from the card's back onto the page, and the dashed blueprint copy slides into CORE's slot while the real card stays face-down", "steady", "BUILT FOR FORECASTER INPUT FIRST · MODEL RETURNS ODDS", "the slot snaps shut on the dashed copy", ""),
 (18, 5, W("odds."), "bloop", "five rounded snow columns on a cream backer", "grow out of CORE's top at five different heights", "curious", "A SPREAD OF ODDS · NOT ONE ANSWER · SHAPE ILLUSTRATIVE", "the columns wobble and settle", ""),
 (19, 6, 0.0, "whirr", C + " and a faced photocopier with yesterday's sheet in its tray", "line up on a snow track lined with season-disc hurdles marked HELD OUT", "eager", "SEASONS IT NEVER SAW · HELD OUT", "the copier's lid flaps", ""),
 (20, 6, 0.42, "ding", "CORE's band columns for ALPINE, TREELINE and BELOW TREELINE", "rise to 79, 73 and 73 on one shared scale from zero", "proud", "73 TO 79% · BY ELEVATION BAND · HELD-OUT SEASONS", "CORE steps over a hurdle", ""),
 (21, 6, W("copying"), "clunk", "the copier's columns", "settle a little lower than CORE's on the same scale", "smug", "COPYING YESTERDAY · 63% TO 68%", "the copied sheets pile up", ""),
 (22, 7, 0.0, "slam", "an archive page dated NOVEMBER 30TH, 2023", "slams onto a corkboard on a thumbtack, and a furled flag on a stake drops into the cup below it", "curious", "PAPER'S EXAMPLE · NOVEMBER 30TH, 2023 · ALPINE", "the pin quivers", ""),
 (23, 7, W("Considerable"), "bloop", "one orange Considerable column on the archive page", "shoots up just past the halfway line, the rest of the odds one undivided pale block", "steady", "ALPINE · CONSIDERABLE 52%", "the column wobbles", "rehook: the orange column shoots up past the halfway line to 52"),
 (24, 7, W("call."), "flip", "an anonymous archive rating slip, no hand on it", "flips face-down beside the orange column", "steady", "HUMAN'S CALL WASN'T THE MODEL'S TOP PICK · ALPINE", "the slip's corner lifts", ""),
 (25, 8, 0.0, "flutter", "the furled flag on its stake", "bursts open between the slip and the column reading WHO WAS RIGHT?, and nobody reacts", "curious", "WHO WAS RIGHT?", "the flag ripples", ""),
 (26, 8, W("yardstick."), "creak", "the WHO WAS RIGHT? flag", "tilts on its stake in a draught from the door and thumps back upright in its cup, the slip and the column untouched", "steady", "WHO WAS RIGHT?", "the stake creaks", ""),
 (27, 9, 0.0, "stamp", FC, "stamps RE-GRADED on the BACK of the face-down rating card on a wall board in the morning light, the WHO WAS RIGHT? flag standing in the board's corner", "steady", "SINCE 2021 · YESTERDAY'S RATING, RE-GRADED", "the stamp leaves an ink ring", ""),
 (28, 9, W("band"), "ding", "the humans' band columns", "reach well above CORE's on the same scale", "steady", "HUMANS VS THEIR RE-GRADE · 91 TO 93% PER BAND", "CORE's face lifts to look up at them", "rehook: the human columns rise past CORE's on one shared scale"),
 (29, 9, W("ninety"), "chain", "the humans' band columns", "lock together and step down into one shorter, stricter column labelled ALL BANDS AT ONCE beside CORE's range", "steady", "83% · ALL BANDS AT ONCE · \"PERFORMED SIMILARLY\" PER THE AUTHORS", "the locked column settles with a clunk", ""),
 (30, 10, 0.0, "crack", C, "splits across into a stack of winter discs on a snow bench outside under a flat grey sky", "uneasy", "ONE DISC PER WINTER", "snow sifts off the bench", ""),
 (31, 10, W("once"), "alarm", "the bench", "slumps a notch under the stack as the one disc with a thick black Extreme band glows low down", "uneasy", "EXTREME · ONCE IN THE 2009 TO 2025 RECORD · FEBRUARY 18TH, 2010", "the black band glints", ""),
 (32, 10, W("outside"), "swish", "a long steel probe", "lifts some held-out test discs onto a tray, and the black-banded disc stays in the stack", "steady", "NOT IN THE TEST SEASONS", "the tray clinks", ""),
 (33, 10, W("asked."), "rustle", "an empty cream question tag", "swings on the black-banded disc while CORE peers down at it", "uneasy", "THE TEST NEVER ASKED", "the tag turns on its string", "rehook: the empty question tag swings on the one disc the test never touched"),
 (34, 11, 0.0, "pin", "a line of marker wands", "plant themselves one by one around Turnagain Pass on a true map of the Kenai Peninsula", "steady", "TURNAGAIN PASS ONLY · NOT VALIDATED ELSEWHERE", "each wand wobbles in", ""),
 (35, 11, W("travel"), "rustle", "the face-down rating card pinned as the map's legend", "lights the TRAVEL ADVICE tab on its back while CORE's mitten, reaching in from the map edge, stops short of it", "steady", "NO TRAVEL ADVICE · \"OFTEN THE DETERMINING FACTOR\"", "CORE's arm strains", ""),
 (36, 12, 0.0, "scrape", "CORE's strata on " + PAPER, "show faint pencil wobbles from past forecasters inside every winter layer", "uneasy", "\"REPLACES, RATHER THAN CHECKS\" · THE RISK, PER THE AUTHORS", "the wobble lines shiver", ""),
 (47, 12, W("replaces,"), "hiss", "a dashed ghost outline of CORE", "drifts down and settles over the face-down rating card", "uneasy", "\"REPLACES, RATHER THAN CHECKS\" · THE RISK, PER THE AUTHORS", "the card's corner curls", ""),
 (52, 12, W("warn."), "scribble", "the ghost CORE", "starts pressing its own dashed marks onto the card's back as if to fill it in", "uneasy", "\"REPLACES, RATHER THAN CHECKS\" · THE RISK, PER THE AUTHORS", "graphite dust drifts", ""),
 (37, 12, W("say"), "thud", GL, "presses flat on the face-down card, already rated, and the ghost breaks apart into dashes", "steady", "RATE FIRST · THEN CHECK", "the dashes drift off", ""),
 (38, 13, 0.0, "boing", C + " on " + PAPER + " under a night lamp", "raises the same small flag over one generic archive day that sits apart from its neighbours", "curious", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the flag ripples", "rehook: CORE raises the same flag again over one day that sits apart"),
 (39, 13, W("similar"), "fold", "a fan of similar day pages", "spreads out beside the flagged one, rated alike while the flagged one sits apart", "curious", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the pages settle in a fan", ""),
 (40, 13, W("rating."), "knock", "a dashed blueprint hand", "takes the flag and keeps the pencil while CORE's mittens stay folded, empty", "steady", "CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING", "the pencil taps the page", ""),
 (41, 14, 0.0, "rattle", "a drawer in CORE's side", "slides open full of winter discs and CORE lifts one out in its mitten and holds it toward the page edge", "proud", "\"CAPTURE THE INSTITUTIONAL KNOWLEDGE\" · PER THE AUTHORS", "the drawer rattles", ""),
 (42, 14, W("new"), "step", "a dashed AIM inset of a newer forecaster and a veteran", "draws itself where the disc points, the newer one reaching for it and the veteran checking a worn notebook", "curious", "CAN HELP NEWER FORECASTERS · AND SEASONED ONES' BIASES · AN AIM", "the inset's dashes march", ""),
 (43, 15, 0.0, "swoosh", "the rating card from the snow pit", "turns face up onto the anonymous November 30th, 2023 slip and its 52 column, its generic pencilled rating showing", "steady", "NEVER A VERDICT · AS DESIGNED", "the clip falls away", ""),
 (48, 15, W("design"), "tap", "a dashed blueprint odds slip labelled AS DESIGNED", "slides in beside the card, and the card drops flat, the human's call on top", "steady", "RATE FIRST · THEN ASK THE ARCHIVE · PER THE AUTHORS", "the slip's edge peeks out", ""),
 (49, 15, W("archive"), "thud", "the window behind the page", "glows with the pass at dusk as the card settles flat", "steady", "RATE FIRST · THEN ASK THE ARCHIVE · PER THE AUTHORS", "the dusk light warms the page", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({4: "lower-third", 7: "lower-third", 13: "lower-third", 19: "lower-third", 22: "lower-third", 27: "lower-third", 34: "lower-third", 41: "lower-third"})
CLAIM_MAP = {1: ["narration"], 2: ["narration"], 3: ["narration"], 4: ["c1"], 5: ["c3"], 6: ["c2"], 7: ["c4"], 8: ["c4"], 9: ["c6"], 44: ["c6"], 10: ["c5"], 11: ["c7"], 12: ["c6"],
             13: ["c8"], 14: ["c9"], 15: ["c10"], 16: ["c11"], 17: ["c11"], 18: ["c29"], 19: ["c13"], 20: ["c13", "c32", "c12"], 21: ["c31", "c14"], 22: ["c18"], 23: ["c18"],
             24: ["c19"], 25: ["c19"], 26: ["c19"], 27: ["c15"], 28: ["c30"], 29: ["c16", "c17"], 30: ["c8"], 31: ["c23"], 32: ["c24"], 33: ["c24"], 34: ["c25"],
             35: ["c26"], 36: ["c20", "c5"], 47: ["c20"], 37: ["c21"], 38: ["c22"], 39: ["c22"], 40: ["c22"], 41: ["c27"], 42: ["c28"], 43: ["c19", "c22"], 48: ["c21"], 49: ["c21"], 51: ["narration"], 52: ["c20"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "overhead", "snowpit-shelf", "macro-closeup", "single-object-void", "push-in-only", "instrument-as-subject", "", "", "Not quite",
  "Top-down on a snow-pit shelf, a gloved hand slaps PREDICTS AVALANCHES? on a clipboard, strikes it through on NOT QUITE, and pins an undated rating card face-down under the clip"),
 (2, 1, "wide-establish", "extreme-wide", "eye", "the-pass", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "landscape-as-subject", "whip-pan", "travel", "The pass",
  "Up out of the pit and along the Seward Highway through the pass, a snowmachine on the motorized slope, the timber office, and a trailhead board flipping to its November 28th slot"),
 (3, 2, "wide-establish", "wide", "eye", "office", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "data-as-subject", "push-in", "carry", "Five levels",
  "In the Girdwood office the forecaster switches on the lamp and the wall poster's five danger blocks pop out green to black"),
 (4, 3, "push-detail", "close", "eye", "office-desk", "macro-closeup", "single-object-void", "assemble-build", "structure-as-subject", "focus-pull", "build", "The paper",
  "The paper lands with its two name tabs, a past forecaster's pencil wobbles over a blank archive card, a PROCEEDINGS stamp lands and years of old forecast pages stream out the window"),
 (5, 4, "data-panel", "medium", "low", "pass-snowpit", "cross-section-cutaway", "stacked-layers", "assemble-build", "single-organic-hero", "carried-element", "carry", "Packed from pages",
  "In a snow pit on the pass the pages pack into CORE, a squat layered snow core, and three station cables run down from masts at three heights, Sunburst at 3,800 ft"),
 (6, 5, "two-up", "medium", "eye", "paper-blueprint", "exploded-diagram", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "morph", "build", "Goes second",
  "CORE flattens into its own diagram as the paper's blueprint page turns over it, waits, a glove traces the card back's PROBLEMS lines as a dashed copy into its slot while the real card stays face-down, and five snow columns of odds grow, shape illustrative"),
 (7, 6, "data-panel", "wide", "ground", "snow-track", "instrument-screen", "grid-modular", "horizontal-traverse", "data-as-subject", "whip-pan", "build", "The race",
  "On a snow track of held-out season hurdles CORE's band bars rise to 79, 73 and 73 while the photocopier of yesterday's sheet jams and stops a little lower at 63 to 68"),
 (8, 7, "two-up", "close", "eye", "archive-corkboard", "eye-level-immersive", "fullbleed-split", "push-in-only", "data-as-subject", "hard-cut", "match", "The example",
  "An archive page for November 30th, 2023 slams onto a corkboard, one orange column rises to 52, an anonymous slip flips face-down beside it, and a WHO WAS RIGHT? flag bursts open and stays unanswered"),
 (9, 9, "data-panel", "medium", "eye", "office-wall-morning", "instrument-screen", "grid-modular", "vertical-rise", "data-as-subject", "crossfade", "build", "Re-graded",
  "Next morning RE-GRADED is stamped on the face-down card's back, the humans' per-band columns rise to 91 to 93 above CORE's 73 to 79, then lock into one stricter ALL BANDS AT ONCE column at 83 under the authors' PERFORMED SIMILARLY"),
 (10, 10, "macro-closeup", "close", "low", "snow-bench-grey", "exploded-diagram", "stacked-layers", "vertical-descent", "structure-as-subject", "graphic-match", "match", "The one disc",
  "Under a flat grey sky CORE splits into winter discs on a snow bench, a probe lifts out some test discs and the one black-banded 2010 disc stays, an empty question tag swinging on it"),
 (11, 11, "map-territory", "wide", "overhead", "kenai-map", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "map-travel", "travel", "Only here",
  "On a true map of the Kenai, marker wands ring Turnagain Pass, and the face-down card pinned as the legend lights the TRAVEL ADVICE tab on its back just out of CORE's reach"),
 (12, 12, "alt-vantage", "medium", "high", "paper-blueprint-test", "exploded-diagram", "stacked-layers", "vertical-descent", "instrument-as-subject", "hard-cut", "carry", "Replaces or checks",
  "On the paper's page CORE's strata show the old pencil wobbles inside every layer, a dashed ghost CORE settles over the face-down card and starts marking it, then a glove presses flat on the already-rated card and the ghost breaks apart"),
 (13, 13, "two-up", "wide", "eye", "paper-night", "eye-level-immersive", "fullbleed-split", "radial-emanate", "single-organic-hero", "carried-element", "carry", "The flag",
  "On the paper's blueprint page under a night lamp CORE raises the same flag over one generic day that sits apart, a dashed blueprint hand takes it and keeps the pencil, a drawer of winter discs opens and a dashed AIM inset shows a newer and a veteran forecaster"),
 (14, 15, "push-detail", "medium", "high", "paper-dusk", "macro-closeup", "single-object-void", "vertical-descent", "data-as-subject", "match-cut", "match", "Second",
  "The card from the snow pit turns face up onto the anonymous November 30th, 2023 slip under NEVER A VERDICT, a dashed AS DESIGNED odds slip slides in beside it, and the window glows with the pass at dusk"),
]

AMBIENT = {1: "wind over a snow pit, spindrift", 2: "high wind, a far snowmachine", 3: "a quiet office, a lamp hum", 4: "a quiet office", 5: "wind over a snow pit",
           6: "a quiet office", 7: "wind over a snow track", 8: "a quiet office", 9: "a quiet morning office", 10: "flat wind over snow", 11: "high wind",
           12: "a quiet office", 13: "a quiet office at night", 14: "a quiet office at dusk"}
CENTER = {1: "the clipboard at x540 y980", 2: "the pass at x540 y940", 3: "the forecaster and card at x540 y980", 4: "the desk and pit at x540 y1000", 5: "CORE and the masts at x540 y960",
          6: "CORE and the forecaster at x540 y1020", 7: "the bars at x540 y900", 8: "the column and card at x540 y980", 9: "the columns at x540 y920",
          10: "the disc stack at x540 y1000", 11: "Turnagain Pass at x540 y940", 12: "the card at x540 y980", 13: "CORE and the flag at x540 y1000", 14: "the card at x540 y980"}
HERO = {
 1: ("gloved hand + pencil + clipboard + rating card", "primary the hand and card 55%, secondary the label 25%, tertiary the pit wall 20%"),
 2: ("the pass + highway + snowmachine + forecast board", "primary the pass 50%, secondary the board 30%, tertiary the snowmachine 20%"),
 3: ("forecaster + danger poster + office", "primary the poster 50%, secondary the forecaster 35%, tertiary the window 15%"),
 4: ("paper + pencil + stamp + forecast pages", "primary the paper 45%, secondary the pages 35%, tertiary the pencil 20%"),
 5: ("CORE + station cables + Sunburst mast + snow pit", "primary CORE 55%, secondary the cables 30%, tertiary the mast 15%"),
 6: ("CORE + forecaster + snow columns", "primary the columns 45%, secondary CORE 35%, tertiary the card 20%"),
 7: ("CORE + photocopier + band bars + hurdles", "primary the bars 50%, secondary CORE 30%, tertiary the copier 20%"),
 8: ("orange column + face-down card + flag", "primary the column 45%, secondary the card 35%, tertiary the flag 20%"),
 9: ("forecaster + stamp + human columns + rating card", "primary the bars 55%, secondary the stamp 25%, tertiary the quote card 20%"),
 10: ("season disc stack + probe + black-banded disc", "primary the black disc 50%, secondary the probe 30%, tertiary the stack 20%"),
 11: ("Kenai map + wands + card travel box", "primary the wands 50%, secondary the map 35%, tertiary the card 15%"),
 12: ("CORE strata + ghost outline + gloved hand + rating card", "primary the strata 45%, secondary the ghost 35%, tertiary the hand 20%"),
 13: ("CORE + flag + blueprint hand + AIM inset", "primary CORE 45%, secondary the flag 30%, tertiary the forecasters 25%"),
 14: ("rating card + archive slip + odds slip + dusk window", "primary the card 55%, secondary the slip 25%, tertiary the window 20%"),
}
PARTS = {1: 46, 2: 48, 3: 44, 4: 42, 5: 50, 6: 46, 7: 44, 8: 42, 9: 44, 10: 48, 11: 42, 12: 40, 13: 46, 14: 46}
KICKS = (2, 31)
CAMERA = {1: "riseWith", 2: "truckAcross", 3: "dollyThrough", 4: "craneDown", 5: "craneDown", 6: "truckAcross", 7: "truckAcross", 8: "dollyThrough",
          9: "riseWith", 10: "craneDown", 11: "orbitReveal", 12: "craneDown", 13: "truckAcross", 14: "dollyThrough"}

PALETTE = ("Turnagain alpenglow: peach-rose #F3B79E ridgelines under dusty periwinkle #8E93C4 and a plum zenith #4B3B63, powder #F5F1EA with lilac shade #C9C1DB, "
           "bottle-green conifers #22463A, aubergine #241E2E linework; CORE opaque packed powder, rime #EAF0F2 strata; the five public danger hues only for ratings and odds, on parchment backers; "
           "the forecaster's parka lagoon #3A8A8F with a peach rim; the rating card parchment #FFF6E3")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-01", "slug": "goes-second", "title": "Goes Second",
        "concept": ("The Chugach avalanche center set its daily Turnagain Pass forecasts to start November 28th. Andrew Schauer and John Sykes's paper in the fall 2026 snow science workshop proceedings builds a machine learning tool "
                    "trained on the center's Turnagain forecasts since December 2009 and three weather stations on the pass. It suggests the danger rating, it doesn't predict avalanches, and it's built to go second: the forecaster enters the day's problems, "
                    "the model answers in odds. On held-out seasons it scored 73 to 79 percent by elevation on a weighted measure where copying yesterday scored 63 to 68, while forecasters' own re-grades held up 91 to 93 percent per band. "
                    "Extreme appears once in its record, February 18th, 2010, outside the test seasons. It's unvalidated beyond Turnagain and skips travel advice, and the authors warn against a model that replaces rather than checks. "
                    "Drawn from a forecaster's gloved hands and rating card in a snow pit, the office and the paper's blueprint pages, with CORE, a squat opaque packed-snow core whose winter strata are the archive, used only on the paper's pages and in the pit, a SAME AS YESTERDAY photocopier, and a stack of winter discs from which a probe lifts some test discs and leaves the black-banded one."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-rise", "hero_treatment": "data-as-subject", "layout": "fullbleed-split",
                        "register": "editorial-schematic", "palette": PALETTE, "camera_strategy": "rise-reveal",
                        "light_story": "dawn-backlight",
                        "metaphor": "a packed-snow core made of old forecast pages that answers in odds only after the forecaster tears off the problems strip, split into winter discs where one black-banded disc never got tested, and a rating card that ends face up on top"},
        "signature_shot": 10,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 11-30 winter blue hour on a flat Yukon-Kuskokwim strip with a chrome kitchen timer, a snail, airliners and a courtroom; 11-29 an August late morning in green aspens with a magenta Cub line; "
                            "11-28 a warm umber drafting den with an ultramarine pen on a light table; 11-27 an apricot storm evening on a sedge ridge with a faced glass instrument. This film is a steep alpine pass and a timber forecast office under peach-rose alpenglow "
                            "with lilac snow shade, a soft round snow-core hero made of the archive itself, and the only saturated colours are the five public danger hues. Honest overlaps: 11-30 was also winter snow (here vertical peaks and lilac shade, not flat tundra and slate); "
                            "11-27 also drew a model's numbers as columns (here rounded snow columns on one shared scale beside the humans', never a projected range)."),
        "treatment": {"title": "Goes Second", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "frame1": "Top-down on a snow-pit shelf at alpenglow, a gloved hand already driving a pencil across a label reading PREDICTS AVALANCHES? on a clipboard",
                 "headline": "PREDICTS AVALANCHES? NOT QUITE", "motion_by_s": 0.2,
                 "loopback": "Frame 1 pins a pencilled rating card face-down under a clip in a snow pit; the last shot turns that same card face up on the paper's page with CORE's odds slip tucked behind it."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(43), "plant_glow_s": 0.5, "plant_sfx": "clip", "what": "What does the card pinned face-down in the snow pit say, and where does the AI's answer go? Planted as the glove flips a pencilled card face-down under the clip; paid when the same card finally turns face up on the paper's page, the human's pencilled rating on top, a dashed AS DESIGNED odds slip beside it."},
        "open_loop_2": {"plant_t": b_at(22), "pay_t": b_at(38), "what": "Who was right on November 30th, 2023? Planted as a furled flag on a stake drops into the pencil cup under the example day card, then bursts open WHO WAS RIGHT? between CORE's 52 percent column and the face-down card; left standing unanswered; paid when CORE raises the same flag over one generic day that sits apart from similar days and a hand takes it, CAN FLAG DAYS THAT DIVERGE · NOT THE SOURCE OF THE RATING: a disagreement is for checking, not a verdict."},
        "throughline": {"object": "the rating card", "lands_in_button": "the card face up on the paper's page, the human's pencilled rating on top and CORE's odds slip tucked behind it",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 undated, already pencilled, pinned face-down under the clip in the snow pit, its PROBLEMS back up"},
                            {"at_s": b_at(17), "state": "T1 still face-down while a glove traces its PROBLEMS back as a dashed blueprint copy into CORE"},
                            {"at_s": b_at(27), "state": "T2 on the wall board next morning, RE-GRADED stamped on its back"},
                            {"at_s": b_at(35), "state": "T3 face-down as the map's legend, the TRAVEL ADVICE tab on its back lit out of CORE's reach"},
                            {"at_s": b_at(37), "state": "T4 held flat under a glove while a ghost CORE that tried to mark it breaks apart"},
                            {"at_s": b_at(43), "state": "T5 face up at last on the November 30th, 2023 slip, the human's generic pencilled rating on top, a dashed AS DESIGNED odds slip beside it"}]},
        "reveals": [
            {"t": b_at(4), "type": "scale-pullback", "what": "from the clipboard in the snow pit the view swings out to the whole pass and the highway", "hold_s": 0.7},
            {"t": b_at(13), "type": "build-on", "what": "the falling pages pack layer by layer into CORE, 2009 at the bottom to 2025 on top", "hold_s": 0.6},
            {"t": b_at(20), "type": "morph-to-chart", "what": "CORE's band bars fill to 79, 73 and 73 on one shared scale", "hold_s": 0.6},
            {"t": b_at(28), "type": "morph-to-chart", "what": "the humans' per-band columns rise to 91 to 93 above CORE's on the same scale, then lock into the stricter 83", "hold_s": 0.6},
            {"t": b_at(32), "type": "build-on", "what": "the probe lifts the test discs out and the one black-banded disc stays", "hold_s": 0.7},
            {"t": b_at(34), "type": "scale-pullback", "what": "from the disc to a true map of the Kenai ringed by wands around Turnagain Pass", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.8}, {"line": 5, "offset": 0.0, "level": 1.05},
            {"line": 7, "offset": 0.0, "level": 1.1}, {"line": 9, "offset": 0.0, "level": 0.85}, {"line": 10, "offset": 0.0, "level": 1.15},
            {"line": 12, "offset": 0.0, "level": 0.85}, {"line": 13, "offset": 0.0, "level": 1.0},
            {"at_s": round(b_at(43) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(43) + 0.5, 3), "level": 1.0},
            {"line": 15, "offset": 0.0, "level": 1.1}, {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 4, "dip_at": round(b_at(43) - 0.5, 3), "riser_at": round(b_at(33), 3), "silence_at": round(b_at(43) - 0.5, 3),
            "payoff_at": b_at(43), "button_pattern": "callback", "interrupt_at": b_at(30), "extra_dips": []},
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
