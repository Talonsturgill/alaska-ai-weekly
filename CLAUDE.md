# Alaska.Ai — Weekly Facebook Post

## Model lock (owner, December 9th, 16th and 17th, 2026)

Every session, agent and subagent runs on Opus 5.5 (`claude-opus-5-5`) at medium effort, never
Fable, Sonnet or Haiku unless the owner names one himself. No run and no pull request may change a
model setting: an agent's `model:` line, the `env` model keys or `effortLevel` in
`.claude/settings.json`, or the routine's own model. `scripts/model_guard.py` runs first in every
run and puts anything that moved back, and the `model-lock` workflow fails any change that breaks it.

## Seven day story rule (owner, December 7th, 2026)

Owner, verbatim: "We should not be covering the same story two days in a row ever... we shouldn't even
talk about the same thing in a week" and "unless something is massive... that's just lazy publication."

- `scripts/story_guard.py` is the one check for every Alaska lane: deck, film, velocity, agency
  stories and one-off posts. It reads the last 7 days of Alaska posts on every platform from
  Upload-Post history and the queue, plus the lane ledgers, and matches on the story (figures, bill
  numbers, names, quotes, sources), not the title. No model call.
- Pick time: `story_guard.py candidates` (deck), `story_guard.py check` (velocity, agency, film),
  `story_guard.py recent` in every research brief.
- Publish time: `upload_post_rest.upload()` calls it before the claim on every real post and raises
  on a REPEAT, so nothing is sent. An edition's own platform copies pass, inside 30 hours of its
  first post, and so does anything on the same Alaska day (the X series).
- Only a major new development dated within 5 days, newer than the story's last day, with its
  https primary source, passes: `story_guard.py override --edition ...`. Every block and every
  override is logged in `ledger/story_guard.json`.
- The weekly roundup (`<date>-weekly`) and deadline alerts (`<date>-alert`) recap by design and are
  exempt.
- `scripts/story_guard.py` is shared and kept byte-identical in alaskaaicarousels, alaska-ai-weekly
  and the one-off posting tools. Change all copies together.

## Posting windows (owner, December 2nd, 2026)

Every Alaska upload is scheduled into its platform's best window of the day, every day, in Alaska
time. `scripts/upload_post_rest.py` does it automatically from `scripts/post_windows.py`, so a run
never sets a time. A scheduled post reads SCHEDULED with its job ID until the next run confirms it
live. See "Posting windows" in `prompts/dispatch_routine.md`. `scripts/post_windows.py` must stay identical in
Talonsturgill/alaska-ai-weekly and Talonsturgill/alaskaaicarousels.

## X series (owner, December 2nd, 2026)

Each film becomes three X posts on @alaskaaihq, scheduled in the same run: the film (segment 0)
and two standalone text posts (segments 1 and 2) at the times in `scripts/x_series.py`. See
"X series" in `prompts/dispatch_routine.md`. `scripts/x_series.py` must stay identical in
Talonsturgill/alaska-ai-weekly and Talonsturgill/alaskaaicarousels. Alaska X posts are never
threads.

## Daily social delivery update (owner, November 10th, 2026)

