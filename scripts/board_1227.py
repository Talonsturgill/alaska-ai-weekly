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
CLICKY = ("CLICKY, a hand-held brass tally clicker with a nickel bezel, a bone count window, two ink dot eyes and one brow, "
          "and a small cobalt needle on its back")
LANE = ("a side-on underwater cutaway of a summer river in river ink with sunlit silt blue light from above, vertical cobalt scan bars "
        "across a fish lane, a gravel ledge in front, and no place label, no tile and no map anywhere in it")
# Rulings (binding): the miss never shares a frame or a line with an Alaska label before 24 s. The ADF&G sonar housing is
# faceless and never shares a frame with Clicky, the tiles or a test plate; DocumentFlip turns the frame out of it. The Kenai
# markers never fully still and Clicky is never fixed. Plate strings come from claims.json on_screen.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "click", CLICKY,
  "sits on the gravel ledge of " + LANE + " and clicks each crimson sockeye as it swims left to right through the scan bars, grinning, the count window ticking up with a squash on every click, under the burned-in headline",
  "cheerful", "", "bubbles rise off the ledge", ""),
 (2, 0, W("lean"), "swish", "one crimson sockeye",
  "tucks in tight behind another like a drafting road cyclist and coasts through the scan bars with no click, a brief cobalt flicker on the bar it passes, and Clicky's eyes flicker after it a beat too late",
  "oblivious", "", "Clicky blinks and keeps grinning", ""),
 (3, 0, W("right."), "ding", "Clicky",
  "beams as its count window settles on a tidy total, while the cobalt needle on its back sits tipped a hair to one side and nobody notices",
  "proud", "", "the needle quivers once", ""),
 (4, 1, 0.0, "flip", "the whole underwater cutaway",
  "flips over on its long edge like a page and lands as one small card on a bone bench, the fish gone, and Clicky hops off it onto the bench",
  "curious", "", "a contact shadow squashes under the card", ""),
 (5, 1, W("eleven"), "pop", "eleven small river tiles",
  "deal out of the card one by one onto a bone coast chart from California up past British Columbia to Alaska, each tile a tiny side-on river window with no fish missed in it, and Clicky watches them land",
  "impressed", "", "each tile drops a short contact shadow", ""),
 (6, 1, W("Kenai"), "pin", "four of the tiles on the Alaska outline",
  "light up one after another, three pinned KENAI along the Kenai River and one pinned NUSHAGAK, each with a bounce, while Clicky hops to the chart's edge and stands proud",
  "proud", "4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK", "the pins wobble and settle", ""),
 (7, 2, 0.0, "whoosh", "the camera",
  "whips to a daylight Kenai River bank in late summer, a work boat idling at a dock line in the current and a plain grey sonar housing on the bank with no face, with no Clicky, no tile and no test plate anywhere in this world",
  "steady", "", "the boat heaves on the swell", ""),
 (8, 2, W("fishing"), "clunk", "an agency plate",
  "sets onto the bank beside the faceless sonar housing with weight while the work boat rocks at its line, played straight",
  "steady", "ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS", "a gull lifts off the boat's mast", ""),
 (9, 3, 0.0, "page", "the whole Kenai bank frame",
  "turns over like a page onto the bone bench, and Clicky hops up beside a nickel steel tape whose case sits on a center zero mark",
  "smug", "", "the page's shadow squashes and settles", ""),
 (10, 3, W("overcounts"), "ratchet", "the steel tape",
  "pays out both ways from the zero with a ratchet, an OVER tab sliding right and an UNDER tab sliding left, and Clicky leans to watch both",
  "smug", "", "the tape blade wobbles as it extends", ""),
 (11, 3, W("same."), "clink", "the steel tape",
  "folds at its zero with a hard snap so both tabs land on the same single mark, a nickel grade tag drops onto that mark, and a second identical tag drops and lands exactly on top of the first",
  "satisfied", "NMAE · OVER AND UNDER COUNTED THE SAME", "Clicky nods along, grinning", ""),
 (12, 4, 0.0, "snap", "the steel tape",
  "snaps open into a full straight minus-to-plus line in cobalt, and a brass two-pan scale rolls in beside it with its pans tagged OVER and UNDER, and Clicky's grin drops",
  "uneasy", "NEW METRICS · NMNE · NMANE", "the scale beam swings and settles", ""),
 (13, 4, W("which"), "tick", "a bone token reading HOW FAR OFF",
  "flips edge-on over the scale and comes back round reading WHICH WAY, and the cobalt needle on Clicky's back twitches toward one side",
  "uneasy", "HOW FAR OFF · WHICH WAY", "the token spins to a stop", ""),
 (14, 5, 0.0, "riser", "a crowd of crimson sockeye",
  "streams left to right, upstream with the run, through the scan bars of " + LANE + " past Clicky on its ledge, with the brass scale now standing at the lane's edge and the folded tape beside it",
  "nervous", "HIDDEN BIAS · UPSTREAM VS DOWNSTREAM", "Clicky's clicks speed up", ""),
 (15, 5, W("undercount"), "slam", "the brass scale",
  "slams hard toward UNDER as several sockeye in the crowd slip past unclicked, while the folded nMAE tape beside it lies perfectly still on its one mark, and Clicky clicks faster and faster, one sweat bead flying off its bezel",
  "panicked", "UNDERCOUNTS THE MAIN RUN", "the UNDER pan bounces at the bottom of its swing",
  "rehook: the scale slams to UNDER while the folded tape lies still"),
 (16, 5, W("worst"), "shimmer", "the camera",
  "pulls straight back in one continuous move so the cutaway shrinks into the bone coast chart of eleven tiles, every tile now carrying a cobalt tilt marker leaning toward UNDER, the British Columbia and California markers rising tallest while the four Alaska markers stay small but never level",
  "stunned", "", "the tall markers wobble and settle", ""),
 (17, 6, 0.0, "swoosh", "the camera",
  "trucks north up the coast chart to the three Kenai tiles, Clicky riding the chart's edge",
  "hopeful", "", "the chart's paper edge curls in the draft", ""),
 (18, 6, W("most"), "creak", "the three Kenai tilt markers",
  "settle down near level, smaller than any others, and keep trembling a hair without ever going still",
  "relieved", "KENAI · MOST STABLE SITES", "Clicky peeks at them and exhales", ""),
 (19, 6, W("correction"), "roll", "a human hand in a crimson-trimmed navy work-jacket cuff",
  "reaches in from the top of frame, holds Clicky still and thumbs its count window back a few notches, and Clicky winces like a kid getting a cowlick smoothed",
  "sheepish", "HUMAN IN THE LOOP", "the count digits roll back with a ratchet", ""),
 (20, 7, 0.0, "bubble", "the same drafting sockeye",
  "swims back into " + LANE + " tucked behind another fish, as in the first frame, Clicky on its ledge",
  "quiet", "", "bubbles rise off the ledge", ""),
 (21, 7, W("ask"), "bell", "Clicky",
  "stops grinning and turns its eyes upstream at the drafting fish, its cobalt needle swinging round to point upstream as a bone token WHICH WAY settles above it, a brighter caustic shaft on the fish, then holds on the opening composition and loops to frame one",
  "thoughtful", "WHICH WAY", "the needle overshoots and settles, the water keeps moving to the last frame", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["b26"], 2: ["b26"], 3: ["b26"], 4: ["b1", "b11"], 5: ["b1"], 6: ["b1"], 7: ["b20"], 8: ["b20"],
             9: ["b26"], 10: ["b26"], 11: ["b26"], 12: ["b11"], 13: ["b11", "b26"], 14: ["b9", "b10"], 15: ["b10", "b9"],
             16: ["b10", "b9"], 17: ["b8"], 18: ["b8"], 19: ["b14"], 20: ["b11"], 21: ["b11"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "close", "eye", "river-cutaway", "cross-section-cutaway", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "", "", "The one that slipped by",
  "Frame one, side-on under a summer river, Clicky grins on its ledge and clicks each sockeye through the cobalt scan bars, one sockeye drafts behind another and coasts past unclicked, and Clicky beams at a tidy total with its needle tipped a hair unnoticed"),
 (2, 1, "wide-establish", "wide", "high", "coast-chart", "oblique-map", "grid-modular", "assemble-build", "data-as-subject", "graphic-match", "carry", "Eleven windows",
  "The cutaway flips into a card on a bone bench, eleven river tiles deal out onto a coast chart from California to Alaska, and four light on the Alaska outline, three KENAI and one NUSHAGAK, under 4 OF 11 SITES IN ALASKA · KENAI · NUSHAGAK"),
 (3, 2, "wide-establish", "extreme-wide", "eye", "kenai-bank", "eye-level-immersive", "stacked-layers", "push-in-only", "landscape-as-subject", "whip-pan", "travel", "What the count is for",
  "A daylight Kenai bank, a work boat at a dock line and a faceless sonar housing, ADF&G · KENAI RM 19 SONAR · RUN SIZE · FISHING LIMITS, no Clicky and no test plate in this world"),
 (4, 3, "data-panel", "medium", "high", "test-bench", "exploded-diagram", "single-object-void", "horizontal-traverse", "instrument-as-subject", "match-action", "carry", "The fold",
  "The bank turns over like a page onto the bench, a steel tape pays out OVER and UNDER from zero and folds so both land on one mark under two stacked grade tags, NMAE · OVER AND UNDER COUNTED THE SAME, then it snaps open into a cobalt minus-to-plus line, a two-pan scale rolls in, NEW METRICS · NMNE · NMANE, and HOW FAR OFF flips to WHICH WAY"),
 (5, 5, "alt-vantage", "close", "low", "river-cutaway", "cross-section-cutaway", "stacked-layers", "z-depth-pull", "multiplicity-swarm", "carried-element", "carry", "Which way it leans",
  "The signature, a crowd of sockeye streams upstream past Clicky, the scale at the lane's edge slams to UNDER as several slip past unclicked while the folded tape lies still, then one continuous pull-out shrinks the cutaway into the coast chart where every tile carries a cobalt tilt marker and British Columbia and California rise tallest"),
 (6, 6, "map-territory", "medium", "high", "coast-chart", "oblique-map", "centered-hero-lowerthird", "vertical-descent", "structure-as-subject", "map-travel", "travel", "Stable, still checked",
  "The camera trucks north to the three Kenai tiles whose markers settle near level and keep trembling, KENAI · MOST STABLE SITES, then a human hand comes down and thumbs Clicky's count back, HUMAN IN THE LOOP"),
 (7, 7, "macro-closeup", "close", "eye", "river-cutaway", "cross-section-cutaway", "centered-hero-lowerthird", "push-in-only", "single-object-hero", "match-cut", "match", "Which way",
  "Back in the frame-one cutaway the same drafting sockeye returns, Clicky stops grinning, looks upstream at it and its needle swings upstream under WHICH WAY, the opening frame again"),
]

