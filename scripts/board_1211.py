#!/usr/bin/env python3
"""2026-12-11 "Page Three": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1211.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1211.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
DOOR = "the cobalt classroom door at PG 3 on the hall's left wall, its transom a pair of eyes, a brass hang tag on linen twine tied to its knob"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "clunk", DOOR,
  "rattles its knob once so the tag swings, in a one-point view straight down a butter-plaster university hall with terrazzo floor, four doors receding on the left wall toward an arch at the far end and the snowy Chugach range in the tall end window, its transom eyes opening",
  "curious", "FACULTY POWER TO EXCLUDE AI", "the coral round AI glyph on the hall bench sits up and waits", ""),
 (25, 0, W("paper"), "shimmer", "the butter plaster around the PG 3 door",
  "ripples like a page edge and resolves into faint printed lines of text across the wall, the hall showing itself as a document",
  "curious", "ON PAPER", "the tag swings through the ripple", ""),
 (2, 0, W("three"), "ping", "the PG 3 page plate over the cobalt door",
  "pings bright and the chalk stripe on the floor under the door flashes, the PG 1, PG 2 and PG 4 plates staying dim",
  "steady", "PAGE 3 OF 4", "the tag swings through the flash", ""),
 (3, 0, W("Engaged"), "whoosh", "the hall",
  "rushes past as the view dollies down its length to the arch at the far end, the four page doors sliding by on the left",
  "curious", "AI ENGAGED", "the bench and the glyph slide out of frame", ""),
 (4, 0, W("proposed"), "clank", "an enamel plate on the arch",
  "drops on two chains and swings to a stop at the top of the arch, a PROPOSED stencil slapping across its corner on the word with a puff of chalk",
  "steady", "UNIVERSITY OF ALASKA · PROPOSED AI PRINCIPLES", "the chains sway and settle", ""),
 (5, 1, 0.0, "door", "the cobalt door's transom",
  "opens like a window and the view drops through it into the classroom behind, seen from straight above: rows of desks, a teacher's split-flap syllabus board on the front wall",
  "curious", "INSIDE PAGE 3 · THE CLASSROOM", "the desks' shadows lie long in lemon window light", ""),
 (6, 1, W("require"), "flip", "the split-flap syllabus board",
  "drops its cards one per spoken verb with a slap each, REQUIRING then ENCOURAGING then LIMITING, dust puffing off the top and a pencil rolling off the front desk",
  "steady", "REQUIRING · ENCOURAGING · LIMITING", "the cards' dust drifts in the light", ""),
 (7, 1, W("exclude"), "clack", "the split-flap syllabus board",
  "lands hard on EXCLUDING and holds there while the desks below sit still",
  "steady", "EXCLUDING", "the board's frame shudders and settles", ""),
 (8, 1, W("within"), "clink", "a brass magnifier",
  "swings down through the open transom onto the threshold over the hall-side knob and its hang tag, and the tag's first printed line lights under the glass",
  "curious", "WITHIN EACH UNIVERSITY'S AI POLICIES", "the tag twists toward the glass", ""),
 (9, 1, W("consistent"), "creak", "the tag's linen twine",
  "pulls taut from the knob to a small SYSTEM-WIDE hook plate screwed to the PG 3 door frame, in frame beside the door, as the tag's second line lights",
  "strained", "CONSISTENT WITH SYSTEM-WIDE PRINCIPLES", "the door's slab tugs a hair toward the hall", ""),
 (10, 2, 0.0, "paper", "a meeting agenda sheet with a punched brass-eyelet corner",
  "slides toward the lens across a green baize seminar table seen low at eye level under cool overcast window light, its header reading the date",
  "steady", "DECEMBER 4TH", "a pen beside it rolls a quarter turn", ""),
 (29, 2, W("UAA"), "thump", "a rubber stamp on the agenda sheet",
  "thumps down and lifts away leaving the header UAA FACULTY SENATE inked on the sheet",
  "steady", "UAA FACULTY SENATE", "the sheet shivers under the stamp", ""),
 (11, 2, W("five"), "flap", "an ink folder on the table",
  "falls open and fans its numbered tabs up toward the lens one after another, 5 of 5 tabs standing, 1 to 5",
  "curious", "5 REVISIONS", "each tab bounces as it rises", ""),
 (12, 2, W("percent"), "ratchet", "a brass dial gauge in the table's foreground",
  "sweeps its needle up and locks about 3 in 4 of the way round, at 76",
  "steady", "76% APPROVE · 33 VOTES", "the needle quivers as it locks", ""),
 (13, 3, 0.0, "swoosh", "one tab of the folder, marked with an up arrow",
  "lifts off the table and flies up out of frame into the hall, where it pins itself to the wall beside the PG 3 door",
  "eager", "ONE OF 5 REVISIONS", "the cobalt door's transom eyes widen at the tab", ""),
 (14, 3, W("move"), "slide", "the cobalt door",
  "rocks back and glides off its frame down the hall toward the arch and the snowy Chugach in the end window, shrinking with distance, while its tag slides back along the twine to the SYSTEM-WIDE hook on the empty PG 3 frame, the twine paying out from the knob",
  "eager", "THE ASK · MOVE IT UP", "the glyph on the bench turns to watch it go", ""),
 (15, 3, W("opening"), "ding", "the arch at the far end",
  "lights a plate over an empty lit niche ahead of PG 1 where the door is heading",
  "steady", "OPENING PRINCIPLES · STATEMENT OF INTENT", "the niche glows warmer", ""),
 (16, 3, W("drop"), "snap", "a pair of coral-handled scissors",
  "swing out of the pinned tab and snip the taut twine on the door's side of the tag",
  "steady", "DROP THE CONDITION", "the twine's cut end flicks", ""),
 (17, 3, W("condition"), "clink", "the brass hang tag",
  "drops off the hook and bounces on the PG 3 floor stripe, its cut twine curling slack, while far down the hall the cobalt door settles into the glowing niche under the arch with a flash of its transom and the glyph turns to read the arch",
  "steady", "MOVE IT UP · DROP THE CONDITION", "the tag spins to a stop on its edge",
  "rehook: the snip and the glide, the faculty power leaves page 3 and its condition behind and settles in the niche under the opening principles"),
 (18, 4, 0.0, "rush", "the view",
  "pulls straight up and out of the hall until the whole corridor is an architect's ink drawing pinned flat on a drafting table, the cobalt door the only solid object standing on the sheet and casting a shadow",
  "uneasy", "STILL A DRAWING", "the drawing's pushpins catch the light", ""),
 (19, 4, W("not"), "scribble", "the drawing's title block",
  "snaps its last line NOT A POLICY into ink in the sheet's corner under THIS STATEMENT IS, which inked in a moment before",
  "steady", "\"THIS STATEMENT IS NOT A POLICY\" · AI ENGAGED", "the ink dries matte", ""),
 (20, 4, W("shift"), "pencil", "a red pencil on the drafting table",
  "rolls over and circles the solid door on the sheet in one loop",
  "curious", "MAY SHIFT EMPHASIS", "the door looks up at the red circle", ""),
 (21, 5, 0.0, "swell", "the drawing",
  "folds back up into the solid hall, ink lines filling with plaster and terrazzo and the snowy Chugach coming back into the end window, the cobalt door back in its PG 3 frame with its tag and twine intact, the request not yet decided",
  "steady", "THE BOARD OF REGENTS", "the sun patches return to the floor", ""),
 (22, 5, W("February"), "clank", "an enamel plate",
  "clacks onto the arch under the principles plate and swings to a stop",
  "steady", "REGENTS VOTE · FEBRUARY", "the plate's chain rattles", ""),
 (23, 5, W("three"), "clink", "the cobalt door at PG 3",
  "swings its tag on the knob as its PG 3 plate lifts bright on the word",
  "curious", "PAGE 3", "the tag's twine sways", ""),
 (24, 5, W("or"), "squeak", "a chalk outline of the door",
  "draws itself in the empty lit niche under the swinging OPENING PRINCIPLES plate, while the real door's transom eyes and the glyph on the bench both turn from PG 3 to the front",
  "curious", "OR THE FRONT", "chalk dust drifts off the outline", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({4: "on-object", 26: "on-object", 6: "on-object", 27: "on-object", 28: "on-object", 7: "on-object", 8: "on-object", 9: "on-object", 15: "on-object", 19: "on-object", 22: "on-object", 29: "on-object"})
CLAIM_MAP = {1: ["c23"], 25: ["narration"], 2: ["c6", "c23"], 3: ["c6"], 4: ["c1"], 5: ["c23"], 6: ["c23"], 7: ["c23"], 8: ["c23"], 9: ["c23"],
             10: ["c1"], 29: ["c1"], 11: ["c10"], 12: ["c2"], 13: ["c10", "c11"], 14: ["c12"], 15: ["c12"], 16: ["c12"], 17: ["c12"],
             18: ["c24"], 19: ["c24"], 20: ["narration"], 21: ["c9"], 22: ["c9"], 23: ["narration"], 24: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "eye", "one-point-university-hall", "one-point-vanishing", "vanishing-point-corridor", "z-depth-push", "single-organic-hero", "", "", "Page three of four",
  "A one-point view straight down a butter-plaster university hall with terrazzo floor and teal-ink lockers in low lemon winter sun, the snowy Chugach in a tall window at the hall's far right end: four doors recede on the left wall, PG 1 nearest the far arch; the cobalt door at PG 3 rattles its knob and its brass tag swings; its PG 3 plate pings; the view dollies down the hall to the arch, where a plate drops reading UNIVERSITY OF ALASKA and a PROPOSED stencil slaps on"),
 (2, 1, "macro-closeup", "close", "overhead", "classroom-overhead-syllabus", "top-down-map", "grid-modular", "vertical-descent", "data-as-subject", "match-cut", "match", "Inside the classroom",
  "Through the cobalt door's transom into the classroom from straight above, drawn as a plan with its walls folded out: rows of desks, a split-flap syllabus board dropping its cards one verb at a time and holding on EXCLUDING, and the door folded out at the bottom showing its hall face, where a brass magnifier reads the hang tag on the knob and its twine pulls taut to a SYSTEM-WIDE hook plate on the door frame"),
 (3, 2, "data-panel", "medium", "low", "seminar-table-eye-level", "eye-level-immersive", "stacked-layers", "radial-sweep", "data-as-subject", "graphic-match", "travel", "The vote",
  "A green baize seminar table seen low at eye level under cool overcast light, entered on a graphic match from the brass tag's eyelet to the agenda sheet's punched corner: the sheet slides toward the lens with its December date, a stamp inks its header, an ink folder fans five numbered tabs up toward the lens and a brass dial gauge in the foreground sweeps to 76 under 33 VOTES"),
 (4, 3, "subject-portrait", "wide", "eye", "one-point-hall-glide", "one-point-vanishing", "vanishing-point-corridor", "z-depth-glide", "single-organic-hero", "carried-element", "carry", "Move it up",
  "The signature shot: tab 2 flies up from the table into the one-point hall, the snowy Chugach in the end window, and pins on the PG 3 frame; the cobalt door rocks and glides away down the hall toward the arch, its twine stretched taut back to a hook on the empty frame; the OPENING PRINCIPLES plate lights over an empty niche; coral scissors open from the tab and snip on the door's side, the tag drops from the hook and bounces on the PG 3 stripe, and far down the hall the door settles in the glowing niche with a transom flash; the camera holds at PG 3 and racks focus to the niche"),
 (5, 4, "alt-vantage", "extreme-wide", "overhead", "drafting-table-reveal", "orbital-aerial", "centered-hero-lowerthird", "vertical-rise", "single-organic-hero", "pull-out", "carry", "Still a drawing",
  "The scale reveal: the view pulls up and out until the whole hall is an architect's ink drawing pinned on a drafting table with the cobalt door the only solid object on it; the title block inks in, THIS STATEMENT IS NOT A POLICY, and a red pencil circles the door"),
 (6, 5, "wide-establish", "insert", "eye", "one-point-hall-two-doors", "one-point-vanishing", "vanishing-point-corridor", "z-depth-pull", "single-organic-hero", "morph", "carry", "Page three, or the front",
  "The drawing folds back into the solid hall with the snowy Chugach in its end window and the cobalt door back in its PG 3 frame, tag intact: a REGENTS VOTE plate clacks onto the arch at February, the door's plate lifts on 'page three', and on 'or the front' a chalk outline of the door draws itself in the empty niche under the swinging OPENING PRINCIPLES plate while the door and the glyph look from one to the other"),
]

AMBIENT = {1: "a quiet university hall after class, a radiator tick", 2: "a quiet classroom, a wall clock", 3: "a small seminar room's tone, paper on wood",
           4: "a quiet hall, a rail glide", 5: "a drafting room's quiet, paper settling", 6: "a quiet university hall, a radiator tick"}
CENTER = {1: "the PG 3 door at x380 y1050", 2: "the syllabus board and tag at x540 y980", 3: "the folder and gauge at x540 y960", 4: "the gliding door at x520 y980",
          5: "the solid door on the sheet at x540 y1000", 6: "the niche and the PG 3 frame at x540 y1000"}
HERO = {
 1: ("cobalt door + brass tag + page plates + arch + glyph", "primary the PG 3 door 45%, secondary the arch 30%, tertiary the hall and glyph 25%"),
 2: ("split-flap syllabus board + desks + magnifier + tag and twine", "primary the board 45%, secondary the tag and magnifier 35%, tertiary the desks 20%"),
 3: ("agenda sheet + ink folder with five tabs + dial gauge", "primary the gauge and tabs 50%, secondary the folder 30%, tertiary the table 20%"),
 4: ("cobalt door gliding + scissors + tag + arch + niche", "primary the door 50%, secondary the scissors and tag 30%, tertiary the hall 20%"),
 5: ("drafting table + ink drawing + solid cobalt door + title block + red pencil", "primary the solid door 45%, secondary the title block 30%, tertiary the table 25%"),
 6: ("solid door + ghost door + regents plate + glyph", "primary the two doors 55%, secondary the plate 25%, tertiary the glyph 20%"),
}
PARTS = {1: 46, 2: 44, 3: 42, 4: 46, 5: 44, 6: 42}
KICKS = (18,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "dollyThrough", 4: "static:locked at PG 3 so the door's glide is the only depth motion", 5: "riseWith", 6: "craneDown"}

PALETTE = ("University hall, December afternoon: butter plaster #EADFC2 shade #CDBF9C, terrazzo #D9D2C4 flecked #8E8778, oak wainscot #9A6A3E, "
           "teal-ink lockers #2F5560, cobalt door #2F57B8 shade #1F3C82, brass #C9A24A, linen twine #D9CBB0, lemon sun #FFF0B8, end-window lavender #A9B4C6, "
           "birch table #E8DCC0 under overcast #C9D3DA, drafting paper #F3F0E6 with ink #232838, vermilion pencil #D23A2A, glyph #FF5C4D")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-11", "slug": "page-three", "title": "Page Three",
        "concept": ("On December 4th the UAA Faculty Senate passed a resolution asking for five revisions to AI Engaged, the University of Alaska's proposed AI principles (76 percent approve of 33 votes; regents are set to vote in February). "
                    "AI Engaged already says, on page 3, that faculty may require, encourage, limit or exclude AI, within each university's AI policies and consistent with system-wide principles. One revision asks to move that faculty power into the Statement of Intent and Guiding Principles and drop the conditional phrasing. "
                    "AI Engaged calls itself not a policy, so the move may shift emphasis more than who decides. "
                    "Drawn as a one-point view down a university hall whose four doors are the document's four pages, the opening principles an arch at the far end: the cobalt door at PG 3 is the faculty power, the condition a brass tag on linen twine tied to its knob. Through its transom, the classroom where the power applies; on a seminar table, the vote; then the door glides down the hall, scissors snip the twine and the door settles in an empty niche under the arch. The view pulls out to show the hall is still an architect's drawing titled NOT A POLICY, and the button shows the door still at PG 3 with its tag and a chalk outline of it in the niche at the front, the choice still open. "
                    "No person drawn or named, no tabled resolution, no Claude draft beat, no derived vote counts, no approval stamp, and the AI glyph never gets a verdict."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "one-point-vanishing", "motion_vector": "z-depth-push", "hero_treatment": "single-organic-hero", "layout": "vanishing-point-corridor",
                        "register": "document-as-building-one-point-hall", "palette": PALETTE, "camera_strategy": "dolly-down-the-axis",
                        "light_story": "a warm lemon winter sun through windows in the unseen near wall laying three bright parallelogram patches on the door wall and terrazzo, the warm tube lights taking over in the fair case",
                        "metaphor": "a document as a building, its pages as doors down a hall, a condition as a tag tied to the knob, the opening principles as the arch at the end, and the whole building revealed as a drawing"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-09 a dark lit theatre stage in walnut, canary and teal with a soft legal pad hero, close and overhead; 12-08 a rain harbor channel at water level in umber and pewter, a lateral glide along moored hulls; 12-07 a plum and apricot dusk rooftop. "
                            "This film is a bright butter-and-terrazzo university interior with a single cobalt door, shot one-point down the hall's axis so the move is a glide in depth, with an overhead classroom, a top-down seminar table and a drafting-table pull-out. "
                            "Honest overlaps: the 10-05 film used the ClassroomDoor asset and a corridor about UA AI rules (that film was side-on seafoam and plum with many doors as courses; here one cobalt door is one sentence on one page, the hall is shot in depth, and the doors are pages); 12-09 had a lectern stage and a tear calendar (none here)."),
        "treatment": {"title": "Page Three", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A one-point view down a butter-plaster university hall in low lemon sun, four doors receding on the left wall to an arch at the far end, the cobalt third door rattling its knob so a brass tag swings, its transom eyes opening, the AI glyph on the bench sitting up, the headline burned in",
                 "headline": "WHERE THE RIGHT TO SAY NO SITS", "motion_by_s": 0.4,
                 "loopback": "Frame 1 is the door at PG 3 with its tag; the last shot returns the door to PG 3 with its tag and draws a chalk outline of it in the niche at the front, the same hall from the same vantage."},
        "open_loop": {"plant_t": round(b_at(1) + 0.4, 3), "pay_t": b_at(23), "plant_glow_s": 0.5, "plant_sfx": "clunk",
                      "what": "Page three, or the front? Planted on the cobalt door at PG 3 with its tag; the request moves it to the front, and the button lays both places side by side for the regents' February vote"},
        "throughline": {"object": "the brass hang tag", "lands_in_button": "back on the knob of the cobalt door at PG 3, the request undecided",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 swinging on the knob of the PG 3 door"},
                            {"at_s": b_at(9), "state": "T1 read under the magnifier, its twine taut to the SYSTEM-WIDE plate"},
                            {"at_s": b_at(17), "state": "T2 snipped in the proposal, bouncing on the PG 3 stripe"}, {"at_s": b_at(21), "state": "T3 back on the knob when the drawing folds back, the vote still ahead"}]},
        "reveals": [
            {"t": b_at(18), "type": "scale-pullback", "what": "the view pulls up and out until the whole hall is an architect's drawing on a drafting table, the door the only solid object", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.9}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.1}, {"line": 4, "offset": 0.0, "level": 0.85}, {"line": 5, "offset": 0.0, "level": 0.95},
            {"at_s": round(b_at(23) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(23) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(23) - 0.5, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(23) - 0.5, 3),
            "payoff_at": b_at(23), "button_pattern": "callback", "interrupt_at": b_at(18), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1211Ids.ts").write_text(
        "// GENERATED by scripts/board_1211.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
