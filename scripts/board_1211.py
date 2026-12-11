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
DOOR = "the plum classroom door at the PG 3 slot, its transom a pair of eyes, a brass hang tag on a red-orange string tied to its knob"
GLYPH = "the coral round AI glyph on the hall bench, a VISITOR badge on it and an ask mark over its head"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "thunk", DOOR,
  "glows in a low apricot sun shaft three doors down a side-on seafoam school corridor whose clerestory windows frame the snowy Chugach range, four doors in a row with page plates PG 1 to PG 4 over their frames, its knob tag swinging, its transom eyes opening",
  "proud", "PAGE 3 OF 4", "the coral glyph on the bench leans to look", ""),
 (2, 0, W("paper"), "whoosh", "the corridor",
  "trucks left past the PG 2 and PG 1 doors to the front of the hall, chalk floor stripes counting off under each door, and an arch over the PG 1 slot swings down on two chains",
  "curious", "AI ENGAGED · 4 PAGES", "the arch's chains sway and settle", ""),
 (3, 0, W("University"), "clack", "the arch over the front slot",
  "drops a second enamel plate under its first with a clack, a PROPOSED stencil across one corner",
  "steady", "UNIVERSITY OF ALASKA · PROPOSED AI PRINCIPLES", "the plates swing once on their chains", ""),
 (4, 1, 0.0, "flip", "the door's enamel sign at eye height",
  "split-flaps through REQUIRING then ENCOURAGING then LIMITING, the glyph's mark on the bench flicking tick, tick, half circle with each word",
  "eager", "REQUIRING, ENCOURAGING, LIMITING, OR EXCLUDING IT", "the door's transom eyes follow each flap", ""),
 (5, 1, W("exclude"), "tick", "the door's sign",
  "lands on EXCLUDING with a hard clack and the door's transom eyes narrow proudly while the glyph on the bench flinches back",
  "proud", "PAGE 3 · EXCLUDING", "the glyph's ask mark wobbles", ""),
 (6, 1, W("within"), "clink", "a brass magnifier",
  "swings down on a cord to the knob tag and the tag's first printed line lights under the glass",
  "curious", "WITHIN EACH UNIVERSITY'S AI POLICIES", "the tag twists on its string toward the glass", ""),
 (7, 1, W("consistent"), "swish", "the knob tag's second line",
  "lights under the magnifier and the red-orange string pulls taut from the knob, tugging the door's slab a hair",
  "strained", "CONSISTENT WITH SYSTEM-WIDE PRINCIPLES", "the door's transom eyes glance down at the string", ""),
 (8, 2, 0.0, "tear", "a tear calendar on a cedar stage beside a cream lectern",
  "sheds pages and stops on DECEMBER 4TH as a spruce curtain sways behind the lectern",
  "steady", "UAA FACULTY SENATE · DECEMBER 4TH", "the lectern's reading lamp clicks on", ""),
 (9, 2, W("five"), "flip", "an ink folder on the lectern",
  "falls open and fans five numbered tabs up out of its edge one after another, 1 to 5",
  "curious", "5 REVISIONS", "the tabs bounce as each one rises", ""),
 (10, 2, W("seventy-six"), "pop", "four cream voting paddles at the stage lip",
  "rise on ink handles with a stagger, three of the four up and the fourth staying down, 3 of 4 paddles raised",
  "eager", "33 VOTES · 76% APPROVE", "the raised paddles wobble as they settle", ""),
 (11, 3, 0.0, "swoosh", "tab 2 of the folder",
  "pulls free of the lectern and flies into the corridor and pins itself to the wall beside the PG 3 door",
  "eager", "THE OPT-OUT · PAGE 3", "the door's transom eyes widen at the tab", ""),
 (12, 3, W("opening"), "slide", "the plum door",
  "rocks back on its frame and glides left along the wall on a rail through three sun shafts toward the arch, its knob tag streaming behind it on the string",
  "eager", "MOVE IT UP", "the glyph on the bench turns to follow", ""),
 (13, 3, W("condition"), "snap", "a pair of coral-handled scissors",
  "snips the red-orange string as the door passes and the tag drops and bounces on the PG 3 floor stripe while the door settles under the arch in the front slot and the glyph's ask mark flips to a teal tick",
  "relieved", "MOVE IT UP · DROP THE CONDITION", "the door blinks once under the arch",
  "rehook: the snip and the slide, the faculty power leaves page 3 and its condition and settles in the front slot under the principles"),
 (16, 4, 0.0, "stamp", "a rubber stamp robot",
  "rolls under the arch and stamps the arch's plate hard, and the ink comes out pale, a light square stamp across the plate",
  "steady", "\"THIS STATEMENT IS NOT A POLICY\" · AI ENGAGED", "the stamp robot peers at its own pad", ""),
 (17, 4, W("move"), "hum", "the corridor walls",
  "drain from seafoam to blueprint blue left to right until the doors, lockers and arch are dotted chalk lines, the plum door the only solid thing standing on a drawing",
  "uneasy", "EMPHASIS, OR WHO DECIDES", "the door looks down at the dotted floor and pats its frame", ""),
 (18, 5, 0.0, "tear", "a tear calendar on the locker band",
  "sheds pages in a sun shaft and stops on FEBRUARY as the walls fill back to seafoam",
  "steady", "REGENTS VOTE · FEBRUARY", "the glyph sits back down on the bench", ""),
 (19, 5, W("Page"), "tap", "the plum door",
  "stays solid in the front slot under the arch while a dashed ghost of it slides back along the wall and lands at PG 3 over the dropped tag, the real door's transom eyes flicking between the two",
  "curious", "PAGE 3 · OR THE FRONT", "the ghost door shimmers", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 2: "lower-third", 3: "on-object", 8: "lower-third", 9: "lower-third", 10: "lower-third", 11: "lower-third",
                 12: "lower-third", 13: "lower-third", 17: "lower-third", 18: "lower-third", 19: "lower-third"})