AMBIENT = {1: "an underwater river burble and soft bubbles", 2: "a quiet room tone and paper settling", 3: "river current and a boat engine idling at the bank",
           4: "a quiet room tone and steel tape ticks", 5: "an underwater river burble with a rising current", 6: "a quiet room tone and paper settling",
           7: "an underwater river burble and soft bubbles"}
CENTER = {1: "the headline y450 to 600, the fish lane y760 to 1160 across the frame with cobalt scan bars at x560 to 640, Clicky on the ledge x180 to 440 y1000 to 1260, the drafting pair crossing x500 to 760 at y920",
          2: "the bench card x420 to 660 y900 to 1060, then the coast chart x60 to 1020 y520 to 1440 with eleven tiles each about 120 px, Alaska's four lit tiles in the top band y540 to 820, the plate y860 to 980 x140 to 940, Clicky at the chart's right edge x860 y1180",
          3: "the far mountains and spruce bank y420 to 760, the river y760 to 1200 with the work boat x560 to 960 y860 to 1080, the faceless sonar housing on the near bank x160 to 360 y1000 to 1180, the plate y1220 to 1320 x120 to 960",
          4: "the bone plate filling the frame, the tape case at the center zero x540 y980, the tape running x140 to 940 at y980, the fold landing at x540, the grade tags landing at x540 y940, the plates y600 to 700, the scale rolling in at x620 to 960 y880 to 1260, Clicky x120 to 360 y1040 to 1280",
          5: "the fish lane y720 to 1160 full width, Clicky on the ledge x140 to 400 y1020 to 1270, the scale at the lane's right edge x720 to 1000 y880 to 1280, the folded tape at x760 y1290, the plates y450 to 640, then the pull-out to the chart x60 to 1020 y480 to 1460 with the British Columbia and California markers tallest at x520 to 760",
          6: "the three Kenai tiles x300 to 860 y640 to 980 with their markers above them, the plate y1020 to 1120, then the hand from the top edge to Clicky at x420 to 680 y1100 to 1320, the plate HUMAN IN THE LOOP y560 to 640",
          7: "as S1, the drafting pair at x520 to 780 y920, Clicky on the ledge x180 to 440 y1000 to 1260 turning to face left, the WHICH WAY token y620 to 720 above it"}
