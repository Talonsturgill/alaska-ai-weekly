# THE DISPATCH STANDARD

**Read this BEFORE you build a frame. Not after the panel finds it.**

This file exists because the run was relying on rounds of review to reach the bar instead
of authoring to the bar in the first place (owner, 2026-08-05: *"it seems like the video
should just be way better before it ever gets to the judges, we're relying on so many
rounds of improvements and it's masking the fact that whoever is creating the video just
needs to be upgraded based on everything that the judges have been saying"*).

Everything below is a defect that a judge actually found, in a real round, with a
measurement. None of it is theory. If you build to this list, the first cut arrives at
roughly the score the fifth cut used to, and the panel gets to spend its attention on the
things that are genuinely a matter of taste.

**The rule for this file: every time the panel finds something that was knowable in
advance, it comes back here.** A finding that recurs across runs is a failure of this
document, not of the judge.

---

## 0. The two questions to ask before building any shot

1. **What moves, continuously, for the whole time this shot is on screen?** Not "what
   event happens" — what is never still. Shots hold for 6 to 11 seconds. An event at the
   top and an event at the bottom leaves a dead middle, and dead middles are where every
   retention note comes from.
2. **What is the one thing a viewer is meant to look at, and is it the best-finished
   thing in the frame?** The recurring illustration note is never "this is badly drawn."
   It is always "the hero reads plainer than the props around it."

---

## 1. Props and hands (illustration craft, weight 0.16 — the heaviest axis)

- **Every prop a character holds must be parented to a documented hand anchor.** Do not
  place a prop near a hand and eyeball it. The rig's poses publish their anchors; use them.
  `carry` puts the fist at `(X + 120*S*facing, Y - 190*S)` for a figure at
  `translate(X,Y) scale(S)`.
- **A holdable prop's transform origin is its GRIP POINT**, not its centre of mass. If the
  origin is the middle of the object, "put it in the hand" becomes a rotation problem you
  have to solve by eye every time, and you will get it wrong. `DripTorch` is the worked
  example.
- **Draw the prop after the figure and close fingers over it** in the figure's own skin
  tone, with a contact/AO tick where the fist meets the handle. A hand behind a handle
  reads as a hand near a handle.
- **Everything resting on the ground gets a contact shadow.** Boots, posts, dropped tools,
  machines, card stacks. The single most repeated craft finding in this film's history is
  an object with no AO pool while three objects beside it have one. If it touches ground,
  it casts.
- **Nothing floats.** If a sign, card or plate is in the air, either a hand holds it or a
  stake holds it. "It fades in" is not support.
- **Finish parity.** Do not put a flat single-fill surface in a frame with a gradient-lit,
  ink-outlined, rivet-detailed one. That includes hands, boots, treelines and map fills.
  On small forms (a 15px palm) a bounding-box gradient spans too few pixels to read — use a
  core-shade crescent and a cast tick instead.

## 2. Motion (weight 0.12)

- **Every held figure needs idle life**: a breath cycle and a lateral weight shift, phase
  offset per figure so two people in a frame are never in lockstep.
- **Every held PROP gets the same, for free: wrap it in `<HeldProp>`** (`lib/heldidle.tsx`,
  machine pass 2026-10-15, after five straight films had a panel name a held prop frozen). Give
  it the prop's pivot, rough size, a `kind` ('rest' on a surface, 'hang' for a plate or sign,
  'float' for a token or card) and a per-prop `seed`, and wrap the label the prop carries with it.
  It adds a continuous rock, irregular settle nudges and a soft light pass on the prop's own
  silhouette (2.8 to 6.2 percent median change on the prop in `HeldPropLook`, 0 when bare). A whole-
  frame camera drift is not prop life: motion_registered solves it out and judges still call the
  prop frozen. `gain={0}` only where stillness is the point.
- **A held beat needs AREA in motion, so give the held thing a travelling element: `<HeldTravel>`**
  (`lib/heldidle.tsx`, machine pass 2026-10-26, after 10-22, 10-24, 10-25 and 10-26 panels all
  capped Motion on beats under 6 percent with the camera solved out, twelve strips on 10-26). The
  rock moves a prop's edges and lifts a frame about one point; a sweep of light across it, a shadow
  drifting over it, or a runner along its cord lifts a 460x320 sheet 2.5 points more
  (`python3 scripts/held_travel_look_check.py`). 'sweep' for a mid-tone or dark thing, 'shadow' for a
  pale sheet or wall, 'runner' with a `path` for a cord, wire or rail. It draws no text and never
  counts as cover over a label. `make_cut.sh` runs `held_beat_check.py --source` before the render
  and its NOTE line names each HELD beat by shot: put a HeldTravel on those, not a bigger camera move.
  Since the machine pass of 2026-11-06 that step is a GATE (`--source --gate`): a HELD strip in a
  shot that draws no HeldTravel or HeldProp fails the source gates, because nine films in a row
  shipped none and the panel named the same strips held_plan had. Two shadow HeldTravels on a
  scratch copy of Ep1106 lifted three of its held strips (2.9, 3.4, 5.1) over 6 percent. Put
  `gain={0}` on the rig where the stillness is the point. A TOKEN rig does not count (machine pass
  2026-11-11, repeat 3): a HeldTravel under strength 0.3, or any rig at a gain between 0 and 1, is
  read as no rig, because Ep1110 drew its sweeps at 0.08 to 0.16 and Ep1111 at 0.2 and both still had
  18 to 26 held strips. On a scratch Ep1111 the default strength took held_plan from 18 to 12, and a
  shadow instead of a light sweep on the S6 whiteout took it to 10. A light sweep on snow or paper
  moves nothing; use mode="shadow" there.
  WRAP THE PROP, DON'T TRACE IT (machine pass 2026-11-15, heldtravel-glare repeat 2). The standard
  said both "give it the whole frame" (11-10) and "size it to the prop" (11-14), and each run that
  followed one shipped the other's defect: frame-sized bands on 11-13, a quad over the gold plate on
  11-14, pale quads over the letterbox on 11-15. Pass the held thing as children,
  `<HeldTravel f={f} x y w h mode="sweep"><Prop /></HeldTravel>`, and the travel is masked to the
  prop's own drawn pixels; the box then only sets where the band travels, so a box too big or a wrong
  rx can't paint outside the drawing (`held_travel_look_check.py`: a box 1.9x the sheet changes 0.000
  percent of pixels outside it wrapped, 8.7 percent bare). `held_beat_check.py --source` prints a NOTE
  naming each bare-box sweep or shadow by line. For a passing shadow over a whole scene, wrap the
  scene's ground group, never an empty frame box.
- **A figure gets the same light as the props: `<FigureFinish>`** (`lib/figureidle.tsx`, machine pass
  2026-11-11, "figures plainer than props" on 11-06, 11-07, 11-10 and every round of 11-11). Wrap each
  hand-rolled figure, outside its IdleFigure, with its foot line, drawn size and ink width: a rim just
  inside the outline on the key side, a core shade on the far side and a floor shadow, clipped to
  the drawing (`python3 scripts/figure_finish_check.py`: 41 percent of the figure lit or shaded,
  nothing outside it). Match `keySide` to the scene's key light.
