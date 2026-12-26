#!/usr/bin/env python3
"""2026-12-25 "One Desk at a Time": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1225.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1225.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
LAPPY = ("LAPPY, a chunky dove grey district laptop with a charcoal rubber bumper and a FNSBSD asset tag, two round eyes in its webcam bezel, "
         "on a birch student desk by a frosted window in the low December sun")
CARD = "the cream TEACHER'S RULES card with a cobalt border, clipped to the top edge of Lappy's lid"
HAND = "the teacher's hand in a moss cardigan cuff"
PENCIL = "a stubborn cedar pencil with two dot eyes, a pink eraser and a graphite tip"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "creak", LAPPY,
  "creaks its lid open a hair and a small white-cyan AI spark pops up on its screen while the headline sits burned in over the window glow, " + PENCIL + " nudging one notch closer along the desk",
  "curious", "AI RULES, ONE DESK AT A TIME", "Lappy's eyes blink open toward the spark", ""),
 (2, 0, W("dozen"), "snap", HAND,
  "slaps the TEACHER'S RULES card into the clip on Lappy's lid with a SNAP, and the lid freezes at a crack, neither shut nor free",
  "surprised", "TEACHER'S RULES", "Lappy's eyes go wide and its lid shivers at the crack", ""),
 (3, 0, W("came"), "tick", "a brass clicker beside a ring of tiny faceless folding chairs on the desk",
  "rolls 22, 23, 25, 24 and a cream ABOUT sticker slaps over the count, as a small card in the ring's middle stands up",
  "busy", "ABOUT 24 PARENTS · A COMMUNITY CONVERSATION", "the clicker's needle wobbles and settles", ""),
 (4, 0, W("work"), "paper", "a blank white AI POLICY notepad with a graphite pencil lying across it",
  "slides into the sun pool beside the chair ring and a graphite box draws itself round its title",
  "earnest", "FAIRBANKS SCHOOLS · AI POLICY · WORK BEGINS", "the pencil on the pad rolls a half turn", ""),
 (5, 0, W("News"), "ping", "a credit tag",
  "clips onto the notepad's top edge as Lappy leans its lid a hair toward the pad",
  "curious", "PER ALASKA'S NEWS SOURCE", "the tag swings once and hangs still", ""),
 (6, 1, 0.0, "thunk", "a brass name plate in raking sun",
  "slides in on the desk edge and settles, played straight",
  "steady", "SUPERINTENDENT LUKE MEINERT · AN INITIAL STEP", "a glint runs across the brass", ""),
 (7, 1, W("generally"), "whoosh", "a long desk row of grey district laptops seen from overhead",
  "breathes in unison with most lids shut and snoring, the low sun raking across them, and only a few lids open with small sparks",
  "sleepy", "GENERALLY NOT ALLOWED · MOST CLASSROOMS · MEINERT", "one shut laptop lets out a tiny snore bubble", ""),
 (8, 1, W("classrooms"), "pop", "a small corner chip",
  "pops in at the end of the row as one of the open laptops peeks over at it",
  "calm", "NO OUTRIGHT BAN · RIGHT NOW", "the chip settles with a small bounce", ""),
 (9, 2, 0.0, "scribble", HAND,
  "writes a line of cobalt scribble on the TEACHER'S RULES card, no letters legible, and the lid under it ticks open one notch",
  "focused", "AI ON AN ASSIGNMENT · TEACHER SETS THE RULES", "Lappy's eyes follow the pen nib", ""),
 (10, 2, W("assignment"), "ratchet", "Lappy's lid",
  "ticks open one more notch with each new scribble line, the AI spark on its screen growing a little brighter each time",
  "eager", "ONE LINE · ONE NOTCH", "Lappy leans forward on its rubber feet", ""),
 (11, 2, W("spell"), "swell", "the camera",
  "rises straight up off the card through the classroom ceiling into a dollhouse cutaway of one Fairbanks school, six classrooms on two floors in the same low sun, every desk with its own Lappy and its own handwritten card and every lid at a different angle, while in a small office corner the district's AI POLICY notepad sits still blank",
  "wonder", "TEACHER BY TEACHER", "a lid in one room clicks up a notch as a pen there writes", ""),
 (12, 3, 0.0, "roll", PENCIL,
  "rolls to the middle of the desk with a stubborn hitch every half turn, shouldering a ream of PAPER and a stack of school books toward a brass scale, as Lappy squashes down and peeks over its keys",
  "stubborn", "THE CAUTIOUS CASE", "Lappy's eyes narrow at the pencil", ""),
 (13, 4, W("paper"), "thud", "the ream of paper and the stack of books",
  "land on the brass scale's left pan and it tips, the right pan holding a small closed laptop rising",
  "satisfied", "PAPER · PENCIL · BOOKS · PREFERRED · MEINERT", "the scale beam wobbles twice and settles low on the paper side", ""),
 (14, 4, W("offline"), "blip", "Lappy",
  "lets its AI spark blink off and closes its lid a notch, sheepish, as an OFFLINE tag flips over on the scale",
  "sheepish", "IF A LESSON CAN GO OFFLINE", "the pencil gives a small proud bounce", ""),
 (15, 5, 0.0, "whoosh", "a long rectangular shadow",
  "sweeps across the birch desk from above ahead of something falling, and Lappy looks up",
  "wary", "THE DISTRICT'S DRAFT", "Lappy's lid twitches", ""),
 (16, 5, W("draft"), "boom", "a closed graphite-lettered DRAFT GUIDELINES folder",
  "drops onto the desk in the sun pool with a heavy slap and a puff of dust, its flap shut",
  "startled", "DRAFT TECHNOLOGY GUIDELINES", "Lappy hops back a hair on its rubber feet",
  "rehook: the district's own rules arrive, closed"),
 (17, 5, W("next"), "pin", "a tag on the folder",
  "pins onto its tab, and Lappy peeks under the flap until the flap pats shut on it",
  "curious", "NEXT SCHOOL YEAR · PLANNED", "Lappy's eyes pop back out from the flap", ""),
 (18, 6, 0.0, "whoosh", "the camera",
  "pulls back from the desk out to the school gym, where the ring of folding chairs sits small on a honey floor under high dim lights",
  "quiet", "ABOUT 24 · STEP ONE", "the empty floor stretches around the ring", ""),
 (19, 6, W("Logan"), "hush", "one folding chair in the ring, and a neutral seated parent stand-in with a boxed name label and no likeness",
  "is found by a single warm light as the rest of the gym dims, the parent sitting forward with a notebook on his knee, played straight with no gag",
  "worried", "LOGAN MULLUN · ONE PARENT", "he turns a page in the notebook", ""),
 (20, 6, W("critical"), "tick", "a small brass gear drawn on the parent's notebook page",
  "turns slowly under his pen, and his brow knits as he taps it",
  "concerned", "ONE PARENT · CRITICAL THINKING", "the gear ticks one tooth and stops", ""),
 (21, 7, 0.0, "clip", "a clipboard on a folding table at the gym's edge",
  "clamps a statement card under its clip, the card sliding in from the side",
  "steady", "DANETTE PETERSON · UNION PRESIDENT · IN A STATEMENT", "the clip snaps shut and the board rocks once", ""),
 (22, 7, W("committee"), "chain", "a dashed graphite outline of a committee table with dashed chairs",
  "draws itself on the gym floor beside the folding table, line by line, still empty",
  "curious", "AD HOC AI COMMITTEE · PLANNED", "one dashed chair finishes a beat late", ""),
 (23, 8, 0.0, "chime", LAPPY + ", the lid at the same crack as frame one under the TEACHER'S RULES card",
  "waits as the teacher's cobalt pen and the district's graphite pencil hover over the same card from either side, and neither writes",
  "expectant", "FOR NOW · MOSTLY THE TEACHER'S CALL", "Lappy's eyes flick from the pen to the pencil and back", ""),
 (24, 8, 0.0, "creak", PENCIL,
  "rolls back to its frame-one spot as Lappy's lid gives the exact frame-one creak and the small AI spark pops up again, held after the last word",
  "curious", "AI RULES, ONE DESK AT A TIME", "the spark settles on Lappy's screen", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({6: "lower-third", 7: "lower-third", 19: "lower-third", 21: "lower-third"})
CLAIM_MAP = {1: ["c8"], 2: ["c8"], 3: ["c2", "c3"], 4: ["c1"], 5: ["c1"], 6: ["c4"], 7: ["c7"], 8: ["c9"],
             9: ["c8"], 10: ["c8"], 11: ["c8"], 12: ["narration"], 13: ["c10"], 14: ["c10"],
             15: ["c6"], 16: ["c6"], 17: ["c6"], 18: ["c2", "c3"], 19: ["c13"], 20: ["c13"],
             21: ["c15"], 22: ["c15"], 23: ["c7", "c8"], 24: ["c8"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "classroom-desk-window", "three-quarter-counter", "centered-hero-lowerthird", "z-depth-push", "single-object-hero", "", "", "The card snaps on",
  "Lappy on a birch desk by a frosted window in low December sun creaks open to an AI spark, the teacher's hand snaps the TEACHER'S RULES card onto its lid and the lid freezes at a crack, a clicker counts ABOUT 24 PARENTS beside a tiny ring of chairs, and a blank AI POLICY notepad slides in"),
 (2, 1, "wide-establish", "wide", "overhead", "desk-row-overhead", "top-down-flat", "grid-modular", "horizontal-traverse", "multiplicity-swarm", "whip-pan", "travel", "Most lids shut",
  "Meinert's brass plate in raking sun, then an overhead truck along a row of grey laptops breathing in unison, most shut and snoring and a few open with sparks, GENERALLY NOT ALLOWED · MOST CLASSROOMS, and a NO OUTRIGHT BAN · RIGHT NOW chip"),
 (3, 2, "macro-closeup", "close", "high", "school-dollhouse-cutaway", "cross-section-cutaway", "grid-modular", "vertical-rise", "multiplicity-swarm", "push-in", "build", "Teacher by teacher",
  "The signature: the teacher's cobalt pen writes on the card and the lid opens one notch per line, then the camera rises through the ceiling into a dollhouse cutaway of six classrooms, every card in its own handwriting and every lid at a different angle, the district's AI POLICY notepad still blank"),
 (4, 3, "two-up", "medium", "low", "desk-scale", "eye-level-immersive", "fullbleed-split", "vertical-drop", "dual-subject", "match-cut", "carry", "The pencil's case",
  "The fair case: the stubborn cedar pencil shoulders PAPER and books onto a brass scale that tips against a small closed laptop, PAPER · PENCIL · BOOKS · PREFERRED, and Lappy's spark blinks off sheepishly"),
 (5, 5, "push-detail", "insert", "overhead", "desk-topdown", "top-down-flat", "single-object-void", "vertical-drop", "single-object-hero", "carried-element", "carry", "The draft lands",
  "The rehook: a long shadow sweeps the desk and a closed DRAFT TECHNOLOGY GUIDELINES folder slaps down, tagged NEXT SCHOOL YEAR · PLANNED, and Lappy peeks under the flap until it pats shut"),
 (6, 6, "wide-establish", "wide", "high", "school-gym-ring", "one-point-vanishing", "centered-hero-lowerthird", "z-depth-push", "single-organic-hero", "pull-out", "travel", "One parent",
  "The chair ring small on a honey gym floor, ABOUT 24 · STEP ONE, then one warm light finds one chair and a neutral seated parent stand-in, LOGAN MULLUN · ONE PARENT, a gear on his notebook marked for critical thinking, played straight"),
 (7, 7, "data-panel", "medium", "eye", "gym-folding-table", "eye-level-immersive", "fullbleed-split", "assemble-build", "data-as-subject", "match-action", "travel", "The union's statement",
  "At a folding table at the gym's edge a clipboard clamps Danette Peterson's statement card, and a dashed graphite committee table draws itself on the floor beside it, AD HOC AI COMMITTEE · PLANNED"),
 (8, 8, "subject-portrait", "medium", "eye", "classroom-desk-window", "three-quarter-counter", "centered-hero-lowerthird", "z-depth-pull", "dual-subject", "match-cut", "match", "Who writes next",
  "Frame one again, the lid at the same crack, the teacher's cobalt pen and the district's graphite pencil hovering over one card and neither writing, FOR NOW · MOSTLY THE TEACHER'S CALL, then the pencil rolls back and the lid creaks"),
]

AMBIENT = {1: "classroom room tone and a faint radiator tick", 2: "classroom room tone and a soft unison snore", 3: "classroom room tone and a far school hallway murmur",
           4: "classroom room tone", 5: "classroom room tone and a paper hush", 6: "a large quiet gym room tone with a faint light hum",
           7: "a large quiet gym room tone", 8: "classroom room tone and a faint radiator tick"}
CENTER = {1: "Lappy x300 to 780 y700 to 1200 with the lid crack at x540 y900, the card on the lid y700 to 820, the chair ring and clicker x640 to 960 y1040 to 1260, headline y450 to 600",
          2: "the brass plate x200 to 880 y880 to 1040, then the laptop row across x60 to 1020 y600 to 1250, the chip x760 to 1000 y1180 to 1280",
          3: "the card x240 to 840 y600 to 1100, then the cutaway x120 to 960 y520 to 1300, six rooms in two rows of three, the office corner with the blank notepad at x820 y560",
          4: "the scale x200 to 880 y700 to 1250, the pencil at x300 y1150, Lappy peeking at x820 y1150",
          5: "the folder x260 to 820 y720 to 1160, Lappy at x820 y1200, the tag on the tab at x320 y740",
          6: "the ring x260 to 820 y900 to 1150, then the lit chair x400 to 680 y760 to 1250",
          7: "the clipboard x180 to 520 y700 to 1200, the dashed table x560 to 960 y900 to 1250",
          8: "Lappy x300 to 780 y700 to 1200 with the lid crack at x540 y900, the pen from the left and the pencil from the right over the card at y720"}
HERO = {
 1: ("Lappy + TEACHER'S RULES card + teacher's hand + chair ring + clicker + AI POLICY notepad + pencil", "primary Lappy and the card 55%, secondary the hand 25%, tertiary the ring and notepad 20%"),
 2: ("brass plate + row of grey laptops + snores + chip", "primary the laptop row 60%, secondary the plate 25%, tertiary the chip 15%"),
 3: ("card + cobalt pen + Lappy's lid + dollhouse school cutaway + six Lappys + blank notepad", "primary the cutaway lid angles 50%, secondary the card and pen 30%, tertiary the blank notepad 20%"),
 4: ("cedar pencil + brass scale + ream + books + small laptop + Lappy", "primary the scale 45%, secondary the pencil 35%, tertiary Lappy 20%"),
 5: ("DRAFT GUIDELINES folder + shadow + tag + Lappy", "primary the folder 60%, secondary Lappy 25%, tertiary the tag 15%"),
 6: ("gym floor + chair ring + lit chair + parent stand-in + notebook gear", "primary the parent and chair 55%, secondary the ring 30%, tertiary the gear 15%"),
 7: ("folding table + clipboard + statement card + dashed committee table", "primary the statement card 50%, secondary the dashed table 35%, tertiary the clip 15%"),
 8: ("Lappy + card + cobalt pen + graphite pencil + pencil character", "primary the card and two pens 50%, secondary Lappy 35%, tertiary the pencil 15%"),
}
PARTS = {1: 46, 2: 40, 3: 56, 4: 40, 5: 32, 6: 36, 7: 34, 8: 44}
KICKS = (16,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "riseWith", 4: "craneDown", 5: "craneDown", 6: "craneDown+dollyThrough", 7: "truckAcross", 8: "dollyThrough"}

PALETTE = ("A Fairbanks classroom in the last hour of December sun: a frosted window glowing apricot #F6B98A to pale gold #FBE0AE over pink-lit snow #F2D6CC, "
           "a painted brick wall #9E3F2C with grout #7A2E20 and cork #C08A55, a birch desk #E4C796 with grain #C79F68, LAPPY in dove grey #B9B4AC with a charcoal "
           "bumper #3C3836, a white-cyan AI spark #CFF4FF, TEACHER'S INK cobalt #2F5BD0 kept to the teacher's handwriting and pen, district draft marks in "
           "pencil graphite #6F737A, a cedar pencil #D8A066 with a pink eraser #E58C86, a honey gym floor #D39B4E, warm umber-black shadow #24140F")

FP_PALETTE = "Brick #9E3F2C, birch #E4C796, apricot #F6B98A glow, dove #B9B4AC laptop, cobalt #2F5BD0 handwriting, cedar #D8A066, honey #D39B4E gymnasium, umber #24140F"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-25", "slug": "one-desk-at-a-time", "title": "One Desk at a Time",
        "concept": ("The Fairbanks North Star Borough School District has started work on a policy for AI in its classrooms, opening with a community conversation "
                    "about two dozen parents took part in (Alaska's News Source). Superintendent Luke Meinert says AI is generally not recommended or allowed in most "
                    "classrooms, a teacher who allows it on an assignment has to spell out the rules, he'd prefer paper, pencil and books when a lesson can go offline, "
                    "and the district plans to roll out draft technology guidelines next school year. One parent, Logan Mullun, worries AI can do students' critical "
                    "thinking. Danette Peterson's statement says the teachers union plans an AI committee. The one point, right now it is mostly the teacher's call and "
                    "the rules are only starting. Drawn as LAPPY, a district laptop whose lid opens one notch per line the teacher writes. Never adopted, passed or banned, "
                    "no event date, one parent and one union president, never a bloc, no humor at Mullun."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "three-quarter-counter", "motion_vector": "vertical-rise", "hero_treatment": "single-object-hero", "layout": "centered-hero-lowerthird",
                        "register": "a school laptop whose lid opens one notch per line a teacher writes on its rule card, then a dollhouse school where every lid sits at its own angle", "palette": FP_PALETTE,
                        "camera_strategy": "eye level on a desk by a window, an overhead truck along a laptop row, a macro rising through the ceiling into a dollhouse cutaway, a low two-up on a scale, a top-down drop, a high wide in a gym pushing to one chair, eye level at a folding table, then frame one again",
                        "light_story": "one low December sun raking in from the window at frame left, long shadows across birch, cobalt ink the only blue, a single warm pool on one chair in a dim gym",
                        "metaphor": "a laptop lid as a dial the teacher's handwriting turns, one notch per line"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-24 an indigo blue-hour photo studio #232A5C with a concrete plinth, a graphite phone and a yellow #FFC531 accent, "
                            "an exploded-diagram assemble-build; 12-23 sunlit teal water and a teal chart #0F2E30 with salmon-pink people and a vertical cross-section stack; "
                            "12-22 a periwinkle clinic #9AA6D6 over an aubergine floor with a maple counter. This film is a warm brick and birch classroom under a low apricot sun, "
                            "no indigo, no teal, no periwinkle, no yellow accent, cobalt ink on small marks only. The hero is a faced laptop, a new asset, unlike DialPhone (12-24, "
                            "faceless) and Wedge (12-23). Against the closest prior story, 12-11's per-syllabus AI rules (a seafoam hallway of plum ClassroomDoors), there are "
                            "no doors, no corridor, no hallway and no seafoam or plum. The signature rises vertically out of one desk into a dollhouse school, where 12-11 "
                            "travelled a corridor horizontally."),
        "treatment": {"title": "One Desk at a Time", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "LAPPY, a dove grey district laptop with eyes in its webcam bezel, on a birch desk by a frosted window glowing apricot, creaking its lid open on a small AI spark, a cedar pencil nudging along the desk, the headline AI RULES, ONE DESK AT A TIME burned in above",
                 "headline": "AI RULES, ONE DESK AT A TIME", "name": "Fairbanks schools", "motion_by_s": 0.3,
                 "loopback": "The last beat returns to the frame-one desk, the lid at the same crack, the pencil rolling back to its frame-one spot and the lid giving the exact frame-one creak as the spark pops up, so the loop reads as one motion."},
        "open_loop": {"plant_t": b_at(2), "pay_t": b_at(23), "plant_glow_s": 0.5, "plant_sfx": "snap",
                      "what": "The card snapping onto Lappy's lid asks who sets the AI rule on this desk. The middle shows the teacher's lines opening the lid and every classroom at its own angle, the fair case weighs paper and the district's closed draft, and the button answers for now, mostly the teacher's call, with the open half left open as two pens hover over one card"},
        "throughline": {"object": "the TEACHER'S RULES card on Lappy's lid", "lands_in_button": "the teacher's pen and the district's pencil hover over the same card on the frame-one lid",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 snapped onto the lid, the lid freezes at a crack"},
                            {"at_s": b_at(9), "state": "T1 written on line by line, the lid opens a notch per line"},
                            {"at_s": b_at(11), "state": "T2 multiplied, every classroom's card in its own hand"},
                            {"at_s": b_at(23), "state": "T3 two pens hover over it and neither writes"}]},
        "reveals": [
            {"t": b_at(11), "type": "scale-pullback", "what": "the camera rises off one desk's card through the ceiling into a dollhouse school where every classroom's lid sits at its own angle", "hold_s": 0.8},
            {"t": b_at(18), "type": "scale-pullback", "what": "the camera pulls back from the desk to the chair ring small on a big gym floor", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(15) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(16) - 0.5, 3), "level": 0.9}, {"at_s": round(b_at(16) - 0.45, 3), "level": 0.0}, {"at_s": round(b_at(16) - 0.02, 3), "level": 0.0},
            {"at_s": round(b_at(16), 3), "level": 1.1}, {"line": 6, "offset": 0.0, "level": 0.45}, {"line": 7, "offset": 0.0, "level": 0.8},
            {"line": 8, "offset": 0.0, "level": 1.0},
            {"at_s": round(b_at(24) - 0.05, 3), "level": 1.0}, {"at_s": round(b_at(24) + 0.03, 3), "level": 0.5},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(15) - 0.3, 3), "riser_at": round(b_at(15), 3), "silence_at": round(b_at(16) - 0.45, 3),
            "payoff_at": b_at(16), "button_pattern": "callback", "button_sfx": "the exact beat-1 creak sample", "extra_dips": [], "ambience": ["room"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    # The button's last beat lands 0.12 s after the last word ends and holds through the 2.0 s tail.
    starts, _ = base.line_starts()
    last = max(k for k in starts if k != "end")
    dur = max(starts["end"] - starts[last], 0.5)
    for i, row in enumerate(B):
        if row[0] == 24:
            B[i] = (row[0], row[1], round(1 + 0.12 / dur, 4)) + row[3:]
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        if bt["draw"]["action"].startswith("rolls back to its frame-one spot"):
            bt["phrase"] = "open."
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1225Ids.ts").write_text(
        "// GENERATED by scripts/board_1225.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
