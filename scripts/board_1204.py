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
 (1, 0, 0.0, "pencil", "six collar dots on a warm whiteprint 2007 drill plan", "ink on and five thin violet arrows flick out of them south, southeast and down, while the sixth, HEADING, a cream arrow, is already drafted pointing east, the odd one out, under a title block reading KISA · DRILL PLAN · 2007", "curious", "BETHEL · 6 HOLES · ONE WENT EAST", "the title block's ruled lines draw on", ""),
 (2, 0, W("eighty-five"), "pin", "the title block's small Alaska inset", "inks a Bethel dot and runs a dashed tick from it to a Kisa pin that drops in", "steady", "ABOUT 85 MILES FROM BETHEL", "the pin's shadow wobbles and settles", ""),
 (3, 0, W("east."), "swish", H, "lifts a hair off the sheet and its tick eyes pop open as a small compass letter E inks beside its head; its direction never changes", "curious", "E", "the five violet arrows' tips turn to look at it", ""),
 (4, 1, 0.0, "whoosh", "the title block's Alaska inset", "grows to fill the frame and becomes a true-coastline chart of Southwest Alaska, its Bethel dot and dashed line carried across to the Kisa pin", "steady", "2007 · 6 HOLES", "the chart's sea wash ripples under the line", ""),
 (5, 1, W("Kilbuck"), "pop", "ink-hatched mountain ridges", "rise and unfold out of the paper around the Kisa pin like a pop-up book", "curious", "KILBUCK MOUNTAINS", "the ridges cast small shadows on the chart", ""),
 (6, 2, 0.0, "slide", "a shallow flat-file plan drawer at eye level", "slides open as the chart folds on its creases and slips in, the 2007 drill plan lying among old sheets with HEADING awake on it, still pointing east", "steady", "GEOMORPHIC AI", "a sheet's corner flips up and settles", ""),
 (7, 2, W("records"), "swoosh", "a plain violet ruled records bar with no face and no glow", "sweeps down the whole drawer at an even read speed, every sheet and all six arrows lifting a hair alike as it passes, and leaves no mark on any of them", "steady", "SCREENS OLD RECORDS", "the sheets settle flat behind it", ""),
 (8, 3, 0.0, "page", "the 2007 drill plan", "lifts out of the drawer onto a warm sandstone block and tilts ninety degrees with it into an isometric cutaway as the six collar dots drop into six drill lines at their real azimuths and dips, HEADING riding the tilt at the east collar", "curious", "PER GEOMORPHIC AI", "a compass rose on the block's top face spins and settles on north", ""),
 (9, 3, W("gold"), "tick", "six short ink ticks", "strike all six drill lines at the same weight while one cream OLD RECORDS flag on a pin drops in beside the set", "steady", "GOLD IN ALL 6 HOLES · OLD RECORDS", "the flag flutters once", ""),
 (10, 4, 0.0, "clack", "five violet drill lines", "re-ink one after another, south, southeast and straight down, under the compass rose", "steady", "5 SOUTH, SOUTHEAST OR DOWN", "each line's collar dot pulses as it re-inks", ""),
 (22, 4, W("best"), "squeak", "the east collar", "swells as a faint pencil graze starts out of it along its drafted line, not yet inked", "curious", "THE BEST ONE · OLD RECORDS", "the five violet lines hold still", ""),
 (11, 4, W("east."), "snap", "the sixth drill line", "is ruled over in highlighter magenta at its 48 degree dip to the east as HEADING plants its heel on the collar, a held beat before the plate", "steady", "THE ONLY HOLE DRILLED EAST", "HEADING's barbs lift", ""),
 (12, 5, 0.0, "riser", "a separate drafting sheet titled SECTION · LOOKING NORTH", "hard-cuts in at eye height, the magenta trace running down through drawn strata with HEADING trucking east along it", "curious", "MARK SUMNER · CEO, GEOMORPHIC AI", "the sheet settles on the table with a small bounce", "rehook: a hard cut off the diagram onto a new sheet that follows the east hole"),
 (13, 5, W("follow-up"), "rustle", "a film of flat grey drafting dust", "settles onto the untouched magenta line and HEADING's back as time passes, with nothing else moving", "wary", "THAT HOLE · NO FOLLOW-UP SINCE 2007", "HEADING blinks the dust off its tick eyes", ""),
 (14, 6, 0.0, "rush", H, "trucks east to where the drawn strata stop at a vertical boundary just east of the trace and blank paper with a pale violet hatch begins", "curious", "\"WE STILL DON'T KNOW HOW FAR THE KISA BRECCIA EXTENDS\"", "the hatch lines shimmer faintly", ""),
 (15, 6, W("runs."), "click", H, "stops at the boundary and leans sideways toward the blank paper east of it", "curious", "HOW FAR? · UNKNOWN", "a fleck of paper lifts off the edge", ""),
 (16, 7, 0.0, "thud", "the section sheet", "peels off and arrives pinned to a gate post on a snowy Kilbuck ridge, its title block facing out, HEADING standing below it facing east at a gate that is already shut", "steady", "OLD RECORDS · PER GEOMORPHIC AI", "the post shudders and snow slides off its cap", ""),
 (17, 7, W("verified"), "stamp", "a red rubber stamp", "drops and strikes the title block", "steady", "RESULTS · HISTORICAL · NOT YET VERIFIED", "HEADING looks from the stamp to the camera with a level face", ""),
 (18, 8, 0.0, "thunk", "a small rubber block-stamp", "prints a single dash into the title block's empty RESOURCE row", "steady", "NO RESOURCE CLAIMED", "the row's ruling settles", ""),
 (19, 8, W("permit"), "rattle", "an empty permit tag holder on the gate's latch", "swings in a gust with nothing in it as DrillBit, awake and upright behind the shut gate, looks from the holder to the trail and waits", "steady", "ALASKA PERMIT FIRST", "snow blows off the gate bar", ""),
 (20, 9, 0.0, "roll", "the plain violet records bar", "sweeps once across the 2007 plan on the block's top face and on over the blank paper east of it, reading every line alike and leaving no mark on either, then exits and the frame holds before the camera rises", "steady", "AI CAN SCREEN OLD RECORDS", "the compass rose settles on north", ""),
 (21, 9, W("drilling"), "tap", "the camera", "rises to the hook's overhead plan and pulls back until the inked drawing is a small patch, and HEADING's tip taps the edge of the drawing, pointing east onto a wide blank sheet", "curious", "UNDRILLED · EXTENT UNKNOWN", "HEADING's tick eyes look along its line to the edge of the drawing", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 2: "lower-third", 4: "lower-third", 6: "lower-third", 12: "lower-third", 17: "lower-third", 21: "lower-third"})