- **A faced OBJECT hero ACTS on its key beat, not only pulses: `objectAct`** (`lib/objectact.ts`,
  machine pass 2026-12-08: judge 2 measured the 12-08 SafeMark at 5.5 percent, "a rigid tilting
  sprite", and judge 3 asked for a reaction to the final vote). A `cues` pulse lifts and dips; it does not
  anticipate, look at what happened, lean in and settle. Give the hero at least one acting beat on
  the board (the turn of the story, usually the number it reacts to) and drive its lean, lift, scale,
  eyes and lid from `objectAct(f, cues, {toward})`, `toward` being the side the cue is on. SafeMark
  takes it as `act={{cues, toward}}`; a new faced hero wires the same fields. Stand: SafeMarkActLook.
- **A held FIGURE performs on its beats: `<IdleFigure cues>` and `<StrikeProp>`** (`lib/figureidle.tsx`,
  machine pass 2026-11-09, held-figure motion repeat 4: Motion the lowest axis on 10 of 15 cards from
  10-28 to 11-09, "held figures show no weight shift"). A light sweep on a prop clears held_plan and
  leaves the people statues. Keep the episode's own figure drawing and wrap every use in
  `<IdleFigure f x footY h seed cues={[p.b(id), ...]}>`, the cues being the beats the figure is on
  screen for: it commits to the other hip on each, five frames early so the evidence strip on the beat
  sees it, the head following late and the off arm lifting (a function child gets the pose for its
  own head and arms). A stamp, gavel, binder or door that lands goes in `<StrikeProp at>`:
  anticipation, squash on contact, one overshoot. On FigureLook the 11-09 Person moves 0.18 percent
  of the frame on its beat strips and 1.19 wrapped (`python3 scripts/figure_look_check.py`).
  `scripts/figure_rig_check.py` (a make_cut source gate) fails a component taking `skin`, or the
  art-direction hero, that draws no lib rig. Since the 2026-11-16 machine pass it also fails every
  draw of a FACED LIB CHARACTER (any lib export taking `emotion`: VoteTree, Grove, Thermometer,
  Caribou, RingedSeal ...) or a lib hero that is neither inside `<IdleFigure cues>` nor passed
  `cues=` itself; a HeldTravel sweep around it is light, not a performance. The forest family takes
  `cues` directly (a Grove ripples them across the troupe): on ForestLook the troupe moves 0.86
  percent of the frame on its beat strips as 11-16 shipped and 3.67 cued, the thermometer 0.01 and
  1.15 (`python3 scripts/forest_look_check.py`). When you build a new faced lib character, give it
  `cues` the same way (`beatPose` in lib/forest.tsx is the pattern).
- **The weight shift is applied ABOVE the feet.** Applying it at the character root slides
  the boots and their contact shadows along the ground, which reads as skating. Torso
  carries the full shift, legs about a third, boots stay planted.
- **A gesture is not a pose.** If a character points, the arm must arrive: windup below
  zero, extension, overshoot past the target, settle. An arm that is already extended in
  the first frame of its shot and holds for six seconds is a pose wearing a gesture's
  clothes, and judges have called it out every time.
- **Point at things that exist.** If the gesture lands on an object, drive the gesture from
  the same value that brings the object in.
- **No shot may go quiet.** Anything held longer than ~6s needs a continuous animation that
  spans the WHOLE hold, not one that completes in the first third and then sits.
- **The camera does not punctuate beats** (owner, 2026-10-03: "every like five seconds ... the
  screen is shaking slightly ... It's happening so frequently that it's just kind of
  overstimulating"). The 10-02 and 10-03 films kicked the whole frame, a 3 px jitter and a 2
  percent zoom punch, on every board beat: 41 jolts in a 114 s story, one every 2.8 s. An impact
  lands in the OBJECT: squash, overshoot, a star, a dust puff, the desk under it jumping. The
  whole frame kicks only on a beat the board flags `"kick": true`, at most three a film and 20 s
  apart, through `lib/camera.ts`. VO accents move bodies, never the frame, and never the grade's
  bloom. `scripts/jolt_check.py` measures the master and preflight fails a film over budget. A
  judge who asks for camera shake on an impact is asking for this defect back: answer with the
  object.

## 3. Composition and staging (weight 0.08 — historically the lowest-scoring axis)

- **The 9:16 master is the graded cut. Compose FOR it.** The square is derived by
  `crop=1080:1080:0:420`. Content outside y 420..1500 is free canvas that stages the
  vertical and never appears in the square — use it (atmosphere and ridges above, near
  foreground below). Do not build for the square band and let the rest be padding.
- **But the free canvas never fills the square's top** (machine pass 2026-11-06, every seat on
  10-31, 11-02 and 11-06). Both 11-02 and 11-06 answered "empty top third" with a throughline strip
  at y 150 to 270, which the square crops away, and the square kept a flat wall from y 420 down to
  the heroes. Stage the hero or the throughline object so its top reaches into y 420 to 690, or
  scale it up. `dead_space_check.py --plan` (a make_cut source step, from held_plan's Chrome frames)
  and preflight's required `--top-only` row fail a film whose top quarter of the square is over
  45 percent low-information, a ceiling between the faulted films (48.7 to 56.6) and the clean ones
  (38.2 to 41.2). Texture does not clear it; a subject does.
- **And the floor under the caption bar is judged too** (machine pass 2026-11-11, dead lower third
  named on 11-02, 11-05, 11-07, 11-09 and on four shots of 11-10). The square stops at y 1500, so the
  band from the caption bar's bottom (y 1472) to 1920 is seen only on the 9:16 master, which is what
  the panel watches. Give it a job: the ground the hero stands on, a desk edge, a chart sheet, the
  foot of a throughline object, varied by act. The same `dead_space_check.py --plan` step fails a film
  whose master y 1468 to 1920 is over 68 percent low-information, just above the worst film the panel
  did not fault (11-01, 66.6) of fourteen measured; 11-09 (84.8), 11-10 (70.5) and 11-11 (77.1) fail.
- **The set shows Alaska, in a thing drawn, not a word printed** (machine pass 2026-11-09). On 11-09
  every seat wrote "generic courtroom, no Alaska cue" although a plate read ALASKA COURT SYSTEM, and
  11-06 carried the axis on one map-pin beat. Put an Alaska thing in the set that stays across shots:
  a window onto a named range, the state on a map on the wall, spruce outside, a bush plane, a ferry
  schedule, the town the story happens in. `scripts/alaska_cue_check.py` (inside storyboard_check,
  Gate 0A) fails a board none of whose beats DRAWS one and advises at one shot. Never Native imagery
  as decoration; the cultural rules govern what is drawn.
- **No overlay may occlude a character silhouette.** Compute it, do not eyeball it: the
  hard hat crown sits at `1180 - 454*scale` in scene space. A card that amputates the
  hero's head held for 2.8 seconds is the kind of thing that reads as broken, not as busy.
- **No shot should be more than ~40% unmodulated empty fill.** Judges measure this with a
  low-gradient-area metric and the dead zones always coincide with the longest holds, which
  is the worst possible alignment.
- **The persistent brand mark is not exempt from staging.** Keep it off the hero, off the
  map, off information cards, and on one anchor. A mark that wanders between shots or cuts
  a coastline reads as an artifact.
- **Depth planes must stack possibly.** Ground may not have sky below it. If a background
  layer closes at a fixed y, check what is under it before the next plane starts.

## 4. Typography and on-screen strings (weight 0.06, but a blocker class)

- **Size the plate to the string, never the reverse.** Mono advance is exact
  (0.602em), so a mono string's width is arithmetic, not judgement:
  `len * size * 0.602 + letterSpacing * (len - 1)`. Minimum 14px clear on both sides.
- **Run `scripts/text_fit_check.py` BEFORE rendering.** It reads source and needs no
  frames. Read its coverage line, not just its exit code: a pass with the string you care
  about sitting in the "not measured" list is not a pass on that string.
- **Re-measure the plate every time you change the type.** Every single overflow in this
  film's history came from enlarging type to answer a legibility note without re-measuring
  the box behind it.
- **Watch descenders between stacked runs.** A 66px figure's comma descends ~14px and will
  strike a qualifier line set 24px below its baseline.
- **A mark that negates must negate the right thing.** A strike through a word cancels that
  word. If the point is an absence, strike the empty slot, not the label naming it.

## 5. Captions and audio (weight 0.10 sound, plus caption blockers)

- **Captions render through `lib/captions` (`CaptionBar`, or `captionRows` + `activeCue`), never
  an episode-local copy of the breaker.** Eight runs re-learned "caught in the / Aleutians" in
  their own copy. `scripts/caption_render_check.py` runs the lib breaker over the cues and fails
  a row or card that ends on a dangling word; re-cue or reword, never pad.
- **Caption text comes from the SCRIPT. Caption timing comes from the AUDIO. Both must
  match the DELIVERED stem.** ASR transcripts are for placing words in time and nothing
  else.
- **After any VO re-synth, every artifact that states the narration moves together**:
  `vo.wav`, `vo_lines.json`, `vo_script.txt`, `vo_script.json`, `captions.json`,
  `words.json`. Missing one of these has produced a hard blocker twice, both times because
  the caption said something the voice did not.
- **Re-align after patching audio.** A `words.json` older than the `vo.wav` it describes is
  a stale artifact that will burn wrong text on screen.
- **An ambience bed under the music is not heard** (machine pass 2026-11-06; judges wrote "thin
  ambience" on 10-31 and "no audible ambience evidence" on 11-06 over a film-long room tone).
  `audio_report.py` now writes `gap_beds` and `gap_beds_summary` into the pack: the level of every VO
  gap of 0.5 s or more, any gap that falls to digital quiet, and the ambience layers measured alone
  against the gaps. On 11-06 the room tone sat 23.2 dB under the music in the gaps, which is masked.
  Raising it inside its band does not change that; dipping the music in two or three long gaps does.
- **Never write a measurement into the evidence pack by hand.** `audio_report.json` carried
  a hand-typed claim that the VO left "one gap over 0.35s"; there were 21. It sent three
  rounds of fixes in the wrong direction. Generate it (`scripts/audio_report.py`).
- **LRA comes from genuinely quiet moments.** Raising the bed INTO gaps narrows the spread
  and does not help. If the loudness range is flat, the fix is real air, which means
  trimming VO, which is cheap: `vo_patch_lines.py` fits a shorter line inside its existing
  slot and no downstream boundary moves.

## 6. Accuracy and the ledger (weight 0.10)

- **`on_screen` records the string the film PAINTS, not the claim it supports.** If the
  film paints a chip reading `CURRICULUM`, that is the on_screen value.
- **`spoken` records what the delivered audio SAYS**, verified against the stem, not what
  the script planned.
- **`verbatim_source` takes exactly three forms and each declares itself**: a literal
  quotation opening with a quote mark and containing no added emphasis or elision; a
  structured field citation written `field: "value"`; or a labelled non-quotation that says
  so in its first words. A pointer like "same sentence as c7" is none of these.
- **Reconcile the ledger against the delivered cut before the ship step, not after.** Four
  records described a cut that no longer existed as recently as round 12.
- **An attributed subtitle must be safe to read as a quote.** If you compress a source
  sentence, either restore the clause or drop the attribution tag.

## 7. Hook (weight 0.12)

- **Something must MOVE in the first half second**, and a plate easing in does not count —
  a judge read a 0.3s scale-and-settle entrance as "a placard slide". Use a real interrupt:
  an ignition, a hard snap with overshoot, a value slamming to its stop.
- **Do not arrive fully painted.** If the composition is complete at frame 1, the first
  seconds have nothing to give.
- **Bookend it.** The strongest thing this film does is return to the opening image
  inverted. Build the open knowing what the button will do to it.

---

## The pre-render checklist

Run these before you spend twelve minutes on a render, in this order. All are cheap and
all read source or existing artifacts:

```
python3 scripts/text_fit_check.py         # plated strings fit, with coverage stated
npx tsc --noEmit -p video-engine/tsconfig.json
```

And after the render, before the panel:

```
bash   scripts/encode_deliverables.sh     # aspect + delivered-audio asserts
python3 scripts/audio_report.py           # measured, never hand-written
python3 scripts/dead_space_check.py --every 30
python3 scripts/crop_safety.py            # the derived square, mechanically
python3 scripts/build_evidence.py
```

A gate that reports zero measurements is a failure, not a pass. Every one of these prints
what it actually checked; read that line.

---

## 8. Things the 2026-08-05 panel found that were knowable in advance

Added under this file's own maintenance rule. Each one is a defect a judge actually
found on "The Net Comes First", with the measurement, and each was avoidable.

- **A scene built only out of `interpolate()` events is a slideshow.** An event that has
  finished is a still photograph, and §2's "no shot may go quiet" was read as being about
  long holds when it is really about EVERY frame. A frame-difference sweep of that film's
  first delivered cut found 76.6 percent of frames at or above 99 percent identical to the
  frame before, with a 13.5 second unbroken run. **Every scene wrapper carries a continuous
  slow push (about 1.00 to 1.10 across the shot) plus a lateral drift on an irrational
  period, and one always-running ambient layer, before any event is authored.** Measure it,
  do not eyeball it:
  `ffmpeg -i cut.mp4 -vf "scale=160:284,tblend=all_mode=difference,blackframe=amount=0:threshold=6" -f null -`
  and read the pblack values. Anything over about 60 percent means the film is mostly still.
- **A silhouette used by the absence grammar must carry the whole subject.** `lib/absence.tsx`
  strokes a path with no fill, so whatever the path omits simply is not there. A beetle's
  elytra outline, unfilled, is an egg, and that film's hook AND its signature shot were both
  built on the dashed form. Export a full silhouette (body plus head, limbs and antennae) for
  anything that will be drawn as an absence, and look at it dashed before building on it.
- **Evidence-pack filmstrip anchors are PER-RUN DATA.** `scripts/build_evidence.py`'s strip
  list still held the previous film's beat names, so two strips sampled the same shot and a
  judge correctly reported that one beat "reuses the identical still" from another. It was
  the sampler pointing twice at one scene. A run that changes the film changes those anchors
  in the same commit, and the offsets are CONTACT times, not line starts plus a guess.
- **A `Character` rig next to form-shaded props needs an explicit `ContactShadow` and
  comparable staging scale.** Three judges independently wrote that the human read flatter
  than the cabinet beside him. The rig is form-shaded internally, so the tell is not the
  shading, it is that everything around him casts and he did not.
- **A gate that rules a net-new asset a duplicate of the shelf is usually answered by moving
  its SHAPE LANGUAGE, not by arguing behaviour.** Gate 0D correctly called the first
  `NameEngine` a second `AshReader`. The differences on offer were behavioural and a viewer
  cannot see behaviour in a silhouette. Putting the machine on the opposite side of the
  film's own shape grammar fixed it and made the film better.

- **VERIFY A FIX RENDERED BEFORE YOU DEFEND IT TO A JUDGE.** This cost four panel rounds on
  2026-08-05. Three judges said the newsprint beat was frozen; the run reported it fixed
  twice, and both reports were false. The edits were string replacements written against
  source text an earlier edit had already changed, so they matched nothing and silently
  no-opped. **A no-op edit is indistinguishable from a delivered fix from the orchestrator's
  side**, and the panel is the only thing that catches it, which is the most expensive
  possible place to catch it. After any fix to a specific beat: re-render, re-cut that
  beat's strip, and LOOK at it. If the judges disagree with you about a frame, they are
  looking at the frame and you are looking at your intention.
- **"It measurably changes every frame" is not the same as "it moves".** The same beat
  measured 100 percent of frames changing while being visually static, because the change
  was dust and a sub-pixel push. The judge's arithmetic is the right test: a moving element
  should traverse a visible fraction of the frame inside the 8-frame, 0.27 second window the
  evidence pack samples. If it moves 40px in a 1080px frame, it is a rounding error to a
  viewer. Size the motion to the window it will be judged in.
- **Check what is actually on screen at the moment you are fixing.** The machine meant to
  carry that beat had opacity 0 for the first five seconds of its own shot, so the newspaper
  was the entire frame and nothing in it moved. Before animating a scene, list what is
  visible at the timecode in question.

## 9. Things the 2026-10-02 panel found that were knowable in advance

- **A plate inside a LIBRARY component sizes itself to its string, by arithmetic, like an
  episode Plate does.** The NIR reader's nameplate was a fixed 340px rect, so TRAINED ON THE
  ARCHIVE rendered as "RAINED ON THE ARCHIV" in two shots and was the round's hard blocker.
  `plateW` exists for exactly this. Any lib component that paints a caller's string (a
  nameplate, a counter label, a drum label) computes its width from the string's length.
- **One recurring sign is one component.** WHO COUNTED? appeared on three different plate
  treatments, so the loop object did not read as the same object when it paid off. Draw the
  film's question, its section title and its quote plaques with ONE sign component, and let
  the payoff flip the sign the viewer already knows.
- **A hand at hero scale is inked and form-shaded, and a pen's tip sits on the mark it
  makes.** A flat skin-colour silhouette read as clip art next to modelled brass. When a hand
  holds a pen, place it FROM the tip: compute the pinch point from where the line ends, never
  the reverse, or the pen points away from its own line.
- **A hand that acts is the lib `Hand`, driven by cues, never one hand-drawn path.** A stamp, a
  tick, a tap or a touch drawn as translate-and-squash of a single silhouette read to seat 1 on
  11-28 as "no wrist or finger articulation and no anticipation, press, recoil or settle", and
  Motion was the lowest axis on 33 of 39 cards that fortnight. `Hand` (lib/hand.tsx) puts its
  origin on the work point (tool tip or index fingertip), turns at the wrist, bends at the
  knuckles and runs the whole strike from `cues`; sync the mark to `handAction(f, cues).press`.
  `CheckHand` takes `cues` for the same rig. `python3 scripts/hand_check.py` is the measure.
- **A reader at a microscope has an eye at the eyepiece.** Derive the scope's position from
  the rig's face (feet minus about 400 times scale), and keep that offset when the same pair
  reappears at background scale.
- **A figure lands once.** A stat shown as a burst, a chip and a plate in the same frame is
  stated three times and read zero times. One hero treatment per figure, with its attribution
  riding on it.
- **A hedged figure carries its hedge every time it is drawn.** The 1878 birth year is an
  estimate (claim c6), so EST., ESTIMATED or ABOUT goes on every surface that shows it.
- **Caption cards break by sense.** One card per sentence or clause, rows split at a comma or
  before a preposition, never after an article, a possessive or a number, never inside a
  range ("600 to" / "800"), and the card holds across a sub-0.15s gap instead of blinking.
- **A set fills the frame top to bottom.** Walls run to the top edge and floors or tables to
  the bottom edge under the caption card. A wall that starts at y 380 leaves a third of the
  frame as dead space, and dead space is a whole-film ratchet.
- **Things entering a machine pass behind its front face.** Draw order is part of the story:
  stones marching into a hopper that are painted over its front read as floating.
- **A match cut shares exact geometry and a camera at rest.** The finale's ticks land on the
  growth bands of the next shot's stone because both use the same centre, scale and rotation
  (single-sourced through `otolithPoint`), and the outgoing shot returns to zoom 1 with no
  drift before the cut.
- **A label on a prop is type, and a prop drawn after it can hide it.** Round 4's only hard
  blocker was POLLOCK STONES losing its final S behind a hopper that had been moved 70 px to
  fix a different note. The geometry gates model plate against plate and the frame edge, not
  a label against art painted later. When a prop moves, probe every label within its reach.
- **A chip adds to the caption, it never repeats it.** A chip that says what the caption says
  is read twice and doubles the load over the caption band. Give the chip the source, the
  year or the figure instead (LIMITS SET EACH YEAR · PER NOAA under "set by managers").
- **The citation and the film's own read never share a frame.** The sourced comparison
  (CHECKED AGAINST MICROSCOPE AGES · BENSON ET AL. 2023) rides its own line and leaves on the
  frame the film's synthesis (OUR READ) lands, so the read is never captioned by the citation.
- **spring() is for pops and settles, not for travel.** Its ring frequency is fixed per frame,
  so with a long duration it overshot a 900 px slide by 31 percent inside a whip and read as a
  positional pop. Move things with an ease and add a small decaying settle at the end.
- **An entrance is a walk, not a fade.** A figure arriving in a shot starts off frame, its
  stride is driven by the distance it travels so the feet do not skate, it settles with a
  small overshoot, and only then gestures. A fade-in reads as a ghost.
- **A mirrored figure takes its rim from the scene's lamp.** The rig's rim and sheen were drawn
  for a key at the figure's own upper left, so `facing={-1}` put them on the side away from a
  left-hand lamp, where a judge read them as a ghosted duplicate. Since the 2026-10-02 machine
  pass the rig draws ALL its shading in world space (key at the screen's upper left, like every
  prop), so a mirrored figure needs no override; `lightWrap` is only a dimmer for a figure in
  shadow. Judge the cast against the brass on `RigLook` (`npx remotion still src/index.ts
  RigLook out.png --frame=N` from video-engine/) before a rig change reaches a film.
- **Motion the square crop cannot see did not happen on LinkedIn.** The 1:1 cut keeps y 420
  to 1500. A hero move (a bird's flight, a sign's drop) is staged inside that band, and a
  plate that would share the band waits for the move to clear.
- **Clip in the parent's space.** A transform on an element that also carries a clipPath
  transforms the clip with it: a skewed glint escaped its plate for ten frames in every
  round. Put the clip on a parent group and skew the shape inside it.
- **A promised gag is drawn or cut from the board.** A judge reads the board's action line as
  a promise. "The reader fans it with a card" was never drawn, and a disembodied hand would
  have been worse than the promise, so the line was cut and the steam was made legible.
- **A claim and its citation are one plate.** CHECKED AGAINST MICROSCOPE AGES set as three
  boxes of three widths (claim, claim, citation) was flagged by all three judges, the flow
  critic and the editor in the same round. One plate, one width, one left edge: the claim's
  lines over a smaller citation line.
- **A label holds for its own length.** A plate carrying a fact or an attribution is on screen
  at full opacity for at least its characters divided by 15 seconds, and it lands when nothing
  else is landing. The c9 qualifier and the 2023 under NEXT STEP each held about 0.9 s at 22 to
  24 px in round 4, and the editor read them as fine print hiding the honest part.
- **A held gesture still breathes.** A figure pointing for five seconds is a figure frozen for
  five seconds unless breath, a weight shift and a late head turn run under the pose. All three
  judges read the manager on CATCH LIMITS as a still image through 88 to 93 s.
- **The film's own plates use the sourced wording that blocks the wrong reading.** The machine's
  nameplate TRAINED ON THE ARCHIVE was c18's approved string, and it still let the editor read
  the 2.5 million pair archive as the training set once the archive was introduced by that
  number. Where two true figures sit near each other, the plate names the smaller one (archive
  SAMPLES) so the viewer can't merge them.

## 10. Things the 2026-10-03 panel found that were knowable in advance

- **A serif quote plate is wider than a mono one.** Fraunces at weight 900 runs about 0.68 em per
  character in caps, not the 0.56 the first QuotePlate assumed, and five quote plates overflowed
  their borders in round 1. Size a serif plate at 0.68 em plus 90 px, or measure it.
- **An impact must land inside the window it is graded in.** Filmstrips are eight frames centred on
  the beat plus its peak offset. A slam that completes in six frames before the window opens reads
  as a static plate (2 to 3 percent motion). Put the contact about 0.3 s after the beat and keep
  the settle and the object's own jolt running through the window, never a whole-frame shake
  (section 2).
- **A flip that pays a loop is mid-flip on its beat, not finished.** A 24-frame flip that started on
  the beat read as "already flipped" in the sampled window.
- **The lower third of the 9:16 is a stage, not padding.** Below the caption card (y 1475 to 1920)
  every exterior or room shot needs a near plane: a curb and kit bag, a front row of seats, a
  second belt lane, a grass ridge. An empty floor there was named in every round.
- **A light event has to change the room.** A screen-blended shaft over cream paper is invisible.
  Dim everything except the subject (about 40 percent), then draw the shaft opaque with its own
  dust, and keep the slot itself out of the dim.
- **One set and one character carry a contact sheet only so far.** The newsroom wall and the same
  front-on Walter drawing carried nine and five shots; the flow critic counts that. Vary the
  vantage (low angle on the masthead, a close-up on the screen) before adding a set.
- **A 13-second shot that carries two VO lines is two shots.** Split it at the line boundary and
  flip at least two heavy axes, rather than adding motion to one setup.
- **A sequenced plate still needs its own position.** plate_overlap_check reads geometry, not
  timing, and accepts no comment exemptions: give the second plate of a pair a different y.
- **An inset opening over a plate retires the plate first.** A cross-fade under a new inset leaves
  ghosted type for the frames they share.
- **Plates must clear y 490 and stay off y 420 and 1500.** The LinkedIn square crops
  `1080:1080:0:420`, and a push-in moves a plate toward the frame centre, so a plate that sits at
  the crop edge or inside the caption band at rest straddles it mid-push. Put full-bleed rects in
  `data-band="ok"` from the start.
- **A single-outlet story is attributed on screen as well as in the VO.** Put a PER <OUTLET> plate
  on the shot that carries each figure, and never put a proportion beside the count it divides
  (the 1.1 percent only ever pairs with the 119). Draw a proportion to true scale or don't draw it.
- **An outlet's name isn't a cadence.** Say "per the Daily News" once per figure group, not once per
  sentence, or the cadence gate counts the film as a list of attributions.
- **Mix, evidence and caption data come from the board.** Derive sfx kinds, moves and caption splits
  from `storyboard.json` before the first render, and re-run `dispatch_mix.py` after any
  `build_scenes.py` change. Editing sources during a render invalidates its provenance receipt.

## 11. Things the 2026-10-08 panel found that were knowable in advance

- **A beat's descriptive prop is a claim about the record.** "Did DeepGreen call the borough back?" and a desk phone beside MEETING SCHEDULED stated a medium (a phone call) that ADN never reported, and c15's own `requires` said to draw a chair and a calendar. The editor caught it on the first graded cut. Before drawing a prop that carries a relationship (a phone, a letter, a handshake), read the claim's `requires` for the medium.
- **The word "permit" is a claim.** FERC accepted an APPLICATION for a preliminary permit, and no permit has issued. "It's a permit to study" and a plate reading STUDY PERMIT said otherwise. Write APPLICATION FOR, or IF ISSUED, on every surface, VO and post included.
- **A banned phrase in the caption rubric binds the VO and the plates too.** "Disrupt" is on the brand's banned list and ran in the VO, a plate and the post until the editor named it. Grep the VO script, claims on_screen strings and post against `config/brand.yaml` banned phrases BEFORE synth.
- **Two parties' arguments are never drawn with one party's animal.** The fishery's case was drawn over a beluga, which is CBD's claim (c9). Put the fishery's picture on salmon, a boat and permit cards.
- **A plate must be opaque before its line is spoken.** The deadline plate was mid fade-in behind the wall clock when "Filings are due" played, so the film's most important fact was hard to read. Fade in over 6 frames at most and keep the plate above every prop in draw order.
- **A stack that arrives one folder at a time reads as one filer.** Three motions were drawn as one CBD folder first. Bring all of a group in together when the line is plural.
- **Arms leave along the way they came.** `translate(-dist)` in GripHand space moved withdrawing hands THROUGH the handle and parked 120px sleeves across the final frame. A sleeve extends along +x of its hand frame, so retreat is `translate(+dist)` and `dist` must exceed the frame.
- **A lens covers its own sheet.** The yellow ring's bottom edge ran over the sheet header in every pier shot. Set the sheet's top below lens bottom plus the ring width before placing text.
- **Caption cards.** A 180 character sentence has no two-way split under the limit, so the old splitter drew it as one four-row card at phone-unreadable size. `_cards_from_words` now splits recursively, and a card never ends on a number word or a dangling quantity.
- **Held beats under 2 percent change read as a still with a caption.** Boats, empty chairs, a phone, a pencil and the closing lens all measured under 2. Every hold needs one continuous idle cycle (a lamp sway, a boat bob, a lens bob of 3 px, a sleeve breath).

## 12. Things the 2026-10-09 panel found that were knowable in advance

- **A plate in a zoomed shot moves.** A shot that pushes in or pulls back about a point moves a plate authored at y 520 to y 440 or off the frame (the macro cell lost the front of its plate, the pilot plant and NO RESULTS plates went under the corner chip). Any shot whose zoom is over about 1.05 puts its header plates in the Frame `overlay`, which is drawn after the zoom, and the persistent corner chip lives at y 436 to 474, so no plate is authored above y 560.
- **A persistent label is part of the layout.** The PLANNED tag hung above a tank's lid sat behind the open lid ("PLANNEP"), then under a quote plate ("PLAN"), then at x under 0 ("ANNED"). Place a label above the tallest thing in its column, clear of every plate, and inside x 40 to 1040 at the zoom the shot ends on.
- **A rank badge is a result.** Jar badges 1, 3, 2 with the reticle on jar 3 drew the AI's answer for a tool the claims say is only planned. Use question marks and highlight no winner. The same goes for tick marks (an evaluation drawn as done): use empty boxes and a question mark that pops and goes.
- **Say what is planned on the object that is planned.** A solid steel tank beside a PLANNED corner chip still reads as built hardware. The tank carries its own dashed model outline wherever it stands, the governor sits in a dashed PLANNED frame, and the closing frame never shows a result (cells flicker between working and stalled with a 2030? tag).
- **A figure drawn to scale needs its denominator on screen.** The UAF wedge is 913,037 of 5,998,412 (15.2 percent). Label the rest "REST OF THE $6M", never "OTHER AWARDS" (UAF's money comes through a sibling award of the same project, not a different one).
- **The caption box is 1336 to 1472.** A label under a gauge at y 1302 vanished behind it. Check the base of every plate against 1336 after the zoom ends.
- **A pen is long.** Rotating a 150px pen by -24 degrees put its body across the header it was meant to avoid. Rotate it the other way and aim the tip from the side the text is not on.
- **Parallax is the cheapest idle life.** A constant 26 px sine drift on the yard's far layers (FrostYardDusk) lifts every held yard beat above the 1 percent stills the panel keeps naming.
- **Per-run constants cost five cuts.** dispatch_mix.DATE, its riser beat id and BED_ARC, build_evidence.MOVE_RUN_DATE, the run stamp's composition, and the sources.json the build script requires are all hand-set per run, and the mix receipt hashes the board, so any board regeneration needs dispatch_mix.py again before encode. (Machine pass 2026-10-09: the dates now come from `.run_stamp.json` via `scripts/run_stamp.py`, the riser lands on the beat nearest `audio_arc.riser_at`, BED_ARC is `audio_arc.bed` on the board or derived from `audio_arc`, and make_cut.sh runs the mix on every cut. Don't hand-edit any of them.)

## 13. Things the 2026-10-11 panel found that were knowable in advance

- A VO line patch that shortens a line leaves its slot as dead air. Patch to similar length or give the slot a picture event (the steel panel sat empty for 3.3s at 47.4s).
- Spoken and painted words must come from the claims text: "shelf prices", "federal law" and "fixed zones" were inferences the editor caught. Say "tracked in rural Alaska" and "a federal rule".
- Beats anchor to a spoken word, so a re-cut line needs its anchor words re-checked; ids must stay 1..N in time order for dispatch_mix.
- plate_overlap measures the plate `text` width, not displayLines; give overlapping plates distinct y.
- Chips and plates need to be caption scale and clear of wipes; fade plates out before a wipe starts.
- Nickel is the instrument metal, kraft is the tag; do not mix them.
- Held beats need an idle cycle (rotor blades, dotted line, plates under 1 percent change again). Plate now breathes by default.
- No verdict props: the film shows the plan beside the rule and never rules.

## 2026-10-15 additions
- A VO edit after the board exists must be followed by `board_1015.py conform`; since the 2026-10-15 machine pass that conform refuses to write when an anchor word vanished (`scripts/board_anchor.py`), so read its list and re-anchor.
- A typewriter quote card types to the forced-alignment word times, never to a fixed rate, and wraps wide enough that the last line stays inside the card.
- A mix with LRA under 6 gets a deeper VO arc before more bed lift: premix LRA 7.7 delivered 5.5 until the arc depth rose.

## 14. Things the 2026-10-17 gates found that were knowable in advance

- **Read the last two storyboards for MOTIFS, not just tags.** Gate 0B and 0D found the first board repeated 10-15's balance scale that won't tip, folding chairs, a pause and a wall calendar two days later. `storyboard_check` compares the fingerprint axes and passes a film whose objects are the same objects. Before casting, grep the last two boards' `draw.subject` for the props you plan (scale, chairs, calendar, pause) and pick a different prop for the same idea. A growth chart marked in megawatts replaced the scale, a remote replaced the chairs, a date drum replaced the calendar.
- **A fingerprint is a claim about screen time.** Declaring `pov`, `layout` and `motion` for a few shots while most of the runtime sits elsewhere is a relabel. Count the seconds each axis value covers and declare the one that dominates.
- **Declared palette roles bind the kit.** "Cyan is only the fluid" fails the moment a readout paints cyan digits. Grep the kit for the role colours before declaring "only", and recolour the kit, not the plan.
- **A dark label on a dark world is invisible.** `LEVEL 1` set in navy on a navy cutaway disappeared. Give any label that can appear in two worlds a colour prop.
- **A label can sit under a plate.** The ghost block's `100 MW` read as `MW` because a Plate covered its left half. When a held plate sits in the same band as in-scene text, put the in-scene text below the plate's bottom edge.
- **A beat of 0.3 s can't be sampled.** `build_evidence` needs about 0.6 s inside a beat for its strip, so two anchor words a third of a second apart (`reserve`, `Level`) fail the pack after a 13 minute render. Check the board for beats under 0.7 s before rendering.
- **The lower third needs a near plane in every shot.** Interior floors and snow fields were empty under y 1475 in the first frames. A ReserveBar cameo, a rug, a cable and snow drifts in the near plane filled it and gave the throughline object a reason to be on screen in shots it would otherwise miss.
- **`storyboard_check` flags a METRONOME at three gaps within 0.8 s of each other.** Remove a beat or move an anchor word, don't add one.

## 15. Things the 2026-10-18 panel and gates found that were knowable in advance

- **A metaphor object never asserts a claim on its own.** Norm (a jelly that keeps a dent and glows red where the real thing doesn't fit) was drawn pressed against all three projects, and the editor read "work the same way" and the staircase as saying FlowLine and the compressor twin flag departures. Only ANCHOR was described as alerting. Voice the shared idea as "each start from one particular thing", keep the red for the toy boot and for the one mechanism the record describes, and keep the metaphor off any figure (a price tag hangs on its own signpost, never on the hero).
- **Never write he, she or his for a named person the record doesn't gender.** The VO, plates and post said "he" for two named people on a guess. Use the surname ("Smith calls...", "Ronner said").
- **A score is never drawn.** FlowLine "grades" a video and the record gives no score, accuracy or user figure, so three filling grade bars were an invented value. Draw an unvalued chip ("YOUR VIDEO, GRADED").
- **An alert that has not happened is drawn as a design.** The trace leaving the band and a phone that rings must carry a persistent HOW IT'S DESIGNED label and a ghosted phone. A real household's alert has not been reported.
- **A lineage beat that sits next to project tiles links the person to the projects.** The 2019 class and Helena Wisniewski were cut because nothing in the record says she taught these three.
- **A plate is sized for a phone, not for the square sheet.** Judges named 26 to 30 px mono plates as small. Plates in the 9:16 master start at 34 and the sourcing plate at 38.
- **Two plates in sequence still need two different y values.** plate_overlap_check reads geometry, not timing: eighteen overlaps on first run, all sequenced pairs.
- **Beat rhythm is checked in triples.** METRONOME fires on any three consecutive gaps within 0.4 s, and moving one word anchor by a word fixes it. Check the gap list after every VO re-take, because every re-take moves every beat.
- **A shot can only start on a line start, so a 17 s line is two lines.** A 16 s cap forced two script splits (and two re-synths) before the board passed.
- **Do not touch ASSET_MANIFEST.md or ASSET_INDEX.md while a render is bundling.** render provenance hashes them and the encode failed after a 7 minute render. Register the asset before the cut starts.
- **A judge with only Read can't list a folder.** Hand the judges the exact evidence file names (out/evidence listing) in the brief. The first panel round opened no stills and no filmstrips and its Motion axis was a prior, not a measurement.

## 16. Things the 2026-10-20 panel and editor found that were knowable in advance

- **A tally drawn as a closed row of lit lamps reads unanimous.** Five lit vote lamps on a rail that ended inside the frame read 5 of 5, and c8 says never unanimous. Run the rail off both edges with dim housings past the lit ones, and never draw a total.
- **A label that hangs under a cover is clipped by the cover.** The six index tabs started under the folder's front edge, so TENANT read "ENANT" for 70 seconds. Start a tab's text past the cover edge and size the tab for its longest word (SCHEDULE).
- **A stamp lands beside a nameplate, never on it.** SUBPOENA over CROWTHER merged into one unreadable word. Put the stamp on the table front or the paper it acts on.
- **The payoff object never sits on the hero's face or its tab column.** The OCT 26 note covered an eye and three tabs. Seat it low on the cover, clear of the face and the tab stack.
- **A plate carries the hedge the voice carries.** "Developers want site control" and "can be how a state competes" are an ARGUMENT (c17), so the plates say DEVELOPERS WANT and CAN BE. "AIDEA RECEIVES" dropped "proposed", so the plate reads TO AIDEA · PROPOSED.
- **A place label states its distance from the source.** The parcel is about two miles north of Houston, so the label reads HOUSTON · ABOUT 2 MILES SOUTH and sits outside the outline.
- **Every date painted on screen takes the ordinal.** COMMENTS CLOSED AUG 19TH, OCT 14TH, OCT 26TH. A two-word sticky note (OCT / 26TH) fits the paper where one line of 56 px type does not.
- **A plate ladder is planned before the scene is authored.** plate_overlap_check accepts no sequencing, so a scene with four plates needs four y values (single-line, 26 to 32 px, 525 to 750, 60 px apart). A three-line plate at y 575 landed on the folder.
- **TTS respellings and spelled numbers are a caption problem.** "A D L two three four seven six two" and "D N R" reached the screen until `caption_fixups` mapped them (ADL 234762, DNR, 19,950, 495 million dollars). Add the map when the script is written, not after the editor.
- **A board's descriptive sfx name must be one `_BY_NAME` knows.** Unknown names fall to `tick`, so a 49-beat film reached 13 kinds against a floor of 15. Use hit, slide, page, crack, thump, knock, bell, bloop, fade, roll, swell, thunk and clink.
- **A chair that turns to face the hero turns a few degrees.** Thirty degrees read as knocked over, which a muted viewer takes as the witness not showing (c9 is future tense).
- **An aerial backdrop of repeated discs reads as polka dots.** Spruce drawn as one ellipse per clump looked like dots, so the clumps are rings of small star polygons with shadows.

## 17. Things the 2026-10-21 gates and critics found that were knowable in advance

- **A board over about 55 beats can't pass the sfx palette.** dispatch_mix wants distinct kinds equal to 30 percent of the events and the bank has 17, so 65 beats asked for 20 and failed after a 27 s mix. Plan at most 55 beats for a 120 s film, and use sfx names that map to at least 16 distinct bank kinds.
- **Every `<Plate>` carries an explicit numeric `x`.** zoom_clip_check can't measure a plate with no `x={540}` and calls that a failure, not a pass. A plate in a shot that pushes in past about 1.05 must also keep its authored left edge at or beyond 98 px (a push to 1.1 moves it toward the frame centre by 10 percent of its distance).
- **plate_overlap_check accepts no sequencing.** Give every plate in a scene its own y, 70 px apart for single lines and 120 px for two lines, even when each retires before the next lands. Plan the ladder before authoring: nine of sixteen scenes failed it on the first run.
- **Run `build_scenes.py` after every `board conform`.** episode_props.json carries the beats, and a stale one made the first S5 probe show the USGS plate ten seconds early.
- **A must_ship claim's approved string is the plate's string.** c8's TAUGHT FROM PICTURES PEOPLE COLLECT was shortened to PICTURES PEOPLE COLLECT and claims_contract_check failed it.
- **The last beat needs 0.6 s before the VO ends.** A 0.36 s beat on the final word failed build_evidence after a 14 minute render. Anchor the last beat to the word before it.
- **A caption card that ends on "an" or "old" is re-split in vo_script.json before the render**, because captions burn in. Run `caption_render_check.py` against the props before the first full render, not against the cut.
- **A person fading to a ghost outline on a subsistence coast reads as erasure.** The fair worry about fewer people on the beach is drawn as a satellite cell labelling three mounds alike while the middle one breathes unseen, with nobody in frame.
- **The community's decision is never drawn as a count.** Windows lighting one by one read as a vote tally the record can't know. Keep the windows steady before the shot opens, and let Violet's hand hovering and then settling carry the decision.
- **A network picture that converges is a claim.** Dotted guesses that snap onto the human boxes read as a working classifier. They move partway, the needle stays above zero, and the plate says ILLUSTRATIVE.
- **The panel (7.47, 7.24, 7.35, median 7.35) named these on cut 5, all knowable in advance.** (1) A baby walrus carries no tusks, so the calf rig needs a no-tusk setting and a length near 0.4x an adult's. (2) A beat that says "sit" or "settles on the flank" needs the seated pose and a contact frame, because a standing figure and a hand that only hovers read as the beat not landing. (3) A brass tally stopped mid-roll shows half-glyphs ("05 0%") and reads as a typo, so show a clean digit and shiver the housing instead. (4) The shelf's AlaskaMini is a stylised outline, so a pin or a route on it is a guess, and a route map wants the committed true-lon/lat geodata. (5) Four dark data panels in a row (S6 to S9) read as a different deck from the beach, so break the run with a warm beat or give each panel a near plane. (6) Every exterior shot needs a visible near plane in the lower third, and a pool or a map in the middle band with an empty top 40 percent is the weakest frame of the film.

## 18. Things the 2026-10-22 gates, critics and first panel found that were knowable in advance

- **Check the last three films' WORLD before choosing yours, not just their palette tags.** Gate 0B and 0D both called the first board a relabel of 10-20: a faced prop under one lamp on a dark desk with paper sheets sliding in and dashed outlines meaning "missing". Fourteen shots with ten on one table scored 4 of 10 on divergence even though every fingerprint tag differed. Pick the world from the story's own physical fact (here the title, a plumb bob a hair above the ground, so a side view of the ground itself) and let the light arc follow the argument.
- **A metaphor object is labelled on screen from its first second, and it never carries a company attribute.** Plumb is "a reader of maps". With no label the editor and the flow critic both read him as Geomorphic, which made every survey sheet beside him an assertion that the company used it (cut by c6 and c7). Never hang a company tag (KEEPS AN INTEREST) on its string, never put it inside the company's dashed ground ring, and float data sheets away from it instead of under it.
- **"One of those surveys" after "its data includes new state surveys" says the company reads that survey.** Write "what one of those surveys looks like". The same goes for the plate and the first still of the shot.
- **A spelled TTS token reaches the screen unless `caption_fixups` maps it.** "C E O" shipped on a caption in the first cut while "A I" was mapped. Map every initialism the script spells (C E O, A I driven to AI-driven) when the script is written.
- **A HangTag on a hero that travels past x 700 or under x 380 takes `atX` and `camScale`.** The metaphor tag on Plumb read METAPHO and METAP on shots 3, 5, 9 and 10 with the hero at x 850 to 910. Pass the knot's authored frame x and the shot's camera scale and the body slides inside the 54 px safe margin while the knot stays put (`tagShift` in lib/prospect.tsx, tested by tests/hangtag_clamp.ts).
- **A hovering or trembling hero is read as a camera jolt.** jolt_check registers consecutive frames and counted four jolts in the last 25 seconds, all from `tremble` jitter at about 1.9 rad per frame on a 170 px bob. Keep a hero tremble under 0.4 rad per frame and 2 px.
- **Plan the claim count before writing the VO.** vo_claims_check wants 7 claims a minute, so a 114 to 120 s film needs 14 to 16 distinct cited claims and the first draft cited 11. Split compound facts into atomic claims that are really spoken (Portland-based, airborne, the instruments) instead of padding the script.
- **A film that spells numbers adds them once.** The hook counted 45,800 on screen at 7 s and the globe at 58 s paid the same sum again. Keep the sum on the plate in the hook and let the globe be the physical comparison (more than once around), with the plate saying SURVEYS ADD, NOT ONE FLIGHT.
- **Globe geography is checked by a viewer.** Alaska and Peru on one blob of land read as wrong. Draw the Americas (a broad north, a waist, a long south with the west coast bulge) and pin Alaska on the north-west corner and Peru on the south's west coast.
- **A shot that ends on the last word of the VO needs 0.6 s inside its beat.** build_evidence refused a beat anchored on the final word after a 15 minute render. Anchor the payoff on the word before it and give the picture a tail (`tail_s`) so the one hard image holds for three seconds.
- **A caption card must not break after "line" or "most".** caption_split_after in vo_script.json, or reword. The first card of the film read "...about 45,800 line" for the whole first second.
- **Dead sky is a composition defect in a vertical frame.** The first ground world put the top 35 percent of the frame as flat gradient. Birds on two speeds, a low sun glow and cloud bands cost nothing and fill it. Strata need cracks and stones, and glow needs a soft falloff clipped to the bands, not hard translucent discs.
- **Tooling:** never `pkill -f` a name that appears in your own command line (the shell kills itself, exit 144). Scan /proc for the PIDs and exclude your own.
- **Every reviewer reads a label that a character or a camera move covers.** The 10-23 film lost four cuts to one defect class: Dotty standing over the BOROUGH LAND sign or the end of a hanging tag, a quote card over the FAA plate leaving "AA", a card wider than the frame after a push-in, a corner tag cropped mid-dive. Before the first cut, list every label in a shot and check it against the character's footprint and the camera's visible span at its highest zoom. If a label has no job in a shot, don't draw it there. `scripts/label_footprint_check.py` now measures this in Chrome before every cut (machine pass 2026-10-23).
- **A date stamped on a prop under a plate is a stray glyph.** The stamped OCT 20TH on the card sat behind the IN EFFECT bar and left a lone "0" for five seconds. Fade the prop text out when the plate that repeats it lands.
- **Don't label a gauge twice.** RainGauge draws its own 1 IN scale when labels is true, and the ruler beside it drew another, with the vane pole crossing one. Pass labels={false} when a ruler is on screen.

## 19. Things the 2026-10-24 gates, critics and first panel found that were knowable in advance

- **A running countdown is a deadline.** The 72 hour ring drained from 72 toward 43 beside crew dots and the editor read a containment deadline, which c6 forbids (72 hours is a CONDITION for attacking). Draw a condition as a static gauge with a threshold mark and a yes or no test, never a ticking number.
- **A mono string needs its plate before the render, and a colon in a clock label is a copy-rule fail.** `72:00` failed visible_copy_check in the beat label and on screen. Write `72 HR`. Check the board annotations, not just the painted text.
- **A claim's approved `on_screen` string must appear in the source as ONE literal.** c8, c10 and c19 failed claims_contract_check because the film painted the words as split plate lines. Set the claim's on_screen to the string the plate's `text` prop carries.
- **A conditional string in a plate is measured as both branches joined.** `text={f < t ? 'A' : 'B'}` failed zoom_clip at 1290 px. Use two plates at two different y values and fade one.
- **A ruler or column that runs under y 1336 loses its last label behind the caption.** The 4 FT tick and the column bases were clipped. Build any cut so its last label ends above 1300 (a 540 px column from y 760 ends at 1300 and carries 0 to 3 FT).
- **A dashed guide line through a ruler label covers it.** The one-foot line crossed `1 FT`. End the line segments 40 px short of the label.
- **A flat navy plate reads as dead space on every shot that uses it.** Tiles at 10 to 30 percent opacity were invisible, so the panel called the top 430 and bottom 500 px empty. The orbital plate carries tiles at 22 to 60 percent, contour rings and two shaded ridges, and the lower third needs a near plane.
- **Zooming into a flat gradient square is not a transition.** The fall-through frame was the weakest in the film (3.5 of 10). Stop the zoom near 4.5x and carry the fall in a mosaic of thermal tiles that the next shot dissolves out of, over about 1.5 s, not 0.5 s.
- **Bracket corners and flag notches cover letters.** CHICKEN FIRE lost its last letter under a bracket and DETECTED its D under a notch. Put a tag outside any bracket box and size a flag to its string plus 40 px.
- **An unnamed source gets no pronoun.** The VO said "she" for the Northern Arizona University scientist and the record doesn't gender them. Use "that doubt" and "it".
- **Never tie Alexander's ground to Fort Yukon, and never light a planned burn.** The CATG plan is dashed and ghosted in every glyph (the corner flame twin too), the FORT YUKON label arrives only on the plan, and the film ends on a dashed square labelled PLANNED, NOT YET LIT.
- **Two grids compare only in the same unit.** Fifty puffs against four coins was two units. Draw both as 100 slots with the filled ones from the bottom row.
- **LRA 5.9 means the bed isn't moving.** Author `audio_arc.bed` with a deep pocket under the doubt (0.14), a swell into "Deciding" and into the three roads (1.05 to 1.15) rather than relying on the derived arc.
- **The sandbox's Playwright revision moves.** remotion.config.ts now falls back to whatever chromium_headless_shell is installed under /opt/pw-browsers.
- **A hook needs an event, not only a pixel.** A square snapping on at frame 6 scored 6.5 on the hook. Add a blast ring, a one frame flash and a larger overshoot on the ignition.

## 20. Things the 2026-10-25 gates, critics and panel found that were knowable in advance

- **A recommendation is never drawn as an act.** The first board stamped ALL ZONES across the map, dropped a board on two signposts and called it "overrode both". The editor and Gate 0B read all three as enacted law. Draw RECOMMENDED with dashed hatching, carry a dashed board past the posts, and write "recommended a ban instead". A proposed number (Fairbanks 5 MW) is a dashed tick with a PROPOSED flag and the word "proposed" in the VO.
- **A faced metaphor object reacts to SIZE, never to policy.** The Plate flinched at the ban and leaned hopeful on the permit post, and Gate 0B ruled it was voting. Its face may strain, crack and look along a ruler. It never smiles at a side.
- **Cameo characters stand above y 1318.** The caption bar starts at 1336, so a figure authored at y 1390 or 1420 shows only its head. Judges named it in round 1 and again on the first cut.
- **plate_overlap_check wants a unique y per plate per scene, even when plates retire in turn.** Fourteen overlaps on the first run, all sequenced pairs. Plan the ladder (560, 640, 720, 800 for single lines, 700 for a two-line plate) before authoring.
- **In-scene text under a transform trips text_fit.** `translate(540,920) rotate(-8)` with `x={0}` was measured at absolute x 0. Put the absolute x on the text and rotate the element about its own centre.
- **label_footprint flags labels outside the camera span.** A camera that drifts to fx 640 at z 1.04 cuts a label at x 0. Keep drifting cameras symmetric about x 540, and show a cart's own label only while the cart is wholly in frame.
- **A sign with a face has the face above the lettering.** The mouth at the lettering line read as a strike through DATA CENTER in every judge's notes (fixed by moving the eyes and mouth up 24 px).
- **A hand-cart for anything that moves along the boardwalk.** "Is carried" with no carrier is an implied off-screen person.
- **The 38-towers picture needs a skyline, not a ribbon.** A single stack of 38 at the end of a crane is one pixel wide. Seven columns by six levels read as a count and as a place.
- **The credits card is flat by design.** ship_gate's blank-frame sampler landed on its first frame and blocked a film every judge had passed. The sampler now measures the story only (fixed this run).
- **Held shots 10 to 11 measured 2 to 6 percent change for 20 seconds in every round.** Rain and a camera push do not count. Give each held beat an object with its own motion (water drops into the pans, a gull shifting, a card tilting).

## 21. Things the 2026-10-26 gates, critics and panel found that were knowable in advance

- **A map is a recognisable map or it is not drawn.** The first Alaska was a tan blob and three judges named it the weakest frame (authenticity, craft and a held-slide motion read at once). Use the TRUE coastline, `AlaskaOutline` from lib/akgeo.tsx (machine pass 2026-11-26: Natural Earth in Alaska Albers, the whole Aleutian chain), and place every town, route or cable with `akProject(lon, lat, fit)` from a cited coordinate, never by eye; keep both labels off the route. `AK_PATH` is a stylised painted-map silhouette (seat 3 on 11-26: "a crude polygon with no Aleutians") and is only for a film that deliberately draws a painted map with no real place on it.
- **A camera that pans beyond the canvas shows the frame's ink background.** `track()` now clamps fx and fy to the visible span (540 over z, 960 over z); never author z under 1.0 either, because the clamp can't fix a zoom-out.
- **A plate in a shot with a moving camera sits over different art than you authored.** Plates are in the overlay, art is zoomed, so a label authored at y 820 sat at 836 on screen. Probe a frame at the end of the push before placing a plate stack.
- **A pen, a tick or a coin crossing a label is a label_footprint FAIL.** Draw the tick above the YES text, keep the pen outside the slip, and put a hanging tag on its own line clear of the cord that hangs from it.
- **A moratorium is a padlocked gate with a keyhole and a key (STUDY, a dashed FRAMEWORK), never a wall or a BAN plate**, and the key plate says NOT PASSED YET, never NOT WRITTEN YET when the same film shows a bill that passed one chamber.
- **A hypothetical is drawn dashed.** Moore said data centers "could" pay a dividend, so the coins are outlines hovering over the slots, they start at the envelope and never pass the TAX register, and the plate says COULD PAY.
- **A neutral faced hero stays out of beats that look like a side.** The BallotBox beside only the yes lecterns read as a verdict; it now appears only for the slip and the grid, never beside a candidate.
- **A lamp that says ALERT is amber.** A green lamp under RECENT ENERGY ALERT read as all clear. Green means electricity only, so the warning lamp is amber and the line stays green.
- **A name on a plate follows the name in the VO**, and a label for one candidate never sits under another's plate (ZONING IS LOCAL belongs to PRAX · HANEY and carries their names).
- **Text inside a flip transform clips.** The bill sheet's headings and stamp were cut by the scaleX of the flip; size them for the narrowest frame of the flip.
- **The mix needs a moving bed.** LRA 5.7 became 7.0 when the bed alternated between 0.12 and 1.0 across lines instead of sitting at 0.5 to 0.8.
- **Floors and walls that run under the caption band take `data-band="ok"` on the element itself**, not on a parent group.
- **ship_gate record takes the judges' NUMERIC scores** (`--judges 7.17,7.23,7.01`), and `upload_video.py` without `--name` writes a plain `dispatch_master.mp4`; always pass `--name dispatch-<date>-<basename>`.
- **Never build a thesis on "the source reports no X" before fetching the source table.** Run 2026-10-28 almost shipped a film saying the preprint had no held-out Alaska number; Table 7 had four.
- **Keep the agency's instrument faceless and fully lit, and label the faced model fan THE MODEL.** Nothing a model does may be drawn on the agency's sonar, and the last frame carries the same labels as the first.
- **A VO sentence edit moves beat gaps.** Re-run storyboard_check after every VO change; max_gap (5.0 s) and the metronome band (0.4 s) trip on a single added sentence.
- **Say who a figure belongs to.** A practitioners' rough figure placed next to an agency's numbers reads as the agency's. Attribute it in the same sentence and say what it is not.

## 9. Things the 2026-10-29 build and panel found that were knowable in advance ("The Reactor Is Still a Dotted Line")

- **A plate paired by text_fit is the rect drawn immediately before the text.** A component of loose `<text>` in local coordinates fails text_fit against whatever rect came first (a header bar), so draw text through a measured `Lab` (rect sized by `monoW`, text centered on it). Define shared components above S1: zoom_clip and text_fit attribute every element to the scene function it sits inside.
- **Sequenced plates in one slot need `{/* plate-overlap-ok */}` on the line**, and a plate in a shot with a camera move is not where you authored it (plates are screen space, art is zoomed). Keep camera zoom at or under 1.1 where a plate sits above art, or probe a frame.
- **Stamps, chips and tags that cover a ruled line are a label_footprint FAIL.** Staple condition blocks to the outside of the tag, not over its own NOT STATED stamps.
- **Red is for one thing.** A red bush plane in front of a rose horizon cost a Gate 0D blocker. Plane cream, crossings ink, one stamp color.
- **A caption card with a 38 character figure phrase can't break clean in 37.** "about 14.5% under the $10.82 reference price" dangles on every cut. Write the spoken figure so the phrase fits a row ("below the reference price of ten eighty two"), before synth.
- **A VO sentence change moves everything.** Re-synth, re-run board gen, beat_gaps and `build_evidence --check-plan` before a render; a beat shorter than 0.6 s can't carry its motion strip.
- **The sfx schedule wants 15 distinct kinds.** Names not in `scripts/sfx_names.py` (`slam`, `whir`, `klaxon`) don't count; use `stamp`, `whirr`, `alarm`.
- **Don't claim the cause.** "A discount is what an early blank costs" read as AIDEA's statement and had no source. State the fact of the deal (the shares come at a discount) and let the reader link it.
- **Tense follows the claim.** Say agreed to buy and agreed to pay while the merger hasn't closed, in the VO, the plates and the caption.
- **Empty frame bands are a Composition cap in the 9:16 master.** The top 400 px and the bottom 500 px sit outside the square, so give them a moon, clouds, a shelf, floor props, or a full-bleed map instead of flat fill.

## 22. Things the 2026-10-31 gates, critics and panel found that were knowable in advance ("A Ceiling Is Not a Cable")

- **Two days after a film about the same agency, check the PROPS, not only the palette.** All three Gate 0 critics failed the first board because a jar marked $75M, a wall calendar and a dashed outline of the unbuilt thing were 10-29's props with new paint. Pick the picture from this story's own world (a tide gauge at zero, a closed chronometer, an unfinished pencil line on a chart) and write an honest-overlaps line in the divergence note.
- **A throughline object that never acts in a shot is not in the shot.** The first board said Pip travelled in every shot and staged it in five. Give the object one decided action per shot or cut it from that shot, and stage every engraving state the plan names.
- **A repeated weighing gesture on one prop is a sag.** The first scale block was three shots and six weighings in 31 s. Put the absence gag on a different surface, label the pans, and give each weight its own beat that visibly moves the needle.
- **A hook line that is an absolute claim is a blocker.** "Anything you send out of Alaska leaves on a cable" was unsourced and overbroad (satellite). Open on a question or on a sourced, attributed line.
- **A landing rule, a count and an extension clause each come from a named document.** The capacity rule is in the release, the studies are "cited", "past typical design life" is AIDEA's figure, and an authority that ends "unless the board extends it" says so in the VO as well as on the plate.
- **Plates in the lower third hide under the caption card (y 1336 to 1472).** Pan labels, keyholes, a postcard and a road all landed there. Stage the shot's subject above y 1300 and check the pan labels sit under the pans only if the scale is raised clear.
- **A full-bleed sea is a colour decision, not a window.** Cobalt over 45 percent of a frame read as default blue and as 10-24's orbit. Inset the sea in paper, keep it green-teal, and cap its area.
- **The top third of a 9:16 frame needs a motivated layer.** Four judges named dead cream above the action. `ChartBG` now carries a top rail with hanging pennants and a lamp cone, and hero art starts higher.
- **A recording that includes a card with the agency's name on a cable line implies ownership.** Name cables by system and owner, and keep the agency's attribution on a plate, not on the cable.
- **Plate overlap and label footprint are measured in screen space after the camera.** A plate authored clear of a sign at zoom 1.0 sat on it at 1.2. Probe a frame mid-push before placing a plate stack, and give each plate its own y.
- **Run label_footprint after moving any prop, not only at the cut.** Seven of the nine source-gate stops this run were a label under a magnifier handle, a pencil, a postcard or a plate.

- **A plate may not sit over text the scene itself draws.** The ALLEGED plate covered NOT ENROLLED on the phone in three judge cards. When the prop already says the words, drop the plate. (2026-11-02)
- **plate_overlap reads source geometry, not time.** Two plates at one y fail even when they crossfade. Stack plates at their own y (start the stack below y 530 so the ILLUSTRATION tag stays clear) and retire one before the next lands. (2026-11-02)
- **Overlay bands need a light-ground style.** A top strip and bottom band that read on indigo went grey on bone shots. Switch label ink and chip fills when the ground is light. (2026-11-02)
- **Hero art at 1.0 scale leaves the 9:16 top and bottom thirds empty.** Cast heroes at 1.2 to 1.5 times, and give the top and bottom bands a story job (a throughline object, a data flow) rather than stars. (2026-11-02; since 2026-11-11 never a row of state chips lit by progress, which `ui_chrome_check.py` fails: the panel read that tracker as app UI on 11-04, 11-05, 11-06 and 11-11.)
- **A paper-wipe transition must start covering the frame.** A rect that began off-screen and slid in never left, and hid the thesis shot for 8 seconds in the first cut. Draw it at x 0, travel it past 1.3 times the width. (2026-11-02)

## 23. Things the 2026-11-07 gates, critics and panel found that were knowable in advance ("What's In The Box")
- A hand-written SVG stage needs a World wrapper before any scene is authored. Scale the world 1.2 about a ground line at y 1262 so the hero reads at about a third of the frame, then re-check x edges: anything authored beyond x 140 or 940 leaves the frame and label_footprint fails it.
- The top 420 px and the water under the caption are not free. Draw a top layer (poles, wires, cloud bands, a gull or floatplane) and a foreground (pilings, a boat, rain rings, a buoy) in the shared atmosphere, once, so no scene starts with a blank third.
- Any HeldTravel sweep over a non-rectangular prop reads as a glass quad. Use the runner bead on small props and clip a sweep to the silhouette on large ones.
- A state colour must never read as a verdict. Green check rings on two locks read as a passed test with the sound off, and the judge named it twice. Use a neutral ring and a source tag (FAQ), and keep every shackle shut unless the claim says it opened.
- A plate repeated as a tag two seconds later is a restatement. Check the beat list for the same string in a plate and a prop before the render.
- Put the unit and the attribution on the number's first plate (12.2 cents, near 30 cents, UTILITY FIGURE, PER THE UTILITY'S FAQ). Bare tags next to identical houses read as two local rates.
- A board anchored to words needs re-anchoring after every VO edit. This run edited the VO four times and each edit reopened the beat gaps and the evidence plan.
## 2026-11-08 panel findings knowable in advance
- A data mark never overshoots. Spring belongs to props and labels, not to the value a bar encodes.
- A chart keeps one grammar from first frame to last: if a y axis and comparator open the sequence, they stay on screen when the bars change.
- A comparator column carries its own x label, and a plate never sits on an axis rule or a tick label.
- A quote burned into a caption keeps its period inside the closing quote and its source casing.
- Raising ambience alone narrows delivered LRA. Pair it with dips at the VO gaps and read the premix LRA.
## 23. Things the 2026-11-04 gates, critics and panel found that were knowable in advance ("The Ears Did the Work")
- A plate or comparison panel must not assign a cause the claim set doesn't. "THE EARS HEARD IT" and "SAME WIGGLE, MORE EARS" credited detections to extra sensors when the paper credits re-picking the same recordings. Draw the same data twice with two pickers, never an added instrument.
- Never print a number the claim set forbids even under an illustration chip ("ANALYSTS 3, PICKER 9" read as counts). Use the authors' ratio word ("~3X") and dots.
- Banners and plates are the TOP draw layer. A prop drawn after a banner (the Sheet) clipped its first letter; a banner that translates onto a face reads as a clip. Fade it in place.
- Anything labelled sits clear of the Frame camera drift: content near x 100 or x 980 is cropped at the end of a push. Run `label_footprint_check.py --shots <n>` after moving a label.
- A list-driven Plates helper defeats visible_copy and plate_overlap. Write literal `<Plate text=...>` lines and mark time-gated pairs `plate-overlap-ok`.
- Cite the supporting claim on every line it truly supports (c22 on "starting in 2018" and "temporary"), or claim density blocks preflight.
- The region under the captions and the top chrome are judged. Ship a foreground layer and keep any "ILLUSTRATION" chip below the state band.
- Dates written "2018 TO 2019" on screen, never "2018-19" (a hyphen range reads as a dash).

## 23. Things the 2026-11-05 gates, critics and panel found that were knowable in advance ("Who Held the Pen")
- **Copying last episode's file keeps its imports.** The new episode imported `./Ep1102Ids`, so every plate and beat ran on the old run's beat table for two cuts and the plates showed two to four seconds early. After copying an episode, `grep -n "Ep1[0-9]*Ids" video-engine/src/EpNNNN.tsx` and make sure only the new id file is imported. (2026-11-05)
- **The static gates read literal `<Plate>` elements only.** A helper that takes `text={q.text}` leaves plate_overlap, zoom_clip and visible_copy with nothing to measure and they FAIL ("measured NOTHING"). Write literal `<Plate text="..." displayLines={[...]} p={win(f, b(k), b(next))} />` and put `{/* plate-overlap-ok */}` on the line when the plates are sequenced by `win()`. A plate with `displayLines` also needs `text`. (2026-11-05)
- **A library die label can't be edited from the episode.** DiplomaPress printed AUTO STAMP? on every shot, which read as a rubber stamp on the plan. `dieText` now sets it. Use it. (2026-11-05)
- **The library press eases `pull` with a cubic, so pass roughly 0.4 for a 0.78 stroke.** A pull of 0.8 slams the die through the paper and hides its own label, which label_footprint fails. (2026-11-05)
- **Titles on a small sheet must be sized to the sheet.** A 34 px title on a 120 px sheet ran past the card and read as clipped text in three judge cards. Size the string to the box by arithmetic. (2026-11-05)
- **A one-point-of-view room with the hero at 1.0 leaves the top and bottom bands bare again.** Three seats named it in every round until a top throughline strip and a bottom "who was in the room" strip carried the argument. Plan the two bands in the board, as drawn objects and never a row of state chips (`ui_chrome_check.py`, 2026-11-11). (2026-11-05)
- **Held beats under 6 percent are the Motion cap.** Wrapping the sheets, stacks, chairs, hands and press in HeldProp with a gain of 3 to 5 lifted Motion by 0.5 over three cuts. Do it at the first build, not after round 2. (2026-11-05)
- **dispatch_mix squashed the loudness range to 5.1 to 5.9 because its loudnorm target was LRA 7 against a premix of 10.5.** LRA 14 delivers 8.0. (2026-11-05)
- **Never state a vote result or imply one.** The editor caught AUTO STAMP? next to REGENTS NOVEMBER MEETING as an implied rubber stamp, and "the university says" where the source is one official. (2026-11-05)

## 24. Things the 2026-11-10 gates, critics and panel found that were knowable in advance ("Take a Number")
- **A date tab never sits on a count from another year.** A 2008 listing tab on the 1979 field of 1,300 dots read as 1,300 whales in 2008 to the editor and the judge. Label every count with its own year and source (1979 · ABOUT 1,300, 331 · NOAA BEST ESTIMATE) and keep listing dates off population art. (2026-11-10)
- **Two equal numbers about different things are drawn as two labelled blocks, never as a riddle stamp.** NOT THE SAME 1,300 beside one column of tags read as permits replacing whales. Draw both quantities, each labelled, split by a divider. (2026-11-10)
- **A sign is a status claim.** NOW SERVING P-15423 on a queue machine and CLOSED on a docket shutter read as FERC acting on the application and the case being closed. Write what is true (FIRST IN LINE, OBJECTIONS CLOSED, DEADLINE PASSED, FERC RULING NOT YET). (2026-11-10)
- **Every banner traces to a claim.** A QUEUE ALREADY FORMED was the film's own metaphor printed as a fact. Metaphor stays in the picture, plates carry the record. (2026-11-10)
- **caption_fixups match the article too.** "hundred megawatts" -> "100 MW" left "About a 100 MW" on screen, a hard blocker. Map "a hundred megawatts" as its own, longer key. (2026-11-10)
- **HeldTravel boxes hug the prop.** Box-sized sweeps over empty scenery read as diagonal glare slabs on 10 of 13 shots. Size the box to the prop, at the lib's default strength, and use mode="shadow" over a large or pale area. (2026-11-10; the 0.1 to 0.16 strength this line first advised is what left 18 of 42 strips held on 11-11, and since 2026-11-11 the held_plan gate counts a rig under strength 0.3 as no rig.)
- **Credit source labels are names, not hosts.** FISHERIES.NOAA.GOV failed rendered OCR at credit size; build_scenes now writes NOAA FISHERIES and FEDERAL REGISTER. (2026-11-10)
- **A fact-check on_screen string may not contain a colon.** c12's approved string had one, so claims_contract and visible_copy contradicted each other until the record was rewritten. (2026-11-10)

## 2026-11-11 additions (The Roof Puck panel findings, knowable in advance)
- Never ship a state selector, chip strip or dev tracker on screen. The first panel read a six-chip puck-state strip as debug UI and spent the whole upper third on it. Put state in the hero, not in chrome.
- The upper third of the 9:16 frame is set space. Raise the hero or add real set pieces (powerlines, gantry, windows, skyline) so no band reads as dead sky.
- Every plate and banner that the board names must carry its text in the render. An empty cloth banner under a governor beat was an editor blocker.
- A caption box can cover the lane figure or the payoff plate. Keep figures above the caption band and check plates against it.
- Geometry that names a place must not put Fairbanks on a source that only says Alaska. Labels on silent patches and pins follow the attribution of the claim they sit beside.
- Mix bed arcs that dip in every gap flatten LRA below 6.0. Keep at least two real swells in the arc.


## 2026-11-12 additions (knowable in advance, from the Ep1112 panel and source gates)
- A plate that carries a claim names its source on the plate (ADN, STAK, WORLD OIL, ENV. CENTER) and a reported deal says REPORTED. A figure that comes from an advocacy group is never drawn next to a different outlet's tag.
- Never draw a card, chip or tab onto the hero object when the claim is about someone else (the advocacy flyer touching the lease tag read as the state's own wording).
- Macro zooms crop the world: keep the hero object fully in or fully out of frame, and keep the lone figure above master y 1336 under the push.
- Plates in the top band collide with the ILLUSTRATION chip and the top labels of any card in the zoom; place card labels low on the card or plates clear of y 440 to 550 before authoring.
- A lone figure needs a visible idle (breath, head turn, weight shift) on every held beat, three judges named it on every card.

## 2026-11-13 additions (knowable in advance, from the Ep1113 panel and source gates)
- A HeldTravel box with a hard edge reads as a pale rectangle across the art in every frame (three judges named the seam). (Superseded 2026-11-15: wrap the prop, `<HeldTravel ...><Prop /></HeldTravel>`, so the travel has no box edge of its own; a whole-frame box painted the bands 11-13 and 11-14 shipped.)
- Paint the sky from above the top edge of the frame (y -60) so no flat strip shows above the gradient, and keep clouds out of the box x under 280, y 400 to 530 where the ILLUSTRATION chip sits.
- The floor is varied per shot (gravel, boardwalk planks, grass by act), because one repeated stone strip under every outdoor shot was named in every round as dead space.
- Mountains and big background shapes go high enough to fill the top third, a flat empty sky was named on all three cards.
- A named person on camera needs two sources or the ADN page text in the claim's `requires`. 11-13 nearly put an unconfirmed name in the VO and the editor caught it at Gate 0F. Use the role (an advocacy group founder) until the name is read from the page.
- A palette string shares tokens with the last two boards (alone, only, red, fluorescent, ink, paper, pale) and fails Gate 0A as a repeat. Write the colour world in words the last two boards didn't use.
- Plates are placed at world y so that at the shot's zoom they land under screen y 690. Calendars, signs and billboards in the same world band collide with the plate stack at y 620 and fail label_footprint.
- A sign, banner or billboard never sits in front of Drip's or Bucket's face, and one object carries a given sentence (the billboard OR the plate OR the caption, not three).


## Speech intelligibility correction (owner report, 2026-11-14)

This supersedes older advice to deepen the VO arc or lift the bed to achieve LRA 6 to 9.
The November 13th delivered master passed -13.99 LUFS, -2.28 dBTP and LRA 6.60,
yet the owner reported a TikTok viewer could not hear the voice over the background.
Whole-mix loudness is not a voice-to-background measurement.

- Preserve narration level; do not apply the music arc to the narrator.
- Measure the combined music, effects and ambience against speech, not just the music.
- The mixer's speech-priority stage attenuates background to a measured 18 dB minimum
  margin during speech, with mono compatibility and smooth recovery into real gaps.
- Include the generated measured evidence. Never label an absent measurement a pass.
- Listen on phone-like playback when available, particularly the opening, quiet speech
  and strongest effects. Explicitly disclose unavailable listening capability.
- LRA is advisory. Clarity wins over dramatic range or an audible ambience score.

## Things the 2026-11-14 panel found that were knowable in advance

- **A throughline that implies page history needs proof of that history.** Cut 1 stamped a steel
  "2019 ARTICLE · ARTIFICIAL INTELLIGENCE" plate gold beside a calendar tearing to NOV 6, and the
  editor read it as the NOAA page changing that day, which no archived copy proved. When the
  fact-check verdict says "no before-copy", the prop starts blank (or neutral) and the old wording
  lives only on the source that actually carries it.
- **A HeldTravel box is a prop's box, never the frame's.** A 1080 px sweep or shadow paints a
  visible band (white on violet, grey on ice); five shots of cut 0 carried one. Wrap the held prop
  in the HeldTravel (children form, 2026-11-15) instead of typing its box and corners.
- **A plate that grows must keep its top edge.** SurveyPod's plate scaled about its centre and rose
  over the lens labels when it swelled; the lib now pins the plate top (`84 + 14 * plateGrow`).
- **A quoted fragment must survive being read alone.** "ANY PURPOSE OTHER THAN REBRANDING" in
  quote marks reads as the opposite of the speaker's point; paraphrase without quote marks or set
  the whole sentence. Same for a VO quote cut before its last words ("a new era" of Super
  Intelligence).
- **A title in the VO is the source's title.** "A procurement law dean" promoted an associate dean.

## Things the 2026-11-15 gates, critics and panel found that were knowable in advance ("The Slot Without an Edge")
- **A label on a part that rotates turns upside down.** The 60 sand timer flipped and read "09" under CURRENT RULE · 60 WORKING DAYS for 4.5 s, the editor's hard blocker. Put a number on the base or draw it outside the rotation (`Timer noLabel` plus an upright plate). Enforced since the machine pass of 2026-11-15: `label_footprint_check.py` reads each label's screen matrix and FAILS one turned past 100 degrees or mirrored for 0.5 s (it names the 11-15 timer, S9 65.6 to 70.7 s, on the pre-fix source).
- **A current-law plate carries its citation.** Each claim that says "label CURRENT RULE, 2 AAC ..." or "label AS 40.25..." needs that cite on the plate, not only in the claim. Keep the plate's `text` equal to the claim's `on_screen` and add the cite as a `displayLines` row so claims_contract still finds the literal.
- **A proposed rule is never drawn as hardware.** A faceplate bolted on bolt by bolt read as enacted to Gate 0B. Draw a draft as pencil on clipped tracing vellum, dashed, with pencilled bolt circles and a DRAFT tab (`Flap faceplate`, lib/recordslot.tsx).
- **A picture that admits or refuses something is a ruling.** A note on the clerk's stack read as the AI-drafted request getting in; a robot's real stack beside a person's read as the tool being allowed. Keep the undecided thing undecided on screen (caught half in the slot), and draw a hypothetical as a dashed ghost labelled IF ALLOWED.
- **Two films in a row with a metal fixture that has a face is a template.** Gate 0B called a faced letterbox a relabel of 11-13's faucet even at night and in gunmetal. Check the last two heroes' IDIOM (faced fixture, two-accent grammar), not just the asset name, and let people carry the feeling when the idiom repeats.
- **Edge signage under a zoomed camera is a label_footprint FAIL.** The JUNEAU sign at x 70 was cut in every pushed door shot. Hide it (`DoorWorld sign={false}`) wherever the camera's visible span starts right of it.
- **Draw order inside a world component hides episode labels.** InsideDoor drew its basket after its children and the basket wire crossed the 30 timer's label. Give a world component a switch for its foreground props.
- **An overhead desk where props land on their own is the film's weakest frame.** The flow critic named it at 2.0 to 7 percent motion. A hand places each prop (`ReachArm`), the lamp pool moves, window rain runs across the desk.
- **A cross-section needs a person, a ground in the lower third and labels one at a time.** The first cut had a sausage for a gloved hand, a flat black lower third and six plates in one frame over the robot's face.

## Things the 2026-11-16 gates, critics and panel found that were knowable in advance ("The Forest Can't Stand on the Ice")
- **A drawn count is a claim about a proportion.** Ten practice cards with eight weather marks read as 80 percent next to a claim of about 62; twenty ducklings with one out of step read as 95 percent next to a plate saying 82 and 75. When a picture shows a share, count the drawn items against the claim (6 of 10, 4 of 20) before the first cut. Since the 2026-11-17 board the ratio is written in the beat's `shows` and Gate 0A checks it (`scripts/board_claims_check.py`: a ratio more than 10 points off the plate's percentage, "most", or a bare count beside a percentage fails); the scene then draws exactly that ratio.
- **Two bars that compare share one axis from zero.** The 114-day bar ran to 814 px while 110 sat at 570 px on the field bar, so a four-day difference read as a 30 percent shortfall. Put both on one scale (here 5.5 px a day from x 160) and keep the second bar's entrance path clear of the first bar's label.
- **A check mark is a verdict.** Lime ticks in the shoulder weeks read as "verified" under a line saying those weeks had no weather labels. Use a neutral grey question mark, and keep the model's colour off anything that could read as correct.
- **A reveal hides its answer from the first frame it appears.** GRADED BY SENTINEL-2 was legible for three seconds before the flap dropped over it. Render the hidden word at the lift's opacity, and widen the flap past every glyph.
- **A VO line can give a loop away.** "Clear-sky satellite labels" in line 7 answered the loop 2 question before it was asked; Gate 0C caught it and `vo_patch_lines.py` re-voiced the one line in its own slot with nothing downstream moving. Read each loop's plant line against the VO before synth.
- **A shot that fades its hero in from zero opens on a blank frame.** The radar grid eased from opacity 0 on the cut and the first evidence still was navy and a chip. Start any shot's main subject at least half visible on frame 0.
- **One stamped foreground and one skyline across every set is a template.** Seed the sky, the range and the near sedge per shot (`World seed`), and vary the near plane per act (sastrugi at night, sedge with cotton grass by day).
- **An overhead diagram shot still needs the world under it.** The ribbon of days on a blank pale void was the weakest frame on every card; lakes, drifts and a near row of the cast on the same snow fixed it.
- **A metaphor that says "can't stand on the ice" can't seat the hero on the ice.** Gate 0B caught the forest at desks on the lake. Put the cast on the shore and the one empty desk on the ice.

## Things the 2026-11-18 gates, critics and panel found that were knowable in advance ("Clear on Size")
- **A tag inside `<FigureFinish>` is clipped to the figure.** FigureFinish masks its children to the drawing, so a name tag drawn inside it read "OTHER COMMISSION" on the first graded cut and was the hard blocker. Draw tags after FigureFinish closes.
- **A real outlet's masthead over a paraphrase is an invented headline.** A page reading the outlet's name above "AI DATA CENTERS AROUND THE NATION" (the reporter's mid-sentence framing) put words in its mouth and made the film look like it was about AI. Quote framing on an attributed plate or leave it out.
- **The throughline object is in frame in every shot.** The chalk line vanished for about 19 seconds across four shots and the plates had to carry the story. Lay it across the ground in shots whose subject is something else.
- **A payoff drawn as words in a dashed box reads as UI.** Draw the mark as a mark (chalk ticks pressed into the snow) and put the words on a plate.
- **One foreground band stamped into every shot is a template, and it does not belong inside a machine.** Seed and vary the near plane per shot and give interiors their own floor.
- **A flag's label is a claim.** RECOMMENDED tags on hypothetical building outlines read as the commission recommending buildings; label the thresholds instead.
- **Two films after a story in the same town, check its light, not only its palette.** The first board's pink-gold noon in ice fog was 11-11's Fairbanks light a week earlier.

## Things the 2026-11-19 gates, critics and panel found that were knowable in advance ("One Thousand Knocks")
- **A count spoken against the wrong denominator is a hard blocker even when every number is in the claim.** "69 of 3,648 were running" made the network read as dark; the claim was 400 installed, 69 operational, 3,648 planned. Say the share against the installed count and put the plan on the plate.
- **On an evidence board, a red string means connected.** A string from the AI card to the traced router read as a link no official made. Strings to the suspect stay question strings; the trace string starts at the reporting (a CBS·FAA·L3HARRIS tag) and never touches the suspect, and the record's answer so far (NO OFFICIAL LINK) gets pinned under the question once it is spoken.
- **A held prop must sit in the hand that holds it.** Mullin's magnifier floated over a photo of the AI; place the lens from the figure's hand arithmetic, and point it at the open question, not at the suspect.
- **Plates over a full-frame board collide with the board's own header.** Scale frontal board shots so the board top sits under the plate band (y 600), and stage side-on boards so the header lands below it.
- **A "22 centers" map that drops Alaska and Hawaii is wrong for an Alaska film.** Draw the insets.
- **The crane hand-off into a new set must already be moving.** The router photo held at 1 percent change for a second before the field resolved; grow the photo past the frame edges while the next world rises behind it.
- **One desk foreground under five board shots is a template.** Vary the desk props per shot (letters, pins and string offcuts, files) and cool the window light as the case builds.
- **A sourced number is not a sourced ratio.** "69 of 3,648" put two numbers from c45 on screen and told the viewer the network was dark, because c45 pairs 69 with the 400 installed and 3,648 is the planned total (the 11-19 cut-1 hard blocker). Write N over the set the claim gives it, and name a larger set as a different set ("69 RUNNING · OF 400 INSTALLED · 3,648 PLANNED"). Gate 0A and vo_claims_check fail a ratio that skips a set its claim names (`scripts/denominator_check.py`).

## Things the 2026-11-21 gates, critics and panel found that were knowable in advance ("Lot 1, Your Chats")
- **A giant tick beside one party's argument is a ruling.** The first cut ended the company's "policy already permitted the sale" beat on a room-sized checked box, and the editor read it as the film agreeing. Draw the argument as the party's own document (a filing with a big quote mark) and label it PER THE COMPANY on the object, not only on the plate.
- **A tag that identifies one party can't follow the camera into scenes about other parties.** The bidder's FORMED NOV 13 tag hung beside the company lawyer, the minors crate and the ombudsman, which reads as a link no source makes; a $10M tag hung off the court seal read as the court bidding. Retire an identifying state after its beat and hang the throughline from a neutral peg away from people.
- **The faceless Suit rig defaults to a necktie.** A named woman drawn with it reads as a man. Pass `tie={false}` (and `longHair` where it helps) for women; the rig now takes both. Since the 2026-11-21 machine pass the rig is `Suit` in `lib/people.tsx`, neutral by default (no tie, short hair): cast it from the shelf instead of copying an episode's local Suit, and pass `tie` only for a person who wears one.
- **Feet stay above the caption bar.** Courtroom figures at scale 0.95 with feet at y 1460 stood behind the caption card in four shots. Put feet at y 1310 or higher and scale the figure up instead of down. `caption_band_check.py` reports a figure whose literal foot line renders past CAPTION_TOP as FEET (advisory).
- **A throughline tag hangs from something.** Strings ending in mid-air in six shots made the tag look pasted on. Draw a peg, a handle or a hook at the knot.
- **A map that joins Alaska to the lower 48 needs Canada between them**, and a pin for an Alaska place goes on that place (Anchorage sits at Cook Inlet, not in the ocean).
- **The Step 7 Pace clause "take a real breath at every period" pads.** 290 words ran 124.8 s with 25.8 percent of runtime in gaps of 0.35 s or more; a BRISK line overshot to about 103 s; "MEASURED and unhurried, never padded ... about one hundred and fifteen seconds ... an easy breath at each period, a natural beat rather than a long pause" landed 118.7 s at 22.7 percent.
- **Repeating the caption on a plate wastes the plate.** Several plates restated the VO line word for word; keep plates to a label, a number or an attribution and let the caption carry the sentence.

## Things the 2026-11-22 gates, critics and panel found that were knowable in advance ("The Bird That Says No")
- **Check the archive for the same project, not only the 30-day window.** This film's NSF project had been covered from the UAF side on October 9th (44 days earlier, allowed). `dedupe.py check` said FRESH; the shelf's `AwardPie` (913,037 of 5,998,412) gave it away. Grep `config/state.yaml` dispatch_history for the funder and award before the angle room, and bind the analysts to a thesis distinct from the earlier film's.
- **Another party's result never sits in our subject's room, row or chart.** The first board dollied from UAA's bench through a door into the DOE pilot and set UAA's flask beside the pilot's bar; Gate 0B and 0C both read the pilot's 30 percent drop as UAA's. Put the other party in another building seen from outside, chart only their own lab and plant, give their bars a neutral hue (not the subject's signature colour), and keep the subject's object outside on the sidewalk.
- **An empty container is a claim.** An EMPTY DATA feeder (and later TO BE GATHERED) asserted the project has no data, which no source says (volume not stated). Draw an unknown quantity as frosted or covered and label it NOT STATED.
- **A plate under a date reads as a schedule.** AT FULL SIZE directly under a chalked AUGUST 2030 read as a full-scale target for that date. Keep the award date and our own test on separate, dateless plates.
- **Goals and plans keep their outlines.** A lit goal stool, a solid arrow up a wall, a planted pennant and a solid SKIPPED stamp all read as achieved. Dashed outlines, an arrow that halts a third of the way, a reticle aimed AT the wall, and a ghosted COULD SKIP stamp read as plans.
- **The open can't rule on the story's own feedstock.** A canary flipping NO at coal refuse in frame 1 read as the AI rejecting the project's feedstock. Open on a question (a card turning between NO and OK).
- **Tags under the caption band are a hard blocker even when preflight is clear.** THEIR LAB and THEIR PILOT at master y 1330 showed only their top halves above the caption plate; seat 1 named it the rubric's clipped-text blocker. Keep every disambiguating label above y 1290.
- **A plate that covers the chart's payoff hides the point.** The 30 percent plate sat on the three extra blocks it described. Put chart plates in the top band and bracket and glow the difference.
- **A re-voiced final line has no slack.** `vo_patch_lines.py` on the last line of a 119 s read returned takes of 6.6 to 8.0 s for a 5.48 s slot, twice. Settle the closing line's exact attribution at Gate 0F, before the synth. (Machine pass 2026-11-22: the final line now gets its old length plus `--tail-slack`, default 2.5 s, and vo.wav grows by what the take needs; re-run build_scenes and the mix afterwards, because the film's end moves.)

## Things the 2026-11-23 gates and critics found that were knowable in advance ("Two Runs Out of Nenana")
- **A distance comparison on a map is drawn along the route, never as a straight measure.** The first board pulled the 1,000 km loop straight beside the curving 674 mile serum trail and stopped it "just short of Nome". The straight-line distance Nenana to Nome is far shorter than the trail, so a straight 621 mile ribbon would run past Nome, and stopping it short quietly rescales the map. Gate 0B called it a scale lie. Lay the measure ALONG the route and stop it at the true fraction (621 of 674, about nine tenths), with bare route ahead.
- **The season on screen is a claim.** The August 19th flight was first drawn on snow and river ice with a mug icing over, which tells a muted viewer the flight ran in deep cold and lends the small-drone 40 below record to the big aircraft. Read the claim's date and draw its season (summer green, a dry runway); cold appears only where a claim puts it.
- **A device introduced next to an event reads as its cause.** A sight bubble round the pilot during the loop flight, then the same bubble snagging the ribbon, said the drone "came home because of the rule", which no source says. Introduce a limiting device only at the beat that voices the limit, round a NEW object, never round the thing whose cause is unknown.
- **A frost rim on a sample says it got cold.** Glass that is frosted after a flight and clear before reads as exposure. Keep samples identical across a comparison.
- **A narrator persona sets the pace more than the pace line does.** "An Alaska public-radio host: warm, grounded" read the same 290 words at 132 to 145 s (gap share 30 percent); "a documentary narrator with a bright, forward-leaning storyteller's energy ... every routine pause short" landed 122.0 s on its best take. Merge fragments into sentences: every period and line end is a pause.
- **The story-density gate counts every claim in the safe set.** Seven peripheral verified claims (a pipeline goal, a Year 2 award, a quote, an earlier test) held density at 60 percent. Move claims the film will never voice or paint to `reserve` with a reason, before writing the VO.
- **A shelf asset's own label can collide with its own parts.** FlightCrate's MEDS label sat on its lamp row and failed label_footprint in two shots; fixed in lib/clinic.tsx (y 78 to 66).
- **A rim that floats inside the ink line reads as a ghost outline** (weekly machine pass). FigureFinish's default rim inset grows with the figure (w * 0.05), so on the 11-23 pilot (w 210, 6 px ink) a coat-coloured strip sat between the ink and the rim and every limb, the ear sliver and the zero-width hair cap read as "onion-skin double outlines" to all three seats. The lib Suit now passes `outline={3.5 * s} rimWidth={3.2 * s}` and draws a real hair crown and a clear ear; a hand-rolled figure in `<FigureFinish>` passes `outline` equal to its own ink width (figure_rig_check notes it when missing).
- **A silence dip is the music stopping, not the room.** The pre-payoff dip now keeps the ambience bus at unity while music and effects drop; dispatch_mix's DIP FLOOR line fails a breath under audio_report's -55 dBFS dead-air floor (11-23 measured -59.9 dBFS before the fix, -41.0 after). Don't fight it by raising the board's bed point inside the dip: that scales a bed that is near zero there.

## Things the 2026-11-24 gates, critics and panel found that were knowable in advance ("Trust the Flag")
- **A camera that pulls back below z 1.0 shows the canvas edge.** S5's pull-back to z 0.88 put a grey border round the frame on the first cut. Keep every Frame camera at z >= 1.0; to reveal more, move the subject, not the lens.
- **A faced compute hero is drawn ON its carrier whenever the words say it is.** Specs (the Pi) sat on a floating shelf beside the drone under ON THE DRONE · NO OFFLOADING, and a dashed line under the pod read as a wireless downlink, the connectivity claim the fact check bars. Hang the board under the aircraft with the cable drawn every time it appears.
- **A superlative on a plate is a measurement.** QUIETEST WHERE IT'S PITCHED turned the authors' "can suppress" into a finding. Keep the claim's modal verb on the plate (CAN GO QUIET ...).
- **A preprint's numbers carry PREPRINT from the first figure.** The verdict required "a preprint, not peer reviewed" on every measured claim, and the word first appeared 70 s after the first number. Frame takes a `preprint` flag that adds a chip beside ILLUSTRATION; set it on every shot that shows a result.
- **A two-faced coin without an edge reads as a cross-fade.** A flat disc scaled on x showed one badge fading into another. Give it a milled rim, edge thickness that grows as it turns, a highlight and a cast shadow, and keep the turn to half a revolution so both faces read.
- **A count plate can't cover the things it counts.** 5 OF 9 sat on two of the nine items. Put the count inside the stat badge above the sheet.
- **One foreground band in most shots is a template.** The same tussock row carried 11 of 16 shots; vary the floor by world (mud bank, sedge, desk props) and drop it from interior shots.
- **Gates run on the board text, so stale words come back.** hook.frame1 still said "a squinting face" after the scanline lost its face, and an open-loop text still named a staged item after Act 3 moved to a generic swatch. After a restage, grep the board for the old noun.

## Things the 2026-11-25 gates, critics and panel found that were knowable in advance ("The Other Track")
- Two clocks in one frame each get their own label, the date it belongs to, and their own place. Stacking "FRIDAY" and "NOVEMBER 30TH" on one card read as one wrong date to the editor (hard blocker). Label each clock where it stands ("BOARD · FRIDAY", "RECONSIDERATION DUE / NOVEMBER 30TH"), and check that no later card is drawn on top of it. label_footprint reports a fully covered label only as a NOTE.
- A VO line must not join two separate meetings into one event. "Met behind closed doors, took no action and resumes Friday" ran the November 19th session together with the continued meeting. Date-scope the no-action point ("On November 19th ...") and give the resumption its own sentence.
- A spoken quote from a spokesperson carries the month and the outlet on screen ("AIDEA SPOKESPERSON, NOVEMBER · PER ALASKA BEACON"). An unattributed quote plate is an editor hard blocker.
- Credits OCR reads a bare host ("KTOO.ORG") badly. Every outlet a film cites needs a display name in build_scenes._HOST_NAMES before the first render.
- A ruler label on the first tick sits at the frame edge. A camera pan that drifts away from it cuts the label off for the whole shot. Start-anchor the end labels, then retire them before the pan or keep the pan inside fx +- 540/z.
- A VO patch has to fit its existing slot (PACE_MAX). Shorten the line before asking for a 0F read, not after four failed takes. About 2.4 words per second of slot is the ceiling.
- A long VO (128.6 s against the 112 to 120 s aim) leaves the panel more time to call shots that are held too long. Trim the script toward 270 words before synthesis, not after.

## Things the 2026-11-26 gates, critics and panel found that were knowable in advance ("Ahead of the Patient")
- **A slice drawn with two ventricles and curved vessels is a face.** The first brain slice had paired eye-shaped ventricles over a mouth-shaped arc of arteries and read as a smiling face at feed size. Draw a single low central butterfly ventricle and arteries radiating from one hub, and put the occlusion at a cutoff where one bright vessel stops; a red blob is not how clinicians see a large vessel occlusion.
- **Two cases in one story need two worlds.** Gate 0B read the one-case "seconds" alert and the second patient's timeline as one case because they shared a hospital, a phone and a printer gag. Give the second case its own exterior, its own phone (a local hand, no hero colour) and its own printer, and keep the hero away from the second case's stopwatch so it never takes credit for that patient's time.
- **A general diagram right after a specific outcome reads as the same patient going backwards.** The split race opened 4 s after CLOT OUT with one gurney token; it needed several tokens on converging lines and an ANY TRANSFER plate from its first frame.
- **A dollar figure from a release keeps its qualifier on every surface.** "$3.1M · CMS" on a post dropped "over" from the CMS wording; the editor's hard blocker. Same for "about 2 million" on the counter plate.
- **An ellipsis in a quote card can flip its meaning.** "CAN I GIVE YOU STATISTICALLY SIGNIFICANT INFORMATION ...? I CAN'T, REALLY." read as declining to share information; set the whole question.
- **A readout driven by an eased curve shows the wrong number for most of the move.** floor(sweep) on an ease-in sweep read "0 HR" through the whole 4 h 23 min beat. Drive a counter linearly from the beat's own progress and show the final value only at the stop.
- **An inset placed at y 1420 is under the caption card.** The S12 pager inset that paid loop 2 was invisible; insets and cards go above y 1290.
- **A product name on the hero turns the hero into the product.** A RAPIDAI tag hanging off the alert character doubled the product name (c1: name it once); keep the name on one plate.
- **A sequential plate stack needs distinct y positions.** plate_overlap_check accepts no comment exemption; space sequential plates about 70 px apart from the first frame of the build.

## Things the 2026-11-27 gates, critics and panel found that were knowable in advance ("Trained on 2019")
- **A projected range gets one picture treatment from floor to ceiling.** The first board drew the floor of +116% to +594% as solid tokens and the ceiling as dashed outlines, and Gate 0B read it as "the floor is real, the ceiling is suspect", which the record never says. Draw a range as one hatched band (lib/stormglass.tsx `RangeColumn`), today's value the only solid unit, and caliper jaws of equal weight.
- **Damage on a hero is a verdict.** A weeping wax seal, a restamp, a blush and finally numerals that "slump" were each ruled a judgement on the model by Gate 0B. Change a throughline object by ADDING something neutral (a question tag on a thread, a shadow falling across it), never by breaking, melting or re-certifying it.
- **Another party's material never touches the hero.** A cord tying the preprint's TEST card to the model's neck read as "the preprint tested this model" to the judge and the editor even under an OUR READ plate; the hero standing at the race's start gate did the same. Keep the general study's props a pace away and the hero off its course entirely.
- **An object labelled with another study's date sits beside the hero reads as the hero's date.** PREPRINT · OCTOBER 17TH on an envelope under the model misdated the November 24th paper. Address the prop to its subject (ML LIGHTNING MODELS) and give its date only where the VO names it.
- **A typed quote slip wraps on words, set by rows, never by a fixed character count.** `shown.slice(0, 22)` broke WERE into W / ERE on a named scientist's quote, a hard blocker. Write the rows out and type through them.
- **A plate at the top of a column hides the column's top.** The S15 OUR READ plate covered the caliper's upper jaw, leaving only the floor, which repeated the floor-vs-ceiling verdict. Ladder plates above the tallest drawn element (here y 560, 680, 800 above a column top at 873).
- **A counter that rolls must land before the beat it pays.** "8 TO 13" and "19" were readable for 3 s at the loop-2 payoff. Roll counters over about 10 frames.
- **vo_patch_lines takes read a single line slower than the whole-passage synth.** A 19-word line read 9.6 to 11 s alone against an 8.3 s slot that the full read had filled with 22 words. Patch only where the new line is SHORTER than the old, or fold the fix into the plate instead.
- **Overhead shots need the side-view ground seen from above, not a field of flat discs.** Three overhead frames shipped flat green circles and were the weakest frames in the deck. `TopTussock` in Ep1127 draws the same mounds with shadows and blades.

## Things the 2026-11-28 gates, critics and panel found that were knowable in advance ("The Map Swelled")
- **A share bar has to say what it divides.** A 50/50 ALASKA / REST OF WORLD bar showing the share of added area sat under a plate reading 1,078 OF 13,685 · ABOUT 1 IN 13. The judge and the editor both read it as "Alaska has half the world's lakes". When count and area both appear in one shot, write the quantity on the bar itself (ALASKA · ADDED AREA, and BAR · ADDED AREA · NOT LAKE COUNT).
- **A mark painted for one quantity retires when its beat ends.** The +35% count chip and the +3,567 total stayed at full strength through the AREA +9% beat, so a viewer saw 35 while hearing 9. Label a carried mark with its quantity (LAKES +35%) and dim it when the next quantity lands. The same goes for a world figure pinned to a regional tape: label it WORLD 9%.
- **An aerial is drawn from above: a horizon, a receding form, and the ground thinning with distance.** The first S10 "aerial" drew the lobe at ground eye level (a white band, four straight grey lines, a puddle) and was the deck's weakest frame. Draw the lobe narrowing to a far neck at the horizon, sinuous medial moraines converging on it, crevasse rows tightening with distance (a lit lip over a shadow face), drifting cloud shadows, and gravel bars sized by distance.
- **A before/after on one lake grows the water; it doesn't stack two outlines.** Fill the old outline, then spread the new water outward to the new line with a moving shimmer front. Pin each date tag to its own ring, inside the band it names.
- **A traveller's end point stays inside the frame with its label.** The S1 Nib ran to the tile's right edge plus 34 px, and its DEEP LEARNING tag was cut at the frame edge. End the run inside the tile.
- **Build the music bed with get_music.py --out out/dispatch/music_bed.wav, and read the credit it writes.** A track downloaded to music.mp3 by hand let build_scenes bake one credit string into the props while dispatch_mix wanted a WAV that didn't exist. The cut stopped at the mix, and rebuilding the bed then changed the credit string out from under the render.

## Things the 2026-11-29 gates, critics and panel found that were knowable in advance ("Past the Flight Line")
- **Rerun build_scenes.py after every board gen.** A beat added to the board (key 42) shifted the generated Ep IDS map by one while `episode_props.json` kept the old beat list, so every `p.b(id)` after it pointed at the next beat. The graded cut showed the F1 dial's second needle at about 0.7 while the VO said 0.36 (the editor's and judge's hard blocker) and the 2020 plate never appeared. `ls -la` the two files before a cut: props must be newer than storyboard.json.
- **A needle never visits a value it doesn't hold.** A "swinging while waiting" needle oscillated through 0.2 to 0.8 and was frozen mid-swing in the evidence still. Rest a needle at zero and spring it to its own value on the beat that says it.
- **Plates inside the Frame's camera layer zoom with the camera.** A 3x crane-down shot blew its plate up past the frame edge. Anything that must stay screen-sized goes in Frame's `overlay`.
- **A modulo-wrapped background scroll is a whole-frame jolt.** `translate(${-(f * 9) % 400})` snapped the whole plate back 400 px every 44 frames and jolt_check counted two extra jolts. Scroll continuously over two copies of the plate.
- **An award mark carried into a trade-off shot picks the winner.** The test-region ribbon on Sharp Eye stayed on it under A TRADE-OFF · PER THE AUTHORS. Retire a win mark with the beat that earned it.
- **A count chip invents a denominator.** "20 OF 25" over a drawn sheet of 25 blotches read as 25 counted patches, which the claim forbids. Draw the proportion, plate only the percentage.
- **An ungraded mark too pale reads as observed damage.** Near-white dashed rings on dark forest looked silver. Pending rings are mid-grey (#A7AEB4) with an ink under-stroke; shape and value both separate them from silver.
- **A shelf vehicle's painted registration can point at a real operator.** BushPlane now takes `tail` (default unchanged); pass `tail=""`.
- **The hook and the close move on their own, not under a rig.** (Machine pass 2026-11-29.) The opener or the close was named held on 5 of 12 films in two weeks (11-19, 11-24, 11-25, 11-28, 11-29), and on 11-29 held_plan had already named both (S1 beat 1 at 5.6, S13 beat 41 at 5.3) as a NOTE because their shots carried a HeldTravel. Since this pass `held_beat_check.py --source --gate` fails a HELD strip that starts in the first 6 s or the last 12 s of the read, rig or no rig (BOOKEND HELD). Draw the board action itself there: the hero or the named prop travels, turns or strikes across the strip. The props-fresh rule above is enforced too: `scripts/props_fresh_check.py` is make_cut's first source gate.
- **An overhead forest is `TopCanopy`, never a circle lattice.** (Machine pass 2026-11-29, engine advance.) Ep1129's inked-circle canopy read as bubble wrap to the flow critic on five frames. lib/canopy.tsx draws crowns in stands with light, cast shadow and a travelling gust; `canopyCrowns` gives the crown positions for rings or flags.

## Things the 2026-11-30 gates, critics and panel found that were knowable in advance ("Snail Speed")
- **Plates go in Frame's `overlay` from the first draft.** Written inside the Frame's children they zoom with the camera, so a plate authored at y 600 sat on the ILLUSTRATION chip at a 1.08 push and others left the frame; label_footprint failed 27 labels on the first source pass.
- **A shelf Airliner under about 0.8 scale is a stick.** At 0.22 to 0.5 the seven defendants and the 1992 airlines read as a pile of white lines with no faces. Stage a group as a diagonal line receding into depth (back small and high, front near full size) and draw every name plate after all the planes, above its own plane.
- **A raised gavel is head up, handle down, with air under it.** The lib Gavel rests head-down, so rotating it to "lift" tips the head toward the bench, and two critics read it as mid-strike, verdict imagery under ALLEGATIONS · NOT PROVEN. Flip it (rotate 180 about its grip) and keep a visible gap over the bench.
- **An identity plate never lands under an ownership plate.** The 1992 ALASKA plate flipped up while ATPCO · AIRLINE OWNED FARE DATABASE was still on screen, which reads as Alaska owning ATPCO (claim c5 forbids it). Retire the ownership plate before the identity lands.
- **One surface per quote.** A pinned "A PERFECT FIT" tag beside the plate carrying the same quote covered the 3VICTORS plate: the judge's hard blocker, type on type.
- **A board that is "watched" needs something in its cells.** An empty gold fare board was the weakest frame on the flow critic's card. Route codes and rolling flap bars give the clatter something to change without inventing a single fare.
- **One interior set across five shots needs a floor per shot.** The hangar's crate and rope coil repeated on ten stills. Give each shot its own floor event (projector dust, bench clutter, a violet puddle, envelope scraps).
- **A retired character stays retired.** The Snail standing for the 1994 limit kept working after the 2011 expiry in the first board, which on mute says the old rule still applies. Retire it on screen at the expiry and show it asleep afterwards.

## The 2026-11-30 weekly machine pass (what the week's panels kept naming)
- **A gesture the strip has to read travels 90 px or tips 8 to 12 degrees.** (Queue strip-invisible-performance, repeat 3.) 11-30 coded the plaintiffs' duffel set-down as a 46 px drop (60 px on screen under its scale) and the airliner's brake as a 5 degree nose dip, and all three seats read neither at strip scale; held_plan had them at 2.5 and 2.8 percent. When the move IS the beat's action, a set-down or a travel covers 90 px or more on screen after every scale around it, and a brake or a tip goes 8 to 12 degrees with an overshoot and a settle. `held_beat_check.py --source` (make_cut's held_plan step) now prints SMALL GESTURE with the line, shot and beat of every envelope-driven translate or rotate under those minimums, and marks the ones whose strip is also ACTION-NOT-DRAWN. Fix those lines first.
- **A plate moved to clear one thing has to clear every label, not just other plates.** (Queue plate-reladder-lands-on-label.) Moving the 1992 DETAILED DAILY REPORTS plate down to clear the printout parked it 14 px into the ATPCO label on the cabinet. plate_overlap reads Plate against Plate in source and the glyph hit test reads the middle of the type, so both passed it, and seat 1 hard-blocked it at 30.9 s. `label_footprint_check.py` now reads every label's plate where it renders, camera included, and fails two plates that overlap 6 px or more on both axes for 0.5 s; it prints both boxes on screen. Move one by the printed overlap plus 12 px. A tag printed on its own sign is not a collision, and a deliberate stack is marked `data-overlap="ok"`.
- **A raised gavel is `RaisedGavel` from lib/auction.tsx.** Head up, handle down, air and a soft shadow under it, a tag that hangs clear of the handle. Never rotate the rest `Gavel` to raise it.
- **The closing question card is a habit.** Every film from 11-26 to 11-30 ended on a plate ending in "?". storyboard_check (template-slots) now prints a bookend-habit advisory when this board and the last two shipped boards all close on a question, or all open shot 2 on a map or aerial pullback. Close on a picture, a fact or a dated next step unless the question is the point.

## Things the 2026-12-01 gates, critics and panel found that were knowable in advance ("Goes Second")
- **A loop's answer is never on screen before its payoff.** The rating card's FRONT (the human's call) showed for 0.8 s in the hook before it flipped face-down, and the flow critic called loop 1 answered at 5 s. Split a throughline prop into an answer side and an input side, and draw the answer side only on its payoff beat; slide it in already face-down.
- **Colour on a hero that looks like data is data.** Season strata tinted by "that season's ratings" invented fifteen per-season rating mixes no source gives (Gate 0D blocker). Keep archive strata neutral and let exactly one band carry the one documented value.
- (SUPERSEDED 2026-12-04, see the 12-04 machine pass) **Paper props take a cast HeldTravel, never a sweep or a shadow band.** A light sweep across cards, archive pages and the clipboard read as a chrome or brushed-steel sheen to the flow critic on six stills. The run switched them to mode="shadow" and all three seats still wrote "vertical specular sweep bands" on the cut that shipped, because 'shadow' is the same straight band, dark. Use mode="cast" on anything paper (the 2026-12-01 weekly pass below).
- **A loop plant is the size of a hero.** A 180 px "WHO?" pennant over a pencil cup didn't read as a flag at all, so loop 2 had nothing for the viewer to carry. Plant at a third of the frame width, lettered in full.
- **Two numbers on one axis that measure different things carry a DIFFERENT MEASURES tag.** The model's weighted F1 beside the forecasters' re-grade agreement read as a 14 to 20 point verdict the authors never draw.
- **A reference line is a claim.** A dashed 50 line beside a 52 column introduced a threshold the paper doesn't use (editor). Draw only the sourced value and an undivided remainder.
- **Season peg and tool never share a physical object.** Gate 0B ruled three rounds on c11 (no use this season): a real card from the pit run through the tool reads as use. Give every use scene the paper's AS DESIGNED register and pass the tool only a dashed copy.
- **A faced hero beside a limitation keeps a neutral face.** CORE frowning beside the untested Extreme disc pushed toward "it would miss" (c24).

## The 2026-12-01 weekly machine pass (what the week's panels kept naming)
- (SUPERSEDED 2026-12-04: on pale paper use `<HeldProp kind="rest" sheen={0}>`, see the 12-04 machine pass) **A card, a page, a sheet or a poster takes `<HeldTravel mode="cast">`.** (Queue paper-sweep-chrome.) 'sweep' and 'shadow' are straight near-vertical bands with a lit gap between two faces, and on paper that gap is a specular highlight: Ep1201 shipped eleven of them on cards and pages and every seat called them chrome. 'cast' is one soft oval shadow wandering on the prop, as from something off frame between it and the light; on the HeldTravelLook stand it lifts a held beat +2.3 points (shadow +2.6), and only half of its alpha is a column band against shadow's 0.93 (`held_travel_look_check.py`). Wrap the prop as children, as always. `held_beat_check.py --source` (make_cut's held_plan) now NOTEs each sweep or shadow wrapped around a Card, Page, Paper, Sheet, Poster or Form component or a parchment, paper or cream rect, by line. Keep 'sweep' for metal, glass and painted signs, and 'shadow' for walls and doors.
- **Count the board's sfx kinds before adding beats.** (Queue sfx-kinds-vs-beat-count.) The mix wants round(0.30 x beats) distinct kinds and the bank has 14 object kinds plus the riser, so an object board tops out at 51 beats, and a board cast to 14 kinds tops out at 48. `beat_gaps.py` prints a `sfx capacity` line while the board is written, and Gate 0A's sfx notes say which bank kind is still unused and when the riser sits on the board's only beat of a kind (moving riser_at keeps it).

## Things the 2026-12-02 gates, critics and panel found that were knowable in advance ("It Came in the Box")
- **A hero standing next to a price chart is read as the cause of the price.** Tabby on the ledger's price blocks, and a dotted line from it to the 43% block, were the editor's round 1 hard blocker: no source ties the rise to the AI. A price shot carries no hero and no connector.
- **Tape, a seal or a stamp on a contract reads as a condition of the vote.** OFFICE POLICY tape wrapped on the renewal parcel said the council approved the policy. Office-owned rules sit on office furniture (a binder, a drawer, a desk), never on the thing the council voted on.
- **A plate over a dais belongs to the dais.** OFFICE POLICY BARS CLIENT SECRETS along the members' heads read as the council's rule, the opposite of the film's thesis. Put an ownership plate beside its owner, at the owner's height.
- **HeldTravel mode="cast" on cream paper can read as a grey smudge.** The 12-01 doctrine's cast oval was named a stain on S7 and S14 in round 1. HeldProp kind="rest" with sheen 0.16 kept the paper clean and still gave the held beats life.
- **Moving the figures means moving every prop at their head height.** Round 2 moved Hannan and Nauman down in front of the table and the toggle rail up, and the rail landed across both faces (round 3 hard blocker). After a restage, re-read every prop's y against every head.
- **A placard that turns past a quarter turn hides its type.** The swing-down end carried OBJECTION FOR DISCUSSION upside down; draw the text only while the board is within 60 degrees of upright.
- **A long plate wider than 972 px needs size 30 or two display lines.** text_fit and zoom_clip failed the attribution plates at the default size.
- **mirror_text reads nesting lexically.** A counter-mirrored flag label needs an alias (`const unmirror = facing`) so the check sees the label is not carried by the mirror.

## The 2026-12-02 weekly machine pass (what the week's panels kept naming)
- **A Suit that holds the frame talks: pass `talk={1}`.** (Queue suit-figure-rigid-held, repeat 3; Motion the lowest axis on 37 of 48 cards.) Every 2.2 s one hand, alternating, lifts from the hip to the chest, opens and returns, the weight follows and the head dips, standing or seated, so every eight-frame judge strip holds a lift and a return. holdLife alone (sway, nod) is what the 12-02 seats read as rigid on Nauman, Hannan and the S6 staff. `figure_rig_check` notes every `<Suit>` without it; `walk=`, `operate=` and `gain={0}` are decisions and count. Proof: `python3 scripts/suit_hold_check.py --talk`.
- **A row of Suits indexes skin, hair and longHair, not only coat.** Ep1202 S14 drew four council members from one `<Suit>` in a `.map()` that varied the coat, and all three seats wrote "one figure copied four times"; its own roll-call row (skin, hair and longHair from lists by index) was never named. `figure_rig_check` notes a mapped Suit whose skin, hair, longHair and tie ignore the index.
- **A prop never crosses a Suit's face; label_footprint_check now fails it.** (Queue restage-head-height-collision.) Ep1202's round 2 restage lifted the toggle rail across Hannan's and Nauman's faces, and the final cut still had a TRIAL tag over a staff face (S6), members sliced by a board's edge (S11, S13) and a placard over two faces (S13). The check hit-tests every lib Suit head and fails a third or more covered for 0.5 s while the head still shows; a member wholly behind a cover is a NOTE. Mark `data-hidden="ok"` only when the figure stands behind it on purpose.

## Things the 2026-12-03 gates, critics and panel found that were knowable in advance ("The Boat That Stayed", the first under-a-minute film)
- **An empty home berth at the end reads as "it never came back".** A crab scratching tally marks on the Dutch Harbor piling and a NO ONE ABOARD plate over empty night water was the editor's hard blocker, and the same frame with the boat on the horizon was Gate 0B's. When no source says where a vehicle ended up, close on a scene FROM the mission (the boat working at sea under a later moon), never on the place it left, and never on a figure counting days.
- **"It stayed" is a claim.** Gate 0F ruled "so the boat stayed out" and "this boat stayed" unsupported: a three-month mission does not say the boat never went back to port. Say what the record says (three months of work, kept working through the gusts).
- **A tally on a piling, a calendar tearing pages, a sealed case with a wax seal: each is an argument.** Tallies read as waiting, a wax seal as secrecy, a blank RESULTS sheet as failed data. The honest fair case for "no results came with the announcement" is an unopened plain case and a tag.
- **The shelf Puffin reads as a penguin under about scale 1.0 at phone size.** Seat 1 called it a penguin; an episode Gull (white body, grey mantle, yellow bill with a red spot) read at once. Machine pass 2026-12-03: lib Puffin now has the tall striped bill, the collar and forward orange feet, and the gull is on the shelf as lib `Gull` (fly or perch); cast the bird the role names, and check it on `SeabirdLook` at the scale the shot uses.
- **A macro crop of a hero's part is drawn as the part, not a rectangle.** The cropped wing foot shipped in cut 1 as a flat orange slab and was the deck's weakest frame for the flow critic and seat 1: draw the airfoil section, its seams, a bolted collar and its cast shadow.
- **A boat at a waterline sits on it.** Voyager's origin is the waterline; placing it 30 px low put the water across its eyes and read as sinking.
- **A chart's in-map labels share the plate band.** The first chart put ARCTIC CIRCLE, CHUKCHI SEA and the counter under the overlay plates and the caption; plan the chart's own labels and the plate ladder together and keep the route disclosure above y 1300 from its first frame.
- **Faced hero idioms now repeat across films.** Gate 0D failed a cream face plate on the new hero as yesterday's Tabby; a face built from the object's own anatomy (porthole eyes in a bow, the sheer line as a brow) passed.
- **The words go in one place per shot.** (Machine pass 2026-12-03, from the week's verdicts: 11-21 plates repeating captions, 11-25 the quote on a plate and the billboard, 12-01 WHO WAS RIGHT? on a plate and the flag with ALPINE four times, 12-03 NO RESULTS PUBLISHED YET on a plate over a tag reading NO RESULTS.) If the art carries the words, the plate carries the other half of the claim (the attribution, the date) or nothing. `scripts/repeat_text_check.py` lists every plate that repeats a drawn label, two matching plates, and a segment on three surfaces, as a make_cut source NOTE before the render.

## Things the 2026-12-04 gates, critics and panel found that were knowable in advance ("One Went East")
- **A hero that changes direction argues that something changed it.** HEADING swivelling east in the hook, then sleeping in a drawer and waking after the records bar passed, read to Gate 0B as "the AI picked the east hole" (c1, c2). A drafted record's direction is history: draw it already pointing, and never stage a wake or a turn after the AI's pass.
- **The AI's pass leaves no mark, and the hot colour arrives with the source's words.** Gate 0D failed a highlighter streak left by the records bar; the magenta had to be ruled on as the release's plate landed, a full shot after the bar.
- **A blank zone placed at a line's tip says "below the hole", not "beside it".** The unknown in "how far it extends" is sideways from the trace (no holes east of it), so the blank paper sits east of a vertical boundary, labelled UNDRILLED · EXTENT UNKNOWN, with faint dashed strata running into it, never empty paper alone ("nothing known").
- **A gate that swings shut reads as refused.** "Permit first" is a precondition: the gate is shut from the first frame, an empty holder swings, the plate is the neutral tone, and a faced figure waits on the near side, never behind the gate as a gatekeeper.
- **A quote pin that lands on the only face in frame gives the face to the speaker.** The Sumner card's pin over HEADING read as the CEO's face (editor hard blocker). Keep the speaker's card and pin clear of every faced character.
- **HeldTravel mode="cast" and mode="shadow" on whiteprint and chart paper read as grey smudges and a chrome top face** (seat 1 and the flow critic, cut 1; queue heldtravel-cast-smudge, repeat 1). Use HeldProp kind="rest" sheen={0} on paper props.
- **held_beat_check compares frame 1 with frame 8 of a window centred on the beat**, so a symmetric hop cancels out. A bookend action is monotonic across the beat (a travel or a draw-on), not a bounce.
- **Narration words carry claims too.** "That gold-bearing rock" put c10's ridge wording on the breccia c9 quotes, and "Only new drilling shows" overreached a release that also cites a 2025 airborne survey. Both passed Gate 0F and were caught by the film editor; re-read the closing line against every claim, not just the ones it cites.

## The 2026-12-04 weekly machine pass (what the week's panels kept naming)
- **A card, page, sheet, plan or chart on pale paper takes `<HeldProp kind="rest" sheen={0}>`, not a HeldTravel.** (Queue heldtravel-cast-smudge, repeat 1.) The 12-01 rule above sent paper to mode="cast", and the next two films that used it were both named for it: a grey stain on 12-02's cream binder and policy card, grey blobs on 12-04's whiteprint plan and chart. Both runs fixed it with HeldProp rest. `held_beat_check.py --source` now NOTEs a sweep, shadow or cast wrapped around a paper component, a pale-paper rect, or an episode component that draws one, and a bare shadow or cast box on a pale Frame ground, with that remedy. Keep 'sweep' for metal, glass and painted signs and 'shadow' for walls, doors and snow.
- **A bookend action is monotonic across its strip.** (Queue held-beat-symmetric-motion.) The held measure compares frame 1 with frame 8 of a window centred on the beat, so a hop or a nod that returns inside it measures nothing; three 12-04 bookend strips stayed HELD after hops were added. The BOOKEND HELD remedy now says to draw a travel, a turn or a draw-on that ends somewhere else.
- **Count the breaks before the synth.** (Queue vo-pause-share-over-aim.) 12 of the 13 films measured since 11-22 shipped over the 15 percent gap-share aim, and the share tracks sentences plus commas per 100 words. `vo_length_estimate.py` now prints a gap-share forecast refitted from runs/ and how many breaks to merge for the aim; 12-04's script forecasts 21 percent against a measured 22.
- **The music pool skips what played in the last 30 days.** (Queue music-pool-ignores-recency.) `get_music.py --pool` read a dispatch_history field that never existed, so it drew Frost Waltz (played 11-11) with three curious tracks unplayed. It now reads runs/<date>/music_credit.json, draws only unplayed tracks from the branch while any remain, and the SWING advice reads the same record.

## Things the 2026-12-05 gates, critics and panel found that were knowable in advance ("Dottie and the Rock")
- **A detection model is a marker, not a stamp.** A faced stamper reads as approve or reject (and 11-05 StampBot was already one); Gate 0D sent the hero back to a felt-nib dauber. Draw the AI as the gesture the tool makes: a detector proposes a mark.
- **A colour code says who acts.** Once orange means Fish and Game, an orange pencil checking the machine's dots on Fish and Game's own table says the agency reviews the model, which no source said (Gate 0B). Keep the reviewer neutral (graphite) and off the agency's set, and never put a yellow or brass object on a human count when the machine's colour is lemon. The plate "hot" tone is a colour too: it left the lemon family.
- **Training draws copies.** Dots that lift off the sheet into the machine say training erases the labels; pale copies stream in and the originals stay (Gate 0D).
- **An unspoken date beside the study's data ties the event to the study.** A DECEMBER 3RD tag on the Fortymile row of 2017 photos read as the photos or the AI being announced that day (editor hard blocker). Carry a peg in the VO or keep its date off the data.
- **The look-alike has to look alike.** A false positive only reads muted if the object is drawn in the target's silhouette from the same vantage: Rocky became a caribou-sized oval with a pale patch where a rump would be, and the machine dots him with the same confident strike, not a slip (Gate 0B).
- **The verb a claim requires is the verb the hook says.** c6 required "marked"; the VO said "counted" and the plate said "marked", and the editor blocked the hook. Read each cited claim's `requires` for a required verb before Gate 0F pairs the hook and outro verbs.
- **A lineup on a wall needs the wall to carry something.** Cutouts in a strip under 600 px of bare wall failed dead space (cut 1); raise the row to mid-frame, frame it at z 1.0 and give the wall inked height numerals and the card from the start.
- **A tick drawn across a figure reads as a strike-through.** Put the reviewer's check beside the mark, small.

## Things the 2026-12-06 gates, critics and panel found that were knowable in advance ("What Reaches the Soldier")
- **A procurement call has no winner, so the picture can't have one.** A check mark on the hero's card, a crate handed from the hero to a soldier, or the hero alone continuing to the end all read as "this machine passed and was bought" (Gate 0B and 0D, round 1 and 2). Cast every candidate in a CANDIDATE bib, keep the rival on screen to the end, and let the question stay open on the hero's tag.
- **A scoring rule drawn as a contest codes one side as the loser.** A chrome "autonomy" robot that sticks in a drift, blushes and drops out while the plucky hero goes on argues "autonomy doesn't count" against a claim that says "not autonomy level alone". Give both machines the same treatment: each takes one nudge, each wears its own mode tag, both react together.
- **A panel of measures must not show measurements.** Counters ticking 0 to 1, a filled PAYLOAD bar, needles at different readings, green lamps, or a crate sliding onto a PAYLOAD DELIVERED ribbon all read as results of a test not yet run (editor hard blocker, cut 1 and cut 2). Show the measure names only: counters read '?', bars are dashed outlines, needles rest at one neutral position, lamps unlit, cargo stays strapped.
- **The caption band starts at y about 1336; ground lines go at or above 1280.** The first probe put the robots' tracks under the caption on three shots. Put the hero's feet above 1280 and give the space below the caption its own near plane (a drift lip, tread plate, plowed lanes), not empty snow.
- **A label on a hand insert offscreen is a pointer stick.** A mitten drawn from its tip with its sleeve running off-frame, its tip parked at x -120, never appeared in two cuts (all three judges, cut 2). Check the insert's tip lands on the object at the beat in a probe frame.
- **A map that joins Alaska and the lower 48 shows Canada between them, and its stamp sits at the issuer's end.** A CALL FOR TECHNOLOGY stamp beside the 11th Airborne pin read as the division issuing the call (editor, cut 2); one laid across the dotted link read as struck through.
- **A seated rider is a rider.** Placing the shelf Character beside a Snowmachine reads as a person standing next to a parked sled; draw a seated rider on the seat (local x -45, y -52 of the Snowmachine, mirrored by facing).

## Things the 2026-12-07 gates, critics and panel found that were knowable in advance ("Rules First")
- **A rulebook lying on a lid is a lock.** Gate 0B and 0D read a policy binder on a drone pod's lid as rules jamming the police, and "wedged half open" as a broken program. When the angle is ORDER (the rules came first), draw the rules as the FOUNDATION the hardware stands on, never as a weight on it.
- **Money that travels to hardware says it bought the hardware.** A money brick docking at the pod, and later a bundle on the roof beside it, were both read as the $50,000 buying the pod (c4 said project engineering only). The money stays in the paperwork world (budget trays, the memo line), and only the memo, circled, may meet the hardware.
- **A drone that moves before its pilot flies itself.** Petrel pushing the lid, rising before the console appeared, and following a pre-plotted route were each read as autonomy (cut). The pilot presses first, the control link draws, then the lid opens; the trail draws BEHIND the drone.
- **A stamp landing on a funding memo is an approval.** The editor hard-blocked a rubber stamp striking the mayor's memo while the VO listed what the memo leaves out. A reader's magnifier sweeping the memo shows "looked for it and it isn't there" with no verdict.
- **A blank dashboard drawn as a screen with a cursor says it is live and empty.** Draw a promised record as the policy's own blank printed form, never a monitor.
- **A full-frame dotted guide reads as a debug overlay.** The "policy's picture" page-edge vignette drawn as a dashed rectangle was named a leaked safe-area guide; a soft radial paper vignette carries the idea.
- **A wide hinged lid swung open reads as a pole across the sky.** Slide a long lid back instead of rotating it past 45 degrees.
- **A crossfade between two dense paper layouts reads as a compositing bug.** Hard-cut between a top view and a cross-section of the same stack, and make a dropping front panel fully opaque.
- **A uniform pullback is solved out by held_plan.** Scaling the whole scene counts as camera; give a scale reveal non-rigid motion (a layer fading in, a band drawing on, a pan under a fixed subject).
- **FigureFinish's h must cover the head.** A box sized to the drawn body sliced the pilot's head flat; size h from the foot line to above the hair, and put headset bands above the brow.
- **A Character behind a desk needs an arm drawn to the control the beat names**, travelling from button to stick as the beat changes, never a detached hand parked near a button.

### 2026-12-07 panel findings, knowable in advance
- A credits backdrop under a 0.55 scrim reads as a still. Give the last shot a visible event after its own duration and keep the dim near 0.4.
- A plate that retires on the same frame the next lands at the same y shows type on type for the fade. Retire it before the incoming beat.
- Scaling or sliding the biggest prop on a bookend beat is solved out as camera. Time a draw-on inside the beat's 8-frame window.
- A seated prop stays seated: no lift on a jolt or tear, and keep its tab 60 px inside the frame edge at the scale it reaches.
- Never set a definition from the policy beside a vendor's AI claim in the caption; say which is which.

### 2026-12-07 weekly machine pass
- **Plates that share one spot are a `plateSeq`** (lib/plateseq.ts): `const T = [b(15), b(16), b(17)]` and `p={plateSeq(f, T, i)}` on each, the same starts and opts on every plate. Each is gone a frame before the next lands, so the hand retire arithmetic and its plate-overlap-ok comment go; `{around: true}` centres every entrance on its beat for the strip window.
- **held_beat_check's remedies now say the largest object's scale or slide is camera to the solve** (a 3 percent scale of a prop over half the frame reads under 1 percent solved). Draw something on, or travel a second object, inside [beat, beat + 7].
- **Gate B's editor reads every round before its scorer**: `caption_rounds.py editor-stamp` after the editor's claims read, and `record` refuses a round without one.

### 2026-12-08 panel findings, knowable in advance
- A human figure seen from straight above needs a readable hood, shoulders and two arms with form shading and a stride, or every judge reads it as a blob. Prefer a three-quarter view when the beat is a person doing a thing.
- Put on a plate only the tallies the VO speaks. Four counts on screen against a two-count hook reads as a contradiction to a muted viewer (two judges and the flow critic, 12-08).
- A figure that rides or walks a moving prop keeps 30 px of air from every plate through the whole move, at the move's end pose as well as its start. Check the end frame, not the middle.
- A reach has to end on the thing it touches. Place the tag at the hand's reach pose, not the hand near the tag.
- An attribution line on a sign resolves only once the whole sign is inside the frame. A camera travel that cuts "PER THE PETERSBURG PILOT" to "PILO" loses the credit.
- A crossing creature (a gull) flies in empty sky or empty water, clear of every label, sign and board, for its whole path.

### 2026-12-09 panel findings, knowable in advance ("The Pen")
- **A lib prop's default strings ship.** KraftTag's `blank` and `smudge` faces print DESTINATION whatever the story; a tag that must read the film's own words is drawn locally or uses a face that takes `label`.
- **A plate over a pushed-in hero lands on its face.** A lower-third plate at y 1265 crosses the hero's eyes when the camera pushes toward something above it; on a push, plan where the hero's face lands on screen and move the plate or the hero, every judge named it.
- **Two-line labels on small props trip label_footprint as two plates.** Wrap the label group in `data-overlap="ok"` and size it to the source's exact words; shortened labels (DRIVERLESS, KIDS) fail a claim that says "these exact words".
- **An offset rim copy reads as a ghost outline.** A lighter copy of a silhouette drawn a few px off its twin looks like a double exposure; rim a flat silhouette with a same-centre slightly larger copy or a stroke.
- **Fades over the hero read as type on character.** A plate retiring by opacity across the hero's silhouette was named on both rounds; retire it before the hero settles or keep plates off the silhouette.
- **A closed lid is not an empty disc.** LegalPad's blink drew a pad-coloured disc; all three judges read hollow sockets. Draw a lash line and a darker lid, hold 2 to 3 frames.

### 2026-12-11 panel findings, knowable in advance ("Page Three")
- **An eased gauge prints numbers no claim supports.** A dial that springs past its target and counts its numeral up showed 0, 13, 77 and 79 percent before settling on 76; the judge and the editor both called it a hard blocker. Ease the needle without overshoot, keep the numeral hidden while it moves, and print only the claimed value once it locks.
- **A proposal that ends in its new place reads as done.** The door left in the niche at the button read as the revision adopted under "the regents are set to vote". When the story is a request, return the subject to where it stands today and draw the ask as a ghost (chalk, dashed) at the destination.
- **A number on a prop is a claim.** An item number on the flying tab ("2") was a hard blocker because no claim numbers the revision; use an icon unless a claim gives the number.
- **A HeldTravel shadow clipped to a screen-space box or `clipD` paints a hard edge wherever the band crosses the clip.** Round 2 found a vertical grey edge at x 470 through the wall and the hero door on every hall frame. Over a CSS-3D set use `mode="cast"` over the WHOLE frame (x 0, y 0, 1080 by 1920) at strength 0.3, so the only clip is the frame edge and the oval falls off softly.
- **A past-tense plate over a requested change is an outcome claim.** "THE CONDITION · CUT" under the door settling at its destination was a hard blocker; write the ask in the claim's own words ("MOVE IT UP · DROP THE CONDITION").
- **A pull-back reveal onto a line drawing must carry MORE detail than the frame before it.** A bare perspective box with ruled floor lines was the emptiest frame of the film at its turn; draw the set's furniture, hatching and paper tooth into the drawing.
- **A plate sequenced from a shot's frame 0 is half faded on the first still.** Start the first plate at frame 12 or later so no ghost sits over the caption.
- **A reveal "on the word" starts at the beat, not four frames before it.** An ink-on that is half done at the beat reads as already inked in the strip.
- **In a CSS-3D set, a label on a wall plane is hidden by anything else on that plane.** Put tags, twine, plates and tabs on a second layer 14 px in front of the wall (`rotateY(90deg) translateZ(14px)`).
- **A stamp across a name hides the name.** PROPOSED across ALASKA left "UNIVERSITY OF A" on every wide; stamp a margin.
- **The caption fixup used to paste the map's case.** "Page three" mapped by "page three" shipped lowercase at a sentence start; build_scenes.py now keeps the matched capital and capitalizes a card after sentence-ending punctuation.

### 2026-12-12 gates, critics and panel findings, knowable in advance ("The Card Stays")
- **A faced card's printed label needs its own clear band.** TimeCard first shipped with the NAME text 6 px under the IN/OUT eye boxes, so the box strokes clipped the glyphs and 17,800 read as 17,000 and MAIN CASE as HAIN CASE (judge hard blocker, all three seats' kind of defect). When a prop's face is made from its printing, lay out the face and the printed words as separate bands with at least 8 px between them, and read the label at phone size in a probe before the cut.
- **One hero = one meaning.** Gate 0B round 1: the card stood for one job in S1 and for the whole town in the ranking, and its slide down a rail contradicted its own loop ("the card stays"). Fix the hero's identity in frame 1 (Juneau's card, named on it) and put any ranking on a separate instrument (a split-flap board with a tie line), never on the hero.
- **A tool that acts on a faced hero must not hurt it.** A punch striking a flinching card reads as AI beating up a person. The hero watches the tool work, curious; the tool is mechanical, faceless and in its own material.
- **"Not the jobs" is a claim.** The first headline, 15.9% OF THE WORK, NOT THE JOBS, overstated the source (jobs do shrink: 1,100, and -173 in the stress test). A hook contrast uses the source's own words or says only what happens (AI COULD TAKE 15.9% OF THE WORK).
- **A counter in the evidence window must lock on the spoken number.** The jar counter was still blank in the beat's strip; reveal the final value inside the word's window and never roll digits through unsupported values.
- **Two props of the same shape on two racks read as a device.** A grey box on the health care rack read as an AI terminal moving into health care; give a press a handle and the rack's own tint, and draw the matching one on the other rack too.
- **A dock-floor prop row repeated in five shots is a stamp.** Vary it per shot (mirror and shift with a variant index) and give it one event (the lantern lights at the button).

