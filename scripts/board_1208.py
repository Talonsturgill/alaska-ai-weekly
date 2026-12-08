#!/usr/bin/env python3
"""2026-12-08 "Two Piers": the storyboard as DATA, plus its conform step.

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
MARK = "SAFEMARK, the red-and-white safe-water mark with hatch eyes and an ORDINANCE 2026-24A tag on its collar"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", MARK,
  "rides a steady rain current large in the near water at the harbor approach at a constant lean, and behind it seven tar-black faceless seiners heave on their lines along ONE side of a pier whose sign reads NOVEMBER 16TH, under dark spruce on the bank",
  "curious", "NOVEMBER 16TH · 7 TO 0", "the topmark ball swings on its stalk", ""),
 (2, 0, W("four"), "creak", "the camera",
  "travels down-channel past the mark to a SEPARATE pier with its own sign, NOVEMBER 30TH, where four ochre seiners are moored on one side and three on the other, the first pier receding behind",
  "curious", "NOVEMBER 30TH · 4 TO 3 · PER THE PETERSBURG PILOT", "the pier planks creak as the boats heave", ""),
 (3, 0, W("Petersburg's"), "gull", "a gull on the NOVEMBER 30TH pier-head range light",
  "lifts off into the rain over the two piers converging toward the vanishing point down the channel, spruce dark on both banks",
  "curious", "PETERSBURG ASSEMBLY · DATA CENTER PAUSE", "rain slants across three depth planes", ""),
 (4, 1, 0.0, "chain", "one short log boom across the narrow slip by the weathered white cannery",
  "rolls on the swell, its single chain carrying three hanging tags, its far shackle resting open on the piling",
  "curious", "FIRST READING · 5 TO 1 · NOVEMBER 2ND", "the chain links clink as the boom rolls", ""),
 (5, 1, W("grid"), "tick", "the first tag on the boom chain",
  "flips face-out as a work barge approaches the boom and stops, lettered GRID CAPACITY",
  "curious", "GRID CAPACITY", "the barge's bow wave slaps the boom", ""),
 (6, 1, W("generators,"), "clank", "the second tag on the chain",
  "swings face-out, lettered GENERATORS with a smaller OUTAGES EXEMPT line under it",
  "curious", "GENERATORS · OUTAGES EXEMPT", "the boom dips under the tag's swing", ""),
 (7, 1, W("cooling."), "clack", "the third tag on the chain",
  "turns face-out, lettered OPEN COOLING, as the barge stops at the boom and idles",
  "curious", "OPEN COOLING", "the barge settles back on its own wake", ""),
 (8, 2, 0.0, "scrape", "a faceless borough worker in a rain shell, seen from straight above on the slip",
  "unclips the short boom's end and walks a long extension out along the channel past the spruce on the bank",
  "steady", "NOVEMBER 16TH · WIDENED 5 TO 2", "the extension's logs roll on the swell", ""),
 (9, 2, W("every"), "crack", "the boom extension",
  "swings out across the whole channel and touches the far piling, its shackle hanging open and unpinned beside the eye, a big tag swinging into view",
  "steady", "ALL DATA CENTERS · NEW BUILDS · EXPANSIONS · REMODELS", "the open shackle sways on its chain", ""),
 (10, 2, W("backed"), "click", "the seven tar-black seiners at the NOVEMBER 16TH pier",
  "switch on their wheelhouse lamps one after another, one to seven, each lamp the same neutral white",
  "steady", "SECOND READING · 7 TO 0", "the lamps' reflections stretch across the water", ""),
 (11, 3, 0.0, "whoosh", "the NOVEMBER 30TH pier sign, seen close in the rain",
  "fills the frame as the camera starts to pull back, rain beading off its painted letters",
  "curious", "NOVEMBER 30TH · 4 TO 3 · PER THE PETERSBURG PILOT", "drops run off the sign's edge", ""),
 (12, 3, W("next"), "thump", "the whole harbor of Petersburg",
  "lands wide as the pullback settles into a wedge, a cream roll plate pinned over each side of the pier and held until the cut, YES 4 · MEUCCI · MARTIN · VALENTINE · NEWMAN over the four and NO 3 · LYNN · STANTON GREGOR · MARSH over the three: four ochre seiners on one side of the NOVEMBER 30TH pier and three on the other converging toward the vanishing point, the open boom across the channel beyond, the safe-water mark at the apex of the open water at its constant lean, the town of Petersburg on its hill under spruce and Devil's Thumb beyond",
  "curious", "YES 4 · MEUCCI · MARTIN · VALENTINE · NEWMAN · NO 3 · LYNN · STANTON GREGOR · MARSH", "every boat heaves on its own line", ""),
 (13, 3, W("advanced"), "clink", MARK,
  "bobs on a swell and its topmark ball knocks on its stalk as ADVANCED is stencilled onto the NOVEMBER 30TH pier sign above 4 TO 3, while the two roll plates stay pinned over their sides of the pier until the cut, its lean unchanged",
  "curious", "ADVANCED · 4 TO 3", "the topmark ball swings", ""),
 (14, 4, 0.0, "knock", "the utility's float with its small powerhouse shed and one bare bulb",
  "rolls at its moorings and its shed door swings and knocks in the wind, the sign over the door lit by the bulb",
  "steady", "PETERSBURG UTILITY", "the bare bulb sways on its cord", ""),
 (21, 4, W("proposed"), "chain", "a dashed ghost outline of a small tender",
  "draws in on a dashed anchor chain and rides at anchor off the empty pilings of the former cannery dock under the spruce, every line of it dashed",
  "curious", "PROPOSED · FORMER OCEAN BEAUTY CANNERY", "the dashed anchor line sways", ""),
 (15, 4, W("million"), "clink", "the ghost tender's hull",
  "inks on its dashed lettering, UTILITY ESTIMATE · OVER $2 MILLION A YEAR, and a dashed wake runs from it across the water to the utility's float",
  "curious", "UTILITY ESTIMATE · OVER $2 MILLION A YEAR", "the dashed wake ripples",
  "rehook: what rides on the vote, the utility's estimate drawn as a dashed ghost tender and its dashed wake to the utility's own float"),
 (16, 4, W("increases."), "scratch", "the utility's posted tide board on the float",
  "shows a printed column PLANNED RATE INCREASES and a pencil writes a dashed SMALLER beside it under PER THE UTILITY",
  "curious", "PER THE UTILITY · SMALLER RATE INCREASES", "the board's paper flutters in the wind", ""),
 (17, 5, 0.0, "knock", "a faceless borough manager seated in a skiff at the channel edge",
  "lifts a coiled lead line onto the thwart under the dripping spruce of the bank, its knots each carrying a tag, and does not sound it",
  "steady", "IF ADOPTED · MAY STUDY · REPORT BY JUNE 21ST 2027", "the skiff rocks under the shift of weight", ""),
 (18, 5, W("noise"), "flip", "the manager's hand",
  "turns the tags face-up one by one, NOISE, WATER, EMERGENCY SERVICES, ECONOMY, then rests on the coil and waits",
  "steady", "NOISE · WATER · EMERGENCY SERVICES · ECONOMY", "rain rings the water by the skiff", ""),
 (19, 6, 0.0, "drip", "the camera",
  "trucks sideways at eye level along the water past the safe-water mark riding exactly as in the first frame under the spruce, the two piers small behind it, seven boats at one and four and three at the other",
  "curious", "NOVEMBER 16TH · 7 TO 0 · NOVEMBER 30TH · 4 TO 3", "the rain keeps falling at the same slant", ""),
 (20, 6, W("Final"), "rattle", "the next channel daymark down the Narrows",
  "rises into frame on its piling, its board reading FINAL VOTE · DECEMBER 14TH · NOT YET LAW, as the mark turns slowly on its mooring chain",
  "calm", "FINAL VOTE · DECEMBER 14TH · NOT YET LAW", "the mooring chain rattles and the rain keeps falling", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({3: "lower-third", 4: "lower-third", 8: "lower-third", 10: "lower-third", 11: "lower-third", 17: "lower-third"})
CLAIM_MAP = {1: ["c5", "c3"], 2: ["c6"], 3: ["c6", "c3", "c10"], 4: ["c2", "c1"], 5: ["c1"], 6: ["c1"], 7: ["c1"], 8: ["c3", "c4"], 9: ["c3", "c13", "c10"], 10: ["c5"],
             11: ["c6"], 12: ["c7", "c8", "c6"], 13: ["c6"], 14: ["c19", "c25"], 21: ["c17"], 15: ["c26", "c19"], 16: ["c27"], 17: ["c12", "c15", "c16"], 18: ["c16"],
             19: ["c5", "c6"], 20: ["c10"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "wide", "low", "channel-two-piers-water-level", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "", "", "Two piers",
  "Water level in Wrangell Narrows in steady rain: the safe-water mark large in the near water at a constant lean, seven tar-black seiners on one side of the NOVEMBER 16TH pier behind it; the camera travels down-channel to a separate NOVEMBER 30TH pier, four ochre boats on one side and three on the other; a gull lifts off the range light over the two piers converging down the channel, no rise"),
 (2, 1, "push-detail", "close", "eye", "cannery-slip-short-boom", "eye-level-immersive", "stacked-layers", "assemble-build", "structure-as-subject", "whip-pan", "travel", "The first draft",
  "One short log boom closes the narrow slip by the weathered white cannery, its far shackle resting open, its chain carrying three tags that flip face-out, GRID CAPACITY, GENERATORS with OUTAGES EXEMPT, OPEN COOLING, as a work barge noses in and stops at the boom"),
 (3, 2, "alt-vantage", "wide", "overhead", "channel-overhead-boom", "top-down-map", "map-territory", "radial-emanate", "structure-as-subject", "hard-cut", "build", "Every data center",
  "From straight above, a faceless borough worker unclips the short boom and walks an extension out; it swings across the whole channel and touches the far piling, its shackle hanging open and unpinned, tagged ALL DATA CENTERS; the seven tar-black boats at the NOVEMBER 16TH pier light their lamps one to seven"),
 (4, 3, "wide-establish", "extreme-wide", "high", "nov30-pier-harbor-pullback", "orbital-aerial", "fullbleed-split", "vertical-rise", "multiplicity-swarm", "match-cut", "match", "Four and three",
  "The signature shot: close on the NOVEMBER 30TH pier sign in the rain, a real pullback rises to the whole harbor of Petersburg, four ochre boats on one side of the pier and three on the other, the open boom beyond, the safe-water mark at the apex of the open water, both roll-call plates pinned over their sides and held together to the cut"),
 (5, 4, "data-panel", "medium", "eye", "utility-float-ghost-tender", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "data-as-subject", "carried-element", "carry", "The estimate",
  "The utility's float with its powerhouse shed and bare bulb rocks in the wind; a dashed ghost tender draws in at anchor off the empty cannery pilings, inks UTILITY ESTIMATE · OVER $2 MILLION A YEAR in dashes and trails a dashed wake to the float; on the utility's tide board a pencil writes a dashed SMALLER beside PLANNED RATE INCREASES"),
 (6, 5, "macro-closeup", "close", "eye", "skiff-line-coil-to-daymark", "eye-level-immersive", "single-object-void", "horizontal-traverse", "single-organic-hero", "match-action", "carry", "Final vote",
  "Close on a seated faceless manager in a skiff lifting a coiled lead line and turning its tags face-up, NOISE, WATER, EMERGENCY SERVICES, ECONOMY, then resting a hand on it, unsounded; the camera trucks sideways at eye level along the water past the mark riding as in frame 1 to the next daymark, FINAL VOTE · DECEMBER 14TH · NOT YET LAW"),
]

AMBIENT = {1: "steady rain on water, a halyard ticking", 2: "rain on the cannery roof, water slapping the slip", 3: "rain, the boom chain, a distant engine",
           4: "rain on water, hull creaks across the harbor", 5: "wind, rain, a shed door, a bulb cord ticking", 6: "steady rain on a skiff, oar drips"}
CENTER = {1: "the mark at x540 y1150", 2: "the boom chain at x540 y1000", 3: "the boom across x540 y900", 4: "the pier at x540 y1000",
          5: "the tender at x600 y1000", 6: "the coil at x480 y1050"}
HERO = {
 1: ("safe-water mark + two dated piers + seven and four-and-three seiners + gull + spruce banks", "primary the mark 45%, secondary the piers and boats 40%, tertiary the gull and banks 15%"),
 2: ("short boom + chain with three tags + open shackle + cannery slip + work barge", "primary the boom and tags 55%, secondary the barge 25%, tertiary the cannery 20%"),
 3: ("boom extension across the channel + open shackle + worker + seven lit seiners at a pier", "primary the boom 45%, secondary the boats and lamps 35%, tertiary the worker 20%"),
 4: ("NOVEMBER 30TH pier + four and three seiners + open boom + mark + town", "primary the pier and boats 50%, secondary the boom and mark 30%, tertiary the town 20%"),
 5: ("utility float and shed + bare bulb + dashed ghost tender + dashed wake + tide board", "primary the ghost tender 40%, secondary the float and board 40%, tertiary the pilings 20%"),
 6: ("skiff + manager + tagged line coil + mark + daymark", "primary the coil and tags 45%, secondary the mark 30%, tertiary the daymark 25%"),
}
PARTS = {1: 46, 2: 42, 3: 44, 4: 46, 5: 42, 6: 44}
KICKS = (12,)
CAMERA = {1: "truckAcross", 2: "dollyThrough", 3: "craneDown", 4: "riseWith", 5: "truckAcross", 6: "truckAcross"}

PALETTE = ("Wrangell Narrows steady rain: warm umber rain lid #4C463F, rose seam #B9A3A8, weathered olive-pewter water #74716A, red-and-white safe-water stripes #D8402E and #F2EEE6, "
           "tarred dark November 16th hulls with a cream sheer stripe #2A2826, ochre November 30th hulls #8A6A3E, weathered white clapboard #D8D2C6, white range light #E8F0F4, bare bulb #F3E9C8")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-08", "slug": "two-piers", "title": "Two Piers",
        "concept": ("Petersburg's Assembly took up a pause on data center permits. The first draft would only have blocked data centers over grid capacity, on generators (outages exempt) or with open cooling, and passed first reading 5 to 1 on November 2nd. "
                    "On November 16th the Assembly widened it 5 to 2 to every data center and backed the widened version 7 to 0 at second reading. On November 30th, at a further reading the borough attorney advised, it advanced 4 to 3, per the Petersburg Pilot. The final vote is December 14th and it isn't law. "
                    "The town's utility estimated the proposed data center at the former Ocean Beauty cannery would buy over $2 million of power a year and lessen planned rate increases; if adopted, a manager's study may weigh noise, water, emergency services and the economy, reporting by June 21st, 2027. "
                    "Drawn in Wrangell Narrows in steady rain: SAFEMARK, a faced red-and-white safe-water mark (the neutral mid-channel buoy), rides a constant weather current. Each tally has its own pier and its own boats, seven tar-black seiners on one side of a NOVEMBER 16TH pier and, down-channel, four and three ochre seiners on two sides of a NOVEMBER 30TH pier, joined only by a camera travel. "
                    "The first draft is one short boom across the cannery slip with three tags on its chain; a worker extends it across the whole channel, its far shackle left open. A real pullback lands on the November 30th pier with both rolls. The estimate is a dashed ghost tender and a pencilled SMALLER on the utility's tide board. The manager readies a tagged lead line and doesn't sound it. The close trucks sideways at eye level to the FINAL VOTE · DECEMBER 14TH · NOT YET LAW daymark, the mark riding exactly as in frame 1. "
                    "No reason for any vote, no prediction, no boat changing piers, nothing enacted, never an AI data center."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "structure-as-subject", "layout": "stacked-layers",
                        "register": "rain-channel-harbor-two-piers", "palette": PALETTE, "camera_strategy": "travel-down-channel-between-piers",
                        "light_story": "steady-rain-under-a-warm-umber-lid-with-a-rose-seam-white-range-lights-and-one-warm-amber-bulb",
                        "metaphor": "a neutral safe-water mark in a channel between two dated piers of moored boats, a boom left unshackled, a daymark for the final vote"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-07 a fluorescent clerk's counter and a plum-apricot rooftop with a drone pod; 12-06 a cyan-steel snow valley with faced robots; 12-05 a graphite light table; 12-03 a saturated orange uncrewed sail boat alone on a bottle-teal open sea with a waterline cutaway. "
                            "This film is a harbor channel in steady rain under a warm umber lid #4C463F on olive-pewter water #74716A (12-07's mauve #7A5A7E, plum #3B2A4A and plum-violet #5A4A6E are gone; the only pink is the thin rose seam), with a red-and-white striped safe-water mark, moored seiners at two dated piers, a log boom and a ghost tender, and no cutaway. "
                            "Honest overlaps: the November 7th Petersburg film (31 days earlier) was the same town and project at silver noon on the dock with a glass gauge, a tarped crate, a height chart, three padlocks, a raven, the cannery transformer and a power line to the rooftops; this film keeps the cannery to one shot as white clapboard behind a slip and draws none of the rest. 12-03 also floated a faced object on water (here moored in a harbor, a pillar with hatch eyes, never porthole rings)."),
        "treatment": {"title": "Two Piers", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Water level in Wrangell Narrows in steady rain, the red-and-white safe-water mark large in the near water already bobbing at a constant lean, seven tar-black seiners heaving on one side of a NOVEMBER 16TH pier behind it, the headline burned in",
                 "headline": "UNANIMOUS, THEN SPLIT", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is the mark riding beside the NOVEMBER 16TH pier; the last shot travels back past the same mark riding exactly the same way to the next daymark, FINAL VOTE · DECEMBER 14TH · NOT YET LAW, the vote still to come."},
        "open_loop": {"plant_t": round(b_at(2), 3), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "creak",
                      "what": "Is it settled? Planted when the camera travels from the seven at the NOVEMBER 16TH pier to the four and three at the NOVEMBER 30TH pier; paid when the travel down the Narrows reaches the daymark FINAL VOTE · DECEMBER 14TH · NOT YET LAW, still to come"},
        "throughline": {"object": "SAFEMARK the safe-water mark", "lands_in_button": "riding mid-channel at the same constant lean as frame 1, turning slowly on its mooring beside the FINAL VOTE daymark",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 large in the near water beside the NOVEMBER 16TH pier"},
                            {"at_s": b_at(12), "state": "T1 at the apex of the open water off the NOVEMBER 30TH pier in the wide harbor"},
                            {"at_s": b_at(13), "state": "T2 looking down the channel between the two sides of the pier"},
                            {"at_s": b_at(20), "state": "T3 riding unchanged beside the FINAL VOTE daymark, turning slowly"}]},
        "reveals": [
            {"t": b_at(9), "type": "build-on", "what": "the short boom's extension swings across the whole channel to the far piling with its shackle hanging open and unpinned, where one short boom had closed only a slip", "hold_s": 0.6},
            {"t": b_at(12), "type": "scale-pullback", "what": "from the rain-beaded NOVEMBER 30TH sign the camera pulls back to the whole harbor of Petersburg, four boats on one side of the pier and three on the other", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.85}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.1}, {"line": 4, "offset": 0.0, "level": 0.85}, {"at_s": round(b_at(15), 3), "level": 1.1},
            {"line": 5, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(20) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(20) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "rain",
            "build_steps": 3, "dip_at": round(b_at(20) - 0.5, 3), "riser_at": round(b_at(11), 3), "silence_at": round(b_at(20) - 0.5, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(12), "extra_dips": []},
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
