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
WEDGE_SET = ("in its pale mote-card reading-table inset (ground #DDEBE6, grid #7E9A98, border #0F2E30, never cream) with its own small desk practical (Wedge's one set, side view, never standing on an "
             "overhead chart, never in the water, never aboard a ship)")
WEDGE = ("WEDGE, the shelf's sonar model with a slate base #56646F, ivory eyes and a sea-glass fan for a body, standing in for the neural network, "
         + WEDGE_SET)
BEAM = "one narrow ruled lamp-white gold sonar beam (the CenterLine), running straight between the surface and the seabed"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "scribble", "a towed camera photo of rippled sand in a white border at the seabed end of a vertical poster, with " + BEAM + " above it and a teal echo trace at the surface end",
  "gets SAND finished on it in quick wobbly strokes by a salmon-pink marker while the headline plate sits burned in",
  "eager", "A PHOTO TEACHES THE ECHO · ABOUT 94% · PER NOAA FISHERIES",
  "the marker's last stroke flicks and the label's corner lifts", ""),
 (20, 0, W("ninety"), "whoosh", "the salmon-pink SAND label",
  "peels off the photo, clips to a little float and rises up the gold beam, popping into the echo trace at the surface end as a dune-buff SAND AND MUD legend chip snaps on beside the trace",
  "proud", "SAND AND MUD · ABOUT 94% PRECISION", "the echo trace wobbles and glows smooth where the label lands", ""),
 (2, 0, W("sand"), "thump", "the echo trace at the surface end",
  "takes the label in with a soft bump, its smooth ripples matching the rippled sand photo below, and a little puff of silt drifts off the photo",
  "pleased", "SAND · A SMOOTH ECHO", "the float bobs once on the trace and settles", ""),
 (3, 1, 0.0, "clack", "a slate BEDROCK legend chip",
  "drops in beside the dune-buff chip on the VO's seventy, both chips side by side from here on, while a faceted slate ledge pokes up at the seabed end beside the sand photo",
  "sly", "BEDROCK · 78% PRECISION · PER NOAA FISHERIES", "the chip bounces once and settles beside the first", ""),
 (4, 1, W("NOAA"), "scrape", "a NOAA FISHERIES dated card",
  "skids in across the poster and clips the slate ledge on its way, so the ledge raises one heavy brow, then squares itself in the top corner above the two legend chips",
  "bright", "NOAA FISHERIES · DECEMBER 22ND · GULF OF ALASKA", "the legend chips nudge aside to make room", ""),
 (5, 2, 0.0, "whirr", "an enamel towed camera pod with two matched lenses",
  "drops into the poster from the top edge on its tow cable as the date is read, already swinging, swings once past the echo trace and settles over the sand photo, its two lenses opening wide toward the viewer",
  "busy", "TOWED CAMERA · ILLUSTRATION", "the cable pays out with a little swing and the two lenses blink", ""),
 (6, 3, 0.0, "scribble", "a salmon-pink hand holding a marker, inside the towed camera's flash-lit view of a row of seabed photos",
  "labels one rippled sand photo SAND in quick wobbly strokes, while the halibut in the next photo holds up a BLANK card and looks up at the hand, which writes SAND on the halibut's card too",
  "keen", "TOWED CAMERA PHOTOS · HUMAN LABELS", "the halibut's two stacked eyes follow the marker and it beams at its labelled card", ""),
 (8, 4, 0.0, "rattle", "a riffle of hundreds more seabed photos",
  "flips past under the camera, each taking a small rounded lamp-white gold tab as it goes (text only, no rule or underline), SAND, GRAVEL, BEDROCK, while the salmon-pink hand sets the marker down",
  "pleased", "THE REST, SORTED · BY A MODEL", "the photos settle into a neat stack with gold tabs", ""),
 (9, 5, 0.0, "ping", "a side-on water column cutaway, one sand photo lying on the seabed under " + BEAM,
  "sends its salmon-pink SAND label rising on its float up the same gold beam to the ping trace at the surface taken from that same spot, where it clicks into place, the same upward move as frame 1",
  "curious", "SAME SPOT · PHOTO AND PING", "a ripple ring spreads from the spot on the seabed", ""),
 (10, 5, W("pings"), "pebble", "a second spot further along the seabed, a gravel photo",
  "sends a GRAVEL label rising up the beam into a jagged echo trace at the surface, the jagged peaks matching the rough bottom, with a gritty double ping",
  "focused", "GRAVEL · A ROUGHER ECHO", "the jagged trace flickers and holds", ""),
 (11, 6, 0.0, "chime", WEDGE,
  "receives the clicked-in traces as they slide out of the cutaway's top edge onto a strip of the same pale mote card in its inset in the upper third, and reads them one after another, eyes tracking each trace while its sea-glass fan warms a notch per trace learned",
  "reading", "NEURAL NETWORK · LEARNS THE BOTTOM BY ITS ECHO", "Wedge's tally wheels click forward one notch per trace", ""),
 (21, 6, W("echo"), "tick", "Wedge in its inset",
  "locks its tally wheels with a final tick as its fan reaches full warmth, and a new unlabelled trace slides in and Wedge names it SAND on a small rounded gold tab on its own (no rule or underline)",
  "proud", "NAMED FROM THE ECHO ALONE", "Wedge's ivory eyes crinkle", ""),
 (12, 7, 0.0, "swish", "a small hull glyph at the surface on the left trailing a wide swath of 15 thin dashed ice-grey spokes fanning about 65 degrees each side (the MULTIBEAM, plainly not Wedge's shape), and " + BEAM + " on the right, split side-on in one water column",
  "build in side by side, the dashed spokes fanning out from the hull glyph and staying unlit while the gold single beam rules straight down",
  "matter-of-fact", "SINGLE BEAM · MULTIBEAM · PER NOAA FISHERIES", "the spokes settle into their fan and the gold line hums", ""),
 (22, 7, W("cheaper"), "clink", "a small price tag",
  "swings onto the gold single beam on the word cheaper, the dashed multibeam spokes left without one",
  "matter-of-fact", "SINGLE BEAM · CHEAPER THAN MULTIBEAM · PER NOAA FISHERIES", "the price tag sways and settles on the gold line", ""),
 (13, 8, 0.0, "step", "the vertical gold beam",
  "trucks along the seabed leaving a horizontal trail of ice-grey ping ticks at seabed height (recorded, unread), while a KingCrab tightrope walks that grey tick line, big claw waving for balance, and salmon-pink photo markers land on it at only a few points",
  "wobbly", "SONAR PINGS ALL SURVEY LONG", "the crab wobbles at each photo marker, steadies, and keeps walking", ""),
 (14, 9, 0.0, "tick", "one tight stretch of the survey track seen from overhead on the dark bathymetric chart, ice-grey dashes between two salmon-pink camera stitches",
  "takes new salmon-pink stitches tapping in one by one down the track as a tick runs along it, each stretch between them left grey and unread",
  "hushed", "CAMERA SPOTS · THE REST OF THE TRACK", "the grey dashes shimmer faintly between the stitches, waiting",
  "rehook: the film cuts overhead to the grey survey track and the stitches tap in, the turn into what the echo can read"),
 (15, 9, W("sonar"), "sting", "colour from every salmon-pink stitch",
  "bleeds outward both ways and floods the grey dashes into one continuous ribbon of buff sand, kelp gravel and slate bedrock while the camera rises to show the whole Gulf-long ribbon, ending on the widest frame with Wedge small in its inset at the chart edge",
  "proud", "SAND · GRAVEL · BEDROCK · READ FROM THE ECHO", "Wedge's fan flares in its inset and its eyes crinkle",
  ""),
 (16, 10, 0.0, "slide", "a SearchReticle over the slate bedrock stretch of the ribbon on the chart",
  "hunts visibly longer than it did over sand, sliding past the slate stretch on its rails with a soft servo slide and a small skid tick as it overshoots back",
  "uneasy", "BEDROCK · THE HARDER CALL", "the slate BEDROCK legend chip pinned in the chart corner gives one heavy wobble, and Wedge squints in its inset", ""),
 (17, 10, W("harder"), "thunk", "the SearchReticle",
  "locks the slate stretch with a heavier thunk, and the two legend chips from frame 1 slide into the chart corner side by side with an ABOUT 12% ERROR chip under them, pinned there to the end",
  "relieved", "94 · 78 · ABOUT 12% ERROR", "the BEDROCK chip settles and Wedge relaxes", ""),
 (18, 11, W("trawl"), "pencil", "a dashed salmon-pink PendingMark ring",
  "circles and flags the slate stretch of the ribbon itself with a pencil scratch, nothing else on the chart moving except Wedge glancing at the flag from its inset",
  "hopeful", "HARD TO SURVEY GROUND · COULD HELP TRAWL SURVEYS · PER NOAA", "the ring's dashes settle, the flag stands up and Wedge's eyes turn to it", ""),
 (19, 11, 1.1, "pop", "the dashed ring",
  "irises onto the full frame-1 poster layout again, a fresh towed camera photo of slate bedrock at the seabed end with a blank label, the narrow gold CenterLine rising from it and an empty echo trace at the surface end, a salmon-pink marker poised on the blank label, held after the last word",
  "eager", "A PHOTO TEACHES THE ECHO", "the marker's tip touches the blank label", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({1: "on-object", 3: "on-object", 10: "on-object", 15: "on-object", 17: "on-object", 18: "on-object", 19: "on-object", 20: "on-object"})
CLAIM_MAP = {1: ["c8"], 20: ["c8"], 2: ["c8", "c5"], 3: ["c9", "c8"], 4: ["c1"], 5: ["c4"], 6: ["c4"], 8: ["c4"], 9: ["c5"], 10: ["c5"], 11: ["c5"],
             21: ["c5"], 12: ["c6"], 22: ["c6"], 13: ["c19"], 14: ["c5", "c19"], 15: ["c5", "c19"], 16: ["c9"], 17: ["c8", "c9", "c7"], 18: ["c18"],
             19: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "data-panel", "medium", "eye", "poster-photo-beam-echo", "exploded-diagram", "stacked-layers", "vertical-rise", "data-as-subject", "", "", "Photo teaches echo",
  "A towed camera photo of sand at the seabed end gets a salmon-pink SAND label that rises on a float up one narrow gold beam into the echo at the surface end, a dune-buff 94 chip and a slate 78 chip snap on, the dated NOAA card lands and the towed pod drops in"),
 (2, 3, "macro-closeup", "close", "high", "towed-camera-view-photos", "macro-closeup", "grid-modular", "scroll-data", "multiplicity-swarm", "push-in", "travel", "Human labels",
  "Through the towed pod's two lenses: a salmon-pink hand labels a sand photo and the halibut's blank card, then hundreds of photos riffle past taking gold labels"),
 (3, 5, "wide-establish", "wide", "eye", "water-column-cutaway", "cross-section-cutaway", "stacked-layers", "vertical-rise", "structure-as-subject", "match-cut", "match", "Same spot",
  "Side-on water column: labels rise from photos on the seabed up the same gold beam into the pings at the surface, sand smooth and gravel jagged, and the traces slide up into Wedge's reading-table inset where it learns them"),
 (4, 7, "two-up", "medium", "low", "split-water-column-beams", "cross-section-cutaway", "fullbleed-split", "horizontal-traverse", "instrument-as-subject", "whip-pan", "travel", "Single beam",
  "A wide dashed multibeam spoke swath beside one ruled gold single beam with a price tag on it, then the beam trucks along leaving grey ping ticks that a KingCrab tightrope walks while photo markers land at only a few points"),
 (5, 9, "alt-vantage", "extreme-wide", "overhead", "survey-track-ribbon", "top-down-map", "map-territory", "radial-emanate", "landscape-as-subject", "graphic-match", "build", "Read the rest",
  "The signature: tight overhead on grey dashes between salmon-pink stitches, stitches tap in, then colour bleeds out of every stitch as the camera rises to the whole Gulf-long sand, gravel and bedrock ribbon, Wedge small in its inset at the edge"),
 (6, 10, "push-detail", "insert", "high", "chart-slate-stretch", "top-down-map", "centered-hero-lowerthird", "push-in-only", "data-as-subject", "hard-cut", "carry", "Harder call, could help",
  "Pushed in on the slate stretch: a reticle hunts longer and locks, the 94 and 78 chips pin beside the 12 percent error chip, a dashed ring flags HARD TO SURVEY GROUND for trawl surveys, and the ring irises into a fresh bedrock photo with a blank label, the frame-1 poster"),
]

