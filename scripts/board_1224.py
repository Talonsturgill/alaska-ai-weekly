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
PHONE = ("DIALPHONE, a tilted graphite phone with a brushed edge on a pale concrete plinth, a live dusk-riverbank viewfinder glowing on its screen under a row of knurled ivory dials "
         "(left to right SHUTTER, ISO, EXP, WB, FOCUS) with the yellow EXPOSURE dial in the centre, a three-lens camera cluster on its top corner and a round shutter button below (faceless, software never gets a face)")
THUMB = "the warm thumb in a rust parka cuff with cream fleece trim"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "click", PHONE + ", already upright with its dials raised under the softbox",
  "gets its yellow EXPOSURE dial clicked one detent by " + THUMB + " the instant the film opens, a yellow click ring flashing round the dial while the headline sits burned in",
  "eager", "YOUR THUMB TAKES BACK THE PHOTO", "the dial shivers on its detent and the viewfinder brightens a notch", ""),
 (2, 0, W("seventeen"), "stamp", "a starburst badge with an ivory rim and a graphite keyline",
  "drops in above the phone's top right corner and bounces once, the thumb still resting on the yellow dial",
  "proud", "1 OF 17 WINNERS", "the phone rocks a hair on its plinth from the landing", ""),
 (20, 0, W("hands"), "ratchet", THUMB,
  "turns the yellow dial a second detent and the grey viewfinder develops into a clear picture of a dusk riverbank on the Kuskokwim",
  "eager", "DUSK · KUSKOKWIM", "the screen glow climbs onto the thumb's nail", ""),
 (3, 1, 0.0, "whoosh", "the yellow click ring",
  "flies off the dial and becomes the pin ring on Bethel on a night diorama of Alaska, tundra moss and the silver Kuskokwim under an indigo field, cooling from yellow to yellow-white as it lands while the camera drops toward it",
  "warm", "BETHEL · ALASKA", "the pin pulses twice and settles", ""),
 (4, 1, W("Allen"), "pop", "a neutral Character rig stand-in for Andy Allen with a boxed name label",
  "rises up beside the Bethel pin, then turns toward the silver Kuskokwim, and the camera starts riding the river line west, no gag",
  "steady", "ANDY ALLEN · CO-FOUNDER · RAISED IN BETHEL", "the pin glow warms his side as he turns", ""),
 (22, 1, W("K"), "paper", "a KYUK credit card",
  "slides in under Allen's name box as the camera rides the river line, the pin ring still glowing behind",
  "even", "PER KYUK · ALASKA PUBLIC MEDIA", "the card settles with a small bounce", ""),
 (5, 2, 0.0, "ping", "the Bethel pin ring",
  "carries off the river line and matches onto one tile in a blue-hour wall of 17 award tiles, sixteen of them dim, the one tile under the ring the only lit square",
  "curious", "17 WINNERS", "the sixteen dim tiles hold still in a soft glow", ""),
 (23, 2, W("Camera"), "swell", "the lit award tile",
  "brightens and DialPhone rises inside it, dials up, as a name plate slides onto the tile's lower edge",
  "proud", "(NOT BORING) CAMERA", "the neighbouring tiles catch a little spill from its glow", ""),
 (6, 2, W("iPhone"), "thunk", "an ivory award stamp with a graphite keyline",
  "stamps onto the lit tile beside the name plate, and the tile hops forward out of the wall and settles",
  "delighted", "IPHONE APP OF THE YEAR · 2026", "a soft ring of dust puffs off the tile's edge", ""),
 (7, 3, 0.0, "clunk", "a MANUAL toggle on DialPhone's glass, seen from a high three-quarter about 40 degrees off vertical",
  "flips over and the glass splits along clean seams, its top edge receding",
  "wonder", "MANUAL", "the seams glint in the rim light", ""),
 (24, 3, W("dials"), "swoosh", "five knurled dials, left to right SHUTTER, ISO, EXP, WB and FOCUS, the yellow EXP dial in the centre, each short label billboarded on a tab just above its rim facing the screen",
  "spring up out of the split glass in a row above the viewfinder, the stagger running from the yellow EXP dial in the centre outward, each knurled side wall showing as it rises and each casting its own contact shadow",
  "wonder", "EXP · SHUTTER · ISO · WB · FOCUS", "the FOCUS dial rises a beat late and blurry, then snaps sharp", ""),
 (8, 4, W("Exposure"), "shimmer", "the yellow EXP dial",
  "clicks two detents under the thumb and the dusk riverbank in the viewfinder below brightens from murk to clear",
  "pleased", "EXPOSURE", "the thumb's nail catches the brighter screen glow", ""),
 (9, 4, W("shutter"), "snap", "the SHUTTER dial",
  "clicks and a gull crossing the viewfinder freezes dead mid-flap, one wing up and one eye wide and startled",
  "startled", "SHUTTER", "the frozen gull's eye darts sideways while its wings stay locked", ""),
 (10, 4, W("ISO"), "sizzle", "the ISO dial",
  "clicks and a fine grain fizzes into the viewfinder over the frozen gull",
  "curious", "ISO", "the grain settles into a fine even texture", ""),
 (25, 4, W("balance"), "bloom", "the WB dial",
  "sweeps and repaints the whole viewfinder from cold blue to amber",
  "delighted", "WHITE BALANCE", "the gull blinks once, still frozen", ""),
 (26, 4, W("focus"), "hum", "the FOCUS dial",
  "racks the riverbank soft and the frozen gull razor sharp",
  "pleased", "FOCUS", "the far bank melts into soft amber", ""),
 (11, 4, W("under"), "creak", THUMB,
  "spins the yellow dial with a flourish and the round shutter button flips over from its AUTO face to its MANUAL face, AUTO still printed on the back as it turns",
  "proud", "EACH ONE UNDER YOUR THUMB", "the button wobbles once on its hinge and settles on MANUAL", ""),
 (12, 5, 0.0, "thud", "a full-frame App Store listing page in paper white",
  "lands and fills the frame, its feature row carrying a small pale violet SIRI · VOICE CAPTURE chip beside the app's DialPhone icon",
  "earnest", "THE MAKER'S LISTING · SIRI · VOICE CAPTURE", "the page's bottom edge curls and flattens", ""),
 (27, 5, W("No"), "type", "the maker's line on the listing page",
  "types out in large graphite letters in straight quote marks, the violet Siri chip still in the same frame, then a small ink claim chip clips onto the quote's corner",
  "earnest", "\"NO AI OR OVER-PROCESSED PHOTOS.\" · APP STORE LISTING · THE MAKER'S CLAIM", "the claim chip swings once and hangs still", ""),
 (13, 6, 0.0, "riser", "the person, seen from their own side on the dusk Kuskokwim bank, a rust parka hood edge and a mittened hand in the foreground",
  "lifts the mittened hand away from DialPhone, propped on a small tripod a few steps off, by choice, and speaks, a pale violet voice ripple rolling from the hood toward the phone as its small SIRI badge glows",
  "curious", "SIRI · VOICE CAPTURE", "the ripple crosses the dusk air and the phone's edge glows violet",
  "rehook: the person is about to take the photo without touching the phone"),
 (28, 6, W("open"), "glass", "DialPhone's dark glass on the tripod",
  "wakes as the ripple reaches it and the app opens with its dials raised, the person's mitten still lowered at their side",
  "curious", "OPENS BY VOICE", "the dials rise a hair as the screen lights", ""),
 (14, 6, W("shoot"), "clack", "DialPhone's shutter",
  "fires on the person's spoken word in a white flash, and the viewfinder freezes into the riverbank photo they asked for while the hood tips in a small nod",
  "pleased", "SHOOTS BY VOICE", "the person's mitten gives a small satisfied clench", ""),
 (15, 7, W("eight"), "ratchet", "a zoom ring under the dials, seen in a side cutaway of the stack back in the studio",
  "clicks from 1x to 2x and on to 8x, and the viewfinder above zooms in until the gull fills it",
  "matter-of-fact", "2X · 8X ZOOM", "the dials ride a hair as the ring settles", ""),
 (29, 7, W("processing"), "slide", "a flat neutral silver APPLE PROCESSING layer",
  "slides in beneath the dials with no face and no menace, and on that same motion a RELEASE NOTE tag pins to the side of the stack, one world event, then a calm silver scan line passes through the zoomed gull and the thumb's next turn of the yellow dial still brightens it on top, both working at once",
  "even", "APPLE PROCESSING · RELEASE NOTE · BASIC AT 2X AND 8X", "the dials ride up a hair as the layer slides under them", ""),
 (17, 8, 0.115, "whoosh", "the whole DialPhone stack",
  "explodes apart in depth on the cut with an air release and three staggered layer clacks as the camera rises from the eye-level side view into a high orbit and pulls back wide, the silver APPLE PROCESSING layer underneath, the violet SIRI badge beside, the five dials on top and the thumb over the yellow one",
  "curious", "APPLE PROCESSING · SIRI · YOUR DIALS", "every layer stays lit and the thumb hovers over the yellow dial", ""),
 (19, 8, W("decides"), "chime", "a yellow ring",
  "lights round the one dial under the thumb after a held breath of silence, the only thing that brightens, while the silver layer and the violet badge stay lit and in place",
  "settled", "WHO DECIDES", "the thumb lowers toward the ringed dial", ""),
 (30, 9, 0.0, "fold", "the exploded stack",
  "starts folding back toward the plinth, layer by layer, and seats into DialPhone on the last word",
  "settled", "YOUR DIALS", "the plinth's contact shadow tightens as the stack seats", ""),
 (18, 9, 0.0, "click", "the thumb on the yellow dial",
  "clicks it with the exact frame-1 click ring, and the viewfinder under the dials shows the S4 dialled frame, the gull frozen mid-flap, amber white balance, focus racked sharp, held after the last word",
  "eager", "YOUR THUMB TAKES BACK THE PHOTO", "the yellow click ring flashes as it did in frame 1", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({1: "on-object", 2: "on-object", 6: "on-object", 7: "on-object", 12: "on-object", 13: "on-object", 15: "on-object", 16: "on-object", 18: "on-object", 19: "on-object",
                 20: "on-object", 21: "on-object", 30: "on-object", 23: "on-object", 24: "on-object", 27: "on-object", 28: "on-object", 29: "on-object", 5: "on-object"})
CLAIM_MAP = {1: ["c9"], 2: ["c3"], 20: ["narration"], 21: ["c9"], 3: ["c4"], 4: ["c4"], 22: ["c4"], 5: ["c3"], 23: ["c1"], 6: ["c1"],
             7: ["c9"], 24: ["c9"], 8: ["c9"], 9: ["c9"], 10: ["c9"], 25: ["c9"], 26: ["c9"], 11: ["c9"],
             12: ["c7", "c8"], 27: ["c7", "c8"], 13: ["c8"], 28: ["c8"], 14: ["c8"], 15: ["c17"], 16: ["c17"], 29: ["c17"],
             17: ["c17", "c8", "c9"], 19: ["c9"], 30: ["c9"], 18: ["c9"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "low", "studio-plinth-phone", "eye-level-immersive", "centered-hero-lowerthird", "assemble-build", "instrument-as-subject", "", "", "Thumb on the dial",
  "DialPhone on a concrete plinth in a blue-hour studio, a riverbank viewfinder on its screen, a lens cluster and a shutter button, its yellow EXPOSURE dial clicked by a warm thumb under the burned-in headline, the 1 OF 17 WINNERS badge drops in, the viewfinder develops and the thumb presses again"),
 (2, 1, "map-territory", "extreme-wide", "overhead", "alaska-night-diorama", "top-down-map", "map-territory", "push-in-only", "landscape-as-subject", "graphic-match", "match", "Raised in Bethel",
  "The yellow click ring becomes the Bethel pin on a night diorama of Alaska, a neutral stand-in for Andy Allen rises beside it and turns toward the Kuskokwim, the camera rides the river line and the KYUK credit slides in"),
 (3, 2, "wide-establish", "wide", "eye", "award-tile-wall", "eye-level-immersive", "grid-modular", "vertical-descent", "multiplicity-swarm", "carried-element", "carry", "App of the Year",
  "The pin ring matches onto one tile in a wall of 17 award tiles, sixteen dim, the tile lights with DialPhone and the (NOT BORING) CAMERA plate, and the IPHONE APP OF THE YEAR · 2026 stamp lands on it"),
 (4, 3, "macro-closeup", "close", "high", "phone-glass-dials", "exploded-diagram", "stacked-layers", "assemble-build", "instrument-as-subject", "push-in", "build", "The dials rise",
  "The signature: a high three-quarter on the glass, MANUAL flips, five dials rise in depth, each changes the dusk riverbank viewfinder on its own word (brighter, a gull frozen mid-flap, grain, blue to amber, focus racked), and the thumb spins yellow as the shutter button flips AUTO to MANUAL. The five dial hits play as one choreographed run, one motion each on the viewfinder at frame centre, the dial plate swapping in place with no new card entering"),
 (5, 5, "data-panel", "insert", "eye", "listing-page-fullframe", "instrument-screen", "single-object-void", "scroll-data", "data-as-subject", "mask-wipe", "travel", "The maker's line",
  "A full-frame paper-white App Store listing page with a small violet SIRI · VOICE CAPTURE chip in its feature row types \"No AI or over-processed photos.\" in straight quotes, the Siri chip in the same frame, and a THE MAKER'S CLAIM chip clips on"),
 (6, 6, "alt-vantage", "medium", "eye", "riverbank-person-side", "eye-level-immersive", "fullbleed-split", "radial-emanate", "instrument-as-subject", "hard-cut", "carry", "Siri shoots",
  "From the person's side on the dusk riverbank: a rust hood edge and a mitten lift away from DialPhone on its tripod by choice, a violet voice ripple rolls from the person, the app opens and the shutter fires on the spoken word"),
 (7, 7, "two-up", "medium", "eye", "stack-side-cutaway", "cross-section-cutaway", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "match-action", "travel", "Basic at 2x and 8x",
  "A side cutaway of the stack: the zoom ring clicks 2x then 8x and the viewfinder zooms till the gull fills it, then a neutral silver APPLE PROCESSING layer slides under the dials with a RELEASE NOTE tag pinning on in the same motion and scans the gull, and the thumb's turn still brightens it"),
 (8, 8, "wide-establish", "wide", "high", "exploded-stack-studio", "exploded-diagram", "stacked-layers", "push-in-only", "structure-as-subject", "pull-out", "build", "Who decides",
  "A new register on the cut: the stack explodes as the camera rises from S7's eye-level side view into a high orbit and pulls back wide, processing under, Siri beside, dials on top, a held silence and a yellow ring on the thumb's dial, then the stack folds back and the thumb clicks yellow over the S4 dialled frame, gull frozen, amber, sharp"),
]

AMBIENT = {1: "studio room tone and a soft softbox hum", 2: "a faint night wind over the tundra and the river", 3: "a quiet gallery room tone",
           4: "studio room tone and faint river water in the preview", 5: "studio room tone and a paper hush", 6: "a soft dusk wind over the river and the water's edge",
           7: "studio room tone and a low lens motor hum", 8: "studio room tone"}
CENTER = {1: "the yellow dial at x540 y900, the phone x380 to 700 y760 to 1180, headline y450 to 600, badge x760 to 1000 y620 to 760",
          2: "the Bethel pin at x400 y900 on the diorama, Allen's stand-in at x620 y880",
          3: "a 17-tile wall, 4 columns by 5 rows minus 3, tiles about 190 px with 24 px gutters across y440 to 1320, the lit tile in the centre column scaling to about 560 px wide on the name beat, the stamp at x700 y1000 on the tile",
          4: "the dial row across x170 to 910 y760 to 900 on a high three-quarter, SHUTTER ISO EXP WB FOCUS left to right, the yellow EXP dial 160 px across at x540, the viewfinder x180 to 740 y960 to 1300, the thumb lane from the lower right passing x760 y957 and x900 y1038, clear of the preview",
          5: "the listing page full frame, the quote x140 to 940 y700 to 1000, the Siri chip at x720 y1120 in the feature row",
          6: "the hood edge and mitten x60 to 380 y700 to 1300, DialPhone on its tripod at x680 y880, the Siri badge at x760 y820",
          7: "the stack cutaway across x180 to 900 y760 to 1100, the zoom ring at x540 y1150",
          8: "the exploded stack x260 to 820 y560 to 1280, the yellow dial at x540 y900"}
HERO = {
 1: ("DialPhone + five dials + the thumb + click ring + badge + plinth", "primary the yellow dial and thumb 55%, secondary the phone and dials 30%, tertiary the badge 15%"),
 2: ("Alaska diorama + Bethel pin + Allen stand-in with name box + KYUK credit", "primary the pin 45%, secondary Allen and his name box 40%, tertiary the river 15%"),
 3: ("17-tile award wall + the lit tile + DialPhone + name plate + award stamp", "primary the lit tile and stamp 50%, secondary DialPhone 30%, tertiary the sixteen dim tiles 20%"),
 4: ("glass seams + five rising dials + viewfinder preview + gull + AUTO/MANUAL shutter button + thumb", "primary the dials 45%, secondary the preview and gull 35%, tertiary the flipping button 20%"),
 5: ("full-frame listing page + quote + claim chip + Siri chip", "primary the quote 60%, secondary the Siri chip 25%, tertiary the claim chip 15%"),
 6: ("hood edge + mitten + voice ripple + DialPhone on a tripod + Siri badge + shutter flash", "primary the phone and flash 45%, secondary the person and ripple 40%, tertiary the river 15%"),
 7: ("stack cutaway + zoom ring + zoomed gull preview + silver processing layer + scan line + release note tag + dials", "primary the layer and scan 45%, secondary the dials turning 35%, tertiary the tag 20%"),
 8: ("exploded stack + processing layer + Siri badge + dials + thumb + yellow ring", "primary the yellow ring and thumb 45%, secondary the three layers 40%, tertiary the plinth 15%"),
}
PARTS = {1: 44, 2: 40, 3: 36, 4: 52, 5: 30, 6: 40, 7: 44, 8: 48}
KICKS = (14,)
CAMERA = {1: "craneDown", 2: "dollyThrough", 3: "riseWith", 4: "craneDown+dollyThrough", 5: "truckAcross", 6: "dollyThrough", 7: "truckAcross", 8: "orbitReveal"}

PALETTE = ("A blue-hour photo studio: indigo sweep #232A5C to #3A4A8C, a poured concrete plinth #CFC8BC rimmed #A89F92, DialPhone graphite #2E3036 with "
           "brushed aluminium #8C9099 and a #12141A screen, knurled bone dials #EDE7DA, DIAL YELLOW #FFC531 kept to the exposure dial and the person's choice, "
           "a neutral silver #AEB4C2 processing layer, a small lavender #B7A6F0 Siri badge, tan skin #E2A67E in a rust parka cuff #9A4A2C with cream trim #EFE6D2, "
           "indigo-night shadow #10132B; the night map in tundra moss #6E7F4E and river silver #C9D3DA")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-24", "slug": "your-thumb-takes-back-the-photo", "title": "Your Thumb Takes Back The Photo",
        "concept": ("Apple named (Not Boring) Camera its 2026 iPhone App of the Year, one of 17 App Store Award winners. KYUK reported on December 22nd that "
                    "co-founder Andy Allen grew up in Bethel. Manual mode puts exposure, shutter speed, ISO, white balance and focus under the user's thumb, "
                    "and the maker's App Store listing promises \"No AI or over-processed photos.\" The app still takes Siri voice commands to open and shoot, "
                    "and a release note says it uses Apple's own Basic processing at 2x and 8x zoom for now. The one point, it moves who decides, it doesn't ban AI. "
                    "Drawn as DIALPHONE, a faceless graphite phone whose glass raises five dials, the yellow exposure dial under a warm thumb. Software is never "
                    "a villain and never has a face. Never 'no AI' in our voice, never 'today', never that the company is in Alaska."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "exploded-diagram", "motion_vector": "assemble-build", "hero_treatment": "instrument-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "a camera app's dials standing up out of a phone under a person's thumb, then a calm look at the software still underneath", "palette": PALETTE,
                        "camera_strategy": "low front-on plinth portrait, an overhead night map dropped into, an eye-level award-tile wall, a high three-quarter on the glass as the dials rise, a full-frame listing page, the person's side on a dusk riverbank, a side cutaway, then a wide orbit pull-back that folds back to frame one",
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
                      "what": "The hook says the winner hands the photo back to your thumb, the middle shows each dial doing it, the rehook shows the person can also shoot by voice through Siri, the turn shows Apple's processing still underneath, and the button puts the dial back under the thumb, the frame-1 click"},
        "throughline": {"object": "the yellow EXPOSURE dial and its click ring", "lands_in_button": "the thumb clicks the yellow dial with the same click ring as frame 1",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 clicked by the thumb, the click ring flashes"},
                            {"at_s": b_at(3), "state": "T1 the click ring becomes the Bethel pin"},
                            {"at_s": b_at(11), "state": "T2 spun by the thumb as the shutter button flips AUTO to MANUAL, AUTO still on its back"},
                            {"at_s": b_at(29), "state": "T3 still brightening the zoomed gull on top of the processing layer"},
                            {"at_s": b_at(18), "state": "T4 clicked again, the frame-1 picture"}]},
        "reveals": [
            {"t": b_at(7), "type": "build-on", "what": "the glass splits and five dials rise off the phone in depth one after another, each with its label", "hold_s": 0.6},
            {"t": b_at(17), "type": "scale-pullback", "what": "the camera pulls back as the stack explodes apart, showing the processing layer under, Siri beside and the dials on top at once", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 1.05}, {"at_s": round(b_at(13) - 0.3, 3), "level": 0.5},
            {"at_s": round(b_at(14) - 0.5, 3), "level": 0.9}, {"at_s": round(b_at(14) - 0.45, 3), "level": 0.0}, {"at_s": round(b_at(14) - 0.02, 3), "level": 0.0},
            {"at_s": round(b_at(14), 3), "level": 1.1}, {"line": 7, "offset": 0.0, "level": 0.8},
            {"at_s": round(b_at(19) - 0.5, 3), "level": 0.8}, {"at_s": round(b_at(19) - 0.42, 3), "level": 0.0}, {"at_s": round(b_at(19) - 0.02, 3), "level": 0.0},
            {"at_s": round(b_at(19), 3), "level": 0.9}, {"line": 9, "offset": 0.0, "level": 1.0},
            {"at_s": round(b_at(18) - 0.05, 3), "level": 1.0}, {"at_s": round(b_at(18) + 0.03, 3), "level": 0.5},
            {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(13) - 0.3, 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(14) - 0.45, 3),
            "payoff_at": b_at(14), "button_pattern": "callback", "button_sfx": "the exact beat-1 click sample", "extra_dips": [], "ambience": ["room", "wind"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    # The button lands 0.12 s after the last word ends and holds through the 2.0 s tail (12-24 Gate 0C round 1).
    starts, _ = base.line_starts()
    last = max(k for k in starts if k != "end")
    dur = max(starts["end"] - starts[last], 0.5)
    for i, row in enumerate(B):
        if row[0] == 18:
            B[i] = (row[0], row[1], round(1 + 0.12 / dur, 4)) + row[3:]
    board, real = prev.build()
    # Shots 7 and 8 cut on their first beat, not the VO line start (12-24 Gate 0C round 2): the riverbank
    # holds the shutter payoff (and at least 1.3 s past it), and the pull-back starts on the explode beat.
    # build_scenes cuts at the shot's VO line start plus a declared cut_offset_s of at most 0.5 s, so the move is
    # clipped to that window and declared (real read: S7 at the shutter payoff + 1.3 s, S8 on the explode beat).
    bk = {b["key"]: b["at_s"] for b in board["beats"]}
    move = {7: (max(starts[7], round(bk[14] + 1.3, 3)), "holds the shutter payoff 1.3 s on the riverbank, the zoom ring lands on 'x'"),
            8: (bk[17], "the pull-back starts on the explode beat, on the spoken 'doesn't'")}
    for sh in board["shots"]:
        if sh["id"] in move:
            at, why = move[sh["id"]]
            ls0 = starts[sh["vo_line"]]
            off = round(min(0.5, max(0.0, at - ls0)), 3)
            sh["start_s"] = round(ls0 + off, 3)
            if off:
                sh["cut_offset_s"], sh["cut_reason"] = off, why
    for i, sh in enumerate(board["shots"]):
        nx = board["shots"][i + 1]["start_s"] if i + 1 < len(board["shots"]) else board["total_seconds"]
        sh["t"] = f"{sh['start_s']:.3f}-{nx:.3f}"
    total = board["total_seconds"]
    for bt in board["beats"]:
        if bt["draw"]["action"].startswith("clicks it with the exact frame-1"):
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