CLAIM_MAP = {1: ["c3", "c5", "c7"], 2: ["c3"], 3: ["c7"], 4: ["c5"], 5: ["c4"], 6: ["c1"], 7: ["c1"], 8: ["c2", "c6"], 9: ["c6"],
             10: ["c18"], 22: ["c7", "c6"], 11: ["c7"], 12: ["c8", "c9"], 13: ["c8"], 14: ["c9"], 15: ["c9"], 16: ["c15", "c2"],
             17: ["c15"], 18: ["c16"], 19: ["c17"], 20: ["c1"], 21: ["c19", "c9"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "push-detail", "medium", "overhead", "drill-plan-sheet", "top-down-map", "single-object-void", "radial-emanate", "single-organic-hero", "", "", "One went east",
  "Seen from above, six collar dots ink onto a warm whiteprint 2007 drill plan whose title block carries a small Alaska inset, five violet arrows flick out south, southeast and down, and HEADING, the sixth, is already drafted pointing east"),
 (2, 1, "map-territory", "extreme-wide", "overhead", "sw-alaska-chart", "top-down-map", "map-territory", "horizontal-traverse", "landscape-as-subject", "carried-element", "carry", "Where",
  "The title block's Alaska inset grows into a true-coastline chart of Southwest Alaska with its Bethel dot and dashed line carried across, and the Kilbuck Mountains rise around the Kisa pin"),
 (3, 2, "wide-establish", "wide", "eye", "plan-drawer", "eye-level-immersive", "stacked-layers", "scroll-data", "structure-as-subject", "carried-element", "carry", "The records",
  "The chart folds into a flat-file plan drawer that slides open on old sheets with the 2007 plan among them, and a plain violet ruled bar sweeps every sheet alike and leaves no mark"),
 (4, 3, "data-panel", "wide", "high", "iso-rock-block", "cross-section-cutaway", "single-object-void", "vertical-descent", "data-as-subject", "morph", "build", "The tilt",
  "The plan, its Alaska inset riding its corner, lifts onto a sandstone block and tilts ninety degrees into an isometric cutaway; its six dots drop into six drill lines, ink ticks on all six, five re-inking south, southeast and down, and the east one ruled in magenta"),
 (5, 5, "alt-vantage", "close", "eye", "section-sheet", "cross-section-cutaway", "fullbleed-split", "horizontal-traverse", "single-organic-hero", "hard-cut", "carry", "No follow-up",
  "A separate SECTION · LOOKING NORTH sheet at eye height: HEADING trucks east along the magenta trace under settling dust to where the drawn strata stop at a vertical boundary and blank hatched paper begins"),
 (6, 7, "subject-portrait", "medium", "low", "permit-gate-ridge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "carried-element", "carry", "Not yet",
  "On a snowy Kilbuck ridge in later sun the sheet arrives pinned to a gate post, takes a red NOT YET VERIFIED stamp and a dash in its RESOURCE row, while an empty permit holder swings on the shut gate and DrillBit waits awake behind it"),
 (7, 9, "wide-establish", "wide", "overhead", "drill-plan-sheet", "top-down-map", "stacked-layers", "vertical-rise", "data-as-subject", "match-cut", "match", "How far",
  "The records bar sweeps the plan on the block once, then the camera rises to the hook's overhead plan and pulls back until HEADING points east off the drawing onto blank paper marked UNDRILLED · EXTENT UNKNOWN"),
]

