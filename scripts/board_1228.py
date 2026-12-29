#!/usr/bin/env python3
"""2026-12-28 "Override Asked. Signer Not Named.": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1228.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1228.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
TOTE = "TOTE, the pewter courier robot on two spoked wheels with a graphite screen face, eyes and an antenna and a leather satchel"
LEVER = "the OVERRIDE lever, a long straight shaft on a kraft plinth with a vermilion grip and nothing on it"
TAG = "the mustard LotTag hanging from the lever's grip on a string"
# Rulings (binding): the grip is EMPTY in every frame, never a closed hand. The Unnamed dashed hand flickers near it and never
# closes. Tote carries the Simulated ASKED ABOUT, NOT BUILT chip from the consent tap on. No PFD, DMV, RETIREMENT or license
# label, no state seal and no app branding anywhere (ma-06 stays out). The OPINION card is never drawn as a person.
# No rubber stamp anywhere (12-24 to 12-26 stamp run, 12-27 ban). Plate strings come from claims.json on_screen.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "thunk", LEVER,
  "fills the frame in warm morning light on a cream page, a paper-cut skyline of spruce and the snowy Chugach range on its far ruled horizon, while a dashed outline of a hand flickers beside the empty grip and never closes, and " + TAG + " spins toward camera showing SIGNED OFF BY over an empty straight line, under the burned-in headline and a small PER THE STATE RFI chip",
  "expectant", "", "the tag's shadow swings across the ruled lines", ""),
 (2, 0, W("signs"), "tick", "a ReviewPen",
  "swoops in nib first and lands a hair above the blank SIGNED OFF BY line, then springs back up without leaving a mark",
  "hesitant", "", "the tag sways under the nib", ""),
 (3, 1, 0.0, "whoosh", "the camera",
  "whip-pulls out of the tag to a faceless graphite phone standing upright like a doorway on the cream page under a paper-cut skyline of spruce and the snowy Chugach range, its glass showing two blank sage form fields and a CONSENT button, no seal and no branding",
  "curious", "STATE RFI 02-107-26 · NOVEMBER 25TH, 2025", "the phone's screen glow spills onto the page", ""),
 (5, 1, W("AI", 2), "pop", "a plain thumb and then " + TOTE,
  "the thumb taps CONSENT on the glass and Tote pops out of the screen, salutes, overshoots and spins half a turn",
  "eager", "MULTI-STEP TRANSACTIONS ON YOUR BEHALF", "Tote's antenna wobbles as it lands", ""),
 (6, 1, W("state"), "ratchet", "Tote",
  "zooms off trailing speed lines with a blank form flapping on its back like a cape and hopscotches across a path of sage form fields, each field ticking itself in as a wheel touches it, the last one ticking early and un-ticking sheepishly",
  "eager", "", "the fields bounce as they tick", ""),
 (7, 1, W("consent."), "tap", "a dashed chip",
  "drops onto Tote's satchel and the phone's edge as Tote rolls, and Tote glances at it and nods",
  "cheerful", "ASKED ABOUT, NOT BUILT", "the chip's dashes re-solve as it rides along", ""),
 (8, 2, 0.0, "thump", LEVER,
  "rises out of the page on its kraft plinth with a proud overshoot and a small paper burst, its vermilion grip catching the light, empty",
  "proud", "HUMAN OVERSIGHT, OVERRIDE, CORRECTION", "paper confetti settles on the plinth", ""),
 (9, 2, W("correction."), "boing", "Tote",
  "takes a deep theatrical bow to the lever that tips it onto its nose, then rights itself, while a second smaller chip settles beside the first",
  "delighted", "AUDIT TRAILS · CONSENT · EXPLAINABILITY", "the satchel swings over Tote's head", ""),
 (10, 3, 0.0, "slide", "the frame",
  "splits down a hard center seam, the lit lever with its empty vermilion grip on the left and the blank SIGNED OFF BY line on the mustard tag on the right, both lit the same",
  "still", "", "the tag sways a hair on its string", ""),
 (11, 3, W("sign-off"), "ding", TAG,
  "swings toward camera on its string and the blank SIGNED OFF BY line catches the light, nothing on it",
  "still", "", "the string twists back", ""),
 (12, 4, 0.0, "swell", "Tote",
  "rolls to the last sage field, the one with a little finish flag, under the paper-cut spruce and Chugach skyline, its gripper hovering over it, and glances back over its shoulder at the lever",
  "puzzled", "", "Tote's antenna droops a notch", ""),
 (13, 4, W("who"), "flip", TAG,
  "is reached in one continuous camera ride along Tote's eyeline down the long shaft, and flips over to show its blank SIGNED OFF BY line",
  "uneasy", "WHO SIGNS OFF? NOT SAID · PER THE STATE RFI", "the string twists and settles",
  "rehook: Tote's glance rides down the lever to the blank signer line"),
 (14, 4, W("transactions."), "ping", "the ReviewPen",
  "drifts in to the blank line, looks left, looks right, finds no name to write and shrugs its cap off, as two empty chalk outlines appear beside the tag",
  "baffled", "WHO REVIEWS · WHICH TRANSACTIONS", "the cap spins and lands on the page", ""),
 (15, 5, 0.0, "boom", "the camera",
  "pulls hard back in one move and the whole rig, Tote, the phone, the field path and the lever, turns into a dashed hairline sketch drawn on one sheet of the RFI lying on a birch desk, its corner curling so the lever bends with it, as a tag on a string flips to read NO OBLIGATION TO BUY",
  "surprised", "NO OBLIGATION TO BUY", "dashed Tote keeps rolling, unbothered, leaving a dotted trail", ""),
 (16, 5, W("notice"), "pin", "a cork board beside the sheet",
  "holds only two pinned sheets, RFI and AMENDMENT 1, and a third push pin hovers over the bare cork, shrugs and climbs back into its tin",
  "wry", "NO RFP OR AWARD ON RECORD · PER STATE PUBLIC NOTICES", "the bare cork stays bare", ""),
 (18, 6, 0.0, "slam", "a cream quote card",
  "match-cuts back to the solid tag in morning light and slaps onto the blank SIGNED OFF BY line like a sticky note, with a mustard top rule and no person drawn",
  "earnest", "\"A NAMED HUMAN BEING WHO APPROVED IT\" · GLEB TSIPURSKY, OPINION · ALASKA WATCHMAN · DECEMBER 28TH", "the tag swings under the card's weight", ""),
 (19, 6, W("dividend,"), "flutter", "the quote card",
  "won't hold, peels at one corner and flutters down past the lever, leaving the signature line blank again",
  "deflated", "OPINION", "the card rocks on the air as it falls", ""),
 (20, 7, 0.0, "chime", "the camera",
  "pushes back to the opening composition, the empty vermilion grip, the dashed hand flickering beside it and never closing, the blank tag and the ReviewPen nib hovering, then holds on frame one and loops",
  "quiet", "", "the tag keeps a slow sway to the last frame", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["ma-08", "ma-09"], 2: ["ma-09"], 3: ["ma-01"], 5: ["ma-03"], 6: ["ma-03"], 7: ["ma-01", "ma-12"],
             8: ["ma-08"], 9: ["ma-22", "ma-08"], 10: ["narration"], 11: ["narration"], 12: ["ma-09"], 13: ["ma-09", "ma-08"], 14: ["ma-09"],
             15: ["ma-12"], 16: ["ma-15", "ma-23"], 18: ["ma-18", "ma-19"], 19: ["ma-18"], 20: ["ma-08", "ma-09"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "override-closeup", "macro-closeup", "single-object-void", "push-in-only", "instrument-as-subject", "", "", "The empty grip",
  "Frame one, an extreme close on the vermilion OVERRIDE grip, empty, a dashed hand flickering beside it, the mustard tag spinning to a blank SIGNED OFF BY line and a pen nib that won't write, under the burned-in tease headline"),
 (2, 1, "wide-establish", "wide", "high", "form-page-world", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "single-organic-hero", "whip-pan", "travel", "The helper the state asked about",
  "A whip-pull out of the tag to a phone standing like a doorway on the cream RFI page, STATE RFI 02-107-26 · NOVEMBER 25TH, 2025, a thumb taps CONSENT, Tote pops out and hopscotches across sage form fields under MULTI-STEP TRANSACTIONS ON YOUR BEHALF and ASKED ABOUT, NOT BUILT, then the OVERRIDE lever rises on its plinth under HUMAN OVERSIGHT, OVERRIDE, CORRECTION and Tote bows"),
 (3, 3, "two-up", "medium", "eye", "form-page-world", "eye-level-immersive", "fullbleed-split", "vertical-descent", "structure-as-subject", "match-cut", "build", "Lever and name",
  "A locked split, the lever on the left and the blank signer line on the right, then the signature glance, Tote at the last field looks back and one continuous ride down the shaft reaches the tag as it flips to the blank line under WHO SIGNS OFF? NOT SAID · PER THE STATE RFI, the pen shrugs and two chalk outlines read WHO REVIEWS · WHICH TRANSACTIONS"),
 (4, 5, "alt-vantage", "extreme-wide", "overhead", "rfi-page-desk", "top-down-document", "centered-hero-lowerthird", "z-depth-pull", "data-as-subject", "pull-out", "carry", "It's a sketch of a question",
  "The hard pull back, the whole rig is a dashed sketch on one sheet of the RFI, the corner curls and the lever bends, NO OBLIGATION TO BUY flips, and a cork board holds only RFI and AMENDMENT 1 while a third pin shrugs back into its tin, NO RFP OR AWARD ON RECORD · PER STATE PUBLIC NOTICES"),
 (5, 6, "macro-closeup", "close", "low", "override-closeup", "macro-closeup", "single-object-void", "push-in-only", "instrument-as-subject", "match-cut", "match", "The name line",
  "A match cut back to the solid tag, the column's quote card slaps onto the blank line and won't stick, then the frame returns to the opening grip, empty, the dashed hand and the blank tag, and loops"),
]

AMBIENT = {1: "a quiet morning room tone and a soft paper rustle", 2: "a quiet morning room tone, wheel ticks on paper and small field pops",
           3: "a quiet room tone and a faint string creak", 4: "a quiet room tone and paper settling", 5: "a quiet morning room tone and a soft paper rustle"}
CENTER = {1: "the headline y450 to 600, the vermilion grip x480 to 640 y700 to 820 with the shaft running down-left out of frame, the dashed hand x640 to 820 y720 to 840, the tag hanging to x560 to 760 y880 to 1120 with its 360 px signature line at y1060, the pen nib x720 to 800 y1000 to 1050, the PER THE STATE RFI chip y1180 to 1240",
          2: "the cream page with its ruled horizon y420 to 640, the phone doorway x400 to 680 y640 to 1180, Tote x300 to 700 y900 to 1300, the sage field path y1180 to 1380 running left to right, the plates y460 to 620, the lever rising at x700 to 900 y620 to 1260",
          3: "the split seam at x540, the lever and grip x120 to 500 y560 to 1300, the tag and blank line x600 to 980 y720 to 1120, then Tote at FINISH x200 to 440 y1060 to 1340, the ride up the shaft to the tag at x720 y820, the chalk outlines x600 to 1000 y1150 to 1300, the plate y460 to 600",
          4: "the whole RFI sheet x120 to 960 y480 to 1360 seen from above with the dashed rig on it, the curling corner at x860 to 960 y1240 to 1360, the NO OBLIGATION TO BUY tag x140 to 420 y560 to 700, the cork board x600 to 1000 y600 to 980 with two sheets and the pin tin, the plate y1380 to 1480",
          5: "as S1, the quote card landing on the tag x520 to 900 y860 to 1140 and fluttering down to y1400, then the frame-one grip, dashed hand, tag and nib"}
HERO = {
 1: ("OVERRIDE lever grip + dashed Unnamed hand + LotTag with blank sig line + ReviewPen", "primary the empty grip and the blank line 70%, secondary the dashed hand and the nib 20%, tertiary the cream page 10%"),
 2: ("Tote + DialPhone doorway + thumb + sage form fields + OVERRIDE lever on plinth + chips", "primary Tote's face and gripper 60%, secondary the phone and fields 25%, tertiary the rising lever 15%"),
 3: ("lever + LotTag blank line + Tote at FINISH + ReviewPen + chalk outlines", "primary the blank line and Tote's glance 60%, secondary the shaft 25%, tertiary the chalk outlines 15%"),
 4: ("dashed rig on the RFI sheet + curling corner + NO OBLIGATION tag + cork board + pins", "primary the dashed rig and the curl 55%, secondary the cork board and the shrugging pin 35%, tertiary the tag 10%"),
 5: ("quote card + LotTag blank line + grip + dashed hand + nib", "primary the card on the blank line then the empty grip 70%, secondary the tag 20%, tertiary the page 10%"),
}
PARTS = {1: 44, 2: 52, 3: 46, 4: 48, 5: 44}
KICKS = (8,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "craneDown",
          4: "dollyThrough:reversed (p runs 1 to 0) so the camera pulls back from the rig to the whole RFI sheet", 5: "dollyThrough"}

PALETTE = ("A warm morning RFI page world, page cream #F3EBDA and #F5E9CF grading to peach #F0D2B0, ruled lines #D9CDB4, sage form fields #CFDCC4, a kraft plinth #C9A57A, "
           "Tote in pewter #8C96A0 with a graphite #2F3A42 screen face, the LotTag in mustard #D9A43A with an ink #1E1B22 signature rule, plum graphite #3A2F3F shadows, "
           "and override vermilion #E0482B on the lever grip only")
FP_PALETTE = "Page cream #F3EBDA, peach #F0D2B0, sage #CFDCC4, kraft #C9A57A, pewter #8C96A0, graphite #2F3A42, mustard #D9A43A, plum graphite #3A2F3F, override vermilion #E0482B"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-28", "slug": "override-asked-signer-not-named", "title": "Override Asked. Signer Not Named.",
        "concept": ("On November 25th, 2025, Alaska's Department of Administration asked vendors (RFI 02-107-26) about agentic AI in the myAlaska app, AI that would complete "
                    "multi-step state transactions on a user's behalf based on consent. The request asks for human oversight, override and correction, and audit trails, "
                    "consent management and explainability. The request and its one amendment don't say who reviews an agent's action or which transactions it could finish "
                    "without a person signing off. It obliges no purchase and the notice page lists no follow-on bid or award. A December 28th Alaska Watchman opinion column "
                    "by Gleb Tsipursky asks for a named human who approved each dividend application, medical record or license change. The one point, the request asks for "
                    "an override and doesn't say who signs off, or on which transactions. Drawn as Tote, a pewter courier robot under an ASKED ABOUT, NOT BUILT chip, on a "
                    "world of form fields drawn on the RFI page, a vermilion OVERRIDE lever with an empty grip and a mustard tag with a blank SIGNED OFF BY line. "
                    "No person drawn but a thumb, no state seal, no app branding, no PFD, DMV or license labels, no stamp."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-rise", "hero_treatment": "instrument-as-subject", "layout": "single-object-void",
                        "register": "a cheerful pewter courier robot crossing a form-field world drawn on a state request page to an override lever whose sign-off tag is blank",
                        "palette": FP_PALETTE,
                        "camera_strategy": "an extreme close push on an empty lever grip, a whip-pull to a high wide truck across a form-field page world, a locked split then one continuous eyeline ride down the lever shaft, a hard overhead pull back to the whole page, and a match cut back to the frame-one grip",
                        "light_story": "a warm morning on paper from upper left, a lift when the lever rises for the credit, the fill cooling to lavender on the glance, every solid draining to flat dashed hairline in the fair case, and the frame-one morning restored for the loop",
                        "metaphor": "the oversight the state asked for as a real lever with an empty grip, and the undrawn sign-off as a blank signature line on its tag"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-27 a side-on underwater salmon river in river ink #10202E, silt blue and caustic light with a brass clicker hero and cobalt direction marks. "
                            "12-26 a rain-window desk and a top-down Southeast map in rain teal, cedar and salmonberry orange with a faced planning form. 12-25 a dollhouse school cutaway "
                            "in apricot sun, brick and birch with a dove laptop. This film is a dry, warm, paper world, a state request page in morning light with cream, peach and sage, a "
                            "pewter wheeled robot hero and one vermilion accent on a lever grip, no water, no blue, no map, no stamp. Against 12-18 on the same department (a DMV counter "
                            "interior, cautionary cool cast), it is an exterior page world, warm, and mixed rather than cautionary."),
        "treatment": {"title": "Override Asked. Signer Not Named.", "summary": ad["treatment"], "judge_reasoning": tr[4] if len(tr) > 4 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "An extreme close on a vermilion OVERRIDE lever grip in warm morning light on a cream page, the grip empty, a dashed outline of a hand flickering beside it and never closing, a mustard tag spinning toward camera to show SIGNED OFF BY over an empty line, a pen nib hovering and writing nothing, the headline OVERRIDE ASKED. SIGNER NOT NAMED burned in above and a small PER THE STATE RFI chip",
                 "headline": "OVERRIDE ASKED. SIGNER NOT NAMED", "name": "", "name_note": "tease arm, frame one names no agency or app, it says what is at stake", "motion_by_s": 0.4,
                 "loopback": "The last beat settles on the frame-one close, the empty grip, the flickering dashed hand, the blank tag and the hovering nib, after the column's card failed to stick, so the end frame is the first frame with the question still open."},
        "open_loop": {"plant_t": b_at(1), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "thunk",
                      "what": "Frame one plants an override lever with an empty grip and a blank SIGNED OFF BY tag, whose name goes there. The middle credits the override the request asked for and shows its documents don't say who signs off, the fair case shows it's a request that buys nothing, and the button pays it when the opinion column's card won't stick to the blank line and the frame returns to the same empty grip."},
        "throughline": {"object": "the blank SIGNED OFF BY line on the mustard LotTag", "lands_in_button": "the line still blank after the column's quote card peels off",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 blank, spinning toward camera, a nib hovering"},
                            {"at_s": b_at(10), "state": "T1 blank on the right of the split, opposite the lit lever"},
                            {"at_s": b_at(13), "state": "T2 flipped to the blank line at the end of Tote's glance, WHO SIGNS OFF? NOT SAID"},
                            {"at_s": b_at(15), "state": "T3 a dashed sketch on the RFI sheet, still blank"},
                            {"at_s": b_at(18), "state": "T4 covered by the column's quote card"},
                            {"at_s": b_at(19), "state": "T5 blank again as the card flutters off"}]},
        "reveals": [
            {"t": b_at(8), "type": "build-on", "what": "the OVERRIDE lever rises out of the page on its plinth under HUMAN OVERSIGHT, OVERRIDE, CORRECTION", "hold_s": 0.6},
            {"t": b_at(15), "type": "scale-pullback", "what": "one hard pull back shows the whole rig, Tote included, is a dashed sketch drawn on one sheet of the RFI", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 1.1}, {"at_s": round(b_at(13) - 0.3, 3), "level": 0.6},
            {"at_s": round(b_at(15) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(15) + 0.6, 3), "level": 0.5},
            {"line": 6, "offset": 0.0, "level": 0.85}, {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(13) - 0.3, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(15) - 0.3, 3),
            "payoff_at": b_at(15), "vo_gaps": [],
            "button_pattern": "callback", "button_sfx": "a soft chime as the frame returns to the empty grip, not the frame-1 thunk", "extra_dips": [],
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
