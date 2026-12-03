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
V = "Voyager, a long low slate boat with a tall signal-orange wing sail and a cream face plate on its flank"
CRAB = "the king crab on a Dutch Harbor piling"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "splash", V, "drops off the dock's lift into Dutch Harbor with a splash and its wing swings upright as it slides out past the pilings", "determined", "3 MONTHS OUT OF DUTCH HARBOR", "the dock planks shudder and gulls lift", ""),
 (2, 0, W("NOAA"), "tear", CRAB, "tears the first page off a tear-off calendar nailed to the piling with one claw snap", "curious", "FOR NOAA", "the torn page flutters into the water", ""),
 (3, 1, 0.0, "snap", "a yellow tape measure", "snaps out along the hull from transom to bow and locks", "steady", "10 METERS", "the tape's hook bounces on the bow", ""),
 (4, 1, W("aboard."), "flap", "a raven", "lands on the empty deck, walks the length of it looking for a captain and peers at the empty hatches", "puzzled", "NO ONE ABOARD", "the raven tilts its head at the face plate", ""),
 (5, 2, 0.0, "whoosh", "an orange route ribbon on a true-coastline Alaska chart", "unspools north from a pulsing Dutch Harbor pin up the Bering Sea", "determined", "ABOUT 3,600 NAUTICAL MILES", "a tally counter on the chart corner rolls", ""),
 (6, 2, W("twice."), "swish", "the route ribbon", "threads up through the Bering Strait between the two coasts and loops back down through it", "steady", "BERING STRAIT · TWICE", "the strait's two capes pulse once each pass", ""),
 (7, 3, W("first"), "pop", "the route ribbon", "breaks a dashed line on the water marked ARCTIC CIRCLE and a little orange pennant pops up on the line", "proud", "FIRST VOYAGER ACROSS THE ARCTIC CIRCLE", "the dashed line's ends flap like a finish tape", ""),
 (8, 4, 0.0, "creak", "a buoy sign reading RETURN TO PORT", "swings round on its post in the swell, its arrow pointing back south", "steady", "RETURN TO PORT", "the buoy rocks and its bell tilts", ""),
 (9, 4, W("Chukchi"), "slide", "the RETURN TO PORT arrow", "telescopes out along the water and runs off the left edge of the frame", "surprised", "PORT IS FAR · PER SAILDRONE", "Voyager glances at the arrow and back to its work", ""),
 (11, 5, 0.0, "type", "a weathered ship's log card pinned to the wing pylon", "types out a quote line by line as the boat works in the swell", "steady", "\"SUSTAINING A PRESENCE LONG ENOUGH TO UNDERSTAND WHAT'S HAPPENING\"", "the card flutters in the wind", ""),
 (12, 5, W("presence"), "tick", "an attribution tag", "swings down under the quote card on its own string", "steady", "MATT WOMBLE · SAILDRONE", "the tag spins once and settles", ""),
 (13, 6, 0.0, "crack", V, "noses along a calm pack ice edge as two floes part and a ringed seal pops up beside the bow", "curious", "AT THE ICE EDGE", "the seal blinks and Voyager's eyes blink back", ""),
 (14, 7, 0.0, "hiss", V, "heels hard over as a gust streaks across open water with no ice in sight, squints, and snaps back up", "strain", "GUSTS OF 30 KNOTS", "a puffin flaps hard and is blown backwards past the mast", "rehook: the one hard hit of the film, the boat knocked over and snapping back up"),
 (15, 7, W("gusts."), "flutter", "a puffin", "tumbles backwards past the wing in the gust while the boat holds its line", "surprised", "OPEN WATER", "spray sheets off the bow", ""),
 (16, 8, 0.0, "whirr", "the stern winch drum", "spins up and pays out a line through the waterline as the camera cranes down into the water column", "steady", "CTD · POWERED WINCH", "particles drift up past the line", ""),
 (17, 8, W("motor"), "bubble", "Voyager's stern propeller", "churns a wash at the surface while the lit sensor hangs dead still on its line far below", "calm", "HOLDS STATION", "the wash rings spread above", ""),
 (18, 9, W("account."), "clank", "a small ink-blue steel data case", "is set down on Voyager's wet deck and a dark wax seal presses onto its latch", "steady", "PER SAILDRONE", "rain beads on the case lid", ""),
 (19, 9, W("results"), "stamp", "a cream tag on the sealed case", "drops on its string and swings, the case staying shut", "steady", "NO RESULTS PUBLISHED YET", "Voyager looks at the case and back out to sea", ""),
 (20, 10, 0.0, "clip", CRAB, "tears a third page off the calendar, which now shows three bare stubs, as a small orange wing works far out on the horizon", "curious", "3 MONTHS · NO ONE ABOARD", "the crab looks out to sea", ""),
 (21, 10, W("no"), "chime", "the orange wing on the horizon", "catches a break in the cloud and glints once", "proud", "DUTCH HARBOR", "the crab waves a claw", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 5: "lower-third", 11: "lower-third", 19: "lower-third", 20: "lower-third"})
