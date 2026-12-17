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
PENNY = ("PENNY, a two-sided kraft price tag with a face hanging on twine in the front window of a harbor store at a ferry dock, "
         "side A a navy-banded ferry card with ink-dot eyes and an ON TIME stamp, side B a price field with a brass jeweler's loupe for an eye, "
         "a lilac snow range, a dusk harbor and a dock clock on a piling behind the glass")
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "whoosh", PENNY,
  "spins on her twine in a blur, snapping between her ferry face and her loupe face as the camera pushes in on the window",
  "startled", "SAME TOOL. TWO JOBS. ONE LINE.", "the twine twangs and dust lifts off the sill", ""),
 (2, 0, W("jobs."), "boing", "Penny",
  "lands on her ferry face with a springy overshoot, and her ON TIME stamp box fills navy",
  "proud", "ON TIME", "her twine sways and settles", ""),
 (3, 1, 0.0, "flap", "a folded Anchorage Daily News on the store counter",
  "flops open under Penny's window with its opinion page up",
  "curious", "ADN OP-ED · DEC. 16", "Penny glances down at the paper", ""),
 (4, 1, W("Galvin"), "pop", "two name cards on the counter",
  "pop up from the newspaper fold one after the other on little card stands",
  "steady", "REP. GALVIN · HD 14 · REP. HALL · HD 16", "the cards wobble on their stands", ""),
 (5, 1, W("ferries"), "swish", "the navy ferry outside the window",
  "slides out from the dock past the dock clock as the clock's hand lands on the hour, and Penny's twine, tied out the window to the bow line, tugs her straight and proud",
  "proud", "AI CAN HELP · FERRIES ON TIME", "the gull on the piling flaps once", ""),
 (6, 2, 0.0, "click", "a violet dashed WHAT IF frame",
  "snaps down around the store interior with a hard click and an overshoot, marking everything inside it as hypothetical while the lilac Alaska mountains and the ferry dock stay in the window behind",
  "curious", "WHAT IF", "the frame's corners quiver and settle", ""),
 (7, 2, W("company"), "flip", "Penny",
  "flips through edge-on to her loupe face and leans her brass loupe out toward a shopper's cart",
  "curious", "SAME TECHNOLOGY", "the loupe glints in the pendant light", ""),
 (8, 2, W("more"), "ratchet", "the violet dollar sign in Penny's price field",
  "swells and stacks three violet up-chevrons one by one while her loupe eye widens",
  "eager", "HOW MUCH MORE IT CAN CHARGE YOU", "the shopper's hand tightens on the cart handle", ""),
 (9, 3, 0.0, "stamp", "a violet rubber stamp",
  "thumps a BROWSING tag onto the cart's handle flag",
  "steady", "BROWSING", "the cart rolls back an inch", ""),
 (10, 3, W("location,"), "punch", "the same stamp",
  "thumps a LOCATION tag beside it, then PURCHASES on the next",
  "steady", "BROWSING · LOCATION · PURCHASES", "the tags flutter on the flag", ""),
 (11, 3, W("urgency"), "tick", "a little alarm clock on the cart's handle",
  "rattles and ticks fast, its hand spinning, as Penny's loupe swivels to it",
  "eager", "OR HOW URGENTLY YOU NEED IT", "the shopper checks the clock", ""),
 (12, 4, 0.0, "whoosh", "a phone propped on the counter showing a store page",
  "slides into the foreground as the camera cuts low on the counter under the harbor window and its Alaska mountains, its cursor wiggling across the page",
  "curious", "FTC STUDY · 2025", "Penny's dollar sign wiggles in sync with the cursor", ""),
 (13, 4, W("mouse"), "stop", "the shopper's hand on the mouse",
  "freezes, and Penny's wiggling dollar sign and chevrons freeze mid-jitter as her eyes slide away innocently",
  "guilty", "EVEN MOUSE MOVEMENTS", "a single chevron drops a pixel and holds", "rehook: the price was moving with the mouse, and the moment the hand freezes so does the price"),
 (14, 5, 0.0, "stamp", "an FTC index card on the counter",
  "slides in reading 6 FIRMS and AT LEAST 250 CLIENTS and takes a NATIONAL stamp across its corner",
  "steady", "FTC · 6 FIRMS · AT LEAST 250 CLIENTS · NATIONAL", "the card skids under the stamp", ""),
 (15, 5, W("plan."), "clunk", "a blank bill page",
  "drops on the counter and a dry rubber stamp lands on its number box and leaves only an empty outline",
  "puzzled", "ONLY A PLAN · NO BILL YET", "Penny peers down at the blank box", ""),
 (16, 6, 0.0, "slam", "a yellow sticky note",
  "slaps over Penny's brass loupe with a squash and the loupe closes behind it like an eyelid",
  "startled", "SALE PRICE · NO DATA REQUIRED", "Penny's twine jolts and swings", ""),
 (17, 6, W("handing"), "slide", "Penny",
  "swings down blind and hands the shopper a SALE line printed off her own card, and the violet WHAT IF frame fades away",
  "calm", "WITHOUT HANDING OVER PERSONAL INFORMATION", "the shopper smiles and the chevrons drain away", ""),
 (18, 7, 0.0, "swoosh", "Penny's twine",
  "whips down off the window hook and lays itself straight across the floorboards, a line between the ferry window, with the Alaska mountains behind it, and the checkout, and the blank bill page settles onto it",
  "steady", "ONE LINE", "dust puffs where the twine lands", ""),
 (19, 7, W("open."), "chime", "Penny",
  "spins back to her ferry face in the window, frame 1's pose, as the ferry glides back to the dock ON TIME behind her",
  "calm", "THE PLANNED BILL · OPEN QUESTION", "the dock clock's hand clicks onto the hour", ""),
]

