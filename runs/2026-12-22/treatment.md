# Treatment, 2026-12-22, "The Bar for These Ears"

Winner: THE EXPLAINER, p3. Scorer totals out of 60: Explainer p3 43, Comedian p1 40, Dramatist p2 39, Enthusiast p4 35. All four red-team files were present and read.

| Pitch | Scroll-stop | Arc | Retention | Fairness | Feasibility | Freshness | Total |
|---|---|---|---|---|---|---|---|
| p1 Comedian | 8 | 6 | 6 | 7 | 7 | 6 | 40 |
| p2 Dramatist | 7 | 8 | 7 | 5 | 7 | 5 | 39 |
| p3 Explainer | 8 | 6 | 8 | 6 | 8 | 7 | 43 |
| p4 Enthusiast | 6 | 6 | 5 | 5 | 7 | 6 | 35 |

## Judge reasoning

Pitch 3 is the spine because its proof is a picture no other story could own. The minute hand unwinds about 22 minutes and the swept slice drops onto the yardstick as one inked tick. Its button ("the bar for these ears") also pays its hook word for word. That matches the showrunner note and all four red-team votes. Its weaknesses are all fixable on screen. It had the worst contract coverage, "has to stay true" assumed review was already happening at the practice (an e8 breach), its 12.6 beat was dead, and its ghost tick fell to zero.

I put p1 above p2, against the unanimous vote. The votes rewarded p2 for being contract-complete. I weigh binding-rule breaches more heavily than missing tags, because a missing tag can be added. p2's button measures CashBlock against the minutes yardstick, which is the dollars-per-minute picture the rules ban. It also ties e15 to the practice and puts c5 on the amount card. p2 still gives the film its one real moment of stakes, the amber word and the pencil slam, so that beat is grafted.

I take showrunner points 1, 2, 3, 6, 7 and 8. I depart from two:
- **Point 4, the confetti puff.** It's out. Three of four red teams said it stacks a second payoff on the slice, and the clinician's stretch already reads as modest.
- **Point 5, the ghost tick to zero.** Red teams 2, 3 and 4 are right that it misdraws e4. Not significant isn't zero, and DAX was measured per note, not in minutes a day. p4's dashed mark drifting below 22 replaces it, and e4 goes on a side card.

The contract settles point 8: all ten must_ship claims are placed below.

## Logline

Hark is a cream listening puck with two copper ear cups. He pops up behind Alaska's biggest rural health check so far and proves he's the AI part of a new cloud record system, not the system itself. The test is a wall clock's 22-minute slice inked onto a yardstick. A clinician's pencil catches his wrong word before it reaches the chart, and the Alaska mark on the same stick stays dashed.

## Hero and cast

- **Hero, Hark.** Net-new, `Hark` in `video-engine/src/lib/scribe.tsx`.
  - Design: a squat cream tabletop puck with two copper ear-trumpet cups as ears (swivel, perk, droop, flush pink), dot eyes on a mesh band, a paper-slot mouth and one pencil arm.
  - Why: the tool really is a listener that drafts. Nothing on the shelf listens to a room and writes. He isn't Dotty or Wedge, and `dedupe --hero Hark` still runs.
- **Same file:** `NoteRibbon` (a printed draft under a DRAFT watermark) and `CloudCabinet`. The cabinet is faceless on purpose so the AI stays in the scribe, and it has a dented legacy twin.
- **Net-new set:** `ExamRoomBG` in `lib/biomes.tsx`, from p4. A plain orthopedic exam room with a knee model and a window onto snow. The owner asked for a bespoke set.
- **From the shelf:**
  - Sheet (paper.tsx) for the 34 checks
  - StrikeProp for the stamp
  - Character with IdleFigure and FigureFinish for a generic clinician and a patient in a knee brace
  - FieldRadiograph for the knee X-ray
  - WallClock (rail.tsx)
  - HeightChart (grid.tsx), standing vertical, used once
  - Hand + HandPencil (hand.tsx)
  - ModelledFolder (folder.tsx) as the chart drawer
  - PendingMark (vision.tsx) and AlaskaOutline (akgeo.tsx) for the unmeasured mark
  - BrassPlate (bench.tsx)
  - objectAct and EndCredits
- **No CashBlock.**

## Grafts

| From | Timestamp | What it replaces | Word cost |
|---|---|---|---|
| p1 | 10.5 to 13.4, the sticker gag | p3's 10.4 and 12.6 scoping beats, folded into one. This also breaks the 1.8s metronome | 0 |
| p2 | 22.0 to 25.6, the amber word and the slam | p3's 26.2 he/she pen and 28.4 REVIEWED tick. The amber word becomes "HE" (e5's errors were mostly pronouns) | +3 (new line 8, line 9 rewritten from "has to stay true") |
| p4 | 34.4 to 36.8, the dashed mark drifting below 22 and back | p3's ghost tick to zero. The null arm moves to a side card | −11 (e4 clause cut from the VO) |
| p1 | 30.0, BrassPlate attribution for e6 | p3 had no e6 | 0 |
| p2 and red teams | contract annotations (c1, c2 verbatim, c5, e3, e5, e6, e15) | nothing, they're placed on existing beats | 0 |

