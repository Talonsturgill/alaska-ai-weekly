#!/usr/bin/env python3
"""2026-12-09 "The Pen": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1209.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1209.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
PAD = "LEGGY, a canary-yellow legal pad with big round eyes, a crimson margin line, a dark binding strip and a dog-eared cowlick"
RAVEN = "an Anchorage raven"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "caw", RAVEN,
  "drops into the spotlight and yanks the royal-blue pen out from under LEGGY's binding on the bare walnut stage, and LEGGY's eyes snap after it as its cowlick flops",
  "startled", "5 TOPICS", "LEGGY's pages flutter in the raven's wingbeat", ""),
 (2, 0, W("No"), "flutter", PAD,
  "looks down at its own empty ruled lines and flips its top page up and back to check, finding nothing written on either side",
  "worried", "NO BILL LANGUAGE YET", "the raven circles up out of the spotlight with the pen in its beak", ""),
 (19, 1, 0.0, "rattle", RAVEN,
  "lands on the fly rope above the stage with the pen and the rope shakes as a rolled banner starts to drop from the fly loft",
  "smug", "A NEW ALASKA COALITION", "the banner's roll bounces on its ropes", ""),
 (3, 1, W("Guardrails"), "slam", "the banner over the proscenium",
  "unrolls with a slap and hangs swinging over the stage in front of the painted Chugach flat beside a small WILDA MARSTON THEATRE · ANCHORAGE sign, the coalition hosting the room while LEGGY looks up at it",
  "eager", "GUARDRAILS FOR AI NOW · GAIN", "LEGGY's cowlick springs upright", ""),
 (4, 1, W("December"), "snap", "a tear-off calendar on the proscenium",
  "sheds pages and stops on DECEMBER 10TH as the clock beside it sweeps from 6 to 8",
  "eager", "KICKOFF TOWN HALL · DECEMBER 10TH", "LEGGY turns to look at the calendar", ""),
 (5, 2, 0.0, "splat", "a jade sticky note with a stethoscope icon",
  "drops from above and lands on LEGGY with a squash, LEGGY now lying flat on black stage paint seen from straight above, the note casting a long hard shadow",
  "curious", "HEALTHCARE", "LEGGY's eyes look up at the note", ""),
 (6, 2, 0.14, "pop", "a sky-blue sticky note with a steering wheel icon",
  "lands tilted beside it and its corner curls up",
  "curious", "DRIVERLESS VEHICLES", "LEGGY's eyes follow it", ""),
 (7, 2, 0.42, "tick", "a coral sticky note with a price tag icon",
  "lands and skids a little before it sticks",
  "curious", "SURVEILLANCE PRICING", "the note's shadow settles", ""),
 (8, 2, 0.56, "pin", "a lilac sticky note with a child's crayon house drawing",
  "lands in the fourth corner and its curl springs flat",
  "steady", "CHILDREN'S MENTAL HEALTH", "its corner curls up and settles", ""),
 (9, 2, 0.86, "thump", "a persimmon sticky note with a hard hat icon",
  "lands last in the middle and LEGGY's whole pad sags one notch under five notes",
  "strained", "WORKERS' RIGHTS", "LEGGY's eyes squeeze under the weight", ""),
 (18, 3, 0.0, "flip", "a kraft tag on a lamppost on an Anchorage street at blue hour",
  "flips over on its string and swings to a stop, lettered with its source, the Chugach dark behind two tall facades",
  "steady", "JOBROUTE ESTIMATE", "the raven on the lamppost tips its head", ""),
 (10, 3, W("percent"), "ratchet", "the ALASKA facade's grid of 100 windows",
  "snaps its blinds up one after another so 5 and a half of 100 windows flood with light, the half window lit on one side",
  "steady", "ALASKA 5.5% · HIGHLY AI EXPOSED", "snow drifts past the lit windows", ""),
 (20, 3, W("highly"), "whoosh", "a snow gust",
  "sweeps down the street and flips the JobRoute tag to its back face, EXPOSURE, NOT LOSS, while in one lit window a silhouette keeps working at a desk",
  "steady", "ALASKA 5.5% · HIGHLY AI EXPOSED", "snow swirls past the lit windows", ""),
 (11, 3, W("six"), "tick", "the US facade's grid of 100 windows beside it",
  "snaps its blinds up so 6 of 100 windows flood with light and a seventh nine tenths, a little more than its neighbour",
  "curious", "ALASKA 5.5% · US 6.9%", "the two facades' lit windows stay side by side", ""),
 (12, 4, 0.0, "stamp", PAD,
  "stands on a dark green blotter on the clerk's desk under an empty dais in the capitol chamber in Juneau, its five notes peeking from its lower page, as a heading prints across it beside a small GAIN wordmark in the banner's colours, every ruled line under it empty",
  "proud", "THE COALITION'S STATED GOAL", "the heading's ink settles", ""),
 (13, 4, W("guardrails"), "creak", RAVEN,
  "lands on the dais rail with the pen and looks down at the empty desks of the chamber",
  "curious", "LEGISLATIVE GUARDRAILS ON AI", "a desk lamp flickers on along the empty rows", ""),
 (14, 5, 0.0, "rattle", "a raised gavel over the empty dais",
  "trembles in the air wanting to come down with no text on the dais to strike, the raven riding on its head",
  "tense", "LAWMAKERS VOTE ON TEXT, NOT TOPICS", "the gavel's shadow on the dais shrinks and swells",
  "rehook: the turn, the gavel over the empty dais has nothing to strike because lawmakers vote on text, not topics"),
 (15, 5, W("not"), "boing", "the five sticky notes",
  "peel off LEGGY and fly one each to five desks along the chamber rows on ink strings tied to LEGGY, five desk lamps lighting one by one, the strings going taut, and LEGGY stretches toward all five and stays stretched thin and pale into the cut",
  "strained", "5 COULD SPREAD THIN", "the gavel still hangs unstruck", ""),
 (16, 6, 0.0, "swish", "the theatre house in Anchorage",
  "comes up to half light as the view cranes up and back from LEGGY on its stage over the front rows, faceless hands rising in silhouette in the seats and the raven gliding down the aisle",
  "hopeful", "PUBLIC Q&A · ORGANIZERS SAY", "the hands rise one after another", ""),
 (17, 6, W("room"), "tap", "the royal-blue pen",
  "drops from the raven's beak with an ivory glint into one raised faceless front-row hand at the stage lip, which closes on it and stays up, its shadow across LEGGY's blank top line and the nib never touching, a question waiting, as LEGGY turns its eyes to it",
  "hopeful", "DECEMBER 10TH · BEFORE ANY BILL TEXT", "LEGGY's eyes turn to the raised hand", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 2: "lower-third", 10: "lower-third", 11: "lower-third", 13: "lower-third", 14: "lower-third", 15: "lower-third", 16: "lower-third", 17: "lower-third"})
CLAIM_MAP = {1: ["c4"], 2: ["c8"], 19: ["c5"], 3: ["c1"], 4: ["c1"], 5: ["c4"], 6: ["c4"], 7: ["c4"], 8: ["c4"], 9: ["c4"],
             18: ["c11"], 10: ["c11"], 20: ["c11"], 11: ["c12"], 12: ["c6"], 13: ["c6"], 14: ["narration"], 15: ["narration"], 16: ["c9"], 17: ["c1", "c8"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "close", "eye", "theatre-stage-spotlight", "macro-closeup", "single-object-void", "vertical-descent", "single-organic-hero", "", "", "The pen",
  "Close on LEGGY alone on the bare walnut stage in one ivory spotlight, a bottle-green curtain and a painted Chugach backdrop flat behind; a raven drops in and snatches the pen; LEGGY checks its empty lines; a GUARDRAILS FOR AI NOW banner unrolls over the proscenium; a tear-off calendar stops on DECEMBER 10TH as a clock sweeps 6 to 8"),
 (2, 2, "alt-vantage", "medium", "overhead", "stage-floor-overhead-notes", "top-down-map", "grid-modular", "vertical-descent", "multiplicity-swarm", "match-action", "carry", "Five notes",
  "From straight above on black stage paint, LEGGY lies flat and five inked sticky notes land on it one per word in the source's order, each with a still icon, until the pad sags"),
 (3, 3, "data-panel", "wide", "low", "anchorage-street-two-facades", "eye-level-immersive", "fullbleed-split", "vertical-rise", "data-as-subject", "whip-pan", "travel", "Exposure",
  "An Anchorage street at blue hour under the dark Chugach: a JOBROUTE kraft tag flips on a lamppost where the raven perches; an ALASKA facade lights 5 and a half of 100 windows and a US facade beside it 6 and nine tenths; a gust flips the tag to EXPOSURE, NOT LOSS"),
 (4, 4, "push-detail", "medium", "high", "juneau-chamber-dais", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "match-cut", "match", "Text, not topics",
  "The capitol chamber in Juneau, empty desks and an empty dais: a high slow push down the centre aisle to the dais: LEGGY on the clerk's desk takes a printed heading beside a GAIN wordmark, every line under it empty, its five notes peeking from its lower page; the raven lands on the dais rail; a raised gavel trembles with nothing to strike; the five notes fly to five desks on taut strings and LEGGY stays stretched thin toward them into the cut"),
 (5, 6, "wide-establish", "extreme-wide", "high", "theatre-house-reverse", "orbital-aerial", "stacked-layers", "vertical-rise", "multiplicity-swarm", "carried-element", "carry", "The room",
  "The signature shot: back in the Anchorage house the view cranes up and back from LEGGY over the front rows as the lights come up to half; hands rise in silhouette; the raven glides down the aisle and drops the glinting pen into one raised front-row hand at the stage lip, which closes on it and stays up, its shadow across LEGGY's blank top line, the nib never touching, as LEGGY turns its eyes to it"),
]

AMBIENT = {1: "an empty theatre's room tone, the spotlight's hum", 2: "room tone, paper on boards", 3: "a quiet winter street, a wire hum",
           4: "a large empty chamber, a clock", 5: "a large room settling, seats creaking"}
CENTER = {1: "LEGGY at x540 y1000", 2: "the pad at x540 y960", 3: "the two facades at x540 y900", 4: "LEGGY at x480 y1000", 5: "the aisle and hand at x540 y1100"}
HERO = {
 1: ("LEGGY + raven + pen + banner + calendar + Chugach flat", "primary LEGGY 50%, secondary the raven and pen 30%, tertiary the set 20%"),
 2: ("LEGGY flat + five inked sticky notes with icons", "primary the notes 50%, secondary LEGGY 40%, tertiary the stage paint 10%"),
 3: ("two facades of 100 windows + lamppost tag + raven + Chugach", "primary the lit windows 50%, secondary the tag 25%, tertiary the street 25%"),
 4: ("LEGGY + heading + raised gavel + empty dais + desks + raven", "primary LEGGY 45%, secondary the gavel 35%, tertiary the chamber 20%"),
 5: ("theatre seats + raised hands + raven + pen + LEGGY in the pool", "primary the raven and hand 40%, secondary the seats 35%, tertiary LEGGY 25%"),
}
PARTS = {1: 44, 2: 42, 3: 46, 4: 44, 5: 46}
KICKS = (14,)
CAMERA = {1: "dollyThrough", 2: "craneDown", 3: "truckAcross", 4: "dollyThrough", 5: "riseWith"}

PALETTE = ("Wilda Marston stage at curtain time: walnut boards #6B4528, honey planks #A8743F, bottle-green velvet curtain #1F4A30, gilt fringe #D9A441, deep spruce house #22363C, "
           "canary legal pad #F6D84A, crimson margin #C8323C, royal pen #2D5BD8, spotlight ivory #FFF1C9, aisle step lights #FFC86B, "
           "five inked sticky notes jade #9EE3B5, sky #8CC7F0, coral #FF8A70, lilac #B9A3E3, persimmon #F07A1E")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-09", "slug": "the-pen", "title": "The Pen",
        "concept": ("A new Alaska coalition of unions and advocates, Guardrails for AI Now (GAIN), holds its kickoff town hall on December 10th, 6 to 8 p.m., at the Wilda Marston Theatre in Anchorage's Loussac Library, three days into the new governor's term. "
                    "Its event page lists five discussion areas, healthcare, driverless vehicles, surveillance pricing, children's mental health and workers' rights, and a goal of legislative guardrails on AI; the launch offers no bill language and no specific limits. "
                    "One JobRoute estimate puts 5.5 percent of Alaska workers in highly AI exposed jobs against 6.9 nationally (exposure, never loss). Organizers say there's a public Q and A. "
                    "Drawn on the bare stage of the theatre: LEGGY, a canary legal pad with a face, tries to look like a law with five sticky notes and no words while an Anchorage raven keeps the only pen. "
                    "A coalition banner hosts the room. On an Anchorage street two facades of 100 windows light 5 and a half and 6 and nine tenths (exposure, never loss). In the empty capitol chamber in Juneau the goal prints on the pad beside a GAIN wordmark over empty lines, a raised gavel has no text to strike, and the five notes fly to five desks so the pad stretches thin. Back in the room the lights come up and the raven drops the pen into a raised front-row hand at the stage lip, which holds it up over the pad; the pen never touches the page. "
                    "No speaker drawn or named, no bill implied, no January date, no data center beat."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "vertical-descent", "hero_treatment": "single-organic-hero", "layout": "single-object-void",
                        "register": "tactile-collage-paper-on-a-lit-stage", "palette": PALETTE, "camera_strategy": "dolly-through",
                        "light_story": "a warm golden spotlight from upper left on a honey stage, glowing amber footlight rims, a soft blue-hour window far left",
                        "metaphor": "a blank legal pad, acted upon, while a raven carries the pen through a city street and an empty chamber to a hand raised in the room"},
        "signature_shot": 5,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-08 a rain harbor channel at water level in umber and pewter with a faced safe-water buoy, two piers and moored seiners; 12-07 an Anchorage dusk rooftop in plum and apricot with a drone pod on a rulebook. "
                            "This film is the week's first interior, a lit theatre stage in walnut, claret and canary with a slate-teal dark house, a soft paper hero with a face, sticky notes and a raven, shot close and overhead rather than travelling. "
                            "Honest overlaps: 12-07 also put a rulebook and civic paper on screen (here the paper is the hero and blank, no binder); 11-30 used a raised gavel over a bench (here over an empty bench on a stage, carried by a raven); the November 7th film had a raven (here it is the recurring pen thief)."),
        "treatment": {"title": "The Pen", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Close on LEGGY, a canary legal pad with big eyes, alone in one spotlight on a bare walnut stage before a claret curtain, a royal-blue pen tucked under its binding and a raven's wing already entering the top of the frame, the headline burned in",
                 "headline": "5 TOPICS · NO WORDS YET", "motion_by_s": 0.6,
                 "loopback": "Frame 1 is the raven taking the pen from LEGGY's binding; the last shot is the pen held up in a raised front-row hand over LEGGY, the page still blank."},
        "open_loop": {"plant_t": round(b_at(1) + 0.6, 3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "caw",
                      "what": "Who gets the pen? Planted when the raven snatches the pen off the blank pad; paid when the raven drops it into a raised front-row hand at the stage lip, which holds it up over the pad while the page stays blank"},
        "throughline": {"object": "the royal-blue pen", "lands_in_button": "in a raised front-row hand at the stage lip, held up over the pad, never touching the page",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 snatched from under LEGGY's binding by the raven"},
                            {"at_s": b_at(14), "state": "T1 in the raven's beak on top of the raised gavel in the chamber"},
                            {"at_s": b_at(17), "state": "T2 caught by a raised front-row hand and held up over the pad"}]},
        "reveals": [
            {"t": b_at(9), "type": "build-on", "what": "the fifth note lands and the five notes cover the pad, which sags one notch", "hold_s": 0.6},
            {"t": b_at(16), "type": "scale-pullback", "what": "from close on LEGGY the view reverses and pulls back over the whole dark house of seats with hands rising", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 0.9}, {"line": 2, "offset": 0.0, "level": 1.05},
            {"line": 3, "offset": 0.0, "level": 0.85}, {"line": 4, "offset": 0.0, "level": 0.95}, {"line": 5, "offset": 0.0, "level": 1.1},
            {"at_s": round(b_at(17) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(17) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(17) - 0.5, 3), "riser_at": round(b_at(13), 3), "silence_at": round(b_at(17) - 0.5, 3),
            "payoff_at": b_at(17), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1209Ids.ts").write_text(
        "// GENERATED by scripts/board_1209.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