PLATE_AT = {i: "lower-third" for i in range(1, 40)}
PLATE_AT.update({4: "on-object", 10: "on-object", 14: "on-object", 15: "on-object"})
CLAIM_MAP = {1: ["narration"], 2: ["c20"], 3: ["c1"], 4: ["c2", "c3"], 5: ["c20"], 6: ["narration"], 7: ["c21"], 8: ["c21"],
             9: ["c7"], 10: ["c7"], 11: ["c8"], 12: ["c16"], 13: ["c18"], 14: ["c16", "c17", "c18"], 15: ["c6"],
             16: ["c10"], 17: ["c10"], 18: ["narration"], 19: ["c6"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "eye", "harbor-store-window", "eye-level-immersive", "centered-hero-lowerthird", "spin-orbit", "single-organic-hero", "", "", "Two jobs",
  "Penny spins in the store window between her two faces and lands on ON TIME; the newspaper opens on the counter, two name cards pop up, and the ferry slides out past the dock clock tugging her twine"),
 (2, 2, "two-up", "wide", "eye", "store-interior-whatif", "over-shoulder", "fullbleed-split", "push-in-only", "dual-subject", "hard-cut", "build", "What if",
  "A violet dashed WHAT IF frame snaps round the store; Penny flips to her loupe face and leans toward a shopper's cart while her dollar sign swells and stacks chevrons"),
 (3, 3, "macro-closeup", "insert", "low", "cart-handle-stamps", "macro-closeup", "grid-modular", "vertical-descent", "data-as-subject", "match-action", "carry", "What it reads",
  "Low and close on the cart's handle flag: a violet stamp thumps BROWSING, LOCATION and PURCHASES tags, then a little alarm clock rattles as Penny's loupe swivels to it"),
 (4, 4, "push-detail", "close", "low", "counter-phone-cursor", "eye-level-immersive", "centered-hero-lowerthird", "oscillate-jitter", "single-organic-hero", "hard-cut", "travel", "Mouse movements",
  "The rehook: a phone on the counter with a wiggling cursor and Penny's dollar sign wiggling in sync above it; the shopper's hand freezes on the mouse and Penny's eyes slide away"),
 (5, 5, "data-panel", "medium", "overhead", "counter-top-down-cards", "top-down-map", "stacked-layers", "horizontal-traverse", "structure-as-subject", "graphic-match", "match", "Only a plan",
  "Flat from above on the counter: the FTC card slides in and takes a NATIONAL stamp, then a blank bill page drops and a dry stamp leaves an empty number box"),
 (6, 6, "wide-establish", "wide", "eye", "store-floor-line", "eye-level-immersive", "centered-hero-lowerthird", "radial-emanate", "single-organic-hero", "hard-cut", "match", "The line",
  "The signature: a sticky note slaps over the loupe and it closes, Penny hands over the sale price blind, her twine whips down into a straight line across the floorboards between the ferry window and the checkout, and she spins back to frame 1 as the ferry docks"),
]

AMBIENT = {1: "store room tone, a far ferry horn, gulls", 2: "store room tone, a cart wheel squeak", 3: "store room tone", 4: "store room tone, a mouse click",
           5: "paper hush, store room tone", 6: "store room tone, the ferry's engine at the dock"}
CENTER = {1: "PENNY at x540 y860", 2: "Penny at x330 y820 and the cart at x760 y1120", 3: "the cart flag at x540 y900",
          4: "the phone at x540 y1060 and Penny at x540 y560", 5: "the cards at x540 y900", 6: "PENNY at x540 y760 and the twine line at y1240"}
