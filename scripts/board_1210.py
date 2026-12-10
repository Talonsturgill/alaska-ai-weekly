#!/usr/bin/env python3
"""2026-12-10 "The Final Mark": the storyboard as DATA, plus its conform step.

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
LAP = "LAPPY, a dented slate school-issue laptop whose face is its hardware: two camera-housing eyes in a chunky top bezel, privacy-shutter lids, a seafoam screen and a graphite cord arm ending in a seafoam plug-hand"
HAND = "the teacher's articulated hand in a moss sleeve, faceless"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "click", LAP,
  "bounces on its rubber feet and stitches a DASHED grey check onto a quiz with its plug-hand, its camera eyes bright, the oat guidance binder standing on the desk shelf behind it and an Alaska flag on the classroom wall",
  "eager", "ONE WORD STANDS OVER YOUR GRADE", "the dashes land one by one with tiny puffs", ""),
 (2, 0, W("seven"), "flip", "the oat guidance binder on the shelf",
  "flicks up seven coloured tabs along its edge one after another",
  "curious", "7 PRINCIPLES", "LAPPY turns its eyes to the tabs", ""),
 (3, 0, W("grade"), "pop", "one tab, OVERSIGHT",
  "rises higher than the others and lights, and its ribbon bookmark slips out and drapes down beside LAPPY's dashed check on the quiz",
  "curious", "ONE COVERS YOUR GRADE", "LAPPY's shutters lift, eyes wide", ""),
 (4, 1, 0.0, "roll", "a proclamation scroll on a plain official corridor wall beside the Alaska flag",
  "drops its roll and unrolls down the slate-teal wall with a bounce while the flag ripples in the hall draft",
  "steady", "GOVERNOR'S PROCLAMATION · DAY ONE IN OFFICE", "the flag's gold stars catch the hall light", ""),
 (5, 1, W("proclaimed"), "stamp", "a gold seal",
  "stamps onto the foot of the scroll with a squash and a ring of gold dust as a ribbon unfurls under it",
  "proud", "COMPUTER SCIENCE EDUCATION WEEK · DECEMBER 7TH TO 13TH", "the scroll's rail sways", ""),
 (21, 2, 0.0, "swish", "the scroll's lower half",
  "unrolls a second length down the wall with a bounce, its printed WHEREAS clauses sliding into view in neat lines",
  "steady", "THE PROCLAMATION'S WHEREAS", "the rail sways under the extra weight", ""),
 (6, 2, W("requires"), "swing", "the one WHEREAS line about AI",
  "tears free of the parchment as a long printed ribbon and swings out into the corridor draft, curling as it rises and enters the light",
  "curious", "A WHEREAS · AI REQUIRES LITERACY", "the gap it left on the scroll shows the wall behind", ""),
 (7, 2, W("safely"), "ding", "three words on the ribbon",
  "snip off it as three paper slips, SAFELY then ETHICALLY then EFFECTIVELY, one per spoken word, drift down the corridor and land on the floor tiles one by one",
  "warm", "SAFELY · ETHICALLY · EFFECTIVELY", "each slip flutters as it goes", ""),
 (8, 3, 0.0, "thud", LAP,
  "tugs the oat binder down off the shelf with its cord arm and it flops open on the desk in front of it",
  "eager", "ALASKA K-12 AI FRAMEWORK · OCTOBER 2025", "dust puffs off the binder's top edge", ""),
 (9, 3, W("bans"), "page", "the binder's first page",
  "turns over to a page of grey printed body text and LAPPY's irises track down it line by line",
  "curious", "RECOMMEND MOVING BEYOND BANS · PER ALASKA PUBLIC MEDIA", "the page settles flat", ""),
 (10, 3, W("oversight"), "clunk", "the OVERSIGHT tab",
  "flips the binder over to its own page, a printed sentence in a ruled box",
  "curious", "THE OVERSIGHT PRINCIPLE", "the page settles with a soft bounce", ""),
 (11, 3, W("mandatory"), "clink", "a brass magnifier",
  "drops into frame for the first time and lands on the printed sentence and the one word MANDATORY highlights marigold in place inside it while LAPPY leans in over the page, camera eyes wide",
  "surprised", "HUMAN OVERSIGHT IS MANDATORY", "the highlight's edge shimmers", ""),
 (12, 4, W("decisions"), "swoosh", "the marigold highlight",
  "runs on along the same printed sentence over DECISIONS THAT DIRECTLY IMPACT STUDENTS as the magnifier slides with it",
  "steady", "DECISIONS THAT DIRECTLY IMPACT STUDENTS", "LAPPY's irises track the highlight", ""),
 (13, 4, W("grading"), "tick", "the printed word GRADING",
  "lights under the glass and LAPPY glances down at its own dashed check on the quiz beside the binder",
  "steady", "GRADING", "the dashed check sits unfinished", ""),
 (14, 4, W("discipline"), "tap", "the printed words DISCIPLINARY ACTIONS",
  "light at the end of the sentence and the magnifier lifts off the page",
  "steady", "DISCIPLINE", "LAPPY nods once", ""),
 (15, 5, 0.0, "whoosh", "the binder page",
  "pulls back and away into two equal rows of schoolhouses on equal paper, JUNEAU on the left under rain and a steep green mountain, FAIRBANKS on the right in ice fog and spruce, split by a hard seam",
  "curious", "IT'S GUIDANCE", "rain streaks on the left, fog drifts on the right",
  "rehook: the one desk pulls back to two whole towns of schools, the turn from mandatory to it's guidance, so how far does it reach"),
 (16, 5, W("twenty"), "clack", "a brass 2025 date tag",
  "drops on a chain down the centre seam and swings to a stop",
  "steady", "IN 2025", "the tag's chain sways", ""),
 (17, 5, W("Juneau"), "thock", "one handbook page",
  "drops from above and lands on the roof of ONE Juneau high school, its AI line under ACADEMIC DISHONESTY, under a banner rail reading NO DISTRICT-WIDE POLICY, the other Juneau schools left plain at the same light",
  "steady", "JUNEAU · ONE SCHOOL'S HANDBOOK", "the page settles with a small puff", ""),
 (18, 5, W("Fairbanks"), "cascade", "one policy sheet",
  "lands on the first Fairbanks schoolhouse and the same sheet copies across the whole row, one after another, under a banner reading DISTRICT-WIDE POLICY",
  "steady", "FAIRBANKS · DISTRICT POLICY", "each copy lands with the same small puff", ""),
 (19, 6, 0.0, "pencil", HAND,
  "comes in from the frame edge with the red pen over the quiz sheet at the centre, reads LAPPY's dashed grey check and inks it SOLID in red with one firm stroke, LAPPY beaming beside it in low afternoon light",
  "warm", "GUIDANCE SAYS · A PERSON OVERSEES YOUR GRADE", "LAPPY's hinge lifts proudly", ""),
 (20, 6, W("Does"), "chime", LAP,
  "turns its camera eyes to the window, where frost draws a faint dashed row of schoolhouses on the glass and glints, then blinks its shutters once while the solid red check stays on the quiz",
  "curious", "DOES YOUR DISTRICT?", "the frost glints in the low sun", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({21: "on-object", 2: "on-object", 5: "on-object", 6: "on-object", 7: "on-object", 10: "on-object", 13: "on-object", 14: "on-object", 16: "on-object"})
CLAIM_MAP = {1: ["narration"], 2: ["c6"], 3: ["c7"], 4: ["c1"], 5: ["c1"], 21: ["c3"], 6: ["c3"], 7: ["c3"], 8: ["c5"], 9: ["c8"],
             10: ["c6", "c7"], 11: ["c7"], 12: ["c7"], 13: ["c7"], 14: ["c7"], 15: ["c5"], 16: ["c9", "c10"], 17: ["c10"], 18: ["c9"], 19: ["c7"], 20: ["c9"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "school-desk-noon", "macro-closeup", "centered-hero-lowerthird", "diagonal-reach", "single-object-hero", "", "", "The draft",
  "Close on LAPPY on a birch desk at noon, the window behind full of salmon sky over snowy spruce and white peaks; LAPPY stitches a dashed grey check onto a quiz; the oat guidance binder on the shelf behind flicks up seven tabs and one, OVERSIGHT, rises so its shadow falls across the dashed check"),
 (2, 1, "data-panel", "medium", "eye", "official-corridor-proclamation", "eye-level-immersive", "stacked-layers", "vertical-descent", "data-as-subject", "whip-pan", "travel", "The proclamation",
  "A plain official corridor wall beside the Alaska flag: the governor's proclamation unrolls, a gold seal stamps its foot over the ribbon COMPUTER SCIENCE EDUCATION WEEK, a second length unrolls its WHEREAS clauses, the one AI line peels off as a printed ribbon and three slips SAFELY · ETHICALLY · EFFECTIVELY snip off it and drift away down the corridor"),
 (3, 3, "push-detail", "insert", "high", "desk-open-binder-three-quarter", "top-down-map", "single-object-void", "vertical-descent", "single-object-hero", "match-cut", "travel", "The word",
  "The signature: a high three-quarter over the open oat binder in front of LAPPY: a grey page of body text, then the OVERSIGHT tab flips to its printed sentence, the magnifier lands and MANDATORY highlights inside it while LAPPY leans in, then DECISIONS THAT DIRECTLY IMPACT STUDENTS, GRADING and DISCIPLINARY ACTIONS light along the same line"),
 (4, 5, "two-up", "extreme-wide", "high", "two-towns-school-rows", "orbital-aerial", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "whip-pan", "travel", "How far",
  "The page pulls back into two equal rows of schoolhouses on equal paper, Juneau (rain, a steep mountain) and Fairbanks (ice fog, spruce), under IT'S GUIDANCE: a 2025 tag drops on the seam, one Juneau high school takes its handbook page under NO DISTRICT-WIDE POLICY with the rest left plain, and one policy sheet copies across the Fairbanks row under DISTRICT-WIDE POLICY"),
 (5, 6, "subject-portrait", "medium", "eye", "school-desk-afternoon", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "match-cut", "carry", "The final mark",
  "The callback: the same desk in low afternoon light; the teacher's hand reads LAPPY's dashed check and inks it solid red in one stroke while LAPPY beams, then LAPPY looks to the window where frost draws a faint dashed row of schoolhouses"),
]

AMBIENT = {1: "a quiet classroom at noon, a radiator tick", 2: "a school hallway, a far door, the flag's rope tapping", 3: "close room tone, paper",
           4: "rain on glass on the left, a soft winter wind on the right", 5: "the classroom in the afternoon, the radiator"}
CENTER = {1: "LAPPY at x430 y1060 and the quiz at x700 y1150", 2: "the scroll at x560 y880", 3: "the open binder at x540 y1000", 4: "the two rows at x270 and x810 y1000", 5: "the quiz and hand at x640 y1120"}
HERO = {
 1: ("LAPPY + dashed check on the quiz + binder with seven tabs + Alaska flag", "primary LAPPY and the dashed check 55%, secondary the binder 25%, tertiary the window 20%"),
 2: ("proclamation scroll + gold seal + WHEREAS ribbon + three slips + Alaska flag", "primary the scroll's words 55%, secondary the seal and flag 30%, tertiary the hall 15%"),
 3: ("open binder page + magnifier + MANDATORY highlight + LAPPY leaning in", "primary the printed sentence 50%, secondary LAPPY 30%, tertiary the quiz 20%"),
 4: ("two equal rows of schoolhouses + sheets + 2025 tag + seam", "primary the sheets on schools 55%, secondary the towns 30%, tertiary the plates 15%"),
 5: ("quiz at centre + hand at the edge + red solid stroke + LAPPY + frost window", "primary the stroke 45%, secondary LAPPY 35%, tertiary the window 20%"),
}
PARTS = {1: 46, 2: 46, 3: 48, 4: 44, 5: 44}
KICKS = ()
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "dollyThrough", 4: "riseWith", 5: "truckAcross"}

PALETTE = ('Noon schoolroom: chalkboard jade #1F3D36, chalkdust #DDE6DF, birch desktop #E6D5B0, parchment wall #F4EFE3, winter-noon salmon horizon #E7A9A0, winter periwinkle #8FA7C2, drift glare #F1F4F6, LAPPY slate #5E6B78 with seafoam screen #BDF2DC, graphite cord #2B2F36, oat card folder #D9C79E, marigold highlighter #F7C77E, scarlet ink #D2302C reserved for the one solid human mark')


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-10", "slug": "the-final-mark", "title": "The Final Mark",
        "concept": ("On December 7th, his first day in office, Governor Jonathan Kreiss-Tomkins proclaimed December 7th to 13th Computer Science Education Week; the proclamation's WHEREAS says AI requires a focus on AI literacy and training so students have the skills to use AI safely, ethically and effectively. "
                    "Alaska's education department already has K-12 AI guidelines (presented to the State Board October 9th, 2025): seven guiding principles, a recommendation to move beyond bans (per Alaska Public Media), and in the Oversight principle the word mandatory, robust human oversight for any decision that directly impacts students, such as grading or disciplinary actions. "
                    "It's guidance, and in 2025 the AI rules ranged from one Juneau school's handbook to a district-wide Fairbanks policy. "
                    "Drawn: LAPPY, a school laptop whose face is its hardware, HELPS by drafting dashed grey checks; only a person's hand makes a mark solid in red. The proclamation is a document on a school hallway wall beside the Alaska flag, read under a magnifier. The guidance is an oat binder LAPPY opens and reads; MANDATORY highlights inside its printed Oversight sentence. The page pulls back into two equal rows of six schools: one Juneau high school lit with its handbook under NO DISTRICT-WIDE POLICY, the rest plain; one Fairbanks sheet copied across the row under DISTRICT-WIDE POLICY. The hand inks LAPPY's dashed check solid while LAPPY beams. "
                    "The governor is never drawn; no student face; nothing slams on or freezes the laptop; no claim the guidance is binding, adopted or law; no named Arctic range."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "diagonal-reach", "hero_treatment": "single-object-hero", "layout": "centered-hero-lowerthird",
                        "register": "daylit-classroom-gadget-comedy", "palette": PALETTE, "camera_strategy": "crane-down-then-split",
                        "light_story": "noon window light on the desk, a warm hall light pool on the proclamation, one neutral daylight on two towns, low afternoon sun for the final stroke",
                        "metaphor": "a dashed draft mark a laptop makes that only a person's hand inks solid"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-09 'The Pen' was a dark theatre stage with a faced legal pad, a raven and a PEN passed to a raised hand; this film has no pen loop: its throughline is a dashed draft mark that only a person makes solid, on a daylit desk, a hallway wall and two rows of schools. 12-08 a rain harbor at water level, 12-07 a dusk rooftop with a drone pod on a rulebook. "
                            "Honest overlaps: 12-09 and 12-08 also had faced object heroes (here a gadget whose face is its hardware); a red pen appears once, in the human hand at the button, as the instrument of the solid mark, never chased; 12-07 also had a binder (here the state's guidance, read under a magnifier, never a weight); 10-05 was a school AI rules film as a hallway of doors (here no doors, a single desk and two school rows)."),
        "treatment": {"title": "The Final Mark", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Close on LAPPY, a slate school laptop whose camera eyes sit in its top bezel, mid-bounce on a birch desk at noon, its cord arm stitching a dashed grey check onto a quiz, the oat guidance binder on the shelf behind, salmon sky in the window, the headline burned in",
                 "headline": "ONE WORD STANDS OVER YOUR GRADE", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is LAPPY's dashed draft check; the last shot is the same check inked solid red by a person's hand while LAPPY beams, then a dashed row of schools frosts on the window and LAPPY blinks."},
        "open_loop": {"plant_t": round(b_at(3) + 0.3, 3), "pay_t": b_at(19), "plant_glow_s": 0.5, "plant_sfx": "pop",
                      "what": "Does LAPPY's dashed check become final, and who makes it final? Planted when the OVERSIGHT tab's shadow falls across the dashed check; paid when the teacher's hand inks that check solid red"},
        "throughline": {"object": "the quiz check mark", "lands_in_button": "inked solid red by the teacher's hand while LAPPY beams",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 a dashed grey draft check stitched by LAPPY"},
                            {"at_s": b_at(13), "state": "T1 still dashed beside the binder as GRADING lights in the printed sentence"},
                            {"at_s": b_at(19), "state": "T2 inked solid red by a person's hand"}]},
        "reveals": [
            {"t": b_at(2), "type": "build-on", "what": "seven tabs flick up along the binder one after another", "hold_s": 0.5},
            {"t": b_at(15), "type": "scale-pullback", "what": "from one binder page the view pulls back to two whole towns of schools", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.95}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 0.9}, {"line": 5, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(15), 3), "level": 0.5}, {"at_s": round(b_at(15) + 1.0, 3), "level": 1.05},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(10), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(19), "button_pattern": "callback", "interrupt_at": b_at(15), "extra_dips": []},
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
