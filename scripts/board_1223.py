#!/usr/bin/env python3
"""2026-12-23 "A Photo Teaches the Echo": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1223.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1223.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
WEDGE = ("WEDGE, the shelf's slate sonar model with ivory eyes and a pale gold fan for a body, standing in for the neural network, "
         "sitting at a chart table and reading recorded echo traces, never aboard a ship")
BEAM = "one narrow ruled pale gold sonar beam (the CenterLine), dropping straight from the surface to the seabed"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", "a towed camera photo of rippled sand in a white border, with " + BEAM + " below it and a teal echo trace at the bottom",
  "gets SAND written on it by a coral marker, then the coral SAND label peels off, opens a tiny canopy and parachutes down the gold beam into the echo trace, landing with a dust puff while an Odometer above it starts rolling",
  "eager", "A PHOTO TEACHES THE ECHO · SAND AND MUD · ABOUT 94% PRECISION · PER NOAA FISHERIES",
  "the echo trace wobbles and glows where the label lands", ""),
 (3, 1, 0.0, "clink", "a second badge, a slate bedrock ledge in the echo below it",
  "drops in beside the sand badge and its digit wheels lock, while the faceted ledge in the echo raises one heavy brow",
  "sly", "BEDROCK · 78% PRECISION · PER NOAA FISHERIES", "the badge bounces once and settles beside the first", ""),
 (4, 2, 0.0, "rustle", "a NOAA FISHERIES dated card",
  "slides onto a chart of the Gulf of Alaska as the camera pulls back out of the echo to the chart table, the poster shrinking into a corner of the chart",
  "bright", "NOAA FISHERIES · DECEMBER 22ND · GULF OF ALASKA", "the card skids and squares itself on the chart", ""),
 (2, 0, W("sand"), "thump", "the coral SAND label in the echo trace",
  "settles into the trace and the Odometer above it locks with an overshoot and a settle",
  "proud", "SAND AND MUD · ABOUT 94% PRECISION", "a little puff of silt drifts off the trace", ""),
 (5, 2, W("showed"), "whirr", "a generic survey vessel icon drawn on the chart",
  "draws a straight survey track along the shelf and lowers an enamel towed camera pod on a cable toward the drawn seabed",
  "busy", "TOWED CAMERA · SURVEY VESSEL · ILLUSTRATION", "the cable pays out with a little swing and the pod's two lenses blink", ""),
 (6, 3, 0.0, "clip", "a coral hand holding a marker, inside the towed camera's flash-lit view of a row of seabed photos",
  "labels one rippled sand photo SAND in quick wobbly strokes, while the halibut in the next photo holds up its own SAND card, volunteering",
  "keen", "TOWED CAMERA PHOTOS · HUMAN LABELS", "the halibut's two stacked eyes look hopefully at the marker", ""),
 (8, 4, 0.0, "flutter", "a riffle of hundreds more seabed photos",
  "flips past under the camera, each taking a clean pale gold label as it goes, SAND, GRAVEL, BEDROCK, while the coral hand sets the marker down",
  "pleased", "THE REST, SORTED · BY A MODEL", "the photos settle into a neat stack with gold tabs", ""),
 (9, 5, 0.0, "ping", "a side-on water column cutaway, one sand photo lying on the seabed under " + BEAM,
  "sends its coral SAND label rising up the same gold beam to the ping trace taken from that same spot, where it clicks into place on the trace",
  "curious", "SAME SPOT · PHOTO AND PING", "a ripple ring spreads from the spot on the seabed", ""),
 (10, 5, W("same"), "tick", "a second spot further along the seabed, a gravel photo",
  "sends a GRAVEL label up the beam into a jagged echo trace, the jagged peaks matching the rough bottom",
  "focused", "GRAVEL · A ROUGHER ECHO", "the jagged trace flickers and holds", ""),
 (11, 6, 0.0, "chime", WEDGE,
  "reads the stacked labelled traces one after another, eyes tracking each trace as its fan brightens a notch per trace learned",
  "reading", "NEURAL NETWORK · LEARNS THE BOTTOM BY ITS ECHO", "Wedge's tally wheels click forward as its fan warms", ""),
 (12, 7, 0.0, "swish", "a ghosted ice-grey dashed MULTIBEAM fan on the left and " + BEAM + " on the right, split side-on in one water column",
  "stand side by side as a small price tag swings onto the single beam, the dashed fan staying unlit",
  "matter-of-fact", "SINGLE BEAM · CHEAPER THAN MULTIBEAM · PER NOAA FISHERIES", "the price tag sways and settles on the gold line", ""),
 (13, 8, 0.0, "clack", "a KingCrab",
  "tightrope walks the unbroken gold ping line as it streams along the survey, big claw waving for balance, while camera photos drop only at a few spots like stepping stones and a background SeaOtter cracks its shell on each ping",
  "wobbly", "SONAR PINGS ALL SURVEY LONG", "the crab wobbles, steadies, and keeps walking", ""),
 (14, 9, 0.0, "knock", "the survey track seen from overhead on the chart",
  "lies ice-grey and dashed between coral camera stitches, the stretches between the stitches dark and unread",
  "hushed", "CAMERA SPOTS · THE REST OF THE TRACK", "the dashes shimmer faintly, waiting",
  "rehook: the unread grey track between the camera spots, about to be read"),
 (15, 9, W("rest"), "bloom", "colour from every coral stitch",
  "bleeds outward both ways and floods the grey dashes into one continuous ribbon of buff sand, kelp gravel and slate bedrock across the Gulf of Alaska, then the camera snaps in on Wedge beaming at the chart table",
  "proud", "SAND · GRAVEL · BEDROCK · READ FROM THE ECHO", "Wedge's fan flares and its eyes crinkle", ""),
 (16, 10, 0.0, "clank", "a SearchReticle over the faceted slate bedrock ledge on the seabed",
  "hunts visibly longer than it did over sand, sliding past the ledge and overshooting, while the ledge raises one heavy brow",
  "uneasy", "BEDROCK · THE HARDER CALL", "Wedge squints at the trace on the chart", ""),
 (17, 10, W("call"), "thunk", "the SearchReticle",
  "locks the BEDROCK tag with a heavier thunk, and both badges slide in side by side in NOAA's order with an ABOUT 12% ERROR chip under them",
  "relieved", "SAND AND MUD · ABOUT 94% PRECISION · BEDROCK · 78% PRECISION · ABOUT 12% ERROR", "the ledge sighs and Wedge relaxes", ""),
 (18, 11, 0.0, "slide", "a dashed, unlit PendingMark course on the chart",
  "bends around the slate stretch of the ribbon while a reticle glides to it and locks",
  "hopeful", "COULD HELP · TRAWL SURVEYS · PER NOAA", "the dashed course settles into its bend", ""),
 (19, 11, W("spot"), "pop", "the reticle",
  "irises into a fresh towed camera photo with a blank label and a poised coral marker, the frame-1 poster again",
  "eager", "A PHOTO TEACHES THE ECHO", "the marker's tip touches the blank label", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({1: "on-object", 3: "on-object", 10: "on-object", 15: "on-object", 17: "on-object", 18: "on-object", 19: "on-object"})
CLAIM_MAP = {1: ["c8"], 2: ["c8"], 3: ["c9", "c8"], 4: ["c1"], 5: ["c4"], 6: ["c4"], 8: ["c4"], 9: ["c5"], 10: ["c5"], 11: ["c5"], 12: ["c6"],
             13: ["c19"], 14: ["c5", "c19"], 15: ["c5", "c19"], 16: ["c9"], 17: ["c8", "c9", "c7"], 18: ["c18"], 19: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "data-panel", "medium", "eye", "poster-photo-beam-echo", "exploded-diagram", "stacked-layers", "vertical-descent", "data-as-subject", "", "", "Photo teaches echo",
  "A towed camera photo of sand gets a coral SAND label that parachutes down one narrow gold beam into the echo, an Odometer locks 94, and a bedrock badge locks 78 beside it"),
 (2, 2, "map-territory", "extreme-wide", "overhead", "gulf-chart-table", "top-down-map", "map-territory", "horizontal-traverse", "landscape-as-subject", "pull-out", "travel", "NOAA shows how",
  "Pull back to a chart of the Gulf of Alaska: the dated NOAA Fisheries card lands, and a generic survey vessel icon draws a track and lowers a towed camera pod"),
 (3, 3, "macro-closeup", "close", "high", "towed-camera-view-photos", "macro-closeup", "grid-modular", "scroll-data", "multiplicity-swarm", "push-in", "carry", "Human labels",
  "Inside the towed camera's view: a coral hand labels a sand photo, a halibut volunteers its own SAND card, then hundreds of photos riffle past taking pale gold labels"),
 (4, 5, "wide-establish", "wide", "eye", "water-column-cutaway", "cross-section-cutaway", "stacked-layers", "vertical-rise", "structure-as-subject", "match-cut", "match", "Same spot",
  "Side-on water column: labels rise from photos on the seabed up the same gold beam into the pings from those spots, sand smooth and gravel jagged, and Wedge reads the labelled traces at the chart table"),
 (5, 7, "two-up", "medium", "low", "split-water-column-beams", "cross-section-cutaway", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "whip-pan", "travel", "Single beam",
  "A ghosted dashed multibeam fan beside one ruled gold single beam with a price tag on it, then a KingCrab tightrope walks the gold ping line streaming the whole survey while photos drop only at a few spots"),
 (6, 9, "alt-vantage", "extreme-wide", "overhead", "survey-track-ribbon", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "graphic-match", "build", "Read the rest",
  "The signature: overhead, the survey track is ice-grey and dashed between coral camera stitches, then colour bleeds out of every stitch into one continuous sand, gravel and bedrock ribbon, and a snap zoom lands on Wedge beaming"),
 (7, 10, "push-detail", "insert", "ground", "seabed-bedrock-ledge", "eye-level-immersive", "single-object-void", "push-in-only", "single-organic-hero", "hard-cut", "carry", "Harder call",
  "At the seabed a reticle hunts longer over the slate bedrock ledge, overshoots and finally locks, and both precision badges sit side by side with the 12 percent error chip"),
 (8, 11, "subject-portrait", "wide", "high", "gulf-chart-button", "top-down-map", "centered-hero-lowerthird", "push-in-only", "landscape-as-subject", "match-action", "match", "Could help",
  "Back on the chart a dashed course bends around the slate stretch, COULD HELP · TRAWL SURVEYS, and the reticle irises into a fresh photo with a blank label and a poised marker, the frame-1 poster"),
]

AMBIENT = {1: "deep water hush and a faint sonar hum", 2: "chart-room quiet and a paper hush", 3: "a camera shutter whir under water",
           4: "deep water hush and soft pings", 5: "deep water hush and soft pings", 6: "chart-room quiet",
           7: "deep water hush, low and close", 8: "chart-room quiet and a paper hush"}
CENTER = {1: "the photo, beam and echo stacked on x540, the badges at y 900", 2: "the Gulf chart at x540 y880 with the card and the vessel track",
          3: "the labelled photo at x540 y860", 4: "the gold beam on x540, the seabed at y1250, Wedge low centre", 5: "the two beams at x400 and x680 y880",
          6: "the ribbon across x540 y900", 7: "the ledge and reticle at x540 y960", 8: "the bent course at x540 y880, then the photo at x540 y860"}
HERO = {
 1: ("photo + coral label + gold beam + echo trace + Odometer badges", "primary the label and beam 55%, secondary the badges 30%, tertiary the bedrock brow 15%"),
 2: ("Gulf of Alaska chart + NOAA card + survey vessel icon + towed pod", "primary the chart 55%, secondary the card 25%, tertiary the vessel and pod 20%"),
 3: ("coral hand + marker + photo row + halibut + gold-labelled riffle", "primary the hand and photo 50%, secondary the halibut 25%, tertiary the riffle 25%"),
 4: ("water column + gold beam + rising labels + ping traces + Wedge", "primary the beam and labels 50%, secondary Wedge 30%, tertiary the traces 20%"),
 5: ("ghost multibeam fan + single beam + price tag + KingCrab + SeaOtter", "primary the single beam and crab 55%, secondary the ghost fan 30%, tertiary the otter 15%"),
 6: ("survey track + coral stitches + colour ribbon + Wedge", "primary the ribbon 65%, secondary the stitches 20%, tertiary Wedge 15%"),
 7: ("bedrock ledge + SearchReticle + badges + error chip", "primary the ledge and reticle 60%, secondary the badges 30%, tertiary Wedge's squint 10%"),
 8: ("chart + PendingMark course + reticle + fresh photo + marker", "primary the bent course 50%, secondary the reticle 25%, tertiary the photo 25%"),
}
PARTS = {1: 40, 2: 40, 3: 44, 4: 48, 5: 44, 6: 48, 7: 40, 8: 40}
KICKS = (15,)
CAMERA = {1: "craneDown", 2: "riseWith", 3: "dollyThrough", 4: "truckAcross", 5: "truckAcross", 6: "riseWith", 7: "dollyThrough", 8: "craneDown"}

PALETTE = ("Sunlit Gulf water from #17423F to #0B2427, chart paper #E9E2CF, a seabed legend of dune buff #D9B77A, kelp #5E8C3A and bedrock #4A5560, "
           "coral #F2665A on human labels, golden #F3DA8C on the beam, pale dashes #A9B4BC on the unread track")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-23", "slug": "a-photo-teaches-the-echo", "title": "A Photo Teaches the Echo",
        "concept": ("On December 22nd NOAA Fisheries published a feature on a peer reviewed method that maps the Gulf of Alaska seafloor. Human experts labeled "
                    "photos from a towed stereo camera and a model classified the rest. Those labels then taught a neural network to read the bottom from single "
                    "beam echosounder returns taken at the same spots. Per NOAA Fisheries single beam is cheaper than multibeam, and Williams says the acoustic "
                    "data is collected continuously during the survey, so where the camera has seen, the sonar can read the rest of the track. Per NOAA Fisheries "
                    "precision was about 94 percent for sand and mud and 78 percent for bedrock, with about 12 percent error in composition, and NOAA says the maps "
                    "could help trawl surveys spot hard to survey ground. Drawn as WEDGE, the shelf's sonar model, reading recorded traces on a chart, never aboard "
                    "a ship. The beam is always one narrow ruled gold line, never Wedge's fan. Says precision, never accuracy; could, never does; never new study."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "vertical-descent", "hero_treatment": "data-as-subject", "layout": "stacked-layers",
                        "register": "a camera photo teaching a sonar ping, drawn as a label falling down one beam, then a survey track coloured in", "palette": PALETTE,
                        "camera_strategy": "vertical poster stack, then overhead chart, then side-on water column cutaways, then an overhead colour flood",
                        "light_story": "sunlit shafts and caustics through teal water, a warm golden beam lighting the patch of bottom it touches, a warm bright chart, and the ribbon the brightest, most saturated frame",
                        "metaphor": "a hand-written label rides down a sonar beam into the echo, so the echo learns to name the bottom where no camera looked"},
        "signature_shot": 6,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-18 a paper form in one pendant cone in an umber room with mustard oilcloth, tomato and a silver cursor; "
                            "12-17 a kraft price tag in an apricot harbor window with violet machinery; 12-16 a blue polar-noon tundra with a crimson lamp. This film "
                            "is underwater and on a chart: teal-black water, earth-class colours that are the map legend, coral for people and pale gold for the "
                            "machine. No room, no lamp, no lens ring, no paper form. Against Wedge's own 10-28 film: no river, no orange fish echoes, no violet dashes, "
                            "and the fan is never the beam."),
        "treatment": {"title": "A Photo Teaches the Echo", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A fully exposed vertical poster: a towed camera photo of rippled sand in a white border with a coral marker half-writing SAND, a narrow ruled gold beam dropping to a teal echo trace, an Odometer already rolling toward 94, headline burned in",
                 "headline": "A PHOTO TEACHES THE ECHO", "name": "NOAA Fisheries", "motion_by_s": 0.3,
                 "loopback": "The last beat irises into a fresh towed camera photo with a blank label and a poised coral marker, the frame-1 poster, so the loop reads as one motion."},
        "open_loop": {"plant_t": b_at(1), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "whoosh",
                      "what": "The hook says a photo teaches the echo; the middle shows how the label meets the ping, the rehook shows what the echo learned across the track, and the button names what it could buy, then loops to a fresh blank label"},
        "throughline": {"object": "the coral hand-written label", "lands_in_button": "a fresh blank label under the poised coral marker, the frame-1 poster",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 written SAND and parachuted down the beam into the echo"},
                            {"at_s": b_at(9), "state": "T1 rises up the same beam from the seabed photo into the ping from that spot"},
                            {"at_s": b_at(14), "state": "T2 coral stitches on the survey track, the only places a camera looked"},
                            {"at_s": b_at(19), "state": "T3 a fresh blank label waiting for the marker"}]},
        "reveals": [
            {"t": b_at(15), "type": "scale-pullback", "what": "colour bleeds out of every camera stitch and floods the grey track into one continuous ribbon of bottom type across the Gulf", "hold_s": 0.8},
            {"t": b_at(17), "type": "build-on", "what": "the reticle locks bedrock and both precision badges and the error chip build in side by side", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.95}, {"line": 5, "offset": 0.0, "level": 1.0},
            {"line": 7, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(14) - 0.3, 3), "level": 0.5}, {"at_s": round(b_at(15), 3), "level": 1.1},
            {"line": 10, "offset": 0.0, "level": 0.8}, {"line": 11, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(14) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.25, 3),
            "payoff_at": b_at(15), "button_pattern": "callback", "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1223Ids.ts").write_text(
        "// GENERATED by scripts/board_1223.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