HERO = {
 1: ("Clicky + fish lane + scan bars + drafting sockeye + gravel ledge", "primary Clicky and the drafting pair 60%, secondary the fish lane 30%, tertiary the murk 10%"),
 2: ("bench card + eleven river tiles + coast chart + Alaska outline + pins + Clicky", "primary the four lit Alaska tiles 50%, secondary the eleven tiles 35%, tertiary Clicky 15%"),
 3: ("Kenai bank + work boat + faceless sonar housing + agency plate", "primary the plate and housing 45%, secondary the boat 35%, tertiary the bank 20%"),
 4: ("steel tape + OVER and UNDER tabs + stacked grade tags + two-pan scale + token + Clicky", "primary the tape fold 50%, secondary the scale and token 35%, tertiary Clicky 15%"),
 5: ("sockeye crowd + Clicky + scale + folded tape + coast chart + tilt markers", "primary the slamming scale and Clicky 50%, secondary the crowd 30%, tertiary the tall markers 20%"),
 6: ("Kenai tiles + trembling markers + human hand + Clicky", "primary the trembling markers then the hand 55%, secondary Clicky 30%, tertiary the chart 15%"),
 7: ("Clicky + drafting sockeye + needle + WHICH WAY token", "primary Clicky turning 55%, secondary the drafting fish 35%, tertiary the token 10%"),
}
PARTS = {1: 44, 2: 46, 3: 40, 4: 48, 5: 52, 6: 38, 7: 42}
KICKS = (15,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "dollyThrough", 4: "truckAcross",
          5: "dollyThrough:reversed (p runs 1 to 0) so the camera pulls back from the fish lane to the coast chart", 6: "truckAcross", 7: "dollyThrough"}

