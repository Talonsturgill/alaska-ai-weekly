#!/usr/bin/env python3
"""2026-12-31 "The Line on Page Four": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1231.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1231.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 2 applies Gate 0B, 0C and 0D round 1 to the p2 Dramatist treatment. In a fluorescent state records room a brass
Odometer rolls the Department of Law tally up to 167 on December 31st, and Dotty, a permit form with a face and a blank
AI row lit faint violet, rises from an IN tray. The AO 360 stack thumps down with its two section tabs, REGULATORY
REDUCTION and PERMITTING REFORM, 94,444 reviewed storm out of the counter, 179 leave single file and 346 stampede in
and bury Dotty. Page four turns and its one AI line glows violet, and a thin violet arrow passes the counter and dives
into the PERMITTING REFORM tab (the rehook) as Dotty bursts out of the pile. She's three times too wide for the
counter's digit window. The fair case plays inside the PERMITTING REFORM drawer: the spokesperson's words on a card,
her walk past the order's own divider labels, then the AI row's label holder with its slot empty (no tool named). The new governor's name card
says plans to amend on the cover under an amendment flag, a violet bracket draws itself around the page four line alone, Dotty steps inside the bracket while the
counter behind her still reads 167, and the camera pushes into its wheels to loop.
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
DOTTY = ("Dotty, the manila permit form with a face, a paperclip, a dusty sage header band and four rows DIGITIZATION, "
         "AUTOMATION, PUBLIC ACCESS and AI, the AI row's tick box blank and neutral")
ODO = "the brass Odometer mounted on the taupe filing-cabinet wall, its rolling digit wheels"
TALLY = "Dept. of Law tally, via ADN"
LINE4 = "\"Leverage technology, such as artificial intelligence\" · AO 360, page 4"
# Rulings (binding, scorer fixes_owed and Gate 0 round 1): every 167, 179, 346 and 94,444 carries the tally credit.
# No 15 percent, no percent of target, no post_copy_only claim (25 percent, 909, 24,422, cudgel, budget software)
# anywhere. Dotty's AI tick box stays blank and neutral, never an X, never red, never a fail mark. The empty AI label
# slot reads 'no tool named', never 'no tool exists'. Both governors are bond white name cards (no brass, brass is the
# count alone) and Sam Curtis is a text credit only. The section tabs read the order's own headings, REGULATORY
# REDUCTION and PERMITTING REFORM (0B and 0C round 1). Only the arrow at the rehook connects the AI line to a tab. The
# close never implies a measurement happened or what the amendment will say: the bracket draws itself around the line and rests, and the governor's card and flag sit on the cover, never on the AI line.
# Round 2 (Gate 0B, 0C, 0D round 1): AI in the hook headline and a readable AI row at the plant, the fair case moved
# into its own world inside the PERMITTING REFORM drawer, the PendingMark and the TapeMeasure cut (12-30 echoes), the
# button is the bracket around the page four line (Gate 0B and 0D round 2: no hand, no pen, the governor's card and flag on the cover), the final beat split so the loop has its own clocked event.
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "roll", ODO,
  "rolls fast from a blur to 167 with eased acceleration and a last-wheel settle under the fluorescent tube beside a framed Alaska map (AlaskaOutline, no pins or labels) on the rose wall, the headline and the tally chip already up with a small AO 360 kicker above the headline, the camera pushing slowly in and low on the bezel",
  "tense", "167 · " + TALLY + " · AO 360 · signed by then-Gov. Mike Dunleavy", "the bezel's brass catches a flicker from the tube", ""),
 (2, 0, W("thirty"), "tear", "a December 31st TearCalendar page pinned left of the counter",
  "tears off and flutters down past the counter, and below it Dotty peeks up over the front wall of a wooden IN tray with only her eyes showing, following the page down",
  "wary", "December 31st", "the torn stub on the calendar flaps twice", ""),
 (3, 0, W("up"), "pop", DOTTY,
  "rises in the tray until her whole form shows, her AI row large and readable with its label lit a faint violet and its tick box blank, and she looks down at her own empty box as the camera's push lands on it, while a NET GAIN tag swings in and hooks onto the counter's bezel up and away from her",
  "curious", "net gain of 167 · " + TALLY, "the tag swings twice and settles on the bezel", ""),
 (4, 1, 0.0, "thud", "the four page AO 360 stack",
  "thumps down on the desk beside the tray with a dust puff as a bond white name card stands up on its cover, two closed section tabs standing on its edge, and Dotty ducks at the thud",
  "startled", "AO 360 · signed by then-Gov. Mike Dunleavy · REGULATORY REDUCTION · PERMITTING REFORM", "the tabs quiver on the stack edge", ""),
 (5, 1, W("cutting"), "snap-twang", "the REGULATORY REDUCTION tab",
  "lifts and a thin ink thread draws from it up to the torn December 31st calendar stub, while the PERMITTING REFORM tab stays closed and unlit",
  "focused", "regulatory requirements · by December 31st", "the thread tightens with a tiny twang", ""),
 (6, 2, 0.0, "ratchet-whirr", ODO,
  "whir up into a blur, the bezel puffs steam with a hiss and a PaperStorm of reviewed sheets sprays out across the room in front of the wall",
  "frantic", "94,444 reviewed · " + TALLY, "loose sheets drift past the lens", ""),
 (7, 2, W("one"), "page", "179 sheets",
  "leave the tall stack single file toward the left edge with a soft paper slip each, each one pausing politely at the frame line to let the next pass, a thin short stack left behind",
  "polite", "179 eliminated · " + TALLY, "the last one tips an imaginary hat", ""),
 (8, 2, W("three"), "thump", "346 sheets",
  "stampede in from the right in a rising paper rush and pile onto Dotty's tray with a flat thump, the last one flattening her paperclip with a boing, and beside the thin flat-topped 179 stack the taller flat-topped 346 stack's overhang lights up as a brass band",
  "overwhelmed", "346 added · net gain of 167 · " + TALLY, "the pile settles and one corner of Dotty's form sticks out", ""),
 (9, 3, 0.0, "page", "the AO 360 stack",
  "turns its pages with a long-edge DocumentFlip to page four, where one printed line comes on in violet light beside the PERMITTING REFORM heading, the glow rimming the page",
  "curious", LINE4 + " · PERMITTING REFORM", "the page's corner settles with a soft flap", ""),
 (10, 3, W("aimed"), "boing", "a thin violet ink arrow",
  "draws off the glowing line as a straight dart, passes the brass Odometer without touching it, turns once hard and dives into the PERMITTING REFORM tab, and buried Dotty bursts up out of the 346 pile, the top sheets flying off her shoulders",
  "defiant", "AI line covers permitting info only", "the pile's top sheets flip into the air and drift down",
  "rehook: the story flips from the count to the AI line's real job, and the buried form bursts out"),
 (11, 4, 0.0, "squeak", DOTTY,
  "presses herself against the Odometer's round digit window, three times too wide for it, sticks there sideways with a squeak, then peels off and drops back out of frame",
  "stubborn", "counts regulations · " + TALLY, "the digit wheels stay on 167 and don't budge",
  "rehook: the AI line's job can't fit the counter's window"),
 (12, 5, 0.0, "snap", "a ClaimChip card",
  "drops into the open PERMITTING REFORM drawer and snaps onto a warm enamel divider beside Dotty, who stands filed upright among the bond white folders facing the lens, its text typing on and its credit box sliding in under it, and she leans in to read it",
  "attentive", "\"efforts to streamline permitting and use artificial intelligence\" · Dept. of Law spokesperson Sam Curtis, via ADN",
  "the card's fold creases flatten against the divider",
  "rehook: the fair case opens inside the drawer the arrow dove into"),
 (13, 5, W("streamline"), "chime", DOTTY,
  "walks forward along the drawer past three enamel dividers labelled with the order's own words, DIGITIZATION, AUTOMATION and PUBLIC ACCESS, in neutral enamel with no glow and no ticks, while the card's last words, use artificial intelligence, underline in violet, and she reaches the drawer front as the label holder starts to slide in, her rows unchanged and her AI tick box blank",
  "hopeful", "DIGITIZATION · AUTOMATION · PUBLIC ACCESS", "the underline settles under the card's last line", ""),
 (14, 6, W("tool"), "clunk", "the drawer's enamel label holder for the AI row",
  "slides into view at the front of the drawer, its card slot visibly empty with the no tool named plate inside the holder, and Dotty looks from the empty slot to her own blank AI box and back",
  "uncertain", "no tool named", "the drawer's folders settle once behind her", ""),
 (15, 7, 0.0, "clip", "a second bond white name card",
  "stands up on the AO 360 cover, folded back on the desk beside page four, and an ink-black paper amendment flag clips onto the cover's top edge, the whole order flagged, with no hand in frame",
  "poised", "Gov. Jonathan Kreiss-Tomkins · plans to amend", "the flag flutters once and settles on the cover edge", ""),
 (16, 7, W("order"), "swish", "a thin violet ink bracket",
  "draws itself off the end of the page four arrow's ink, the film's own annotation in the AI line's colour, one straight margin bracket around the page four line alone, then rests",
  "steady", "", "the bracket's ink settles with a faint sheen", ""),
 (17, 7, W("measure"), "tap", DOTTY,
  "hops down into the margin inside the bracket, lands with a small tap and stands beside the glowing line, her AI tick box still blank, while the Odometer stays soft behind her on 167 beside the framed Alaska map on the rose wall",
  "curious", "", "one more sheet flutters into the tray behind her", ""),
 (18, 7, W("alone"), "roll", ODO,
  "comes into focus as the camera pushes past Dotty into the Odometer close-up that matches the open, the grade crossing back to the office tube, still on 167, and its wheels begin to roll as the loop restarts",
  "tense", "", "the bezel catches the tube's flicker again", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c-10", "c-01"], 2: ["c-02"], 3: ["c-10", "c-05"], 4: ["c-01", "c-06"], 5: ["c-02", "c-06"], 6: ["c-07"],
             7: ["c-08"], 8: ["c-09", "c-10"], 9: ["c-05", "c-06"], 10: ["c-06"], 11: ["c-10", "c-06"], 12: ["c-13"],
             13: ["c-13", "c-05"], 14: ["c-14"], 15: ["c-16"], 16: ["c-16", "c-05"], 17: ["c-05", "c-10"], 18: ["c-10"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "push-detail", "close", "low", "records-room-counter-wall", "eye-level-immersive", "stacked-layers", "vertical-descent", "data-as-subject", "", "", "Deadline day",
  "A low slow push on the brass Odometer rolling to 167 on the taupe cabinet wall, the headline 167 more regulations, AI aimed at permitting and the tally chip up with an AO 360 kicker, a December 31st calendar page tearing off and fluttering down to Dotty peeking from her IN tray, then Dotty rising so her AI row reads large with its label faint violet and its box blank as a NET GAIN tag hooks on the bezel"),
 (2, 1, "wide-establish", "wide", "high", "records-room-desk", "cross-section-cutaway", "centered-hero-lowerthird", "vertical-descent", "structure-as-subject", "carried-element", "build", "The order",
  "The torn calendar page carries down onto the desk as the four page AO 360 stack thumps beside the tray, a bond white name card reading Signed by then-Gov. Mike Dunleavy, two closed section tabs on its edge, and the REGULATORY REDUCTION tab lifting with a thread to December 31st"),
 (3, 2, "data-panel", "medium", "eye", "records-room-count", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "whip-pan", "build", "The count",
  "The counter's wheels whir up and steam as a PaperStorm of 94,444 reviewed sprays out, 179 sheets leave single file to the left and 346 stampede in from the right to bury Dotty's tray, and the 346 stack's overhang over the 179 lights up as the net gain of 167"),
 (4, 3, "macro-closeup", "insert", "overhead", "page-four", "macro-closeup", "single-object-void", "radial-emanate", "data-as-subject", "mask-wipe", "match", "Page four",
  "A DocumentFlip turns the stack to page four, the line Leverage technology, such as artificial intelligence glowing violet beside the PERMITTING REFORM heading, then a pull out to a high three-quarter as a thin violet arrow passes the Odometer and dives into the PERMITTING REFORM tab, and Dotty bursting out of the pile"),
 (5, 4, "subject-portrait", "close", "eye", "odometer-digit-window", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "match-action", "carry", "Too wide for the window",
  "Dotty's burst carries into her pressing against the Odometer's round digit window in close-up, three times too wide for it, sticking sideways and peeling off while the wheels stay on 167"),
 (6, 5, "alt-vantage", "medium", "overhead", "permitting-reform-drawer", "top-down-map", "grid-modular", "vertical-descent", "single-organic-hero", "hard-cut", "travel", "Inside the drawer",
  "A hard cut along the violet arrow's path (the arrow itself not drawn) into the open PERMITTING REFORM drawer, the crane starting overhead and settling at a high angle about 55 degrees down the drawer's length, warm enamel walls and dividers at card-catalog scale, Dotty filed upright among bond white folders, the spokesperson's words landing as a card on a divider, Dotty walking past the DIGITIZATION, AUTOMATION and PUBLIC ACCESS dividers to the front, then the AI row's enamel label holder with its slot empty, no tool named"),
 (7, 7, "push-detail", "close", "eye", "page-four-margin", "eye-level-immersive", "centered-hero-lowerthird", "vertical-rise", "data-as-subject", "graphic-match", "match", "The line on its own",
  "A graphic match from the empty label slot's rectangle to the page four line, easing back to take in the AO 360 cover folded back beside it, where a second bond white name card reads Gov. Jonathan Kreiss-Tomkins with plans to amend and an ink-black amendment flag tabs onto the cover's edge, a violet bracket draws itself off the arrow's ink around the line alone, Dotty steps inside the bracket, and the camera pushes past her into the Odometer still on 167 as its wheels start to roll to loop"),
]

AMBIENT = {1: "the fluorescent tube's hum and a wall clock tick", 2: "the tube's hum and a quiet room tone with paper settling",
           3: "the tube's hum, a counter whir and drifting paper", 4: "a hushed room tone and the violet line's soft shimmer",
           5: "the tube's hum and the counter's idle tick close up", 6: "a hollow enamel drawer tone and folders shifting softly",
           7: "the tube's hum and the counter's idle tick"}
CENTER = {1: "the AO 360 kicker y440 to 470 and the headline y480 to 600 (fading out by 2.6 s), the Odometer x220 to 860 y640 to 900 with digits y700 to 800 at least 80 px tall, the calendar x40 to 200 y640 to 820, the framed AlaskaOutline x880 to 1060 y640 to 800, the IN tray x300 to 780 y960 to 1220 with Dotty rising to y900 and her AI row at about y1130, the tally chip y1250 to 1320",
          2: "the desk plane y860 to 1336, the AO 360 stack x140 to 560 y820 to 1200 with its two tabs on its right edge at y840 to 920, the name card on its cover at about y960, the tray x620 to 1000 y1000 to 1240 with Dotty, the plate y1250 to 1320",
          3: "the Odometer small up top x360 to 720 y460 to 640, the 179 stack and the sheets leaving x60 to 480 y780 to 1200, the 346 stack and the tray x560 to 1020 y740 to 1240, the net gain band across the overhang at about y760 to 840, chips y1250 to 1320",
          4: "page four full frame x100 to 980 y480 to 1320, the glowing line at about y900 with its credit under it and the PERMITTING REFORM heading above it at y820, then at the b10 freeze in a high three-quarter (the headline faded at 2.6 s, so y440 to 640 is the Odometer's) the Odometer upper left x80 to 420 y460 to 640, the page four line x480 to 900 y880 to 920, the arrow leg 1 from the line's left end up-left to (470, 700) clearing the bezel bottom by 60 px, one hard turn, leg 2 down-right to the tab x860 to 960 y1040 to 1100, Dotty bursting from the pile x110 to 410 y940 to 1260 at least 260 px tall, the plate x500 to 1000 y1180 to 1290",
          5: "the Odometer's digit window x240 to 840 y560 to 860 filling the frame, Dotty pressed sideways against it at least 300 px tall, the plate y1250 to 1320",
          6: "the drawer interior seen at a high angle about 55 degrees down its length, warm enamel walls x60 and x1020, three labelled dividers receding, Dotty upright facing the lens x300 to 600 y700 to 1100 with her face at least 90 px, the card on its divider to her right x640 to 1000 y720 to 900, the empty label holder in the foreground x300 to 780 y1120 to 1300 by b14 with its plate inside it",
          7: "page four's margin x80 to 1000 y600 to 1320, the bracketed line at about y820 to 900, the AO 360 cover folded back x620 to 1000 y500 to 820 with the name card on it x660 to 980 y560 to 700 and the ink-black flag on its top edge, Dotty x120 to 460 y880 to 1320 inside the bracket, the Odometer soft behind upper centre x360 to 720 y440 to 620 on 167, then full frame for the loop"}
HERO = {
 1: ("Odometer + TearCalendar + InTray + Dotty + AlaskaOutline map", "primary the Odometer rolling 50%, secondary Dotty and her AI row 35%, tertiary the calendar and the room 15%"),
 2: ("AO 360 stack + name card + section tabs + InTray + Dotty", "primary the stack and its tabs 60%, secondary the name card 25%, tertiary Dotty ducking 15%"),
 3: ("Odometer + PaperStorm + 179 and 346 sheet stacks + InTray", "primary the two streams of sheets 60%, secondary the net gain band 25%, tertiary the counter 15%"),
 4: ("DocumentFlip page four + violet line + arrow + Odometer + Dotty", "primary the glowing line and the arrow 60%, secondary Dotty's burst 30%, tertiary the counter 10%"),
 5: ("Dotty + the Odometer's digit window", "primary Dotty squeezed sideways 60%, secondary the window and its 167 wheels 40%"),
 6: ("Dotty + permitting drawer + labelled dividers + ClaimChip card + empty label holder", "primary Dotty among the folders 50%, secondary the card 30%, tertiary the empty slot 20%"),
 7: ("page four line + violet bracket + AO 360 cover + name card + amendment flag + Dotty + Odometer", "primary the bracketed line and Dotty 60%, secondary the cover, name card and flag 25%, tertiary the counter on 167 15%"),
}
# Panel round 1 (flow-critic, j1) sound contacts, keyed by authoring beat. HITS are extra onsets of the beat's own take,
# seconds after its (offset) onset; OFFSETS move the onset to the frame the picture makes contact (Ep1231.tsx timing).
#   b5  the twang lands as the ink thread pulls taut, t5+15..t5+22 in S2 (the twang wobble and stub swing start t5+22)
#   b6  the Odometer's whirr: a ratchet run and two softer repeats while the wheels blur up at the S3 cut
#   b10 the boing as Dotty bursts up out of the 346 pile on t10 (cut 2 picture), again as the arrow dives in and the tab jumps (t10+36)
#   b11 the squeak on each of her three shoves into the digit window (S5 f 9, 24, 38), softer each time as the shoves weaken
HITS = {6: [0.27, 0.54], 10: [1.2], 11: [0.5, 0.967]}
OFFSETS = {5: (22, "the twang lands as the ink thread snaps taut to the calendar stub and starts to wobble, t5+22 in S2"),
           11: (9, "the squeak lands on Dotty's first shove into the digit window, S5 f9, where the squeak lines draw")}
PARTS = {1: 46, 2: 40, 3: 52, 4: 38, 5: 30, 6: 44, 7: 48}
KICKS = (8,)
CAMERA = {1: "craneDown+dollyThrough:a low crane down the cabinet wall onto the Odometer and a slow push that lands on Dotty's AI row",
          2: "craneDown:cranes down with the falling calendar page onto the desk and the stack",
          3: "truckAcross:trucks right from the sheets leaving to the stampede burying the tray",
          4: "dollyThrough+orbitReveal:holds straight down on page four as it turns and then pulls back and swings to a high three-quarter to follow the arrow past the counter into the tab",
          5: "static:locked on the digit window so the third Odometer close-up reads as Dotty's gag and not another push on the counter",
          6: "craneDown+dollyThrough:cranes down into the drawer along the arrow's path from overhead to a high angle about 55 degrees and tracks along the dividers with Dotty to the empty label holder",
          7: "riseWith+dollyThrough:rises with the self-drawing bracket up the page four line and then pushes past Dotty into the Odometer wheels to loop"}

PALETTE = ("A state records room after dark, a dusty rose plaster wall #CFA99E (shade #A8837A), warm taupe-grey filing cabinets #5C5048, an putty linoleum desk #A3957E, "
           "Dotty in manila #EFDDA6 with a dusty sage header band #9AA58F, bond-white sheets and name cards #F5F1E6, the count in brass #B8913A on the Odometer alone, "
           "the AI line in signal violet #7C4DFF (highlight #B9A2FF) only on Dotty's AI row label at the plant, page four's line, the arrow, the PERMITTING REFORM tab once hit, the card's underline and the bracket, "
           "warm enamel #8A7D72 for the drawer with bond white folders, mulberry slate #3A2E3A shadows and ink #1C1A24 outlines, with no cyan, amber, saffron, copper, terracotta or magenta")
FP_PALETTE = "Warm dusty rose #CFA99E, taupe-grey cabinet #5C5048, putty desk #A3957E, manila #EFDDA6, dusty sage band #9AA58F, bond white #F5F1E6, warm brass #B8913A, bright signal violet #7C4DFF, warm enamel #8A7D72, mulberry shadow #3A2E3A, ink #1C1A24"


def BOARD_HEAD(b_at, end, ad, tr):
    reasoning = next((l[len("Judge reasoning: "):] for l in tr if l.startswith("Judge reasoning: ")), "")
    return {
        "run_date": "2026-12-31", "slug": "the-line-on-page-four", "title": "The Line on Page Four",
        "concept": ("Governor Mike Dunleavy's Administrative Order 360 set December 31st as the deadline for cutting regulatory requirements. "
                    "A Department of Law tally reported by the ADN says 94,444 regulations were reviewed, 179 eliminated and 346 added, a net gain of 167. "
                    "The order's one AI line, 'Leverage technology, such as artificial intelligence', sits under permitting reform and is aimed at permitting "
                    "information, not the regulation cut, so the 167 can't grade it. A Department of Law spokesperson listed efforts to streamline permitting "
                    "and use artificial intelligence, and no AI permitting tool is named. New Governor Jonathan Kreiss-Tomkins plans to amend the order. "
                    "Drawn as a brass Odometer that only counts regulations, Dotty, a permit form whose AI row stays blank, a violet page four line and an arrow "
                    "that skips the counter into the PERMITTING REFORM drawer, where the AI row's label slot is empty, and a bracket that draws itself around the line alone in the button. No percent of the target, no 25 percent, no 909."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "vertical-descent", "hero_treatment": "data-as-subject", "layout": "fullbleed-split",
                        "register": "a brass counter that rolls a regulation tally up on deadline day while a permit form with a blank AI row gets buried, then follows the order's one AI line into the permitting drawer it was written for",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a low crane down a cabinet wall onto a rolling counter, a crane down with a falling calendar page onto a desk, a whip-pan truck across two streams of sheets, a top-down hold on a turning page that pulls back to a high three-quarter to follow an arrow past the counter, a match-action close push on a form pressed against the counter's window, a hard cut down into a warm enamel permitting drawer settling at a high angle, and a graphic match to the page four margin that rises with a self-drawing bracket and pushes into the counter to loop",
                        "light_story": "a cool fluorescent tube key over a warm dusty rose records room with warm brass only on the count, a faint violet on the form's AI row at the plant, a violet line that comes on at page four and rims the form, a warm enamel drawer lit cold from the open top, and at the button the bracketed line is the brightest thing in the room while the counter behind stays warm brass on 167",
                        "metaphor": "a regulation tally as a brass counter that only counts one thing, and the order's AI line as a permit form too wide for the counter's window, filed in a different drawer with its label slot still empty"},
        "signature_shot": 4,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-30 (a straight-down khaki-olive summer coast, slate-teal sea, an indigo orbit, a cyan faced box and an amber cursor, an orbital-aerial multiplicity swarm) "
                            "and 12-29 (a saffron wall, ochre floor, a copper ScalePans shot as an exploded diagram with terracotta and oxblood and forecast magenta). This one is an interior state records room "
                            "at dusk in dusty rose and slate with a grey-green desk, warm brass only on the counter and a signal violet that belongs to the AI line alone. Its film-level axes are "
                            "eye-level-immersive, fullbleed-split, vertical-descent and data-as-subject, none of which the last four films used as their fingerprint. Against Dotty's last leads, 12-26 "
                            "(a rain teal top-down map with salmonberry boxes) and 12-18 (tomato row ink and a silver cursor), there's no map, no outdoor light and no cursor, and she's buried and then "
                            "filed rather than checked. No balance scale, no Brack, no ScalePans, no server box, no stamp, no BrassPlate (12-29), no TapeMeasure and no dotted pending ring (12-30 S3 and b18), no cursor. "
                            "Declared echoes: the Odometer was 12-26's hero prop and here is the count, not the hero; the TearCalendar page was 12-29's button and here it opens the film and is the carried element of the S1 to S2 cut, the deadline falling onto the order's desk. "
                            "The back half is new ground: an enamel permitting drawer with the order's own divider labels and an empty label slot, and a bracket drawing itself around one printed line with no hand, with no credit chip then pending mark then two-up loop arc."),
        "treatment": {"title": "The Line on Page Four", "summary": ad["treatment"], "judge_reasoning": reasoning},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "anomaly-question", "arm": "tease",
                 "frame1": "A low push on a brass Odometer on a taupe cabinet wall in a fluorescent records room, its wheels already rolling toward 167 from frame one, a small AO 360 · signed by then-Gov. Mike Dunleavy kicker and the headline 167 more regulations, AI aimed at permitting landing by 1.0 s and the chip Dept. of Law tally, via ADN stamped under it by 1.3 s, a December 31st calendar page about to tear",
                 "headline": "167 more regulations, AI aimed at permitting", "name": "AO 360",
                 "name_note": "tease arm, frame one says what happened and what's at stake, opens on the number and never on the name, asks no question and names no method, the AO 360 name rides the kicker above it, and the tally credit is up by 1.3 s",
                 "motion_by_s": 0.3,
                 "loopback": "The last beat pushes into the Odometer close-up that matches the cold open, still on 167, and its wheels begin to roll, so the film loops into its own first frame."},
        "open_loop": {"plant_t": b_at(3), "pay_t": b_at(17), "plant_glow_s": 0.5, "plant_sfx": "pop",
                      "what": "Under the 167, Dotty's blank AI box asks where the order's AI went and whether that count measures it. Planted as she rises with her AI row large and faintly violet, the colour page four's line will wear, and looks at her own empty tick box. Paid partly at page four, when the arrow skips the counter, in the drawer, where the AI row's label slot is empty, and in full at the button, where she stands inside the bracket around the AI line while the counter behind her still reads 167."},
        "throughline": {"object": "Dotty's blank AI tick box", "lands_in_button": "blank still, inside the bracket around the page four line",
                        "states": [
                            {"at_s": b_at(3), "state": "T0 blank under a faint violet AI label, Dotty eyeing it"},
                            {"at_s": b_at(8), "state": "T1 buried under the 346"},
                            {"at_s": b_at(10), "state": "T2 bursting out as the arrow lands on PERMITTING REFORM"},
                            {"at_s": b_at(11), "state": "T3 too wide for the counter's window"},
                            {"at_s": b_at(14), "state": "T4 the drawer's AI label slot is empty, no tool named"},
                            {"at_s": b_at(17), "state": "T5 still blank, inside the bracket beside the line"}]},
        "reveals": [
            {"t": b_at(8), "type": "build-on", "what": "the escalation: the 346 stack rises past the thin 179 stack and its overhang lights up as the net gain of 167", "hold_s": 0.7},
            {"t": b_at(10), "type": "scale-pullback", "what": "the turn: from the one glowing line on page four the camera pulls back to show the arrow skipping the counter into PERMITTING REFORM", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 0.7}, {"line": 2, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(9) - 0.4, 3), "level": 0.55},
            {"at_s": round(b_at(10) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(10) + 0.3, 3), "level": 0.6},
            # b14 hold (round 1 flow, j1): the background arc (room tone, sfx and bed) swells from the clunk through the no
            # tool named hold into the pre-button silence dip after line 6, so the 35 to 38 s hold rises instead of sliding
            # flat. 0.9 is where the old 0.6 to 1.0 ramp already stood at the clunk, so nothing before 34.37 s moves.
            {"at_s": round(b_at(14), 3), "level": 0.9}, {"line": 6, "offset": 3.5, "level": 1.4},
            {"line": 7, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(9) - 0.4, 3), "riser_at": round(b_at(9), 3), "silence_at": round(b_at(10) - 0.3, 3),
            "payoff_at": b_at(10), "vo_gaps": [],
            "riser_source": "the counter's whir and the stampede's paper rush rising under the page turn, cut dead about 0.3 s before 'aimed' as the violet line holds",
            "button_pattern": "callback", "button_sfx": "the counter's wheels starting to roll as the camera pushes in, the cold open's own roll, so the loop rhymes", "extra_dips": [],
            "ambience": ["room"]},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    total = board["total_seconds"]
    for bt in board["beats"]:
        if not bt["draw"]["annotation"]:
            bt["draw"]["annotation"] = "none"
    for sh in board["shots"]:
        sh["start_s"] = min(b["at_s"] for b in board["beats"] if b["shot"] == sh["id"])
    end = round(total - board["tail_s"], 3)
    for i, sh in enumerate(board["shots"]):
        nx = board["shots"][i + 1]["start_s"] if i + 1 < len(board["shots"]) else end
        sh["t"] = f"{sh['start_s']:.3f}-{nx:.3f}"
    lb, ls = board["beats"][-1], board["shots"][-1]
    lb["t"] = f"{lb['at_s']:.3f}-{total:.3f}"
    ls["t"] = f"{ls['start_s']:.3f}-{total:.3f}"
    ids = board.pop("_ids")
    for key, offs in HITS.items():
        for bt in board["beats"]:
            if bt["id"] == ids.get(key):
                bt["sfx_hits"] = offs
    for key, (frames, why) in OFFSETS.items():
        for bt in board["beats"]:
            if bt["id"] == ids.get(key):
                bt["sfx_offset_frames"] = frames
                bt["sfx_offset_reason"] = why
    (ROOT / "video-engine" / "src" / "Ep1231Ids.ts").write_text(
        "// GENERATED by scripts/board_1231.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
