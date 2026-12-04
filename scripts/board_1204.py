#!/usr/bin/env python3
"""2026-12-04 "One Went East": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1204.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1204.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
H = "HEADING, the 2007 drill plan's fat cream paper east arrow with a violet drafted edge, barb brows and survey tick-mark eyes"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "pencil", "six collar dots on a warm whiteprint 2007 drill plan", "ink on one after another as five thin violet arrows draw out of them south, southeast and down, a sixth cream arrow lying flat in the drafted 2007 heading under a ruled title block with a small Alaska outline inset", "sleepy", "BETHEL · 6 HOLES · ONE WENT EAST", "the title block's ruled lines draw on", ""),
 (2, 0, W("Bethel."), "pin", "a scale bar at the plan's edge", "ticks out along the paper and a pin drops into its far end", "steady", "ABOUT 85 MILES FROM BETHEL", "the pin's shadow wobbles and settles", ""),
 (3, 0, W("east."), "swish", H, "dips, then swivels on its collar to point east with an overshoot as its tick eyes pop open and a small compass letter E inks beside its head", "proud", "E", "the five violet arrows' tips turn to look at it", ""),
 (4, 1, 0.0, "whoosh", "the 2007 drill plan", "pulls back and shrinks into a pin on a true-coastline chart of Southwest Alaska as a dashed line runs from a Bethel pin to it", "steady", "2007 · 6 HOLES", "the chart's sea wash ripples under the line", ""),
 (5, 1, W("Kilbuck"), "pop", "ink-hatched mountain ridges", "rise and unfold out of the paper around the Kisa pin like a pop-up book", "curious", "KILBUCK MOUNTAINS", "the ridges cast small shadows on the chart", ""),
 (6, 2, 0.0, "slide", "a records drawer in daylight", "slides open on a stack of old folders with the 2007 drill plan among them, HEADING asleep flat on its sheet", "sleepy", "GEOMORPHIC AI", "a folder's corner flips up and settles", ""),
 (7, 2, W("records"), "scribble", "a plain violet ruled records bar with no face and no glow", "sweeps down the whole stack at an even read speed, every page and all six arrows passing under it alike, leaving no mark on any of them", "steady", "SCREENS OLD RECORDS", "the sheets lift a hair as it passes and settle", ""),
 (8, 3, 0.0, "page", "the drill plan on top of a warm sandstone and umber block", "tilts ninety degrees into an isometric cutaway as the six collar dots drop into six drill lines at their real azimuths and dips", "curious", "PER GEOMORPHIC AI", "a compass rose on the block's top face spins and settles on north", ""),
 (9, 3, W("gold"), "tick", "six short ink ticks", "strike all six drill lines at the same weight while one cream flag on a pin drops in beside the set", "steady", "GOLD IN ALL 6 HOLES · OLD RECORDS", "the flag flutters once", ""),
 (10, 4, 0.0, "clack", "five violet drill lines", "re-ink one after another, south, southeast and straight down, under the compass rose", "steady", "5 SOUTH, SOUTHEAST OR DOWN", "each line's collar dot pulses as it re-inks", ""),
 (22, 4, W("best"), "chime", "the east collar dot", "swells as a faint pencil line starts out of it toward the east, not yet inked", "curious", "THE BEST ONE · OLD RECORDS", "the five violet lines hold still", ""),
 (11, 4, W("east."), "snap", "the sixth drill line", "is ruled over in highlighter magenta at its 48 degree dip to the east as HEADING slides to stand at its collar and points down it", "proud", "THE ONLY HOLE DRILLED EAST", "HEADING's barbs lift", ""),
 (12, 5, 0.0, "riser", "a quote card on a pin", "drops beside the east line's collar as the camera starts down the magenta line", "curious", "THAT HOLE · NO FOLLOW-UP SINCE 2007", "the card swings on its pin and settles", "rehook: the camera leaves the diagram and rides the east line down into the rock"),
 (13, 5, W("follow-up"), "shimmer", "a fine film of drafting dust", "falls onto the magenta line as HEADING rides it, a small cloud bursting at each tick", "wary", "MARK SUMNER · CEO, GEOMORPHIC AI", "HEADING squints and blinks the dust away", ""),
 (14, 6, 0.0, "rush", "the camera", "tracks along the magenta line to its tip, where the drawn layers stop and blank paper with a pale violet hatch begins", "curious", "UNDRILLED · EXTENT UNKNOWN", "the hatch lines shimmer faintly", ""),
 (15, 6, W("runs."), "click", H, "stops at the tip and leans out over the edge of the drawing, peering into the blank paper", "curious", "\"WE STILL DON'T KNOW HOW FAR THE KISA BRECCIA EXTENDS\"", "a fleck of paper lifts off the edge", ""),
 (16, 7, 0.0, "stamp", "a red rubber stamp", "drops and strikes the 2007 plan's title block pinned to a gate post on a snowy ridge", "steady", "RESULTS · HISTORICAL · NOT YET VERIFIED", "the post shudders and snow slides off its cap", ""),
 (17, 7, W("verified"), "tap", H, "looks from the red stamp to the camera with a level face as the title block's corner line PER GEOMORPHIC AI underlines itself", "level", "PER GEOMORPHIC AI", "its barbs settle flat", ""),
 (18, 8, 0.0, "clunk", "the plan's RESOURCE row", "stays empty as a single ruled dash inks into it", "steady", "NO RESOURCE CLAIMED", "the row's ruling settles", ""),
 (19, 8, W("permit"), "swing", "a red and cream striped gate", "swings shut across the ridge trail as DrillBit, awake and upright behind it, turns to look at the latch", "steady", "PERMIT FIRST", "the gate bar bounces once on its latch", ""),
 (20, 9, 0.0, "whoosh", "the isometric sandstone block", "returns in the hook's light with HEADING standing at the east collar pointing down the magenta line, the title block on its top face reading KISA · DRILL PLAN · 2007", "curious", "KISA · DRILL PLAN · 2007", "the compass rose settles on north", ""),
 (21, 9, W("drilling"), "ding", "the blank paper past the east tip", "holds still as the magenta line pulses once toward it and stops at its edge", "curious", "UNDRILLED · EXTENT UNKNOWN", "HEADING's tick eyes look along the line to the edge", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 2: "lower-third", 4: "lower-third", 6: "lower-third", 12: "lower-third", 16: "lower-third", 21: "lower-third"})
CLAIM_MAP = {1: ["c3", "c5", "c7"], 2: ["c3"], 3: ["c7"], 4: ["c5"], 5: ["c4"], 6: ["c1"], 7: ["c1"], 8: ["c2", "c6"], 9: ["c6"],
             10: ["c18"], 11: ["c7"], 12: ["c8"], 13: ["c8", "c9"], 14: ["c19", "c9"], 15: ["c9"], 16: ["c15"], 17: ["c15", "c2"],
             18: ["c16"], 19: ["c17"], 20: ["c5", "c2", "c13"], 22: ["c7", "c6"], 21: ["c19", "c9"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "push-detail", "medium", "overhead", "drill-plan-sheet", "top-down-map", "single-object-void", "radial-emanate", "single-organic-hero", "", "", "One went east",
  "Seen from above, six collar dots ink onto a warm whiteprint 2007 drill plan whose title block carries a small Alaska outline inset, five violet arrows draw south, southeast and down, and HEADING, the sixth, swivels from its drafted 2007 heading to point east"),
 (2, 1, "map-territory", "extreme-wide", "overhead", "sw-alaska-chart", "top-down-map", "map-territory", "horizontal-traverse", "landscape-as-subject", "pull-out", "travel", "Where",
  "The plan shrinks to a pin on a true-coastline chart of Southwest Alaska, a dashed line runs from Bethel, and the Kilbuck Mountains pop up around it"),
 (3, 2, "wide-establish", "wide", "eye", "records-drawer", "eye-level-immersive", "stacked-layers", "scroll-data", "structure-as-subject", "match-cut", "carry", "The records",
  "A records drawer slides open on old folders with the 2007 plan among them, and a plain violet ruled bar sweeps every page alike and leaves no mark"),
 (4, 3, "data-panel", "wide", "high", "iso-rock-block", "cross-section-cutaway", "single-object-void", "vertical-descent", "data-as-subject", "morph", "build", "The tilt",
  "The plan, its Alaska inset riding its corner, tilts ninety degrees into an isometric sandstone block and its six dots drop into six drill lines, ink ticks on all six, five re-inking south, southeast and down, and the east one ruled in magenta"),
 (5, 5, "push-detail", "close", "eye", "east-line-tip", "macro-closeup", "fullbleed-split", "horizontal-traverse", "single-organic-hero", "push-in", "travel", "No follow-up",
  "The camera rides the magenta east line down through the rock with HEADING on it to the tip, where the drawing stops and blank hatched paper begins"),
 (6, 7, "subject-portrait", "medium", "low", "permit-gate-ridge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "carried-element", "carry", "Not yet",
  "On a snowy Kilbuck ridge in later sun, under an ALASKA permit sign, the 2007 plan pinned to a gate post takes a red NOT YET VERIFIED stamp, its RESOURCE row stays empty, and the PERMIT FIRST gate swings shut with DrillBit awake behind it"),
 (7, 9, "wide-establish", "wide", "high", "iso-rock-block", "cross-section-cutaway", "stacked-layers", "assemble-build", "data-as-subject", "match-cut", "match", "How far",
  "Back on the isometric block in the hook's light, its title block's Alaska inset in view, HEADING stands at the east collar pointing down the magenta line toward blank paper marked UNDRILLED · EXTENT UNKNOWN"),
]

AMBIENT = {1: "a quiet drafting room, paper", 2: "a quiet room, paper", 3: "a quiet records room", 4: "low rock rumble under paper",
           5: "a deep hush in rock", 6: "mountain wind over snow", 7: "a quiet drafting room"}
CENTER = {1: "HEADING at x540 y960", 2: "the Kisa pin at x620 y900", 3: "the drawer at x540 y1000", 4: "the block at x540 y900",
          5: "the line tip at x600 y960", 6: "the gate and HEADING at x540 y1060", 7: "the block and HEADING at x540 y900"}
HERO = {
 1: ("HEADING + six collar dots + five violet arrows + title block", "primary HEADING 50%, secondary the five arrows 30%, tertiary the title block 20%"),
 2: ("Southwest Alaska chart + Bethel pin + dashed line + Kilbuck ridges", "primary the ridges and pin 50%, secondary the line 30%, tertiary Bethel 20%"),
 3: ("records drawer + folders + 2007 plan + records bar", "primary the bar 45%, secondary the plan 35%, tertiary the folders 20%"),
 4: ("isometric block + six drill lines + ticks + compass rose + HEADING", "primary the east line 45%, secondary the five lines 35%, tertiary the ticks 20%"),
 5: ("magenta line + HEADING + rock layers + blank hatched paper", "primary HEADING 45%, secondary the line tip 35%, tertiary the blank paper 20%"),
 6: ("gate + post + plan title block + stamp + DrillBit + HEADING", "primary the gate 40%, secondary HEADING 35%, tertiary DrillBit 25%"),
 7: ("isometric block + HEADING + magenta line + blank paper", "primary HEADING 45%, secondary the blank paper 35%, tertiary the block 20%"),
}
PARTS = {1: 42, 2: 40, 3: 44, 4: 48, 5: 40, 6: 46, 7: 44}
KICKS = (3, 16)
CAMERA = {1: "craneDown", 2: "truckAcross", 3: "truckAcross", 4: "craneDown", 5: "dollyThrough", 6: "dollyThrough", 7: "craneDown"}

PALETTE = ("Diazo whiteprint: violet ruling #4B4DA8 on sheet #F3F1EA, sandstone strata #C9A27A banded with burnt-sienna #7A5A3E, "
           "a cream arrow #FFF8E8, one highlighter magenta #FF3D8B, stamp-red #C7303A")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-04", "slug": "one-went-east", "title": "One Went East",
        "concept": ("Geomorphic AI, a company that screens old exploration records with AI, is looking for a partner for Kisa, about 85 miles from Bethel in the Kilbuck Mountains, where an earlier explorer drilled six holes in 2007. "
                    "Per the old records the company hasn't verified yet, all six went through rock with some gold in it; five went south, southeast or straight down and the best was the only hole drilled east, "
                    "which per CEO Mark Sumner has had no follow-up since, and he says they still don't know how far that rock runs. No resource is claimed and drilling needs an Alaska permit first. "
                    "Drawn as a warm whiteprint drafting world: the 2007 drill plan's east arrow, HEADING, swivels east, a plain violet records bar reads every page alike, the plan tilts into an isometric sandstone block "
                    "whose six drill lines carry ink ticks, the east line is ruled in magenta when the release's words land, the camera rides it to the edge of the drawing where the paper is blank, "
                    "and a red stamp, an empty RESOURCE row and a PERMIT FIRST gate (DrillBit awake behind it) hold the fair case."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "vertical-descent", "hero_treatment": "data-as-subject", "layout": "single-object-void",
                        "register": "blueprint-technical", "palette": PALETTE, "camera_strategy": "rise-reveal",
                        "light_story": "noon-hard",
                        "metaphor": "a drafted arrow on a 2007 drill plan that swivels east, tilts into a rock block, rides its own magenta line to the edge of the drawing and stops where the paper goes blank"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-03 open sea in breaking-cloud daylight with an orange boat; 12-02 a lamplit sage and kraft office with a faced flag dispenser; 12-01 peach-rose alpenglow over Turnagain snow "
                            "with a faced snow core; 11-30 a Bethel blue-hour airstrip and hangar. This film is a warm diazo whiteprint drafting world with violet ruling, an isometric sandstone and umber block, a cream paper arrow hero "
                            "and one highlighter magenta line. Honest overlaps: 10-22 covered the same company with a cool slate cutaway, a vermilion line and DrillBit asleep under a tarp (here warm strata, magenta, DrillBit awake "
                            "behind a gate); 11-30 was also Bethel (here Bethel is a pin on a chart, nothing of the town is drawn); 11-28 was an umber drafting den with a pen-nib hero (here no desk, lamp or pen, the paper is the world); "
                            "11-29 had a magenta line over aspens from orbit."),
        "treatment": {"title": "One Went East", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "frame1": "A warm whiteprint 2007 drill plan seen from above, six collar dots inking on with five violet arrows drawing south, southeast and down and a cream sixth arrow lying in its drafted heading, the headline burned in",
                 "headline": "BETHEL · 6 HOLES · ONE WENT EAST", "name": "BETHEL", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is the plan from above with the sixth arrow about to swivel east; the last shot is the same plan as the top of the rock block with HEADING standing at the east collar pointing down its line to blank paper, the question of the open (why east) answered by how far nobody knows."},
        "open_loop": {"plant_t": round(b_at(3), 3), "pay_t": b_at(21), "plant_glow_s": 0.5, "plant_sfx": "swish",
                      "what": "Why does one arrow point east, and what is at the end of it? Planted when HEADING swivels east; paid when the east line ends at blank paper marked UNDRILLED · EXTENT UNKNOWN and the VO says only new drilling shows how far that rock runs."},
        "throughline": {"object": "HEADING, the east arrow", "lands_in_button": "HEADING at the east collar pointing to blank paper",
                        "states": [
                            {"at_s": round(b_at(3), 3), "state": "T0 a cream arrow swivelling east on a flat 2007 plan"},
                            {"at_s": b_at(11), "state": "T1 standing at the collar of the magenta east line in the rock"},
                            {"at_s": b_at(20), "state": "T2 pointing down the line to the edge of the drawing"}]},
        "reveals": [
            {"t": b_at(4), "type": "scale-pullback", "what": "from the plan the view pulls back to the whole Southwest Alaska chart with Bethel and the Kilbucks", "hold_s": 0.6},
            {"t": b_at(8), "type": "morph-to-chart", "what": "the flat plan tilts ninety degrees into an isometric rock block and its dots become six drill lines", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.9}, {"line": 3, "offset": 0.0, "level": 1.05},
            {"line": 5, "offset": 0.0, "level": 1.1}, {"line": 7, "offset": 0.0, "level": 0.8},
            {"at_s": round(b_at(20) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(20) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(20) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(20) - 0.5, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(11), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1204Ids.ts").write_text(
        "// GENERATED by scripts/board_1204.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
