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
D = "DINGER, a fat chrome wind-up kitchen timer with an orange dial face, a twist-ring belt and stubby legs"
SN = "the SNAIL, plated TRAVEL AGENT SYSTEMS, with a headset and a gold mailbag"
JETS = "generic faced airliners with name plates only, no liveries"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "ring", D, "twists his own knob and DINGS, hopping on the snowy village strip as the bush plane beside him jolts and its hang tag swings", "eager", "A VILLAGE AIRSTRIP · ALASKA", "snow puffs off the plane's wing", ""),
 (2, 0, W("fare?"), "pop", "the blank hang tag on the bush plane's door", "spins on its string in the ding's gust and settles showing a question mark", "curious", "WHO SEES YOUR FARE?", "Dinger leans in to look", ""),
 (3, 1, 0.0, "whoosh", "the view", "rises off the strip until the village is one amber dot on the true Alaska outline and ten village dots blink on across the state", "wonder", "402 COMMUNITIES · FLY YEAR-ROUND · ALASKA DOT", "the bush plane climbs out of frame", ""),
 (4, 1, W("planes"), "ping", "8 of 10 village dots", "pulse with a ring and no road line while 2 of 10 link to a short road", "steady", "82% OF ALASKA COMMUNITIES · OFF THE ROAD SYSTEM · ALASKA DOT", "the ringed dots pulse amber", ""),
 (5, 2, 0.0, "creak", "seven " + JETS, "roll into a walnut courtroom in a row, blinking at the bench", "uneasy", "FILED NOVEMBER 4TH · FEDERAL COURT · SEATTLE", "their wheels squeak on the floor", ""),
 (6, 2, W("seven"), "clank", "the last airliner to roll in", "brakes hard at the end of the row with a clank and its ALASKA AIR GROUP name plate flips up on its nose wheel", "uneasy", "7 AIRLINES NAMED", "the plate rocks on its hinge", ""),
 (7, 2, W("among"), "snap", "the gavel above the bench", "lifts and freezes mid-air with a NOT YET tag swinging off its handle", "steady", "HAGENS BERMAN · FOR 2 TRAVELERS", "the tag sways", ""),
 (8, 3, 0.0, "tear", "a 1992 wall calendar page", "tears away and the room dims to beige as a green-screen terminal hums on", "curious", "1992 · JUSTICE DEPT. SUED ATPCO AND 8 AIRLINES", "dust drifts in the lamp light", ""),
 (9, 3, W("Justice"), "stamp", "a docket stamp", "slams onto a tall ATPCO filing cabinet as eight boxy older airliners shuffle in around it", "surprised", "ATPCO · AIRLINE OWNED FARE DATABASE", "the cabinet drawers rattle", ""),
 (10, 4, 0.0, "type", "a dot-matrix printer", "chatters out a long folded printout labelled DAILY REPORT that the old airliners hunch over", "smug", "1992 · DETAILED DAILY REPORTS · PER THE DOJ CASE", "the paper folds pile up", ""),
 (11, 5, 0.0, "slide", SN, "glides in at one slow pace and tucks the bush plane's hang tag into its mailbag", "steady", "ONLY WHAT THE PUBLIC COULD SEE", "its eyestalks bob", ""),
 (12, 5, W("faster"), "flap", "a little flag on the Snail's shell", "pops up reading ETA ? as it sets off along the strip, its headset cord tangled round its shell", "steady", "1994 · NO FASTER THAN THE TRAVEL AGENTS", "the flag flutters", "rehook: the Snail sets off with the tag and an ETA ? flag pops up on its shell"),
 (13, 6, 0.0, "roll", "a wall calendar", "riffles its pages from 1994 to 2011 and the last page falls to the floor", "uneasy", "LAST DECREE EXPIRED 2011 · PER THE COMPLAINT", "the page spins as it falls", ""),
 (14, 7, 0.0, "click", "a hangar projector", "clacks on and throws a slide headed SIMULATION onto a bedsheet screen", "curious", "2017 ATPCO SLIDE · A SIMULATION · PER THE COMPLAINT", "the bedsheet ripples", ""),
 (15, 7, W("blind"), "whoosh", "two paper toy planes on the slide with a wall between them", "wear little blindfolds and turn toward the wall, unable to see each other's tags, as the Snail creeps in front of the projector and throws the hang tag's shadow across the sheet", "curious", "2017 ATPCO SLIDE · A SIMULATION · PER THE COMPLAINT", "their paper wings flex", ""),
 (16, 8, 0.0, "flip", "the SIMULATION fare ticker", "flips $350 to $349 to $348 as one paper plane cuts and the other answers", "eager", "$350 · A DOLLAR AT A TIME · DOWN TO $100", "a sweat drop flicks off the first plane", ""),
 (17, 8, W("hundred."), "thump", "the ticker", "lands on $100 and both paper planes slump against the wall", "strain", "$350 · A DOLLAR AT A TIME · DOWN TO $100", "the slide flickers", ""),
 (18, 9, 0.0, "ratchet", D, "winds his twist ring on a hangar workbench beside a post that carries a PriceEye plate and a sealed JULY 2024 envelope pinned shut", "eager", "PRICEEYE · \"REAL-TIME AI-POWERED ANALYTICS\"", "the envelope flutters on its pin", ""),
 (19, 9, W("hour"), "ding", D, "dings so fast a wall calendar flaps its pages HOUR HOUR HOUR as the camera snaps onto his grinning dial", "proud", "\"HOUR BY HOUR, NOT DAY BY DAY\"", "his sweep hand spins", "rehook: Dinger dings so fast the calendar flaps HOUR HOUR HOUR"),
 (20, 10, 0.0, "bubble", "a violet punch bowl labelled IRIS", "fills as unplated generic airliners pour pitchers into it from the edge of frame", "curious", "IRIS · POOLED SHOPPING DATA · ALLEGED", "the liquid sloshes", ""),
 (21, 10, W("private"), "hiss", "the hang tag peeking from the Snail's mailbag in a window inset", "grows a violet peephole marked PRIVATE PRICES", "uneasy", "THE SUIT TARGETS PRIVATE PRICES", "the Snail glances back at it", ""),
 (22, 11, 0.0, "swoosh", "a faced airliner", "bows as it cuts its fare and a long ribbon labelled DAYS unrolls behind it", "proud", "SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES", "the ribbon ripples", ""),
 (23, 11, W("hours"), "ding", D, "dings and the DAYS ribbon snaps short to HOURS before the bow is over, and the airliner's face falls", "surprised", "SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES", "the cut ribbon curls", ""),
 (24, 11, W("wars"), "tick", "the SIMULATION ticker in the corner", "jams at $350 with a clunk and the two paper planes drop their blindfolds and sit down behind their wall", "steady", "FEWER PRICE WARS · PER RESEARCH THE COMPLAINT CITES", "the ticker housing shivers", ""),
 (25, 12, 0.0, "swing", "a huge gold public fare board", "swings into daylight as airliners crowd in front of it with binoculars and Dinger shrugs beside it", "steady", "PUBLIC FARES · WATCHED FOR DECADES", "the board's flaps flutter", ""),
 (26, 12, W("allowed"), "squeak", "one airliner", "lowers its binoculars and polishes them, bored", "smug", "ONLY WHAT THE PUBLIC COULD SEE", "the Snail creeps past behind", ""),
 (27, 13, 0.0, "tear", "the sealed JULY 2024 envelope on the PriceEye post", "rips open and a contract slides out under the airliner plated ALASKA", "curious", "JULY 2024 · ALASKA SIGNS PRICEEYE DEAL", "the envelope flap flutters", ""),
 (28, 13, W("before"), "boing", D, "hops toward the Iris bowl but finds only a dotted violet blueprint, bonks into empty air and rubs his dial", "oops", "BEFORE IRIS EXISTED · PER THE COMPLAINT", "the blueprint lines wobble", ""),
 (29, 14, 0.0, "clip", "a quote card", "pins onto the contract", "steady", "\"A PERFECT FIT\" · ALASKA AIRLINES, 2024", "the card swings on its pin", ""),
 (30, 14, W("publicly"), "fade", "an empty speech plate beside the airliner plated ALASKA", "hangs blank while the airliner's face stays neutral", "steady", "ALASKA · NO PUBLIC COMMENT · PER PRESS REPORTS", "the plate turns slowly on its string", ""),
 (31, 15, 0.0, "knock", "the courtroom easel", "rocks and skids as a lawyer's quote card lands on it", "steady", "\"BASICALLY ELIMINATING INDEPENDENT COMPETITION\" · PLAINTIFFS' LAWYER", "the easel wobbles", ""),
 (32, 15, W("proven"), "chime", "the gavel above the bench", "is still raised and unstruck, its NOT YET tag turning to face us as a moth lands on its head", "steady", "ALLEGATIONS · NOT PROVEN", "the moth's wings flick", "rehook: the gavel is still raised, unstruck, a moth landing on it"),
 (33, 16, 0.0, "rush", "the view", "pulls out to the true Alaska outline where the Snail's gold DAY BY DAY trail creeps toward Bethel and Dinger's orange HOUR BY HOUR speed lines streak across above it", "wonder", "THE SUIT TARGETS PRIVATE PRICES", "snow haze drifts over the map", ""),
 (34, 16, W("fast"), "clank", D, "opens his back panel to show spinning gold gears beside a gold PUBLIC slot and a violet PRIVATE slot", "curious", "SEEN IN HOURS · HARDLY WORTH MAKING · THE COMPLAINT ALLEGES", "the gears turn", ""),
 (35, 17, 0.0, "slide", "a court filing", "slides onto the bench beside the raised gavel", "steady", "SEEKS TRIPLE DAMAGES · A COURT ORDER", "the gavel's tag sways", ""),
 (36, 18, 0.0, "step", SN, "finally glides onto the Bethel strip and hangs the tag back on the bush plane's door, its ETA flag flipping to HERE", "proud", "1994 · NO FASTER THAN THE TRAVEL AGENTS", "the tag swings with its question mark", ""),
 (37, 18, W("travel"), "ding", D, "twists his knob and DINGS, the bush plane jolts and the tag spins like the opening", "eager", "WHO SEES YOUR FARE?", "snow puffs off the wing", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 60)}