### 2026-12-16 gates, critics and panel findings, knowable in advance ("On Hold")
- **An unlit emissive reads OFF only in a non-emissive colour.** HoldPhone's lamp first went "dark" as a darker red (#A6231B); the flow critic read it as lit in the past shots and at the rehook, so the lamp throughline (on, dark for the past, switched on by the rule) never landed. Off is flat grey plastic (#8A8F99) with no bloom and no core; on is the crimson body plus a hot core plus bloom, layered by opacity from one `light` value.
- **A facsimile of a primary document prints only the document's words.** The S3 page carried an invented heading, AUTHORIZED PURPOSE, on a decision that is on hold; the editor called it a hard blocker. Section headings, labels and captions on a drawn document come from the source text (INFRASTRUCTURE NECESSARY TO SUPPORT) or are left out.
- **A set piece that stands behind the hero is drawn before the hero.** The S5 snowbank went into PadWorld's `front` slot and sliced across Holden's brow as a flat dome. Backdrop props go in the scene's back slot (before the hero), props that land ON the hero in the front slot.
- **polecam `Rulebook` sizes its title to (w - 116) / (len x 0.602).** At w 150 the title is about 6 px, unreadable. When the book's label carries a claim, draw the label yourself at 30 px or more, or give the book w 260 or more. Since the 12-16 machine pass `titleFit="wrap"` moves the label under the ribbon and breaks the title on two lines (25 px at w 150), and `plate_scale_check` fails a literal Rulebook title under 14 px before the render, naming the size wrap would give.
- **A shadow HeldTravel on a pale page reads as grey smears in the stills.** On parchment use a light sweep, or wrap only the list block; a full-page shadow pass looked like dirty compositing to both the judge and the editor.

