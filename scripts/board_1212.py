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
CARD = "PUNCHY, a manila time card with a face (two eyes in its printed header band, a small mouth line on the band's rule), its body a grid of hour cells, seated upright in its slot in an oak card rack on the Juneau waterfront"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "punch", CARD,
  "flinches as a brass hand punch drops out of the dusk and strikes its grid with a squash, an orange-rimmed hole snapping open and a round chip tumbling out, Mount Juneau and Mount Roberts in alpenglow behind the rack and the Douglas bridge low across Gastineau Channel",
  "surprised", "BY 2035", "the chip bounces on the dock planks", ""),
 (2, 0, W("fifteen"), "pop", "a band of hour cells across Punchy's grid",
  "pops open cell after cell in a row as the punch hammers along it, the open band filling 15.9 percent of the grid, chips raining down",
  "uneasy", "15.9% OF THE WORK", "Punchy's eyes track the punch along the row", ""),
 (3, 0, W("Workforce"), "stamp", "an enamel maker's plate on the rack's top rail",
  "drops on two hooks and swings to a stop over the slot while Punchy stays seated, upright, in its slot",
  "steady", "WORKFORCE 2100 · AN INDEPENDENT MODEL, NOT A STATE FORECAST", "the hooks chatter and settle", ""),
 (4, 1, 0.0, "rustle", "the orange chips on the dock",
  "pour into a heap that rises beside the rack in rings, a brass tally counter on the heap's peg rolling up as it grows",
  "curious", "2,820 JOBS' WORTH OF WORK", "the heap's top chips slide and settle", ""),
 (5, 1, W("worth"), "click", "Punchy's grid, seen close as a cutaway",
  "lights only the hour cells where a small brass balance on the card's margin tips, AI COST + CHECKING + MISTAKES on one pan sinking below WAGE on the other, and only those lit cells punch out",
  "curious", "AI COST + CHECKING + MISTAKES < WAGE", "the balance pans bob", ""),
 (6, 1, W("second"), "clack", "a tall ranking rack of 30 numbered slots on the dock",
  "slots Punchy in at slot 2 with a clack, an ANCHORAGE 16.2% card above it in slot 1, the rack's header board reading WORK AI TAKES OVER",
  "proud", "#2 OF 30 AREAS ON WORK AI TAKES OVER · ANCHORAGE 16.2%", "the rack sways on its feet", ""),
 (7, 2, 0.0, "flip", CARD,
  "looks down at its own holes and back up, still seated in slot 2",
  "curious", "MOST OF IT · WORKERS WHO KEEP THEIR JOBS", "its holes glint orange", ""),
 (19, 2, W("stay"), "tick", "the other cards up and down the ranking rack",
  "each give up one or two small hour chips that lift off and drift down, and every card stays seated in its slot",
  "steady", "MOST OF IT · WORKERS WHO KEEP THEIR JOBS", "the chips drift down past the slots", ""),
 (8, 2, W("shrinking"), "flap", "the ranking rack's header board",
  "flips over like a split-flap sign from WORK AI TAKES OVER to JOBS LOST IN SHRINKING OCCUPATIONS",
  "steady", "JOBS LOST IN SHRINKING OCCUPATIONS", "the header's hinges rattle", ""),
 (9, 2, W("seventeenth"), "whoosh", CARD,
  "slides down the rack's brass side rail like a fireman's pole, past slots 3, 8 and 12, and lands in slot 17 with an overshoot and a settle bounce",
  "surprised", "#17 OF 30 ON JOBS LOST", "the rail hums after it", ""),
 (10, 3, 0.0, "slide", "a blue rack labelled OFFICE AND ADMIN at the left of the dock",
  "lets single cards slide out of its slots one after another and stack face down on the planks, while the view pulls back to show the whole waterfront with two racks and dock planks between them",
  "uneasy", "OFFICE AND ADMIN · 2,390 JOBS · −532 BY 2035", "the emptied slots gape", ""),
 (11, 3, W("health"), "pop", "a sea-green rack labelled HEALTH CARE at the right of the dock",
  "takes new cards that drop into its empty slots from above one after another with springs, no path or arrow between the two racks",
  "warm", "HEALTH CARE +379 · HOME HEALTH AIDES +161", "the new cards wobble and settle", ""),
 (12, 4, 0.0, "splash", "a float plane on the channel",
  "taxis to the dock and its door drops a full canvas mail sack that spills new blank cards toward the racks, a cream counter board above the dock rolling its digits up",
  "eager", "MAIN CASE · NEW DEMAND REPLACES THE WORK", "the float plane bobs on its floats", ""),
 (20, 4, W("takes"), "whoosh", "the new blank cards from the sack",
  "fan out across the dock in a long arc and drop into empty slots on the health care rack and other racks along the dock, none of them coming from the office rack",
  "warm", "NEW DEMAND · NEW WORK", "the cards' arc whistles past the counter", ""),
 (13, 4, W("gains"), "ding", "the cream counter board",
  "rolls its last digit and locks on +489 with a ding",
  "warm", "+489 JOBS BY 2035 · MAIN CASE", "the counter's flaps settle", ""),
 (14, 4, W("stress"), "klaxon", "a big brass lever on the dock marked STRESS TEST",
  "is thrown down with a clunk and a red lamp beside it lights, the float plane taxiing back in for a second run",
  "uneasy", "STRESS TEST, NOT A FORECAST", "the lamp's glow sweeps the planks",
  "rehook: the lever drops and the float plane comes back for a second run"),
 (15, 4, W("quarters"), "thud", "the canvas mail sack",
  "lands on the dock only three quarters full, sagging, three quarters of the cards spilling out and the last quarter of the sack empty and flat",
  "uneasy", "NEW DEMAND REPLACES ONLY 3/4", "the sack's empty corner flops", ""),
 (16, 4, W("loses"), "ratchet", "the cream counter board",
  "rolls its digits back down through zero and stops on −173, while small blue and sea-green bars on its side still show office down and health care up",
  "uneasy", "STRESS TEST, NOT A FORECAST · −173", "the counter shudders as it stops", ""),
 (17, 5, 0.0, "swell", CARD,
  "is back in its own slot on the waterfront rack at dusk, holes and all, upright, its eyes opening as the dock lamps come on",
  "steady", "\"THIS IS WORK, NOT PEOPLE\" · WORKFORCE 2100", "lamp reflections shimmer on the channel", ""),
 (18, 5, W("people"), "click", CARD,
  "blinks and settles into its slot as the brass punch rises back up out of frame, the first hole still glowing orange",
  "steady", "THE CARD STAYS", "the punch's shadow slides off the card", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({3: "on-object", 6: "on-object", 8: "on-object", 10: "on-object", 11: "on-object", 13: "on-object", 14: "on-object", 16: "on-object"})
CLAIM_MAP = {1: ["c3"], 2: ["c3"], 3: ["c1"], 4: ["c2"], 5: ["c16"], 6: ["c5"], 7: ["c23"], 8: ["c19"], 9: ["c19"],
             10: ["c10"], 11: ["c13"], 12: ["c8", "c14"], 13: ["c8"], 14: ["c14"], 15: ["c14"], 16: ["c14", "c22"],
             17: ["c20"], 18: ["narration"], 19: ["c23"], 20: ["c8", "c14"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "juneau-waterfront-rack", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "", "", "The punch",
  "On the Juneau waterfront at December dusk, Mount Juneau and Mount Roberts in alpenglow and the Douglas bridge across Gastineau Channel, Punchy sits in its oak rack slot; a brass punch strikes its grid and hammers a band of hour cells open, orange chips raining down, and a WORKFORCE 2100 maker's plate swings onto the rack rail while Punchy stays seated"),
 (2, 1, "macro-closeup", "close", "eye", "card-grid-cutaway", "instrument-screen", "grid-modular", "assemble-build", "data-as-subject", "match-cut", "carry", "Jobs' worth",
  "The chips pour into a heap counted 2,820 JOBS' WORTH OF WORK; close on Punchy's grid a brass balance on its margin tips and only the cells where AI cost plus checking plus mistakes beats the wage light and punch; then a tall 30-slot ranking rack takes Punchy at slot 2 under ANCHORAGE"),
 (3, 2, "data-panel", "wide", "eye", "ranking-rack-rail", "eye-level-immersive", "stacked-layers", "vertical-descent", "single-organic-hero", "whip-pan", "carry", "Seventeenth",
  "The signature shot: chips lift off cards up and down the ranking rack while every card stays seated; the header flips to JOBS LOST IN SHRINKING OCCUPATIONS and Punchy slides down the brass rail like a fireman's pole to slot 17, the view tilting with it"),
 (4, 3, "wide-establish", "extreme-wide", "high", "waterfront-two-racks", "orbital-aerial", "fullbleed-split", "pull-out", "multiplicity-swarm", "pull-out", "build", "Where it bites",
  "The view pulls back and up over the waterfront: a blue OFFICE AND ADMIN rack at left lets cards slide out face down, a sea-green HEALTH CARE rack at right takes new cards dropping in, dock planks and no path between them, the channel and the bridge beyond"),
 (5, 4, "two-up", "medium", "low", "float-dock-counter", "eye-level-immersive", "single-object-void", "horizontal-traverse", "data-as-subject", "hard-cut", "travel", "Three quarters",
  "Low on the float dock a float plane drops a full mail sack of new cards and the cream counter board rolls to +489; a STRESS TEST lever drops, the plane comes back, the sack lands only three quarters full and the counter rolls back through zero to -173"),
 (6, 5, "push-detail", "close", "eye", "juneau-waterfront-rack-lamps", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "match-cut", "match", "The card stays",
  "Back on the waterfront rack as the dock lamps come on, Punchy sits in its slot with its holes, the quote plate THIS IS WORK, NOT PEOPLE over it, blinks and settles as the brass punch rises out of frame, matching frame 1"),
]

AMBIENT = {1: "dusk harbour, water lapping on pilings, a far gull", 2: "dusk harbour, a soft wind", 3: "dusk harbour, a rope creak", 4: "high harbour wind, far traffic on the bridge",
           5: "water lapping at a float dock, a float plane's idling prop", 6: "dusk harbour, a lamp's hum"}
CENTER = {1: "PUNCHY at x540 y980 and the punch above at x540 y720", 2: "the grid and balance at x540 y960", 3: "the ranking rack and rail at x560 y900",
          4: "the two racks at x300 and x780 y1000", 5: "the counter at x540 y760 and the sack at x540 y1120", 6: "PUNCHY at x540 y980"}
HERO = {
 1: ("Punchy + brass punch + oak rack + Juneau peaks and bridge", "primary Punchy 50%, secondary the punch 25%, tertiary the waterfront 25%"),
 2: ("chip heap + tally counter + grid cutaway + balance + 30-slot rack", "primary the grid and balance 45%, secondary the heap 30%, tertiary the rack 25%"),
 3: ("ranking rack + header board + Punchy on the rail", "primary Punchy on the rail 50%, secondary the header 30%, tertiary the rack 20%"),
 4: ("office rack + health care rack + waterfront", "primary the two racks 60%, secondary the cards 25%, tertiary the channel 15%"),
 5: ("float plane + mail sack + counter board + lever", "primary the counter 40%, secondary the sack 35%, tertiary the plane and lever 25%"),
 6: ("Punchy + quote plate + lamps", "primary Punchy 55%, secondary the plate 30%, tertiary the lamps 15%"),
}
PARTS = {1: 46, 2: 44, 3: 44, 4: 46, 5: 44, 6: 42}
KICKS = (14,)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "riseWith", 4: "static:pulled back and up once so the two racks read as a map of the dock", 5: "dollyThrough", 6: "craneDown"}