CLAIM_MAP = {1: ["c23", "c6"], 2: ["c6"], 3: ["c1"], 4: ["c23"], 5: ["c23"], 6: ["c23"], 7: ["c23"], 8: ["c1"], 9: ["c10"], 10: ["c2"],
             11: ["c11"], 12: ["c12"], 13: ["c12"], 16: ["c24"], 17: ["narration"], 18: ["c9"], 19: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "eye", "corridor-side-on-four-page-doors", "side-scroll-cutaway", "horizontal-row", "horizontal-traverse", "single-organic-hero", "", "", "Page three of four",
  "A side-on seafoam school corridor in low winter sun: four classroom doors in a row with page plates PG 1 to PG 4; the plum door at PG 3 glows with a brass tag on its knob; the coral glyph waits on the bench; the camera trucks left to the front of the hall where an arch drops UNIVERSITY OF ALASKA · PROPOSED AI PRINCIPLES"),
 (2, 1, "push-detail", "close", "eye", "door-knob-and-sign-macro", "macro-closeup", "centered-hero-lowerthird", "vertical-descent", "single-organic-hero", "match-cut", "match", "The condition",
  "Close on the plum door: its sign split-flaps REQUIRING, ENCOURAGING, LIMITING and lands on EXCLUDING; a brass magnifier swings down to the knob tag and reads its two lines, WITHIN EACH UNIVERSITY'S AI POLICIES and CONSISTENT WITH SYSTEM-WIDE PRINCIPLES, as the string pulls taut"),
 (3, 2, "data-panel", "medium", "low", "senate-stage-lectern", "eye-level-immersive", "stacked-layers", "vertical-rise", "data-as-subject", "whip-pan", "travel", "The vote",
  "A cedar stage with a cream lectern and a spruce curtain: a tear calendar stops on DECEMBER 4TH, an ink folder fans five numbered tabs, and four voting paddles rise three of four under 33 VOTES · 76% APPROVE"),
 (4, 3, "subject-portrait", "wide", "eye", "corridor-side-on-slide", "side-scroll-cutaway", "fullbleed-split", "horizontal-traverse", "single-organic-hero", "carried-element", "carry", "Move it up",
  "The signature shot: tab 2 flies from the lectern into the corridor and pins beside the PG 3 door; the door rocks back and glides left along the wall through three sun shafts; coral scissors snip its tag string and the tag bounces on the PG 3 stripe as the door settles in the front slot under the arch and blinks"),
 (5, 4, "alt-vantage", "insert", "eye", "corridor-blueprint-drain", "eye-level-immersive", "centered-hero-lowerthird", "vertical-rise", "single-organic-hero", "match-action", "carry", "Still a drawing",
  "In the front slot, as the glyph's ask mark turns to a tick, a stamp robot stamps the arch pale, THIS STATEMENT IS NOT A POLICY, and the walls drain to blueprint dotted lines with the door the only solid thing"),
 (6, 5, "wide-establish", "extreme-wide", "eye", "corridor-two-slots", "side-scroll-cutaway", "horizontal-row", "horizontal-traverse", "multiplicity-swarm", "carried-element", "carry", "Page three, or the front",
  "Back to the frame-1 corridor in warm sun: a locker calendar tears to FEBRUARY; the door shows solid in the front slot and as a dashed ghost at PG 3 over its dropped tag, its eyes flicking between the two"),
]