### 2026-12-17 gates, critics and panel findings, knowable in advance ("Two Jobs")
- **A hypothetical needs its own colour AND its own frame, in every shot it lives in.** The pricing what-if (a faceless violet "company" glove, dashed violet tags, a violet WHAT IF bracket) read as hypothetical only where the bracket was on screen; Gate 0B round 1 failed the inserts that dropped it. Put the bracket on every hypothetical shot and never fade it, and keep the real actors' words (a lawmaker's "no", a THEY SAY tab) in paper and ink, never in the hypothetical colour.
- **A real finding never shares a shot with the made-up actor.** The national FTC study staged with the violet company glove on the laptop tied the illustration's company to the study's real firms (film editor, cut 1). Stage a sourced finding with only its own props.
- **The hand on the mouse is the person the finding is about.** Gate 0B round 2 caught the company glove on the mouse, which inverts "your mouse movements set your price". Whose hand moves is a claim. And the hand must MOVE the cursor: 12-17 S4 drew a static hand beside a cursor on its own loop and all three seats called it frozen. Since the machine pass of 2026-12-17, draw it with lib `MouseHand` and the cursor with `MouseCursor` at `cursorAt(mousePath(f, keys), map)` from the same keys, so they can't disagree (look-dev `MouseHandLook`).
- **A sorting line sorts by the claim's own criterion.** A line between "ferry" and "price" argued against pricing in general; the op-ed's line is personal data. Put the data-carrying object on the far side, and leave the plain sale price with the person.
- **A slip handed to a person lands in the hand, not on the head.** Check the end pose against the figure's head y (feet y minus 454 x scale).
- **A local tag component must not be named `Label`.** text_fit, plate_overlap and zoom_clip read a component named Label as the house Label/Type geometry contract and fail the whole file when it is local. Name it anything else (Slip). Since the machine pass of 2026-12-17 the gates read a local `Label` with no `Type` beside it (and a local `Scope`, `Plate` or `Type` whose props take no `text`) as an ordinary component, so the old name no longer fails the file, but a distinct name still reads better (`tests/test_local_component_names.py`).
- **A beat that opens a shot is measured on the shot's frames 1 to 9.** An action eased from the beat minus 4 frames is mostly done before that window; a slide of the largest object is solved out as camera. Put a second travelling object (a gull across the glass, a screen waking, a glove swooping in) inside frames 1 to 9.
- **The 9:16 floor under the caption needs a job in every shot**, a crate, a rug, a cart's wheels; a top-down table needs its cluster scaled to fill the middle third.
- **A counter never rolls from one sourced figure to another.** 12-18 rolled 7,191 (2024) up to 8,939 (2025) and showed eight figures the bid never printed for 2.3 s under the spoken 8,939 (editor error, round 1). Drop the wheels in already reading the spoken figure, and give the comparison figure its own labelled line.