AMBIENT = {1: "deep water hush and a faint sonar hum", 2: "a camera shutter whir under water", 3: "deep water hush and soft pings",
           4: "deep water hush and soft pings", 5: "chart-room quiet", 6: "chart-room quiet and a paper hush"}
CENTER = {1: "echo trace y 440 to 600, beam y 600 to 900, photo y 900 to 1180 on x540, legend chips side by side at x360 and x720 y1250",
          2: "the labelled photo at x540 y860", 3: "the gold beam on x540, the seabed at y1250, Wedge's inset upper right x600 to 1000 y440 to 700",
          4: "the two beams at x400 and x680 y880, the ping tick line at y1150", 5: "the ribbon across x540 y900, Wedge's inset lower right x700 to 1000 y1080 to 1300",
          6: "the slate stretch and reticle at x540 y880, chips pinned top left, Wedge's inset lower right, then the photo at x540 y860"}
HERO = {
 1: ("photo + salmon-pink label on a float + gold beam + echo trace + legend chips + card + towed pod", "primary the label and beam 55%, secondary the chips 30%, tertiary the ledge brow and pod 15%"),
 2: ("salmon-pink hand + marker + photo row + halibut with blank card + gold-labelled riffle", "primary the hand and photo 50%, secondary the halibut 25%, tertiary the riffle 25%"),
 3: ("water column + gold beam + rising labels + ping traces + Wedge's inset", "primary the beam and labels 50%, secondary Wedge 30%, tertiary the traces 20%"),
 4: ("multibeam spoke swath + single beam + price tag + grey ping ticks + KingCrab", "primary the single beam and crab 55%, secondary the spoke swath 30%, tertiary the photo markers 15%"),
 5: ("survey track + salmon-pink stitches + colour ribbon + Wedge's inset", "primary the ribbon 65%, secondary the stitches 20%, tertiary Wedge 15%"),
 6: ("slate stretch + SearchReticle + legend chips + error chip + PendingMark ring + fresh photo", "primary the reticle and ring 55%, secondary the chips 30%, tertiary Wedge's squint 15%"),
}
PARTS = {1: 44, 2: 44, 3: 48, 4: 44, 5: 48, 6: 44}
KICKS = (15,)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "truckAcross", 4: "truckAcross", 5: "riseWith", 6: "dollyThrough"}