AMBIENT = {1: "a quiet drafting room, paper", 2: "a quiet room, paper", 3: "a quiet records room, a drawer runner", 4: "low rock rumble under paper",
           5: "a deep hush in rock", 6: "mountain wind over snow", 7: "a quiet drafting room"}
CENTER = {1: "HEADING at x540 y960", 2: "the Kisa pin at x620 y900", 3: "the drawer at x540 y1000", 4: "the block at x540 y900",
          5: "the line tip at x600 y960", 6: "the gate and HEADING at x540 y1060", 7: "the plan and its east line at x540 y900"}
HERO = {
 1: ("HEADING + six collar dots + five violet arrows + title block", "primary HEADING 50%, secondary the five arrows 30%, tertiary the title block 20%"),
 2: ("Southwest Alaska chart + Bethel pin + dashed line + Kilbuck ridges", "primary the ridges and pin 50%, secondary the line 30%, tertiary Bethel 20%"),
 3: ("flat-file plan drawer + old sheets + 2007 plan + records bar", "primary the bar 45%, secondary the plan 35%, tertiary the folders 20%"),
 4: ("isometric block + six drill lines + ticks + compass rose + HEADING", "primary the east line 45%, secondary the five lines 35%, tertiary the ticks 20%"),
 5: ("section sheet + magenta trace + HEADING + strata + blank hatched paper", "primary HEADING 45%, secondary the line tip 35%, tertiary the blank paper 20%"),
 6: ("gate + post + plan title block + stamp + DrillBit + HEADING", "primary the gate 40%, secondary HEADING 35%, tertiary DrillBit 25%"),
 7: ("2007 plan + the plain violet records bar + the camera + blank sheet", "primary the plan and its east line 45%, secondary the blank sheet 35%, tertiary the records bar 20%"),
}
PARTS = {1: 42, 2: 40, 3: 44, 4: 48, 5: 40, 6: 46, 7: 44}
KICKS = (3, 17)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "truckAcross", 4: "craneDown", 5: "truckAcross", 6: "dollyThrough", 7: "riseWith"}

