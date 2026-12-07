#!/usr/bin/env python3
"""2026-12-07 "The Lid": the storyboard as DATA, plus its conform step.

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
PET = "PETREL, the warm cream drone with gold trim and one teal camera eye"
POD = "the slate drone pod (PetrelDock) on a dusk rooftop over Anchorage, an oxblood POLICY 7.10 binder lying flat on its lid"
CASH = "CASHBLOCK, a faced bill-green money brick wearing a paper band"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "scrape", CASH, "waddles fast along a fat arrow across a plum-dusk rooftop toward " + POD + ", the Chugach dark behind", "eager", "ANCHORAGE · UP TO $50,000", "the pod's lid trembles a crack and Petrel's teal eye peeks out", ""),
 (2, 0, W("fifty"), "thud", CASH, "bumps into the pod and stops, nose to the binder lying on its lid; the binder doesn't budge", "surprised", "UP TO $50,000", "Petrel's eye widens under the lid", ""),
 (3, 0, W("engineering."), "flutter", "a cream memo sheet in a manila folder", "lands with a slap on the brick's back and its folder flap flips open, typed lines reading APD SKYDIO PROJECT ENGINEERING above two typed names", "steady", "APD SKYDIO PROJECT ENGINEERING", "the brick cranes its neck to read it", ""),
 (4, 1, 0.0, "pop", "a desk under a warm lamp with the memo and a shipping crate stencilled SKYDIO", "has the crate lid pop open on its own hinge to show a folded drone silhouette in foam", "curious", "SKYDIO · DRONE MAKER", "the brick, now on the desk, leans in to look", ""),
 (5, 1, W("rules"), "slam", "the oxblood POLICY 7.10 binder", "slams down on the desk BEFORE the memo, its FEBRUARY 20TH tab landing on top of the memo's DECEMBER 1ST tab", "steady", "POLICY 7.10 · FEBRUARY 20TH", "the memo's corner flips up from the gust", ""),
 (6, 2, 0.0, "creak", POD, "has its lid creak up a hand's width against the binder's weight as Petrel pushes from inside, then sink back", "strained", "DRONE AS FIRST RESPONDER", "the binder slides an inch and stops", ""),
 (7, 2, W("rooftop"), "tick", PET, "waits inside the half-lifted pod, its teal eye glowing a steady READY ring, rotors folded", "steady", "A POD ON A ROOF · READY STATUS", "a city window band glows amber below the parapet", ""),
 (8, 3, 0.0, "alarm", "an orange 911 CALL bubble", "pops over the city lights, and the pod lid swings fully open off the binder as Petrel unfolds its rotors and rises", "determined", "911 CALL", "the binder rides the open lid's back, still on it", ""),
 (9, 3, W("licensed"), "whoosh", "a generic pilot in a headset at a console under mint monitor glow", "pulls a control stick and a dashed orange tether draws from the stick across the split to Petrel flying over the city", "steady", "LICENSED PILOT · FAA PART 107", "Petrel tilts to follow the tether's pull", ""),
 (10, 3, W("Crime"), "rattle", "the dashed tether between the pilot's stick and Petrel", "snaps taut and jerks Petrel back a foot as the pilot pulls the stick, the wall behind the pilot lettered REAL TIME CRIME CENTER", "steady", "REAL TIME CRIME CENTER", "the pilot's monitor shows Petrel's flight path line", ""),
 (11, 4, 0.0, "pop", PET, "arrives at a generic street scene from above and its lens cap pops off its camera eye only now, a small footage reel spooling out of its belly", "purposeful", "RECORDS ON SCENE ONLY", "streetlight cones sway below", ""),
 (12, 4, W("evidence"), "snap", "two footage reels on a counter", "split: an EVIDENCE bag zips shut around one reel while the other rolls toward a waiting shredder", "steady", "KEPT AS EVIDENCE", "the bag's tag swings", ""),
 (13, 4, W("fourteen"), "tear", "a tear-off calendar above the shredder", "sheds its pages one by one from 1 to 14, and on the fourteenth the shredder chews the second reel", "steady", "PURGED AFTER 14 DAYS", "the shredder shakes as it chews", ""),
 (14, 5, 0.0, "boom", "a wide charcoal board titled PUBLIC DASHBOARD", "slams up from below the frame, its dashed columns DATE · TIME · CRIME · DURATION · FLIGHT PATH all empty", "steady", "PUBLIC DASHBOARD · WILL BE REPORTED", "Petrel hovers in at the board's edge and peers at it", "rehook: the dashboard slams up with every cell empty under PROMISED, the record the whole film is about"),
 (15, 5, W("dashboard."), "tick", "the board's empty first row", "blinks a cursor while the column rules stay dashed, nothing written in", "curious", "EVERY MISSION · A PUBLIC RECORD", "Petrel's eye narrows on the cursor", ""),
 (16, 6, 0.0, "page", "the cream memo", "slides in beside the board and three empty checkboxes stamp out in a row along its foot", "curious", "THE MEMO · DECEMBER 1ST", "the brick peeks over the memo's top edge", ""),
 (17, 6, W("when."), "ding", "the three empty boxes WHERE · HOW MANY · WHEN", "each blink once in turn and stay blank", "steady", "WHERE · HOW MANY · WHEN", "Petrel looks from the boxes to the camera", ""),
 (18, 7, 0.0, "clank", PET, "settles back into the pod on the dusk roof as the lid lowers toward the binder still lying on its back edge", "calm", "UP TO $50,000 · ASKED", "the brick sits politely by the pod", ""),
 (19, 7, W("dashboard"), "chime", "the pod lid", "comes to rest on the binder and stops half open, wedged on the rules, with Petrel's teal eye glowing in the gap and the memo's three blank boxes pinned to the lid as a tag", "steady", "THE RULES · FEBRUARY 20TH", "the rooftop work light hums on", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 5: "lower-third", 8: "lower-third", 14: "lower-third", 19: "lower-third"})
CLAIM_MAP = {1: ["c1", "c2"], 2: ["c2", "c7"], 3: ["c4", "c5"], 4: ["c6"], 5: ["c7", "c1"], 6: ["c8", "c9"], 7: ["c9", "c10"], 8: ["c11"],
             9: ["c13"], 10: ["c14"], 11: ["c15"], 12: ["c16"], 13: ["c16"], 14: ["c17"], 15: ["c17"], 16: ["c22", "c1"], 17: ["c22"],
             18: ["c2", "c1"], 19: ["c7", "c22"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "eye", "anchorage-dusk-rooftop", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-object-hero", "", "", "The pod",
  "Open on a plum-dusk Anchorage rooftop with the Chugach behind: a faced money brick waddles along an arrow to a slate drone pod with an oxblood POLICY 7.10 binder already lying on its lid, bumps it, and a memo naming APD SKYDIO PROJECT ENGINEERING slaps onto its back"),
 (2, 1, "push-detail", "insert", "high", "lamplit-memo-desk", "top-down-flat", "single-object-void", "vertical-drop", "structure-as-subject", "whip-pan", "carry", "The order",
  "On a lamplit desk a SKYDIO crate pops open to a folded drone, then the POLICY 7.10 binder slams down first with its FEBRUARY 20TH tab over the memo's DECEMBER 1ST"),
 (3, 2, "alt-vantage", "medium", "low", "anchorage-dusk-rooftop", "worms-eye", "fullbleed-split", "vertical-rise", "single-organic-hero", "match-cut", "match", "The call",
  "The signature shot: back on the roof from low, the lid strains against the binder, a 911 CALL bubble pops, the lid swings open off the book and Petrel rises, and the frame splits to a licensed pilot at a REAL TIME CRIME CENTER console whose dashed tether draws to the drone"),
 (4, 4, "alt-vantage", "close", "high", "street-and-counter", "orbital-aerial", "stacked-layers", "radial-emanate", "data-as-subject", "graphic-match", "build", "The footage",
  "From above a street scene Petrel's lens cap pops only on arrival and a reel spools out; on a counter one reel is bagged as EVIDENCE while a tear-off calendar sheds 14 pages and the shredder chews the other"),
 (5, 5, "data-panel", "close", "eye", "dashboard-board", "instrument-screen", "grid-modular", "vertical-rise", "data-as-subject", "assemble", "build", "The promise",
  "A charcoal PUBLIC DASHBOARD board slams up with every dashed cell empty and a cursor blinking under PROMISED, then the mayor's memo slides in with three blank boxes for where, how many and when"),
 (6, 7, "wide-establish", "wide", "eye", "anchorage-dusk-rooftop", "eye-level-immersive", "centered-hero-lowerthird", "vertical-drop", "single-object-hero", "carried-element", "match", "The lid",
  "Back on the dusk roof Petrel settles into the pod and the lid lowers onto the binder and stops half open, wedged on the rules, the three blank boxes pinned to it, the brick waiting politely"),
]

AMBIENT = {1: "city hum below, light wind on the roof", 2: "a quiet office, lamp buzz", 3: "city hum, wind", 4: "street hum", 5: "a low room tone", 6: "city hum below, light wind on the roof"}
CENTER = {1: "the pod at x540 y980", 2: "the binder at x540 y900", 3: "the pod and Petrel at x540 y900", 4: "the reels at x540 y980", 5: "the dashboard at x540 y860", 6: "the pod at x540 y980"}
HERO = {
 1: ("slate pod + oxblood binder on its lid + money brick + memo + Petrel's eye", "primary the pod and binder 50%, secondary the brick 30%, tertiary the Chugach skyline 20%"),
 2: ("binder + memo + SKYDIO crate + desk lamp", "primary the binder landing 50%, secondary the memo tabs 30%, tertiary the crate 20%"),
 3: ("pod lid + binder + Petrel rising + 911 bubble + pilot at console + tether", "primary Petrel and the open lid 45%, secondary the pilot and tether 35%, tertiary the bubble 20%"),
 4: ("Petrel with lens cap + reels + evidence bag + tear calendar + shredder", "primary the reels 45%, secondary the calendar and shredder 35%, tertiary Petrel 20%"),
 5: ("dashboard board + empty dashed cells + cursor + memo + three blank boxes", "primary the empty board 55%, secondary the three boxes 30%, tertiary Petrel 15%"),
 6: ("pod + lid resting on binder + Petrel's eye + tag + brick", "primary the lid on the binder 55%, secondary Petrel's eye 25%, tertiary the brick 20%"),
}
PARTS = {1: 44, 2: 40, 3: 46, 4: 42, 5: 40, 6: 44}
KICKS = (8,)
CAMERA = {1: "truckAcross", 2: "craneDown", 3: "riseWith", 4: "orbitReveal", 5: "dollyThrough", 6: "craneDown"}

PALETTE = ("Anchorage dusk rooftop: plum #3B2A4A, apricot #F2B27A, cream drone #EBD9B0, teal eye #2FB5A8, oxblood binder #7A2E36, "
           "bill-green brick #6F9A63, mint console glow #8FE3C2, tangerine 911 bubble #FF6A2B")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-07", "slug": "the-lid", "title": "The Lid",
        "concept": ("A memo for the Anchorage Assembly's December 1st meeting, submitted by Mayor Suzanne LaFrance and approved by Police Chief Sean Case, asks to move up to $50,000 from the police operating budget into its capital fund for APD Skydio project engineering. "
                    "The police drone policy, Drone as First Responder, took effect February 20th: drones in a protective pod on top of an elevated building, ready during operational hours, flying to 911 or officer calls, flown by Part 107 pilots from the Real Time Crime Center, recording only on scene, footage not kept as evidence purged after 14 days, every mission to be reported on a public dashboard, no weapons. "
                    "The memo names no site, count or date. The film opens on a dusk Anchorage rooftop where a faced money brick waddles to a slate drone pod that already has an oxblood POLICY 7.10 binder lying on its lid; "
                    "on a lamplit desk the binder slams down before the memo, February 20th over December 1st; back on the roof the lid strains against the book until a 911 CALL bubble pops and the lid swings open off it, Petrel rises, and a split shows the licensed pilot whose dashed tether draws to the drone; "
                    "the lens cap pops only on scene, one reel is bagged as evidence while a calendar sheds 14 pages into a shredder; a PUBLIC DASHBOARD board slams up with every cell empty under PROMISED and the memo's three boxes WHERE, HOW MANY, WHEN stay blank; "
                    "the lid lowers onto the binder and stops half open, wedged on the rules. No vote, no approval stamp, no building named, no drone flying itself."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-rise", "hero_treatment": "single-object-hero", "layout": "centered-hero-lowerthird",
                        "register": "civic-object-comedy", "palette": PALETTE, "camera_strategy": "rooftop-return",
                        "light_story": "dusk-to-worklight",
                        "metaphor": "a rulebook lying on a drone pod's lid that both holds the lid down and is what the lid rests on when it opens"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-06 a cyan-steel overcast snow valley at eye level with a chartreuse robot mule and a charcoal gauge panel; 12-05 a graphite light table lit from below and a white lab bench with orange and lemon dots; "
                            "12-04 a violet diazo whiteprint and a sandstone cutaway; 12-03 open sea with an orange boat. This film is a city rooftop at plum-to-apricot December dusk above Anchorage's lights and the Chugach, a cream drone with a teal eye in a slate pod, an oxblood binder, a lamplit desk insert, a graphite crime center split and a charcoal empty dashboard, closing on a lid resting on a book. "
                            "Honest overlaps: 12-06 also had a charcoal panel cutaway (here the board is empty with dashed cells and no gauges or needles); 12-04 used violet on paper (here only the dusk sky); 12-05 and 12-02 cast a faced desk object (the money brick here is money, not the AI, and the drone is the literal subject); Petrel and PetrelDock last starred on 2026-07-24 as a search-and-rescue pair, far outside the window."),
        "treatment": {"title": "The Lid", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "A faced bill-green money brick banded UP TO $50,000 already waddling at speed along a fat arrow across a plum-dusk Anchorage rooftop toward a slate drone pod with an oxblood POLICY 7.10 binder lying on its lid, the Chugach dark behind, the headline burned in",
                 "headline": "ANCHORAGE · UP TO $50,000", "name": "ANCHORAGE", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is money heading for a pod with a book on its lid; the last shot is the same pod, the lid resting on that book half open, the money waiting beside it."},
        "open_loop": {"plant_t": round(b_at(2), 3), "pay_t": b_at(19), "plant_glow_s": 0.5, "plant_sfx": "thud",
                      "what": "What is already sitting on that box? Planted when the money brick bumps the POLICY 7.10 binder lying on the pod's lid in the first two seconds; paid when the lid comes to rest on that same binder, half open, with the three blank boxes pinned to it."},
        "throughline": {"object": "the oxblood POLICY 7.10 binder", "lands_in_button": "the lid resting on the binder, half open",
                        "states": [
                            {"at_s": round(b_at(2), 3), "state": "T0 lying on the closed lid, the brick bumps it"},
                            {"at_s": b_at(8), "state": "T1 riding the open lid's back as Petrel rises"},
                            {"at_s": b_at(19), "state": "T2 the lid rests on it, half open"}]},
        "reveals": [
            {"t": b_at(5), "type": "build-on", "what": "the binder slams down on the desk with its FEBRUARY 20TH tab over the memo's DECEMBER 1ST tab, the order made physical", "hold_s": 0.6},
            {"t": b_at(14), "type": "scale-pullback", "what": "the PUBLIC DASHBOARD board slams up and the camera pulls back to show every dashed cell empty, the promised record at its full size", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.9}, {"line": 3, "offset": 0.0, "level": 1.1},
            {"line": 5, "offset": 0.0, "level": 0.85}, {"line": 6, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(8), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(19), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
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