PLATE_AT.update({1: "lower-third", 3: "lower-third", 5: "lower-third", 8: "lower-third", 14: "lower-third", 25: "lower-third", 33: "lower-third"})
CLAIM_MAP = {1: ["narration"], 2: ["narration"], 3: ["c24"], 4: ["c23"], 5: ["c1"], 6: ["c3"], 7: ["c2", "c21"], 8: ["c6"], 9: ["c5"], 10: ["c28"],
             11: ["c7"], 12: ["c29"], 13: ["c8"], 14: ["c9"], 15: ["c9"], 16: ["c10"], 17: ["c10"], 18: ["c14"], 19: ["c15"], 20: ["c11"], 21: ["c27"],
             22: ["c18"], 23: ["c18"], 24: ["c30"], 25: ["c26"], 26: ["c7"], 27: ["c16"], 28: ["c16"], 29: ["c17"], 30: ["c22"], 31: ["c25"], 32: ["c21"],
             33: ["c27"], 34: ["c18"], 35: ["c19"], 36: ["c29"], 37: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "subject-portrait", "medium", "ground", "bethel-strip", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "", "", "Ding",
  "On a snowy village strip at blue hour Dinger twists himself and DINGS, the bush plane jolts and its blank hang tag spins to a question mark"),
 (2, 1, "map-territory", "extreme-wide", "high", "alaska-map", "orbital-aerial", "map-territory", "vertical-rise", "landscape-as-subject", "pull-out", "travel", "402",
  "The view rises off the strip to the true Alaska outline where ten village dots blink on and 8 of 10 pulse with no road line"),
 (3, 2, "wide-establish", "wide", "eye", "courtroom", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "hard-cut", "build", "Seven planes",
  "Seven generic faced airliners roll into a walnut courtroom, the last plate flips up ALASKA AIR GROUP, and the gavel lifts and freezes with a NOT YET tag"),
 (4, 3, "alt-vantage", "medium", "eye", "office-1992", "eye-level-immersive", "stacked-layers", "assemble-build", "data-as-subject", "mask-wipe", "carry", "1992",
  "A 1992 calendar page tears into a beige office where a docket stamp lands on the ATPCO cabinet and a dot-matrix printer chatters out daily reports for older airliners"),
 (5, 5, "subject-portrait", "wide", "low", "bethel-strip-snail", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "match-action", "travel", "Snail speed",
  "Low on the strip the Snail tucks the hang tag into its mailbag and sets off with an ETA ? flag, and a wall calendar riffles from 1994 to 2011"),
 (6, 7, "data-panel", "medium", "eye", "hangar-projector", "instrument-screen", "single-object-void", "assemble-build", "data-as-subject", "hard-cut", "build", "The simulation",
  "In the hangar a projector throws a SIMULATION slide where two blindfolded paper planes cut a ticker from $350 to $100 a dollar at a time"),
 (7, 9, "push-detail", "close", "eye", "hangar-bench", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "carried-element", "carry", "Dinger",
  "On the hangar workbench Dinger winds up beside the PriceEye post with its sealed envelope and dings so fast a calendar flaps HOUR HOUR HOUR"),
 (8, 10, "two-up", "medium", "eye", "hangar-bowl", "eye-level-immersive", "grid-modular", "vertical-descent", "data-as-subject", "hard-cut", "build", "The bowl",
  "A violet IRIS punch bowl fills as unplated airliners pour pitchers in, and the Snail's tag grows a PRIVATE PRICES peephole"),
 (9, 11, "wide-establish", "wide", "eye", "hangar-floor", "eye-level-immersive", "stacked-layers", "horizontal-traverse", "structure-as-subject", "whip-pan", "carry", "The ribbon",
  "An airliner bows over its fare cut as a DAYS ribbon unrolls, Dinger dings and it snaps to HOURS, and the corner ticker stalls at $350"),
 (10, 12, "wide-establish", "extreme-wide", "eye", "strip-board", "eye-level-immersive", "fullbleed-split", "radial-emanate", "landscape-as-subject", "hard-cut", "travel", "The daylight board",
  "On the strip a huge gold public fare board swings into daylight, airliners watch it through binoculars and one polishes them, bored"),
 (11, 13, "push-detail", "close", "eye", "hangar-envelope", "eye-level-immersive", "single-object-void", "push-in-only", "data-as-subject", "carried-element", "carry", "The envelope",
  "The JULY 2024 envelope rips open under the ALASKA airliner, Dinger bonks into the dotted Iris blueprint, a perfect-fit card pins on and an empty speech plate hangs"),
 (12, 15, "subject-portrait", "medium", "low", "courtroom-gavel", "eye-level-immersive", "centered-hero-lowerthird", "vertical-descent", "instrument-as-subject", "hard-cut", "match", "Not proven",
  "Back in the courtroom a lawyer's quote card slaps onto the easel and the gavel is still raised and unstruck as a moth lands on it"),
 (13, 16, "map-territory", "extreme-wide", "high", "alaska-race", "orbital-aerial", "map-territory", "horizontal-traverse", "multiplicity-swarm", "graphic-match", "match", "The race",
  "Over the true Alaska outline the Snail's gold trail creeps and Dinger's orange speed lines streak toward Bethel, then Dinger opens his back panel on two slots, PUBLIC and PRIVATE"),
 (14, 17, "push-detail", "medium", "eye", "courtroom-bench", "eye-level-immersive", "single-object-void", "assemble-build", "data-as-subject", "hard-cut", "carry", "The filing",
  "A filing slides onto the bench under the raised gavel"),
 (15, 18, "subject-portrait", "medium", "ground", "bethel-strip-end", "eye-level-immersive", "centered-hero-lowerthird", "push-in-only", "instrument-as-subject", "match-cut", "match", "Delivered",
  "Back on the strip the Snail hangs the tag on the bush plane's door, its flag flipping to HERE, and Dinger twists and DINGS as at the open"),
]

