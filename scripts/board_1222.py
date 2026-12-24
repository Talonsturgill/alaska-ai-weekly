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
ROOM = "in the periwinkle orthopedic exam room under low December window light from screen left"
YARD = "the wooden yardstick (HeightChart standing vertical, no printed numbers)"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "rustle", "34 pale celadon paper award checks standing upright like bars on a birch exam-room counter " + ROOM,
  "riffle in a row and the tallest one rockets up above the rest with a squash and settle as the headline plate sits burned in and a floor plate slides in under all 34 bars",
  "proud", "34 AWARDS · $12,151,966.91",
  "the shorter checks lean back to look up at the tall one", ""),
 (3, 0, W("comes"), "boing", "two copper ear cups (" + HARK + ")",
  "pop up from behind the tallest check on springy stalks and swivel to the lens, the check flinching away from its own ears",
  "curious", "COMES WITH EARS", "the tallest check shivers and glances back at the ears", ""),
 (5, 1, W("preliminary"), "stamp", "a PRELIMINARY rubber stamp (StrikeProp)",
  "lands on the tallest check with the word preliminary in bank-green ink as the check flips edge-on to show its name plate",
  "startled", "$1,606,300 · ORTHOALASKA LLC · PRELIMINARY · PER THE STATE'S AWARDS FILE",
  "Hark ducks behind the check at the thunk and his ear cups flatten", ""),
 (6, 2, 0.0, "creak", "a dented olive-grey legacy records cabinet (CloudCabinet variant legacy) beside a clean white-lilac CloudCabinet",
  "wheezes, jams a drawer and coughs a cobweb, then its files hop across into the CloudCabinet in springy arcs like kids off a bus, the two cabinets stencilled legacy records and cloud, while the plate hangs as a small tag on the practice door and is gone within two seconds",
  "weary", "NEARLY 600 STAFF · STATEWIDE · ITS OWN WORDS",
  "the last file wobbles on the CloudCabinet lip and drops in with a chime", ""),
 (8, 3, 0.0, "snap", "a label maker",
  "slaps an AI sticker onto the whole CloudCabinet, and within a beat Hark hops up, peels it off and sticks it on his own ear band",
  "smug", "AMBIENT SCRIBE · THE AI PART",
  "a small arrow stencilled record system stays pointing at the cabinet and Hark's ear cups perk", ""),
 (10, 3, W("listening"), "squeak", "a patient in a knee brace seated on the exam table beside the knee X-ray lightbox, a generic clinician beside her",
  "points at the knee on the X-ray while wordless speech bubbles drift into Hark's ear cups, one cup swivelling to the squeaky brace, and a draft ribbon starts to print from his mouth slot under a DRAFT watermark",
  "attentive", "IN A TRIAL · PATIENTS TOLD · COULD DECLINE",
  "Hark beams as the ribbon curls out and the patient's brace squeaks again", ""),
 (12, 4, 0.0, "clack", YARD,
  "slides in blank beside Hark and stands up against the periwinkle wall, then a half-second of silence",
  "anxious", "THE YARDSTICK", "Hark looks all the way up the stick and gulps", ""),
 (13, 5, 0.0, "tick", "a big WallClock over a hunched generic clinician typing at a desk",
  "ticks loudly as the clinician types, shoulders up to the ears, and a stack of unfinished notes slides off the desk edge and flops to the floor",
  "tired", "RANDOMIZED TRIAL · WISCONSIN + ILLINOIS", "the clinician rubs one eye without stopping typing", ""),
 (14, 5, W("twenty"), "ratchet", "the WallClock's minute hand",
  "unwinds backwards about 22 minutes in a motion-blurred sweep, the swept wedge lighting electric lime",
  "surprised", "TIME ON NOTES", "the clinician's hands lift off the keyboard", ""),
 (15, 5, W("less"), "thunk", "the electric lime 22-minute wedge",
  "peels off the dial with a thwip, flies right and slams onto " + YARD + " as one inked lime tick, and the clinician leans back and stretches",
  "relieved", "ABOUT 22 MIN A DAY LESS ON NOTES · 8-HOUR WORKDAY",
  "the yardstick wobbles once on its base and Hark's ear cups perk at the tick",
  "rehook: the clock's 22-minute slice lands on the yardstick as one inked tick, the film's yardstick for what the ears are worth"),
 (16, 6, 0.0, "hum", "the draft note ribbon (NoteRibbon)",
  "slides along the counter toward the chart drawer (ModelledFolder) and one word on it, HE, glows big and amber",
  "oblivious", "NOTES OCCASIONALLY WRONG · UCLA TRIAL",
  "Hark hums along, eyes half shut, not noticing the glow", ""),
 (17, 6, W("so"), "hit", "a clinician's hand with a magenta pencil (Hand + HandPencil)",
  "slams down an inch before the drawer, strikes HE and writes SHE, the camera snapping in on Hark",
  "embarrassed", "A CLINICIAN REVIEWS EVERY NOTE",
  "Hark hides his eyes behind his pencil arm, his ear cups flush pink, then he peeks and offers his pencil",
  "rehook: the clinician's pencil strikes the scribe's wrong word before it reaches the chart"),
 (18, 6, W("charted"), "clank", "a brass attribution plate (BrassPlate)",
  "drops onto the counter beside the drawer as the corrected note slides in and the drawer shuts, the lime tick still lit and unchanged on the yardstick behind",
  "firm", "ACTIVE PHYSICIAN OVERSIGHT · NOT PASSIVE ACCEPTANCE · DR. JOHN MAFI, UCLA HEALTH INTERNIST",
  "the drawer settles and Hark straightens up", ""),
 (19, 7, 0.0, "tap", YARD,
  "carries the camera down its face from the lit lime 22 tick to a dashed pale mark with a small Alaska outline stamp (PendingMark + AlaskaOutline), its plate hung on the mark and the broadband line clearing before the next phrase",
  "uncertain", "ALASKA · NOT YET MEASURED · LIMITED BROADBAND AND SATELLITE CAPACITY, PER THE STATE",
  "Hark squints down at the dashed mark from the bottom of the frame", ""),
 (21, 7, W("number"), "hiss", "the dashed ALASKA mark",
  "drifts below the 22 tick and back up, never above it, while a side card shows one standing bar and one low bar with a whisker",
  "uneasy", "ANOTHER TRIAL · ONE SCRIBE · NOT SIGNIFICANT",
  "Hark's ear cups droop as the mark dips, then lift as it comes back", ""),
 (22, 8, 0.0, "boing", HARK,
  "slides behind the tallest check on the birch counter in the frame-one composition, only his ear cups showing, cocked toward the lit lime 22 tick and the dashed ALASKA mark on the yardstick beside it, the check turned to its BIGGEST SO FAR back face with no amount",
  "hopeful", "THE BAR FOR THESE EARS",
  "the shorter checks lean in to look at the yardstick too", ""),
 (23, 8, W("bar"), "ding", "the lime 22 tick on the yardstick",
  "glows once as both copper ear cups swivel to it and hold",
  "expectant", "ABOUT 22 MIN · THE BAR", "the dashed ALASKA mark below it gives one slow pulse", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 8: "lower-third", 10: "lower-third", 13: "lower-third", 16: "lower-third", 18: "on-object", 21: "lower-third"})
