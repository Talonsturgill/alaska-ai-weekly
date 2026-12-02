#!/usr/bin/env python3
"""2026-12-02 "It Came in the Box": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1202.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1202.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
T = "Tabby, a low wide aubergine flag-dispenser with a brass snout and a face on its flank"
P = "the kraft renewal parcel stencilled WESTLAW RENEWAL"
HAND = "the lawyer's hand"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "thump", P, "drops onto a honey oak desk under a rain window onto an Alaska channel and spruce ridge and thumps, dust puffing off its corners", "steady", "WESTLAW RENEWAL", "the desk lamp shivers", ""),
 (2, 0, W("approved"), "pop", T, "pokes its brass snout up through the parcel's lid gap and blinks out", "curious", "AI TOOLS INSIDE", "the lid flap lifts an inch", ""),
 (3, 0, W("Eight"), "click", "eight aged-brass toggles on an oak rail", "throw to YEA one after another", "steady", "8 YEAS · 0 NAYS", "each toggle settles", ""),
 (4, 0, W("questions."), "flip", "a printed council agenda sheet", "slides in under the toggle rail, its line QUESTIONS FROM MEMBERS still blank", "steady", "QUESTIONS FROM MEMBERS", "the sheet's corner lifts", ""),
 (5, 1, 0.0, "whoosh", "the view", "pulls back to a long council table, eight faceless members in charcoal and warm grey, a framed Alaska map on the back wall", "steady", "LEGISLATIVE COUNCIL · NOVEMBER 30TH", "a ceiling light bank flickers on", ""),
 (6, 1, W("Westlaw"), "slide", "a contract folder", "slides down the table and stops at the chair's place", "steady", "WESTLAW CONTRACT", "the folder spins a little and settles", ""),
 (7, 1, W("thousand"), "roll", "a flip counter on the folder", "rolls up to $439,355 and a five-year ribbon unspools beside it", "steady", "$439,355 · 5 YEARS", "the digits settle", ""),
 (8, 2, 0.0, "swoosh", "two fat shelf spines, WESTLAW and LEXISNEXIS", "lean together on a shelf in the research room like roommates, an Alaska ferry crossing the channel in the window behind", "steady", "ALREADY 1 OF 2 MAIN RESEARCH TOOLS", "a dust mote drifts past them", ""),
 (9, 2, W("Legislative"), "knock", "a frosted office door", "swings open under its painted name, LEGISLATIVE LEGAL SERVICES", "steady", "LEGISLATIVE LEGAL SERVICES · THE LEGISLATURE'S LAWYERS", "the door's glass rattles", ""),
 (10, 3, 0.0, "creak", P, "sits on the desk as its lid starts to lift by itself", "curious", "INSIDE THE RENEWAL", "the string twangs", ""),
 (11, 3, W("subscription"), "shimmer", "a yellow starburst sticker", "slaps onto the parcel front as the lid flies up and stands open", "eager", "SUBSCRIPTION INCLUDES AI TOOLS", "the sticker wobbles", "rehook: the lid flies up and the starburst slaps on"),
 (12, 3, W("tools."), "boing", T, "climbs out over the parcel's rim, its roll of flags spinning, and lands on the desk", "eager", "THE AI TOOLS · AS DRAWN", "it bounces once on its rubber feet", ""),
 (13, 4, 0.0, "whirr", "a legal brief on a blueprint conveyor", "rides toward Tabby across a pale drafting sheet", "curious", "COCOUNSEL · SUMMARIZES, REVIEWS, FLAGS · PER ALASKANEWS", "the rollers turn", ""),
 (14, 4, W("omissions"), "snap", T, "pushes a mustard flag out of its snout and the flag pops open, landing upright beside a gap in the brief's paragraph", "eager", "FLAGS OMISSIONS", "the flag quivers", ""),
 (15, 4, W("arguments,"), "tap", HAND, "comes in, takes the flag off the snout and holds it to the page to read", "steady", "FLAGS GO TO A LAWYER", "the page tilts under the hand", ""),
 (16, 5, 0.0, "page", "Nauman, a figure in a grey suit with a name plate", "turns a page on a presentation easel in the office", "steady", "EMILY NAUMAN · DIRECTOR, LEGISLATIVE LEGAL SERVICES", "the easel rocks", ""),
 (17, 5, W("months,"), "flutter", "two month pages of a desk calendar", "tear off and flutter down past the easel", "steady", "TESTED FOR 2 MONTHS", "the pages tumble", ""),
 (18, 5, W("staff"), "ding", "three staff figures at desks", "nod and lift a thumb as Tabby hands one of them a flag", "proud", "\"WELL RECEIVED BY OUR STAFF\" · NAUMAN", "a pencil spins in a cup", ""),
 (19, 6, 0.0, "scratch", "a manila binder labelled OFFICE POLICY", "flops open on the desk beside the parcel, the Alaska spruce ridge in the window behind", "curious", "WHO WROTE THE RULES?", "its pages fan", ""),
 (20, 6, W("office"), "swish", "manila policy tape", "unrolls across the parcel's front reading OFFICE POLICY", "steady", "OFFICE POLICY · THE OFFICE'S OWN", "the tape snaps flat", ""),
 (21, 6, W("confidential"), "slam", "a CONFIDENTIAL folder", "slides toward Tabby and a desk drawer shuts it away before it gets there", "steady", "NO CONFIDENTIAL CLIENT INFO IN AI TOOLS", "the drawer knob jiggles", ""),
 (22, 7, W("flag"), "tick", HAND, "drops in, plucks Tabby's next flag off the snout and slides a pencil across the page to tick the line it marks", "steady", "AI WORK FLAGGED AND REVIEWED · PER ALASKANEWS", "the pencil taps", ""),
 (46, 7, 0.0, "slide", T, "feeds out a fresh flag and swivels its snout toward the waiting hand", "eager", "PER ALASKANEWS", "the roll ticks round", ""),
 (23, 8, 0.0, "flap", "a pale blue sticky note", "drops out of the air and lands flat on the parcel's lid, sticking with a slap", "curious", "WEST PUBLISHING · THOMSON REUTERS", "the note's corner curls", ""),
 (47, 8, W("office"), "clink", T, "peers up at the note on the lid as its corner presses flat", "curious", "THE VENDOR'S WORD", "the note's edge glints", ""),
 (24, 8, W("train"), "type", "the blue note's lines", "stamp in one row at a time, INPUTS NOT USED FOR TRAINING, and the note lifts and drops back flat", "steady", "INPUTS NOT USED FOR TRAINING · PER THE VENDOR", "the note flutters", ""),
 (25, 9, 0.0, "thud", "a graphite block for the current price", "is set down on the desk beside the WESTLAW spine under the window onto an Alaska channel, the parcel turned away", "steady", "THE PRICE · PER ALASKANEWS", "the block settles", ""),
 (26, 9, W("percent"), "heavy", "a taller graphite block labelled YEAR 1", "lands beside the NOW block, standing about 43 percent taller on one scale", "steady", "YEAR 1 ABOUT 43% MORE · THEN +6% A YEAR · PER ALASKANEWS", "the desk jumps under it", "rehook: the YEAR 1 block slams down about 43 percent taller"),
 (27, 9, W("rising"), "rattle", "four more graphite blocks, 4 of 4 a step taller than the last", "step up after it in a rising row", "steady", "+6% A YEAR · PER ALASKANEWS", "the blocks clatter into line", ""),
 (28, 9, W("exemption."), "press", "a tag hung on the WESTLAW spine", "flips round to read NOT COMPETITIVELY BID", "steady", "NOT COMPETITIVELY BID · PER ALASKANEWS", "the tag swings", ""),
 (29, 10, 0.0, "squeak", T, "shuffles away from the price staircase and looks back at it, sheepish", "sheepish", "NO SOURCE WE READ TIES THE RISE TO THE AI", "its roll stops", "rehook: Tabby shuffles off the price staircase"),
 (30, 11, 0.0, "swing", "Nauman", "swings the easel round to a board titled THE OFFICE'S CASE", "steady", "THE FAIR CASE", "the easel legs settle", ""),
 (31, 11, W("use,"), "thunk", "a block reading ALREADY IN USE", "drops onto the easel's ledge", "steady", "ALREADY IN USE", "the ledge flexes", ""),
 (32, 11, W("tested"), "clunk", "a block reading AI TESTED FIRST", "stacks on top of it", "steady", "AI TESTED FIRST", "the stack wobbles and holds", ""),
 (33, 11, W("policy"), "pin", "a block reading POLICY BARS CLIENT SECRETS", "lands on top, square", "steady", "POLICY BARS CLIENT SECRETS", "the stack settles", ""),
 (34, 12, W("line"), "bloop", "a dashed arrow from the easel", "swings out and lands on a small courthouse silhouette standing beside a capitol silhouette on a framed Alaska map", "steady", "\"IN LINE WITH OTHER BRANCHES\" · NAUMAN", "the arrowhead bobs", "rehook: the dashed arrow swings out to the courthouse beside the capitol"),
 (35, 13, 0.0, "clack", "fifteen small attorney figures at one long desk and four at a second", "type away under the office's ceiling lights", "steady", "15 ATTORNEYS · 4 VICTIMS' RIGHTS · PER ALASKANEWS", "a stack of bills grows on the end of the desk", ""),
 (48, 13, W("plus"), "pop", "four more small figures at a second desk", "roll their chairs in to a second desk as a book cart rolls past behind them", "steady", "PLUS LIBRARY AND RESEARCH STAFF · PER ALASKANEWS", "the cart's wheel squeaks", ""),
 (36, 13, W("cited"), "tock", "a wall clock over the desks", "sweeps its minute hand and the typing speeds up", "steady", "\"TIGHT LEGISLATIVE TIMELINES\" · NAUMAN, PER ALASKANEWS", "papers lift in the draught", ""),
 (37, 14, 0.0, "knock", "Hannan, the chair, a figure at the head of the council table", "swings a placard up off the table and it lands upright in the hand reading OBJECTION FOR DISCUSSION", "steady", "THE CHAIR · OBJECTION FOR DISCUSSION", "the placard wobbles", ""),
 (38, 14, W("case"), "rustle", "Nauman", "turns the easel page toward the table in open session", "steady", "NAUMAN PRESENTS · OPEN SESSION", "the page settles", ""),
 (39, 14, W("roll"), "clip", "the chair", "lowers the placard and the toggle rail lights for the roll", "steady", "\"HEARING AND SEEING NONE\" · THE CHAIR", "the rail hums", ""),
 (40, 15, 0.0, "hush", "a split room under one even ceiling light", "shows the office side, its window onto the Alaska channel, with the manila binder, the policy tape and the blue note, and the council side with eight toggles, a plain table edge between", "steady", "SAFEGUARDS MADE PUBLIC", "the ceiling light bank runs across both halves", "rehook: the room splits along a plain table edge"),
 (41, 15, W("promise."), "flutter", "the blue vendor note and the manila binder", "sit side by side on the office side while Tabby feeds a flag to the lawyer's hand", "steady", "OFFICE POLICY · VENDOR'S PROMISE", "the note's corner lifts", ""),
 (42, 15, W("contract,"), "stamp", "the contract folder on the council side", "slides under the toggle rail on the council side while the binder stays on the office side", "steady", "THE VOTE · ON THE CONTRACT", "the stamp's ink ring dries", ""),
 (43, 16, 0.0, "ding", "the eight toggles", "stand at YEA and the rail's tally clicks to 8 YEAS · 0 NAYS", "steady", "8 YEAS · 0 NAYS", "the rail glows", ""),
 (44, 16, W("nays,"), "scribble", "the council agenda sheet", "fills its QUESTIONS FROM MEMBERS line with the record's words, HEARING AND SEEING NONE", "steady", "QUESTIONS FROM MEMBERS · \"HEARING AND SEEING NONE\"", "the pen lifts away", ""),
 (45, 16, W("questions"), "thump", T, "pushes a mustard flag out of its snout and the lawyer's hand plucks it away as the parcel drops back onto the office desk with a thump", "steady", "THE RECORD · NOVEMBER 30TH", "the lamp sways", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({5: "lower-third", 8: "lower-third", 13: "lower-third", 16: "lower-third", 25: "lower-third", 30: "lower-third", 35: "lower-third", 40: "lower-third"})
CLAIM_MAP = {1: ["c7"], 2: ["c8"], 3: ["c4"], 4: ["c5"], 5: ["c1"], 6: ["c1"], 7: ["c2"], 8: ["c7"], 9: ["c6"], 10: ["c8"], 11: ["c8"], 12: ["c8"],
             13: ["c11"], 14: ["c11"], 15: ["c11", "c13"], 16: ["c6"], 17: ["c9"], 18: ["c10"], 19: ["c12"], 20: ["c12"], 21: ["c12"], 22: ["c13"],
             23: ["c3"], 24: ["c14"], 25: ["c17"], 26: ["c17"], 27: ["c17"], 28: ["c18"], 29: ["narration"], 30: ["narration"], 31: ["c7"], 32: ["c9"],
             33: ["c12"], 34: ["c15"], 35: ["c16"], 36: ["c19"], 37: ["c5"], 38: ["c5"], 39: ["c5"], 40: ["c12", "c14"], 41: ["c12", "c14"], 46: ["c13"], 47: ["c14"], 48: ["c16"],
             42: ["c1", "c4"], 43: ["c4"], 44: ["c5"], 45: ["c1"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "office-desk", "macro-closeup", "single-object-void", "assemble-build", "single-organic-hero", "", "", "Inside the box",
  "A kraft parcel stencilled WESTLAW RENEWAL thumps onto a desk, Tabby blinks out of the lid gap, eight brass toggles throw to YEA and a council agenda slides in with its QUESTIONS FROM MEMBERS line blank"),
 (2, 1, "wide-establish", "wide", "high", "council-room", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "structure-as-subject", "pull-out", "travel", "The council",
  "A long council table with eight faceless members and a framed Alaska map, a WESTLAW contract folder sliding to the chair and a flip counter rolling to $439,355 over five years"),
 (3, 2, "push-detail", "medium", "eye", "research-shelf", "cross-section-cutaway", "stacked-layers", "push-in-only", "data-as-subject", "whip-pan", "carry", "Already on the shelf",
  "In the research room the WESTLAW and LEXISNEXIS spines lean together on the shelf and the LEGISLATIVE LEGAL SERVICES door swings open"),
 (4, 3, "macro-closeup", "close", "low", "office-desk-open", "macro-closeup", "single-object-void", "vertical-rise", "single-organic-hero", "match-cut", "match", "What's new",
  "The parcel's lid flies up, a SUBSCRIPTION INCLUDES AI TOOLS starburst slaps on, and Tabby climbs out over the rim onto the desk"),
 (5, 4, "data-panel", "medium", "overhead", "blueprint-conveyor", "exploded-diagram", "grid-modular", "horizontal-traverse", "instrument-as-subject", "morph", "build", "How it flags",
  "On a pale drafting sheet a brief rides a conveyor to Tabby, which feeds an OMISSION? flag up beside a gap, and the lawyer's hand takes the flag to read"),
 (6, 5, "subject-portrait", "medium", "eye", "office-easel", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "carried-element", "carry", "Two months",
  "Nauman turns an easel page, two calendar months tear away and three staff figures nod as Tabby hands one of them a flag"),
 (7, 6, "two-up", "close", "eye", "office-desk-policy", "macro-closeup", "fullbleed-split", "assemble-build", "structure-as-subject", "hard-cut", "build", "The office's rules",
  "A manila OFFICE POLICY binder flops open, manila tape unrolls across the parcel, a CONFIDENTIAL folder is shut in a drawer before it reaches Tabby and the hand checks a flagged line"),
 (8, 8, "push-detail", "insert", "high", "parcel-lid", "macro-closeup", "single-object-void", "vertical-descent", "data-as-subject", "push-in", "carry", "The vendor's word",
  "A pale blue sticky note slaps onto the parcel lid and types INPUTS NOT USED FOR TRAINING under the vendor's name"),
 (9, 9, "data-panel", "medium", "low", "price-staircase", "cross-section-cutaway", "stacked-layers", "vertical-rise", "data-as-subject", "whip-pan", "build", "The price",
  "Beside the WESTLAW spine a graphite NOW block, a YEAR 1 block about 43 percent taller and four blocks stepping 6 percent up, a NOT COMPETITIVELY BID tag, and Tabby shuffling away with the parcel turned round"),
 (10, 11, "alt-vantage", "medium", "eye", "office-easel-case", "eye-level-immersive", "stacked-layers", "assemble-build", "structure-as-subject", "graphic-match", "match", "The fair case",
  "Nauman swings the easel to THE OFFICE'S CASE and three blocks stack on its ledge, then a dashed arrow swings to a courthouse beside a capitol"),
 (11, 13, "wide-establish", "extreme-wide", "high", "office-floor", "top-down-map", "grid-modular", "radial-emanate", "multiplicity-swarm", "pull-out", "travel", "Who it covers",
  "From above, fifteen small attorneys at one long desk and four at another type under the ceiling lights as a wall clock sweeps"),
 (12, 14, "two-up", "medium", "eye", "council-table-roll", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "map-travel", "carry", "Open session",
  "At the council table the chair raises OBJECTION FOR DISCUSSION, Nauman presents at the easel, and the chair lowers the placard as the toggle rail lights for the roll"),
 (13, 15, "alt-vantage", "wide", "eye", "split-room", "cross-section-cutaway", "fullbleed-split", "radial-emanate", "structure-as-subject", "mask-wipe", "build", "Where the rules live",
  "The room splits along a plain table edge under one even ceiling light: the office side with the manila binder, policy tape, the blue note and Tabby handing a flag to the hand; the council side with eight toggles and the contract folder under the rail"),
 (14, 16, "macro-closeup", "close", "eye", "office-desk-end", "macro-closeup", "single-object-void", "push-in-only", "single-organic-hero", "match-cut", "match", "On the record",
  "The eight toggles stand at YEA, the agenda's QUESTIONS FROM MEMBERS line fills with HEARING AND SEEING NONE, and back on the desk Tabby feeds a flag to the hand as the parcel thumps"),
]

AMBIENT = {1: "rain on a window, a quiet office", 2: "a quiet meeting room, a ventilation hum", 3: "rain on a window, a quiet office", 4: "a quiet office",
           5: "a quiet drafting room", 6: "a quiet office", 7: "a quiet office", 8: "a quiet office", 9: "a quiet office", 10: "a quiet office",
           11: "a busy office, typing", 12: "a quiet meeting room", 13: "a quiet room", 14: "rain on a window, a quiet office"}
CENTER = {1: "the parcel at x540 y1000", 2: "the table at x540 y960", 3: "the spines at x540 y940", 4: "Tabby and the parcel at x540 y1000", 5: "Tabby at x540 y960",
          6: "Nauman and the easel at x540 y980", 7: "the parcel at x540 y1000", 8: "the note at x540 y940", 9: "the blocks at x540 y980", 10: "the easel at x540 y960",
          11: "the desks at x540 y960", 12: "the chair at x540 y980", 13: "the split room at x540 y980", 14: "Tabby and the agenda at x540 y1000"}
HERO = {
 1: ("parcel + Tabby + toggles + agenda", "primary the parcel 50%, secondary Tabby 30%, tertiary the agenda 20%"),
 2: ("council table + members + folder + counter", "primary the table 45%, secondary the folder 35%, tertiary the map 20%"),
 3: ("shelf spines + office door", "primary the spines 55%, secondary the door 30%, tertiary the window 15%"),
 4: ("parcel + starburst + Tabby", "primary Tabby 50%, secondary the starburst 30%, tertiary the parcel 20%"),
 5: ("Tabby + conveyor + brief + hand", "primary Tabby 45%, secondary the brief 35%, tertiary the hand 20%"),
 6: ("Nauman + easel + calendar + staff", "primary Nauman 45%, secondary the staff 35%, tertiary the calendar 20%"),
 7: ("binder + tape + folder + drawer + Tabby", "primary the tape 40%, secondary the drawer 35%, tertiary Tabby 25%"),
 8: ("parcel lid + blue note", "primary the note 60%, secondary the lid 25%, tertiary the window 15%"),
 9: ("price blocks + spine tag + Tabby", "primary the blocks 55%, secondary the tag 25%, tertiary Tabby 20%"),
 10: ("Nauman + easel + block stack + arrow", "primary the stack 45%, secondary Nauman 35%, tertiary the arrow 20%"),
 11: ("19 attorney figures + desks + clock", "primary the figures 55%, secondary the clock 25%, tertiary the bills 20%"),
 12: ("chair + placard + Nauman + toggle rail", "primary the chair 45%, secondary Nauman 35%, tertiary the rail 20%"),
 13: ("split room + binder + note + Tabby + toggles", "primary the split 40%, secondary the office side 35%, tertiary the toggles 25%"),
 14: ("toggles + agenda + Tabby + hand + parcel", "primary the agenda 40%, secondary Tabby 35%, tertiary the parcel 25%"),
}
PARTS = {1: 44, 2: 48, 3: 42, 4: 46, 5: 44, 6: 44, 7: 46, 8: 40, 9: 42, 10: 44, 11: 50, 12: 46, 13: 48, 14: 46}
KICKS = (1, 26)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "truckAcross", 4: "craneDown", 5: "truckAcross", 6: "dollyThrough", 7: "craneDown", 8: "craneDown",
          9: "riseWith", 10: "dollyThrough", 11: "orbitReveal", 12: "truckAcross", 13: "riseWith", 14: "dollyThrough"}

PALETTE = ("Warm lamplit December office: sage plaster #C9D3B8 above a sage dado #A3B394, honey oak desk #C8955A, kraft parcel #C49A6C, a bright silver rain window #8C969A over a sea-green channel #3F5F63 "
           "and a black-green spruce ridge #1F3A33, umber contour strokes #26211C; TABBY aubergine lacquer #8E2F6B, brass snout #C9A045, mustard flags #F2C230; ochre manila #C9A24A kept for what the office wrote; "
           "pale sky-tint #BFD9E8 kept for the vendor's note; graphite #6B6F76 price blocks; aged-brass toggles #A8873E on rich oak #6E4B2E in a moss-carpet council room #4E6B4A; a warm golden desk-lamp amber #F2B04A")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-02", "slug": "it-came-in-the-box", "title": "It Came in the Box",
        "concept": ("On November 30th Alaska's Legislative Council approved, eight to nothing with no member questions, a five-year $439,355 Westlaw renewal whose subscription now includes AI tools for "
                    "Legislative Legal Services, the Legislature's own lawyers. The office had been testing the tools for two months, and its own policy bars confidential client information from AI tools "
                    "and has lawyers flag and review AI work, per AlaskaNews; the vendor says inputs aren't used for training. Drawn as a kraft renewal parcel that thumps onto an office desk with Tabby, "
                    "a low aubergine flag-dispenser whose only act is to hand a flag to a lawyer, riding inside it; the office's manila tape and the vendor's blue note go onto the parcel, a graphite price "
                    "staircase stands apart from it, Nauman's case stacks on an easel, and the council's toggles and agenda carry the vote."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "assemble-build", "hero_treatment": "single-organic-hero", "layout": "single-object-void",
                        "register": "tactile-collage", "palette": PALETTE, "camera_strategy": "rack-focus-macro",
                        "light_story": "overcast-diffuse",
                        "metaphor": "a renewal parcel that thumps onto a desk with a flag-dispenser riding inside, taped with the office's own manila policy and a vendor's blue note, beside a graphite price staircase it doesn't touch, and a council agenda line that fills with the record's words"},
        "signature_shot": 13,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-01 Turnagain alpenglow in peach-rose and plum over snow with a faced snow core; 11-30 a Bethel blue-hour airstrip and hangar with a chrome timer and a snail; "
                            "11-29 an August aspen forest seen from orbit; 11-28 an umber drafting den on a light table. This film is a wet December interior in sage plaster, honey oak and kraft, macro on a desk, "
                            "with a low aubergine lacquer flag-dispenser and a kraft parcel. Honest overlaps: 11-28 also used honey oak (here only the desk top) and 11-21 mustard (here only Tabby's small flags); "
                            "11-30 had a courtroom and 11-09 a court recorder, so this film has no courtroom, bench or gavel, only a long council table with toggles."),
        "treatment": {"title": "It Came in the Box", "summary": "\n".join(tr[:8]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Macro on a honey oak desk under a rain window, a kraft parcel stencilled WESTLAW RENEWAL already dropping into frame and hitting the desk with a puff of dust",
                 "headline": "AI TOOLS INSIDE", "motion_by_s": 0.3,
                 "loopback": "Frame 1 thumps the parcel onto the desk with Tabby hidden inside; the last shot thumps the same parcel back on the same desk as Tabby, now out, feeds a flag to the lawyer's hand."},
        "open_loop": {"plant_t": b_at(4), "pay_t": b_at(44), "plant_glow_s": 0.5, "plant_sfx": "flip", "what": "What goes on the council agenda's QUESTIONS FROM MEMBERS line? Planted blank as the agenda slides in under the toggles in the hook; paid when the line fills with the record's own words, HEARING AND SEEING NONE."},
        "open_loop_2": {"plant_t": b_at(23), "pay_t": b_at(40), "what": "The vendor's blue note on the parcel lid says INPUTS NOT USED FOR TRAINING, so who checks it? Planted as the note lands on the lid; paid when the room splits and the note sits beside the office's manila binder under SAFEGUARDS MADE PUBLIC as the vendor's promise next to the office's own policy, neither a council condition."},
        "throughline": {"object": "the renewal parcel", "lands_in_button": "the parcel back on the office desk, thumping as Tabby feeds a flag to the lawyer's hand",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 sealed, thumping onto the desk with Tabby hidden inside"},
                            {"at_s": b_at(11), "state": "T1 lid up, the SUBSCRIPTION INCLUDES AI TOOLS starburst on its front"},
                            {"at_s": b_at(20), "state": "T2 wrapped in the office's manila OFFICE POLICY tape"},
                            {"at_s": b_at(23), "state": "T3 the vendor's blue note on its lid"},
                            {"at_s": b_at(25), "state": "T4 turned away beside the graphite price staircase, never touching it"},
                            {"at_s": b_at(40), "state": "T5 on the office side of the split, taped in manila with the blue note on its lid, its starburst facing the lawyer's hand"},
                            {"at_s": b_at(45), "state": "T6 back on the office desk, thumping as Tabby feeds a flag to the lawyer's hand"}]},
        "reveals": [
            {"t": b_at(5), "type": "scale-pullback", "what": "from the toggles on the desk the view pulls back to the whole council table and the Alaska map", "hold_s": 0.7},
            {"t": b_at(11), "type": "build-on", "what": "the lid flies up and the AI starburst slaps on the parcel", "hold_s": 0.6},
            {"t": b_at(26), "type": "morph-to-chart", "what": "the YEAR 1 block lands about 43 percent taller than NOW on one scale", "hold_s": 0.6},
            {"t": b_at(35), "type": "scale-pullback", "what": "the view rises over the office floor to show fifteen attorneys at one desk and four at another", "hold_s": 0.6},
            {"t": b_at(40), "type": "build-on", "what": "the room splits along a plain table edge, office side and council side under one light", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.8}, {"line": 4, "offset": 0.0, "level": 1.05},
            {"line": 6, "offset": 0.0, "level": 0.85}, {"line": 9, "offset": 0.0, "level": 1.1}, {"line": 11, "offset": 0.0, "level": 0.85},
            {"line": 13, "offset": 0.0, "level": 1.1}, {"line": 15, "offset": 0.0, "level": 0.85},
            {"at_s": round(b_at(44) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(44) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "rain",
            "build_steps": 4, "dip_at": round(b_at(44) - 0.5, 3), "riser_at": round(b_at(40), 3), "silence_at": round(b_at(44) - 0.5, 3),
            "payoff_at": b_at(44), "button_pattern": "callback", "interrupt_at": b_at(29), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1202Ids.ts").write_text(
        "// GENERATED by scripts/board_1202.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
