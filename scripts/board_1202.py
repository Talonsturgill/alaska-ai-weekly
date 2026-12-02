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
 (1, 0, 0.0, "thump", P, "drops onto a honey oak desk under a rain window onto an Alaska channel and spruce ridge and thumps, dust puffing, its packing slip already reading INCLUDES AI TOOLS", "steady", "WESTLAW RENEWAL · INCLUDES AI TOOLS", "the desk lamp shivers", ""),
 (2, 0, W("approved"), "rattle", P, "bumps an inch across the desk as its string snaps tight and Tabby's brass snout glints at the lid seam", "curious", "FOR THE LEGISLATURE'S LAWYERS", "the string twangs", ""),
 (3, 0, W("Eight"), "click", "eight aged-brass toggles on an oak rail", "throw to YEA one after another", "steady", "8 YEAS · 0 NAYS", "each toggle settles", ""),
 (4, 0, W("questions."), "type", "a strip of meeting record", "feeds up out of a small brass typewriter, its last line folded under with only the tops of its letters showing", "curious", "THE RECORD'S LAST LINE?", "the strip's fold flutters", ""),
 (5, 1, 0.0, "whoosh", "the view", "pulls back to a long council table where eight members in charcoal and warm grey turn the pages of their folders, a framed Alaska map on the back wall", "steady", "LEGISLATIVE COUNCIL · NOVEMBER 30TH", "a ceiling light bank flickers on", ""),
 (6, 1, W("Westlaw"), "slide", "a contract folder", "slides down the table to the chair's place as two members lean in to read it", "steady", "WESTLAW CONTRACT", "the folder spins a little and settles", ""),
 (7, 1, W("thousand"), "roll", "a flip counter on the folder", "rolls up to $439,355 and a five-year ribbon unspools beside it", "steady", "$439,355 · 5 YEARS", "the digits settle", ""),
 (8, 2, 0.0, "swoosh", "two fat shelf spines, WESTLAW and LEXISNEXIS", "lean together on a shelf in the research room like roommates, an Alaska ferry crossing the channel in the window behind", "steady", "ALREADY 1 OF 2 MAIN RESEARCH TOOLS", "a dust mote drifts past them", ""),
 (9, 2, W("Legislative"), "rattle", "a frosted office door", "swings open under its painted name, LEGISLATIVE LEGAL SERVICES", "steady", "LEGISLATIVE LEGAL SERVICES · THE LEGISLATURE'S LAWYERS", "the door's glass rattles", ""),
 (10, 3, 0.0, "creak", "Nauman, a figure in a grey suit with a name plate", "lifts the parcel's lid herself at the desk", "curious", "INSIDE THE RENEWAL", "the lid hinge creaks", ""),
 (11, 3, W("includes"), "shimmer", "the parcel's packing slip", "unfolds big across the open lid reading SUBSCRIPTION INCLUDES AI TOOLS while Nauman lifts Tabby out and sets it on the shelf beside the WESTLAW and LEXISNEXIS spines", "eager", "SUBSCRIPTION INCLUDES AI TOOLS", "Tabby's roll of flags spins as it lands on the shelf", "rehook: the slip unfolds and Tabby goes onto the shelf"),
 (13, 4, 0.0, "whirr", "a legal brief on a blueprint conveyor", "rides toward Tabby across a pale drafting sheet", "curious", "COCOUNSEL · REVIEWS DOCUMENTS · PER ALASKANEWS", "the rollers turn", ""),
 (14, 4, W("omissions"), "snap", T, "pushes two mustard flags out of its snout and they pop open beside a gap and beside a misquoted line in the brief", "eager", "FLAGS OMISSIONS · MISCHARACTERIZATIONS", "the flags quiver", ""),
 (15, 4, W("arguments,"), "tap", HAND, "comes in, plucks a flag off the snout and holds it to the brief's ARGUMENT heading to read", "steady", "IN LEGAL ARGUMENTS · PER ALASKANEWS", "the page tilts under the hand", ""),
 (16, 5, 0.0, "page", "Nauman", "turns a page on a presentation easel in the office as a calendar on the desk starts to curl", "steady", "EMILY NAUMAN · DIRECTOR, LEGISLATIVE LEGAL SERVICES", "the easel rocks", ""),
 (17, 5, W("two"), "flutter", "two month pages of the desk calendar", "tear off and flutter down past Tabby, which wears a TRIAL tag on its roll", "steady", "TESTED FOR 2 MONTHS", "the pages tumble", ""),
 (18, 5, W("staff"), "flip", "three staff figures at desks", "nod and lift a thumb as one turns a page Tabby has marked", "proud", "\"WELL RECEIVED BY OUR STAFF\" · NAUMAN", "a pencil spins in a cup", ""),
 (19, 6, 0.0, "flap", "a manila binder labelled OFFICE POLICY", "flops open on the desk beside the parcel, the Alaska spruce ridge in the window behind", "curious", "WHO WROTE THE RULES?", "its pages fan", ""),
 (20, 6, W("office"), "swish", "manila policy tape", "unrolls across the parcel's front reading OFFICE POLICY", "steady", "OFFICE POLICY · THE OFFICE'S OWN", "the tape snaps flat", ""),
 (21, 6, W("confidential"), "slam", "a CONFIDENTIAL folder", "slides toward Tabby and a desk drawer shuts it away before it gets there", "steady", "NO CONFIDENTIAL CLIENT INFO IN AI TOOLS", "the drawer knob jiggles", ""),
 (22, 7, 0.0, "press", HAND, "drops in and presses a manila AI-ASSISTED tab onto a page that came out of Tabby's tray", "steady", "AI-ASSISTED", "the tab's corner lifts", ""),
 (46, 7, W("work"), "tick", HAND, "slides a pencil down the tabbed page and ticks it, line by line", "steady", "AI WORK FLAGGED AND REVIEWED · PER ALASKANEWS", "the pencil taps", ""),
 (23, 8, 0.0, "flutter", "a pale sky-tint envelope from WEST PUBLISHING", "drops through the brass mail slot of the office door and lands on the floor", "curious", "WEST PUBLISHING · THOMSON REUTERS", "the slot's flap swings", ""),
 (47, 8, W("office"), "crunch", "the vendor's letter", "slides out of the envelope and unfolds on the floor in the light from the door's window, no council stamp on it", "curious", "WHO VOTED ON THESE RULES?", "the paper's crease springs open", ""),
 (24, 8, W("train"), "type", "the letter's lines", "stamp in one row at a time, INPUTS NOT USED FOR TRAINING", "steady", "INPUTS NOT USED FOR TRAINING · PER THE VENDOR", "the letter lifts and drops back flat", ""),
 (25, 9, 0.0, "thud", "a graphite block for the current price", "is set down on a green-ruled ledger page", "steady", "THE PRICE · PER ALASKANEWS", "the block settles", ""),
 (26, 9, W("percent"), "slam", "a taller graphite block labelled YEAR 1", "lands beside it about 43 percent taller on one scale", "steady", "YEAR 1 ABOUT 43% MORE · PER ALASKANEWS", "the ledger jumps under it", "rehook: the YEAR 1 block slams down about 43 percent taller"),
 (27, 9, W("rising"), "rattle", "four more graphite blocks in a row, 4 of 4 a step taller than the last", "step up across the ledger, each about 6 percent taller", "steady", "+6% A YEAR · PER ALASKANEWS", "the blocks clatter into line", ""),
 (28, 9, W("exemption."), "swing", "a tag on a string from the ledger's binder ring", "swings into view already reading BID EXEMPTION SOUGHT", "steady", "BID EXEMPTION SOUGHT · PER ALASKANEWS", "the tag turns on its string", ""),
 (29, 10, 0.0, "scribble", "a pencil", "circles the YEAR 1 block and draws a dotted line toward a small Tabby in the ledger margin that stops short, ending in a question mark", "curious", "NO SOURCE WE READ TIES THE RISE TO THE AI", "graphite dust drifts", ""),
 (30, 11, 0.0, "scrape", "Nauman", "stands at the end of the council table beside the opened parcel and swings an easel round to the members, a board titled THE OFFICE'S CASE", "steady", "THE FAIR CASE", "the members' heads turn to the easel", ""),
 (31, 11, W("use,"), "thunk", "a card reading ALREADY IN USE", "drops onto the easel ledge and is pinned up as a member nods", "steady", "ALREADY IN USE", "the pin quivers", ""),
 (32, 11, W("tested"), "clunk", "a card reading AI TESTED FIRST", "drops onto the ledge beside it as another member turns a folder page", "steady", "AI TESTED FIRST", "the folder page flips", ""),
 (33, 11, W("policy"), "pin", "a card reading POLICY BARS CLIENT SECRETS", "slides down onto the easel below them and is pinned", "steady", "POLICY BARS CLIENT SECRETS", "the easel rocks", ""),
 (49, 12, 0.0, "page", "Nauman", "lifts the easel page and a small Alaska map drops into view on it", "steady", "NAUMAN TO THE COUNCIL", "the page swings over the top", ""),
 (34, 12, W("line"), "swoosh", "a dashed arrow on the easel map", "swings out from a small LEGISLATURE pin and lands on a courthouse silhouette beside one more branch pin, all on the easel map", "steady", "\"IN LINE WITH OTHER BRANCHES\" · NAUMAN", "the arrowhead bobs", "rehook: the dashed arrow swings out to the courthouse beside the capitol"),
 (35, 13, 0.0, "clack", "fifteen small attorney figures at one long desk", "type away under the office's ceiling lights, seen from above", "steady", "15 ATTORNEYS · PER ALASKANEWS", "a stack of research-request folders grows on the end of the desk", ""),
 (48, 13, W("plus"), "pop", "four more small figures", "roll their chairs in to a second desk", "steady", "+4 VICTIMS' RIGHTS · PER ALASKANEWS", "the chair wheels squeak", ""),
 (36, 13, W("cited"), "tock", "a wall clock over the desks", "sweeps its minute hand and the typing speeds up", "steady", "\"TIGHT LEGISLATIVE TIMELINES\" · NAUMAN, PER ALASKANEWS", "papers lift in the draught", ""),
 (37, 14, 0.0, "knock", "Hannan, the chair, a figure at the head of the council table", "swings a placard up, knocking it on the table edge, and it lands upright in the hand reading OBJECTION FOR DISCUSSION", "steady", "THE CHAIR · OBJECTION FOR DISCUSSION", "the placard wobbles", ""),
 (38, 14, W("case"), "rustle", "Nauman", "turns the easel page toward the table in open session as the members watch", "steady", "NAUMAN PRESENTS · OPEN SESSION", "the page settles", ""),
 (39, 14, W("roll"), "thud", "the chair", "lowers the placard flat on the table and the toggle rail lights for the roll", "steady", "ROLL CALL", "the rail hums", ""),
 (40, 15, 0.0, "clunk", "a split room under one even ceiling light", "shows the office side, its window onto the Alaska channel, with the opened parcel, manila tape across it and its packing slip on top, the manila binder and the vendor's letter, and the council side with eight toggles, a plain table edge between", "steady", "OFFICE POLICY · VENDOR'S WORD", "the ceiling light bank runs across both halves", "rehook: the room splits along a plain table edge"),
 (41, 15, W("vendor's"), "clink", "the vendor's sky-tint letter beside the manila binder", "slides into the light on the office side while Tabby sits shelved by the WESTLAW spine", "steady", "VENDOR'S PROMISE · OFFICE'S POLICY", "the shelf lamp glints on its snout", ""),
 (42, 15, W("contract,"), "slide", "the contract folder on the council side", "slides under the toggle rail while the binder and the letter stay unstamped on the office side", "steady", "THE VOTE · THE CONTRACT, NOT THE RULES", "the folder settles", ""),
 (43, 16, 0.0, "ding", "the eight toggles", "stand at YEA and the rail's tally clicks to 8 YEAS · 0 NAYS", "steady", "8 YEAS · 0 NAYS", "the rail glows", ""),
 (44, 16, W("no"), "type", "the meeting record strip", "unfolds its last line beside the parcel, typing HEARING AND SEEING NONE", "steady", "THE MEETING RECORD · \"HEARING AND SEEING NONE\"", "the typewriter carriage dings back", ""),
 (45, 16, W("on"), "thump", P, "settles on the office desk beside the unfolded record strip as the lamp sways", "steady", "THE MEETING RECORD · \"HEARING AND SEEING NONE\"", "the lamp sways", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({5: "lower-third", 8: "lower-third", 13: "lower-third", 16: "lower-third", 25: "lower-third", 30: "lower-third", 35: "lower-third", 40: "lower-third"})
CLAIM_MAP = {1: ["c7", "c8"], 2: ["c8"], 3: ["c4"], 4: ["c1"], 5: ["c1"], 6: ["c1"], 7: ["c2"], 8: ["c7"], 9: ["c6"], 10: ["c8"], 11: ["c8"], 12: ["c8"],
             13: ["c11"], 14: ["c11"], 15: ["c11"], 16: ["c6"], 17: ["c9"], 18: ["c10"], 19: ["c12"], 20: ["c12"], 21: ["c12"], 22: ["c13"],
             23: ["c3"], 24: ["c14"], 25: ["c17"], 26: ["c17"], 27: ["c17"], 28: ["c18"], 29: ["narration"], 30: ["narration"], 49: ["c15"], 31: ["c7"], 32: ["c9"],
             33: ["c12"], 34: ["c15"], 35: ["c16"], 36: ["c19"], 37: ["c5"], 38: ["c5"], 39: ["c4"], 40: ["c12", "c14"], 41: ["c12"], 46: ["c13"], 47: ["narration"], 48: ["c16"],
             42: ["c1", "c4"], 43: ["c4"], 44: ["c5", "c1"], 45: ["c5", "c1"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "close", "eye", "office-desk", "macro-closeup", "single-object-void", "assemble-build", "single-organic-hero", "", "", "Inside the box",
  "A kraft parcel stencilled WESTLAW RENEWAL, its packing slip already reading INCLUDES AI TOOLS, thumps onto a desk and rattles, eight brass toggles throw to YEA and a meeting record strip feeds up with its last line folded under"),
 (2, 1, "wide-establish", "wide", "high", "council-room", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "structure-as-subject", "pull-out", "travel", "The council",
  "A long council table where eight members turn folder pages under a framed Alaska map, a WESTLAW contract folder sliding to the chair as two lean in to read it, and a flip counter rolling to $439,355 over five years"),
 (3, 2, "push-detail", "medium", "eye", "research-shelf", "cross-section-cutaway", "stacked-layers", "push-in-only", "data-as-subject", "whip-pan", "carry", "Already on the shelf",
  "In the research room the WESTLAW and LEXISNEXIS spines lean together on the shelf and the LEGISLATIVE LEGAL SERVICES door swings open"),
 (4, 3, "macro-closeup", "close", "low", "office-desk-open", "macro-closeup", "single-object-void", "vertical-rise", "single-organic-hero", "match-cut", "match", "What's new",
  "Nauman lifts the parcel's lid, the packing slip unfolds reading SUBSCRIPTION INCLUDES AI TOOLS, and she sets Tabby on the shelf beside the WESTLAW and LEXISNEXIS spines"),
 (5, 4, "data-panel", "medium", "overhead", "blueprint-conveyor", "exploded-diagram", "grid-modular", "horizontal-traverse", "instrument-as-subject", "morph", "build", "How it flags",
  "On a pale drafting sheet a brief rides a conveyor to Tabby, which pushes two flags up beside a gap and a misquoted line, and the lawyer's hand takes a flag to read"),
 (6, 5, "subject-portrait", "medium", "eye", "office-easel", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "single-organic-hero", "carried-element", "carry", "Two months",
  "Nauman turns an easel page, two calendar months tear away past Tabby in its TRIAL tag, and three staff figures nod over a marked page"),
 (7, 6, "two-up", "close", "eye", "office-desk-policy", "macro-closeup", "fullbleed-split", "assemble-build", "structure-as-subject", "hard-cut", "build", "The office's rules",
  "A manila OFFICE POLICY binder flops open, manila tape unrolls across the parcel, a CONFIDENTIAL folder is shut in a drawer before it reaches Tabby, and the lawyer's hand presses an AI-ASSISTED tab on a page and ticks it line by line"),
 (8, 8, "push-detail", "insert", "ground", "office-door-floor", "macro-closeup", "single-object-void", "vertical-descent", "data-as-subject", "push-in", "carry", "The vendor's word",
  "A sky-tint WEST PUBLISHING envelope drops through the office door's brass mail slot, and its letter unfolds on the floor and stamps in INPUTS NOT USED FOR TRAINING"),
 (9, 9, "data-panel", "medium", "overhead", "ledger-page", "top-down-map", "stacked-layers", "vertical-rise", "data-as-subject", "whip-pan", "build", "The price",
  "On a green-ruled ledger page a graphite block for the current price, a YEAR 1 block about 43 percent taller and four blocks stepping about 6 percent up, a BID EXEMPTION SOUGHT tag, and a pencil question mark in the margin"),
 (10, 11, "alt-vantage", "medium", "eye", "council-easel-case", "eye-level-immersive", "stacked-layers", "assemble-build", "structure-as-subject", "graphic-match", "match", "The fair case",
  "At the end of the council table Nauman swings an easel round to the members and pins three cards to THE OFFICE'S CASE as members nod and turn folder pages"),
 (11, 12, "two-up", "close", "eye", "council-easel-map", "eye-level-immersive", "fullbleed-split", "radial-emanate", "structure-as-subject", "push-in", "carry", "Other branches",
  "Nauman lifts the easel page to a small Alaska map and a dashed arrow swings out to a courthouse beside a capitol"),
 (12, 13, "wide-establish", "extreme-wide", "high", "office-floor", "top-down-map", "grid-modular", "radial-emanate", "multiplicity-swarm", "pull-out", "travel", "Who it covers",
  "From above, fifteen small attorneys at one long desk and four at another type under the ceiling lights as a wall clock sweeps"),
 (13, 14, "two-up", "medium", "eye", "council-table-roll", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "structure-as-subject", "map-travel", "carry", "Open session",
  "At the council table the chair raises OBJECTION FOR DISCUSSION, Nauman presents at the easel, and the chair lowers the placard as the toggle rail lights for the roll"),
 (14, 15, "alt-vantage", "wide", "eye", "split-room", "cross-section-cutaway", "fullbleed-split", "radial-emanate", "structure-as-subject", "mask-wipe", "build", "Where the rules live",
  "The room splits along a plain table edge under one even ceiling light: the office side holds the opened parcel in its manila tape, the manila binder, the vendor's letter and Tabby shelved by the WESTLAW spine; the council side holds eight toggles at YEA and the contract folder sliding under the rail"),
 (15, 16, "macro-closeup", "close", "eye", "office-desk-end", "macro-closeup", "single-object-void", "push-in-only", "single-organic-hero", "match-cut", "match", "On the record",
  "The eight toggles stand at YEA, the meeting record strip unfolds its last line to HEARING AND SEEING NONE, and the opened parcel settles on the office desk beside it"),
]

AMBIENT = {1: "rain on a window, a quiet office", 2: "a quiet meeting room, a ventilation hum", 3: "rain on a window, a quiet office", 4: "a quiet office",
           5: "a quiet drafting room", 6: "a quiet office", 7: "a quiet office", 8: "a quiet office", 9: "a quiet office", 10: "a quiet office",
           11: "a quiet meeting room", 12: "a busy office, typing", 13: "a quiet meeting room", 14: "a quiet room", 15: "rain on a window, a quiet office"}
CENTER = {1: "the parcel at x540 y1000", 2: "the table at x540 y960", 3: "the spines at x540 y940", 4: "the slip and Tabby at x540 y980", 5: "Tabby at x540 y960",
          6: "Nauman and the easel at x540 y980", 7: "the parcel at x540 y1000", 8: "the letter at x540 y1000", 9: "the blocks at x540 y980", 10: "the easel at x540 y960",
          11: "the easel map at x540 y900", 12: "the desks at x540 y960", 13: "the chair at x540 y980", 14: "the split room at x540 y980", 15: "the record strip at x540 y980"}
HERO = {
 1: ("parcel + packing slip + toggles + record strip", "primary the parcel 50%, secondary Tabby 30%, tertiary the agenda 20%"),
 2: ("council table + members + folder + counter", "primary the table 45%, secondary the folder 35%, tertiary the map 20%"),
 3: ("shelf spines + office door", "primary the spines 55%, secondary the door 30%, tertiary the window 15%"),
 4: ("Nauman + packing slip + Tabby + shelf", "primary the slip 40%, secondary Tabby 35%, tertiary Nauman 25%"),
 5: ("Tabby + conveyor + brief + hand", "primary Tabby 45%, secondary the brief 35%, tertiary the hand 20%"),
 6: ("Nauman + easel + calendar + staff", "primary Nauman 45%, secondary the staff 35%, tertiary the calendar 20%"),
 7: ("binder + tape + folder + drawer + Tabby", "primary the tape 40%, secondary the drawer 35%, tertiary Tabby 25%"),
 8: ("mail slot + envelope + vendor letter", "primary the letter 60%, secondary the slot 25%, tertiary the door 15%"),
 9: ("ledger + price blocks + tag + pencil", "primary the blocks 55%, secondary the tag 25%, tertiary the pencil 20%"),
 10: ("Nauman + easel + cards + council members", "primary the easel 45%, secondary Nauman 35%, tertiary the members 20%"),
 11: ("Nauman + easel map + dashed arrow + courthouse and capitol", "primary the arrow 45%, secondary the map 35%, tertiary Nauman 20%"),
 12: ("19 attorney figures + desks + clock", "primary the figures 55%, secondary the clock 25%, tertiary the bills 20%"),
 13: ("chair + placard + Nauman + toggle rail", "primary the chair 45%, secondary Nauman 35%, tertiary the rail 20%"),
 14: ("split room + parcel + binder + letter + toggles + folder", "primary the split 40%, secondary the office side 35%, tertiary the toggles 25%"),
 15: ("toggles + record strip + parcel", "primary the record 45%, secondary the toggles 30%, tertiary the parcel 25%"),
}
PARTS = {1: 44, 2: 48, 3: 42, 4: 46, 5: 44, 6: 44, 7: 46, 8: 40, 9: 42, 10: 44, 11: 44, 12: 50, 13: 46, 14: 48, 15: 46}
KICKS = (1, 26)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "truckAcross", 4: "craneDown", 5: "truckAcross", 6: "dollyThrough", 7: "craneDown", 8: "craneDown",
          9: "riseWith", 10: "dollyThrough", 11: "dollyThrough", 12: "orbitReveal", 13: "truckAcross", 14: "riseWith", 15: "dollyThrough"}