CLAIM_MAP = {1: ["c2", "c1", "c13"], 3: ["narration"], 5: ["c2", "c1"], 6: ["c4", "c5"], 8: ["c4"], 10: ["c4", "e3"], 12: ["narration"],
             13: ["e1"], 14: ["e1"], 15: ["e1"], 16: ["e5"], 17: ["e8"], 18: ["e6"], 19: ["e1", "e4", "e15"], 21: ["e4"], 22: ["e1", "c13"], 23: ["e1"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "data-panel", "medium", "eye", "exam-counter-checks", "eye-level-immersive", "grid-modular", "vertical-rise", "multiplicity-swarm", "", "", "Biggest check has ears",
  "34 celadon award checks stand like bars on the exam-room counter, the tallest rockets up, copper ear cups pop up behind it, a PRELIMINARY stamp lands and it flips to OrthoAlaska's name over the 34-award floor plate"),
 (2, 2, "wide-establish", "wide", "eye", "exam-room-records-wall", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "whip-pan", "travel", "Record system, AI part",
  "The legacy cabinet jams and its files hop into the CloudCabinet, the AI sticker moves from the cabinet to Hark's ear band, the camera trucks to the exam table where Hark listens and a draft prints, then a blank yardstick slides in and Hark gulps"),
 (3, 5, "push-detail", "medium", "low", "clinic-desk-wall-clock", "eye-level-immersive", "single-object-void", "radial-emanate", "instrument-as-subject", "carried-element", "carry", "The 22-minute slice",
  "The signature: a wall clock over a hunched clinician unwinds about 22 minutes, the lime wedge peels off and slams onto the yardstick as one inked tick, and the clinician stretches"),
 (4, 6, "macro-closeup", "close", "high", "chart-drawer-counter", "macro-closeup", "centered-hero-lowerthird", "vertical-descent", "data-as-subject", "match-cut", "match", "The pencil has the last word",
  "Looking down on the counter, the draft ribbon's amber HE slides toward the chart drawer, a clinician's magenta pencil slams down, strikes HE and writes SHE while Hark hides, and the Mafi brass plate lands"),
 (5, 7, "push-detail", "insert", "eye", "yardstick-wall", "cross-section-cutaway", "stacked-layers", "vertical-descent", "instrument-as-subject", "hard-cut", "carry", "Not yet measured",
  "The camera rides down the yardstick from the lit 22 tick to a dashed ALASKA mark beside the state's broadband card, and the mark drifts below the tick and back as Hark's ears droop and lift"),
 (6, 8, "wide-establish", "wide", "eye", "exam-counter-checks", "eye-level-immersive", "grid-modular", "push-in-only", "multiplicity-swarm", "graphic-match", "match", "The bar for these ears",
  "Pulled back to the frame-one counter: Hark behind the tallest check with only his copper ears showing, cocked toward the lit 22 tick and the dashed ALASKA mark on the yardstick beside it"),
]

