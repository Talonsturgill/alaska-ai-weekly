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
DOTTY = "DOTTY, the faced cream planning form with a lichen header band, a paperclip, two dot eyes and four tick rows"
BOX = ("the WatchBox, a sealed matte charcoal product box with a pewter foil band, two dot eyes and a clear tape seal, "
       "never opened and never showing a watch")
PANEL = "its own cool grey COMPANY SAYS panel behind a thick ink divider, with no map, no pin and no place name in it"
LINE = "a dashed graphite signal line with a pale aqua pulse"
# Rulings (scorer, binding): the box is always sealed and shares a frame only with the c4 card, the counter, the c15 card,
# the question stamp and folded Dotty, never with the map, the pin, the +2 badge or Dotty's row text. The odometer never
# shows a legible 1. The pulse never resolves. Plate strings come from claims.json on_screen.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "slam", "a cream award card with a spruce ink keyline",
  "slaps down onto a dark hemlock desk by a rain-streaked window under the burned-in headline, its corners lifting and settling",
  "bold", "$245,477 · OPIAID · PRELIMINARY", "rain streaks run down the window behind", ""),
 (2, 0, 0.17, "boing", BOX,
  "hops into " + PANEL + " right of the divider, its lid strains up a crack and the tape twangs it shut",
  "eager", "COMPANY SAYS · 2025", "the box squashes on landing and blinks", ""),
 (3, 0, W("Carolina"), "squeak", "the WatchBox",
  "strains its lid up again against the tape to peek out, and the tape snaps it back down",
  "hopeful", "", "the foil band glints", ""),
 (4, 1, 0.0, "tap", "the WatchBox",
  "leans against the inside of its divider toward the award card as the camera pushes in, and the divider holds",
  "curious", "", "the card's corner lifts in the draft from the window", ""),
 (5, 2, 0.0, "stamp", "a salmonberry coral rubber stamp",
  "winds up, drops and strikes a cream form lying asleep beside the card, and " + DOTTY + " sits up wide awake, her rows still blank",
  "startled", "PLANNING AWARD", "an ink puff and her paperclip springs", ""),
 (6, 2, W("award"), "scrape", "the WatchBox",
  "scoots off behind its divider and out of frame right like a kid told to wait outside, and the panel slides shut",
  "sheepish", "", "the divider wobbles once and settles", ""),
 (7, 3, 0.0, "splash", "the camera",
  "cranes up off the desk and down onto a painted map of the southern Southeast Alaska panhandle laid on the table, and Dotty jumps off the desk edge and lands on the map's channel water with a splash ring",
  "curious", "", "mist shadows drift over the islands", ""),
 (8, 3, W("Ketchikan"), "pin", "a cedar-black map pin with a cream head",
  "drops onto Revillagigedo Island at Ketchikan with a bounce and a ring ripples out on the channel",
  "steady", "KETCHIKAN", "the ring fades on the water", ""),
 (9, 3, W("Community"), "clunk", "a brass name plate",
  "sets into the map beside the pin with weight, played straight, and Dotty steps up beside it and stands still",
  "steady", "PARTNER · KETCHIKAN INDIAN COMMUNITY", "a glint runs across the brass", ""),
 (10, 4, 0.0, "pencil", DOTTY + ", seen close and low at the pin",
  "lifts her pencil-stub arm and ticks row one in salmonberry coral",
  "focused", "READINESS ASSESSMENT", "her paperclip bobs", ""),
 (11, 4, W("listening"), "tick", "Dotty",
  "ticks row two with the same coral stroke",
  "eager", "LISTENING SESSIONS", "her eyes brighten", ""),
 (12, 4, W("care"), "scribble", "Dotty",
  "ticks row three and leans back to look at her list",
  "proud", "CARE MODEL · LOCAL CLINICIANS", "her paperclip swings", ""),
 (13, 5, 0.0, "tap", "Dotty",
  "ticks the fourth row and a small +2 badge pops onto the Ketchikan pin beside her",
  "beaming", "CONNECTIVITY TESTS · KETCHIKAN + 2", "the +2 badge bounces once", ""),
 (14, 5, W("outlying"), "riser", "the camera",
  "rises off Dotty over the channels of the southern panhandle as " + LINE + " draws from the Ketchikan pin past two unnamed dots and out across open water, the pulse flickering at mid-water and never arriving",
  "wonder", "", "the pulse wobbles and keeps trying", ""),
 (15, 6, 0.0, "ratchet", "a brass odometer on a sage clinician console",
  "spins its wheels like a slot machine in a motion blur, no digit legible, the console screen glowing behind it",
  "tense", "", "the console screen flickers", ""),
 (16, 6, W("enrolled"), "ding", "the odometer",
  "clunks to a stop on 0 with one overshoot bounce, a dark plate stamps under it, then a ding and one beat of silence",
  "stark", "NO PATIENTS ENROLLED", "the wheels settle, still at 0",
  "rehook: the counter clunks to 0, no patients are enrolled"),
 (17, 7, 0.0, "slide", "a thick ink divider",
  "slides in from the left and pushes the counter into the right half, and " + BOX + " rises into view in " + PANEL + " on the left, peeks over its panel edge at the 0 and deflates with a squeak",
  "deflated", "", "its tape sags", ""),
 (18, 7, W("described"), "clip", "an ink-outlined claim card with a 2025 date tag",
  "pins onto the top of the box's panel while the box sits sealed under it",
  "steady", "COMPANY SAYS · WATCH TO CLINICIAN DASHBOARD · 2025", "the card swings once and hangs still", ""),
 (19, 8, 0.0, "thunk", "a cedar-black question-mark stamp",
  "thunks down in the right half over a short stretch of " + LINE + " that has drawn across rippling water where the counter was, the pulse still wobbling under it",
  "unsure", "", "the stamp lifts a hair and settles", ""),
 (20, 8, W("device"), "hush", "the WatchBox",
  "holds still in its panel, sealed, its eyes on the question stamp across the divider",
  "quiet", "", "the dashed line's pulse keeps wobbling", ""),
 (21, 9, 0.0, "whoosh", "the camera",
  "whips right along the dashed line across the water to the clinician screen on the sage console, where a long empty strip runs between two visit dots",
  "wistful", "", "rain blur drifts behind the console", ""),
 (22, 9, W("far"), "pop", "an ink-outlined claim card",
  "pops onto the dashed line beside the screen, above the empty strip between the visit dots",
  "earnest", "FAR FROM CARE · LITTLE INFO TILL NEXT VISIT", "the pulse flickers at the screen edge without arriving", ""),
 (23, 10, 0.0, "fold", "Dotty, back on the rain-window desk",
  "folds herself shut so only her cover shows, the award card face and the coral stamp impression, her rows hidden inside",
  "content", "$245,477 · OPIAID · PRELIMINARY", "her paperclip clicks shut", ""),
 (24, 10, W("watch"), "swish", "the WatchBox",
  "across the divider smooths its own tape flat and salutes with a stub arm, still sealed, as the frame settles on the opening composition",
  "proud", "", "rain streaks run down the window", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c4"], 2: ["c15"], 3: ["c15"], 4: ["c4"], 5: ["c6"], 6: ["c6"], 7: ["narration"], 8: ["c7"], 9: ["c7"],
             10: ["c10"], 11: ["c11"], 12: ["c12"], 13: ["c13"], 14: ["c13"], 15: ["c14"], 16: ["c14"], 17: ["c14", "c15"],
             18: ["c15"], 19: ["c15", "c6"], 20: ["c15"], 21: ["c9"], 22: ["c9"], 23: ["c4", "c6"], 24: ["c6", "c14"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "rain-window-desk", "eye-level-immersive", "fullbleed-split", "vertical-descent", "dual-subject", "", "", "The card and the box",
  "Frame one, the $245,477 · OPIAID · PRELIMINARY card slaps onto a hemlock desk by a rain window while across a hard divider a sealed WatchBox hops into its COMPANY SAYS · 2025 panel and its tape twangs the lid shut, then a PLANNING AWARD stamp wakes Dotty and the box scoots off behind its divider"),
 (2, 3, "wide-establish", "wide", "overhead", "southeast-map-table", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "carried-element", "carry", "The partner on the map",
  "Straight down on a painted map of the southern panhandle, the Ketchikan pin drops with a ring on the water and the PARTNER · KETCHIKAN INDIAN COMMUNITY plate sets beside it, played straight, Dotty standing by"),
 (3, 4, "subject-portrait", "medium", "low", "southeast-map-table", "orbital-aerial", "map-territory", "vertical-rise", "single-organic-hero", "push-in", "travel", "Four ticks, then the line",
  "The signature, Dotty at the pin ticks her four planning rows in file order, the fourth adding a +2 badge to the pin, then the camera rises over the channels as a dashed signal line draws from the pin past two unnamed dots out across the water, its pulse flickering and never arriving"),
 (4, 6, "push-detail", "insert", "eye", "clinician-console", "instrument-screen", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "fui-boot", "build", "Zero, then the box",
  "The rehook and the turn, an odometer spins and clunks to 0 over NO PATIENTS ENROLLED with a ding and a beat of silence, a hard divider slides in and the sealed box peeks at the 0 and deflates, the COMPANY SAYS · WATCH TO CLINICIAN DASHBOARD · 2025 card pins over it, and on the other side a question stamp thunks over the dashed line"),
 (5, 9, "macro-closeup", "close", "high", "clinician-screen", "macro-closeup", "single-object-void", "horizontal-traverse", "data-as-subject", "whip-pan", "travel", "The empty strip",
  "Along the dashed line to the clinician screen, a long empty strip between two visit dots, and the FAR FROM CARE · LITTLE INFO TILL NEXT VISIT card pops onto the line"),
 (6, 10, "two-up", "medium", "eye", "rain-window-desk", "eye-level-immersive", "fullbleed-split", "push-in-only", "dual-subject", "match-cut", "match", "Folded, sealed",
  "Back on the frame-one desk, Dotty folds to her cover, the award card face and the coral stamp impression, and across the divider the sealed box smooths its tape and salutes, the opening frame again"),
]