PALETTE = ("Warm lamplit December office: sage plaster #C9D3B8 above a sage dado #A3B394, honey oak desk #C8955A, kraft parcel #C49A6C, a bright silver rain window #8C969A over a sea-green channel #3F5F63 "
           "and a black-green spruce ridge #1F3A33, umber contour strokes #26211C; TABBY aubergine lacquer #8E2F6B, brass snout #C9A045, mustard flags #F2C230; ochre manila #C9A24A kept for what the office wrote; "
           "pale sky-tint #BFD9E8 kept for the vendor's note; graphite #6B6F76 price blocks; aged-brass toggles #A8873E on rich oak #6E4B2E in a moss-carpet council room #4E6B4A; a warm golden desk-lamp amber #F2B04A")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-02", "slug": "it-came-in-the-box", "title": "It Came in the Box",
        "concept": ("On November 30th Alaska's Legislative Council approved, eight to nothing with no member questions, a five-year $439,355 Westlaw renewal whose subscription now includes AI tools for "
                    "Legislative Legal Services, the Legislature's own lawyers. The office had been testing the tools for two months, and its own policy bars confidential client information from AI tools "
                    "and has lawyers flag and review AI work, per AlaskaNews; the vendor says inputs aren't used for training. Drawn as a kraft renewal parcel that thumps onto an office desk with Tabby, "
                    "a low aubergine flag-dispenser declared on the packing slip, which Nauman unpacks and shelves beside the research books; it is on trial for two months and flags a brief once; "
                    "the office's manila tape wraps the parcel, the vendor's letter comes through the mail slot, the price sits on a ledger page, Nauman makes her case to the members, and the council's toggles and the typed meeting record strip carry the vote."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "macro-closeup", "motion_vector": "assemble-build", "hero_treatment": "single-organic-hero", "layout": "single-object-void",
                        "register": "tactile-collage", "palette": PALETTE, "camera_strategy": "rack-focus-macro",
                        "light_story": "overcast-diffuse",
                        "metaphor": "a declared renewal parcel opened at the desk with a flag-dispenser inside, taped with the office's own manila policy, a vendor's letter through the mail slot, a graphite price ledger, and a typed meeting record strip that unfolds to the chair's words"},
        "signature_shot": 14,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-01 Turnagain alpenglow in peach-rose and plum over snow with a faced snow core; 11-30 a Bethel blue-hour airstrip and hangar with a chrome timer and a snail; "
                            "11-29 an August aspen forest seen from orbit; 11-28 an umber drafting den on a light table. This film is a wet December interior in sage plaster, honey oak and kraft, macro on a desk, "
                            "with a low aubergine lacquer flag-dispenser and a kraft parcel. Honest overlaps: 11-28 also used honey oak (here only the desk top) and 11-21 mustard (here only Tabby's small flags); "
                            "11-30 had a courtroom and 11-09 a court recorder, so this film has no courtroom, bench or gavel, only a long council table with toggles."),
        "treatment": {"title": "It Came in the Box", "summary": "\n".join(tr[:8]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Macro on a honey oak desk under a rain window, a kraft parcel stencilled WESTLAW RENEWAL with a packing slip reading INCLUDES AI TOOLS already dropping into frame and hitting the desk with a puff of dust",
                 "headline": "WESTLAW RENEWAL · INCLUDES AI TOOLS", "motion_by_s": 0.3,
                 "loopback": "Frame 1 thumps the declared parcel onto the desk beside a meeting record strip folded under; the last shot settles the same parcel, opened and taped with the office's policy, beside the same strip unfolded to the record's words."},
        "open_loop": {"plant_t": b_at(4), "pay_t": b_at(44), "plant_glow_s": 0.5, "plant_sfx": "type", "what": "What does the meeting record say before the roll? Planted as a strip of meeting record feeds up out of a small typewriter in the hook with its last line folded under; paid when the strip unfolds its last line, the chair's own words, HEARING AND SEEING NONE."},
        "open_loop_2": {"plant_t": b_at(23), "pay_t": b_at(40), "what": "Who voted on the rules for the tool? Planted as the vendor's envelope drops through the mail slot and its letter unfolds with no council stamp, WHO VOTED ON THESE RULES?; paid when the room splits under one light and the letter and the office's manila binder sit unstamped on the office side, OFFICE POLICY · VENDOR'S WORD, while the council side holds only the toggles and the contract."},
        "throughline": {"object": "the renewal parcel", "lands_in_button": "the opened, declared parcel taped with the office's policy beside the unfolded meeting record",
                        "states": [
                            {"at_s": b_at(1), "state": "T0 sealed but declared, its packing slip reading INCLUDES AI TOOLS, thumping onto the desk"},
                            {"at_s": b_at(11), "state": "T1 opened by Nauman, the slip unfolded reading SUBSCRIPTION INCLUDES AI TOOLS, Tabby lifted out onto the shelf"},
                            {"at_s": b_at(20), "state": "T2 wrapped in the office's manila OFFICE POLICY tape"},
                            {"at_s": b_at(22), "state": "T3 empty of the tool, its manila tape across it, a page from Tabby's tray tabbed AI-ASSISTED beside it"},
                                                        {"at_s": b_at(30), "state": "T4 on the end of the council table beside Nauman's easel, opened and taped, its INCLUDES AI TOOLS slip facing the members"},
                            {"at_s": b_at(40), "state": "T5 on the office side of the split with the manila binder and the vendor's letter, its slip still reading INCLUDES AI TOOLS"},
                            {"at_s": b_at(45), "state": "T6 settled on the office desk beside the meeting record strip unfolded to HEARING AND SEEING NONE"}]},
        "reveals": [
            {"t": b_at(5), "type": "scale-pullback", "what": "from the desk and its record strip the view cuts back to the whole council table and the Alaska map", "hold_s": 0.7},
            {"t": b_at(11), "type": "build-on", "what": "Nauman opens the lid and the packing slip unfolds, SUBSCRIPTION INCLUDES AI TOOLS", "hold_s": 0.6},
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