AMBIENT = {1: "a quiet clinic room, a far hallway murmur", 2: "a quiet clinic room, exam paper rustle", 3: "a quiet clinic room, keyboard clatter",
           4: "a quiet clinic room, paper hush", 5: "a quiet clinic room", 6: "a quiet clinic room, a far hallway murmur"}
CENTER = {1: "the checks x180 to 900 y560 to 1080 on the counter line y1080, the tallest at x540, headline y440 to 540, floor plate y1100 to 1170",
          2: "the cabinets at x300 and Hark at x640 on the counter line y1080, then the exam table at x540 y980",
          3: "the clock at x380 y700, the clinician at x380 y1050, the yardstick on x780 from y470 to y1300",
          4: "the ribbon and drawer at x540 y1000, the HE word at x540 y900 at least 64 px cap height, Hark at x760 y1100",
          5: "the yardstick on x540 from y470 to y1300, the 22 tick at y760, the dashed ALASKA mark y820 to 900, plates at x120 to 470",
          6: "the checks x180 to 760 on the counter line y1080, Hark's ears behind the tallest at x540, the yardstick at x860"}
HERO = {
 1: ("34 award checks + tallest check + copper ear cups + PRELIMINARY stamp + floor plate", "primary the tallest check 50%, secondary the ears 30%, tertiary the row 20%"),
 2: ("legacy cabinet + CloudCabinet + hopping files + AI sticker + Hark + exam table + draft ribbon + blank yardstick", "primary Hark 45%, secondary the cabinets 35%, tertiary the patient and table 20%"),
 3: ("WallClock + lime wedge + yardstick + clinician", "primary the wedge and clock 55%, secondary the yardstick 25%, tertiary the clinician 20%"),
 4: ("NoteRibbon + amber HE + magenta pencil + chart drawer + Hark hiding + brass plate", "primary the word and pencil 55%, secondary Hark 30%, tertiary the plate 15%"),
 5: ("yardstick + lime tick + dashed ALASKA mark + broadband card + side bar card + Hark", "primary the dashed mark 50%, secondary the tick 30%, tertiary Hark and cards 20%"),
 6: ("34 checks + Hark's ears + yardstick + lime tick + dashed ALASKA mark", "primary the ears 45%, secondary the yardstick 35%, tertiary the checks 20%"),
}
PARTS = {1: 46, 2: 52, 3: 44, 4: 46, 5: 40, 6: 46}
KICKS = (15,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "truckAcross", 4: "dollyThrough", 5: "craneDown", 6: "riseWith"}