AMBIENT = {1: "rain on the window and a soft room tone", 2: "rain on the window and a soft room tone", 3: "rain on the window and a low channel breeze",
           4: "rain on the window and a faint console hum", 5: "rain on the window and a faint console hum", 6: "rain on the window and a soft room tone"}
CENTER = {1: "the headline y450 to 600, the award card x120 to 520 y760 to 1040, the ink divider at x600 y640 to 1260, the WatchBox panel x620 to 980 y700 to 1180, then Dotty x160 to 480 y860 to 1260 with the stamp landing at x320 y980",
          2: "the painted panhandle x40 to 1040 y480 to 1400, the Ketchikan pin at x560 y880, the PARTNER plate x380 to 900 y960 to 1060, Dotty at x300 y980",
          3: "Dotty x300 to 760 y620 to 1260 with her rows at y760 to 1120, the pin at x820 y1180, then the aerial with the pin at x560 y900 and the dashed line running to x1000 y700",
          4: "the odometer x200 to 880 y760 to 1000, the plate y1040 to 1120, then the divider at x540, the box panel x60 to 520 y620 to 1280, the claim card y640 to 760, the question stamp at x790 y940",
          5: "the clinician screen x140 to 940 y640 to 1200, the two visit dots at x260 and x820 y960, the claim card x200 to 880 y1220 to 1300",
          6: "the divider at x600, Dotty folded x140 to 520 y760 to 1180, the WatchBox panel x620 to 980 y700 to 1180, the headline zone y450 to 600 empty"}
