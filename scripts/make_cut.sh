#!/usr/bin/env bash
# ============================================================================
# ONE CUT, ONE JOB: source gates -> mix -> full render -> encode -> evidence -> preflight.
#
# WHY THIS EXISTS (2026-09-30, the cost project). A panel candidate used to take a dozen or
# more main-loop calls: launch the render, poll it, launch the encode, poll that, build the
# evidence, run preflight, read each output. Every one of those calls re-reads the whole
# conversation, which late in a run is several hundred thousand tokens, and the calls were
# bookkeeping rather than decisions. This runs the same scripts in the same order as one
# background job and writes a short summary, so the run spends one call to launch it and one
# or two to wait on it (scripts/wait_for.py).
#
# It adds no gate and removes none. Every step is an existing script, unchanged, and the
# source gates run first for the reason the routine already gives: a string that is wider
# than its plate fails in four seconds here instead of after a fourteen minute render.
#
# Usage (always in the background, then wait in one call):
#   scripts/run_bg.sh out/dispatch/bg cut -- scripts/make_cut.sh <Comp>
#   python3 scripts/wait_for.py out/dispatch/bg cut --show out/dispatch/cut_summary.txt
#
# Exit 0 = a cut exists and preflight is clear, so the panel may be convened.
# Exit 1 = a step failed. The summary names it and the log under out/dispatch/cut_logs/ has it.
#
# THE SOURCE GATES RUN AS ONE WAVE (machine pass 2026-10-29, repeat offender wave-of-gates).
# 10-29 stopped five times in a row (plate_overlap, zoom_clip, caption_spelling, claims_contract,
# label_footprint), each a relaunch, each knowable from the source in the same pass. Every gate
# in block 1 reads only the source, the board and the props, so after the typecheck they all run
# and every failure is printed together; the cut stops at the END of the block if any failed.
#   scripts/make_cut.sh --source-only [<Comp>]   # block 1 only, every failure at once, no render
# ============================================================================
set -uo pipefail
cd "$(dirname "$0")/.."

# --source-only is read in ANY position (12-11: `make_cut.sh Dispatch1211 --source-only` ran the
# full 13 minute cut because the flag was only honoured before the composition name), and any
# other argument after the composition is refused rather than silently ignored.
SOURCE_ONLY=0
POSITIONAL=()
for arg in "$@"; do
  case "$arg" in
    --source-only) SOURCE_ONLY=1 ;;
    -*) echo "make_cut.sh: unknown option '$arg'. usage: make_cut.sh [--source-only] <Comp>" >&2; exit 2 ;;
    *) POSITIONAL+=("$arg") ;;
  esac
