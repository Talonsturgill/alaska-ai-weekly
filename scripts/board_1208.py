#!/usr/bin/env python3
"""2026-12-08 "Slack Water": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1208.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1208.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
NUN = "NUN, the red nun channel buoy with porthole eyes and weld-seam brows"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", NUN,
  "leans hard in a fast rainy current in mid-channel while seven faceless seiners heave together on their moorings along the LEFT bank, a dock float stencilled NOV 16 at their bow line",
  "uneasy", "NOVEMBER 16TH · 7 TO 0", "the current streams a wake off NUN's down-current side", ""),
 (2, 0, W("four"), "splash", "a fresh tide",
  "rolls a swell through the whole channel and the seven boats re-seat on a new set of moorings, four on the LEFT bank and three on the RIGHT, a float stencilled NOV 30 at the waterline, and no boat crosses the channel",
  "uneasy", "NOVEMBER 30TH · 4 TO 3", "NUN bobs hard on the swell", ""),
 (3, 0, W("Petersburg's"), "ding", "the view",
  "rises off the water to show the former Ocean Beauty cannery on its tarred pilings on the left bank, a spruce wall behind the town of Petersburg, and Devil's Thumb standing over the Coast Mountains under a rain lid",
  "curious", "PETERSBURG ASSEMBLY · DATA CENTER PAUSE", "rain slants across three depth planes", ""),
 (4, 1, 0.0, "slide", "three small rounded floats lettered GRID, GENERATORS and OPEN COOLING",
  "bob into a row on the water in front of the cannery pilings, the cannery's 2 MW transformer on the deck behind them, NUN small in the channel beyond",
  "curious", "FIRST DRAFT · GRID · GENERATORS · OPEN COOLING", "the floats tug at their lines", ""),
 (5, 1, W("grid"), "thunk", "a wide barge carrying an oversized plug",
  "drifts in and bumps the GRID float, which holds it off with a squash and a bounce",
  "curious", "GRID", "the float's line snaps taut", ""),
 (6, 1, W("generators,"), "clank", "a small barge with a generator on its deck",
  "puffs a smoke ring and bumps the GENERATORS float, which holds it off",
  "curious", "GENERATORS", "the smoke ring drifts up past the cannery windows", ""),
 (7, 1, W("cooling."), "bloop", "a barge carrying an open steaming tub",
  "bumps the OPEN COOLING float and stops; a gull lands in the tub and shakes off the steam",
  "curious", "OPEN COOLING", "the gull shakes water off its wings", ""),
 (8, 2, 0.0, "roll", "a faceless borough worker on the dock in a rain shell",
  "hauls the three small floats up onto the dock one after another and swings one long log boom out across the whole waterfront on its chain",
  "steady", "NOVEMBER 16TH · 5 TO 2 · ALL DATA CENTERS", "the boom's logs roll on the swell", ""),
 (9, 2, W("every"), "crack", "the far end of the log boom",
  "clamps onto the right bank with a shackle so the boom crosses the whole channel, its painted tag swinging into view",
  "steady", "NEW BUILDS · EXPANSIONS · REMODELS", "a raven settles on the boom and folds its wings", ""),
 (10, 2, W("backed"), "bell", "seven faceless seiners moored along the left bank behind the boom",
  "switch on their wheelhouse lamps one after another, one to seven, each lamp a neutral warm white",
  "steady", "SECOND READING · 7 TO 0", "the lamps' reflections stretch across the water", ""),
 (11, 3, 0.0, "whoosh", "a second fresh tide",
  "sweeps the channel and a new set of seven boats re-seats under the dark spruce walls of both banks, four on the left bank and three on the right, the boom between them and the NOV 30 float in the foreground, and no boat crosses",
  "uneasy", "NOVEMBER 30TH · 4 TO 3 · PER THE PETERSBURG PILOT", "the boom rides the swell", ""),
 (12, 3, W("four"), "thump", "the open water between the two banks",
  "narrows as the camera pushes down the channel until the gap is exactly one hull wide, with NUN leaning in it looking at the four",
  "uneasy", "YES · MEUCCI · MARTIN · VALENTINE · NEWMAN", "NUN's brows tilt as it leans", ""),
 (13, 3, W("three."), "tick", NUN,
  "turns its eyes from the four boats to the three on the right bank, still leaning in the current",
  "uneasy", "NO · LYNN · STANTON GREGOR · MARSH", "the three boats' lamps glint", ""),
 (14, 4, 0.0, "whirr", "the cannery's grey 2 MW transformer on its deck",
  "hums with a slow pulse of light along its cooling fins as the rain runs off it and the camera rises up beside it",
  "steady", "MAZZELLA ALASKA · 2 MW TRANSFORMER", "rain drips off its fins", ""),
 (15, 4, W("million"), "clink", "a dashed power line",
  "draws on from the transformer up the hill to the town's lit houses, a dashed ghost meter tag swinging onto it",
  "curious", "UTILITY ESTIMATE · OVER $2 MILLION A YEAR", "the house windows flicker warm",
  "rehook: what rides on the vote, the utility's estimate drawn as a dashed power line climbing from the cannery to the town"),
 (16, 4, W("planned"), "slide", "a tall rate arrow over the town's roofs",
  "climbs while a dashed ghost of a shorter arrow draws on beside it, never solid",
  "curious", "PER THE UTILITY · SMALLER RATE INCREASES", "the ghost arrow's dashes march", ""),
 (17, 5, 0.0, "splash", "a faceless borough manager in a small skiff",
  "drops a lead line over the side into the empty channel by the cannery, spruce on the far bank, seen in a cut-away above and below the waterline",
  "steady", "NO DATA CENTERS TODAY", "the skiff rocks with the drop", ""),
 (18, 5, W("water"), "knock", "the lead line's knots",
  "surface one after another under the water, NOISE, WATER, EMERGENCY SERVICES, ECONOMY, each knot rising as the line is hauled",
  "steady", "MAY STUDY · NOISE · WATER · EMERGENCY SERVICES · ECONOMY", "a salmon flicks past the line", ""),
 (19, 6, 0.0, "fade", "the current in the channel",
  "slows to slack water, the wake stills, and NUN swings upright between the four boats and the three under the spruce walls, the rain easing",
  "calm", "FINAL VOTE · DECEMBER 14TH · NOT YET LAW", "the boats settle on still water", ""),
 (20, 6, W("December"), "pop", NUN,
  "turns slowly on its mooring to face us, upright and calm, the two banks still waiting on either side",
  "calm", "DECEMBER 14TH", "the last raindrops ring the water", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({3: "lower-third", 4: "lower-third", 8: "lower-third", 11: "lower-third", 17: "lower-third", 19: "lower-third"})
CLAIM_MAP = {1: ["c5", "c3"], 2: ["c6"], 3: ["c6", "c3", "c10"], 4: ["c1", "c2"], 5: ["c1"], 6: ["c1"], 7: ["c1"], 8: ["c3"], 9: ["c13"], 10: ["c5"],
             11: ["c6"], 12: ["c7", "c6"], 13: ["c8", "c6"], 14: ["c18", "c17"], 15: ["c26", "c19"], 16: ["c27"], 17: ["c13"], 18: ["c16", "c15"],
             19: ["c10"], 20: ["c10"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "extreme-wide", "high", "wrangell-narrows-harbor-rain", "orbital-aerial", "map-territory", "horizontal-traverse", "landscape-as-subject", "", "", "Two tides",
  "Open high over Wrangell Narrows in rain: NUN leans hard in mid-channel while seven seiners heave on the left bank by a NOV 16 float; a fresh tide rolls through and the boats re-seat four on the left and three on the right by a NOV 30 float, no boat crossing; the view rises to the cannery on its pilings and Devil's Thumb"),
 (2, 1, "push-detail", "close", "eye", "cannery-pilings-tideflat", "eye-level-immersive", "stacked-layers", "assemble-build", "structure-as-subject", "match-cut", "carry", "The first draft",
  "At the cannery pilings three small floats lettered GRID, GENERATORS and OPEN COOLING bob in a row; a barge with an oversized plug, a generator barge and an open steaming tub each bump their float and are held off, a gull bathing in the tub"),
 (3, 2, "alt-vantage", "wide", "overhead", "waterfront-log-boom", "top-down-map", "fullbleed-split", "vertical-descent", "multiplicity-swarm", "hard-cut", "build", "Every data center",
  "From straight above the waterfront a faceless borough worker hauls the three floats onto the dock and swings one long log boom across the whole channel, clamped to the far bank; seven seiners on the left bank switch on their wheelhouse lamps one to seven"),
 (4, 3, "two-up", "medium", "low", "narrows-channel-gap", "eye-level-immersive", "fullbleed-split", "push-in-only", "multiplicity-swarm", "mask-wipe", "build", "One hull apart",
  "The signature shot: a second tide re-seats seven new boats, four on the left bank and three on the right, the boom between them; the camera pushes down the channel until the open water between them is one hull wide, NUN leaning in it and looking from the four to the three"),
 (5, 4, "data-panel", "close", "eye", "cannery-deck-to-town-hill", "cross-section-cutaway", "stacked-layers", "vertical-rise", "instrument-as-subject", "carried-element", "carry", "The estimate",
  "The camera rises beside the cannery's 2 MW transformer humming in the rain; a dashed power line draws up the hill to the town's lit houses with a dashed ghost meter tag, and over the roofs a tall rate arrow climbs beside a dashed shorter ghost arrow, every hypothetical dashed"),
 (6, 5, "subject-portrait", "medium", "eye", "channel-skiff-cutaway", "cross-section-cutaway", "centered-hero-lowerthird", "vertical-descent", "single-organic-hero", "match-action", "match", "Slack water",
  "A faceless manager in a skiff drops a lead line into the empty channel, seen above and below the waterline, its knots surfacing NOISE, WATER, EMERGENCY SERVICES, ECONOMY; then the current slows to slack water and NUN swings upright between the four boats and the three and turns to face us"),
]

AMBIENT = {1: "rain on water, a halyard ticking, distant gulls", 2: "rain on the cannery roof, water slapping pilings", 3: "rain, chain on the boom, gulls",
           4: "rain on water, hull creaks", 5: "rain, a low transformer hum", 6: "rain easing, oar drips, still water"}
CENTER = {1: "NUN in mid-channel at x540 y980", 2: "the three floats at x540 y1000", 3: "the boom across x540 y900", 4: "NUN in the gap at x540 y1000",
          5: "the transformer at x420 y1000", 6: "NUN at x560 y960"}
HERO = {
 1: ("NUN buoy + seven seiners on two banks + two date floats + cannery on pilings + Devil's Thumb", "primary NUN and the boats 50%, secondary the cannery 30%, tertiary the peak and rain lid 20%"),
 2: ("three lettered floats + three barges + cannery pilings + transformer on the deck + gull", "primary the floats and barges 50%, secondary the cannery and transformer 35%, tertiary NUN beyond 15%"),
 3: ("log boom across the channel + borough worker + seven seiners with lamps + raven", "primary the boom 45%, secondary the boats and lamps 35%, tertiary the worker and raven 20%"),
 4: ("four boats left + three boats right + boom + NUN in the one-hull gap + NOV 30 float", "primary NUN and the gap 45%, secondary the two banks of boats 40%, tertiary the float and rain 15%"),
 5: ("2 MW transformer + dashed power line + town houses on the hill + rate arrows", "primary the transformer 40%, secondary the dashed line and arrows 40%, tertiary the houses 20%"),
 6: ("skiff + manager + lead line with knots in cut-away + NUN upright + two banks of boats", "primary NUN 40%, secondary the skiff and lead line 40%, tertiary the boats 20%"),
}
PARTS = {1: 46, 2: 42, 3: 44, 4: 46, 5: 40, 6: 44}
KICKS = (12,)
CAMERA = {1: "craneDown", 2: "truckAcross", 3: "craneDown", 4: "dollyThrough", 5: "riseWith", 6: "craneDown"}

PALETTE = ("Wrangell Narrows rain hour: storm-lid indigo #3D4A66, kelp water #1F4A4C, sodium lamp amber #F2A541, signal-red nun #E2452F, "
           "salmon-red cannery siding #A2513F, black-green conifer wall #1C2B24, pewter-rose seam #B9A3A8, numeral white #F7F3EA")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-08", "slug": "slack-water", "title": "Slack Water",
        "concept": ("Petersburg's Assembly took up a pause on data center permits. The first draft would only have blocked data centers over grid capacity, on generators or with open cooling, and passed first reading 5 to 1 on November 2nd. "
                    "On November 16th the Assembly widened it 5 to 2 to every data center and passed the widened version 7 to 0 at second reading. On November 30th, at a third reading the borough attorney advised, it advanced 4 to 3, per the Petersburg Pilot. The final vote is December 14th and it isn't law. "
                    "The town's utility estimated the proposed data center at the former Ocean Beauty cannery would buy over $2 million of power a year and lessen planned rate increases; a pause would let a manager's study look at noise, water, emergency services and the economy, report by June 21st, 2027. "
                    "Drawn in Wrangell Narrows in rain at blue hour: NUN, a faced red channel buoy, leans in the current while seven faceless seiners sit on one bank, then a fresh tide re-seats them four and three on two banks with no boat crossing. Three small floats at the cannery hold off three barges (the first draft), a borough worker swings one log boom across the whole channel (every data center), the camera pushes until the gap is one hull wide, a dashed power line and a dashed ghost arrow carry the utility's estimate, a manager sounds a lead line whose knots surface the study list, and the current goes slack as NUN swings upright. "
                    "No reason for any vote, no prediction, no verdict colour, no boat crossing sides, never an AI data center."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "orbital-aerial", "motion_vector": "horizontal-traverse", "hero_treatment": "landscape-as-subject", "layout": "fullbleed-split",
                        "register": "rain-channel-harbor-at-blue-hour", "palette": PALETTE, "camera_strategy": "channel-push-between-banks",
                        "light_story": "rain-lid-blue-hour-with-sodium-dock-lamps-to-slack-water",
                        "metaphor": "a channel buoy leaning in a current between two banks of moored boats, the current going slack before the final vote"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-07 a fluorescent clerk's counter and a plum-apricot dusk rooftop in Anchorage with a drone pod; 12-06 a cyan-steel snow valley with faced robots; 12-05 a graphite light table; 12-04 a violet diazo whiteprint. "
                            "This film is open water: a rain channel at blue hour seen high and from water level, a faced red channel buoy, moored seiners on two banks, a log boom and a cutaway below the waterline. "
                            "Honest overlaps: the November 7th Petersburg film was the same town and project (31 days earlier) but at silver noon on the dock with a glass gauge, a tarped crate, a height chart and padlocks, none of which appear; 12-03 had a boat at sea (an uncrewed sail boat alone offshore, here moored work boats in a harbor channel); "
                            "10-20 drew a vote as a row of lit lamps (here the seven lamps light only for the 7 to 0 that was unanimous, and the 4 to 3 is two banks of boats with no lamps)."),
        "treatment": {"title": "Slack Water", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "High over Wrangell Narrows in rain, NUN the red channel buoy already leaning hard in a fast current mid-channel, seven faceless seiners heaving together on their moorings along the left bank, the headline burned in",
                 "headline": "UNANIMOUS, THEN SPLIT", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is NUN leaning hard in a running current beside one bank of seven; the last shot is the same channel at slack water, NUN upright between two banks of four and three, the vote still to come."},
        "open_loop": {"plant_t": round(b_at(2), 3), "pay_t": b_at(19), "plant_glow_s": 0.5, "plant_sfx": "splash",
                      "what": "Is it settled? Planted when the fresh tide re-seats the boats four and three on two banks and NUN bobs hard between them; paid when the current goes slack and NUN swings upright between the two banks under FINAL VOTE · DECEMBER 14TH · NOT YET LAW, still open"},
        "throughline": {"object": "NUN the channel buoy", "lands_in_button": "upright at slack water between the four and the three, turned to face us",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 leaning hard in a running current beside one bank of seven"},
                            {"at_s": b_at(4), "state": "T1 small in the channel beyond the three floats"},
                            {"at_s": b_at(12), "state": "T2 leaning in the one-hull gap between the four and the three"},
                            {"at_s": b_at(19), "state": "T3 upright at slack water, turning to face us"}]},
        "reveals": [
            {"t": b_at(9), "type": "build-on", "what": "the boom's far end clamps to the right bank so one boom crosses the whole channel where three small floats had been", "hold_s": 0.6},
            {"t": b_at(12), "type": "scale-pullback", "what": "from the wide channel the push narrows until the open water between the two banks is one hull wide, the margin made physical", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.85}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.1}, {"line": 4, "offset": 0.0, "level": 0.85}, {"line": 5, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "rain",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(11), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(19), "button_pattern": "callback", "interrupt_at": b_at(12), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1208Ids.ts").write_text(
        "// GENERATED by scripts/board_1208.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
