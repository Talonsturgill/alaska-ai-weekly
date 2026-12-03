#!/usr/bin/env python3
"""2026-12-03 "The Boat That Stayed": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1203.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1203.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
V = "Voyager, a long low blue-steel boat with a tall signal-orange wing sail and two round porthole eyes in its bow"
CRAB = "the king crab on a Dutch Harbor piling"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "splash", V, "drops off the dock's lift into Dutch Harbor with a splash and its wing swings upright as it slides out past the pilings, while the crab scratches a first tally mark into the piling under a thin new moon", "determined", "3 MONTHS OUT OF DUTCH HARBOR", "the dock planks shudder and gulls lift", ""),
 (2, 0, W("NOAA"), "scratch", CRAB, "finishes its first tally scratch on the piling and taps it with the claw tip, the thin moon above the slopes", "curious", "SAILDRONE · FOR NOAA", "wood curls drop into the water", ""),
 (3, 1, 0.0, "snap", "a yellow tape measure", "snaps out along the hull from transom to bow and locks beside the painted VOYAGER on the hull", "steady", "10 METERS · VOYAGER", "the tape's hook bounces on the bow", ""),
 (4, 1, W("aboard."), "flap", "a bald eagle", "lands on the empty deck, walks the hatches looking for a captain and squawks at the empty wing pylon", "puzzled", "NO ONE ABOARD", "the boat's porthole eyes blink at the eagle's feet", ""),
 (5, 2, 0.0, "whoosh", "an orange route ribbon on a true-coastline Alaska chart", "unspools north from a pulsing Dutch Harbor pin up the Bering Sea in a schematic swoop tagged ROUTE ILLUSTRATIVE", "determined", "ABOUT 3,600 NAUTICAL MILES", "a tally counter on the chart corner rolls", ""),
 (6, 2, W("twice."), "swish", "the route ribbon", "threads up through the Bering Strait between the two coasts into the CHUKCHI SEA lettered on the chart", "steady", "BERING STRAIT · TWICE", "the strait's two capes pulse as it passes", ""),
 (7, 3, W("first"), "pop", "the route ribbon", "breaks a dashed line on the water marked ARCTIC CIRCLE, a little orange pennant pops up on the line, and the ribbon loops back down through the strait", "proud", "FIRST VOYAGER ACROSS THE ARCTIC CIRCLE", "the dashed line's ends flap like a finish tape", ""),
 (8, 4, 0.0, "creak", "a buoy sign reading RETURN TO PORT", "swings round on its post in the swell, its arrow pointing back south", "steady", "RETURN TO PORT", "the buoy rocks and its bell tilts", ""),
 (9, 4, W("Chukchi"), "slide", "the RETURN TO PORT arrow", "telescopes out along the water and runs off the left edge of the frame, then keeps going", "surprised", "FROM THE CHUKCHI · PER SAILDRONE", "the buoy bell clangs and rings ripple out", ""),
 (11, 5, 0.0, "tick", "an attribution tag", "swings down on its string from the wing pylon as the wing sail rotates to trim in the swell, seen from high above", "steady", "MATT WOMBLE · SAILDRONE", "the tag spins once and settles", ""),
 (12, 5, W("sustaining"), "type", "a weathered log card on the pylon", "types the quote in time with the words while cloud shadows and sun gaps sweep over the boat and the swell", "steady", "\"SUSTAINING A PRESENCE LONG ENOUGH TO UNDERSTAND WHAT'S HAPPENING\"", "the card flutters in the wind", ""),
 (10, 5, W("understand"), "bell", "the sky over the boat", "dims to dusk and lifts to day again in one sweep while the boat keeps working in place", "steady", "ON STATION", "the swell glints as the light returns", ""),
 (13, 6, 0.0, "crack", V, "noses along a calm pack ice edge in full sun as two floes part and a ringed seal surfaces in the lead beside the bow", "curious", "AT THE ICE EDGE", "the seal blinks and the porthole eyes blink back", ""),
 (14, 7, 0.0, "hiss", V, "heels hard over as wind streaks and spray rip across open water with no ice, snow or sleet in sight, squints, and snaps back up", "strain", "GUSTS OF 30 KNOTS", "a puffin flaps hard and is blown backwards past the mast", "rehook: the one hard hit of the film, the boat knocked over and snapping back up"),
 (15, 7, W("gusts."), "flutter", "a puffin", "tumbles backwards past the wing in the gust while the boat holds its line", "surprised", "OPEN WATER", "spray sheets off the bow", ""),
 (16, 8, 0.0, "whirr", "the stern winch drum", "spins up and pays out a line through the waterline as the camera cranes down into the water column", "steady", "OCEAN SENSOR · POWERED WINCH", "particles drift up past the line", ""),
 (17, 8, W("motor"), "bubble", "Voyager's stern propeller", "churns a wash at the surface while the lit sensor hangs dead still on its line and a kelp frond drifts past it on the current", "calm", "HOLDS STATION", "the wash rings spread above", ""),
 (18, 9, W("account."), "clink", "a small navy instrument case bolted into a deck hatch", "slides into view as the camera rises out of the water, its plain clasp shut and spray beading on the closed lid", "steady", "PER SAILDRONE", "spray beads run down the lid", ""),
 (19, 9, W("results"), "tap", "a cream tag on the case clasp", "drops on its string and swings, the case unopened", "steady", "NO RESULTS PUBLISHED YET", "spray runs off the tag", ""),
 (20, 10, 0.0, "scratch", CRAB, "scratches a third tally mark into the piling beside the other two as the moon above the slopes rounds full for the third time", "curious", "3 MONTHS OUT OF DUTCH HARBOR", "wood curls drop into the water", ""),
 (21, 10, W("three"), "ping", "the harbor water under the moon", "catches the moonlight in a long cream-silver glade that runs north from the piling in the chart ribbon's shape, flares in a small kink where the pennant broke the Arctic Circle, and dissolves into the swell without ever coming back", "proud", "NO ONE ABOARD", "the crab looks from the streak to its three tallies", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 5: "lower-third", 11: "lower-third", 19: "lower-third", 20: "lower-third"})
CLAIM_MAP = {1: ["c1", "c4"], 2: ["c4", "c1"], 10: ["c11"], 3: ["c2"], 4: ["c3"], 5: ["c5"], 6: ["c6"], 7: ["c7"], 8: ["c13"], 9: ["c13"],
             11: ["c14"], 12: ["c14"], 13: ["c8"], 14: ["c9"], 15: ["c9"], 16: ["c10"], 17: ["c11"], 18: ["c15"], 19: ["c15"],
             20: ["c4", "c1"], 21: ["c3"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "eye", "dutch-harbor-dock", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "single-organic-hero", "", "", "Out of Dutch Harbor",
  "Voyager drops off a dock lift into Dutch Harbor and slides out under green treeless slopes while a king crab on a piling scratches a first tally under a thin moon; a tape measure snaps 10 METERS along the hull and a bald eagle walks the empty deck looking for a captain"),
 (2, 2, "data-panel", "extreme-wide", "overhead", "chart-table", "top-down-map", "single-object-void", "vertical-rise", "data-as-subject", "pull-out", "travel", "How far",
  "On a true-coastline chart an orange ribbon runs north from Dutch Harbor, threads the Bering Strait into the Chukchi Sea, breaks a dashed Arctic Circle line where a pennant pops up, and loops back down through the strait"),
 (3, 4, "push-detail", "medium", "eye", "open-sea-buoy", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "carry", "Port is far",
  "The buoy sign reading RETURN TO PORT swings round and its arrow telescopes off the left edge of the frame while Voyager works on in the swell"),
 (4, 5, "alt-vantage", "wide", "high", "open-sea-high", "top-down-map", "single-object-void", "radial-emanate", "single-organic-hero", "hard-cut", "carry", "Long enough",
  "From high above, Voyager trims its wing in the swell as an attribution tag swings down from the pylon, a log card types Womble's words, and cloud shadow and sun gaps sweep over it from day to dusk and back"),
 (5, 6, "subject-portrait", "medium", "eye", "ice-edge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "match-cut", "match", "The ice edge",
  "In the film's one full-sun frame Voyager noses along a calm mint-white pack ice edge as floes part and a ringed seal surfaces in the lead and blinks at it"),
 (6, 7, "alt-vantage", "close", "low", "open-sea-gust", "eye-level-immersive", "fullbleed-split", "radial-emanate", "single-organic-hero", "hard-cut", "build", "The gust",
  "In open water with no ice in sight wind streaks and spray rip in, Voyager heels hard and snaps back, and a puffin is blown backwards past the wing"),
 (7, 8, "wide-establish", "wide", "eye", "waterline-cutaway", "cross-section-cutaway", "stacked-layers", "vertical-descent", "instrument-as-subject", "push-in", "carry", "Holding station",
  "The frame splits at the waterline: above, the stern propeller churns a wash; below, the winch line drops a lit ocean sensor down the water column as the camera cranes down with it and a kelp frond drifts past the still sensor"),
 (8, 9, "macro-closeup", "close", "eye", "bright-deck", "macro-closeup", "single-object-void", "assemble-build", "data-as-subject", "graphic-match", "carry", "Not yet reported",
  "Rising out of the water the camera finds a navy instrument case bolted into a deck hatch, its plain clasp shut and spray beading on the closed lid, and a NO RESULTS PUBLISHED YET tag drops and swings"),
 (9, 10, "wide-establish", "wide", "eye", "dutch-harbor-moon", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "multiplicity-swarm", "match-cut", "match", "Three months",
  "Back on the Dutch Harbor piling under a full moon the crab scratches a third tally beside the other two, and the moonlight on the harbor water bends into the shape of the route ribbon"),
]

AMBIENT = {1: "harbor water lapping, gulls", 2: "a quiet chart room", 3: "open sea wind and a buoy bell", 4: "open sea wind", 5: "still water against ice",
           6: "gusting wind and spray", 7: "underwater hush and the surface churn above", 8: "spray on a deck", 9: "harbor water lapping at night"}
CENTER = {1: "Voyager at x540 y1060", 2: "the strait at x540 y880", 3: "the buoy and Voyager at x540 y1000", 4: "Voyager from above at x540 y960", 5: "Voyager and the seal at x540 y1040",
          6: "Voyager at x540 y1000", 7: "the waterline at x540 y760", 8: "the case at x540 y1000", 9: "the crab and tallies at x540 y980"}
HERO = {
 1: ("Voyager + dock lift + crab and tally + tape + bald eagle", "primary Voyager 50%, secondary the crab 30%, tertiary the eagle 20%"),
 2: ("chart + route ribbon + strait + Arctic Circle line + pennant", "primary the ribbon 50%, secondary the strait 30%, tertiary the counter 20%"),
 3: ("buoy sign + telescoping arrow", "primary the arrow 55%, secondary the buoy 30%, tertiary the bell 15%"),
 4: ("attribution tag + log card + sky", "primary the card 45%, secondary the tag 30%, tertiary the sky 25%"),
 5: ("Voyager + pack ice + ringed seal", "primary Voyager 50%, secondary the ice 30%, tertiary the seal 20%"),
 6: ("Voyager heeling + gust streaks + puffin", "primary Voyager 55%, secondary the gust 25%, tertiary the puffin 20%"),
 7: ("stern winch drum + propeller wash + line + sensor + kelp frond", "primary the sensor and line 45%, secondary the wash 35%, tertiary the kelp 20%"),
 8: ("instrument case + clasp + tag + deck", "primary the case 55%, secondary the tag 30%, tertiary the deck 15%"),
 9: ("king crab + three tallies + full moon + harbor water", "primary the tallies 45%, secondary the crab 35%, tertiary the moonlit water 20%"),
}
PARTS = {1: 46, 2: 40, 3: 42, 4: 40, 5: 44, 6: 44, 7: 46, 8: 40, 9: 44}
KICKS = (1, 14)
CAMERA = {1: "truckAcross", 2: "truckAcross", 3: "truckAcross", 4: "craneDown", 5: "dollyThrough", 6: "dollyThrough", 7: "craneDown", 8: "riseWith", 9: "truckAcross"}

PALETTE = ("Breaking-cloud Bering daylight: sunlit nacre cloud #A9B4B6 split by butter-yellow gaps #F4EBD2, a saturated bottle-hued swell #2E5A5C, crests #5F8A86, foam #F2F7F2; a seafoam water column #2E8C86 sinking to abyssal petrol #0E3A48; tarred pilings #2A2622, driftwood planks #8A6A4E, verdant treeless Unalaska slopes #6E9A5E; VOYAGER a gunmetal hull #46525E carrying the film's sole tangerine, its wing #F26A2E; mint floes #E8F4F2 near the pack; buff chartstock #EDE6D3 with lichen coast #B9C29E; an unopened navy instrument case #33475A with a plain clasp; keylines #1B2430")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-03", "slug": "the-boat-that-stayed", "title": "The Boat That Stayed",
        "concept": ("Saildrone sent its ten-meter Voyager, a sail boat with no one aboard, from Dutch Harbor on three months of NOAA work: about 3,600 nautical miles, the Bering Strait twice, the first Voyager "
                    "across the Arctic Circle, work at the sea ice edge, through 30-knot gusts, and a powered winch lowering an ocean sensor while its motor held it in place. Per Saildrone, a trip back to port from the "
                    "Chukchi takes a long time, and its Matt Womble calls the challenge sustaining a presence long enough to understand what's happening. All of it is Saildrone's account, and no results came with the announcement. "
                    "Drawn as a plucky orange-winged boat with porthole eyes in its bow, a king crab scratching tallies on a Dutch Harbor piling under a moon that rounds, a true chart, a RETURN TO PORT arrow that runs off the frame, "
                    "a waterline cutaway, and an unopened instrument case bolted to the deck with a NO RESULTS PUBLISHED YET tag."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "stacked-layers",
                        "register": "maritime-log", "palette": PALETTE, "camera_strategy": "waterline-crane",
                        "light_story": "bright-breaking-cloud-daylight",
                        "metaphor": "a small orange-winged boat with porthole eyes working alone in northern water, a crab scratching tallies on the home piling under a moon that rounds, a buoy arrow to a port that runs off the frame, and an unopened instrument case with a blank results sheet"},
        "signature_shot": 7,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-02 a lamplit sage and kraft office interior with a faced flag-dispenser; 12-01 peach-rose alpenglow over Turnagain snow with a faced snow core; "
                            "11-30 a Bethel blue-hour airstrip and hangar; 11-29 an August aspen forest seen from orbit. This film is exterior open sea in bright breaking-cloud daylight with one signal-orange hero boat, "
                            "a green-slate sea, a true-coastline chart, and a waterline cutaway. Honest overlaps: 11-24 also had an uncrewed vehicle near the Bering Sea (a drone over a mudflat, grey, seen from above; "
                            "here a boat at eye level); 11-14 had a ringed seal hero (here a two-second cameo); 12-02 had a cream face plate on its hero, so this hero has no plate and no mouth, only porthole eyes in its own bow; 12-02 tore desk calendar pages, so this film keeps time with tallies and a moon."),
        "treatment": {"title": "The Boat That Stayed", "summary": "\n".join(tr[:6]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Dutch Harbor's dock under green treeless slopes, Voyager's orange wing already swinging upright as the boat drops off the lift into the harbor, a king crab on the near piling with its claw raised to scratch a tally under a thin moon",
                 "headline": "3 MONTHS OUT OF DUTCH HARBOR", "name": "Dutch Harbor", "motion_by_s": 0.3,
                 "loopback": "Frame 1 has the crab scratching its first tally under a thin moon as the boat leaves; the last shot has the same crab on the same piling scratching the third under a full moon, the boat nowhere in frame."},
        "open_loop": {"plant_t": round(b_at(1) + 1.8, 3), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "scratch",
                      "what": "What do three months out there look like? Planted as the crab scratches a first tally into the Dutch Harbor piling under a thin new moon as the boat leaves; paid when the crab scratches the third under a full moon and the moonlit water bends into the shape of the route the three months held."},
        "throughline": {"object": "the crab's tally marks on the Dutch Harbor piling", "lands_in_button": "three tallies under a full moon",
                        "states": [
                            {"at_s": round(b_at(1) + 1.8, 3), "state": "T0 one tally, a thin new moon"},
                            {"at_s": b_at(20), "state": "T1 three tallies, a full moon"}]},
        "reveals": [
            {"t": b_at(5), "type": "scale-pullback", "what": "from the boat at the dock the view pulls back to the whole Bering Sea chart and the route", "hold_s": 0.7},
            {"t": b_at(16), "type": "build-on", "what": "the frame splits at the waterline and the camera cranes down the water column after the lit sensor", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 1.05}, {"line": 4, "offset": 0.0, "level": 0.8},
            {"line": 6, "offset": 0.0, "level": 0.9}, {"line": 7, "offset": 0.0, "level": 1.1}, {"line": 8, "offset": 0.0, "level": 0.85},
            {"line": 9, "offset": 0.0, "level": 0.7},
            {"at_s": round(b_at(20) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(20) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(20) - 0.5, 3), "riser_at": round(b_at(16), 3), "silence_at": round(b_at(20) - 0.5, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1203Ids.ts").write_text(
        "// GENERATED by scripts/board_1203.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