PALETTE = ("Under a sunlit summer river, river ink #10202E grading up to silt blue #4A6878 with caustic shafts #7F9DAA, a gravel bed #3A3F3B, crimson sockeye #C23B3B, "
           "Clicky in tally brass #A8742F with a nickel #A9B2B8 bezel and a bone window, a bone bench #EFE7D8 with nickel steel, kelp olive #5E6B3A land on the chart, "
           "and direction cobalt #2E5FD0 reserved for direction only (needle, scan bars, tilt markers, the open tape line, the WHICH WAY token)")
FP_PALETTE = "River ink #10202E, sunlit silt blue #4A6878, saturated sockeye crimson #C23B3B, warm tally brass #A8742F, bone #EFE7D8, nickel #A9B2B8, verdant kelp olive #5E6B3A, direction cobalt #2E5FD0"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-27", "slug": "which-way-it-leans", "title": "Which Way It Leans",
        "concept": ("A new fish counting benchmark, CFC26 (a NeurIPS poster on December 11th), is built on eleven sonar sites, four in Alaska, three on the Kenai and one "
                    "on the Nushagak. The usual score, nMAE, treats overcounting and undercounting the same, which can hide bias, so two new scores, nMNE and nMANE, track "
                    "which way a count drifts. With them the researchers found a hidden upstream versus downstream bias, the models tended to undercount fish moving "
                    "with the run, worst in British Columbia and California. The Kenai sites were the most stable on both scores, and automated counts still need "
                    "significant correction by people. Fish and Game says its Kenai sonar helps set fishing limits. The one point, an AI fish count can lean one way "
                    "and look right, and the new scores catch the lean. Drawn as Clicky, a faced brass tally clicker, in a side-on underwater cutaway, a bench where a "
                    "tape folds and a scale reads which way, and a coast chart of eleven tiles. No people drawn but one hand, no Native iconography, no agency logo."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "z-depth-pull", "hero_treatment": "single-object-hero", "layout": "stacked-layers",
                        "register": "a cheerful faced brass clicker counting salmon under a summer river while a bench tape and a two-pan scale find which way its count leans",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a side-on underwater push on a fish lane, a page flip to a bench and a crane down onto a coast chart of eleven tiles, a whip to an eye-level daylight Kenai bank, a page turn back to a bench truck along a steel tape, the signature pull-out from the fish lane to the whole coast chart, a truck north to the Kenai tiles, then the frame-one cutaway matched",
                        "light_story": "a clear, bright arc. Sunlit summer water seen from below with bright caustic shafts from upper left over the river ink, a warm golden lamp-lit bone bench where the lean shows, the lamp dropping 20 percent at the rehook slam and coming back, and one brighter sunlit shaft on the drafting fish in the button as Clicky turns to look",
                        "metaphor": "a count that leans one way as a cheerful clicker that never asks which way, a folded tape that hides the direction and a two-pan scale that shows it"},
        "signature_shot": 5,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-26 a rain-window desk and a top-down Southeast map in rain teal #B9CDC9, cedar #7A5C44 and salmonberry orange, a faced planning "
                            "form and a sealed box behind a divider. 12-25 a dollhouse school cutaway in apricot sun with brick, birch and a dove laptop. This film is side-on and "
                            "underwater in river ink #10202E and sunlit silt blue #4A6878 with one warm life colour (sockeye crimson) and one cool accent that means only direction "
                            "(cobalt #2E5FD0), its hero a faced brass clicker, its motion a steady left-to-right current and one long pull-out. Against 10-28 on this same preprint "
                            "(top-down sonar fan, phosphor mint, orange echoes, gold center line, hero Wedge, held-out rivers): no fan, no mint, no orange or amber, no gold line, "
                            "a new hero, and a new story, the direction of the error rather than the river it never saw."),
        "treatment": {"title": "Which Way It Leans", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Side-on under a sunlit summer river in river ink, crimson sockeye streaming left to right through cobalt scan bars while Clicky, a faced brass tally clicker, grins and clicks on a gravel ledge, the headline ONE FISH SLIPS PAST THE CLICK burned in above",
                 "headline": "ONE FISH SLIPS PAST THE CLICK", "name": "Alaska", "motion_by_s": 0.2,
                 "loopback": "The last beat settles on the frame-one cutaway, the same drafting sockeye in the lane and Clicky on its ledge, now looking upstream with its needle pointing that way, so the end frame is the first frame with the question asked."},
        "open_loop": {"plant_t": b_at(2), "pay_t": b_at(21), "plant_glow_s": 0.5, "plant_sfx": "swish",
                      "what": "A drafting sockeye slips past Clicky uncounted while it grins at a total that looks right. The middle shows the folded tape that can't see direction and the scale that can, the rehook shows the count leaning to UNDER, the fair case shows Kenai steadiest and still corrected by a hand, and the button pays it when the same fish returns and Clicky finally looks upstream on ask which way"},
        "throughline": {"object": "Clicky's cobalt needle", "lands_in_button": "the needle swings round to point upstream at the drafting fish",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 tipped a hair to one side, unnoticed"},
                            {"at_s": b_at(13), "state": "T1 twitches toward one side as WHICH WAY flips up"},
                            {"at_s": b_at(15), "state": "T2 pinned hard over as the scale slams to UNDER"},
                            {"at_s": b_at(21), "state": "T3 points upstream, Clicky looking at last"}]},
        "reveals": [
            {"t": b_at(5), "type": "morph-to-chart", "what": "the flipped cutaway card deals out eleven river tiles onto a coast chart from California to Alaska", "hold_s": 0.6},
            {"t": b_at(16), "type": "scale-pullback", "what": "one continuous pull-out shrinks the fish lane into the coast chart where every tile carries a tilt marker", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(14) - 0.3, 3), "level": 0.6},
            {"at_s": round(b_at(15) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(15) + 0.6, 3), "level": 0.4},
            {"line": 6, "offset": 0.0, "level": 0.8}, {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(14) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.3, 3),
            "payoff_at": b_at(15), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "a soft chime as Clicky's needle points upstream, not the frame-1 click", "extra_dips": [], "ambience": []},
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