CLAIM_MAP = {1: ["c1", "c4"], 2: ["c4"], 3: ["c2"], 4: ["c3"], 5: ["c5"], 6: ["c6"], 7: ["c7"], 8: ["c13"], 9: ["c13"],
             11: ["c14"], 12: ["c14"], 13: ["c8"], 14: ["c9"], 15: ["c9"], 16: ["c10"], 17: ["c11"], 18: ["c15"], 19: ["c15"],
             20: ["c4", "c3"], 21: ["c1"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "eye", "dutch-harbor-dock", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "single-organic-hero", "", "", "Out of Dutch Harbor",
  "Voyager drops off a dock lift into Dutch Harbor and slides out under green treeless slopes while a king crab on a piling tears the first page off a calendar; a tape measure snaps 10 METERS along the hull and a raven walks the empty deck looking for a captain"),
 (2, 2, "data-panel", "extreme-wide", "overhead", "chart-table", "top-down-map", "single-object-void", "vertical-rise", "data-as-subject", "pull-out", "travel", "How far",
  "On a true-coastline chart an orange ribbon runs north from Dutch Harbor, threads the Bering Strait up and back, and breaks a dashed Arctic Circle line where a pennant pops up"),
 (3, 4, "push-detail", "medium", "eye", "open-sea-buoy", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "carry", "Port is far",
  "The buoy sign reading RETURN TO PORT swings round and its arrow telescopes off the frame twice while Voyager works on in the swell, then a ship's log card on the wing pylon types out Womble's line"),
 (4, 6, "subject-portrait", "medium", "eye", "ice-edge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "match-cut", "match", "The ice edge",
  "Voyager noses along a calm mint-white pack ice edge as floes part and a ringed seal pops up and blinks at it"),
 (5, 7, "alt-vantage", "close", "low", "open-sea-gust", "eye-level-immersive", "fullbleed-split", "radial-emanate", "single-organic-hero", "hard-cut", "build", "The gust",
  "In open grey water with no ice in sight a gust streaks in, Voyager heels hard and snaps back, and a puffin is blown backwards past the wing"),
 (6, 8, "wide-establish", "wide", "eye", "waterline-cutaway", "cross-section-cutaway", "stacked-layers", "vertical-descent", "instrument-as-subject", "push-in", "carry", "Holding station",
  "The frame splits at the waterline: above, Voyager holds station with its prop wash churning; below, the winch line drops a lit CTD down the water column as the camera cranes down with it"),
 (7, 9, "macro-closeup", "close", "eye", "wet-deck", "macro-closeup", "single-object-void", "assemble-build", "data-as-subject", "graphic-match", "carry", "Not yet reported",
  "On Voyager's wet deck an ink-blue steel data case is set down, a wax seal presses onto its latch and a NO RESULTS PUBLISHED YET tag drops and swings, the case staying shut"),
 (8, 10, "wide-establish", "wide", "eye", "dutch-harbor-dock-end", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "multiplicity-swarm", "match-cut", "match", "Three months",
  "Back on the Dutch Harbor piling the crab tears the third page off its calendar, three bare stubs left, while a small orange wing works far out on the horizon"),
]

AMBIENT = {1: "harbor water lapping, gulls", 2: "a quiet chart room", 3: "open sea wind and a buoy bell", 4: "still water against ice",
           5: "gusting wind and spray", 6: "underwater hush and the surface churn above", 7: "rain on a deck", 8: "harbor water lapping, gulls"}
CENTER = {1: "Voyager at x540 y1060", 2: "the strait at x540 y880", 3: "the buoy and Voyager at x540 y1000", 4: "Voyager and the seal at x540 y1040",
          5: "Voyager at x540 y1000", 6: "the waterline at x540 y760", 7: "the case at x540 y1000", 8: "the crab and calendar at x540 y980"}