AMBIENT = {1: "a quiet school hall after class, a tube light hum", 2: "a quiet hall, the tag's string creaking", 3: "a small hall's room tone, a chair creak",
           4: "a quiet hall, a rail glide", 5: "a quiet hall, a low hum as the walls drain", 6: "a quiet school hall, a distant locker"}
CENTER = {1: "the PG 3 door at x560 y1050", 2: "the knob tag at x540 y980", 3: "the lectern at x540 y960", 4: "the gliding door at x520 y1050",
          5: "the door at x540 y1000", 6: "the two door slots at x540 y1050"}
HERO = {
 1: ("four page doors + plum door + knob tag + glyph on bench + arch", "primary the PG 3 door 45%, secondary the arch 30%, tertiary the glyph and corridor 25%"),
 2: ("door sign split-flap + knob tag + magnifier", "primary the tag and magnifier 50%, secondary the sign 35%, tertiary the door 15%"),
 3: ("lectern + folder with five tabs + calendar + four paddles", "primary the paddles and plate 45%, secondary the folder 35%, tertiary the calendar and curtain 20%"),
 4: ("plum door gliding + scissors + falling tag + arch", "primary the door 50%, secondary the scissors and tag 30%, tertiary the corridor 20%"),
 5: ("door + glyph + stamp robot + blueprint walls", "primary the door 45%, secondary the stamp and arch 30%, tertiary the glyph 25%"),
 6: ("solid door + ghost door + calendar + glyph", "primary the two doors 55%, secondary the calendar 25%, tertiary the corridor 20%"),
}
PARTS = {1: 46, 2: 40, 3: 44, 4: 46, 5: 44, 6: 42}
KICKS = (16,)
CAMERA = {1: "truckAcross", 2: "dollyThrough", 3: "craneDown", 4: "truckAcross", 5: "riseWith", 6: "truckAcross"}