HERO = {
 1: ("Penny + store window + ferry + dock clock + newspaper", "primary Penny 55%, secondary the ferry and clock 25%, tertiary the counter 20%"),
 2: ("Penny loupe face + WHAT IF frame + shopper's cart", "primary Penny 50%, secondary the cart 30%, tertiary the frame 20%"),
 3: ("cart flag + stamps + alarm clock", "primary the stamped tags 55%, secondary the clock 25%, tertiary the loupe 20%"),
 4: ("phone + cursor + Penny's dollar sign", "primary the phone 45%, secondary Penny 35%, tertiary the hand 20%"),
 5: ("FTC card + bill page + stamps", "primary the cards 60%, secondary the stamps 25%, tertiary the counter 15%"),
 6: ("Penny + sticky note + twine line + ferry", "primary Penny 50%, secondary the twine line 30%, tertiary the ferry 20%"),
}
PARTS = {1: 46, 2: 44, 3: 42, 4: 42, 5: 42, 6: 46}
KICKS = (16,)
CAMERA = {1: "dollyThrough", 2: "truckAcross", 3: "craneDown", 4: "static:locked low on the counter so the cursor and the dollar sign's wiggle are the only travel",
          5: "static:flat top-down on the counter so the sliding cards are the travel", 6: "riseWith"}

PALETTE = ("A harbor store at December dusk: harbor teal #1F5A63 over an apricot band #E9A77A, a lilac mountain range #B9A9C9, spruce wood #8A5A3B and floorboards #A9744A, "
           "Penny's kraft #C89B62 with ink #2A211B and a brass loupe #C9A247, the ferry navy #1F3A68 with a gold band #E3B23C, "
           "violet #7A5BC2 reserved for the hypothetical, sticky-note yellow #F2E35B reserved for the turn")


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
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "spin-orbit", "hero_treatment": "single-organic-hero", "layout": "centered-hero-lowerthird",
                        "register": "two-faced-price-tag-in-a-harbor-store-window", "palette": PALETTE, "camera_strategy": "window-push-then-interior-truck-then-rise",
                        "light_story": "warm pendant light inside a wood store at apricot dusk, a teal harbor behind the glass, violet only for the what-if",
                        "metaphor": "one tool with two jobs as a price tag with two faces; the line as the tag's own twine laid on the floor; the turn as a sticky note over the loupe"},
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
                 "frame1": "Penny the kraft price tag already mid-spin in a harbor store window at dusk, a ferry at the dock and a lilac range behind the glass, her loupe face flashing past her ferry face, the headline burned in",
                 "headline": "SAME TOOL. TWO JOBS. ONE LINE.", "name": "Galvin and Hall", "motion_by_s": 0.1,
                 "loopback": "The last shot ends with Penny spinning back to her ferry face in the window as the ferry docks; frame 1 is that same window pose mid-spin, so the loop reads as one motion."},
        "open_loop": {"plant_t": round(b_at(1) + 0.3, 3), "pay_t": b_at(18), "plant_glow_s": 0.5, "plant_sfx": "whoosh",
                      "what": "One tool, two jobs, so where does the line go? Planted by the headline and the spin; paid when the twine lays a line between the ferry window and the checkout"},
        "throughline": {"object": "Penny's twine", "lands_in_button": "lies on the floorboards as the line",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 the twine spins Penny in the window"},
                            {"at_s": b_at(5), "state": "T1 tied to the ferry's bow line, it tugs her proud"},
                            {"at_s": b_at(16), "state": "T2 it jolts as the sticky note slaps on"},
                            {"at_s": b_at(18), "state": "T3 it lies across the floor as the line"}]},
        "reveals": [
            {"t": b_at(14), "type": "build-on", "what": "the FTC card builds 6 FIRMS then AT LEAST 250 CLIENTS then the NATIONAL stamp", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 1, "offset": 0.0, "level": 1.05}, {"line": 2, "offset": 0.0, "level": 0.95},
            {"line": 3, "offset": 0.0, "level": 1.0}, {"line": 4, "offset": 0.0, "level": 1.0}, {"line": 5, "offset": 0.0, "level": 0.9}, {"line": 6, "offset": 0.0, "level": 1.0},
            {"line": 7, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(18) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(18) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "room",
            "build_steps": 3, "dip_at": round(b_at(18) - 0.5, 3), "riser_at": round(b_at(12), 3), "silence_at": round(b_at(16) - 0.4, 3),
            "payoff_at": b_at(18), "button_pattern": "callback", "interrupt_at": b_at(16), "extra_dips": []},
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
