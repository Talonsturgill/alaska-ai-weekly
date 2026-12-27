#!/usr/bin/env python3
"""2026-12-26 "Still in the Box": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1226.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1226.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
DOTTY = "DOTTY, the faced cream planning form with a lichen header band, a paperclip, two dot eyes and three box rows"
BOX = ("the WatchBox, a sealed matte charcoal product box with a pewter foil band, two dot eyes and a clear tape seal, "
       "never opened and never showing a watch")
PANEL = "its own plain cool grey panel, no words on it, behind a thick ink divider, with no map, no pin and no place name in it"
LINE = "a dashed graphite signal line with a pale aqua pulse"
# Rulings (scorer, binding): the box is always sealed and shares a frame only with the c4 card, the counter, the c15 card,
# the question stamp and folded Dotty, never with the map, the pin, the +2 badge or Dotty's row text. The odometer never
# shows a legible 1. The pulse never resolves. Plate strings come from claims.json on_screen.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "slam", "a cream award card with a spruce ink keyline",
  "slaps down onto a weathered cedar desk by a rain-streaked window under the burned-in headline, its corners lifting and settling",
  "bold", "$245,477 · OPIAID · PRELIMINARY", "rain streaks run down the window behind", ""),
 (2, 0, 0.17, "boing", BOX,
  "hops into " + PANEL + " right of the divider, its lid strains up a crack and the tape twangs it shut",
  "eager", "", "the box squashes on landing and blinks", ""),
 (4, 0, W("preliminary"), "tap", "the WatchBox",
  "leans hard against the inside of its divider toward the award card while a soft glow lifts on the card's figure, the camera pushing in through the question, and the divider holds",
  "curious", "", "the card's corner lifts in the draft from the window", ""),
 (28, 0, W("Carolina"), "creak", "the WatchBox",
  "bumps its side against the divider once, curious, as the camera cuts in close on the box at the divider, and the divider bows and holds with a soft thud while the card stays put on the cedar",
  "curious", "", "the box bounces back and blinks", ""),
 (30, 1, W("what's"), "snap", "the WatchBox",
  "presses its whole face flat against the divider toward the award card on the question, the divider bowing toward the card and twanging straight, its eyes darting to the card and back, still sealed",
  "pleading", "", "the divider snaps straight and the box rocks back", ""),
 (5, 2, 0.0, "stamp", "a salmonberry orange rubber stamp",
  "winds up, drops and strikes a cream form lying asleep beside the card, and " + DOTTY + " sits up wide awake, her three rows bare unlabeled lines with no text on them while the box is in frame",
  "startled", "PLANNING AWARD", "an ink puff and her paperclip springs", ""),
 (6, 2, 0.62, "scrape", "the WatchBox",
  "scoots off behind its divider and out of frame right like a kid told to wait outside, and the panel slides shut",
  "sheepish", "", "the divider wobbles once and settles", ""),
 (7, 3, 0.0, "splash", "the camera",
  "cranes up off the desk and down onto a painted map of the southern Southeast Alaska panhandle laid on the table, and Dotty jumps off the desk edge and lands on the map's slate channel water with a splash ring",
  "curious", "", "mist shadows drift over the islands", ""),
 (8, 3, W("Ketchikan"), "pin", "a cedar-black map pin with a cream head",
  "drops onto Revillagigedo Island at Ketchikan beside the map's own gazetteer town label (geo_check, a painted map label, not a plate) with a bounce, and a ring ripples out on the channel",
  "steady", "", "the ring fades on the water", ""),
 (9, 3, W("Community"), "clunk", "a brass name plate",
  "sets into the map beside the pin with weight, played straight, and Dotty steps up beside it, stands still, then lifts her pencil-stub arm",
  "steady", "PARTNER · KETCHIKAN INDIAN COMMUNITY", "a glint runs across the brass", ""),
 (10, 4, 0.0, "pencil", "Dotty's own page, seen straight down and filling the frame, her three rows laid out as lanes",
  "takes the pencil stroke that started on the map, row one's empty box lights up salmonberry orange as the task is named (a lit box, never a check mark) and a small readiness grid in that row's margin fills square by square",
  "focused", "READINESS ASSESSMENT", "her paperclip bobs at the top edge", ""),
 (11, 4, W("listening"), "tick", "Dotty's page",
  "swings her pencil-stub arm down onto row two and its box lights up in the same orange, a graphite fleck bouncing off the paper",
  "eager", "LISTENING SESSIONS", "the page flexes with the stroke", ""),
 (25, 4, W("recovery"), "pop", "two blank speech-bubble outlines",
  "open in row two's margin, facing each other, empty and plain",
  "warm", "", "the bubbles settle with a small bob", ""),
 (13, 5, 0.0, "tap", "Dotty's page",
  "taps the third row, its box lights up, and two small hollow pale aqua rings drop into its margin and land with a bounce",
  "beaming", "CONNECTIVITY TESTS · KETCHIKAN + 2", "the rings blink once", ""),
 (14, 5, W("Ketchikan"), "riser", "the camera",
  "pulls back and rises off the page to show it lying on the map at the Ketchikan pin, as " + LINE + " draws out of the third lit box itself, off the page edge, past two hollow pale aqua rings on open water off the coast and never on land, and ends inside the map at a small hollow end cap on open water, well inside the frame, the pulse flickering at mid-water and never arriving",
  "wonder", "", "the pulse wobbles and keeps trying", ""),
 (15, 6, 0.0, "ratchet", "a brass odometer on a sage clinician console",
  "boots up on a plain sage console, no map pixel, no channel colour, no ring, no dashed line and no port anywhere in this world, and shows a legible 0 that shudders in its window like a slot machine straining to move, the wheel never rolling, so no digit but 0 ever shows",
  "tense", "", "the console screen flickers awake", ""),
 (16, 6, W("enrolled"), "ding", "the odometer",
  "locks its 0 with a clunk, the shudder stopping dead, so no other digit ever passes, and the whole housing jolts once with the wheel locked on 0, a dark plate stamps under it, then a ding into silence (the narration rests at least 0.6 s after the ding)",
  "stark", "NO PATIENTS ENROLLED", "the housing settles, still at 0",
  "rehook: the counter clunks to 0, no patients are enrolled"),
 (17, 7, 0.0, "slide", "a thick ink divider",
  "slides in from the right and pushes the counter into the left half, its 0 and plate still legible, and " + BOX + " rises into view in " + PANEL + " on the right, the company's side of the frame as in the first shot, peeks over its panel edge across the divider at the 0 and deflates with a squeak",
  "deflated", "", "its tape sags", ""),
 (18, 7, W("described"), "clip", "an ink-outlined claim card with a separate 2025 date tag",
  "pins onto the top edge of the box's panel, clear of the box's lid, as the box rises on tiptoe to read it, looking up at it under the 2025 tag and blinking, still sealed",
  "sheepish", "COMPANY SAYS · WATCH TO CLINICIAN DASHBOARD", "the card swings once", ""),
 (26, 7, W("dashboard"), "clank", "the claim card's arrow",
  "as the award card slides in under the 0 in the left half as the state's file row, its device line blank, the arrow shoots out of the claim card, aimed straight at that blank device line, strikes the divider with an ink impact and recoils with an overshoot, settling just short of it, so the company's claim never crosses to the other side",
  "stubborn", "$245,477 · OPIAID · PRELIMINARY", "the divider shivers and stills", ""),
 (19, 7, W("but"), "thunk", "a cedar-black question-mark stamp",
  "thunks down in the left half on plain console ground at the arrow's exact aim point, on the award card's blank device line, so the blank reads as muted with nothing named",
  "unsure", "", "the stamp lifts a hair and settles", ""),
 (20, 7, W("device"), "hush", "the WatchBox",
  "holds still in its panel, sealed, and blinks once at the question stamp across the divider",
  "quiet", "", "the blank device line stays blank", ""),
 (21, 8, 0.0, "whoosh", "the camera",
  "whips out of the console world onto the map water, high and macro, where a long ruled ribbon unrolls flat on the open water from a cream visit dot with an ink ring at the Ketchikan pin's edge to a second identical visit dot at the far end, the next appointment, with evenly ruled hollow grey tick marks between them and no aqua ring anywhere",
  "wistful", "", "soft mist drifts across the ribbon", ""),
 (22, 8, W("clinicians"), "pop", "an ink-outlined claim card",
  "pops onto the ribbon partway out, the long ruled stretch running on past it, every tick mark between the two visit dots staying hollow and grey",
  "earnest", "PROPOSAL SAYS · FAR FROM CARE · LITTLE INFO TILL NEXT VISIT", "the ribbon ripples under the card", ""),
 (27, 8, W("little"), "shimmer", "the pale aqua pulse",
  "leaves the first visit dot and fades out before the first tick mark, the whole ruled stretch to the second visit dot left empty, so nothing arrives between visits",
  "wistful", "", "the pulse fades and starts again from the first dot", ""),
 (29, 8, W("appointment."), "tick", "the second visit dot at the ribbon's far end",
  "lands at the far end with a small bounce as the next appointment, its ink ring closing, the hollow ticks before it still unreached",
  "patient", "", "the ribbon settles on the water", ""),
 (23, 9, W("asking"), "fold", "Dotty, back on the rain-window desk",
  "folds herself shut so only her cover shows, the orange PLANNING AWARD stamp impression large and legible with the award card face smaller beneath it, her rows hidden inside",
  "content", "PLANNING AWARD", "her paperclip clicks shut", ""),
 (24, 9, W("watch"), "swish", "the WatchBox",
  "across the divider smooths its own tape flat with a squash, dips in a wind-up and salutes with a stub arm that overshoots and settles, still sealed, as the frame settles on the opening composition, then through the tail the rain thins and the pale window break opens and the lamp pool warms, motion to the last frame",
  "proud", "", "rain streaks run down the window", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c4"], 2: ["c15"], 4: ["c4"], 28: ["narration"], 30: ["narration"], 29: ["c9"], 5: ["c6"], 6: ["c6"], 7: ["narration"], 8: ["c7"], 9: ["c7"],
             10: ["c10"], 11: ["c11"], 25: ["c11"], 13: ["c13"], 14: ["c13"], 15: ["c14"], 16: ["c14"], 17: ["c14", "c15"],
             18: ["c15"], 26: ["c4", "c15"], 19: ["c15", "c6"], 20: ["c15"], 21: ["c9"], 22: ["c9"], 27: ["c9"], 23: ["c6", "c4"], 24: ["c6", "c14"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "rain-window-desk", "eye-level-immersive", "fullbleed-split", "vertical-descent", "dual-subject", "", "", "The card and the box",
  "Frame one, the $245,477 · OPIAID · PRELIMINARY card slaps onto a cedar desk by a rain window while across a hard divider a sealed WatchBox hops into its plain cool grey panel and its tape twangs the lid shut, then a PLANNING AWARD stamp wakes Dotty and the box scoots off behind its divider"),
 (2, 3, "wide-establish", "wide", "overhead", "southeast-map-table", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "carried-element", "carry", "The partner on the map",
  "Straight down on a painted map of the southern panhandle, the Ketchikan pin drops by its gazetteer label with a ring on the water and the PARTNER · KETCHIKAN INDIAN COMMUNITY plate sets beside it, played straight, Dotty standing by and lifting her pencil"),
 (3, 4, "data-panel", "medium", "overhead", "planning-page", "top-down-document", "list-lanes", "vertical-rise", "single-organic-hero", "match-action", "match", "Three boxes, then the line",
  "The signature, top down on Dotty's own page, each lit box in file order leaves an object in its margin, a readiness grid, two blank speech bubbles, two aqua rings, then the camera pulls back to show the page on the Ketchikan pin as a dashed signal line draws out of the third lit box past two hollow rings on open water and ends inside the map, its pulse flickering and never arriving"),
 (4, 6, "push-detail", "insert", "eye", "clinician-console", "instrument-screen", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "fui-boot", "carry", "Zero, then the box",
  "The rehook and the turn, a clinician console boots, an odometer holds 0, shudders on it and locks at 0 over NO PATIENTS ENROLLED with a ding into silence, a hard divider slides in from the right and the sealed box rises in its panel on the right, peeks at the 0 and deflates, the COMPANY SAYS · WATCH TO CLINICIAN DASHBOARD card pins over its eyes, the $245,477 · OPIAID · PRELIMINARY award card slides in on the left with a blank device line, the claim's arrow shoots at that blank and bounces off the divider, and a question stamp thunks on the blank exactly where it aimed"),
 (5, 8, "alt-vantage", "close", "high", "southeast-map-water", "high-macro", "ribbon-across-water", "horizontal-traverse", "data-as-subject", "whip-pan", "travel", "The long ribbon",
  "Whipped out onto the map water, a long ruled ribbon from a visit dot at the pin to a second visit dot, the next appointment, with hollow grey ticks between, the PROPOSAL SAYS · FAR FROM CARE · LITTLE INFO TILL NEXT VISIT card pops onto it and the pulse fades before the first tick, so nothing arrives between visits"),
 (6, 9, "two-up", "medium", "eye", "rain-window-desk", "eye-level-immersive", "fullbleed-split", "push-in-only", "dual-subject", "match-cut", "match", "Folded, sealed",
  "Back on the frame-one desk under a thinning rain, Dotty folds to her cover, the PLANNING AWARD stamp large over the award card face, and across the divider the sealed box smooths its tape and salutes, the opening frame again, then the rain thins and a pale window break opens through the tail"),
]

AMBIENT = {1: "rain on the window and a soft room tone", 2: "rain on the window and a soft room tone", 3: "rain on the window and a low channel breeze",
           4: "rain on the window and a faint console hum", 5: "rain on the window and a low channel breeze", 6: "rain on the window, thinning, and a soft room tone"}
CENTER = {1: "the headline y450 to 600, the award card x120 to 520 y760 to 1040, the ink divider at x600 y640 to 1260, the WatchBox panel x620 to 980 y700 to 1180, then Dotty x160 to 480 y860 to 1260 with the stamp landing at x320 y980",
          2: "the painted panhandle x40 to 1040 y580 to 1500, the Ketchikan pin at x600 y1000, the PARTNER plate x318 to 762 y1110 to 1230, Dotty at x240 y1100, the map's deckled edge on the cedar desk at y1610 with a mug and a pencil below the caption",
          3: "Dotty's page x100 to 980 y560 to 1300 with her three lanes y700 to 1180 and the margin objects at x760 to 940, then the aerial with the page on the pin at x560 y900, the line inside x120 to 980 y560 to 1340, ending at x930 y1290 inside the map, the two hollow rings south-west of the pin over Clarence Strait and Dixon Entrance at about x330 y760 and x400 y1100, placed by an akProject point-in-water test at least 60 px from any coastline, never on land",
          4: "the odometer x200 to 880 y760 to 1000 with digits at 90 px or more, the plate y1040 to 1120, no map, no dashed line and no port in this world, then the divider sliding in from the right to x540, the box panel on the right x560 to 1020 y620 to 1120, the c15 claim card pinned at the panel top edge x613 to 967 y514 to 656 in three rows with caps at 29 px, clear of the box lid, and its 2025 tag x880 to 970 y466 to 500 at its top-right edge, the odometer moved to the left half at x290 y860 with digits at 90 px or more, the award card two rows x70 to 510 y960 to 1140 with its blank device line at y1100, the arrow from the claim card at x640 y652 striking the divider at x556 y800, the question stamp at x400 y1100 on the blank device line, no c13 plate and no KETCHIKAN in this frame",
          5: "the ribbon laid diagonally across the map water from the first visit dot at the Ketchikan pin x250 y760 to the second visit dot x860 y1250, five evenly ruled hollow grey ticks between, the pulse fading before the first tick, Dotty standing on the first visit dot x180 to 330 y430 to 740 reading down the stretch, the claim card plate y470 to 650 x440 to 1020 in three rows, the painted map's deckled edge and the cedar desk above y250 and below y1690",
          6: "the divider at x600, Dotty folded x120 to 560 y760 to 1180 with the PLANNING AWARD stamp plate x120 to 560 y780 to 900 (caps at 48 px or more) and the c4 card face x120 to 520 y920 to 1100 beneath it, the WatchBox salute x620 to 980 y700 to 1180, the pale window break #F3F6EC at y420 to 560 in the empty headline zone"}
HERO = {
 1: ("award card + WatchBox + plain cool panel + ink divider + orange stamp + Dotty", "primary the card and the box 55%, secondary the stamp and Dotty 30%, tertiary the rain window 15%"),
 2: ("painted Southeast map + gazetteer label + Ketchikan pin + brass PARTNER plate + Dotty", "primary the pin and plate 50%, secondary the map 35%, tertiary Dotty 15%"),
 3: ("Dotty's page + three box lanes + margin grid, bubbles and rings + dashed signal line + panhandle channels + two hollow rings", "primary the page and its lit boxes 50%, secondary the dashed line 35%, tertiary the channels 15%"),
 4: ("odometer + clinician console + plate + ink divider + WatchBox + claim card + award card + question stamp", "primary the odometer then the box 50%, secondary the claim card 30%, tertiary the stamp and award card 20%"),
 5: ("map water + ruled ribbon + two visit dots + hollow grey ticks + pale aqua pulse + claim card + Dotty reading the ribbon", "primary the long ribbon 45%, secondary the claim card and Dotty 35%, tertiary the pulse 20%"),
 6: ("folded Dotty + PLANNING AWARD stamp + award card face + ink divider + WatchBox", "primary folded Dotty 45%, secondary the saluting box 40%, tertiary the rain window 15%"),
}
PARTS = {1: 46, 2: 40, 3: 54, 4: 50, 5: 34, 6: 42}
KICKS = (16,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "riseWith", 4: "truckAcross", 5: "truckAcross", 6: "dollyThrough"}

PALETTE = ("Southeast overcast through a rain-streaked window, pale rain teal #B9CDC9 to mist #DCE6E2, a weathered cedar table #7A5C44, a painted panhandle map "
           "in grey-green slate #3E5A55 water with lichen #6C8A3E islands and kelp-olive #8A8743 shores, Dotty's cream #FFFDF4 with a lichen band #5F7F3A, salmonberry orange "
           "#F7913A (shade #C8661A) kept to the lit planning boxes, the pencil tip and the PLANNING AWARD stamp, the company's WatchBox in matte charcoal #2B3033 with pewter foil #C9CFD2 on a cool panel "
           "#DDE2E4, a graphite #5C6664 dashed line with a pale aqua #C8F1EA pulse, a sage console #C9D3C4, cedar-black shadow #14201E")
FP_PALETTE = "Rain teal #B9CDC9, cedar #7A5C44, slate water #3E5A55, lichen #6C8A3E, salmonberry orange #F7913A lit boxes, charcoal #2B3033 box, pale aqua #C8F1EA pulse, cedar-black #14201E"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-26", "slug": "still-in-the-box", "title": "Still in the Box",
        "concept": ("A preliminary $245,477 Rural Health Transformation planning award, notified December 22nd in the state file (row BP2F-PL-069), goes to OpiAID, a North "
                    "Carolina tech company, to plan with Ketchikan Indian Community, a tribal government. Planning includes a readiness assessment and "
                    "listening sessions with people in recovery, plus connectivity tests in Ketchikan and two outlying communities, and "
                    "no patients are enrolled. In 2025 OpiAID's CEO described a watch feeding a clinician dashboard, but the state file names no device. "
                    "The one point, this award is for the asking, not the watch. Drawn as Dotty, a faced planning form, lighting her three rows on a Southeast map, while "
                    "the company's watch box stays sealed in its own panel behind a divider. No people drawn, no Native iconography, the tribe named in full and played "
                    "straight, humor only on the box, the form and the counter."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "top-down-map", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "map-territory",
                        "register": "a faced planning form lighting its rows on a rain-grey Southeast map while a sealed product box waits behind a divider", "palette": FP_PALETTE,
                        "camera_strategy": "an eye-level push on a rain-window desk split by an ink divider, a crane down onto a painted panhandle map, a top-down page that pulls back to show it lying on the pin and rises over the channels, an eye-level console insert the line plugs into that a divider splits into a two-up, a whip back out along the line to a high macro ribbon on the map water, then the frame-one desk matched",
                        "light_story": "a hopeful arc in bright soft Southeast daylight through a rain-streaked window and a warm amber desk lamp pooling on the table. S1 to S4 sit in grey rain with the window key at 0.8 and the lamp at #FFC98A, verdant lichen islands, one saturated salmonberry orange accent for the planning and a pale aqua pulse that never arrives. At S6 the rain thins, a pale break #F3F6EC opens in the window's upper third, the key rises to 0.95 and the lamp pool warms from #FFC98A to #FFD39A",
                        "metaphor": "the asking as a form lighting its own rows on the map and a signal line still being tested across the water, the product as a sealed box kept on the other side of a divider"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-25 a dollhouse school cutaway in apricot December sun with brick #8C4635, birch, a dove laptop, fountain-pen violet "
                            "#5B36C2 and nickel, a vertical dive into one desk and a rise out through the roof. 12-24 an indigo blue-hour studio #232A5C with a concrete plinth, "
                            "a graphite phone, dial yellow #FFC531 and an exploded diagram of dials assembling. This film is a top-down map film in wet Southeast overcast, "
                            "grey-green slate water #3E5A55 and lichen #6C8A3E with one salmonberry orange #F7913A accent, no sun, no brick, no violet, no indigo and no yellow, "
                            "its motion horizontal (the divider, the signal line across water, the whip to the screen). Against 12-22, the same RHTP round (a periwinkle exam "
                            "room #9AA6D6, aubergine floor, the HARK listening puck, a yardstick carried into a snowfield): no clinic interior, no periwinkle, no snow. Against "
                            "Dotty's own 12-18 film (one hard pendant cone in a dark room, walnut and mustard oilcloth, tomato type, a magnifier): soft daylight, a map table "
                            "and a lichen band. The hero repeats from 12-18 by casting rule (not the last two), the shelf form playing the method again, with a new world, a new "
                            "company foil (the net-new WatchBox, never kraft and never a window, so it never reads as 12-02's RenewalParcel) and a new camera. Against 12-18 honestly, its tomato #D9482B was also Dotty's row ink, so this film's ticks move to a true salmonberry orange #F7913A, out of the red family, and its walnut table under her becomes a light weathered cedar #7A5C44. Against 12-23 (salmon-pink #F58B7C, teal #2E6E66) and 12-11 (teal-ink lockers #2F5560): the water leaves teal for a lower-saturation grey-green slate #3E5A55 and the accent leaves pink for orange."),
        "treatment": {"title": "Still in the Box", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "arm": "tease",
                 "frame1": "A weathered cedar desk by a rain-streaked window, the cream $245,477 · OPIAID · PRELIMINARY card slapping down left of a thick ink divider, and right of it a sealed charcoal box with dot eyes hopping into its own plain cool grey panel with no words on it, the headline STILL IN THE BOX burned in above",
                 "headline": "STILL IN THE BOX", "name": "Alaska", "motion_by_s": 0.2,
                 "loopback": "The last beat settles on the frame-one desk, the card face on Dotty's folded cover left of the divider and the sealed box saluting right of it, so the end frame is the first frame with the box at peace."},
        "open_loop": {"plant_t": b_at(4), "pay_t": b_at(23), "plant_glow_s": 0.5, "plant_sfx": "tap",
                      "what": "The sealed box leaning toward the money asks what Alaska is buying. The middle shows the three planning rows, the line still being tested and the counter at 0, the turn shows the company's watch and that the state file names no device, and the button answers, the asking, not the watch"},
        "throughline": {"object": "the WatchBox's tape seal", "lands_in_button": "the box smooths its own tape flat and salutes, still sealed",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 twangs the lid shut in the cold open"},
                            {"at_s": b_at(6), "state": "T1 sent behind the divider when the planning award lands"},
                            {"at_s": b_at(17), "state": "T2 sags as the box deflates at the 0"},
                            {"at_s": b_at(24), "state": "T3 smoothed flat, sealed, saluting"}]},
        "reveals": [
            {"t": b_at(14), "type": "scale-pullback", "what": "the camera rises off Dotty's third tick over the southern panhandle as the dashed signal line draws out across the water", "hold_s": 0.8},
            {"t": b_at(17), "type": "mask-wipe", "what": "a hard ink divider slides in over the counter and reveals the sealed box in its panel", "hold_s": 0.5}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(15) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(16) - 0.35, 3), "level": 0.0}, {"at_s": round(b_at(16) + 0.85, 3), "level": 0.0},
            {"line": 7, "offset": 0.0, "level": 0.6}, {"line": 8, "offset": 0.0, "level": 0.8}, {"line": 9, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(23) + 0.2, 3), "level": 0.85}, {"at_s": round(b_at(23) + 0.5, 3), "level": 1.0},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(15) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(16) - 0.35, 3),
            "payoff_at": b_at(16), "vo_gaps": [{"line": 6, "after": "enrolled.", "s": 0.6, "why": "silence after the ding, line 7 starts at least ding + 0.6 s"}, {"line": 9, "after": "asking.", "s": 0.3, "why": "the hold between the fold on 'asking' and the salute on 'watch'"}],
            "button_pattern": "callback", "button_sfx": "a soft swish as the box salutes, not the frame-1 slam", "extra_dips": [], "ambience": ["rain"]},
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
    (ROOT / "video-engine" / "src" / "Ep1226Ids.ts").write_text(
        "// GENERATED by scripts/board_1226.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
