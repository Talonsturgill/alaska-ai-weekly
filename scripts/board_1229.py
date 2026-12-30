#!/usr/bin/env python3
"""2026-12-29 "Nothing To Lean On": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1229.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1229.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json

Round 2 applies Gate 0B/0C/0D/0E round 1 (see the Rulings comment). Round 1 was the p3 Explainer treatment with the scorer's grafts and fixes. A $1,000+ stamp on a lone framed bill (never seen
again), the AURORA-AI BrassPlate on a saffron daylight wall, a big FACED copper ScalePans with nothing under its beam, a
magenta forecast that only suggests and a gloved hand that decides, the solid $725,000 bar against a dashed ABOUT $7M
ESTIMATE that climbs out of frame, a chalk staircase whose step one is research, and a button that keeps the scale
steadied (never level) and returns to the plate frame from 3 s with its own paper tag and its own sound.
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
SCALE = "the big faced copper ScalePans, a tall arched yoke with deep bowl pans on long chains and a round face on its hub"
SMALL = "the small faced copper scale"
BILL = "a creased, unfolded manila electric bill pinned by one corner to a kitchen corkboard, its envelope window still attached"
HAND = "a canvas work-gloved hand on an ochre canvas work-jacket sleeve with an oxblood cuff"
# Rulings (binding, scorer fixes): the bill panel is never seen again and nothing joins it to the project. The plate reads
# $725,000 PROJECT AWARD, never UAF's share. No Cordova label on the scale, it stays a schematic. GOAL · LESS DIESEL · PER UAF
# hangs on the Genset pan as a tag (no GoalStool). No TapeMeasure, no ratio. The Genset's soot never shrinks (no result shown).
# The AI only suggests, the hand acts. The scale never ends level, the hand keeps steadying it. The button has its own sound
# (one soft brass ring from a grommet) and its own paper (a torn calendar page reading STEP ONE · MOSTLY RESEARCH), and the loop returns
# to the plate frame. At most two text devices on screen at once besides the headline and the caption, every tag counted.
# Round 2 (Gate 0B/0C/0D/0E round 1 applied): no stamp anywhere (0D), the faced scale is found at the start of line 1, about
# 7 s real (0B), the plate shot follows on a graphic match from the beam to the plate's top rule, the brass weight no longer
# walks (0C: the small scale carries S5 and S6), the solid bar topples into step one and the dashed outline folds into step two.
# Round 2 trim (runner 8): the VO dropped the 'decades of real-world utility data' quote line (c-19) to land 108 words, est 43.6 s. Beats 20 and 21
# went with it, the small scale's crouch and aborted reach (22) moved onto 'research.' in line 5, and the button is line 6.
# Gate 0 round 2 applied (runner 9, no third read): VO line 1 drops 'on their own,' and the button is the callback tricolon
# 'Step one, research. Step two, an estimate.' (0B). The loop plant is the empty hook glinting in S2 at b5 (0C), re-featured
# in S3 by a rack-focus hook beat in place of the scale's shadow (0B). Shot starts follow their first beat, so S5 cuts on
# 'Richard' and S7 on 'diesel', giving b14 GOAL and b22 the crouch-reach-abort their time (0B/0C). PEOPLE DECIDE is printed
# on the tag. The $7M plate rides the outline into step two until PHASE ONE. The sleeve is ochre with an oxblood cuff.
# Gate 0F round 1 (runner 10): the button says what step two's estimate is of, 'Step one is research. Step two is a price estimate.'
# Line 1 drops "Alaska's" and line 5 drops 'that' to hold 109 words. b23 (key 25) stays anchored on the last word 'estimate'.
# Gate 0F round 2 (runner 11): line 5 'In August he called phase one mostly research.' (crouch, key 22, now on 'one'),
# line 6 'Less diesel is the goal. Step one is mostly research. Step two has an estimated cost.' (ring, key 25, on 'estimated',
# the second last word, so the b22 to b23 gap stays under 5.0 s). Plates say MOSTLY RESEARCH so the screen keeps c-20's hedge. 109 words.
# Panel round 2 (runner 19): key 25 back on 'estimated' (the ring lands on the word it rhymes with; the 35 s loop floor binds only at 75 s or more), b11 a metal clank per punch (sfx_hits) so the grommet is the film's one bell, b10 a cutter sizzle, b15 a wooden knock, key 26 a chalk tap.
# Phase 5 synth (105 w, 42.6 s, runner 13): key 9 (hook rack focus) re-anchored University to Alaska to break a 4-gap metronome run, and key 25 (ring, loop pay) moved to fraction 0.98 of line 6 (the close of cost., about 42.46 s) so the open loop spans 35 s or more (plant 7.34 s).
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "ratchet", BILL,
  "fills the frame on a deep oxblood wall under one bare bulb raking from low left, its total line already rolling digits upward fast, the paper's creases throwing hard little shadows",
  "dread", "", "the bulb's cord sways and the bill's shadow swings on the cork", ""),
 (2, 0, 0.12, "slam", "the bill's total line",
  "locks on $1,000+ as the last digit drops into place like a dropped weight, and the whole bill jolts down on its one pin",
  "shocked", "$1,000+", "the envelope window flaps once", ""),
 (3, 0, W("rural"), "tear", BILL,
  "tears a little at its pin under its own weight and drops one notch, swinging under the raking bulb, as the burned-in tease headline fades out so only the bill's own total line carries the number",
  "dread", "", "a corner curls and quivers", ""),
 (4, 0, W("Press"), "pin", "a small source chip",
  "is pinned to the cork under the bill with a second pushpin",
  "plain", "PER ANCHORAGE PRESS · DECEMBER 23RD", "the chip's corner settles flat", ""),
 (5, 1, 0.0, "thock", SCALE,
  "is found on the hard cut into daylight, the camera tight on its round hub face first, straining brows knit, then easing back to its whole beam, the scale standing on a small round plinth on an ochre floor that is cut away all around it, a drop on every side, a faceless Genset in the left bowl puffing a steady soot plume and three plain cream houses in the right, a high window onto the Alaska Range in the saffron wall behind, seen in a low three-quarter from screen left so the near Genset bowl hangs larger and lower and the far houses bowl smaller and higher, and an empty brass hook on the wall just right of the hub face catches one glint on the cut",
  "strained", "A REMOTE MICROGRID", "the beam micro-sways a degree each way and the chains tick", ""),
 (6, 1, W("balance"), "creak", SCALE,
  "strains as one house window lights up, its eyes widening, and reaches its far beam end across the drop, deep into the frame, toward a dashed ink outline of a neighbor grid post standing on nothing",
  "worried", "", "the bowls swing on their long chains and the house lights flicker", ""),
 (7, 1, W("bigger"), "boing", SCALE,
  "touches the dashed post, which dissolves at its touch, and the beam springs back past level and wobbles, never settling, its face gulping",
  "worried", "NO BIGGER GRID TO LEAN ON", "the soot plume bends with the wobble", ""),
 (8, 2, 0.0, "clank", "a brass BrassPlate on an ink backing board",
  "lands on the graphic match, its top engraved rule exactly where the beam just was, set low and close into the saffron wall with weight beside a small window onto the Alaska Range with flat terracotta-umber spruce, its first row engraving letter by letter with a spark at the cutter, an empty brass hook under it",
  "proud", "AURORA-AI · UAF-LED · IN AUGUST", "window-shaft motes drift across the plate", ""),
 (9, 2, W("Alaska"), "tock", "the empty brass hook under the plate",
  "takes the frame's focus in a rack focus, swings once and ticks the ink backing board, still empty, and holds a full second, the same hook that glinted beside the scale's face",
  "steady", "", "the hook rocks to rest", ""),
 (10, 2, W("Cordova"), "sizzle", "the plate's second row",
  "engraves evenly in one line as the cutter's spark drops off the brass and lands on the sill, no glint, the same weight as the first",
  "plain", "WITH CORDOVA ELECTRIC", "a spark fades off the cutter", ""),
 (11, 2, W("seven"), "clank", "the plate's bottom row",
  "engraves as the number is spoken and fills with a burnished light sweep across the bevel, the empty brass hook under the plate catching one glint",
  "proud", "$725,000 PROJECT AWARD · PER UAF", "the sweep flares off the bevel and the hook glints", ""),
 (12, 3, 0.0, "swoosh", "a magenta ForecastTrace",
  "draws a curve ahead of the demand bowl on a hard cut to a low three-quarter close on the scale, its cone widening, then curls its tip round like a waiter's arm and holds out a small SUGGESTION tag to the scale",
  "eager", "SUGGESTION", "the scale's eyes follow the tag", ""),
 (13, 3, W("says"), "slide", HAND,
  "reaches in from the right, takes the tag between finger and thumb, reads it with a tilt of the wrist and flips it to its back face, where PEOPLE DECIDE is printed on the tag itself, then pinches the ink-iron weight and slides it along the beam before the bowl dips, the SUGGESTION side gone with the flip, while the scale's face eases",
  "relieved", "PEOPLE DECIDE", "the beam settles a notch, still not level", ""),
 (14, 3, W("and"), "rattle", "a cream HangTag with a dashed border",
  "swings onto the Genset bowl's chain as the hand leaves with its tag (PEOPLE DECIDE leaving frame in the glove), the only text on the Genset bowl, the soot plume unchanged",
  "hopeful", "GOAL · LESS DIESEL · PER UAF", "the tag rocks on the chain", ""),
 (15, 4, 0.0, "knock", "a solid saffron bar with an ink outline and $725,000 chalked on its face",
  "stands lit on a terracotta chalkboard on the hard cut, the small faced scale at its foot with a cream rim, a chalk-dust halo, the big scale's knit brows and a blank miniature of the GOAL tag on its left chain, as a small chalk key draws itself in the corner",
  "steady", "$725,000 · SOLID = FUNDED · DASHED = ESTIMATE", "chalk dust drifts off the key", ""),
 (16, 4, W("usable"), "scrape", "a chalk-dashed bar outline",
  "starts climbing up from the baseline beside the solid bar, dash by dash with a dust puff on each, while the key fades out and the small scale leans back to watch",
  "curious", "", "chalk dust puffs at each dash",
  "rehook: the dashed estimate outline starts climbing past the lit $725,000 bar, the scrape rising in pitch"),
 (17, 4, W("seven"), "knock", "the chalk-dashed bar outline",
  "climbs past the solid bar and out of the top of the frame in a held breath, the estimate plate riding on the outline itself, the camera tilting up after it and never finding its top, while the small scale's face looks up and its jaw drops",
  "awed", "ABOUT $7M ESTIMATE · PER ALASKA'S NEWS SOURCE", "the scale rocks back on its feet", ""),
 (18, 5, 0.0, "page", "the solid $725,000 bar",
  "tips over and lies down as step one's outline, nine torn calendar pages drift down and stack inside it (the nine months of c-20), and the dashed outline folds down out of the sky into one dashed second step above it, the estimate plate still riding on it as step two's label",
  "earnest", "", "the stack squashes and settles", ""),
 (19, 5, W("he"), "thud", SMALL,
  "hops up onto step one as its chalk edge goes solid with a dust puff, a small chip landing on the step's riser as the estimate plate swaps out",
  "earnest", "PHASE ONE · MOSTLY RESEARCH · PER ALASKA'S NEWS SOURCE", "the dust settles on the tread", ""),
 (22, 5, W("one"), "boing", SMALL,
  "crouches at the edge of step one on 'one', gathering itself, then on 'mostly' reaches one beam end up to tap the dashed second step so its dashes flicker, then on 'research' aborts and pulls back onto the solid step and settles, the same reach it made for the missing post",
  "cautious", "", "the dashes flicker and hold", ""),
 (23, 6, 0.0, "squeak", HAND,
  "on the match cut from the small scale's beam to the big scale's beam at the same screen height and the same hub point, back in the daylight room under the window onto the Alaska Range, rests its flat palm on the beam beside the ink-iron weight and steadies it, the beam drifting under the glove until the fingers lift and press once to catch it on 'goal', still not level, while the scale's face looks up at the hand and the GOAL tag sways in frame on the Genset bowl's chain, readable through the whole of 'the goal'",
  "grateful", "", "the bowls swing gently", ""),
 (24, 6, W("Step"), "swish", "one torn calendar page with a brass grommet",
  "drifts in as the camera cranes up off the scale and stops under the plate (its $725,000 row and the hook), and catches on the plate's empty hook on 'one', the never-level beam and the scale's face still in frame below it, the Cordova row above the top edge",
  "hopeful", "STEP ONE · MOSTLY RESEARCH · PER ALASKA'S NEWS SOURCE · AUGUST", "the page turns once on the hook", ""),
 (26, 6, W("two"), "tap", "a chalk-dashed ghost page beside the hung page",
  "draws itself dash by dash on the wall beside step one on 'two', a page that is not there yet, carrying its own estimate, the scale's face turning up to it",
  "hopeful", "STEP TWO · ABOUT $7M ESTIMATE · PER ALASKA'S NEWS SOURCE", "its dashes march once and hold", ""),
 (25, 6, W("estimated"), "ring", "the torn page's brass grommet",
  "settles against the plate and ticks the brass once on 'estimated' as the last line closes, the page swaying on the hook beside the dashed step two into the fade, the never-level beam and the scale's face in frame below, no hand in the last frame",
  "hopeful", "", "the page sways and settles", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
CLAIM_MAP = {1: ["c-01"], 2: ["c-01"], 3: ["c-01"], 4: ["c-01"], 5: ["c-12"], 6: ["c-13"], 7: ["c-13"],
             8: ["c-09", "c-08"], 9: ["narration"], 10: ["c-11"], 11: ["c-08"], 12: ["c-16"], 13: ["c-16"], 14: ["c-17"],
             15: ["c-08", "c-21"], 16: ["c-21"], 17: ["c-21"], 18: ["c-20", "c-21"], 19: ["c-20"],
             22: ["c-20", "c-21"], 23: ["c-16", "c-17"], 24: ["c-20"], 26: ["c-21"], 25: ["c-20", "c-21"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "macro-closeup", "insert", "eye", "oxblood-bill-wall", "eye-level-immersive", "single-object-void", "vertical-descent", "data-as-subject", "", "", "The bill",
  "Frame one, a creased manila electric bill pinned by one corner to a kitchen corkboard on a deep oxblood wall, raked by one bulb from low left, its total line rolling and locking on $1,000+ by about one second, the paper tearing a notch at its pin, a chip pinned under it, PER ANCHORAGE PRESS · DECEMBER 23RD, under the burned-in tease headline, then never seen again"),
 (2, 1, "subject-portrait", "medium", "low", "saffron-chart-room", "exploded-diagram", "centered-hero-lowerthird", "horizontal-traverse", "structure-as-subject", "hard-cut", "build", "Nothing to lean on",
  "A hard cut into daylight, a low three-quarter from screen left, tight on the big faced copper scale's hub face with an empty brass hook glinting on the wall beside it, easing back to its whole arched beam on a small round plinth with the ochre floor cut away all around it, A REMOTE MICROGRID, the Genset in one bowl and three houses in the other, its beam reaching across the drop for a dashed neighbor post that dissolves at its touch, NO BIGGER GRID TO LEAN ON, and springing back unlevel"),
 (3, 2, "push-detail", "close", "low", "saffron-chart-room", "eye-level-immersive", "stacked-layers", "assemble-build", "data-as-subject", "graphic-match", "match", "The plate",
  "A graphic match from the beam to the top engraved rule of a brass plate on an ink backing board, low and close on the saffron wall beside a small window onto the Alaska Range, the empty brass hook beneath it swinging once and ticking the board in a rack focus, no scale and no scale shadow in the shot. Its first row engraves AURORA-AI · UAF-LED · IN AUGUST. Its second row engraves WITH CORDOVA ELECTRIC. Its bottom row engraves $725,000 PROJECT AWARD · PER UAF with a burnished sweep"),
 (4, 3, "push-detail", "close", "low", "saffron-chart-room", "macro-closeup", "centered-hero-lowerthird", "push-in-only", "structure-as-subject", "hard-cut", "carry", "The suggestion",
  "A hard cut to a low three-quarter close on the scale's beam and demand bowl, a magenta forecast holds out a SUGGESTION tag, a gloved hand reads it and flips it to its back face printed PEOPLE DECIDE, slides the ink-iron weight, and GOAL · LESS DIESEL · PER UAF swings onto the Genset bowl's chain as the camera pushes to the easing face"),
 (5, 4, "data-panel", "wide", "low", "terracotta-chalkboard", "eye-level-immersive", "fullbleed-split", "vertical-rise", "data-as-subject", "hard-cut", "build", "The climb",
  "A hard cut to a terracotta chalkboard, a solid saffron bar chalked $725,000 with a SOLID = FUNDED · DASHED = ESTIMATE key that fades, the small faced scale at its foot with a blank miniature GOAL tag on its chain, then a dashed outline climbs past it carrying its plate and out of frame in a held breath, ABOUT $7M ESTIMATE · PER ALASKA'S NEWS SOURCE, as the camera tilts after it and the scale gapes"),
 (6, 5, "wide-establish", "wide", "low", "terracotta-chalkboard", "cross-section-cutaway", "grid-modular", "assemble-build", "structure-as-subject", "morph", "build", "Step one",
  "A visible build, the solid bar topples into step one's outline, nine calendar pages stack inside it and the dashed outline folds down into one dashed second step still carrying its estimate plate, seen from low at step one looking up, the small scale hops onto step one under PHASE ONE · MOSTLY RESEARCH · PER ALASKA'S NEWS SOURCE, then crouches, reaches to tap the dashed step and pulls back over a full second and a half"),
 (7, 6, "push-detail", "close", "low", "saffron-chart-room", "eye-level-immersive", "stacked-layers", "push-in-only", "structure-as-subject", "match-cut", "match", "Steadied, not level",
  "A match cut beam to beam on the same hub point back to the daylight room, the gloved palm catching the big scale's drifting beam, never level, the GOAL tag in frame on the Genset chain, then a short crane up that stops under the plate, its $725,000 row and hook, where a torn calendar page catches on the hook, STEP ONE · MOSTLY RESEARCH, a dashed ghost page STEP TWO · ABOUT $7M ESTIMATE drawing itself beside it on 'two', and the grommet ringing the brass once over the never-level beam and the scale's face"),
]

AMBIENT = {1: "a low room tone and the buzz of one bare bulb", 2: "a bright daylight room tone and a faint generator hum from the bowl",
           3: "a bright daylight room tone and soft window-shaft air", 4: "a bright daylight room tone and the chains ticking",
           5: "a quiet room tone and chalk on a board", 6: "a quiet room tone and paper settling", 7: "a bright daylight room tone"}
CENTER = {1: "the headline y440 to 600, the corkboard x120 to 960 y640 to 1320, the bill x220 to 860 y700 to 1180 pinned at its top-left corner x250 y720, its envelope window x300 to 600 y760 to 860, its total line y1060 x300 to 820 locking on $1,000+ at 72 px, the source chip pinned x300 to 780 y1210 to 1290, the bulb low left at about x120 y1180 raking the creases",
          2: "a low three-quarter from screen left, first tight on the hub face at x480 y800, 200 px across or more, eyes 34 px or more, the empty brass hook on the wall just right of it at x640 y580 to 640 catching one glint on the cut, then eased back to the whole foreshortened beam from its near end x90 y860 to its far end x900 y770 on its arched yoke, the near Genset bowl larger and lower x60 to 420 y1000 to 1300, the far houses bowl smaller and higher x660 to 880 y900 to 1080, the round plinth x380 to 600 with its foot at y1320, the ochre floor cut away 300 px around it, the dashed ink ghost post deep in frame x900 to 980 y560 to 900 across the drop, the window x40 to 300 y600 to 780, the plate y440 to 540 (A REMOTE MICROGRID, swapped for NO BIGGER GRID TO LEAN ON on the touch), the frozen signature frame at the touch with the beam tipped about 9 degrees and its end at x940 y760",
          3: "low and close, the ink backing board x120 to 960 y760 to 1200 with the plate's top engraved rule at y800 where S2's beam was, three rows at 40 to 56 px caps (the $725,000 row largest), the empty brass hook x540 y1230 to 1290 (the rack-focus subject of b9), no scale and no scale shadow anywhere in the shot, the small window view upper left x80 to 420 y600 to 740 under the plate band",
          4: "the hub face x420 y760 at least 200 px across, the beam x40 to 980 at y810 with the ink-iron weight at x620, the forecast curve x600 to 980 y520 to 740 with its SUGGESTION tag at x860 y780, the glove entering from x1080 y700, the GOAL tag on the Genset bowl's chain x120 to 420 y1000 to 1080, every path above y1280",
          5: "the solid bar x260 to 480 y700 to 1280 on the chalk baseline at y1280 with $725,000 chalked at y960, the dashed outline x560 to 780 rising from y1280 off the top edge, the small scale x40 to 300 y860 to 1290 at least 420 px tall with a hub face 90 px or more at x170 y980 and a blank miniature GOAL tag on its left chain, the key x620 to 1000 y1180 to 1260 fading before the plate, the estimate plate riding on the dashed outline at its top in frame after the tilt",
          6: "locked low at step one, step one (the toppled bar) x120 to 620 y1140 to 1280 with nine pages inside, one dashed step two x620 to 940 y980 to 1140 carrying the estimate plate until PHASE ONE lands, a faint dashed edge of step three x940 to 1040 y840 to 980, the small scale on step one x350 to 610 y720 to 1140 with its hub at x480 and its beam at y860 (the S7 match point), the phase chip on step one's riser x160 to 520 y1200 to 1260",
          7: "first the big scale's beam at y860 exactly where S6's small beam was, x60 to 900, hub face x480 y880 at least 200 px, the glove's palm on the beam at x700 y860 beside the weight at x620, the GOAL tag on the Genset bowl's chain x120 to 420 y1000 to 1080 readable through 'the goal', then a short crane stops under the S3 plate, its $725,000 and PROJECT AWARD · PER UAF rows at about y40 to 160 under the top edge with the WITH CORDOVA ELECTRIC row above the frame, the hook x290 y300 to 390 and the torn page hanging from it x50 to 530 y330 to 760, the dashed ghost page STEP TWO x550 to 1030 y330 to 760 beside it, the never-level beam and the hub face below them at about y1100 to 1200, the glove gone"}
HERO = {
 1: ("corkboard bill + rolling total line + pushpins + source chip", "primary the total line's $1,000+ and the torn pin corner 70%, secondary the envelope window and creases 20%, tertiary the cork and bulb 10%"),
 2: ("faced copper ScalePans (arched yoke, bowl pans) + plinth island + Genset + three houses + dashed ghost post", "primary the hub face and beam 60%, secondary the bowls and the reach 25%, tertiary the plinth and floor edge 15%"),
 3: ("BrassPlate on an ink backing board + empty brass hook", "primary the engraving AURORA-AI and $725,000 70%, secondary the hook 20%, tertiary the window view 10%"),
 4: ("faced copper ScalePans + magenta ForecastTrace + gloved Hand + ink-iron weight + GOAL HangTag", "primary the hand's read and slide 50%, secondary the face easing 30%, tertiary the forecast and tag 20%"),
 5: ("solid $725,000 bar + dashed $7M outline + small faced scale + chalk key", "primary the dashed outline's climb 60%, secondary the solid bar 25%, tertiary the gaping scale 15%"),
 6: ("toppled bar step one + TearCalendar pages + dashed step two + small faced scale", "primary step one and the scale's reach 60%, secondary the phase chip and the pages 25%, tertiary the dashed steps 15%"),
 7: ("faced copper ScalePans + gloved palm + BrassPlate + torn page on the hook + dashed ghost page", "primary the steadied beam then the page on the plate 70%, secondary the glove 20%, tertiary the wall 10%"),
}
HITS = {11: [0.1, 0.2, 0.3, 0.4]}
PARTS = {1: 36, 2: 64, 3: 36, 4: 56, 5: 40, 6: 46, 7: 52}
KICKS = (2, 17)
CAMERA = {1: "dollyThrough:a slow push on the total line as it locks",
          2: "dollyThrough:opens tight on the hub face and dollies back to frame the whole beam before the reach then pushes a little on the gulp",
          3: "dollyThrough:a low close drift across the engraving",
          4: "dollyThrough:a push to the scale's easing face after the hand's slide",
          5: "riseWith:an eased tilt up chasing the dashed outline off the top edge",
          6: "static:locked low at step one looking up the dashed step since the work is at step one and the camera must not climb",
          7: "craneDown+riseWith:a short settle on the steadied beam then a crane up to the plate frame from S3"}

PALETTE = ("A saturated saffron daylight wall #F4C24F with a lamp pool #FBE7A8 over a warm ochre plank floor #C08F4E cut away around a round plinth, the hero ScalePans in burnished copper #C46A35 (shade #8A4422, highlight #F0A56E) "
           "with a tall arched yoke, deep bowl pans and a face on its hub, an ink-iron counterweight #3A3236 with a copper band, a terracotta chalkboard #8E3B27 carrying chalk-white #F3EEE2 lines, a deep oxblood wall #4E1A22 for the frame-one bill only, ink #241A17 outlines, warm umber #3B2318 shadows, "
           "the BrassPlate's native brass on an ink backing board for the credit plate only, and forecast magenta (#F27AAA on the line, #D93A7E on the cone fill) on the AI's forecast and its SUGGESTION tag only")
FP_PALETTE = "Saffron wall #F4C24F, lamp pool #FBE7A8, ochre floor #C08F4E, copper #C46A35, ink-iron #3A3236, terracotta board #8E3B27, chalk #F3EEE2, oxblood #4E1A22, ink #241A17, forecast magenta #F27AAA/#D93A7E"


def BOARD_HEAD(b_at, end, ad, tr):
    reasoning = next((l[len("Judge reasoning: "):] for l in tr if l.startswith("Judge reasoning: ")), "")
    return {
        "run_date": "2026-12-29", "slug": "nothing-to-lean-on", "title": "Nothing To Lean On",
        "concept": ("The Anchorage Press reported December 23rd that a diesel price spike pushed some rural Alaska electric bills past $1,000. Separately, Alaska's remote "
                    "microgrids balance supply and demand with no bigger grid to lean on, and in August a University of Alaska Fairbanks project, AURORA-AI, "
                    "won a $725,000 federal award (the project total, Department of Energy) with partners including the utility Cordova Electric. UAF says it's expected to "
                    "improve forecasting and reduce diesel use, an expectation with no figure. Project lead Richard Wies estimated a usable product would need a second phase "
                    "of around $7 million and said in August that phase one was mostly research. The one point, the goal is less diesel and the work is at step one. Diesel is "
                    "the thread from the hook (the spike) to the goal (less diesel use), and nothing says the project answers or will lower those bills. Drawn as a big faced "
                    "copper scale on a plinth island with nothing under its beam, a magenta forecast that only suggests and a gloved hand that decides, a solid $725,000 bar "
                    "against a dashed $7M estimate climbing out of frame, and a toppled bar that becomes step one. The bill is seen once and never joined to the project. "
                    "No village, no Cordova label on the scale, no savings figure."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end + 2.0, 2),
        "fingerprint": {"pov": "exploded-diagram", "motion_vector": "assemble-build", "hero_treatment": "structure-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "a big faced copper balance scale with nothing under its beam, steadied by a gloved hand while a magenta forecast only suggests, against a dashed estimate that climbs out of frame",
                        "palette": FP_PALETTE,
                        "camera_strategy": "a push on a pinned bill as its total locks, a hard cut tight on a scale's face easing back to its whole beam on a plinth island, a graphic match from the beam to a plate's engraved rule, a hard cut to a low three-quarter close with a push to the face, a hard cut to a chalkboard and a tilt chasing a bar off the top edge, a morph into a step locked low, and a match cut beam to beam with a crane up to the plate frame",
                        "light_story": "one bare bulb raking from low left across the creased bill, then full noon daylight from a high window in the chart room, the same window off frame on the board with its warmth stepping down as the estimate climbs past the light, and full daylight back on the plate",
                        "metaphor": "an islanded grid as a balance scale on a plinth with the floor cut away, the AI as a forecast that hands it a suggestion, and the funded money toppling into the first step of a climb whose next step is only dashed"},
        "signature_shot": 2,
        "palette": FP_PALETTE,
        "divergence_note": ("Against 12-28 (cool white void #FAF7F0, warm near-black phone glass #18161D, fern fields, a plum enamel Tote, a walnut desk, mustard tag and vermilion grip, a "
                            "macro on an empty lever, its grip on a cream void as the opener) and 12-27 (river ink navy, silt blue, a brass tally clicker, bone bench page, cobalt, a fish lane "
                            "cross-section). 12-27 also put a ScalePans on screen, the flat brass bench beam with a nickel rim under a golden lamp, front-on with symmetric tagged pans and a "
                            "tip-and-slam reading. This one differs in silhouette (a tall arched copper yoke, deep bowl pans on long chains, a 200 px face on its hub), in hue (copper with no "
                            "brass touching it, an ink-iron weight), and in staging (a low three-quarter on a plinth island with the floor cut away, never front-on, never a verdict, only the "
                            "strain of holding). No stamp anywhere (stamps ran 12-24 to 12-26): frame one is a total line that rolls and locks on a bill pinned to cork, raked by a low bulb, "
                            "not a macro on a flat even-lit void. Cleared: no blue, no white void, no near-black world, no green, no plum, the daylight wall is saffron rather than bone, the "
                            "board is terracotta and the AI's colour is magenta. Brass stays on the credit plate alone. Against the 09-19 AURORA-AI film (spruce night, amber and cyan) this is "
                            "noon daylight in a chart room, the window's spruce are flat terracotta-umber silhouettes, and the forecast is magenta."),
        "treatment": {"title": "Nothing To Lean On", "summary": ad["treatment"], "judge_reasoning": reasoning},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "bold-claim", "arm": "tease",
                 "frame1": "A creased manila electric bill pinned by one corner to a kitchen corkboard on a deep oxblood wall, raked by one bare bulb from low left, its total line rolling digits upward fast and locking on $1,000+ by about one second, the tease headline SOME RURAL BILLS TOPPED $1,000 burned in above",
                 "headline": "SOME RURAL BILLS TOPPED $1,000", "name": "", "name_note": "tease arm, frame one names no agency or project, it says what happened, the number on the bill itself",
                 "motion_by_s": 0.3,
                 "loopback": "The last beat returns to the AURORA-AI plate frame from S3, never to the bill, and the empty brass hook planted under the plate now holds a torn calendar page reading STEP ONE · MOSTLY RESEARCH, so the end rhymes with the plate's first engraving and has moved on one step. It pays the plate's loop and says plainly that it does not pay the bill."},
        "open_loop": {"plant_t": b_at(5), "pay_t": b_at(25), "plant_glow_s": 0.5, "plant_sfx": "thock",
                      "what": "An empty brass hook glints on the wall beside the scale's face, then hangs empty under the plate and gets its own rack-focus beat, so a viewer sees something is still to hang there, and asks what one AI research bet on remote grids actually promises. The scale shows the job, the forecast and the hand show it helps and people decide, the GOAL tag says less diesel with no figure, the dashed bar shows a usable product estimated at around $7 million, the toppled bar shows the funded part is step one, and the button pays it on the plate's hook with STEP ONE · MOSTLY RESEARCH. It never pays the bill."},
        "throughline": {"object": "the big faced copper scale, never level", "lands_in_button": "the gloved palm steadying its beam, still not level",
                        "states": [
                            {"at_s": b_at(5), "state": "T0 straining on its plinth island with nothing under its beam"},
                            {"at_s": b_at(7), "state": "T1 reaching for a neighbor post that dissolves, springing back unlevel"},
                            {"at_s": b_at(13), "state": "T2 eased by the hand's move on a suggestion, still not level"},
                            {"at_s": b_at(17), "state": "T3 small at the foot of the bars, gaping up at the estimate"},
                            {"at_s": b_at(19), "state": "T3b hopping onto step one"},
                            {"at_s": b_at(22), "state": "T3c reaching for the dashed step two and pulling back, the rhyme of the post reach"},
                            {"at_s": b_at(23), "state": "T4 steadied by the hand, never level"}]},
        "reveals": [
            {"t": b_at(17), "type": "build-on", "what": "the dashed ABOUT $7M ESTIMATE outline builds up past the lit $725,000 bar and out of the top of the frame", "hold_s": 0.8},
            {"t": b_at(18), "type": "build-on", "what": "the solid bar topples into step one, nine calendar pages stack inside it and the dashed outline folds into a dashed step two", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 0.7}, {"line": 1, "offset": 0.0, "level": 1.0}, {"at_s": round(b_at(16) - 0.4, 3), "level": 0.55},
            {"at_s": round(b_at(17) - 0.3, 3), "level": 0.0}, {"at_s": round(b_at(18) + 0.3, 3), "level": 0.6},
            {"line": 6, "offset": 0.0, "level": 1.0}, {"from_end": 0.25, "level": 0.0}],
            "build_steps": 3, "dip_at": round(b_at(16) - 0.4, 3), "riser_at": round(b_at(16), 3), "silence_at": round(b_at(17) - 0.3, 3),
            "payoff_at": b_at(17), "vo_gaps": [],
            "riser_source": "the chalk scrape of the dashed outline climbing, rising in pitch and cut dead into the silence about 0.3 s before 'seven'",
            "button_pattern": "callback", "button_sfx": "one soft brass ring as the torn page's grommet ticks the plate on the hook, its own sound, never a stamp", "extra_dips": [],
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
    # panel round 2 (flow-critic): the $725,000 figure is struck in five punches ($725, then , 0 0 0 three
    # frames apart), each with its own metal strike; dispatch_mix plays the beat's take again at each offset
    for key, offs in HITS.items():
        for bt in board["beats"]:
            if bt["id"] == ids.get(key):
                bt["sfx_hits"] = offs
    (ROOT / "video-engine" / "src" / "Ep1229Ids.ts").write_text(
        "// GENERATED by scripts/board_1229.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
