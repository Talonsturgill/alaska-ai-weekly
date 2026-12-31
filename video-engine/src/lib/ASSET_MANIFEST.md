# Cast & Asset Manifest — Alaska.Ai Dispatch engine

## Grown 2026-09-02 ("The Diploma Still Has to Be Earned")

- `DiplomaPress` — `lib/credentials.tsx` — reusable characterized credential press with machine-support and human-examiner handles, parameterized seal state, DRAFT tag, dimensional die travel, anticipation/brake/impact behavior, and a carried scalloped `QuestionToken`. Built for credential, permitting, records, licensing, and approval stories. ACTIVE.
- `QuestionToken` — `lib/credentials.tsx` — reusable scalloped brass throughline token whose engraved copy can change without changing its silhouette. It preserves object continuity across abstract governance scenes. ACTIVE.
- `StampBot` — `lib/credentials.tsx` — small supporting rubber-stamp character with rejection recoil; never the default AI hero. ACTIVE.
- `DocumentFlip` + `documentFlip(progress)` — `lib/credentials.tsx` — the run's craft-system advance: a long-edge paper transition with minus-eight-degree anticipation, foreshortened edge phase, 102-degree overshoot, 90-degree settle, contact-shadow squash, optional four-tab disclosure, and carried token. ACTIVE.

The living inventory of everything the Dispatch video engine can draw. **Every run
reads this FIRST and CASTS from this shelf by default** — reuse with fresh staging is
the point of the library (see the library mandate, `prompts/dispatch_routine.md` §4.3a,
rebalanced 2026-07-20). Grow it when a story finds a real gap, and register every
addition here in the same commit. Composition freshness comes from the storyboard
fingerprint + camera + staging, not from re-drawing the cast.

When you add or upgrade an asset, update this file in the same commit. Keep entries
one line: `Name — kind — file — params/poses — status`.

## Characters (people)
- `Character` — human rig — Character.tsx — poses: stand/arms-crossed/point/panic/raise (raise NEW 2026-07-20b: one arm thrust high w/ micro-sway, scenes mount a prop at the raised hand); emotions: neutral/angry/worried/shock/smug; outfits: parka/suit/worker/puffer/flannel/vest/referee (referee NEW 2026-07-20b: cream shirt w/ ink official stripes + collar + brass whistle on a lanyard); headgear: bare/beanie/cap/trapper/hood/hardhat (bands raised off the eyes 2026-07-18b, no more 'burglar mask'); `talking` prop = TalkMouth lip-flap; form-shaded + rim + contact shadow. FINISH PASS 2026-10-02 (two panels running graded the cast below the props): the coat is a garment with a shoulder line, a waist and a hip (`BODY`, hem no wider than the shoulders) and a set-in sleeve seam; face, hands, coat and sleeves carry CEL STEPS (a crisp core shadow, hard key highlights, bounce light) to match the brass; hands are one silhouette with a thumb and finger ends; hair is a lit material (sheen band, underside, strands); beanie, hood and trapper are filled shells above the brows (they drew as wire crescents over a bald crown) and `worker` + bare wears the hard hat off the eyes; the skin shade derives from the skin, so deep skin tones shade darker instead of paler; ALL shading is in WORLD space, so a `facing={-1}` figure is lit from the screen's left like the props (`lightWrap` is now only a dimmer); eyes look the way the figure faces. Look-dev: `RigLook` (cast vs the brass NIR reader at film scale) and `RigHoldLook` in RigLook.tsx — ACTIVE

