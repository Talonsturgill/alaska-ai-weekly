#!/usr/bin/env python3
"""2026-12-28 "Override Asked. Signer Not Named.": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1228.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1228.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 3 (Gate 0B/0C/0D round-2 fixes, the cap): consent before the agent acts, S4 mirrored and its rise fitted to the flip,
specimen labels on S3, the WHICH bracket on the field path, no outline on the cork, a solid-rule match cut into S6 and S6 split
into five events, the glass re-hued to warm near-black. Round 2 (Gate 0B/0C/0D round-1 fixes): six shots across four worlds (A the cream void, B inside the phone's glass,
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
GRIP = "the vermilion OVERRIDE grip at the top of a long straight lever shaft, nothing in it"
TAG = "the mustard LotTag hanging from the lever's grip on a string"
# Rulings (binding): the grip is never held by a solid hand. The dashed Unnamed hand labelled SIGNER flickers open beside it
# in frame one, drifts down beside the column's card, makes one aborted reach and closes on the grip, still dashed, faceless and
# labelled SIGNER, on the last line (a human asked for, not named, never "nobody").
# Two line grammars only: Unnamed (dashed, crawling) means NOT SAID about the sign-off, Simulated (continuous hairline) means
# ASKED ABOUT, NO AWARD LISTED. Tote carries the Simulated chip from the moment it appears. Consent comes BEFORE the agent acts: the
# field ticks are pencil-dashed proposed steps that never turn solid. No PFD, DMV, RETIREMENT or license label, no state seal and
# no app branding anywhere (ma-06 stays out). The OPINION card is never drawn as a person and clips BESIDE the blank line, never
# over it. No rubber stamp, no pin business and no empty outline on the cork. Vermilion is the OVERRIDE grip and word only.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "thunk", GRIP,
  "fills the frame in macro on a plain cream void in warm morning light, its shaft running down-left out of the bottom edge, while a dashed Unnamed outline of an open hand with its signer label, the missing signer, flickers open beside the grip with its palm toward it, and " + TAG + " spins toward camera showing SIGNED OFF BY over an empty straight ink line, under the burned-in headline and a small STATE RFI 02-107-26 chip",
  "expectant", "", "the tag's shadow swings across the void", ""),
 (2, 0, W("signs"), "squeak", "a ReviewPen",
  "swoops in nib first, stops a hair above the blank SIGNED OFF BY line and springs back up without leaving a mark",
  "hesitant", "", "the tag sways under the nib", ""),
 (3, 1, 0.0, "whoosh", "the camera",
  "carries the round grip into a round CONSENT button as the frame becomes the inside of a faceless phone's glass, a dark ink-black screen world with fern pill form fields running left to right under a violet-grey paper-cut spruce and snowy Chugach horizon, a rounded glass edge fading in at the frame corners, the grip's vermilion draining to fern as it lands, no seal and no branding",
  "curious", "STATE RFI 02-107-26 · NOVEMBER 25TH, 2025", "the screen glow breathes across the fields", ""),
 (4, 1, W("asked"), "tap", "a hairline pill-shaped model chip",
  "drops onto the corner of the glass and re-solves in place, its continuous hairline the legend for everything the state only asked about",
  "calm", "ASKED ABOUT, NO AWARD LISTED", "the chip's hairline shimmers as it settles", ""),
 (5, 1, W("myAlaska"), "ping", "the screen",
  "wakes, a plain text line typing on across its top bar, no logo and no seal",
  "curious", "THE MYALASKA APP", "the fields brighten a notch", ""),
 (6, 1, W("would"), "pop", TOTE,
  "pops up out of the field path, its satchel flap springing open on a blank round-cornered form, reads the form with one tilt of its head, as the hairline chip hops from the glass onto its satchel",
  "eager", "", "Tote's antenna wobbles as it lands", ""),
 (7, 1, W("multi-step"), "ratchet", "Tote",
  "rolls to the first fern pill and stops, gripper hovering, while faint pencil-dashed ticks sketch in ahead of it along the path as proposed steps, and Tote looks up at the CONSENT button and waits",
  "eager", "MULTI-STEP TRANSACTIONS ON YOUR BEHALF · STATE RFI", "the dashed ticks shimmer and stay dashed", ""),
 (8, 1, W("consent."), "press", "a plain fingertip",
  "presses in from the top right on the front plane, angled down as if pressing into the glass from the viewer's side with its plain cuff only at the frame edge, and the round CONSENT button sinks and ticks in, a fern ripple ring spreading across the glass, while the pencil-dashed ticks pulse once and Tote nods and starts rolling down the path",
  "cheerful", "", "the button springs back up and the ticks stay pencil-dashed", ""),
 (9, 2, 0.0, "clunk", LEVER,
  "rises up through the bottom of the screen on its square kraft pedestal with a proud overshoot and a small paper burst, its vermilion grip catching the light, empty",
  "proud", "", "Tote keeps rolling along the fields behind the rising lever", ""),
 (10, 2, W("oversight,"), "tick", "a cream plate",
  "lands beside the lever and starts to build one word at a time",
  "proud", "HUMAN OVERSIGHT", "the plate's border draws on", ""),
 (11, 2, W("override"), "ding", "the vermilion grip",
  "glints as its word joins the plate",
  "proud", "HUMAN OVERSIGHT, OVERRIDE", "the glint runs down the shaft", ""),
 (12, 2, W("correction."), "boing", "Tote",
  "takes one small bow to the lever, leaning forward and back on its wheels, as the last word completes the plate",
  "delighted", "HUMAN OVERSIGHT, OVERRIDE, CORRECTION", "the satchel swings and the chip rides along", ""),
 (13, 3, 0.0, "knock", "two cream specimen cards",
  "knock flat onto a flat front-on plum graphite specimen board on the hard cut, under a cool lavender fill, the lit lever with its empty vermilion grip on the left card and, on the right, a macro of the same mustard tag hanging edge-on with its plain kraft back out and its string running off the top edge toward the grip, then as the line reaches 'lever' the left card's lever pulls down a notch and springs back up, proving it works, while a cream mono specimen label types on under it",
  "still", "A LEVER", "the left card settles after the lever springs back", ""),
 (14, 3, W("name."), "clink", TAG,
  "turns a few degrees toward camera on its string and stops edge-on again, its face still unseen, as a matching specimen label types on under the right card",
  "still", "A NAME", "the string twists back", ""),
 (15, 4, 0.0, "blip", "Tote",
  "back in the glass world, already parked at FINISH on the right end of the fern path with a little finish flag and its gripper hovering over it, pivots its head with a blip of its screen face and glances back over its shoulder, screen-left, at the lever behind it, its antenna drooping a notch",
  "puzzled", "", "a wheel squeaks a quarter turn", ""),
 (16, 4, W("don't"), "flip", TAG,
  "is reached at the end of one eased 1.3 s camera rise up-left along Tote's eyeline up the long shaft to the grip, and flips over to show its face for the first time since frame one, the blank SIGNED OFF BY line",
  "uneasy", "WHO SIGNS OFF? NOT SAID · PER THE STATE RFI", "the string twists and settles",
  "rehook: Tote's glance rides up the lever to the tag as it flips to the blank signer line"),
 (17, 4, W("or"), "tock", "the ReviewPen",
  "dips in nib first, lands on the blank line, lifts off and shrugs once, finding no name to write",
  "baffled", "", "the pen bobs back out", ""),
 (18, 4, W("on"), "fade", "a dashed Unnamed bracket",
  "draws along the row of fern pills behind Tote from START to FINISH, its crawling dashes enclosing the whole path the agent just crossed, while its plate stacks as a second row under WHO SIGNS OFF? NOT SAID",
  "uneasy", "WHICH TRANSACTIONS? NOT SAID", "the dashes crawl along the path", ""),
 (19, 5, 0.0, "boom", "the camera",
  "hard cuts to a medium overhead of one unlabelled sketch sheet lying on a dark walnut desk (no RFI header and no sign-off label on it, editor r1: the RFI has no sign-off field), the whole rig drawn on it as a continuous hairline model in the reserved SIM hue, Tote, the field path, the straight lever and the spruce and Chugach horizon, while the sheet itself keeps the morning key and a contact shadow, then eases back for 0.6 s to extreme wide, one bare unlabelled rule the only solid ink line on the sketch",
  "surprised", "", "hairline Tote keeps rolling, unbothered",
  "rehook: the hard cut and pull show the whole rig, Tote included, is only a hairline model drawn on one sketch sheet, a bare rule the one solid line"),
 (20, 5, W("purchase"), "swing", "a kraft tag on a string below the sheet",
  "swings round through edge-on to its printed face",
  "calm", "NO OBLIGATION TO BUY", "the tag rocks and settles", ""),
 (21, 5, W("bid"), "snap", "the AMENDMENT 1 sheet",
  "slides onto the cork board beside the desk sheet and snaps in below the RFI sheet already there, and the two sheets settle with plain cork round them, nothing drawn below",
  "wry", "NOTICE PAGE LISTS NO BID OR AWARD · PER STATE PUBLIC NOTICES",
  "in the last 0.4 s the bare solid rule on the desk sheet glints, the only solid line on the desk", ""),
 (22, 6, 0.0, "thud", "the frame",
  "match-cuts on the solid rule, the desk sheet's bare rule becoming the tag's blank rule on the cream void at the same screen position, and a cream quote card lands beside the tag with a mustard top rule, an ink border and only its OPINION label showing, no person drawn",
  "earnest", "OPINION", "the card's contact shadow settles on the void", ""),
 (26, 6, W("named"), "clip", "the cream quote card",
  "clips onto the tag's string at the tag's right edge, beside the blank SIGNED OFF BY line and not over it, as its quote types on in three rows and a two-row attribution chip lands below the tag",
  "earnest", "\"A NAMED HUMAN BEING WHO APPROVED IT\" · GLEB TSIPURSKY, OPINION · ALASKA WATCHMAN · DECEMBER 28TH", "the string dips under the card", ""),
 (23, 6, W("approving"), "rustle", "the dashed Unnamed signer hand",
  "drifts down into frame beside the card and the blank line, open and faceless with its signer label, as if answering the ask, then hovers there",
  "earnest", "", "the card rocks once in its draft", ""),
 (27, 7, 0.0, "swish", "the camera",
  "starts one eased rise following the dashed hand back up the string from the card toward the frame-one grip, the key warming as it travels",
  "quiet", "", "the tag swings gently below the rising frame", ""),
 (24, 7, W("list."), "click", "the lever",
  "seats one detent notch, a small drop and settle in the shaft, as the camera arrives on the frame-one grip and the vermilion grip glints, while the dashed hand makes one aborted reach, drifting a little toward the grip with its dashes speeding up, then stopping short and easing back",
  "quiet", "", "the dashed hand hovers beside the grip", ""),
 (25, 7, W("didn't."), "ding", "the dashed Unnamed signer hand",
  "closes on the grip, still dashed and faceless with its signer label, while the tag beneath stays blank and the card hangs beside it, then the tag keeps a slow sway to the last frame",
  "quiet", "NOT SAID · PER THE STATE RFI", "the dashes crawl round the closed hand", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["ma-01", "ma-08", "ma-09"], 2: ["ma-09"], 3: ["ma-01"], 4: ["ma-01", "ma-12"], 5: ["ma-01"], 6: ["ma-03"],
             7: ["ma-03"], 8: ["ma-03"], 9: ["ma-08"], 10: ["ma-08"], 11: ["ma-08"], 12: ["ma-08"], 13: ["narration"],
             14: ["narration"], 15: ["ma-09"], 16: ["ma-09", "ma-08"], 17: ["ma-09"], 18: ["ma-09"], 19: ["ma-12"],
             20: ["ma-12"], 21: ["ma-15", "ma-09"], 22: ["ma-18"], 26: ["ma-18", "ma-19"], 23: ["ma-18", "ma-19"],
             27: ["narration"], 24: ["ma-08"], 25: ["ma-08", "ma-09"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "override-void", "macro-closeup", "single-object-void", "push-in-only", "instrument-as-subject", "", "", "The empty grip",
  "Frame one, a macro on the vermilion OVERRIDE grip on a plain cream void, empty, its shaft running out of the bottom edge, a dashed SIGNER hand flickering open beside it, the mustard tag spinning to a blank SIGNED OFF BY line and a pen nib that won't write, under the burned-in tease headline and a STATE RFI 02-107-26 chip"),
 (2, 1, "wide-establish", "wide", "high", "phone-glass-world", "instrument-screen", "stacked-layers", "horizontal-traverse", "single-organic-hero", "graphic-match", "carry", "Inside the app the state asked about",
  "The round grip carries into a round CONSENT button inside the phone's glass, a dark ink-black screen world under a violet-grey spruce and Chugach horizon, STATE RFI 02-107-26 · NOVEMBER 25TH, 2025, the hairline ASKED ABOUT, NO AWARD LISTED chip drops, THE MYALASKA APP types on, Tote pops up and waits at the first field with pencil-dashed proposed ticks under MULTI-STEP TRANSACTIONS ON YOUR BEHALF · STATE RFI, a fingertip presses CONSENT before Tote rolls, then the OVERRIDE lever rises through the bottom of the screen as HUMAN OVERSIGHT, OVERRIDE, CORRECTION builds word by word and Tote bows"),
 (3, 3, "two-up", "medium", "eye", "specimen-board", "exploded-diagram", "fullbleed-split", "assemble-build", "structure-as-subject", "hard-cut", "build", "Lever and name",
  "A hard cut to a flat plum graphite specimen board, the left card's lever pulling down a notch and springing back under A LEVER, the same tag on the right card hung edge-on with its face hidden, turning a few degrees and stopping edge-on again as A NAME types on"),
 (4, 4, "push-detail", "close", "low", "phone-glass-world", "eye-level-immersive", "centered-hero-lowerthird", "vertical-rise", "single-organic-hero", "carried-element", "travel", "The glance",
  "Back in the glass world under the violet-grey spruce and Chugach horizon, Tote parked at FINISH on the right glances back screen-left and one eased 1.3 s rise up-left along the shaft reaches the tag just as it flips to the blank line under WHO SIGNS OFF? NOT SAID · PER THE STATE RFI, the pen shrugs and a dashed bracket encloses the field path under WHICH TRANSACTIONS? NOT SAID"),
 (5, 5, "alt-vantage", "extreme-wide", "overhead", "walnut-desk", "top-down-map", "grid-modular", "radial-emanate", "data-as-subject", "hard-cut", "carry", "It's a model on a request",
  "A hard cut to an overhead walnut desk, the whole rig a hairline model on one lit RFI sheet with the blank rule the only solid line, an eased pull to extreme wide, NO OBLIGATION TO BUY swings round on a kraft tag, and the AMENDMENT 1 sheet snaps onto the cork below the RFI sheet with plain cork round them, NOTICE PAGE LISTS NO BID OR AWARD · PER STATE PUBLIC NOTICES"),
 (6, 6, "macro-closeup", "close", "eye", "override-void", "macro-closeup", "single-object-void", "vertical-rise", "instrument-as-subject", "match-cut", "match", "The name line",
  "A match cut on the solid rule back to the tag on the cream void, the column's OPINION card lands and clips beside the blank line with its quote, the dashed SIGNER hand drifts down beside it, then the camera rises with the hand to the frame-one grip, the lever seats a notch, the hand reaches and stops short, and closes on the grip with the line still blank, NOT SAID · PER THE STATE RFI"),
]

AMBIENT = {1: "a quiet morning room tone", 2: "a soft screen hum, wheel ticks on glass and small field pops",
           3: "a quiet room tone under a cool board", 4: "a soft screen hum and a faint wheel tick", 5: "a quiet room tone and paper settling on wood",
           6: "a quiet morning room tone"}
CENTER = {1: "the headline y450 to 600, the vermilion grip in macro at x560 y760 at least 120 px across with the shaft entering from the bottom edge at x380 y1500 and the pedestal off-frame, the open dashed SIGNER hand x180 to 420 y620 to 880 with its palm toward the grip, the tag x400 to 800 y860 to 1100 with its 360 px signature rule at y1040 x430 to 790, the pen nib at x700 y1000, the STATE RFI 02-107-26 chip y1180 to 1240",
          2: "the glass world full frame with a radius-48 rounded glass edge mask, the violet-grey spruce and Chugach horizon y420 to 620, the CONSENT button x440 to 640 y700 to 900 on the carry, the fern pill path y1060 to 1300 left to right, Tote x300 to 600 y860 to 1240, the hairline pill chip y460 to 540 at top right then on the satchel, the cream plates y460 to 620, the fingertip entering from the top right toward the button, the lever rising at x700 to 900 y560 to 1260",
          3: "the left card x80 to 520 y480 to 1300 holding the lever and grip with A LEVER under it, the right card x560 to 1000 y480 to 1300 holding the edge-on tag with its string off the top edge and A NAME under it, the labels at y1220 to 1290",
          4: "end-of-rise frame, Tote parked at FINISH x680 to 960 y1000 to 1300 facing left and at least 280 px tall, the shaft on one diagonal from the bottom edge at x620 y1500 up-left to the grip x360 y720, the tag x80 to 520 y840 to 1200 with its blank 360 px rule at y1150 x120 to 480, the pen landing at about x300 y1150, the WHO SIGNS OFF? plate y420 to 520 with the WHICH TRANSACTIONS? row stacking under it y530 to 610, the dashed bracket along the fern pill row y1220 to 1320 x60 to 1020",
          5: "after the pull, the sheet x80 to 640 y520 to 1120 on the walnut desk with the hairline rig on it and its solid rule ending at y1060 x170 to 570, the kraft tag x200 to 520 y1140 to 1320 with NO OBLIGATION / TO BUY on two rows, the cork board x690 to 1040 y520 to 1240 with the RFI sheet y570 to 770 and the AMENDMENT 1 sheet y790 to 990 and plain cork below, the plate y420 to 500",
          6: "the macro, the tag x120 to 620 y640 to 1180 with its rule at y1060 x170 to 570 (the match-cut position), the quote card clipped to the tag's right edge x640 to 1000 y700 to 1060 with the quote on three rows at 38 to 40 px caps, the attribution chip x120 to 960 y1190 to 1310 on two rows, the dashed hand drifting in at x640 to 880 y440 to 680, then the rise lands exactly on the frame-one grip at x560 y760 with the same card scaled with its tag to about x720 to 880 y880 to 1040, and the dashed hand closing from its frame-one position x180 to 420 onto the grip"}
HERO = {
 1: ("OVERRIDE lever grip + dashed Unnamed SIGNER hand + LotTag with blank sig line + ReviewPen", "primary the empty grip and the blank line 70%, secondary the dashed hand and the nib 20%, tertiary the void 10%"),
 2: ("Tote + phone glass world + fingertip + fern pill fields + OVERRIDE lever on pedestal + hairline chip", "primary Tote's face and gripper 60%, secondary the fields and the CONSENT button 25%, tertiary the rising lever 15%"),
 3: ("lever specimen card + edge-on LotTag specimen card on a plum graphite board + two specimen labels", "primary the lever and the hidden tag 70%, secondary the labels and card edges 20%, tertiary the board 10%"),
 4: ("Tote at FINISH + shaft + LotTag blank line + ReviewPen + dashed bracket", "primary the blank line and Tote's glance 60%, secondary the shaft 25%, tertiary the dashed bracket 15%"),
 5: ("hairline rig on the lit RFI sheet + walnut desk + kraft NO OBLIGATION tag + cork board with two sheets", "primary the hairline rig and the solid rule 55%, secondary the cork board and its two sheets 35%, tertiary the kraft tag 10%"),
 6: ("quote card + LotTag blank line + attribution chip + grip + dashed hand", "primary the card beside the blank line then the closing hand 70%, secondary the tag and chip 20%, tertiary the void 10%"),
}
PARTS = {1: 44, 2: 52, 3: 40, 4: 46, 5: 48, 6: 44}
KICKS = (9,)
CAMERA = {1: "dollyThrough", 2: "truckAcross",
          3: "static:a locked front-on specimen board where the hard cut is the move",
          4: "riseWith:one eased 1.3 s rise up-left along Tote's eyeline from FINISH up the shaft to the grip and tag with no cut landing just before the flip",
          5: "dollyThrough:reversed for one 0.6 s eased pull inside the shot after the hard cut lands the scale",
          6: "riseWith:an eased rise from the card and tag up the string to the frame-one grip from the start of line 7 following the dashed hand"}

PALETTE = ("A cool bright white void #FAF7F0 for the grip and the tag, a warm near-black phone glass world #18161D with saturated fern pill fields #7DB35A (shade #567F3A, highlight #A6D27E), the only green in the film, under a "
           "violet-grey paper-cut spruce #24212B and Chugach #332E3D skyline with snow #CFC6B2, Tote in plum enamel #6B3F7A (shade #4A2A57, highlight #9467A3) with seafoam eyes, a plum graphite specimen board #3A2F3F "
           "with cream cards, a dark walnut desk #4A3428 under a white RFI sheet, the LotTag in mustard #D9A43A with an ink #1E1B22 signature rule, graphite #2F2A35 plates with cream type on the void and cream #FAF7F0 plates with ink type on the dark worlds, "
           "and override vermilion #E0482B on the lever grip and the word OVERRIDE only")
FP_PALETTE = "White void #FAF7F0, ink glass #18161D, violet-grey horizon #332E3D, fern #7DB35A, plum enamel #6B3F7A, plum graphite #3A2F3F, walnut #4A3428, kraft #C9A57A, mustard #D9A43A, ink #1E1B22, override vermilion #E0482B"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-28", "slug": "override-asked-signer-not-named", "title": "Override Asked. Signer Not Named.",
        "concept": ("On November 25th, 2025, Alaska's Department of Administration asked vendors (RFI 02-107-26) about agentic AI in the myAlaska app, AI that would complete "
                    "multi-step state transactions on a user's behalf based on consent. The request asks for human oversight, override and correction. "
                    "The request and its one amendment don't say who reviews an agent's action or which transactions it could finish "
                    "without a person signing off. It obliges no purchase and the notice page lists no follow-on bid or award. A December 28th Alaska Watchman opinion column "
                    "by Gleb Tsipursky asks for a named human who approved each dividend application, medical record or license change. The one point, the request asks for "
                    "an override and doesn't say who signs off, or on which transactions. Drawn across four worlds, a vermilion OVERRIDE grip and a mustard tag with a blank "
                    "SIGNED OFF BY line on a cream void, the inside of a phone's glass where Tote, a plum courier robot under an ASKED ABOUT, NO AWARD LISTED hairline chip, crosses "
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
                            "business, no stamp, and the fair case lands on a hard cut, not a pull-back, with four worlds in six shots. Against 12-26's lichen #6C8A3E islands on slate grey-green water #3E5A55 under slate-green spruce #56706A, "
                            "cleared by a warm near-black glass #18161D and a violet-grey horizon, with fern only on the fields. Against 12-18 on the same department (a DMV "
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
            "build_steps": 3, "dip_at": round(b_at(16) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(19) - 0.3, 3),
            "payoff_at": b_at(19), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "one low struck bell left ringing, unresolved, as the dashed hand closes on the grip (never a confirmation chime under NOT SAID), not the frame-1 thunk", "extra_dips": [],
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
