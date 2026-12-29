#!/usr/bin/env python3
"""2026-12-28 "Override Asked. Signer Not Named.": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1228.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1228.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 2 (Gate 0B/0C/0D round-1 fixes): six shots across four worlds (A the cream void, B inside the phone's glass,
C a plum graphite specimen board, D an overhead walnut desk), the fair case reached by a hard cut, the tag hidden
edge-on until the rehook flip, plates built on their words, and an end where the dashed hand closes on the grip
with the signer line still blank.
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
TOTE = "TOTE, the plum enamel courier robot, a rounded capsule body on two spoked wheels with a dark screen face, seafoam eyes, an antenna, a jointed gripper arm and a satchel"
LEVER = "the OVERRIDE lever, a long straight shaft on a square kraft pedestal with a vermilion grip and nothing in it"
TAG = "the mustard LotTag hanging from the lever's grip on a string"
# Rulings (binding): the grip is never held by a solid hand. The dashed Unnamed hand labelled SIGNER flickers open beside it
# in frame one and closes on it, still dashed and faceless, on the last line (a human asked for, not named, never "nobody").
# Two line grammars only: Unnamed (dashed, crawling) means NOT SAID, Simulated (continuous hairline) means ASKED ABOUT, NOT BUILT.
# Tote carries the Simulated ASKED ABOUT, NOT BUILT chip from the moment it appears. No PFD, DMV, RETIREMENT or license label,
# no state seal and no app branding anywhere (ma-06 stays out). The OPINION card is never drawn as a person and clips BESIDE the
# blank line, never over it. No rubber stamp and no push-pin business. Vermilion is the OVERRIDE grip and word only.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "thunk", LEVER,
  "fills the frame on a plain cream void in warm morning light, its vermilion grip empty, while a dashed Unnamed outline of a hand, the missing signer, flickers open beside the grip, and " + TAG + " spins toward camera showing SIGNED OFF BY over an empty straight ink line, under the burned-in headline and a small STATE RFI 02-107-26 chip",
  "expectant", "", "the tag's shadow swings across the void", ""),
 (2, 0, W("signs"), "squeak", "a ReviewPen",
  "swoops in nib first, stops a hair above the blank SIGNED OFF BY line and springs back up without leaving a mark",
  "hesitant", "", "the tag sways under the nib", ""),
 (3, 1, 0.0, "whoosh", "the camera",
  "carries the round grip into a round CONSENT button as the frame becomes the inside of a faceless phone's glass, a dark night-fern screen world with fern pill form fields running left to right under a paper-cut spruce and snowy Chugach horizon, the grip's vermilion draining to fern as it lands, no seal and no branding",
  "curious", "STATE RFI 02-107-26 · NOVEMBER 25TH, 2025", "the screen glow breathes across the fields", ""),
 (4, 1, W("asked"), "tap", "a hairline model chip",
  "drops onto the corner of the glass and re-solves in place, its continuous hairline the legend for everything the state only asked about",
  "calm", "ASKED ABOUT, NOT BUILT", "the chip's hairline shimmers as it settles", ""),
 (5, 1, W("myAlaska"), "ping", "the screen",
  "wakes, a plain text line typing on across its top bar, no logo and no seal",
  "curious", "THE MYALASKA APP", "the fields brighten a notch", ""),
 (6, 1, W("AI", 2), "pop", TOTE,
  "pops up out of the field path, its satchel flap springing open on a blank form, reads the form with one tilt of its head and rolls off, as the hairline chip hops from the glass onto its satchel",
  "eager", "", "Tote's antenna wobbles as it lands", ""),
 (7, 1, W("multi-step"), "ratchet", "Tote",
  "hopscotches across the fern pill fields, each field taking a pencil-dashed tick as a wheel touches it, proposed steps rather than done ones, the last one ticking early and un-ticking sheepishly",
  "eager", "MULTI-STEP TRANSACTIONS ON YOUR BEHALF · STATE RFI", "the pills bounce as they tick", ""),
 (8, 1, W("consent."), "press", "a plain fingertip",
  "enters from frame right with a plain cuff and presses the round CONSENT button, which sinks and ticks in, while Tote glances back at it and nods",
  "cheerful", "", "the button springs back up", ""),
 (9, 2, 0.0, "clunk", LEVER,
  "rises up through the bottom of the screen on its square kraft pedestal with a proud overshoot and a small paper burst, its vermilion grip catching the light, empty",
  "proud", "", "paper confetti settles on the pedestal", ""),
 (10, 2, W("oversight,"), "tick", "a graphite plate",
  "lands beside the lever and starts to build one word at a time",
  "proud", "HUMAN OVERSIGHT", "the plate's border draws on", ""),
 (11, 2, W("override"), "ding", "the vermilion grip",
  "glints as its word joins the plate",
  "proud", "HUMAN OVERSIGHT, OVERRIDE", "the glint runs down the shaft", ""),
 (12, 2, W("correction."), "boing", "Tote",
  "takes one small bow to the lever, leaning forward and back on its wheels, as the last word completes the plate",
  "delighted", "HUMAN OVERSIGHT, OVERRIDE, CORRECTION", "the satchel swings and the chip rides along", ""),
 (13, 3, 0.0, "hit", "the frame",
  "hard cuts to a flat front-on plum graphite specimen board under a cool lavender fill holding two cream specimen cards, the lit lever with its empty vermilion grip on the left and, on the right, a macro of the same mustard tag hanging edge-on with its plain kraft back out and its string running off the top edge toward the grip",
  "still", "", "the tag hangs a hair off true", ""),
 (14, 3, W("sign-off"), "clink", TAG,
  "turns a few degrees on its string and stops edge-on again, its face still hidden",
  "still", "", "the string twists back", ""),
 (15, 4, 0.0, "creak", "Tote",
  "back in the glass world under the spruce and Chugach horizon rolls up to the last fern field with a little finish flag, holds its gripper over FINISH, then pivots its head and glances back over its shoulder at the lever, its antenna drooping a notch",
  "puzzled", "", "a wheel squeaks a quarter turn", ""),
 (16, 4, W("don't"), "flip", TAG,
  "is reached in one continuous eased camera rise along Tote's eyeline up the long shaft to the grip, and flips over to show its face for the first time since frame one, the blank SIGNED OFF BY line",
  "uneasy", "WHO SIGNS OFF? NOT SAID · PER THE STATE RFI", "the string twists and settles",
  "rehook: Tote's glance rides up the lever to the tag as it flips to the blank signer line"),
 (17, 4, W("who"), "tock", "the ReviewPen",
  "dips in nib first, lands on the blank line, lifts off and shrugs once, finding no name to write",
  "baffled", "", "the pen bobs back out", ""),
 (18, 4, W("which"), "shimmer", "a dashed Unnamed outline",
  "drops in beside the tag and its crawling dashes draw a box with nothing in it",
  "uneasy", "WHICH TRANSACTIONS? NOT SAID", "the dashes crawl", ""),
 (19, 5, 0.0, "boom", "the camera",
  "hard cuts to a medium overhead of one RFI sheet lying on a dark walnut desk, the whole rig drawn on it as a continuous hairline model, Tote, the field path, the straight lever and the spruce and Chugach horizon, while the sheet itself keeps the morning key and a contact shadow, then eases back to extreme wide, the blank SIGNED OFF BY rule the only solid ink line on the sketch",
  "surprised", "", "hairline Tote keeps rolling, unbothered", ""),
 (20, 5, W("purchase"), "flap", "a kraft tag on a string beside the sheet",
  "flips through edge-on to its printed face",
  "calm", "NO OBLIGATION TO BUY", "the tag rocks and settles", ""),
 (21, 5, W("bid"), "snap", "a cork board beside the sheet",
  "holds two pinned sheets, RFI and AMENDMENT 1, and on the bare cork below them a dashed Unnamed sheet outline draws on with nothing posted in it",
  "wry", "NOTICE PAGE LISTS NO BID OR AWARD · PER STATE PUBLIC NOTICES", "the bare cork stays bare", ""),
 (22, 6, 0.0, "thud", "a cream quote card",
  "match-cuts back to the solid tag on the cream void, lands and clips onto the tag's string beside the blank SIGNED OFF BY line, not over it, with a mustard top rule, an ink border and an OPINION label, no person drawn",
  "earnest", "\"A NAMED HUMAN BEING WHO APPROVED IT\" · GLEB TSIPURSKY, OPINION · ALASKA WATCHMAN · DECEMBER 28TH", "the string dips under the card", ""),
 (23, 6, W("dividend,"), "rustle", "the quote card",
  "swings into place beside the tag and settles, the tag turning so the card and the blank line read together",
  "earnest", "OPINION", "the card rocks once and holds", ""),
 (24, 7, W("list."), "click", "the camera",
  "eases up to the frame-one grip and the vermilion grip glints",
  "quiet", "", "the dashed hand flickers beside the grip", ""),
 (25, 7, W("didn't."), "chime", "the dashed Unnamed hand",
  "closes on the grip, still dashed and faceless, while the tag beneath stays blank and the card hangs beside it, then the tag keeps a slow sway to the last frame",
  "quiet", "NOT SAID · PER THE STATE RFI", "the dashes crawl round the closed hand", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["ma-01", "ma-08", "ma-09"], 2: ["ma-09"], 3: ["ma-01"], 4: ["ma-01", "ma-12"], 5: ["ma-01"], 6: ["ma-03"],
             7: ["ma-03"], 8: ["ma-03"], 9: ["ma-08"], 10: ["ma-08"], 11: ["ma-08"], 12: ["ma-08"], 13: ["narration"],
             14: ["narration"], 15: ["ma-09"], 16: ["ma-09", "ma-08"], 17: ["ma-09"], 18: ["ma-09"], 19: ["ma-12"],
             20: ["ma-12"], 21: ["ma-15", "ma-09"], 22: ["ma-18", "ma-19"], 23: ["ma-18"], 24: ["ma-08"], 25: ["ma-08", "ma-09"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "override-void", "macro-closeup", "single-object-void", "push-in-only", "instrument-as-subject", "", "", "The empty grip",
  "Frame one, an extreme close on the vermilion OVERRIDE grip on a plain cream void, empty, a dashed SIGNER hand flickering open beside it, the mustard tag spinning to a blank SIGNED OFF BY line and a pen nib that won't write, under the burned-in tease headline and a STATE RFI 02-107-26 chip"),
 (2, 1, "wide-establish", "wide", "high", "phone-glass-world", "instrument-screen", "stacked-layers", "horizontal-traverse", "single-organic-hero", "graphic-match", "carry", "Inside the app the state asked about",
  "The round grip carries into a round CONSENT button inside the phone's glass, a dark night-fern screen world under a spruce and Chugach horizon, STATE RFI 02-107-26 · NOVEMBER 25TH, 2025, the hairline ASKED ABOUT, NOT BUILT chip drops, THE MYALASKA APP types on, Tote pops up and hopscotches pencil-dashed ticks under MULTI-STEP TRANSACTIONS ON YOUR BEHALF · STATE RFI, a fingertip presses CONSENT, then the OVERRIDE lever rises through the bottom of the screen as HUMAN OVERSIGHT, OVERRIDE, CORRECTION builds word by word and Tote bows"),
 (3, 3, "two-up", "medium", "eye", "specimen-board", "exploded-diagram", "fullbleed-split", "assemble-build", "structure-as-subject", "hard-cut", "build", "Lever and name",
  "A hard cut to a flat plum graphite specimen board, the lit lever on the left card and the same tag on the right card hung edge-on with its face hidden, the tag turning a few degrees and stopping edge-on again"),
 (4, 4, "push-detail", "close", "low", "phone-glass-world", "eye-level-immersive", "centered-hero-lowerthird", "vertical-rise", "single-organic-hero", "carried-element", "travel", "The glance",
  "Back in the glass world, Tote at FINISH glances back and one continuous rise up the shaft reaches the tag as it flips to the blank line under WHO SIGNS OFF? NOT SAID · PER THE STATE RFI, the pen shrugs and a dashed outline draws on under WHICH TRANSACTIONS? NOT SAID"),
 (5, 5, "alt-vantage", "extreme-wide", "overhead", "walnut-desk", "top-down-map", "grid-modular", "radial-emanate", "data-as-subject", "hard-cut", "carry", "It's a model on a request",
  "A hard cut to an overhead walnut desk, the whole rig a hairline model on one lit RFI sheet with the blank rule the only solid line, an eased pull to extreme wide, NO OBLIGATION TO BUY flips on a kraft tag, and a cork board holds only RFI and AMENDMENT 1 above a dashed empty outline, NOTICE PAGE LISTS NO BID OR AWARD · PER STATE PUBLIC NOTICES"),
 (6, 6, "macro-closeup", "close", "eye", "override-void", "macro-closeup", "single-object-void", "vertical-rise", "instrument-as-subject", "match-cut", "match", "The name line",
  "A match cut back to the solid tag on the cream void, the column's OPINION quote card clips beside the blank line and settles, then the camera eases up to the frame-one grip, it glints, and the dashed SIGNER hand closes on it with the line still blank, NOT SAID · PER THE STATE RFI"),
]

AMBIENT = {1: "a quiet morning room tone", 2: "a soft screen hum, wheel ticks on glass and small field pops",
           3: "a quiet room tone under a cool board", 4: "a soft screen hum and a faint wheel tick", 5: "a quiet room tone and paper settling on wood",
           6: "a quiet morning room tone"}
CENTER = {1: "the headline y450 to 600, the vermilion grip x480 to 640 y700 to 820 with the shaft running down-left out of frame, the dashed SIGNER hand x640 to 820 y720 to 840, the tag hanging to x560 to 760 y880 to 1120 with its 360 px signature line at y1060, the pen nib x720 to 800 y1000 to 1050, the STATE RFI 02-107-26 chip y1180 to 1240",
          2: "the glass world full frame, the spruce and Chugach horizon y420 to 620, the CONSENT button x440 to 640 y700 to 900 on the carry, the fern pill path y1060 to 1300 left to right, Tote x300 to 600 y860 to 1240, the hairline chip y460 to 540 at top right then on the satchel, the plates y460 to 620, the fingertip from frame right x820 to 1080 y760 to 920, the lever rising at x700 to 900 y560 to 1260",
          3: "the left card x80 to 520 y480 to 1300 holding the lever and grip, the right card x560 to 1000 y480 to 1300 holding the edge-on tag with its string off the top edge, no plate",
          4: "Tote at FINISH x200 to 480 y1000 to 1300, the shaft on one diagonal from the pedestal x420 y1240 to the grip x720 y700, the tag x620 to 900 y760 to 1060 with its blank rule at y1000, the pen x760 to 860 y940 to 1000, the dashed outline x560 to 1000 y1100 to 1300, the plates y460 to 560",
          5: "after the pull, the sheet x110 to 700 y520 to 1240 on the walnut desk with the hairline rig on it, the cork board x720 to 1020 y560 to 1000 with two sheets at y640 and y760 and the dashed outline on bare cork below, the kraft tag x380 to 640 y1080 to 1240, the plate y420 to 520",
          6: "the quote card on the string x140 to 940 y440 to 700 (quote on two rows at 40 px caps, attribution one row at 30 px), the tag x160 to 920 y720 to 1240 with its signature rule at y1140 spanning x220 to 860, then the rise to the frame-one grip x480 to 640 y700 to 820, the dashed hand closing on it, the tag x420 to 760 y900 to 1160 and the card beside it x780 to 1020 y900 to 1080"}
HERO = {
 1: ("OVERRIDE lever grip + dashed Unnamed SIGNER hand + LotTag with blank sig line + ReviewPen", "primary the empty grip and the blank line 70%, secondary the dashed hand and the nib 20%, tertiary the void 10%"),
 2: ("Tote + phone glass world + fingertip + fern pill fields + OVERRIDE lever on pedestal + hairline chip", "primary Tote's face and gripper 60%, secondary the fields and the CONSENT button 25%, tertiary the rising lever 15%"),
 3: ("lever specimen card + edge-on LotTag specimen card on a plum graphite board", "primary the lever and the hidden tag 70%, secondary the card edges 20%, tertiary the board 10%"),
 4: ("Tote at FINISH + shaft + LotTag blank line + ReviewPen + dashed outline", "primary the blank line and Tote's glance 60%, secondary the shaft 25%, tertiary the dashed outline 15%"),
 5: ("hairline rig on the lit RFI sheet + walnut desk + kraft NO OBLIGATION tag + cork board", "primary the hairline rig and the solid rule 55%, secondary the cork board and its empty outline 35%, tertiary the kraft tag 10%"),
 6: ("quote card + LotTag blank line + grip + closing dashed hand", "primary the card beside the blank line then the closing hand 70%, secondary the tag 20%, tertiary the void 10%"),
}
PARTS = {1: 44, 2: 52, 3: 40, 4: 46, 5: 48, 6: 44}
KICKS = (9,)
CAMERA = {1: "dollyThrough", 2: "truckAcross",
          3: "static:a locked front-on specimen board where the hard cut is the move",
          4: "riseWith:one eased 2.1 s rise up-right along Tote's eyeline from FINISH up the shaft to the grip and tag with no cut",
          5: "dollyThrough:reversed for one 0.6 s eased pull inside the shot after the hard cut lands the scale",
          6: "riseWith:an eased lift from the card and tag up to the frame-one grip on line 7"}

PALETTE = ("A cool bright white void #FAF7F0 for the grip and the tag, a night-fern phone glass world #1C2420 with saturated fern pill fields #7DB35A (shade #567F3A, highlight #A6D27E) under a "
           "spruce #2C3830 and Chugach #3E4A42 skyline with snow #CFC6B2, Tote in plum enamel #6B3F7A (shade #4A2A57, highlight #9467A3) with seafoam eyes, a plum graphite specimen board #3A2F3F "
           "with cream cards, a dark walnut desk #4A3428 under a white RFI sheet, the LotTag in mustard #D9A43A with an ink #1E1B22 signature rule, graphite #2F2A35 plates with cream type, "
           "and override vermilion #E0482B on the lever grip and the word OVERRIDE only")
FP_PALETTE = "White void #FAF7F0, night fern #1C2420, fern #7DB35A, plum enamel #6B3F7A, plum graphite #3A2F3F, walnut #4A3428, kraft #C9A57A, mustard #D9A43A, ink #1E1B22, override vermilion #E0482B"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-28", "slug": "override-asked-signer-not-named", "title": "Override Asked. Signer Not Named.",
        "concept": ("On November 25th, 2025, Alaska's Department of Administration asked vendors (RFI 02-107-26) about agentic AI in the myAlaska app, AI that would complete "
                    "multi-step state transactions on a user's behalf based on consent. The request asks for human oversight, override and correction. "
                    "The request and its one amendment don't say who reviews an agent's action or which transactions it could finish "
                    "without a person signing off. It obliges no purchase and the notice page lists no follow-on bid or award. A December 28th Alaska Watchman opinion column "
                    "by Gleb Tsipursky asks for a named human who approved each dividend application, medical record or license change. The one point, the request asks for "
                    "an override and doesn't say who signs off, or on which transactions. Drawn across four worlds, a vermilion OVERRIDE grip and a mustard tag with a blank "
                    "SIGNED OFF BY line on a cream void, the inside of a phone's glass where Tote, a plum courier robot under an ASKED ABOUT, NOT BUILT hairline chip, crosses "
                    "fern form fields, a plum graphite specimen board, and an overhead walnut desk where the whole rig is a hairline model on one RFI sheet. "
                    "No person drawn but a fingertip and a dashed unnamed hand, no state seal, no app branding, no PFD, DMV or license labels, no stamp."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "instrument-screen", "motion_vector": "vertical-rise", "hero_treatment": "instrument-as-subject", "layout": "single-object-void",
                        "register": "a plum courier robot crossing form fields inside a phone's glass to an override lever whose sign-off tag is blank, across four worlds",
                        "palette": FP_PALETTE,
                        "camera_strategy": "an extreme close push on an empty lever grip, a graphic match into a high wide truck inside a phone's glass, a hard cut to a locked specimen board, one continuous eyeline rise up the lever shaft, a hard cut to an overhead desk with a short pull inside it, and a match cut back to the frame-one grip",
                        "light_story": "a warm morning key on the void, screen glow inside the glass with a lift when the lever rises for the credit, a cool lavender fill on the specimen board and the glance, the morning key held on the desk while only the rig drains to hairline, and the frame-one morning restored for the end",
                        "metaphor": "the oversight the state asked for as a real lever with an empty grip, and the undrawn sign-off as a blank signature line on its tag"},
        "signature_shot": 4,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-27 (river ink navy, silt blue, caustic light, a brass clicker, bench bone #EFE7D8 with a ruled grid, a fish-lane-to-chart-tile pull-back) and 12-26 "
                            "(rain teal, cedar, clinician console sage #C9D3C4, a charcoal and pewter WatchBox that salutes, a page-to-map pull-back, a cream card and stamp desk) and 12-24 "
                            "(a graphite phone hero and a thumb). Cleared: no warm bone page, the void is a cooler white #FAF7F0 and the only page is a sheet on a dark walnut desk, "
                            "no sage, the fields are a saturated fern, no pewter or graphite hero, Tote is plum enamel and the phone is never seen from outside, no salute, no pin "
                            "business, no stamp, and the fair case lands on a hard cut, not a pull-back, with four worlds in six shots. Against 12-18 on the same department (a DMV "
                            "counter interior, cautionary cool cast), it is mixed rather than cautionary."),
        "treatment": {"title": "Override Asked. Signer Not Named.", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "An extreme close on a vermilion OVERRIDE lever grip in warm morning light on a cream void, the grip empty, a dashed outline of a hand labelled SIGNER flickering open beside it, a mustard tag spinning toward camera to show SIGNED OFF BY over an empty line, a pen nib hovering and writing nothing, the headline OVERRIDE ASKED. SIGNER NOT NAMED burned in above and a small STATE RFI 02-107-26 chip",
                 "headline": "OVERRIDE ASKED. SIGNER NOT NAMED", "name": "", "name_note": "tease arm, frame one names no agency or app, it says what is at stake", "motion_by_s": 0.4,
                 "loopback": "The last beat returns to the frame-one grip with the column's card hanging beside the still-blank line, and the dashed SIGNER hand that flickered open in frame one closes on the grip, still dashed and faceless, so the end frame rhymes with the first and has moved on, a human asked for and the name still not there."},
        "open_loop": {"plant_t": b_at(1), "pay_t": b_at(25), "plant_glow_s": 0.5, "plant_sfx": "thunk",
                      "what": "Frame one plants an override lever with an empty grip, an open dashed hand and a blank SIGNED OFF BY tag, whose name goes there. The middle credits the override the request asked for and shows its documents don't say who signs off, the fair case shows it's a request that buys nothing, and the button pays it when the column's card hangs beside the blank line and the dashed hand closes on the grip with the name still not said."},
        "throughline": {"object": "the blank SIGNED OFF BY line on the mustard LotTag", "lands_in_button": "the line still blank beside the column's card as the dashed hand closes on the grip",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 blank, spinning toward camera, a nib hovering"},
                            {"at_s": b_at(13), "state": "T1 hidden edge-on on the right specimen card, kraft back out, opposite the lit lever"},
                            {"at_s": b_at(16), "state": "T2 flipped to the blank line at the end of Tote's glance, WHO SIGNS OFF? NOT SAID"},
                            {"at_s": b_at(19), "state": "T3 the blank rule stays solid ink while the rig round it on the RFI sheet is hairline"},
                            {"at_s": b_at(22), "state": "T4 the column's card clips beside it, the line still blank"},
                            {"at_s": b_at(25), "state": "T5 still blank as the dashed hand closes on the grip"}]},
        "reveals": [
            {"t": b_at(9), "type": "build-on", "what": "the OVERRIDE lever rises up through the screen on its pedestal and HUMAN OVERSIGHT, OVERRIDE, CORRECTION builds on it word by word", "hold_s": 0.6},
            {"t": b_at(19), "type": "scale-pullback", "what": "a hard cut and a short pull inside the shot show the whole rig, Tote included, is a hairline model drawn on one RFI sheet on a desk", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 1.1}, {"at_s": round(b_at(16) - 0.3, 3), "level": 0.6},
            {"at_s": round(b_at(19) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(19) + 0.6, 3), "level": 0.5},
            {"line": 6, "offset": 0.0, "level": 0.85}, {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(16) - 0.3, 3), "riser_at": round(b_at(15), 3), "silence_at": round(b_at(19) - 0.3, 3),
            "payoff_at": b_at(19), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "a soft chime as the dashed hand closes on the grip, not the frame-1 thunk", "extra_dips": [],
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
    (ROOT / "video-engine" / "src" / "Ep1228Ids.ts").write_text(
        "// GENERATED by scripts/board_1228.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