### 2026-12-18 gates, critics and panel findings, knowable in advance ("The Blank Row")
- **A boarded camera move at the rehook must render, not just exist in code.** S5's focus rack and creep onto the bare ACCURACY stick were in the board and in round-3 source, yet all three seats and the flow-critic saw a held 2.7 s frame (11 percent changed, mostly lamp flicker). A 4 px blur racked to 0 doesn't read at evidence scale. Rack from 10 px or more, add a creep of 4 percent or more, and check the action strip's changed share before the cut.
- **A plate held into the credits ghosts through a translucent credits band.** The BIDS DUE plate showed under the CC BY 4.0 line in rounds 2 and 3. End every scene plate before the credits card starts, or give the band an opaque fill.
- **The hook caption box sits over the hero's lowest labelled row.** At 2.0 s the caption clipped Dotty's fourth-row label to a fragment (two seats). On a hero whose body carries text, lift the hero or keep the lowest label above y 1250.
- **Every ink tap or mark that lights on screen gets its own sfx event.** One event per beat left two dry taps silent at 27.97 and 28.27 s. Split the beat or board a second event.
- **Held hero closes need idle life.** Dotty at 36.9 to 41.8 s held one pose (6 percent changed), named by two seats. Give the closing pose breath and a weight shift with gain 1.8 or more from the first frame of the hold.