## Merged VO

106 words, or 108 if "twenty-two" counts as two words.

1. Alaska's biggest rural health check so far comes with ears. (10) [c2, c13]
2. One point six million dollars, preliminary, to OrthoAlaska. (8) [c2]
3. It moves the practice to a cloud record system. (9) [c4]
4. The ears are an AI scribe that comes with it. (10) [c4, c7]
5. It listens to the visit and drafts the note. (9) [c4]
6. So what's that worth? (4) [one_point]
7. In a randomized trial, clinicians spent about twenty-two minutes a day less on notes. (14) [e1]
8. But another trial found AI notes occasionally wrong. (8) [e5]
9. So a clinician has to read every note before it's charted. (11) [e8]
10. But no trial tested orthopedics or Alaska. (7) [fair_counterpoint]
11. So this practice's number isn't measured yet. (7) [fair_counterpoint]
12. About twenty-two minutes. That's the bar for these ears. (9) [e1]

How each line follows from the last:
- 2 says whose check and how much, so 3 says what it buys.
- 4 names the AI part, and 5 says what it does, so 6 asks what it's worth.
- 7 answers because a trial measured it.
- 8 adds the catch (but errors), so 9 makes review the condition.
- 10 limits the scope (but), so 11 leaves the practice unmeasured, so 12 calls the number a bar.

"Preliminary" is said once, and "so far" sits on the only "biggest". Review follows the errors line and never explains the minutes. There are no colons, semicolons or dashes, and none of the banned words.

## Merged beat table

| t | VO | draw {subject, action, emotion, annotation} | sfx |
|---|---|---|---|
| 0.0 **HOOK**, open_loop plant | Alaska's biggest... so far | **Subject:** 34 paper checks stand as bars, and the tallest rockets up. **Emotion:** proud. **Annotation:** $1,606,300 · PER THE STATE'S AWARDS FILE. Headline: THE BIGGEST CHECK SO FAR HAS EARS | paper riffle, rising whoosh |
| 2.0 | comes with ears | **Subject:** two copper ear cups pop up behind the check and swivel to the lens. **Emotion:** the check flinches, Hark is curious | spring boing |
| 3.6 | one point six million... OrthoAlaska | **Subject:** the check flips edge-on to $1,606,300 · ORTHOALASKA LLC and a PRELIMINARY stamp lands (StrikeProp). A floor plate under the bars reads 34 AWARDS · $12,151,966.91. **Emotion:** Hark ducks | stamp thunk |
| 6.6 | cloud record system | **Subject:** the legacy cabinet wheezes, jams and coughs a cobweb, and its files hop into the CloudCabinet like kids off a bus. **Annotation:** LEGACY RECORDS · CLOUD. A small tag on the practice door reads NEARLY 600 STAFF · STATEWIDE · ITS OWN WORDS and is gone by 9.4 | creaky drawer, chime |
| 9.6 | AI scribe... comes with it | **Subject:** a label maker slaps an AI sticker on the whole cabinet. Within 0.8s Hark hops up, peels it off and sticks it on his own ear band. **Emotion:** smug. **Annotation:** AMBIENT SCRIBE · THE AI PART points at Hark, RECORD SYSTEM points at the cabinet | label-maker ZZT, peel |
| 12.6 | listens to the visit | **Subject:** ExamRoomBG. The patient points at the knee X-ray, and wordless bubbles drift into the ear cups, one of which swivels to the squeaky knee brace. **Annotation:** IN THE TRIAL · PATIENTS TOLD · COULD DECLINE | murmur, brace squeak |
| 15.2 | drafts the note | **Subject:** NoteRibbon prints ruled lines under the DRAFT watermark. **Emotion:** Hark beams | printer chatter |
| 17.4 open_loop spoken | So what's that worth? | **Subject:** a blank vertical HeightChart slides in. **Emotion:** Hark looks up and gulps. A 0.5s silence follows | wood clack, silence |
| 19.8 | randomized trial... | **Subject:** a WallClock over a hunched clinician typing. **Annotation:** RANDOMIZED TRIAL · WISCONSIN + ILLINOIS | loud tick |
| 22.6 → **REHOOK** lands 25.2, **kick 1** | about twenty-two minutes... | **Subject:** the minute hand unwinds about 22 minutes, and the swept slice peels off the dial and slams onto the yardstick as one inked tick. **Emotion:** the clinician stretches. **Annotation:** ABOUT 22 MIN A DAY LESS ON NOTES · 8-HOUR WORKDAY | thwip, wood thunk |
| 27.2 | But another trial... | **Subject:** the ribbon slides toward the ModelledFolder chart drawer, and one word, HE, glows amber. **Emotion:** Hark is oblivious. **Annotation:** NOTES OCCASIONALLY WRONG · UCLA TRIAL | rising hum |
| 29.8 **SNAP-ZOOM**, **kick 2** | So a clinician has to read... | **Subject:** after a 0.3s silence, Hand + HandPencil slams down an inch before the drawer, strikes HE and writes SHE. **Emotion:** Hark hides his eyes behind his pencil arm and his ears flush pink, then he peeks and offers the pencil. **Annotation:** A CLINICIAN REVIEWS EVERY NOTE, then at 31.4 a BrassPlate reading ACTIVE PHYSICIAN OVERSIGHT · NOT PASSIVE ACCEPTANCE · DR. JOHN MAFI, UCLA HEALTH INTERNIST. The tick stays lit and unchanged in the background | hush, SLAP, drawer thunk |
| 33.4 **THE TURN** | But no trial tested... | **Subject:** the camera slides down the same yardstick to a dashed PendingMark with an AlaskaOutline stamp, ALASKA · NOT YET MEASURED. A small card beside it reads LIMITED BROADBAND AND SATELLITE CAPACITY · A CHALLENGE THE STATE LISTED, and is gone by 36.0. **Emotion:** Hark squints | low hum, dotted ticks |
| 36.2 | isn't measured yet | **Subject:** the dashed mark drifts below the 22 tick and back, never above it. A side card reads ANOTHER TRIAL · ONE SCRIBE · NOT SIGNIFICANT, with one bar standing and one low bar that has a whisker (not zero). **Emotion:** ears droop, then lift | deflating whistle, ping |
| 39.4 **THE BUTTON**, open_loop pay, **kick 3** | About twenty-two... these ears | **Subject:** pull back to the frame-0 composition. Hark slides behind the tallest check with only his ears showing, cocked toward the lit 22 tick and the dashed ALASKA mark. The check shows its BIGGEST SO FAR back face with no amount | spring boing (same as 2.0) |

