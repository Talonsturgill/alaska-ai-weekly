#!/usr/bin/env python3
"""2026-12-18 "The Blank Row": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1218.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1218.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
DOTTY = ("DOTTY, a proud ivory paper form with a face, a paperclip arm and four rows, standing in for Alaska's at-home driver test bid "
         "on the indigo and ivory oilcloth of a night kitchen table, snow falling past the window behind her")
STICK = "a bare birch measuring stick with a pink-blushed face and no marks on it"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "rustle", DOTTY,
  "peers at her own fine print through a brass magnifier, the glass swelling her rows as she reads",
  "smug", "PENALTY SPELLED OUT. ACCURACY LINE LEFT BLANK.", "the pendant lamp sways and snow drifts past the window", ""),
 (2, 0, W("clear"), "snap", "Dotty",
  "snap-turns to camera and slides her paperclip arm across her third row so it's hidden",
  "shifty", "ITB 2027-0200-0183 · ISSUED DECEMBER 11TH", "her paper corner flutters as the arm settles", ""),
 (3, 1, 0.0, "roll", "a brass odometer on the table beside a phone propped against the window frame",
  "rolls its digit wheels up and lands on 8,939 with an overshoot and a settle",
  "proud", "8,939 ONLINE TESTS IN 2025 · PER THE STATE'S BID", "Dotty beams down at the count", ""),
 (4, 1, W("online"), "swish", "the propped phone",
  "flutters tiny test sheets out of its screen that drift down and stack beside the odometer",
  "busy", "UP FROM 7,191 IN 2024", "the stack wobbles and squares itself", ""),
 (5, 2, 0.0, "thump", "a squat banknote brick with a face and a STATE band",
  "sits snug by the test-sheet stack and yawns as Dotty gives the stack a paperclip thumbs-up, its drawer slot staying shut",
  "cozy", "NO COST TO THE STATE", "the brick's band creaks as it settles", ""),
 (7, 3, 0.0, "click", "a plain applicant in a moss parka at the propped phone",
  "leans in as a face-outline frame on the screen clicks shut on the first photo",
  "focused", "CONTROL IMAGE CAPTURE", "the phone's glow brightens on the applicant's face", ""),
 (8, 3, W("random"), "pop", "the propped phone",
  "pops random photo snapshots up out of its top like toast, one after another, and they drop and land on the table",
  "busy", "RANDOM PHOTOS DURING THE TEST", "the applicant blinks at each pop", ""),
 (9, 3, W("compared"), "clink", "a brass two-pan scale with a small dashed outline tag on its stage",
  "takes the first photo in one pan and the random ones in the other, the pans clacking and settling level",
  "officious", "AUTOMATED FACE MATCHING · VENDOR NOT YET CHOSEN", "the dashed tag flutters on its string", ""),
 (11, 3, W("taking"), "boing", STICK,
  "slides in eagerly beside the scale to help, and a rubber-stamp robot bumps it back out of frame with its hip",
  "keen", "NO MARKS", "the stick wobbles on its way out", ""),
 (12, 4, 0.0, "stamp", "the rubber-stamp robot on Dotty's top row",
  "stamps the row briskly in tomato ink, polite and neat",
  "polite", "1ST CHANGE · WARNING", "a small ink ring puffs off the paper", ""),
 (13, 5, 0.0, "bloom", "Dotty's stamped WARNING row",
  "puffs up into a soft cushion that slides under the applicant's chair, and the applicant exhales and sinks into it as Dotty nods",
  "relieved", "1ST FLAG = WARNING", "the cushion settles with a sigh of air", ""),
 (15, 6, W("automatic"), "slam", "the rubber-stamp robot over Dotty's second row",
  "winds up like a pitcher, slams the row, recoils and blows on its stamp",
  "gleeful", "2ND INFRACTION = AUTOMATIC FAIL", "a tomato ink puff and a dust ring burst off the paper and Dotty's corner jumps", ""),
 (16, 7, 0.0, "stop", "two wooden growth sticks side by side split by a hard centre seam",
  "the left stick's pencil inks WARNING and AUTOMATIC FAIL tick by tick while the bare stick lands beside its twin and looks down at its own empty face",
  "puzzled", "PENALTY · EVERY STEP MARKED / ACCURACY · NO MARKS", "the pencil hovers over the bare stick and doesn't write",
  "rehook: silence, then the question over a snap-zoom onto an inked stick beside a bare one"),
 (18, 8, 0.0, "page", "a modelled folder under the brass magnifier",
  "riffles open page after page as a page counter on its tab ticks to 35, and the magnifier turns sheepishly to show its empty glass",
  "deadpan", "35 PAGES", "the pages settle flat with a breath of air", ""),
 (20, 8, W("accuracy"), "tick", "Dotty",
  "lifts her paperclip arm off her third row, which reads ACCURACY with nothing after it but a blinking cyan cursor",
  "sheepish", "NO ACCURACY STANDARD IN THE BID", "the cursor blinks and Dotty's cheeks colour", ""),
 (21, 9, 0.0, "pencil", "Dotty's fourth row",
  "slides into view with its YES and NO boxes both drawn dashed and unticked, and Dotty glances at it and shrugs",
  "open", "PERSON REVIEWS A FLAG · THE BID DOESN'T SAY", "the dashed boxes shimmer faintly", ""),
 (23, 10, 0.0, "clunk", "Dotty's two stamped rows",
  "glow bold as the rubber-stamp robot gives them a final proud pat",
  "proud", "WARNING · AUTOMATIC FAIL", "the robot's antenna bobs", ""),
 (24, 11, 0.0, "chime", STICK,
  "stands upright beside the blank ACCURACY row and shrugs while the cursor blinks, and Dotty raises the magnifier back to her fine print in the exact frame-1 pose",
  "wry", "ACCURACY · BIDS DUE DECEMBER 29TH", "snow drifts past the window as at the open", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({11: "on-object", 3: "on-object", 5: "on-object", 12: "on-object", 15: "on-object", 16: "on-object", 18: "on-object",
                 20: "on-object", 21: "on-object", 23: "on-object"})
CLAIM_MAP = {1: ["c20", "c21", "c22"], 2: ["c1"], 3: ["c9"], 4: ["c10"], 5: ["c37"], 7: ["c15", "c16"], 8: ["c18"], 9: ["c19", "c1"],
             11: ["c22"], 12: ["c20"], 13: ["c20"], 15: ["c21"], 16: ["c20", "c21", "c22"], 18: ["c22", "c42"], 20: ["c22"],
             21: ["c23"], 23: ["c20", "c21"], 24: ["c22", "c2"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "night-kitchen-table-dotty", "low-angle-heroic", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "", "", "Very clear",
  "Dotty peers at her fine print through a brass magnifier on a night kitchen table, snaps to camera and hides her third row under her paperclip arm; an odometer rolls to 8,939 as test sheets flutter from a propped phone, and a STATE banknote brick yawns, snug"),
 (2, 3, "two-up", "wide", "eye", "kitchen-table-phone-and-scale", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "dual-subject", "match-action", "build", "The photos",
  "An applicant at the propped phone, a face frame clicking shut, random photo cards popping out like toast and dropping into a brass two-pan scale with a dashed VENDOR NOT YET CHOSEN tag, while a bare measuring stick slides in to help and gets bumped out"),
 (3, 4, "push-detail", "insert", "low", "dotty-rows-stamp-robot", "macro-closeup", "centered-hero-lowerthird", "vertical-descent", "single-organic-hero", "hard-cut", "carry", "The penalty",
  "Low and close on Dotty's rows: the stamp robot stamps WARNING, the row puffs into a cushion under the applicant's chair, then the robot winds up and slams AUTOMATIC FAIL"),
 (4, 7, "data-panel", "medium", "eye", "growth-stick-vs-split", "eye-level-immersive", "fullbleed-split", "push-in-only", "dual-subject", "graphic-match", "match", "How accurate",
  "Silence and a snap-zoom onto two growth sticks split by a hard seam, one inked WARNING and AUTOMATIC FAIL, the bare one beside it with no marks"),
 (5, 8, "subject-portrait", "close", "high", "kitchen-table-folder-reveal", "top-down-map", "stacked-layers", "vertical-rise", "structure-as-subject", "hard-cut", "travel", "The blank row",
  "The signature: a folder riffles to 35 pages under the magnifier, which shows its empty glass, then Dotty lifts her arm off her third row, ACCURACY with only a blinking cursor, and her fourth row slides in with YES and NO dashed and unticked"),
 (6, 10, "alt-vantage", "medium", "low", "night-kitchen-button", "low-angle-heroic", "stacked-layers", "radial-emanate", "single-organic-hero", "match-action", "match", "Clear and silent",
  "The stamped rows glow under the robot's pat, the bare stick stands beside the blank row and shrugs, and Dotty raises the magnifier back to her fine print in the frame-1 pose"),
]

AMBIENT = {1: "kitchen room tone, a fridge hum, snow ticking on the glass", 2: "kitchen room tone, the phone's faint hum", 3: "kitchen room tone",
           4: "silence, then a held room tone", 5: "kitchen room tone, paper hush", 6: "kitchen room tone, snow ticking on the glass"}
CENTER = {1: "DOTTY at x600 y860 on the table", 2: "the applicant at x330 y860 and the scale at x760 y980", 3: "Dotty's rows at x540 y820",
          4: "the seam at x540, the sticks at x330 and x750 y860", 5: "Dotty's third row at x540 y820 and the folder at x330 y1100", 6: "DOTTY at x600 y860 and the stick at x330 y900"}
HERO = {
 1: ("Dotty + magnifier + odometer + phone + STATE brick + kitchen window", "primary Dotty 55%, secondary the odometer and phone 25%, tertiary the window 20%"),
 2: ("applicant + phone + photo cards + brass scale + dashed tag + bare stick", "primary the scale and cards 45%, secondary the applicant 35%, tertiary the stick 20%"),
 3: ("Dotty's rows + stamp robot + cushion + applicant", "primary the rows 50%, secondary the robot 30%, tertiary the cushion 20%"),
 4: ("inked growth stick + bare growth stick + pencil + seam", "primary the bare stick 45%, secondary the inked stick 40%, tertiary the pencil 15%"),
 5: ("Dotty + blank ACCURACY row + cursor + folder + magnifier + review row", "primary Dotty's blank row 55%, secondary the folder 25%, tertiary the review row 20%"),
 6: ("Dotty + stamped rows + stamp robot + bare stick + magnifier", "primary Dotty 50%, secondary the stick 30%, tertiary the robot 20%"),
}
PARTS = {1: 48, 2: 44, 3: 42, 4: 36, 5: 46, 6: 46}
KICKS = (15,)
CAMERA = {1: "craneDown+dollyThrough", 2: "truckAcross", 3: "riseWith", 4: "dollyThrough", 5: "orbitReveal", 6: "dollyThrough"}

PALETTE = ("Night indoors: a black pane #0B1914 with moonlit flakes #DCE3EA, birch planks #A68C68, a navy checked oilcloth #2B3170 on ivory #EDE6D3, "
           "Dotty's cream paper #FFFDF4, polished gold-metal instruments #C9A04A, tomato color #D9482B only on the penalty, cyan #6FE3D2 only on the blank")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-18", "slug": "the-blank-row", "title": "The Blank Row",
        "concept": ("On December 11th Alaska's Division of Motor Vehicles issued an invitation to bid (ITB 2027-0200-0183) for an online driver knowledge testing platform. "
                    "The State's bid counts 8,939 online tests in 2025, up from 7,191 in 2024, and the system comes at no cost to the State. The bid requires home applicants' "
                    "Control Image Capture, then random photos during the test, compared automatically to catch a change in who's taking the test. The first change is a warning "
                    "and the applicant is told a second infraction means automatic failure. In its 35 pages the bid sets no accuracy standard for the face matching and doesn't say "
                    "whether a person reviews a flag. Bids are due December 29th and no vendor has been chosen. Drawn as DOTTY, the shelf's paper form with a face, on a night "
                    "kitchen table: her penalty rows get stamped, her ACCURACY row is hidden under her arm until it's revealed blank. Says automated face matching only, "
                    "never AI or facial recognition, never new, never inaccurate, never that nobody reviews."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "low-angle-heroic", "motion_vector": "push-in-only", "hero_treatment": "single-organic-hero", "layout": "centered-hero-lowerthird",
                        "register": "a-paper-form-hiding-one-row-on-a-night-kitchen-table", "palette": PALETTE, "camera_strategy": "window-crane-to-table-then-truck-then-snap-push-then-orbit",
                        "light_story": "a warm pendant pool on a night kitchen table, moonlit snow behind the glass, tomato ink for the penalty and one cyan blink for the blank",
                        "metaphor": "the bid as a paper form that is proud of its stamped penalty rows and hides its blank accuracy row; the missing standard as a bare measuring stick beside an inked one"},
        "signature_shot": 5,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-17 a kraft two-faced price tag in a harbor store window at apricot dusk with violet what-if machinery; 12-16 a blue polar-noon "
                            "North Slope tundra with one crimson lamp on a desk phone; 12-12 a white snowy harbor dock in manila and orange. This film is full night indoors at a "
                            "kitchen table, ivory paper on indigo oilcloth, brass instruments, tomato ink and one cyan cursor, a low heroic open and an overhead reveal. Honest overlap: "
                            "12-17 also lived under a warm pendant indoors; this one is night with no daylight in the window and a paper hero, not kraft."),
        "treatment": {"title": "The Blank Row", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Dotty the paper form already peering through a brass magnifier at her own fine print on a night kitchen table, snow at the window, her paperclip arm hovering near her third row, the headline burned in",
                 "headline": "PENALTY SPELLED OUT. ACCURACY LINE LEFT BLANK.", "name": "Alaska DMV", "motion_by_s": 0.2,
                 "loopback": "The last beat ends with Dotty raising the magnifier back to her fine print in the frame-1 pose, so the loop reads as one motion."},
        "open_loop": {"plant_t": round(b_at(2) + 0.2, 3), "pay_t": b_at(24), "plant_glow_s": 0.5, "plant_sfx": "snap",
                      "what": "The hook says the bid is very clear on one thing while Dotty's arm hides a row; the penalty half is stamped in the middle, the hidden row is revealed blank at the reveal, and the button says clear on the penalty, silent on the error over the frame-1 pose"},
        "throughline": {"object": "the bare measuring stick", "lands_in_button": "stands beside the blank ACCURACY row and shrugs",
                        "states": [
                            {"at_s": b_at(11), "state": "T0 slides in to help and gets bumped out"},
                            {"at_s": b_at(16), "state": "T1 lands beside its inked twin with nothing on its face"},
                            {"at_s": b_at(24), "state": "T2 stands beside the blank row and shrugs"}]},
        "reveals": [
            {"t": b_at(16), "type": "build-on", "what": "the pencil inks the penalty onto one stick tick by tick while the bare twin stays empty, the comparison made physical", "hold_s": 0.6},
            {"t": b_at(20), "type": "build-on", "what": "Dotty's arm lifts off the hidden row and the blank ACCURACY row with its cursor is the reveal", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.0}, {"line": 5, "offset": 0.0, "level": 0.9}, {"line": 6, "offset": 0.0, "level": 1.05},
            {"at_s": round(b_at(16) - 0.4, 3), "level": 0.0}, {"at_s": round(b_at(18), 3), "level": 0.8},
            {"line": 9, "offset": 0.0, "level": 0.85}, {"line": 10, "offset": 0.0, "level": 1.0}, {"line": 11, "offset": 0.0, "level": 0.9},
            {"from_end": 0.25, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(16) - 0.6, 3), "riser_at": round(b_at(15), 3), "silence_at": round(b_at(16) - 0.4, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(16), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1218Ids.ts").write_text(
        "// GENERATED by scripts/board_1218.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