### 2026-12-25 gates, critics and panel findings, knowable in advance ("One Desk at a Time")
- **Every plate states only what a claim says, qualifiers included.** The closing plate FOR NOW · MOSTLY THE TEACHER'S CALL came from angle.json's one_point, not from a claim, and c7 (AI generally not recommended or allowed in most classrooms) contradicts it. It passed claims_contract, board_claims_check, Gate 0 and three editor reads, and only seats 2 and 3 of round 4 caught it, which cost a whole fifth round. Before a plate goes in, name its claim id and check that each quantifier (mostly, only, all, generally, most, for now) is in that claim's `spoken` or `verbatim_source`. The angle's one_point is a thesis for the room, never plate copy; read it against claims.json before Phase 4 starts.
- **A grid shot fills the frame down to the caption band and below it.** S2's 3x3 laptop grid sat in the top two thirds and left about 450 px of bare floorboards under the caption (all three round-5 seats). Shift the grid down, push in about 10 percent, or dress the floor under the caption (a desk front, a rug, chair legs).
- **A rise or pullback to a building keeps the building centred and the sky dressed.** The dollhouse pullback (17.4 s) and the final rise (40.6 to 41.4 s) framed the house low with about 500 px of flat sky above (two seats). Frame it 15 percent tighter or give the sky a job (stars, an aurora band, a far ridge).
- **A plate never swaps its text mid-shot.** LOGAN MULLUN · ONE PARENT re-faded into ONE PARENT · CRITICAL THINKING inside S6 (j1). Give the second fact its own slot, or cut the shot on the swap.
- **A prop that rests between storeys gets a ledge and a contact shadow.** The S3 pencil on the floor slab read as stuck in the wall (j3).