AMBIENT = {1: "wind over snow, a far plane", 2: "high wind", 3: "a quiet courtroom", 4: "a terminal's hum, a printer", 5: "wind over snow", 6: "a projector fan",
           7: "the hangar's tick, wind on the roof", 8: "the hangar's tick", 9: "the hangar's tick", 10: "wind over snow", 11: "the hangar's tick", 12: "a quiet courtroom",
           13: "high wind", 14: "a quiet courtroom", 15: "wind over snow, a far plane"}
CENTER = {1: "DINGER at x400 y1000 and the bush plane at x760", 2: "the Alaska outline at x540 y940", 3: "the airliners at x540 y980", 4: "the cabinet and printer at x540 y960",
          5: "the SNAIL at x540 y1080", 6: "the slide at x540 y880", 7: "DINGER at x540 y1020", 8: "the IRIS bowl at x540 y980", 9: "the airliner and ribbon at x540 y960",
          10: "the fare board at x540 y860", 11: "the envelope and contract at x540 y940", 12: "the gavel at x540 y820", 13: "the two trails at x540 y940",
          14: "the filing at x540 y1000", 15: "the SNAIL, plane and DINGER at x540 y1040"}
HERO = {
 1: ("Dinger + bush plane + hang tag + village strip", "primary Dinger 55%, secondary the plane and tag 30%, tertiary the village 15%"),
 2: ("Alaska outline + village dots", "primary the dots 50%, secondary the outline 40%, tertiary the plane 10%"),
 3: ("seven airliners + courtroom + raised gavel", "primary the airliners 50%, secondary the gavel 30%, tertiary the bench 20%"),
 4: ("ATPCO filing cabinet + dot-matrix printer + printer + older airliners", "primary the printer and cabinet 50%, secondary the airliners 35%, tertiary the terminal 15%"),
 5: ("Snail + mailbag + hang tag + strip", "primary the Snail 60%, secondary the tag 25%, tertiary the calendar 15%"),
 6: ("projector slide + paper planes + ticker", "primary the ticker 45%, secondary the planes 40%, tertiary the projector 15%"),
 7: ("Dinger + PriceEye post + envelope + calendar", "primary Dinger 60%, secondary the post 25%, tertiary the calendar 15%"),
 8: ("Iris bowl + pitchers + tag inset", "primary the bowl 55%, secondary the pitchers 30%, tertiary the tag 15%"),
 9: ("bowing airliner + ribbon + Dinger + ticker", "primary the ribbon 45%, secondary the airliner 35%, tertiary Dinger 20%"),
 10: ("public fare board + airliners with binoculars", "primary the board 50%, secondary the airliners 40%, tertiary Dinger 10%"),
 11: ("envelope + contract + dotted blueprint + Dinger", "primary the contract 40%, secondary Dinger 35%, tertiary the blueprint 25%"),
 12: ("raised gavel + quote card + bench", "primary the gavel 55%, secondary the card 30%, tertiary the bench 15%"),
 13: ("Alaska outline + two trails + Dinger's back panel", "primary the trails 50%, secondary the panel 35%, tertiary the map 15%"),
 14: ("filing + bench + gavel", "primary the filing 50%, secondary the gavel 35%, tertiary the bench 15%"),
 15: ("Snail + bush plane + tag + Dinger", "primary the tag 40%, secondary the Snail 35%, tertiary Dinger 25%"),
}
PARTS = {1: 48, 2: 40, 3: 52, 4: 46, 5: 44, 6: 42, 7: 50, 8: 44, 9: 46, 10: 48, 11: 44, 12: 40, 13: 46, 14: 34, 15: 50}
KICKS = (1, 19, 32)
CAMERA = {1: "dollyThrough", 2: "riseWith", 3: "truckAcross", 4: "craneDown", 5: "truckAcross", 6: "dollyThrough", 7: "dollyThrough", 8: "craneDown",
          9: "truckAcross", 10: "riseWith", 11: "dollyThrough", 12: "craneDown", 13: "truckAcross", 14: "dollyThrough", 15: "dollyThrough"}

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
                    "Drawn as DINGER, a chrome wind-up kitchen timer who dings hour by hour, the SNAIL who carries the old travel-agent speed limit and the throughline hang tag, faced airliners with name plates only, a violet Iris punch bowl, a gold public fare board and a gavel that stays raised."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "instrument-as-subject", "layout": "centered-hero-lowerthird",
                        "register": "cartoon-exterior-village-strip-and-hangar-blue-hour", "palette": PALETTE, "camera_strategy": "eye-level-strip-and-hangar-with-two-map-rises",
                        "light_story": "a low winter sun on the left horizon at blue hour, warm on chrome and cold on snow, a hangar bulb inside, the gold public world against violet private things",
                        "metaphor": "a wind-up timer that rings hour by hour against a snail that keeps the old travel-agent speed limit, a pooled violet punch bowl, a public gold board, and a gavel that stays raised"},
        "signature_shot": 13,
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
        "open_loop": {"plant_t": b_at(7), "pay_t": b_at(32), "plant_glow_s": 0.5, "plant_sfx": "snap", "what": "Will the gavel come down? Planted as the gavel above the bench lifts and freezes mid-air with a NOT YET tag while seven airliners wait; paid when the gavel is still raised and unstruck, a moth landing on it, under ALLEGATIONS · NOT PROVEN."},
        "open_loop_2": {"plant_t": b_at(12), "pay_t": b_at(36), "what": "When will the Snail deliver the tag? Planted as the Snail tucks the bush plane's hang tag into its mailbag and an ETA ? flag pops up on its shell as it sets off at travel-agent speed; paid when the Snail finally glides onto the Bethel strip and hangs the tag back on the plane's door, its flag flipping to HERE."},
        "throughline": {"object": "the bush plane's hang tag", "lands_in_button": "the tag hung back on the bush plane's door by the Snail, swinging with its question mark as Dinger dings",
                        "states": [
                            {"at_s": b_at(2), "state": "T0 blank on the bush plane's door, spun to a question mark by the ding"},
                            {"at_s": b_at(11), "state": "T1 tucked in the Snail's mailbag at travel-agent speed"},
                            {"at_s": b_at(15), "state": "T1b its shadow thrown big across the SIMULATION bedsheet as the Snail creeps in front of the projector"},
                            {"at_s": b_at(21), "state": "T2 a violet PRIVATE PRICES peephole grown on it"},
                            {"at_s": b_at(26), "state": "T3 carried past the public board in daylight as the Snail creeps by"},
                            {"at_s": b_at(36), "state": "T4 hung back on the plane's door with its question mark"}]},
        "reveals": [
            {"t": b_at(3), "type": "scale-pullback", "what": "the view rises off the strip to the whole Alaska outline with ten village dots", "hold_s": 0.7},
            {"t": b_at(17), "type": "morph-to-chart", "what": "the SIMULATION ticker lands on $100 after a dollar-at-a-time slide from $350", "hold_s": 0.6},
            {"t": b_at(20), "type": "build-on", "what": "the IRIS bowl fills as pitchers pour in", "hold_s": 0.6},
            {"t": b_at(25), "type": "scale-pullback", "what": "the camera rises to a huge gold public fare board in daylight with airliners crowded before it", "hold_s": 0.7},
            {"t": b_at(33), "type": "scale-pullback", "what": "the view pulls out to the Alaska outline with the gold and orange trails racing to Bethel", "hold_s": 0.8}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 3, "offset": 0.0, "level": 0.85}, {"line": 7, "offset": 0.0, "level": 1.1},
            {"line": 9, "offset": 0.0, "level": 1.15}, {"line": 12, "offset": 0.0, "level": 0.85}, {"line": 15, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(32) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(32) + 0.5, 3), "level": 1.0},
            {"line": 16, "offset": 0.0, "level": 1.15}, {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 4, "dip_at": round(b_at(32) - 0.5, 3), "riser_at": round(b_at(33) - 1.0, 3), "silence_at": round(b_at(32) - 0.5, 3),
            "payoff_at": b_at(32), "button_pattern": "callback", "interrupt_at": b_at(19), "extra_dips": []},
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
