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
  "raises a gunmetal magnifier to her top rows, the glass swelling the bold tomato type of her two lit rows, while her third row sits past the pool's edge as a dark bar with no readable type and her fourth row sits dimly in the cone's penumbra tail, its type too faint to read",
  "proud", "YOUR PENALTY IS SPELLED OUT. ONE ROW ISN'T.", "her paper creases as she leans into the glass and the lens swells the inked type", ""),
 (2, 0, W("bid"), "snap", "the camera",
  "pushes through the magnifier so its gunmetal ring becomes the frame, landing on the bid's header line on a cover sheet lying inside the lamp's pool, the ring's lower arc resting on the pool's dark edge",
  "proud", "ALASKA DMV BID · ISSUED DECEMBER 11TH", "the lens ring settles round the frame with a soft overshoot", ""),
 (3, 1, 0.0, "click", "the bid's own tally printed on the cover sheet as a row of digit wheels, inside " + LENS,
  "drop in already reading 8,939, the bid's figure, and lock with an overshoot and a settle as it's spoken, while the ring's lower arc keeps the pool's dark edge in frame",
  "proud", "8,939 ONLINE TESTS IN 2025 · PER THE STATE'S BID", "a puff of paper dust lifts off the wheels as they lock", ""),
 (4, 1, W("online"), "ding", "the digit wheels inside the lens",
  "take a mustard IN 2025 tab that snaps up under them, and the bid's 2024 figure arrives as a labelled second line",
  "proud", "UP FROM 7,191 IN 2024 · PER THE STATE'S BID", "the wheels bob once as the tab lands", ""),
 (5, 2, 0.0, "thump", "a squat banknote brick printed with a STATE band, inside the lens on the cover sheet",
  "keeps its drawer slot shut while a stack of at-home test sheets grows against its side",
  "steady", "A WAY TO TEST AT HOME · NO COST TO THE STATE", "the stack leans on the brick and the brick doesn't budge", ""),
 (6, 2, 0.6, "tick", LENS,
  "slips sideways off the cover sheet's edge onto Dotty's dark lower rows for one blink, where a silver cursor blinks once in the black beside a bare slate stick leaning in the dark, then snaps back into the light",
  "curious", "PAST THE LAMP'S EDGE", "one faint dry cursor tick on the blink, and the lens rim catches it as a single cold glint", ""),
 (7, 3, 0.0, "clip", "page 13 of the bid, a graph-ruled sheet in pencil line-art that snaps up through the lens over the cover sheet, a sketched applicant at a laptop",
  "gets a dotted face-outline frame that clicks shut on the drawing's face, the diagram of what the bid requires",
  "focused", "THE BID REQUIRES · CONTROL IMAGE CAPTURE", "the sketched laptop's screen line brightens on the drawn face", ""),
 (8, 3, W("random"), "pop", "the sketched laptop on the bid's page",
  "pops small drawn photo cards up out of its top like toast, one after another, and they flutter down the page",
  "busy", "RANDOM PHOTOS DURING THE TEST", "the sketched applicant's pencil eyebrows lift at each pop", ""),
 (9, 3, W("automatically"), "chime", "a two-pan scale drawn in the page's line-art",
  "takes the first photo in one pan and the random cards in the other, the pans clacking and settling level",
  "officious", "AUTOMATED FACE MATCHING · VENDOR NOT YET CHOSEN", "the drawn pans sway once and come to rest", ""),
 (10, 3, W("change"), "swing", "one random card in the drawn scale's pan",
  "redraws its sketched face line by line as a different sketched face, and its pan dips so the pans tilt off level, the bid's own requirement drawn as line-art",
  "alert", "A CHANGE IN WHO'S TAKING THE TEST", "the drawn beam swings off level with a soft swish and the pencil lines settle", ""),
 (11, 4, 0.0, "pop", "Dotty's first row, 1ST FLAG · WARNING, lit in the lamp's pool and opened up inside the lens",
  "folds a small paper warning note out of its tomato type that lands softly in front of the sketched applicant",
  "polite", "1ST FLAG · WARNING", "the sketched applicant reads the note and nods", ""),
 (12, 5, W("fair"), "hush", "the warning row's ink",
  "softens and puffs up into a cushion under the sketched applicant, who exhales and sinks into it as the row's tomato ink dips in a small approving nod",
  "relieved", "1ST FLAG = WARNING", "the cushion settles with a sigh of air", ""),
 (13, 6, 0.0, "swell", "Dotty's second row, 2ND INFRACTION · AUTOMATIC FAIL, inside the lens",
  "gathers its tomato ink into a heavy swelling drop that hangs over the sketched test sheet as the row's ink tightens",
  "tense", "2ND INFRACTION", "the drop wobbles and stretches as it gains weight", ""),
 (14, 6, W("automatic"), "slam", "the heavy tomato ink drop",
  "slams down as a solid bar across the sketched test sheet, AUTOMATIC FAIL in bold type, and the sketched applicant leans in and reads the bar",
  "stern", "YOU'RE TOLD · 2ND INFRACTION = AUTOMATIC FAIL", "an ink ring splashes out across the page", ""),
 (15, 7, 0.0, "pop", "two measuring sticks staged on a low diagonal across the table",
  "with the camera locked, two dry ink taps at +0.15 s and +0.45 s light the near stick's two tomato marks, WARNING and AUTOMATIC FAIL, in the lamp's pool, focus racks from +0.95 s to +1.95 s back past the pool's edge to the bare slate stick standing in the penumbra tail with a 2 px silver edge kick and nothing on it, and a hollow pop lands on 'matching'; then a slow creep toward the bare stick carries the held question to the cut",
  "puzzled", "PENALTY · EVERY STEP MARKED / ACCURACY · ?", "two dry ink taps as the marks catch the light, then a hollow pop as the bare stick comes into focus",
  "rehook: silence, then the question over a rack from the inked stick in the light to the bare stick in the dark"),
 (17, 8, 0.0, "flutter", "the bid's 35 pages",
  "fan out in a tight radial arc inside the lamp's pool as the camera rises up and back overhead, Dotty standing at the fan's head just past the pool's edge, and her magnifier focuses the lamp into a hot caustic spot that travels page to page while a counter on the folder tab ticks to 35, and no page lights an accuracy row",
  "deadpan", "35 PAGES", "the riffle slows to a stop as the pages settle flat, a soft tab tick on each counter step", ""),
 (18, 8, W("accuracy"), "tick", "Dotty",
  "bends her top edge down over the magnifier as it comes to rest on her own third row, ACCURACY, a recessed dark field with nothing after it but a silver cursor, and the cursor lights her face from below through the glass, the camera still overhead",
  "plain", "35 PAGES · NO ACCURACY STANDARD IN THE BID", "the magnifier rim drags off the pool's felt edge, then one dry cursor tick in the silence, the same tick as the plant, and its glow is the only light on her cheek", ""),
 (19, 9, W("person"), "knock", "Dotty's fourth row",
  "lifts out of the penumbra into the cursor's faint glow, its YES and NO drawn as two recessed #1C2127 wells with no tick, and Dotty looks from YES to NO and back, still",
  "open", "PERSON REVIEWS A FLAG · THE BID DOESN'T SAY", "a soft hollow knock on each well", ""),
 (20, 10, 0.0, "hum", "Dotty's two inked rows",
  "glow bold as the camera pulls back out to the lamp and the pendant's filament swells, brightening the pool on them",
  "proud", "WARNING · AUTOMATIC FAIL", "Dotty's paper straightens with pride", ""),
 (21, 11, 0.0, "shimmer", DOTTY,
  "stands with her ACCURACY row still dark below the pool's edge, the bare stick beside it, the date set on the blank row beside the cursor, and raises the magnifier back to her top rows in the exact frame-1 pose, the cursor's blink the last event before the tail",
  "wry", "BIDS DUE DECEMBER 29TH", "the cursor's blink glints in the magnifier glass as it comes up", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({2: "on-object", 3: "on-object", 4: "on-object", 5: "on-object", 10: "on-object", 11: "on-object", 14: "on-object", 15: "on-object",
                 17: "on-object", 18: "on-object", 19: "on-object", 20: "on-object", 21: "on-object"})
CLAIM_MAP = {1: ["c20", "c21", "c22"], 2: ["c1"], 3: ["c10"], 4: ["c9"], 5: ["c36", "c37"], 6: ["narration"], 7: ["c15", "c16"], 8: ["c18"], 9: ["c19", "c1"],
             10: ["c19"], 11: ["c20"], 12: ["c20"], 13: ["c21"], 14: ["c21"], 15: ["c20", "c21"], 17: ["c22", "c42"], 18: ["c22"],
             19: ["c23"], 20: ["c20", "c21"], 21: ["c22", "c2"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "medium", "high", "pendant-cone-table-dotty", "eye-level-immersive", "single-object-void", "push-in-only", "single-organic-hero", "", "", "Very clear",
  "From above, Dotty stands alone in the pendant's hard cone with her two inked rows lit, her third row a dark bar past the pool's edge and her fourth dim in the penumbra, raises her magnifier, and the camera cranes down and pushes through the glass"),
 (2, 1, "data-panel", "close", "overhead", "inside-lens-cover-sheet", "macro-closeup", "hud-instrument-frame", "scroll-data", "data-as-subject", "push-in", "travel", "The count",
  "Inside the lens on the bid's cover sheet in the pool, the ring's lower arc resting on the dark edge: the tally rolls through 7,191 to 8,939 and a steady STATE brick keeps its drawer shut beside a growing stack of at-home sheets, then the lens slips sideways onto Dotty's dark rows for one cursor blink and snaps back"),
 (3, 3, "macro-closeup", "close", "high", "inside-lens-requirements-page", "exploded-diagram", "grid-modular", "assemble-build", "structure-as-subject", "mask-wipe", "travel", "The photos",
  "Hard page turn: page 13, a graph-ruled sheet in pencil line-art, snaps up through the lens over the cover sheet. What the bid requires is drawn as a diagram: a sketched applicant at a laptop, a face frame clicking shut, photo cards popping out like toast, a drawn two-pan scale, then one card's face redrawn as a different face and the pans tilting off level, VENDOR NOT YET CHOSEN"),
 (4, 4, "push-detail", "insert", "low", "inside-lens-penalty-rows", "cross-section-cutaway", "stacked-layers", "vertical-descent", "single-organic-hero", "carried-element", "carry", "The penalty",
  "The sketched applicant is carried from the requirements diagram into the world of Dotty's first lit row: a folded warning note, a cushion of softened ink under the applicant, then down to row two where the ink gathers into a heavy drop and slams AUTOMATIC FAIL across the sketched test sheet, YOU'RE TOLD, and the applicant reads it"),
 (5, 7, "two-up", "wide", "ground", "tabletop-diagonal-sticks-pool-edge", "eye-level-immersive", "stacked-layers", "push-in-only", "instrument-as-subject", "graphic-match", "match",
  "How accurate",
  "Silence, then from table height a low diagonal with the camera locked: the tomato AUTOMATIC FAIL bar rhymes with the top inked mark on a measuring stick in the lamp's pool, and focus racks back past the pool's edge to a bare slate stick in the penumbra, then a slow creep toward it"),
 (6, 8, "map-territory", "extreme-wide", "overhead", "fanned-bid-pages-table", "top-down-map", "grid-modular", "vertical-rise", "multiplicity-swarm", "assemble", "build", "The blank row",
  "The signature, camera overhead the whole shot: the bid's 35 pages fan in a tight arc inside the pool as the camera rises, the magnifier's caustic spot travels page to page without finding an accuracy row, the rim drags off the pool into the dark, and Dotty, standing at the fan's head, bends into the ring over her own third row, ACCURACY, the cursor lighting her face from below; her fourth row lifts out of the penumbra with YES and NO as two empty wells"),
 (7, 10, "alt-vantage", "medium", "high", "pendant-cone-button", "eye-level-immersive", "single-object-void", "radial-emanate", "single-organic-hero", "match-action", "match", "Clear and silent",
  "The pull-back completes as Dotty's magnifier coming back up: the filament swells and the pool brightens on her two inked rows, the ACCURACY row stays dark with the date beside its cursor and the bare stick beside it, and she raises the glass to her top rows in the frame-1 pose"),
]

AMBIENT = {1: "kitchen room tone and the pendant's faint electrical hum", 2: "room tone and a paper hush", 3: "room tone and a pencil-page hush", 4: "room tone",
           5: "silence, then a held room tone", 6: "room tone and a paper hush", 7: "kitchen room tone and the pendant's hum"}
CENTER = {1: "DOTTY at x540 y860 in the lamp's cone", 2: "the digit wheels and STATE brick at x540 y880 inside the lens ring", 3: "the drawn scale and laptop at x540 y880 inside the lens ring",
          4: "Dotty's lit rows at x540 y840 inside the lens ring",
          5: "the near stick at x420 y980 and the dark stick at x640 y760 on the diagonal", 6: "the fanned pages at x540 y900, then Dotty's third row at x540 y860",
          7: "DOTTY at x540 y860 in the lamp's cone"}
HERO = {
 1: ("Dotty + magnifier + lamp cone + dark rows", "primary Dotty 65%, secondary the magnifier 25%, tertiary the dark rows 10%"),
 2: ("lens ring + cover sheet + digit wheels + STATE brick + sheet stack + cursor blink", "primary the wheels and brick 55%, secondary the lens ring 30%, tertiary the dark edge and cursor 15%"),
 3: ("lens ring + graph-ruled page + line-art applicant + laptop + photo cards + drawn scale", "primary the drawn scale and cards 50%, secondary the sketched applicant 35%, tertiary the lens ring 15%"),
 4: ("Dotty's lit rows + warning note + ink cushion + ink drop + sketched applicant", "primary the rows and the ink 55%, secondary the sketched applicant 30%, tertiary the lens ring 15%"),
 5: ("inked measuring stick + bare slate stick + lamp pool edge", "primary the bare stick in the dark 45%, secondary the inked stick 45%, tertiary the pool edge 10%"),
 6: ("35 fanned pages + magnifier caustic + Dotty bent into the ring + dark ACCURACY row + cursor + review wells", "primary the dark ACCURACY row and Dotty's lit face 55%, secondary the fanned pages 30%, tertiary the review row 15%"),
 7: ("Dotty + inked rows + dark row + bare stick + magnifier", "primary Dotty 60%, secondary the dark row 25%, tertiary the stick 15%"),
}
PARTS = {1: 40, 2: 40, 3: 44, 4: 44, 5: 36, 6: 48, 7: 44}
KICKS = (14,)
CAMERA = {1: "craneDown+dollyThrough", 2: "dollyThrough", 3: "craneDown", 4: "dollyThrough", 5: "dollyThrough", 6: "riseWith", 7: "riseWith"}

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
        "signature_shot": 6,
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
        "open_loop": {"plant_t": b_at(6), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "tick",
                      "what": "The hook says one row isn't spelled out; the lens slips off the cover sheet for one cursor blink in the dark past the pool's edge, reads the penalty rows in the light, and finally slides into the dark onto the ACCURACY row, which the button names as silent on accuracy"},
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
    # round 1 flow: the rehook's tock lands where the rack to the bare stick ends (S5 rack = t0+28 to t0+58 frames)
    for bt in board["beats"]:
        if bt["id"] == ids.get(15, 15):
            bt["sfx_offset_frames"] = 56
            bt["sfx_offset_reason"] = "the hollow pop lands as the focus rack settles on the bare slate stick, 1.87 s after the cut"
    
    (ROOT / "video-engine" / "src" / "Ep1218Ids.ts").write_text(
        "// GENERATED by scripts/board_1218.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
