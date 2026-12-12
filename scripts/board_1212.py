#!/usr/bin/env python3
"""2026-12-12 "The Card Stays": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1212.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1212.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
CARD = "PUNCHY, Juneau's manila time card (its NAME line printed with the town's name, its eyes the printed IN and OUT stamp boxes, its body a grid of HOURS OF WORK cells), seated upright in its slot in a cedar card rack on a snow-dusted float dock in Gastineau Channel"
PUNCH = "a steel AI punch with a small AI die on its head, its own gunmetal material"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "punch", PUNCH,
  "drops in over " + CARD + " and lifts the first hour cell out of its grid as a round orange plug, while Punchy watches it with curious eyes and stays seated, downtown's roofline, the low girder Douglas bridge and snowy Mount Roberts and Mount Juneau across the water behind",
  "curious", "JUNEAU · BY 2035", "the plug spins in the punch's jaw", ""),
 (2, 0, W("fifteen"), "pop", "the AI punch",
  "hops across Punchy's grid lifting plugs out in two uneven clusters until 8 of 50 cells are open, orange rims glowing",
  "curious", "15.9% OF THE WORK", "Punchy's stamp-box eyes follow each plug", ""),
 (3, 0, W("Workforce"), "pin", "a paper source tag on twine",
  "is pinned to the rack's corner post with a tack and swings once, a smaller NOT A STATE FORECAST slip pinned under it",
  "steady", "WORKFORCE 2100 · AN INDEPENDENT MODEL", "the tag's twine sways in the wind", ""),
 (4, 1, 0.0, "glass", "the eight orange plugs",
  "tumble down into a glass jar on the dock whose counter window stays blank for the first half second, then locks on its number as the narrator says it while the jar keeps filling",
  "curious", "2,820 JOBS' WORTH OF WORK", "the jar's lid rattles as it seats", ""),
 (5, 1, W("second"), "flap", "a split-flap board on the freight shed wall beside the dock, column one headed WORK AI TAKES OVER",
  "flaps its rows through and stops with ANCHORAGE at row 1 and a manila JUNEAU tab at row 2",
  "steady", "#2 OF 30 AREAS · ANCHORAGE #1", "the flaps' clatter echoes off the shed", ""),
 (6, 2, 0.0, "swoosh", "a second column on the split-flap board",
  "slides in on a rail beside the first, its header flapping to JOBS LOST IN SHRINKING OCCUPATIONS",
  "curious", "MOST OF IT · WORKERS WHO KEEP THEIR JOBS", "the rail squeaks as it stops", ""),
 (7, 2, W("stay"), "flutter", "the second column's 30 rows",
  "flap through their places in a ripple from top to bottom",
  "steady", "JOBS LOST IN SHRINKING OCCUPATIONS", "the ripple's dust drifts off the board", ""),
 (8, 2, W("shrinking"), "pencil", "a graphite tie line",
  "draws itself from the JUNEAU tab at row 2 of column one across the gap and down the face of column two",
  "curious", "SAME TOWN · TWO MEASURES", "the line's pencil tip scratches", ""),
 (9, 2, W("seventeenth"), "clack", "the JUNEAU tab in column two",
  "flaps up at row 17 and the tie line lands on it with a small graphite dot, column one's JUNEAU still at row 2",
  "steady", "#17 OF 30 ON JOBS LOST", "the board's frame settles", ""),
 (10, 3, 0.0, "fade", "a blue OFFICE AND ADMIN WORK rack on the dock, seen from high above",
  "dims 2 of its 9 slots to dashed outlines with a small 2035 tag, its other cards staying put, a tall piling and a strip of channel between it and the next rack",
  "uneasy", "OFFICE AND ADMIN WORK · −532 BY 2035", "the dashed slots' outlines flicker as they set", ""),
 (11, 3, W("health"), "press", "a sea-glass HEALTH CARE SECTOR rack across the piling",
  "has a small press at its top stamp out one new sea-glass card that drops into a new slot, 1 new slot in 6",
  "warm", "HEALTH CARE SECTOR · +379 BY 2035", "the press's arm springs back", ""),
 (12, 4, 0.0, "door", "the dock",
  "splits into two panels side by side, left MAIN CASE and right drawn in dashed blueprint lines, each with a copy of Punchy's 8 open holes and a canvas sack",
  "curious", "MAIN CASE", "the split line settles with a click", ""),
 (13, 4, W("takes"), "cascade", "the left panel's sack",
  "tips and pours new sea-glass work cells that fill all 8 of its card's holes",
  "warm", "NEW DEMAND · NEW WORK", "the filled cells wobble and settle", ""),
 (14, 4, W("gains"), "ding", "the left panel's counter",
  "opens its window on +489 with a ding",
  "warm", "+489 JOBS BY 2035", "the counter's shutter bounces", ""),
 (15, 4, W("stress"), "thock", "the right panel",
  "switches on with a neutral click, its blueprint lines inking in and a hanging tag swinging on a plain lever",
  "curious", "STRESS TEST, NOT A FORECAST", "the tag swings and settles",
  "rehook: the second panel switches on beside the first, the same card in a different case"),
 (16, 4, W("quarters"), "rattle", "the right panel's sack",
  "tips and pours sea-glass cells that fill only 6 of its card's 8 holes, 2 holes left open and orange",
  "uneasy", "NEW DEMAND REPLACES ONLY 3/4", "the sack's empty corner flops", ""),
 (17, 4, W("loses"), "clunk", "the right panel's counter",
  "opens its window on −173 with a dull clunk",
  "steady", "−173 JOBS · STRESS TEST", "the counter's shutter judders", ""),
 (18, 5, 0.0, "shimmer", CARD,
  "sits in its slot exactly as in the first shot, 8 of 50 cells open and glowing, while the Douglas bridge's lights click on one by one across the water",
  "steady", "15.9% OF THE WORK", "the bridge lights' reflections shimmer", ""),
 (19, 5, W("work"), "click", CARD,
  "blinks its stamp-box eyes as the AI punch comes to rest on the rack's top rail just right of its top corner, the punch's long shadow raking left across the card's top edge",
  "steady", "\"WORK, NOT PEOPLE\" · WORKFORCE 2100", "the punch's die glints", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({3: "on-object", 5: "on-object", 7: "on-object", 10: "on-object", 11: "on-object", 14: "on-object", 15: "on-object", 17: "on-object"})
CLAIM_MAP = {1: ["c2"], 2: ["c3"], 3: ["c1"], 4: ["c2"], 5: ["c5"], 6: ["c23"], 7: ["c19"], 8: ["narration"], 9: ["c19"],
             10: ["c10"], 11: ["c13"], 12: ["c8"], 13: ["c8", "c14"], 14: ["c8"], 15: ["c14"], 16: ["c14"], 17: ["c14"],
             18: ["c3"], 19: ["c20"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "float-dock-card-rack", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "", "", "The punch",
  "On a snow-dusted float dock in Gastineau Channel at bright midday, downtown, the low girder Douglas bridge and snowy Mount Roberts and Mount Juneau behind, Punchy, Juneau's time card, sits in its cedar rack slot; a steel AI punch lifts 8 of its 50 hour cells out as orange plugs in clusters while Punchy watches, and a WORKFORCE 2100 source tag is pinned to the rack post"),
 (2, 1, "data-panel", "wide", "eye", "freight-shed-splitflap-board", "instrument-screen", "grid-modular", "assemble-build", "data-as-subject", "hard-cut", "build", "Second of thirty",
  "The plugs fill a glass jar whose counter locks on 2,820 JOBS' WORTH OF WORK, then a split-flap board on the freight shed wall flaps column one, WORK AI TAKES OVER, to ANCHORAGE at row 1 and JUNEAU at row 2"),
 (3, 2, "macro-closeup", "close", "low", "splitflap-two-columns", "instrument-screen", "stacked-layers", "vertical-descent", "data-as-subject", "match-cut", "carry", "Seventeenth",
  "The signature shot, low and close on the board: a second column slides in headed JOBS LOST IN SHRINKING OCCUPATIONS, its rows ripple, a graphite tie line draws from JUNEAU at row 2 down column two and lands on JUNEAU at row 17, held"),
 (4, 3, "wide-establish", "extreme-wide", "high", "dock-two-racks-piling", "orbital-aerial", "stacked-layers", "assemble-build", "multiplicity-swarm", "hard-cut", "build", "Where it bites",
  "From high above the dock: a blue OFFICE AND ADMIN WORK rack dims 2 of 9 slots to dashed outlines with a 2035 tag; across a piling and a strip of water a sea-glass HEALTH CARE SECTOR rack's own press stamps out one new card into a new slot"),
 (5, 4, "two-up", "medium", "eye", "split-dock-two-cases", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "data-as-subject", "hard-cut", "travel", "Two cases",
  "The dock splits into two panels: left MAIN CASE, a sack fills all 8 holes in a copy of Punchy's grid with sea-glass new work and the counter opens on +489; right, a dashed blueprint panel switches on, STRESS TEST, NOT A FORECAST, its sack fills only 6 of 8 holes and its counter opens on -173"),
 (6, 5, "push-detail", "close", "eye", "float-dock-card-rack-lights", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "match-cut", "match", "Work, not people",
  "Back to the first framing: Punchy in its slot with its 8 holes, the Douglas bridge's lights clicking on across the water, the quote WORK, NOT PEOPLE over it; the AI punch settles on the rack's top rail and its shadow lies on Punchy's top edge, matching frame 1"),
]

AMBIENT = {1: "harbour wind, water lapping on a float, a far gull", 2: "the shed's wind, a far gull", 3: "the shed's wind, flaps settling", 4: "high harbour wind, far traffic on the bridge",
           5: "water lapping at the float, harbour wind", 6: "harbour wind, the bridge lights' hum"}
CENTER = {1: "PUNCHY at x540 y980 and the punch above at x540 y700", 2: "the jar at x300 y1080 and the board at x620 y800", 3: "the board's two columns at x540 y880",
          4: "the two racks at x300 and x780 y1000", 5: "the two panels at x280 and x800 y960", 6: "PUNCHY at x540 y980"}
HERO = {
 1: ("Punchy + AI punch + cedar rack + Juneau across the water", "primary Punchy 50%, secondary the punch 25%, tertiary the waterfront 25%"),
 2: ("plug jar + counter + split-flap board", "primary the board 45%, secondary the jar 35%, tertiary the shed 20%"),
 3: ("two split-flap columns + tie line + JUNEAU tabs", "primary the tie line and tabs 55%, secondary the columns 35%, tertiary the shed wall 10%"),
 4: ("office rack + health care rack + piling", "primary the two racks 60%, secondary the slots and press 25%, tertiary the dock and water 15%"),
 5: ("the dock split in two + the left panel's sack and counter + the right panel", "primary the counters 40%, secondary the cards 40%, tertiary the sacks 20%"),
 6: ("Punchy + quote plate + bridge lights", "primary Punchy 55%, secondary the plate 25%, tertiary the bridge 20%"),
}
PARTS = {1: 46, 2: 44, 3: 44, 4: 46, 5: 44, 6: 42}
KICKS = ()
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "static:locked low on the board so the tie line's draw is the only travel", 4: "riseWith", 5: "dollyThrough", 6: "craneDown"}

PALETTE = ("Gastineau midday snow: snow white #EEF2F3, conifer #2E4A3E, manila card #E8CF95, signal orange #FF7A2E (lifted cells only), "
           "cedar-silver floats #8C9096, glacier-milk channel #7E9AA3, graphite grid #4A4E5A, office blue #4F6D8F, sea-glass #3E9C86, enamel cream #F2EBDD")

def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-12", "slug": "the-card-stays", "title": "The Card Stays",
        "concept": ("Workforce 2100, an independent two-person research site, modeled Alaska's work to 2035. In its Juneau brief (data as of November 2026, reported by the Juneau Empire December 11th) AI could take over 15.9 percent of Juneau's work, about 2,820 jobs' worth, second of Alaska's 30 areas behind Anchorage, but Juneau ranks 17th of 30 on jobs lost in shrinking occupations, because most of that work is spread across workers who keep their jobs. Office and admin work shrinks most (-532), the health care sector grows (+379). In the main case total jobs grow about 489; in a stress test where new demand replaces only three quarters of the work, Juneau loses about 173. "
                    "Drawn as Juneau's own time card, Punchy, seated in a cedar rack on a snowy float dock in Gastineau Channel: a gunmetal AI punch lifts 8 of its 50 hour cells out as orange plugs and Punchy never leaves its slot. A split-flap board on the freight shed holds two columns, WORK AI TAKES OVER with JUNEAU at row 2 and JOBS LOST IN SHRINKING OCCUPATIONS with JUNEAU at row 17, tied by a graphite line. An office rack dims 2 of 9 slots to dashed outlines while the health care rack's own press prints one new card. A two-up dock shows the main case (8 of 8 holes filled with new work, +489) beside the stress test (6 of 8, -173). "
                    "No person drawn or named, no Capitol, no path from office to health care, no 'predicts', the punch is mechanical with no face, and counters show a number only once it locks."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "instrument-screen", "motion_vector": "assemble-build", "hero_treatment": "instrument-as-subject", "layout": "fullbleed-split",
                        "register": "time-card-rack-on-a-snowy-float-dock", "palette": PALETTE, "camera_strategy": "crane-down-then-locked-board",
                        "light_story": "a bright, clear snowy midday with a low warm golden sun from frame right, the bridge lights clicking on at the button",
                        "metaphor": "a town's work as the hour cells on one time card, lifted out by a punch while the card stays; two rankings as two split-flap columns tied by a line; new demand as new cells poured into the holes"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-11 a bright butter-plaster university hall shot one-point with a cobalt door; 12-09 a dark walnut theatre stage with a legal pad; 12-08 a rain harbor channel at water level in umber and pewter. "
                            "This film is a bright snowy midday exterior on a float dock in white, conifer and manila with one signal-orange accent, staged as a card rack, a split-flap board and a two-up dock, its signature a tie line drawn between two ranking columns. "
                            "Honest overlaps: 12-08 was also a harbour (that one at water level in rain along moored hulls; here the water is a bright snowy backdrop behind a float dock); 12-09 used a JobRoute AI exposure figure in a coalition story (a different source, a statewide share, no Juneau brief)."),
        "treatment": {"title": "The Card Stays", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Bright snowy midday on a float dock in Gastineau Channel, downtown Juneau and the snowy peaks behind: a steel AI punch lifts the first orange plug out of Juneau's manila time card while the card watches with curious eyes and stays seated, the headline burned in",
                 "headline": "AI COULD TAKE 15.9% OF THE WORK", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is the AI punch over Punchy in its dock slot; the last shot is the same framing with Punchy still in its slot and the punch resting on the rail above it, its shadow on the card, so the cut back to frame 1 reads as the next stroke."},
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(19), "plant_glow_s": 0.5, "plant_sfx": "punch",
                      "what": "If AI takes 15.9 percent of the work, does Juneau lose 15.9 percent of its jobs? Planted by the punch lifting cells from a card that stays seated; paid by the quote WORK, NOT PEOPLE over the same card, still in its slot"},
        "throughline": {"object": "Punchy's 8 open holes, rimmed orange", "lands_in_button": "still open on Punchy in its same slot under the resting punch",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 8 of 50 cells punched open on Punchy in its slot"},
                            {"at_s": b_at(13), "state": "T1 the same 8 holes on the two-up copies, filled 8 of 8 in the main case against 6 of 8 in the stress test"},
                            {"at_s": b_at(18), "state": "T2 open and glowing on Punchy in its slot under the resting punch"}]},
        "reveals": [
            {"t": b_at(15), "type": "build-on", "what": "the second panel builds on beside the first, the same card in the stress test case", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.9}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.1}, {"line": 5, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(19), "button_pattern": "callback", "interrupt_at": b_at(15), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1212Ids.ts").write_text(
        "// GENERATED by scripts/board_1212.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