HERO = {
 1: ("award card + WatchBox + COMPANY SAYS panel + ink divider + coral stamp + Dotty", "primary the card and the box 55%, secondary the stamp and Dotty 30%, tertiary the rain window 15%"),
 2: ("painted Southeast map + Ketchikan pin + brass PARTNER plate + Dotty", "primary the pin and plate 50%, secondary the map 35%, tertiary Dotty 15%"),
 3: ("Dotty + four tick rows + pencil arm + +2 badge + dashed signal line + panhandle channels", "primary Dotty and her ticks 50%, secondary the dashed line 35%, tertiary the channels 15%"),
 4: ("odometer + clinician console + plate + ink divider + WatchBox + claim card + question stamp", "primary the odometer then the box 50%, secondary the claim card 30%, tertiary the stamp 20%"),
 5: ("clinician screen + two visit dots + empty strip + dashed line + claim card", "primary the empty strip 50%, secondary the claim card 30%, tertiary the line 20%"),
 6: ("folded Dotty + award card face + coral stamp + ink divider + WatchBox", "primary folded Dotty 45%, secondary the saluting box 40%, tertiary the rain window 15%"),
}
PARTS = {1: 46, 2: 40, 3: 52, 4: 48, 5: 34, 6: 42}
KICKS = (16,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "riseWith", 4: "truckAcross", 5: "truckAcross", 6: "dollyThrough"}

