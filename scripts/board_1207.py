#!/usr/bin/env python3
"""2026-12-07 "Rules First": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1207.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1207.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
PET = "PETREL, the cream drone with gold trim and one teal camera eye, neutral and attentive"
TETHER = "a dashed mint control tether from the pilot's stick"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "slide", "a plain cash bundle with a paper band printed $50,000 on a municipal clerk's counter under flat fluorescent light, the dusk Chugach in the window behind",
  "slides fast along a dashed arrow out of a wire tray lettered OPERATING BUDGET toward a second tray lettered CAPITAL FUND", "steady", "ANCHORAGE MAYOR · AM 795-2026", "the arrow draws on ahead of it", ""),
 (2, 0, W("fifty"), "thud", "the cash bundle", "drops into the CAPITAL FUND tray with a squash and a bounce and settles", "steady", "UP TO $50,000", "the tray's wire rim rattles", ""),
 (3, 0, W("police"), "slam", "a cream agenda memo with a DECEMBER 1ST tab", "lands with a slap on top of the bundle in the tray, its typed lines reading APD SKYDIO PROJECT ENGINEERING above the typed names MAYOR LAFRANCE and CHIEF CASE", "steady", "APD SKYDIO PROJECT ENGINEERING", "the memo's corner lifts and settles", ""),
 (4, 1, W("drones,"), "splat", "a closed glossy vendor brochure stamped SKYDIO with a drone silhouette on its cover", "lands on the counter OUTSIDE the trays, beside the stack, and a fluorescent flicker sweeps across its cover as its page edge curls", "steady", "SKYDIO · DRONE MAKER", "the fluorescent tube flickers", ""),
 (5, 1, W("rules"), "thunk", "the CAPITAL FUND wire tray seen side-on as a cross-section, like rock strata", "drops its front panel away to show the oxblood POLICY 7.10 binder is the tray's floor, with the bundle and the memo stacked on it, and a folded corner tabbed PUBLIC DASHBOARD sticking out of the binder, still shut", "steady", "POLICY 7.10 · FEBRUARY 20TH", "the binder's FEBRUARY 20TH tab sits under the memo's DECEMBER 1ST tab", ""),
 (6, 2, W("February"), "rush", "the binder's top page", "lifts in a gust and the camera passes through it onto a dusk Anchorage rooftop, seen facing north, where a slate drone pod stands on an oversized oxblood POLICY 7.10 ledger as its plinth, its FEBRUARY 20TH tab facing camera, Sleeping Lady low at left in the afterglow, the plum Chugach at right", "steady", "POLICY 7.10 · SINCE FEBRUARY 20TH", "a faint page-edge vignette frames the roof", ""),
 (7, 2, W("rooftop"), "tick", "the closed pod's lid seam", "glows a teal READY ring that fills clockwise in ticking segments while the lid stays shut", "steady", "A POD ON A ROOF · READY STATUS", "the city's amber window band glows below the parapet", ""),
 (8, 3, 0.0, "alarm", "an orange 911 CALL bubble", "pops over the city as the frame splits, a generic pilot's thumb presses LAUNCH on a console, a dashed mint control tether from the pilot's stick draws to the pod, and only then the lid swings open and Petrel rises along the tether", "steady", "911 CALL", "the ledger stays put under the pod", ""),
 (9, 3, W("licensed"), "whoosh", "a generic pilot in a headset at a console under a wall lettered REAL TIME CRIME CENTER, lit at eye level by the monitor", "banks the stick and Petrel banks with it one to one over the dusk city on the mint tether, a trail line drawing on behind it", "steady", "LICENSED PILOT · FAA PART 107", "the pilot glances from the monitor to the window", ""),
 (10, 3, W("Crime"), "ding", "the pilot's monitor", "slides a small drone icon across a street grid as the pilot steers, a trail line drawing on behind it, the mint tether still on Petrel", "steady", "REAL TIME CRIME CENTER", "Petrel banks with the stick", ""),
 (11, 4, 0.0, "pop", PET, "arrives over an empty lit street seen from straight above, the monitor's grid becoming the real street grid, on the mint tether from the top edge; its lens cap pops off only now, and a patrol car pulls up below at the same moment", "steady", "FOOTAGE · RECORDED ON SCENE ONLY", "the streetlight pools sway", ""),
 (12, 4, W("evidence"), "clip", "two identical footage reels", "drop down out of the street onto a records counter under flat fluorescent light, and one slides into a grey steel drawer labelled KEPT AS EVIDENCE that rolls shut while a day counter starts flipping DAY 1, DAY 4, DAY 8", "steady", "KEPT AS EVIDENCE", "the drawer handle swings", ""),
 (13, 4, W("fourteen"), "tear", "the tear-off day counter above a purge bin", "lands on a big DAY 14 and the second reel drops into the bin, which chews it", "steady", "PURGED AFTER 14 DAYS", "the bin shakes as it chews", ""),
 (14, 5, 0.0, "fold", "the DAY 14 sheet", "flutters onto the POLICY 7.10 binder's cover as the binder flips open and the PUBLIC DASHBOARD tab unfolds into a blank printed form panel by panel, then the camera pulls straight up and back until the form's ruled FLIGHT PATH column lines up with the dusk Anchorage street grid below", "steady", "EVERY FLIGHT · WILL BE REPORTED", "the last panel snaps flat", "rehook: the policy's own blank dashboard form unfolds and the camera pulls back until it is the size of the city"),
 (15, 5, W("dashboard."), "type", "the form's printed header", "inks in letter by letter, ALL DFR MISSIONS WILL BE REPORTED, over columns lettered a to e, DATE, TIME, TYPE OF CRIME, DURATION, FLIGHT PATH, the rows ruled and unprinted", "steady", "PUBLIC DASHBOARD · PROMISED", "the form's edge stirs", ""),
 (16, 6, 0.0, "scrape", "the cream memo", "slides out from under the binder's edge beside the form, three empty boxes along its foot", "steady", "THE MEMO · DECEMBER 1ST", "the form settles back", ""),
 (17, 6, W("where"), "stamp", "the memo's first two boxes", "stamp WHERE on the word where and HOW MANY on the word how, each box left blank inside, the third box still unstamped", "steady", "WHERE · HOW MANY", "the memo shudders with each stamp", ""),
 (18, 6, W("when."), "tear", "the memo's third box", "stamps WHEN on the word, holds a beat, and all three blank boxes tear loose from the memo's foot", "steady", "WHEN · NOT IN THE MEMO", "the memo's torn edge flaps", ""),
 (19, 7, 0.0, "clank", PET, "descends along the mint tether into the pod standing on its ledger as the lid closes fully, the torn memo clipped to the ledger's spine tab with its UP TO $50,000 line circled, and the three blank boxes settle on the ledger beside it", "calm", "UP TO $50,000 · ASKED FOR", "the READY ring breathes through the shut lid", ""),
 (20, 7, W("dashboard"), "click", "the folded PUBLIC DASHBOARD tab", "slides back into the ledger, still shut, as the rooftop work light clicks on, and the tab riffles in the wind while city windows blink below", "steady", "THE DASHBOARD · A PROMISE", "the READY ring glows steady", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 5: "lower-third", 8: "lower-third", 14: "lower-third", 20: "lower-third"})
CLAIM_MAP = {1: ["c1", "c2", "c3"], 2: ["c1", "c3"], 3: ["c4", "c5"], 4: ["c6"], 5: ["c7", "c1"], 6: ["c8", "c7"], 7: ["c9", "c10"], 8: ["c11", "c13"],
             9: ["c13"], 10: ["c14"], 11: ["c15", "c11"], 12: ["c16"], 13: ["c16"], 14: ["c17"], 15: ["c17"], 16: ["c22", "c1"], 17: ["c22"],
             18: ["c22"], 19: ["c2", "c1"], 20: ["c17"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "push-detail", "close", "eye", "clerk-counter-fluorescent", "three-quarter-counter", "stacked-layers", "horizontal-traverse", "structure-as-subject", "", "", "The request",
  "Open close on a municipal clerk's counter under flat fluorescent light, the dusk Chugach in the window: a plain cash bundle slides along a dashed arrow from OPERATING BUDGET into CAPITAL FUND, the agenda memo naming APD SKYDIO PROJECT ENGINEERING lands on it, a closed SKYDIO brochure lands beside the trays, and the tray drops its front to show the POLICY 7.10 binder is its floor, a shut PUBLIC DASHBOARD tab sticking out"),
 (2, 2, "wide-establish", "wide", "low", "anchorage-dusk-rooftop", "worms-eye", "fullbleed-split", "vertical-rise", "single-object-hero", "match-cut", "match", "The call",
  "The signature shot: the binder's page lifts into a dusk Anchorage rooftop where the slate pod stands on that binder, its READY ring ticking; a 911 CALL bubble pops, the frame splits, the licensed pilot presses LAUNCH at a REAL TIME CRIME CENTER console, a dashed mint tether draws to the pod, and only then the lid opens and Petrel rises along it, banking one to one with the stick"),
 (3, 4, "alt-vantage", "medium", "overhead", "empty-street-to-records-counter", "orbital-aerial", "centered-hero-lowerthird", "vertical-drop", "data-as-subject", "graphic-match", "carry", "The footage",
  "From straight above an empty lit street Petrel arrives on its tether with a patrol car pulling up, the lens cap pops only on scene, then two identical reels drop to a records counter: one into a grey steel drawer KEPT AS EVIDENCE, the other into a purge bin as a day counter reaches DAY 14"),
 (4, 5, "macro-closeup", "insert", "high", "unfolding-policy-form", "top-down-flat", "grid-modular", "radial-emanate", "data-as-subject", "morph", "build", "The promise",
  "The POLICY 7.10 binder flips open and its shut PUBLIC DASHBOARD tab unfolds into the policy's blank printed form, then the camera pulls up until its FLIGHT PATH column lines up with the street grid; the memo slides out from under the binder and stamps three blank boxes on the words where, how many and when, which tear loose"),
 (5, 7, "two-up", "wide", "eye", "anchorage-dusk-rooftop", "eye-level-immersive", "fullbleed-split", "vertical-drop", "single-object-hero", "carried-element", "match", "Rules first",
  "Back on the dusk roof Petrel descends along its tether into the pod standing on its ledger, the lid closes fully, the torn memo is clipped to the ledger's spine with its UP TO $50,000 line circled, the three blank boxes settle on the ledger, and the PUBLIC DASHBOARD tab slides back in, still shut, as the work light clicks on"),
]

AMBIENT = {1: "fluorescent hum, a quiet office", 2: "city hum below, light wind on the roof", 3: "street hum, then a quiet records room", 4: "a low room tone, paper", 5: "city hum below, light wind on the roof"}
CENTER = {1: "the trays at x540 y960", 2: "the pod on the binder at x540 y960", 3: "the reels at x540 y980", 4: "the form at x540 y880", 5: "the pod on the binder at x540 y980"}
HERO = {
 1: ("two wire trays + cash bundle + memo + brochure + binder in cross-section + window onto the Chugach", "primary the trays and bundle 45%, secondary the memo and binder 35%, tertiary the window 20%"),
 2: ("slate pod on the oxblood binder + Petrel rising + 911 bubble + pilot at console + mint tether", "primary the pod, binder and Petrel 45%, secondary the pilot and tether 35%, tertiary the bubble and skyline 20%"),
 3: ("Petrel on tether + empty street + patrol car + two identical reels + steel evidence drawer + day counter + purge bin", "primary the reels 45%, secondary the counter and bin 35%, tertiary the street 20%"),
 4: ("binder + fold-out blank form + ghost flight path + memo + three blank boxes", "primary the unfolding form 55%, secondary the three boxes 30%, tertiary the binder 15%"),
 5: ("pod closed on the ledger plinth + Petrel's ring + three blank boxes + torn memo + dashboard tab", "primary the pod on the ledger 55%, secondary the boxes and torn memo 25%, tertiary the dashboard tab 20%"),
}
PARTS = {1: 44, 2: 46, 3: 42, 4: 40, 5: 44}
KICKS = (8,)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "craneDown", 4: "riseWith", 5: "truckAcross"}

PALETTE = ("Anchorage dusk rooftop: plum #3B2A4A, apricot #F2B27A, cream drone #EBD9B0, teal eye #2FB5A8, oxblood binder #7A2E36, "
           "bill-green bundle #6F9A63, mint console glow #8FE3C2, tangerine 911 bubble #FF6A2B")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-07", "slug": "rules-first", "title": "Rules First",
        "concept": ("A memo for the Anchorage Assembly's December 1st meeting, submitted by Mayor Suzanne LaFrance and approved by Police Chief Sean Case, asks to move up to $50,000 from the police operating budget into its capital fund for APD Skydio project engineering. "
                    "The police drone policy, Drone as First Responder, took effect February 20th: drones in a protective pod on top of an elevated building, ready during operational hours, flying to 911 or officer calls, flown by Part 107 pilots from the Real Time Crime Center, recording only on scene, footage not kept as evidence purged after 14 days, every mission to be reported on a public dashboard. "
                    "The memo names no site, count or date. On a clerk's counter a plain cash bundle slides from OPERATING BUDGET to CAPITAL FUND and the memo lands on it; the camera cranes down to show the POLICY 7.10 binder already lying under the memo. "
                    "Its page lifts into a dusk Anchorage rooftop where a slate pod stands ON that binder; a 911 CALL pops, a licensed pilot presses LAUNCH, a mint tether draws to the pod and only then Petrel rises along it. "
                    "Over an empty street the lens cap pops only on scene beside an arriving patrol car; one reel goes to a grey steel evidence drawer, the other to a purge bin at DAY 14. "
                    "The binder's shut PUBLIC DASHBOARD tab unfolds the policy's own blank printed form and the camera pulls up until it lines up with the street grid; the memo stamps three blank boxes WHERE, HOW MANY, WHEN. Petrel descends on its tether, the lid closes on a pod standing on its rules, the torn memo clipped to its spine and the dashboard tab folded back in, still shut. "
                    "No vote, no approval, no building named, no drone without its pilot, no live screen."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "three-quarter-counter", "motion_vector": "vertical-rise", "hero_treatment": "structure-as-subject", "layout": "stacked-layers",
                        "register": "civic-paper-and-rooftop", "palette": PALETTE, "camera_strategy": "crane-through-layers",
                        "light_story": "fluorescent-to-dusk-to-worklight",
                        "metaphor": "a drone pod standing on its rulebook as a plinth, the request laid on top of rules already there"},
        "signature_shot": 2,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-06 opened trucking across a cyan-steel snow valley on a faced robot and used a charcoal gauge panel; 12-05 a graphite light table and a white lab bench; 12-04 a violet diazo whiteprint; 12-03 open sea. "
                            "This film opens close on a fluorescent clerk's counter with wire trays and craned down through the paper stack as a cross-section, then a worm's-eye dusk rooftop split with a crime center console, a straight-down empty street, a blank paper form unfolding wall-sized, and closes on a pod standing on its binder. "
                            "Honest overlaps: 12-02 had a lamplit desk, a box and an OFFICE POLICY binder (here a fluorescent counter, no box opening, and a PowerDMS printout binder that becomes the pod's plinth); 12-01 had peach-rose alpenglow over Turnagain (here an apricot band over Cook Inlet behind Sleeping Lady with the Chugach plum at right); "
                            "12-06 closed in its opening world on a blank (here the blanks are three memo boxes and the close is a shut, ready pod); Petrel and PetrelDock starred on 2026-07-24 as a search-and-rescue pair, far outside the window."),
        "treatment": {"title": "Rules First", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "A plain paper-banded cash bundle already sliding fast along a dashed arrow from a wire tray lettered OPERATING BUDGET toward one lettered CAPITAL FUND on a fluorescent clerk's counter, the dusk Chugach in the window, the headline burned in",
                 "headline": "ANCHORAGE · UP TO $50,000", "name": "ANCHORAGE", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is money moving toward a request; the last shot is that request clipped to the rules the drone pod stands on, the dashboard tab still shut."},
        "open_loop": {"plant_t": round(b_at(5), 3), "pay_t": b_at(20), "plant_glow_s": 0.5, "plant_sfx": "thunk",
                      "what": "What did the rules already promise? Planted when the tray cross-section shows a folded PUBLIC DASHBOARD tab sticking out of the POLICY 7.10 binder under the money, still shut; it opens into the blank form at the rehook and is paid when it slides back into the ledger under the closed pod, still shut, on the dashboard is a promise"},
        "throughline": {"object": "the oxblood POLICY 7.10 binder", "lands_in_button": "the closed pod standing on it, the torn memo clipped to its spine, its PUBLIC DASHBOARD tab still shut",
                        "states": [
                            {"at_s": b_at(5), "state": "T0 lying at the bottom of the tray stack under the memo"},
                            {"at_s": b_at(6), "state": "T1 the pod's plinth on the dusk roof"},
                            {"at_s": b_at(14), "state": "T2 unfolding its blank dashboard form"},
                            {"at_s": b_at(20), "state": "T3 under the closed pod, its dashboard tab folded back in"}]},
        "reveals": [
            {"t": b_at(5), "type": "build-on", "what": "the tray drops its front to show the POLICY 7.10 binder is the floor under the money and the memo, FEBRUARY 20TH under DECEMBER 1ST, a shut PUBLIC DASHBOARD tab sticking out", "hold_s": 0.6},
            {"t": b_at(14), "type": "scale-pullback", "what": "the blank dashboard form unfolds and the camera pulls straight up until its FLIGHT PATH column lines up with the Anchorage street grid, the promised record the size of the city", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.9}, {"line": 3, "offset": 0.0, "level": 1.1},
            {"line": 5, "offset": 0.0, "level": 0.85}, {"line": 6, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(20) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(20) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(20) - 0.5, 3), "riser_at": round(b_at(9), 3), "silence_at": round(b_at(20) - 0.5, 3),
            "payoff_at": b_at(20), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1207Ids.ts").write_text(
        "// GENERATED by scripts/board_1207.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
