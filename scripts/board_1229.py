#!/usr/bin/env python3
"""2026-12-29 "Nothing To Lean On": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1229.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1229.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 1: the p3 Explainer treatment with the scorer's grafts and fixes. A $1,000+ stamp on a lone framed bill (never seen
again), the AURORA-AI BrassPlate on a saffron daylight wall, a big FACED copper ScalePans with nothing under its beam, a
magenta forecast that only suggests and a gloved hand that decides, the solid $725,000 bar against a dashed ABOUT $7M
ESTIMATE that climbs out of frame, a chalk staircase whose step one is research, and a button that keeps the scale
steadied (never level) and returns to the plate frame from 3 s with its own paper tag and its own sound.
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
SCALE = "the big copper ScalePans with a face on its pivot hub"
BILL = "a huge manila electric bill in a black frame on a nail"
HAND = "a canvas work-gloved hand on a charcoal sleeve"
# Rulings (binding, scorer fixes): the bill panel is never seen again and nothing joins it to the project. The plate reads
# $725,000 PROJECT TOTAL, never UAF's share. No Cordova label on the scale, it stays a schematic. GOAL · LESS DIESEL, PER UAF
# hangs on the Genset pan as a tag (no GoalStool). No TapeMeasure, no ratio. The Genset's soot never shrinks (no result shown).
# The AI only suggests, the hand acts. The scale never ends level, the hand keeps steadying it. The button has its own sound
# (one soft struck brass ring) and its own paper (a new cream STEP ONE · RESEARCH tag), and the loop returns to the plate frame.
# At most two text plates on screen at once besides the headline and the caption.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "ratchet", BILL,
  "fills the frame on a deep oxblood wall under one hard bulb, its total line already rolling digits upward fast while a heavy ink stamp drops into frame from the top on a blur, the paper trembling on its nail",
  "dread", "", "the bulb's cord sways and the shadow of the frame swings", ""),
 (2, 0, W("dollars,"), "stamp", "the heavy ink stamp",
  "slams onto the total line as the digits stop, punching $1,000+ into the paper so hard the bill buckles, its corners curl up and the frame knocks against the wall, while a small source chip slides in under the frame",
  "shocked", "$1,000+ · PER ANCHORAGE PRESS · DECEMBER 23RD", "a dust puff jumps off the frame and the curled corners quiver", ""),
 (3, 1, 0.0, "clank", "a brass BrassPlate",
  "sets into a saturated saffron daylight wall beside a tall window onto snowy spruce and the far Alaska Range, with weight on the hard cut, low and close, its first line engraving in letter by letter with a spark at the cutter",
  "proud", "AURORA-AI · UAF-LED · IN AUGUST", "window-shaft dust drifts across the plate", ""),
 (4, 1, W("Cordova"), "clink", "a narrower brass partner bar",
  "slides in under the plate and engraves its four names left to right, the last name glinting as it lands",
  "proud", "ACEP · COLORADO STATE · NAT'L LAB OF THE ROCKIES · CORDOVA ELECTRIC", "the bar's contact shadow settles", ""),
 (5, 1, W("award."), "swell", "the plate's bottom line",
  "engraves and fills with a light sweep that runs across the brass",
  "proud", "$725,000 PROJECT TOTAL · PER UAF", "the sweep flares off the plate's bevel", ""),
 (6, 2, 0.0, "clunk", SCALE,
  "is found as the camera cranes down off the plate to the cream-gold floor, standing huge with its beam about 860 px across and nothing at all under it, a faceless Genset on the left pan puffing a steady soot plume and three plain cream houses on the right pan, its hub face straining to hold level, brows knit",
  "strained", "A REMOTE MICROGRID · SCHEMATIC", "the beam sways a degree each way", ""),
 (7, 2, W("balance"), "creak", SCALE,
  "tips as one house window lights up, its eyes widening, and it reaches one beam end sideways toward a chalk-outline neighbor grid post that dissolves at its touch, then wobbles back on its own with a gulp",
  "worried", "NO BIGGER GRID TO LEAN ON", "the pans swing and the house lights flicker", ""),
 (8, 3, 0.0, "shimmer", "a magenta ForecastTrace",
  "draws a curve ahead of the demand pan with its widening cone, curls its tip round like a waiter's arm and holds out a small SUGGESTION tag to the scale",
  "eager", "SUGGESTION", "the scale's eyes follow the tag", ""),
 (9, 3, W("forecasting"), "slide", HAND,
  "reaches in from the right, reads the tag with a tilt of the wrist and slides a brass weight along the beam before the pan dips, while the scale's face eases",
  "relieved", "FORECAST HELPS · PEOPLE DECIDE", "the beam settles a notch, still not level", ""),
 (10, 3, W("diesel"), "rattle", "a cream HangTag",
  "swings onto the Genset pan's chain and hangs there with a dashed border, the Genset's soot plume unchanged",
  "hopeful", "GOAL · LESS DIESEL · PER UAF", "the tag rocks on the chain", ""),
 (11, 4, 0.0, "thock", "a solid saffron bar with an ink outline",
  "stands lit on a terracotta chalkboard on the hard cut, the faced scale small at its foot, as a chalk legend writes itself in the corner",
  "steady", "$725,000 · SOLID = FUNDED · DASHED = ESTIMATE", "chalk dust drifts off the legend", ""),
 (18, 4, W("usable"), "scratch", "a stick of chalk",
  "starts scratching a second, dashed outline up from the baseline beside the solid bar, while the little scale leans to watch",
  "curious", "", "chalk dust puffs at each dash", ""),
 (12, 4, W("seven"), "riser", "a chalk-dashed bar outline",
  "draws up beside the solid bar and keeps climbing past it and out of the top of the frame, the camera tilting up after it and never finding its top, while the little scale's face looks up and its jaw drops",
  "awed", "ABOUT $7M ESTIMATE · PER ALASKA'S NEWS SOURCE", "the scale rocks back on its plinth",
  "rehook: the dashed estimate outline climbs out of the frame past the lit $725,000 bar while the scale gapes up at it"),
 (13, 5, 0.0, "page", "torn calendar pages",
  "drift down the board and stack one on another into a solid chalk-edged first step at the foot of a dashed chalk staircase that sketches itself upward",
  "earnest", "PHASE ONE · RESEARCH · ABOUT 9 MONTHS · PER ALASKA'S NEWS SOURCE", "the stack squashes and settles", ""),
 (19, 5, W("phase"), "thud", "the stacked pages",
  "square up into step one and its chalk edge goes solid with a dust puff, the only solid step on the board",
  "earnest", "", "the dust settles on the tread", ""),
 (14, 6, 0.0, "type", "a cream ledger strip",
  "unrolls across step one's tread and types its quote on in one row, an attribution chip ticking on under it",
  "earnest", "\"DECADES OF REAL-WORLD UTILITY DATA\" · RICHARD WIES, UAF, AUGUST", "the strip's curl flattens", ""),
 (15, 6, W("AI"), "knock", "the brass weight",
  "hops up onto solid step one, taps one toe on the dashed second step so its dashes flicker, and steps back onto the lit step",
  "cautious", "", "the dashed step's chalk shivers and holds", ""),
 (16, 7, 0.0, "squeak", HAND,
  "back in the daylight chart room under the window onto spruce and the Alaska Range, rests on the big scale's beam and steadies it, the beam swaying a degree under the glove and never coming level, while the scale's face looks up at the hand and the GOAL tag sways on the Genset pan",
  "grateful", "", "the pans swing gently", ""),
 (17, 7, W("Research"), "ring", "the camera",
  "cranes up off the scale to the frame of the AURORA-AI plate from 3 s, and the gloved hand hangs a new small cream paper tag on the plate's hook, the brass giving one soft struck ring",
  "hopeful", "STEP ONE · RESEARCH", "the new tag turns once and settles", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c-01"], 2: ["c-01"], 3: ["c-09", "c-08"], 4: ["c-11"], 5: ["c-08"], 6: ["c-12"], 7: ["c-13"],
             8: ["c-16"], 9: ["c-16"], 10: ["c-17"], 11: ["c-08", "c-21"], 12: ["c-21"], 13: ["c-20"],
             14: ["c-19", "c-18"], 15: ["c-20", "c-21"], 18: ["narration"], 19: ["c-20"], 16: ["c-16", "c-17"], 17: ["c-20"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "oxblood-bill-wall", "eye-level-immersive", "single-object-void", "vertical-descent", "data-as-subject", "", "", "The bill",
  "Frame one, a huge manila electric bill in a black frame on a deep oxblood wall under one bulb, its total rolling up as a heavy ink stamp slams $1,000+ into it, the bill buckling and its corners curling, PER ANCHORAGE PRESS · DECEMBER 23RD, under the burned-in tease headline, then never seen again"),
 (2, 1, "push-detail", "close", "low", "saffron-chart-room", "eye-level-immersive", "stacked-layers", "assemble-build", "structure-as-subject", "hard-cut", "build", "The plate",
  "A hard cut to a saturated saffron daylight wall beside a window onto spruce and the Alaska Range, low and close on a brass plate engraving AURORA-AI · UAF-LED · IN AUGUST, a partner bar sliding in under it with CORDOVA ELECTRIC last, and $725,000 PROJECT TOTAL · PER UAF filling with a light sweep"),
 (3, 2, "subject-portrait", "medium", "eye", "saffron-chart-room", "exploded-diagram", "centered-hero-lowerthird", "horizontal-traverse", "structure-as-subject", "carried-element", "carry", "Nothing to lean on",
  "The camera cranes down off the plate to the big faced copper scale on the bare floor with nothing under its beam, the Genset on one pan and three houses on the other, A REMOTE MICROGRID · SCHEMATIC, its beam reaching for a chalk neighbor post that isn't there under NO BIGGER GRID TO LEAN ON, then a magenta forecast offers a SUGGESTION tag, a gloved hand reads it and moves the weight under FORECAST HELPS · PEOPLE DECIDE, and GOAL · LESS DIESEL · PER UAF hangs on the Genset pan"),
 (4, 4, "data-panel", "wide", "low", "terracotta-chalkboard", "eye-level-immersive", "fullbleed-split", "vertical-rise", "data-as-subject", "hard-cut", "build", "The climb",
  "A hard cut to a terracotta chalkboard, a solid saffron $725,000 bar with SOLID = FUNDED · DASHED = ESTIMATE and the small faced scale at its foot, then a chalk-dashed ABOUT $7M ESTIMATE · PER ALASKA'S NEWS SOURCE outline climbs past it and out of frame as the camera tilts after it and the scale gapes"),
 (5, 5, "wide-establish", "wide", "high", "terracotta-chalkboard", "exploded-diagram", "grid-modular", "assemble-build", "structure-as-subject", "carried-element", "travel", "Step one",
  "On the same board from a little above, calendar pages stack into a solid step one under PHASE ONE · RESEARCH · ABOUT 9 MONTHS · PER ALASKA'S NEWS SOURCE, a ledger strip types \"DECADES OF REAL-WORLD UTILITY DATA\" · RICHARD WIES, UAF, AUGUST across its tread, and the brass weight tests the dashed second step and steps back"),
 (6, 7, "push-detail", "close", "low", "saffron-chart-room", "eye-level-immersive", "stacked-layers", "push-in-only", "structure-as-subject", "match-cut", "match", "Steadied, not level",
  "A match cut on the weight back to the daylight chart room, the gloved hand steadying the big scale's beam, never level, the scale looking up at it, then a crane up to the 3 s plate frame as the hand hangs a new STEP ONE · RESEARCH tag and the brass rings once"),
]

AMBIENT = {1: "a low room tone and the buzz of one bare bulb", 2: "a bright daylight room tone and soft window-shaft air",
           3: "a bright daylight room tone and a faint generator hum from the pan", 4: "a quiet room tone and chalk on a board",
           5: "a quiet room tone and paper settling", 6: "a bright daylight room tone"}
CENTER = {1: "the headline y440 to 600, the framed bill x170 to 910 y620 to 1300 with its total line at y1080 x260 to 820 and the $1,000+ stamp impression x300 to 780 y980 to 1180, the stamp entering from the top edge over x540, the source chip y1220 to 1290 under the frame",
          2: "low and close, the plate x140 to 940 y600 to 1040 with three engraved rows at 40 to 48 px caps, the partner bar x110 to 970 y1080 to 1160 on one row at 26 px caps, the window shaft from top left",
          3: "the scale's hub face at x540 y760 at least 120 px across, its beam x110 to 970 y800 at its entrance, the pans hanging to y1180 with the Genset on the left pan and the three houses on the right, the plinth at y1300 on a bare floor with its contact shadow, the schematic plate y440 to 520, the chalk ghost post at x1000 y700 to 1100 just off the right pan, the forecast curve x620 to 980 y560 to 760 with its SUGGESTION tag at x880 y780, the glove entering from x1080 y700, the GOAL tag hanging from the left pan chain x160 to 440 y960 to 1060",
          4: "the solid bar x260 to 480 y700 to 1280 on the chalk baseline at y1280, the dashed outline x560 to 780 rising from y1280 off the top edge, the small scale x80 to 260 y1000 to 1280 at least 260 px tall at the bars' foot, the legend x620 to 1000 y1180 to 1260, the estimate plate y440 to 540 after the tilt",
          5: "the staircase from x120 y1260 up to x960 y560, solid step one x120 to 420 y1140 to 1260, the dashed steps above, the phase plate y440 to 540, the ledger strip on step one's tread x130 to 940 y1080 to 1140 with its chip y1150 to 1200, the weight x300 y1100",
          6: "first the scale's hub face at x540 y820 and the glove on the beam at x700 y800, then after the crane the plate frame exactly as S2 x140 to 940 y600 to 1040 with the new cream tag hanging from a hook at x540 y1060 to 1180"}
HERO = {
 1: ("framed manila bill + ink stamp + source chip", "primary the stamp's $1,000+ and the buckling paper 70%, secondary the frame and nail 20%, tertiary the wall and bulb 10%"),
 2: ("BrassPlate + partner bar on a saffron wall", "primary the engraving AURORA-AI and $725,000 70%, secondary the partner bar 20%, tertiary the window shaft 10%"),
 3: ("faced copper ScalePans + Genset + three houses + chalk ghost post + magenta ForecastTrace + gloved Hand + brass weight + GOAL HangTag", "primary the scale's face and beam 60%, secondary the pans and the forecast 25%, tertiary the hand and tag 15%"),
 4: ("solid $725,000 bar + dashed $7M outline + small faced scale + chalk legend", "primary the dashed outline's climb 60%, secondary the solid bar 25%, tertiary the gaping scale 15%"),
 5: ("chalk Staircase + TearCalendar pages + ledger strip + brass weight", "primary step one and the weight 60%, secondary the quote strip 25%, tertiary the dashed steps 15%"),
 6: ("faced copper ScalePans + gloved Hand + BrassPlate + new STEP ONE tag", "primary the steadied beam then the plate 70%, secondary the hand and tag 20%, tertiary the wall 10%"),
}
PARTS = {1: 34, 2: 36, 3: 64, 4: 40, 5: 44, 6: 52}
KICKS = (2, 12)
CAMERA = {1: "dollyThrough", 2: "dollyThrough",
          3: "craneDown+dollyThrough:from the plate down the saffron wall to the scale then a slow push to its face",
          4: "riseWith:an eased tilt up chasing the dashed outline off the top edge",
          5: "truckAcross:a slow diagonal truck up the staircase from step one",
          6: "craneDown+riseWith:a short settle on the steadied beam then a crane up to the plate frame from S2"}

PALETTE = ("A saturated saffron daylight wall #F4C24F with a lamp pool #FBE7A8 over a cream-gold floor #E9C98A, the hero ScalePans in burnished copper #C46A35 (shade #8A4422, highlight #F0A56E) "
           "with a face on its hub, a terracotta chalkboard #8E3B27 carrying chalk-white #F3EEE2 lines, a deep oxblood wall #4E1A22 for the frame-one bill only, ink #241A17 outlines, warm umber #3B2318 shadows, "
           "the BrassPlate's native brass for the credit plate, and forecast magenta #D93A7E on the AI's forecast line and its SUGGESTION tag only")
FP_PALETTE = "Saffron wall #F4C24F, lamp pool #FBE7A8, cream-gold floor #E9C98A, copper #C46A35, terracotta board #8E3B27, chalk #F3EEE2, oxblood #4E1A22, ink #241A17, forecast magenta #D93A7E"


def BOARD_HEAD(b_at, end, ad, tr):
    reasoning = next((l[len("Judge reasoning: "):] for l in tr if l.startswith("Judge reasoning: ")), "")
    return {
        "run_date": "2026-12-29", "slug": "nothing-to-lean-on", "title": "Nothing To Lean On",
        "concept": ("The Anchorage Press reported December 23rd that some rural Alaska electric bills topped $1,000. Separately, in August a UAF-led research project, AURORA-AI, "
                    "won a $725,000 Department of Energy award (the project total) with partners including Cordova Electric, for remote islanded microgrids that balance supply "
                    "and demand with no bigger grid to lean on. UAF says it's expected to improve forecasting and reduce diesel use, an expectation with no figure. In August "
                    "project lead Richard Wies called phase one mostly research and estimated a usable product would need a second phase of around $7 million. The one point, "
                    "the goal is less diesel and the work is at step one. Drawn as a big faced copper two-pan scale with nothing under its beam, a magenta forecast that only "
                    "suggests and a gloved hand that decides, a solid $725,000 bar against a dashed $7M estimate climbing out of frame, and a chalk staircase whose first step "
                    "is research. The bill is seen once and never joined to the project. No village, no Cordova label on the scale, no savings figure."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "exploded-diagram", "motion_vector": "assemble-build", "hero_treatment": "structure-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "a big faced copper balance scale with nothing under its beam, steadied by a gloved hand while a magenta forecast only suggests, against a dashed estimate that climbs out of frame",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a push on a stamped framed bill, a hard cut to a low close on an engraving plate, a crane down the wall to the scale with a push to its face, a hard cut to a chalkboard and a tilt chasing a bar off the top edge, a diagonal truck up a staircase, and a match cut back with a crane up to the plate frame",
                        "light_story": "a cold single bulb on the bill, then full noon daylight from a high window in the chart room, the same window off frame a little cooler on the board as the estimate climbs past the light, and full daylight back on the plate",
                        "metaphor": "an islanded grid as a balance scale with no table under it, the AI as a forecast that hands it a suggestion, and the road to a usable tool as a staircase whose first step is research"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-28 (cool white void #FAF7F0, warm near-black phone glass #18161D, fern fields, a plum enamel Tote, a walnut desk, mustard tag and vermilion grip, a "
                            "macro on an empty lever) and 12-27 (river ink navy, silt blue, a brass tally clicker, bone bench page, cobalt, a fish lane cross-section). Cleared: no blue, no "
                            "white void, no near-black world, no green, no plum, the hero is a copper balance scale with a face rather than a robot or a clicker, the daylight wall is "
                            "saturated saffron rather than bone, the board is terracotta, and the AI's colour is magenta. The one shared material is the credit plate's brass, never the "
                            "hero. Against the 09-19 AURORA-AI film (spruce night, amber and cyan) this is noon daylight in a chart room, and the forecast is magenta, not amber into cyan."),
        "treatment": {"title": "Nothing To Lean On", "summary": ad["treatment"], "judge_reasoning": reasoning},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "bold-claim", "arm": "tease",
                 "frame1": "A huge manila electric bill in a black frame fills the frame on a deep oxblood wall under one bare bulb, its total line rolling up while a heavy ink stamp drops in from the top on a blur, about to punch $1,000+ into it, the tease headline SOME RURAL BILLS TOPPED $1,000 burned in above",
                 "headline": "SOME RURAL BILLS TOPPED $1,000", "name": "", "name_note": "tease arm, frame one names no agency or project, it says what happened, the number on the bill itself",
                 "motion_by_s": 0.3,
                 "loopback": "The last beat returns to the AURORA-AI plate frame from 3 s, never to the bill, with a new STEP ONE · RESEARCH tag on its hook, so the end rhymes with the plate's first engraving and has moved on one step."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "clank",
                      "what": "The plate plants what one AI research bet on remote grids actually promises. The scale shows the job, the forecast and the hand show it helps and people decide, the GOAL tag says less diesel with no figure, the dashed bar shows a usable product estimated at around $7 million, the stairs show research comes first, and the button pays it on the plate with STEP ONE · RESEARCH."},
        "throughline": {"object": "the big faced copper scale, never level", "lands_in_button": "the gloved hand steadying its beam, still not level",
                        "states": [
                            {"at_s": b_at(6), "state": "T0 straining with nothing under its beam"},
                            {"at_s": b_at(7), "state": "T1 reaching for a neighbor post that isn't there, wobbling back"},
                            {"at_s": b_at(9), "state": "T2 eased by the hand's move on a suggestion, still not level"},
                            {"at_s": b_at(12), "state": "T3 small at the foot of the bars, gaping up at the estimate"},
                            {"at_s": b_at(16), "state": "T4 steadied by the hand, never level"}]},
        "reveals": [
            {"t": b_at(12), "type": "build-on", "what": "the dashed ABOUT $7M ESTIMATE outline builds up past the lit $725,000 bar and out of the top of the frame", "hold_s": 0.8},
            {"t": b_at(13), "type": "build-on", "what": "calendar pages stack into a solid step one under a dashed staircase that sketches itself upward", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 0.7}, {"line": 1, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(12) - 0.4, 3), "level": 0.55},
            {"at_s": round(b_at(13) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(13) + 0.5, 3), "level": 0.6},
            {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(12) - 0.4, 3), "riser_at": round(b_at(11), 3), "silence_at": round(b_at(13) - 0.3, 3),
            "payoff_at": b_at(12), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "one soft struck brass ring on the plate as the new paper tag is hung, its own sound, never the frame-1 stamp", "extra_dips": [],
            "ambience": ["room"]},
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
    (ROOT / "video-engine" / "src" / "Ep1229Ids.ts").write_text(
        "// GENERATED by scripts/board_1229.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
