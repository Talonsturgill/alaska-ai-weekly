#!/usr/bin/env python3
"""2026-12-24 "Your Thumb Takes Back The Photo": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1224.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1224.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
PHONE = ("DIALPHONE, a tilted graphite phone with a brushed edge on a pale concrete plinth, its glass raising four knurled ivory dials and one yellow EXPOSURE dial "
         "(faceless, software never gets a face)")
THUMB = "the warm thumb in a teal-green parka cuff"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "click", PHONE + ", already upright with its dials raised under the softbox",
  "gets its yellow EXPOSURE dial clicked one detent by " + THUMB + " the instant the film opens, a yellow click ring flashing round the dial while the headline sits burned in",
  "eager", "YOUR THUMB TAKES BACK THE PHOTO", "the dial shivers on its detent and the screen preview brightens a notch", ""),
 (2, 0, W("seventeen"), "stamp", "a starburst badge with a yellow rim",
  "drops in above the phone's top right corner and bounces once, the thumb still resting on the yellow dial",
  "proud", "1 OF 17 WINNERS", "the phone rocks a hair on its plinth from the landing", ""),
 (3, 1, 0.0, "whoosh", "the yellow click ring",
  "flies off the dial and becomes the pulsing pin ring on Bethel on a night diorama of Alaska, tundra moss and the silver Kuskokwim under an indigo field, the camera dropping toward the pin",
  "warm", "BETHEL · PER KYUK", "the pin pulses twice and settles", ""),
 (4, 1, W("Allen"), "pop", "a neutral Character rig stand-in for Andy Allen with a boxed name label",
  "rises up beside the Bethel pin and gives one small steady wave, no gag, while a KYUK credit card slides in under his name box",
  "steady", "ANDY ALLEN · CO-FOUNDER · RAISED IN BETHEL · PER KYUK", "the name box settles and the pin glow warms his side", ""),
 (5, 2, 0.0, "slide", "the Bethel pin ring",
  "irises the camera back out into the studio, where the same ring is now the rim of a plinth spotlight, DialPhone standing proud in it as a name plate slides onto the plinth face",
  "proud", "(NOT BORING) CAMERA", "the phone's brushed edge catches the rim light", ""),
 (6, 2, W("Year"), "thunk", "an award badge",
  "stamps onto the concrete plinth beside the name plate, and the phone hops on one corner and settles",
  "delighted", "IPHONE APP OF THE YEAR · 2026", "a little puff of concrete dust drifts off the plinth", ""),
 (7, 3, 0.0, "flip", "a MANUAL toggle on DialPhone's glass, seen top-down",
  "flips over, the glass splits along clean seams and five dials rise off it in depth with a staggered spring, each casting its own contact shadow as its label plate snaps on",
  "wonder", "MANUAL · EXPOSURE · SHUTTER · ISO · WHITE BALANCE · FOCUS", "the last dial, FOCUS, rises a beat late and blurry, then snaps sharp", ""),
 (8, 4, W("Exposure"), "shimmer", "the yellow EXPOSURE dial",
  "clicks two detents under the thumb and the viewfinder preview below the dials, a dusk riverbank on the Kuskokwim, brightens from murk to clear",
  "pleased", "EXPOSURE", "the thumb's nail catches the brighter screen glow", ""),
 (9, 4, W("shutter"), "snap", "the SHUTTER dial",
  "clicks and a gull crossing the preview freezes dead mid-flap, one wing up and one eye wide and startled, hanging in the air",
  "startled", "SHUTTER", "the frozen gull's eye darts sideways while its wings stay locked", ""),
 (10, 4, W("white"), "swish", "the WHITE BALANCE dial",
  "sweeps and repaints the whole preview from cold blue to amber, a fine ISO grain fizzing in as it passes, then the FOCUS dial racks the riverbank soft and the frozen gull razor sharp",
  "delighted", "ISO · WHITE BALANCE · FOCUS", "the gull blinks once, still frozen", ""),
 (11, 4, W("thumb"), "tear", THUMB,
  "spins the yellow dial with a flourish and a little AUTO sticker on the shutter button peels itself off, curls up and settles in the corner like a sleeping cat",
  "proud", "EACH ONE UNDER YOUR THUMB", "the curled sticker gives one sleepy twitch", ""),
 (12, 5, 0.0, "thud", "an APP STORE LISTING card in paper white",
  "lands with a slap on the plinth beside the phone, unrolls and types the maker's line in straight quote marks, then a small ink claim chip clips onto its corner",
  "earnest", "\"NO AI OR OVER-PROCESSED PHOTOS.\" · APP STORE LISTING · THE MAKER'S CLAIM", "the card's bottom edge curls and flattens", ""),
 (13, 6, 0.0, "hum", "a small pale violet SIRI · VOICE CAPTURE badge at DialPhone's side edge",
  "glows on and a soft voice ripple rolls out across the dials while the thumb hovers mid-reach toward the shutter",
  "curious", "SIRI · VOICE CAPTURE", "the dials tremble in the ripple and the thumb pauses",
  "rehook: the shutter is about to fire without the thumb"),
 (14, 6, W("shoot"), "clack", "DialPhone's shutter",
  "fires on its own in a white flash, and the thumb, caught mid-reach, flinches and slowly pulls back as the preview freezes into a taken photo",
  "startled", "OPENS AND SHOOTS BY VOICE", "the thumb curls back an inch and hangs there, unsure", ""),
 (15, 7, W("two"), "ratchet", "a zoom ring under the dials, seen in a side cutaway of the stack",
  "clicks from 1x to 2x and on to 8x, and on 8x a flat neutral silver APPLE PROCESSING layer slides in beneath the dials, with no face and no menace",
  "matter-of-fact", "2X · 8X · APPLE PROCESSING", "the dials ride up a hair as the layer slides under them", ""),
 (16, 7, W("note"), "pin", "a RELEASE NOTE tag",
  "pins to the silver layer's edge while the dials on top keep turning under the thumb, both just sitting there in the stack",
  "even", "RELEASE NOTE · BASIC AT 2X AND 8X", "the thumb gives the yellow dial one calm turn on top of the layer", ""),
 (17, 8, 0.15, "hum", "the whole DialPhone stack",
  "explodes apart in depth as the camera pulls back wide, the silver APPLE PROCESSING layer underneath, the violet SIRI badge beside, the five dials on top and the thumb over the yellow one",
  "curious", "APPLE PROCESSING · SIRI · YOUR DIALS", "every layer stays lit and the thumb hovers over the yellow dial", ""),
 (19, 8, W("decides"), "chime", "a yellow ring",
  "lights round the one dial under the thumb, the only thing that brightens, while the silver layer and the violet badge stay lit and in place",
  "settled", "WHO DECIDES", "the thumb lowers toward the ringed dial", ""),
 (18, 9, 0.0, "click", "the exploded stack",
  "folds back into DialPhone on its plinth and the thumb settles onto the yellow dial and clicks it, the exact frame-1 picture, held after the last word",
  "eager", "YOUR THUMB TAKES BACK THE PHOTO", "the yellow click ring flashes as it did in frame 1", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({1: "on-object", 2: "on-object", 6: "on-object", 7: "on-object", 12: "on-object", 13: "on-object", 15: "on-object", 16: "on-object", 18: "on-object", 19: "on-object"})
CLAIM_MAP = {1: ["c9"], 2: ["c3"], 3: ["c4"], 4: ["c4"], 5: ["c1"], 6: ["c1"], 7: ["c9"], 8: ["c9"], 9: ["c9"], 10: ["c9"], 11: ["c9"],
             12: ["c7"], 13: ["c8"], 14: ["c8"], 15: ["c17"], 16: ["c17"], 17: ["c17", "c8", "c9"], 19: ["c9"], 18: ["c9"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "low", "studio-plinth-phone", "eye-level-immersive", "centered-hero-lowerthird", "assemble-build", "instrument-as-subject", "", "", "Thumb on the dial",
  "DialPhone on a concrete plinth in a blue-hour studio, its yellow EXPOSURE dial clicked by a warm thumb under the burned-in headline, and the 1 OF 17 WINNERS badge drops in"),
 (2, 1, "map-territory", "extreme-wide", "overhead", "alaska-night-diorama", "top-down-map", "map-territory", "push-in-only", "landscape-as-subject", "graphic-match", "match", "Raised in Bethel",
  "The yellow click ring becomes the Bethel pin on a night diorama of Alaska, and a neutral stand-in for Andy Allen rises beside it with his name box and the KYUK credit"),
 (3, 2, "wide-establish", "wide", "eye", "studio-sweep-award", "eye-level-immersive", "single-object-void", "vertical-descent", "instrument-as-subject", "carried-element", "carry", "App of the Year",
  "The pin ring irises back into the studio as the plinth spotlight, the (NOT BORING) CAMERA name plate slides on and the IPHONE APP OF THE YEAR · 2026 badge stamps down"),
 (4, 3, "macro-closeup", "close", "overhead", "phone-glass-dials", "exploded-diagram", "stacked-layers", "assemble-build", "instrument-as-subject", "push-in", "build", "The dials rise",
  "The signature: top-down on the glass, MANUAL flips, five dials rise in depth, each changes the dusk riverbank preview (brighter, a gull frozen mid-flap, blue to amber, focus racked), and the thumb spins yellow as the AUTO sticker peels off"),
 (5, 5, "push-detail", "insert", "eye", "listing-card", "instrument-screen", "single-object-void", "scroll-data", "data-as-subject", "mask-wipe", "travel", "The maker's line",
  "A paper-white APP STORE LISTING card unrolls and types \"No AI or over-processed photos.\" in straight quotes, and a THE MAKER'S CLAIM chip clips on"),
 (6, 6, "alt-vantage", "close", "low", "phone-side-edge", "eye-level-immersive", "centered-hero-lowerthird", "radial-emanate", "instrument-as-subject", "hard-cut", "carry", "Siri shoots",
  "Low on the phone's edge: the violet SIRI badge glows, a voice ripple crosses the dials and the shutter fires on its own as the thumb flinches and pulls back"),
 (7, 7, "two-up", "medium", "eye", "stack-side-cutaway", "cross-section-cutaway", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "match-action", "travel", "Basic at 2x and 8x",
  "A side cutaway of the stack: the zoom ring clicks 2x then 8x, a neutral silver APPLE PROCESSING layer slides in under the dials, a RELEASE NOTE tag pins on, and the dials keep turning on top"),
 (8, 8, "wide-establish", "wide", "high", "exploded-stack-studio", "exploded-diagram", "stacked-layers", "push-in-only", "structure-as-subject", "pull-out", "build", "Who decides",
  "Pull back wide on the exploded stack, processing under, Siri beside, dials on top, a yellow ring on the thumb's dial, then the stack folds back to the frame-1 picture as the thumb clicks yellow"),
]

AMBIENT = {1: "studio room tone and a soft softbox hum", 2: "a faint night wind over the tundra and the river", 3: "studio room tone",
           4: "studio room tone and faint river water in the preview", 5: "studio room tone and a paper hush", 6: "studio room tone",
           7: "studio room tone and a low lens motor hum", 8: "studio room tone"}
CENTER = {1: "the yellow dial at x540 y900, the phone x380 to 700 y760 to 1180, headline y450 to 600, badge x760 to 1000 y620 to 760",
          2: "the Bethel pin at x400 y900 on the diorama, Allen's stand-in at x620 y880",
          3: "the phone on the plinth at x540 y900, the badge at x760 y1080 on the plinth face",
          4: "the dial row across x200 to 880 y760 to 900, the viewfinder preview x260 to 820 y960 to 1300",
          5: "the listing card x140 to 940 y600 to 1100",
          6: "the phone edge and the shutter at x540 y880, the Siri badge at x700 y820",
          7: "the stack cutaway across x180 to 900 y760 to 1100, the zoom ring at x540 y1150",
          8: "the exploded stack x260 to 820 y560 to 1280, the yellow dial at x540 y900"}
HERO = {
 1: ("DialPhone + five dials + the thumb + click ring + badge + plinth", "primary the yellow dial and thumb 55%, secondary the phone and dials 30%, tertiary the badge 15%"),
 2: ("Alaska diorama + Bethel pin + Allen stand-in with name box + KYUK credit", "primary the pin 45%, secondary Allen and his name box 40%, tertiary the river 15%"),
 3: ("plinth + DialPhone + name plate + award badge", "primary the badge stamp 50%, secondary the phone 35%, tertiary the plinth dust 15%"),
 4: ("glass seams + five rising dials + viewfinder preview + gull + AUTO sticker + thumb", "primary the dials 45%, secondary the preview and gull 35%, tertiary the sticker 20%"),
 5: ("listing card + quote + claim chip", "primary the quote 65%, secondary the chip 20%, tertiary the phone edge 15%"),
 6: ("phone edge + Siri badge + voice ripple + shutter flash + thumb", "primary the shutter and thumb 55%, secondary the Siri badge 30%, tertiary the ripple 15%"),
 7: ("stack cutaway + zoom ring + silver processing layer + release note tag + dials", "primary the layer sliding 45%, secondary the dials turning 35%, tertiary the tag 20%"),
 8: ("exploded stack + processing layer + Siri badge + dials + thumb + yellow ring", "primary the yellow ring and thumb 45%, secondary the three layers 40%, tertiary the plinth 15%"),
}
PARTS = {1: 44, 2: 40, 3: 36, 4: 52, 5: 30, 6: 40, 7: 44, 8: 48}
KICKS = (14,)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "riseWith", 4: "craneDown+dollyThrough", 5: "truckAcross", 6: "dollyThrough", 7: "truckAcross", 8: "orbitReveal"}

PALETTE = ("A blue-hour photo studio: indigo sweep #232A5C to #3A4A8C, a poured concrete plinth #CFC8BC rimmed #A89F92, DialPhone graphite #2E3036 with "
           "brushed aluminium #8C9099 and a #12141A screen, knurled bone dials #EDE7DA, DIAL YELLOW #FFC531 kept to the exposure dial and the person's choice, "
           "a neutral silver #AEB4C2 processing layer, a small lavender #B7A6F0 Siri badge, tan skin #E2A67E in a fir-teal parka cuff #2F6B5E, "
           "indigo-night shadow #10132B; the night map in tundra moss #6E7F4E and river silver #C9D3DA")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-24", "slug": "your-thumb-takes-back-the-photo", "title": "Your Thumb Takes Back The Photo",
        "concept": ("Apple named (Not Boring) Camera its 2026 iPhone App of the Year, one of 17 App Store Award winners. KYUK reported on December 22nd that "
                    "co-founder Andy Allen grew up in Bethel. Manual mode puts exposure, shutter speed, ISO, white balance and focus under the user's thumb, "
                    "and the maker's App Store listing promises \"No AI or over-processed photos.\" The app still takes Siri voice commands to open and shoot, "
                    "and a release note says it falls back to Apple's Basic processing at 2x and 8x zoom. The one point, it moves who decides, it doesn't ban AI. "
                    "Drawn as DIALPHONE, a faceless graphite phone whose glass raises five dials, the yellow exposure dial under a warm thumb. Software is never "
                    "a villain and never has a face. Never 'no AI' in our voice, never 'today', never that the company is in Alaska."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "exploded-diagram", "motion_vector": "assemble-build", "hero_treatment": "instrument-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "a camera app's dials standing up out of a phone under a person's thumb, then a calm look at the software still underneath", "palette": PALETTE,
                        "camera_strategy": "low front-on plinth portrait, an overhead night map dropped into, a wide studio rise, top-down on the glass as the dials rise, a flat card, a low edge close, a side cutaway, then a wide orbit pull-back that folds back to frame one",
                        "light_story": "one warm softbox in a blue-hour studio, the yellow dial always the hottest point, the screen and viewfinder self-lit, a violet Siri pulse and a cool flat silver layer for the software",
                        "metaphor": "round dials rising out of a flat slab of glass, the person's choices standing up over the automatic layer that stays underneath"},
        "signature_shot": 4,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-23 sunlit teal water and a teal bathymetric chart #0F2E30 with salmon-pink people and a lamp-gold beam, a vertical "
                            "cross-section stack; 12-22 a periwinkle clinic #9AA6D6 over an aubergine floor #3B2340 with a maple counter, a horizontal traverse of an exam suite; "
                            "12-18 one pendant cone in an umber room on ivory oilcloth. This film is a blue-hour photo studio, an indigo sweep #232A5C with a grey concrete "
                            "plinth and one yellow #FFC531 accent, no water, no teal field, no wood, no paper table, no snow. The motion is assemble-build (dials rising out "
                            "of glass, a stack exploding and folding back), the point of view exploded-diagram, and the hero a faceless tool rather than a faced character, "
                            "unlike Wedge (12-23) and Hark (12-22). Against HoldPhone (12-16), the last phone: a graphite pocket camera-phone with dials, not a beige desk set, "
                            "and no cord, no hold music, no face."),
        "treatment": {"title": "Your Thumb Takes Back The Photo", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[4:6])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "DialPhone, a graphite phone on a pale concrete plinth in an indigo blue-hour studio, its five dials already raised, a warm thumb pressing the yellow EXPOSURE dial with a yellow click ring flashing, the headline YOUR THUMB TAKES BACK THE PHOTO burned in above",
                 "headline": "YOUR THUMB TAKES BACK THE PHOTO", "name": "(Not Boring) Camera", "motion_by_s": 0.3,
                 "loopback": "The last beat folds the exploded stack back into DialPhone on its plinth and the thumb clicks the yellow dial with the same click ring, the frame-1 picture, so the loop reads as one motion."},
        "open_loop": {"plant_t": b_at(1), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "click",
                      "what": "The hook says the winner hands the photo back to your thumb, the middle shows each dial doing it, the rehook shows Siri can still shoot without the thumb, the turn shows Apple's processing still underneath, and the button puts the dial back under the thumb, the frame-1 click"},
        "throughline": {"object": "the yellow EXPOSURE dial and its click ring", "lands_in_button": "the thumb clicks the yellow dial with the same click ring as frame 1",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 clicked by the thumb, the click ring flashes"},
                            {"at_s": b_at(3), "state": "T1 the click ring becomes the Bethel pin"},
                            {"at_s": b_at(11), "state": "T2 spun by the thumb as the AUTO sticker peels off"},
                            {"at_s": b_at(16), "state": "T3 still turning on top of the processing layer"},
                            {"at_s": b_at(18), "state": "T4 clicked again, the frame-1 picture"}]},
        "reveals": [
            {"t": b_at(7), "type": "build-on", "what": "the glass splits and five dials rise off the phone in depth one after another, each with its label", "hold_s": 0.6},
            {"t": b_at(17), "type": "scale-pullback", "what": "the camera pulls back as the stack explodes apart, showing the processing layer under, Siri beside and the dials on top at once", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(13) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(14), 3), "level": 1.1}, {"line": 7, "offset": 0.0, "level": 0.8}, {"line": 9, "offset": 0.0, "level": 1.0},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(13) - 0.3, 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(14) - 0.25, 3),
            "payoff_at": b_at(14), "button_pattern": "callback", "extra_dips": [], "ambience": ["room"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    # The button lands 0.4 s after the last word ends and holds through the 2.0 s tail (as 12-23's Gate 0C round 2).
    starts, _ = base.line_starts()
    last = max(k for k in starts if k != "end")
    dur = max(starts["end"] - starts[last], 0.5)
    for i, row in enumerate(B):
        if row[0] == 18:
            B[i] = (row[0], row[1], round(1 + 0.4 / dur, 4)) + row[3:]
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        if bt["draw"]["action"].startswith("folds back into DialPhone"):
            bt["phrase"] = "thumb."
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1224Ids.ts").write_text(
        "// GENERATED by scripts/board_1224.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
