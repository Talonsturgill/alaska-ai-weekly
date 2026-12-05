#!/usr/bin/env python3
"""2026-12-05 "Dottie and the Rock": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1205.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1205.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
DOT = "DOTTIE, a lemon bingo dauber with a face: a squat rounded bottle with round lens eyes and a round felt nib that prints one dot"
ROCKY = "ROCKY, an oval lichen boulder the size and shape of a caribou from the air, a pale lichen patch where a caribou's pale rump would be, dot eyes and a heavy brow"
PHOTO = "a lit summer tundra survey photo, caribou seen from above as soft brown ovals with pale rumps"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "pop", "caribou inside " + PHOTO + ", seen up close at caribou scale", "take orange dots one by one as a dot hovers over " + ROCKY + " beside them, wavers, and skips him", "smug", "FISH AND GAME MARKED 107,527 CARIBOU", "Rocky watches the dot pass him by", ""),
 (19, 0, W("thousand"), "whirr", "the camera", "pulls up out of the photo as the orange ripple races across its whole herd and a steel odometer with orange trim spins its digits", "steady", "107,527", "the caribou keep grazing under their dots", ""),
 (2, 0, W("survey"), "ratchet", "the steel odometer", "locks on 107,527 with a hard stop beside the whole photo on a graphite light table lit from below", "steady", "IN SURVEY PHOTOS", "one caribou glances up at its dot and goes back to grazing", ""),
 (3, 1, 0.0, "whoosh", "the survey photo", "shrinks into one tile of a 5 by 5 contact sheet of 25 lit photos while an Alaska outline with five herd pins inks on beside it", "curious", "25 PHOTOS · 5 HERDS", "Rocky's oval stays in his tile's corner, still undotted", ""),
 (4, 1, W("photos."), "click", "the Fortymile pin on the Alaska outline", "pulses orange as the Yukon border inks in beside it and the Fortymile row of five tiles lights", "steady", "FORTYMILE · 13,651 MARKED", "a small tag on the pin reads ONE HERD · TWO COUNTRIES · DECEMBER 3RD", ""),
 (5, 2, 0.0, "drone", "a cream bush plane on wheels with teal trim and a survey pod under its belly", "crosses summer tundra and a far Alaska range at survey height, its shadow sliding over the ground", "steady", "ABOUT 450 M UP", "the pod's lens blinks", ""),
 (6, 2, W("slow"), "rustle", "a survey photo", "unspools from the pod like a receipt past the bottom of the frame while a small faced steel tally counter on the tundra clicks frantically and sweats", "strained", "UP TO 25,000 x 25,000 PIXELS", "the tally counter dabs its brow", ""),
 (8, 3, 0.0, "boing", DOT, "drops onto a cool white lab bench beside a Sherbrooke pennant as the unspooled photo, still wearing its orange dots, lands on the bench", "eager", "UNIVERSITE DE SHERBROOKE · QUEBEC", "the pennant flutters", ""),
 (9, 3, W("trained"), "bubble", DOT, "dips its nib to the photo and pale orange copies of every dot peel up and stream into its window, which fills lemon, while Fish and Game's orange dots stay on the photo", "proud", "TRAINED ON THOSE MARKS", "the window glows as it fills", ""),
 (10, 4, 0.0, "slide", "a fresh survey photo with a cream NEVER TRAINED ON label", "slides under DOTTIE, who dabs lemon dots across its caribou in a quick strike-and-rebound rhythm", "eager", "PHOTOS IT NEVER TRAINED ON", "lemon dots ripple across the photo", ""),
 (11, 4, W("percent"), "thud", "two count towers, Fish and Game's orange and DOTTIE's lemon", "build up side by side and land a hair apart as a starburst bursts between them", "proud", "TOTAL OFF BY 0.1%", "DOTTIE puffs up", ""),
 (12, 5, 0.0, "press", DOT, "dabs a lemon dot on ROCKY's oval back with the same confident strike it gave every caribou", "proud", "FALSE ALARM", "ROCKY looks up at the dot, then slowly at the camera", "rehook: the confident machine dots the look-alike rock planted in frame 1"),
 (13, 5, W("logs,"), "clack", "ROCKY, a log, a snow patch and a wave crest", "pop up out of the photo as die-cut cutouts and stand in a row in front of a lineup wall with height lines, each wearing a lemon dot, the wave catching its dot with a splash last", "wary", "ROCKS · LOGS · SNOW PATCHES · WAVES", "the log shuffles a step away from the snow patch", ""),
 (14, 6, 0.0, "creak", "a framed card", "drops onto the lineup wall on a nail and swings, showing five photos of one herd under a small CENTRAL ARCTIC nameplate", "steady", "ANOTHER YEAR · 5 PHOTOS · 1 HERD", "Rocky eyes the card", ""),
 (15, 6, W("herd."), "flip", "the log", "edges back into line and bumps the card's frame, and a plain ink-ruled tag drops loose on its string and swings", "steady", "OFF BY 3.1%", "the card rocks on its nail", ""),
 (16, 7, 0.0, "pencil", "frame 1's survey photo, every caribou wearing a lemon dot, on the cool lab bench", "returns as a person's hand with a graphite pencil enters and ticks the dots one by one", "calm", "THE AUTHORS SAY · HUMAN REVIEW STILL NECESSARY", "each graphite tick lands beside a lemon dot", ""),
 (17, 7, W("confirm"), "tear", "the graphite pencil", "reaches ROCKY and lifts his lemon dot off like a sticker as the camera pushes in tight on him and he sighs", "relieved", "HUMAN REVIEW STILL NECESSARY", "ROCKY settles back, undotted again", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 3: "lower-third", 5: "lower-third", 8: "lower-third", 11: "lower-third", 13: "lower-third", 17: "lower-third"})
CLAIM_MAP = {1: ["c6"], 19: ["c6"], 2: ["c6"], 3: ["c6"], 4: ["c7", "c2", "c1"], 5: ["c3"], 6: ["c4", "c5"], 8: ["c8"], 9: ["c8", "c6"],
             10: ["c9"], 11: ["c9"], 12: ["c11"], 13: ["c11"], 14: ["c13"], 15: ["c10"], 16: ["c14"], 17: ["c14"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "overhead", "light-table-photo", "top-down-map", "grid-modular", "vertical-rise", "multiplicity-swarm", "", "", "107,527 dots",
  "Open inside a survey photo at caribou scale: caribou take orange dots and a dot hovers over Rocky, a caribou-shaped lichen boulder, and skips him; the camera pulls up out of the photo onto a graphite light table lit from below, the odometer locks on 107,527, and the photo becomes one of 25 tiles beside an Alaska outline whose Fortymile pin straddles the Yukon border"),
 (2, 2, "alt-vantage", "extreme-wide", "eye", "tundra-sky", "orbital-aerial", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "travel", "The survey",
  "A cream bush plane on wheels crosses July tundra under a big sky with a survey pod on its belly, a photo unspools from the pod past the frame edge and a small steel tally counter sweats against it"),
 (3, 3, "subject-portrait", "medium", "high", "sherbrooke-lab-bench", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "single-organic-hero", "carried-element", "carry", "Dottie",
  "The unspooled photo lands on a cool white Sherbrooke lab bench still wearing its orange dots; Dottie, a lemon dot dauber, drinks pale copies of the dots, dabs lemon dots across a NEVER TRAINED ON photo, and two count towers land a hair apart under TOTAL OFF BY 0.1%"),
 (4, 5, "two-up", "wide", "eye", "lineup-wall", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "carry", "False alarms",
  "Dottie dabs Rocky as confidently as any caribou, then Rocky, a log, a snow patch and a wave pop out of the photo as die-cut cutouts in front of a lineup wall, each wearing a lemon dot, and a framed card of five photos of one herd takes a plain OFF BY 3.1% tag"),
 (5, 7, "push-detail", "insert", "eye", "sherbrooke-lab-bench", "macro-closeup", "single-object-void", "push-in-only", "single-organic-hero", "match-cut", "match", "A person checks",
  "Frame 1's photo returns on the lab bench covered in lemon dots, a person's graphite pencil ticks each one and lifts Rocky's dot off as the camera pushes in tight on Rocky's settle"),
]

AMBIENT = {1: "a quiet room, a light table's hum", 2: "wind over tundra, a plane engine", 3: "a quiet lab, a bench fan",
           4: "a quiet room", 5: "a quiet lab, a pencil on paper"}
CENTER = {1: "Rocky and the caribou at x540 y900", 2: "the plane at x540 y760", 3: "Dottie at x540 y980", 4: "Rocky at x540 y1000", 5: "Rocky at x540 y900"}
HERO = {
 1: ("caribou + orange dots + Rocky + survey photo + steel odometer + 25 tile sheet + Alaska outline with the Yukon border", "primary Rocky and the dot that skips him 45%, secondary the dotted caribou 30%, tertiary the odometer 25%"),
 2: ("cream bush plane + survey pod + unspooling photo + steel tally counter + tundra", "primary the plane 45%, secondary the photo 35%, tertiary the tally counter 20%"),
 3: ("Dottie the dauber + Sherbrooke pennant + dotted photo + NEVER TRAINED ON photo + two count towers", "primary Dottie 50%, secondary the towers 30%, tertiary the photos 20%"),
 4: ("Rocky + log + snow patch + wave cutouts + lineup wall + framed card", "primary Rocky 45%, secondary the lineup 35%, tertiary the card 20%"),
 5: ("Rocky + survey photo + lemon dots + graphite pencil and hand", "primary Rocky 50%, secondary the pencil 30%, tertiary the dots 20%"),
}
PARTS = {1: 48, 2: 42, 3: 46, 4: 44, 5: 44}
KICKS = (2, 12)
CAMERA = {1: "riseWith", 2: "truckAcross", 3: "dollyThrough", 4: "truckAcross", 5: "dollyThrough"}

PALETTE = ("Bright under-lit light table: graphite housing #1B2228 around warm glowing glass #FFF4DC; July tundra photos in moss green #7BA05B, sedge #C8B35A and pond blue #5D8496; "
           "a clear white lab bench #EEF2F3; Fish and Game orange #FF7A1A dots, machine lemon #F7D23E dots, a graphite pencil #3A4047, granite #8E9497")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-05", "slug": "dottie-and-the-rock", "title": "Dottie and the Rock",
        "concept": ("Fish and Game marked 107,527 caribou in 25 hand-picked survey photos of five herds, each one a dot, and Universite de Sherbrooke researchers in Quebec trained a machine on those marks. "
                    "On held-back photos its total came within a tenth of a percent of Fish and Game's count; its false alarms are often rocks, logs, snow patches and waves, its only other-year test was five photos of one herd, and the authors say a person still has to confirm the count. "
                    "The film opens inside a survey photo at caribou scale: caribou take orange dots (Fish and Game's colour) and a dot hovers over ROCKY, a caribou-shaped lichen boulder, and skips him; the camera rises out onto a graphite light table lit from below and the photo becomes one of 25 tiles beside an Alaska outline whose Fortymile pin straddles the Yukon border; "
                    "a cream bush plane's belly pod unspools a photo that never ends while a steel tally counter sweats; the photo lands on a cool white Sherbrooke lab bench where DOTTIE, a lemon bingo dauber with a face, drinks pale copies of the orange dots (the originals stay) and dabs lemon dots across a NEVER TRAINED ON photo until two towers land a hair apart; "
                    "it dabs Rocky as confidently as any caribou, the rock, a log, a snow patch and a wave pop out as die-cut cutouts before a lineup wall, and a framed card of five photos of one herd takes a plain OFF BY 3.1% tag; "
                    "the close returns frame 1's photo to the lab bench, lemon-dotted, where a person's graphite pencil ticks each dot and lifts Rocky's off as the camera pushes in tight on him."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "top-down-map", "motion_vector": "radial-emanate", "hero_treatment": "multiplicity-swarm", "layout": "grid-modular",
                        "register": "tactile-collage", "palette": PALETTE, "camera_strategy": "dolly-through",
                        "light_story": "noon-hard",
                        "metaphor": "a dot dauber that learned to put dots where Fish and Game put them, and the caribou-shaped rock it can't tell from a caribou"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-04 a warm diazo whiteprint drafting world with violet ruling, an isometric sandstone block and one magenta line; 12-03 open sea in breaking-cloud daylight with an orange boat; "
                            "12-02 a lamplit honey-oak desk with an amber lamp and a faced desk tool giving mustard marks to a human hand; 12-01 peach-rose alpenglow over Turnagain snow with a faced snow core. This film is a graphite light table lit from below (no lamp, no wood, no brass) and a cool white lab bench, "
                            "saturated July tundra photos, a lemon dot dauber hero and a caribou-shaped faced boulder, and a two-colour dot grammar (Fish and Game orange, machine lemon). It opens INSIDE a photo at caribou scale and rises out, and closes pushed in tight on the rock, where 12-04 opened and closed on the same overhead plan. "
                            "Honest overlaps: 12-02 also had a faced tool making yellow marks and a human hand in the button (here the marks are dots on aerial photos, the hand only checks them with a graphite pencil, and there is no office or lamp); 11-05's StampBot was a faced stamper, so the hero is a felt-nib dauber, not a stamp; "
                            "11-29 had green Interior forest from above (here tundra photos on a light table); 11-14 had an aerial SurveyPod (here a bush plane and an unspooling photo, no seals)."),
        "treatment": {"title": "Dottie and the Rock", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Inside a lit summer tundra survey photo at caribou scale, orange dots already landing on calm caribou by 0.3 s and one dot wavering over Rocky, a caribou-shaped lichen boulder, then skipping him, the headline burned in",
                 "headline": "FISH AND GAME MARKED 107,527 CARIBOU", "name": "FISH AND GAME", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is Rocky skipped by a dot among dotted caribou, close; the last shot pushes in tight on Rocky in the same photo as a person's pencil lifts the machine's dot off him, undotted again."},
        "open_loop": {"plant_t": round(b_at(1), 3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "pop",
                      "what": "Why did the dot skip that caribou? Planted when an orange dot wavers over Rocky and passes him by; paid when the machine dots him like a caribou and a person's pencil lifts that dot off as the VO says a person still has to confirm the count."},
        "throughline": {"object": "ROCKY, the caribou-shaped rock", "lands_in_button": "ROCKY undotted again, close",
                        "states": [
                            {"at_s": round(b_at(1), 3), "state": "T0 skipped by Fish and Game's dot in frame 1's photo"},
                            {"at_s": b_at(12), "state": "T1 dotted by the machine like a caribou"},
                            {"at_s": b_at(17), "state": "T2 his dot lifted off by a person's pencil, undotted again"}]},
        "reveals": [
            {"t": b_at(3), "type": "scale-pullback", "what": "the one survey photo shrinks into a tile of a 25 photo sheet beside an Alaska outline with five herd pins", "hold_s": 0.6},
            {"t": b_at(11), "type": "build-on", "what": "two count towers build up side by side and land a hair apart under TOTAL OFF BY 0.1%", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.9}, {"line": 3, "offset": 0.0, "level": 1.05},
            {"line": 5, "offset": 0.0, "level": 1.1}, {"line": 7, "offset": 0.0, "level": 0.85},
            {"at_s": round(b_at(16) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(16) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(16) - 0.5, 3), "riser_at": round(b_at(10), 3), "silence_at": round(b_at(16) - 0.5, 3),
            "payoff_at": b_at(16), "button_pattern": "callback", "interrupt_at": b_at(12), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1205Ids.ts").write_text(
        "// GENERATED by scripts/board_1205.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