PALETTE = ("Sunlit Gulf water from jade #2E6E66 near the surface to #0B2427 only in the far haze, a bathymetric chart of deep lagoon #0F2E30 "
           "with contours #7E9A98 and a Gulf outline in pale motes #9FC2BC, a seabed legend of dune buff #D9B77A, kelp #5E8C3A and bedrock #343C45 "
           "with warm strata, salmon-pink #F58B7C on human labels, lamp gold #F4ECC2 on the beam, sea-glass #BFE0D6 on Wedge's fan, "
           "pale dashes #A9B4BC on the unread track")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-23", "slug": "a-photo-teaches-the-echo", "title": "A Photo Teaches the Echo",
        "concept": ("On December 22nd NOAA Fisheries published a feature on a peer reviewed method that maps the Gulf of Alaska seafloor. Human experts labeled "
                    "photos from a towed stereo camera and a model classified the rest. Those labels then taught a neural network to read the bottom from single "
                    "beam echosounder returns taken at the same spots. Per NOAA Fisheries single beam is cheaper than multibeam, and Williams says the acoustic "
                    "data is collected continuously during the survey, so where the camera has seen, the sonar can read the rest of the track. Per NOAA Fisheries "
                    "precision was about 94 percent for sand and mud and 78 percent for bedrock, with about 12 percent error in composition, and NOAA says the maps "
                    "could help trawl surveys spot hard to survey ground. Drawn as WEDGE, the shelf's sonar model, reading recorded traces at its reading table, never aboard "
                    "a ship. The beam is always one narrow ruled gold line, never Wedge's fan. Says precision, never accuracy; could, never does; never new study."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "cross-section-cutaway", "motion_vector": "vertical-rise", "hero_treatment": "data-as-subject", "layout": "stacked-layers",
                        "register": "a camera photo teaching a sonar ping, drawn as a label rising up one beam into the echo, then a survey track coloured in", "palette": PALETTE,
                        "camera_strategy": "vertical poster stack, then through the towed camera lenses, then side-on water column cutaways, then an overhead colour flood that rises to the whole Gulf, then a push in on the slate stretch",
                        "light_story": "sunlit god-rays and caustics through teal water, a lamp-white gold beam warming the patch of bottom it touches, a glowing bathymetric chart, and the ribbon the brightest, most saturated frame",
                        "metaphor": "a hand-written label rides up a sonar beam into the echo, so the echo learns to name the bottom where no camera looked"},
        "signature_shot": 5,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-18 a paper form in one pendant cone in an umber room with ivory oilcloth #EDE6D3 under a warm key, "
                            "tomato and a slate accent #3E4A57; 12-17 a kraft price tag on a top-down paper table in an apricot harbor window with violet machinery; "
                            "12-16 a blue polar-noon tundra with a crimson lamp. This film is underwater and on a glowing teal bathymetric chart #0F2E30, never cream "
                            "paper: sunlit teal water, earth-class colours that are the map legend, a deeper bedrock #343C45 with warm strata, salmon-pink #F58B7C for "
                            "people (out of the tomato family) and lamp-white gold #F4ECC2 for the beam. No room, no lamp, no paper table, no umber anywhere. Against "
                            "Wedge's own 10-28 film: no river, no orange fish echoes, no violet dashes, no Odometer, the fan is sea-glass and never the beam, and the "
                            "hook is legend chips, not digit wheels."),
        "treatment": {"title": "A Photo Teaches the Echo", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A fully exposed vertical poster: a towed camera photo of rippled sand in a white border at the seabed end with a salmon-pink marker half-writing SAND, a narrow ruled gold beam rising to a teal echo trace at the surface end, the headline and ABOUT 94% burned in with a small PER NOAA FISHERIES credit chip",
                 "headline": "A PHOTO TEACHES THE ECHO", "name": "NOAA Fisheries", "motion_by_s": 0.3,
                 "loopback": "The last beat irises the ring around the hard-to-survey slate stretch into a fresh towed camera photo of bedrock with a blank label and a poised salmon-pink marker, the frame-1 poster, so the loop reads as one motion and lands on the hard ground."},
        "open_loop": {"plant_t": b_at(1), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "whoosh",
                      "what": "The hook says a photo teaches the echo, the middle shows how the label meets the ping, the rehook shows what the echo learned across the track, and the button flags the hard to survey ground it could help with, then loops to a fresh blank label on bedrock"},
        "throughline": {"object": "the salmon-pink hand-written label", "lands_in_button": "a fresh blank label on a bedrock photo under the poised salmon-pink marker, the frame-1 poster",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 written SAND and rising on a float up the beam into the echo"},
                            {"at_s": b_at(9), "state": "T1 rises up the same beam from the seabed photo into the ping from that spot, the same upward move"},
                            {"at_s": b_at(14), "state": "T2 salmon-pink stitches on the survey track, the only places a camera looked"},
                            {"at_s": b_at(19), "state": "T3 a fresh blank label waiting for the marker"}]},
        "reveals": [
            {"t": b_at(15), "type": "scale-pullback", "what": "colour bleeds out of every camera stitch as the camera rises from one stretch to the whole Gulf, flooding the grey track into one continuous ribbon of bottom type", "hold_s": 0.8},
            {"t": b_at(17), "type": "build-on", "what": "the reticle locks bedrock and both legend chips and the error chip build in side by side, pinned to the end", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.95}, {"line": 5, "offset": 0.0, "level": 1.0},
            {"line": 7, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(14) - 0.3, 3), "level": 0.5}, {"at_s": round(b_at(15), 3), "level": 1.1},
            {"line": 10, "offset": 0.0, "level": 0.8}, {"line": 11, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(14) - 0.3, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.25, 3),
            "payoff_at": b_at(15), "button_pattern": "callback", "extra_dips": [], "ambience": ["room"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    # Gate 0C round 2: the button lands 0.4 s after the last word ends and holds through the 2.0 s tail.
    starts, _ = base.line_starts()
    last = max(k for k in starts if k != "end")
    dur = max(starts["end"] - starts[last], 0.5)
    for i, row in enumerate(B):
        if row[0] == 19:
            B[i] = (row[0], row[1], round(1 + 0.4 / dur, 4)) + row[3:]
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        if bt["draw"]["action"].startswith("irises onto the full frame-1 poster"):
            bt["phrase"] = "ground."
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1223Ids.ts").write_text(
        "// GENERATED by scripts/board_1223.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
