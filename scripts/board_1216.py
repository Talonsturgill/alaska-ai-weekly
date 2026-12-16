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
HOLDEN = ("HOLDEN, a chunky beige state-office desk phone with a face (round line-button eyes, a dial-pad mouth, a fat red HOLD lamp for a nose), "
          "on a dark wind-scoured gravel pad beside the Dalton Highway on the North Slope's winter plain, a MERITS gauge on a post beside him, the pipeline zigzagging behind")
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "snap", HOLDEN,
  "flashes its red HOLD lamp on with a red bloom as the camera pulls back to reveal the lease scroll already gripped under its handset and the MERITS gauge's needle at dead centre",
  "startled", "50-YEAR NORTH SLOPE LEASE", "snow skitters off the pad in the lamp's pop", ""),
 (2, 0, W("hold,"), "boing", "Holden's handset",
  "clamps down on the scroll and bounces once as the lamp pulses a second time, steady",
  "patient", "ON HOLD", "the coiled cord sways", ""),
 (3, 0, W("isn't"), "ping", "the MERITS gauge's needle",
  "twitches toward NO, then springs back and settles at dead centre between YES and NO",
  "calm", "NOT A NO", "Holden's eyes flick to the gauge and back", ""),
 (4, 1, 0.0, "paper", "the lease scroll",
  "unrolls from under the handset and down the Dalton Highway past ochre reflector posts, Holden's lamp dimming to dead grey plastic for the past",
  "curious", "NOVEMBER 10TH · OFFER · STAK ENERGY", "a reflector post wobbles as the scroll passes", ""),
 (5, 1, W("seven"), "snap", "Holden's coiled cord",
  "stretches out and loops around four ochre reflector posts to fence a rectangle of snow, a road sign DEADHORSE 26 MI beside it",
  "proud", "715 ACRES · 26 MILES SOUTH OF DEADHORSE", "the posts quiver as the cord snaps taut", ""),
 (6, 1, W("gas"), "whoosh", "the same cord",
  "lifts off the posts, leaving a pale ice dashed rectangle on the snow, and draws itself up into a pale ice dashed outline of a gas power plant that towers over the pipeline and a caribou cow on the horizon",
  "wonder", "UP TO 3 GIGAWATTS", "the caribou cow looks up at the outline", ""),
 (7, 2, 0.0, "stamp", "a rubber stamp over the state's decision page, seen flat from above",
  "thumps NOT BUILT in ink across a small dashed sketch of the plant on the page",
  "steady", "NOT BUILT", "the page buckles and flattens under the stamp", ""),
 (8, 2, W("lists"), "type", "the decision page's list of uses",
  "prints line by line down the page like a receipt",
  "curious", "DATA CENTERS · CLOUD COMPUTING", "the paper curls at its edge", ""),
 (9, 2, W("A"), "ding", "one line on the list",
  "is struck by a brass pointer that slides down the page and lands on it, the line lighting between the data center and cloud lines, all three now lit together as one list",
  "curious", "\"ARTIFICIAL INTELLIGENCE COMPUTING FACILITIES\" · DNR DECISION", "the lit line's glow ripples down the page", ""),
 (10, 3, 0.0, "step", "two cream envelopes on thin straight stick legs, each printed REQUEST",
  "march along the Dalton Highway past reflector posts as the camera trucks with them",
  "determined", "2 REQUESTS", "their legs kick up small snow puffs", ""),
 (11, 3, W("conservation"), "flap", "the front envelope",
  "flips its flap up to show a tag CONSERVATION GROUP and keeps walking",
  "determined", "ONE FROM A CONSERVATION GROUP", "the flap flutters in the wind", ""),
 (22, 3, W("Alaska's"), "slide", "a faceless state desk with a nameplate COMMISSIONER and an unlit gooseneck lamp",
  "is revealed by the truck standing on the road ahead, and the envelopes halt in front of it and drop a REQUEST card on its blotter",
  "steady", "RESOURCES COMMISSIONER", "the desk jumps on its legs", ""),
 (12, 3, W("December"), "thunk", "the desk's date stamp",
  "winds up and lands on the REQUEST card, printing a date",
  "steady", "DECEMBER 10TH", "the card skids on the blotter", ""),
 (13, 3, W("reconsider."), "stamp", "the desk's second stamp",
  "lands RECONSIDER on the card as the two envelopes hop up onto the plowed berm above Holden's pad and sit on the fat state rulebook at its edge",
  "patient", "AGREED TO RECONSIDER", "the berm's snow crumbles under them", ""),
 (14, 4, 0.0, "swish", "every object on the pad",
  "turns to look in three staggered glances: the envelopes on the book lean over the berm edge and look down, Holden's eyes roll up at them, then cross down at his own dark HOLD lamp, blowing snow stopping dead",
  "puzzled", "WHO PRESSED HOLD?", "the snow streaks hang in the air", "rehook: every object turns to look, asking who pressed hold, the lamp dark"),
 (15, 4, W("rule,"), "thud", "the fat state rulebook, spine 11 AAC 02, tipped by the envelopes' weight",
  "slides off the berm and lands corner first on the edge of Holden's HOLD lamp, no hand in frame, and the lamp snaps on bright red under it",
  "startled", "ON HOLD DURING REVIEW · 11 AAC 02.060", "Holden's eyes cross up at the book, the caribou cow lifts its head", ""),
 (16, 4, W("timely"), "page", "the rulebook's cover",
  "flips open on its own to a page whose one ruled line lights",
  "steady", "A TIMELY REQUEST HOLDS THE DECISION", "the page settles", ""),
 (17, 5, 0.0, "slide", "a cardboard moving box labelled NEW GOVERNOR with a small pennant CAMPAIGN PLEDGE",
  "slides into the far side of a wide two-up of the pad and stops well clear of Holden, no arrow drawn from it",
  "neutral", "NEW GOVERNOR · DECEMBER 7TH · 3 DAYS BEFORE", "the pennant flutters", ""),
 (18, 5, W("but"), "whirr", "the whole pad",
  "rewinds in an aqua-tinted flicker and holds there: the box slides back out, the rulebook lifts back onto the berm under the two envelopes, the lamp goes dark grey",
  "steady", "REQUESTS FILED BEFORE", "the flicker settles", ""),
 (19, 5, W("first."), "clink", "the commissioner's nameplate in the lower-centre foreground",
  "spins on its pin, overshoots and lands showing its other side",
  "steady", "SAME COMMISSIONER", "the desk lamp's head bobs", ""),
 (20, 6, 0.0, "click", HOLDEN,
  "lifts his handset a crack on a spring, the rulebook still resting on his lamp, and a paper ribbon unrolls from the gap word by word with the quote, the MERITS gauge beside him still at dead centre",
  "calm", "\"NOT A DECISION ON THE MERITS\" · DNR", "the needle trembles and stays centred", ""),
 (21, 6, W("merits."), "tick", "a STAK egg timer standing on the scroll's empty signature line",
  "starts ticking, then after the last word the camera pushes into the red HOLD lamp, the rulebook still resting on its lower edge, until the lamp fills the frame",
  "patient", "STAK · 30 DAYS TO RESPOND", "the lamp pulses", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({22: "lower-third", 5: "on-object", 6: "on-object", 7: "on-object", 9: "on-object", 11: "on-object", 12: "on-object", 15: "on-object", 16: "on-object", 17: "on-object", 19: "on-object", 21: "on-object"})
CLAIM_MAP = {1: ["c6"], 2: ["c5"], 3: ["c3"], 4: ["c6"], 5: ["c7", "c8"], 6: ["c9"], 7: ["c9", "c16"], 8: ["c10"], 9: ["c10"],
             10: ["c2"], 11: ["c2"], 12: ["c1"], 13: ["c1"], 22: ["c1"], 14: ["narration"], 15: ["c5"], 16: ["c5"], 17: ["c13", "c17"], 18: ["c13"], 19: ["c14"],
             20: ["c3"], 21: ["c4"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "dalton-pad-holden", "eye-level-immersive", "centered-hero-lowerthird", "radial-emanate", "single-organic-hero", "", "", "On hold",
  "The HOLD lamp blooms on, the camera pulls back to Holden on his dark gravel pad by the Dalton, the lease scroll in his handset and the MERITS gauge at dead centre beside him"),
 (2, 1, "wide-establish", "extreme-wide", "high", "dalton-highway-lease-plot", "orbital-aerial", "stacked-layers", "assemble-build", "structure-as-subject", "hard-cut", "build", "The offer",
  "Craning up into the past with Holden's lamp dark: the scroll unrolls down the Dalton, the cord fences 715 ACRES around four reflector posts, then draws itself up into a pale dashed plant of UP TO 3 GIGAWATTS over the pipeline and a caribou cow"),
 (3, 2, "macro-closeup", "close", "high", "decision-page-top-down", "top-down-map", "grid-modular", "scroll-data", "data-as-subject", "graphic-match", "carry", "The list",
  "Flat from above on the state's decision page: a stamp reading NOT BUILT lands on a dashed sketch of the plant, then the list of uses prints down the page and the AI computing line lights between data centers and cloud computing"),
 (4, 3, "two-up", "wide", "low", "dalton-road-envelopes", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "travel", "Two requests",
  "Low along the Dalton: two walking envelopes printed REQUEST march past the reflector posts, one flips a CONSERVATION GROUP tag, a faceless COMMISSIONER desk stamps DECEMBER 10TH and then AGREED TO RECONSIDER, and the envelopes hop onto the snow berm and sit on the rulebook"),
 (5, 4, "push-detail", "close", "low", "dalton-pad-rulebook", "macro-closeup", "centered-hero-lowerthird", "vertical-descent", "single-organic-hero", "match-action", "build", "Who pressed hold",
  "The signature: low and close on Holden's dark lamp, every object turns to look, then the envelopes' weight tips the rulebook off the berm onto the lamp with no hand in frame and the lamp snaps on red, the rulebook opening to A TIMELY REQUEST HOLDS THE DECISION"),
 (6, 5, "two-up", "wide", "eye", "dalton-pad-two-up", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "travel", "Filed first",
  "A wide two-up of the pad: a NEW GOVERNOR moving box with a CAMPAIGN PLEDGE pennant slides in on the far side, an aqua rewind shows the envelopes were already on the rulebook, and the nameplate flips to SAME COMMISSIONER"),
 (7, 6, "subject-portrait", "close", "eye", "dalton-pad-holden-gauge", "macro-closeup", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "hard-cut", "match", "Not a decision",
  "Back on Holden: he lifts his handset a crack and a ribbon unrolls NOT A DECISION ON THE MERITS beside the MERITS gauge still at dead centre, a STAK egg timer starts ticking on the empty signature line and the camera pushes into the HOLD lamp"),
]

AMBIENT = {1: "low wind over the plain, the pipeline's faint hum", 2: "high wind, a far truck on the Dalton", 3: "paper hush, a faint wind",
           4: "wind along the road, the envelopes' footsteps on snow", 5: "wind dropping to a hush before the thud", 6: "low wind, the pennant's flutter", 7: "low wind, the HOLD lamp's hum"}
CENTER = {1: "HOLDEN at x540 y1080", 2: "Holden's coiled cord fence at x540 y1000 and the dashed plant at x600 y760", 3: "the decision page at x540 y960",
          4: "the envelopes at x420 y1080 and the desk at x820 y1040", 5: "the HOLD lamp at x540 y900 and the rulebook above at x540 y640",
          6: "the box at x800 y1020 and Holden at x320 y1080", 7: "HOLDEN at x540 y1060"}
HERO = {
 1: ("Holden + HOLD lamp + scroll + MERITS gauge + Dalton set", "primary Holden 55%, secondary the gauge 20%, tertiary the pipeline and highway 25%"),
 2: ("scroll + cord fence + dashed plant + caribou", "primary the dashed plant 40%, secondary the fence and scroll 35%, tertiary the highway 25%"),
 3: ("decision page + NOT BUILT stamp + uses list", "primary the list lines 55%, secondary the stamp 25%, tertiary the page 20%"),
 4: ("two walking envelopes + commissioner desk + rulebook on the berm", "primary the envelopes 50%, secondary the desk and stamp 30%, tertiary the road 20%"),
 5: ("rulebook + Holden's HOLD lamp", "primary the rulebook on the lamp 55%, secondary Holden's face 30%, tertiary the envelopes 15%"),
 6: ("moving box + envelopes on the rulebook + nameplate", "primary the box and envelopes 50%, secondary the nameplate 25%, tertiary Holden 25%"),
 7: ("Holden + ribbon + MERITS gauge + egg timer", "primary Holden and the ribbon 55%, secondary the gauge 25%, tertiary the timer 20%"),
}
PARTS = {1: 46, 2: 44, 3: 42, 4: 44, 5: 46, 6: 44, 7: 44}
KICKS = (15,)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "static:flat top-down on the page so the printing list is the travel", 4: "truckAcross",
          5: "static:locked low on the lamp so the rulebook's fall is the only travel", 6: "static:locked two-up so the rewind and the nameplate read", 7: "dollyThrough"}

