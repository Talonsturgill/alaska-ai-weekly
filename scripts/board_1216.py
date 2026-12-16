#!/usr/bin/env python3
"""2026-12-16 "On Hold": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1216.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1216.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
HOLDEN = ("HOLDEN, a chunky beige state-office desk phone with a face (round line-button eyes, a dial-pad mouth, a fat red HOLD light for a nose), "
          "sitting on a snow-packed gravel pad beside the Dalton Highway on the North Slope's winter plain, the pipeline zigzagging on its supports behind")
SCROLL = "the long paper scroll clamped under Holden's handset, printed 50-YEAR LEASE with an empty signature line"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "snap", HOLDEN,
  "flashes its red HOLD light on out of a dark blue frame with a red bloom, its eyes snapping wide as the camera pulls back off the light",
  "startled", "50-YEAR LEASE", "snow skitters off the pad in the light's pop", ""),
 (2, 0, W("isn't"), "boing", "Holden's handset",
  "clamps down on " + SCROLL + " and bounces once, the HOLD light breathing steady while Holden settles in to wait",
  "patient", "ON HOLD · NOT A NO", "the coiled cord sways", ""),
 (3, 1, 0.0, "paper", "the lease scroll",
  "unrolls out from under the handset and down the Dalton Highway's gravel past yellow reflector posts, its tag flipping up to read OFFER · STAK ENERGY · 50 YEARS beside the empty signature line",
  "curious", "OFFER · STAK ENERGY · 50 YEARS", "a reflector post wobbles as the scroll passes", ""),
 (4, 1, W("seven"), "pin", "Holden's coiled cord",
  "stretches out and loops around four survey stakes to fence a rectangle of snow beside the highway, a road sign DEADHORSE 26 MI on its post",
  "proud", "715 ACRES · 26 MILES SOUTH OF DEADHORSE", "the stakes quiver as the cord snaps taut", ""),
 (5, 1, W("gas"), "whoosh", "a dashed blueprint outline of a gas power plant",
  "inflates inside the fenced rectangle with a squash and settle until it towers over the pipeline, every line dashed and see-through",
  "wonder", "UP TO 3 GIGAWATTS", "Holden leans back to look up at it", ""),
 (6, 2, 0.0, "stamp", "a rubber stamp",
  "drops out of the sky and thumps NOT BUILT across the dashed plant's base, the outline staying dashed",
  "steady", "NOT BUILT", "snow puffs from under the stamp", ""),
 (7, 2, W("lists"), "type", "a long receipt",
  "chatters out of a slot in Holden's side and curls across the snow, its lines printing one by one",
  "curious", "DATA CENTERS · CLOUD COMPUTING", "Holden's eyes follow the paper", ""),
 (8, 2, W("computing", 2), "ding", "one line on the receipt",
  "lights up between the data center and cloud lines, all three now lit as one list, the receipt still printing",
  "curious", "\"ARTIFICIAL INTELLIGENCE COMPUTING FACILITIES\" · DNR DECISION", "the receipt's curl springs", ""),
 (9, 3, 0.0, "step", "two cream envelopes on little stick legs",
  "march up the Dalton Highway side by side, and halt at Holden's pad",
  "determined", "2 REQUESTS", "the second envelope puffs a small frost breath", ""),
 (10, 3, W("commissioner"), "slide", "a faceless state desk with a brass nameplate COMMISSIONER and a gooseneck desk lamp",
  "slides in across the snow from frame right and its lamp turns to look at the two envelopes",
  "steady", "NATURAL RESOURCES COMMISSIONER", "the lamp's head bobs", ""),
 (11, 3, W("reconsider."), "thunk", "a date stamp on the commissioner's desk",
  "lifts, winds up and lands on a card DECEMBER 10TH · RECONSIDER while the lamp nods once",
  "steady", "DECEMBER 10TH · RECONSIDER", "the desk jumps on its legs", ""),
 (12, 4, 0.0, "swish", "every object on the pad",
  "turns to look at another, the envelopes at the desk, the lamp at the stakes, Holden's eyes darting, a lone caribou on the horizon raising its head",
  "puzzled", "WHO PRESSED HOLD?", "the caribou's ears flick", "rehook: every object turns to look at another, asking who pressed hold"),
 (13, 4, W("rule,"), "thud", "a fat state-blue rulebook with sleepy eyes, spine 11 AAC 02",
  "wobbles on the edge of a snow shelf, tips, falls corner first onto Holden's HOLD button with a squash and a snow puff, no hand anywhere in frame",
  "sheepish", "ON HOLD DURING REVIEW · 11 AAC 02.060", "Holden's eyes cross up at the book on his nose", ""),
 (14, 5, 0.0, "creak", "a cardboard moving box labelled NEW GOVERNOR · DECEMBER 7TH with a small pennant CAMPAIGN PLEDGE · PAUSE NEW DATA CENTERS",
  "slides into the back of the pad on the snow and stops well clear of Holden, no arrow drawn from it",
  "neutral", "NEW GOVERNOR · DECEMBER 7TH", "the pennant flutters", ""),
 (15, 5, W("requests"), "roll", "the whole pad",
  "rewinds one second with a film-reel flicker to show the two envelopes already sitting on the pad before the box arrives, tagged BEFORE, and the nameplate flips to SAME COMMISSIONER",
  "steady", "REQUESTS FILED BEFORE · SAME COMMISSIONER", "the box settles back into place", ""),
 (16, 6, 0.0, "click", HOLDEN,
  "lifts its handset a crack on a spring and a paper ribbon unrolls from the gap, while a MERITS gauge beside it shows its needle sitting dead centre between YES and NO",
  "calm", "\"NOT A DECISION ON THE MERITS\" · DNR", "the needle trembles and stays centred", ""),
 (17, 6, W("merits."), "tick", "an egg timer on the pad labelled STAK",
  "starts ticking beside Holden as the camera pushes into the red HOLD light until it fills the frame and blinks",
  "patient", "30 DAYS TO RESPOND · STAK", "the HOLD light pulses", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({4: "on-object", 5: "on-object", 6: "on-object", 8: "on-object", 9: "on-object", 11: "on-object", 13: "on-object", 14: "on-object", 17: "on-object"})
CLAIM_MAP = {1: ["c6"], 2: ["c5", "c3"], 3: ["c6"], 4: ["c7", "c8"], 5: ["c9"], 6: ["c9", "c16"], 7: ["c10"], 8: ["c10"],
             9: ["c2"], 10: ["c1"], 11: ["c1"], 12: ["narration"], 13: ["c5"], 14: ["c13", "c17"], 15: ["c13", "c14"], 16: ["c3"], 17: ["c4"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "dalton-pad-holden", "eye-level-immersive", "centered-hero-lowerthird", "radial-emanate", "single-organic-hero", "", "", "On hold",
  "Out of a dark blue frame Holden's red HOLD light snaps on, the camera pulls back to the beige desk phone on a snowy pad beside the Dalton Highway and the pipeline, its handset clamping a 50-YEAR LEASE scroll"),
 (2, 1, "wide-establish", "extreme-wide", "high", "dalton-highway-lease-plot", "orbital-aerial", "stacked-layers", "assemble-build", "structure-as-subject", "whip-pan", "build", "The offer",
  "Craning up: the scroll unrolls down the Dalton as an OFFER, Holden's cord fences 715 ACRES by a DEADHORSE 26 MI sign, and a dashed blueprint gas plant inflates to UP TO 3 GIGAWATTS over the pipeline"),
 (3, 2, "macro-closeup", "close", "low", "receipt-on-snow", "instrument-screen", "centered-hero-lowerthird", "vertical-descent", "data-as-subject", "match-cut", "carry", "The list",
  "A stamp reading NOT BUILT lands on the dashed plant, then low and close a receipt chatters out of Holden's side listing the uses, the AI computing line lit between data centers and cloud computing"),
 (4, 3, "two-up", "wide", "eye", "dalton-pad-envelopes-desk", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "travel", "Two requests",
  "Two walking envelopes march up the Dalton to Holden's pad, a faceless COMMISSIONER desk slides in from the right and its stamp lands DECEMBER 10TH · RECONSIDER"),
 (5, 4, "push-detail", "medium", "low", "dalton-pad-rulebook", "cross-section-cutaway", "stacked-layers", "vertical-descent", "single-organic-hero", "push-in", "build", "Who pressed hold",
  "The signature: every object looks at another, then a sleepy state rulebook tips off a snow shelf onto Holden's HOLD button with no hand in frame; a NEW GOVERNOR moving box slides in, the pad rewinds to show the requests were filed first and SAME COMMISSIONER"),
 (6, 6, "subject-portrait", "close", "eye", "dalton-pad-holden-gauge", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "match-cut", "match", "Not a decision",
  "Back to the first framing: Holden lifts his handset a crack and a ribbon reads NOT A DECISION ON THE MERITS, a MERITS gauge sits dead centre, an egg timer 30 DAYS TO RESPOND ticks, and the camera pushes into the HOLD light"),
]

AMBIENT = {1: "low wind over the plain, the pipeline's faint hum", 2: "high wind, a far truck on the Dalton", 3: "wind hiss across the snow, the receipt's paper",
           4: "wind over the pad, boots-on-snow crunch of the envelopes", 5: "wind, a hush before the thud", 6: "low wind, the HOLD light's hum"}
CENTER = {1: "HOLDEN at x540 y1000", 2: "the lease plot at x540 y900 and the dashed plant at x600 y760", 3: "the receipt at x540 y980",
          4: "the envelopes at x300 y1060 and the desk at x780 y1020", 5: "HOLDEN at x540 y1040 and the rulebook above at x540 y720", 6: "HOLDEN at x540 y1000"}
HERO = {
 1: ("Holden + HOLD light + scroll + Dalton set", "primary Holden 55%, secondary the scroll 20%, tertiary the pipeline and highway 25%"),
 2: ("scroll + cord fence + dashed plant + road sign", "primary the dashed plant 40%, secondary the fence and scroll 35%, tertiary the highway 25%"),
 3: ("NOT BUILT stamp + uses receipt", "primary the receipt lines 55%, secondary Holden's side 25%, tertiary the snow 20%"),
 4: ("two walking envelopes + commissioner desk + date stamp", "primary the envelopes and stamp 50%, secondary the desk 30%, tertiary Holden 20%"),
 5: ("rulebook + Holden's HOLD button + moving box + rewind", "primary the rulebook on the button 50%, secondary Holden 30%, tertiary the box 20%"),
 6: ("Holden + ribbon + MERITS gauge + egg timer", "primary Holden and the ribbon 55%, secondary the gauge 25%, tertiary the timer 20%"),
}
PARTS = {1: 46, 2: 44, 3: 42, 4: 44, 5: 46, 6: 44}
KICKS = (13,)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "dollyThrough", 4: "truckAcross", 5: "static:locked low on the pad so the rulebook's fall is the only travel", 6: "dollyThrough"}

PALETTE = ("Polar noon on the Slope: indigo dome #22345A, ice-aqua horizon #8FC9C3, lilac drifts #E2E6F4, beige plastic #D9C7A3 for Holden, "
           "HOLD-lamp crimson #E23B2E alone, sodium yellow #F2B33D on reflectors, galvanized pipeline #7D8794, parchment #F4EDDC, rulebook navy #2F5C8A")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-16", "slug": "on-hold", "title": "On Hold",
        "concept": ("On December 10th Alaska's natural resources commissioner agreed to reconsider the November 10th decision to offer STAK Energy a 50-year lease of about 715 acres, "
                    "26 miles south of Deadhorse, for a gas power plant of up to 3 gigawatts off the Railbelt; the decision's purpose clause lists artificial intelligence computing facilities "
                    "among the uses beside hyperscale data centers and cloud computing. Under 11 AAC 02.060 a timely request holds the decision during review; the commissioner wrote that granting "
                    "the requests is not a decision on the merits; STAK has 30 days to respond. Drawn as HOLDEN, a beige state desk phone with a red HOLD light, on a snowy pad by the Dalton: "
                    "the scroll is an OFFER with an empty signature line, the plant is a dashed outline stamped NOT BUILT, the uses print on a receipt, two walking envelopes bring the requests, "
                    "a faceless COMMISSIONER desk stamps RECONSIDER, and when everyone asks who pressed hold a state rulebook falls on the button with no hand in frame. The new governor arrives as a "
                    "moving box after the requests (a rewind shows them filed first), and the turn is a MERITS gauge whose needle never moved. No person drawn, no map, never blocked, reversed or "
                    "cancelled, never the governor's doing, never AI training or a customer."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "radial-emanate", "hero_treatment": "single-organic-hero", "layout": "centered-hero-lowerthird",
                        "register": "desk-phone-on-the-north-slope-tundra", "palette": PALETTE, "camera_strategy": "pull-back-crane-then-locked-low",
                        "light_story": "a blue polar-noon twilight with the sun under the horizon, one red HOLD light as the only warm thing alive",
                        "metaphor": "a lease decision as a desk phone on hold; the state rule as a rulebook that falls on the HOLD button; the merits as a gauge whose needle never moved"},
        "signature_shot": 5,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-12 a bright snowy midday harbour dock in white, manila and orange with a time card; 12-11 a butter-plaster university hall with a cobalt door; "
                            "11-12 (this same lease) a rose-line dusk dome with a survey stake, a raven and a clothesline, static lock. This film is a blue polar-noon twilight on the open North Slope "
                            "with one red light, a faced desk phone, a pull-back and crane camera. Honest overlap: same lease and same place as 11-12, a follow-up on a new development 34 days later."),
        "treatment": {"title": "On Hold", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[3:9])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "A dark blue frame where a red HOLD light snaps on, the camera pulling back to reveal Holden the beige desk phone on a snowy pad beside the Dalton Highway and the pipeline, its handset clamping a 50-YEAR LEASE scroll, the headline burned in",
                 "headline": "A 50-YEAR LEASE, ON HOLD", "motion_by_s": 0.2,
                 "loopback": "The last shot pushes into the red HOLD light until it fills the frame and blinks; frame 1 is that light snapping on in the dark, so the loop reads as the same light."},
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(16), "plant_glow_s": 0.5, "plant_sfx": "snap",
                      "what": "On hold, so is it over, and who did it? Planted by the HOLD light snapping on over the lease; paid when the rule is shown to press hold and the ribbon reads NOT A DECISION ON THE MERITS over a MERITS gauge that never moved"},
        "throughline": {"object": "Holden's red HOLD light", "lands_in_button": "fills the frame and blinks at the button",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 the HOLD light snaps on over the lease scroll"},
                            {"at_s": b_at(13), "state": "T1 the rulebook lies on the HOLD button, the light glowing under it"},
                            {"at_s": b_at(17), "state": "T2 the HOLD light fills the frame and blinks, still on"}]},
        "reveals": [
            {"t": b_at(5), "type": "scale-pullback", "what": "the dashed plant inflates until it towers over the pipeline as the camera cranes up", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 0.9}, {"line": 5, "offset": 0.0, "level": 1.0}, {"line": 6, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(16) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(16) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(16) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(13) - 0.4, 3),
            "payoff_at": b_at(16), "button_pattern": "callback", "interrupt_at": b_at(13), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1216Ids.ts").write_text(
        "// GENERATED by scripts/board_1216.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