## Characterized objects (heroes with a face / bespoke silhouette)
- `ServerMachine` — the data-center/AI antagonist — kit.tsx — emotions: greedy/focused/nervous/shock/ghost; tints: steel/copper; `talking` prop = lip-flap — ACTIVE
- `MachineShadow` — faceless institutional monolith (no face, deliberately cold) — Episode.tsx (2026-07-18) — form-shaded + brushed metal + rim + contact shadow — ACTIVE
- `Sourdough` — NET-NEW 2026-07-19 — personified regional power plant hero, warm/rounded/blocky (deliberate shape-language OPPOSITE of ServerMachine/MachineShadow's cold rectilinear institutions) — kit.tsx — emotions: proud/confident/faltering/frozen; `glow` 0..1 drives his furnace-window-chest emotional tell (dims at a story's turn); `accent` 0..1 for VO-emphasis reactivity; form-shaded + rim + contact shadow — ACTIVE
- `Cell` — NET-NEW 2026-07-19 — battery-storage sidekick on sled runners, a genuine parallel-bet visual (grid-modernization hedge) — kit.tsx — `chargeLevel` 0/1/2 charge-bar face; form-shaded + rim + contact shadow — ACTIVE
- `SatelliteEye` — NET-NEW 2026-07-23 — the imaging-satellite AI-presence hero for "Counting Belugas From Orbit" (NOAA GAIA machine-vision). Deliberate shape language: a compact, boxy, wide-winged, EARNEST little worker looking down at Earth, the opposite of a cold institutional monolith. A single DOWNWARD camera-EYE is the emotional tell (iris dilates while `searching`, squints under `strain`, CLAMPS small+bright when `found` with lock ticks, cyan scanning to amber found). `emotion` searching/straining/found/waiting; `eyeLock` 0..1; `accent` 0..1 VO-reactivity; `scanCone` 0..1 fades a downward imaging cone; `strain` 0..1 a comic squint + faint sweat bead (satellite only, NEVER the whale). Indigo solar wings w/ cell grid + sun-glint, high-gain dish, blinking lights, thruster nozzles. Built to the depth bar (tones/FormGradient/RimLight/ContactShadow) with idle bob + blink + panel shimmer. Colour props (2026-10-24) `lensColor` (found iris, edge, lock ticks), `coneColor`, `dishColor`, `telemetryColor`, each defaulting to the original look, so an accent licence can cool it without a local copy. `idle` 0..1 (2026-10-24, default 0 = unchanged): a blink every 2.5 s that survives the lock, iris saccades and a breathing lens, a drifting brow lift, a tracking dish and a wider wing flutter, for held beats the panel read as near-static (10-21, 10-24). Measuring stand `EyeLook` (idle 0 left, idle 1 right; 8-frame cell change about 3.1 to 3.7 percent at idle 0 and 3.7 to 4.1 at idle 1, the remainder is the shared bob) — kit.tsx — ACTIVE
- `Petrel` — NET-NEW 2026-07-24 — the SAR "drone-in-a-box" hero for "The Box That Waits for You". Deliberate shape language: small, ROUNDED, WARM-cream helper (opposite of a cold institutional monolith), genuinely capable but INCOMPLETE without the pilot. Single teal thermal camera-EYE is the emotional tell. Signature interaction DEFER-TO-THE-HAND: `heading` leans/faces the drone toward a pointed direction; idle-searching drifts to the WRONG side, then SNAPS to `heading`. `emotion` cocky/eager/lost/purposeful/deferential; `eyeDilate` 0..1 (wide search -> clamped lock, with lock ticks); `accent` VO-reactivity; `heading` deg; `groundY` contact shadow. Built to the depth bar (tones/FormGradient/RimLight/ContactShadow, idle bob + blink + rotor spin) — kit.tsx — ACTIVE
- `PetrelDock` — NET-NEW 2026-07-24 — the cold slate "drone-in-a-box" the industry ships (quarantined blue-gray, rectilinear, the deliberate opposite of Petrel's warm roundness); `lidOpen` 0..1 tips the hinged lid, Petrel rises out of it in the hook + button — kit.tsx — ACTIVE
- `Vale` — NET-NEW 2026-07-20 — the GUARDIAN autonomous wildfire-response drone (hero). Deliberate shape language: rounded/symmetric/protective gunmetal machine, the opposite of the fire's chaos AND the ServerMachine's greed. A single expressive camera-EYE is the emotional tell (iris dilates scanning, CLAMPS small+bright on a lock, with lock ticks); quad rotor arms with spinning blur discs, a suppressant-tank belly with a fill gauge, landing skids, blinking running lights. `emotion` vigilant/locked/resolute/calm; `eyeLock` 0..1; `accent` reactive; `groundY` draws a contact shadow when landed; idle hover-bob + blink. Built to the depth bar (tones/FormGradient/RimLight/ContactShadow) — kit.tsx — ACTIVE

## Craft advance this run (2026-07-19): every claim/format/story is a "live, tested run", not a batch script
- Fixed two real infrastructure bugs discovered while producing this run's VO (both would recur on EVERY future dispatch with numbers/dates in the script, not just this one): `scripts/vo_soundcheck.py`'s WER canonicalizer silently dropped `$`/`%` symbols and mis-split comma-grouped numbers (inflated WER on every number-heavy script); `scripts/vo_synth_gemini.py`'s `_align_wholefile` (a) passed the script's own opening words as Whisper's `initial_prompt`, which made Whisper hallucinate-skip the real audio matching it (reproduced: dropped the first ~14.6s of a real take), and (b) collapsed multi-word token expansions to word[0] only, desyncing the alignment arrays. Both fixed; see the scripts' own comments for the reproduction notes.

## Sensors (the instrument family) — lib/sensors.tsx
REGISTERED 2026-07-25 (this file existed since 2026-07-21c but was NEVER registered here, so two
runs of Gate 0D could not find its assets. That is the manifest-drift bug this run fixed.)
- `SatelliteEye` — the ORBITAL EYE — sensors.tsx — colour props (2026-10-24) `lensColor`, `dishColor`, `coneColor`, `telemetryColor`, defaulting to gold and red-orange — NOTE: a second copy also lives in kit.tsx. Prefer the sensors.tsx one; the duplicate is a known hazard (see UPGRADE_BACKLOG).
- `ListeningMooring` — the SEAFLOOR EAR, passive-acoustic node — sensors.tsx — anchor base, ribbed cylinder, mint hydrophone dome, tether float; `detect` 0..1 blooms sonar rings — ACTIVE
- `SeismicStation` — NET-NEW 2026-07-25 — the GROUND EAR, hero of "The One It Didn't Hear". The shelf had an orbital eye and a seafloor ear but nothing that listens to the GROUND. Deliberate shape language: SOFT ROUND INSTRUMENT against HARD ANGULAR LAND. THE TELL IS A BRASS GRAMOPHONE HORN built as a real cone in 3/4 (straight taper walls, hollow dark mouth, rolled rim, receding interior throat rings) — pass 1 drew it as a flat face-on ellipse and it read as a lollipop. `emotion` listening (lazy quarter-turn sweeps) / straining (telescopes out past comfort, rim trembles, stress lines) / missing (horn rolls down to point at the dirt, rim dented, lamp DARK) / heard (snaps rigid, rim flares, lamp fires amber with sound arcs arriving into the mouth). Also has a real FACE (brow bar that drops, two lidded eyes with highlights that TRACK via `look`, desynced blink) — pass 1 had no face and read inert. `lamp` 0..1 lights ONLY when emotion==='heard', so a lit lamp always means a detection actually fired. `heading` deg, `accent` VO-reactivity, `groundY`, `tint` so a night palette re-tints without a re-draw. Solar-panel brim, stub antenna with secondary sway, ribbed half-buried post, vent slots, bezel ticks, hard angular dirt collar. Form-shaded + rim + contact shadow — ACTIVE
- Look-dev: `StationLook` (StationLook.tsx) — the four emotional states plus NightGrade, in one frame.

## Paper & records (the interior family) — lib/paper.tsx + lib/records.tsx
NET-NEW 2026-07-26 ("The Field That Stopped in 2019"). The shelf had ELEVEN biomes and every
one was outdoors, and materials.tsx had eight substance overlays and none was paper. This
dispatch happens entirely inside an office, so both gaps were load-bearing.
- `PaperOfficeBG` — the library's FIRST INTERIOR BIOME — paper.tsx — a fluorescent-lit records
  room: a back wall of filing cabinets in one-point recession (THE DARK ANCHOR, #4A5A66), a lit
  dust column, a desk plane, and a front parallax drift of loose sheets. Params `parallax`,
  `drift`. Built against a HIGH flatness rating with an ENFORCED value ladder (10 to 12 percent L
  per depth plane) because a high-key flat-lit cream interior is the textbook beige-page recipe — ACTIVE
- `PaperFiber` — the paper SUBSTANCE (the materials.tsx gap) — paper.tsx — fiber tooth plus a pale
  ruled grid so a sheet reads as printed stock, deterministic imul hash, never Math.random — ACTIVE
- `Sheet` — a sheet with REAL BODY — paper.tsx — the numeric shadow contract lives in code, not in
  prose: 2px edge, drop shadow offset 4 down / 2 right at 22 percent, optional curled corner with a
  30 percent under-shadow. Under flat light this is what makes paper read as a solid — ACTIVE
- `TaperedCone` — the TRUE THREE-QUARTER CONE — paper.tsx — REBUILT IN PASS 2 after the panel
  raised it as a hard blocker. Pass 1 drew a dark ellipse at FULL mouth width over the body and the
  whole thing read as a black satellite dish, which is the SAME lollipop failure the 2026-07-25
  SeismicStation horn hit. The fix is three things: a much flatter rim ellipse so the camera looks
  ALONG the cone rather than down into a dish, a dark interior INSET and pushed down the throat so a
  lit rim band and both straight taper walls stay visible, and the two walls drawn as SEPARATE lit
  and shaded faces, which is what actually sells a cone when there is no dramatic falloff to help.
  `mouthW` and `stemW` are independent on purpose — ACTIVE
- `StateLetter` — the letter, WITH NO FACE — paper.tsx — a creative gate ruled the first pass a
  violation: a cartoon envelope performing a wince is a gag played BY the object that carried a
  citizenship challenge to thousands of real people. Reluctance now lives entirely in PHYSICS, an
  `open` flap that hesitates against the paper's own stiffness and flips up about its hinge. Params
  `open`, `line`, `faceDown` — ACTIVE
- `FullTapeMachine` — fixed-capacity answering machine — paper.tsx — two visible reels, a finite
  tape loop, a FULL tag on a spring. Exists so a COUNT can be felt against a KNOWN OBJECT WITH FIXED
  CAPACITY instead of as a ratio, which is how this film honoured a ban on dividing two figures that
  were different kinds of object. `fill` 0..1 seizes the reels — ACTIVE
- `FullTapeMachine` transport upgrade (2026-09-03) — paper.tsx — optional `transport: 'running'|'paused'`, absolute `pausedAt` in the same frame clock as `f`; `tapeReelPhase` integrates twelve frames of decelerating braking then holds exact phase, deterministic under seeking. Omit pausedAt for initially OFF. Keep fill constant across braking; tape remains present and pause never creates FULL. Omitted transport preserves legacy fill-driven motion/FULL behavior. Optional `bodyColor`/`accentColor` restage the shelf with legacy defaults; instance-stable React ids prevent shared-coordinate gradient collisions. No literal Sully hardware claim — ACTIVE.
- `GearLever` long-throw upgrade (2026-09-03) — props.tsx — opt-in `longThrow` attaches the upward shaft and grip to pivot (-46,14), grip at (-46,-105), driven together through -40 to +40 degrees by `pulled` 0..1. Optional `accentColor` tints the grip. Default false preserves original geometry and 40-degree motion; existing optional denial badge unchanged. A schematic control, never literal patient UI — ACTIVE.
- `GripHand` (2026-09-03) — props.tsx — ordinary articulated grip hand with four wrapped digits, opposed thumb/nail, shaded wrist, ribbed cuff and continuous sleeve extending right. `x,y` locate the actual grip center; caller-eased `reach` 0..1 offsets the hand by `400*(1-reach)` world pixels to the right, independent of optional `scale`. Optional `skin`/`cuffColor`, stable instance gradient ids. Mount after the lever and compute its world grip position so contact follows the arc; no fabricated actual control UI or cultural coding — ACTIVE.
- `RecordsMachine` — the run's HERO — records.tsx — ONE machine, not two, so its output stem has an
  antecedent before the narration references it. The intake mouth cranks wider tooth by tooth via
  `mouthOpen` while the stem never changes width, which is the entire thesis in two independent
  parameters. `strain` pops rivets one at a time and pins a pressure gauge, so the stem's refusal is
  STAGED AS MOTION rather than declared as an absence — ACTIVE
- `ThreePipeCutaway` — the SAME machine, opened — records.tsx — the thesis drawn as a physical
  ABSENCE. Pipe one inbound and pipe two outbound are fat and working; pipe three, which would carry
  a naturalization certificate back in, ENDS IN CAPPED OPEN AIR with certificates dropping onto a
  drift pile. `disclose` staggers the reveal so the capped pipe is the LAST information; `lock`
  slams a pawl onto the date wheel. KNOWN WEAKNESS: two panel judges found the capped pipe still not
  legible enough as an absence at sampled frames. Next pass should scale the pipes up, label the
  capped end, and animate flow in one and two so the dead one reads by contrast — ACTIVE

## Under-ice (the library's FIRST SUBMERGED WORLD) — lib/underice.tsx
NET-NEW 2026-07-30 for the Arctic Mobile Observing System Dispatch (ONR Year 9, 91 FR 46055). Two
real gaps justified this rather than inventing net-new work: the shelf had an orbital eye, a seafloor
ear, a ground ear and two aerial machines but NO MACHINE THAT SWIMS, and NO SUBMERGED BIOME existed, so a story set under a metre of sea ice could not be
staged at all.
- `IceGlider` — the run's HERO, the UNDER-ICE SWIMMER — underice.tsx — Shape-language decision that
  drives the whole asset: a buoyancy-driven glider HAS NO PROPELLER, so its verb cannot be thrust, it
  is PITCH AND SINK. That is drawn literally as a slow sawtooth on an irrational period, and the tail
  is deliberately BARE so the missing propeller reads as a design fact rather than an omission.
  `emotion` gliding / listening / hibernating / lost / fixed, carried by THREE things at once because
  one eye was not enough to read at frame size (the same lesson as the 07-25 SeismicStation horn and
  the 07-26 TaperedCone): the iris (real 8 to 20 range, CLAMPS small and bright on `fixed` meaning the
  machine knows where it is), the body attitude (yaw wanders on `lost`, squares up on `fixed`), and a
  BROW BAR whose angle carries the state even when the eye is dark. `pitch` overrides the sawtooth,
  `ping` + `pingFrom` bloom inbound acoustic arcs ARRIVING from a bearing (this machine receives, it
  does not emit), `eyeLock`, `rime` creeps frost from the tail forward as it sits still, `accent` VO
  reactivity, `gain` freezes vitals for a held beat. Mid-body swept wings drawn as separate lit and
  shaded faces, CTD sensor stack on the spine, pressure-hull seams, payload bay. Routed through
  vitals(). Taste-looped 4 passes — ACTIVE
- `UnderIceBG` — the THIRTEENTH biome and the first submerged one — underice.tsx — inverts every other
  biome in the kit: the bright hard detailed plane is the CEILING and depth falls away below into near
  black, with an enforced value ladder so three depth planes separate inside one hue family (the
  flat-blue trap an underwater scene falls into by default). The jagged underside is ONE CONTINUOUS
  POLYGON of mostly-flat runs punctuated by three irregular pressure-ridge keels. HARD-WON: pass 2
  drew 22 evenly spaced outlined triangles and they read as decorative BUNTING, pass 3 made them a
  uniform sawtooth and it read as a ZIPPER. A rough edge has to be part of the slab silhouette, not a
  row of separate objects under it, and it needs flat runs for the keels to read against. `lead` opens
  a crack of daylight overhead, the only warm colour available down here and therefore the strongest
  focal signal in frame, so spend it once. `iceY`, `parallax`, `motes`, `hue` — ACTIVE
- `AcousticSource` — the moored 900 Hz navigation source the glider listens FOR — underice.tsx —
  deliberately hard and vertical against the glider's soft horizontal drift: seabed anchor, taut
  mooring line, ribbed transducer can, `pulse` emits expanding rings. The emit/receive split is a
  deliberate pair with IceGlider's inbound arcs — ACTIVE
- `RingedSealGhost` — the UNFILLED CONTOUR, net-new 2026-07-30 — underice.tsx — added mid-run after
  the Gate 0D art critic caught that beat 19 needed this animal and the shelf's marine mammals were
  Beluga, Orca, Humpback, Walrus and SeaOtter, so the one ESA-threatened species the film names was
  about to be improvised as an ellipse. THE FOURTH SHAPE GRAMMAR: in a world where every object is
  form-shaded, UNSHADED is itself a grammar and it is this film's whole thesis. Three things make the
  absence read AS absence rather than as an unfinished asset, which is the live known weakness on the
  07-26 ThreePipeCutaway: the contour is DASHED (a solid outline reads as a style choice, a dashed one
  reads as not filled in), the interior is a true void with no hatch, and the caller supplies a label
  so the absence is named rather than inferred. Ringed-seal tells drawn as outline only: pale flank
  rings, roman muzzle, whiskers, an eye that is a hole rather than a dot, splayed rear flippers.
  `dash` can solidify it for any future non-absence use — ACTIVE
- Look-dev: `UnderIceLook` (UnderIceLook.tsx) — all five glider states, the biome, and the source in
  emitting and silent states, in one frame.

## Fauna (the Alaska bestiary) — lib/fauna.tsx
- `Moose` — land — fauna.tsx — emotion: calm/wary; idle head-bob/ear-flick/tail; palmate antlers; form-shaded + rim + AO — NEW 2026-07-18; `bumpKick` 0..1 NEW 2026-07-19: a comic bumped-indignant-recover reaction pose (squash-and-stagger, pinned ears, wide indignant eyes, antler wobble, impact stars); `alert` 0..1 NEW 2026-07-20: ears perk fully UP+forward, head/neck RAISES, nostril-flare sniff, pupil tracks upward — the OPPOSITE motion from bumpKick's lateral recoil (a watching-the-sky pose), used for the drone-watcher gag — existing-asset new-pose growth quota; REDRAWN 2026-11-18 (machine pass) from Ep1003's reference BullMoose after J1 and J3 read the shelf moose as a bison and docked it for sliding on frozen legs: long pale stockinged legs, high shoulder hump falling to a low rump, long drooping head with the overhanging muzzle, dewlap bell, palmate antlers, same footprint; `walk` (frames walked) drives a jointed lateral-sequence gait with body rise and head nod, `stride` 0..1 eases it, `graze` 0..1 swings the head down to browse; look-dev `MooseLook` (scripts/probe_frames.sh MooseLook 0,0.27,0.53,0.8,2.5). A travelling moose takes `walk`
- `Raven` — air/perch — fauna.tsx — mode: perch/fly; head-tilt, throat hackles, wing-beat cycle — NEW 2026-07-18
- `BaldEagle` — air — fauna.tsx — soaring, fingered primaries, white head/tail, yellow beak — NEW 2026-07-18
- `Salmon` — water — fauna.tsx — SOCKEYE v3, REBUILT 2026-07-21 (fish-mastery session) on the shared lib/fishcraft.tsx realism engine (owner: "salmon are silver and scaly and shiny... master the fish artwork"): ocean phase = CHROME default hero look (countershade ramp, shingle scales, faded spec band + hard glint, iridescence, belly bounce), spawning = scarlet body + olive head + male hump/kype via `kype` 0..1, drab unspotted tail; carangiform traveling-wave swim (`swim` 0..1), gill pulse, rippling fin membranes, `caustics`. Taste-looped 8 rounds — ACTIVE
- `Coho` — water — fauna.tsx — NET-NEW 2026-07-21 (fish-mastery): the silver salmon; ocean = brilliant chrome w/ small black spots on back + UPPER tail lobe only (the coho tell), spawning = dark olive head/back + maroon flanks + modest hump; white gum line detail; fishcraft engine — ACTIVE
- `RainbowTrout` — water — fauna.tsx — NET-NEW 2026-07-21 (fish-mastery): olive back, THE pink lateral stripe + rosy cheek, 46 deterministic small black spots above the line + spotted dorsal/adipose/BOTH tail lobes, squared spotted tail, small mouth ending under the eye; fishcraft engine — ACTIVE
- `Halibut` — water — fauna.tsx — NET-NEW 2026-07-21 (fish-mastery): Pacific halibut, right-eyed flatfish side-on; elongated-diamond camo body w/ deterministic mottle, BOTH eyes stacked on the eyed side, undulating tapered dorsal+anal fin fringes (the swim), broad crescent tail, high-arched lateral line over the pectoral; `swim`, `caustics` — ACTIVE
- `Grizzly` — land — fauna.tsx — NET-NEW 2026-07-20c (asset-library session, UPGRADE #2): purpose-built anatomy PER STANCE (all4: horizontal bulk, hump highest, head slung forward; stand: upright pear-trunk tower, planted hinds, dangling clawed forepaws; fish: head dropped to the waterline + water hint); emotion calm/alert; roar 0..1 head-throw + jaw; breath/sway/ear idles; fur break-up detail; form-shaded + rim + AO. Taste-looped twice (v1 potato-pose redone). fish stance not yet frame-checked — verify before first on-air use — ACTIVE
- `Caribou` — land — fauna.tsx — NET-NEW 2026-07-20c (asset-library session #2): barren-ground caribou, lighter/leggier than the moose; species reads = pale chest mane + tall C-swept beam antlers w/ forward brow shovel (1.55x, sized in taste pass 2) + pale muzzle + dark socks; `trot` 0..1 diagonal-pair trot with head pump over graze idle; emotion calm/wary; form-shaded + rim + AO. Scatter at depth for a herd — ACTIVE
- `Orca` — water — fauna.tsx — NET-NEW 2026-07-20c (asset-library session #2): killer whale; species reads = TALL upright dorsal blade (rebuilt in taste pass 2 from a stub) + bold white eye patch + white belly sweep + gray saddle; `surface` 0..1 arcs a porpoising breach w/ blowhole spray; swim undulation, sculling pectoral, fluke follow-through; form-shaded + rim — ACTIVE
- `Puffin` — air/coastal — fauna.tsx — NET-NEW 2026-07-20c (asset-library session #2): horned puffin, upright tuxedo build (big head, short body = endearing); white face disc + oversized orange/yellow parrot bill + orange feet; `flap` 0..1 fast wing whirr; waddle-shift + head-tilt + blink idles; cleared taste loop first pass ; REBUILT 2026-12-03 machine pass (puffin-reads-penguin: at 0.6 in Ep1203 S6 a judge read it as a penguin): a tall triangular bill as deep as the face (grey-yellow base plate, red-orange blade, two pale grooves, gape rosette), a red eye ring and the line behind it, a black collar parting face from breast, big orange webbed feet drawn over the belly pointing forward; proof SeabirdLook at 1.4 and 0.6 — ACTIVE
- `Gull` — air/coastal — fauna.tsx — NET-NEW 2026-12-03 machine pass (promoted from Ep1203, which had to draw its own because the shelf had none): glaucous-winged gull, white head and body, grey mantle, yellow bill with the red gonys spot, pink legs; `mode` fly (M-wing beat, `flap` 0..1, 0 glides) or perch (wings folded, breath, head bob); `facing`; proof SeabirdLook (fly and perch at 1.2 to 1.3 and 0.6) — ACTIVE
- `Wolf` — land — fauna.tsx — NET-NEW 2026-07-20c: gray wolf, level topline + deep chest, grizzled saddle BAND (taste pass 2: v1's saddle read as a crater), straight bushy tail (the wolf tell), cream legs/belly, amber eyes; `howl` 0..1 (muzzle skyward, closed eye, open throat, breath puff), `stalk` 0..1 (head below shoulder, crouch, ears pinned), emotion calm/alert; breath/ear-swivel/tail idles — ACTIVE
- `RedFox` — land — fauna.tsx — NET-NEW 2026-07-20c: flame-red coat, black stockings + ear tips, white bib/cheek/tail-tip (diagnostic), huge radar ears, near-body-length lush tail; `pounce` 0..1 arcs the full mouse-jump (crouch -> vault -> nose-down dive); light-bounce/ear-radar/tail-curl idles; cleared taste loop first pass (best first-pass of the session) — ACTIVE
- `DallSheep` — land/alpine — fauna.tsx — NET-NEW 2026-07-20c: snow-white mountain monarch; massive amber curl horns w/ growth ridges (`ewe` swaps to spikes), roman nose, wool scallop texture, dark hooves; `graze` 0..1 drops the head w/ jaw chew; breath/ear/weight-shift idles; cleared first pass — ACTIVE
- `SeaOtter` — water/coastal — fauna.tsx — NET-NEW 2026-07-20c: floats on its back w/ paws cracking a shell on its chest (`withRock`, tick-tock beat + splash), whisker twitch, kicky webbed feet, waterline hint; `mode` float/dive; pale face fur; cleared first pass — ACTIVE
- `Humpback` — water — fauna.tsx — NET-NEW 2026-07-20c: `mode` cruise (surfacing back + V-mist blow) / breach (arcing clear, LONG white pectoral flung, throat grooves, tubercle knobs, spray sheet) / fluke (the classic tail-up dive w/ scalloped white-under flukes + water drip); cleared first pass — ACTIVE
- `Ptarmigan` — land/alpine — fauna.tsx — NET-NEW 2026-07-20c: the state bird; `season` winter (all-white + black tail edge + red eye comb) / summer (mottled brown); feathered snowshoe feet; pecking-bob + head-jerk idles; `flush` 0..1 startle wing-burst w/ snow poof; cleared first pass — ACTIVE
- `KingCrab` — water/comic — fauna.tsx — NET-NEW 2026-07-20c: Bering Sea money crab; spiky carmine carapace, googly eyestalks, one OVERSIZED snapping right claw (`clawSnap`), six wave-phase scuttle legs (`scuttle`); cleared first pass — ACTIVE UPGRADED 2026-12-23 (machine pass, queue held-figure-motion repeat 7; 12-23 S4's crab slid with its legs in one pose, j2 "a sliding sprite"): new param `travel` (px walked in the parent's x, its x minus the start x). When set, the legs step in two alternating tripods (exported `crabGait`, `CRAB_REACH` 16, `CRAB_LIFT` 18; a stride is 64 local units) whose stance feet slide back at exactly the body's speed so they stay planted in world space and on the ground line, the body rides up on each push-off and the claws swing with the stride; `scuttle` is ignored. Unset, the markup is byte-identical to before. Keep the walk under about 10 px a frame at scale 1.15 or the gait strobes. Look-dev `CrabWalkLook`, proof `tests/kingcrab_gait.tsx`.
- `Mosquito` — air/comic — fauna.tsx — NET-NEW 2026-07-20c: the unofficial state bird, built for comic beats; comically long proboscis, red eye, whiny wing blur, striped abdomen, dangly legs; `divebomb` attack arc, `swat` tumble w/ dizzy stars; cleared first pass — ACTIVE
- `SledDogTeam` — land — fauna.tsx — PROMOTED 2026-07-20d out of Episode.tsx (built 07-18): gallop gait (two-segment folding legs, suspension bound), 180° motion smear via `vx`, form-shaded amber coats, gang line; `dogs` 1-6 sets the string length — ACTIVE
- `Lynx` — land — fauna.tsx — NET-NEW 2026-07-20d: the snow ghost; black EAR TUFTS + wide facial ruff + stub black-tipped tail + snowshoe paws; `stance` sit (seated triangle, rebuilt pass 2) / stalk (belly-low creep w/ folded Z-legs); slow blink, ear-tuft swivel, tail twitch — ACTIVE
- `MountainGoat` — land/alpine — fauna.tsx — NET-NEW 2026-07-20d: chalk-white shag w/ pantaloon fringe, chin BEARD (swaying), short BLACK recurved spike horns (deliberately distinct from DallSheep's amber curls); `stance` stand / climb (24° grade on a drawn cliff ledge); cleared first pass — ACTIVE
- `BlackBear` — land — fauna.tsx — NET-NEW 2026-07-20d: deliberately the anti-Grizzly: NO hump, straight roman face, tall attached ears (pass 2: tucked into the skull), glossy blue-black w/ tan muzzle + small chest blaze; `stance` all4 / stand, `sniff` lifts the nose; stand paws edge-lit + breaking the silhouette (passes 2-3) — ACTIVE
- `Walrus` — coastal — fauna.tsx — NET-NEW 2026-07-20d: hauled-out blubber mound w/ skin folds, long white TUSKS, bristle mustache pad, bloodshot eye; `huff` 0..1 rears chest+head TOGETHER about the tail base (pass-2 rebuild after the body deformed apart from the head) w/ breath puff; rear-flipper flap idle — ACTIVE
- `Beluga` — water — fauna.tsx — NET-NEW 2026-07-20d: white whale w/ bulbous MELON (wobble idle), NO dorsal (ridge line), permanent upcurved smile; `mode` cruise (waterline y=0, undulation, `blow` mist) / spy (near-vertical spyhop emerging THROUGH splash rings); face repositioned onto the nose in pass 2 — ACTIVE

### Bestiary gaps
NONE. The 2026-07-20 library session banked all 14 gap species + SledDogTeam promotion (21 fauna assets total). Future growth is story-driven (new poses on existing cast count).

## Props & set pieces
- `AlaskaMini` — map of Alaska w/ pulsing pin — kit.tsx — ACTIVE
- `TallyCounter` — NET-NEW 2026-07-20b ("The Referee Arrives") — the MECHANICAL count mark: `variant="clicker"` (hand-held brass dial, needle whirls w/ `spin` 0..1 and hard-locks, count window, optional swinging `tag`) / `variant="odometer"` (mounted brass chip, cream flip-digits, `roll` 0..1 animates the ones digit; rest-digit display bug fixed same run) — props.tsx — deliberately a physical object you could HOLD, never a HUD reticle; form-shaded + rim + contact shadow — ACTIVE
  - `face` option NET-NEW 2026-12-27 ("Which Way It Leans", hero Clicky): clicker only. The dial becomes a round SONAR LENS (nickel rim, pale caustic glass) with two ink dot eyes, lids, one brow and a mouth line behind the glass; the count window sits below the lens; a nickel-hubbed ARC GAUGE on the crown (arc rising above the silhouette, `gaugeLabels` default ['UNDER','OVER'] set along the arc ends) carries a cobalt needle with a bone outline: `needle` -1 (left end) to 1 (right end), `needleLen` 0.35 stub to 1 full and on to 2.6 as a pointer. The plunger moves to the right flank. Acting params: `mood` grin|beam|flicker|sweat|wince|look, `eyeDir` -1..1, `brow` -1..1, `sweatBead` 0..1, `lensGlow` 0..1, `press` 0..1 (click squash), `act` (an objectAct result, lib/objectact.ts: lean, lift, squash, look, widen, brow, blink). Exports `TALLY_LENS` and `TALLY_GAUGE` (local-frame lens and hub) so a scene can throw scan bars from the lens. A machine counter's face, never a person's tool — props.tsx — ACTIVE
- `VideoWeir` — NET-NEW 2026-07-20b — the tribal camera-lane weir set piece: warm timber A-frame legs w/ pegs, plank walkway w/ grain, picket lane guides, camera housing w/ blinking rec light, mounted TallyCounter odometer; `plant` 0..1 drops it in with a settle; fisheries-monitoring stage for any future salmon/counting story — props.tsx — ACTIVE
- SHARED PROPS KIT — lib/props.tsx — NEW 2026-07-20d: the episode-local props generalized with ALL story copy as params (a prop with baked-in text is an episode-local, not a library asset): `StatCard` (big stat chip, tintable), `Nameplate` (identity plate), `SwingSign` (hanging sign, 1-3 lines, pivot bug fixed), `GearLever` (pulled 0..1 + optional DENIED badge), `SurveyStake` (settle drop-in), `MeasuringChain` (pays out + distance tag), `PenAndDocument` (pen hovers trembling, never signs; optional party plate), `TrailPost` (two-line sign), `BoundaryReveal` (glowing boundary traces any closed path `d` + optional town marker) — look-dev in PropsShowcase.tsx — ACTIVE
  - Episode.tsx copies remain episode-local history; new scenes import from lib/props.tsx.
- `BoxLabel` / `StatBurst` / `FatArrow` / `Stamp` — HUD/label kit — kit.tsx — ACTIVE
  - CLOSED 2026-07-30 (the flat-HUD-chip repeat offender, flagged by the scorer panel on
    2026-07-18, again on 07-26, and still listed open on 07-29). The shading itself landed
    on 07-21/07-24, but it landed as OPT-IN flags defaulting to OFF (`StatCard formShaded`,
    `Stamp onPaper`), so a scene that simply called the prop still got a flat chip and the
    panel kept re-finding it. The real fix was the DEFAULT: `props.tsx` `StatCard` and
    `Nameplate` are now form-shaded + contact-shadowed BY DEFAULT with a `flat` opt-out, and
    `Nameplate` gained a dimensional path it never had. `kit.tsx` `BoxLabel` (shaded unless
    `flat`) and `StatBurst` (always shaded) were already correct. Lesson worth keeping: a
    default-off fix is a doctrine reminder wearing a code costume.

## Vehicles (the Alaska machine kit) — lib/vehicles.tsx (NEW 2026-07-20c, asset-library session #2)
- `BushPlane` — air/ground/water — vehicles.tsx — high-wing taildragger (Super Cub silhouette); `mode` ground (tundra tires, slow prop) / fly (prop blur disc, bank bob) / float (pontoons, heave); airfoil wing slab + lift struts, real rudder blade (both from taste pass 2), cabin glass, engine cowl, N-number panel N907AK, rivets; `propSpeed` override; `body` tint — ACTIVE
- `Snowmachine` — land/winter — vehicles.tsx — rural workhorse: track w/ scrolling lugs + front ski, hood + windshield + handlebars + seat, headlight lights at speed; `speed` 0..1 drives vibration + kicked snow spray; `body` tint — ACTIVE
- `FishingBoat` — water — vehicles.tsx — seiner/troller work boat: sheer-bow hull + waterline stripe, wheelhouse w/ windows, mast + boom + rigging lines, aft net drum, rail buoys, blinking masthead nav light; `heave` 0..1 swell rock; masthead is a gull-perch point (pair with Raven/Puffin); `hull` tint — ACTIVE

## Look-dev harnesses
- `CraftShowcase` — motion/voice/SFX-era look-dev comp (entrance, followThrough, TalkMouth ramp, talking cast) — CraftShowcase.tsx — NEW 2026-07-18b
- `FishShowcase` — FishShowcase.tsx — NEW 2026-07-21: the fish-mastery audition sheet (sockeye/coho ocean+spawn, rainbow trout, halibut, chrome hero); render a still before an episode uses a species
- `CityShowcase` — CityShowcase.tsx — NEW 2026-07-21: AnchorageSkylineBG audition (fall + Denali + floatplane + railroad + trail moose)

## Environments
- `DawnForestBG` — boreal birch/spruce dawn, parallax treeline, mist, birds, ground gradient, form-shaded trunks + bark texture + foliage speckle — Episode.tsx (2026-07-18) — ACTIVE
- `FrostYardBG` — NET-NEW 2026-07-19 — interior powerplant-yard/dusk biome: parallax mist/gust bands, flickering skyline windows, drifting snow particles, `parallax` prop for depth-of-field scene layering — Episode.tsx — ACTIVE
- `NenanaRangeBG` — NET-NEW 2026-07-20 — boreal AIRSTRIP biome (distinct from DawnForestBG's full forest and FrostYardBG's utility yard): a flat man-made tarmac foreground with a painted runway centerline + receding blue edge lights to a vanishing point, fronted by a LOW distant black-spruce band (3-4 parallax sub-bands = the supporting aerial-depth refinement), under a boreal midnight-blue -> rose-gold sky. `dawn` 0..1 warms night->sunrise; `parallax` DOF; `showStrip`; dawn-mist drift + fading stars (second disjoint motion region) — Episode.tsx — ACTIVE
- `AuroraNightBG` — NET-NEW 2026-07-20c (asset-library session #2, lib/biomes.tsx — the SHARED biome home; episode-locals stay in Episode.tsx): the night/aurora rig ("known next advance" since 07-18, now built). Deep star-field night (two twinkle layers) + 2-3 ANIMATED aurora curtains (blurred screen-blend ray stacks breathing on slow sine phases, hue-shifting green->teal->violet), aurora-lit snow horizon, low spruce silhouettes, drifting snow sparkle; params `intensity`, `hueShift` (0 green / ~40 teal / ~120 violet), `groundY`, `moon`. 3 disjoint motion regions guaranteed — ACTIVE
- `TundraBG` — NET-NEW 2026-07-20c (lib/biomes.tsx): open North Slope/western tundra under a big sky: banded tundra colors to a FLAT horizon, kettle ponds catching the sky, drifting flat-bottom clouds, wind-shivering cottongrass tufts; params `season` summer/autumn, `wind`, `groundY` — ACTIVE
- `FjordBG` — NET-NEW 2026-07-20d (lib/biomes.tsx): Southeast fjord: steep forested walls dropping to still green water, distant headland ridges closing the throat (aerial perspective), soft BLURRED hanging mist bands hugging the walls (feGaussianBlur, wide filter region), circling gull specks, wall reflections + shimmer; params `mist`, `waterY` — ACTIVE
- `GlacierBG` — NET-NEW 2026-07-20d (lib/biomes.tsx): tidewater glacier face: fissured blue-white ice wall with jagged serac top edge, deep-blue crevasse strokes, `calve` 0..1 tips and drops a slab with impact splash (>0.7), dark water with drifting bergy bits; params `calve`, `waterY`. THE stage for climate/ice stories — ACTIVE
- `RiverBG` — NET-NEW 2026-07-20d (lib/biomes.tsx): Interior braided river built off ONE parametric centerline (channel, gravel margins, flow-aligned braid-bar island, current lines, riffle sparkle all share it — nothing floats or lands off the water), mottled vegetated banks (never flat fills), bank spruces scaling toward the viewer, distant snow-patched range + drifting clouds; params `season` summer/fall (fall adds red dwarf-birch shrubs), `riffle`. THE salmon-story stage (pair with Salmon, Grizzly 'fish', FishingBoat) — ACTIVE
- `MainStreetBG` — NET-NEW 2026-07-20d (lib/biomes.tsx): small-town main street in one-point perspective: false-front storefronts converging both sides (camera-facing lit faces with door/shop window/sign + shadow-side walls), gravel road with center dashes + puddle shimmer, power poles with sagging wires, pennant string fluttering across the street, snow-capped massif closing the view; params `dusk` 0..1 (dusk sky + per-window warm flicker), `banner`. THE community/politics/town-hall stage — ACTIVE
- `OilfieldBG` — NET-NEW 2026-07-20d (lib/biomes.tsx): North Slope oilfield: flat plain to the horizon, low arctic sun in a haze band (kept left of the flare), derrick lattice with blinking beacon, steel modules on a gravel pad, flare stack with living flicker flame + breathing glow, THE pipeline running the foreground on VSM supports, distant rigs; params `season` winter (blowing snow) / summer (melt ponds), `flare` 0..1. THE energy/economy stage — ACTIVE
- `AnchorageSkylineBG` — NET-NEW 2026-07-21 (lib/biomes.tsx, owner directive "bake the Anchorage skyline in as an artifact"): the verified local-recognition postcard, drawn back-to-front per docs/craft/ANCHORAGE_LANDMARKS.md: sky, tiny lone Denali (`denali`), Mt. Susitna "Sleeping Lady" reclining ridge, continuous faceted Chugach wall w/ termination-dust caps + Flattop + foothill treeline, downtown band on the bluff (ConocoPhillips + Atwood slabs, Hotel Captain Cook three stepped mustard towers), Cook Inlet water w/ wobble reflections, coastal-trail foreground (railing, path, alders, fireweed); params `season` summer/fall, `denali`, `floatplane` (animated Lake Hood red/white floatplane), `train` (blue/gold Alaska Railroad consist). Taste-looped 4 rounds. USAGE RULES in ANCHORAGE_LANDMARKS.md: lowkey background cameo, 1-2 landmarks max, Anchorage-set stories only — ACTIVE
  - Environment kit now THIRTEEN biomes: three episode-local, eight shared in lib/biomes.tsx,
    PaperOfficeBG in lib/paper.tsx (the first interior, 07-26), and UnderIceBG in
    lib/underice.tsx (the first submerged one, 07-30). CORRECTED 2026-07-30: the previous
    total said TWELVE by summing 3 + 8 + 1 and silently dropped PaperOfficeBG, a miscount
    that had stood since 07-26. Caught by the Gate 0D art critic, not by any code check. Every biome candidate from the upgrade backlog is now BUILT.
  - Local-flavor reference docs (NEW 2026-07-21): docs/craft/ANCHORAGE_LANDMARKS.md (skyline formula + insider props + usage rules) and docs/craft/ALASKA_NOSTALGIA.md (top-12 local-grin list, bygone businesses, famous Alaskans w/ sensitivity rules, historic eras, trademark homage-not-copy guide). Consult BOTH in the directors room when a story is set in/near Anchorage or wants a nostalgia beat.

## Engine systems (the craft layer — advance these every run, don't just consume them)
- `lib/fishcraft.tsx` — FISHCRAFT (NET-NEW 2026-07-21, fish-mastery session): the shared fish-realism engine every fauna fish composes (doctrine + research sources in docs/craft/FISHCRAFT.md). `makeSpine()` carangiform traveling wave (amplitude grows tailward, head counter-yaw, tail heave+pitch coupling so the figure-8 emerges, gill pulse, buoyancy bob on irrational periods), `bodyGeom()` sampled outline/rails from depth profiles (SINGLE closed subpath — two concatenated subpaths auto-close with chord artifacts), `FishSurface` chrome layer stack (countershade gradient, masked shingle scales, filled form-shadow band, head-to-tail FADED spec band + hard glint, iridescence puddle, belly bounce, caustics), `FinMembrane` translucent rippling ray-lined fins, `CHROME_SKIN` preset. HARD-WON RULES: uid() inputs must include ALL variant props (pure-hash collisions cross-wire gradients); spec layers fade out before the caudal wrist; body profiles keep a wrist FLOOR (~9% body length) — ACTIVE
- `lib/materials.tsx` — MATERIALS (NEW 2026-07-20d, Stage3D backlog item (d)): surfaces read as SUBSTANCES, not flat fills. Eight deterministic SVG-pattern overlays: brushedMetal, corrugated, tarmac, granite, bark, planks, snowpack, ice. Usage: `<MaterialDefs />` once per svg, then re-draw any silhouette with `fill={matFill('bark')}` over its lit base (or the `Surface` helper). Seeded imul-hash speckle (no Math.random). Look-dev: MaterialShowcase.tsx incl. an Extrude+material demo. Pairs with the no-flat-single-tone-fills rule.
- `lib/motion.tsx` — animation principles: entrance() (anticipation/overshoot/squash-stretch + MotionBlur velocity), followThrough() secondary swing, accentKick(), idleSway(), squashStretch(), ChipShadow (HUD chips sit in the scene) — NEW 2026-07-18b
- `lib/motion.tsx` `vitals()` — THE LIVING-IDLE PRIMITIVE, 2026-07-26 (repeat-offender fix: the
  scorer panel flagged thin idle life on held heroes on 2026-07-24 AND 2026-07-25, and both runs
  DEFERRED it, so the third strike gets a code guard instead of a doctrine note). The Character rig
  had already earned a layered weight-shift idle, but every characterized-object hero floated on a
  SINGLE fixed-period sine (`const bob = 5 * Math.sin(f / 17)`) — which is exactly why they read
  mechanical: over any half-second window the figure barely moves, and two heroes on screen bob in
  lockstep. `vitals(frame, phase, gain)` returns `{bob, swayX, breath, tilt, micro}` from three
  desynced layers on deliberately IRRATIONAL period ratios (no common multiple, so the loop never
  re-phases and never reads as a loop); `phase` decorrelates instances by the golden angle, `gain`
  scales or freezes the whole signal (0 = a deliberate held-breath story beat). WIRED THROUGH every
  hero already: kit.tsx `Sourdough` (frozen still holds its breath), `Cell`, `Vale`, `SatelliteEye`,
  `Petrel`; sensors.tsx `SatelliteEye`, `SeismicStation`. Author new heroes against it — a hero
  cannot be given a thin idle without deliberately bypassing the primitive. Verified: tsc --noEmit
  clean + StationLook draft stills render all four emotional states correctly — ACTIVE
- `lib/voice.tsx` — VOICE ACTING: VoiceProvider/useVoice (per-frame mouth envelope + emphasis accents from the VO pipeline), TalkMouth flapping mouth; Character + ServerMachine take `talking` — the cast speaks/reacts in sync with the narration — NEW 2026-07-18b
- `assets/sfx/` designed-foley bank (scripts/build_sfx_library.py, 16 sounds; scripts/sfx_bank.py resolver; drop real CC0 takes in assets/sfx/real/ to upgrade any entry) — NEW 2026-07-18b
- `scripts/render.sh` — draft (half-res ~2-4x faster) vs final render wrapper; the taste loop iterates on drafts — NEW 2026-07-18b
- `lib/lighting.tsx` — tones() ramps, FormGradient, RimLight, ContactShadow, BrushedMetal/BarkTexture/FoliageSpeckle, GradeLayer (bloom+vignette+grain), MotionBlur (180° anisotropic) — NEW 2026-07-18; `HazeOverlay` NEW 2026-07-19 — translucent grid-textured animated air-quality/pollution grading layer (`amount` 0..1 drives wash + tint + grid opacity), for a story's environmental-stakes turn
- `lib/FX.tsx` — SpeedLines, ImpactStar, PaperStorm, ZoomVignette; `SmellRings` NEW 2026-07-20 (radial VOC/smoke detection rings emanating from a sensor node, radial-emanate motion) + `ScanReticle` NEW 2026-07-20 (thermal-lock targeting reticle: rotating corner brackets that SNAP inward and clamp on a target, `lock` 0..1) — ACTIVE
- `lib/lighting.tsx` CRAFT ADVANCE 2026-07-20: `IRVision` — a reusable false-color THERMAL/IR heat-vision look system (magenta->coral->citron heat ramp centered on the hot target + sensor scanlines + refresh sweep + a boxed THERMAL HUD tag), `amount` 0..1 crossfades the drone's-eye view in. Any future sensor/thermal/IR Alaska story inherits it. The run's SINGLE primary craft advance (atmospheric-perspective aerial-depth treeline in NenanaRangeBG is a supporting refinement).
- `lib/stage3d.tsx` — TRUE 2.5D ENGINE (NEW 2026-07-20, UPGRADE_BACKLOG #1 prototype). A real shared
  virtual camera via CSS 3D perspective (`Stage3D`: dolly/truck/boom/orbit/roll), depth layers with
  automatic perspective parallax + overscan (`Plane`), solid extruded dimensional forms (`Extrude`),
  and projected ground cast-shadows (`CastShadow3D`). Proof scenes in `TwentyFiveD.tsx` (comp
  `TwentyFiveD` vs flat `BorealFlat`). NOT yet wired into the Episode pipeline; see UPGRADE_BACKLOG.md
  for the migration plan (per-face Extrude shading + a Character/kit adapter, then migrate one scene).
- `lib/stage3d.tsx` UPGRADES 2026-07-20b: Extrude now has a REAL per-face light model (side wall
  responds to the live camera orbit under the fixed screen-left key, back-slice AO); new `Atmosphere`
  (per-plane aerial perspective: desaturate + contrast-loss + sky veil with depth); new `Solidify` +
  `Card` asset adapter (ANY existing kit hero gains real body thickness with zero re-authoring:
  darkened copies stacked in Z behind the lit front face). Proven in `Nenana3D.tsx` (comp `Nenana3D`),
  the VERTICAL SLICE: Vale on a TRUE 3D runway floor (rotateX'd ground plane, supersampled 2x so the
  perspective-stretched tarmac stays crisp), camera cranes down through the treeline, flies low over
  the runway, rises with the liftoff.
- `CameraMoves` — named camera vocabulary exported by `lib/stage3d.tsx`: dollyThrough,
  orbitReveal, craneDown, truckAcross and riseWith. Compose these rather than hand-writing
  unrelated camera arithmetic per scene — ACTIVE
- `EndCredits` — `lib/EndCredits.tsx`; data-driven burned-in sign-off for site, grouped sources
  and verbatim music licence. `build_scenes.py` owns its data and `credits_check.py` owns its
  contract — ACTIVE
- `lib/lighting.tsx` NIGHTGRADE — 2026-07-25 CRAFT ADVANCE (the run's single primary engine advance).
  Every prior Dispatch was a daylight or dusk world. The engine had AuroraNightBG (one specific night
  BIOME) but no general system for making ANY biome read as night with rationed practical light.
  `NightGrade(f, color, amount, floor, horizon, sources[])` does four things GradeLayer cannot:
  (1) an ambient cold cast so the world sits in one coherent night, (2) a BLACK FLOOR that crushes
  shadows toward true black so "unlit" is a different STATE from "dimly lit", (3) SOURCE BLOOM emitted
  ONLY at declared `sources` {x,y,r,color,intensity} — a scene must REGISTER a light before it can glow,
  which makes a palette rule like "amber never appears on an unmonitored slope" a property of the scene
  graph instead of a convention a renderer can violate silently, and (4) a horizon lift so ridge
  silhouettes still separate at the black floor. Look-dev: StationLook.tsx.
- KNOWN NEXT ADVANCES (2026-07-26 panel, median 6.68 vs a 9.0 bar, worth reading before the next run):
  held figures render FROZEN across full 8-frame strips even though the Character rig has idle built
  in, so scenes are not driving it; the turn's arrow arrives and never crumples; nine shots played at
  ONE camera height on one set with no close-up and no scale change; and the caption_fixups map in
  vo_script.json must be populated EVERY run or TTS spellings like 'D M V' paint onto screen.
- Known next advances: migrate MORE Episode scenes onto stage3d (first landed 2026-07-20b: the
  boom-up crane in "The Referee Arrives"; lesson: overscan non-fill world planes well past the
  frame at max pull-back or they render as cut-out boxes), kinetic typography, per-material
  texture library, night/aurora lighting. PANEL-BACKED BACKLOG (2026-07-20b, first-time
  deferrals with plans in docs/RUN_UPGRADES.md): fauna Salmon spine-follow swim deform;
  Character rig micro-texture pass behind a `detail` prop; word-level kinetic captions driven
  by words.json.

## Civics, the RULES kit — lib/civics.tsx
NET-NEW 2026-07-31 ("The Gate With No Number"). The shelf could draw machines, animals, biomes,
instruments and paperwork, but nothing for the thing this channel covers most often: A RULE, and
the moment a rule meets the thing it is supposed to act on. Four prior Dispatches wanted it and
improvised around it (07-18 land conveyance, 07-22 enhanced-use lease, 07-26 records match, 07-29
award list). props.tsx CheckpointGateLever is a faceless barrier ARM with no condition and no
verdict, so it can show a road closed and nothing else. It cannot show WHY.
- `Gate` — the CONDITIONAL rule — civics.tsx — rounded, articulated, many-parted, WITH A FACE. Carries
  a printed `condition` and a `source` authority line on a board, and reaches a `verdict`
  asking/pass/block that drives the lamp, the brow and the arm together. A thing that can say "it
  depends" must visibly have parts that could move differently. `accent` VO reactivity, `phase`
  decorrelates the idle, routed through vitals() — ACTIVE
- `ThresholdGate` — the SAME RIG BUILT TWICE — civics.tsx — `cut` 0..1 opens a real sorting aperture
  sized by `cutW`, `hands` 0..1 gives the crown clock its hands, `lamp` lights ONLY when a threshold
  actually fired. Build it with both at 1 and it is a bounded instrument that discriminates; with
  both at 0 it stops everything it meets. Setting the two side by side states a SCOPE CONTRAST as a
  consequence you can see rather than as a comparative-statutes footnote — ACTIVE
- `AperturePlate` / `CapClock` — the plate and the clock ALONE — civics.tsx — extracted mid-run when
  the first render of the turn staged two whole rigs side by side and pushed both plates off the
  frame edges. A comparison needs each object at full width, not the whole machine — ACTIVE
- HARD-WON: pass 1 to 3 drew the threshold as a SCALE PLATE with a needle and gradations. It worked
  and was dropped anyway, because the 2026-07-30 Dispatch had already used "a gauge with no scale
  printed behind its needle" as its own thesis image one run earlier. An aperture is also the better
  drawing: a dial reports that nothing is measured, a slot shows WHICH LOAD GETS THROUGH.
- Look-dev: `GateLook` (GateLook.tsx) — both configurations plus a 0.28-SCALE LEGIBILITY STRIP, run
  BEFORE any scene is authored. It caught three real defects on its first pass (the marks vanished
  below full scale, the boom swept across the clock face, the brow sat on the eyes as a burglar mask).

## Engine advance 2026-07-31 — DayGrade, the daylight counterpart
- `lib/lighting.tsx` `DayGrade(f, sky, bounce, amount, floor, haze, sunX, sunY, sunIntensity)` — NightGrade
  landed 07-25 and never got an opposite, so every bright scene since was ungraded flat art or a night
  grade at low amount. That is the MECHANICAL reason four straight dispatches drifted to dusk or dark:
  night was the only lit world the engine could build. Three of its four moves run backwards from
  NightGrade: a WARM/COOL SPLIT (skylight cool from above, ground bounce warm from below, because
  daylight ambient is never one cast), AERIAL PERSPECTIVE instead of registered practical sources, and
  above all a LIFTED FLOOR — at high albedo outdoor shadows fill with skylight and never approach black,
  so `floor` RAISES shadow density toward the sky hue. Crushed blacks in a daylight scene read as a
  studio table top no matter how bright the mids. Same placement contract as NightGrade: it emits divs,
  so it must sit OUTSIDE the svg.
- KNOWN NEXT ADVANCE, deferred with a plan: DayGrade has no ACCENT REGISTRY. NightGrade's `sources[]`
  makes "amber never appears on an unmonitored slope" a property of the scene graph; DayGrade's reserved
  colour is held only by pinned values at call sites, and the 07-31 panel still found three leaks. Add
  `accents[]`, permit the reserved hue only at registered rects, throw on an unregistered one.

## Bench science (the library's FIRST INDOOR INSTRUMENT FAMILY) — lib/bench.tsx
NET-NEW 2026-08-01 ("The Copy In The Mud", USGS AVO tephra attribution). REAL GAP, checked against
this file in full first: the shelf had an orbital eye, a seafloor ear, a ground ear, two aerial
machines, a swimmer, records machinery and the civics kit, and EVERY one of them observes a WORLD.
Nothing read a SAMPLE, and there was no vocabulary for bench science or material evidence. A piece
of the world brought indoors under a lamp is a different verb and needed different hardware.
- `AshReader` — THE RUN'S HERO, a brass and enamel bench instrument that reads one ash grain and
  PRINTS ITS ANSWER — bench.tsx — THE TELL IS THE CARD, NOT A FACE, and that is restraint rather
  than incapacity: it has eyes, a brow bar and a vitals() idle and deliberately does not use them,
  because a face at the print beat would make the machine a character with stakes in its own
  uncertainty and the film's honesty beat depends on it having none. Three state channels, per the
  thrice-learned one-channel lesson (07-25 horn, 07-26 cone, 07-30 glider): the CARD (loudest), the
  LAMP (lights ONLY on an asserted match, the SeismicStation discipline), and the THROAT + BROW
  (telescopes on `straining`, and the brow carries state even when the lamp is dark). `emotion`
  reading/settled/straining, `feed` 0..1 runs a grain along the stage, `lamp`, `lampFill`, `accent`,
  `phase`, `groundY`. tones/FormGradient/RimLight/ContactShadow, routed through vitals() — ACTIVE
- `ShortlistCard` — the printed answer, and the film's thesis AS AN OBJECT — bench.tsx — one name is
  narrow and calm, three names is WIDE, and the extra width is the honest report of ambiguity, so
  ambiguity is a SIZE ON SCREEN rather than a label. Built on paper.tsx's numeric shadow contract.
  HARD-WON: pass 1 used a fixed 76px bay at fontSize 17 and "FISHER CALDERA" (about 148px) ran off
  the stock entirely on the three-name card. Gate 0D called it a hard blocker on the film's own
  thesis object. Now the bay is derived from the LONGEST name, the font shrinks only if the card
  would pass MAXW, and W is derived from the bay. A card whose names overflow is not a subtler bug
  than a broken render, it is the same bug — ACTIVE
- `DistanceCalipers` — THE SECOND INSTRUMENT — bench.tsx — brass jaws spanning two points, brought in
  BY A HUMAN HAND (`handIn`), which is the literal drawing of a distance metric AND of a person
  choosing. Nearest prior art is props.tsx `MeasuringChain`, and the distinction is real: a chain
  pays out along ground over a long span, calipers span two points at bench scale, in hand, and
  read as a tool being PICKED UP. `span`, `tilt`, `handIn`, `label` — ACTIVE
- `CoreColumn` — one long tube of mud, standing, with its ash bands — bench.tsx — TORN, not turned:
  irregular edges and imul-hashed grain, because this is the FOUND half of the shape grammar.
  `bands[]` takes {at, lit, named, still, mark}. PER-BAND MOTION CHANNEL added after Gate 0D: pass 1
  applied ONE sway to the whole group so bands inherited it wholesale, which made the poster frame's
  entire argument (named bands DEAD STILL, unnamed ones quietly restless) literally unbuildable.
  `named` draws a real NAME PLATE on a stem sized by `labelScale`; pass 1 could only tint a band, so
  the frame that promised named bands had no label geometry at all. `mark` gives a band a
  double-torn corner and one conspicuously deep tooth so the open-loop band is re-identifiable
  across a 52-second gap and two shots — ACTIVE
- `AshCrumbs` — THE CROSS-SCENE GAG AS ONE COMPONENT — bench.tsx — pearl shavings that curl off the
  glacier blade, drift in the far atmosphere plane of every later scene on a GLOBAL frame phase, and
  `landing` promotes one out of the drift to seat as a pearl band. Built as one shared deterministic
  component precisely because a cross-scene continuity requirement re-improvised per scene silently
  does not happen. imul hash, never Math.random — ACTIVE
- Look-dev: `BenchLook` (BenchLook.tsx) — every state in the film at full size AND a 0.28-SCALE
  LEGIBILITY STRIP, run BEFORE any scene is authored, per the GateLook precedent.

### Grown 2026-08-02 ("The Copy In The Mud", the run that actually built the film)
- `LayeredLand` — the FOUND half of the grammar as a reusable hillside — bench.tsx — a torn layered
  sediment stack whose every layer is its own jittered polyline, so no two edges are parallel.
  `erased` 0..1 wipes the texture out from screen left and leaves a FLAT BLANK behind, which is what
  the ice takes rather than a scar it leaves. Clip-path driven, so the erasure is exact — ACTIVE
- `ErasingBlade` — the glacier as the most RECTILINEAR object in the film — bench.tsx — fills the
  manifest gap that `GlacierBG` could not: that asset is a torn serac WALL with no tint param, and
  this story needed ice as a hard straight-edged PLANE THAT ACTS. Internal strata are parallel and
  regular, the deliberate opposite of the torn land it eats. Exposes no easing hook ON PURPOSE, so
  callers cannot ease it: the one unaeased motion in a film of eased ones is what reads as
  inhuman — ACTIVE
- `CoringTube` — the TURNED answer to the torn seafloor — bench.tsx — machined barrel with
  fabrication rings and a hardened cutting shoe, `drive` punches it in and `lift` pulls it back with
  a banded plug visible through the barrel window. Head weight so the punch reads as MASS — ACTIVE
- `BrassPlate` — naming an actor as a PHYSICAL OBJECT rather than a HUD chip — bench.tsx — a
  countersunk machined plate that SETS into the light with weight, for the §4.2 name-actors-before-
  you-use-them law. Multi-line, scales, and carries its own contact shadow — ACTIVE
- `CoreColumn` gains `bands[].side` ('left' | 'right', default 'right') — the name plate used to
  always hang right, which is correct on a left-hand column and broken on a right-hand one: at the
  signature pull-back's label scale the right-hand plates ran past x=1080 and the POSTER FRAME read
  "MA", "ER", "ONS". A named band whose name is cut off is worse than an unnamed one, because that
  frame's entire claim is that these three could be NAMED.
- `DistanceCalipers` UPGRADED to the bar — the 08-01 look-dev flagged it as a flat V and it was: two
  thin strokes off a stick. Now a real instrument with a shaded beam, a knurled thumb wheel, jaws
  with hardened measuring tips, and the span called out between the tips with arrowheads at both
  ends, so the DISTANCE is the focal object rather than the tool holding it.
- KNOWN NEXT ADVANCE for this family: `AshReader`'s head still reads as a box on a column at small
  scale. It survives because the film stages it large, but a run that needs it in a wide shot should
  give the housing a silhouette that is legible at 0.28 before leaning on it there.

## Engine advance 2026-08-01 — the ACCENT REGISTRY (closes the 07-31 deferral)
- `lib/lighting.tsx` `AccentRegistry` / `useAccent` / `accentAllowedAt` / `AccentLicense` — the item
  the 2026-07-31 run deferred WITH A PLAN. NightGrade's `sources[]` makes a palette rule a property
  of the scene graph; DayGrade had no counterpart, so its reserved colour was held only by
  hand-pinned values at call sites and that run's panel still found three leaks. A scene declares
  AccentLicense[] (hue, what it MEANS, licensed rects); code painting a reserved hue resolves it
  through useAccent(hue, x, y), which throws outside every licensed rect, and a throw fails the
  render. accentAllowedAt() is a pure test seam.
  HONEST LIMITATIONS, recorded rather than overclaimed (Gate 0D was right to press): it is OPT-IN at
  paint time, so a literal hex painted directly still slips through and only a repo-level lint would
  close that; the check is POINT-based while most accents are extents; and licences are in frame
  coords with no local-to-frame helper for assets nested under stage3d Planes. It NARROWS the hole
  the 07-31 panel found, it does not seal it. The name is also general, not DayGrade-specific.
- KNOWN NEXT ADVANCES: a lint or AST gate failing on a reserved-hue literal outside useAccent; an
  extent/bbox overload; a local-to-frame coordinate helper; a unit test exercising accentAllowedAt.

## Engine fix 2026-08-01 — align_captions.py no longer feeds Whisper the script
- `scripts/align_captions.py` passed `--script` in as Whisper's `initial_prompt`. Whisper treats
  initial_prompt as text that ALREADY happened, so seeding it with the script's opening words made
  the decoder skip forward to audio that did not match. Reproduced twice on this run's take: WITH
  --script it returned 178 words beginning at 17.42s, silently dropping the film's first FOUR
  narration lines while reporting a healthy-looking transcript_match=0.866; WITHOUT it, the same
  audio and model returned 214 words beginning at 0.00s.
  THIS IS THE SECOND TIME THIS EXACT ROOT CAUSE HAS BEEN PAID FOR. This file already records it
  being fixed in vo_synth_gemini.py's `_align_wholefile` on 2026-07-19, and that fix was never
  carried across to align_captions.py, which the routine names as authoritative for caption timing.
  --script is still honoured, but only for the post-hoc transcript_match validation.

## Insects (the library's FIRST ARTHROPOD YOU CAN LOOK AT) — lib/bugs.tsx
NET-NEW 2026-08-05 ("The Net Comes First"). REAL GAP, checked against this file in full
first: the 21-species bestiary is every one a vertebrate except KingCrab, and the only
other arthropod is `Mosquito`, which is explicitly a gag asset with a whiny wing blur and
a divebomb. There was no insect that could be looked at seriously, and this story is
entirely about Alaska's insect fauna with a headline result specifically on ground beetles.
- `GroundBeetle` — THE RUN'S HERO, and a deliberate variety break: the last five heroes were
  machines and instruments (BurnWindowEngine, AshReader, ThresholdGate, IceGlider,
  RecordsMachine) and this one is an animal — bugs.tsx — SHAPE-LANGUAGE DECISION: the beetle
  is the ORGANIC-IRREGULAR half of a film whose other half is a rectilinear cabinet, so
  NOTHING on it is parallel to anything. Six legs at six different angles with three segments
  each, a pronotum that matches neither head nor body, crossed asymmetric mandibles. A beetle
  with mirrored legs reads as clip art. THE ONE-CHANNEL LESSON APPLIED (07-25 horn, 07-26
  cone, 07-30 glider): state is carried by THREE things, the ANTENNAE (forward and searching
  or folded back), the LEG SET (planted, walking, drawn in), and the ELYTRA SHEEN (dull when
  unnamed, a hard specular band when named). `state` still/walking/caught/named, `sheen`,
  `accentColor` (supplied by the caller so the accent licence stays at the call site),
  `label`, `pinned` (a real entomological pin through the RIGHT elytron, which is where
  entomology puts it, with a contact tick where it enters). Alternating-tripod gait, which is
  the gait a beetle actually has. Deterministic imul-hashed elytral punctures and six striae.
  tones/FormGradient/RimLight/ContactShadow, routed through vitals() — ACTIVE
- `BEETLE_PATH` — the elytra outline alone, for filled use.
- `BEETLE_SIL` — THE FULL SILHOUETTE, body plus head, pronotum, six legs and two antennae, as
  a compound path. HARD-WON, and found by looking at the rough cut rather than by reasoning:
  the absence grammar strokes a path with no fill, and BEETLE_PATH unfilled is AN EGG. The
  hook and the signature shot are both built entirely on the dashed form, so the film's two
  most important frames were showing a stranger an oval and calling it an insect. A filled
  beetle gets its legs from separate drawn elements; an unfilled one has only its outline, so
  the outline has to carry the whole animal. Any future asset intended for `Unnamed` needs the
  same treatment.

## THE ABSENCE GRAMMAR — lib/absence.tsx (CRAFT ADVANCE 2026-08-05)
The shelf had paid for this lesson twice and solved it once, inline, for one animal.
07-26 records.tsx `ThreePipeCutaway` drew a capped pipe meaning "no record comes back" and TWO
panel judges found it did not read as an absence, which this file still carried as an open
known weakness. 07-30 underice.tsx `RingedSealGhost` solved it properly (dashed contour, true
void interior, caller-supplied label) and welded the solution to a seal, so every later film
needing to draw a thing that is not there had to re-improvise it.
- `Unnamed` — renders ANY silhouette as A STATED ABSENCE — absence.tsx — the contract is four
  clauses and each one is a defect somebody already found: (1) DASHED, never solid, and the
  dash phase CRAWLS, because a solid outline reads as a style choice; (2) a TRUE VOID interior,
  no hatch, because a hatched absence reads as a material; (3) a slow sparse DRIFT inside the
  void, which is THE FOURTH THING this run added and the one that stops an absence reading as
  UNFINISHED rather than unfilled, since a static dashed outline in a world of form-shaded
  solids looks like an asset that failed to render; (4) a REQUIRED `label` prop, not optional,
  because an unlabelled absence is indistinguishable from an oversight and a caller who has to
  type the label has to decide what the missing thing IS. `solid` 0..1 animates the SAME path
  from an absence into a filled outline without swapping components mid-shot — ACTIVE
- `UnnamedField` — a POPULATION of absences — absence.tsx — deterministic hash scatter, never
  Math.random, with `resolved` 0..1 filling them in from the left. Dash length scales up as
  instance size drops so the dashes never alias to grey noise under H.264 — ACTIVE

## THE NAME ENGINE — lib/nameengine.tsx (net-new 2026-08-05)
- `NameEngine` — the 2008 classifier as a physical object — nameengine.tsx — REDESIGNED AT GATE
  0D AND THE CRITIC WAS RIGHT. The first design was a brass bench instrument with an intake that
  reads a sample and prints an answer, staged in macro-closeup under a lamp, which is bench.tsx's
  `AshReader` staged in `AshReader`'s own treatment two runs earlier. The stated differences were
  BEHAVIOURAL and a viewer cannot see behaviour in a silhouette. So the SHAPE moved instead, and
  moving it made the film better: this machine is RECTILINEAR AND STACKED, drawer-proportioned,
  machined panel lines and recessed corner screws, and it belongs to the CABINET's ordering
  grammar rather than to the bench. THE ONE ROUND ELEMENT IN A SQUARE MACHINE IS THE INTAKE IRIS,
  six overlapping leaves that open, hold and close on visible empty air. AshReader has no iris, it
  is legible at feed size because it is the only circle among right angles, and it IS the film's
  thesis: the machine works and there is nothing to put in it. Three state channels: the IRIS, the
  FEED BAY (`feed` 0 leaves it visibly empty, which is the point of the asset), and the LAMP,
  which lights ONLY when `plate` is non-null, the SeismicStation discipline. `cut` 0..1 opens the
  housing along its length so the empty bay can be seen from inside — ACTIVE
- LESSON WORTH KEEPING: when a gate says a net-new asset duplicates the shelf, the cheapest real
  fix is usually to move its SHAPE LANGUAGE onto the other side of the film's own grammar, not to
  argue that its behaviour differs.

## EVIDENCE, the library's FIRST PIECE OF MEDIA — lib/evidence.tsx
NET-NEW 2026-08-06 ("The Same Face, The Same Plate"). REAL GAP, checked against this file in
full and confirmed independently by the Gate 0D critic. The shelf had an orbital eye, a
seafloor ear, a ground ear, two aerial machines, an under-ice swimmer, a bench-science family,
a records/paper family, a civics rules kit, an absence grammar, an arthropod and 13 biomes.
NOTHING on it was A PIECE OF MEDIA, and nothing was an EMISSIVE SURFACE that could act as a
light source. records.tsx `RecordsMachine` is a machine that PROCESSES records, not a record
that gets processed. paper.tsx `Sheet` and bench.tsx `ShortlistCard` are printed stock on the
numeric shadow contract, which is the right instinct on the wrong substance.
- `FrameOfEvidence` — THE RUN'S HERO and its THROUGHLINE OBJECT, one frame of police
  body-camera video as a physical held object — evidence.tsx — SHAPE AND MATERIAL DECISION,
  and it is what keeps this off the closed flat-HUD-chip defect: it is a PHYSICAL EMISSIVE
  OBJECT, not a card. Real bezel thickness with a LIT TOP EDGE and a DARK BOTTOM EDGE, a
  screen surface that spills its own light through screenlight.tsx, a contact shadow whenever
  it rests, and a slight off-axis tilt when `held`. The redaction box that lands on it is then
  its exact material opposite: axis-aligned, perfectly matte, no bevel, no rim, casts no light,
  and it lands FLAT WITH NO OVERSHOOT. A dead plane arriving on a lit dimensional object, which
  is the film's central visual event and the reason the two are different KINDS of rectangle
  rather than one inside another. THE ONE-CHANNEL LESSON APPLIED (07-25 horn, 07-26 cone,
  07-30 glider, 08-05 beetle): three state channels, the TWO TARGETS (`faceState`/`plateState`,
  sharp | hidden, independently), the SCANLINE (always crawling on an irrational period so the
  object is never a still photograph of a still photograph), and the PROGRESS RAIL. `dead`
  drops it to an unlit frame in a stack with a `queueTag`. tones/FormGradient/RimLight/
  ContactShadow, routed through vitals() — ACTIVE
- SCOPE, corrected at Gate 0D: this asset does NOT own the brackets. The brackets are FX.tsx
  `ScanReticle`, which has shipped since 2026-07-20 and which the first art-direction draft
  re-invented without noticing it existed. LESSON WORTH KEEPING: before speccing a net-new
  asset's state channels, grep the shelf for the VERB, not just for the noun.
- THE PROGRESS RAIL IS HERO WHITE, NOT THE ACCENT. It measures the queue, which is the half no
  machine touched, so painting it in the machine's reserved colour would have contradicted the
  film's own argument. Gate 0D caught this as a semantic collision, not a taste note.
- `FrameStack` — the queue as a physical pile — evidence.tsx — deterministic jitter, per-frame
  settle, never Math.random — ACTIVE

## SCREENLIGHT — lib/screenlight.tsx (CRAFT ADVANCE 2026-08-06)
NightGrade (07-25) gives a night AMBIENT with registered source BLOOM and DayGrade (07-31)
gives a daylight ambient. NEITHER CAN MAKE A SOURCE ACTUALLY KEY A SUBJECT, because both emit
DIVS and sit OUTSIDE the svg, so they can only wash over finished art. Every screen-lit scene
this engine had attempted faked the key by hand-pinning a fill at the call site.
- `ScreenLit` / `ScreenKey` / `ScreenBounce` / `keyAt` / `keySourceAt` — screenlight.tsx —
  THE COMPOSITION CONTRACT, stated before code because Gate 0D required it: SCREENLIGHT emits
  SVG-SPACE GEOMETRY that composes INTO tones/FormGradient/RimLight rather than sitting over
  them, so it reaches asset shading. It is ON BY DEFAULT inside a `<ScreenLit>` scope with an
  explicit `unlit` opt-out, because a default-off fix is a doctrine reminder wearing a code
  costume (the flat-HUD-chip lesson, 07-30). Three physical behaviours: FALLOFF BY DISTANCE
  from the emitting plane; an UPWARD-BIASED TERMINATOR, since screen light comes from BELOW the
  eye line so the lit band sits under a form's midline and the shadow rides on top, which is the
  one tell that separates a screen key from a studio key and is the opposite of every other
  light in this engine; and a CONTACT BOUNCE on the surface the screen sits on. `keyAt` is a
  pure test seam, the accentAllowedAt precedent — ACTIVE
- KNOWN NEXT ADVANCE: no look-dev harness was built this run. ScreenLook.tsx at three distances
  plus a 0.28-scale legibility strip was specified at Gate 0D and deferred under time. Build it
  before the next screen-lit story leans on this.

## MACHINE VISION — lib/vision.tsx (CRAFT ADVANCE 2026-08-07)

This channel keeps telling stories about machines that PERCEIVE (the orbital eye 07-23, the
ground ear 07-25, the plate reader 08-06, and now a robot that finds a fish's brain), and every
one of those runs hand-rolled its own reticle inside its own episode file, so nothing compounded.
This makes perception a first-class library layer.

Design rule it encodes: a perception overlay is the ONLY EMISSIVE thing in a frame. It does not
reflect the scene's light, it emits its own, so it is drawn with hairline strokes and a bloom that
never washes the subject, and its color should appear nowhere else in the film.

- `SearchReticle` — the hunting-to-locked mark. `lock` 0..1 drives width, dash, bloom and four
  converging corner ticks with a real overshoot at ~0.8 before settling. While hunting it samples
  ghosted candidate rejects. It NEVER stops moving (`searchDrift` runs on irrational periods), so a
  hold of any length still breathes, which is the DISPATCH_STANDARD section 8 finding applied at the
  component level rather than left to each scene. `label` prints a mono tag under it — ACTIVE
- `PendingMark` — a mark that has NOT landed: dotted, unlit, slowly rotating dash offset. This is how
  an announced-but-unconfirmed thing gets drawn without either asserting or sneering at it — ACTIVE
- `CandidateField` — N targets, each with its TRUE point passed in independently. The whole thesis of
  the 2026-08-07 dispatch as a component: the target is NOT where a template says it is, so the
  offsets are data per target and a ghosted "where a fixed guide would have guessed" ring is drawn
  beside each one — ACTIVE
- `ConfidenceBloom` — a single expanding ring on a lock. Use sparingly — ACTIVE
- `VisionGrid` — hairline scan grid plus a travelling scanline, for a shot that is explicitly the
  machine's own view — ACTIVE
- `ClaimChip` — an ink-outlined chip that LABELS a claim as somebody's assertion rather than as fact,
  with a mono sub-line (used this run as COMPANY SAYS). The sourcing discipline as a drawable object — ACTIVE
- `CYAN` / `searchDrift()` — the palette token and the drift function, exported so a scene can park
  something else on the same irrational motion.

## Characterized objects, added 2026-08-07
- `ReticleArm` — NET-NEW 2026-08-07, hero of "The Boat, Not The Brain". A gantry arm with a rail,
  a cross beam, a lens head and a spike carriage. Deliberate shape language: PURE MACHINED
  ORTHOGONAL against a film whose every other form is an organic taper (a salmon, a gloved hand, a
  worn wooden spike). It has ONE glass eye with a real specular and NO FACE, on purpose: the film
  must not make it sympathetic or sinister, only exact. `drop` 0..1 lowers the carriage, `spike`
  0..1 drives the striker, `look` steers the head. Cable loom carries secondary motion that swings
  AFTER the arm. Form-shaded + rim + contact shadow — Ep0807.tsx — ACTIVE
  (Episode-local for now. Promote to kit.tsx when a second story needs a gantry.)

## CLINIC — the library's FIRST CLINICAL FAMILY — lib/clinic.tsx
NET-NEW 2026-08-08 ("Not In The Buying", Alaska's first Rural Health Transformation awards).
REAL GAP, checked against this file in full first: the shelf carried an orbital eye, a seafloor
ear, a ground ear, two aerial machines, an under-ice swimmer, a bench-science family, a
records/paper family, a civics rules kit, an absence grammar, an arthropod, a piece of media and
13 biomes, and NOTHING on it was a piece of CLINICAL equipment, although this channel covers
Alaska health regularly. bench.tsx `AshReader` is the nearest prior art and it is the wrong verb:
that machine reads a SAMPLE brought indoors under a lamp, this one is CARRIED TO A PERSON.
- `TypeSlug` — THE RUN'S HERO and its throughline — clinic.tsx — a phrase cast as a physical slug
  of set type. The film's whole argument is about WHERE THE WORDS SIT in a statute, and an
  abstraction cannot be somewhere while a cast slug can. THE STATE CHANNEL IS THE FIT: `seated` 0
  is held proud of a surface with a lit gap under it (unmatched), 1 is dropped flush into a recess
  with no light left under it (located). `recess {w, fits}` DRAWS the mismatch as two scarlet
  dashed marks opening on either side, so a semantic claim becomes a measurable gap rather than a
  caption. Bevelled machined body with a lit top face and a dark bottom lip, mono type sized by
  the exact 0.602em advance so the body is derived from the string. `held` lifts and presents it,
  `accent` VO reactivity, routed through vitals() — ACTIVE
- `FieldRadiograph` — the portable X-ray unit, and the film's one plainly warm object —
  clinic.tsx — SHAPE-LANGUAGE DECISION: everything on it is a radius, against a film whose every
  other form is orthogonal, and the single most important line on the drawing is THE HANDLE,
  because the point is that a person picks it up and walks into a village clinic with it. NO FACE,
  deliberately, and that is the AshReader discipline rather than an omission: this equipment
  serves real communities and giving it eyes would make it a character with feelings about a story
  that is not its own. THREE STATE CHANNELS per the one-channel lesson (07-25 horn, 07-26 cone,
  07-30 glider, 08-05 beetle, 08-06 frame): THE ARM (folded in the case or raised over a patient,
  arriving with anticipation and overshoot), THE PAIR (the emitter cone lights and the detector
  plate ANSWERS it, always both, because a source with no receiver is a lamp), and THE HANDLE
  (straightens and bears weight as `carried` rises, slack when set down). AND IT HAS NO UPLINK:
  the back panel is deliberately bare, no antenna and no cable, which is the IceGlider
  missing-propeller trick applied to a different argument, since this machine needs a person and a
  battery and nothing else. `lid`, `expose`, `carried`, `stencil`, `tint`, `groundY`, `gain`.
  tones/FormGradient/RimLight/ContactShadow, routed through vitals() — ACTIVE
- `AllowanceBoard` — a posted list of allowable uses as a physical enamel notice board —
  clinic.tsx — civics.tsx models a rule that DECIDES about a thing arriving at it; this one is a
  posted LIST. Rows are 'allow', 'deny' (struck, and the strike falls on the excluded row only) or
  'cap', where a percentage CAP is drawn as a physical collar clamping the row instead of a
  footnote. Deliberate opposite of FieldRadiograph: no radius above 3, machine-set type, bolted —
  ACTIVE
- LESSON WORTH KEEPING, and it cost this run four rewrites: a gate can kill a FRAME, not just a
  string. Gate 0E rejected four VO drafts, and the fourth rejection was not a wording note, it was
  that a list of ALLOWABLE uses is a menu and a menu cannot be falsified, so "which lines got
  bought" smuggled in a premise the evidence never supplied. `AllowanceBoard` was built to carry
  that dead thesis and survives here in a smaller role. Build the asset the ARGUMENT needs, and
  make sure the argument survives a cold reader first.

## THE SIMULATION GRAMMAR — lib/simulation.tsx (CRAFT ADVANCE 2026-08-09)
The sibling of `absence.tsx`, and it exists for the same reason that file does: the shelf had
paid for this lesson four times and solved it zero times. This channel has drawn a MODELLED
thing on 07-25 (the landslide digital twin), 07-30 (the glider's dead-reckoned position),
08-06 (a capacity ceiling that was a ceiling and not a count) and 08-09 (a Virtual Pilot
Plant), and improvised it every time.
ABSENCE says: this should be here and is not.  SIMULATION says: this is here, it is exact, and
it is made of arithmetic.
- `Simulated` — renders ANY silhouette as A STATED MODEL — simulation.tsx — the contract is
  four clauses and each is a defect somebody already found: (1) HAIRLINE strokes of uniform
  width that IGNORE the scene's light, because a form-shaded model reads as a real object;
  (2) NO CONTACT AND NO SHADOW EVER, enforced by there being no prop for either, because a
  cast shadow is the strongest cue that a thing is physically present; (3) a CONTINUOUS
  RE-SOLVE on an irrational period, because a static wireframe reads as a render that failed
  rather than as a model that is running, which is exactly the lesson absence.tsx paid for
  with its drift layer; (4) a REQUIRED `fidelity` prop, not optional, so a caller has to state
  how well the modelled thing is known and low fidelity visibly loosens the linework. `drawn`
  animates a model into being outline-first. `occupied` tints an interior for a model meant to
  read as running — ACTIVE
- `SimField` — a POPULATION of measurements — simulation.tsx — a grid whose EMPTY cells are
  drawn as empty rather than omitted, because the gap between a grid's size and its fill is
  the only honest way to draw "compressed measurements, and little to compress" — ACTIVE
- `resolveJitter` / `SIM` / `SIM_DEEP` — the hunt function and the reserved hue, exported so a
  scene can park a readout on the same motion as the outline it belongs to.
- HONEST LIMITATION: the reserved-hue rule (this colour appears only on things that are not
  real) is enforced BY CONSTRUCTION, in that the token lives here and Ep0809 paints it only
  through these components. It is NOT enforced by AccentRegistry, which throws at paint time
  and would kill a render. A repo-level lint on reserved-hue literals is still the open item
  from 2026-08-01.

## THE EVIDENCE-STATE GRAMMAR — lib/evidence_state.tsx (CRAFT ADVANCE 2026-08-30)
The shelf could draw an observation, a company claim, a model and an absence, but nothing
prevented a scene from mixing those materials. This layer makes epistemic status a type rather
than a palette note.
- `EvidenceState` — discriminated union. `observed` alone accepts physical children;
  `interpreted` constructs a sourced `ClaimChip`; `modeled` requires path plus fidelity and
  constructs `Simulated`; `unmeasured` requires path plus label and constructs `Unnamed` with
  `solid=0` internally. Modeled and unmeasured variants cannot accept physical children,
  contact or shadows — ACTIVE
- `EvidenceColumn` — vertical company-record, observed-radar and ground-evidence apparatus.
  The ground position is a neutral solid `GROUND?` bracket until the source-record reveal,
  then becomes a dashed labeled absence or a solid confirmed link — ACTIVE
- `RadarGroundCutaway` — curved observed-radar beam, terrain relief, low-fidelity branching
  modeled descent and `unknown | unreported | confirmed` surface-evidence state. Owns its
  atmospheric and terrain subcomponents so it does not depend on phantom shelf assets — ACTIVE
- `SeedDrone` — schematic cloud-seeding quadrotor with neutral sensor window, flare rack,
  landing skids and rotors. It has no suppressant tank, expressive eye, lock behavior or
  autonomy state, and it is never labeled as a literal EL-151 or EL-153 airframe — ACTIVE
- `EvidenceLook` — phone-scale look-development composition covering the SeedDrone,
  EvidenceColumn states, RadarGroundCutaway and dense thesis labels — ACTIVE

## BIOPROCESS — the shelf's FIRST CONTROLLER and FIRST CONTAINED PROCESS — lib/bioprocess.tsx
NET-NEW 2026-08-09 ("The Method, Not The Metal", NSF award 2614749). REAL GAP, checked against
this file in full first: the shelf carried an orbital eye, a seafloor ear, a ground ear, two
aerial machines, an under-ice swimmer, a bench-science family, a records and paper family, a
civics rules kit, an absence grammar, an arthropod, a piece of media, a clinical family, a
machine-vision layer and thirteen biomes. EVERY MACHINE ON IT PERCEIVES. Nothing on it
CONTROLS, and nothing on it is a vessel with a process inside.
- `LoopGovernor` — THE RUN'S HERO — bioprocess.tsx — SHAPE-LANGUAGE DECISION and a deliberate
  break with this channel's habit: IT HAS NO EYE. Every hero here for a year has been a thing
  that LOOKS, and this film's narration says in as many words that the software never looks at
  the microbe, so an eye would contradict the script in every frame. Its ancestor is the
  mechanical flyball governor, the original controller, which also makes it the ONE ROUND
  THING in a film of dented cylinders and torn heaps. THREE STATE CHANNELS per the
  thrice-learned one-channel lesson: THE SPIN (flyballs rise with load, the only part legible
  at feed size), THE LOOP (a cable that leaves the head and RETURNS, because a viewer cannot
  see that a controller is closed unless the line comes back, and which object it returns from
  is the film's whole argument), and THE THROTTLE (a power lever, NSF's "energy constrained"
  as a drawn part). `spin`, `throttle`, `strain`, `accent`, `phase`. tones/FormGradient/
  RimLight/ContactShadow, routed through vitals() — ACTIVE
- `SteelVessel` — the REAL one, heavy and irregular — bioprocess.tsx — weld seams that are not
  straight, hash-placed rivet heads, a lid hanging off true, a sight glass, a valve, and a
  wire-hung paper tag whose `tagTurn` carries the film's primary open loop for a hundred
  seconds (planted at 3.2s, paid at 108.9s), so it must never be defaulted to 1 by a call
  site. The mouth has a real lit interior FLOOR rather than a black hole, because the argument
  is that it is empty and an empty thing needs a visible bottom — ACTIVE
- `TwinVessel` — the SAME vessel in the simulation grammar — bioprocess.tsx — consumes the
  shared `VESSEL_PATH`, which is load-bearing rather than a convenience: the film stages the
  two at identical size so a viewer compares instead of ranking, and two separate paths would
  drift apart the first time either was edited and the comparison would quietly stop being
  true. `bioFidelity` is separate from `fidelity` ON PURPOSE and is the film's second open
  loop: the body models well and the biology does not — ACTIVE
- `CellSurface` — THE ACCURACY ASSET — bioprocess.tsx — Shewanella oneidensis does not eat,
  digest or breathe rare earths; it respires iron and manganese, and the rare earth
  interaction is BIOSORPTION. So the accuracy is built into the GEOMETRY rather than trusted
  to a caption: bound atoms sit on a radius strictly greater than the membrane's and are drawn
  AFTER it so they can never be occluded, and `reject` drives an atom that presses in, dimples
  the wall and is pushed back out. A scene physically cannot use this component to show
  ingestion — ACTIVE
- `VESSEL_PATH` / `BP` — the shared silhouette and the family palette.
- KNOWN NEXT ADVANCE: no look-dev harness was built. A `BioLook.tsx` with the governor at four
  spin/throttle states, both vessels side by side, and a 0.28-scale legibility strip should
  exist before the next story leans on this family, per the GateLook and BenchLook precedent.

## SPACE-WEATHER SIGNAL FAMILY — lib/spaceweather.tsx (CRAFT ADVANCE 2026-09-01)
Built for "The Ceiling Was in the Measurement" after a full shelf audit found no neutral
upstream solar-wind monitor and no way for one continuous path to change evidence material
without swapping identity.
- `EvidenceTrace` — the reusable craft advance. One SVG path can be `observed`, `uncertain`,
  `calibrated`, or `extrapolated` while preserving arc-length phase through fray, reweave,
  glow and dash transitions. Observed and calibrated segments carry ink body, form, rim and
  contact presence. Uncertainty adds displaced phase and amplitude ghosts without replacing
  the source path. Extrapolation is automatically hairline, dashed and shadowless. It composes
  with the existing EvidenceState semantics rather than inventing a competing epistemic
  palette — ACTIVE
- `SignalRibbon` — this episode's configured five-state EvidenceTrace instance: clean,
  paired, frayed, recalibrated and solid-to-dashed. It is the run's only hero, not a second
  net-new cast asset — ACTIVE
- `UpstreamMonitor` — the sole net-new cast asset. A faceless, visibly `WIND · SCHEMATIC`
  sampling apparatus with deployable panels, booms and antenna geometry. It has no imaging
  eye, face, AI behavior or claim to literal spacecraft fidelity; it must never be replaced
  by `SatelliteEye`, whose verb and semantics are wrong for this story — ACTIVE
- `UncertaintyLattice` — supporting nonlinear field. Empty cells stay visibly open while the
  field flexes around a blurred path, so flexibility never reads as recovered information —
  ACTIVE
- `MeasurementField` — reusable instrument-room environment with two physical telemetry
  rails, owned ports, status lamps and routed signal traces. It raises information density
  without pretending decorative texture is evidence and keeps sparse scientific diagrams
  inside a characterized place — ACTIVE
- `SPACE` — reserved warm instrument-space tokens: aubergine void, solar-rose signal,
  solar-ivory key, graphite apparatus, warm neutral and uncertainty ash.
# Subsea infrastructure proposal family

- `SubseaHive` (`subsea.tsx`) — hexagonal subsea-compute pod silhouette with indicator expression; dashed proposal geometry by default.
- `HydrokineticTurbine` (`subsea.tsx`) — articulated three-blade marine-hydrokinetic rotor with proposed-state line treatment.
- `ArmoredCable` (`subsea.tsx`) — progressive hybrid cable path with distinct solid-primary and dotted-conditional routing states.
- `ProposedArray` (`subsea.tsx`) — staggered turbine-and-hive field for scale reveals; always illustrative and shadowless.
# Cryosphere evidence family

- `RockGlacierCore` — `cryosphere.tsx` — ACTIVE. Form-shaded rock-and-ice landform with a persistent measured surface trace plus explicit interpreted, modeled, and unmeasured state hooks. Added for the 2026-09-10 Dispatch; reuse for rock-glacier and buried-ice evidence stories.

# Cold-chain proof family

- `FlightCrate` — `clinic.tsx` — ACTIVE. Reusable insulated medicine crate with a cooler gauge, tamper latches, unresolved destination tag, persistent plum lower-right edge, spruce contact shadow and five separately staged proof lamps. `proposed`, `lights`, `latchProgress`, `tag`, `accent` and `groundY` keep proposal state distinct from earned evidence.
- `evidenceLatch` — `motion.tsx` — ACTIVE CRAFT ADVANCE. Pure anticipation, overshoot and settle curve for proof lamps, gates and approval marks that must arrive with physical weight instead of opacity alone.


### September 12th research instruments and question typography

- `EEGHeadset` in `research.tsx` is a reusable schematic sensor. `mode` selects one contact, an instrument on a side-view stand, or a counted array. `SCALP_CONTACTS` contains exactly19 pads; two separately shaped earclips and three empty auxiliary sockets never contribute to that count. Expose no results or clinical inference. Palette, contact highlight, spread and placement are parameters. Form gradients, rim light, rubber-pad depth and contact shadow establish material depth.
- `QuestionToken` in `credentials.tsx` now honors arbitrary `text`, fits one or two lines, and accepts `color`, `faceColor`, `inkColor`, `rimColor`. Default WHO EARNED THIS? and EARNED keep their prior appearance. A question token expresses a question, never an award or completed evaluation.


### September 13th pen contact and cap assembly

- `ReviewPen` in `props.tsx` extends the shelf pen family for an ordinary professional workflow. Nib tip is the local origin, so rotation and scale preserve a declared writing contact. `uncap`, `seam`, `post`, `clipFlex`, `grip` and `capGrip` control separately visible cap, clip and hand states. The cap can leave the collar, rest independently, and post on the rear while the nib remains exposed. Gradients, metal rims, split nib, collar grooves and a sprung clip describe the material. This is an illustrative pen, never an approval stamp or evidence of a real error.
- `ReviewStroke` and `reviewStrokePoint` in `props.tsx` share one progress curve. The stroke ends at the exact current nib point and persists after the pen lifts. Reuse the same external translation for the pen tip and trace. A neutral editorial selection mark indicates refinement, not a measured outcome.
- `Ep0913` explicitly loads the existing Fraunces variable and JetBrains Mono bold brand fonts from `public/fonts/`; their OFL notices travel with the font files. Earlier episode font behavior remains isolated.

- `GearLever` September14 research-control advance — `gearLeverGrip(pulled,longThrow)` shares the exact pivot and throw with hand/contact staging; opt-in `serviceDetail` adds shaded mount, rivets, detents and serial notch. Default geometry stays unchanged. Motion-contact verification accompanies Dispatch0914.

## THE FORECAST GRAMMAR — lib/forecast.tsx (CRAFT ADVANCE 2026-09-19)

Built for "Watch For Gallons", the Cordova islanded-grid dispatch. `simulation.tsx`
already owns "how do you draw A MODEL OF A THING". This owns "how do you draw A
CLAIM ABOUT A TIME, and that claim being CHECKED", which is a different claim and
needs a different grammar. The three now read as a set:

  ABSENCE says:    this should be here and is not.
  SIMULATION says: this is here, it is exact, and it is made of arithmetic.
  FORECAST says:   this HAS NOT HAPPENED YET, and here is how wrong it might be.

- `ForecastTrace` — an observed run in amber continuing into a predicted run in
  cyan, with NOW always marked and a monotonically widening uncertainty cone.
  `spread` is REQUIRED and there is no prop to switch the cone off, because a
  prediction drawn as one confident stroke to the horizon is a lie about
  forecasting itself. Params: observed, predicted, spread, drawn, observedDrawn,
  nowLabel, strokeWidth, phase. 2026-12-29 ("Nothing To Lean On"): `colors` {observed, observedOpacity, line, cone, coneOpacity (panel r1: cone fill opacity, default 0.30)}
  recolours the run, the dashes and cone edges, and the cone fill off the amber/cyan default; omitted keys keep it.
- `Reconcile` — THE HONEST HALF, and the reason the file exists. A CLAIMED slot
  and a MEASURED slot side by side, with `settled` starting at ZERO, where
  MEASURED renders as an EMPTY HATCHED BOX reading NOT YET MEASURED and the error
  bracket does not exist. An unreconciled forecast must LOOK unreconciled.
  `predictedLabel` carries a claim that is not a number (a schedule, a promise);
  a non-numeric claim can never settle, so the component forces settled to 0
  rather than trusting the caller. Params: predicted, actual, settled,
  predictedLabel, unit, pendingLabel, decimals.
- Palette: `FCAST` #7FD4FF for claimed, `OBSERVED` #FFB531 for measured.
  Deliberately not simulation's acid green, because the two appear together and a
  viewer has to be able to tell a model of a thing from a claim about a time.
- The predicted side never casts and never contacts, same contract as
  simulation.tsx. There is no shadow prop and adding one would be a regression.
- WHY IT MATTERS BEYOND ONE RUN: this channel covers forecasts, models and
  projections constantly and had improvised the prediction-versus-outcome picture
  every time. Making the empty MEASURED slot a REQUIRED state means no future
  dispatch can draw a confident forecast without the component asking whether
  anybody went back and checked.

## RUN-OF-RIVER — lib/runofriver.tsx (NET-NEW 2026-09-19)

The gap: the shelf had OilfieldBG (fossil extraction), FrostYardBG (a utility
yard) and RiverBG (a river as landscape), and nothing that showed water being
TAKEN from a creek and turned into electricity. That is the physical mechanism of
every small hydro story in Alaska and this channel will keep meeting them.

`RunOfRiver` draws the creek, the intake with its trash rack and sluice gate, the
gate stem and handwheel, the penstock with expansion bands and an anchor block,
the powerhouse with a roof overhang and a lit open door, and the tailrace. Local
origin is the POWERHOUSE FLOOR, which is what scenes need to align other objects
and shadows to.

The params are chosen to say what a run-of-river plant CANNOT do:
- `flow` is the creek. An INPUT. Nobody dispatches it.
- `gate` is the intake, the one thing an operator actually moves.
- `spill` is water going past unused, which on a plant with no reservoir is
  energy thrown away permanently. It is the most story-bearing number in small
  hydro and it usually goes undrawn.
- `lamp` / `lampColor` make the open door a motivated key light for the scene.
A scene that wants to say "running flat out and still throwing energy away" sets
flow high, gate open and spill high, and the picture says it without a caption.

### Grown 2026-09-19 ("Watch For Gallons")
- Episode-local and worth promoting if a second run needs them: `Rack` (a server
  rack with turning fans, LED rows and a cable bundle), `Turbine`, `WaterSheet`,
  `DieselStack`, `Gauge`, and a hand-drawn `MapAK` with the panhandle, the Gulf
  coast, the Aleutian reach and the Y-K delta. The map replaced a generated blob
  after the first contact sheet, because a viewer cannot place a dot on a blob.
- LESSON RE-LEARNED, already in this file from 2026-08-05 and paid for again: a
  silhouette used by the absence or simulation grammar must carry the WHOLE
  subject. The twin's first pass was a rounded dome and read as an egg. It now
  carries cap, shoulders, chest window, both arms and both boots.

### Grown 2026-09-30 ("The Answer on Top")
- `lib/stack.tsx`: `P` palette, `HandSil` (faceless hand and sleeve silhouette, used so a private
  individual is never drawn with a face), `AnswerCard`, `DateTag`, `LabelSheet`, `Binder`.
- `lib/focus.ts`: `blurAt`, `valueLadder`, `passAlpha`, `perspScale`; self test
  `scripts/focus_check.mjs`.

## Grown 2026-10-03 ("The Choosing Isn't") — the NEWSROOM family, lib/newsroom.tsx
- `NewsAgent` (lib/newsroom.tsx) THE RUN'S HERO, the shelf's first WRITING machine: a domed typewriter-press with a screen face, a platen cylinder overhanging both flanks with knob cheeks, a funnel hopper, a key apron and a paper tongue from its mouth slot. NO ARMS by design (it can't call, attend or interview). Origin base centre; props emotion (happy/focused/sheepish/earnest/thoughtful/helpless), blink, look/lookY, carriage (slam), roll, gulp, tongue, screenText + typed (prints its own words on the screen), nameplate. Distinct silhouette from ServerMachine (no straight side over 30 percent of body height). ACTIVE.
- `LeadSlot` (lib/newsroom.tsx) the top slot of a front page, the film's throughline: the only hard-cornered, cadmium-amber object in the family. Origin window centre; states empty/stub/jammed/headline/question, hatch, drop, jam, PENDING seal, a dashed box (empty/filled) whose question types on, accent (greys out when jammed), optional page. ACTIVE.
- `PriceTag` (lib/newsroom.tsx) a kraft tag on a string with a front and a back that flips through edge-on; sized to its strings by arithmetic. ACTIVE.
- `Ream` / `StorySheet` (lib/newsroom.tsx) soft, bowed, curling reams with a kraft band, and a loose printed story with an optional CHECKED AFTER stamp. ACTIVE.
- `monoW`, `NEWS` (lib/newsroom.tsx) the mono width rule and the family palette (newsprint cream, spruce, sky, cadmium amber, oxblood).
- Episode-local in Ep1003.tsx, candidates for promotion: `BullMoose` (a moose drawn from reference with a head-down pose, after the shelf Moose read as a bison), `SunShaft` + `RoomDim` (one hard shaft on the subject while the room dims), `DeskPhone`, `Chair`, `Ambulance`.

## CAPTIONS — lib/captions.tsx + lib/captionrows.ts (machine pass 2026-10-03)
- `CaptionBar` (lib/captions.tsx) the shared caption card: the Ep1002/Ep1003 band geometry (bar y 1336, 136 high), rows broken by sense, holds across a sub-0.15 s gap so a card never blinks between cues, steps the type down rather than drop a row. Props: cues {t,d,text}, bar, ink, edge, font, max (37), opacity. Use it instead of an episode-local Captions; never copy the breaker into an episode. ACTIVE.
- `captionRows`, `danglingEnd`, `activeCue`, `DANGLE` (lib/captionrows.ts, plain TS, no React) the row breaker: fewest rows ending on a dangling word (article, preposition, possessive, number before its unit, range joint), then fewest rows, then balance and clause breaks; goes to three clean rows before it ships "caught in the" / "Aleutians". scripts/caption_render_check.py runs this same function in node over the run's cues and fails a dangling row (`--rows-only`, `--self-test`). ACTIVE.

## Grown 2026-10-05 ("Every Door") — the CORRIDOR family, lib/corridor.tsx
- `ClassroomDoor` (lib/corridor.tsx) THE RUN'S HERO, the shelf's first place where a rule VARIES: a plum slab door with a nickel knob and kick, a pale transom (friendly round eyes state), a lit white lamp over the frame, an enamel sign plate at eye height with a tape strip, and a slap-on `flip`. Origin is the centre of its base on the floor, 190 wide and 420 tall. States shut, ajar, open (foreshortened swing), dark, glow; `swing` 0..1, `inside` children are clipped to the opening so a room can show through it. `palette` {oak, frame, brass} (2026-12-11) re-keys the slab, frame and knob so the door can leave the 10-05 plum (cast cobalt in Page Three). ACTIVE.
- `Glyph` (lib/corridor.tsx) the film's throughline mark: ONE coral round head with two eyes and a small smile (no antenna, never a robot cliche) plus a NAVY verdict mark beside it, kind none, ban, ok or ask. Coral means one thing in the family: an AI rule applied or counted. ACTIVE.
- `HandbookPlate` (lib/corridor.tsx) ONE long hard horizontal nickel-edged bar on two rods carrying a sentence, with a visibly empty DASHED box where a word would be (no text in it, ever), a tab, an optional lock body and a collar of citation slips; sized to its string by arithmetic. ACTIVE.
- `HallWall` (lib/corridor.tsx) the side-on corridor: seafoam wall, clerestory windows, bulletin boards and a dusty-blue locker band at 0.55 of the camera, door row at 1.0, VCT floor with tube reflections sliding at floor speed, one flickering tube. ACTIVE.
- `COR`, `corW` (lib/corridor.tsx) the family palette and the mono width rule.
- Episode-local in Ep1005.tsx, candidates for promotion: `LockerBank`, `Slip`, `FlipBoard` (a wall flip-number tally with a hard clack), `Folder` (manila with tape, open 0..1), `NearBench`, `DoorRow` (a row of doors in world space scaled about the floor line), `Plate`, `QuotePlate`.

# Burning-glass family (2026-10-08, "Who Writes the Study")

- `StudyLens` (`lib/scope.tsx`) — NET-NEW 2026-10-08, hero of "Who Writes the Study". The shelf had machine-vision reticles but nothing that makes a POINT OF VIEW physical and holdable. A buoy-yellow enamel ring with an 8px ink outline, a refracting glass that takes any children (what is under study, `glass`, `mag`), a long dark handle that several hands can grip, an engravable rim (`rimText`), an optional rim clock, `wedge` (turns the handle into a foreshortened 52-to-190px perspective wedge toward the camera) and `ring` (squash about the vertical axis). `hands` take `LensHandSpec` {kind dev|cbd|alliance|borough|agency, at 0..1 along the handle, side +1/-1, reach 0..1, tag, dotted}. Hands are GripHand (props.tsx) with a continuing sleeve and fold lines, identified by cuff colour (HAND_CUFF), never by a face; the alliance hand is an orange glove, the agency hand is a dotted outline. `handScale`, `armDeg` (arms come in 40 degrees off the handle axis so they exit the frame at the right edge). The ring is the only saturated round yellow in a film that uses it.
- `PierDawn` (`lib/pier.tsx`) — NET-NEW 2026-10-08. A driftwood pier deck over a khaki-olive inlet at sunrise, sun at frame (150,520). `view` front | overhead | three, `cloud`, `paperWash` (the counterpoint's warm paper grade), far shore, sun glitter, far boats, gulls, rope and posts.
- `StudySheet` (`lib/pier.tsx`) — NET-NEW 2026-10-08. A ruled sheet of four question lines with a header. Each `SheetLine` is BURNED (amber ink draws on, glows, cools to dark ink, `burn`/`cool`), PENCILLED (`pencil`, graphite, the honest lighter ask) or blank (`pulse` makes the blank line glow). `hang` lets it slide over an edge, `rot`, shadow offsets follow the sun.
- `BurnBeam` (`lib/pier.tsx`) — NET-NEW 2026-10-08. The focused cone of dawn from a lens glass to a focal spot, with a flickering spot, a smoke wisp and a `jitter` for a stall. Makes a lens a burning glass.
- Episode-local in Ep1008.tsx, candidates for promotion: `DeskWorld`, `Folder`, `HandStamp`, `CouncilWorld`, `Chair`, `Table`, `FleetBoat`, `PermitCard`, `FishSil`, `Rotor`/`Hive` (dashed proposal grammar in palette colours), `Pins`, `AEATray`, `EmptySlot`.

# Power-is-the-design-brief family (2026-10-09, "The Design Brief")

- `TankFace` (`lib/refinery.tsx`) — NET-NEW 2026-10-09, hero of "The Design Brief". The shelf's dented SteelVessel had no face. Eyes, brows, mouth and a sweat drop in the vessel's own local coordinates; moods calm, worried, strain, relief, wry, gasp, ghost; `look`/`lookY`, blink on an irrational period. Wired into SteelVessel through the new `face` prop (replaces the sight glass) and `shiver` (cold tremor in px). Not Sourdough (a power PLANT with a furnace glow tell) and not Cell: the tank is a power CONSUMER whose tell is a flinch driven by an external gauge. ACTIVE
- `PowerGauge` (`lib/refinery.tsx`) — NET-NEW 2026-10-09. Round dial on a post with an ember needle, a low-zone arc in ember_deep, a lamp on top and an optional plate strip under it, `value` 0..1, `jitter` degrees, `glow`. The film's throughline object. Ember means only electricity.
- `Cable` (`lib/refinery.tsx`) — a sagging power line with a travelling ember pulse, `live` 0..1, `dashed` for a planned run.
- `AshHeap` (`lib/refinery.tsx`) — coal refuse and ash mound with a hang tag on a stake that flips through edge-on (WASTE to FEEDSTOCK?), optional eyes, `scoop` specks.
- `Barge` (`lib/refinery.tsx`) and `CheapSun` — a flat deck ash barge with a face, loaded sacks, horn smoke and a mast sign; the sun is a painted gold billboard disc on a post that lights nothing (so ember stays electricity).
- `NameChair`, `AwardPie`, `Envelope`, `SampleJars`, `Tarp`, `Monitor`, `PriceTag`, `Snowfall` (`lib/refinery.tsx`) — NameChair is faceless by default and identified by a name card; AwardPie draws the UAF wedge to true proportion (913,037 of 5,998,412) with the rest labelled REST OF THE $6M; Envelope raises its card 280 units clear of the flap; SampleJars badges are question marks (a rank would read as a result); PriceTag creeps and snaps back and carries no number; Monitor is a lime-lit laptop frame.
- `FrostYardDusk` (`lib/refinery.tsx`) — NET-NEW 2026-10-09. Indigo dusk yard with aurora ribbons, parallax ridges and spruce, a darker unlit snow floor with a lamp pool, mid-ground drifts and a near-plane fence so the lower third is a stage, a utility pole whose lamp and horizon glow follow `power`, and a constant slow parallax drift so no held beat is a still. FrostYardBG (Episode.tsx) is episode-local.
- Episode-local in Ep1009.tsx, candidates for promotion: `Frame` with its `overlay` prop (header plates drawn after the camera zoom), `Plate`, `QuotePlate`, `CellWindow`, `HatchFill`, `PlannedGovernor`, `Gauge`, `Tank`.

# Who-keeps-the-plate family (2026-10-10, "Who Keeps The Plate")

- `PoleCam` (`lib/polecam.tsx`) — NET-NEW 2026-10-10, hero of "Who Keeps The Plate". A street-level plate-reading camera on a steel pole: bone-white head with a graphite solar-panel hat, ONE big lens eye with lid and brows, cheek LEDs, an optional NEW! ribbon, moods proud, calm, worried, shock, smug, sheepish, dazed, wry and off (lid closed). `cut` deepens a saw notch, `fall` topples the upper pole and head about the cut, `glow` lights the lens ring cyan, `look`/`lookY` aim the pupil. Not SeismicStation (a ground ear), SatelliteEye (orbital) or StudyLens (a hand lens).
- `Tape` (`lib/polecam.tsx`) — NET-NEW 2026-10-10, the throughline receipt strip: `printed` 0..1, day `ticks`, small truck glyphs, owner-colour `stamps`, a soft `fadeEnd`, a flutter `wave`.
- `Pickup`, `PatrolCar`, `Drone` (`lib/polecam.tsx`) — NET-NEW 2026-10-10 side-view pickup (rear plate glows when read), side-view patrol car with light bar and roof reader pod, small faceless quad drone.
- `FeedWall` (`lib/polecam.tsx`) — NET-NEW 2026-10-10. 750 camera sockets in a 50 x 15 grid, `lit` is a COUNT of lit sockets in a fixed random order (never a fill order), so it draws a capacity and not a live count. Optional `beam`.
- `Rulebook`, `Calendar`, `Podium`, `Folder`, `Clamp`, `Shredder`, `StatementCard`, `TvMonitor` (`lib/polecam.tsx`) — NET-NEW 2026-10-10 civic and desk props. Rulebook is a standing ring binder with spine, label and ribbon; Calendar flips a page and takes a stamp; Folder takes a two-line label and a `squeeze`; Clamp is a screw clamp with `close`; StatementCard sizes its strings by arithmetic. Rulebook title fit (machine pass 2026-12-16): the one-line label is w - 100 wide, so a title lands under `RULEBOOK_TITLE_MIN` 14 px on a narrow book ('11 AAC 02' is 6 px at w 150); `titleFit="wrap"` puts the label under the ribbon on two lines (25 px at w 150), `rulebookTitle()` returns the lines, size and box, and `plate_scale_check` fails a literal title under the floor.
- `LotNight`, `ShoppingCart`, `Storefront`, `ServerBox`, `Ladder` (`lib/polecam.tsx`) — NET-NEW 2026-10-10. LotNight is the home set: blue-slate night, a ridge, a store (or none with `store={null}`), sodium lamp poles with light pools, parking lines, snow banks and a near plane. COLOUR LICENCE: amber means only the store, magenta only the vendor, civic blue only the city, cyan only the machine reading.
- `SawBlade`, `HandSign`, `ScanBeam`, `NoCameraSign` (`lib/polecam.tsx`) — NET-NEW 2026-10-10. HandSign is scribble strokes with no letterforms. NoCameraSign was cut from the film and is unused.
- Episode-local in Ep1010.tsx, candidates for promotion: `BarePole`, `StreetNight`, `ShadowHand`, `Sheet`, `Frame` with its `overlay` prop, `Plate`, `QuotePlate`.

## GROCER, 2026-10-11 (hero of "This Crate Was Supposed To Fly") — lib/grocer.tsx
- `KraftTag` (lib/grocer.tsx) NET-NEW 2026-10-11, the throughline price tag on a string with swappable faces (blank, smudge, ruled, measured, rule, stamped), a flip through edge-on, a continuous `spin`, a destination line that can fill in dotted, and a stamp state. The word under the blank and smudge faces' line is the `destination` prop and prints nothing unless passed (2026-12-09; it printed DESTINATION by default and Ep1209 cut 1 shipped it unwritten). It exists because newsroom `PriceTag` carries only text lines and can't hold a barcode, a destination line or a stamp. ACTIVE.
- `SteelTag` (lib/grocer.tsx) NET-NEW 2026-10-11, the Anchorage rule tag, a steel plate with a barcode, text sized to its string by arithmetic. ACTIVE.
- `GroceryShelf` (lib/grocer.tsx) NET-NEW 2026-10-11, a three-tier rural grocery shelf whose edge tags can be messy (`mess`) or snapped to ruled rows (`snap`). ACTIVE.
- `CodeSheet` (lib/grocer.tsx) NET-NEW 2026-10-11, a mint self-lit code sheet that prints line by line (`progress`) and sweeps a cleaning comb (`comb`). Mint means only AI-written code. ACTIVE.
- `ZoneBeam` and `ZoneWeights` (lib/grocer.tsx) NET-NEW 2026-10-11, the rule's steel beam with hooks and snow loading, and three IDENTICAL gold weights in a fan that can slide out and light up in turn, so nothing implies which zone costs more. ACTIVE.
- `Rotors` (lib/grocer.tsx) NET-NEW 2026-10-11, four quadcopter rotor booms for a cargo crate, `spin` and `fold`, drawn around FlightCrate's origin. ACTIVE.
- `DriftStack` (lib/grocer.tsx) NET-NEW 2026-10-11, a paper and tag stack that grows to a height. ACTIVE.
- `UsdaMarker` (lib/grocer.tsx) NET-NEW 2026-10-11, a plain green signpost with no door, lock or lights because nothing has been decided. ACTIVE.
- `Calipers` (lib/grocer.tsx) NET-NEW 2026-10-11, nickel calipers that open between two points. ACTIVE.
- `RuralSwirl` (lib/grocer.tsx) NET-NEW 2026-10-11, a gust of loose tags on jittering orbits. ACTIVE.
- `Barcode` (lib/grocer.tsx) NET-NEW 2026-10-11, a bar glyph with no digits whose mess can be dialled from clean to doubled and smeared. ACTIVE.
- Episode-local in Ep1011.tsx, candidates for promotion: `DawnTundra`, `CrateOnTundra`, `DrawerWall`, `ProofDesk`, `StoreWall`, `MapTable`, `Silhouette` (with `work`), `Plate`, `QuotePlate`, `Frame`.

## HELD-PROP IDLE RIG — lib/heldidle.tsx (engine advance, machine pass 2026-10-15)
- `HeldProp` + `propIdle()` — `lib/heldidle.tsx` — wraps ANY held prop (drawn unchanged, same coordinates) and gives it life a scene no longer has to remember: a continuous two-period rock about its own pivot, irregular seeded settle nudges (leave fast, overshoot once, arrive slow) and a soft specular light pass across its own silhouette through an SVG lighting filter (no duplicated text). Params: `f`, `px`/`py` pivot, `w`/`h` rough size, `kind` 'rest' | 'hang' | 'float', `seed`, `gain` (0 freezes), `sheen` (default 0.22), `keySide`. Built because 10-08, 10-09, 10-10, 10-11 and 10-15 panels all named held props as frozen (10-15: guide, clinic box, four dials, condition plate at 1.9 to 3.4 percent). Look-dev and measuring stand: `HeldPropLook` (bare vs wrapped, no camera): frame-1-vs-8 change on the wrapped prop median 2.8 to 6.2 percent, bare 0 (`python3 scripts/held_prop_look_check.py`). ACTIVE
- `HeldTravel` + `travelPhase()` — `lib/heldidle.tsx` — NET-NEW 2026-10-26 (engine advance, machine pass) — a TRAVELLING element drawn over a held thing so a held beat has AREA in motion, not only edges: `mode` 'sweep' (two soft light bands crossing the box on a diagonal, one crossing per `period`, default 1.5 s, so any 8-frame window sees light travel; for mid-tone or dark things), 'shadow' (a soft dark lobe drifting across, 3.2 s; for a pale sheet, door or wall) or 'runner' (a bright bead with a fading trail along `path`, a cord, wire or rail). Params: `f`, `x`/`y`/`w`/`h` box in the prop's own coordinates, `seed`, `color`, `strength` (capped 0.38), `clipD` (the prop's own outline instead of the box), `rx`, `from` 'left' | 'right', `gain` (0 removes it). Put it INSIDE the prop's `<HeldProp>` so it rides the rock. No text, pointer-events none, so label_footprint_check never reads it as cover (proved on the stand's SOUTH COAST label). Built because the panel capped Motion on held beats under 6 percent with the camera solved out on 10-22, 10-24, 10-25 and 10-26 (twelve strips on 10-26: painted map, alert lamp, chamber doors, LATER tab, sponsor tag) and HeldProp's rock lifts a frame about one point. Measuring stand: `HeldTravelLook` (a 460x320 sheet the size of 10-26's map, no camera), camera-solved whole-frame change HeldProp alone 1.2 percent, sweep +2.5, shadow +2.6, runner +0.2 (`python3 scripts/held_travel_look_check.py`). `held_beat_check.py --source` (a make_cut source step) names the beats that need one, by shot, before the render. WRAP FORM, 2026-11-15 (engine advance, machine pass; queue heldtravel-glare, repeat 2): pass the held thing as CHILDREN, `<HeldTravel f x y w h mode><Prop /></HeldTravel>`, and the travel is masked to the prop's own drawn pixels through an alpha mask on a `<use>` of the children, so the art is painted once and no `<text>` is duplicated; the box then only sets where the band travels. The bare box form shipped glare quads on 11-13, 11-14 (over the gold plate, an ellipse over the seal) and 11-15 (the letterbox, the basket in shot 8). On the stand, a box 1.9x the sheet changes 0.000 percent of pixels outside it wrapped and 8.7 percent bare, at the same +2.5 lift (`held_travel_look_check.py`, modes 'wrap' and 'loose'); `held_beat_check.py --source` NOTEs each bare-box sweep or shadow by line. MODE "cast", 2026-12-01 (engine advance, machine pass; queue paper-sweep-chrome): ONE soft oval shadow, darkest at its core and fading to nothing, wandering on a 1:2 Lissajous inside the box (3.2 s a loop) so it never leaves the prop and never stops, leaning along its travel and breathing in size, as from something off frame between the prop and the light. USE IT ON PAPER: a card, a page, a sheet, a poster, a form. 'sweep' and 'shadow' are straight near-vertical bands with a lit gap between two faces, and on paper that gap reads as a specular highlight: Ep1201 wrapped its RatingCard, the archive page and the danger poster in 'shadow' and every seat wrote "vertical specular sweep bands", "chrome-sheened" on six stills. On the stand cast lifts +2.3 points (shadow +2.6), and the share of its alpha field that column means explain is 0.50 against shadow's 0.93 (`held_travel_look_check.py`, mode 'cast'); `held_beat_check.py --source` NOTEs a sweep or shadow wrapped around a Card, Page, Paper, Sheet, Poster or Form. ACTIVE
- `IdleFigure` + `figureIdle()` + `headTransform()` — `lib/figureidle.tsx` — NET-NEW 2026-11-09 (engine advance, machine pass) — a HELD FIGURE PERFORMS ON THE BEAT. Wraps ANY figure in its episode's own style (drawn unchanged) and skews it over its planted foot line, so the head travels and the feet stay put, with a hip-drop dip and a floor-up breath; `cues` (frames, usually `p.b(id)` for the figure's beats) make it commit to the other hip on every beat, starting 5 frames early so the 8-frame evidence strip on the beat sees the move, with the head answering 0.1 s late and the off arm lifting. A function child receives the `FigurePose` (`headX`, `headY`, `headRot`, `armL`, `armR`, `blink`, `perform`) to move its own head and arms; `headTransform(pose, cx, cy)` gives the head's transform. Without cues it falls back to humanIdle's seeded schedule. Params: `f`, `x`/`footY` (foot line centre), `h` (drawn height), `seed`, `gain` (0 freezes), `cues`. Built because Motion was the lowest axis on 10 of 15 judge cards from 10-28 to 11-09 ("held figures show no weight shift", 44 of 51 strips under 6 percent on 11-09) while every episode since 10-24 hand-rolled a breath-only `Person`. Measuring stand: `FigureLook` (the 11-09 Person bare vs wrapped, no camera): camera-solved whole-frame change on the beat strips 0.18 bare vs 1.19 percent rigged, about 40 percent of the figure's own area (`python3 scripts/figure_look_check.py`). Enforced by `scripts/figure_rig_check.py` (a make_cut source gate): a component taking `skin`, and the art-direction hero, must draw a lib rig. ACTIVE
- `StrikeProp` + `strike()` — `lib/figureidle.tsx` — NET-NEW 2026-11-09 — a prop that LANDS instead of sliding: a stamp, a gavel, a binder slap, a door. Anticipation (rises `lift` px and stretches over `windup` frames, hangs, then drops fast), contact (squashes `squash` flat and wide on the impact frame, `hit` 0..1 for an ink spread or dust) and settle (one overshoot, arriving slow). `at` takes one frame or an array. Wrap the prop with its contact point `px`/`py` (the stamp face). FigureLook's stamp: 0.44 sliding vs 1.01 percent struck on the strip around the contact. ACTIVE
- `FigureFinish` — `lib/figureidle.tsx` — NET-NEW 2026-11-11 (engine advance, machine pass) — a hand-rolled FIGURE GETS THE PROPS' LIGHT. Wraps ANY figure (drawn unchanged, same coordinates; put it outside `IdleFigure`) and lights it from the house key through an SVG filter on the figure's own alpha: a thin warm RIM just inside the outline on the key side, a soft CORE SHADE falling off across the far side, and a CONTACT SHADOW on the floor under the feet. Never paints outside the drawing and never duplicates a <text>. Params: `x`/`footY` (foot line centre), `w`/`h` (drawn size), `keySide` 'left' | 'right' (default the house key, left), `rim` (0.7), `shade` (0.42), `contact` (0.5; 0 drops the floor shadow), `outline` (the figure's ink width, the rim's inset; default w * 0.05), `rimColor`, `shadeColor`. Built because "figures plainer than props" was named on 11-06, 11-07, 11-10 and every round of 11-11 (Illustration craft 6.5 to 7.0) while every episode's `Person` is a flat fill with an outline. Measuring stand: `FigureLook` mode 'finish' vs 'rig': the finish changes 41 percent of the figure's pixels, brightens the key half (+4.3) and darkens the far half (-13.8), and changes 0.00 percent of the area outside it (`python3 scripts/figure_finish_check.py`). ACTIVE
- `Suit` — `lib/people.tsx` — NET-NEW 2026-11-21 (engine advance, machine pass) — the FACELESS INSTITUTIONAL FIGURE (an official, a lawyer, an ombudsman, a commissioner), promoted from the episode-local rig Ep1119 drew and Ep1121 copied. Defaults NEUTRAL: no necktie and short hair, because the copied rig's tie default made the 11-21 ombudsman read as a man (queue suit-rig-necktie-default). Already wrapped in `FigureFinish` (rim, core shade, contact) and `IdleFigure` (beat idle on `cues`), so figure_rig_check passes it as drawn. Params: `f`, `x`/`y` (foot line centre), `s` (scale of a 300 px figure), `seed`, `cues`, `coat`, `trousers`, `shirt`, `skin`, `hair`, `tie` (false; true draws a brick tie, a string draws that colour), `longHair`, `reach` and `reachL` 0..1 (right and left hand up and out, together a two-handed gesture), `facing`, `walk` (frames walked), `keySide`, `rimColor`, `gain`. No tag prop: draw the boxed name tag after it at y - 330 * s. Keep the feet above CAPTION_TOP (caption_band_check FEET). Look-dev `SuitLook` (remotion still frames 0, 15, 30, 45: default, tie, longHair, two-handed reach, walking, facing left). ACTIVE UPGRADED 2026-11-22 (engine advance, machine pass; all three 11-22 seats: "faceless human heads flat discs with no key/fill/rim"): the head is MODELLED (far-side terminator crescent replacing the centre blob, near-cheek key highlight, ear, neck with the jaw's cast shadow) and carries a FACE by default (brows in the hair colour, eyes that blink every 3.5 s on the seed's phase, a nose stroke, a mouth, a cheek warm). New param `face` (true; false keeps the modelled head without features). Proof: SuitLook frame 40 and a Dispatch1122 probe at 10.0, 52.4 s, faces read at strip scale. UPGRADED 2026-11-23 (machine pass; all three 11-23 seats: pilot and Cahill "stiff, flat finish", "figures ghost on slow moves", "pilot not operating"): the FigureFinish rim now hugs the ink line (`outline` 3.5*s, `rimWidth` 3.2*s; the w*0.05 default floated it 4 px inside and every limb read as a second outline), a hair CROWN covers the skull (the 11-22 cap was a zero-width sliver inside it) and the ear stands clear. ENGINE ADVANCE: new params `operate` 0..1 (a handheld two-stick controller held at the waist in both hands, sticks working continuously and throwing hard on each cue via exported `stickThrow`; overrides reach/reachL) and `seated` (hips drop 62 units onto a splayed stool, knees forward of the coat hem; `stool` sets its colour). Look-dev `OperatorLook` (remotion still frames 0, 15, 30, 45: standing operator, seated operator, seated at rest, operator beside a plain Suit at the pilot's s 1.5). UPGRADED 2026-12-02 (ENGINE ADVANCE, machine pass; queue suit-figure-rigid-held, repeat 3: Ep1202 Nauman rigid across the S4 strip, Hannan locked across S13, staff barely changing in S6, same class as 12-01's seated forecaster and 11-26 Isaacs): new param `talk` 0..1 (default 0, so shipped films render unchanged). Every 66 frames (exported `TALK_PERIOD`, start jittered by seed) one hand, alternating, lifts from the hip to the chest, OPENS (a palm with a thumb, `TalkHand`) and returns, the weight goes to that side and the head dips on the stress; a reaching hand beats down and back instead. Exported `talkBeat(f, seed)`. Works standing and seated. Pass `talk={1}` for any Suit that holds the frame longer than a beat. Proof: `SuitHoldLook` takes `talk`, `seated` and `skin`, and `python3 scripts/suit_hold_check.py --talk` renders judge-length strips (eight frames ten apart) with and without it: 2 to 3 frames at 4.9 to 7.5 percent of the figure box in every window, standing and seated, each strip returning to rest.

## THE GRID KIT — lib/grid.tsx (NET-NEW 2026-10-17, "Ten Billion, How Many Megawatts")
- `ReserveBar` (lib/grid.tsx) NET-NEW 2026-10-17, the HERO, a tall thin glass gauge on boots with a steel head that has a face. `mw` sets the fluid level on a 0 to 60 megawatt scale, `emotion` calm/puzzled/uneasy/worried/sweating/hopeful/unsure/resolved/happy, `look`, `lines` draws LEVEL 1 (38) and LEVEL 2 (15), `sweat`, `walk`, `lamp`. The fluid is cyan and nothing else in a film may be. ACTIVE.
- `CashBlock` (lib/grid.tsx) NET-NEW 2026-10-17, a squat banknote brick with a paper band, a face and stubby arms, the unit-mismatch partner of ReserveBar. `knock`, `squash`, `band`. ACTIVE.
- `HeightChart` (lib/grid.tsx) NET-NEW 2026-10-17, a wooden growth chart with unnumbered ticks and a pencil that draws a labelled line (`mark`, `markK`, `pencil`). Unnumbered on purpose, a numbered scale makes the thing beside it read as a figure. ACTIVE.
- `RemoteControl` (lib/grid.tsx) NET-NEW 2026-10-17, a big horizontal remote with rewind, pause and play, `active` and `press`. `DateDrum` an odometer for the day of the month that rolls back (`roll`). `Switchbox` a wall box with a hazard lamp. `FunnelMachine` a brass funnel that takes a bolt or a plug and gives a brain and coins (`bolt`, `brain`, `coins`, `plug`, `kick`). ACTIVE.
- `GenStack` (a generator hall and stack, run/off/maint, hard hat, goes cold under the hat), `PostcardStreet` (a postcard that unfolds into houses with a rebate check), `OwnPlug`, `LedgerSlip`, `MWReadout` (underscore cursor, never a bar that reads as a 1), `SpareTire`, `HallFront`, `DayRoom` (plaster room with a window, rug and cable near plane), `SnowDay` (low peach sun, seeded drifts near plane). ACTIVE.

## THE NORM KIT — lib/norm.tsx (NET-NEW 2026-10-18, "What Norm Learns")
- `Norm` (lib/norm.tsx) NET-NEW 2026-10-18, the HERO, a mint jelly dome with a face that keeps the dent of whatever is pressed into it and glows red where the real thing does not fit. `dent` none/boot/turn/ring/heart with `dentK` (0..1 depth), `red` and `redAt` (toe/side/dip), `emotion` blank/grin/alarm/proud/worried/sweat/ask/calm/wobbly, `sq` (impact squash), `wob` (continuous jelly wobble), `unset` and `unsetLabel` (the pale NOT SET YET patch), `setK` (firms him), `look`. A reusable deformable-imprint hero for any learn-normal-then-flag story. Mint is only Norm and the band he learned, signal red only on a mismatch. ACTIVE.
- `SkiBoot`, `PhoneApp` (a phone with an unvalued feedback chip and a drill chip, never a score), `Skier`, `FloorPlan` (top-down home plan: sensors, one button, a mint band and a day-trace that can leave the band), `Compressor` (and `ghost` for its dashed twin with a scan line), `Ecg`, `Clipboard`, `ProofCard`, `DeskMold`, `SymposiumStage`. Worlds: `Workbench`, `SlopeBG`, `NightRoom`, `PaperSet`, `YardBG`. ACTIVE.

## THE FOLIO KIT — lib/folio.tsx (NET-NEW 2026-10-20, "ADL 234762")
- `Folio` (lib/folio.tsx) NET-NEW 2026-10-20, the HERO, a manila case folder with thickness, an open state, pocket tabs that stand out and glow, a blank cover, rattle, pin, a note and idle sway and bob. A reusable paper-record hero for any land, permit or filing story. ACTIVE.
- `MapSheet`, `Stamp`, `ReceiptTag`, `DottedBuilding`, `LetterSheet`, `CouncilSign`, `WitnessChair`, `CoinStack`, `Headlights`, `Paperclip`, `VoteLamp` (with `dim`, so a tally never reads unanimous), `OctNote`, `NoteWords`. ACTIVE.
- Worlds: `DeskBG` (banker lamp that clicks on), `ExteriorBG`, `SenateBG`, `CounterBG`, `AerialBG`. ACTIVE.
- Episode-local in Ep1020.tsx, candidates for promotion: `Plate`, `QuotePlate`, `Frame`.

## THE PROSPECT KIT — lib/prospect.tsx (NET-NEW 2026-10-22, "The Hair Above the Ground")
- `Plumb` (lib/prospect.tsx) NET-NEW 2026-10-22, the HERO, a brass plumb bob on a hairline string with a face on its shoulders, a labelled metaphor for a reader of maps. Fixed at (x, y), tip `len` away, long irrational swing (`amp`, `ph`), `tremble` when a hair above something, `look`, `eyes`, `mood` wary/curious/worried/wide/droop/ask/sheepish, a hang `tag`. `plumbTip()` returns where the tip is. It never lights up and never points. ACTIVE.
- `DrillBit` (lib/prospect.tsx) NET-NEW 2026-10-22, the throughline: a steel tricone bit with a face. `tilt` (asleep on its side to upright), `tarp` (moss tarp over it), `cape` (the tarp behind its shoulders), `eyes`, `yawn`, `shake`, `spin`, `sink` (px into the ground, clipped), `twitch`, `dust`. Steel is cold on purpose, it is the one thing that grades. ACTIVE.
- `VellumSheet` a survey sheet seen from above (contour rings, vermilion flight lines drawn row by row, a blue patch, lichen glow where rock differs, tape). `SurveyHeli` a side-view survey helicopter with a towed sensor bird. `Globe` a blue ball with a vermilion ribbon that winds `wrap` laps and trails slack. `RockBlock` a banded rock cutaway with periwinkle field lines and glow. ACTIVE.
- `HangTag` (a tag on a string sized to its string by arithmetic, given atX and camScale it slides inside the 54 px safe margin; 2026-12-29 `border` 'dashed' with `borderColor` adds an inset dashed rule, `string` recolours the cord; 2026-12-29 panel r1 `padY` pads the tag top and bottom so a dashed rule clears the glyphs), `HollowQ` (an outlined question mark, a target that is only a guess), `Zzz`, `PinOutline` (a dashed pin, an unnamed place), `DownloadArrow`, `DepositBlob`, `ReleaseScroll`, `RollTube`, `Pedestal`, `Loupe`, `PaperPlane`. ACTIVE.
- Worlds: `TableBG` (dark spruce survey table, a lamp pool, a ruler/pencil/tape near plane), `LampArm` (brass lamp on an arm), `DuskTundraBG` (cold late-day tundra with periwinkle hills). ACTIVE.

## THE PERMIT KIT — lib/permit.tsx (NET-NEW 2026-10-23, "The Rule That Stops at the Fence")
- `Dotty` (lib/permit.tsx) NET-NEW 2026-10-23, the HERO, a paper permit form with a face, a paperclip and four tick rows, a labelled metaphor. `mood` proud/read/cross/wobble/ask/beam/flat/wary/curious, `armL`/`armR`, `walk`, `lean`, `sticker`, `tack`, `labels` override, `sq` squash, `look`. 2026-12-18 adds `band` (the header band's fill, default the borough emerald) and `art` (any SVG drawn in her own frame over her rows, so it sways and breathes with her; Ep1218 uses it for tomato row ink, a recessed ACCURACY field with a silver cursor, a dark-row gradient, a magnifier resting on row 3 and cursor light on her face).
- `RainGauge` (lib/permit.tsx) NET-NEW 2026-10-23, the throughline: a clear one-inch tube under a funnel with a wind vane and a rail of two brass hooks. `tag1`/`tag2` hang a PTag on a hook, `level` water, `hairline` a dashed level marker, `labels` draws its own 0 and 1 IN scale (pass false beside a ruler).
- `PTag`, `Building` (three floors in cutaway, `lit` per floor), `Stair`, `Hatch`, `ParcelPlane`, `ParcelPlane`, `SnowMorningBG`, `PaperRoomBG`. ACTIVE.
- Episode-local in Ep1023.tsx, candidates for promotion: `Balance` (a two-card beam), `FloorSign`, `BuildingWorld`.

# Thaw kit family (2026-10-24, "Seeing Is the Easy Part")

- `SoilColumn` (`lib/thaw.tsx`) NET-NEW 2026-10-24 — layered cut of Interior ground: moss mat or char, thawed peat, frozen ground with ice lenses and silt, a foot ruler on the left edge, `thawDepth` 0..1 that can move, `burned` (mat gone, char on dark peat, thaw-front glow via `glow`), `carbon` 0..1 amber motes lifting out of the peat. Form-shaded, ink outlined, contact shadow — ACTIVE
- `ThawProbe` (`lib/thaw.tsx`) NET-NEW 2026-10-24 — plain faceless steel rod with a rubber T handle and quarter-foot ticks (long tick each foot), driven by `depth` (px of rod below the surface `y`), `jolt` shakes it on a stop, contact shadow at the entry — ACTIVE

## Sign kit (2026-10-25, "One Word, Every Size") - lib/sign.tsx
- Plate (lib/sign.tsx) NET-NEW 2026-10-25, the HERO and throughline. A rigid enamel sign with a brass rim, stubby cedar legs (legH, 0 to hang) and a face, lettered DATA CENTER. stretchPx telescopes the body like taffy while the lettering holds its size, crack opens a hairline at the left rim clear of the lettering. Moods: smug, plain, strained, worried, curious, alarm. Reacts to SIZE only, never to policy. Lettered only at s 0.8 or more (PLATE_MIN_LETTERED_S, the 10-25 panel could not read it at 0.5 to 0.62): a smaller cameo passes lettered={false}, and scripts/plate_scale_check.py fails the episode source otherwise. Built new because AllowanceBoard, HandbookPlate, SteelTag and CouncilSign are rigid and faceless; BrassPlate's brass tokens are reused. ACTIVE.
- Ruler (lib/sign.tsx) NET-NEW 2026-10-25. A long cedar ruler with brass end caps and no marks until given ticks: kind 'ink' (closed, filed), 'dash' (proposed) or 'open' (the undrawn one, signal pink #E8457A). The horizontal twin of HeightChart without the pencil. ACTIVE.
- SIGN (lib/sign.tsx) the palette tokens, incl. the single accent signal pink.

## THE BALLOT KIT — lib/ballot.tsx (NET-NEW 2026-10-26, "Not Yes or No"; registered by the machine pass 2026-10-26)
For any election, ballot measure, bill or vote story. Palette `BAL` (steel blue, cream, cranberry ONLY for the flag and curtains, aurora green ONLY for electricity). Draw space: origins at the base centre (ground line), +y down.
- `BallotBox` NET-NEW 2026-10-26, the HERO, a tall steel-blue ballot box (200x300) on stubby legs with a slanted hinged lid, the deposit slot on top, a carry handle, a cranberry flag, two eyes and a SLOT for a mouth that swallows and spits slips. `mood` blank/squint/sweat/worried/ask/calm/surprise, `mouth` 0..1, `look`, `flagDroop`, `facing`, `phase`; breathes, sways and blinks on its own. It reacts to the slip, to size and to the grid, never to a candidate or a side. ACTIVE.
- `Slip` NET-NEW 2026-10-26, the throughline, a cream ballot slip (380x520) whose YES and NO boxes MELT (`melt` 0..1) and set into three sliding rails; `head`, `vals`, `pulse`, `blank` (the same slip as an empty rule sheet), `penAt`, `tick` 'none' | 'yes' | 'no', a continuous flutter. ACTIVE.
- `Rails` NET-NEW 2026-10-26, the three rails alone (default SIZE / PLACE / WHO PAYS, any three `labels`), knob positions `vals` 0..1, a `pulse` that swells a knob, `show` fade, `onlyIdx` for one rail. ACTIVE.
- `Lectern` NET-NEW 2026-10-26, a wooden lectern with a faceless navy bust (`bust`) and a boxed name `card` sized to its text, `lit` 0..1, `pennant`/`pennantK`, `hop`; bobs and sways. Named Lectern because `Podium` is in polecam.tsx. ACTIVE.
- `Gate` NET-NEW 2026-10-26, a padlocked wooden gate, a PAUSE WITH AN END CONDITION, never a wall: a keyhole and a labelled key (`keyLabel` STUDY or FRAMEWORK, `keyK` travel into the lock, `dashedKey` for a key that does not exist yet, `keyShow`), `open` swings the leaves. ACTIVE.
- `InTray` NET-NEW 2026-10-26, a wooden IN tray with a tab (`tabText`, default LATER, `tab` raises it), a lamp (`lamp`), `dust`, an optional `archLabel` arch over it, and `children` drawn between its back and front walls so a sheet stands in it. ACTIVE.
- `BillSheet` NET-NEW 2026-10-26, a paper bill that lies face down (`face`), flips over (`flip` 0..1), types its `title` and two heading `lines` (`typed` 0..1) and takes a `stamp`; a slow bob. ACTIVE.
- `AK_PATH` — `lib/akmap.ts` — promoted 2026-10-26 from Ep1026.tsx, a STYLISED painted-map Alaska outline in a 1000x700 box (Interior body, south-coast notch, Alaska Peninsula west, panhandle south-east), closed so it clips terrain cleanly. NOT a true lon/lat projection: never place a real town by coordinate on it. Ep1026's MapLand (S6) is the reference drawing. Moving it left Ep1026's S6 frames byte-identical. ACTIVE. For any map a judge will read as Alaska, or any town placed by coordinate, use `AlaskaOutline` + `akProject` (lib/akgeo.tsx, 2026-11-26) instead.
- Episode-local in Ep1026.tsx, candidates for promotion: `MapLand` (the painted map with rivers, ranges and drifting cloud shadows), `NearRail`.

## THE SONAR KIT — lib/sonar.tsx (NET-NEW 2026-10-28, "The River It Never Saw")
For any story about a sensor that counts, a model that reads imagery, or a result measured on one place and not another. Palette `SON` (green-black water, phosphor mint for what is measured, saturated orange echoes, one pale gold center line, violet ONLY for dashed unknowns, coral ONLY for one jump). Local coords: the apex of the fan at (0,0), the fan rises toward -y, the base hangs below.
- `Wedge` NET-NEW 2026-10-28, the HERO: a sonar fan (38 degree half angle, radius `R`) on a squat slate base with two tally wheels. `faceless` is the AGENCY BANK INSTRUMENT (a status panel, no eyes, `plaque` for its label) and the faced version is THE MODEL (two eyes that track `look`, `mood` idle/reading/unsure/proud/squint/wide, blink, breath). `lit` 0..1 fan brightness, `dark` 0..1 and `darkFrom` degrees black-out the right sector (the unknown) with `darkQ` a violet question mark, `blobs` fish echoes, `boxes` mint reticle boxes on echoes near the line, `line` 'bare'|'ruled'|'needle'|'dashed'|'hook' with `lean`, `dashFrom`, `hook`, `ghost` for a dashed unlit fan, `inFan` children in the fan clip, `base={false}` for a fan alone. ACTIVE. Never draw the faced Wedge deployed on a real bank.
- `CenterLine` NET-NEW 2026-10-28, the throughline: a pale gold line with a glow, `mode` bare / ruled (ticks) / needle (a trembling pointer at `lean` degrees) / dashed / hook, `dashFrom` turns the upper part violet and dashed, `draw` grows it, `pegs`. ACTIVE.
- `EchoBlobs` NET-NEW 2026-10-28, a deterministic population of orange fish echoes crossing the fan on hashed lanes (`n`, `speed`, `dirRight` fraction going right, `darkX` where they vanish into the dark, `boxes` + `boxDash`). Cap n near 150. ACTIVE.
- `Odometer` NET-NEW 2026-10-28, a brass bezel with N rolling digit wheels (`value` is continuous, `digits`, `commas`, `size`, `label`); the last wheel rolls between integers. ACTIVE.
- `SonarWater` NET-NEW 2026-10-28, the backdrop: green-black water gradient (`mood` night/dusk/fog), a rippling surface band and far-bank silhouette at the top, range lines, two speeds of motes, optional `bank`. ACTIVE.
- `fanPath(R, a0, a1)` the wedge path helper. Episode-local in Ep1028.tsx, candidates for promotion: `NearBank`, `Gauge`, `Sheet`, `Stamp`.

## THE DEPOT KIT — lib/depot.tsx (NET-NEW 2026-10-29, "The Reactor Is Still a Dotted Line")
For any story about a paper trail, a deal or an announcement whose terms are stated in some places and blank in others. Palette `DEP` (deep aubergine sky, a narrow rose-violet horizon band, blue-white snow, manila tags, gold only for money, ice cyan only for the unknown, stamp red only for NOT STATED). Hero cast is the shelf's `Sourdough`; this kit is its world.
- `DepotBG` NET-NEW 2026-10-29, the exterior: sky, band, ridge, two sheds, a pole line, drifting snow and the snow ground; `dim` darkens it, `warmLeft` toggles the band glow. ACTIVE.
- `NearDrift` NET-NEW 2026-10-29, the near plane: ink-outlined snow mounds with tufts across the lower third under the caption card. ACTIVE.
- `NuSunTag` NET-NEW 2026-10-29, the THROUGHLINE shipping tag: origin is the eyelet; `flip` 0..1 turns it to a passed-in `back`; the front has four ruled lines (`states` blank, asked, stamped) with `stampP` NOT STATED stamps; `sway`, `flutter`. ACTIVE.
- `TagPost` NET-NEW 2026-10-29, the wooden post and crossarm the tag hangs from. ACTIVE.
- `NuSunOutline` NET-NEW 2026-10-29, a reactor as a dashed ice-cyan OUTLINE with no fill and no shadow (`k` draws it on, `label`); `variant="oklo"` is the stated version, an ink dashed outline with a paper hatch. ACTIVE.
- `Crate`, `Chip`, `Calendar` (`cross` draws crossings one at a time), `MergerJar`, `CoinStream`, `PaperDoc`, `Sled`, `PoleLight` (`on`), `Mailroom` (cold cork-board wall), `CountBox` NET-NEW 2026-10-29, small props, ACTIVE.
- Episode-local in Ep1029.tsx, candidates for promotion: `Shed` (interior wall), `Lamp`, `StampMark`, `SmallTag`, `Certificate`, `TagBackTerms`, `CondChips`, `Lab`.

# Chart-room family (2026-10-31, "A Ceiling Is Not a Cable") — `lib/fiber.tsx`

- `Pip` — `fiber.tsx` — ACTIVE. A faced brass question token (scalloped silhouette, eyes, brows, blink, squash, emotions curious/puzzled/wry/thoughtful/determined/hopeful/reading), a faced cousin of the shelf `QuestionToken` drawn fresh so the shelf token is untouched. Its engraving is a separate `PipBand` plate under it so long strings stay legible.
- `PipBand` — `fiber.tsx` — the engraving plate for Pip, sized to its string by arithmetic.
- `ChartBG` — `fiber.tsx` — cream chart paper with ruled border, graticule and compass rose, optional cobalt sea band.
- `CableRun` — `fiber.tsx` — an ink-keylined cream cable along any path with `draw` 0..1, a travelling pulse and a dashed graphite mode for the undecided.
- `Gauge` — `fiber.tsx` — a brass tide gauge with a painted ceiling label at the top and water at zero.
- `Chronometer` — `fiber.tsx` — a lidded brass ship's chronometer with a vermilion tab; `lid` 0..1 opens it onto a date.
- `ScalePans` — `fiber.tsx` — a brass two-pan scale on a stage with `tilt` -1..1, children for each pan and optional pan labels.
- `ScalePans build="arched"` + `archedGeom` + `archedAngle` + `ARCHED` + `SCALE_METAL` (`fiber.tsx`) — ENGINE ADVANCE 2026-12-29, HERO of "Nothing To Lean On". The FACED build: a tall tapered column on a round plinth, a bowed beam with scroll ends on a round hub that carries a face, deep bowl pans on long three-strand chains that hang plumb and swing with a lag. Params: `metal` 'brass' | 'copper'; `build` 'arched'; `chain` (px, default 300); `arm` (half beam, default 330); `face` {size (hub diameter, default 210), emotion steady|strain|worried|gulp|relieved|awe|cautious|grateful|curious|earnest|look, look -1..1, blink, knit}; `reach` 0..1 telescopes the `reachSide` end 70 px and lifts it 10 degrees (spring it in the scene); `cues`/`toward`/`gain` run lib/objectact acting beats on the whole scale; `onBeam` nodes ride in the beam's frame (a weight slides and stays); `halo` a soft disc behind the hub (chalk dust on a dark board). Origin the plinth foot; at s 1 the hub is 470 px up and the beam spans 660. `archedGeom()` returns hub and chain points in caller space for match cuts and hands. Without build/face/metal the bench build renders exactly as shipped. Look-dev `ScaleLook`. ACTIVE.
- `Keyhole`, `Postcard`, `Phone`, `Sign`, `Doc`, `Magnifier`, `DeskNear`, `Pin`, `AlaskaShape` (wraps `AK_PATH`), `WestCoast` — `fiber.tsx` — chart-room props. `DeskNear` is the lower-third near plane of rolled chart edges, pencil and ruler.
- Episode-local in `Ep1031.tsx`, candidates for promotion: `PencilLine`, `Chart`, `SeaWindow`, `Hat`, `WordTag`, `Stage`, `Lab`, `Plate`.

# The ticket kit (2026-11-10, "Take a Number") — `lib/ticket.tsx`
- `TakeANumberMachine` (`ticket.tsx`) — NET-NEW 2026-11-10, HERO of "Take a Number". A fat faceless vermilion deli-counter dispenser with a split-flap sign on a post. Params: `flip` 0..1 (the sign flips), `print` 0..1 (a ticket slides out of the slot), `shake` 0..1 (the clack), `head` (the sign's top line, default NOW SERVING) and `sign` (its value). Drawn at its base so it stands on any ground line; wrap in HeldProp for idle life. Signs are status claims: write only what the record supports. Reuse for any permit, queue or place-in-line story.
- `Ticket` (`ticket.tsx`) — NET-NEW 2026-11-10, the throughline. A cream stub with a vermilion header band, serrated notches, a number, optional slate-ink stamps (`stamps`, `stampK`), a `split` 0..1 that tears it into two labelled halves (`labels`), `curl` and a dashed `ghost` mode.

# The roof sensor (2026-11-11, "The Roof Puck") — `lib/sensors.tsx`
- `RoofPuck` (`sensors.tsx`) — NET-NEW 2026-11-11, HERO of "The Roof Puck". A car's roof sensor dome WITH A FACE: smooth graphite `body` (#2A2F36 default) on a mount plate with bolts, side radar/lidar windows, a round lens eye, two micro-wiper eyebrows and a hoarfrost `rim` (the brightest neutral). Shape language: smooth dome and soft rings against jagged crystalline rime. Params: `frost` 0..1 (jagged rime advancing from the left, so 0.5 reads half frosted), `clearRing` 0..1 (heated clear ring melted round the eye), `mode` 'blind' (lens blanked white) | 'backup' (blanked plus amber radar/lidar rings pulsing out) | 'wheel' (four traction readouts on the ring) | 'clear', `emotion` sleepy/alert/startled/wary/relieved/determined/pensive/chatty/tense/flat (lid and brow pose), `glow` 0..1 amber heater ring (amber = live mechanism only), `qmark` 0..1 a wiped question mark in the rime, `look` -1..1 iris, `open` 0..1 lid multiplier, `seed`. Drawn at its base centre, about 260 px wide at scale 1; vitals idle bob and desynced blink built in. Reuse for any sensor, camera, autonomy or vehicle-perception story — ACTIVE

# The ice seal family (2026-11-14, "Two Pixels, One New Name") — `lib/iceseal.tsx`
- `RingedSeal` (`iceseal.tsx`) — NET-NEW 2026-11-14, HERO of "Two Pixels, One New Name". The shelf's first finished ice seal (only the dashed RingedSealGhost existed): slate teardrop body with pale ring rosettes, inner pale belly, big dark eyes with catchlights, whiskers, clawed fore flipper, fanned hind flippers, contact shadow. Params: `lift` 0..1 (head and chest up), `look` -1..1, `emotion` calm/curious/squint, `pixels` 0..1 (collapses into two survey pixels, warm when `thermal` > 0.5), `thermal` 0..1 (IR heat glow over the body), `seed`, `facing`. Idles: breath, seeded blink, whisker twitch, hind flipper curl. Look-dev comp `SealLook`.
- `SurveyPod` (`iceseal.tsx`) — NET-NEW 2026-11-14. An aerial survey belly camera: enamel capsule with a COLOR lens and a THERMAL lens as its eyes, on a mounting strut, and a riveted NAMEPLATE whose `text` is a prop (width by arithmetic via `podPlateW`). Params: `plateGrow` (the plate swells, lenses keep their size), `plateSpin` 0..1 (coin spin, `backText` on the back face), `gold` (gold-leaf plate), `look`, `lookDown` 0..1, `shutter` (frame of a shutter click: flash plus squash), `plateSize`, `strut`.

# The record slot family (2026-11-15, "The Slot Without an Edge") — `lib/recordslot.tsx`
- `Flap` (`recordslot.tsx`) — NET-NEW 2026-11-15, HERO of "The Slot Without an Edge". A blackened-gunmetal door letterbox WITH A FACE, front-on (never brass): rivet eyes with gunmetal shutter lids and screw-slot brows, a nickel slot frame as the mouth with a hinged flap that swings in over a dark throat, corner screws, rain beads hanging from the lip, a travelling lip glint. Origin is the mouth centre; backplate 420 x 250 at scale 1. Params: `open` 0..1, `gulp` 0..1 (squash, cheek puff), `emotion` calm/pleased/puzzled/strained/wary/startled, `look`/`lookY` -1..1, `cross` 0..1, `faceplate` 0..1 (a steel plate swings in and bolts on BESIDE the mouth, never over it), `bolts` 0..4 (each bolt head fires cinnabar with a flash ring), `cutoutGlow` 0..1 (the plate's form-shaped cutout lights amber), `dashSolid` 0..1 (the cutout's dashed fourth edge is inked solid from the top), `dashGlow` 0..1, `tag` 0..1 (a BLANK hang tag drops on a chain from the plate corner), `tagSwing`, `plateOnly`, `seed`. Draws no text. For any story about how people reach an institution: records, permits, mail ballots, comment periods.
- `Tote` (`recordslot.tsx`) — NET-NEW 2026-11-15. A small seafoam courier robot: rounded box on two spoked wheels, a dark screen face with seafoam eyes and mouth, an antenna, a leather satchel on a strap. It CARRIES, it never writes. Origin is the wheel contact point, about 230 tall at scale 1, own contact shadow. Params: `roll` (px travelled, spins the wheels), `lean` -1..1, `emotion` eager/puzzled/calm, `satchelSwing` 0..1, `envelope` 0..1 (an envelope rises out of the satchel), `facing`, `seed`. Idles: bob, blink, antenna sway. EXTENDED 2026-12-28 (defaults draw the old Tote unchanged): `body` enamel colour (Ep1228 plum #6B3F7A), `antennaDroop` 0..1, `armAngle` (degrees; a jointed gripper arm from the body front, undefined = no arm), `grip` 0..1 gripper opening, `flap` 0..1 (satchel flap opens on a blank round-cornered form), `look` -1..1 (eyes slide toward the back for a glance over the shoulder).

# The forest family (2026-11-16, "The Forest Can't Stand on the Ice") — `lib/forest.tsx`
- `VoteTree` (`forest.tsx`) — NET-NEW 2026-11-16, HERO of "The Forest Can't Stand on the Ice". The shelf's first tree with a face and first thing that VOTES: a birch-bark trunk with dot eyes, a crown split on a visible yes/no fork (`fork` lights it radar lime), a branch-hand that raises a ballot paddle `paddle` 'ice'|'water' (`paddleUp`, `flip` edge-on flip, the label counter-flips on `facing={-1}`). `pop` rises out of the ground with squash, overshoot and a snow burst; `emotion` calm/curious/puzzled/proud/worried/startled; `look`; `snow` cap; `rim` colour with `rimSide` (1 right, -1 left, for a dusk sun at screen left); `cast` a long ground shadow (+ right, - left). Idle sway, breath and blink per `seed`. Built for any ensemble model story (random forest, boosted trees, a committee of models). Never draw a countable tally of paddles as a result. BEAT IDLE 2026-11-16 (engine advance, machine pass): `cues` (frames, usually `p.b(id)`) make it perform on each beat through `figureIdle` (weight committed over the planted foot 5 frames early, crown tilt, eyes answer late, the free branch-arm lifts), `idleGain` scales it, no cues draws exactly as before. — ACTIVE
- `Grove` (`forest.tsx`) — NET-NEW 2026-11-16. A troupe of VoteTrees in receding rows with per-tree seeds; `pop` staggers them up like whack-a-moles, `paddle`/`paddleUp`/`flipAt` vote together, `lookAt` turns every head to a screen x, passes `cast` (scaled by row) and `rimSide`. `cues`/`idleGain` (2026-11-16) pass the beat idle to every tree, each a seeded 0 to 3 frames late so the troupe ripples inside the strip. Measuring stand `ForestLook`: on the beat strips the troupe moves 0.86 percent of the frame bare (as 11-16 shipped) vs 3.67 with cues, the thermometer 0.01 vs 1.15 (`python3 scripts/forest_look_check.py`). Any faced lib character drawn without cues or an IdleFigure fails `scripts/figure_rig_check.py`. — ACTIVE
- `Thermometer` (`forest.tsx`) — NET-NEW 2026-11-16. A wall thermometer, glass tube on a wooden backing board with a dot-eye face (wood, never an enamel pill): `level` red column, `lean`, `glasses` (teacher), `point` left arm, `rim`/`rimSide`, `cast`. Supporting cast for "a simple temperature model"; never the centred portrait subject. `cues`/`idleGain` (2026-11-16): the beat idle, the board leans over its foot, the face answers late, both arms lift. — ACTIVE
- `KettleLake` (`forest.tsx`) — NET-NEW 2026-11-16. A seeded thermokarst polygon set into the ground with a dark bank: `ice` 1 frozen (celadon, cracks) to 0 open water (teal, travelling ripples), `crack`, `radar` lime scan line, `glow` a fuchsia field-flag rim (flagged for a field check, never heat or error; the ink edge softens as it rises), `detail={false}` for fields of many, `dim`. `lakePath()` exported. — ACTIVE
- `SurveyStake` (`forest.tsx`) — NET-NEW 2026-11-16, on the shelf, not cast in its first film. A wooden survey stake with a yellow flagging ribbon and an optional hanging `tag`. — ACTIVE

# The chalkline family (2026-11-18, "Clear on Size") — `lib/chalkline.tsx`
- `Chalky` (`chalkline.tsx`) — NET-NEW 2026-11-18, HERO of "Clear on Size". A dented safety-orange surveyor's chalk-line reel WITH A FACE: fat disc case with rivets and a dent, brass hook nose-tip where the string leaves (`chalkyHook(x,y,scale,facing)` gives that point), a crank arm (`crank` in turns), mitten boots that brace and skid (`skid`), an olive knit earflap hat with followThrough flaps, `sneeze`, `hop`, `look`, and `cues` beat poses through figureIdle like the forest family. Key light is skylight from the upper left. The first shelf hero that DRAWS a line through the world. — ACTIVE
- `ChalkLine` (`chalkline.tsx`) — NET-NEW 2026-11-18. A snapped chalk string from (x1,y1) to (x2,y2), always DASHED ultramarine (a recommendation, never paint): `draw` 0..1 snaps it with a travelling whip wave, `grayFrom` turns the far part gray and fuzzy with drifting dust, `sag` droops a slack line, `fadeEnd` loses the end in fog, `wiggle` for a live string. — ACTIVE
- `ChalkPuff` (`chalkline.tsx`) — NET-NEW 2026-11-18. A seeded puff of chalk dust that blooms and fades over t 0..1. — ACTIVE
- `TripPinCutaway` (`chalkline.tsx`) — NET-NEW 2026-11-18. The reel opened: a spool of wound string and three brass trip pins on the rim, each `tripped` 0..1 swings it and lights its cap; `labels` per pin (pass '' until a pin trips so labels engrave at trip time), sized to their strings. — ACTIVE
- `PaintCan` (`chalkline.tsx`) — NET-NEW 2026-11-18. A sealed paint can, charcoal or white, with a label and a `drop` landing with squash. The lid never opens. — ACTIVE
- `ParcelSlip` (`chalkline.tsx`) — NET-NEW 2026-11-18, on the shelf, not cast in its first film. A slip on a string with an empty tick box and a pencil question mark. — ACTIVE
- `ChalkMark` (`chalkline.tsx`) — NET-NEW 2026-11-18. An unstruck dashed chalk mark pressed into the snow around its words, `draw` 0..1 traces the dashes in. — ACTIVE
- `Genset` (`chalkline.tsx`) — NET-NEW 2026-11-18. A FACELESS diesel genset on skids with a gauge panel and an exhaust stack that puffs soot (`puff`); used as a small icon on a rope tag. — ACTIVE
- `ChainFence` (`chalkline.tsx`) — NET-NEW 2026-11-18. A weathered umber chain-link run from x1 to x2 with posts and contact shadows, `sway` shakes the wire. Nothing is drawn behind it by the component. — ACTIVE

# The groundstop family (2026-11-19, "One Thousand Knocks") — `lib/groundstop.tsx`
- `SuggestionSlip` (`groundstop.tsx`) — NET-NEW 2026-11-19, HERO of "One Thousand Knocks". A chubby folded paper route card WITH A FACE and NO HANDS (it can only suggest and slide, never grab): curled corner, crease, a dashed pencil route on its belly (`route` 0..1 draws it), `fold` shrinks it toward its crease in fear, `sweat` runs an ink bead, `nod`, `look`, an optional `tag` tab (SMART, FLYWAYS), and `cues` beat poses through figureIdle. Key light low on screen left. The shelf's first advisory-AI character. — ACTIVE
- `Airliner` (`groundstop.tsx`) — NET-NEW 2026-11-19. A faced jet in three-quarter side view, eyes in the cockpit windscreen, ivory livery with a persimmon cheat line and pine tail, emotions calm/wince/wide/hopeful/glum, `strain` leans it against its chocks, `cues`. — ACTIVE
- `Router` (`groundstop.tsx`) — NET-NEW 2026-11-19. A FACELESS rack router with port grid and an LED row whose `leds` 0..1 runs from calm green blink to strobing amber, optional packing `peanuts`, a FRAGILE sticker, a cardboard `boxed` state and a cyan `glow`. — ACTIVE
- `CorkBoard`, `PushPin`, `BoardString` (`groundstop.tsx`) — NET-NEW 2026-11-19. An evidence board with frame and cork texture; push pins that drop in with a bounce; strings between pins that go taut or `slack` (never cut), grow with `draw`, `twang` on tightening, and an optional `glow`. — ACTIVE
- `Tarp` (`groundstop.tsx`) — NET-NEW 2026-11-19. A lumpy tarp over a hidden shape with a hanging tag, `bump` jolts it from underneath, `lift` yanks it off up and right. — ACTIVE
- `Stopwatch`, `Magnifier`, `Pie`, `CopperCoil`, `DeskCalendar` (`groundstop.tsx`) — NET-NEW 2026-11-19. A brass stopwatch whose `sweep` turns the hand; a magnifying glass that `hover`s and never lands; an uncut pie with steam and a tag; a coil of old copper with an oversized luggage tag that `slide`s down it and flutters `off`; a desk calendar whose top page `flip`s from `page` to `next`. — ACTIVE
- `RouterField` (`groundstop.tsx`) — NET-NEW 2026-11-19. A grid of router outlines (cols x rows), the first `installed` outlined, the first `lit` glowing cyan in a seeded order as `litT` runs 0..1. — ACTIVE

# The auction kit (2026-11-21, "Lot 1, Your Chats") — `lib/auction.tsx`
- `Scrollback` — `auction.tsx` — NET-NEW 2026-11-21, HERO of "Lot 1, Your Chats". A faced chat history: an accordion of rounded chat bubbles (pale spruce-mint head bubble with the face, the stack alternating a warm user tint and a slate AI tint) with a trailing scarf of small older-message bubbles. Params: `emotion` calm/worried/shy/startled/hopeful/wary/relieved, `squash` -1..1 (accordion compress or stretch), `unspool` 0..1 with `scarfTo` (the scarf streams out), `blush`, `look`, `count` 0..5 bubbles under the head, `sweat`, `cues` (figureIdle beat performance, satisfies figure_rig_check). Origin bottom centre; about 200 wide and 420 tall at scale 1. `scrollbackTop(y, scale, count)` returns its head top for staging.
- `LotTag` — `auction.tsx` — a mustard auction tag on a string, rows of mono text sized by arithmetic, `sig` draws an empty signature line, `flip` 0..1 turns it over, `swing`. Origin is the knot; hang it from something (a peg), never from air.
- `Gavel` — `auction.tsx` — walnut gavel with a NEUTRAL brass band and a vertical handle as one piece; land it with `StrikeProp`.
- `Crate` — `auction.tsx` — stencilled pine crate, label sized to fit inside its end bands, `tint`.
- `BidPaddle`, `Cake`, `Curtain` — `auction.tsx` — a round mustard paddle on a handle, a two-candle cake whose flames gutter, an oxblood curtain pair that parts. Built for this film and cut at Gate 0 (fairness, and a covered reveal restaged 11-19); kept for reuse with that caution.
- `KitchenBG` — `auction.tsx` — night kitchen: oiled birch-plank wall, window onto a snowy mountain range under a moon with falling snow and a spruce row, pendant lamp pool, table top with an oilcloth runner. Params `tableY`, `win*`, `snow`, `lamp`, `seed`.
- `CourtBG` — `auction.tsx` — walnut courtroom: plaster wall, wainscot, a tall arched window with a light shaft, a generic brass seal disc, a panelled bench, slate carpet and an optional baluster rail for the lower third. Params `benchY`, `benchX`, `rail`, `seed`.

# The canary family (2026-11-22, "The Bird That Says No") — `lib/canary.tsx`
- `Nix` — `canary.tsx` — NET-NEW 2026-11-22, HERO of "The Bird That Says No". A lichen-chartreuse felt canary (a MODEL, a warning before harm, never a miner) holding a card in its right wing. Params: `mood` alert/smug/worried/steady/tired, `card` 0..1 raise (anticipation, overshoot), `flip` 0..1 through edge-on from `cardText` to `cardBack`, `reticle` draws a sighting reticle on the card face, `snapAt` head snap with overshoot, `look`, `monocles`, `flag` 0..1 pennant from the left wing, `hop`, `silhouette`, `cues` (figureIdle beat performance, satisfies figure_rig_check). Origin between the feet; about 120 wide and 150 tall at scale 1. — ACTIVE
- `Microbe` — `canary.tsx` — a faced lilac-dusted chartreuse rod in a tiny hard hat, flagella wiggle, `carry` hugs a speck, `mood`, `cues`. — ACTIVE
- `Speck` — `canary.tsx` — a lilac rare-earth grain with a twinkle; lilac is reserved for it and a working flask. — ACTIVE
- `RefuseLump` — `canary.tsx` — a faceted soot-charcoal lump of coal refuse with a few specks inside. Never tie it to a named mine. — ACTIVE
- `Flask` — `canary.tsx` — glass Erlenmeyer with `fill`, lilac `glow`, a dashed `fillLine`, bubbles, an optional lump or microbe `crew` inside. The throughline object of its first film. — ACTIVE
- `BenchDial` — `canary.tsx` — a round bench gauge on a stalk with a red zone, a jittering needle and a label plate sized to its string. — ACTIVE
- `ScaleWall` — `canary.tsx` — a tall cobalt block wall that `grow`s from the floor with overshoot, or `dashed` as a planned plant-scale outline. — ACTIVE
- `Staircase` — `canary.tsx` — a chalk-white paper zigzag staircase of `steps` revealed 0..1 between two points, or `dashed`. 2026-12-29: `stepStyle` (array of 'solid' | 'dashed', one per step) draws a mixed run of chalk steps (solid filled with `fillSolid` and inked in `ink`, dashed as chalk outlines in `color`), and `wobble` (px) boils every edge with a chalk-hand wobble re-seeded every 4 frames. — ACTIVE
- `GoalStool` — `canary.tsx` — a four or five tread step stool, outline (dashed) by default so it reads as a goal, never a result; `slide`, `label`. — ACTIVE
- `BenchWorld` — `canary.tsx` — a lab bench at blue hour: a window onto a mountain range with a lit town grid below and spruce on the slope, a sill of jars, a honey-cream lamp pool, cabinets, and a near glassware rack. `seed` varies ridge, sill and rack; `dusk` 0..1; `wallUp` raises a ScaleWall in place of the window; `behind` slots people behind the bench; `near` toggles the rack. — ACTIVE
- `TearCalendar`, `BlowPage`, `DataFeeder` (`frosted`, `tag`), `Bassinet`, `BlockBar`, `GhostTank`, `Ledger`, `Magnifier`, `Drum`, `ToyTurbine`, `AwardBoard` — `canary.tsx` — one-off shot props kept with the family: a tear-off calendar with a month grid, a blowing page, a hanging bird feeder (frosted glass hides its fill), a bassinet on rockers with a sleeping reactor, a stacked block bar with a label tab, a faceless dashed-outline pilot vessel (never SteelVessel), a lectern ledger with red-stamped rows, a brass magnifier gripped at its handle, a labelled chemical drum that shakes and steams, a toy wind turbine, an award board with partner pins. — ACTIVE

# The serum family (2026-11-23, "Two Runs Out of Nenana") — `lib/serum.tsx`
- `SampleTube` — `serum.tsx` — NET-NEW 2026-11-23, HERO of "Two Runs Out of Nenana" (FLEW and STAYED). A CLEAR glass blood sample tube with an oxblood fill, cream ribbed cap, eyes and a mouth on the glass, a paper label band. Params: `emotion` eager/nervous/calm/wistful/worried/proud, `fill`, `goggles`, `glow` (fridge), `look`, `label`, `squash`, `tilt`, `cues` (figureIdle beat performance). Never frosted: a frost rim on a sample reads as cold exposure. Origin at the base; about 84 wide, 300 tall at scale 1. — ACTIVE
- `CargoDrone` — `serum.tsx` — a plain, windowless twin-engine high-wing cargo drone, NO face; `view` side (origin at the main gear, about 520 long) or top (wingspan about 620; `shadowOnly` for a ground shadow), `prop` spin, `rot`, `gear`, `groundY`, `doors`. — ACTIVE
- `RadarEye` — `serum.tsx` — detect-and-avoid as PLANNED: a dish drawn entirely in phosphor-green dashes with a plum keyline and a faint fill, one eye, a PLANNED tag, `sweep` opens a scan fan, `ghost` fades it, `onSnow` darker green, `cues`. Never solid, never mounted on the aircraft. — ACTIVE
- `Ribbon` + `loopPts`, `linePts`, `morphPts` — `serum.tsx` — a thick inked scarlet strip along a polyline: `reveal`, `dashFrom` (dashed past a fraction), `fray`, `wobble`; the helpers morph a loop into a line. — ACTIVE
- `SightBubble` — `serum.tsx` — a phosphor-dashed dome of what a pilot can see; `p` reveal, `squash` (negative flips it), `strain` pulses. — ACTIVE
- `ResultTray` — `serum.tsx` — a small lab results printer whose output tray stays empty, no status word on its screen. — ACTIVE
- `GroundStation` — `serum.tsx` — a console desk with two screens (a scarlet loop trace, bars or a `clock` string) and a mug (`mug` 0 full and steaming, 1 empty). — ACTIVE
- `Village` — `serum.tsx` — a row of snow roofs and a clinic with a warm window; `sign` (CLINIC tag), `runway`, `lit` (false draws dashed unlit markers), `glow`. No totems, regalia, patterned textiles or Native symbols. — ACTIVE
- `SampleFridge`, `Train1925`, `Engine1925` (a radial aircraft engine with a propeller that shivers; `drop` freezes a sweat drop), `Tag`, `MapPin`, `Poles` (telegraph or power poles with sagging wires for the top of the square, `sepia`) — `serum.tsx` — ACTIVE
- `DuskWorld` — `serum.tsx` — the long Interior dusk: apricot to plum sky, an Alaska Range, a spruce line, river ice (or `summer` green ground), and a per-shot near plane `near` stakes/rails/ruts/gravel/sastrugi/lights/berm/none so no foreground is stamped across shots. — ACTIVE
- `MapBoard` + `MAP_PT` + `trailPts` — `serum.tsx` — a cream paper map of Alaska (AK_PATH, stylised, never a coordinate map) laid on ice, seen from above, with town points placed by feature (Nenana, Fairbanks, Nome, Anchorage) and the curving 1925 serum trail. — ACTIVE

## THE RAIL KIT — lib/rail.tsx (NET-NEW 2026-11-25, "The Other Track")
- `SwitchStand` (lib/rail.tsx) NET-NEW 2026-11-25, the HERO, a FACELESS cast-iron railway switch stand that acts through mechanism, never a face: `throw` 0..1 lever (0.5 caught mid-throw), `tremble` hesitation, `lean`, `turn` a two-sided target disc (bone with a black bar, bone with an amber ring), `lamp` amber with `blink`, `cues` beat performance (lever twitch, dip, lamp flare), `shadow` angle and `shadowLen` for a long low-sun disc shadow. ACTIVE.
- `RailLine` (lib/rail.tsx) NET-NEW 2026-11-25, a straight track between two points with countable ties that lay on one by one (`shown`), `emptyFirst` bare-bed ties before the rails start, `tieLabels`, `dashedFrom`, `glowTie`. ACTIVE.
- `TrackFork` (lib/rail.tsx) NET-NEW 2026-11-25, one point splitting into a closed and an open branch built from RailLines. ACTIVE.
- `Boxcar` (lib/rail.tsx) NET-NEW 2026-11-25, a side-view boxcar with stencil `lines` sized by arithmetic, sliding `doors` with an `inside` slot, rolling wheels from `travel`, `brake` squash, `flat` flatcar mode. ACTIVE.
- `Diesel` (lib/rail.tsx) NET-NEW 2026-11-25, a plain faceless modern road diesel, grey and bone, `dir`, `travel`, an exhaust `puff`; never steam. ACTIVE.
- `FreightScale`, `MailSack`, `BufferStop` (lib/rail.tsx) NET-NEW 2026-11-25: a platform scale with a needle and dial word and children on its deck; a tied canvas sack that drops and squashes; a track-end buffer with an optional hanging plate. ACTIVE.
- `SusitnaBG`, `SnowBank`, `Birch`, `Spruce` (lib/rail.tsx) NET-NEW 2026-11-25: a seedable late-November Mat-Su noon exterior (bone haze, low sun at frame right, the Talkeetnas, spruce line, birches, snow with sparkle, `drift` parallax, `dim`, `range`), its near-plane drifts, a birch with lenticels, a snow-loaded spruce. ACTIVE.
- `Boardroom`, `WallClock`, `SignalLamp`, `Billboard` (lib/rail.tsx) NET-NEW 2026-11-25: a boardroom wall with a frosted window onto the inlet, a door with a sign, chairs and a walnut table front; a faceless wall clock driven by `hours`; a lamp head on a mast that lights a word; a painted quote board on posts with an attribution and a stamp. ACTIVE.
- Episode-local in Ep1125.tsx, candidates for promotion: `PTrack` (a perspective track on the ground plane), `Fork`, `NearProps`, `SlatBoard`, `OrderHoop`, `TableCard`, `TopCar`, `Binders`, `UseCard`.

## THE TRUE ALASKA — lib/akgeo.tsx (engine advance, machine pass 2026-11-26)
- `AlaskaOutline` + `akProject` + `AK_TOWNS` + `AK_GEO_PATH` (lib/akgeo.tsx, data in lib/akgeo_data.ts, GENERATED by scripts/akgeo_build.py) NET-NEW 2026-11-26, the REAL Alaska coastline (Natural Earth 10m, public domain) in Alaska Albers (EPSG:3338 parameters), simplified to 0.9 px in a 1000 x 538 box, 78 rings: mainland, panhandle islands, Kodiak, Pribilofs, St Lawrence and the whole Aleutian chain. `AlaskaOutline` takes `x`, `y`, `w`, `fill`, `stroke`, `strokeWidth` (parent px), `shadow`, `towns` (AK_TOWNS names pinned as dots), `clipId` (a clipPath of the land for terrain), `opacity`. `akProject(lon, lat, {x, y, w})` places any cited coordinate on the same outline (a town off the gazetteer, a route, a cable). `AK_TOWNS` are approximate town centres for pins, never for copy. Built because seat 3 called Ep1126's hand-drawn map "a crude polygon with no Aleutians" and a Point Lay pin and an Anchorage to Seward route landed wrong on the stylised `AK_PATH`. Look-dev `AkGeoLook` (scripts/probe_frames.sh AkGeoLook 0) draws it under AK_PATH with every town and Point Lay; `python3 scripts/akgeo_build.py --check` proves the box and four known places. ACTIVE.

## THE NIB KIT — lib/nib.tsx (NET-NEW 2026-11-28, "The Map Swelled")
- `Nib` (lib/nib.tsx) NET-NEW 2026-11-28, the HERO, a drafting-pen nib that hovers over the vellum. Eye only: no brows, no mouth, no tag. It acts through a lean, a dip, ink beads and its gaze. Props are `emotion` (calm, curious), `look`/`lookY`, `splay` (the tines spread on doubt), `ink`, `label`, `cues` (figureIdle beat performance) and `seed`. ACTIVE.
- `CheckHand` (lib/nib.tsx) NET-NEW 2026-11-28, a hand drawn from the cuff with two roles. `role="study"` gives an oatmeal cuff and a persimmon checker pencil, and it touches only the study's material. `role="ours"` gives a pine cuff and a tally clicker, and it touches only the newsroom's own count. Other props are `angle`, `s`, `press` and `f`. ACTIVE.
- `LandsatTile`, `tileLake`, `LightTable`, `LakeChip`, `LakeFill`, `LakeOutline`, `lakeBlob`, `blobLen`, `Tick` (lib/nib.tsx) NET-NEW 2026-11-28. These are a satellite tile with a date chip, a light table, rock-flour turquoise lake fills and outlines grown from a seeded blob, a countable lake chip, and a checker's tick. ACTIVE.
- `TapeMeasure`, `BrassWeight`, `SpringScale`, `WeighRail` (lib/nib.tsx) NET-NEW 2026-11-28. These are a nickel steel tape with `marks` ({at, label, color}), a nickel cylinder weight with an optional `lake` inlay, a `tint` and (2026-12-29) a `band` colour painted round its waist, a spring scale whose extension reads a share (`ext`, `empty`, `swing`, `land`, `lake`), and a rail that hangs scales (`plate=""` skips the plate). ACTIVE.
- `NB`, `LAW`, `NLab` (lib/nib.tsx) hold the kit's colour tokens, the colour law, and a small mono label. The law: ultramarine is the machine's lines, persimmon is the study's pencil, pine is OUR COUNT only, and nickel is the scales. ACTIVE.
- Episode-local in Ep1128.tsx, candidates for promotion: `ReleaseCard`, `AkVellum`, `DawnWorld`, `GlacierFront`, `WaterTube`, `ShoreTop`, `Drum`.
- `Hand` + `handAction` + `handHold` + `HandPencil` + `HAND_TIMING` (lib/hand.tsx) NET-NEW 2026-11-28 (machine pass, queue lib-hand-asset and the 11-26 doctor's hand), the shelf's ARTICULATED working hand. A sleeve and cuff on a tapered forearm leaving 28 degrees off the tool, a palm with tendons and a knuckle ridge, four two-segment fingers jointed at the knuckle and the middle joint and a two-segment thumb, every segment inked and two-tone shaded with joint creases and nails, a contact shadow that darkens on the press. The hand turns about its WRIST separately from the forearm. Origin is the WORK POINT: the tool tip for `grip="tool"` (children drawn tip-down at 0,0, the fist closing about 60 to 200 px up) or the index fingertip for `grip="point"` (a touch, a tap, a doctor's hand). `cues` are strike frames: `handAction` runs anticipation (lift 26 px, wrist cocked 14 degrees, fingers loosen), a two-frame overshooting strike, a three-frame press (clenched, palm squash), a recoil and a damped settle; `strength` scales it (0.4 a light tap), `press` adds a caller-driven contact, `handAction(f, cues)` is exported so a mark or a recoil syncs to the same frames. Between cues `handHold` keeps a wrist drift, a finger ripple and a small travel, scaled by `gain` (0 = a statue). `side={-1}` mirrors to a left hand, `arm` 0 hides the forearm, `skin`, `sleeve`, `cuff`, `ink` colour it. `CheckHand` given `cues` now wraps it with its role colours and tool; without cues CheckHand is the rigid hand Ep1128 shipped. Built because seat 1 on 11-28 read both CheckHands as "flat single-tone polygons that translate rigidly, with no wrist or finger articulation and no anticipation, press, recoil or settle". Look-dev `HandLook` (rigs hand, legacy, point, frozen, check); `python3 scripts/hand_check.py` measures the strike's change left after the best rigid shift (6.1 percent against the shipped CheckHand's 0.78) and a held hand between cues (3.2 against 0.0 frozen). 2026-12-28 (Ep1227 panel r1, the hand's sleeve read as a flat slab): `fold` (thumb grip) adds two fold creases across the sleeve and a lit rim on its upper edge in `rimColor`, off by default. ACTIVE.
- `Hand grip="palm"` (lib/hand.tsx) ENGINE ADVANCE 2026-12-29 ("Nothing To Lean On"). A FLAT HAND RESTING ON A SURFACE seen from the side, the steadying hand on a beam or rail: origin the middle of the palm's contact (y 0 the surface), fingers lying out toward -x with the tips curling down, thumb in front, forearm leaving up and to +x at 25 degrees. `handHold` breathes it between cues (heel lift, finger ripple); a cue runs the strike envelope as one soft lift-and-press (a catch); `press` squashes the palm; `side`, `arm`, `fold`, `rimColor`, `skin`, `sleeve`, `cuff` as for the other grips, which render unchanged. Look-dev `ScaleLook`. ACTIVE.
- `Hand glove` (lib/hand.tsx) ENGINE ADVANCE 2026-12-30 (Ep1229 panel r2, the bare hand read as a skin-tone mitten). `glove` takes a stitch colour and turns any grip into a WORK GLOVE: nails drop, every finger segment gets a dashed side seam, a sewn fingertip cap and knuckle folds, the back of the hand (tool and pinch grips) a seam and a hemmed wrist with knuckle shadows, the palm grip seams and a cuff contact shadow. Read through `GloveCtx`, so the grips need no new props. Off by default: every film without `glove` renders unchanged. ACTIVE.
- `CaptionBar` (lib/captions.tsx) 2026-12-30: the caption card rect carries `data-caption="card"`, and label_footprint_probe.cjs counts that card as a COVER, so a plate or tag under the caption band fails label_footprint (Ep1229 r2 S7 GOAL tag under the card, which plate_overlap_check and caption_band_check could not see). ACTIVE.
- `Hand grip="pinch"` + `write` + `pinchPose` + `ik2` + `PINCH` (lib/hand.tsx) ENGINE ADVANCE, machine pass 2026-12-22 (queue panel-art-flat-props, repeat 3: 12-22 S4's clinician hand round the magenta pencil was 'a clenched mitten ... stacked bands wrapped round the pencil, no thumb-index pinch, and the wrist stays rigid through the strike', j2 and j3). The WRITING GRIP for any pen, pencil, marker or stylus: the shaft rests in the web and leans away from the forearm, the thumb pad presses it from the far side, the index curls over the top with its pad on the barrel, the middle finger supports it from behind, ring and pinky tuck behind the pen; thumb, index and middle reach their contacts by two-bone IK (`ik2`), so the grip closes on the pen wherever it goes. `write` 0..1 runs a writing cycle (fingers flex the pen along its axis about 10 px over an eight-frame strip, the wrist rolls about 7 degrees); strike `cues`, `press`, `gain`, `side` work as for 'tool'. The work point is still the pen tip at rest, so put the tip on the mark. USE 'pinch' FOR ANYTHING THAT WRITES, TICKS OR STRIKES THROUGH; keep 'tool' for a stamp handle, a gavel, a lever. Grips 'tool' and 'point' render byte-identical to before. Look-dev `GripLook` (top: 12-22 S4 as shipped, bottom: pinch with write 1, film scale and close-up); proof `tests/hand_pinch.tsx`. ACTIVE.
- `Hand grip="thumb"` + `detent` + `thumbDetent` + `THUMB` (lib/hand.tsx) ENGINE ADVANCE, machine pass 2026-12-24 (queue held-figure-motion, repeat 9: Ep1224 drew a scene-local Thumb because "no lib grip has a thumb-forward pose", and all three round-2 seats saw the S7 thumb "frozen for about 2 s while only the silver bar slides in (6.4%)"). The THUMB ON A DIAL OR A BUTTON: the hand holds the device from behind with the fingers wrapped round its far edge, and the thumb pad is the work point (0,0), reached by two-bone IK. `detent` (clicks a second, 0 = off) runs the dial cycle: the pad drags across about 18 px, the detent clicks (press 1, contact shadow darkens, thenar swells), the thumb lifts and returns, the wrist rolls with the drag. Turn the dial by `DEG * thumbDetent(f, rate).turns`, which moves only while the pad pushes and lands on a whole click at every press, so dial and thumb agree. `cues`, `press`, `gain`, `side`, `arm` as for 'tool'; angle about -30 puts the thumb pressing down from above with the forearm leaving up. USE IT FOR ANY THUMB ON A DIAL, WHEEL, SHUTTER OR TOGGLE, and keep the detent running under any overlay slide, never one click then a held pose. figure_rig_check fails an episode-local Thumb component that draws no lib hand. Grips 'tool', 'point' and 'pinch' render byte-identical to before. Look-dev `ThumbLook` (top: one click then held, the S7 timing; bottom: detent 2.5 with the knurl turned by the clicks; 10 to 16 percent of the hand box changes across an eight-frame strip); proof `tests/hand_thumb.tsx`. ACTIVE.

## The U-Net family (2026-11-29, "Past the Flight Line") — `lib/unet.tsx`
- `Yoo` (lib/unet.tsx) NET-NEW 2026-11-29, HERO of "Past the Flight Line". The shelf's first picture of a U-Net: a cream-enamel steel playground chute bent into a U on a steel cradle, three portholes down each arm, a face on the bend (two porthole eyes with marigold pupils, brows, mouth, cheeks that puff on a squeeze). `pic` 0..1 slides a satellite picture down the left arm, through the bend and up the right arm (seen through the portholes, blockier at the bend, a map at the top); `point` bends the right spout like a beckoning finger; `emotion` calm/curious/proud/strain/worried/wonder/sheepish; `cues` for IdleFigure-style beat performance; opaque metal, never glass. Origin = the bottom of the bend, 640 tall at s 1.
- `SilverBlob`, `HatchBlob`, `PendingRing`, `blob` (lib/unet.tsx) NET-NEW 2026-11-29. THE SILVER RULE kit: solid pearl silver with a moving sheen for OBSERVED damage, silver hatching inside a silver outline for MODEL output in a graded region, a hollow dashed grey ring for an UNGRADED model detection (never a check). `blob` is a seeded soft blob path.
- `AspenLeaf`, `AspenTree`, `Spruce`, `ForestTile` (lib/unet.tsx) NET-NEW 2026-11-29. A round-toothed aspen leaf with silver leafminer tunnels grown by `mine` and a breeze `turn`; a faceless white-barked aspen with a flickering crown flecked by `silver`; a seeded spruce spike; a satellite postcard square of forest that coarsens with `blocky` and turns into a map with `asMap`. `UN` holds the kit's colours.
- Episode-local in Ep1129.tsx, candidates for promotion: `Basin` (the Interior from above with the flight line, fog and rings), `RefSheet` (a photo under a hand-drawn tracing with hits, buzzer-tagged false alarms, a liftable and peelable corner), `Seesaw` (misses vs false alarms with an F1 dial), `Cub` (BushPlane with a fuel-gauge eye), `FarValleys`, `RidgeWorld`, `Cores`.

## THE OVERHEAD FOREST — lib/canopy.tsx (engine advance, machine pass 2026-11-29)
- `TopCanopy` + `canopyCrowns` + `CANOPY_DEFAULT` (lib/canopy.tsx) NET-NEW 2026-11-29 (queue basin-canopy-texture; one-outdoor-vocabulary shares the root), a forest seen from ABOVE for any aerial, satellite, survey or map-like shot of boreal or coastal forest. Crowns jittered off a grid and drawn in y order; broadleaf (aspen, birch) crowns are clusters of three to five lobes, spruce crowns are ragged stars with an infill spire so a spruce stand closes; species come in STANDS from a low-frequency field, with open muskeg patches (`open`) and smaller trees toward an opening; every crown is inked once round its lobe union, carries a shade body, a mid tone toward the key and a key highlight, and casts a shadow down-right onto the understory. `wind` 0..1 (default 0.6) runs a gust band across the box (`gustDir`) that lifts highlights and sways crowns, aspen quaking harder than spruce, so a held aerial has its own travelling element. Props: `f`, `x`, `y`, `w`, `h` (parent px, clipped to the box), `seed`, `crown` (radius, 22 at feed size), `spruceShare`, `open`, `keyAngle` (degrees the key comes FROM, 225 = upper left), `colors` (spruce, broadleaf, ground, muskeg, ink, shadow, silver), `silver(crown, i)` 0..1 per crown to tint flagged crowns (leafminer silver and the like), `ink` (0 for none), `id`. `canopyCrowns(w, h, opts)` returns the same crowns so a scene can pin a ring, tag or flag ON a real crown. Built because Ep1129's overhead forest, a lattice of inked circles in three hashed colours, was labelled "bubble wrap at thumb scale" by the flow critic on five frames and "flat canopy circles" by two seats. Never draw an overhead forest as a circle lattice again. Look-dev `CanopyLook` (the shipped lattice above, TopCanopy below; scripts/probe_frames.sh CanopyLook 0,1.5); `python3 scripts/canopy_check.py` measures repetition after a high-pass (lattice 0.090, TopCanopy 0.034), luminance relief (85 against 120) and the gust's change per seven-frame strip (median 7.2 percent, the lattice 0.0). ACTIVE.

## THE TIMER KIT — lib/timer.tsx (NET-NEW 2026-11-30, "Snail Speed")
- `Dinger` (lib/timer.tsx) NET-NEW 2026-11-30, HERO of "Snail Speed". A wind-up kitchen timer with a mirror-chrome gradient body, a dome cap, minute numerals 0/15/30/45 on the ring and a cream face. The needle shows only on a ding. The back panel has PUBLIC and PRIVATE slots and carries a `card` prop, and every text is counter-mirrored so it reads when he turns. `ding` 0..1 (drive with `dingEnv(f, at)`) gives a squash, a cap bounce and ring marks. `emotion` calm/curious/proud/eager, `look`, `cues` (figureIdle beat performance), `s`. He stands for the speed of the information, never for the AI itself. ACTIVE.
- `Snail` (lib/timer.tsx) NET-NEW 2026-11-30, the slow-world foil: the old daily fare report as a patient snail. Props are `trail`, `asleep`, `tangle` (string snarled round the shell) and `bag` (children carried on its back). ACTIVE.
- `IrisBowl`, `FareTicker`, `dingEnv`, `TM` (lib/timer.tsx) NET-NEW 2026-11-30. A goldfish-bowl data pool that fills with slips, a split-flap fare ticker with a SIMULATION mode, the ding envelope (anticipation, strike, damped ring) that syncs props to the bell, and the kit's palette (`TM.face`, `TM.chrome`, `TM.plate` and the rest). ACTIVE.
- Look-dev `TimerLook` (video-engine/src/TimerLook.tsx; scripts/probe_frames.sh TimerLook 0) holds the cast at film scale.
- Episode-local in Ep1130.tsx, candidates for promotion: `RaisedGavel` (promoted to lib/auction.tsx by the 2026-11-30 weekly pass, see below; the episode copy stays as shipped), `Court`, `Hangar` (floor crate/puddle/scraps/bench/beam/none), `StripWorld`, `NearStrip`, `FareTag`, `recede`.

## THE RAISED GAVEL: lib/auction.tsx (engine advance, machine pass 2026-11-30)
- `RaisedGavel` (lib/auction.tsx) NET-NEW 2026-11-30 (queue lib-gavel-raised), a gavel HELD UP over the bench and never mid-strike, for any case not yet ruled on: head up, handle down, origin at the grip (the handle's lower end), hovering `air` px (default 140) over `benchY` with a soft shadow on the bench that shrinks and fades with height, so the air under it reads. `f` drives a slow hover bob and a fine tremble about the grip (`tremble` degrees, default 0.6); `lift` 0..1 rises from 0.4 of `air` to all of it. `tag` hangs a mono tag on a cord from the hang point under the head's outer end, clear of the handle, swaying; `tagT` 0..1 turns it edge-on. Props: `f`, `x`, `benchY`, `s`, `air`, `lift`, `tag`, `tagFill`, `tagSize`, `tagT`, `glint`, `tremble`. Built because the rest `Gavel` is drawn head-down (its origin is the strike face), so 11-30's cut 1 rotated it to "raise" it and tipped the head toward the bench, and the editor and the flow critic both read it as mid-strike, verdict imagery under ALLEGATIONS · NOT PROVEN, at 16.2 s and 103.8 s. Never rotate the rest Gavel past 90 degrees to raise it. Land a gavel that DOES strike with `StrikeProp`. Look-dev `GavelLook` (the cut-1 rotation above, RaisedGavel below; scripts/probe_frames.sh GavelLook 0.5,2.5). ACTIVE.

## THE FLAG KIT — lib/tabby.tsx (NET-NEW 2026-12-02, "It Came in the Box")
- `Tabby` (lib/tabby.tsx) NET-NEW 2026-12-02, HERO of "It Came in the Box". A LOW WIDE weighted desk tape-dispenser (about 2.2 to 1) in aubergine lacquer with a curved brass snout, a wound roll of mustard flags in its cradle on top and a cream face plate on its flank. Its one act is to FEED a flag out over the snout and hold it up for a person's hand to take: the shelf's human-in-the-loop AI, for any story where a tool flags something for a lawyer, an editor or an inspector and a person decides. It never stamps, signs, writes or decides (StampBot and Gate are the deciders). Props: `f`, `x`, `y`, `s`, `facing`, `emotion` (curious/eager/proud/sheepish/steady/surprised/shy), `flag` 0..1 (the flag feeds out and lifts), `taken` 0..1 (a hand pulls it off to the right), `flagText`, `look`, `cues` (rock back, push, settle via `tabbyHop`), `spin` (the roll turns), `ghost` (dashed outline), `gain`. Built distinct from 11-10 TakeANumberMachine (an upright vermilion ticket box) in silhouette, material and hue. ACTIVE.
- `RenewalParcel` (lib/tabby.tsx) NET-NEW 2026-12-02, the throughline: a lidded cardboard box in kraft with string and a stencil (`label`). `open` 0..1 stands its lid up behind the top edge, `burst` with `burstLines` slaps a starburst sticker on the front, `tape` with `tapeText` runs a manila policy tape across the front, `note` with `noteLines` slaps a blue sticky note on the lid, `tag` hangs an optional cream tag (default off), `cues` thump it with a dust puff. Built because the shelf Crates (lib/depot, lib/auction) are pine crates with no lid action and FlightCrate is an insulated medicine crate. ACTIVE.
- `TB`, `tabbyHop` (lib/tabby.tsx) the kit palette (aubergine shell, brass, mustard flag, kraft, manila, vendor blue) and the cue envelope. Look-dev `TabbyLook` (video-engine/src/TabbyLook.tsx; scripts/probe_frames.sh TabbyLook 2).

## THE UNCREWED BOAT KIT — lib/voyager.tsx (NET-NEW 2026-12-03, "The Boat That Stayed")
- `Voyager` (lib/voyager.tsx) NET-NEW 2026-12-03, HERO of "The Boat That Stayed". A SIDE-VIEW UNCREWED SAIL BOAT: a long low blue-steel hull with a raked bow, a tall rigid single-blade wing sail in signal orange on a short pylon with a trailing tail fin, a bow sensor mast with a spinning wind cup, a stern winch drum, an orange boot stripe, and a pair of steel-ringed porthole eyes in its bow with lids and the sheer line as the brow (no plate, no mouth). Its deck is EMPTY by design: no cockpit, wheel, seat, pilot, joystick or antenna beam, because a story about an uncrewed vessel rarely sources how it is steered. Origin is the waterline centre. Props: `f`, `x`, `y`, `s`, `facing`, `emotion` (steady/determined/strain/curious/proud/surprised/calm), `heel` (degrees, leans into a gust), `hold` 0..1 (station keeping: stern prop wash churns, pitch damps), `winch` 0..1 with `depth` px (pays a line out to a hanging CTDProbe; `probe` toggles it), `look`, `cues` (a lift on a swell with overshoot via `voyagerPulse`), `swell` (bob amplitude), `hullText` (a mono string painted on the hull), `ghost` (dashed outline), `shadow`, `gain`. Idles: two-sine bob, pitch, roll, blink, wind cup spin, bow wave and foam. Built because the shelf's FishingBoat is a crewed seiner with a wheelhouse and the drones (Petrel, Vale, SeedDrone) fly. Look-dev `VoyagerLook`. ACTIVE.
- `CTDProbe` (lib/voyager.tsx) NET-NEW 2026-12-03: an ocean instrument (conductivity, temperature, depth) as a pale cylinder in a steel cage with orange bands and fins, origin at the shackle on top so it hangs from a line. Props `x`, `y`, `s`, `f` (sway), `glow` 0..1 (a soft cyan halo for an underwater reveal), `label` (a mono tag under it sized to its string). ACTIVE.
- `VY`, `voyagerPulse` (lib/voyager.tsx) the kit palette (slate hull, signal-orange wing, cream face, steel, wash) and the cue envelope.

## THE DRILL PLAN KIT — lib/drillplan.tsx (NET-NEW 2026-12-04, "One Went East")
- `HoleArrow` (lib/drillplan.tsx) NET-NEW 2026-12-04, HERO of "One Went East" (HEADING). A drill plan's hole-direction arrow as a character: a fat cream paper arrow with a drafted violet edge, scale ticks and paper fibres; the barbs are its brows, two survey tick marks on the shaft open into eyes, the collar dot is its heel. No mouth, no plate. `rot` (it points along +x at 0), `len`, `eyes`, `look`, `mood` calm/curious/proud/wide/wary/sleepy/level, `hi` (a translucent highlighter stroke tail to head), `squash`, `lift`, `breathe`. Never turn it after an AI pass: a drafted direction is history (DISPATCH_STANDARD 2026-12-04). ACTIVE.
- `IsoBlock`, `iso`, `drillTo` (lib/drillplan.tsx) an isometric layered rock block whose top face is a plan, and helpers to project a hole from collar, azimuth and dip. The episode's own `P(e, n, z, k)` morphs a plan seen from above (k 0) into the block (k 1). ACTIVE.
- `Gate` (lib/drillplan.tsx) a red and cream striped swing gate on two posts, `open` 0 shut to 1 open, with a contact shadow. Shut from the first frame reads as a precondition; swinging shut reads as refused. ACTIVE.
- `DP` (lib/drillplan.tsx) the kit palette: whiteprint paper, diazo violet, cream, highlighter magenta, sandstone and burnt sienna strata, hatch, stamp red.

## THE DOT COUNT KIT — lib/dotcount.tsx (NET-NEW 2026-12-05, "Dottie and the Rock")
- `Dauber` (lib/dotcount.tsx) NET-NEW 2026-12-05, HERO of "Dottie and the Rock" (DOTTIE). A lemon bingo dauber with a face, used nib-down: a squat rounded bottle with round lens eyes, a belly window that fills lemon with what it has learned, and a round felt nib that prints one dot. The AI drawn as what a detector does, it proposes a mark; never a stamp (11-05 StampBot is a stamper, and a stamp reads as approve or reject). Origin is the nib's contact point, about 290 tall at scale 1, own contact shadow that shrinks with `lift`. Params: `press` 0..1, `lift`, `bow` 0..1, `pad` 0..1, `mood` calm/eager/proud/sheepish/focused, `look`/`lookY`, `salute` 0..1, `facing`, `cues` (beat frames, figureIdle beat pose), `seed`. Draws no text. — ACTIVE
- `FalseRock` (lib/dotcount.tsx) NET-NEW 2026-12-05 (ROCKY). A lichen-spotted faceted granite boulder with dot eyes, heavy brows and lids, the thing that looks like an animal from the air. Origin base centre, about 150 wide. Params: `shape` 'boulder' or 'oval' (an oval the size and shape of a caribou from the air, with a pale patch where a rump would be), `mood` smug/offended/startled/relieved/wary/deadpan, `dot` 0..1 (a lemon machine dot strikes his crown), `dotLift` 0..1 (a person peels it off), `look`, `lookUp`, `sigh` 0..1, `cues`, `seed`. — ACTIVE
- `FalseAlarm` (lib/dotcount.tsx) NET-NEW 2026-12-05. A log, a snow patch or a wave crest (`kind`) with Rocky's kind of face, each able to wear a lemon `dot`; `shuffle` slides it sideways, `cues` beat idle. The rest of a false-positive lineup. — ACTIVE
- `AerialCaribou`, `herdLayout`, `SurveyPhoto`, `Dot`, `DC` (lib/dotcount.tsx) NET-NEW 2026-12-05. A caribou seen from about 450 m (soft brown oval, pale rump and neck, small antler fork, graze idle, optional orange or lemon `dot`, `glance`); a deterministic clustered herd scatter that can avoid a spot; a lit July tundra survey photo with ponds, sedge and snow patches and a white border that clips its children; the kit's ink dot with a strike overshoot; the palette. Colour grammar: orange is a person's mark, lemon the machine's. — ACTIVE

# Arctic cargo family (2026-12-06, "What Reaches the Soldier") — `lib/arcticcargo.tsx`
- `RoboMule` (`arcticcargo.tsx`) — NET-NEW 2026-12-06, HERO (LUG). A boxy chartreuse tracked robot mule: two short rubber tracks with scrolling lugs and spinning road wheels, headlamp eyes under a frost brow, a hitch with a numbered CANDIDATE bib (`bib`, '' hides), a strapped crate on the deck (`crate` 0..1), a whip antenna carrying a `TallyTag` (`tagText`, `tagReveal`, `tagPulse`). Params `trackRoll`, `strain` (shudder + tilt in a drift), `hop`, `whip`, `spray`, `emotion` (determined, strained, eager, curious, pleased, thoughtful, relieved, neutral), `look`, `facing`. Origin is the ground contact under the track centre, ~300 x 250 at scale 1, own contact shadow and rim. ACTIVE.
- `ShowBot` (`arcticcargo.tsx`) — NET-NEW 2026-12-06 (GIZMO). A tall polished-chrome wheeled robot whose dish is its brow and two cobalt lamps its eyes, an AUTONOMY dial on its chest (`dial` 0..1). Params `roll`, `dishTilt`, `spin`, `stall`, `emotion` (neutral range: curious, pleased, thoughtful), `look`. A different approach, never a villain. Origin at the ground between the wheels, ~200 x 360. ACTIVE.
- `TallyTag` (`arcticcargo.tsx`) — NET-NEW 2026-12-06. An olive laminated zip-tie tag with a bone '?' box that rewrites itself word by word into `text` in vermilion (`reveal` 0..1), `pulse`. Origin at the zip-tie hole. ACTIVE.
- `Pulk` (`arcticcargo.tsx`) — NET-NEW 2026-12-06. A hand-hauled olive cargo sled with harness poles to (`poleX`, `poleY`) and an optional lashed load. ACTIVE.
- `TestCard` (`arcticcargo.tsx`) — NET-NEW 2026-12-06. A post-mounted test card with a charcoal title bar and ruled rows (`rows` label + fill; 0 = dashed blank row). ACTIVE.
- `Character` outfit `overwhite` — NET-NEW 2026-12-06: generic snow-camouflage overwhites over olive webbing, pair with headgear `hood`; no insignia, no weapon. ACTIVE.

## THE LIVE END CARD — lib/EndCredits.tsx (engine advance, machine pass 2026-12-06)
- `EndCredits` `backdrop` (`EndCredits.tsx`) — ENGINE ADVANCE 2026-12-06 (queue static-credits-dead-tail; the 12-03 and 12-05 panels named a 10 to 12 s end card of identical stills a dead tail, a fifth of an under-a-minute film). Optional `backdrop` node, the film's LAST SHOT still running, offset so its own clock continues: `backdrop={<Sequence from={-last.dur}><Shot n={..} from={last.from} dur={last.dur} .. /></Sequence>}`. It plays under a `#100D0B` scrim (`backdropDim`, default 0.55) and every credit row, sign-off plate included, sits on a full-width band at `BACKDROP_BAND` (0.97) that fades with the body, so credits_check's row contrast (median under 30/255) holds over any picture; the type, sizes, fades and timings are untouched. Omitted, the card renders exactly as before. 2026-12-29 optional `markFill` recolours the ALASKA.AI sign-off chip (default #8C7A45). Look-dev `CreditsLook` (mode plain | live): frame 60 vs 90 changes 0.0 percent plain and 6.2 percent live, every row clean in both (`tests/test_credits_backdrop.py`). ACTIVE.

## PLATE SEQUENCES — lib/plateseq.ts (engine advance, machine pass 2026-12-07)
- `plateSeq`, `plateSeqWindows`, `entranceAround` (`plateseq.ts`) — ENGINE ADVANCE 2026-12-07 (queue plateseq-entrance-around, 12-06 and 12-07: label_footprint and held_beat_check each cost three source-only rounds on 12-06, and on 12-07 seat 1 flagged type on type at 33.08 s where a retiring plate faded under the next one at the same y). `plateSeq(f, starts, i, opts)` is plate i's opacity in a run of plates that share one spot: it lands on its start and is GONE a `gap` (default 1 frame) before the next begins to land, compressing both fades on a short hold; pass the same `starts` and opts to every plate, `end` retires the last. `around: true` centres every entrance on its beat (`entranceAround(f, beat, d)`), so a strip window centred on the beat sees the whole move. plate_overlap_check reads `p={plateSeq(f, T, i)}` and `p={plateSeq(f, T, j)}` as sequenced, so no plate-overlap-ok comment. Look-dev `PlateSeqLook` (mode hand | seq): frame 34 shows two strings at one y by the hand arithmetic and one by plateSeq; `tests/test_plateseq.py` checks every half frame of nine sequences. ACTIVE.

## THE SAFE-WATER MARK — lib/safemark.tsx (NET-NEW 2026-12-08, "One Vote Left")
- `SafeMark` (`lib/safemark.tsx`) — NET-NEW 2026-12-08, HERO of "One Vote Left" (Gate 0D recast it from a red nun, which is a side marker and in a two-sides story reads as one side's mark). A SAFE-WATER MARK, the mid-channel buoy that belongs between the banks and favours neither: a tapering pillar with RED AND WHITE VERTICAL STRIPES (`turn` 0..1 rolls them round as it turns on its mooring), a short lattice mast with a single RED BALL TOPMARK that swings on its stalk, a dark flared float collar, a foam ring and rain off the collar, a dashed mooring chain under the water. Its face is its own parts, never porthole rings (12-03 Voyager's idiom): two bolted INSPECTION HATCHES are the eyes (a dark glass slit with a glint that looks along `look`, a steel cover plate lowered as a lid), two LIFTING LUGS above them tilt as brows, a DRAIN SLOT is the mouth. It carries no number (a number on a buoy in a vote story reads as a tally). Origin the waterline centre; at s 1 it stands about 360 px above the water, 170 px wide at the collar. Params `f`, `x`, `y`, `s`, `lean` (degrees, streams a wake), `turn`, `emotion` calm/curious/uneasy/steady ONLY (never a side), `look`, `cues` (exported `safeMarkPulse`), `swell`, `rain`, `shadow`, `gain`. Look-dev `SafeMarkLook` (remotion still frame 30). ACTIVE.
- `objectAct` (`lib/objectact.ts`) — ENGINE ADVANCE, machine pass 2026-12-08 (Motion lowest on 33 of 42 cards; 12-08 judge 2 measured the SafeMark strip at 5.5 percent, "a rigid tilting sprite"). A pure acting function for any FACED OBJECT hero, the object counterpart of figureIdle: per cue it ANTICIPATES (cue-14..cue-5, sinks, squashes, leans away), COMMITS monotonically across the 8-frame evidence strip (cue-5..cue+5, rises, stretches, leans into the cue, eyes turn to `toward` and widen, brows lift), SETTLES with one overshoot to a held 4 degree lean and a double blink at +16, and RELEASES by +70; between cues a seeded blink and slow saccades. Returns lean, lift, sx, sy, lookMix, lookDir, saccade, wide, brow, blink, perform; gain 0 is rest. Wired into `SafeMark` as opt-in `act={{cues, toward}}` (without it SafeMark draws byte-identically; checked on SafeMarkLook). Measuring stand `SafeMarkActLook` (top as shipped, bottom with act; strip frame 1 vs 8 changed 3.1 to 4.1 and 2.9 to 4.7 percent of its half on the two cues). Wire a new faced hero's lean, lift, scale, eyes and lid to it. ACTIVE.

# The legal pad (2026-12-09, "The Pen") — `lib/legalpad.tsx`
- `LegalPad` — `legalpad.tsx` — NET-NEW 2026-12-09, HERO of "The Pen". A canary-yellow legal pad WITH A FACE (eyes and tilted brow bars, no mouth) standing on two folded corner feet: a dark binding strip, a crimson margin, EMPTY pale-blue ruled lines (a blank page is the point), a dog-eared cowlick top right. It acts with its paper: `peek` lifts the top sheet to check underneath, `flutter` wobbles it, `sag` bows it under weight, `thin` stretches it thin and pale when pulled, `cowlick` flops the dog-ear, `hop`. `cues`/`toward` (or `act`) perform each beat through lib/objectact.ts. `lying` drops the feet for a straight-down overhead; `children` draw on the page in pad space (x -190..190, y -520..0). Emotions calm, curious, eager, worried, proud, strained, hopeful, startled, deflated. Origin bottom centre, 380x520 at s=1. Use for any unwritten document, draft or blank form that has to react; never for a real filed document a source names. — ACTIVE
  - Look-dev stand `LegalPadLook` (machine pass 2026-12-09, queue legalpad-flap-ghost): peek rising 0 to 1, flutter, thin, sag, lying and a cued pad on one sheet; probe `scripts/probe_frames.sh LegalPadLook 0.5,1.0,2.0`. Read there: below peek about 0.45 the opaque flap covers both eyes whole, and from about 0.5 to 0.8 its edge cuts them to two slivers (the face is lost either way); at peek 1 it sits above the eyes and reads. Hold peek at 1 and pass through lower values only inside a quick pulse. `thin` does not yet read paler, only wider and shorter.

# Overhead people (machine pass 2026-12-09) — `lib/topfigure.tsx`
- `TopFigure` (`lib/topfigure.tsx`) — ENGINE ADVANCE, machine pass 2026-12-09 (queue topdown-figure-unreadable: Ep1208 S3's overhead worker, one mustard hue for hood, shoulders, arms and head, read as "a mustard blob" to all three judges and the flow critic across eight rounds). A person seen from straight above that reads at feed size by CONTRAST between parts: a head of a different value from the shoulders (`hat` hardhat with a forward brim and ridge, cap with a brim, hood with the hair showing, or bare hair with a nose tip), a wide form-lit shoulder capsule (about 2.8x the head), two arms that swing opposite the legs with skin-tone hands, boots that step out ahead of and behind the shoulders on the stride, an optional `hivis` pair of bands, and a soft cast shadow away from the key. Props: `f`, `x`, `y`, `s` (s=2.1 matches the 12-08 shot), `heading` (degrees clockwise, 0 faces screen up), `walk` 0..1 (standing breath, a look side to side and a shoulder roll, up to a full stride at `cadence` steps per second), `coat`, `hatColor`, `skin`, `hair`, `boots`, `reach` 0..1 (both hands forward to push, hold a rail or carry), `seed`, `shadow`. Carries data-figure so held_beat_probe records its box. Use for any straight-down shot with people in it (a dock, a deck, a crosswalk, a plan view); stage a person three-quarter instead when the face has to act. Look-dev `TopFigureLook` (top: the 12-08 worker as shipped beside TopFigure at the same scale and coat; bottom: the four heads at 1.3); `scripts/probe_frames.sh TopFigureLook 0.5,1.0`. ACTIVE.

# The modelled folder (machine pass 2026-12-11) — `lib/folder.tsx`
- `ModelledFolder` (`lib/folder.tsx`) — ENGINE ADVANCE, machine pass 2026-12-11 (queue panel-art-flat-props: 12-11's S3 folder, one dark trapezoid inside a lighter one, read as "a dark tray" to all three judges and the flow critic for four rounds; the shelf's other folder, polecam `Folder`, is one flat kraft fill). A file folder lying on a desk that reads as a folder at feed size: a TAB standing off the back edge with an optional `label` strip (hidden from about open 0.3, before it squeezes), a stack of `sheets` whose edges show along the front and right, each a little off square, the cover's card-stock ramp from the upper-left key with a rim light on its lit edges, a shaded far edge and a scored crease beside the spine, and a blurred contact shadow cast down and right. It acts by `open` 0..1 (the front cover swings over on its spine, rising as it turns, its inside face showing past half way, a hinge shade on the ruled top sheet beneath) and `riffle` 0..1 (the sheet edges fan out on the right). Params `x`, `y` (the folder's centre on the desk), `s`, `w`/`h` (380 x 270), `color` (any mid value: ink navy, manila, red), `paper`, `tilt` (0 straight down to 1 a low three-quarter look), `tabAt` 0..1, `seed`, `shadow`. Use it for any filed document, case file or packet on a desk; a document that has to react with a face is `LegalPad`. An open cover lies a full width to the LEFT of the spine, so leave room there. Look-dev `FolderLook` (top: 12-11's shipped tray beside the folder in the same navy; middle: open 0, 0.35, 0.7, 1; bottom: a red folder opening and riffling on the clock); `scripts/probe_frames.sh FolderLook 0.5,1.0,2.0`. Not yet built from the same item: a Chugach skyline varied per pane (AnchorageSkylineBG in lib/biomes.tsx already draws a faceted Chugach wall) and a dial gauge with a printed scale. ACTIVE.

# The time card (2026-12-12, "The Card Stays") — `lib/timecard.tsx`
- `TimeCard` (`lib/timecard.tsx`) — NET-NEW 2026-12-12, HERO of "The Card Stays". A manila time card with thickness, a dented top-right corner and a rack hanger notch, whose FACE is its own printing: the IN and OUT clock-stamp boxes are the eyes (violet stamp marks are the pupils, with a lash-line lid on a blink), the column-header rules above them are the brows, and the NAME line is the mouth that carries the `label`. Its body is a 5 x 10 grid of HOURS OF WORK cells as DATA: `punched` {cell: 0..1} opens an orange-rimmed hole, `filled` {cell: 0..1} seats a sea-glass new-work cell over it; `blueprint` draws the dashed blueprint register (a stress test or a plan). Acts through objectAct with `cues`, `toward`, `look`, `smile`. Local space 300 x 440 with the top-left at (`x`, `y`), scale `s`; `cellCentre(i)` gives a cell's card-local centre so a punch or a pour can land on it. Also exports `Plug` (a round orange lifted cell for chips in flight or in a jar). Use it for any story where hours of work and the job are two different counts (work taken over, schedules, overtime, staffing). Keep orange for lifted cells only. ACTIVE.

# The hold kit (2026-12-16, "On Hold") — `lib/holdphone.tsx`
- `HoldPhone` (`holdphone.tsx`) — NET-NEW 2026-12-16, HERO of "On Hold". HOLDEN, a chunky beige state-office desk phone with a face: two round line-button eyes with lids and brows, a red HOLD lamp for a nose (an emissive stack with bloom and a red ground pool, the brightest thing in any frame it sits in), a 3 x 4 dial pad above a curved mouth, the handset on its cradle as a flat-top hairline. Params `light` 0..1+ (lamp, over 1 flares), `glow`, `lift` 0..1 (handset rises at the cord end), `cues`/`toward` (objectAct), `look`, `lookUp` (eyes roll up, crossing at 1), `mood` calm/startled/patient/puzzled/proud, `slot` (receipt slot), `blink`, `keySide`. Base centre at (0,0). For any WAIT state in a civic story: a comment period, a permit in review, an appeal, a decision on hold. ACTIVE.
- `CoilCord`, `hpCordAnchor`, `HP`, `HP_W`, `HP_H` (`holdphone.tsx`) — the coiled cord as a sine coil along a sagging quadratic (sways with f), the handset's cord anchor for a given lift, the palette and size constants.
- Episode-local in `Ep1216.tsx`, candidates for promotion: `MeritsGauge` (a YES / NO dial on a post whose needle sits dead centre), `WalkEnvelope` (a parchment envelope on stick legs that walks, flips a tag and sits), `Desk` (a faceless official's desk with a flipping nameplate, an unlit gooseneck lamp and a date stamp), `Slope` (the North Slope winter set: polar-noon sky, pipeline on its supports, the Dalton, reflector posts, blowing snow that can hush, a caribou cow on the horizon), `DashedPlant`, `Scroll`, `BookOnLamp`.

# The read dial (2026-12-16 weekly machine pass) — `lib/dialgauge.tsx`
- `DialGauge` (`lib/dialgauge.tsx`) — ENGINE ADVANCE, machine pass 2026-12-16 (queue panel-art-flat-props, repeat 1: 12-11's S3 dial was a brass disc with eleven bare ticks, and the panel wrote "gauge has no scale", "unshaded gauge" and "needle at about two thirds under 76%"). A round instrument dial with a PRINTED SCALE: numerals at every major tick from `min` to `max` (default 0 to 100 in `majors` 5 steps of `minors` 4), minor ticks between, an optional `unit` word on the face, an optional `zone` band ([from, to] in scale values, `zoneColor`) and one `mark` index (a threshold, `markColor`). The needle, ticks, numerals, zone and mark all use one angle law, `dialAngle(value, min, max)`, so a needle at 76 sits on the 76 of the printed scale by construction. Form: a bezel ramped from the upper-left key (`metal`, any mid value) with a rim light and an inner bevel, a recessed `face` that falls off to the shade side, a needle that casts its shadow on the face, a domed hub, a glass glint, a contact shadow, and `foot` for a desk stand. Life: the needle breathes under a degree (`live`), and `kick` 0..1 is the overshoot a scene feeds it as the value lands (decay it over about 20 frames). Params `x`, `y` (the dial's centre), `s`, `r` (170). Keep r x s at 120 or more where the scale must be read (numerals are 0.15 r). A numbered dial implies a reading, so a film whose claim is an ABSENCE passes `numerals={false}`. Use it for any share, vote, count against a limit or days against a deadline; the 0..1 dial on a post with a lamp is `PowerGauge`. Look-dev `DialGaugeLook` (top: 12-11's shipped dial beside this one, both at 76; middle: a 0 to 30 day scale with a mark on a foot, a zoned dial, the unnumbered form; bottom: a sweep to 76 with the landing kick). Proof `tests/dialgauge_scale.ts`.
- `dialAngle`, `dialTicks`, `dialPoint`, `DIAL_SWEEP` (`lib/dialgauge.tsx`) — the dial's angle law (degrees clockwise from up, clamped to the sweep), its tick list, and a point at an angle and radius, for a scene that pins a plate or a pointer to a reading on the scale.
- `MouseHand` (`lib/mousehand.tsx`) — ENGINE ADVANCE, machine pass 2026-12-17 (queue held-figure-motion, repeat 5: 12-17 S4's hand on the mouse was one static path while the cursor ran its own loop, "hand and cursor disagree", "laptop shot near frozen", 3.2 percent solved, named by all three seats and the flow critic). A computer mouse with the lib `Hand` riding it (grip 'point', the index fingertip on the left button, the forearm off to the side, `side` -1 for a left hand), the wrist trailing the travel, the left button sinking on each `clicks` frame through the lib strike envelope at tap strength. The mouse moves along `keys` ([{f, x, y}], displacement on the pad from the component's `x`,`y`) on a minimum-jerk reach with one small corrective settle, and keeps a resting hand's micro-drift (`gain`, 0 = a statue). Params `s`, `seed`, `shell`, `skin`, `sleeve`, `cuff`, `ink`, `cord` (-1, 0, 1), `arm`. USE IT FOR ANY BEAT WHERE SOMEONE WORKS A COMPUTER: draw the cursor with `MouseCursor` at `cursorAt(mousePath(f, keys, gain, seed), map)` using the SAME keys, gain and seed, so the hand steers the cursor by construction; a key every 15 to 25 frames keeps the judge's eight-frame strip travelling. Look-dev `MouseHandLook` (top: 12-17 S4 as shipped; bottom: MouseHand steering). Proof `tests/mousehand_sync.ts`.
- `IdleFigure act` + `useFigureAct()` + `figureAct()` (`lib/figureidle.tsx`) — ENGINE ADVANCE, machine pass 2026-12-23 (queue held-figure-motion, repeat 7: Ep1218's Dotty wrapped as a plain IdleFigure child was named held by all three seats after an idle gain of 1.8, and Ep1223's Wedge in S3 "doesn't blink, tilt or breathe"; the 12-18 pass measured that what the seats call held is the whole drawing skewing as one rigid sprite with arms, face and blink unacted). `<IdleFigure act>` provides the pose's articulation through React context to any ACT-AWARE lib character inside it, however deep (a `<g data-overlap>` wrapper is fine): arm swing on each shoulder (the off arm lifts on each cue, and a 2.3 s pendulum with the arms a quarter period apart between cues), a look that answers the head turn, a face tilt and lift on the cue, and the pose's blink. `act` may be a number (a gain); off by default, so every shipped film renders byte-identical. Act-aware today: `Dotty` (lib/permit.tsx: arms, eyes, blink, eye lift) and `Wedge` (lib/sonar.tsx: eyes, blink, the base tilts and lifts). A new character opts in by calling `useFigureAct()` and adding the channels to its own props. Enforced: `scripts/figure_rig_check.py` FAILS an act-aware character inside a plain-child IdleFigure with no `act` (catches shipped Ep1218 Dotty and Ep1223 Wedge). Look-dev `FigureActLook` (left plain child, right act; `scripts/probe_frames.sh FigureActLook 0.5,0.6,0.7,0.8,0.9,1.0`). Proof `tests/figure_act.tsx`: without act the wrapped markup is byte-identical to the character drawn alone, with act the performing hand travels 33 px across every cue strip at scale 0.9 and at least 3 px across every hold strip, gain 0 freezes it. ACTIVE
- `mousePath`, `cursorAt`, `mouseClick`, `minJerk`, `MouseCursor` (`lib/mousehand.tsx`) — the mouse's path at a frame (position and velocity), the one law from pad to screen (`gain` 2.5 default, optional `clip` rect), the click envelope a scene syncs a screen event to (`press` 1 while the button is down), the reach profile, and the arrow cursor with a click ring.
- `mouseRestLife` (`lib/mousehand.tsx`) — ENGINE ADVANCE, machine pass 2026-12-31 (queue character-finish-lags-props, repeat 2: 12-30 S5 desk macro, j2 "the hand is pixel-frozen across the whole 2.3 s ... no breath and no settle" once the clicks ended at gain 0.6). `MouseHand` now gives a resting hand life of its own without moving the mouse (so the cursor law stands): a breathing wrist rock about the fingertip on the button (1.6 deg on a 3.2 s breath plus a 0.6 deg sway, the palm and forearm swing about 4 px at s 1.5) and an index twitch, a 12-frame lift off the button once per 48 frames, seeded. Both fade out while the mouse travels or a click is in its strike window, scale with `gain` (0 = a statue), and the Hand's hold life now rides at the full `gain`. `mouseRestLife(f, keys, clicks, fps, gain, seed)` returns `{rock, twitch, rest}` for a scene that syncs a screen event to the twitch. Proof `tests/mousehand_sync.ts` (every 69-frame rest window swings the palm 2.5 px or more and twitches; eight frames across a 2.3 s rest draw eight different hands) and a probe of Dispatch1230 at 37.9 to 39.9 s (cuff angle and index pose change frame to frame).

## PENNY, 2026-12-17 (hero of "Two Jobs") — lib/pennytag.tsx
- `PennyTag` (lib/pennytag.tsx) NET-NEW 2026-12-17, a two-sided faced kraft price tag on twine for any story where one tool does two jobs or a price meets a person. Soft hand-cut card (rounded clipped corners, bowed bottom), brass eyelet, twine; side A a ferry schedule card (teal band, ferry glyph, ink-dot eyes, stamped smile, ON TIME box filled by `onTime`), side B a price field with a '$' and up-chevrons (`priceUp`, never digits, since a number on a prop is a claim), a brass jeweler's LOUPE for the left eye that closes like an eyelid (`loupe`), `wiggle` for a cursor-synced jitter, `note` slapping a yellow sticky note with `noteText` over the loupe, `whatIf` turning the '$' from ink to violet (violet means only the hypothetical), `dashed`. Flip through edge-on (`flip`), `cues`/`toward` via objectAct, moods calm/proud/curious/eager/guilty/blind (never eager or greedy when the tag stands for the technology), far-edge rim (`rim`, `rimColor`). Origin is the twine's hang point; the card is PT_W 300 by PT_H 400 below `stringLen`. ACTIVE.
- Episode-local in Ep1217.tsx, candidates for promotion: `SplitWindow` (a two-world window on a mullion), `Harbor` (teal dusk harbor with a white ferry and a piling clock), `Glove` (a faceless work glove on a chain with a cuff tag), `Bracket` (a WHAT IF corner bracket), `FloorProps`, `Slip`.

## THE SCRIBE KIT, 2026-12-22 (hero of "The Bar for These Ears") — lib/scribe.tsx
For any story about software that listens to a room and drafts something a person then checks: a clinic ambient scribe, a meeting note taker, a dictation tool. Palette `SCRIBE` (cream enamel and polished copper for the listener, white-lilac for the modern record system, olive-grey steel for the legacy one, AMBER only for the AI's draft asking for attention, MAGENTA only for the clinician's hand). Local coords: every grounded piece has its origin at its contact point.
- `Hark` (lib/scribe.tsx) NET-NEW 2026-12-22, the HERO, the ambient AI scribe: a squat cream enamel listening puck (body 180 x 112 at s 1, flat top, darker base band, tones-style gradient with a warm window rim) with two copper ear-trumpet cups on TELESCOPING swivel stalks, a plum-grey mesh eye band with dot eyes, a paper-slot mouth and one jointed graphite pencil arm. Params `earYawL`/`earYawR` (degrees, + turns a bell to screen right), `perk` 0..1, `droop` 0..1 (flattens the cups sideways), `stalk` (px of periscope extension, so the cups can pop up behind a tall prop while the body stays hidden), `flush` 0..1 (a copper-rose glow in the inner bells, never pink), `mood` idle/curious/squint/gulp/beam/hide/wide/hum, `look`/`lookY`, `sticker` 0..1 (the amber AI sticker on his band), `slot` 0..1 (the mouth opens to print), `arm` tuck/hide/offer with `armK`, `listen` 0..1 (mesh LED pulse and the cups' micro-swivel), `squash`, `rim`, `shadow`. Idle life: a slow listening breathe, an eye blink cycle. ACT-AWARE: inside `<IdleFigure act>` he takes the pose's blink, tilt and lift. Silhouette distinct from RoofPuck's dome (flat top, two cups breaking the outline). Never the record system itself. ACTIVE.
- `NoteRibbon` (lib/scribe.tsx) NET-NEW 2026-12-22, the printed draft: a tractor-fed paper ribbon running right from its feed end, ruled lines typing in behind the print head (`progress` 0..1), a diagonal DRAFT watermark, one legible word slot (`word`, `wordAt`, `wordSize`, cap height about 0.72 of it) that can glow as plum-black type on an amber highlighter block (`glow`), take a magenta pencil strike (`strike`) and a handwritten magenta correction above it (`replaceText`, `write`). `curl` rolls the printed end. ACTIVE.
- `CloudCabinet` (lib/scribe.tsx) NET-NEW 2026-12-22, the RECORD SYSTEM, faceless on purpose: `variant` 'cloud' (white-lilac with rounded cloud vents and soft drawer seams) or 'legacy' (dented olive-grey steel, card holders, a rust stain, a corner cobweb). `drawer` 0..1, `jam` 0..1 (the middle drawer rattles stuck), `cobweb` 0..1 (coughs the cobweb loose), `wheeze` 0..1 (a dust puff), `sticker` 0..1 (an amber AI sticker on its face), `label` (stencil plate), `lean`. 230 x 340 at s 1. ACTIVE.
- `HopFile` (lib/scribe.tsx) NET-NEW 2026-12-22, a manila file hopping on a springy arc (`x0,y0` to `x1,y1`, `p` 0..1, `h` arc height) with squash on take-off and landing. ACTIVE.
- `KneeBrace` (lib/scribe.tsx) NET-NEW 2026-12-22, a hinged knee brace (two padded cuffs, steel side bars, round hinges, straps) drawn over a knee; `flex` 0..1 bends it (the squeak). Lays over any Character's knee. ACTIVE.
- `ExamRoomBG` (lib/biomes.tsx) NET-NEW 2026-12-22, the library's first CLINICAL INTERIOR: periwinkle wall with panel seams and a chair rail (`railY`), a window onto a December snowfield (spruce, falling snow, low pink sun blush) either on the left side wall in perspective (`window='side'`) or on the back wall (`window='back'`, `windowX/Y/W/H`), a self-lit wall X-ray lightbox with a knee film (`lightboxX`), an exam table with a rustling paper roll (`tableX`), a door (`doorX`), a maple counter whose top is the horizon (`counterY`, `counter`), an aubergine floor. `pan` trucks every wall feature, `dim` 0..1 a passing cloud. Palette `EXAM`. Motion regions: the snow outside, the sun drift, the lightbox flicker, the paper rustle. ACTIVE.
- `Character` outfit `scrubs` NET-NEW 2026-12-22: darker periwinkle #5C6AA8 scrubs top and trousers so a clinician never vanishes into a #9AA6D6 clinic wall; no badge, no logo, no name. ACTIVE.
- Episode-local in Ep1222.tsx, candidates for promotion: `Check` (an upright faced award check with a flip to a name face, a stamp imprint and a blank back), `Ranks` (33 narrow checks in two receding ranks), `Yardstick` (a pale ash stick with a lime tick and a frost-hatched unmeasured band that keeps a clear margin round the tick), `Stamp` (a rubber stamp with a handle tag), `Bubbles` (wordless speech bubbles drifting to a target).

## DIALPHONE, 2026-12-24 (hero of "Your Thumb Takes Back The Photo") — lib/dialphone.tsx

- `DialPhone` (`lib/dialphone.tsx`) — NET-NEW 2026-12-24. A faceless graphite smartphone in 2.5D (brushed aluminium edge, side button, three-lens cluster in the bottom-left corner clear of the dial tabs, cool rim on the top and right edges) whose glass raises N knurled control dials. `tilt` (degrees) lays the face back: the face squashes by cos(tilt) and each dial is a cylinder whose knurled side wall shows depth x sin(tilt) x `rise`, each with its own contact shadow. `rise` 0..1 springs the dials up centre-out with anticipation and overshoot; `turn[]` turns each dial (index line and knurls rotate); `clickAt[]` flashes a yellow click ring and a shiver per dial; `glowDial[]` halos one. Labels are BILLBOARDED on tabs above the rims (alternate tabs lifted, so 34 px caps never collide), never on the knurled face. `preview` is a render prop (w, h) drawn clipped into the viewfinder; `flash`, `screenOn`, `seams` (filled recessed wells open in the glass round each dial), `grain` (a coarse high-contrast viewfinder speckle that reads at phone size), `shutterFlip` (the round shutter button turns over on a hinge from AUTO to MANUAL, AUTO still on its back; past 1 it keeps spinning, 3 lands on MANUAL; it is the ONLY mode state, there is no separate toggle), `zoom` and `zoomP` (a 1X 2X 8X ring chip), `layer` and `scan` (a flat dashed silver plate that slides under the dials, no face, label `layerLabel`), `siri` (a small violet badge), `explode` (layers pulled apart vertically for an exploded view), and `cues` (the phone acts with its body on each beat: a lift, a lean and a settle). Software never gets a face: use it for any settings, controls or automation story. `dialCentre(i, n, tilt, rise)` gives a dial's centre and top for parenting a thumb or a ring. Used in Ep1224 S1, S3, S4, S6, S7, S8.
- `DP`, `DIALPHONE_DIALS`, `DP_FACE`, `dialCentre` (`lib/dialphone.tsx`) — the palette, the default SHUTTER ISO EXP WB FOCUS row (EXP yellow and larger, at the centre), the face geometry, and the dial position law.
- `Lappy` (`lib/lappy.tsx`) — NET-NEW 2026-12-25, HERO of "One Desk at a Time". A chunky dove grey district student laptop in 2.5D with a charcoal rubber bumper, rubber feet, a white FNSBSD asset tag (hidden when a card is clipped on) and two round eyes in the webcam bezel. `lid` in degrees (0 shut, 90 upright) is its main expression: under about 14 degrees the camera sees the shell and the eyes peek from the dark gap under the front edge, above it the screen faces the lens. `spark` 0..1 lights a white-cyan AI spark on the screen, `snore` draws snore bubbles when shut, `sleepy` lowers the lids, `card` is drawn upright from the lid's top-edge clip so a card stays readable at any angle, and `cues` (or `act` from objectAct) give it its beat performance (figure_rig). `detail={false}` for dollhouse and row sizes. ACTIVE.
- `lidGeometry`, `lappyClip`, `Eyes`, `LAPPY` (`lib/lappy.tsx`) — the lid's projected top edge and hinge for any angle, the clip point for a card, the reusable round-eye pair, and the palette. ACTIVE.

## WATCHBOX, 2026-12-26 (foil of "Still in the Box") — lib/watchbox.tsx
- `WatchBox` (lib/watchbox.tsx) NET-NEW 2026-12-26, a sealed matte charcoal product box with a pewter foil band (an embossed watch glyph, no words, no brand), tape over the lid seam, dot eyes, brows and two stub arms, for any story where a product has been described or promised but not chosen or delivered. ALWAYS SEALED by design (no open param): `lidStrain` 0..8 px pushes the lid against the tape. Moods eager/curious/sheepish/deflated/quiet/proud, `look` -1..1, `tiptoe` lifts it off its shadow, `deflate` sags sides and tape, `salute` raises the right stub arm, `bump` a sideways squash against a divider, `sq` landing squash, `eyes` 0..1 a cued blink. Origin is the contact point (bottom centre), body 220 x 250 at scale 1. Palette `WB`. ACTIVE.

## BRACK, 2026-12-30 (HERO of "Every Bear in a Box") — lib/vision.tsx, lib/fauna.tsx
- `Brack` (lib/vision.tsx) NET-NEW 2026-12-30, HERO of "Every Bear in a Box". An object detector's own output as a character: a cyan bounding box with thick bracket corners (SearchReticle's lock geometry, squared) and a face tab on its top edge with dot eyes and brow bars. `lock` 0..1 closes the corners from a loose dashed hunt to a snapped box, `grey` 0..1 cools cyan to dark ash and droops the brackets up to 18 degrees and folds the tab, `warm` 0..1 closes them into one rounded amber frame with a check tick (a person found a bear inside), `turn` -1..1 swivels the face tab toward a point, `squash` a landing squash, `emotion` proud/eager/sheepish/sweat/innocent/unimpressed/blink/calm, `face={false}` for tiny scatter boxes. Origin is the box centre. Use it for any detection, flag or false-alarm story; its cyan is the only emissive colour in a frame. Palette `BRACK`. Used in Ep1230. ACTIVE.
- `TopPolarBear` (lib/fauna.tsx) NET-NEW 2026-12-30. A polar bear seen from straight above (the satellite's view): cream oval body with a warm shade side, round head with small ears and a dark nose, four paws, a short tail, a long low-sun shadow down-right. `headLift` 0..1 rolls the head up toward the camera (two eyes show), `peek` -1..1 leans the head sideways, `shrug`, `breathe`, `heading` degrees (0 = head north), `shadow` 0..1. Origin is the body centre. Used in Ep1230. ACTIVE.
