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
CARD = "the cream TEACHER'S RULES card with a violet border, clipped to the top edge of Lappy's lid"
HAND = "the teacher's hand in an oatmeal heather cuff holding a violet fountain pen"
PENCIL = "a stubborn cedar pencil with two dot eyes, a pink eraser and a graphite tip"
MARKER = "the district's fat graphite-grey marker with a FNSBSD clip, never a pencil"
HOUSE = ("a dollhouse cutaway of one Fairbanks school, six classrooms in a 3 by 2 grid plus a narrow district office cell at ground floor right, "
         "every classroom desk with its own Lappy under its own violet-bordered card, most lids shut")
# Gate 0B round 2 lid set (0D's 20-degree neighbour rule waived, it can't hold with most lids shut): frame one top row left to right
# 0, 10 (Lappy's top-middle room) and 5, ground row 10, 0 and 75. After S3's three notches Lappy's room stands at 35, so the
# pullback and the rise show 0, 35, 5 / 10, 0, 75: four shut or barely cracked, two open, and the two open lids never share an edge.
LIDS_F1 = "the lids lean shut, top row left to right 0, 10 and 5 degrees with Lappy's top-middle room at the 10 degree crack, ground row 10, 0 and 75, the two fully shut rooms (top left, ground middle) carrying small snore bubbles"
LIDS_S3 = "four lids still shut or barely cracked (0, 5, 10 and 0 degrees, two with snore bubbles) and only two open, Lappy's top-middle room now at 35 degrees and the ground-right room at 75"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "tick", HOUSE,
  "sits in low apricot sun under the burned-in headline, " + LIDS_F1 + ", while a nickel clicker beside a tiny ring of faceless folding chairs on the front step ticks 22, 23, 25, and in the office cell a blank AI POLICY notepad lies under " + MARKER,
  "curious", "AI RULES, ONE DESK AT A TIME", "the spark in the one open ground-right room flickers", ""),
 (2, 0, W("dozen"), "pop", "a cream ABOUT sticker",
  "slaps over the clicker's count as the chair ring on the front step fills in",
  "busy", "ABOUT 24 PARENTS · A COMMUNITY CONVERSATION", "the clicker's needle wobbles and settles", ""),
 (4, 0, W("joined"), "snap", HAND,
  "enters as the camera finishes its dive down through the top-middle classroom's ceiling onto a single desk, the five other rooms sliding up and out of frame, and slaps the blank TEACHER'S RULES card into the clip on Lappy's lid with a SNAP, and the lid freezes at its 10 degree crack, neither shut nor free",
  "surprised", "TEACHER'S RULES", "Lappy's eyes go wide and its lid shivers at the crack", ""),
 (5, 0, W("schools"), "paper", "a blank white AI POLICY notepad with " + MARKER + " lying across it",
  "slides onto the far corner of the desk and a graphite box draws itself round its title",
  "earnest", "FAIRBANKS SCHOOLS · AI POLICY · WORK BEGINS", "the marker rolls a half turn on the pad", ""),
 (6, 0, W("News"), "ping", "a credit tag",
  "clips onto the notepad's top edge as Lappy leans its lid a hair toward the pad",
  "curious", "PER ALASKA'S NEWS SOURCE", "the tag swings once and hangs still", ""),
 (7, 1, 0.0, "thunk", "a cream enamel name plate with umber letters in raking sun",
  "slides in on the desk edge and settles, played straight",
  "steady", "SUPERINTENDENT LUKE MEINERT · AN INITIAL STEP", "a glint runs across the enamel", ""),
 (8, 1, W("generally"), "whoosh", "a long desk row of grey district laptops seen from overhead",
  "breathes in unison with most lids shut and snoring, the low sun raking across them, and only a few lids open with small sparks",
  "sleepy", "GENERALLY NOT ALLOWED · MOST CLASSROOMS · MEINERT", "one shut laptop lets out a tiny snore bubble", ""),
 (9, 1, W("classrooms"), "blip", "the spark on one open laptop in the row",
  "flickers twice while the snoring row holds still, and the camera settles on it for the graphic match",
  "calm", "", "the snore bubble pops", ""),
 (10, 2, W("teacher"), "scribble", HAND,
  "enters on 'teacher' and writes line one of violet scribble on the card, no letters legible, and the lid ticks open one notch from its 10 degree crack. The shot itself opens at the top of the line on a match cut that lands on Lappy's spark matching the row's spark, the blip carried over, so 'A' plays on the matched spark before the hand enters",
  "focused", "AI ON AN ASSIGNMENT · TEACHER SETS THE RULES", "Lappy's eyes follow the pen nib", ""),
 (11, 2, W("it"), "ratchet", HAND,
  "writes line two of violet scribble and Lappy's lid ratchets open a second notch, the spark a little brighter",
  "eager", "ONE LINE · ONE NOTCH", "Lappy leans forward on its rubber feet", ""),
 (12, 2, W("must"), "click", "Lappy's lid",
  "clicks open a third notch, to 35 degrees, as the third scribble line lands, the AI spark on its screen at its brightest",
  "eager", "LINE THREE · NOTCH THREE", "Lappy's eyes widen at its own spark", ""),
 (13, 2, W("rules"), "swell", "the camera",
  "pulls straight back off the card through the classroom's back wall into " + HOUSE + ", " + LIDS_S3 + ", each card in its own violet handwriting, while in the office cell the AI POLICY notepad sits still blank under " + MARKER,
  "wonder", "WHERE ALLOWED · TEACHER BY TEACHER", "a pen in the ground-right open room finishes a line while the shut rooms stay shut", ""),
 (14, 3, 0.0, "roll", PENCIL,
  "rolls to the middle of the desk with a stubborn hitch every half turn toward a brushed nickel scale, as Lappy squashes down and peeks over its keys",
  "stubborn", "MEINERT WOULD PREFER", "Lappy's eyes narrow at the pencil", ""),
 (15, 3, W("paper"), "thud", "a ream of paper",
  "drops onto the nickel scale's left pan, the right pan holding a small closed laptop lifting a little",
  "satisfied", "PAPER", "the beam dips once", ""),
 (16, 3, 0.3146, "clink", PENCIL,
  "hops up onto the left nickel pan beside the ream with a small metal clink",
  "proud", "PENCIL", "the beam dips a notch more", ""),
 (17, 3, W("books"), "slam", "a stack of school books",
  "lands on the left pan and the scale tips hard toward the paper side, the closed laptop rising",
  "satisfied", "PAPER · PENCIL · BOOKS · PREFERRED · MEINERT", "the scale beam wobbles twice and settles low on the paper side", ""),
 (18, 3, 0.7537, "blip", "Lappy",
  "lets its AI spark blink off, sheepish",
  "sheepish", "OFFLINE", "the pencil gives a small proud bounce", ""),
 (19, 4, 0.0, "whoosh", "a long rectangular shadow",
  "sweeps across the desk in the dollhouse's district office cell, beside the blank AI POLICY notepad and " + MARKER + ", ahead of something falling",
  "wary", "THE DISTRICT'S DRAFT", "the marker rolls a hair on the pad", ""),
 (20, 4, W("draft"), "boom", "a closed graphite-lettered DRAFT GUIDELINES folder",
  "drops onto the office desk beside the blank notepad with a heavy slap and a puff of dust, its flap shut",
  "startled", "DRAFT TECHNOLOGY GUIDELINES", "the marker jumps and rolls against the folder",
  ""),
 (21, 4, W("school"), "pin", "a tag on the folder",
  "pins onto its tab, and the flap lifts a crack and pats shut again",
  "curious", "NEXT SCHOOL YEAR · PLANNED", "a puff of dust settles off the flap",
  "rehook: the district's own rules arrive, tagged for next school year and still shut"),
 (22, 5, 0.0, "hush", "one folding chair on a honey gym floor, and a neutral seated parent stand-in with a boxed name label and no likeness",
  "is found by a single warm light on 'Parent' as the rest of the gym dims under his name, the parent sitting forward with a notebook on his knee, played straight with no gag",
  "worried", "LOGAN MULLUN · ONE PARENT", "he turns a page in the notebook", ""),
 (23, 5, W("thinking"), "tick", "a small nickel gear drawn on the parent's notebook page",
  "keeps turning under his own pen as he writes, the AI spark waiting in the margin, and he keeps turning the gear himself without handing it over",
  "concerned", "ONE PARENT · CRITICAL THINKING", "the spark hovers in the margin, unused", ""),
 (31, 5, W("can"), "bloom", "a small white-cyan AI spark",
  "drifts in from the dim edge of the gym and settles in the notebook page margin beside the parent's pen, unasked",
  "curious", "", "the parent glances at it once and goes back to his page", ""),
 (24, 6, 0.0, "clip", "a clipboard on a folding table at the gym's edge, reached by a truck along the floor",
  "clamps a statement card under its clip, the card sliding in from the side",
  "steady", "DANETTE PETERSON · UNION PRESIDENT · IN A STATEMENT", "the clip snaps shut and the board rocks once", ""),
 (25, 6, W("statement"), "stamp", "a round TEACHERS UNION rubber stamp",
  "thunks onto the statement card's corner and lifts away",
  "steady", "TEACHERS UNION", "the ink ring settles on the card", ""),
 (26, 6, W("plans"), "scratch", "a dashed graphite outline of a committee table with dashed chairs",
  "draws itself on the gym floor beside the folding table, line by line, still empty",
  "curious", "AD HOC AI COMMITTEE · PLANNED", "one dashed chair finishes a beat late", ""),
 (27, 7, 0.0, "click", LAPPY + ", the lid held at notch three from S3 (35 degrees), a fourth notch waiting on the blank last line, under the TEACHER'S RULES card",
  "waits as the teacher's violet pen uncaps with a click and hovers over the card's last line",
  "expectant", "THE LAST LINE", "Lappy's eyes flick up to the pen", ""),
 (28, 7, W("call"), "pop", "a violet chip",
  "pops in on the card's edge",
  "steady", "IF ALLOWED · TEACHER SPELLS OUT THE RULES", "the chip settles with a small bounce", ""),
 (29, 7, W("still"), "shimmer", "the card's empty bottom line",
  "glows as a dashed blank line under the violet pen tip, nothing written on it",
  "expectant", "", "the pen tip trembles a hair above the line", ""),
 (30, 7, 0.0, "swoosh", "the camera",
  "rises back up through the ceiling and out above the roof of the dollhouse school, the lids as the pullback left them, mostly shut, Lappy's room at 35 degrees and the ground-right room at 75, while " + MARKER + " hovers uncapped over the whole building and nothing is written, held after the last word",
  "curious", "AI RULES, ONE DESK AT A TIME", "the marker's shadow drifts across the roof", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({7: "lower-third", 8: "lower-third", 22: "lower-third", 24: "lower-third"})
CLAIM_MAP = {1: ["c1"], 2: ["c2", "c3"], 4: ["c8"], 5: ["c1"], 6: ["c1"], 7: ["c4"], 8: ["c7"], 9: ["c7"],
             10: ["c8"], 11: ["c8"], 12: ["narration"], 13: ["c8"], 14: ["c10"], 15: ["c10"], 16: ["c10"], 17: ["c10"], 18: ["c10"],
             19: ["c6"], 20: ["c6"], 21: ["c6"], 22: ["c13"], 23: ["c13"], 24: ["c15"], 25: ["c15"], 26: ["c15"], 31: ["c13"],
             27: ["narration"], 28: ["c7", "c8"], 29: ["narration"], 30: ["c8"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "high", "school-dollhouse-cutaway", "cross-section-cutaway", "grid-modular", "vertical-drop", "multiplicity-swarm", "", "", "Down into one desk",
  "Frame one is the dollhouse school under the headline, six classrooms with most lids shut and Lappy's top-middle room at a crack, a clicker on the front step counting ABOUT 24 PARENTS, then the camera dives through one ceiling onto one desk where the teacher's hand snaps the TEACHER'S RULES card onto Lappy's lid and the lid freezes at a crack, and a blank AI POLICY notepad with the district's graphite marker slides in"),
 (2, 1, "wide-establish", "wide", "overhead", "desk-row-overhead", "top-down-flat", "grid-modular", "horizontal-traverse", "multiplicity-swarm", "whip-pan", "travel", "Most lids shut",
  "Meinert's cream enamel plate in raking sun, then an overhead truck along a row of grey laptops breathing in unison, most shut and snoring and a few open with sparks, GENERALLY NOT ALLOWED · MOST CLASSROOMS, ending on one open laptop's spark"),
 (3, 2, "macro-closeup", "close", "eye", "classroom-desk-window", "three-quarter-counter", "centered-hero-lowerthird", "z-depth-pull", "single-object-hero", "match-cut", "build", "Teacher by teacher",
  "The signature: a graphic match from the row's spark to Lappy's spark, the teacher's violet pen writes three lines on the card and the lid opens one notch per line, then the camera pulls back through the wall into the dollhouse, six cards in six hands, most lids still shut and Lappy's now one of only two open, the district's notepad still blank"),
 (4, 3, "two-up", "medium", "low", "desk-scale", "eye-level-immersive", "fullbleed-split", "vertical-drop", "dual-subject", "push-in", "carry", "The pencil's case",
  "The fair case: PAPER, the cedar pencil and BOOKS drop one by one onto a nickel scale that tips against a small closed laptop, PAPER · PENCIL · BOOKS · PREFERRED, and Lappy's spark blinks off sheepishly"),
 (5, 4, "push-detail", "insert", "overhead", "dollhouse-office-topdown", "top-down-flat", "single-object-void", "vertical-drop", "single-object-hero", "carried-element", "carry", "The draft lands",
  "The rehook in the district's own office cell: a long shadow sweeps the desk beside the blank notepad and the graphite marker, a closed DRAFT TECHNOLOGY GUIDELINES folder slaps down, tagged NEXT SCHOOL YEAR · PLANNED"),
 (6, 5, "wide-establish", "medium", "high", "school-gym-floor", "one-point-vanishing", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "match-action", "travel", "One parent, one statement",
  "One warm light finds one chair in a dim gym, LOGAN MULLUN · ONE PARENT, an AI spark drifting into his notebook margin on 'AI can do' while he turns a critical-thinking gear himself, then a truck along the floor to a folding table where a clipboard clamps Danette Peterson's statement, a TEACHERS UNION stamp lands and a dashed committee table draws itself, AD HOC AI COMMITTEE · PLANNED"),
 (7, 7, "subject-portrait", "medium", "eye", "classroom-desk-window", "three-quarter-counter", "centered-hero-lowerthird", "vertical-rise", "multiplicity-swarm", "match-cut", "match", "Who writes next",
  "Lappy's desk again, the lid held at notch three, the violet pen uncapping over the card's empty last line, IF ALLOWED · TEACHER SPELLS OUT THE RULES, then the camera rises out through the roof to the frame-one dollhouse with the district's graphite marker hovering over the whole building and nothing written"),
]

AMBIENT = {1: "classroom room tone and a faint radiator tick", 2: "classroom room tone and a soft unison snore", 3: "classroom room tone and a far school hallway murmur",
           4: "classroom room tone", 5: "office room tone and a paper hush", 6: "a large quiet gym room tone with a faint light hum",
           7: "classroom room tone and a faint radiator tick"}
CENTER = {1: "the headline y450 to 600, the dollhouse roof line y620 to 700, two floors y700 to 940 and y940 to 1180 inside x120 to 850, three rooms of about 237 px each with 6 px plaster walls #EDE3D3, the office cell x856 to 960 y940 to 1180, the front step y1190 to 1320 with the clicker x160 to 360 and the chair ring x380 to 640, then Lappy x300 to 780 y700 to 1200 with the lid crack at x540 y900, the card on the lid y700 to 820, the notepad x700 to 960 y1080 to 1260",
          2: "the enamel plate x200 to 880 y880 to 1040, then the laptop row across x60 to 1020 y600 to 1250, the matched spark at x540 y900",
          3: "the card x240 to 840 y600 to 1100 with the spark at x540 y900, then the cutaway on the S1 ground plan, six rooms in a 3 by 2 grid inside x120 to 850 y700 to 1180, the office cell x856 to 960 y940 to 1180",
          4: "the scale x200 to 880 y700 to 1250, the pencil at x300 y1150, Lappy peeking at x820 y1150",
          5: "the office desk x200 to 880 y700 to 1250, the folder x260 to 820 y720 to 1160, the notepad and marker x620 to 900 y1000 to 1200, the tag on the tab at x320 y740",
          6: "the lit chair x400 to 680 y760 to 1250, then the clipboard x180 to 520 y700 to 1200 and the dashed table x560 to 960 y900 to 1250",
          7: "Lappy x300 to 780 y700 to 1200 with the lid crack at x540 y900, the pen over the card at y760, then the dollhouse on the S1 ground plan (roof line y620 to 700) with the marker above the roof at y480 to 560"}
HERO = {
 1: ("dollhouse school + six Lappys + clicker and chair ring + Lappy + TEACHER'S RULES card + teacher's hand + AI POLICY notepad + graphite marker", "primary the dollhouse then Lappy and the card 55%, secondary the hand 25%, tertiary the clicker and notepad 20%"),
 2: ("enamel plate + row of grey laptops + snores + one spark", "primary the laptop row 60%, secondary the plate 25%, tertiary the spark 15%"),
 3: ("card + violet pen + Lappy's lid + dollhouse school cutaway + six Lappys + blank notepad + graphite marker", "primary the cutaway lid angles 50%, secondary the card and pen 30%, tertiary the blank notepad 20%"),
 4: ("cedar pencil + nickel scale + ream + books + small laptop + Lappy", "primary the scale 45%, secondary the pencil 35%, tertiary Lappy 20%"),
 5: ("office desk + DRAFT GUIDELINES folder + shadow + tag + notepad + graphite marker", "primary the folder 60%, secondary the marker and notepad 25%, tertiary the tag 15%"),
 6: ("gym floor + lit chair + parent stand-in + notebook gear + clipboard + statement card + union stamp + dashed committee table", "primary the parent then the statement card 50%, secondary the dashed table 30%, tertiary the gear and stamp 20%"),
 7: ("Lappy + card + violet pen + dollhouse school + graphite marker", "primary the card and pen then the dollhouse 50%, secondary Lappy 30%, tertiary the marker 20%"),
}
PARTS = {1: 52, 2: 40, 3: 56, 4: 40, 5: 34, 6: 44, 7: 48}
KICKS = (20,)
CAMERA = {1: "craneDown+dollyThrough", 2: "truckAcross", 3: "dollyThrough", 4: "craneDown", 5: "craneDown", 6: "truckAcross", 7: "riseWith"}

PALETTE = ("A Fairbanks classroom in the last hour of December sun: a frosted window glowing apricot #F6B98A to pale gold #FBE0AE over pink-lit snow #F2D6CC "
           "and a cool snow-dusted ridge #8494AA with bare birch trunks #D9D4CC, a desaturated brick wall #8C4635 with grout #6A3328 falling to umber on the right, "
           "a birch desk #E4C796 with grain #C79F68, LAPPY in dove grey #B9B4AC with a charcoal bumper #3C3836, a white-cyan AI spark #CFF4FF, TEACHER'S INK "
           "fountain-pen violet #5B36C2 kept to the teacher's handwriting, pen, card borders and closing chip, the district's marker and draft marks in graphite "
           "#6F737A, brushed nickel #A9AEB4 props, a cedar pencil #B97A45 with a pink eraser #E58C86, a honey gym floor #D39B4E, warm umber-black shadow #24140F")

FP_PALETTE = "Brick #8C4635, birch #E4C796, apricot #F6B98A glow, dove #B9B4AC laptop, violet #5B36C2 handwriting, nickel #A9AEB4, honey #D39B4E gymnasium, umber #24140F"


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-25", "slug": "one-desk-at-a-time", "title": "One Desk at a Time",
        "concept": ("The Fairbanks North Star Borough School District has started work on a policy for AI in its classrooms, opening with a community conversation "
                    "about two dozen parents took part in (Alaska's News Source). Superintendent Luke Meinert says AI is generally not recommended or allowed in most "
                    "classrooms, a teacher who allows it on an assignment has to spell out the rules, he'd prefer paper, pencil and books when a lesson can go offline, "
                    "and the district plans to roll out draft technology guidelines next school year. One parent, Logan Mullun, worries AI can do students' critical "
                    "thinking. Teachers union president Danette Peterson says in a statement the union plans an AI committee. The one point, right now it is mostly the "
                    "teacher's call and the rules are only starting. Drawn as a dollhouse school where most classroom laptop lids sit shut, then one desk, "
                    "LAPPY, whose lid opens one notch per line the teacher writes, while the district's graphite marker hasn't written yet. Never adopted, passed or banned, "
                    "no event date, one parent and one union president, never a bloc, no humor at Mullun."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "vertical-drop", "hero_treatment": "multiplicity-swarm", "layout": "grid-modular",
                        "register": "a dollhouse school where most laptop lids sit shut, a dive into one desk where the lid opens a notch per line the teacher writes, and a district marker that hasn't written yet", "palette": FP_PALETTE,
                        "camera_strategy": "a high cutaway of a whole school diving through one ceiling to a desk, an overhead truck along a laptop row, a graphic-match macro pulling back through the wall into the cutaway, a low two-up on a scale, a top-down on the district office desk, a gym truck from one lit chair to a folding table, then a rise out through the roof to frame one",
                        "light_story": "one low December sun raking in from back-left through every room's window, long shadows across birch, violet ink the only saturated accent, a single warm pool on one chair in a dim gym",
                        "metaphor": "a school as a dollhouse of mostly shut lids, the few open ones opened by their own teacher's handwriting, while the district's marker hovers unwritten"},
        "signature_shot": 3,
        "palette": FP_PALETTE,
        "divergence_note": ("Against the last films: 12-24 an indigo blue-hour photo studio #232A5C with a concrete plinth, a graphite phone, a yellow #FFC531 accent and a centred "
                            "single object on a surface with a hand turning a dial, ending on the exact frame-1 sound. This film opens on a whole building, not an object, keeps "
                            "the notch-per-line idea as a mid-film macro, and its button rises out above the roof with a different sound from frame 1. 12-23 sunlit teal water and "
                            "a teal chart #0F2E30 with a vertical cross-section stack rising; here the cutaway is entered by a descent. 12-22 a periwinkle clinic #9AA6D6 over an "
                            "aubergine floor. Against the closest prior story, 12-11's per-syllabus AI rules (butter plaster #EADFC2, oak, teal-ink lockers #2F5560, a cobalt door "
                            "#2F57B8 for faculty power, brass #C9A24A, a birch table #E8DCC0 under low lemon December-afternoon sun, a hallway of ClassroomDoors), the honest overlap "
                            "is a birch desk and low December sun. The differences: an apricot sunset rather than lemon midday, desaturated brick rather than butter plaster, "
                            "fountain-pen violet #5B36C2 for the teacher's ink rather than cobalt (the art director's pick; 12-24 had a small pale violet Siri chip #B7A6F0 with #4B3F8C type on an indigo field, while here violet is a saturated fountain-pen hue carrying the whole accent license on warm brick), brushed "
                            "nickel and cream enamel with no brass anywhere, no doors, no corridor, and a vertical dollhouse rather than a horizontal hallway. The hero is a "
                            "faced laptop, a new asset, unlike DialPhone (12-24) and Wedge (12-23)."),
        "treatment": {"title": "One Desk at a Time", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A dollhouse cutaway of one Fairbanks school in low apricot sun, six classrooms with dove grey laptops under violet-bordered cards, most lids shut and one at a crack, a nickel clicker ticking on the front step beside a tiny ring of chairs, the headline AI RULES, ONE DESK AT A TIME burned in above",
                 "headline": "AI RULES, ONE DESK AT A TIME", "name": "Fairbanks schools", "motion_by_s": 0.3,
                 "loopback": "The last beat rises out through the roof back to the frame-one dollhouse, most lids still shut and Lappy's now open at notch three, with the district's graphite marker hovering over the building, so the end frame is the first frame seen from a hair higher."},
        "open_loop": {"plant_t": b_at(4), "pay_t": b_at(28), "plant_glow_s": 0.5, "plant_sfx": "snap",
                      "what": "The blank card snapping onto Lappy's lid asks who sets the AI rule on this desk. The middle shows the teacher's lines opening the lid and a school where most lids stay shut, the fair case weighs paper and the district's closed draft, and the button answers for now, mostly the teacher's call, with the card's last line left blank and the district's marker hovering over the whole school"},
        "throughline": {"object": "the TEACHER'S RULES card on Lappy's lid", "lands_in_button": "the card's empty last line glows under the teacher's violet pen, then the rise shows the district's marker over every card in the building",
                        "states": [
                            {"at_s": b_at(4), "state": "T0 snapped onto the lid blank, the lid freezes at a crack"},
                            {"at_s": b_at(10), "state": "T1 written on line by line, the lid opens a notch per line"},
                            {"at_s": b_at(13), "state": "T2 multiplied, every classroom's card in its own hand"},
                            {"at_s": b_at(29), "state": "T3 its last line still blank under the pen, the marker unwritten above the roof"}]},
        "reveals": [
            {"t": b_at(13), "type": "scale-pullback", "what": "the camera pulls back off one desk's card through the wall into the dollhouse school where most lids sit shut and Lappy's is one of only two open", "hold_s": 0.8},
            {"t": b_at(30), "type": "scale-pullback", "what": "the camera rises from the card out above the roof, the district's marker hovering over the whole building", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(19) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(20) - 0.5, 3), "level": 0.9}, {"at_s": round(b_at(20) - 0.45, 3), "level": 0.0}, {"at_s": round(b_at(20) - 0.02, 3), "level": 0.0},
            {"at_s": round(b_at(20), 3), "level": 1.1}, {"line": 5, "offset": 0.0, "level": 0.45}, {"line": 6, "offset": 0.0, "level": 0.8},
            {"line": 7, "offset": 0.0, "level": 1.0},
            {"at_s": round(b_at(30) - 0.05, 3), "level": 1.0}, {"at_s": round(b_at(30) + 0.03, 3), "level": 0.6},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(19) - 0.3, 3), "riser_at": round(b_at(19), 3), "silence_at": round(b_at(20) - 0.45, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "button_sfx": "a rising swoosh out through the roof, not the frame-1 tick", "extra_dips": [], "ambience": ["room"]},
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
        if row[0] == 30:
            B[i] = (row[0], row[1], round(1 + 0.12 / dur, 4)) + row[3:]
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        # Gate 0C round 2 cut three short plates; such a beat paints no text and says so (no plate reads in `shows`).
        if not bt["draw"]["annotation"]:
            bt["draw"]["annotation"] = "none"
        if bt["draw"]["action"].startswith("rises back up through the ceiling"):
            bt["phrase"] = "open."
        # keys 16 and 18 sit inside their words by line fraction (metronome), so name the word they land in
        if bt["draw"]["action"].startswith("hops up onto the left nickel pan"):
            bt["phrase"] = "pencil and books if"
        if bt["draw"]["action"].startswith("lets its AI spark blink off"):
            bt["phrase"] = "offline."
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
