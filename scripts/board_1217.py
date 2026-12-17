#!/usr/bin/env python3
"""2026-12-17 "Two Jobs": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1217.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1217.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
PENNY = ("PENNY, a two-sided kraft price tag with a face hanging on twine at the mullion of a harbor store window at a ferry dock, "
         "side A a ferry card with ink-dot eyes and an ON TIME stamp, side B a price field with a brass jeweler's loupe for an eye, "
         "the window splitting two worlds: outside an apricot-lit Alaska mountain range, the harbor and a dock clock, inside the store")
GLOVE = "a faceless violet work glove on a chain with an A COMPANY tag at its cuff, the hypothetical company"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", PENNY,
  "spins on her twine right on the window's centre mullion, flashing her ferry face toward the harbor half and her loupe face toward the store half",
  "startled", "SAME TECHNOLOGY. TWO JOBS. ONE LINE.", "the twine twangs and dust lifts off the sill", ""),
 (2, 0, W("jobs."), "boing", "Penny",
  "lands facing out with a springy overshoot as two chalk labels draw on the glass, JOB 1 on the harbor half and JOB 2 on the store half",
  "calm", "JOB 1 · JOB 2", "her twine sways and settles", ""),
 (3, 1, 0.0, "flap", "a folded Anchorage Daily News on the sill",
  "flops open with its opinion page up",
  "curious", "ADN OP-ED · DEC. 16", "Penny glances down at the paper", ""),
 (4, 1, W("Galvin"), "pin", "a name card on the sill",
  "pops up from the newspaper fold on a little stand",
  "steady", "REP. GALVIN · HD 14", "the card wobbles on its stand", ""),
 (26, 1, W("Hall"), "ding", "a second name card on a spring stand",
  "springs up beside the first, its stand bouncing, and knocks the first card so it tips and rocks back",
  "steady", "REP. HALL · HD 16", "both cards wobble", ""),
 (5, 1, W("help"), "blip", "the op-ed page",
  "lifts a pull-quote card off its page that reads THEY WRITE · AI CAN HELP",
  "curious", "THEY WRITE · AI CAN HELP", "Penny's eyes follow the card up", ""),
 (6, 1, W("ferries"), "bell", "a white ferry with a teal band in the harbor half",
  "glides past the dock clock as its hand reaches the hour, and Penny's ferry face fills its ON TIME box",
  "proud", "FERRIES ON TIME", "the gull on the clock cap flaps once", ""),
 (7, 2, 0.0, "click", "a violet dashed WHAT IF bracket",
  "snaps around the store half of the frame with a hard click, marking everything inside it as hypothetical",
  "curious", "WHAT IF", "the bracket's corners quiver and settle", ""),
 (8, 2, W("company"), "clank", GLOVE,
  "drops into the store on its chain and hangs beside Penny, A COMPANY swinging on its cuff",
  "steady", "A COMPANY", "the chain rattles", ""),
 (9, 2, W("same"), "flip", "the violet glove",
  "turns Penny on her twine to her loupe face and points the loupe at a shopper's cart, Penny uneasy",
  "worried", "SAME TECHNOLOGY", "Penny's twine twists", ""),
 (10, 2, W("more"), "ratchet", "the violet glove",
  "cranks a little key on Penny's eyelet and her dollar sign swells violet and stacks three chevrons",
  "worried", "HOW MUCH MORE IT CAN CHARGE YOU", "the shopper's hand tightens on the cart handle", ""),
 (11, 3, 0.0, "snap", "a violet price-gun labeller in the glove",
  "shoots a dashed violet BROWSING tag that flies across and slaps onto the cart's handle flag, knocking the flag back",
  "steady", "BROWSING", "the cart rolls back and its handle bar shakes", ""),
 (12, 3, W("location,"), "pop", "the price gun",
  "shoots a LOCATION tag spinning through the air that slaps down under BROWSING as the cart rolls back an inch",
  "steady", "LOCATION", "the tags flutter on the flag", ""),
 (27, 3, W("purchases"), "snap", "the price gun",
  "shoots a PURCHASES tag that spins down and slaps on under LOCATION, the gun recoiling",
  "steady", "PURCHASES", "the flag bounces", ""),
 (13, 3, W("urgency"), "ring", "a little alarm clock on the cart's handle",
  "rattles and ticks fast, hopping on the handle, as Penny's loupe at the frame's top edge swivels to it",
  "worried", "A GUESS AT YOUR URGENCY", "the shopper checks the clock", ""),
 (14, 3, W("shouldn't"), "buzz", "a paper NO bar with a THEY SAY tab, ink on paper",
  "slides across the three dashed tags and the alarm clock, and the price gun drops its aim",
  "relieved", "SHOULDN'T SET YOUR PRICE, THEY SAY", "the tags stop fluttering", ""),
 (15, 4, 0.0, "whoosh", "a laptop on a plain card table, no store, no window",
  "slides into frame with a tab on its lid reading FTC · 2025 · STUDY, a shopper's oatmeal cuff and hand on its mouse and a cursor wiggling on its screen, while a violet dotted tether runs from the cursor up to a dashed dollar sign held by the company's violet glove at the frame's top, the sign wiggling in step",
  "curious", "FTC · 2025 · STUDY", "the tether pulses on every wiggle", ""),
 (16, 4, W("mouse"), "stop", "the shopper's hand on the mouse",
  "freezes, the tether snaps taut and straight, and the dollar sign stops dead with a pop",
  "startled", "EVEN MOUSE MOVEMENTS", "a single chevron drops a pixel and holds", "rehook: the price was moving with the mouse, and the moment the hand freezes so does the price"),
 (17, 4, W("individual"), "type", "the dashed dollar sign",
  "prints a narrow personal price slip with a tiny cursor glyph on it that ratchets down toward the shopper's side of the table",
  "uneasy", "INDIVIDUAL PRICES", "the slip curls at its end", ""),
 (18, 5, 0.0, "slide", "an FTC index card",
  "slides onto the card table already printed 6 FIRMS and AT LEAST 250 CLIENTS",
  "steady", "FTC · 6 FIRMS · AT LEAST 250 CLIENTS", "the card skids to a stop", ""),
 (19, 5, W("national."), "stamp", "an ink rubber stamp",
  "lands NATIONAL across the FTC card's corner",
  "steady", "NATIONAL", "the card jumps under the stamp", ""),
 (20, 5, W("bill"), "fade", "a dashed ghost outline of a bill page with an empty number box beside the open op-ed, on the store's wooden counter half of the table, a seam away from the FTC card",
  "fades up next to the op-ed, and a pencil hovers over its empty number box and lifts away without writing",
  "puzzled", "ONLY A PLAN · NO BILL YET", "the pencil's shadow slides across the ghost page", ""),
 (21, 6, 0.0, "swing", "a yellow sticky note, blank, half stuck at one corner",
  "flutters onto Penny's loupe in the store, and the loupe drowses half closed behind it",
  "startled", "THEY SAY", "Penny's twine jolts and swings", ""),
 (22, 6, W("sale"), "scribble", "a marker",
  "swoops in and scrawls SALE PRICE across the sticky note, pressing it flat so its loose corner springs up",
  "calm", "SALE PRICE", "the note's loose corner flutters", ""),
 (23, 6, W("without"), "swish", "the shopper in a plain puffer",
  "slides their phone back into a pocket, pointedly not handing it over",
  "calm", "WITHOUT HANDING OVER PERSONAL INFORMATION", "the chevrons dim but stay", ""),
 (28, 6, W("information."), "type", "a plain kraft SALE PRICE slip",
  "prints out of Penny's card and feeds into the shopper's empty hand",
  "calm", "SALE PRICE", "the slip curls in the hand", ""),
 (29, 7, W("planned"), "swoosh", "a dashed ghost outline of a bill page",
  "drifts in over the store floor and hovers, unlanded",
  "puzzled", "THE PLANNED BILL", "the pendant's light passes through it", ""),
 (24, 7, W("line"), "roll", "a spool of Penny's twine at the mullion's foot, the apricot Alaska mountains in the glass behind",
  "pays out a thick twine line that rolls diagonally down across the floorboards along the WHAT IF bracket's edge, sorting a small ferry chip and the plain SALE PRICE slip to the window side and the personal price slip wearing the dashed BROWSING, LOCATION and PURCHASES tags to the checkout side",
  "steady", "ONE LINE · YOUR DATA", "dust puffs where the twine lands", ""),
 (25, 7, W("open."), "chime", "Penny",
  "spins back to her ferry face on the mullion, frame 1's pose, while the ghost bill outline hovers over the line unlanded and the WHAT IF bracket stays on the store half",
  "calm", "OPEN QUESTION", "the dock clock's hand clicks onto the hour", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({26: "on-object", 27: "on-object", 29: "on-object", 2: "on-object", 3: "on-object", 4: "on-object", 5: "on-object", 6: "on-object", 7: "on-object", 8: "on-object", 11: "on-object", 12: "on-object",
                 15: "on-object", 18: "on-object", 19: "on-object", 21: "on-object", 22: "on-object", 24: "on-object"})
CLAIM_MAP = {1: ["narration"], 2: ["narration"], 3: ["c1"], 4: ["c2"], 5: ["c19", "c20"], 6: ["c20"], 7: ["narration"], 8: ["c21"], 9: ["c21"], 10: ["c21"],
             11: ["c7"], 12: ["c7"], 13: ["c8"], 14: ["c7"], 15: ["c16"], 16: ["c18"], 17: ["c18"], 18: ["c16", "c17"], 19: ["c18"], 20: ["c6"],
             21: ["c10"], 22: ["c10"], 23: ["c10"], 24: ["c7"], 25: ["c6"], 26: ["c3"], 27: ["c7"], 28: ["c10"], 29: ["c6"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "harbor-store-window-split", "macro-closeup", "fullbleed-split", "radial-emanate", "single-organic-hero", "", "", "Two jobs",
  "Penny spins on the window's centre mullion between the harbor half and the store half, lands facing out as JOB 1 and JOB 2 chalk onto the glass; the op-ed opens on the sill, two name cards pop up, a pull-quote lifts, and a white ferry glides past the dock clock"),
 (2, 2, "two-up", "wide", "eye", "store-interior-whatif", "eye-level-immersive", "stacked-layers", "push-in-only", "dual-subject", "hard-cut", "build", "What if",
  "A violet dashed WHAT IF bracket snaps round the store; a faceless violet glove on a chain turns Penny to her loupe face and cranks her dollar sign up beside a shopper's cart"),
 (3, 3, "macro-closeup", "insert", "low", "cart-handle-labeller", "macro-closeup", "grid-modular", "assemble-build", "data-as-subject", "match-action", "carry", "What it reads",
  "Low and close on the cart's handle flag inside the bracket: the glove's price gun fires dashed violet BROWSING, LOCATION and PURCHASES tags, an alarm clock rattles, then a violet NO bar slides across them"),
 (4, 4, "push-detail", "close", "low", "card-table-laptop", "instrument-screen", "hud-instrument-frame", "horizontal-traverse", "instrument-as-subject", "hard-cut", "travel", "Mouse movements",
  "Off the store: a laptop on a plain card table with an FTC · 2025 · STUDY tab, the shopper's hand on its mouse, a cursor tethered to a dashed dollar sign the violet glove holds; the hand freezes, the tether snaps taut, and a personal price slip prints"),
 (5, 5, "data-panel", "medium", "overhead", "card-table-top-down", "top-down-map", "grid-modular", "vertical-descent", "structure-as-subject", "graphic-match", "match", "Only a plan",
  "Flat from above on the card table: the FTC card slides in and takes a NATIONAL stamp, then a dashed ghost bill outline fades up beside the open op-ed and a pencil hovers over its empty number box and lifts away"),
 (6, 6, "wide-establish", "wide", "eye", "store-floor-line", "eye-level-immersive", "fullbleed-split", "vertical-descent", "single-organic-hero", "hard-cut", "match", "The line",
  "The signature: a blank sticky note flutters onto the loupe and SALE PRICE is written on it, the shopper pockets their phone and takes the slip, a twine line rolls diagonally across the floor sorting the ferry card from a dashed price tag, and Penny spins back to her ferry face on the mullion"),
]

AMBIENT = {1: "store room tone, a far ferry horn, gulls", 2: "store room tone, a chain rattle", 3: "store room tone", 4: "a quiet room, a mouse click",
           5: "paper hush, a quiet room", 6: "store room tone, the ferry's engine at the dock"}
CENTER = {1: "PENNY at x540 y700 on the mullion", 2: "Penny at x330 y720 and the cart at x760 y1120", 3: "the cart flag at x540 y860",
          4: "the laptop at x540 y980 and the dollar sign at x540 y560", 5: "the cards at x540 y880", 6: "PENNY at x540 y640 and the twine line at y1180"}
HERO = {
 1: ("Penny + split window + ferry + dock clock + op-ed", "primary Penny 55%, secondary the ferry and clock 25%, tertiary the sill 20%"),
 2: ("Penny loupe face + violet glove + WHAT IF bracket + cart", "primary Penny 45%, secondary the glove 30%, tertiary the cart 25%"),
 3: ("cart flag + dashed tags + price gun + alarm clock", "primary the tags 55%, secondary the clock 25%, tertiary the gun 20%"),
 4: ("laptop + cursor tether + dashed dollar sign + glove", "primary the laptop 45%, secondary the dollar sign 35%, tertiary the glove 20%"),
 5: ("FTC card + ghost bill outline + op-ed + pencil", "primary the cards 60%, secondary the stamp and pencil 25%, tertiary the table 15%"),
 6: ("Penny + sticky note + shopper + twine line", "primary Penny 45%, secondary the twine line 30%, tertiary the shopper 25%"),
}
PARTS = {1: 46, 2: 44, 3: 42, 4: 42, 5: 42, 6: 46}
KICKS = (21,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "craneDown", 4: "static:locked low on the counter so the cursor and the dollar sign's wiggle are the only travel",
          5: "static:flat top-down on the counter so the sliding cards are the travel", 6: "riseWith"}

PALETTE = ("A harbor store at December dusk: harbor teal #1F5A63 over an apricot band #E9A77A, an apricot-lit mountain range #F1D3B8 shaded grey-teal #7F9A9C, spruce wood #8A5A3B and floorboards #A9744A, "
           "Penny's kraft #C89B62 with ink #2A211B and a brass loupe #C9A247, a white ferry #F2EFE6 with a teal band #2E7F86, "
           "harbor green-grey shelving #4F6B66, violet #7A5BC2 reserved for the hypothetical, sticky-note yellow #F2E35B reserved for the turn")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-17", "slug": "two-jobs", "title": "Two Jobs",
        "concept": ("On December 16th Reps. Alyse Galvin (HD 14) and Carolyn Hall (HD 16) wrote in the Anchorage Daily News that they see both promise and concern in AI: it can help keep "
                    "planes, buses and ferries on time, but their concern begins when a company uses the same technology to learn how much more it can charge you. They say browsing, location, "
                    "purchases or a guess at urgency shouldn't set your price and that you should get the sale price without handing over personal information, and they plan legislation for "
                    "the coming session (no bill yet). A 2025 FTC study of six firms with at least 250 clients found even mouse movements can be used to set individual prices; it is national. "
                    "Drawn as PENNY, a two-sided kraft price tag in a harbor store window: one face a ferry card ON TIME, the other a price field with a brass loupe eye. Every pricing beat sits "
                    "inside a violet dashed WHAT IF frame, so nothing reads as happening in Alaska. The turn is a sticky note over the loupe; the button lays her twine as a line on the floor. "
                    "Never says AI sets prices in Alaska, never filed or passed, never bipartisan, no other state."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "vertical-descent", "hero_treatment": "single-organic-hero", "layout": "fullbleed-split",
                        "register": "two-faced-price-tag-in-a-harbor-store-window", "palette": PALETTE, "camera_strategy": "window-push-then-interior-truck-then-rise",
                        "light_story": "warm pendant light inside a wood store at apricot dusk, a teal harbor behind the glass, violet only for the what-if",
                        "metaphor": "one tool with two jobs as a price tag with two faces on a window mullion between two worlds; the company as a faceless glove that turns her; the line as a twine that sorts the two jobs"},
        "signature_shot": 6,
        "palette": PALETTE,
        "divergence_note": ("Against the last films: 12-16 a blue polar-noon North Slope tundra with one crimson lamp on a desk phone; 12-12 a white snowy harbor dock in manila and orange "
                            "with a time card; 12-11 a butter-plaster university hall with a cobalt door. This film is a warm wood store interior at apricot dusk with a two-faced kraft tag, "
                            "a navy ferry and a violet what-if frame, a spin-orbit open and a rising final shot. Honest overlap: 12-12 also had a harbor and a kraft-coloured card hero; "
                            "this one lives indoors behind the glass and its card has two faces and a loupe."),
        "treatment": {"title": "Two Jobs", "summary": ad["treatment"], "judge_reasoning": " ".join(tr[3:9])},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "arm": "tease",
                 "frame1": "Penny the kraft price tag already mid-spin on the centre mullion of a harbor store window at dusk, the harbor and an apricot-lit range in one half and the store in the other, her loupe face flashing past her ferry face, the headline burned in",
                 "headline": "SAME TECHNOLOGY. TWO JOBS. ONE LINE.", "name": "Galvin and Hall", "motion_by_s": 0.1,
                 "loopback": "The last shot ends with Penny spinning back to her ferry face in the window as the ferry docks; frame 1 is that same window pose mid-spin, so the loop reads as one motion."},
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(24), "plant_glow_s": 0.5, "plant_sfx": "whoosh",
                      "what": "One tool, two jobs, so where does the line go? Planted by the headline and the spin; paid when the twine lays a line between the ferry window and the checkout"},
        "throughline": {"object": "Penny's twine", "lands_in_button": "lies on the floorboards as the line",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 the twine spins Penny in the window"},
                            {"at_s": b_at(9), "state": "T1 the glove twists it to turn her"},
                            {"at_s": b_at(21), "state": "T2 it jolts as the sticky note lands"},
                            {"at_s": b_at(24), "state": "T3 its spool pays out the line across the floor"}]},
        "reveals": [
            {"t": b_at(17), "type": "build-on", "what": "the frozen dollar sign prints a personal price slip that ratchets out, the escalation made physical", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.0}, {"line": 5, "offset": 0.0, "level": 0.9}, {"line": 6, "offset": 0.0, "level": 1.0},
            {"line": 7, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(16) - 0.05, 3), "level": 0.3}, {"at_s": round(b_at(16) + 0.5, 3), "level": 1.0},
            {"at_s": round(b_at(24) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(24) + 0.5, 3), "level": 1.0},
            {"from_end": 0.25, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(24) - 0.5, 3), "riser_at": round(b_at(15), 3), "silence_at": round(b_at(24) - 0.3, 3),
            "payoff_at": b_at(24), "button_pattern": "callback", "interrupt_at": b_at(21), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1217Ids.ts").write_text(
        "// GENERATED by scripts/board_1217.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