PALETTE = ("December late-morning orthopedic exam suite: periwinkle clinic wall #9AA6D6, chair rail #6F7DB8, aubergine vinyl floor #3B2340, birch counter #D8B98A, "
           "window snowfield #EAF1FA under low sun blush #F7C8B0, HARK enamel #F3E9D2 with polished copper ear cups #C8743A, amber #FFB000 reserved for the AI draft's attention (sticker, HE), "
           "magenta ink #D6336C reserved for the clinician's pencil, electric lime #B7E34A reserved for measured minutes, dashed periwinkle-white #DDE3F7 for the unmeasured Alaska mark, "
           "celadon checks #D7EBD9 with bank-green ink #2F7A54 on the hook alone, plum-black #1C1022 contact shade")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-22", "slug": "the-bar-for-these-ears", "title": "The Bar for These Ears",
        "concept": ("Per the state's awards file, Alaska's health department notified 34 Year 2 Rural Health Transformation awards worth $12,151,966.91 on December 15th and 22nd, "
                    "and the largest so far, a preliminary $1,606,300, went to OrthoAlaska LLC to move the practice off a legacy record system to a cloud-based one with an ambient scribe. "
                    "The AI part is the scribe, not the record system. One randomized trial (Wisconsin and Illinois) found clinicians spent about 22 minutes a day less on notes. "
                    "a UCLA trial found AI notes occasionally wrong, and its senior author said the technology requires active physician oversight, not passive acceptance, so a clinician reading "
                    "every note is the condition. No trial tested orthopedics or Alaska, so this practice's number isn't measured yet, and the state itself listed limited broadband and satellite capacity "
                    "as a challenge. Drawn as HARK, a cream listening puck with copper ear cups, a faceless CloudCabinet, a wall clock whose 22-minute slice becomes one inked tick on a yardstick, "
                    "a clinician's magenta pencil, and a dashed ALASKA mark. Names no vendor, never shows the practice's website, never dollars per minute."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "instrument-as-subject", "layout": "fullbleed-split",
                        "register": "a listening puck with copper ears in a periwinkle exam room, a wall clock's slice inked onto a yardstick", "palette": PALETTE,
                        "camera_strategy": "eye-level on the exam-room counter, a truck along the records wall to the exam table, a truck from the clock to the yardstick, a high close on the chart drawer, a crane down the yardstick, a pull back to the counter",
                        "light_story": "low December late-morning sun through an exam-room window from screen left, a cool periwinkle bounce, a self-lit lime tick and an amber word as the only glowing marks",
                        "metaphor": "a listening puck with ears is the AI part of a record system, and the bar for it is a wall clock's 22-minute slice inked onto a yardstick, with the Alaska mark still dashed"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-23 sunlit teal underwater and a teal bathymetric chart with a salmon-pink human thread, dune buff and a lamp-gold beam, hero the slate sonar model Wedge. "
                            "12-18 an umber room with ivory oilcloth under a warm pendant, mustard, tomato and a slate accent, hero Dotty. 12-17 a kraft and apricot paper table with violet machinery. "
                            "This film is an indoor orthopedic exam room at December late morning, a periwinkle wall over an aubergine floor with low window light, a cream and copper listening puck, "
                            "magenta for the clinician's pencil, electric lime for the measured minutes and amber only for the AI's draft. No water, no teal, no umber, no pendant lamp, no paper table. "
                            "Honest overlaps: 12-18 also carried a cream-ivory, here confined to the hero's body and never a ground, and the clinic family's FieldRadiograph film also had an X-ray, here a small lightbox prop."),
        "treatment": {"title": "The Bar for These Ears", "summary": ad["treatment"],
                      "judge_reasoning": " ".join(l for l in tr if l.startswith("Pitch 3 is the spine") or l.startswith("I put p1 above p2"))},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Thirty-four celadon award checks stand like bars on a birch exam-room counter in low window light, the tallest already rocketing up with motion blur, the headline THE BIGGEST CHECK SO FAR HAS EARS burned in and a 34 AWARDS · $12,151,966.91 floor plate",
                 "headline": "THE BIGGEST CHECK SO FAR HAS EARS", "name": "the state's rural health awards", "motion_by_s": 0.3,
                 "loopback": "The last shot pulls back to the frame-one counter with Hark hidden behind the tallest check, only his copper ear cups showing, cocked at the lit 22 tick on the yardstick, so the loop lands on the same check and the same ears."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(22), "plant_glow_s": 0.5, "plant_sfx": "boing",
                      "what": "What are these ears worth? Planted as copper ear cups pop up behind the biggest check, asked aloud as the blank yardstick slides in, and paid by 'the bar for these ears' as the ears cock toward the lit 22 tick"},
        "throughline": {"object": "Hark's copper ear cups", "lands_in_button": "only the ear cups showing over the tallest check, cocked toward the lit 22 tick and the dashed ALASKA mark",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 pop up behind the biggest check and swivel to the lens"},
                            {"at_s": b_at(8), "state": "T1 wear the AI sticker peeled off the record system"},
                            {"at_s": b_at(17), "state": "T2 flush pink as the clinician's pencil strikes the scribe's wrong word"},
                            {"at_s": b_at(21), "state": "T3 droop as the dashed Alaska mark dips, then lift"},
                            {"at_s": b_at(22), "state": "T4 cocked toward the bar over the tallest check"}]},
        "reveals": [
            {"t": b_at(15), "type": "build-on", "what": "the clock's lime 22-minute wedge peels off the dial and builds onto the yardstick as one inked tick", "hold_s": 0.7},
            {"t": b_at(22), "type": "scale-pullback", "what": "the camera pulls back from the yardstick to the whole frame-one counter, the checks, the ears and the bar in one picture", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.95}, {"at_s": round(b_at(12), 3), "level": 0.4},
            {"line": 5, "offset": 0.0, "level": 0.9}, {"at_s": round(b_at(15), 3), "level": 1.1}, {"at_s": round(b_at(17) - 0.3, 3), "level": 0.45},
            {"at_s": round(b_at(17), 3), "level": 1.0}, {"line": 7, "offset": 0.0, "level": 0.8}, {"line": 8, "offset": 0.0, "level": 1.05}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(12), 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(17) - 0.3, 3),
            "payoff_at": b_at(15), "button_pattern": "callback", "extra_dips": [], "ambience": ["room"]},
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