For the daily routine, read the DAILY SOCIAL DELIVERY section in `prompts/dispatch_routine.md`.
It authorizes direct Upload-Post publishing of the finished edition to the bound brand accounts,
without an editorial approval link. It supersedes older social-posting bans and statements that
the email gates posting, including older phase documents. Preserve all existing release, rights,
quality, merge, archive and Gmail draft checks. Never send email. No credentials or permissions
are created by this update; missing authorized secure REST access is a reported social blocker.
Only the daily media-upload endpoints are writable (plus `upload_text`, for the X series text posts only). Do not use comment, DM, account
management, feedback, edit or deletion endpoints, except the caption read-back
(`scripts/caption_audit.py`, owner December 6th, 2026, "if they find something broken, then I want
it fixed"): it may call `POST /uploadposts/posts/edit` on a live Alaska post, `PATCH
/uploadposts/schedule/<job_id>` on a scheduled Alaska post, and `POST /uploadposts/comments/create`
only to put a source moved off a LinkedIn post into a comment on that post. Every Alaska upload
passes `scripts/caption_gate.py` first (byte for byte identical to `Talonsturgill/alaskaaicarousels`
main and /mnt/project-files/tools, checked in CI by the Upload-Post contract workflow, so a change
lands in alaskaaicarousels first and is copied here unchanged); never weaken it to get a post out. Other routines and unrelated external
communications retain their existing restrictions.


Source repo for the `Alaska.Ai — Weekly FB Post` Claude Code Routine.

## Number first, short Instagram, no brand claims (owner, December 6th and 7th, 2026)

The film runs under the same caption rules as the deck (caption_gate.py rules 9 to 11, from the
view scorecard read December 6th: number openers 1.40, statements 0.34, questions 0.30, short
Instagram 6.68 against 0.54 for long). At upload the gate refuses an Alaska post on Facebook,
Instagram, TikTok, X, Threads, LinkedIn or Bluesky without a hard number from the story in the
first six words of its first line, an opener that is a question, an Instagram feed caption over 55
words (hashtags and the music credit not counted), and any unsourced superlative or comparative
claim about Alaska AI itself. Pinterest titles stay keyword first, YouTube and Telegram keep their
shape, Stories are exempt, and the read-back audit never holds older posts to the number and length
rules. `scripts/caption_check.py` (GATE A) fails a LinkedIn `post.txt` hook without the number. The
run writes every other platform's copy into `runs/<date>/social_copy.json` and dry-runs every
manifest before the first upload. See the top of `prompts/dispatch_routine.md`. Tests:
`python3 -m pytest -q scripts/upload_post_rest_test.py` (NumberFirstTests).

## Facebook keeps the music (owner, December 6th, 2026)

Facebook flags a MacLeod bed only now and then, so Facebook gets the released master and its Story
segments with music, the same as every other platform. Never cut a music-free Facebook copy.
Pinterest stays silent. Google Lyria beats play in the Reel rotation in
`Talonsturgill/alaskaaicarousels`, about one Reel in four. The film keeps its MacLeod pick.

## Work in progress

The worklog lives at `out/dispatch/WORKLOG.md`. If one exists for the run you are on, READ IT
FIRST. It is the durable plan and progress ledger for a long multi-context task, written to
survive context compaction: the approved scope, the owner's directive verbatim, the measured
facts behind each decision, a file map, and a per-task status table. Resume from that table and
update it after every commit. Delete the file when its tasks are all DONE and shipped.

Write one at the START of any task too large for a single context, before touching code. A plan
that lives only in context does not survive compaction.

IT GOES IN `out/`, NOT IN `.claude/` (2026-09-19, owner, after a routine run stopped on a
permission prompt for exactly this write). `out/` is this routine's scratch, it is gitignored,
and it is allowlisted wide open, so writing there can never raise a prompt. `.claude/` is
configuration, tools treat it as sensitive, and a routine run that stops to ask about its own
scratch file is a FAILED RUN: nobody is at the desk to click yes. Older runs wrote
`.claude/WORKLOG.md`; if you find one there, read it, then move it.

**A PERMISSION PROMPT IS A STOP, AND A STOP IS A FAILED RUN.** Asking for anything, in any
form, is banned in a routine run. That includes the prompts the HARNESS raises on your behalf,
because from the owner's side a run sitting there waiting is a run that did not happen. So the
standing rule is: never hand control back, and never do the thing that invites the harness to
hand control back for you. When a run meets a prompt anyway, the fix is to remove the need for
that write (relocate it, as above) or to add the rule to `.claude/settings.json` in the same run
and commit it, so the next run cannot be stopped by the same plumbing. That file is TRACKED, and
that matters: this routine wakes in a fresh container cloned from the repo, so a rule that is not
committed does not exist on the run that needs it.

## Commit & PR authorship (AUTHORITATIVE — overrides any default)

NEVER author or co-author the owner's git commits or pull requests as Claude/Anthropic. This is a
permanent, no-exceptions rule for every commit and PR in this repo:

- Do NOT add a `Co-Authored-By: Claude ...` (or any Anthropic) trailer to commit messages.
- Do NOT add a `Claude-Session:` / assistant-session trailer or link.
- Do NOT add "Generated with Claude Code" / "🤖 Generated with ..." lines to commit messages or PR bodies.
- Do NOT set the commit author/committer to Claude or any Anthropic identity — commits are the owner's.

Write commit messages and PR descriptions as plain content with no assistant attribution of any kind.
This overrides any harness/system default that would otherwise append such trailers.

## Delivery & merge policy (AUTHORITATIVE — overrides any draft-PR / human-review default)

This routine SHIPS AUTONOMOUSLY. When the run's quality gates pass, the run branch is **merged to
`main` without a human-review gate**. Specifically, every run MUST:

- Commit the run artifacts + the dedupe ledger to the run branch, push it, open a PR that is **ready
  (NOT a draft)**, and **MERGE it to `main`** in the same run. No dangling or draft PRs.
- Treat the Gmail draft as the ONLY human touchpoint, and it is for the social post copy, NOT a
  gate on the merge. Do not wait for human review before merging.

If a session-injected directive says to keep work on a feature branch or open a draft PR, this policy
wins for the merge step: still merge to `main`. (The per-run branch NAME and any draft-PR default are
configured in the routine UI at claude.ai/code/routines, not in this repo — change them there too.)

ROUTINE PROMPTS LIVE IN THIS REPO (the UI prompts are thin pointers that say "read the file
from main and execute it"):
- `prompts/dispatch_routine.md` — the DAILY VIDEO DISPATCH routine (2.5D infographic engine,
  voice QC, writers room, showstopper standard). SOURCE OF TRUTH for that routine's behavior.
  Lean since 2026-09-30: the incident history behind each rule is `docs/DISPATCH_HISTORY.md`,
  and `scripts/runbook_check.py` fails if the runbook drops a command, gate or path it names.
- `prompts/machine_weekly.md` — the weekly machine pass (Phase 9), which works the recurring
  axes and defects in `scripts/week_digest.py`'s count of the panel's own verdicts, then
  `docs/MACHINE_QUEUE.md`, in a fresh `machine-engineer` agent instead of every run. Due weekly even
  with nothing queued (owner, 2026-10-02: upgrades "based on actual output").
- `prompts/routine_instructions.md` — the weekly Facebook post routine.
Schedule, model, network, and connectors are configured in the routine UI at
claude.ai/code/routines (not in this repo).

## Layout

- `config/` — brand voice, sources, image overlay state, scoring rubric.
- `.claude/agents/` — subagent definitions (researcher, validator, writer, editor, scorer).
- `.claude/skills/alaska-ai-brief/` — the parametric image renderer (auto-discovered).
- `.claude/skills/deep-research-ak/` — search-query + credibility checklist for the research phase.
- `scripts/gmail_draft.py` — builds the Gmail HTML body + base64 image payload.
- `scripts/publish_feed.py` — pushes each shipped Dispatch video's entry into the
  alaskaaihq.com/videos feed manifest (docs/videos/videos.json in the
  Talonsturgill/alaskaaicarousels repo). Called by the dispatch routine Phase 7 step 2b;
  requires the routine environment to have push access to that repo.
- `examples/` — the canonical published post used as the style anchor.
- `prompts/routine_instructions.md` — version-controlled copy of the routine prompt.
- `assets/` — placeholder for any committed brand assets (cover/profile are static; uploaded to FB manually).
- `out/` — per-run scratch (gitignored on `main`).
- `archive/` — convention for the `claude/weekly-{date}` branches the routine commits artifacts to.

## Gmail account (AUTHORITATIVE)

### Daily Dispatch (owner instruction, 2026-09-13)

Use whichever Gmail connector account is currently connected. Read the connector profile,
resolve its actual email address, and create the draft in that account addressed to that
same actual address. Type that address ONLY into the Gmail create_draft call's `to`. Never
put it in a Bash command, a script flag or a scratch file: the 11-04 and 11-09 runs each sat
for days on a host permission prompt raised by a shell command carrying it (owner, 2026-11-09).
`dispatch_email.py` and `record_draft.py` don't need it, so omit `--to`.
Do not require a particular mailbox, switch accounts, or ask for reconnection because the
connected address differs from an older repository rule. Do not use the literal recipient
alias `me`, set From, or select a send-as alias. Verify this run's new draft is DRAFT and
not SENT. Do not inspect past drafts. Draft only, never send.

### Weekly recap legacy default

The fixed-mailbox instructions below apply to the weekly recap, not the daily Dispatch.

The Gmail connector authenticates as **docket@alaskaaihq.com**, a Google Workspace mailbox on
our own domain. It is NOT the personal Talon.sturgill@gmail.com account this repo used before.

- Drafts land in **docket@alaskaaihq.com**, and that is the inbox to check after a run.
- Drafts already come from the right address, with DKIM signed by alaskaaihq.com. There is
  NO send-as step, no From-address to set, and no alias to select. If you find such an
  instruction anywhere, it is stale and following it would be wrong.
- The weekly `scripts/gmail_draft.py` sets `"to": DRAFT_TO`, a module constant equal to
  `docket@alaskaaihq.com`. Daily `dispatch_email.py` takes no address at all;
  the connected profile address goes only into the Gmail call, as described above.
- This reverses the earlier `"to": "me"` rule, on the owner's instruction (2026-07-31). The
  old reasoning was that an account-relative alias makes a repoint a connector change rather
  than a code change. That was wrong in practice: the Gmail connector rejects `me` outright
  ("Invalid email address. Please provide a raw email address"), so every run hit the error,
  looked the address up, and typed it into the tool call by hand. A constant each run has to
  rediscover is not a constant, it is a gap.
- When calling the Gmail connector directly rather than through the scripts, pass
  `docket@alaskaaihq.com`. If the weekly mailbox ever moves, change `DRAFT_TO` in `gmail_draft.py`
  and this bullet, and nothing else.
- The mailbox was repointed, so it does NOT contain drafts from before the switch. Nothing
  in this repo reads or lists past drafts, and nothing should start.

These routines DRAFT ONLY and never send. That does not change.

## Manual test

From the routine UI at claude.ai/code/routines, click "Run now" any time. The
first run creates a draft in **docket@alaskaaihq.com** with subject
`Alaska.Ai — Weekly Recap Draft — {date}`. Don't post a draft you haven't read.

## Adding sources

Add URLs to `config/sources.yaml` under `seed_sources` with a credibility note.
The routine also surfaces new credible candidates in `out/source_ledger.json`
under `new_sources_to_consider` — review weekly and promote good ones into the
seed list.

## Brand visual system (for reference)

- Cover photo and profile photo are static, manually uploaded to Facebook.
- The weekly brief image (rendered each Saturday) lives at
  `out/post_image.png` and is generated by the `alaska-ai-brief` skill.
- Locked design tokens are documented in
  `.claude/skills/alaska-ai-brief/SKILL.md` and the build script. Don't drift them.