PALETTE = ("Southeast overcast through a rain-streaked window, pale rain teal #B9CDC9 to mist #DCE6E2, a dark hemlock table #4E3A2C, a painted panhandle map "
           "in channel teal #2F5753 with lichen #6C8A3E islands and kelp-olive #8A8743 shores, Dotty's cream #FFFDF4 with a lichen band #5F7F3A, salmonberry coral "
           "#F2704E kept to the planning ticks and the PLANNING AWARD stamp, the company's WatchBox in matte charcoal #2B3033 with pewter foil #C9CFD2 on a cool panel "
           "#DDE2E4, a graphite #5C6664 dashed line with a pale aqua #C8F1EA pulse, a sage console #C9D3C4, cedar-black shadow #14201E")
FP_PALETTE = "Rain teal #B9CDC9, hemlock #4E3A2C, channel teal #2F5753, lichen #6C8A3E, salmonberry coral #F2704E ticks, charcoal #2B3033 box, pale aqua #C8F1EA pulse, cedar-black #14201E"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-26", "slug": "still-in-the-box", "title": "Still in the Box",
        "concept": ("A preliminary $245,477 Rural Health Transformation planning award, notified December 22nd in the state file (row BP2F-PL-069), pays OpiAID, a North "
                    "Carolina tech company, to plan with Ketchikan Indian Community, a federally recognized tribal government. Planning includes a readiness assessment, "
                    "listening sessions with people in recovery, a care model with local clinicians and connectivity tests in Ketchikan and two outlying communities, and "
                    "no patients are enrolled. In 2025 OpiAID's CEO described a watch sending biometric data to a clinician dashboard, but the state file names no device. "
                    "The one point, this award pays for the asking, not the watch. Drawn as Dotty, a faced planning form, ticking her four rows on a Southeast map, while "
                    "the company's watch box stays sealed in its own panel behind a divider. No people drawn, no Native iconography, the tribe named in full and played "
                    "straight, humor only on the box, the form and the counter."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "top-down-map", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "map-territory",
                        "register": "a faced planning form ticking its rows on a rain-grey Southeast map while a sealed product box waits behind a divider", "palette": FP_PALETTE,
                        "camera_strategy": "an eye-level push on a rain-window desk split by an ink divider, a crane down onto a painted panhandle map, a low portrait at the pin that rises over the channels, an eye-level console insert that a divider splits into a two-up, a whip along the line to a screen close, then the frame-one desk matched",
                        "light_story": "bright soft Southeast daylight through a rain-streaked window and a warm amber desk lamp pooling on the table, verdant lichen islands, one saturated salmonberry coral accent for the planning and a pale aqua pulse that never arrives",
                        "metaphor": "the asking as a form ticking its own rows on the map and a signal line still being tested across the water, the product as a sealed box kept on the other side of a divider"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-25 a dollhouse school cutaway in apricot December sun with brick #8C4635, birch, a dove laptop, fountain-pen violet "
                            "#5B36C2 and nickel, a vertical dive into one desk and a rise out through the roof. 12-24 an indigo blue-hour studio #232A5C with a concrete plinth, "
                            "a graphite phone, dial yellow #FFC531 and an exploded diagram of dials assembling. This film is a top-down map film in wet Southeast overcast, "
                            "channel teal #2F5753 and lichen #6C8A3E with one salmonberry coral #F2704E accent, no sun, no brick, no violet, no indigo and no yellow, "
                            "its motion horizontal (the divider, the signal line across water, the whip to the screen). Against 12-22, the same RHTP round (a periwinkle exam "
                            "room #9AA6D6, aubergine floor, the HARK listening puck, a yardstick carried into a snowfield): no clinic interior, no periwinkle, no snow. Against "
                            "Dotty's own 12-18 film (one hard pendant cone in a dark room, walnut and mustard oilcloth, tomato type, a magnifier): soft daylight, a map table "
                            "and a lichen band. The hero repeats from 12-18 by casting rule (not the last two), the shelf form playing the method again, with a new world, a new "
                            "company foil (the net-new WatchBox, never kraft and never a window, so it never reads as 12-02's RenewalParcel) and a new camera."),
        "treatment": {"title": "Still in the Box", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "arm": "tease",
                 "frame1": "A dark hemlock desk by a rain-streaked window, the cream $245,477 · OPIAID · PRELIMINARY card slapping down left of a thick ink divider, and right of it a sealed charcoal box with dot eyes hopping into its COMPANY SAYS · 2025 panel, the headline STILL IN THE BOX burned in above",
                 "headline": "STILL IN THE BOX", "name": "Alaska", "motion_by_s": 0.2,
                 "loopback": "The last beat settles on the frame-one desk, the card face on Dotty's folded cover left of the divider and the sealed box saluting right of it, so the end frame is the first frame with the box at peace."},
        "open_loop": {"plant_t": b_at(4), "pay_t": b_at(23), "plant_glow_s": 0.5, "plant_sfx": "tap",
                      "what": "The sealed box leaning toward the money asks what Alaska is buying. The middle shows the four planning rows, the line still being tested and the counter at 0, the turn shows the company's watch and that the state file names no device, and the button answers, the asking, not the watch"},
        "throughline": {"object": "the WatchBox's tape seal", "lands_in_button": "the box smooths its own tape flat and salutes, still sealed",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 twangs the lid shut in the cold open"},
                            {"at_s": b_at(6), "state": "T1 sent behind the divider when the planning award lands"},
                            {"at_s": b_at(17), "state": "T2 sags as the box deflates at the 0"},
                            {"at_s": b_at(24), "state": "T3 smoothed flat, sealed, saluting"}]},
        "reveals": [
            {"t": b_at(14), "type": "scale-pullback", "what": "the camera rises off Dotty's fourth tick over the southern panhandle as the dashed signal line draws out across the water", "hold_s": 0.8},
            {"t": b_at(17), "type": "mask-wipe", "what": "a hard ink divider slides in over the counter and reveals the sealed box in its panel", "hold_s": 0.5}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(15) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(16) - 0.05, 3), "level": 1.1}, {"at_s": round(b_at(16) + 0.35, 3), "level": 0.0}, {"at_s": round(b_at(16) + 0.85, 3), "level": 0.0},
            {"line": 7, "offset": 0.0, "level": 0.6}, {"line": 9, "offset": 0.0, "level": 0.8}, {"line": 10, "offset": 0.0, "level": 1.0},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(15) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(16) + 0.35, 3),
            "payoff_at": b_at(16), "button_pattern": "callback", "button_sfx": "a soft swish as the box salutes, not the frame-1 slam", "extra_dips": [], "ambience": ["rain"]},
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