done
if [ ${#POSITIONAL[@]} -gt 1 ]; then
  echo "make_cut.sh: one composition only, got: ${POSITIONAL[*]}. usage: make_cut.sh [--source-only] <Comp>" >&2
  exit 2
fi
# Weekly pass 2026-12-30 (run-stamp-no-composition): with no <Comp>, the run stamp's composition is
# used, filled from Root.tsx's Dispatch<MMDD> by run_guard when the episode is registered.
if [ ${#POSITIONAL[@]} -lt 1 ] && [ "${MAKE_CUT_PARSE_ONLY:-0}" != 1 ]; then
  STAMP_COMP="$(python3 scripts/run_guard.py composition 2>/dev/null || true)"
  [ -n "$STAMP_COMP" ] && POSITIONAL+=("$STAMP_COMP")
fi
if [ ${#POSITIONAL[@]} -lt 1 ] && [ $SOURCE_ONLY = 0 ]; then
  echo "usage: make_cut.sh [--source-only] <Comp> (no <Comp> and the run stamp has no composition:" >&2
  echo "  register the episode in Root.tsx, then python3 scripts/run_guard.py composition)" >&2
  exit 2
fi
COMP="${POSITIONAL[0]:-source-gates}"
if [ "${MAKE_CUT_PARSE_ONLY:-0}" = 1 ]; then   # argument test hook, touches nothing
  echo "SOURCE_ONLY=$SOURCE_ONLY COMP=$COMP"; exit 0
fi
SOURCE_FAILS=()
OUT=out/dispatch
LOGS="$OUT/cut_logs"
SUMMARY="$OUT/cut_summary.txt"
mkdir -p "$LOGS"
: > "$SUMMARY"
say() { echo "$*" | tee -a "$SUMMARY"; }
T0=$(date +%s)
say "make_cut $COMP started $(date -u +%H:%M:%SZ)"

# step <name> <required 1|0> <command...>. The full output goes to its own log, the summary
# gets one line, and a required failure ends the cut with the log's last lines in the summary.
step() {
  local name="$1" required="$2"; shift 2
  local t=$(date +%s)
  "$@" > "$LOGS/$name.log" 2>&1
  local code=$?
  local secs=$(( $(date +%s) - t ))
  local last
  last=$(grep -v '^\s*$' "$LOGS/$name.log" | tail -1 | cut -c1-200)
  if [ $code -eq 0 ]; then
    say "  OK    $name (${secs}s) $last"
    return 0
  fi
  if [ "$required" = 2 ]; then
    # a source gate: name it, keep going, stop at the end of block 1
    say "  FAIL  $name (${secs}s, exit $code). Last lines of $LOGS/$name.log:"
    tail -12 "$LOGS/$name.log" | sed 's/^/          /' | tee -a "$SUMMARY" >/dev/null
    SOURCE_FAILS+=("$name")
    return 0
  fi
  if [ "$required" = 1 ]; then
    say "  FAIL  $name (${secs}s, exit $code). Last lines of $LOGS/$name.log:"
    tail -12 "$LOGS/$name.log" | sed 's/^/          /' | tee -a "$SUMMARY" >/dev/null
    say "make_cut: STOPPED at $name after $(( $(date +%s) - T0 ))s. Fix it and relaunch."
    exit 1
  fi
  say "  NOTE  $name (${secs}s, exit $code, advisory) $last"
  return 0
}

# 1. Source gates, before a single frame is spent. Each reads the engine or the props only.
step typecheck         1 video-engine/node_modules/.bin/tsc --noEmit -p video-engine/tsconfig.json
# Machine pass 2026-11-29 (stale-props-after-board-gen): Ep1129 cut 2 rendered with props built before a
# board gen added a beat; the regenerated IDS map pointed one beat off from beat 19 on, the F1 dial read
# 0.7 for 0.36, and seat 1 and the editor called it a hard blocker. Every gate below reads the props it
# is handed, so this compares them, by content, with the board, the VO clock and the Ids map first.
step props_fresh       2 python3 scripts/props_fresh_check.py
step text_fit          2 python3 scripts/text_fit_check.py
step caption_band      2 python3 scripts/caption_band_check.py
# Machine pass 2026-10-25: the lib sign-kit Plate was drawn at s 0.5 to 0.62 in three 10-25 shots and
# every seat called its lettering unreadable. A lettered Plate stays at s 0.8 or more, or passes
# lettered={false}. Reads the episode source only.
step plate_scale       2 python3 scripts/plate_scale_check.py
step say_it_show_it    2 python3 scripts/say_it_show_it_check.py
# Machine pass 2026-12-03 (digest: the same words on a plate and in the art, 11-21, 11-25, 12-01, 12-03,
# named by every seat). Advisory: a NOTE per scene where a plate repeats a drawn label, two plates match,
# or one segment sits on three surfaces. Keep the words in one place before the render, not after a panel.
# Machine pass 2026-12-24 (queue repeat-text-advisory-to-fail): the advisory fired 7 times on Ep1224
# cut 2 and all three seats named the same doubles (ANDY ALLEN in the header and the name box). A whole
# plate segment the art carries word for word (DOUBLE), or two identical plates (TWICE), now fails the
# cut at the source; partial echoes and stacks stay NOTEs (exit 0 under --strict).
step repeat_text       2 python3 scripts/repeat_text_check.py --strict
# Machine pass 2026-12-08 (queue unspoken-tallies-on-plates): Ep1208's VO said two votes and its
# plates showed four (FIRST READING 5 TO 1, WIDENED 5 TO 2); both seats and the flow critic named
# the extra counts across eight rounds. Advisory: a NOTE per on-screen tally no VO line says.
step tally_spoken      0 python3 scripts/tally_spoken_check.py
# Machine pass 2026-10-22, a repeat offender (10-21, 10-22 twice). These four read only the episode
# source and episode_props.json, yet ran only inside preflight, after the render. The 10-22 re-cut
# lost a 24 minute render to an 11 px plate overlap and a plate 6 px past the crop margin, both
# knowable from the source in seconds. Preflight still runs them on the shipped bytes.
step plate_overlap     2 python3 scripts/plate_overlap_check.py
step zoom_clip         2 python3 scripts/zoom_clip_check.py
step caption_rows      2 python3 scripts/caption_render_check.py --rows-only
# Machine pass 2026-12-24 (queue cue-before-cut): Ep1224's "At two x or eight x" came up 6.8 frames before
# the S6 to S7 cut, over the riverbank (j1). Fails a cue starting 1 to 10 frames ahead of a cut it crosses.
step cue_cut           2 python3 scripts/cue_cut_check.py
step caption_spelling  2 python3 scripts/caption_spelling_check.py
# Machine pass 2026-10-24, a repeat offender (10-20, 10-24). The 10-24 first cut spent 26 minutes
# to fail preflight on two checks that read only source and props: a `72:00` colon in a board beat
# label (visible_copy_check) and three claims whose approved on_screen string existed only as split
# plate lines (claims_contract_check). Both run in under a second, from claims.json, vo_script.txt,
# the episode source and episode_props.json. Preflight still runs them on the shipped cut.
# Machine pass 2026-11-26 (queue eased-readout-wrong-value): Ep1126 S9 painted `${hrs} HR` from the raw
# progress while the stopwatch hand ran on an eased copy of it, so "0 HR" sat under a swept dial. A
# painted count must read the value its instrument draws. Source only, under a second; scanned clean
# on every Ep10xx and Ep11xx before Ep1126.
step readout           2 python3 scripts/readout_check.py
step visible_copy      2 python3 scripts/visible_copy_check.py
step claims_contract   2 python3 scripts/claims_contract_check.py
# Machine pass 2026-12-26 (queue plate-claim-map): Ep1225 round 4 closed on FOR NOW · MOSTLY THE TEACHER'S
# CALL, copied from the angle, carried by no claim and contradicted by c7; it passed every gate and three
# editor reads and cost a fifth round. Every plate and separator tag maps to a claim (prop, on_screen, board
# annotation or segment by segment), and a hedge or quantifier its claims never say fails.
step plate_claims      2 python3 scripts/plate_claims_check.py
# Machine pass 2026-12-27 (queue plate-wrap-separator, repeat 2): Ep1226 S7 shipped PROPOSAL SAYS · /
# FAR FROM CARE · with a middot hanging at each line end, named by all three seats. A wrapped plate breaks
# AT its separators and drops them; the gate prints the corrected displayLines to paste.
step plate_wrap        2 python3 scripts/plate_wrap_check.py
# Machine pass 2026-12-31 (queue one-face-type-system, repeat 2): Ep1229 and Ep1230 loaded Fraunces and
# drew every glyph in mono; j1, j2 (12-29) and j2, j3 (12-30) docked Typography for it. Fails a film with
# no fontFamily that resolves to the display face, in the episode or a lib component it draws.
step display_face      2 python3 scripts/display_face_check.py
# Machine pass 2026-10-23, a repeat offender (10-02, 10-23 four cuts running). A label behind a
# character, under a quote card, or past the frame after a push-in passed every gate above,
# because each models one source relationship and none models a label against ART or reads the
# Frame camera. This renders the composition in Chrome every third frame (about a minute) and
# fails a label cut for 0.5 s or more. `--shots 7,13` re-checks named shots in seconds.
# Machine pass 2026-11-13 (repeat offender label-footprint-vs-plates-in-macro-shots): 11-12 and
# 11-13 relaunched the source gates seven and eight times on this one class, paying the whole film
# each time. `LABEL_SHOTS=4,9 make_cut.sh --source-only` re-checks only the shots being edited; a
# full make_cut ignores it and always checks every shot, so nothing ships on a partial check.
if [ $SOURCE_ONLY = 1 ] && [ -n "${LABEL_SHOTS:-}" ]; then
  say "  ..    label_footprint on shots ${LABEL_SHOTS} only (LABEL_SHOTS, --source-only)"
  step label_footprint 2 python3 scripts/label_footprint_check.py --shots "$LABEL_SHOTS"
else
  step label_footprint 2 python3 scripts/label_footprint_check.py
fi
# Machine pass 2026-10-23: a beat too short for its evidence strip failed build_evidence AFTER the
# render on 10-15, 10-17 (twice) and 10-22. The strip plan reads only the board, vo_lines.json and
# the props, so resolve it here, naming every short beat at once.
step evidence_plan     2 python3 scripts/build_evidence.py --check-plan
step staging          0 python3 scripts/staging_check.py
# Machine pass 2026-10-26, a repeat offender (10-22, 10-24, 10-25, 10-26: held beats under 6 percent
# with the camera solved out, named by the panel after the render every time). The strip windows
# come from the board and the VO clock, so render only frame 1 and frame 8 of each in Chrome (about
# a minute) and name each HELD beat by shot before the full render. Advisory: the NOTE is the work
# order, a <HeldTravel> on the held thing (lib/heldidle.tsx). On Ep1026 it names the same twelve
# beats the master-mode measure and the panel did.
# Machine pass 2026-11-06 (repeat 3): a NOTE nobody acted on. No film from 10-24 to 11-06 drew one
# HeldTravel or HeldProp, and the 11-06 panel named 19 held strips against held_plan's 18. --gate
# fails the source gates when a HELD strip sits in a shot that carries no rig (gain={0} on a rig is
# an explicit opt-out). Held strips in rigged shots stay a NOTE: the remedy, not a number, is owed.
# Weekly pass 2026-12-28 (held-figure-motion repeat 12): the plan also samples every hold of 1.5 s or more
# between beats, and a strip under 2 percent fails as STILL, rig or no rig.
# Weekly pass 2026-12-29 (repeat 13): the STILL line is 4.5 percent, where the 12-28 panel's frozen plates sat.
# Same pass (static-credits-dead-tail repeat 5): a strip after the last word under 4.5 percent with type hidden fails
# as TAIL STILL, the Ep1227 idle tail that read 6.8 as drawn and 2.5 with the caption and plates hidden.
step held_plan        2 python3 scripts/held_beat_check.py --source --gate
# Machine pass 2026-11-09 (held-figure motion, repeat 4: every seat scored Motion 6.5 to 6.8 on 11-09,
# "held figures show no weight shift"). held_plan passed because a light sweep on a prop counted
# while the hand-rolled Person and the hero only breathed. A figure taking `skin`, and the hero named
# in art_direction.json, must draw a lib rig (lib/figureidle.tsx IdleFigure with the beat cues).
# Machine pass 2026-11-16: so must every faced LIB character (a lib export taking `emotion`) and a lib
# hero, which the gate never read: Ep1116's VoteTree, Grove and Thermometer passed in light sweeps.
step figure_rig       2 python3 scripts/figure_rig_check.py
# Machine pass 2026-11-22 (mirrored-hero-card): Ep1122's Nix at facing={-1} carried its NO card
# backwards for 3.1 s until label_footprint caught it on cut 4. Fails any <text> in lib or the episode
# drawn under an odd number of `facing` mirrors; five more lib characters had the same latent defect.
step mirror_text      2 python3 scripts/mirror_text_check.py
# Machine pass 2026-11-27 (quote-slip-char-wrap): Ep1127 S9 wrapped a typed quote with fixed
# 22-character slices, split WERE into W / ERE, and a judge called it a hard blocker while text_fit
# measured every row as fitting. Fails a literal slice bound that cuts a word of a spaced string
# constant. Clean on every shipped Ep1xxx; catches the cut-1 Ep1127 source.
step typed_wrap       2 python3 scripts/typed_wrap_check.py
# Machine pass 2026-11-06, a repeat offender (empty top of the square named by every seat on 10-31,
# 11-02 and 11-06). held_plan's Chrome frames also measure the top quarter of the square (master y
# 420 to 690); this fails the source gates when the film mean is over the ceiling calibrated on eight
# shipped films. On Ep1106 it reads 55.6% before the render against 55.9% on the delivered square.
# Machine pass 2026-11-11 (dead-lower-third, repeat 2): the same step fails the FLOOR of the tall
# frame, master y 1468 to 1920 under the caption bar, over 68%; Ep1111 reads 77.0% before the render
# against 77.1% on its delivered master.
step top_band         2 python3 scripts/dead_space_check.py --plan
# Machine pass 2026-11-11 (dev-ui-chrome-on-screen): every episode from Ep1102 to Ep1110 copied a
# TOPS progress tracker, a row of state chips lit beat by beat, and the panel read it as app UI on
# 11-04, 11-05, 11-06 and 11-11 (a lost round). Reads the episode source only.
step ui_chrome        2 python3 scripts/ui_chrome_check.py
# Machine pass 2026-11-18 (shared-near-band-stamp): the 11-18 flow critic counted one foreground
# band on 24 of 26 stills; Ep1118 drew its local Near in 13 of 16 scenes. Advisory: names a local
# set component (data-band="ok") drawn in more than six scenes and over half the film.
step repeat_set       0 python3 scripts/repeat_set_check.py
# Machine pass 2026-11-28 (music-bed-not-built): the 11-28 full cut stopped at the mix on a missing
# music_bed.wav (the track was fetched with --out music.mp3), and rebuilding the bed rewrote the credit,
# so credits_check failed in preflight. The bed and its credit are two files; check them here. Full
# cuts only: a --source-only pass may run before the music is fetched.
if [ $SOURCE_ONLY = 0 ]; then
  step music_bed      2 python3 scripts/music_bed_check.py
fi

if [ ${#SOURCE_FAILS[@]} -gt 0 ]; then
  say "make_cut: STOPPED after the source gates, ${#SOURCE_FAILS[@]} failed: ${SOURCE_FAILS[*]}. Fix them all, then relaunch ($(( $(date +%s) - T0 ))s)."
  exit 1
fi
if [ $SOURCE_ONLY = 1 ]; then
  say "make_cut: every source gate passed, $(( $(date +%s) - T0 ))s (--source-only, nothing rendered)."
  exit 0
fi

# 1b. The mix, every cut (machine pass 2026-10-09). The mix receipt hashes storyboard.json,
# episode_props.json and vo_lines.json, so a board or build_scenes change after the last mix
# made encode fail with "source contents changed" on a render that was fine, and 10-09 lost a
# cut to it. dispatch_mix.py is deterministic (seeded by the run id) and reads nothing the
# render writes, so it runs here, after the source gates and before the render, and a schedule
# failure (family repeat, second riser) costs seconds instead of a render.
step mix               1 python3 scripts/dispatch_mix.py
# Machine pass 2026-10-24: a derived bed arc delivered LRA 5.9 against the 6 to 9 target on 10-24,
# an authored audio_arc.bed 7.5. Say so in the summary, where the run reads it before the render.
if grep -q "derived from board audio_arc" "$LOGS/mix.log"; then
  say "  NOTE  bed_arc derived, not authored. Write audio_arc.bed on the board (storyboard_check prints the node forms); a derived arc ran under the LRA target on 10-24."
fi

# 2. The full-resolution render, the parallel queue, its own frame count assert.
step render            1 bash scripts/render_parallel.sh "$COMP"

# 3. Mux, square, 720p, poster and every aspect and loudness assert.
step encode            1 bash scripts/encode_deliverables.sh

# 4. The evidence pack from the master that will ship.
step evidence          1 python3 scripts/build_evidence.py

# 5. Every mechanical gate, on the bytes above. Its FAIL and NOTE lines go in the summary.
t=$(date +%s)
python3 scripts/preflight.py > "$LOGS/preflight.log" 2>&1
code=$?
grep -E '^\s+(FAIL|NOTE)' "$LOGS/preflight.log" | cut -c1-220 | tee -a "$SUMMARY" >/dev/null
if [ $code -ne 0 ]; then
  say "  FAIL  preflight ($(( $(date +%s) - t ))s). Do NOT convene a panel. Full report in $LOGS/preflight.log"
  say "make_cut: cut rendered and encoded, preflight BLOCKED, $(( $(date +%s) - T0 ))s in all."
  exit 1
fi
say "  OK    preflight ($(( $(date +%s) - t ))s) $(tail -1 "$LOGS/preflight.log" | cut -c1-160)"
say "make_cut: $COMP is a panel candidate, $(( $(date +%s) - T0 ))s in all. Deliverables in $OUT/, evidence from build_evidence.py."
# Machine pass 2026-12-08 (panel-card-not-on-disk): the 12-08 round 1 card lived only in context.
say "make_cut: record each card as it returns: python3 scripts/panel_ledger.py record --round <n> --judge <j> --card out/panel/round<n>/j<j>.json; a re-grade prompt comes from panel_ledger.py previous."
exit 0
