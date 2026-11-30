#!/usr/bin/env python3
"""2026-11-30 "Snail Speed": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1130.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1130.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from board_anchor import AnchorBook  # noqa: E402
import board_1102 as base  # noqa: E402  (shared helpers only: line_starts, load_words, _phrase)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "dispatch"
LINES = base.LINES

W = lambda w, n=1: (w, n)
D = "DINGER, a fat polished-chrome wind-up kitchen timer with a pale orange dial face in an orange minute ring, a dome bell cap and stubby legs"
SN = "the SNAIL, plated TRAVEL AGENT SYSTEMS, with a headset and a gold mailbag"
JETS = "generic faced airliners with name plates only, no liveries"
TAG = "the fare tag"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "ring", D, "twists his own knob and DINGS, hops into the air and lands with a thud on the snowy village strip as the parked bush plane beside him jolts", "eager", "A VILLAGE AIRSTRIP · ALASKA", "snow puffs off the plane's wing", ""),
 (2, 0, W("fare?"), "flip", TAG + " on the bush plane's door", "flips face-down in the ding's gust so its price is hidden, a violet seal showing on its back", "curious", "HOW FAST SHOULD A RIVAL SEE YOUR FARE?", "Dinger leans in to peek at it", ""),
 (3, 1, 0.0, "whoosh", "the view", "rises off the strip until the village is one amber dot among a field of many amber village dots across the true Alaska outline", "wonder", "402 COMMUNITIES · FLY YEAR-ROUND · ALASKA DOT", "the bush plane climbs out of frame", ""),
 (4, 1, W("planes"), "ping", "a sample row of 10 village dots", "pulses, 8 of 10 ringed with no road line and 2 of 10 linked by a short road", "steady", "82% OF ALASKA COMMUNITIES · OFF THE ROAD SYSTEM · ALASKA DOT", "the ringed dots pulse amber", ""),
 (5, 2, 0.0, "creak", "two small travelers with duffels", "set their bags down at the plaintiff table of a walnut courtroom as seven " + JETS + " roll in along the far wall", "uneasy", "NOVEMBER 4TH · HAGENS BERMAN · FOR 2 TRAVELERS", "the travelers' duffels slump", ""),
 (6, 2, W("Alaska"), "clank", "the last airliner to roll in", "brakes hard at the end of the row with a clank and its ALASKA AIR GROUP name plate flips up on its nose wheel", "uneasy", "7 AIRLINES NAMED", "the six other planes glance down the row", ""),
 (7, 2, W("among"), "snap", "the gavel above the bench", "lifts and freezes mid-air with an UNDECIDED tag swinging off its handle as the seven planes look up at it one by one", "steady", "FEDERAL COURT · SEATTLE", "the tag sways", ""),
 (8, 3, 0.0, "tear", "a 1992 wall calendar page", "tears away in a cool beige office lit green by a terminal screen", "curious", "1992 · JUSTICE DEPT. SUED ATPCO AND 8 AIRLINES", "dust drifts in the terminal glow", ""),
 (9, 3, W("ATPCO"), "stamp", "a docket stamp", "slams onto a tall ATPCO filing cabinet as eight boxy older airliners shuffle in around it", "surprised", "ATPCO · AIRLINE OWNED FARE DATABASE", "the cabinet drawers rattle", ""),
 (10, 3, W("among"), "pop", "one of the eight older airliners", "flips up an ALASKA name plate on its nose wheel, echoing the courtroom plate", "uneasy", "1992 · JUSTICE DEPT. SUED ATPCO AND 8 AIRLINES", "its neighbours turn to look", ""),
 (11, 4, 0.15, "type", "a dot-matrix printer", "chatters out a long folded printout labelled DAILY REPORT that the old airliners hunch over", "smug", "1992 · DETAILED DAILY REPORTS · PER THE DOJ CASE", "the paper folds pile up", ""),
 (12, 5, 0.0, "slide", SN, "glides in at one slow pace beside the strip's little terminal and lifts the fare tag off the bush plane's door into its mailbag", "steady", "ONLY WHAT THE PUBLIC COULD SEE", "its eyestalks bob", ""),
 (13, 5, W("public"), "clink", "a gold PUBLIC window frame", "clips onto the fare tag in the Snail's bag so only the published fare shows through it", "steady", "ONLY WHAT THE PUBLIC COULD SEE", "the tag swings", ""),
 (14, 5, W("faster"), "flap", "a little flag on the Snail's shell", "pops up reading ETA ? as it sets off along the strip, its headset cord tangled round its shell", "steady", "1994 · NO FASTER THAN THE TRAVEL AGENTS", "the flag flutters", "rehook: the Snail sets off with the tag and an ETA ? flag pops up on its shell"),
 (15, 6, 0.0, "squeak", "the gold decree plate on the terminal post", "backs its screws out one by one and drops into the snow, and the Snail stops, its ETA flag drooping, while the gold window falls off the tag and the tag blows away toward the hangar", "uneasy", "LAST DECREE EXPIRED 2011 · PER THE COMPLAINT", "the Snail pulls into its shell", ""),
 (16, 7, 0.0, "click", "a projector in the hangar, its big doors open onto the blue strip", "clacks on and throws a slide headed SIMULATION onto a bedsheet screen", "curious", "2017 ATPCO SLIDE · A SIMULATION · PER THE COMPLAINT", "the bedsheet ripples", ""),
 (17, 7, W("blind"), "rustle", "two paper toy planes on the slide with a wall between them", "tie on little blindfolds and turn toward the wall, unable to see each other's tags", "curious", "2017 ATPCO SLIDE · A SIMULATION · PER THE COMPLAINT", "their paper wings flex", ""),
 (18, 8, 0.0, "tick", "the SIMULATION fare ticker", "flips $350 to $349 to $348 as one paper plane cuts and the other answers", "eager", "$350 · A DOLLAR AT A TIME · DOWN TO ABOUT $100", "a sweat drop flicks off the first plane", ""),
 (19, 8, W("hundred", 2), "thump", "the ticker", "lands on $100 and both paper planes slump against the wall", "strain", "$350 · A DOLLAR AT A TIME · DOWN TO ABOUT $100", "the slide flickers", ""),
 (20, 9, 0.0, "ratchet", D, "winds his minute ring on a hangar workbench beside a post plated 3VICTORS · PRICEEYE that carries a sealed JULY 2024 envelope pinned shut, the fare tag, blown in from the strip, caught on a nail on the wall behind", "eager", "PRICEEYE · \"REAL-TIME AI-POWERED ANALYTICS\"", "the envelope flutters on its pin", ""),
 (21, 9, W("hour"), "ding", D, "dings so fast a wall calendar flaps its pages HOUR HOUR HOUR as the camera snaps onto his grinning dial", "proud", "\"HOUR BY HOUR, NOT DAY BY DAY\"", "his sweep hand spins", "rehook: Dinger dings so fast the calendar flaps HOUR HOUR HOUR"),
 (22, 10, 0.0, "bubble", "a single violet drop falling from one airliner's pitcher", "lands and the view pulls back to show it is one of many pitchers from unplated generic airliners pouring into a violet punch bowl labelled IRIS", "curious", "IRIS · POOLED SHOPPING DATA · ALLEGED", "the bowl's liquid sloshes", ""),
 (23, 10, W("private"), "pulse", TAG + ", pinned on the far hangar wall facing the bowl", "grows a violet peephole that opens toward the bowl, with a small hour-hand stamp, nothing pouring from it", "uneasy", "\"THE MORE YOU CONTRIBUTE, THE MORE YOU RECEIVE\" · 3VICTORS · PER THE COMPLAINT", "the peephole's shutter blinks", ""),
 (24, 11, 0.0, "swoosh", "a faced airliner on the hangar floor", "bows as it cuts its fare and a long ribbon labelled DAYS unrolls behind it", "proud", "SCRAPED DATA · DAYS · PER THE COMPLAINT", "the ribbon ripples", ""),
 (25, 11, W("hours"), "ding", D, "dings and the DAYS ribbon snaps short to HOURS before the bow is over, and the airliner's face falls", "surprised", "SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES", "the cut ribbon curls", ""),
 (26, 11, W("wars"), "scratch", "a chalk stick on the hangar chalkboard", "scrapes across the board drawing two unblindfolded planes standing apart, never starting, then drops into the tray", "steady", "FEWER PRICE WARS · PER RESEARCH THE COMPLAINT CITES", "chalk dust drifts", ""),
 (27, 12, 0.0, "swing", "a single gold fare reflected in one airliner's binocular lens", "fills the frame, then the view pulls back to a huge gold public fare board on the strip with a crowd of airliners holding binoculars, the fare tag pinned beside it half gold and half violet", "steady", "PUBLIC FARES · WATCHED FOR DECADES", "the board's flaps flutter", ""),
 (28, 12, W("allowed"), "squeak", "one airliner", "lowers its binoculars and polishes them, bored, as every other pair swings to the board's new row of flaps", "smug", "PUBLIC FARES · WATCHED FOR DECADES", "the dusty Snail shell sits still in the snow behind", ""),
 (29, 13, 0.0, "tear", "the sealed JULY 2024 envelope on the 3VICTORS · PRICEEYE post", "rips open and a contract slides out into the wing of the airliner plated ALASKA, which holds it and stays put, the half-gold half-violet fare tag pinned to the post beside it", "curious", "JULY 2024 · ALASKA SIGNS PRICEEYE DEAL", "the envelope flap flutters", ""),
 (30, 13, W("before"), "slide", "a dotted violet blueprint of the Iris bowl", "unrolls beside the contract, empty, tagged JULY 2024 · IRIS NOT BUILT YET", "steady", "BEFORE IRIS EXISTED · PER THE COMPLAINT", "the blueprint's corners curl", ""),
 (31, 14, 0.0, "clip", "a quote card", "pins onto the contract", "steady", "\"A PERFECT FIT\" · ALASKA AIRLINES, 2024", "the card swings on its pin", ""),
 (32, 14, W("publicly"), "creak", "an empty speech plate beside the airliner plated ALASKA", "turns slowly on its string, blank, while the airliner's face stays neutral", "steady", "ALASKA · NO PUBLIC COMMENT · PER PRESS REPORTS", "the string creaks", ""),
 (33, 15, 0.0, "knock", "the courtroom easel", "rocks and skids as a lawyer's quote card lands on it", "steady", "\"BASICALLY ELIMINATING INDEPENDENT COMPETITION\" · PLAINTIFFS' LAWYER", "the seven planes glance at the card", ""),
 (34, 15, W("proven"), "chime", "the gavel above the bench", "is still raised and unstruck, its UNDECIDED tag turning to face us as a moth lands on its head", "steady", "ALLEGATIONS · NOT PROVEN", "the moth's wings flick", "rehook: the gavel is still raised, unstruck, a moth landing on it"),
 (35, 16, 0.0, "whirr", "an exhibit cart carrying the ATPCO filing cabinet", "rolls in along the courtroom rail and stops with a clunk, a gold PUBLIC slot and a violet broken-line PRIVATE slot on its front", "curious", "THE SUIT TARGETS PRIVATE PRICES", "the cart rocks on its wheels", ""),
 (36, 16, W("private"), "clank", "a violet card marked PRIVATE", "drops into the cabinet's violet PRIVATE slot while the gold PUBLIC slot beside it stays empty, and an hour-hand stamp thumps onto the card", "uneasy", "SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES", "the slot's shutter snaps", ""),
 (37, 17, 0.2, "page", "a court filing", "slides onto the bench under the raised gavel", "steady", "SEEKS TRIPLE DAMAGES · A COURT ORDER", "the gavel's tag sways", ""),
 (38, 18, 0.0, "swish", TAG, "hangs back on the bush plane's door half gold and half violet with a NOT PROVEN string-tie, the Snail's dusty shell asleep by the wheel", "curious", "LAST DECREE EXPIRED 2011 · PER THE COMPLAINT", "the tag swings", ""),
 (39, 18, W("travel"), "ding", D, "twists his knob and DINGS, the bush plane jolts and the tag spins like the opening while the Snail sleeps on by the wheel", "eager", "WITHIN HOURS · OR TRAVEL AGENT SPEED?", "snow puffs off the wing", ""),
 (40, 4, W("daily"), "cascade", "the long printout", "spills off the desk in folds onto the floor as an old airliner's eyes widen", "surprised", "1992 · DETAILED DAILY REPORTS · PER THE DOJ CASE", "the folds settle", ""),
 (41, 8, W("time"), "roll", "the ticker", "blurs down through $300 and $200 in a fast-forward time-lapse, a small chevron flashing, each cut still one dollar", "strain", "$350 · A DOLLAR AT A TIME · DOWN TO ABOUT $100", "the paper planes wobble", ""),
 (42, 9, W("analytics"), "boing", D, "hops up onto the post's step and taps the 3VICTORS · PRICEEYE plate with his orange mitt", "eager", "PRICEEYE · \"REAL-TIME AI-POWERED ANALYTICS\"", "the plate rings", ""),
 (43, 12, W("decades"), "clack", "the public board's flaps", "clatter over to a new row of fares and every airliner's binoculars swing to it in unison", "steady", "PUBLIC FARES · WATCHED FOR DECADES", "the flaps settle", ""),
 (44, 15, W("competition."), "squeak", "the seven airliners in their row", "roll back a foot on squeaking wheels and tilt up to stare at the gavel together", "uneasy", "\"BASICALLY ELIMINATING INDEPENDENT COMPETITION\" · PLAINTIFFS' LAWYER", "their wheels squeak", ""),
 (45, 2, W("seven"), "chain", "the seven airliners", "roll forward into a row along the far wall and squeal to a stop, name plates still folded down", "uneasy", "7 AIRLINES NAMED", "their wheels rattle", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({1: "lower-third", 3: "lower-third", 5: "lower-third", 8: "lower-third", 16: "lower-third", 27: "lower-third", 33: "lower-third"})
CLAIM_MAP = {1: ["narration"], 2: ["narration"], 3: ["c24"], 4: ["c23"], 5: ["c1", "c2"], 6: ["c3"], 7: ["c1", "c21"], 8: ["c6"], 9: ["c5"], 10: ["c6"], 11: ["c28"],
             12: ["c7"], 13: ["c7"], 14: ["c29"], 15: ["c8"], 16: ["c9"], 17: ["c9"], 18: ["c10"], 19: ["c10"], 20: ["c14", "c4"], 21: ["c15"], 22: ["c11"], 23: ["c13", "c27"],
             24: ["c18"], 25: ["c18"], 26: ["c30"], 27: ["c26"], 28: ["c26"], 29: ["c16"], 30: ["c16"], 31: ["c17"], 32: ["c22"], 33: ["c25"], 34: ["c21"],
             35: ["c27"], 36: ["c18", "c27"], 37: ["c19"], 38: ["c8", "c21"], 39: ["narration"], 40: ["c28"], 41: ["c10"], 42: ["c14"], 43: ["c26"], 44: ["c25"], 45: ["c3"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "ground", "village-strip", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "", "", "Ding",
  "On a snowy village strip at blue hour Dinger twists himself and DINGS, the bush plane jolts and the fare tag on its door flips face-down, its price hidden"),
 (2, 1, "map-territory", "extreme-wide", "high", "alaska-map", "orbital-aerial", "map-territory", "vertical-rise", "landscape-as-subject", "pull-out", "travel", "402",
  "The view rises off the strip to the true Alaska outline full of amber village dots, then a sample row of ten where 8 of 10 have no road"),
 (3, 2, "wide-establish", "wide", "eye", "courtroom", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "build", "Seven planes",
  "Two travelers set down their duffels as seven faced airliners roll into a walnut courtroom, the last plate flips up ALASKA AIR GROUP, and the gavel freezes mid-air as the planes look up at it"),
 (4, 3, "alt-vantage", "medium", "eye", "office-1992", "eye-level-immersive", "stacked-layers", "assemble-build", "data-as-subject", "mask-wipe", "carry", "1992",
  "A 1992 page tears into a cool green-lit office where a docket stamp lands on the ATPCO cabinet, one of eight older airliners flips up an ALASKA plate, and a printer chatters daily reports"),
 (5, 5, "subject-portrait", "wide", "low", "strip-terminal", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "match-action", "travel", "Snail speed",
  "Low on the strip the Snail takes the fare tag, a gold PUBLIC window clips on, it sets off with an ETA ? flag, then the decree plate drops in 2011 and the Snail stops and hides"),
 (6, 7, "data-panel", "medium", "eye", "hangar-projector", "instrument-screen", "single-object-void", "assemble-build", "data-as-subject", "hard-cut", "build", "The simulation",
  "In the open-doored hangar a projector throws a SIMULATION slide where two blindfolded paper planes cut a ticker from $350 to $100 a dollar at a time"),
 (7, 9, "push-detail", "close", "eye", "hangar-bench", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "carried-element", "carry", "Dinger",
  "On the hangar workbench Dinger winds up beside the 3VICTORS · PRICEEYE post with its sealed envelope and dings so fast a calendar flaps HOUR HOUR HOUR"),
 (8, 10, "two-up", "medium", "eye", "hangar-bowl", "eye-level-immersive", "grid-modular", "vertical-descent", "data-as-subject", "hard-cut", "build", "The bowl",
  "Tight on one violet drop, the view pulls back to many pitchers pouring into the IRIS bowl, and the fare tag on the wall grows a violet peephole"),
 (9, 11, "wide-establish", "wide", "eye", "hangar-floor", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "carry", "The ribbon",
  "An airliner bows over its fare cut as a DAYS ribbon unrolls, Dinger dings and it snaps to HOURS, and a chalkboard sketch shows two planes that never start"),
 (10, 12, "wide-establish", "extreme-wide", "eye", "strip-board", "eye-level-immersive", "fullbleed-split", "radial-emanate", "landscape-as-subject", "hard-cut", "travel", "The daylight board",
  "On the strip a huge gold public fare board swings into daylight, airliners watch it through binoculars and one polishes them, bored, the Snail's dusty shell behind"),
 (11, 13, "push-detail", "close", "eye", "hangar-envelope", "eye-level-immersive", "single-object-void", "push-in-only", "data-as-subject", "carried-element", "carry", "The envelope",
  "The JULY 2024 envelope rips open into the ALASKA airliner's wing, an empty dotted Iris blueprint unrolls beside it marked NOT BUILT YET, a perfect-fit card pins on and an empty speech plate turns"),
 (12, 15, "subject-portrait", "medium", "low", "courtroom-gavel", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "instrument-as-subject", "hard-cut", "match", "Not proven",
  "Back in the courtroom a lawyer's quote card lands on the easel and the gavel is still raised and unstruck as a moth lands on it"),
 (13, 16, "alt-vantage", "close", "eye", "courtroom-exhibit", "eye-level-immersive", "single-object-void", "assemble-build", "data-as-subject", "match-action", "carry", "The exhibit",
  "An exhibit cart rolls the ATPCO cabinet in, a violet PRIVATE card drops into its PRIVATE slot beside an empty gold PUBLIC slot, and a filing lands on the bench"),
 (14, 18, "subject-portrait", "medium", "ground", "village-strip-end", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "match-cut", "match", "Back on the door",
  "Back on the strip the fare tag hangs on the bush plane's door half gold and half violet with a NOT PROVEN tie, the Snail asleep by the wheel, and Dinger twists and DINGS as at the open"),
]

AMBIENT = {1: "wind over snow, a far plane", 2: "high wind", 3: "a quiet courtroom", 4: "a terminal's hum, a printer", 5: "wind over snow", 6: "a projector fan",
           7: "the hangar's tick, wind through the open doors", 8: "the hangar's tick", 9: "the hangar's tick", 10: "wind over snow", 11: "the hangar's tick", 12: "a quiet courtroom",
           13: "a quiet courtroom", 14: "wind over snow, a far plane"}
CENTER = {1: "DINGER at x400 y1000 and the bush plane at x760", 2: "the Alaska outline at x540 y940", 3: "the airliners at x540 y980", 4: "the cabinet and printer at x540 y960",
          5: "the SNAIL at x540 y1080", 6: "the slide at x540 y880", 7: "DINGER at x540 y1020", 8: "the IRIS bowl at x540 y980", 9: "the airliner and ribbon at x540 y960",
          10: "the fare board at x540 y860", 11: "the envelope and contract at x540 y940", 12: "the gavel at x540 y820", 13: "the exhibit cabinet's slots at x540 y960",
          14: "the fare tag, plane and DINGER at x540 y1040"}
HERO = {
 1: ("Dinger + bush plane + fare tag + village strip", "primary Dinger 55%, secondary the plane and tag 30%, tertiary the village 15%"),
 2: ("Alaska outline + village dots", "primary the dots 50%, secondary the outline 40%, tertiary the plane 10%"),
 3: ("seven airliners + travelers + courtroom + raised gavel", "primary the airliners 50%, secondary the gavel 30%, tertiary the travelers 20%"),
 4: ("ATPCO filing cabinet + dot-matrix printer + older airliners", "primary the printer and cabinet 50%, secondary the airliners 35%, tertiary the terminal 15%"),
 5: ("Snail + mailbag + fare tag + decree plate", "primary the Snail 55%, secondary the tag 30%, tertiary the decree plate 15%"),
 6: ("projector slide + paper planes + ticker", "primary the ticker 45%, secondary the planes 40%, tertiary the projector 15%"),
 7: ("Dinger + 3Victors PriceEye post + envelope + calendar", "primary Dinger 60%, secondary the post 25%, tertiary the calendar 15%"),
 8: ("Iris bowl + pitchers + fare tag", "primary the bowl 55%, secondary the pitchers 30%, tertiary the tag 15%"),
 9: ("bowing airliner + ribbon + Dinger + chalkboard", "primary the ribbon 45%, secondary the airliner 35%, tertiary Dinger 20%"),
 10: ("public fare board + airliners with binoculars + fare tag", "primary the board 50%, secondary the airliners 40%, tertiary the tag 10%"),
 11: ("envelope + contract + dotted blueprint + ALASKA airliner", "primary the contract 40%, secondary the airliner 35%, tertiary the blueprint 25%"),
 12: ("raised gavel + quote card + easel", "primary the gavel 55%, secondary the card 30%, tertiary the easel 15%"),
 13: ("exhibit cart + ATPCO cabinet + PRIVATE and PUBLIC slots + filing", "primary the slots 55%, secondary the cabinet 30%, tertiary the filing 15%"),
 14: ("fare tag + bush plane + sleeping Snail + Dinger", "primary the tag 40%, secondary Dinger 35%, tertiary the Snail 25%"),
}
PARTS = {1: 48, 2: 40, 3: 52, 4: 46, 5: 44, 6: 42, 7: 50, 8: 44, 9: 46, 10: 48, 11: 44, 12: 40, 13: 46, 14: 50}
KICKS = (1, 21, 34)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "truckAcross", 4: "craneDown", 5: "truckAcross", 6: "dollyThrough", 7: "dollyThrough", 8: "craneDown",
          9: "truckAcross", 10: "riseWith", 11: "truckAcross", 12: "craneDown", 13: "craneDown", 14: "dollyThrough"}

PALETTE = ("Bethel winter blue hour: glacier blue #9CC3D5 horizon to dusk slate #3E5A73, a low tundra-gold #D9A441 band, drift snow #F1EEE6 shaded #B9C9D3, charcoal outlines #1E2B2A; "
           "DINGER polished chrome #C9CED3 with a runway orange #E8692A dial and twist ring; runway orange reserved for Dinger, the edge lights and the tag string; "
           "gold for the public, allowed world (fare board, decree plates, the Snail's mailbag and trail); cool violet #6E5A8F for anything private or alleged (Iris, the peephole, broken-line outlines)")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-11-30", "slug": "snail-speed", "title": "Snail Speed",
        "concept": ("A federal proposed class action filed November 4th names Alaska Air Group among seven airlines and alleges that ATPCO, the airline-owned fare database, and its subsidiary 3Victors let rivals see private prices within hours, "
                    "through a shopping-data pool called Iris and PriceEye, sold as real-time AI-powered analytics. The complaint says a cut rivals see within hours is hardly worth making. "
                    "In 1992 the Justice Department sued ATPCO and eight airlines, Alaska among them; the decrees limited what airlines learned through ATPCO to what the public could see, no faster than travel agents' systems, and per the complaint the last expired in 2011. "
                    "Airlines have watched public fares for decades; the suit ties Alaska to a July 2024 PriceEye deal signed before Iris existed; nothing is proven. "
                    "Drawn as DINGER, a chrome wind-up kitchen timer who dings hour by hour, the SNAIL who carries the old travel-agent speed limit until it expires, the throughline fare tag whose window changes from public to private, faced airliners with name plates only, a violet Iris punch bowl, a gold public fare board and a gavel that stays raised. The Snail stops when the decrees expire in 2011 and sleeps by the plane after that."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "instrument-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "cartoon-exterior-village-strip-and-hangar-blue-hour", "palette": PALETTE, "camera_strategy": "eye-level-strip-and-hangar-with-two-map-rises",
                        "light_story": "a low winter sun on the left horizon at blue hour, warm on chrome and cold on snow, a hangar bulb inside, the gold public world against violet private things",
                        "metaphor": "a wind-up timer that rings hour by hour against a snail that keeps the old travel-agent speed limit, a pooled violet punch bowl, a public gold board, and a gavel that stays raised"},
        "signature_shot": 9,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 11-29 an August late morning in green aspens with a magenta Cub line and a cream playground chute; 11-28 a warm umber drafting den with an ultramarine pen tracing tiles on a light table; "
                            "11-27 an apricot storm evening on a sedge ridge with a faced glass instrument; 11-26 celadon CT tiles under a bone lightbox. This film is winter blue hour at a Yukon-Kuskokwim village strip and inside a plank hangar, "
                            "chrome and orange against glacier blue and snow, with a round opaque metal timer hero and a spiral snail. Honest overlaps: 11-29 also had a bush plane (here it is a parked prop for the throughline tag, not a survey line); "
                            "11-19 also used faced airliners and a courtroom-adjacent evidence room (here the airliners are the seven named defendants in a walnut courtroom, and no evidence board or strings are drawn)."),
        "treatment": {"title": "Snail Speed", "summary": ad["treatment"], "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Dinger the chrome kitchen timer stands on a snowy village strip at blue hour beside a parked bush plane; at 0.3 s he twists his own knob and DINGS, hopping, the plane jolts and its hang tag swings",
                 "headline": "WHO SEES YOUR FARE?", "motion_by_s": 0.3,
                 "loopback": "Frame 1 is Dinger dinging beside the plane with a blank swinging tag; the last shot returns to the same strip with the Snail hanging the tag back on the door and Dinger dinging again."},
        "open_loop": {"plant_t": b_at(7), "pay_t": b_at(34), "plant_glow_s": 0.5, "plant_sfx": "snap", "what": "Will the gavel come down? Planted as the gavel above the bench lifts and freezes mid-air with an UNDECIDED tag while seven airliners look up at it; paid when the gavel is still raised and unstruck, its UNDECIDED tag turning to face us, a moth landing on it, under ALLEGATIONS · NOT PROVEN."},
        "open_loop_2": {"plant_t": b_at(20), "pay_t": b_at(29), "what": "What did Alaska actually sign? Planted as a sealed JULY 2024 envelope pinned shut on the 3VICTORS · PRICEEYE post beside Dinger; paid when it rips open and the contract slides into the ALASKA airliner's wing, JULY 2024 · ALASKA SIGNS PRICEEYE DEAL, with an empty Iris blueprint beside it marked NOT BUILT YET."},
        "throughline": {"object": "the fare tag", "lands_in_button": "the fare tag back on the bush plane's door, half gold and half violet with a NOT PROVEN string-tie, the old limit asleep by the wheel",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 face-down on the bush plane's door, its price hidden under a violet seal"},
                            {"at_s": b_at(13), "state": "T1 a gold PUBLIC window clipped on, only the published fare showing, carried at travel-agent speed"},
                            {"at_s": b_at(15), "state": "T2 the gold window falls off as the decree plate drops in 2011, and the tag blows toward the hangar"},
                            {"at_s": b_at(23), "state": "T3 a violet peephole with an hour-hand stamp grows on it"},
                            {"at_s": b_at(27), "state": "T4 pinned beside the public board, half gold and half violet"},
                            {"at_s": b_at(38), "state": "T5 back on the plane's door, half gold and half violet, tied with NOT PROVEN"}]},
        "reveals": [
            {"t": b_at(3), "type": "scale-pullback", "what": "the view rises off the strip to the whole Alaska outline full of village dots", "hold_s": 0.7},
            {"t": b_at(19), "type": "morph-to-chart", "what": "the SIMULATION ticker lands on $100 after a dollar-at-a-time slide from $350", "hold_s": 0.6},
            {"t": b_at(22), "type": "scale-pullback", "what": "tight on one violet drop, the view pulls back to many pitchers pouring into the IRIS bowl", "hold_s": 0.7},
            {"t": b_at(25), "type": "build-on", "what": "the DAYS ribbon snaps short to HOURS", "hold_s": 0.6},
            {"t": b_at(27), "type": "scale-pullback", "what": "from one gold fare in a binocular lens the view pulls back to a huge gold public fare board with a crowd of airliners", "hold_s": 0.7},
            {"t": b_at(36), "type": "build-on", "what": "a violet PRIVATE card drops into the exhibit cabinet's PRIVATE slot beside the empty PUBLIC slot", "hold_s": 0.6}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 0.85}, {"line": 7, "offset": 0.0, "level": 1.1},
            {"line": 9, "offset": 0.0, "level": 1.15}, {"line": 12, "offset": 0.0, "level": 0.85}, {"line": 15, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(34) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(34) + 0.5, 3), "level": 1.0},
            {"line": 16, "offset": 0.0, "level": 1.15}, {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 4, "dip_at": round(b_at(34) - 0.5, 3), "riser_at": round(b_at(35) - 1.0, 3), "silence_at": round(b_at(34) - 0.5, 3),
            "payoff_at": b_at(34), "button_pattern": "callback", "interrupt_at": b_at(21), "extra_dips": []},
    }


def build():
    starts, real = base.line_starts()
    end = starts["end"]
    words = base.load_words() if real else {}
    book = AnchorBook(words, real=real, lines=LINES)

    def at(line, anc):
        nxt = starts.get(line + 1, end)
        if isinstance(anc, tuple):
            want, nth = anc
            return book.word(line, want, nth, starts[line], nxt)
        return starts[line] + anc * (nxt - starts[line])

    def shot_for(line):
        return max(i for i, row in enumerate(S, 1) if row[1] <= line)

    beats = []
    for (bid, line, anc, sfx, subj, act, emo, ann, reaction, rehook) in B:
        sh = shot_for(line)
        shows = f"{subj} {act}" + (f", a plate reads {ann}" if ann else "")
        a = round(at(line, anc), 3)
        beats.append({
            "id": bid, "shot": sh, "at_s": a, "vo_line": line,
            "anchor": {"vo_line": line, "fraction": anc if not isinstance(anc, tuple) else 0.0, "offset": round(a - starts[line], 3)},
            "offset": round(a - starts[line], 3), "vo": LINES[line], "phrase": base._phrase(line, anc),
            "shows": shows, "sfx": sfx, "means": (ann or act).lower(), "rehook": rehook if rehook.startswith("rehook") else "",
            "draw": {"subject": subj, "action": act, "emotion": emo, "annotation": ann},
            "plate_at": PLATE_AT[bid], "claims": CLAIM_MAP[bid],
            "choreo": {"primary": shows, "reaction": reaction, "ambient": AMBIENT[S[sh - 1][0]]},
        })
    for b in beats:
        if b["id"] in KICKS:
            b["kick"] = True
    beats.sort(key=lambda b: (b["at_s"], b["id"]))
    for lo, hi in ((25, 38), (55, 72), (88, 104)):
        seen = False
        for b in beats:
            if lo <= b["at_s"] <= hi and b["rehook"]:
                if seen:
                    b["rehook"] = ""
                seen = True
    for i, b in enumerate(beats):
        nx = beats[i + 1]["at_s"] if i + 1 < len(beats) else end
        b["t"] = f"{b['at_s']:.3f}-{nx:.3f}"

    shots = []
    for idx, (sid, line, framing, scale, height, stage, pov, layout, mv, hero_t, trans, thread, title, means) in enumerate(S, 1):
        st = round(starts[line], 3)
        shots.append({
            "title": title, "vo_line": line, "framing": framing, "scale": scale, "height": height, "stage": stage,
            "pov": pov, "layout": layout, "motion_vector": mv, "hero_treatment": hero_t,
            "camera": CAMERA[sid], "transition_in": trans, "thread": thread, "stage3d": "planes",
            "centered": CENTER[sid], "means": means, "ambient": AMBIENT[sid],
            "hero": {"name": HERO[sid][0], "parts": PARTS[sid], "zones": 3, "detail_note": HERO[sid][1]},
            "id": idx, "start_s": st,
        })
    for i, s in enumerate(shots):
        nx = shots[i + 1]["start_s"] if i + 1 < len(shots) else end
        s["t"] = f"{s['start_s']:.3f}-{nx:.3f}"

    def b_at(i):
        return next(b for b in beats if b["id"] == i)["at_s"]

    ad = json.loads((OUT / "art_direction.json").read_text())
    tr = (OUT / "treatment.md").read_text().splitlines()
    board = BOARD_HEAD(b_at, end, ad, tr)
    board.update({"shots": shots, "beats": beats})
    board["throughline"]["states"].sort(key=lambda x: x["at_s"])
    order = sorted(board["beats"], key=lambda b: (b["at_s"], b["id"]))
    ids = {b["id"]: rank for rank, b in enumerate(order, 1)}
    for b in board["beats"]:
        b["key"] = b["id"]
        b["id"] = ids[b["key"]]
    board["beats"].sort(key=lambda b: b["id"])
    board["_ids"] = ids
    book.raise_if_missing("board_1130 conform")
    return board, real


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1130Ids.ts").write_text(
        "// GENERATED by scripts/board_1130.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