### 2026-12-24 gates, critics and panel findings, knowable in advance ("Your Thumb Takes Back the Photo")
- **A voice or sound ripple is drawn big enough to see at phone scale.** S6's Siri voice ripple was invisible to the flow critic on both rounds. Draw the rings at least 120 px across at their peak, 4 px strokes, in a colour that holds 3:1 against the dusk sky, and let each ring travel for at least 0.4 s.
- **A plinth or floor band never fills more than a quarter of the frame.** S3's award-tile plinth left 35 to 40 percent of the frame as flat concrete (flow critic), and the same lower third repeated across the studio frames. Crop or raise the camera so the subject fills the middle half, and texture any floor band that stays.
- **A label is never painted twice in one frame.** ANDY ALLEN sat in the header and the name box (S2), MANUAL on the top plate and the button (S4), IPHONE APP OF THE YEAR twice in S3, and an ISO header over the ISO dial tab (three seats, repeat_text advisory 7). When the object carries the word, the plate says something else or goes. Since the 2026-12-24 machine pass `repeat_text_check.py --strict` is a make_cut SOURCE GATE for the exact case: a whole plate segment of two words or more that the art also carries word for word (DOUBLE), or two identical plates (TWICE), fails the cut before the render. A partial echo and a three-surface stack stay NOTEs. The check reads the episode source only, so a word a lib prop draws by itself (DialPhone's MANUAL and ISO tabs) is still yours to look for in the probe strip.
- **A caption cue starts on or after its shot's cut.** "At 2x or 8x zoom" came up over the S6 riverbank a few frames before the cut to the S7 studio zoom (j1). Put the cut on the cue start, or hold the cue to the cut. Enforced since the 2026-12-24 machine pass: `scripts/cue_cut_check.py`, a make_cut source gate, fails a cue that starts 1 to 10 frames before a cut it crosses (captions.json against shots.json).
- **Title text on a full-frame page stays inside the square's y 420 to 1500.** S5's App Store listing put "(NOT BORING) CAMERA" across the y 420 crop line, so the LinkedIn square shows it half cut. Start a full-frame page's title block at y 460 or lower. Enforced since the 2026-12-24 machine pass: `label_footprint_check.py` (a make_cut source gate) fails any SVG label whose projected glyph box crosses y 420 or y 1500 by 6 px or more for 0.5 s, push-in included, plate or page or prop alike.
- **Bethel is open tundra on the Kuskokwim, not a spruce treeline.** S6's riverbank and the viewfinder scenes drew dense spruce (j2). Draw low willow and alder scrub and a flat horizon for Yukon-Kuskokwim Delta towns.
- **A held figure acts on its beat.** S2's Andy Allen rig (7.6 percent changed), S6's person from their own side (2.9 percent with the camera solved out) and S7's thumb hand (frozen about 2 s under the processing layer) were named by all three seats. Give every held figure an IdleFigure act channel and keep the thumb turning a detent while a layer slides in. The thumb now has a lib pose (2026-12-24 machine pass): `<Hand grip="thumb" detent={2.5}>` with the dial turned by `thumbDetent(f, 2.5).turns`, and keep the detent running under every overlay slide; figure_rig_check fails a scene-local Thumb (ThumbLook, tests/hand_thumb.tsx).

### 2026-12-23 gates, critics and panel findings, knowable in advance ("A Photo Teaches the Echo")
- **An annotation mark never crosses a chip's or plate's glyphs.** S6's dashed PendingMark ring clipped the S of SAND and the A of ABOUT 94% (all three seats, round 2), so the hero number read "AND AND MUD". Size a ring around a legend chip to the chip box plus 18 px on every side, or move the chip, and check the ring's stroke box against every text box on screen at its peak frame.
- **A flag or pole never draws through a headline plate while the plate fades in.** S6's salmon pennant crossed "SURVEYS · PER" on the HARD TO SURVEY GROUND plate (all three seats). Plant the flag outside the plate slot (y 545 band) or start it after the plate is fully in and clear of it.
- **The shaded lib Hand still reads as a mitten at film scale.** S2 and S6's labelling hand was named a paddle or mitten on both rounds by every seat (no wrist, no knuckle shading, bead fingers). Show a sleeve and wrist, keep the hand at 180 px or more, and put the marker in the fingers, not on the palm.
- **The AI character keeps a 160 px floor inside an inset.** Wedge rendered at 60 to 110 px under the sonar card in S3 (two seats), so its face and tally didn't read. Give the hero its own slot beside the card instead of under it.
- **A fading chart label clears the caption band.** S5's GULF OF ALASKA label ghosted under the top edge of the caption box at 32.9 s. End a chart label above y 1380 or fade it out before the caption starts.

### 2026-12-23 weekly machine pass (after "A Photo Teaches the Echo")

- **A plain-child IdleFigure around an act-aware character passes `act`.** The plain child is skewed as one rigid sprite, so Dotty's arms (12-18) and Wedge's eyes and blink (12-23) never acted and the seats called both held. `<IdleFigure ... cues={beats} act>` hands the pose to the character's arms, eyes, face tilt and blink (lib/figureidle.tsx, look-dev FigureActLook); figure_rig_check FAILS the plain child without it.
- **Correction to the 12-23 hand bullet: the "shaded lib Hand" in S2 and S6 was not the lib Hand.** Ep1223 drew its own episode-local `Hand` (a fist blob with four ellipse knuckles round a marker). The lib `Hand` (lib/hand.tsx, 11-28) already has the sleeve, cuff, forearm, two-segment fingers, a thumb, knuckle shading and a held-tool slot (grip 'tool', the marker as its child, tip at the work point). Draw every human hand through lib `Hand`, `MouseHand` or `CheckHand`; `scripts/figure_rig_check.py` now FAILS an episode-local hand component that doesn't, unless its body carries `hand-rig: not a human hand` (a clock or gauge hand). The lib Hand is drawn small for its `s`: on HandScaleLook (`scripts/probe_frames.sh HandScaleLook 1.3`) s 0.8 gives a fist about 110 px against the local fist's 170, so pass s 1.3 or more for the 180 px floor.
- **A walking crab's legs are driven by its travel.** KingCrab's legs held one pose while it slid across S4 (j2). Pass `travel` (the px it has walked, its x minus the start x) and the legs step in two alternating tripods whose stance feet stay planted on the ground (tests/kingcrab_gait.tsx); `scuttle` alone is a jitter in place. Keep the walk under about 10 px a frame at scale 1.15 (a stride is 74 px, so a step every 7 frames or more): S4's ease-out roll started near 24 px a frame, and at that speed any gait strobes. Use a linear or ease-in-out move, or a longer beat.

### 2026-12-22 gates, critics and panel findings, knowable in advance ("The Bar for These Ears")
- **A particle overlay never crosses a plate's glyphs.** S5's snowfall drifted a flake over the T and R of TRIALS and the seats read ".IALS" (round 3). Mask a Snowfall, PaperStorm or dust layer out of every plate and label box, or draw it behind the plate plane.
- **A plate that names an object waits for the object.** S1's THE BIGGEST CHECK SO FAR HAS EARS plate was up from about 1.5 s and the ear cups only popped at 4.18 s (two seats, round 4). Bring the plate in on the reveal key, or reveal the object first.
- **A prop's printed word clipped by a later prop reads as a new word.** A partial DRAFT ribbon behind the yardstick read "RAF" at phone size (S3, two seats). Keep a diegetic word whole or hide it entirely while it is partly covered.
- **An unspoken claim card sits a weight below the spoken plate.** The e15 broadband card held at headline weight beside the spoken TRIALS plate (one seat). Set an unspoken must-ship card in the small credit register and keep three type layers or fewer on a frame.
- **The close frame acts on the last word and settles before the ding.** S6 held 1.5 s of tail after 43.76 s with the tall check still leaning (two seats). Put a beat on the last word, centre the hero group on the safe box and end every lean by the final sfx.

### 2026-12-22 weekly machine pass (after "The Bar for These Ears")

- **A hand that writes holds its pen in grip 'pinch'.** S4's clinician gripped the magenta pencil in lib Hand's 'tool' fist, four fingers wrapped the same way, and j2 and j3 called it a mitten with no thumb-index pinch and a rigid wrist. `<Hand grip="pinch" write={1}>` with the pen as its child puts the thumb pad and the index pad on opposite sides of the barrel, the middle finger behind it and the pen in the web, and the writing cycle flexes the pen and rolls the wrist (tests/hand_pinch.tsx, look-dev GripLook). Keep 'tool' for stamp handles, gavels and levers.
- **A claimed fix names its moment in changes.md.** build_evidence now photographs every "at 39.5 s" or "from 31.30 to 31.63 s" in the newest out/panel/round<n>/changes.md with a still and a strip (filmstrip_change_at_<t>s.jpg), so write the time of each visible change that way; `--also-at` adds more.

### 2026-12-26 gates, critics and panel findings, knowable in advance ("Still in the Box")
- **A divider or rod stops short of every text band.** The S1 ink divider rose through the STILL IN THE BOX title (6.2 s) and its foot touched the caption plate's top border (9.4 s), named by all three seats. Clamp any full-height divider between the title baseline and the caption band top in every framing of the shot, the camera moves included.
- **A page or card that "sits beside" a pin is offset from it, and the frame keeps its other half dressed.** Dotty's page covered the Ketchikan pin it was meant to sit beside and a cream half-disc poked out at its edge, with 30 to 40 percent of the frame left as flat water (22.9 to 23.9 s, three seats). Offset the card by its own width from the pin and put a second map feature or the signal line in the empty band.
- **A wrapping plate breaks at its separators and drops the separator at a line end.** PROPOSAL SAYS · FAR FROM CARE · wrapped with dangling middots, and the plate covered the hero's arm (39.6 s, three seats). Size the plate to one line or break it at the separators by code, and keep it off the hero's silhouette. Enforced since 2026-12-27: `scripts/plate_wrap_check.py` (make_cut block 1) fails any `*Lines` array with a line that ends or starts on a separator and prints the corrected split.
- **A hero who transforms on a cut is on screen at the beat start.** Dotty was absent at 42.08 s and the folder popped in, so "folds herself shut" never read (two seats). Start the fold from the standing pose of the previous shot.
- **A held gap inside the hook keeps its ambience.** A 0.62 s gap at 6.2 s measured -50.4 dBFS, near dead air (three seats). Don't duck the rain bed in a VO gap under 1 s, or let the SFX tail ring through it.

### 2026-12-27 gates, critics and panel findings, knowable in advance ("Which Way It Leans")
- **A data chart that teaches a direction draws that direction in the film's own marker grammar.** Round 1 drew bare tilt markers the editor read as a false plate (Nushagak drawn as a lean the paper's Table 7 doesn't show). Scale every marker from the source table by a written formula, give the chart one key in the same UNDER and OVER grammar the hero taught, and put the formula in a comment beside the data.
- **A hold over a VO gap carries a visible move, measured, not promised.** The S5 chart hold (32.0 to 33.6 s) measured 0.9 percent change while the change list said the worst tiles pulse (all three seats and the flow critic). A pulse under about 5 percent frame change doesn't read; push the camera, land a tag or move the hero inside any hold over 1 s.
- **A music duck lowers the music stem itself.** audio_report showed the S5 duck at 32.64 s with the music stem rising 4.9 dB while the mix fell only because the VO stopped (j1, editor). Check `music_stem_drop_db` is positive for every `audio_arc.music_ducks` window before the cut. Since the 2026-12-28 weekly pass `dispatch_mix.py` enforces it: MUSIC DUCK SHORTFALL fails a duck whose music stem falls less than its planned depth (capped at 12 dB) minus 3 dB against the second before; on the Ep1227 board it names 32.64 s (-4.9 dB, needs 3).
- **A region label clears the art under it.** BRITISH COLUMBIA sat on the level dial tile at 33.1 s (j3, editor). Place a label in empty sea with its box offset from every tile box, and test the box at the S5 framing, not only at the chart's first framing.
- **A tile deck stays inside the 9:16 frame.** Two or three Lower 48 tiles ran off the right edge from 8.0 to 10.6 s (j3). Lay the chart inside x 60 to 1020 in every framing of the camera move.
- **A hold between beats is measured, and under 2 percent it fails.** (Weekly pass 2026-12-28, held-figure-motion repeat 12.) held_plan used to sample 8 frames at each board beat and nothing between, so the Ep1227 S5 chart hold (32.0 to 33.6 s, named by every seat) had no strip before the render. `held_beat_check.py --source` now adds a hold_<t>s window every second inside any gap of 1.5 s or more between planned windows, up to the last shot's end, and `--gate` fails STILL for any strip under 2 percent with the camera solved out, rig or no rig. On a scratch copy of Ep1227's plan it names hold_32.53s at 0.6 percent and nothing else. Draw a move there that changes the picture; `gain={0}` on the shot's rig if the stillness is the point.

### 2026-12-28 gates, critics and panel findings, knowable in advance ("Override Asked. Signer Not Named.")
- **A prop that stands for a document never carries a field the document lacks.** Round 1 drew a sheet headed with the RFI number and a SIGNED OFF BY field, and the editor read it as the RFI having a sign-off line, the exact thing the film says it doesn't have (round withdrawn). A sheet labelled with a real document's number shows only what that document holds. A match-cut rule lives on an unlabelled sheet, as a bare rule.
- **An Unnamed (or any) label is placed from the form's box, never from its origin, and the plate never repeats it.** The bracket's WHICH TRANSACTIONS label centred on the path origin, so it printed across the first fern pill and off the left edge (the round 1 hard blocker), while a cream plate already said the same words. Drop the label when a plate carries the words, or set `labelSide` and test it against the art under it.
- **A bracket, row or path ends before the hero it points at.** The bracket ran through Tote's body to the frame edge. End it at the last element it encloses, at least 30 px clear of the hero's silhouette at the final camera framing.
- **Two heroes never share a silhouette.** The lever rose out of Tote's body because Tote was mid-roll where the lever stands. Stage the moves so the rising prop's footprint and the moving hero's are at least 60 px apart on every frame of the rise.
- **A camera truck is budgeted against the hero's edge and the floor plates.** A 90 px truck pushed Tote past x1080 and showed the floor plate's edge. Keep every hero's right edge at or before x980 at the end of the move, and run ground and floor plates 240 px past both frame edges.
- **A reflection fades out within about 100 px of the ground line.** An unmasked mirror put a ghost row of pills and the hero under the caption card. Mask every mirrored group to the band just below the ground.
- **A string on a dark world is drawn in a light rim.** The tag's ink string vanished on the glass, so the tag read as a floating card. Any hang prop on a dark ground gets a light string.
- **A tag held edge-on never shows squashed type.** Hold the blank back or pass edge-on fast; the shelf LotTag shows text whenever the face side is toward camera.
- **A cast shadow is registered to its object at a small offset (12 to 16 px), same shape, same spin.** The S1 tag shadow sat 200 px off as a slab, and the S6 hand shadow at 40/70 px read as a second hand.
- **A closed hand is a fist: a knuckle row, finger seams, curled fingertips and a thumb**, never a mitten blob, even when dashed and faceless.
- **A ring, pulse or burst sits behind every text block in z-order.** The close's rings crossed SIGNER and SIGNED OFF BY.
- **A grip, knob or target the hand reaches for opens fully in frame** (centre at least its radius plus 80 px from the edge).
- **A pen nib lands on the blank line, its body clear of the label**, never over the last letter of the label.
- **A pen with its cap off posts the cap on its back** (`post={1}`), or the free cap reads as a second pen.
- **A negation payoff never plays a confirmation sound.** chime maps to the bank's confirmation jingles, which tell the ear "success" under NOT SAID. Use an unresolved texture (fade) or one struck bell (ding).
- **A proof plate carries its whole claim wording and its source at the cue the VO starts the credit**, at the same size as the plate before it, never a word-by-word build that leaves the source off.
- **The plate that closes a shot is complete at least 1.2 s before the cut**: start it on the beat before if the VO lands late.
- **A grounded hero's base sits above the caption band at the shot's widest camera offset.** Add the camera's largest y lift to the ground line before choosing it: S4's ground at y1225 plus a 190 px rise put the lever pedestal and Tote's wheels behind the caption box (y 1336 up), round 2 j1.
- **A chip asserts only what a claim's on_screen wording carries.** "NOT BUILT" said more than ma-15's "no RFP or award on record" (the notice page only). Build chip text from the claim's own words (ASKED ABOUT, NO AWARD LISTED).
- **A hand reaching in from off frame has a forearm that leaves by the nearest frame edge**, in a light cuff that doesn't read as a figure standing in the set. Size `arm` so the sleeve's end is outside the frame at every frame of the reach, entry and exit included.
- **A character's glance is set with its eyes, not its head lean alone.** Check `look`'s sign against `facing` on a probe crop: on Tote, `look` > 0 moves the eyes screen-left when facing right.
- **Saturated aurora in the brand's field green breaks a "fern only on the fields" rule**; sky glows use the world's violet-grey.
- **The dashed absent-hand enters fully in frame by the first second of its line**, never cropped at a corner, and rocks as it searches.
- **Round 3 leftovers (the cut shipped at median 7.34 with these, all knowable in advance):**
- **A dark world's floor below the caption band is never empty.** S2 and S4 left y 1470 to 1900 (22 to 35 percent of the 9:16 frame) as bare glass for 20 s, named by all three seats and the flow-critic. Lower the ground so the hero's base sits just above y1336 at the widest offset and run a foreground layer (reflection band, near props, field rows) through the bottom fifth.
- **The hero's face stays clear and in frame on every beat it acts.** A satchel note card covered one of Tote's eyes and the CONSENT button touched its head at 14.6 s, and the left edge cropped its body at 10.4 s. Keep carried props off the face plate and the hero's silhouette at least 40 px inside both frame edges.
- **A reach-in sleeve is a cuff of 40 to 60 px at the frame edge, nothing more.** Round 2's rule was applied as a lighter colour and a shorter arm, and three seats still read a forearm about 250 px long. Measure the visible sleeve on a probe crop before the cut.
- **A parallel headline pair takes matching punctuation** (OVERRIDE ASKED. with SIGNER NOT NAMED. both closed or both open).
- **Every hanging string ends at an anchor on every frame.** The OPINION card's string stopped in mid-air near y730 once the hand left, and the S3 LotTag string dropped from the frame top across the card border. Parent a string to a pin, nail or the object it hangs from, never to the frame.
- **A hang prop clears the caption band by at least 16 px at its lowest swing.** The NO OBLIGATION TO BUY tag bottomed at y1330 against the band top at y1336.
- **A concession plate lands at the start of its VO cue.** The ma-12 tag arrived at 29.9 s on a 26.72 s cue, so the fair case played most of its line with no plate.
- **A chip that states an absence carries its attribution and reads at phone size**, 28 to 30 px in cream or a bright tint, never 22 px periwinkle on near-black hard against the frame edge.
- **A label is never crossed by the prop moving toward it.** The grip covered SIGNER ("SIGNE") for a few frames at 42.4 s. Set the label on the far side of the mover's path.
- **No three elements meet at one point.** The pen barrel, the lever grip and the WHICH TRANSACTIONS plate touched at 26.2 s, and the lever pedestal sat on the fern pill row with its shaft through a pill at 14.6 s. Stage props in separate planes with 30 px of air.
- **A camera landing overshoots 6 to 8 px and settles in 0.3 s**, and a held world plate keeps ambient life (aurora drift, star twinkle, a field shimmer). the_camera_3 and chip_4 measured 4.0 and 3.9 percent as frozen plates.
- **The hero is finished to the props' level** (core shadow, rim, contact shadow). Tote's flat plum fill lagged the lever's specular and the tag's bevel in the same frame.
- **The first caption never lands over moving type at frame 0.** It covered the spinning tag's text for a few frames.
- **A strip under 4.5 percent is a frozen plate, rig or no rig.** (Weekly pass 2026-12-29, held-figure-motion repeat 13.) The 2 percent STILL line passed every strip the 12-28 panel called frozen: chip_4 3.8, tote_12 4.1 and the_camera_3 4.0 on the master, while the beat strips no seat called held read 4.6 to 5.3. `held_beat_check.py --gate` now fails STILL under 4.5. A rig on one prop doesn't lift a whole glass world: give the world layer its own idle (stars twinkling, pills bobbing 2 px out of phase, an aurora drift) so the plate breathes while the hero acts.
- **After the last word the art carries the change, not the type.** (Weekly pass 2026-12-29, static-credits-dead-tail repeat 5.) Ep1227's 44.2 to 46.0 s tail read 6.8 and 7.8 percent as drawn but 2.5 and 2.6 with type and plates hidden, and j1 called it idle picture before the credits. `held_beat_check.py --gate` now fails TAIL STILL for any strip reaching past the last spoken word under 4.5 percent with type hidden. Land the end shot's last drawn action on or after the last word (a hero settle, a prop arriving), or `gain={0}` on the shot's rig if the stillness is the point. The 10 s credits floor and backdropDim are unchanged.

### 2026-12-29 gates, critics and panel findings, knowable in advance ("Nothing To Lean On")
- **The caption card is a cover.** Round 2's S7 hard blocker was type on type under the caption card, and label_footprint passed it because the probe exempted the card from covers. CaptionBar now carries `data-caption="card"` and counts as one. Budget every hero, bowl and tag above y1336 at the shot's widest offset (the r3 S7 crane went to 400 and the room lifted 245 to clear it).
- **A figure that is struck in several blows makes a sound on every blow.** Round 2's flow-critic heard one hit under five punches. A board beat may carry `sfx_hits` (onsets after its own), and the mixer plays the take again at each, 2.5 dB softer.
- **A struck figure never pauses on a broken number.** The $725,000 punched as $725 then ,0 ,0 ,0 shows $725,0 and $725,00 on paused frames (r3 editor and flow). Strike the whole thousands group in one blow.
- **A hang tag that closes a shot reads for its full floor before the cut, measured on the cut.** The S4 GOAL · LESS DIESEL tag swung on at 23.9 s against a 25.40 s cut, about 1.5 s against the 1.8 s floor, named by all three seats. The engine cuts on VO line starts, so take the floor from the engine's cut time, never the board's shot start.
- **An open loop's span is measured from the frame the plant is first visible to the pay's sound.** The board read 35.1 s and the cut measured 34.3 to 34.4 s (j2, j3) because the hook shows at S2's first frame, not its beat. Plan the span with 1 s of margin.
- **Debris and sparks spawn under the attribution row in z, never over it.** S3 chips crossed PROJECT AWARD · PER UAF at 18.3 s.
- **A rack-focus beat moves something you can see.** The empty-hook rack focus at 14.8 to 16.2 s read as a 1.2 s freeze: a blurred plate and a hook that barely creeps. A swing of 15 to 20 degrees with a decaying overshoot reads, a 3 degree creep doesn't.
- **A comparison scale keeps both pans in frame.** The Genset bowl and genset were cut by the left edge in S4 and S7 (j1, j3), and the tag hung over the Genset it labels.
- **A hand in a work glove keeps a thumb and a grip silhouette**, never a knot of rounded loops (j2).
- **A small hero under a haze layer sits in front of the haze in z**, or it washes to a ghost (S6, j2).
- **A planned sound swap is verified in sfx_events.json before the change list claims it.** The 16.27 s engraving still played paper_v1 after the change list named a cutter sizzle (j3, flow).
- **The film uses both faces of the type system.** Every plate, chip and caption was mono and no Fraunces display moment appeared (j1, j2). Give the headline or the pay plate the display face.

### 2026-12-30 gates, critics and panel findings, knowable in advance ("Every Bear in a Box")
- **A cut drops every layer of the shot it leaves.** A column of white ruler ticks from S3's inspection frame hung on the right edge of S4 from f752 (x 1025-1080), named by all three seats and the flow-critic. When a shot slams in over the last one, clip or unmount the old shot's rails, rulers and ticks at the cut, and probe the first frame after it.
- **A transition opens onto the real next shot, never a stand-in.** The S2 to S3 iris showed a flat, unlit proxy of the inspection frame for about 9 to 14 frames (f522-535), then the lamp, Brack, boxes, tape and caption popped in on f536 (all three seats, editor, flow). Render the destination scene's own first frame inside the aperture, let the aperture visibly grow, give the open its own sound, and fade the outgoing shot's plate before the aperture opens.
- **A pull-out through a tile never shows the tile's rectangle.** The S1 to S2 rise read as a hard-edged card shrinking over the orbit plate, a zoom and not travel (all three seats). Feather or map the tile into the ground it leaves, with matching texture and a cloud pass over the seam.
- **The subject stays in its box on the line that names it.** S6 b21 slid the whole bear out of Brack's box, so the hero box sat empty under "Not every box a bear" (j2, flow). A peek moves the head and keeps the body pinned. The same rule holds for the camera: a truck keeps the beat's subject in frame (S3 truck lost Brack at 22.5-23.5 s, j2).
- **The picture agrees with the number the caption says.** Under "boxed 100 percent of bears" two of three bears sat unboxed until 4.23 s (j1, j2). Land every visible subject's box on the spoken figure.
- **A colour that means "empty" means it everywhere.** A grey box with a bear in it on the S5 monitor muddied the 35 percent read (j1); queued boxes get their own pending style. And a shot's end state carries into the next shot showing the same field (S4's wilted greys reset to cyan on the S5 monitor, j2).
- **Wilted or false-alarm boxes never cross a live box.** Grey brackets cut a cyan face tab and formed an X at f830 (all three seats). Lay the field on a jittered grid with about 30 px clear between boxes.
- **A payoff two-shot breathes.** S6 b20 changed 8.6 percent across its strip (j1, j3). Give the hero a visible breath and the secondary object a slow reaction, and keep 60 px of margin on the end push (the grey box reached x 1062, j3).
- **The hand matches the props' finish and never freezes.** Stacked sausage fingers with no knuckles or shading, pixel-frozen for 2.3 s in the desk macro (j2).
- **The display face appears again.** Every plate was mono for the second run in a row (j2, j3). Set the hero figures or the payoff line in Fraunces with a count-up or two-step reveal. Enforced since 2026-12-31 by `scripts/display_face_check.py` (make_cut block 1): a film with no Fraunces string drawn fails before the render.

