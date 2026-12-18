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
         "in the one hard cone of a pendant lamp on a mustard and ivory oilcloth, her two top rows lit and her two lower rows past the pool's edge in the dark")
LENS = "the gunmetal magnifier's lens, which is now the frame"
STICK = "a bare slate measuring stick with a small face and no marks on it"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "rustle", DOTTY,
  "raises a gunmetal magnifier to her top rows, the glass swelling the bold tomato type of her two lit rows while the lamp's pool stops short of the two rows below",
  "proud", "YOUR PENALTY IS SPELLED OUT. ONE ROW ISN'T.", "her paper creases as she leans into the glass and the lens swells the inked type", ""),
 (2, 0, W("clear"), "snap", "the camera",
  "pushes through the magnifier so its gunmetal ring becomes the frame, landing on the bid's header line in the lamp's light",
  "proud", "ALASKA DMV BID · ISSUED DECEMBER 11TH", "the lens ring settles round the frame with a soft overshoot", ""),
 (3, 1, 0.0, "roll", "the bid's own tally printed on the page as a row of digit wheels, inside " + LENS,
  "rolls up through 7,191 and keeps climbing",
  "proud", "UP FROM 7,191 IN 2024", "Dotty's edge lifts a little as the wheels spin", ""),
 (4, 1, W("online"), "ding", "the digit wheels inside the lens",
  "land on 8,939 with an overshoot and a settle",
  "proud", "8,939 ONLINE TESTS IN 2025 · PER THE STATE'S BID", "a puff of paper dust lifts off the wheels as they lock", ""),
 (5, 2, 0.0, "thump", "a squat banknote brick printed with a STATE band, inside the lens on the page",
  "keeps its drawer slot clamped shut while a stack of at-home test sheets grows against its side",
  "smug", "NO COST TO THE STATE", "the stack leans on the brick and the brick doesn't budge", ""),
 (6, 2, 0.75, "swoosh", LENS,
  "drifts down the page past the edge of the lamp's pool, and for a breath a silver cursor blinks once in the black where a third row sits, beside a bare stick leaning in the dark, before the lens travels on down the page",
  "curious", "A WAY TO TEST AT HOME", "the lens rim catches the cursor's blink as a single cold glint", ""),
 (7, 3, 0.0, "clip", "the bid's requirements page drawn in pencil line-art inside the lens, a sketched applicant at a laptop",
  "gets a dotted face-outline frame that clicks shut on the drawing's face, the diagram of what the bid requires",
  "focused", "THE BID REQUIRES · CONTROL IMAGE CAPTURE", "the sketched laptop's screen line brightens on the drawn face", ""),
 (8, 3, W("random"), "pop", "the sketched laptop on the bid's page",
  "pops small drawn photo cards up out of its top like toast, one after another, and they flutter down the page",
  "busy", "RANDOM PHOTOS DURING THE TEST", "the sketched applicant's pencil eyebrows lift at each pop", ""),
 (9, 3, W("compared"), "rattle", "a two-pan scale drawn in the page's line-art",
  "takes the first photo in one pan and the random cards in the other, the pans clacking and settling level",
  "officious", "AUTOMATED FACE MATCHING · VENDOR NOT YET CHOSEN", "the drawn pans sway once and come to rest", ""),
 (11, 4, 0.0, "fold", "Dotty's first row, 1ST CHANGE · WARNING, lit in the lamp's pool and opened up inside the lens",
  "folds a small paper warning note out of its tomato type that lands softly in front of the sketched applicant",
  "polite", "1ST CHANGE · WARNING", "the sketched applicant reads the note and nods", ""),
 (12, 5, 0.0, "bloom", "the warning row's ink",
  "softens and puffs up into a cushion under the sketched applicant, who exhales and sinks into it as Dotty gives a small approving nod",
  "relieved", "1ST FLAG = WARNING", "the cushion settles with a sigh of air", ""),
 (13, 6, 0.0, "swell", "Dotty's second row, 2ND INFRACTION · AUTOMATIC FAIL, inside the lens",
  "gathers its tomato ink into a heavy swelling drop that hangs over the sketched test sheet as Dotty winces",
  "tense", "2ND INFRACTION", "the drop wobbles and stretches as it gains weight", ""),
 (14, 6, W("automatic"), "slam", "the heavy tomato ink drop",
  "slams down as a solid bar across the sketched test sheet, AUTOMATIC FAIL in bold type, and the sketched applicant flinches back from the page",
  "stern", "2ND INFRACTION = AUTOMATIC FAIL", "an ink ring splashes out across the page and Dotty's corner jumps", ""),
 (15, 7, 0.0, "tock", "two measuring sticks staged on a low diagonal across the table",
  "the near stick in the lamp's pool catches the light on its two inked tomato marks, WARNING and AUTOMATIC FAIL, while focus racks back past the pool's edge to the bare slate stick standing in the dark with nothing on it",
  "puzzled", "PENALTY · EVERY STEP MARKED / ACCURACY · ?", "two dry ink taps as the marks catch the light, then a hollow wooden tock as the dark stick comes into focus, then nothing",
  "rehook: silence, then the question over a rack from the inked stick in the light to the bare stick in the dark"),
 (17, 8, 0.0, "page", "the bid's 35 pages",
  "fan out across the whole table as the camera rises up and back, and the magnifier's lens sweeps page after page under the lamp while a counter on the folder tab ticks to 35, and no page lights an accuracy row",
  "deadpan", "35 PAGES", "the pages settle flat with a breath of air", ""),
 (18, 8, W("accuracy"), "shimmer", LENS,
  "slides off the lamp's pool and down into the dark onto Dotty's third row, ACCURACY, set in a recessed dark field with nothing after it but a silver cursor, the cursor the only light on Dotty's face",
  "sheepish", "NO ACCURACY STANDARD IN THE BID", "the cursor blinks and its glow is the only thing lighting Dotty's cheek", ""),
 (19, 9, W("whether"), "tap", "Dotty's fourth row",
  "fades up in the cursor's faint glow, its YES and NO boxes drawn dashed and unticked, and Dotty glances down at it and shrugs",
  "open", "PERSON REVIEWS A FLAG · THE BID DOESN'T SAY", "a soft empty tap sounds on each dashed box", ""),
 (20, 10, 0.0, "clunk", "Dotty's two inked rows",
  "glow bold as the lens pulls back out to the lamp and the pool brightens on them",
  "proud", "WARNING · AUTOMATIC FAIL", "Dotty's paper straightens with pride", ""),
 (21, 11, 0.0, "glass", DOTTY,
  "stands with her ACCURACY row still dark and blinking below the pool's edge, the bare stick in the dark beside it, and raises the magnifier back to her top rows in the exact frame-1 pose",
  "wry", "ACCURACY · BIDS DUE DECEMBER 29TH", "the cursor's blink glints in the magnifier glass as it comes up", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({2: "on-object", 3: "on-object", 4: "on-object", 5: "on-object", 11: "on-object", 14: "on-object", 15: "on-object",
                 17: "on-object", 18: "on-object", 19: "on-object", 20: "on-object"})
CLAIM_MAP = {1: ["c20", "c21", "c22"], 2: ["c1"], 3: ["c10"], 4: ["c9"], 5: ["c37"], 6: ["c1", "c22"], 7: ["c15", "c16"], 8: ["c18"], 9: ["c19", "c1"],
             11: ["c20"], 12: ["c20"], 13: ["c21"], 14: ["c21"], 15: ["c20", "c21"], 17: ["c22", "c42"], 18: ["c22"],
             19: ["c23"], 20: ["c20", "c21"], 21: ["c22", "c2"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "medium", "high", "pendant-cone-table-dotty", "eye-level-immersive", "single-object-void", "push-in-only", "single-organic-hero", "", "", "Very clear",
  "From above, Dotty stands alone in the pendant's hard cone with her two inked rows lit and two rows past the pool's edge in the dark, raises her magnifier, and the camera pushes through it; inside the lens the bid's header, its tally rolling through 7,191 to 8,939 and a STATE brick keeping its drawer shut, then the lens drifts past the pool's edge and a cursor blinks once in the dark"),
 (2, 3, "macro-closeup", "close", "overhead", "inside-lens-requirements-page", "macro-closeup", "hud-instrument-frame", "scroll-data", "structure-as-subject", "map-travel", "travel", "The photos",
  "The lens travels on down the same page to the bid's requirements, drawn in pencil line-art as what the bid requires: a sketched applicant at a laptop, a face frame clicking shut, photo cards popping out like toast and a drawn two-pan scale weighing them, VENDOR NOT YET CHOSEN"),
 (3, 4, "push-detail", "insert", "low", "inside-lens-penalty-rows", "cross-section-cutaway", "stacked-layers", "vertical-descent", "single-organic-hero", "carried-element", "carry", "The penalty",
  "The sketched applicant is carried from the requirements diagram into the world of Dotty's first lit row: a folded warning note, a cushion of softened ink under the applicant, then down to row two where the ink gathers into a heavy drop and slams AUTOMATIC FAIL across the sketched test sheet"),
 (4, 7, "two-up", "wide", "ground", "tabletop-diagonal-sticks-pool-edge", "eye-level-immersive", "stacked-layers", "push-in-only", "instrument-as-subject", "graphic-match", "match",
  "How accurate",
  "Silence, then from table height a low diagonal: the tomato AUTOMATIC FAIL bar rhymes with the top inked mark on a measuring stick in the lamp's pool, and focus racks back past the pool's edge to a bare slate stick standing in the dark"),
 (5, 8, "map-territory", "extreme-wide", "overhead", "fanned-bid-pages-table", "top-down-map", "grid-modular", "vertical-rise", "multiplicity-swarm", "assemble", "build", "The blank row",
  "The signature: the bid's 35 pages fan out across the whole table as the camera rises, the lens sweeping every page under the lamp without finding an accuracy row, then sliding off the pool into the dark onto Dotty's third row, ACCURACY with only a silver cursor lighting her face, and her fourth row fading up with YES and NO dashed and unticked"),
 (6, 10, "alt-vantage", "medium", "high", "pendant-cone-button", "eye-level-immersive", "single-object-void", "radial-emanate", "single-organic-hero", "match-action", "match", "Clear and silent",
  "The lens pull-back from the dark row completes as Dotty's magnifier coming back up: the pool brightens on her two inked rows, the ACCURACY row stays dark and blinking with the bare stick beside it, and she raises the glass to her top rows in the frame-1 pose"),
]

AMBIENT = {1: "kitchen room tone and the pendant's faint electrical hum", 2: "room tone and a pencil-page hush", 3: "room tone",
           4: "silence, then a held room tone", 5: "room tone and a paper hush", 6: "kitchen room tone and the pendant's hum"}
CENTER = {1: "DOTTY at x540 y860 in the lamp's cone", 2: "the drawn scale and laptop at x540 y880 inside the lens ring", 3: "Dotty's lit rows at x540 y840 inside the lens ring",
          4: "the near stick at x420 y980 and the dark stick at x640 y760 on the diagonal", 5: "the fanned pages at x540 y900, then Dotty's third row at x540 y860",
          6: "DOTTY at x540 y860 in the lamp's cone"}
HERO = {
 1: ("Dotty + magnifier + lamp cone + digit wheels + STATE brick", "primary Dotty 60%, secondary the lens and its contents 30%, tertiary the dark rows 10%"),
 2: ("lens ring + line-art applicant + laptop + photo cards + drawn scale", "primary the drawn scale and cards 50%, secondary the sketched applicant 35%, tertiary the lens ring 15%"),
 3: ("Dotty's lit rows + warning note + ink cushion + ink drop + sketched applicant", "primary the rows and the ink 55%, secondary the sketched applicant 30%, tertiary the lens ring 15%"),
 4: ("inked measuring stick + bare slate stick + lamp pool edge", "primary the bare stick in the dark 45%, secondary the inked stick 45%, tertiary the pool edge 10%"),
 5: ("35 fanned pages + lens + Dotty's dark ACCURACY row + cursor + review row", "primary the dark ACCURACY row 55%, secondary the fanned pages 30%, tertiary the review row 15%"),
 6: ("Dotty + inked rows + dark row + bare stick + magnifier", "primary Dotty 60%, secondary the dark row 25%, tertiary the stick 15%"),
}
PARTS = {1: 46, 2: 44, 3: 44, 4: 36, 5: 48, 6: 44}
KICKS = (14,)
CAMERA = {1: "craneDown+dollyThrough", 2: "craneDown", 3: "dollyThrough", 4: "dollyThrough", 5: "riseWith+dollyThrough", 6: "riseWith"}

PALETTE = ("One hard pendant cone in a dark room: umber dark #2A1E16 past the pool, a drawn linen blind #8A7A62, a walnut table #6B4A30, "
           "mustard check on ivory oilcloth #C99A2E on #EDE6D3, Dotty's cream paper #FFFDF4, a gunmetal magnifier #5B6168, tomato type #D9482B only on the penalty, "
           "slate #3E4A57 only on the blank, a silver cursor #E8ECF0 in a recessed field #1C2127")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-18", "slug": "the-blank-row", "title": "The Blank Row",
        "concept": ("On December 11th Alaska's Division of Motor Vehicles issued an invitation to bid (ITB 2027-0200-0183) for an online driver knowledge testing platform. "
                    "The State's bid counts 8,939 online tests in 2025, up from 7,191 in 2024, and the system comes at no cost to the State. The bid requires home applicants' "
                    "Control Image Capture, then random photos during the test, compared automatically to catch a change in who's taking the test. The first change is a warning "
                    "and the applicant is told a second infraction means automatic failure. In its 35 pages the bid sets no accuracy standard for the face matching and doesn't say "
                    "whether a person reviews a flag. Bids are due December 29th and no vendor has been chosen. Drawn as DOTTY, the shelf's paper form with a face, standing in "
                    "one hard pendant cone: the light reaches her two penalty rows and stops short of the rows below, and the camera reads the bid through her own magnifier, "
                    "row by row, until the lens slides past the light onto an ACCURACY row lit only by a blinking cursor. The requirements are drawn on the bid's page as line-art, "
                    "what the bid requires, never a running system. Says automated face matching only, never AI or facial recognition, never new, never inaccurate, "
                    "never that nobody reviews, and the dark row is absence, never concealment."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "push-in-only", "hero_treatment": "single-organic-hero", "layout": "single-object-void",
                        "register": "reading-a-paper-form-through-its-own-magnifier-in-one-lamp-cone", "palette": PALETTE,
                        "camera_strategy": "high-crane-into-a-hand-lens-then-the-lens-as-the-frame-then-table-height-rack-then-overhead-rise",
                        "light_story": "one hard pendant cone that lights only what the bid spells out; everything the bid leaves blank sits past the pool's edge, lit only by a cursor",
                        "metaphor": "the bid as a paper form whose penalty rows sit in the lamp's light and whose accuracy row sits past the light's edge, read through her own magnifier"},
        "signature_shot": 5,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-17 a kraft two-faced price tag in a harbor store window at apricot dusk with violet what-if machinery and a window rim; "
                            "12-16 a blue polar-noon North Slope tundra with one crimson lamp on a desk phone; 12-12 a white snowy harbor dock in manila and orange. "
                            "This film drops the stamp, the dashed tag, the pencil that won't write and the centre seam those films leaned on. The camera is the hero's own "
                            "magnifier: most of the film is read through a circular lens ring, the requirements are pencil line-art on the bid's page, and one hard pendant "
                            "cone in an otherwise dark room carries the thesis (lit means spelled out, dark means left blank). Mustard and ivory oilcloth, umber dark, "
                            "gunmetal, slate and a silver cursor; no indigo, no aqua, no window light, no daylight."),
        "treatment": {"title": "The Blank Row", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "From above, Dotty the paper form alone in a pendant lamp's hard cone on a mustard and ivory oilcloth, already raising a gunmetal magnifier to her two lit tomato rows while her two lower rows sit past the pool's edge in the dark, the headline burned in",
                 "headline": "YOUR PENALTY IS SPELLED OUT. ONE ROW ISN'T.", "name": "Alaska DMV", "motion_by_s": 0.2,
                 "loopback": "The last beat ends with Dotty raising the magnifier back to her top rows in the frame-1 pose, so the loop reads as one motion."},
        "open_loop": {"plant_t": b_at(6), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "swoosh",
                      "what": "The hook says one row isn't spelled out; the lens passes a cursor blinking once in the dark at the pool's edge, reads the penalty rows in the light, and finally slides into the dark onto the ACCURACY row, which the button names as silent on the error"},
        "throughline": {"object": "the bare slate measuring stick", "lands_in_button": "stands in the dark beside the dark ACCURACY row as Dotty returns to the frame-1 pose",
                        "states": [
                            {"at_s": b_at(6), "state": "T0 leans unnoticed in the dark past the pool's edge"},
                            {"at_s": b_at(15), "state": "T1 the focus racks to it standing in the dark behind its inked twin"},
                            {"at_s": b_at(21), "state": "T2 still in the dark beside the blank row while the lit rows glow"}]},
        "reveals": [
            {"t": b_at(17), "type": "scale-pullback", "what": "the camera rises as the bid's 35 pages fan across the whole table and the lens sweeps every one without finding an accuracy row", "hold_s": 0.6},
            {"t": b_at(18), "type": "build-on", "what": "the lens slides off the light into the dark and the ACCURACY row, lit only by its cursor, is the reveal", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.0}, {"line": 5, "offset": 0.0, "level": 0.9}, {"line": 6, "offset": 0.0, "level": 1.05},
            {"at_s": round(b_at(15) - 0.4, 3), "level": 0.0}, {"at_s": round(b_at(17), 3), "level": 0.8},
            {"at_s": round(b_at(18) - 0.5, 3), "level": 0.8}, {"at_s": round(b_at(18) - 0.35, 3), "level": 0.0},
            {"line": 9, "offset": 0.0, "level": 0.6}, {"line": 10, "offset": 0.0, "level": 1.0}, {"line": 11, "offset": 0.0, "level": 0.9},
            {"from_end": 0.25, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(15) - 0.6, 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(18) - 0.35, 3),
            "payoff_at": b_at(18), "button_pattern": "callback", "interrupt_at": b_at(15), "extra_dips": []},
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
