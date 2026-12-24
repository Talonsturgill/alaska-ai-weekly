#!/usr/bin/env python3
"""2026-12-22 "The Bar for These Ears": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1222.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1222.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
HARK = ("HARK, a squat cream enamel tabletop listening puck with two polished copper ear-trumpet cups on swivel stalks, dot eyes on a plum-grey mesh band, "
        "a paper-slot mouth and one pencil arm (the ambient AI scribe)")
ROOM = "in the periwinkle orthopedic exam room under low December window light from screen left, its window onto snow and spruce"
YARD = "the pale ash yardstick (HeightChart standing vertical, no printed numbers)"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", "34 ivory-rose paper award checks on a maple exam-room counter " + ROOM + ", the tallest (about 200 px wide and 420 px tall at x540) in front and the other 33 narrow bars receding in two staggered ranks either side",
  "riffle in a row and the tallest one rockets up above the rest on a rising whoosh with a squash and settle as the headline plate sits burned in and a floor plate slides in under the ranks",
  "proud", "34 AWARDS · $12,151,966.91",
  "the shorter checks lean back to look up at the tall one", ""),
 (3, 0, W("comes"), "boing", "two copper ear cups (" + HARK + ")",
  "pop up from behind the tallest check on springy stalks, clearing its top edge (y660) by about 80 px, the cup tops never above y575 even at full overshoot so they stay clear of the headline, while his 180 px body stays hidden, and swivel to the lens, the check flinching away from its own ears",
  "curious", "COMES WITH EARS", "the tallest check shivers and glances back at the ears", ""),
 (4, 1, 0.0, "whoosh", "a PRELIMINARY rubber stamp whose handle is tagged STATE HEALTH DEPT (StrikeProp)",
  "drops into frame from the top edge on the low falling whoosh and hangs swaying above the tallest check, in frame the whole time from the whoosh, its shadow growing across the check face, while the headline swaps to STATE HEALTH DEPT",
  "looming", "STATE HEALTH DEPT",
  "Hark's ear cups flatten and track the stamp down", ""),
 (5, 1, W("preliminary"), "stamp", "a PRELIMINARY rubber stamp whose handle is tagged STATE HEALTH DEPT (StrikeProp)",
  "finishes its descent and lands on the tallest check with the word preliminary in bank-green ink, the check squashing on the contact as its name plate prints onto its face, never leaving the frame",
  "startled", "$1,606,300 · ORTHOALASKA LLC · PRELIMINARY · PER THE STATE'S AWARDS FILE",
  "Hark ducks behind the check at the thunk and his ear cups flatten", ""),
 (6, 2, 0.0, "rattle", "a small blank brushed-metal tag on the exam-room door beside the records wall, no logo, no wordmark and no URL, " + ROOM,
  "rattles on its hook as the camera whips in, small and quiet at the frame edge, while the staff plate holds about 2.7 s in the file's own wording",
  "steady", "NEARLY 600 MEDICAL AND SUPPORT STAFF STATEWIDE · THE PRACTICE SAYS",
  "a dented legacy cabinet behind it gives a tired wheeze", ""),
 (7, 2, W("cloud"), "creak", "a dented olive-grey legacy records cabinet (CloudCabinet variant legacy) beside a clean white-lilac CloudCabinet, stencilled LEGACY RECORDS and CLOUD RECORD SYSTEM",
  "jams a drawer and coughs a cobweb, then its files hop across into the CloudCabinet in springy arcs like kids off a bus",
  "weary", "LEGACY RECORDS · CLOUD RECORD SYSTEM",
  "the last file wobbles on the CloudCabinet lip and drops in with a chime", ""),
 (8, 3, 0.0, "snap", "a label maker",
  "slaps an AI sticker onto the whole CloudCabinet, and within 0.3 s Hark hops up and, on the words AI scribe, peels it off and sticks it on his own ear band",
  "smug", "AMBIENT SCRIBE · THE AI PART",
  "a small arrow stencilled record system stays pointing at the cabinet and Hark's ear cups perk", ""),
 (9, 3, W("listening"), "squeak", "a patient in a knee brace seated on the exam table beside the ExamRoomBG lightbox with a knee X-ray, a generic clinician in darker scrubs beside her, the window snow and spruce behind them, no text in the room but the scribe plate (the trial's consent line moved to the trial plate in S3, round 1 editor)",
  "as the camera arrives, the clinician gestures at Hark's ear cups, the patient looks at them and nods, then starts talking, her brace squeaking, and wordless speech bubbles drift into Hark's cups, the readable picture being her nod at his cups, a visible head dip and blink",
  "attentive", "LISTENS · DRAFTS THE NOTE",
  "one of Hark's cups swivels to the squeaky brace", ""),
 (10, 3, W("drafting"), "type", "a draft ribbon (NoteRibbon)",
  "prints out of Hark's mouth slot under a DRAFT watermark, ruled lines typing in left to right as the bubbles keep landing in his cups",
  "eager", "LISTENS · DRAFTS THE NOTE",
  "Hark beams as the ribbon curls out across the exam table", ""),
 (12, 4, 0.0, "knock", YARD,
  "slides in blank at the right frame edge beside the window, clear of the clinician, who leans back as it knocks upright against the periwinkle wall, then holds dead still through half a second of silence",
  "anxious", "SO WHAT'S THAT WORTH?", "Hark looks all the way up the stick and gulps in the silence", ""),
 (13, 5, 0.0, "tick", "a big WallClock over a hunched generic clinician typing at a desk, Hark sitting on the desk corner listening, " + YARD + " standing in the same locked frame on the right, " + ROOM,
  "ticks loudly as the clinician types, shoulders up to the ears, and a stack of unfinished notes slides off the desk edge and flops to the floor",
  "tired", "RANDOMIZED TRIAL · WISCONSIN + ILLINOIS · IN A TRIAL · PATIENTS TOLD · COULD DECLINE", "the clinician rubs one eye without stopping typing", ""),
 (14, 5, W("found"), "ratchet", "Hark's draft ribbon and the WallClock's minute hand",
  "come alive together, the ribbon typing as the clinician's hands lift off the keyboard and the minute hand unwinding backwards in a motion-blurred sweep, the swept wedge lighting electric lime",
  "surprised", "TIME ON NOTES", "the clinician stares at her lifted hands", ""),
 (15, 5, W("twenty"), "thunk", "the electric lime 22-minute wedge",
  "peels off the dial with a thwip, crosses mid-frame motion-blurred and slams onto " + YARD + " as one inked lime tick with a dark keyline, and the clinician leans back and stretches",
  "relieved", "ABOUT 22 MIN A DAY LESS ON NOTES · 8-HOUR WORKDAY",
  "the yardstick wobbles once on its base and Hark's ear cups perk at the tick", ""),
 (16, 6, 0.0, "hum", "the draft note ribbon (NoteRibbon)",
  "slides along the counter toward the chart drawer (ModelledFolder) as the clinician's hand with the magenta pencil (scrubs cuff #5C6AA8) hovers at the top edge of the high frame in the lifted pose S3 ended on, its shadow lying across the ribbon, and one word on it, HE, lights up as plum-black type on an amber highlighter block",
  "oblivious", "NOTES OCCASIONALLY WRONG · UCLA TRIAL",
  "Hark hums along, eyes half shut, not noticing the glow", ""),
 (17, 6, W("so"), "hit", "a clinician's hand with a magenta pencil (Hand + HandPencil), the same hand that lifted off the keyboard",
  "slams down an inch before the drawer after a held hush, strikes HE and writes SHE, the camera snapping in to 1.2x centred near x650 y1000 so SHE, the pencil tip and Hark all stay inside x120 to 960, easing back to 1.0x before the brass plate lands",
  "embarrassed", "A CLINICIAN HAS TO REVIEW EVERY NOTE",
  "Hark hides his eyes behind his pencil arm and his inner ear bells flush a hot copper-rose glow",
  "rehook: the clinician's pencil strikes the scribe's wrong word before it reaches the chart"),
 (18, 6, W("review"), "clank", "a brass attribution plate (BrassPlate)",
  "drops onto the counter beside the drawer at x300 to 700, engraved large in Fraunces with all six words of the quote at one size and the internist's credit engraved smaller on the same plate, landing together before 33.0 s and holding while the corrected note stays clear and opaque above the open drawer as the lit lime 22 tick on the yardstick standing by the window glows at the upper frame edge",
  "firm", "ACTIVE PHYSICIAN OVERSIGHT · NOT PASSIVE ACCEPTANCE · DR. JOHN MAFI, UCLA HEALTH INTERNIST",
  "the drawer settles, Hark straightens up and offers his pencil", ""),
 (19, 7, 0.0, "swoosh", "the lit lime 22 tick on " + YARD,
  "fills the first frame of S5 at close range outside, the stick already planted in the deep snow of a December snowfield, and the camera pulls back to reveal a big AlaskaOutline pressed flat into the drift with no town labels, the stick at its centroid, spruce and a low pink horizon glow behind with the sun out of frame behind camera left, the clinic window a small warm non-emissive square far behind at lower right, and a small dish standing quiet on the far ridge upper left",
  "awed", "TRIALS · WI · IL",
  "two small blank trial pins thump into the snow far outside the outline's edge, neither inside Alaska, and Hark, tiny and passive at the foot of the stick, only looks up", ""),
 (20, 7, W("run"), "ping", "a small satellite dish on a pole on the far ridge upper left, opposite the clinic window at lower right, no wire or line joining them",
  "turns a few degrees and blinks one weak signal arc that points skyward and fizzles short as a small card drops from its pole, the five-word challenge large with PER THE STATE as a small credit beneath, alone in its pocket (panel round 2 cut the NEITHER TRIAL plate, the caption carries those words)",
  "uneasy", "LIMITED BROADBAND AND SATELLITE CAPACITY · PER THE STATE",
  "the card swings once and is off the pole by the comma after Alaska, before this practice is named", ""),
 (21, 7, W("this"), "hiss", "a frost-hatched ALASKA column beside the yardstick",
  "frosts in as an empty hatched column standing beside the stick, level with the lime tick and carrying one ? notch, the tick itself tagged TRIALS so the trial's bar and the unmeasured practice never share a band, as a cloud shadow slides left to right across the snow and dims the key about 20 percent, the plate holding at least 3 s",
  "uncertain", "THIS PRACTICE · NOT YET MEASURED",
  "Hark's ear cups tilt one up and one down as he squints at the band", ""),
 (22, 8, 0.0, "boing", HARK + " " + ROOM,
  "rises from behind the tallest check on the maple counter in the frame-one composition, every check turned to a blank back with no amount and the floor plate gone, his ear cups level with the lit lime 22 tick on the yardstick at least 280 px to the right, the stick back indoors, its tick tagged TRIALS and the hatched ALASKA column with its ? still standing beside it, half-cocked",
  "hopeful", "ABOUT 22 MIN · A DAY LESS ON NOTES",
  "the shorter checks lean in toward the yardstick in a staggered wave, blinking", ""),
 (23, 8, W("bar"), "ding", "the lime 22 tick on the yardstick",
  "glows once as the tallest check dips in anticipation and both copper ear cups swivel fully to it and hold",
  "expectant", "THE BAR FOR THESE EARS", "the frost-hatched ALASKA column beside it gives one slow shimmer", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 7: "lower-third", 8: "lower-third", 13: "lower-third", 16: "lower-third", 19: "lower-third", 21: "lower-third"})
CLAIM_MAP = {1: ["c2", "c1", "c13"], 3: ["narration"], 4: ["c1"], 5: ["c2", "c1"], 6: ["c5"], 7: ["c4"], 8: ["c4"], 9: ["c4"], 10: ["c4"], 12: ["narration"],
             13: ["e1", "e3"], 14: ["e1"], 15: ["e1"], 16: ["e5"], 17: ["e8"], 18: ["e6"], 19: ["e1", "e4"], 20: ["e15"], 21: ["e1", "e4"], 22: ["e1"], 23: ["e1"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "data-panel", "medium", "eye", "exam-counter-checks", "eye-level-immersive", "grid-modular", "vertical-rise", "multiplicity-swarm", "", "", "Biggest check has ears",
  "34 ivory-rose award checks stand in ranks on the exam-room counter, the tallest rockets up, copper ear cups pop up behind it, the state health department's PRELIMINARY stamp descends and lands and it flips to OrthoAlaska's name"),
 (2, 2, "wide-establish", "wide", "eye", "exam-room-records-wall", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "whip-pan", "travel", "Record system, AI part",
  "A blank door tag rattles past, the legacy cabinet jams and its files hop into the CloudCabinet, the AI sticker moves from the cabinet to Hark's ear band, the camera trucks to the exam table where the patient nods at Hark's ears and his draft prints, then a blank yardstick clacks up and Hark gulps in the silence"),
 (3, 5, "push-detail", "medium", "low", "clinic-desk-wall-clock", "eye-level-immersive", "single-object-void", "radial-emanate", "instrument-as-subject", "carried-element", "carry", "The 22-minute slice",
  "The signature: in one locked frame Hark listens on the desk while the clinician's hands lift, the wall clock unwinds about 22 minutes, the lime wedge crosses mid-frame and slams onto the yardstick as one inked tick, and the clinician stretches"),
 (4, 6, "macro-closeup", "close", "high", "chart-drawer-counter", "macro-closeup", "centered-hero-lowerthird", "vertical-descent", "data-as-subject", "match-cut", "match", "The pencil has the last word",
  "Match-action from the clinician's lifted hand, which opens the shot hovering at the top edge with the pencil. Looking down on the counter, the draft ribbon's amber HE slides toward the chart drawer, the magenta pencil slams down, strikes HE and writes SHE while Hark hides, and the Mafi brass plate lands and holds as the lit tick glows at the upper frame edge"),
 (5, 7, "wide-establish", "extreme-wide", "eye", "snowfield-yardstick", "eye-level-immersive", "stacked-layers", "pull-out", "landscape-as-subject", "carried-element", "carry", "Not yet measured",
  "Cut on the lit lime tick: S5 opens close on it outside, the yardstick already planted in snow, and pulls back to reveal an Alaska outline pressed into the drift with two trial pins far outside its edge, the clinic window small at lower right, a far dish on the ridge upper left whose broadband card clears before the practice is named, and a frost-hatched ALASKA column beside the stick, level with the TRIALS tick, holding a ?"),
 (6, 8, "data-panel", "medium", "eye", "exam-counter-checks", "eye-level-immersive", "grid-modular", "vertical-rise", "multiplicity-swarm", "graphic-match", "match", "The bar for these ears",
  "Back inside on the frame-one counter, every check turned blank: Hark rises from behind the tallest check, his copper ears level with the lit 22 tick on the yardstick, and they swivel to it and hold"),
]

AMBIENT = {1: "a quiet clinic room, a far hallway murmur", 2: "a quiet clinic room, exam paper rustle", 3: "a quiet clinic room, keyboard clatter",
           4: "a quiet clinic room, paper hush", 5: "late-morning December wind over open snow", 6: "a quiet clinic room, a far hallway murmur"}
CENTER = {1: "the tallest check 200 by 420 px at x540 on the counter line y1080, the other 33 in two staggered receding ranks x180 to 900, headline y440 to 540, ear cup tops never above y575, floor plate y1100 to 1170, window on the left side wall x0 to 260 y440 to 820",
          2: "the cabinets at x300 and Hark at x640 on the counter line y1080, then the exam table at x540 y980, Hark at x600 when the blank yardstick knocks up at x950 clear of the clinician",
          3: "the clock at x380 y700, the clinician at x380 y1050, Hark 140 px wide on the desk corner a plane forward at x620 (x550 to 690) y1020, clear of the clinician and under the wedge's path at y720, the yardstick on x780 from y470 to y1300, all in one locked frame",
          4: "the ribbon and drawer at x540 y1000, the HE word at x540 y900 at least 64 px cap height after the 1.2x snap, Hark at x760 y1100, the brass plate x300 to 700 y1180 to 1300, the lit tick at the upper frame edge for the carry",
          5: "the yardstick on x540 from y470 to y1300 planted in snow, the 22 tick at y760 tagged TRIALS on its left, the hatched ALASKA column beside the stick x590 to 650 y630 to 890 with its ? level with the tick, the Alaska outline foreshortened flat on the snow x120 to 960 y1150 to 1300 with the stick at its centroid, the dish on the far ridge upper left with its card x120 to 520 y470 to 600, the clinic window small lower right, plates at x120 to 470 y960 to 1100",
          6: "the tallest check at x420 on the counter line y1080, Hark's ears level with the tick behind it, the yardstick at x860 at least 280 px right of the tallest check"}
HERO = {
 1: ("34 award checks + tallest check + copper ear cups + PRELIMINARY stamp + floor plate", "primary the tallest check 50%, secondary the ears 30%, tertiary the ranks 20%"),
 2: ("door tag + legacy cabinet + CloudCabinet + hopping files + AI sticker + Hark + exam table + patient + draft ribbon + blank yardstick", "primary Hark 45%, secondary the cabinets 35%, tertiary the patient and table 20%"),
 3: ("WallClock + lime wedge + yardstick + clinician + Hark listening", "primary the wedge and clock 55%, secondary the yardstick 25%, tertiary the clinician and Hark 20%"),
 4: ("NoteRibbon + amber HE + magenta pencil + chart drawer + Hark hiding + brass plate", "primary the word and pencil 55%, secondary Hark 30%, tertiary the plate 15%"),
 5: ("snowfield + yardstick + lime tick + frost ALASKA band + Alaska outline + two trial pins outside it + satellite dish + Hark", "primary the yardstick and band 50%, secondary the snowfield and outline 30%, tertiary the far dish and tiny passive Hark 20%"),
 6: ("blank checks + Hark rising + yardstick + lime tick + frost column", "primary the ears 45%, secondary the yardstick 35%, tertiary the checks 20%"),
}
PARTS = {1: 46, 2: 52, 3: 46, 4: 46, 5: 48, 6: 44}
KICKS = (17,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "static:one locked frame holds the clock and the yardstick so the slice visibly crosses between them", 4: "dollyThrough", 5: "dollyThrough:reversed (p runs 1 to 0) so the camera pulls back from the tick to the snowfield", 6: "riseWith"}

PALETTE = ("December late-morning orthopedic exam suite and the snowfield outside it: periwinkle clinic wall #9AA6D6, chair rail #6F7DB8, aubergine vinyl floor #3B2340, maple counter #C9A27E with a #8E6A4C edge, "
           "pale ash yardstick #E9E1D2, window snowfield #EAF1FA under low sun blush #F7C8B0 with spruce #4B5A6E, HARK enamel #F3E9D2 with polished copper ear cups #C8743A, amber #FFB000 reserved for the AI draft's attention (sticker, HE block), "
           "magenta ink #D6336C reserved for the clinician's pencil, electric lime #B7E34A reserved for measured minutes, frost-hatched periwinkle-white #DDE3F7 for the unmeasured Alaska band, "
           "ivory-rose checks #F3E1DC with bank-green ink #2F7A54 on the hook alone, plum-black #1C1022 contact shade")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-22", "slug": "the-bar-for-these-ears", "title": "The Bar for These Ears",
        "concept": ("Per the state's awards file, Alaska's health department notified 34 Year 2 Rural Health Transformation awards worth $12,151,966.91 on December 15th and 22nd, "
                    "and the largest so far, a preliminary $1,606,300, went to OrthoAlaska LLC to move the practice off a legacy record system to a cloud-based one with an ambient scribe. "
                    "The AI part is the scribe, not the record system. One randomized trial (Wisconsin and Illinois) found clinicians spent about 22 minutes a day less on notes. "
                    "A UCLA trial found AI notes occasionally wrong, and its senior author said the technology requires active physician oversight, not passive acceptance, so a clinician reviewing "
                    "every note is the condition. Neither trial was run in Alaska, so this practice's number isn't measured yet, and the state itself listed limited broadband and satellite capacity "
                    "as a challenge. Drawn as HARK, a cream listening puck with copper ear cups, a faceless CloudCabinet, a wall clock whose 22-minute slice becomes one inked tick on a yardstick, "
                    "a clinician's magenta pencil, and the same yardstick carried out into an Alaska snowfield where a frost-hatched ALASKA column with a ? stands beside the trials' tick. Names no vendor, never shows the practice's website, never dollars per minute."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "instrument-as-subject", "layout": "fullbleed-split",
                        "register": "a listening puck with copper ears in a periwinkle exam room, a wall clock's slice inked onto a yardstick that is then carried out into an Alaska snowfield", "palette": PALETTE,
                        "camera_strategy": "eye-level on the exam-room counter, a truck along the records wall to the exam table, one locked frame holding the clock and the yardstick, a high close on the chart drawer, a pull back out through the window into the snowfield, a rise back on the counter",
                        "light_story": "low December late-morning sun through an exam-room window from screen left, a cool periwinkle bounce, a self-lit lime tick and an amber word as the only glowing marks, then the same low sun outside over snow, dimmed by a passing cloud while the Alaska band frosts in and back for the button",
                        "metaphor": "a listening puck with ears is the AI part of a record system, and the bar for it is a wall clock's 22-minute slice inked onto a yardstick that stands unmeasured in Alaska snow"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-23 sunlit teal underwater and a teal bathymetric chart with a salmon-pink human thread, dune buff sand and pale mint mote cards, a lamp-gold beam, hero the slate sonar model Wedge. "
                            "12-18 an umber room with ivory oilcloth under a warm pendant, mustard, tomato and a slate accent, hero Dotty. 12-17 a kraft and apricot paper table with violet machinery. "
                            "This film is an indoor orthopedic exam room at December late morning, a periwinkle wall over an aubergine floor with low window light, a pink maple counter and ivory-rose checks, a cream and copper listening puck, "
                            "magenta for the clinician's pencil, electric lime for the measured minutes and amber only for the AI's draft, and one exterior: the snowfield outside the window. No water, no teal, no umber, no pendant lamp, no paper table, no buff and no mint. "
                            "The unknown is a frost-hatched ALASKA column standing beside the bar, level with it and holding a ?, never a band the tick sits inside (round 1 judge: that read as Alaska equals 22) and never a mark below it, and no PendingMark is cast. "
                            "Honest overlaps: 12-18 also carried a cream-ivory, here confined to the hero's body and never a ground, and the 08-08 rural health film also had a clinic counter, here maple, never birch."),
        "treatment": {"title": "The Bar for These Ears", "summary": ad["treatment"],
                      "judge_reasoning": " ".join(l for l in tr if l.startswith("Pitch 3 is the spine") or l.startswith("I put p1 above p2"))},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Thirty-four ivory-rose award checks stand in ranks on a maple exam-room counter in low window light, the tallest already rocketing up with motion blur, the headline THE BIGGEST CHECK SO FAR HAS EARS burned in and a 34 AWARDS · $12,151,966.91 floor plate",
                 "headline": "THE BIGGEST CHECK SO FAR HAS EARS", "name": "the state's rural health awards", "motion_by_s": 0.3,
                 "loopback": "The last shot returns to the frame-one counter with every check turned blank and Hark rising from behind the tallest one, his copper ear cups level with the lit 22 tick on the yardstick, so the loop lands on the same check and the same ears."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(23), "plant_glow_s": 0.5, "plant_sfx": "boing",
                      "what": "What are these ears worth? Planted as copper ear cups pop up behind the biggest check, asked aloud and on a plate as the blank yardstick clacks up, and paid by 'the bar for these ears' as the ears swivel to the lit 22 tick"},
        "throughline": {"object": "Hark's copper ear cups", "lands_in_button": "the ear cups level with the lit 22 tick over the blank tallest check, swivelled to it and holding",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 pop up behind the biggest check and swivel to the lens"},
                            {"at_s": b_at(8), "state": "T1 wear the AI sticker peeled off the record system"},
                            {"at_s": b_at(17), "state": "T2 flush copper-rose as the clinician's pencil strikes the scribe's wrong word"},
                            {"at_s": b_at(21), "state": "T3 tilt one up and one down at the frost column in the snowfield"},
                            {"at_s": b_at(23), "state": "T4 swivel to the bar and hold over the tallest check"}]},
        "reveals": [
            {"t": b_at(15), "type": "build-on", "what": "the clock's lime 22-minute wedge peels off the dial and builds onto the yardstick as one inked tick", "hold_s": 0.7},
            {"t": b_at(19), "type": "scale-pullback", "what": "S5 opens close on the lit tick outside and the camera pulls back to the yardstick planted at the centroid of an Alaska outline in a December snowfield, the clinic a small window behind at lower right", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.95}, {"at_s": round(b_at(12), 3), "level": 0.4},
            {"line": 5, "offset": -0.6, "level": 0.0}, {"line": 5, "offset": -0.05, "level": 0.0},
            {"line": 5, "offset": 0.0, "level": 0.9}, {"at_s": round(b_at(15), 3), "level": 1.1}, {"at_s": round(b_at(17) - 0.47, 3), "level": 1.0}, {"at_s": round(b_at(17) - 0.35, 3), "level": 0.05}, {"at_s": round(b_at(17) - 0.02, 3), "level": 0.05},
            {"at_s": round(b_at(17), 3), "level": 1.0}, {"line": 7, "offset": 0.0, "level": 0.85}, {"at_s": round(b_at(21), 3), "level": 0.6},
            {"line": 8, "offset": -0.5, "level": 0.0}, {"line": 8, "offset": -0.05, "level": 0.0}, {"line": 8, "offset": 0.0, "level": 1.05}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(12), 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(17) - 0.35, 3),
            "payoff_at": b_at(15), "button_pattern": "callback", "extra_dips": [], "ambience": ["room", "snow"],
            "music_ducks": [[round(b_at(17) - 0.35, 3), round(b_at(17) - 0.02, 3), 0.1]]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    total = board["total_seconds"]
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1222Ids.ts").write_text(
        "// GENERATED by scripts/board_1222.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