### 2026-12-31 gates, critics and panel findings, knowable in advance ("167 More")
- **A reporter's paraphrase never wears quote marks.** The cue and the S6 card put quote marks (and an open-quote glyph) on ADN's paraphrase of the Law spokesperson, which presents it as his words (editor r1). When claims.json `quotes` marks a speaker as "paraphrase", leave it out of `caption_quotes` and set it plain with a "via" credit.
- **A second official's card sits on the object their claim is about, never beside the highlighted line.** "Gov. Kreiss-Tomkins · plans to amend" under the violet AI line read muted as an amendment aimed at that line (j1, editor, flow). Name the object in the card ("plans to amend AO 360") and put it on the cover, away from the highlight.
- **A signer's title on a document is dated.** "Gov. Mike Dunleavy" on the AO 360 cover, over a cue saying "Former Governor", read as two current governors on one order. Write "signed by Gov. Mike Dunleavy, 2025", and never put a second official's card in the signer's slot.
- **A pointer lands on an object at both ends.** The b10 arrow ended on bare wall and the S7 arrowhead touched the heading's P (j1). Pin the tail to the source line, the head to a prop edge with 30 px clear of type.
- **A dissolve between two framings of one character shows two of them.** Cut or match-move, four frames at most (j1, flow).
- **A highlight is one layer.** A sweep rect over a fill rect reads as a doubled render artifact (j1). One wipe, one uniform fill.
- **A card never sits on another label's type.** The S6 ClaimChip card's bottom edge sliced the top half of the DIGITIZATION divider tab for the whole drawer stretch, one of the three order words the beat was built on (round 2, all three seats). Plan every card's bottom edge 30 px clear of the tabs and labels behind it, measured in the shot's own projection.
- **A typed card starts typing on its caption cue and finishes before the cue ends.** The S6 card dropped in blank for about 2 s, then typed "artificia" about a second behind the voice while the burned caption already showed the whole line (j2, j3). Start the type-on at the cue's start, or put the credit in first, and never leave a card blank on screen for more than 0.3 s.
- **A character close-up keeps both eyes, the mouth and the gag inside the 4:5 safe area.** Dotty's S5 shove against the bezel cropped her face at the right edge and her paperclip overlapped a wheel (j1, j3). Pull the locked frame back or move the figure in before it reads at phone size.
- **A material highlight is clipped to its object's face and opaque.** The brass band on the 346 stack was a translucent yellow rectangle that ran past the box outline with sheets showing through (j2, j3). Clip to the front-face path, fill opaque with a key-side gradient, ink outline.
- **The loop seam matches content, not only grade.** The last frame had no headline plate or tally and an empty tray, while frame 0 has both (j1). Bring the open's plates in during the final push, or hold them off the first 0.5 s.
- **A date prop shows its date while the VO says it.** The torn DEC 31 page fell blank-faced and only read on landing (j1). Print the face the lens sees.
- **An annotation bracket is three strokes and stays visible.** The S7 violet bracket drew as a stub and an L half hidden behind Dotty (j2). Top tick, vertical, bottom tick, eased on with a settle, and the character lands outside it.
- **A named prop has its silhouette.** The amendment flag read as a black post (j2). A flag is a notched pennant with a fold line, inside the safe margin. A small slip on a cover is set at 32 px or more (j1).
- **A walk is a step cycle.** Dotty's drawer walk was a scale-up glide with no steps that never passed the dividers it was meant to pass (j2).
- **When the VO doesn't speak the signer's year, the plate says "then-Gov."** The dated-signer rule's ", 2025" tagged to c-01 made claims_contract demand the year in a locked VO. Use "signed by then-Gov. Mike Dunleavy", untagged.