Credits roll from about 43.5. The longest gap between beats is 4.6s.

open_loop: {plant_t: 2.0, pay_t: 39.4, what: "what are these ears worth", asked aloud at 17.4 and paid by "the bar for these ears"}.

## Where the ten must_ship claims land

| Claim | Beat t | Spoken or drawn | String |
|---|---|---|---|
| c1 | 3.6 | drawn, verbatim | "34 AWARDS · $12,151,966.91" |
| c2 | 3.6, VO line 2 | drawn verbatim and spoken | "$1,606,300 · ORTHOALASKA LLC" |
| c4 | 6.6 to 15.2 | spoken in lines 3 to 5, drawn | LEGACY RECORDS · CLOUD · AMBIENT SCRIBE |
| c5 | 6.6 | drawn | "NEARLY 600 STAFF · STATEWIDE" (about 16s before the minutes, never in a frame with them or the amount) |
| e1 | 19.8 to 25.2 and 39.4 | spoken in lines 7 and 12, drawn | "RANDOMIZED TRIAL · WISCONSIN + ILLINOIS", "ABOUT 22 MIN A DAY LESS ON NOTES" |
| e3 | 12.6 | drawn | "PATIENTS TOLD · COULD DECLINE" |
| e5 | 27.2 | spoken in line 8, drawn | "NOTES OCCASIONALLY WRONG" |
| e6 | 31.4 | drawn, verbatim | "ACTIVE PHYSICIAN OVERSIGHT · NOT PASSIVE ACCEPTANCE" |
| e8 | 29.8 | spoken in line 9, drawn | "A CLINICIAN REVIEWS EVERY NOTE" |
| e15 | 33.4 | drawn, verbatim | "LIMITED BROADBAND AND SATELLITE CAPACITY" (on the ALASKA mark, never the practice) |

## Sight gags and signature shot

- **2.0:** the ears pop up and startle their own check.
- **6.6:** the legacy cabinet coughs a cobweb, and its files hop across like kids off a bus.
- **9.6:** the AI sticker lands on the whole cabinet, and Hark peels it off and wears it. This draws the c4 framing rule without words.
- **12.6:** an ear cup swivels to the squeaky knee brace.
- **29.8:** Hark hides behind his own pencil arm as the clinician's pencil strikes his HE.
- **36.2:** the ears droop as the dashed mark dips, then perk back up.

**Signature shot:** the wall clock's minute hand unwinds about 22 minutes, and the swept slice peels off the dial and slams onto the wooden yardstick as one inked tick.

## Open risks for the storyboard

1. "Check... comes with ears" (hook and line 1) leans toward "the money pays for a scribe". Line 4 and the sticker gag must rescope it within 10s. The sticker sits on the cabinet for 0.8s at most and is never the thumbnail frame.
2. The e3 and e5 strings are shortened forms (no "22 DECLINED", no "1 MILD SAFETY EVENT"). Run `scripts/claims_contract_check.py` on the board. If it wants the full e3 string, show "22 DECLINED" and clear it by 15.2, well before the 22-minute slice.
3. The button frame puts the check beside the yardstick. No amount may be visible at 39.4, and no dollar label may sit near the tick.
4. The rehook lands at 25.2, at the edge of the window. Check the read with `vo_length_estimate`. If the read drifts early, the 29.8 slam has to land inside 25 to 38 on its own.
5. HE and SHE must be legible at phone size, so make the amber word large. The e15 card must clear before line 11 ("this practice's number").