PALETTE = ("Gastineau dusk: indigo zenith #1E3A52, mauve horizon #7A6A8E, alpenglow salmon #E89A7A, conifer slopes #24403A, channel petrol #2C4E63, "
           "umber dock #5B4636, manila card #E8CF95, signal orange #FF7A2E (holes and chips only), lamplight amber #FFD9A0, sea-glass #3E9C86, enamel cream #F2EBDD")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-12", "slug": "the-card-stays", "title": "The Card Stays",
        "concept": ("Workforce 2100, an independent two-person research site, modeled Alaska's work to 2035. In its Juneau brief (data as of November 2026, reported by the Juneau Empire December 11th) AI could take over 15.9 percent of Juneau's work, about 2,820 jobs' worth, second of Alaska's 30 areas behind Anchorage, but Juneau ranks 17th of 30 on jobs lost in shrinking occupations, because most of that work comes off workers who keep their jobs. Office and admin work shrinks (-532), health care grows (+379). In the main case total jobs grow about 489; in a stress test where new demand replaces only three quarters of the work, Juneau loses about 173. "
                    "Drawn as a time card on the Juneau waterfront: the card is the job, its hour cells are the work. A brass punch knocks cells out and the card stays in its slot; a ranking rack puts it at slot 2, the header flips to JOBS LOST and the card slides down the rail to slot 17; two separate racks lose and gain cards; a float plane's mail sack brings new cards, full in the main case, three quarters full in the stress test. "
                    "No person drawn or named, no Capitol, no arrow from office to health care, no 'predicts', and the AI is only ever the punch's work, never a character."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-descent", "hero_treatment": "instrument-as-subject", "layout": "stacked-layers",
                        "register": "time-card-rack-on-a-dusk-waterfront", "palette": PALETTE, "camera_strategy": "crane-down-then-rail-tilt",
                        "light_story": "warm amber dock lamplight from frame left inside a clear teal dusk, golden alpenglow on the peaks fading to lamps-on at the button",
                        "metaphor": "a job as a time card and its work as the hour cells punched out of it; a ranking as slots in a rack; new demand as cards flown in by mail sack"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-11 a bright butter-plaster university hall shot one-point with a cobalt door; 12-09 a dark walnut theatre stage with a legal pad; 12-08 a rain harbor channel at water level in umber and pewter. "
                            "This film is an exterior dusk waterfront in teal-indigo and mauve with a manila card hero and one signal-orange accent, staged as racks and rails with a vertical slide as its signature move. "
                            "Honest overlaps: 12-08 was also a harbour (that one at water level in rain along moored hulls; here the water is a backdrop behind a dock of racks at dusk); 12-09 used a JobRoute AI exposure figure in a coalition story (a different source, a statewide share, no Juneau brief)."),
        "treatment": {"title": "The Card Stays", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Dusk on the Juneau waterfront, the peaks in alpenglow behind an oak card rack: a brass punch slams into the manila time card in its slot, an orange-rimmed hole snaps open and a chip tumbles out while the card flinches and stays seated, the headline burned in",
                 "headline": "THE WORK GOES. THE CARD STAYS.", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is the punch striking Punchy in its waterfront slot; the last shot returns Punchy to that slot with its holes as the punch rises out of frame, the same rack from the same vantage."},
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "punch",
                      "what": "If AI takes the work, does the card leave its slot? Planted by the punch on the seated card; paid when the card is back in its slot with its holes and the quote says work, not people"},
        "throughline": {"object": "Punchy's first punched hole, rimmed orange", "lands_in_button": "still glowing on the card back in its slot as the punch rises away",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 punched open in the hook, the card stays seated"},
                            {"at_s": b_at(9), "state": "T1 on the card as it slides down the rail to slot 17"},
                            {"at_s": b_at(18), "state": "T2 glowing on the card back in its waterfront slot"}]},
        "reveals": [
            {"t": b_at(10), "type": "scale-pullback", "what": "the view pulls back and up from one rack to the whole waterfront with an office rack losing cards and a health care rack gaining them", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.9}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.1}, {"line": 5, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(17) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(17) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(17) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(17) - 0.5, 3),
            "payoff_at": b_at(17), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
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
