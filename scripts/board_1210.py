#!/usr/bin/env python3
"""2026-12-10 "The Red Pen": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1210.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1210.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
LAP = "LAPPY, a dented slate-grey school-issue laptop with its face on the mint screen, a scuffed asset-tag sticker and a graphite charger-cable arm ending in a small mint plug-hand"
HAND = "the teacher's articulated hand in a rust cardigan sleeve, faceless"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", LAP,
  "coils its cable arm back and lunges it across the birch desk at the red pen lying on a stack of quizzes, its screen eyes locked on the pen",
  "eager", "THE LAPTOP WANTS THE RED PEN", "the quiz stack's top sheet lifts in the gust", ""),
 (2, 0, W("holds"), "snap", HAND,
  "drops into frame, closes its fingers round the red pen a beat before the plug-hand arrives and lifts it clear, and LAPPY's lid sags",
  "sheepish", "ALASKA'S SCHOOL AI GUIDANCE", "the plug-hand pinches empty air", ""),
 (3, 1, 0.0, "roll", "a proclamation scroll at the top of the spruce chalkboard",
  "drops its roll and unrolls down the board with a bounce while LAPPY turns on its rubber feet to look, the Brooks Range and a parked bush plane bright in the window beside it",
  "curious", "PROCLAIMED · DECEMBER 7TH", "chalk dust puffs off the board", ""),
 (4, 1, W("proclaimed"), "flutter", "the scroll's bottom rail",
  "snaps down to its stop and the scroll's big lettering settles, the week's dates in a ribbon across it",
  "eager", "COMPUTER SCIENCE EDUCATION WEEK · DECEMBER 7TH TO 13TH", "LAPPY bounces once on its feet", ""),
 (19, 2, 0.0, "click", LAP,
  "rolls on its rubber feet to face the scroll and reads down it, its screen eyes scanning line by line, as the words HOUR OF AI glow on the scroll",
  "curious", "\"THE NEXT FRONTIER OF COMPUTING\"", "the scroll's rail sways", ""),
 (5, 2, W("literacy"), "scribble", "a stick of chalk",
  "snaps down onto the board and scrapes AI LITERACY across it under the scroll in fat strokes, breaking in half on the last letter and dropping into the tray with a puff of dust",
  "steady", "AI LITERACY", "LAPPY's screen glows warmer", ""),
 (6, 2, W("safely"), "pop", "three chalk word boxes",
  "pop onto the board one per spoken word, SAFELY then ETHICALLY then EFFECTIVELY, each landing with a squash",
  "proud", "SAFELY · ETHICALLY · EFFECTIVELY", "LAPPY nods along with each box", ""),
 (7, 3, 0.0, "thud", "a navy state guidance binder",
  "slams onto the desk beside LAPPY and the pen cup jumps, its spine label sliding into view",
  "startled", "ALASKA K-12 AI FRAMEWORK · OCTOBER 2025", "a quiz sheet flips in the draft", ""),
 (8, 3, W("bans"), "clank", "a steel BAN padlock clamped on LAPPY's lid",
  "springs open and pops off the lid in an arc, and LAPPY flings its lid wide with a grin",
  "delighted", "MOVE BEYOND BANS · PER ALASKA PUBLIC MEDIA", "the padlock skids to a stop on the desk", ""),
 (9, 3, W("principle"), "flip", "seven coloured tabs on the binder",
  "fan up out of its edge one after another and the OVERSIGHT tab lifts higher than the rest and lights up",
  "curious", "7 GUIDING PRINCIPLES · OVERSIGHT", "LAPPY leans toward the lit tab", ""),
 (10, 3, W("mandatory"), "slam", "a cream MANDATORY slug",
  "slams down onto the OVERSIGHT tab, and LAPPY's cable arm, sneaking toward the pen cup again, freezes in mid air an inch from the pen",
  "shocked", "HUMAN OVERSIGHT IS MANDATORY", "the frozen plug-hand trembles", ""),
 (11, 4, W("decisions"), "slide", HAND,
  "slides the red pen out from under the frozen plug-hand and carries it up to the quiz stack, LAPPY's screen eyes following it wide",
  "surprised", "DECISIONS THAT DIRECTLY IMPACT STUDENTS",
  "the plug-hand slowly lowers",
  "rehook: the cable arm frozen an inch from the pen while the human hand takes it, the answer to who holds the pen"),
 (12, 4, W("grading"), "stamp", "a red GRADING tray",
  "stamps down on the desk beside the hand and the hand drops the marked quiz into it",
  "steady", "GRADING", "the tray's paper settles", ""),
 (13, 4, W("discipline"), "knock", "a red DISCIPLINE tray",
  "knocks down beside the first and the hand rests on its rim, while LAPPY folds its cable arm back into its port",
  "steady", "DISCIPLINE", "LAPPY's lid tips back to neutral", ""),
 (14, 5, 0.0, "crack", "the frame",
  "splits down a hard centre seam into two school hallways, JUNEAU on the left with rain on the window and Mount Juneau behind, FAIRBANKS on the right with ice fog and spruce, each with an empty reading stand",
  "curious", "IT'S GUIDANCE", "rain streaks on the left, fog drifts on the right", ""),
 (15, 5, W("Juneau"), "paper", "one slim school handbook",
  "drops onto the Juneau stand and falls open to a single page with an AI line",
  "steady", "JUNEAU · ONE SCHOOL'S HANDBOOK · 2025", "the page flutters in the draft", ""),
 (16, 5, W("Fairbanks"), "thump", "a fat bolted district binder",
  "lands on the Fairbanks stand so the stand flexes, its spine reading DISTRICT-WIDE",
  "steady", "FAIRBANKS · DISTRICT-WIDE AI POLICY · 2025", "the fog swirls off its cover", ""),
 (17, 6, 0.0, "tick", HAND,
  "ticks a quiz on the desk with the red pen while LAPPY, beside it, happily runs a mint highlighter along a line of a reading",
  "warm", "HUMANS HOLD THE PEN", "the highlighter streak glows", ""),
 (18, 6, W("district"), "boing", LAP,
  "lets its cable arm creep across the desk toward the red pen again and freezes as the hand's fingers tighten round it, back where the film began",
  "sheepish", "DOES YOUR DISTRICT SAY SO?", "the bush plane sits in the window", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({19: "on-object", 3: "on-object", 4: "on-object", 5: "on-object", 6: "on-object", 7: "on-object", 9: "on-object", 12: "on-object", 13: "on-object"})
CLAIM_MAP = {1: ["narration"], 2: ["c5", "c7"], 3: ["c1"], 4: ["c1"], 5: ["c3"], 6: ["c3"], 7: ["c5"], 8: ["c8"], 9: ["c6", "c7"],
             10: ["c7"], 11: ["c7"], 12: ["c7"], 13: ["c7"], 14: ["c5"], 15: ["c10"], 16: ["c9"], 17: ["c7"], 18: ["c9"], 19: ["c2"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "village-classroom-desk-noon", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "", "", "The reach",
  "Close on LAPPY on a birch desk at winter noon, the window behind it full of rose sky, the Brooks Range and a parked bush plane; its cable arm lunges at the red pen on a quiz stack and the teacher's hand closes on the pen first and lifts it; LAPPY's lid sags"),
 (2, 1, "wide-establish", "wide", "eye", "village-classroom-chalkboard", "eye-level-immersive", "stacked-layers", "vertical-descent", "data-as-subject", "whip-pan", "carry", "The proclamation",
  "The whole small classroom: a proclamation scroll unrolls down the spruce chalkboard with the week's dates, then chalk writes AI LITERACY and pops SAFELY · ETHICALLY · EFFECTIVELY one per word while LAPPY watches from its desk and bounces"),
 (3, 3, "push-detail", "medium", "high", "desk-top-binder", "top-down-map", "grid-modular", "vertical-descent", "single-object-hero", "match-action", "carry", "Mandatory",
  "From above the desk: the state binder slams down, the BAN padlock pops off LAPPY's lid, seven tabs fan and OVERSIGHT lights; MANDATORY slams onto it and the sneaking cable arm freezes an inch from the pen; the hand slides the pen out from under it and drops a marked quiz in a red GRADING tray, a red DISCIPLINE tray knocks down beside it"),
 (4, 5, "two-up", "extreme-wide", "eye", "two-hallways-juneau-fairbanks", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "data-as-subject", "whip-pan", "travel", "Two rulebooks",
  "A hard centre seam: Juneau on the left (rain on the window, Mount Juneau) where one slim school handbook lands on a stand, Fairbanks on the right (ice fog, spruce) where a fat bolted district-wide binder lands and flexes its stand, both tagged 2025, under IT'S GUIDANCE"),
 (5, 6, "subject-portrait", "medium", "eye", "village-classroom-desk-noon", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "match-cut", "match", "The pen",
  "The signature callback: back on the desk at noon, the hand ticks a quiz with the red pen while LAPPY happily highlights a reading in mint, then its cable creeps toward the pen again and freezes as the fingers tighten, the same desk and window as the first frame"),
]

AMBIENT = {1: "a quiet classroom at noon, a radiator tick, faint wind on the window", 2: "the classroom, chalk on a board, the radiator",
           3: "close room tone, paper on a desk", 4: "rain on glass on the left, a soft winter wind on the right", 5: "the classroom, the radiator"}
CENTER = {1: "LAPPY at x430 y1020", 2: "the chalkboard at x540 y820", 3: "the binder at x560 y960", 4: "the two stands at x270 and x810 y1010", 5: "LAPPY and the hand at x540 y1040"}
HERO = {
 1: ("LAPPY + red pen + teacher's hand + window with Brooks Range and bush plane", "primary LAPPY 50%, secondary the pen and hand 30%, tertiary the window 20%"),
 2: ("proclamation scroll + chalk words + LAPPY on its desk + window", "primary the scroll and chalk 50%, secondary LAPPY 30%, tertiary the room 20%"),
 3: ("binder + seven tabs + MANDATORY + padlock + LAPPY + hand + red trays", "primary the binder and frozen cable 45%, secondary the hand and pen 35%, tertiary the trays 20%"),
 4: ("Juneau handbook on a stand vs Fairbanks binder on a stand, split seam", "primary the two documents 55%, secondary the two halls 30%, tertiary the plates 15%"),
 5: ("LAPPY + hand + red pen + highlighter + window", "primary LAPPY and the hand 55%, secondary the pen 25%, tertiary the window 20%"),
}
PARTS = {1: 44, 2: 46, 3: 48, 4: 42, 5: 44}
KICKS = (10,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "craneDown", 4: "truckAcross", 5: "dollyThrough"}

PALETTE = ('Noon schoolroom: chalkboard jade #1F3D36, chalkdust #DDE6DF, birch desktop #E6D5B0, parchment wall #F4EFE3, polar-noon salmon horizon #E7A9A0, winter periwinkle #8FA7C2, drift glare #F1F4F6, LAPPY slate #5E6B78 with seafoam screen #BDF2DC, graphite cord #2B2F36, navy folder #23365C, marigold plate #F7C77E, scarlet grading marker #D2302C reserved for the marker and both decision trays')


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-10", "slug": "the-red-pen", "title": "The Red Pen",
        "concept": ("On December 7th, his first day in office, Governor Jonathan Kreiss-Tomkins proclaimed December 7th to 13th Computer Science Education Week; the proclamation names the Hour of AI and says AI requires a focus on AI literacy and training so students have the skills to use AI safely, ethically and effectively. "
                    "Alaska's education department already has K-12 AI guidelines (presented to the State Board October 9th, 2025): seven guiding principles, a recommendation to move beyond bans (per Alaska Public Media), and under Oversight the line that robust human oversight is mandatory for any decision that directly impacts students, such as grading or disciplinary actions. "
                    "It's guidance, and in 2025 the AI rules ranged from one Juneau school's handbook to a district-wide Fairbanks policy. "
                    "Drawn in a village school classroom at winter noon with the Brooks Range and a parked bush plane out the window: LAPPY, a school laptop with a face and a charger-cable arm, keeps reaching for the red grading pen and a teacher's hand keeps it. The proclamation unrolls down the chalkboard, the guidance binder slams onto the desk, a BAN padlock pops off LAPPY's lid, OVERSIGHT lights, MANDATORY freezes the cable arm an inch from the pen, and the hand drops a marked quiz into red GRADING and DISCIPLINE trays. A split frame sets one Juneau school handbook against a fat Fairbanks district binder. The hand ticks a quiz while LAPPY highlights happily, and the cable creeps toward the pen again. "
                    "The governor is never drawn; no student face; no claim the guidelines are binding, adopted or law."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "diagonal-reach", "hero_treatment": "single-object-hero", "layout": "centered-hero-lowerthird",
                        "register": "daylit-classroom-gadget-comedy", "palette": PALETTE, "camera_strategy": "crane-down-then-split",
                        "light_story": "a low warm noon sun raking in from the left window over snow, cool snow-bounce fill, LAPPY's own mint screen glow",
                        "metaphor": "a red grading pen a laptop keeps reaching for and a human hand keeps holding"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-09 a dark lit theatre stage in walnut and canary with a faced legal pad and a raven; 12-08 a rain harbor at water level in umber and pewter; 12-07 an Anchorage dusk rooftop in plum and apricot. "
                            "This is a daylit classroom interior in spruce, cream and rose noon light, with a hard-shell gadget hero (no paper face) and a single red accent. "
                            "Honest overlaps: 12-09 also had a pen as the throughline (there a raven carried it to the public; here a teacher's hand keeps it from a laptop); 10-05 was a school AI rules film drawn as a hallway of doors (here a single desk, no doors); 12-07 had a binder (here it is the state's guidance and it opens)."),
        "treatment": {"title": "The Red Pen", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Close on LAPPY, a slate school laptop with a mint screen face, on a birch desk at winter noon, its cable arm already coiling back to lunge at the red pen on a quiz stack, the Brooks Range in the window behind, the headline burned in",
                 "headline": "THE LAPTOP WANTS THE RED PEN", "motion_by_s": 0.4,
                 "loopback": "Frame 1 is LAPPY's cable lunging at the red pen; the last shot is the same desk with the cable creeping toward the pen again and freezing as the hand's fingers tighten round it."},
        "open_loop": {"plant_t": round(b_at(1) + 0.4, 3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "whoosh",
                      "what": "Does the laptop get the red pen? Planted when LAPPY's cable lunges at the pen and the hand takes it first; paid when the hand ticks a quiz with the pen while LAPPY highlights happily beside it"},
        "throughline": {"object": "the red pen", "lands_in_button": "in the teacher's hand ticking a quiz, LAPPY's cable creeping toward it and freezing",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 lifted by the hand a beat before the plug-hand arrives"},
                            {"at_s": b_at(11), "state": "T1 slid out from under the frozen plug-hand after MANDATORY"},
                            {"at_s": b_at(17), "state": "T2 ticking a quiz in the hand while LAPPY highlights"}]},
        "reveals": [
            {"t": b_at(9), "type": "build-on", "what": "seven tabs fan out of the binder one after another and OVERSIGHT rises and lights", "hold_s": 0.6},
            {"t": b_at(14), "type": "scale-pullback", "what": "from one desk the frame splits into two whole school hallways in two Alaska towns", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.95}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 0.9}, {"line": 5, "offset": 0.0, "level": 1.05},
            {"at_s": round(b_at(17) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(17) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(17) - 0.5, 3), "riser_at": round(b_at(9), 3), "silence_at": round(b_at(17) - 0.5, 3),
            "payoff_at": b_at(17), "button_pattern": "callback", "interrupt_at": b_at(10), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1210Ids.ts").write_text(
        "// GENERATED by scripts/board_1210.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