HERO = {
 1: ("Voyager + dock lift + crab and calendar + tape + raven", "primary Voyager 50%, secondary the crab 30%, tertiary the raven 20%"),
 2: ("chart + route ribbon + strait + Arctic Circle line + pennant", "primary the ribbon 50%, secondary the strait 30%, tertiary the counter 20%"),
 3: ("buoy sign + telescoping arrow + Voyager + log card", "primary the arrow 40%, secondary Voyager 35%, tertiary the card 25%"),
 4: ("Voyager + pack ice + ringed seal", "primary Voyager 50%, secondary the ice 30%, tertiary the seal 20%"),
 5: ("Voyager heeling + gust streaks + puffin", "primary Voyager 55%, secondary the gust 25%, tertiary the puffin 20%"),
 6: ("stern winch drum + propeller wash + line + CTD + water column", "primary the CTD and line 45%, secondary Voyager 35%, tertiary the column 20%"),
 7: ("data case + wax seal + tag + deck", "primary the case 55%, secondary the tag 30%, tertiary the deck 15%"),
 8: ("king crab + calendar + orange wing on the horizon", "primary the calendar 45%, secondary the crab 35%, tertiary the wing 20%"),
}
PARTS = {1: 46, 2: 40, 3: 42, 4: 44, 5: 44, 6: 46, 7: 40, 8: 44}
KICKS = (1, 14)
CAMERA = {1: "truckAcross", 2: "riseWith", 3: "truckAcross", 4: "dollyThrough", 5: "dollyThrough", 6: "craneDown", 7: "dollyThrough", 8: "truckAcross"}

PALETTE = ("Breaking-cloud Bering daylight: sunlit nacre cloud #A9B4B6 split by butter-yellow gaps #F4EBD2, a saturated bottle-hued swell #2E5A5C, crests #5F8A86, foam #F2F7F2; a seafoam water column #2E8C86 sinking to abyssal petrol #0E3A48; tarred pilings #2A2622, driftwood planks #8A6A4E, verdant treeless Unalaska slopes #6E9A5E; VOYAGER a gunmetal hull #46525E carrying the film's sole tangerine, its wing #F26A2E; mint floes #E8F4F2 near the pack; buff chartstock #EDE6D3 with lichen coast #B9C29E; a cobalt-black lockbox #33475A with a garnet stamp blob #5B2A2E; keylines #1B2430")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-03", "slug": "the-boat-that-stayed", "title": "The Boat That Stayed",
        "concept": ("Saildrone sent its ten-meter Voyager, a sail boat with no one aboard, from Dutch Harbor on three months of NOAA work: about 3,600 nautical miles, the Bering Strait twice, the first Voyager "
                    "across the Arctic Circle, work at the sea ice edge, through 30-knot gusts, and a powered winch lowering an ocean sensor while its motor held it in place. Per Saildrone, a trip back to port from the "
                    "Chukchi takes a long time, and its Matt Womble calls the challenge sustaining a presence long enough to understand what's happening. All of it is Saildrone's account, and no results came with the announcement. "
                    "Drawn as a plucky orange-winged boat with a face on its flank, a king crab tearing a calendar on a Dutch Harbor piling, a true chart, a RETURN TO PORT arrow that runs off the frame, "
                    "a waterline cutaway, and a sealed data case on the deck."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "stacked-layers",
                        "register": "maritime-log", "palette": PALETTE, "camera_strategy": "waterline-crane",
                        "light_story": "bright-breaking-cloud-daylight",
                        "metaphor": "a small orange-winged boat with a face working alone in grey northern water, a crab's tear-off calendar on the home piling, a buoy arrow to a port that runs off the frame, and a sealed case for the results"},
        "signature_shot": 6,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-02 a lamplit sage and kraft office interior with a faced flag-dispenser; 12-01 peach-rose alpenglow over Turnagain snow with a faced snow core; "
                            "11-30 a Bethel blue-hour airstrip and hangar; 11-29 an August aspen forest seen from orbit. This film is exterior open sea in bright breaking-cloud daylight with one signal-orange hero boat, "
                            "a green-slate sea, a true-coastline chart, and a waterline cutaway. Honest overlaps: 11-24 also had an uncrewed vehicle near the Bering Sea (a drone over a mudflat, grey, seen from above; "
                            "here a boat at eye level); 11-14 had a ringed seal hero (here a two-second cameo); 12-02 also had a cream face plate on its hero (here on a slate hull, not lacquer)."),
        "treatment": {"title": "The Boat That Stayed", "summary": "\n".join(tr[:6]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Dutch Harbor's dock under green treeless slopes, Voyager's orange wing already swinging upright as the boat drops off the lift into the harbor, a king crab with a tear-off calendar on the near piling",
                 "headline": "3 MONTHS OUT OF DUTCH HARBOR", "name": "Dutch Harbor", "motion_by_s": 0.3,
                 "loopback": "Frame 1 has the crab tearing the first calendar page as the boat leaves the dock; the last shot has the same crab on the same piling tearing the third page while a small orange wing works on the horizon."},
        "open_loop": {"plant_t": b_at(2), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "tear",
                      "what": "What does three months out there with no one aboard look like? Planted as the crab tears the first page off the calendar as the boat leaves; paid when the crab tears the third and the boat is still a working orange wing on the horizon."},
        "throughline": {"object": "the crab's tear-off calendar", "lands_in_button": "three bare stubs on the piling calendar",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 full calendar, the first page torn as the boat leaves"},
                            {"at_s": b_at(20), "state": "T1 three pages torn, three bare stubs"}]},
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