PALETTE = ("Polar noon on the Slope: indigo dome #22345A, ice-aqua horizon #8FC9C3, twilight drifts lit #A9B6D6 shade #7E8BB4 deep #56628F, scoured gravel #5E5A55, "
           "beige plastic #D9C7A3 for Holden, HOLD-lamp crimson #D8263A with a hot core #FFE3D6 alone, dull ochre reflectors #B8913A, galvanized pipeline #7D8794, "
           "parchment #F4EDDC, pale ice dashes #DCEFF2, rulebook navy #2F5C8A")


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
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "snap",
                      "what": "On hold, so is it over, and who did it? Planted by the HOLD light snapping on over the lease; paid when the rule is shown to press hold and the ribbon reads NOT A DECISION ON THE MERITS over a MERITS gauge that never moved"},
        "throughline": {"object": "Holden's red HOLD light", "lands_in_button": "fills the frame and blinks at the button",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 the HOLD light snaps on over the lease scroll"},
                            {"at_s": b_at(4), "state": "T1 dark grey for the past, the November offer"}, {"at_s": b_at(15), "state": "T2 the rulebook lands on it and it snaps on red, held by the rule"},
                            {"at_s": b_at(21), "state": "T3 the HOLD lamp fills the frame, still on"}]},
        "reveals": [
            {"t": b_at(6), "type": "scale-pullback", "what": "the dashed plant inflates until it towers over the pipeline as the camera cranes up", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 0.9}, {"line": 5, "offset": 0.0, "level": 1.0}, {"line": 6, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(20) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(20) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(20) - 0.5, 3), "riser_at": round(b_at(14), 3), "silence_at": round(b_at(15) - 0.4, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(15), "extra_dips": []},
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
