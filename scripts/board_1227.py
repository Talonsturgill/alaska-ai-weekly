#!/usr/bin/env python3
"""2026-12-27 "Which Way It Leans": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1227.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1227.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
CLICKY = ("CLICKY, a hand-held brass tally clicker with a nickel bezel whose face is a round sonar lens with two ink dot eyes and one brow, "
          "a bone count window below the lens, and on its crown just above the lens rim a nickel-hubbed gauge whose one arc face, at least 90 px wide, rises above "
          "the silhouette, its under end on screen-left and its over end on screen-right, with a short cobalt needle outlined in bone")
LANE = ("a side-on underwater cutaway of a clear sunlit summer river, the current drifting right to left, sunlit silt blue haze above and river ink "
        "only near the bed, soft diagonal caustic shafts kept clear of the bar band, hard-edged pale caustic scan bars with nickel tick caps that Clicky's lens throws up across the fish lane through a faint projection wedge, a gravel ledge in front, and no place label, "
        "no tile and no map anywhere in it")
FISH = "chrome sockeye with a crimson flush"
# Rulings (binding): the miss never shares a frame or a line with an Alaska label before 24 s. The ADF&G sonar housing is
# faceless and never shares a frame with Clicky, the tiles or a test plate. The Kenai bubbles never fully still and Clicky is
# never fixed. The needle's arc means the sign of the error only (UNDER and OVER), never a swim direction. Nothing on screen
# states the missed fish were upstream-bound. Fish swim left to right against a right-to-left current (staging, not a claim).
# Marker heights follow Table 7 nMANE (Balanced Sampling ID), illustrative, no numbers (claims.json b10 note).
# Plate strings come from claims.json on_screen.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "click", CLICKY,
  "sits on the gravel ledge of " + LANE + ", and clicks each " + FISH + " as it swims left to right against the current through the bars with visible tail effort, grinning, the count window ticking up with a squash on every click, under the burned-in headline",
  "cheerful", "", "bubbles rise off the ledge", ""),
 (2, 0, W("fish"), "swish", "one " + FISH,
  "tucks in tight in the slipstream of another like a drafting road cyclist and coasts through the scan bars with no click, a brief pale caustic flicker on the bar it passes, and Clicky's eyes flicker after it a beat too late",
  "oblivious", "", "Clicky blinks and keeps grinning", ""),
 (3, 0, W("way"), "ding", "Clicky",
  "beams as its count window settles on a tidy total, while the cobalt needle on the arc on its crown sits tipped one clear notch toward UNDER and nobody notices",
  "proud", "", "the needle quivers once", ""),
 (4, 1, 0.0, "flip", "the whole underwater cutaway",
  "flips over on its long edge like a page and lands face down as one small card in the corner of a bone bench, where it stays face down, and Clicky hops off it onto the bench",
  "curious", "", "a contact shadow squashes under the card", ""),
 (5, 1, W("eleven"), "pop", "eleven small river tiles",
  "deal one by one off a separate stack onto a bone coast chart from California up past British Columbia to Alaska, each tile a tiny side-on river window in river ink with no fish missed in it, while Clicky stands at the chart's southern edge facing the whole coast",
  "impressed", "", "each tile drops a short contact shadow", ""),
 (6, 1, W("four"), "bloom", "four of the tiles on the Alaska outline",
  "light up together in the top band of the chart as the plate lands, while Clicky stays at the chart's southern edge and looks up at them",
  "bright", "4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK", "the lit tiles glow and settle", ""),
 (23, 1, W("Alaska's"), "pin", "pins on the four lit tiles",
  "drop one after another, three pinned KENAI along the Kenai River with no river mile marked and set well up from the mouth, and one pinned NUSHAGAK, each with a bounce, under the plate that stays up",
  "bright", "4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK", "the pins wobble and settle", ""),
 (7, 2, 0.0, "swell", "the picture",
  "hard cuts to a daylight overcast Kenai River bank in late summer, a bone-hulled work boat with a nickel waterline stripe idling at a dock line in the right-to-left current, milky silt blue water and kelp olive spruce with no teal and a plain grey sonar housing on the bank with no face, with no Clicky, no tile and no test plate anywhere in this world",
  "steady", "", "the boat heaves on the swell", ""),
 (8, 2, W("Fish"), "clunk", "an agency plate",
  "sets onto the bank beside the faceless sonar housing with weight while the work boat rocks at its line, played straight",
  "steady", "ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS", "a gull lifts off the boat's mast", ""),
 (22, 2, W("fishing"), "splash", "the work boat",
  "pays out a float line off its stern that runs out and stops hard at a bone marker buoy with one river ink band and a nickel top ring, and the buoy bobs as the line goes taut, played straight",
  "steady", "", "the line sheds a string of drips", ""),
 (9, 3, 0.0, "thud", "a nickel steel tape case",
  "slams down onto the center zero mark of a lamp-lit bone bench on a hard cut, and Clicky hops up beside it",
  "smug", "", "the case's contact shadow squashes and settles", ""),
 (10, 3, W("ee"), "ratchet", "the steel tape",
  "pays out both ways from the zero with a ratchet, an UNDER tab sliding left and an OVER tab sliding right, and Clicky leans to watch both",
  "smug", "", "the tape blade wobbles as it extends", ""),
 (11, 3, W("overcounts"), "clink", "the steel tape",
  "folds at its zero with a hard snap so both tabs land on the same single mark, a nickel grade tag drops onto that mark, and a second identical tag drops and lands exactly on top of the first",
  "satisfied", "NMAE · OVER AND UNDER COUNTED THE SAME", "Clicky nods along, grinning", ""),
 (12, 4, 0.0, "snap", "the steel tape",
  "snaps open into a full straight minus-to-plus line in cobalt, minus on the left, and a brass two-pan scale rolls in beside it with its left pan tagged UNDER and its right pan tagged OVER, and Clicky's grin drops",
  "uneasy", "NEW METRICS · NMNE · NMANE", "the scale beam swings and settles", ""),
 (13, 4, W("which"), "tick", "a bone token reading HOW FAR OFF",
  "flips edge-on over the scale and comes back round reading WHICH WAY, and the cobalt needle on Clicky's arc twitches further toward UNDER",
  "uneasy", "HOW FAR OFF · WHICH WAY", "the token spins to a stop", ""),
 (14, 5, 0.0, "riser", "a crowd of " + FISH,
  "streams left to right against the current through the scan bars of " + LANE + " past Clicky on its ledge, while two or three sockeye drift right to left with the current through the bars and are each clicked cleanly, so two directions are on screen, with the brass scale and the folded tape now set on the near gravel ledge with a nickel rim and a contact shadow",
  "nervous", "HIDDEN BIAS · UPSTREAM VS DOWNSTREAM", "Clicky's clicks speed up", ""),
 (15, 5, W("undercount"), "slam", "the brass scale",
  "slams hard toward UNDER as several sockeye in the crowd moving with the run slip past unclicked, the drifting few still clicked cleanly, while the folded nMAE tape beside it lies perfectly still on its one mark, Clicky's cobalt needle pins hard over at UNDER and Clicky clicks faster and faster, one sweat bead flying off its bezel, as the water's light dims and its caustics flatten",
  "panicked", "UNDERCOUNTS THE MAIN RUN", "the UNDER pan bounces at the bottom of its swing",
  "rehook: the scale slams to UNDER while the folded tape lies still"),
 (16, 5, W("British"), "shimmer", "the camera",
  "pulls straight back in one continuous move as the light recovers, so the cutaway shrinks into the British Columbia tile of a bone coast chart of eleven river-ink tiles, most tiles carrying a cobalt tilt marker leaning toward UNDER at varied heights, the markers labelled BRITISH COLUMBIA and CALIFORNIA rising tallest, one unlabelled tile with a dead-level marker so most, not all, lean, the Kenai and Nushagak markers small and near level but never flat, one Kenai marker tipped a hair toward OVER (Table 7 Kenai-Channel nMANE +0.030)",
  "stunned", "WORST · BRITISH COLUMBIA · CALIFORNIA", "the tall markers wobble and settle", ""),
 (17, 6, 0.0, "slide", "the three Kenai tiles",
  "stand upright on a hard cut as three tall glass river windows filling the frame on a dark river ink shelf at night, raked by one low brass lamp from screen-left, each with a brass-capped bubble level along its top edge, vials filled pale caustic with two cobalt centre ticks, the bubbles sliding in from the ends",
  "hopeful", "", "lamp light glints along the glass", ""),
 (18, 6, W("most"), "tap", "the three bubbles",
  "settle near center, each a hair off it, and keep trembling without ever going still",
  "relieved", "KENAI · MOST STABLE SITES", "Clicky, below the windows, peeks up and exhales", ""),
 (24, 6, W("new"), "shimmer", "the middle Kenai bubble",
  "drifts a hair off center, then re-settles near center with a second soft tap while Clicky's eyes follow it, still never fully still",
  "relieved", "", "the vial glints in the lamp", ""),
 (19, 6, W("automated"), "roll", "a human hand in a plain charcoal-navy sleeve with no trim",
  "reaches down into the lamp light, holds Clicky still and with its thumb clicks the count window forward a few notches, each click landing on a real detent with a squash on Clicky, adding the fish that slipped by, the digits rolling up, and Clicky winces like a kid getting a cowlick smoothed",
  "sheepish", "HUMAN IN THE LOOP", "the count digits roll up with a ratchet", ""),
 (20, 7, 0.0, "bubble", "the same drafting sockeye",
  "swims back into " + LANE + " tucked in another fish's slipstream, as in the first frame, entering on Clicky's left, the UNDER side, Clicky on its ledge",
  "quiet", "", "bubbles rise off the ledge", ""),
 (21, 7, W("ask"), "bell", "Clicky",
  "stops grinning and turns its eyes to the drafting fish on its left, its cobalt needle, the AI's lean, extending from a stub into a full straight line that swings to UNDER, pointing at UNDER and at the uncounted fish together while the count window stays unchanged, as a bone token WHICH WAY settles above it, a pale caustic flicker on the bar the fish passes and a brighter sunlit shaft on the fish, then holds on the opening composition and loops to frame one",
  "thoughtful", "WHICH WAY", "the needle overshoots and settles, the water keeps moving to the last frame", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["b26"], 2: ["b26"], 3: ["b26"], 4: ["b1", "b11"], 5: ["b1"], 6: ["b1"], 23: ["b1"], 7: ["b20"], 8: ["b20"], 22: ["b20"],
             9: ["b26"], 10: ["b26"], 11: ["b26"], 12: ["b11"], 13: ["b11", "b26"], 14: ["b9", "b10"], 15: ["b10", "b9"],
             16: ["b10", "b9"], 17: ["b8"], 18: ["b8"], 24: ["b8"], 19: ["b14"], 20: ["b11"], 21: ["b11"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "close", "eye", "river-cutaway", "cross-section-cutaway", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "", "", "The one that slipped by",
  "Frame one, side-on under a clear summer river, Clicky grins on its ledge, its lens throwing pale scan bars across the lane, and clicks each sockeye swimming against the current, one sockeye drafts in another's slipstream and coasts past unclicked by 1.2 s, and Clicky beams at a tidy total with its needle tipped one notch toward UNDER, unnoticed"),
 (2, 1, "wide-establish", "wide", "high", "coast-chart", "oblique-map", "grid-modular", "assemble-build", "data-as-subject", "graphic-match", "carry", "Eleven windows",
  "The cutaway flips face down into a card in the bench's corner and stays there, eleven river tiles deal off a separate stack onto a coast chart from California to Alaska, and four light on the Alaska outline, three KENAI and one NUSHAGAK, under 4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK, Clicky at the chart's southern edge"),
 (3, 2, "wide-establish", "extreme-wide", "eye", "kenai-bank", "eye-level-immersive", "stacked-layers", "push-in-only", "landscape-as-subject", "hard-cut", "build", "What the count is for",
  "A hard cut to a daylight Kenai bank, a work boat at a dock line and a faceless sonar housing, ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS, then the boat's float line stops hard at a marker buoy, no Clicky and no test plate in this world"),
 (4, 3, "data-panel", "medium", "high", "test-bench", "exploded-diagram", "single-object-void", "horizontal-traverse", "instrument-as-subject", "hard-cut", "build", "The fold",
  "A hard cut to the bench as a steel tape case slams onto zero, the tape pays out UNDER and OVER and folds so both land on one mark under two stacked grade tags, NMAE · OVER AND UNDER COUNTED THE SAME, then it snaps open into a cobalt minus-to-plus line, a two-pan scale rolls in, NEW METRICS · NMNE · NMANE, and HOW FAR OFF flips to WHICH WAY"),
 (5, 5, "alt-vantage", "close", "low", "river-cutaway", "cross-section-cutaway", "stacked-layers", "z-depth-pull", "multiplicity-swarm", "carried-element", "carry", "Which way it leans",
  "The signature, a crowd of sockeye streams past Clicky, the scale on the near ledge slams to UNDER as several slip past unclicked while the folded tape lies still and Clicky's needle pins at UNDER, then one continuous pull-out shrinks the cutaway into the British Columbia tile of the coast chart where most tiles lean UNDER and the BRITISH COLUMBIA and CALIFORNIA markers rise tallest, WORST · BRITISH COLUMBIA · CALIFORNIA"),
 (6, 6, "macro-closeup", "medium", "eye", "lamp-bench", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "structure-as-subject", "hard-cut", "build", "Stable, still checked",
  "A hard cut to a dark lamp-raked shelf, a different world from the bright bench, where the three Kenai tiles stand as tall glass river windows, their bubble levels settle near center and keep trembling, the middle one drifts and re-settles, KENAI · MOST STABLE SITES, then a human hand comes down and clicks Clicky's count forward, HUMAN IN THE LOOP"),
 (7, 7, "macro-closeup", "close", "eye", "river-cutaway", "cross-section-cutaway", "centered-hero-lowerthird", "push-in-only", "single-object-hero", "match-cut", "match", "Which way",
  "Back in the frame-one cutaway the same drafting sockeye returns on Clicky's UNDER side, Clicky stops grinning, looks at it and its needle extends and swings to UNDER at the fish under WHICH WAY, the opening frame again"),
]

AMBIENT = {1: "an underwater river burble and soft bubbles", 2: "a quiet room tone and paper settling", 3: "river current and a boat engine idling at the bank",
           4: "a quiet room tone and steel tape ticks", 5: "an underwater river burble with a rising current", 6: "a quiet night room tone, a lamp hum and glass ticks",
           7: "an underwater river burble and soft bubbles"}
CENTER = {1: "the headline y450 to 600, the fish lane y700 to 1060 across the frame with pale scan bars at x560 to 640 thrown from Clicky's lens, Clicky on the ledge x140 to 400 y1060 to 1300 (center x260 y1180), clear of the lane, the drafting pair crossing x500 to 760 at y880 in clear view",
          2: "the face-down card in the bench corner x60 to 200 y1300 to 1400, the coast chart x60 to 1020 y520 to 1440 with eleven tiles each about 120 px, Alaska's four lit tiles in the top band y540 to 820, the plate y860 to 980 x140 to 940, Clicky at the chart's southern edge x480 to 640 y1300 to 1440",
          3: "the far mountains and spruce bank y420 to 760, the river y760 to 1200 with the work boat x560 to 960 y860 to 1080 and the marker buoy x300 to 360 y1020, the faceless sonar housing on the near bank x160 to 360 y1000 to 1180, the plate y1220 to 1320 x120 to 960",
          4: "the bone plate filling the frame, the tape case at the center zero x540 y980, the tape running x140 to 940 at y980, the fold landing at x540, the grade tags landing at x540 y940, the plates y600 to 700, the scale rolling in at x620 to 960 y880 to 1260, Clicky x120 to 360 y1040 to 1280",
          5: "the fish lane y700 to 1060 full width, Clicky on the ledge x140 to 400 y1060 to 1300, the scale on the near ledge x700 to 980 y1070 to 1300, the folded tape at x560 to 680 y1270, the plates y450 to 640, then the pull-out to the chart x60 to 1020 y480 to 1460 with the British Columbia and California markers tallest at x520 to 760",
          6: "the three glass Kenai windows filling the frame x60 to 1020 y640 to 1000 on a dark shelf with their bubble levels along the top edges y620 to 660, the plate y1020 to 1120, Clicky below at x420 to 680 y1100 to 1320, the hand from the top edge down to Clicky, the plate HUMAN IN THE LOOP y520 to 600",
          7: "as S1, the drafting pair entering at x180 to 440 y880 on Clicky's left, Clicky on the ledge x140 to 400 y1060 to 1300 turning to face it, the WHICH WAY token y600 to 700 above it"}
HERO = {
 1: ("Clicky (sonar lens face + UNDER/OVER arc needle + count window) + fish lane + scan bars + drafting sockeye + gravel ledge", "primary Clicky's lens face, needle and count window and the drafting pair 70%, secondary the fish lane 20%, tertiary the sunlit haze 10%"),
 2: ("face-down card + eleven river tiles + coast chart + Alaska outline + pins + Clicky", "primary the four lit Alaska tiles 50%, secondary the eleven tiles 35%, tertiary Clicky 15%"),
 3: ("Kenai bank + work boat + float line + marker buoy + faceless sonar housing + agency plate", "primary the plate and housing 45%, secondary the boat and buoy 35%, tertiary the bank 20%"),
 4: ("steel tape case + UNDER and OVER tabs + stacked grade tags + two-pan scale + token + Clicky", "primary the tape fold 50%, secondary the scale and token 35%, tertiary Clicky 15%"),
 5: ("sockeye crowd + Clicky + scale on the ledge + folded tape + coast chart + tilt markers", "primary the slamming scale and Clicky's pinned needle 50%, secondary the crowd 30%, tertiary the tall labelled markers 20%"),
 6: ("three glass Kenai windows + bubble levels + human hand + Clicky", "primary the trembling bubbles then the hand 55%, secondary Clicky 30%, tertiary the dark lamp-raked shelf 15%"),
 7: ("Clicky + drafting sockeye + needle + WHICH WAY token", "primary Clicky turning and its needle 70%, secondary the drafting fish 20%, tertiary the token 10%"),
}
PARTS = {1: 46, 2: 46, 3: 42, 4: 48, 5: 52, 6: 42, 7: 44}
KICKS = (15,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "dollyThrough", 4: "truckAcross",
          5: "dollyThrough:reversed (p runs 1 to 0) so the camera pulls back from the fish lane to the coast chart", 6: "craneDown", 7: "dollyThrough"}

PALETTE = ("Under a clear sunlit summer river, a sunlit haze #6F8C99 to silt blue #4A6878 with caustic shafts #9DB9C4, river ink #10202E only near the bed and in shadow, "
           "a gravel bed #3A3F3B, chrome sockeye with a crimson #C23B3B flush, Clicky in tally brass #A8742F with a nickel #A9B2B8 bezel, a sonar-lens face and a bone window, "
           "pale caustic #9DB9C4 scan bars with a nickel edge, a lamp-lit bone bench #EFE7D8 with nickel steel, kelp olive #5E6B3A land on the chart, "
           "and direction cobalt #2E5FD0 (lifted #5A86F0 on river ink) for the sign of the error only (the bone-outlined needle, the tilt markers, the open tape line, the WHICH WAY token)")
FP_PALETTE = "River ink navy #10202E, sunlit silt blue #4A6878, caustic #9DB9C4, saturated sockeye crimson #C23B3B, warm tally brass #A8742F, bone #EFE7D8, nickel #A9B2B8, verdant kelp olive #5E6B3A, direction cobalt #2E5FD0"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-27", "slug": "which-way-it-leans", "title": "Which Way It Leans",
        "concept": ("A new fish counting benchmark, CFC26 (a NeurIPS poster on December 11th), is built on eleven sonar sites, four in Alaska, three on the Kenai and one "
                    "on the Nushagak. The old score, nMAE, treats overcounting and undercounting the same, which can hide bias, so two new scores, nMNE and nMANE, track "
                    "which way a count drifts. With them the researchers found a hidden upstream versus downstream bias, the models tended to undercount fish moving "
                    "in the main direction of the run, worst at sites in British Columbia and California. The Kenai sites were the most stable on nMAE and nMANE, and automated "
                    "methods still need significant correction by people. Alaska Fish and Game says Kenai sonar helps set fishing limits. The one point, an AI fish count can lean one way "
                    "and look right, and the new scores catch the lean. Drawn as Clicky, a brass tally clicker with a sonar-lens face and an UNDER and OVER needle, in a side-on underwater cutaway, a bench where a "
                    "tape folds and a scale reads which way, a coast chart of eleven tiles, and a dark lamp-raked shelf of bubble levels. No people drawn but one hand, no Native iconography, no agency logo."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "z-depth-pull", "hero_treatment": "single-object-hero", "layout": "stacked-layers",
                        "register": "a cheerful sonar-lens brass clicker counting salmon under a summer river while a bench tape and a two-pan scale find which way its count leans",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a side-on underwater push on a fish lane, a page flip to a bench and a crane down onto a coast chart of eleven tiles, a hard cut to an eye-level daylight Kenai bank, a hard cut to a bench truck along a steel tape, the signature pull-out from the fish lane to the whole coast chart, a hard cut to a dark lamp-raked shelf of bubble levels, then the frame-one cutaway matched",
                        "light_story": "a clear, bright arc. Clear sunlit summer water seen from below with bright caustic shafts from upper left over a sunlit haze, a warm golden lamp-lit bone bench where the lean shows, the underwater key dropping from 0.6 to 0.45 with flattened caustics at the rehook slam and recovering on the pull-out, and one brighter sunlit shaft on the drafting fish in the button as Clicky turns to look",
                        "metaphor": "a count that leans one way as a cheerful clicker whose own needle leans toward UNDER unnoticed, a folded tape that hides the sign of the error and a two-pan scale that shows it"},
        "signature_shot": 5,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-26 a rain-window desk and a top-down Southeast map in rain teal #B9CDC9, cedar #7A5C44 and salmonberry orange, a faced planning "
                            "form and a sealed box behind a divider. 12-25 a dollhouse school cutaway in apricot sun with brick, birch and a dove laptop. This film is side-on and "
                            "underwater in river ink #10202E and sunlit silt blue #4A6878 with one warm life colour (sockeye crimson) and one cool accent that means only direction "
                            "(cobalt #2E5FD0), its hero a brass clicker with a sonar-lens face, its motion fish working left to right against a right-to-left current and one long pull-out. Against 10-28 on this same preprint "
                            "(top-down sonar fan, phosphor mint, orange echoes, gold center line, hero Wedge, held-out rivers): no fan, no mint, no orange or amber, no gold line, "
                            "a new hero, and a new story, the direction of the error rather than the river it never saw."),
        "treatment": {"title": "Which Way It Leans", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Side-on under a clear sunlit summer river, chrome sockeye with a crimson flush working left to right against the current through pale scan bars thrown from the sonar-lens face of Clicky, a brass tally clicker grinning and clicking on a gravel ledge, one sockeye drafting in another's slipstream and slipping past unclicked by 1.2 s, the headline ONE FISH SLIPS PAST THE CLICK burned in above, no place named",
                 "headline": "ONE FISH SLIPS PAST THE CLICK", "name": "", "name_note": "frame one names no place by ruling, the tease is one fish slipping past the click", "motion_by_s": 0.2,
                 "loopback": "The last beat settles on the frame-one cutaway, the same drafting sockeye in the lane and Clicky on its ledge, now looking at it with its needle extended to UNDER, pointing at the fish, so the end frame is the first frame with the question asked."},
        "open_loop": {"plant_t": b_at(2), "pay_t": b_at(21), "plant_glow_s": 0.5, "plant_sfx": "swish",
                      "what": "A drafting sockeye slips past Clicky uncounted while it grins at a total that looks right. The middle shows the folded tape that can't see direction and the scale that can, the rehook shows the count leaning to UNDER, the fair case shows the Kenai bubbles settling near center and trembling while a hand clicks the count forward, and the button pays it when the same fish returns on Clicky's UNDER side and its needle points at UNDER and the fish together on ask which way"},
        "throughline": {"object": "the cobalt needle on Clicky's UNDER and OVER arc (the sign of the error only)", "lands_in_button": "the needle extends into a full line and swings to UNDER, pointing at the drafting fish",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 tipped one clear notch toward UNDER, unnoticed"},
                            {"at_s": b_at(13), "state": "T1 twitches further toward UNDER as WHICH WAY flips up"},
                            {"at_s": b_at(15), "state": "T2 pinned hard over as the scale slams to UNDER"},
                            {"at_s": b_at(21), "state": "T3 extends and points at UNDER and the drafting fish together, Clicky looking at last"}]},
        "reveals": [
            {"t": b_at(5), "type": "morph-to-chart", "what": "the flipped cutaway card deals out eleven river tiles onto a coast chart from California to Alaska", "hold_s": 0.6},
            {"t": b_at(16), "type": "scale-pullback", "what": "one continuous pull-out shrinks the fish lane into the British Columbia tile of the coast chart where most tiles lean UNDER and the British Columbia and California markers rise tallest", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(14) - 0.3, 3), "level": 0.6},
            {"at_s": round(b_at(15) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(15) + 0.6, 3), "level": 0.4},
            {"line": 6, "offset": 0.0, "level": 0.8}, {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(14) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.3, 3),
            "payoff_at": b_at(15), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "a soft chime as Clicky's needle points at UNDER and the fish, not the frame-1 click", "extra_dips": [],
            # panel r1 (j1 sound): the room was never heard. A low river room tone under the film, ducked under every line
            # by speech_priority so it surfaces in the gaps, and the music alone down about 6 dB in the two longest gaps
            "ambience": ["room"], "music_ducks": [[32.64, 33.64, 0.5], [40.6, 41.5, 0.5]]},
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
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1227Ids.ts").write_text(
        "// GENERATED by scripts/board_1227.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
