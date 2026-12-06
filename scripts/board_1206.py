#!/usr/bin/env python3
"""2026-12-06 "What Reached the Soldier": the storyboard as DATA, plus its conform step.

    python3 scripts/board_1206.py gen       # write out/dispatch/storyboard.json
    python3 scripts/board_1206.py conform   # re-time every beat, shot, loop and reveal to vo_lines.json and words.json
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
LUG = "LUG, a boxy chartreuse robot mule on two short black tracks with headlamp eyes under a frosted brow, a numbered CANDIDATE bib on its hitch, an olive laminated tally tag on a zip-tie at its antenna showing one big empty '?' box"
GIZ = "GIZMO, a tall polished-chrome wheeled robot whose dish is its brow and whose two cobalt lamps are its eyes, its own CANDIDATE bib on its rear rail"
SOL = "two soldiers in white overwhites with olive packs, generic and dignified, hand-hauling a loaded pulk sled"
# key, line, anchor, sfx, subject, action, emotion, annotation (plate text), reaction, rehook
B = [
 (1, 0, 0.0, "scrape", LUG, "spins its tracks in a waist-high drift in a spruce valley, spray flying at the lens, the empty '?' tag flapping on its antenna, while " + SOL + " haul up the trail behind it", "strained", "ARMY'S 11TH AIRBORNE · ALASKA", "Lug's antenna whips back and forth", ""),
 (2, 0, W("machines"), "clunk", LUG, "lurches up over the drift lip with a hop and lands on the packed trail beside the soldiers", "determined", "MACHINES · OVER SNOW", "snow puffs off the nearest spruce", ""),
 (3, 1, 0.0, "rush", "a gust of wind", "sweeps snow across the trail as the camera trucks with the soldiers, whose boots sink shin-deep, pull free and carry on in one motion", "steady", "SOLDIERS ON FOOT", "Lug rolls alongside, matching their pace", ""),
 (4, 1, W("substantial"), "creak", "the nearer soldier's pack straps", "draw tight across the shoulders as the soldier leans into the pulk's harness, breath fogging, and keeps walking", "strained", "THE NOTICE · CAN IMPOSE SUBSTANTIAL PHYSICAL DEMANDS", "Lug's headlamp eyes soften as it waits", ""),
 (5, 2, 0.0, "flutter", "a printed notice sheet in pale steel-grey newsprint", "blows down the trail, tumbles and slaps flat against Lug's front grille in a tight insert", "surprised", "DEFENSE INNOVATION HUB · MINNESOTA", "Lug's eyes cross to read it", ""),
 (6, 2, W("division"), "page", "the printed map on the notice", "fills the frame as its own world: Alaska, Canada and the lower 48 in ink, a dotted line drawing from a Minnesota pin across Canada to an 11TH AIRBORNE pin in Alaska", "curious", "WITH THE 11TH AIRBORNE", "the Canada outline inks in as the line crosses it", ""),
 (7, 2, W("technology."), "pin", "the 11TH AIRBORNE pin on the printed map", "pops and stamps the header CALL FOR TECHNOLOGY · DECEMBER 1ST across the sheet's top", "steady", "CALL FOR TECHNOLOGY · DECEMBER 1ST", "the sheet's corner lifts in the wind", ""),
 (8, 3, 0.0, "roll", LUG + ", " + GIZ + " and a squat steel powered cargo sled with a face of rivets and one headlamp", "roll into a lineup seen from above on a high snowy trail and stop beside a trail-marker pin that matches the map pin, each wearing a CANDIDATE bib", "eager", "ROBOT MULES · SMALL GROUND ROBOTS · POWERED SLEDS", "the steel sled's headlamp blinks", ""),
 (9, 3, W("trailers"), "rumble", "a snowmobile ridden by a soldier in white gear, towing a small robotic trailer", "pulls into the end of the lineup and the rider looks back over a shoulder and nods as the trailer follows its track exactly", "steady", "TRAILERS THAT FOLLOW", "the trailer's hitch light blinks", ""),
 (10, 4, 0.0, "click", "two small mode tags", "click on side by side, SUPERVISED on Lug's rail and AUTONOMY on Gizmo's, as both roll up to the base of a charcoal instrument panel, a third REMOTE tag clicking onto the panel's rail above them", "steady", "REMOTE · SUPERVISED · AUTONOMOUS", "Gizmo's lamps blink at Lug, Lug nods back", ""),
 (11, 4, W("autonomous,"), "ratchet", "the AUTONOMY LEVEL gauge in the panel's stack", "rises to the top slot with a ratcheting climb, its bone dial needle swinging", "steady", "AUTONOMY LEVEL", "both robots look up at it", ""),
 (12, 4, W("mission"), "cascade", "the stack of gauges", "reshuffles slot by slot in a clacking cascade and a big MISSION PERFORMANCE gauge seats on top with a heavy clunk while the AUTONOMY gauge settles one slot lower, still lit", "steady", "MISSION PERFORMANCE · NOT AUTONOMY LEVEL ALONE", "both robots look up at it together", ""),
 (13, 5, 0.0, "thunk", "Lug and Gizmo", "roll up beside a broad scale under the panel, crates still strapped on, as its dashed MAY INCLUDE · PAYLOAD DELIVERED outline lights and Lug's '?' tag pulses once", "curious", "MAY INCLUDE · PAYLOAD DELIVERED", "the scale needle bounces and settles", ""),
 (14, 5, W("how"), "tap", "a big mitten", "reaches into the panel's practice trough and nudges Lug's slipping track once and Gizmo's wheel once, and each robot's own STEP-INS counter clicks 0 to 1, a thin line linking both counters to the AUTONOMY gauge", "steady", "OPERATOR INTERVENTION", "both robots roll off frame right together", "rehook: a mitten reaches into the panel and both robots' STEP-INS counters tick, the fair measure landing on each"),
 (15, 6, 0.0, "creak", "a flat two-lane plowed test course in a pale snowy lot, seen locked-off and wide under a snow-capped CAMP RIPLEY, MINNESOTA sign", "takes Lug and Gizmo entering frame left together, small, crossing on a long diagonal into depth, their tracks filling the first lane", "curious", "PLANNED · CAMP RIPLEY, MINNESOTA", "the sign swings on its chains", ""),
 (16, 6, W("relevant"), "bubble", "the first lane's track marks", "spell RELEVANT EVIDENCE in the snow as the robots pass, while the second lane stays untouched and an Alaska drift bubble, a miniature of the spruce valley in a blizzard, rises over it and hangs whole beyond a dotted line", "steady", "RELEVANT EVIDENCE · NOT A SUBSTITUTE FOR ARCTIC TESTING", "both robots look up at the bubble", ""),
 (17, 6, W("substitute,"), "swoosh", "the Alaska drift bubble", "swells until the view passes through its skin into a huge spruce valley, snow landing on the spruce, and keeps rising until the two soldiers and their pulk are specks on an empty trail", "wonder", "ALASKA", "snow streams across the valley", ""),
 (18, 7, 0.0, "flap", "the four candidates, Lug, Gizmo, the steel sled and the snowmobile with its trailer, in their CANDIDATE bibs", "roll up into a row at the trail edge and stop, a plain kraft tag fluttering on a trail stake beside them", "steady", "NOT A COMMITMENT TO PROCURE", "snow streams past the stake", ""),
 (19, 7, W("So"), "chime", "a soldier in full figure", "unstraps a crate from the soldiers' own pulk, carries it two steps and sets it on an empty trail cache with no robot attached, while the '?' on Lug's tally tag pulses, unanswered, and every candidate waits", "relieved", "WHAT REACHES THE SOLDIER", "the candidates' lamps blink together", ""),
]

PLATE_AT = {i: "on-object" for i in range(1, 40)}
PLATE_AT.update({1: "lower-third", 4: "lower-third", 7: "lower-third", 12: "lower-third", 15: "lower-third", 16: "lower-third", 18: "lower-third"})
CLAIM_MAP = {1: ["c1"], 2: ["c1", "c3"], 3: ["c4"], 4: ["c4"], 5: ["c2"], 6: ["c2", "c1"], 7: ["c2"], 8: ["c3"], 9: ["c3"], 10: ["c5"],
             11: ["c6"], 12: ["c6"], 13: ["c7"], 14: ["c7"], 15: ["c8"], 16: ["c9"], 17: ["c1"], 18: ["c10"], 19: ["narration"]}

# sid, line, framing, scale, height, stage, pov, layout, motion_vector, hero_treatment, transition, thread, title, means
S = [
 (1, 0, "wide-establish", "wide", "low", "alaska-spruce-drift", "eye-level-immersive", "centered-hero-lowerthird", "horizontal-traverse", "single-organic-hero", "", "", "The drift",
  "Open in a spruce valley drift: Lug, a chartreuse robot mule with a CANDIDATE bib, spins its tracks with an empty '?' tag on its antenna beside two soldiers hand-hauling a pulk, hops onto the trail, and the camera trucks with the soldiers under heavy packs"),
 (2, 2, "push-detail", "insert", "eye", "printed-notice", "macro-closeup", "single-object-void", "radial-emanate", "structure-as-subject", "mask-wipe", "carry", "The call",
  "A printed notice slaps onto Lug's grille in a tight insert, then its printed map fills the frame as its own world: a dotted line from the Minnesota hub pin across Canada to the 11th Airborne pin, the header stamping the call and its date"),
 (3, 3, "alt-vantage", "medium", "high", "high-spruce-trail", "orbital-aerial", "stacked-layers", "horizontal-traverse", "multiplicity-swarm", "graphic-match", "match", "The candidates",
  "The map pin becomes a trail-marker pin seen from above where the candidates line up in CANDIDATE bibs: Lug, Gizmo, a steel powered sled, and a crewed snowmobile whose rider nods as a robotic trailer follows"),
 (4, 4, "data-panel", "close", "eye", "charcoal-gauge-panel", "instrument-screen", "grid-modular", "vertical-rise", "data-as-subject", "assemble", "build", "The score",
  "The signature cutaway: mode tags click on (SUPERVISED on Lug, AUTONOMY on Gizmo, REMOTE on the rail), the AUTONOMY gauge climbs to the top slot, then the stack reshuffles and MISSION PERFORMANCE seats over it while autonomy stays lit; both robots roll up to a dashed MAY INCLUDE · PAYLOAD DELIVERED scale and each takes one nudge on its own STEP-INS counter"),
 (5, 6, "wide-establish", "extreme-wide", "eye", "minnesota-test-course", "eye-level-immersive", "centered-hero-lowerthird", "vertical-rise", "landscape-as-subject", "match-action", "carry", "Minnesota",
  "Locked off and wide on a flat two-lane plowed course in Minnesota: Lug and Gizmo cross small on a long diagonal and their tracks spell RELEVANT EVIDENCE in lane one while lane two stays untouched under a hanging Alaska drift bubble, which swells and takes the camera up into a huge spruce valley"),
 (6, 7, "two-up", "wide", "low", "alaska-trail-edge", "eye-level-immersive", "fullbleed-split", "horizontal-traverse", "multiplicity-swarm", "double-exposure", "match", "What reaches the soldier",
  "At the trail edge the four candidates wait in their bibs by a NOT A COMMITMENT TO PROCURE stake tag while a soldier carries a crate from the soldiers' own pulk to an empty trail cache, and the '?' on Lug's tag pulses, still unanswered, under WHAT REACHES THE SOLDIER"),
]

AMBIENT = {1: "wind over snow, spruce creak", 2: "wind over snow", 3: "wind over snow", 4: "a low panel hum", 5: "light wind, a quiet lot", 6: "wind over snow"}
CENTER = {1: "Lug at x540 y1020", 2: "the notice at x540 y900", 3: "the lineup at x540 y900", 4: "the gauge stack at x540 y860", 5: "the track marks at x540 y980", 6: "the trail cache at x540 y1000"}
HERO = {
 1: ("Lug + tally tag + two soldiers + pulk + spruce drift", "primary Lug 50%, secondary the soldiers 30%, tertiary the spruce drift 20%"),
 2: ("printed notice + its map with Canada + pins + header", "primary the map 50%, secondary the dotted line and pins 30%, tertiary the header 20%"),
 3: ("lineup of Lug, Gizmo, steel sled and snowmobile with rider and trailer + trail marker", "primary the lineup 60%, secondary the rider and trailer 25%, tertiary the trail marker 15%"),
 4: ("gauge stack + mode tags + Gizmo + Lug + scale + mitten + two STEP-INS counters", "primary the gauge stack 55%, secondary the two robots 25%, tertiary the counters 20%"),
 5: ("two-lane test course + track marks + Camp Ripley sign + Alaska drift bubble", "primary the two lanes 45%, secondary the bubble 35%, tertiary the sign 20%"),
 6: ("four candidates + soldier + crate + pulk + trail cache + stake tag", "primary the crate and cache 45%, secondary the waiting candidates 35%, tertiary the stake tag 20%"),
}
PARTS = {1: 46, 2: 40, 3: 46, 4: 46, 5: 42, 6: 44}
KICKS = (12,)
CAMERA = {1: "truckAcross", 2: "dollyThrough", 3: "craneDown", 4: "orbitReveal", 5: "riseWith", 6: "truckAcross"}

PALETTE = ("Cold December snow valley: cyan-steel overcast #8FB4C4, lavender snow #F1F2F7, cobalt shade #9DB0D6, spruce #1F3A33; "
           "chartreuse robot mule #B9D531 on black treads, chrome rival #C7CED6 with cobalt lamps #3D63E0, olive tally tag #6E7A3E, steel sled #8A939B, "
           "charcoal panel #2B2A27 with bone dials #E9E4D6, pale Minnesota noon #DAD7CF, vermilion criterion ink #F0552B")


def BOARD_HEAD(b_at, end, ad, tr):
    return {
        "run_date": "2026-12-06", "slug": "what-reaches-the-soldier", "title": "What Reaches the Soldier",
        "concept": ("On December 1st a Defense Department innovation hub in Minnesota, working with the Army's 11th Airborne in Alaska, posted a call for robot mules, small ground robots, powered sleds and trailers that follow a snowmobile or utility vehicle, "
                    "to haul supplies to soldiers on foot over snow. Remote, supervised and autonomous machines are all eligible, and they'll be judged on mission performance rather than autonomy level alone; "
                    "the field test is planned at Camp Ripley, Minnesota, which the notice calls relevant evidence but no substitute for Arctic testing, and nothing is being bought. "
                    "The film opens on LUG, a stubby chartreuse robot mule wearing a CANDIDATE bib, spinning its tracks in an Alaska drift beside two soldiers hand-hauling a pulk, an empty '?' tally tag flapping on its antenna; "
                    "a printed notice slaps onto Lug and its map fills the frame (the hub in Minnesota, a dotted line across Canada to the 11th Airborne, December 1st); the map pin becomes a trail marker where four candidates line up in bibs: Lug, chrome GIZMO, a steel powered sled, a crewed snowmobile whose robotic trailer follows; "
                    "on a charcoal instrument panel mode tags click on (SUPERVISED on Lug, AUTONOMY on Gizmo), AUTONOMY climbs to the top slot and the stack reshuffles so MISSION PERFORMANCE seats over it while autonomy stays lit, both robots roll up to a dashed MAY INCLUDE · PAYLOAD DELIVERED scale and each takes one nudge on its own STEP-INS counter; "
                    "on a flat two-lane Minnesota course both robots' tracks spell RELEVANT EVIDENCE in one lane while the other stays untouched under an Alaska drift bubble that swells into a huge spruce valley; "
                    "at the trail edge all four candidates wait while a soldier sets a crate from their own pulk on an empty cache and the '?' stays open under WHAT REACHES THE SOLDIER. No machine is graded, none delivers, nobody wins."),
        "derived_from": "scratch", "engine": "infographic-2.5d", "total_seconds": round(end, 2),
        "fingerprint": {"pov": "eye-level-immersive", "motion_vector": "horizontal-traverse", "hero_treatment": "single-organic-hero", "layout": "centered-hero-lowerthird",
                        "register": "naturalistic-scene", "palette": PALETTE, "camera_strategy": "track-follow",
                        "light_story": "overcast-diffuse",
                        "metaphor": "a candidate robot's blank tally tag that stays open under the criterion, never a grade, while every candidate waits"},
        "signature_shot": 3,
        "palette": PALETTE,
        "divergence_note": ("Against the last four films: 12-05 a graphite light table lit from below and a white lab bench with orange and lemon dots and an overhead photo grid, closing on a push-in where a pencil marks the hook object; 12-04 a violet diazo whiteprint and a sandstone cutaway with a map pin; "
                            "12-03 open sea under breaking cloud with an orange boat; 12-02 a lamplit oak desk with a faced desk tool. This film is outdoors at eye level in a cold cyan-steel spruce valley with a chartreuse tracked robot mule, "
                            "a chrome rival with cobalt lamps, soldiers in white overwhites, a charcoal gauge-panel cutaway and one pale Minnesota lot, and it closes on an extreme-wide rise-and-hold with no mark made on anything. "
                            "Honest overlaps: 12-01 was also a snow world (Turnagain alpenglow, pink and peach; here overcast steel blue, no pink); 11-15's Tote was a small wheeled courier robot with a screen face (Lug is tracked, boxy, headlamp-eyed, and Tote does not appear); "
                            "10-29 had a snowy depot yard (the Minnesota course is plowed flat and pale, no sheds); 12-04's one hot colour was magenta (Gizmo's lamps are cobalt, the only hot colour here is the vermilion criterion ink); 12-05 and 12-02 closed on a human hand marking or taking something (here the mitten receives a load from the soldiers' own pulk, the human is the destination, never the judge); 12-02 and 12-05 cast a faced object as the AI (here the robots are the literal subject of the call, not a metaphor)."),
        "treatment": {"title": "What Reaches the Soldier", "summary": "\n".join(tr[:7]), "judge_reasoning": tr[2] if len(tr) > 2 else ""},
        "angle": json.loads((OUT / "angle.json").read_text()),
        "claim_map": {str(k): v for k, v in CLAIM_MAP.items()},
        "hook": {"pattern": "in-medias-res", "frame1": "Lug, a chartreuse robot mule with a CANDIDATE bib, already spinning its tracks in a waist-high Alaska drift with spray flying at the lens and an empty '?' tally tag flapping on its antenna, two soldiers hand-hauling a pulk behind it, the headline burned in",
                 "headline": "ARMY'S 11TH AIRBORNE · ALASKA", "name": "11TH AIRBORNE", "motion_by_s": 0.2,
                 "loopback": "Frame 1 is Lug fighting the drift beside the soldiers with an empty '?' tag; the last shot is the same drift, wide, a soldier's mitten lifting the crate and the '?' rewritten as the criterion."},
        "open_loop": {"plant_t": round(b_at(1), 3), "pay_t": b_at(19), "plant_glow_s": 0.5, "plant_sfx": "scrape",
                      "what": "What does the Army actually score? Planted by the empty '?' tally tag flapping on Lug's antenna in frame 1; paid when a soldier sets a crate from their own pulk on the trail cache and the '?' stays open under WHAT REACHES THE SOLDIER while every candidate waits."},
        "throughline": {"object": "the '?' tally tag on Lug's antenna", "lands_in_button": "the '?' still open under the criterion WHAT REACHES THE SOLDIER, no grade",
                        "states": [
                            {"at_s": round(b_at(1), 3), "state": "T0 empty '?' flapping in the drift"},
                            {"at_s": b_at(13), "state": "T1 the '?' pulses once as both robots' crates land on PAYLOAD DELIVERED"},
                            {"at_s": b_at(19), "state": "T2 the '?' left open under WHAT REACHES THE SOLDIER as the crate reaches a soldier's hands"}]},
        "reveals": [
            {"t": b_at(12), "type": "build-on", "what": "the gauge stack reshuffles and MISSION PERFORMANCE seats over AUTONOMY, which stays lit one slot lower", "hold_s": 0.7},
            {"t": b_at(17), "type": "scale-pullback", "what": "the Alaska drift bubble swells and the camera rises until the candidates are specks in a huge spruce valley, the untested Arctic against the plowed lot", "hold_s": 0.7}],
        "tail_s": 2.0, "audio_arc": {"bed": [
            {"line": 0, "offset": 0.0, "level": 1.0}, {"line": 2, "offset": 0.0, "level": 0.9}, {"line": 4, "offset": 0.0, "level": 1.1},
            {"line": 6, "offset": 0.0, "level": 0.85}, {"line": 7, "offset": 0.0, "level": 0.9},
            {"at_s": round(b_at(19) - 0.6, 3), "level": 0.35}, {"at_s": round(b_at(19) + 0.5, 3), "level": 1.0},
            {"from_end": 0.4, "level": 0.0}],
            "ambience": "wind",
            "build_steps": 3, "dip_at": round(b_at(19) - 0.5, 3), "riser_at": round(b_at(11), 3), "silence_at": round(b_at(19) - 0.5, 3),
            "payoff_at": b_at(19), "button_pattern": "callback", "interrupt_at": b_at(14), "extra_dips": []},
    }


def main():
    for k in ("B", "PLATE_AT", "CLAIM_MAP", "S", "AMBIENT", "CENTER", "HERO", "PARTS", "KICKS", "CAMERA", "PALETTE", "BOARD_HEAD", "LINES"):
        setattr(prev, k, globals()[k])
    cmd = sys.argv[1] if len(sys.argv) > 1 else "gen"
    board, real = prev.build()
    ids = board.pop("_ids")
    (ROOT / "video-engine" / "src" / "Ep1206Ids.ts").write_text(
        "// GENERATED by scripts/board_1206.py. Authoring beat key -> storyboard beat id (time order).\nexport const IDS: Record<number, number> = "
        + json.dumps({str(k): v for k, v in sorted(ids.items())}) + ";\n")
    (OUT / "storyboard.json").write_text(json.dumps(board, indent=2) + "\n")
    print(f"{cmd}: {len(board['beats'])} beats / {len(board['shots'])} shots, {board['total_seconds']}s, "
          f"{'REAL voice timing' if real else 'ESTIMATED timing (no vo_lines.json yet)'}")


if __name__ == "__main__":
    main()