PALETTE = ("Seafoam corridor #BFE3D0 and #9CCBB6, plum door #5B4B7A, apricot sunshaft #FFC9A0, brass tag #C9A24A on vermilion twine #E2552E, "
           "lino #9AA79C, dusty-blue lockers #6F8FA8, cedar lectern #8A5A3C, round glyph #FF5C4D, blueprint #2E5C8A dotted #DCE8F4")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-11", "slug": "page-three", "title": "Page Three",
        "concept": ("On December 4th the UAA Faculty Senate passed a resolution asking for five revisions to AI Engaged, the University of Alaska's proposed AI principles (76 percent approve of 33 votes; regents are set to vote in February). "
                    "AI Engaged already says, on page 3, that faculty may require, encourage, limit or exclude AI, within each university's AI policies and consistent with system-wide principles. One revision asks to move that faculty power into the Statement of Intent and Guiding Principles and drop the conditional phrasing. "
                    "The resolution says AI use may range from no AI to adopting it, and AI Engaged calls itself not a policy, so the move may shift emphasis more than who decides. "
                    "Drawn as a side-on school corridor whose four doors are the document's four pages: the plum door at PG 3 is the faculty power, with the condition on a brass tag tied to its knob. A lectern on a senate stage fans five tabs; one flies into the hall, scissors snip the tag and the door slides to the front slot under the arch. The transom shows the range, a stamp lands pale on the arch and the walls drain to blueprint, and the button shows the door in both places. "
                    "No person drawn or named, no tabled resolution, no Claude draft beat, no derived vote counts."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "side-scroll-cutaway", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "horizontal-row",
                        "register": "daylit-school-corridor-as-document", "palette": PALETTE, "camera_strategy": "truck-across",
                        "light_story": "a low apricot winter sun raking through clerestory windows from screen right across a seafoam hall, cooling to blueprint in the fair case",
                        "metaphor": "a document as a corridor, its pages as doors, a condition as a tag tied to the knob, and a move to the front of the hall"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-09 a dark lit theatre stage in walnut, canary and teal with a soft legal pad hero, shot close and overhead; 12-08 a rain harbor channel at water level in umber and pewter with a faced buoy. "
                            "This film is a bright daylit school interior in seafoam and plum with low apricot sun, a rigid door hero, shot side-on and trucking along a corridor. "
                            "Honest overlaps: the 10-05 film used this corridor family and the same door asset (here the doors are a document's pages, the camera trucks rather than dollies, the light is low sun, and a senate stage and a blueprint drain are new); 12-09 also had a tear calendar (here on a lectern stage and a locker band)."),
        "treatment": {"title": "Page Three", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A side-on seafoam school corridor in low winter sun, four classroom doors in a row, the plum third door glowing with a brass tag swinging on its knob and its transom eyes opening, the coral glyph on the bench already leaning to look, the headline burned in",
                 "headline": "THE RIGHT TO SAY NO · PAGE 3", "motion_by_s": 0.5,
                 "loopback": "Frame 1 is the door at PG 3 with its tag; the last shot shows the door solid at the front and a dashed ghost at PG 3 over the dropped tag."},
        "open_loop": {"plant_t": round(b_at(1) + 0.5, 3), "pay_t": b_at(13), "plant_glow_s": 0.5, "plant_sfx": "thunk",
                      "what": "Why is the door three doors down with a tag on its knob? Planted on the glowing PG 3 door and its swinging tag; paid when the scissors snip the tag and the door settles in the front slot under the principles"},
        "throughline": {"object": "the brass knob tag", "lands_in_button": "dropped on the PG 3 floor stripe under the ghost door",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 swinging on the knob of the PG 3 door"},
                            {"at_s": b_at(7), "state": "T1 read under the magnifier, its string taut"},
                            {"at_s": b_at(13), "state": "T2 snipped, bouncing on the PG 3 stripe"}]},
        "reveals": [
            {"t": b_at(2), "type": "scale-pullback", "what": "the camera trucks back from the PG 3 door past PG 2 and PG 1 to the arch, the four page doors counting off", "hold_s": 0.6},
            {"t": b_at(17), "type": "morph-to-chart", "what": "the corridor drains to blueprint dotted lines, the hall still a drawing", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.9}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.1}, {"line": 4, "offset": 0.0, "level": 0.95}, {"line": 5, "offset": 0.0, "level": 0.85},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(13), "button_pattern": "callback", "interrupt_at": b_at(16), "extra_dips": []},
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