PALETTE = ("Diazo whiteprint: violet ruling #4B4DA8 on sheet #F3F1EA, sandstone strata #C9A27A banded with burnt-sienna #7A5A3E, "
           "a cream arrow #FFF8E8, one highlighter magenta #FF3D8B, stamp-red #C7303A")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-04", "slug": "one-went-east", "title": "One Went East",
        "concept": ("Geomorphic AI, a company that screens old exploration records with AI, is looking for a partner for Kisa, about 85 miles from Bethel in the Kilbuck Mountains, where an earlier explorer drilled six holes in 2007. "
                    "Per the old records the company hasn't verified yet, all six went through rock with some gold in it; five went south, southeast or straight down and the best was the only hole drilled east, "
                    "which per CEO Mark Sumner has had no follow-up since, and he says they still don't know how far that rock runs. No resource is claimed and drilling needs an Alaska permit first. "
                    "Drawn as a warm whiteprint drafting world: HEADING, the 2007 plan's east arrow, points east from frame 1 and never turns; the plan's Alaska inset grows into a chart; a plain violet records bar reads every sheet in a plan drawer alike and leaves no mark; "
                    "the plan tilts into an isometric sandstone block whose six drill lines carry ink ticks and the east line is ruled in magenta when the release's words land; a hard cut to a separate SECTION · LOOKING NORTH sheet follows the east trace under settling dust to a vertical boundary past which the paper is blank; "
                    "on a snowy ridge the sheet takes a NOT YET VERIFIED stamp and a dash in its RESOURCE row while an empty permit holder swings on an already shut gate and DrillBit waits; "
                    "the button rises back to the hook's overhead plan and pulls back to a wide blank sheet east of the drawing."),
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
        "hook": {"pattern": "anomaly-question", "frame1": "A warm whiteprint 2007 drill plan seen from above, six collar dots inking on with five violet arrows flicking out south, southeast and down by 0.8 s and the cream sixth arrow already pointing east, the odd one out, the headline burned in",
                 "headline": "BETHEL · 6 HOLES · ONE WENT EAST", "name": "BETHEL", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is the plan from above with the sixth arrow pointing east; the last shot rises back to the same overhead plan and pulls back until the drawing is a small patch with HEADING pointing east off its edge onto blank paper marked UNDRILLED · EXTENT UNKNOWN."},
        "open_loop": {"plant_t": round(b_at(3), 3), "pay_t": b_at(21), "plant_glow_s": 0.5, "plant_sfx": "swish",
                      "what": "Why does one arrow point east, and what is out there? Planted when HEADING opens its eyes pointing east; paid when the east line ends at blank paper marked UNDRILLED · EXTENT UNKNOWN and the VO says only new drilling shows how far that rock runs."},
        "throughline": {"object": "HEADING, the east arrow", "lands_in_button": "HEADING at the east collar pointing to blank paper",
                        "states": [
                            {"at_s": round(b_at(3), 3), "state": "T0 a cream arrow pointing east on a flat 2007 plan"},
                            {"at_s": b_at(11), "state": "T1 standing at the collar of the magenta east line in the rock"},
                            {"at_s": b_at(20), "state": "T2 pointing down the line to the edge of the drawing"}]},
        "reveals": [
            {"t": b_at(8), "type": "morph-to-chart", "what": "the flat plan tilts ninety degrees into an isometric rock block and its dots become six drill lines", "hold_s": 0.7},
            {"t": b_at(21), "type": "scale-pullback", "what": "the camera rises to the overhead plan and pulls back until the drawing is a small patch beside a wide blank sheet east of it", "hold_s": 0.7}],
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
